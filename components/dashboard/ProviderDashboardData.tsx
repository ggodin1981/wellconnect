"use client";

import { useEffect, useState } from "react";
import { formatBookingDate } from "@/lib/booking";
import { getBrowserSupabaseClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type ProviderDashboardResponse = {
  providerName: string | null;
  stats: {
    bookings: number;
    revenue: number;
    confirmed: number;
    pending: number;
  };
  recentBookings: Array<{
    id: string;
    bookingDate: string;
    status: string;
    totalAmount: number;
    customerName: string;
    serviceName: string;
  }>;
  missingProviderProfile: boolean;
};

type Category = {
  id: string;
  name: string;
  slug: string;
};

type ProviderProfile = {
  id: string;
  user_id: string;
  business_name: string;
  category_id: string | null;
  location: string;
  bio: string;
  hourly_rate: number;
  is_verified: boolean;
};

type ProviderService = {
  id: string;
  provider_id: string;
  name: string;
  description: string | null;
  duration_minutes: number;
  price: number;
};

type AccountProfile = {
  id: string;
  full_name: string;
  role: string;
};

type ProfileFormState = {
  business_name: string;
  category_id: string;
  location: string;
  bio: string;
  hourly_rate: string;
};

type ServiceFormState = {
  id: string | null;
  name: string;
  description: string;
  duration_minutes: string;
  price: string;
};

const emptyProfileForm: ProfileFormState = {
  business_name: "",
  category_id: "",
  location: "",
  bio: "",
  hourly_rate: "",
};

const emptyServiceForm: ServiceFormState = {
  id: null,
  name: "",
  description: "",
  duration_minutes: "60",
  price: "",
};

async function getAccessTokenOrThrow() {
  const supabase = getBrowserSupabaseClient();

  if (!supabase) {
    throw new Error("Supabase is not configured yet.");
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    throw new Error("Sign in with a provider account to see the dashboard.");
  }

  return session.access_token;
}

async function fetchProviderWorkspace(accessToken: string) {
  const headers = {
    Authorization: `Bearer ${accessToken}`,
  };

  const [dashboardResponse, profileResponse, servicesResponse] = await Promise.all([
    fetch("/api/provider-dashboard", { headers }),
    fetch("/api/provider-profile", { headers }),
    fetch("/api/provider-services", { headers }),
  ]);

  const [dashboardData, profileData, servicesData] = await Promise.all([
    dashboardResponse.json(),
    profileResponse.json(),
    servicesResponse.json(),
  ]);

  if (!dashboardResponse.ok) {
    throw new Error(dashboardData.error || "Unable to load the provider dashboard.");
  }

  if (!profileResponse.ok) {
    throw new Error(profileData.error || "Unable to load the provider profile.");
  }

  if (!servicesResponse.ok) {
    throw new Error(servicesData.error || "Unable to load services.");
  }

  return {
    dashboard: dashboardData as ProviderDashboardResponse,
    account: (profileData.account ?? null) as AccountProfile | null,
    categories: (profileData.categories ?? []) as Category[],
    profile: (profileData.profile ?? null) as ProviderProfile | null,
    services: (servicesData.items ?? []) as ProviderService[],
  };
}

export function ProviderDashboardData() {
  const [dashboard, setDashboard] = useState<ProviderDashboardResponse | null>(null);
  const [account, setAccount] = useState<AccountProfile | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [profile, setProfile] = useState<ProviderProfile | null>(null);
  const [services, setServices] = useState<ProviderService[]>([]);
  const [profileForm, setProfileForm] = useState<ProfileFormState>(emptyProfileForm);
  const [serviceForm, setServiceForm] = useState<ServiceFormState>(emptyServiceForm);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingService, setIsSavingService] = useState(false);
  const [isDeletingProfile, setIsDeletingProfile] = useState(false);
  const [deletingServiceId, setDeletingServiceId] = useState<string | null>(null);

  function syncProfileForm(nextProfile: ProviderProfile | null) {
    if (!nextProfile) {
      setProfileForm(emptyProfileForm);
      return;
    }

    setProfileForm({
      business_name: nextProfile.business_name,
      category_id: nextProfile.category_id ?? "",
      location: nextProfile.location,
      bio: nextProfile.bio,
      hourly_rate: String(nextProfile.hourly_rate),
    });
  }

  function applyWorkspaceData(workspace: Awaited<ReturnType<typeof fetchProviderWorkspace>>) {
    setDashboard(workspace.dashboard);
    setAccount(workspace.account);
    setCategories(workspace.categories);
    setProfile(workspace.profile);
    setServices(workspace.services);
    syncProfileForm(workspace.profile);
  }

  async function loadDashboardData() {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const accessToken = await getAccessTokenOrThrow();
      const workspace = await fetchProviderWorkspace(accessToken);
      applyWorkspaceData(workspace);
      setSuccessMessage("");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to load the provider workspace.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    let ignore = false;

    async function loadInitialData() {
      try {
        const accessToken = await getAccessTokenOrThrow();
        const workspace = await fetchProviderWorkspace(accessToken);

        if (ignore) {
          return;
        }

        setDashboard(workspace.dashboard);
        setAccount(workspace.account);
        setCategories(workspace.categories);
        setProfile(workspace.profile);
        setServices(workspace.services);
        syncProfileForm(workspace.profile);
      } catch (error) {
        if (!ignore) {
          setErrorMessage(error instanceof Error ? error.message : "Unable to load the provider workspace.");
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    void loadInitialData();

    return () => {
      ignore = true;
    };
  }, []);

  async function handleProfileSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSavingProfile(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const accessToken = await getAccessTokenOrThrow();
      const response = await fetch("/api/provider-profile", {
        method: profile ? "PATCH" : "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          business_name: profileForm.business_name,
          category_id: profileForm.category_id,
          location: profileForm.location,
          bio: profileForm.bio,
          hourly_rate: Number(profileForm.hourly_rate),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save provider profile.");
      }

      setProfile(data.profile);
      syncProfileForm(data.profile);
      setSuccessMessage(profile ? "Provider profile updated." : "Provider profile created.");
      await loadDashboardData();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to save provider profile.");
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handleDeleteProfile() {
    const confirmed = window.confirm("Delete this provider profile? This only works if there are no bookings yet.");

    if (!confirmed) {
      return;
    }

    setIsDeletingProfile(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const accessToken = await getAccessTokenOrThrow();
      const response = await fetch("/api/provider-profile", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to delete provider profile.");
      }

      setProfile(null);
      setServices([]);
      syncProfileForm(null);
      setServiceForm(emptyServiceForm);
      setSuccessMessage("Provider profile deleted.");
      await loadDashboardData();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to delete provider profile.");
    } finally {
      setIsDeletingProfile(false);
    }
  }

  async function handleServiceSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSavingService(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const accessToken = await getAccessTokenOrThrow();
      const url = serviceForm.id ? `/api/provider-services/${serviceForm.id}` : "/api/provider-services";
      const method = serviceForm.id ? "PATCH" : "POST";
      const response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: serviceForm.name,
          description: serviceForm.description,
          duration_minutes: Number(serviceForm.duration_minutes),
          price: Number(serviceForm.price),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save service.");
      }

      setServiceForm(emptyServiceForm);
      setSuccessMessage(serviceForm.id ? "Service updated." : "Service created.");
      await loadDashboardData();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to save service.");
    } finally {
      setIsSavingService(false);
    }
  }

  function handleEditService(service: ProviderService) {
    setServiceForm({
      id: service.id,
      name: service.name,
      description: service.description ?? "",
      duration_minutes: String(service.duration_minutes),
      price: String(service.price),
    });
    setSuccessMessage("");
    setErrorMessage("");
  }

  async function handleDeleteService(serviceId: string) {
    const confirmed = window.confirm("Delete this service? This only works if there are no bookings linked to it.");

    if (!confirmed) {
      return;
    }

    setDeletingServiceId(serviceId);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const accessToken = await getAccessTokenOrThrow();
      const response = await fetch(`/api/provider-services/${serviceId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to delete service.");
      }

      if (serviceForm.id === serviceId) {
        setServiceForm(emptyServiceForm);
      }

      setSuccessMessage("Service deleted.");
      await loadDashboardData();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to delete service.");
    } finally {
      setDeletingServiceId(null);
    }
  }

  if (isLoading) {
    return (
      <Card className="border-0">
        <CardContent>
          <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">Loading provider workspace...</div>
        </CardContent>
      </Card>
    );
  }

  if (errorMessage && !dashboard && !account) {
    return (
      <Card className="border-0">
        <CardContent>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">{errorMessage}</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {errorMessage ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{errorMessage}</div>
      ) : null}
      {successMessage ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{successMessage}</div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <Card className="border-0 bg-slate-900 text-white">
          <CardContent>
            <h2 className="text-xl font-bold">{dashboard?.providerName ?? profile?.business_name ?? "Provider Workspace"}</h2>
            <p className="mt-2 text-sm text-white/70">
              Local CRUD for the signed-in account{account ? `: ${account.full_name}` : ""}.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-white/10 px-3 py-1">Role: {account?.role ?? "unknown"}</span>
              <span className="rounded-full bg-white/10 px-3 py-1">Profile: {profile ? "ready" : "missing"}</span>
              <span className="rounded-full bg-white/10 px-3 py-1">Services: {services.length}</span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/10 p-4">
                <p className="text-2xl font-bold">{dashboard?.stats.bookings ?? 0}</p>
                <p className="text-xs text-white/70">Bookings</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-4">
                <p className="text-2xl font-bold">AUD {dashboard?.stats.revenue ?? 0}</p>
                <p className="text-xs text-white/70">Revenue</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-4">
                <p className="text-2xl font-bold">{dashboard?.stats.confirmed ?? 0}</p>
                <p className="text-xs text-white/70">Confirmed</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-4">
                <p className="text-2xl font-bold">{dashboard?.stats.pending ?? 0}</p>
                <p className="text-xs text-white/70">Pending</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0">
          <CardContent>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">{profile ? "Edit Provider Profile" : "Create Provider Profile"}</h2>
                <p className="mt-2 text-sm text-slate-500">Start here. The booking flow uses this record and the services below.</p>
              </div>
              {profile ? (
                <Button variant="outline" onClick={handleDeleteProfile} disabled={isDeletingProfile}>
                  {isDeletingProfile ? "Deleting..." : "Delete Profile"}
                </Button>
              ) : null}
            </div>
            <form className="mt-5 grid gap-4 md:grid-cols-2" onSubmit={handleProfileSubmit}>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Business name</label>
                <Input
                  value={profileForm.business_name}
                  onChange={(event) => setProfileForm((current) => ({ ...current, business_name: event.target.value }))}
                  placeholder="Harbor Wellness Studio"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Category</label>
                <select
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-emerald-500"
                  value={profileForm.category_id}
                  onChange={(event) => setProfileForm((current) => ({ ...current, category_id: event.target.value }))}
                  required
                >
                  <option value="">Select a category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Location</label>
                <Input
                  value={profileForm.location}
                  onChange={(event) => setProfileForm((current) => ({ ...current, location: event.target.value }))}
                  placeholder="Sydney, AU"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Hourly rate</label>
                <Input
                  type="number"
                  min="1"
                  step="0.01"
                  value={profileForm.hourly_rate}
                  onChange={(event) => setProfileForm((current) => ({ ...current, hourly_rate: event.target.value }))}
                  placeholder="85"
                  required
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium text-slate-700">Bio</label>
                <textarea
                  className="min-h-32 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  value={profileForm.bio}
                  onChange={(event) => setProfileForm((current) => ({ ...current, bio: event.target.value }))}
                  placeholder="Describe your wellness practice and what customers can expect."
                  required
                />
              </div>
              <div className="md:col-span-2">
                <Button type="submit" disabled={isSavingProfile}>
                  {isSavingProfile ? "Saving..." : profile ? "Update Profile" : "Create Profile"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <Card className="border-0">
          <CardContent>
            <h2 className="text-xl font-bold">Services</h2>
            <p className="mt-2 text-sm text-slate-500">Create, update, and delete the services customers can book.</p>
            {!profile ? (
              <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">
                Create the provider profile first, then add services.
              </div>
            ) : !services.length ? (
              <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">
                No services yet. Add your first service using the form on the right.
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {services.map((service) => (
                  <div key={service.id} className="rounded-2xl bg-slate-50 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{service.name}</p>
                        <p className="mt-1 text-sm text-slate-500">{service.description || "No description yet."}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">AUD {service.price}</p>
                        <p className="text-sm text-slate-500">{service.duration_minutes} mins</p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleEditService(service)}>Edit</Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteService(service.id)}
                        disabled={deletingServiceId === service.id}
                      >
                        {deletingServiceId === service.id ? "Deleting..." : "Delete"}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-0">
          <CardContent>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">{serviceForm.id ? "Edit Service" : "Create Service"}</h2>
                <p className="mt-2 text-sm text-slate-500">Keep at least one service available so checkout can run locally.</p>
              </div>
              {serviceForm.id ? (
                <Button variant="ghost" onClick={() => setServiceForm(emptyServiceForm)}>Cancel</Button>
              ) : null}
            </div>
            <form className="mt-5 space-y-4" onSubmit={handleServiceSubmit}>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Service name</label>
                <Input
                  value={serviceForm.name}
                  onChange={(event) => setServiceForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder="Mindfulness Reset Session"
                  required
                  disabled={!profile}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Description</label>
                <textarea
                  className="min-h-28 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-500 disabled:opacity-50"
                  value={serviceForm.description}
                  onChange={(event) => setServiceForm((current) => ({ ...current, description: event.target.value }))}
                  placeholder="What happens in this session?"
                  disabled={!profile}
                />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Duration (minutes)</label>
                  <Input
                    type="number"
                    min="1"
                    value={serviceForm.duration_minutes}
                    onChange={(event) => setServiceForm((current) => ({ ...current, duration_minutes: event.target.value }))}
                    required
                    disabled={!profile}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Price (AUD)</label>
                  <Input
                    type="number"
                    min="1"
                    step="0.01"
                    value={serviceForm.price}
                    onChange={(event) => setServiceForm((current) => ({ ...current, price: event.target.value }))}
                    required
                    disabled={!profile}
                  />
                </div>
              </div>
              <Button type="submit" disabled={!profile || isSavingService}>
                {isSavingService ? "Saving..." : serviceForm.id ? "Update Service" : "Create Service"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card className="border-0">
        <CardContent>
          <h2 className="text-xl font-bold">Recent Bookings</h2>
          <p className="mt-2 text-sm text-slate-500">Read-only for now so we can validate the provider-side workflow locally.</p>
          {!dashboard?.recentBookings.length ? (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">
              No provider bookings yet. After you finish the profile and services CRUD, sign in as a customer and complete checkout locally.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {dashboard.recentBookings.map((booking) => (
                <div key={booking.id} className="rounded-2xl bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">{booking.customerName}</p>
                      <p className="text-sm text-slate-500">{booking.serviceName}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">AUD {booking.totalAmount}</p>
                      <p className="text-sm text-slate-500">{formatBookingDate(booking.bookingDate)}</p>
                    </div>
                  </div>
                  <div className="mt-3 inline-flex rounded-full bg-white px-3 py-1 text-xs text-slate-600">
                    Status: {booking.status}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
