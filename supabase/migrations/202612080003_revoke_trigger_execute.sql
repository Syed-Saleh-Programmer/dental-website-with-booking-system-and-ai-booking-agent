-- Migration 0008: Revoke direct RPC execute on trigger function sync_appointment_reminder_jobs
revoke all on function public.sync_appointment_reminder_jobs() from public, anon, authenticated;
