-- SpendWise: remove an older/partial schema so 0001_init.sql can run cleanly.
--
-- WARNING: this permanently deletes every row in these tables, for all users.
-- Auth users (logins) are NOT deleted.
--
-- Run this whole file in the Supabase SQL Editor, then run migrations/0001_init.sql.

drop view if exists public.account_balances cascade;

drop table if exists public.transactions cascade;
drop table if exists public.recurring_transactions cascade;
drop table if exists public.budgets cascade;
drop table if exists public.goals cascade;
drop table if exists public.categories cascade;
drop table if exists public.accounts cascade;
drop table if exists public.profiles cascade;

drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user() cascade;
drop function if exists public.seed_user(uuid, text) cascade;
drop function if exists public.process_recurring() cascade;
drop function if exists public.period_totals(date, date, text) cascade;
drop function if exists public.category_totals(date, date, text) cascade;

-- Afterwards, check for leftover triggers on auth.users from the old schema.
-- Anything listed here other than SpendWise's own trigger may break sign-ups:
--   select tgname, tgfoid::regproc from pg_trigger
--   where tgrelid = 'auth.users'::regclass and not tgisinternal;
