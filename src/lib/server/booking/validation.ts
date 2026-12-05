import { createHash } from "node:crypto";
import { z } from "zod";

export function normalizeEmail(email: string | null | undefined): string | null {
  if (!email) return null;
  const trimmed = email.trim().toLowerCase();
  return trimmed.length > 0 ? trimmed : null;
}

export function normalizePhoneE164(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  if (digits.length >= 10 && digits.length <= 15) return `+${digits}`;
  return null;
}

function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item)).join(",")}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys
    .filter((k) => obj[k] !== undefined)
    .map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`)
    .join(",")}}`;
}

export function hashPayload(payload: unknown): string {
  return createHash("sha256").update(canonicalJson(payload)).digest("hex");
}

export function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export const CreateBookingInputSchema = z
  .object({
    clinicId: z.string().uuid(),
    locationId: z.string().uuid(),
    serviceId: z.string().uuid(),
    startsAt: z.string().datetime({ offset: true }),
    source: z.enum(["website", "chat", "staff_phone", "walk_in"]),
    idempotencyKey: z.string().min(8).max(128),
    patient: z.object({
      firstName: z.string().trim().min(1).max(80),
      lastName: z.string().trim().min(1).max(80),
      email: z.string().trim().email().optional().or(z.literal("")),
      phone: z.string().trim().min(7).max(30).optional().or(z.literal("")),
      preferredLanguage: z.enum(["en", "es", "pt"]).default("en"),
    }),
    providerId: z.string().uuid().nullable().optional(),
    chairId: z.string().uuid().nullable().optional(),
    patientNotes: z.string().trim().max(1000).default(""),
    bypassNotice: z.boolean().default(false),
  })
  .refine(
    (data) => Boolean(normalizeEmail(data.patient.email) || normalizePhoneE164(data.patient.phone)),
    {
      message: "At least one valid email address or phone number is required.",
      path: ["patient"],
    }
  );

export const HoldDecisionInputSchema = z.object({
  clinicId: z.string().uuid(),
  appointmentId: z.string().uuid(),
  actorUserId: z.string().uuid(),
  idempotencyKey: z.string().min(8).max(128),
  decisionReason: z.string().trim().max(500).default(""),
});

export const RescheduleInputSchema = z.object({
  clinicId: z.string().uuid(),
  appointmentId: z.string().uuid(),
  expectedVersion: z.number().int().positive(),
  newStartsAt: z.string().datetime({ offset: true }),
  actorType: z.enum(["patient", "staff", "system"]),
  actorUserId: z.string().uuid().nullable().optional(),
  newProviderId: z.string().uuid().nullable().optional(),
  newChairId: z.string().uuid().nullable().optional(),
  reason: z.string().trim().max(500).default(""),
  idempotencyKey: z.string().min(8).max(128).optional(),
});

export const CancelInputSchema = z.object({
  clinicId: z.string().uuid(),
  appointmentId: z.string().uuid(),
  expectedVersion: z.number().int().positive(),
  actorType: z.enum(["patient", "staff", "system"]),
  actorUserId: z.string().uuid().nullable().optional(),
  reason: z.string().trim().max(500).default(""),
});

export const StaffInviteInputSchema = z.object({
  clinicId: z.string().uuid(),
  email: z.string().trim().email(),
  role: z.enum(["manager", "staff"]),
  actorUserId: z.string().uuid(),
  actorAal: z.enum(["aal1", "aal2"]),
  expiresInHours: z.number().int().min(1).max(168).default(72),
});
