import { getSupabaseAuthClient } from "@/lib/supabase";

function getBearerToken(request: Request) {
  const authorization = request.headers.get("authorization") || "";

  if (!authorization.toLowerCase().startsWith("bearer ")) {
    return null;
  }

  return authorization.slice(7).trim();
}

export async function requireAuthenticatedUser(request: Request) {
  const accessToken = getBearerToken(request);

  if (!accessToken) {
    return {
      user: null,
      accessToken: null,
      error: "Please sign in to continue.",
      status: 401,
    };
  }

  const supabase = getSupabaseAuthClient(accessToken);

  if (!supabase) {
    return {
      user: null,
      accessToken: null,
      error: "Supabase is not configured for authenticated requests.",
      status: 500,
    };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(accessToken);

  if (error || !user) {
    return {
      user: null,
      accessToken: null,
      error: "Your session has expired. Please sign in again.",
      status: 401,
    };
  }

  return {
    user,
    accessToken,
    error: null,
    status: 200,
  };
}
