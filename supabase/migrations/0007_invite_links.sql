-- Invitation links: the "invite" Edge Function looks up an invitation by the hash of its link code.
-- It runs with the server key (service_role), which needs to read the documents table to do that.
-- (Without this grant the earlier "send-invite" function was refused and answered "no invitation".)
grant select on public.docs to service_role;

-- Clients reach these tables only through the API (select, insert, update, delete under row level security).
revoke truncate, trigger, references on public.docs, public.profiles from authenticated;
