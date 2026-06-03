create extension if not exists "uuid-ossp";

create type user_role as enum ('customer', 'provider', 'admin');
create type booking_status as enum ('pending', 'confirmed', 'completed', 'cancelled');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role user_role not null default 'customer',
  avatar_url text,
  created_at timestamptz not null default now()
);

create table categories (
  id uuid primary key default uuid_generate_v4(),
  name text not null unique,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table provider_profiles (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  business_name text not null,
  category_id uuid references categories(id),
  location text not null,
  bio text not null,
  hourly_rate numeric(10,2) not null,
  is_verified boolean not null default false,
  created_at timestamptz not null default now()
);

create table services (
  id uuid primary key default uuid_generate_v4(),
  provider_id uuid not null references provider_profiles(id) on delete cascade,
  name text not null,
  description text,
  duration_minutes int not null default 60,
  price numeric(10,2) not null,
  created_at timestamptz not null default now()
);

create table availability_slots (
  id uuid primary key default uuid_generate_v4(),
  provider_id uuid not null references provider_profiles(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  is_available boolean not null default true
);

create table bookings (
  id uuid primary key default uuid_generate_v4(),
  customer_id uuid not null references profiles(id),
  provider_id uuid not null references provider_profiles(id),
  service_id uuid not null references services(id),
  booking_date timestamptz not null,
  status booking_status not null default 'pending',
  total_amount numeric(10,2) not null,
  created_at timestamptz not null default now()
);

create table payments (
  id uuid primary key default uuid_generate_v4(),
  booking_id uuid not null references bookings(id) on delete cascade,
  stripe_session_id text,
  amount numeric(10,2) not null,
  currency text not null default 'AUD',
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table reviews (
  id uuid primary key default uuid_generate_v4(),
  booking_id uuid not null references bookings(id) on delete cascade,
  customer_id uuid not null references profiles(id),
  provider_id uuid not null references provider_profiles(id),
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

create table messages (
  id uuid primary key default uuid_generate_v4(),
  booking_id uuid references bookings(id) on delete cascade,
  sender_id uuid not null references profiles(id),
  receiver_id uuid not null references profiles(id),
  message text not null,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    case
      when new.raw_user_meta_data ->> 'role' in ('customer', 'provider', 'admin')
        then (new.raw_user_meta_data ->> 'role')::user_role
      else 'customer'::user_role
    end
  )
  on conflict (id) do update
    set full_name = excluded.full_name,
        role = excluded.role;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table profiles enable row level security;
alter table categories enable row level security;
alter table provider_profiles enable row level security;
alter table services enable row level security;
alter table availability_slots enable row level security;
alter table bookings enable row level security;
alter table payments enable row level security;
alter table reviews enable row level security;
alter table messages enable row level security;

create policy "Profiles are viewable by owner" on profiles for select using (auth.uid() = id);
create policy "Users can insert own profile" on profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);
create policy "Categories are publicly readable" on categories for select using (true);
create policy "Providers are publicly readable" on provider_profiles for select using (true);
create policy "Providers can create own profile" on provider_profiles for insert with check (auth.uid() = user_id);
create policy "Providers can update own profile" on provider_profiles for update using (auth.uid() = user_id);
create policy "Providers can delete own profile" on provider_profiles for delete using (auth.uid() = user_id);
create policy "Services are publicly readable" on services for select using (true);
create policy "Providers can create own services" on services
  for insert
  with check (
    exists (
      select 1
      from provider_profiles
      where provider_profiles.id = services.provider_id
        and provider_profiles.user_id = auth.uid()
    )
  );
create policy "Providers can update own services" on services
  for update
  using (
    exists (
      select 1
      from provider_profiles
      where provider_profiles.id = services.provider_id
        and provider_profiles.user_id = auth.uid()
    )
  );
create policy "Providers can delete own services" on services
  for delete
  using (
    exists (
      select 1
      from provider_profiles
      where provider_profiles.id = services.provider_id
        and provider_profiles.user_id = auth.uid()
    )
  );
create policy "Availability is publicly readable" on availability_slots for select using (true);
create policy "Providers can manage own availability" on availability_slots
  for all
  using (
    exists (
      select 1
      from provider_profiles
      where provider_profiles.id = availability_slots.provider_id
        and provider_profiles.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from provider_profiles
      where provider_profiles.id = availability_slots.provider_id
        and provider_profiles.user_id = auth.uid()
    )
  );
create policy "Customers can view own bookings" on bookings for select using (auth.uid() = customer_id);
create policy "Customers can create own bookings" on bookings for insert with check (auth.uid() = customer_id);
create policy "Providers can view bookings for their profile" on bookings
  for select
  using (
    exists (
      select 1
      from provider_profiles
      where provider_profiles.id = bookings.provider_id
        and provider_profiles.user_id = auth.uid()
    )
  );
create policy "Customers can view own payments" on payments
  for select
  using (
    exists (
      select 1
      from bookings
      where bookings.id = payments.booking_id
        and bookings.customer_id = auth.uid()
    )
  );
create policy "Providers can view payments for their bookings" on payments
  for select
  using (
    exists (
      select 1
      from bookings
      join provider_profiles on provider_profiles.id = bookings.provider_id
      where bookings.id = payments.booking_id
        and provider_profiles.user_id = auth.uid()
    )
  );
