import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServiceRoleClient } from "@/lib/server/supabase/server";
import type { StaffContext } from "./auth";

export interface StaffAppointmentRow {
  id: string;
  reference_code: string;
  status: string;
  source: string;
  starts_at: string;
  ends_at: string;
  timezone: string;
  version: number;
  follow_up_required: boolean;
  reconciliation_required: boolean;
  patient_notes: string;
  staff_notes: string;
  patient: {
    id: string;
    first_name: string;
    last_name: string;
    preferred_language: string;
    email: string | null;
    phone: string | null;
  } | null;
  service: {
    id: string;
    service_key: string;
    name: string;
    booking_mode: string;
    duration_minutes: number;
  } | null;
  provider: {
    id: string;
    display_name: string;
    credentials: string;
  } | null;
  chair: {
    id: string;
    code: string;
    name: string;
  } | null;
  hold: {
    id: string;
    status: string;
    expires_at: string;
    decision_reason: string | null;
  } | null;
}

type RawRecord = Record<string, unknown>;

async function enrichAppointments(
  db: SupabaseClient,
  clinicId: string,
  rows: RawRecord[]
): Promise<StaffAppointmentRow[]> {
  if (rows.length === 0) return [];

  const patientIds = [...new Set(rows.map((r) => String(r.patient_id)))];
  const serviceIds = [...new Set(rows.map((r) => String(r.service_id)))];
  const providerIds = [...new Set(rows.map((r) => String(r.provider_id)))];
  const chairIds = [...new Set(rows.map((r) => String(r.chair_id)))];
  const apptIds = rows.map((r) => String(r.id));

  const [patientsRes, contactsRes, servicesRes, providersRes, chairsRes, holdsRes] =
    await Promise.all([
      db
        .from("patients")
        .select("id, first_name, last_name, preferred_language")
        .eq("clinic_id", clinicId)
        .in("id", patientIds),
      db
        .from("patient_contacts")
        .select("patient_id, email_normalized, phone_e164, is_primary")
        .eq("clinic_id", clinicId)
        .in("patient_id", patientIds)
        .order("is_primary", { ascending: false }),
      db
        .from("services")
        .select("id, service_key, name, booking_mode, duration_minutes")
        .eq("clinic_id", clinicId)
        .in("id", serviceIds),
      db
        .from("providers")
        .select("id, display_name, credentials")
        .eq("clinic_id", clinicId)
        .in("id", providerIds),
      db
        .from("resources")
        .select("id, code, name")
        .eq("clinic_id", clinicId)
        .in("id", chairIds),
      db
        .from("booking_holds")
        .select("id, appointment_id, status, expires_at, decision_reason")
        .eq("clinic_id", clinicId)
        .in("appointment_id", apptIds),
    ]);

  const patientMap = new Map((patientsRes.data ?? []).map((p) => [p.id, p]));
  const contactMap = new Map<string, { email: string | null; phone: string | null }>();
  for (const c of contactsRes.data ?? []) {
    const existing = contactMap.get(c.patient_id) ?? { email: null, phone: null };
    if (!existing.email && c.email_normalized) existing.email = c.email_normalized;
    if (!existing.phone && c.phone_e164) existing.phone = c.phone_e164;
    contactMap.set(c.patient_id, existing);
  }
  const serviceMap = new Map((servicesRes.data ?? []).map((s) => [s.id, s]));
  const providerMap = new Map((providersRes.data ?? []).map((p) => [p.id, p]));
  const chairMap = new Map((chairsRes.data ?? []).map((c) => [c.id, c]));
  const holdMap = new Map((holdsRes.data ?? []).map((h) => [h.appointment_id, h]));

  return rows.map((row) => {
    const pid = String(row.patient_id);
    const p = patientMap.get(pid);
    const contact = contactMap.get(pid);
    const s = serviceMap.get(String(row.service_id));
    const prov = providerMap.get(String(row.provider_id));
    const ch = chairMap.get(String(row.chair_id));
    const hold = holdMap.get(String(row.id));

    return {
      id: String(row.id),
      reference_code: String(row.reference_code),
      status: String(row.status),
      source: String(row.source),
      starts_at: String(row.starts_at),
      ends_at: String(row.ends_at),
      timezone: String(row.timezone),
      version: Number(row.version),
      follow_up_required: Boolean(row.follow_up_required),
      reconciliation_required: Boolean(row.reconciliation_required),
      patient_notes: String(row.patient_notes ?? ""),
      staff_notes: String(row.staff_notes ?? ""),
      patient: p
        ? {
            id: p.id,
            first_name: p.first_name,
            last_name: p.last_name,
            preferred_language: p.preferred_language,
            email: contact?.email ?? null,
            phone: contact?.phone ?? null,
          }
        : null,
      service: s
        ? {
            id: s.id,
            service_key: s.service_key,
            name: s.name,
            booking_mode: s.booking_mode,
            duration_minutes: s.duration_minutes,
          }
        : null,
      provider: prov
        ? {
            id: prov.id,
            display_name: prov.display_name,
            credentials: prov.credentials,
          }
        : null,
      chair: ch ? { id: ch.id, code: ch.code, name: ch.name } : null,
      hold: hold
        ? {
            id: hold.id,
            status: hold.status,
            expires_at: hold.expires_at,
            decision_reason: hold.decision_reason,
          }
        : null,
    };
  });
}

export async function getStaffDashboardData(
  db: SupabaseClient,
  clinicId: string,
  timezone = "America/Los_Angeles"
) {
  const now = new Date();
  const startOfDay = new Date(now.getTime() - 12 * 60 * 60 * 1000).toISOString();
  const sevenDaysOut = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const fourHoursOut = new Date(now.getTime() + 4 * 60 * 60 * 1000).toISOString();

  const [
    allApptsRes,
    holdsRes,
    openCasesRes,
    notifsRes,
    patientsCountRes,
    exceptionsRes,
    catalog,
  ] = await Promise.all([
    db
      .from("appointments")
      .select("*")
      .eq("clinic_id", clinicId)
      .order("starts_at", { ascending: false })
      .limit(200),
    db
      .from("booking_holds")
      .select("id, status, expires_at")
      .eq("clinic_id", clinicId)
      .in("status", ["active", "expired"]),
    db
      .from("support_cases")
      .select("id", { count: "exact", head: true })
      .eq("clinic_id", clinicId)
      .in("status", ["open", "assigned"]),
    db
      .from("notification_jobs")
      .select("status")
      .eq("clinic_id", clinicId)
      .limit(500),
    db
      .from("patients")
      .select("id", { count: "exact", head: true })
      .eq("clinic_id", clinicId)
      .is("merged_into_patient_id", null),
    db
      .from("availability_exceptions")
      .select("id, kind, starts_at, ends_at, reason, provider_id, resource_id")
      .eq("clinic_id", clinicId)
      .gte("ends_at", startOfDay)
      .order("starts_at", { ascending: true })
      .limit(20),
    getStaffCatalog(db, clinicId),
  ]);

  const allAppointments = await enrichAppointments(
    db,
    clinicId,
    (allApptsRes.data ?? []) as RawRecord[]
  );

  const upcomingAppointments = allAppointments
    .filter(
      (a) =>
        a.starts_at >= startOfDay &&
        a.starts_at <= sevenDaysOut &&
        ["confirmed", "requested", "arrived"].includes(a.status)
    )
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));

  const recentAppointments = allAppointments.slice(0, 8);

  const activeHolds = (holdsRes.data ?? []).filter((h) => h.status === "active");
  const expiringSoonCount = activeHolds.filter(
    (h) => h.expires_at <= fourHoursOut
  ).length;
  const expiredHoldsCount = (holdsRes.data ?? []).filter(
    (h) => h.status === "expired"
  ).length;

  const notifRows = notifsRes.data ?? [];
  const failedNotificationsCount = notifRows.filter(
    (n) => n.status === "failed"
  ).length;
  const sentNotificationsCount = notifRows.filter(
    (n) => n.status === "sent"
  ).length;

  const totalAppointments = allAppointments.length;
  const confirmedCount = allAppointments.filter((a) =>
    ["confirmed", "arrived", "completed"].includes(a.status)
  ).length;
  const requestedCount = allAppointments.filter(
    (a) => a.status === "requested"
  ).length;
  const cancelledCount = allAppointments.filter((a) =>
    ["cancelled", "declined", "no_show"].includes(a.status)
  ).length;
  const onlineCount = allAppointments.filter((a) =>
    ["website", "chat"].includes(a.source)
  ).length;
  const reconciliationCount = allAppointments.filter(
    (a) => a.reconciliation_required
  ).length;

  // Build 14-day window (-2 days through +11 days in clinic timezone)
  const dayKeyFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const dayLabelFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    month: "short",
    day: "numeric",
  });

  const buckets = new Map<
    string,
    {
      dateKey: string;
      label: string;
      total: number;
      confirmed: number;
      requested: number;
      cancelled: number;
    }
  >();

  for (let offset = -2; offset < 12; offset += 1) {
    const dt = new Date(now.getTime() + offset * 24 * 60 * 60 * 1000);
    const key = dayKeyFormatter.format(dt);
    buckets.set(key, {
      dateKey: key,
      label: dayLabelFormatter.format(dt),
      total: 0,
      confirmed: 0,
      requested: 0,
      cancelled: 0,
    });
  }

  for (const appt of allAppointments) {
    const key = dayKeyFormatter.format(new Date(appt.starts_at));
    const bucket = buckets.get(key);
    if (!bucket) continue;
    bucket.total += 1;
    if (["confirmed", "arrived", "completed"].includes(appt.status)) {
      bucket.confirmed += 1;
    } else if (appt.status === "requested") {
      bucket.requested += 1;
    } else {
      bucket.cancelled += 1;
    }
  }

  const serviceCounts = new Map<string, number>();
  for (const s of catalog.services) {
    serviceCounts.set(s.name, 0);
  }
  for (const a of allAppointments) {
    const name = a.service?.name ?? "Other";
    serviceCounts.set(name, (serviceCounts.get(name) ?? 0) + 1);
  }
  const serviceBreakdown = Array.from(serviceCounts.entries())
    .map(([name, count]) => ({
      name,
      count,
      percentage:
        totalAppointments > 0 ? Math.round((count / totalAppointments) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const providerCounts = new Map<string, number>();
  for (const p of catalog.providers) {
    providerCounts.set(p.display_name, 0);
  }
  for (const a of allAppointments) {
    const name = a.provider?.display_name ?? "Unassigned";
    providerCounts.set(name, (providerCounts.get(name) ?? 0) + 1);
  }
  const providerBreakdown = Array.from(providerCounts.entries())
    .map(([name, count]) => ({
      name,
      count,
      percentage:
        totalAppointments > 0 ? Math.round((count / totalAppointments) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const sourceLabels: Record<string, string> = {
    website: "Online Website",
    staff_phone: "Phone Desk",
    walk_in: "Walk-In",
    chat: "AI Support",
  };
  const sourceBreakdown = ["website", "staff_phone", "walk_in", "chat"].map(
    (src) => ({
      source: src,
      label: sourceLabels[src],
      count: allAppointments.filter((a) => a.source === src).length,
    })
  );

  return {
    appointments: upcomingAppointments,
    recentAppointments,
    exceptions: exceptionsRes.data ?? [],
    dailyVolume: Array.from(buckets.values()),
    serviceBreakdown,
    providerBreakdown,
    sourceBreakdown,
    metrics: {
      totalAppointments,
      confirmedCount,
      requestedCount,
      cancelledCount,
      onlineCount,
      upcomingCount: upcomingAppointments.length,
      activeHoldsCount: activeHolds.length,
      expiringSoonCount,
      expiredHoldsCount,
      openCasesCount: openCasesRes.count ?? 0,
      failedNotificationsCount,
      sentNotificationsCount,
      totalNotificationsCount: notifRows.length,
      reconciliationCount,
      patientCount: patientsCountRes.count ?? 0,
    },
  };
}

export async function searchStaffAppointments(
  db: SupabaseClient,
  clinicId: string,
  filters: {
    q?: string;
    status?: string;
    providerId?: string;
    serviceId?: string;
    source?: string;
    limit?: number;
  }
) {
  let matchingPatientIds: string[] | null = null;
  const term = filters.q?.trim();

  if (term) {
    const safeTerm = term.replace(/[%_,]/g, "");
    const [pRes, cRes] = await Promise.all([
      db
        .from("patients")
        .select("id")
        .eq("clinic_id", clinicId)
        .or(`first_name.ilike.%${safeTerm}%,last_name.ilike.%${safeTerm}%`)
        .limit(50),
      db
        .from("patient_contacts")
        .select("patient_id")
        .eq("clinic_id", clinicId)
        .or(`email_normalized.ilike.%${safeTerm}%,phone_e164.ilike.%${safeTerm}%`)
        .limit(50),
    ]);

    matchingPatientIds = [
      ...new Set([
        ...(pRes.data ?? []).map((r) => r.id),
        ...(cRes.data ?? []).map((r) => r.patient_id),
      ]),
    ];
  }

  let query = db
    .from("appointments")
    .select("*")
    .eq("clinic_id", clinicId)
    .order("starts_at", { ascending: false })
    .limit(filters.limit ?? 50);

  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters.providerId && filters.providerId !== "all") {
    query = query.eq("provider_id", filters.providerId);
  }
  if (filters.serviceId && filters.serviceId !== "all") {
    query = query.eq("service_id", filters.serviceId);
  }
  if (filters.source && filters.source !== "all") {
    query = query.eq("source", filters.source);
  }

  if (term) {
    const refSafe = term.toUpperCase().replace(/[^A-Z0-9-]/g, "");
    if (matchingPatientIds && matchingPatientIds.length > 0 && refSafe) {
      query = query.or(
        `reference_code.ilike.%${refSafe}%,patient_id.in.(${matchingPatientIds.join(",")})`
      );
    } else if (refSafe) {
      query = query.ilike("reference_code", `%${refSafe}%`);
    } else if (matchingPatientIds && matchingPatientIds.length > 0) {
      query = query.in("patient_id", matchingPatientIds);
    } else {
      return [];
    }
  }

  const { data, error } = await query;
  if (error) throw error;

  return enrichAppointments(db, clinicId, (data ?? []) as RawRecord[]);
}

export async function getStaffAppointmentDetail(
  db: SupabaseClient,
  clinicId: string,
  appointmentId: string
) {
  const { data: appt, error } = await db
    .from("appointments")
    .select("*")
    .eq("clinic_id", clinicId)
    .eq("id", appointmentId)
    .maybeSingle();

  if (error) throw error;
  if (!appt) return null;

  const [enriched] = await enrichAppointments(db, clinicId, [appt as RawRecord]);

  const [eventsRes, notifRes, prefsRes] = await Promise.all([
    db
      .from("appointment_events")
      .select("*")
      .eq("clinic_id", clinicId)
      .eq("appointment_id", appointmentId)
      .order("created_at", { ascending: false }),
    db
      .from("notification_jobs")
      .select("*")
      .eq("clinic_id", clinicId)
      .eq("appointment_id", appointmentId)
      .order("created_at", { ascending: false }),
    db
      .from("contact_preferences")
      .select("*")
      .eq("clinic_id", clinicId)
      .eq("patient_id", appt.patient_id)
      .maybeSingle(),
  ]);

  const jobIds = (notifRes.data ?? []).map((j) => j.id);
  const deliveryRes =
    jobIds.length > 0
      ? await db
          .from("delivery_events")
          .select("*")
          .eq("clinic_id", clinicId)
          .in("notification_job_id", jobIds)
          .order("received_at", { ascending: false })
      : { data: [] };

  return {
    appointment: enriched,
    preferences: prefsRes.data ?? null,
    events: eventsRes.data ?? [],
    notifications: notifRes.data ?? [],
    deliveryEvents: deliveryRes.data ?? [],
  };
}

export async function getStaffReviewQueue(db: SupabaseClient, clinicId: string) {
  const { data, error } = await db
    .from("appointments")
    .select("*")
    .eq("clinic_id", clinicId)
    .eq("status", "requested")
    .order("starts_at", { ascending: true })
    .limit(100);

  if (error) throw error;
  return enrichAppointments(db, clinicId, (data ?? []) as RawRecord[]);
}

export async function getStaffPatients(
  db: SupabaseClient,
  clinicId: string,
  q?: string
) {
  let query = db
    .from("patients")
    .select("id, first_name, last_name, preferred_language, operational_notes, created_at")
    .eq("clinic_id", clinicId)
    .is("merged_into_patient_id", null)
    .order("created_at", { ascending: false })
    .limit(50);

  if (q && q.trim()) {
    const safe = q.trim().replace(/[%_,]/g, "");
    query = query.or(`first_name.ilike.%${safe}%,last_name.ilike.%${safe}%`);
  }

  const { data: patients, error } = await query;
  if (error) throw error;
  if (!patients || patients.length === 0) return [];

  const ids = patients.map((p) => p.id);
  const [contactsRes, prefsRes, apptsRes] = await Promise.all([
    db
      .from("patient_contacts")
      .select("patient_id, email_normalized, phone_e164, is_primary")
      .eq("clinic_id", clinicId)
      .in("patient_id", ids),
    db
      .from("contact_preferences")
      .select("patient_id, email_opt_in, sms_opt_in, preferred_channel")
      .eq("clinic_id", clinicId)
      .in("patient_id", ids),
    db
      .from("appointments")
      .select("patient_id, status")
      .eq("clinic_id", clinicId)
      .in("patient_id", ids),
  ]);

  const contactByPatient = new Map<string, { email: string | null; phone: string | null }>();
  for (const c of contactsRes.data ?? []) {
    const prev = contactByPatient.get(c.patient_id) ?? { email: null, phone: null };
    if (!prev.email && c.email_normalized) prev.email = c.email_normalized;
    if (!prev.phone && c.phone_e164) prev.phone = c.phone_e164;
    contactByPatient.set(c.patient_id, prev);
  }
  const prefsMap = new Map((prefsRes.data ?? []).map((p) => [p.patient_id, p]));
  const countMap = new Map<string, number>();
  for (const a of apptsRes.data ?? []) {
    countMap.set(a.patient_id, (countMap.get(a.patient_id) ?? 0) + 1);
  }

  return patients.map((p) => ({
    ...p,
    email: contactByPatient.get(p.id)?.email ?? null,
    phone: contactByPatient.get(p.id)?.phone ?? null,
    preferences: prefsMap.get(p.id) ?? null,
    appointmentCount: countMap.get(p.id) ?? 0,
  }));
}

export async function getStaffInboxData(db: SupabaseClient, clinicId: string) {
  const [casesRes, waitlistRes, notifFailuresRes, convsRes] = await Promise.all([
    db
      .from("support_cases")
      .select("*")
      .eq("clinic_id", clinicId)
      .order("created_at", { ascending: false })
      .limit(50),
    db
      .from("waitlist_entries")
      .select("*, patients(first_name, last_name), services(name)")
      .eq("clinic_id", clinicId)
      .order("created_at", { ascending: false })
      .limit(50),
    db
      .from("notification_jobs")
      .select("id, template_key, recipient_email, recipient_phone, channel, status, last_error, attempts, created_at")
      .eq("clinic_id", clinicId)
      .eq("status", "failed")
      .order("created_at", { ascending: false })
      .limit(20),
    db
      .from("conversations")
      .select("id, locale, operating_mode, status, taken_over_by_user_id, taken_over_at, updated_at")
      .eq("clinic_id", clinicId)
      .order("updated_at", { ascending: false })
      .limit(25),
  ]);

  const convIds = (convsRes.data ?? []).map((c) => c.id);
  const { data: msgRows } =
    convIds.length > 0
      ? await db
          .from("conversation_messages")
          .select("id, conversation_id, sender_role, content, created_at")
          .eq("clinic_id", clinicId)
          .in("conversation_id", convIds)
          .order("created_at", { ascending: true })
          .limit(200)
      : { data: [] };

  const msgsByConv = new Map<string, Array<{ id: string; sender_role: string; content: string; created_at: string }>>();
  for (const m of msgRows ?? []) {
    const arr = msgsByConv.get(m.conversation_id) ?? [];
    arr.push(m);
    msgsByConv.set(m.conversation_id, arr);
  }

  return {
    cases: casesRes.data ?? [],
    waitlist: waitlistRes.data ?? [],
    failedNotifications: notifFailuresRes.data ?? [],
    conversations: (convsRes.data ?? []).map((c) => ({
      ...c,
      messages: msgsByConv.get(c.id) ?? [],
    })),
  };
}

export async function getStaffCatalog(db: SupabaseClient, clinicId: string) {
  const [servicesRes, providersRes, resourcesRes] = await Promise.all([
    db
      .from("services")
      .select("id, service_key, name, booking_mode, duration_minutes, buffer_minutes, min_notice_minutes, is_active, sort_order")
      .eq("clinic_id", clinicId)
      .order("sort_order", { ascending: true }),
    db
      .from("providers")
      .select("id, display_name, credentials, specialty, is_active")
      .eq("clinic_id", clinicId)
      .order("created_at", { ascending: true }),
    db
      .from("resources")
      .select("id, code, name, resource_type, is_active")
      .eq("clinic_id", clinicId)
      .order("code", { ascending: true }),
  ]);

  return {
    services: servicesRes.data ?? [],
    providers: providersRes.data ?? [],
    resources: resourcesRes.data ?? [],
  };
}

export async function getStaffSettingsData(
  db: SupabaseClient,
  ctx: StaffContext
) {
  const [
    clinicRes,
    catalog,
    rulesRes,
    exceptionsRes,
    membersRes,
    invitesRes,
    auditRes,
    integrationsRes,
  ] = await Promise.all([
    db.from("clinics").select("*").eq("id", ctx.clinicId).maybeSingle(),
    getStaffCatalog(db, ctx.clinicId),
    db
      .from("availability_rules")
      .select("*")
      .eq("clinic_id", ctx.clinicId)
      .order("day_of_week", { ascending: true }),
    db
      .from("availability_exceptions")
      .select("*")
      .eq("clinic_id", ctx.clinicId)
      .order("starts_at", { ascending: false })
      .limit(30),
    ctx.role === "admin" || ctx.role === "manager"
      ? db
          .from("staff_memberships")
          .select("id, user_id, role, status, created_at, revoked_at")
          .eq("clinic_id", ctx.clinicId)
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] }),
    ctx.role === "admin"
      ? db
          .from("staff_invitations")
          .select("id, email, role, status, expires_at, created_at")
          .eq("clinic_id", ctx.clinicId)
          .order("created_at", { ascending: false })
          .limit(30)
      : Promise.resolve({ data: [] }),
    ctx.role === "admin"
      ? db
          .from("audit_events")
          .select("id, actor_user_id, actor_role, action, entity_type, entity_id, metadata, created_at")
          .eq("clinic_id", ctx.clinicId)
          .order("created_at", { ascending: false })
          .limit(30)
      : Promise.resolve({ data: [] }),
    ctx.role === "admin" || ctx.role === "manager"
      ? createServiceRoleClient()
          .from("integration_connections")
          .select(
            "id, category, vendor, account_email, external_resource_name, sync_direction, last_synced_at, last_error, is_active"
          )
          .eq("clinic_id", ctx.clinicId)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);

  return {
    clinic: clinicRes.data ?? null,
    ...catalog,
    rules: rulesRes.data ?? [],
    exceptions: exceptionsRes.data ?? [],
    memberships: membersRes.data ?? [],
    invitations: invitesRes.data ?? [],
    auditEvents: auditRes.data ?? [],
    integrations: integrationsRes.data ?? [],
  };
}
