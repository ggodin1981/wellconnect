import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth";
import { getSupabaseAdminClient } from "@/lib/supabase";

type ServiceRow = {
  id: string;
  provider_id: string;
  name: string;
  description: string | null;
  duration_minutes: number;
  price: number | string;
};

function normalizeServicePayload(payload: unknown) {
  const body = payload as Record<string, unknown>;

  return {
    name: String(body.name || "").trim(),
    description: String(body.description || "").trim(),
    duration_minutes: Number(body.duration_minutes || 60),
    price: Number(body.price || 0),
  };
}

function validateServicePayload(service: ReturnType<typeof normalizeServicePayload>) {
  if (!service.name) {
    return "Service name is required.";
  }

  if (!Number.isFinite(service.duration_minutes) || service.duration_minutes <= 0) {
    return "Duration must be greater than 0 minutes.";
  }

  if (!Number.isFinite(service.price) || service.price <= 0) {
    return "Price must be greater than 0.";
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

  const { data: providerProfile } = await supabase
    .from("provider_profiles")
    .select("id")
    .eq("user_id", authResult.user.id)
    .maybeSingle();

  if (!providerProfile) {
    return NextResponse.json({ items: [] });
  }

  const { data: services, error } = await supabase
    .from("services")
    .select("id, provider_id, name, description, duration_minutes, price")
    .eq("provider_id", providerProfile.id)
    .order("created_at");

  if (error) {
    return NextResponse.json({ error: "Unable to load services." }, { status: 500 });
  }

  return NextResponse.json({
    items: ((services as ServiceRow[] | null) ?? []).map((service) => ({
      ...service,
      price: Number(service.price),
    })),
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

  const { data: providerProfile } = await supabase
    .from("provider_profiles")
    .select("id")
    .eq("user_id", authResult.user.id)
    .maybeSingle();

  if (!providerProfile) {
    return NextResponse.json({ error: "Create your provider profile before adding services." }, { status: 400 });
  }

  const payload = normalizeServicePayload(await request.json());
  const validationError = validateServicePayload(payload);

  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("services")
    .insert({
      provider_id: providerProfile.id,
      name: payload.name,
      description: payload.description || null,
      duration_minutes: payload.duration_minutes,
      price: payload.price,
    })
    .select("id, provider_id, name, description, duration_minutes, price")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Unable to create service." }, { status: 500 });
  }

  return NextResponse.json({
    item: {
      ...(data as ServiceRow),
      price: Number((data as ServiceRow).price),
    },
  });
}
