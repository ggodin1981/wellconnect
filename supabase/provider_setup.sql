-- Use this after a provider signs up through the app.
-- Replace the placeholder UUID values with real IDs from your Supabase project.

-- 1. Find the provider user's profile row.
select id, full_name, role
from profiles
order by created_at desc;

-- 2. Find a category ID to attach to the provider profile.
select id, name, slug
from categories
order by name;

-- 3. Create the provider profile.
insert into provider_profiles (
  user_id,
  business_name,
  category_id,
  location,
  bio,
  hourly_rate,
  is_verified
)
values (
  'replace-with-profile-id',
  'Harbor Wellness Studio',
  'replace-with-category-id',
  'Sydney, AU',
  'Holistic coaching, mindfulness, and lifestyle support for busy professionals.',
  85.00,
  true
);

-- 4. Confirm the provider profile ID that was created.
select id, user_id, business_name
from provider_profiles
order by created_at desc;

-- 5. Add at least one service so checkout can create bookings.
insert into services (
  provider_id,
  name,
  description,
  duration_minutes,
  price
)
values (
  'replace-with-provider-profile-id',
  'Mindfulness Reset Session',
  'A guided coaching and mindfulness session for stress reduction and routine planning.',
  60,
  85.00
);
