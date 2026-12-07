-- SpendWise schema
-- Run this whole file once in the Supabase SQL editor (Dashboard → SQL Editor → New query).
-- It expects the tables not to exist yet. If an older schema is present, run ../reset.sql first.

-- ─────────────────────────────────────────────────────────────
-- Tables
-- ─────────────────────────────────────────────────────────────

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  currency    text not null default 'INR',
  created_at  timestamptz not null default now()
);

create table public.accounts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name             text not null check (char_length(name) between 1 and 60),
  type             text not null default 'cash' check (type in ('cash', 'bank', 'card', 'wallet')),
  opening_balance  numeric(14, 2) not null default 0,
  color            text not null default '#2563eb',
  archived         boolean not null default false,
  created_at       timestamptz not null default now()
);

create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 40),
  type        text not null check (type in ('income', 'expense')),
  icon        text not null default 'circle',
  color       text not null default '#64748b',
  created_at  timestamptz not null default now(),
  unique (user_id, name, type)
);

create table public.recurring_transactions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  account_id   uuid not null references public.accounts (id) on delete restrict,
  category_id  uuid not null references public.categories (id) on delete restrict,
  type         text not null check (type in ('income', 'expense')),
  amount       numeric(14, 2) not null check (amount > 0),
  note         text,
  frequency    text not null check (frequency in ('daily', 'weekly', 'monthly', 'yearly')),
  start_date   date not null default current_date,
  end_date     date,
  next_run     date not null,
  active       boolean not null default true,
  created_at   timestamptz not null default now()
);

create table public.transactions (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null default auth.uid() references auth.users (id) on delete cascade,
  account_id           uuid not null references public.accounts (id) on delete restrict,
  category_id          uuid references public.categories (id) on delete restrict,
  type                 text not null check (type in ('income', 'expense', 'transfer')),
  amount               numeric(14, 2) not null check (amount > 0),
  date                 date not null default current_date,
  note                 text,
  transfer_account_id  uuid references public.accounts (id) on delete restrict,
  recurring_id         uuid references public.recurring_transactions (id) on delete set null,
  created_at           timestamptz not null default now(),
  -- income/expense need a category; transfers need a different destination account
  constraint transactions_shape check (
    (type in ('income', 'expense') and category_id is not null and transfer_account_id is null)
    or
    (type = 'transfer' and transfer_account_id is not null and transfer_account_id <> account_id)
  )
);

create index transactions_user_date_idx on public.transactions (user_id, date desc);
create index transactions_user_category_idx on public.transactions (user_id, category_id);
create index transactions_account_idx on public.transactions (account_id);
create index transactions_transfer_account_idx on public.transactions (transfer_account_id);

create table public.budgets (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category_id  uuid not null references public.categories (id) on delete cascade,
  month        date not null check (extract(day from month) = 1),
  amount       numeric(14, 2) not null check (amount > 0),
  created_at   timestamptz not null default now(),
  unique (user_id, category_id, month)
);

create table public.goals (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name           text not null check (char_length(name) between 1 and 60),
  target_amount  numeric(14, 2) not null check (target_amount > 0),
  saved_amount   numeric(14, 2) not null default 0 check (saved_amount >= 0),
  deadline       date,
  color          text not null default '#16a34a',
  created_at     timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────
-- Row level security: every row belongs to exactly one user
-- ─────────────────────────────────────────────────────────────

alter table public.profiles enable row level security;
create policy "profiles_own" on public.profiles
  for all to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

do $$
declare t text;
begin
  foreach t in array array['accounts', 'categories', 'recurring_transactions', 'transactions', 'budgets', 'goals']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy %I on public.%I for all to authenticated
         using (user_id = (select auth.uid()))
         with check (user_id = (select auth.uid()))',
      t || '_own', t
    );
  end loop;
end $$;

-- ─────────────────────────────────────────────────────────────
-- Balances per account (respects RLS of the caller)
-- ─────────────────────────────────────────────────────────────

create or replace view public.account_balances
with (security_invoker = true) as
select
  a.id,
  a.user_id,
  a.name,
  a.type,
  a.color,
  a.archived,
  a.opening_balance,
  a.created_at,
  a.opening_balance
    + coalesce((
        select sum(case when t.type = 'income' then t.amount else -t.amount end)
        from public.transactions t
        where t.account_id = a.id
      ), 0)
    + coalesce((
        select sum(t.amount)
        from public.transactions t
        where t.transfer_account_id = a.id and t.type = 'transfer'
      ), 0) as balance
from public.accounts a;

-- ─────────────────────────────────────────────────────────────
-- New user bootstrap: profile, default account, default categories
-- ─────────────────────────────────────────────────────────────

-- Seeds one user's profile, Cash account and default categories.
-- Not callable by clients (execute is revoked below).
create or replace function public.seed_user(p_id uuid, p_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (p_id, p_name);

  insert into public.accounts (user_id, name, type, color)
  values (p_id, 'Cash', 'cash', '#16a34a');

  insert into public.categories (user_id, name, type, icon, color) values
    (p_id, 'Food & Dining',  'expense', 'utensils',       '#f97316'),
    (p_id, 'Transport',      'expense', 'car',            '#0ea5e9'),
    (p_id, 'Shopping',       'expense', 'shopping-bag',   '#ec4899'),
    (p_id, 'Bills & Utilities','expense','receipt',       '#eab308'),
    (p_id, 'Rent',           'expense', 'home',           '#8b5cf6'),
    (p_id, 'Health',         'expense', 'heart-pulse',    '#ef4444'),
    (p_id, 'Entertainment',  'expense', 'film',           '#14b8a6'),
    (p_id, 'Education',      'expense', 'graduation-cap', '#6366f1'),
    (p_id, 'Other',          'expense', 'circle',         '#64748b'),
    (p_id, 'Salary',         'income',  'briefcase',      '#16a34a'),
    (p_id, 'Freelance',      'income',  'laptop',         '#0d9488'),
    (p_id, 'Investments',    'income',  'trending-up',    '#2563eb'),
    (p_id, 'Gifts',          'income',  'gift',           '#db2777'),
    (p_id, 'Other',          'income',  'circle',         '#64748b');

end;
$$;

revoke execute on function public.seed_user(uuid, text) from public, anon, authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.seed_user(new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill users who signed up before this migration ran.
select public.seed_user(u.id, u.raw_user_meta_data ->> 'full_name')
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- ─────────────────────────────────────────────────────────────
-- Recurring transactions: materialise everything due up to today
-- for the calling user. Returns the number of rows created.
-- ─────────────────────────────────────────────────────────────

create or replace function public.process_recurring()
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  r        public.recurring_transactions%rowtype;
  d        date;
  created  integer := 0;
  step     integer;
begin
  for r in
    select * from public.recurring_transactions
    where user_id = auth.uid() and active and next_run <= current_date
    for update
  loop
    d := r.next_run;
    while d <= current_date and (r.end_date is null or d <= r.end_date) loop
      insert into public.transactions (user_id, account_id, category_id, type, amount, date, note, recurring_id)
      values (r.user_id, r.account_id, r.category_id, r.type, r.amount, d, r.note, r.id);
      created := created + 1;

      -- monthly/yearly steps are computed from start_date so the 31st stays the 31st
      if r.frequency = 'daily' then
        d := d + 1;
      elsif r.frequency = 'weekly' then
        d := d + 7;
      elsif r.frequency = 'monthly' then
        -- smallest k with start_date + k months strictly after d
        step := greatest(1, ((extract(year from d) - extract(year from r.start_date)) * 12
                 + extract(month from d) - extract(month from r.start_date))::int);
        while (r.start_date + make_interval(months => step))::date <= d loop
          step := step + 1;
        end loop;
        d := (r.start_date + make_interval(months => step))::date;
      else
        step := greatest(1, (extract(year from d) - extract(year from r.start_date))::int);
        while (r.start_date + make_interval(years => step))::date <= d loop
          step := step + 1;
        end loop;
        d := (r.start_date + make_interval(years => step))::date;
      end if;
    end loop;

    update public.recurring_transactions
    set next_run = d,
        active = (r.end_date is null or d <= r.end_date)
    where id = r.id;
  end loop;

  return created;
end;
$$;

grant execute on function public.process_recurring() to authenticated;

-- ─────────────────────────────────────────────────────────────
-- Reporting helpers (security invoker → RLS limits rows to caller)
-- ─────────────────────────────────────────────────────────────

-- Income / expense totals bucketed by day, week or month.
create or replace function public.period_totals(p_from date, p_to date, p_bucket text default 'month')
returns table (bucket date, income numeric, expense numeric)
language sql
stable
security invoker
set search_path = public
as $$
  select
    date_trunc(p_bucket, t.date)::date as bucket,
    coalesce(sum(t.amount) filter (where t.type = 'income'), 0)  as income,
    coalesce(sum(t.amount) filter (where t.type = 'expense'), 0) as expense
  from public.transactions t
  where t.user_id = auth.uid()
    and t.date between p_from and p_to
    and t.type in ('income', 'expense')
    and p_bucket in ('day', 'week', 'month', 'year')
  group by 1
  order by 1;
$$;

-- Totals per category for income or expense in a date range.
create or replace function public.category_totals(p_from date, p_to date, p_type text default 'expense')
returns table (category_id uuid, name text, icon text, color text, total numeric, tx_count bigint)
language sql
stable
security invoker
set search_path = public
as $$
  select c.id, c.name, c.icon, c.color, sum(t.amount) as total, count(*) as tx_count
  from public.transactions t
  join public.categories c on c.id = t.category_id
  where t.user_id = auth.uid()
    and t.type = p_type
    and t.date between p_from and p_to
  group by c.id, c.name, c.icon, c.color
  order by total desc;
$$;

grant execute on function public.period_totals(date, date, text) to authenticated;
grant execute on function public.category_totals(date, date, text) to authenticated;
