import DashboardLayout from "@/components/dashboard/DashboardLayout";
import AutomationManager from "@/components/whatsapp/AutomationManager";

export default function AutomationPage() {
  return (
    <DashboardLayout>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Automatisation</h1>
          <p className="text-muted-foreground mt-1">
            Workflows SI / ALORS : nouveau prospect, relances, assignation agent
          </p>
        </div>
        <AutomationManager />
      </div>
    </DashboardLayout>
  );
}
