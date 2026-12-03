create table if not exists profiles (
  id text primary key,
  phone text,
  name text,
  created_at timestamptz default now()
);

create table if not exists admins (firebase_uid text primary key);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price numeric(10,2) not null,
  category text,
  image_url text,
  active boolean default true,
  created_at timestamptz default now()
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  items jsonb not null,
  total numeric(10,2) not null,
  status text not null default 'placed'
    check (status in ('placed','completed','cancelled')),
  created_at timestamptz default now()
);

create table if not exists loyalty_cards (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  stamps int not null default 0,
  stamps_required int not null default 10,
  completed boolean not null default false,
  created_at timestamptz default now()
);

create table if not exists settings (key text primary key, value text not null);
insert into settings values ('stamps_required', '10')
on conflict (key) do nothing;

create or replace function public.current_uid() returns text
language sql stable as $$ select auth.jwt()->>'sub' $$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where firebase_uid = auth.jwt()->>'sub')
$$;

alter table profiles enable row level security;
alter table admins enable row level security;
alter table products enable row level security;
alter table orders enable row level security;
alter table loyalty_cards enable row level security;
alter table settings enable row level security;

drop policy if exists "products read" on products;
create policy "products read" on products for select using (active or public.is_admin());
drop policy if exists "products admin write" on products;
create policy "products admin write" on products for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "profile own read" on profiles;
create policy "profile own read" on profiles for select using (id = public.current_uid());
drop policy if exists "profile own insert" on profiles;
create policy "profile own insert" on profiles for insert with check (id = public.current_uid());
drop policy if exists "profile own update" on profiles;
create policy "profile own update" on profiles for update
  using (id = public.current_uid()) with check (id = public.current_uid());

drop policy if exists "orders read" on orders;
create policy "orders read" on orders for select
  using (user_id = public.current_uid() or public.is_admin());
drop policy if exists "orders insert own" on orders;
create policy "orders insert own" on orders for insert
  with check (user_id = public.current_uid() and status = 'placed');
drop policy if exists "orders admin update" on orders;
create policy "orders admin update" on orders for update
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "cards read" on loyalty_cards;
create policy "cards read" on loyalty_cards for select
  using (user_id = public.current_uid() or public.is_admin());

drop policy if exists "settings read" on settings;
create policy "settings read" on settings for select using (true);
drop policy if exists "settings admin write" on settings;
create policy "settings admin write" on settings for all
  using (public.is_admin()) with check (public.is_admin());

create or replace function public.apply_stamp() returns trigger
language plpgsql security definer set search_path = public as $$
declare card loyalty_cards; req int;
begin
  select coalesce((select value::int from settings where key = 'stamps_required'), 10) into req;
  if tg_op = 'INSERT' then
    select * into card from loyalty_cards
      where user_id = new.user_id and completed = false
      order by created_at desc limit 1;
    if not found then
      insert into loyalty_cards (user_id, stamps_required)
        values (new.user_id, req) returning * into card;
    end if;
    update loyalty_cards
      set stamps = stamps + 1,
          completed = (stamps + 1 >= stamps_required)
      where id = card.id;
  elsif tg_op = 'UPDATE' and new.status = 'cancelled' and old.status <> 'cancelled' then
    update loyalty_cards
      set stamps = greatest(stamps - 1, 0), completed = false
      where id = (select id from loyalty_cards
                  where user_id = new.user_id and stamps > 0
                  order by created_at desc limit 1);
  end if;
  return new;
end $$;

drop trigger if exists orders_stamp_ins on orders;
create trigger orders_stamp_ins after insert on orders
  for each row execute function public.apply_stamp();
drop trigger if exists orders_stamp_upd on orders;
create trigger orders_stamp_upd after update of status on orders
  for each row execute function public.apply_stamp();

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "admin manages product images" on storage.objects;
create policy "admin manages product images" on storage.objects for all
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());
