import { categories as mockCategories, providers as mockProviders } from "@/lib/mock-data";
import { getSupabasePublicClient, isSupabaseConfigured } from "@/lib/supabase";
import type { Provider } from "@/types/provider";

const categoryImages: Record<string, string> = {
  Coaching: "https://images.unsplash.com/photo-1551836022-deb4988cc6c0?q=80&w=800&auto=format&fit=crop",
  Nutrition: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=800&auto=format&fit=crop",
  Yoga: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?q=80&w=800&auto=format&fit=crop",
  Massage: "https://images.unsplash.com/photo-1518611012118-696072aa579a?q=80&w=800&auto=format&fit=crop",
  Therapy: "https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=800&auto=format&fit=crop",
  Fitness: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=800&auto=format&fit=crop",
};

type ProviderFilters = {
  category?: string;
  location?: string;
  query?: string;
};

type ProviderProfileRow = {
  id: string;
  business_name: string;
  location: string;
  bio: string;
  hourly_rate: number | string;
  is_verified: boolean;
  category_id: string | null;
};

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
};

type ServiceRow = {
  id: string;
  provider_id: string;
  name: string;
  price: number | string;
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildRole(category: string) {
  if (category === "Yoga") return "Yoga & Mindfulness Trainer";
  if (category === "Nutrition") return "Nutrition Specialist";
  if (category === "Coaching") return "Holistic Wellness Coach";

  return `${category} Specialist`;
}

function normalizePrice(value: number | string | null | undefined, fallback: number) {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  return fallback;
}

function matchesFilters(provider: Provider, filters: ProviderFilters) {
  const query = filters.query?.trim().toLowerCase();
  const location = filters.location?.trim().toLowerCase();
  const category = filters.category?.trim().toLowerCase();

  const matchesQuery = !query || [provider.name, provider.role, provider.category, provider.bio]
    .some((value) => value.toLowerCase().includes(query));
  const matchesLocation = !location || provider.location.toLowerCase().includes(location);
  const matchesCategory = !category || provider.category.toLowerCase() === category;

  return matchesQuery && matchesLocation && matchesCategory;
}

async function fetchProvidersFromSupabase() {
  const supabase = getSupabasePublicClient();

  if (!isSupabaseConfigured || !supabase) {
    return null;
  }

  const [{ data: providerRows, error: providerError }, { data: categoryRows, error: categoryError }, { data: serviceRows, error: serviceError }] = await Promise.all([
    supabase.from("provider_profiles").select("id, business_name, location, bio, hourly_rate, is_verified, category_id"),
    supabase.from("categories").select("id, name, slug").order("name"),
    supabase.from("services").select("id, provider_id, name, price").order("created_at"),
  ]);

  if (providerError || categoryError || serviceError || !providerRows) {
    return null;
  }

  const categoriesById = new Map<string, CategoryRow>(
    ((categoryRows as CategoryRow[] | null) ?? []).map((category) => [category.id, category]),
  );
  const servicesByProviderId = new Map<string, ServiceRow[]>();

  for (const service of (serviceRows as ServiceRow[] | null) ?? []) {
    const existing = servicesByProviderId.get(service.provider_id) ?? [];
    existing.push(service);
    servicesByProviderId.set(service.provider_id, existing);
  }

  const providers = (providerRows as ProviderProfileRow[]).map((row) => {
    const category = row.category_id ? categoriesById.get(row.category_id) : null;
    const services = servicesByProviderId.get(row.id) ?? [];
    const firstService = services[0];
    const categoryName = category?.name ?? "Wellness";
    const price = normalizePrice(firstService?.price, normalizePrice(row.hourly_rate, 0));

    return {
      id: row.id,
      slug: slugify(row.business_name) || row.id,
      name: row.business_name,
      role: buildRole(categoryName),
      location: row.location,
      rating: row.is_verified ? 4.9 : 4.7,
      price,
      category: categoryName,
      image: categoryImages[categoryName] ?? categoryImages.Coaching,
      bio: row.bio,
      serviceId: firstService?.id,
      serviceName: firstService?.name ?? `${categoryName} Session`,
      verified: row.is_verified,
    } satisfies Provider;
  });

  const categories = ((categoryRows as CategoryRow[] | null) ?? []).map((category) => category.name);

  return { categories, providers };
}

export async function getCategories() {
  const data = await fetchProvidersFromSupabase();
  return data?.categories.length ? data.categories : mockCategories;
}

export async function getProviders(filters: ProviderFilters = {}) {
  const data = await fetchProvidersFromSupabase();
  const providers = data?.providers ?? mockProviders;
  return providers.filter((provider) => matchesFilters(provider, filters));
}

export async function getFeaturedProviders() {
  const providers = await getProviders();
  return providers.slice(0, 3);
}

export async function getProviderById(providerId?: string) {
  const providers = await getProviders();
  if (!providerId) return providers[0];

  return providers.find((provider) => provider.id === providerId) ?? providers[0];
}

export async function getProviderBySlug(slugOrId: string) {
  const providers = await getProviders();
  return providers.find((provider) => provider.slug === slugOrId || provider.id === slugOrId) ?? null;
}
