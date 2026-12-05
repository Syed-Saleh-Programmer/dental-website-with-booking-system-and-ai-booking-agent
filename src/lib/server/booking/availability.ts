import {
  addLocalDays,
  formatLocalTimeLabel,
  getLocalDayOfWeek,
  localDateTimeToUtc,
  utcToLocalParts,
} from "./timezone";
import type {
  ActiveReservation,
  AvailabilityException,
  AvailabilityRule,
  AvailableSlot,
  BookableService,
  ChairResource,
  ClinicConfig,
  ProviderSummary,
} from "./types";

export interface ComputeSlotsInput {
  clinic: ClinicConfig;
  locationId: string;
  service: BookableService;
  providers: ProviderSummary[];
  chairs: ChairResource[];
  rules: AvailabilityRule[];
  exceptions: AvailabilityException[];
  reservations: ActiveReservation[];
  fromDate: string; // YYYY-MM-DD in clinic timezone
  toDate: string; // YYYY-MM-DD in clinic timezone
  providerId?: string | null;
  now?: Date;
}

export function computeHoldDeadline(
  createdAt: Date,
  startsAt: Date,
  reviewHoldHours: number,
  reviewCutoffMinutes: number
): Date {
  const byHoldDuration = new Date(
    createdAt.getTime() + reviewHoldHours * 60 * 60 * 1000
  );
  const byVisitCutoff = new Date(
    startsAt.getTime() - reviewCutoffMinutes * 60 * 1000
  );
  return byHoldDuration.getTime() <= byVisitCutoff.getTime()
    ? byHoldDuration
    : byVisitCutoff;
}

function rangesOverlap(
  aStartMs: number,
  aEndMs: number,
  bStartMs: number,
  bEndMs: number
): boolean {
  return aStartMs < bEndMs && bStartMs < aEndMs;
}

function rangeContains(
  outerStartMs: number,
  outerEndMs: number,
  innerStartMs: number,
  innerEndMs: number
): boolean {
  return outerStartMs <= innerStartMs && innerEndMs <= outerEndMs;
}

function isResourceFree(
  resourceKind: "provider" | "chair",
  resourceId: string,
  slotStartMs: number,
  occupiedEndMs: number,
  exceptions: AvailabilityException[],
  reservations: ActiveReservation[],
  nowMs: number
): boolean {
  for (const ex of exceptions) {
    if (ex.kind !== "closure" && ex.kind !== "block") continue;
    const matchesTarget =
      (ex.providerId === null && ex.resourceId === null) ||
      (resourceKind === "provider" && ex.providerId === resourceId) ||
      (resourceKind === "chair" && ex.resourceId === resourceId);
    if (!matchesTarget) continue;

    const exStart = Date.parse(ex.startsAt);
    const exEnd = Date.parse(ex.endsAt);
    if (rangesOverlap(slotStartMs, occupiedEndMs, exStart, exEnd)) {
      return false;
    }
  }

  for (const res of reservations) {
    if (res.resourceKind !== resourceKind || res.resourceId !== resourceId) {
      continue;
    }
    // Expired holds no longer block future slots
    if (res.holdExpiresAt && Date.parse(res.holdExpiresAt) <= nowMs) {
      continue;
    }
    const resStart = Date.parse(res.startsAt);
    const resEnd = Date.parse(res.endsAt);
    if (rangesOverlap(slotStartMs, occupiedEndMs, resStart, resEnd)) {
      return false;
    }
  }

  return true;
}

function isProviderScheduled(
  providerId: string,
  locationId: string,
  localDate: string,
  dow: number,
  slotStartMs: number,
  visitEndMs: number,
  timeZone: string,
  rules: AvailabilityRule[],
  exceptions: AvailabilityException[]
): boolean {
  // Check extended_hours first
  for (const ex of exceptions) {
    if (
      ex.kind === "extended_hours" &&
      ex.locationId === locationId &&
      (ex.providerId === null || ex.providerId === providerId)
    ) {
      const exStart = Date.parse(ex.startsAt);
      const exEnd = Date.parse(ex.endsAt);
      if (rangeContains(exStart, exEnd, slotStartMs, visitEndMs)) {
        return true;
      }
    }
  }

  const providerRules = rules.filter(
    (r) => r.isActive && r.locationId === locationId && r.providerId === providerId
  );
  const effectiveRules =
    providerRules.length > 0
      ? providerRules.filter((r) => r.dayOfWeek === dow)
      : rules.filter(
          (r) =>
            r.isActive &&
            r.locationId === locationId &&
            r.providerId === null &&
            r.dayOfWeek === dow
        );

  for (const rule of effectiveRules) {
    const winStart = localDateTimeToUtc(localDate, rule.startLocalTime, timeZone).getTime();
    const winEnd = localDateTimeToUtc(localDate, rule.endLocalTime, timeZone).getTime();
    if (rangeContains(winStart, winEnd, slotStartMs, visitEndMs)) {
      return true;
    }
  }

  return false;
}

/**
 * Computes public bookable slots in UTC + clinic-local display labels without
 * leaking internal provider calendars, patient data, or chair assignments.
 */
export function computeAvailableSlots(input: ComputeSlotsInput): AvailableSlot[] {
  const {
    clinic,
    locationId,
    service,
    providers,
    chairs,
    rules,
    exceptions,
    reservations,
    fromDate,
    toDate,
    providerId = null,
    now = new Date(),
  } = input;

  if (!clinic.onlineBookingEnabled || !service.isActive) {
    return [];
  }

  const nowMs = now.getTime();
  const minStartMs = nowMs + service.minNoticeMinutes * 60 * 1000;
  const maxStartMs = nowMs + clinic.bookingHorizonDays * 24 * 60 * 60 * 1000;
  const durationMs = service.durationMinutes * 60 * 1000;
  const occupiedMs = (service.durationMinutes + service.bufferMinutes) * 60 * 1000;
  const stepMs = clinic.slotStepMinutes * 60 * 1000;
  const holdHours = service.reviewHoldHoursOverride ?? clinic.reviewHoldHours;

  const eligibleProviders = providers.filter(
    (p) =>
      p.isActive &&
      p.locationId === locationId &&
      p.serviceIds.includes(service.id) &&
      (providerId === null || p.id === providerId)
  );
  const activeChairs = chairs.filter(
    (c) => c.isActive && c.locationId === locationId
  );

  if (eligibleProviders.length === 0 || activeChairs.length === 0) {
    return [];
  }

  const slots: AvailableSlot[] = [];
  let cursorDate = fromDate;
  let dayGuard = 0;

  while (cursorDate <= toDate && dayGuard < 90) {
    dayGuard += 1;
    const dow = getLocalDayOfWeek(cursorDate);
    const dayStartUtc = localDateTimeToUtc(cursorDate, "00:00:00", clinic.timezone);
    const nextDayStartUtc = localDateTimeToUtc(
      addLocalDays(cursorDate, 1),
      "00:00:00",
      clinic.timezone
    );

    for (
      let slotStartMs = dayStartUtc.getTime();
      slotStartMs + durationMs <= nextDayStartUtc.getTime();
      slotStartMs += stepMs
    ) {
      if (slotStartMs < minStartMs || slotStartMs > maxStartMs) {
        continue;
      }

      const visitEndMs = slotStartMs + durationMs;
      const occupiedEndMs = slotStartMs + occupiedMs;

      // Ensure visit doesn't cross midnight in clinic timezone
      const startLocal = utcToLocalParts(new Date(slotStartMs), clinic.timezone);
      const endLocal = utcToLocalParts(new Date(visitEndMs - 1), clinic.timezone);
      if (startLocal.localDate !== endLocal.localDate) {
        continue;
      }

      // Check review hold deadline validity for staff_review services
      let estimatedHoldExpiresAt: string | null = null;
      if (service.bookingMode === "staff_review") {
        const deadline = computeHoldDeadline(
          now,
          new Date(slotStartMs),
          holdHours,
          clinic.reviewCutoffMinutes
        );
        if (deadline.getTime() <= nowMs) {
          continue;
        }
        estimatedHoldExpiresAt = deadline.toISOString();
      }

      const availableProviderIds = eligibleProviders
        .filter(
          (p) =>
            isProviderScheduled(
              p.id,
              locationId,
              cursorDate,
              dow,
              slotStartMs,
              visitEndMs,
              clinic.timezone,
              rules,
              exceptions
            ) &&
            isResourceFree(
              "provider",
              p.id,
              slotStartMs,
              occupiedEndMs,
              exceptions,
              reservations,
              nowMs
            )
        )
        .map((p) => p.id);

      if (availableProviderIds.length === 0) {
        continue;
      }

      const freeChairCount = activeChairs.filter((chair) =>
        isResourceFree(
          "chair",
          chair.id,
          slotStartMs,
          occupiedEndMs,
          exceptions,
          reservations,
          nowMs
        )
      ).length;

      if (freeChairCount === 0) {
        continue;
      }

      slots.push({
        startsAt: new Date(slotStartMs).toISOString(),
        endsAt: new Date(visitEndMs).toISOString(),
        localDate: startLocal.localDate,
        localTimeLabel: formatLocalTimeLabel(
          new Date(slotStartMs),
          clinic.timezone
        ),
        providerIds: availableProviderIds,
        chairCount: freeChairCount,
        bookingMode: service.bookingMode,
        estimatedHoldExpiresAt,
      });
    }

    cursorDate = addLocalDays(cursorDate, 1);
  }

  return slots;
}
