import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth";
import { getSupabaseAdminClient } from "@/lib/supabase";

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
};

type ProviderProfileRow = {
  id: string;
  user_id: string;
  business_name: string;
  category_id: string | null;
  location: string;
  bio: string;
  hourly_rate: number | string;
  is_verified: boolean;
};

function normalizeProfilePayload(payload: unknown) {
  const body = payload as Record<string, unknown>;

  return {
    business_name: String(body.business_name || "").trim(),
    category_id: body.category_id ? String(body.category_id) : null,
    location: String(body.location || "").trim(),
    bio: String(body.bio || "").trim(),
    hourly_rate: Number(body.hourly_rate || 0),
  };
}

function validateProfilePayload(profile: ReturnType<typeof normalizeProfilePayload>) {
  if (!profile.business_name) {
    return "Business name is required.";
  }

  if (!profile.category_id) {
    return "A category is required.";
  }

  if (!profile.location) {
    return "Location is required.";
  }

  if (!profile.bio) {
    return "Bio is required.";
  }

  if (!Number.isFinite(profile.hourly_rate) || profile.hourly_rate <= 0) {
    return "Hourly rate must be greater than 0.";
  }

  return null;
}

export async function GET(request: Request) {
  const authResult = await requireAuthenticatedUser(request);

  if (!authResult.user) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  const supabase = getSupabaseAdminClient();

  if (!supabase) {
    return NextResponse.json({ error: "Supabase admin access is not configured." }, { status: 500 });
  }

  const [{ data: categories }, { data: providerProfile }, { data: profile }] = await Promise.all([
    supabase.from("categories").select("id, name, slug").order("name"),
    supabase
      .from("provider_profiles")
      .select("id, user_id, business_name, category_id, location, bio, hourly_rate, is_verified")
      .eq("user_id", authResult.user.id)
      .maybeSingle(),
    supabase.from("profiles").select("id, full_name, role").eq("id", authResult.user.id).maybeSingle(),
  ]);

  return NextResponse.json({
    categories: ((categories as CategoryRow[] | null) ?? []).map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
    })),
    profile: providerProfile
      ? {
          ...(providerProfile as ProviderProfileRow),
          hourly_rate: Number((providerProfile as ProviderProfileRow).hourly_rate),
        }
      : null,
    account: profile,
  });
}

export async function POST(request: Request) {
  const authResult = await requireAuthenticatedUser(request);

  if (!authResult.user) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  const supabase = getSupabaseAdminClient();

  if (!supabase) {
    return NextResponse.json({ error: "Supabase admin access is not configured." }, { status: 500 });
  }

  const payload = normalizeProfilePayload(await request.json());
  const validationError = validateProfilePayload(payload);

  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const { data: existingProfile } = await supabase
    .from("provider_profiles")
    .select("id")
    .eq("user_id", authResult.user.id)
    .maybeSingle();

  if (existingProfile) {
    return NextResponse.json({ error: "A provider profile already exists for this account." }, { status: 409 });
  }

  const { data, error } = await supabase
    .from("provider_profiles")
    .insert({
      user_id: authResult.user.id,
      business_name: payload.business_name,
      category_id: payload.category_id,
      location: payload.location,
      bio: payload.bio,
      hourly_rate: payload.hourly_rate,
      is_verified: false,
    })
    .select("id, user_id, business_name, category_id, location, bio, hourly_rate, is_verified")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Unable to create provider profile." }, { status: 500 });
  }

  return NextResponse.json({
    profile: {
      ...(data as ProviderProfileRow),
      hourly_rate: Number((data as ProviderProfileRow).hourly_rate),
    },
  });
}

export async function PATCH(request: Request) {
  const authResult = await requireAuthenticatedUser(request);

  if (!authResult.user) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  const supabase = getSupabaseAdminClient();

  if (!supabase) {
    return NextResponse.json({ error: "Supabase admin access is not configured." }, { status: 500 });
  }

  const payload = normalizeProfilePayload(await request.json());
  const validationError = validateProfilePayload(payload);

  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("provider_profiles")
    .update({
      business_name: payload.business_name,
      category_id: payload.category_id,
      location: payload.location,
      bio: payload.bio,
      hourly_rate: payload.hourly_rate,
    })
    .eq("user_id", authResult.user.id)
    .select("id, user_id, business_name, category_id, location, bio, hourly_rate, is_verified")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Unable to update provider profile." }, { status: 500 });
  }

  return NextResponse.json({
    profile: {
      ...(data as ProviderProfileRow),
      hourly_rate: Number((data as ProviderProfileRow).hourly_rate),
    },
  });
}

export async function DELETE(request: Request) {
  const authResult = await requireAuthenticatedUser(request);

  if (!authResult.user) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  const supabase = getSupabaseAdminClient();

  if (!supabase) {
    return NextResponse.json({ error: "Supabase admin access is not configured." }, { status: 500 });
  }

  const { data: providerProfile } = await supabase
    .from("provider_profiles")
    .select("id")
    .eq("user_id", authResult.user.id)
    .maybeSingle();

  if (!providerProfile) {
    return NextResponse.json({ error: "No provider profile was found." }, { status: 404 });
  }

  const { count } = await supabase
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("provider_id", providerProfile.id);

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      { error: "This provider profile already has bookings, so it cannot be deleted." },
      { status: 409 },
    );
  }

  const { error } = await supabase
    .from("provider_profiles")
    .delete()
    .eq("id", providerProfile.id);

  if (error) {
    return NextResponse.json({ error: "Unable to delete provider profile." }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
