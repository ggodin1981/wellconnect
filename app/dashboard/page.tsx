import { NavBar } from "@/components/NavBar";
import { ProviderDashboardData } from "@/components/dashboard/ProviderDashboardData";

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <NavBar />
      <main className="mx-auto max-w-7xl px-5 py-10">
        <h1 className="text-4xl font-bold">Provider Dashboard</h1>
        <p className="mt-3 text-slate-600">Manage live provider bookings, revenue, and recent customer activity.</p>
        <div className="mt-8">
          <ProviderDashboardData />
        </div>
      </main>
    </div>
  );
}
