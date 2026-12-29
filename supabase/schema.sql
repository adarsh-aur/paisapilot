create table public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  file_name text not null, source text not null check (source in ('upload','csv','sample')),
  status text not null check (status in ('processing','ready','partial','failed')),
  job_id text, bank_name text, opening_paise bigint, closing_paise bigint,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  document_id uuid not null,
  row_no int not null, txn_date date not null, description text not null,
  debit_paise bigint not null default 0 check (debit_paise >= 0),
  credit_paise bigint not null default 0 check (credit_paise >= 0),
  balance_paise bigint, category text not null, category_source text not null, confidence real,
  unique (document_id, row_no),
  foreign key (document_id, user_id) references public.documents(id, user_id) on delete cascade
);
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) <= 80), target_paise bigint not null check (target_paise > 0),
  saved_paise bigint not null default 0 check (saved_paise >= 0), target_date date,
  created_at timestamptz not null default now()
);

alter table public.documents enable row level security;
alter table public.transactions enable row level security;
alter table public.goals enable row level security;
create policy own_documents on public.documents for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_transactions on public.transactions for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_goals on public.goals for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.documents, public.transactions, public.goals to authenticated;

-- Credit protection. Edit the numbers in the table editor any time.
create table public.quota_limits (kind text primary key, per_user int not null, everyone int not null);
insert into public.quota_limits values
  ('extract_pages', 20, 150), ('chat', 30, 200), ('stt', 30, 200), ('tts_chars', 6000, 30000), ('prism', 10, 150);
create table public.usage_events (
  id bigint generated always as identity primary key, user_id uuid not null, kind text not null,
  units int not null, created_at timestamptz not null default now()
);
alter table public.quota_limits enable row level security;  -- no policies: browsers get nothing
alter table public.usage_events enable row level security;
grant select on public.quota_limits to service_role;
grant select, insert on public.usage_events to service_role;

create or replace function public.consume_quota(p_user uuid, p_kind text, p_units int)
returns boolean language plpgsql security definer set search_path = '' as $$
declare l public.quota_limits; mine bigint; total bigint;
begin
  if p_units <= 0 then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_kind));
  select * into l from public.quota_limits where kind = p_kind;
  if not found then return false; end if;
  select coalesce(sum(units) filter (where user_id = p_user), 0), coalesce(sum(units), 0) into mine, total
    from public.usage_events where kind = p_kind and created_at > now() - interval '1 day';
  if mine + p_units > l.per_user or total + p_units > l.everyone then return false; end if;
  insert into public.usage_events (user_id, kind, units) values (p_user, p_kind, p_units);
  return true;
end $$;
revoke all on function public.consume_quota(uuid, text, int) from public, anon, authenticated;
grant execute on function public.consume_quota(uuid, text, int) to service_role;
