-- Migration 0005: Restore service_role table/sequence/RPC privileges for server-side Booking & Staff APIs

grant usage on schema public to service_role;

grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

grant execute on function public.expire_stale_booking_holds(uuid) to service_role;
grant execute on function public.create_booking_transaction(uuid, uuid, uuid, timestamptz, text, text, text, text, text, text, text, text, uuid, uuid, text, uuid, boolean) to service_role;
grant execute on function public.approve_booking_hold(uuid, uuid, uuid, text, text, text) to service_role;
grant execute on function public.decline_booking_hold(uuid, uuid, uuid, text) to service_role;
grant execute on function public.reschedule_appointment_transaction(uuid, uuid, integer, timestamptz, text, uuid, uuid, uuid, text, text, text) to service_role;
grant execute on function public.cancel_appointment_transaction(uuid, uuid, integer, text, uuid, text) to service_role;
grant execute on function public.create_availability_exception_and_flag(uuid, uuid, text, timestamptz, timestamptz, text, uuid, uuid, uuid) to service_role;
