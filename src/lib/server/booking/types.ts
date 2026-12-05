export type BookingMode = "auto_confirm" | "staff_review";

export type ServiceCategory =
  | "general"
  | "cosmetic"
  | "tmj"
  | "technology"
  | "emergency";

export type AppointmentStatus =
  | "requested"
  | "confirmed"
  | "arrived"
  | "completed"
  | "cancelled"
  | "declined"
  | "no_show";

export type BookingSource = "website" | "chat" | "staff_phone" | "walk_in";

export type HoldStatus = "active" | "converted" | "released" | "expired";

export type StaffRole = "admin" | "manager" | "staff";

export type PreferredLanguage = "en" | "es" | "pt";

export type BookingErrorCode =
  | "SLOT_CONFLICT"
  | "HOLD_EXPIRED"
  | "HOLD_WINDOW_PASSED"
  | "IDEMPOTENCY_CONFLICT"
  | "VERSION_CONFLICT"
  | "INVALID_STATE"
  | "INSUFFICIENT_NOTICE"
  | "OUTSIDE_HORIZON"
  | "ONLINE_BOOKING_DISABLED"
  | "SERVICE_NOT_FOUND"
  | "CLINIC_NOT_FOUND"
  | "NOT_FOUND"
  | "MISSING_CONTACT"
  | "INVALID_SOURCE"
  | "FORBIDDEN"
  | "VALIDATION_ERROR"
  | "LAST_ADMIN_PROTECTED";

export interface ClinicConfig {
  id: string;
  slug: string;
  name: string;
  timezone: string;
  reviewHoldHours: number;
  reviewCutoffMinutes: number;
  bookingHorizonDays: number;
  slotStepMinutes: number;
  onlineBookingEnabled: boolean;
  aiSupportEnabled: boolean;
}

export interface BookableService {
  id: string;
  clinicId: string;
  serviceKey: string;
  name: string;
  category: ServiceCategory;
  bookingMode: BookingMode;
  durationMinutes: number;
  bufferMinutes: number;
  minNoticeMinutes: number;
  reviewHoldHoursOverride: number | null;
  requiresProvider: boolean;
  requiresChair: boolean;
  sanityServiceSlug: string | null;
  isActive: boolean;
}

export interface ProviderSummary {
  id: string;
  clinicId: string;
  locationId: string;
  slug: string;
  displayName: string;
  credentials: string;
  languages: PreferredLanguage[];
  serviceIds: string[];
  isActive: boolean;
}

export interface ChairResource {
  id: string;
  clinicId: string;
  locationId: string;
  code: string;
  name: string;
  resourceType: "chair" | "room";
  isActive: boolean;
}

export interface AvailabilityRule {
  id: string;
  clinicId: string;
  locationId: string;
  providerId: string | null;
  resourceId: string | null;
  dayOfWeek: number; // 0 = Sunday .. 6 = Saturday
  startLocalTime: string; // HH:MM or HH:MM:SS
  endLocalTime: string;
  isActive: boolean;
}

export interface AvailabilityException {
  id: string;
  clinicId: string;
  locationId: string;
  providerId: string | null;
  resourceId: string | null;
  kind: "closure" | "block" | "extended_hours";
  startsAt: string; // ISO UTC
  endsAt: string; // ISO UTC
  reason: string;
}

export interface ActiveReservation {
  resourceKind: "provider" | "chair";
  resourceId: string;
  startsAt: string; // ISO UTC
  endsAt: string; // ISO UTC
  holdExpiresAt?: string | null;
}

export interface AvailableSlot {
  startsAt: string; // ISO UTC
  endsAt: string; // ISO UTC
  localDate: string; // YYYY-MM-DD in clinic timezone
  localTimeLabel: string; // e.g. "09:00 AM"
  providerIds: string[];
  chairCount: number;
  bookingMode: BookingMode;
  estimatedHoldExpiresAt: string | null;
}

export type BookingCommandResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: BookingErrorCode; message: string };

export interface CreateBookingOutcome {
  appointmentId: string;
  referenceCode: string;
  status: Extract<AppointmentStatus, "confirmed" | "requested">;
  bookingMode: BookingMode;
  startsAt: string;
  endsAt: string;
  occupiedUntil: string;
  timezone: string;
  providerId: string;
  chairId: string;
  patientId: string;
  holdExpiresAt: string | null;
}

export interface HoldDecisionOutcome {
  appointmentId: string;
  referenceCode: string;
  status: Extract<AppointmentStatus, "confirmed" | "declined">;
  version: number;
}

export interface RescheduleOutcome {
  appointmentId: string;
  referenceCode: string;
  status: AppointmentStatus;
  startsAt: string;
  endsAt: string;
  providerId: string;
  chairId: string;
  version: number;
}

export interface CancelOutcome {
  appointmentId: string;
  referenceCode: string;
  status: "cancelled";
  version: number;
}
