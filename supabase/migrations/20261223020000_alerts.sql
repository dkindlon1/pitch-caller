-- Go-live fix 10 (Dec 23, 2026): error emails to PitchIQ's owner, at most one per problem per hour (web/lib/alerts.ts).
-- One row per problem: when it last went out and how many more happened since. No names, no keys and no message text:
-- a problem is a fixed word, sometimes with an organization's id. Only the server can use it.
create table private.alerts (
  problem text primary key check (problem ~ '^[a-z_]{1,40}(:[0-9a-f-]{36})?$'),
  sent_at timestamptz not null default now(),
  held int not null default 0 check (held >= 0)     -- times it happened since that email, not emailed
);
revoke all on private.alerts from public, anon, authenticated;

-- May this problem be emailed now? {send, held}: send is true at most once an hour per problem, whichever server asks
-- (one row, one atomic upsert); held is how many were kept back since the last one, for the email to say.
create function public.pc_alert_due(what text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare was int := 0; got text;
begin
  select a.held into was from private.alerts a where a.problem = what for update;
  insert into private.alerts as a (problem) values (what)
  on conflict (problem) do update set sent_at = now(), held = 0 where a.sent_at <= now() - interval '1 hour'
  returning a.problem into got;
  if got is null then update private.alerts set held = held + 1 where problem = what; end if;
  return jsonb_build_object('send', got is not null, 'held', coalesce(was, 0));
end $$;
revoke all on function public.pc_alert_due(text) from public, anon, authenticated;
grant execute on function public.pc_alert_due(text) to service_role;

-- The email for this problem didn't go out: free the hour again, so the next failure is emailed, and count this one.
create function public.pc_alert_undo(what text) returns void
language sql security definer set search_path = '' as $$
  update private.alerts set sent_at = now() - interval '1 hour', held = held + 1 where problem = what
$$;
revoke all on function public.pc_alert_undo(text) from public, anon, authenticated;
grant execute on function public.pc_alert_undo(text) to service_role;
