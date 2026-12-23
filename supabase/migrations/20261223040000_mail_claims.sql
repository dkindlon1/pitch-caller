-- Firebase readiness (Dec 23, 2026): the server can stop at any moment, and for a while two hosts (Vercel and Firebase)
-- may run the daily jobs on the same day. So an email is claimed before it's sent, by one run only, and a later run can
-- take over one that a stopped server left unfinished. The claim's own key goes to the email service with it
-- (web/lib/mailer.ts), which refuses a second email under the same key for 24 hours.
--   claimed_at   when a run last took this email on
--   key_at       when its key was first used: the service forgets a key after 24 hours, so nobody takes it over after 23
--   attempt      (exports) goes up when the service definitely refused it: only then is the next try a new email to it
-- Statuses added: 'sending' (a run has it, or stopped with it) and 'unsure' (unfinished for almost a day: it may or may
-- not have gone out, so no run sends it on a guess; the owner is told, and can send it from the admin page).

-- Both columns are added without rewriting the tables (constant defaults, or none). The site before this one keeps working.
alter table public.report_mail add column claimed_at timestamptz, add column key_at timestamptz;
-- (No default: a row written by the site before this one has no key, so no run ever takes it over on a guess.)

alter table public.exports add column claimed_at timestamptz, add column key_at timestamptz, add column attempt int not null default 0;
alter table public.exports drop constraint exports_email_status_check;
alter table public.exports add constraint exports_email_status_check check (email_status in ('pending', 'sending', 'sent', 'failed', 'no_provider', 'unsure'));
-- the site before this one sent an email while its row said 'pending', with no key: one left like that may have gone out
update public.exports set email_status = 'unsure' where email_status = 'pending';

-- Take one export's email on: {attempt} for the run that may send it, null for every other run. again: a person asked for
-- it (the admin page), so an 'unsure' one may go too, as a new email.
create function public.pc_export_claim(export_id uuid, again boolean default false) returns int
language sql security definer set search_path = '' as $$
  update public.exports set
    attempt = case when email_status = 'unsure' then attempt + 1 else attempt end,
    key_at = case when email_status = 'sending' then key_at else now() end, email_status = 'sending', claimed_at = now()
  where id = export_id and (
    email_status in ('pending', 'failed', 'no_provider')
    or (email_status = 'sending' and claimed_at < now() - interval '10 minutes' and key_at > now() - interval '23 hours')
    or (again and email_status = 'sending' and claimed_at < now() - interval '1 minute' and key_at > now() - interval '23 hours')
    or (again and email_status = 'unsure'))
  returning attempt
$$;
revoke all on function public.pc_export_claim(uuid, boolean) from public, anon, authenticated;
grant execute on function public.pc_export_claim(uuid, boolean) to service_role;

-- How it went (as before), and a definite refusal makes the next try a new email.
create or replace function public.pc_export_emailed(export_id uuid, st text) returns void
language sql security definer set search_path = '' as $$
  update public.exports set email_status = st, emailed_at = case when st = 'sent' then now() else emailed_at end,
    attempt = case when st = 'failed' then attempt + 1 else attempt end where id = export_id
$$;

-- What the daily jobs have to finish: the organizations locked in the last 30 days (a download link's life), report
-- emails a stopped server left unfinished, and how many emails nobody can settle any more. mark: write those down as
-- 'unsure'. The job tells the owner first and marks them after, so a server that stops in between tells twice, not never.
create function public.pc_unfinished(mark boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a int; b int;
begin
  select count(*) into a from public.exports where email_status = 'sending' and key_at <= now() - interval '23 hours' and claimed_at < now() - interval '10 minutes';
  select count(*) into b from public.report_mail where status = 'sending' and key_at <= now() - interval '23 hours' and claimed_at < now() - interval '10 minutes';
  if mark then
    update public.exports set email_status = 'unsure' where email_status = 'sending' and key_at <= now() - interval '23 hours' and claimed_at < now() - interval '10 minutes';
    update public.report_mail set status = 'unsure', error = coalesce(error, 'the server stopped while sending it')
      where status = 'sending' and key_at <= now() - interval '23 hours' and claimed_at < now() - interval '10 minutes';
  end if;
  return jsonb_build_object(
    'orgs', (select coalesce(jsonb_agg(o.id order by o.billing_changed_at, o.id), '[]'::jsonb) from public.organizations o
             where o.billing_status = 'locked' and o.billing_changed_at > now() - interval '30 days'),
    'mails', (select coalesce(jsonb_agg(jsonb_build_object('team', m.program_id, 'kind', m.kind, 'pitcher', m.pitcher_id, 'ref', m.ref) order by m.id), '[]'::jsonb)
              from public.report_mail m where m.status = 'sending' and m.claimed_at < now() - interval '10 minutes' and m.key_at > now() - interval '23 hours'),
    'unsure', a + b);
end $$;
revoke all on function public.pc_unfinished(boolean) from public, anon, authenticated;
grant execute on function public.pc_unfinished(boolean) to service_role;

-- The admin page's table of lapses: one being sent, or unsure, counts with the ones not sent yet.
create or replace function public.pc_admin_exports(org uuid, resend boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare o public.organizations%rowtype; r jsonb;
begin
  perform private.pc_admin(case when resend then 'resend_exports' else 'view_exports' end, org, '{}'::jsonb);
  select * into o from public.organizations where id = org;
  if o.id is null then raise exception 'no such organization' using errcode = 'P0002'; end if;
  if resend and o.billing_status <> 'locked' then raise exception 'only a locked organization''s exports are sent' using errcode = '22023'; end if;
  select jsonb_build_object('locked', o.billing_status = 'locked', 'lapses', coalesce((
    select jsonb_agg(jsonb_build_object('lapse_at', l.lapse_at, 'files', l.files, 'people', l.people, 'sent', l.sent, 'failed', l.failed,
      'no_provider', l.np, 'pending', l.pend) order by l.lapse_at desc)
    from (select x.lapse_at, count(distinct x.path) files, count(*) people, count(*) filter (where x.email_status = 'sent') sent,
            count(*) filter (where x.email_status = 'failed') failed, count(*) filter (where x.email_status = 'no_provider') np,
            count(*) filter (where x.email_status in ('pending', 'sending', 'unsure')) pend
          from public.exports x where x.org_id = org group by x.lapse_at order by x.lapse_at desc limit 10) l), '[]'::jsonb))
  into r;
  return r;
end $$;
