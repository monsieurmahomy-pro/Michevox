import DashboardLayout from "@/components/dashboard/DashboardLayout";
import AiHub from "@/components/whatsapp/AiHub";

export default function AiPage() {
  return (
    <DashboardLayout>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Intelligence artificielle</h1>
          <p className="text-muted-foreground mt-1">
            Suggestions, qualification des prospects et analyse commerciale
          </p>
        </div>
        <AiHub />
      </div>
    </DashboardLayout>
  );
}
