-- Demo store tables. Creates only demo_ objects; existing tables are not touched.
begin;
create table public.demo_businesses (
  slug text primary key, name_es text not null, name_en text not null,
  accent text not null, sort int not null default 0);
create table public.demo_services (
  id uuid primary key default gen_random_uuid(),
  business text not null references public.demo_businesses on delete cascade,
  name_es text not null, name_en text, price numeric(8,2) not null check (price >= 0),
  deposit numeric(8,2) not null default 0 check (deposit >= 0), sort int not null default 0,
  unique (business, sort));
create table public.demo_products (
  id uuid primary key default gen_random_uuid(),
  business text not null references public.demo_businesses on delete cascade,
  name_es text not null, name_en text, price numeric(8,2) not null check (price >= 0),
  stock int check (stock >= 0), sort int not null default 0, unique (business, sort));
-- Public display settings. Use fictional contact details only.
create table public.demo_settings (
  business text primary key references public.demo_businesses on delete cascade,
  info_name text not null default '', info_phone text not null default '',
  info_address text not null default '', accent text not null default '',
  coupon_code text not null default 'BIENVENIDO', coupon_pct int not null default 5 check (coupon_pct between 0 and 90),
  book_on boolean not null default true, shop_on boolean not null default true, chat_on boolean not null default true,
  offer_on boolean not null default true, offer_pct int not null default 10 check (offer_pct between 0 and 90),
  offer_text text not null default '', open_time time not null default '10:00', close_time time not null default '20:00',
  slot_gap int not null default 90 check (slot_gap >= 15), open_days int[] not null default '{2,3,4,5,6}',
  bot_name text not null, bot_tone text not null default 'friendly' check (bot_tone in ('friendly','formal')));
create table public.demo_knowledge (
  id uuid primary key default gen_random_uuid(),
  business text not null references public.demo_businesses on delete cascade,
  keywords text not null, answer text not null, sort int not null default 0, unique (business, sort));
-- Test records made by the admin only. No phone or address columns on purpose.
create table public.demo_bookings (
  id uuid primary key default gen_random_uuid(),
  business text not null references public.demo_businesses on delete cascade,
  service text not null, day date not null, slot time not null,
  deposit numeric(8,2) not null default 0, done boolean not null default false,
  created_at timestamptz not null default now());
create table public.demo_orders (
  id uuid primary key default gen_random_uuid(),
  business text not null references public.demo_businesses on delete cascade,
  items text not null, total numeric(10,2) not null, payment text not null,
  done boolean not null default false, created_at timestamptz not null default now());

-- Security: RLS everywhere; the public may only read catalog, settings and assistant answers.
-- Writes happen on the server with the service role, after the admin cookie check.
do $$
declare t text;
begin
  foreach t in array array['demo_businesses','demo_services','demo_products','demo_settings',
                           'demo_knowledge','demo_bookings','demo_orders'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    if t not in ('demo_bookings','demo_orders') then
      execute format('grant select on public.%I to anon, authenticated', t);
      execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_read', t);
    end if;
  end loop;
end $$;
commit;
notify pgrst, 'reload schema';
