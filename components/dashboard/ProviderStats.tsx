import { Bell, UserRound } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { dashboardStats } from "@/lib/mock-data";

export function ProviderStats() {
  return (
    <Card className="border-0 bg-slate-900 text-white">
      <CardContent>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-bold">Provider Dashboard</h3>
          <Bell size={18} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {dashboardStats.map((stat) => (
            <div key={stat.label} className="rounded-2xl bg-white/10 p-4">
              <p className="text-2xl font-bold">{stat.value}</p>
              <p className="text-xs text-white/70">{stat.label}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white/10 p-4">
          <UserRound />
          <div>
            <p className="text-sm font-semibold">New customer booking</p>
            <p className="text-xs text-white/60">Needs confirmation</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
