-- Go-live fix 5 (Dec 23, 2026): one open Checkout per organization, so two tabs can't both be paid. The website keeps the
-- id of the Checkout it opened last; the next click goes back to that one, or closes it before opening another
-- (web/lib/billing.ts). Server only: the ids never reach a browser.
create table private.open_checkouts (
  org_id uuid primary key references public.organizations (id) on delete cascade,
  session_id text not null check (session_id ~ '^cs_[A-Za-z0-9_]{1,200}$'),
  at timestamptz not null default now()
);
revoke all on private.open_checkouts from public, anon, authenticated;

create function public.pc_checkout_open(org uuid) returns text
language sql stable security definer set search_path = '' as $$
  select c.session_id from private.open_checkouts c where c.org_id = org
$$;

-- Keep "fresh" as the organization's Checkout, but only if the one kept is still "was" (null: none). Answers the one
-- that is kept: when two clicks arrive together, one of them gets the other's id back and closes its own.
create function public.pc_checkout_keep(org uuid, was text, fresh text) returns text
language plpgsql security definer set search_path = '' as $$
declare now_kept text;
begin
  perform 1 from public.organizations o where o.id = org for update;
  if not found then raise exception 'no such organization' using errcode = 'P0002'; end if;
  select c.session_id into now_kept from private.open_checkouts c where c.org_id = org;
  if now_kept is distinct from was then return now_kept; end if;
  insert into private.open_checkouts (org_id, session_id) values (org, fresh)
  on conflict (org_id) do update set session_id = excluded.session_id, at = now();
  return fresh;
end $$;
revoke all on function public.pc_checkout_open(uuid), public.pc_checkout_keep(uuid, text, text) from public, anon, authenticated;
grant execute on function public.pc_checkout_open(uuid), public.pc_checkout_keep(uuid, text, text) to service_role;
