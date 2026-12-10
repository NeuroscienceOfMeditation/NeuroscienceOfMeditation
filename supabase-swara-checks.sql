-- Recent swara checks and course/book orders, for the small corner note
-- ("Someone near Pune checked their swara · 12 min ago") on the Mind Your Breath
-- and Courses & Books pages (swara-toast.js).
-- Run once in Supabase: Dashboard → SQL Editor → paste → Run.
--
-- Stores only: which side was flowing, the nearest city the visitor picked from
-- the page's own list (or nothing), and the time. No name, email, IP, device or ID.
-- Exact locations from "Use my location" are never stored.

create table if not exists public.swara_checks (
  id bigint generated always as identity primary key,
  side text not null check (side in ('ida', 'pingala', 'sushumna')),
  city text check (city is null or city in (
    'Delhi','Mumbai','Bengaluru','Kolkata','Chennai','Hyderabad','Pune','Ahmedabad',
    'Jaipur','Lucknow','Chandigarh','Rishikesh','Varanasi','Bhopal','Guwahati','Kochi',
    'Kathmandu','Dubai','Singapore','London','New York','San Francisco','Sydney')),
  created_at timestamptz not null default now()
);
create index if not exists swara_checks_created_at on public.swara_checks (created_at desc);

alter table public.swara_checks enable row level security;

-- Visitors can add a check. Nobody can read the table directly.
drop policy if exists "add a check" on public.swara_checks;
create policy "add a check" on public.swara_checks for insert to anon with check (created_at > now() - interval '1 minute');

-- Course and book orders, shown as "Someone near Delhi joined the Swar Yoga course".
-- There is no checkout on the site (orders are confirmed by email), so there is no
-- automatic event. Add a row yourself in Table Editor → public_orders once payment
-- has arrived AND the buyer said it's fine to mention. Never put a name here.
create table if not exists public.public_orders (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('course', 'book')),
  item text not null check (char_length(item) between 2 and 80),   -- e.g. 'Swar Yoga course'
  city text check (city is null or char_length(city) between 2 and 40),
  created_at timestamptz not null default now()
);
alter table public.public_orders enable row level security;
-- No policies: visitors can neither read nor add orders. Only the dashboard can.

-- The page reads only the latest few: swara checks from the last 3 days and
-- orders from the last 30, with time rounded to the minute.
create or replace function public.recent_site_activity()
returns table (kind text, side text, item text, city text, at timestamptz)
language sql stable security definer set search_path = public as $$
  (select 'swara'::text, side, null::text, city, date_trunc('minute', created_at)
     from public.swara_checks
    where created_at > now() - interval '3 days'
    order by created_at desc limit 10)
  union all
  (select kind, null::text, item, city, date_trunc('minute', created_at)
     from public.public_orders
    where created_at > now() - interval '30 days'
    order by created_at desc limit 6)
  order by 5 desc;
$$;
revoke all on function public.recent_site_activity() from public;
grant execute on function public.recent_site_activity() to anon, authenticated;

-- Example, after a confirmed order whose buyer agreed:
-- insert into public.public_orders (kind, item, city) values ('course', 'Swar Yoga course', 'Pune');

-- How many checks a day (last 30 days):
-- select date_trunc('day', created_at) d, side, count(*) from public.swara_checks
-- where created_at > now() - interval '30 days' group by 1, 2 order by 1 desc;
