import DashboardLayout from "@/components/dashboard/DashboardLayout";
import StatsOverview from "@/components/stats/StatsOverview";
import StatsCharts from "@/components/stats/StatsCharts";

export default function StatsPage() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Analytics</h1>
          <p className="text-muted-foreground mt-1">
            Suivez vos performances en temps réel
          </p>
        </div>

        <StatsOverview />
        <StatsCharts />
      </div>
    </DashboardLayout>
  );
}
