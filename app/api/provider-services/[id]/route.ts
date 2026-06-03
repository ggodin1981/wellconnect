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

async function getOwnedService(serviceId: string, userId: string) {
  const supabase = getSupabaseAdminClient();

  if (!supabase) {
    return { supabase: null, service: null, error: "Supabase admin access is not configured." };
  }

  const { data: providerProfile } = await supabase
    .from("provider_profiles")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();

  if (!providerProfile) {
    return { supabase, service: null, error: "No provider profile was found for this account." };
  }

  const { data: service } = await supabase
    .from("services")
    .select("id, provider_id, name, description, duration_minutes, price")
    .eq("provider_id", providerProfile.id)
    .eq("id", serviceId)
    .maybeSingle();

  return {
    supabase,
    service: service as ServiceRow | null,
    error: null,
  };
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const authResult = await requireAuthenticatedUser(request);

  if (!authResult.user) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  const { id } = await context.params;
  const { supabase, service, error: ownershipError } = await getOwnedService(id, authResult.user.id);

  if (ownershipError || !supabase) {
    return NextResponse.json({ error: ownershipError || "Supabase admin access is not configured." }, { status: 400 });
  }

  if (!service) {
    return NextResponse.json({ error: "Service not found." }, { status: 404 });
  }

  const payload = normalizeServicePayload(await request.json());
  const validationError = validateServicePayload(payload);

  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("services")
    .update({
      name: payload.name,
      description: payload.description || null,
      duration_minutes: payload.duration_minutes,
      price: payload.price,
    })
    .eq("id", service.id)
    .select("id, provider_id, name, description, duration_minutes, price")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Unable to update service." }, { status: 500 });
  }

  return NextResponse.json({
    item: {
      ...(data as ServiceRow),
      price: Number((data as ServiceRow).price),
    },
  });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const authResult = await requireAuthenticatedUser(request);

  if (!authResult.user) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  const { id } = await context.params;
  const { supabase, service, error: ownershipError } = await getOwnedService(id, authResult.user.id);

  if (ownershipError || !supabase) {
    return NextResponse.json({ error: ownershipError || "Supabase admin access is not configured." }, { status: 400 });
  }

  if (!service) {
    return NextResponse.json({ error: "Service not found." }, { status: 404 });
  }

  const { count } = await supabase
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("service_id", service.id);

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      { error: "This service already has bookings, so it cannot be deleted." },
      { status: 409 },
    );
  }

  const { error } = await supabase
    .from("services")
    .delete()
    .eq("id", service.id);

  if (error) {
    return NextResponse.json({ error: "Unable to delete service." }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
