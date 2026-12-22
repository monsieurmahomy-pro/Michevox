import DashboardLayout from "@/components/dashboard/DashboardLayout";
import TeamManager from "@/components/team/TeamManager";

export default function TeamPage() {
  return (
    <DashboardLayout>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Équipe & agents</h1>
          <p className="text-muted-foreground mt-1">
            Invitez des agents, gérez les permissions et assignez les conversations
          </p>
        </div>
        <TeamManager />
      </div>
    </DashboardLayout>
  );
}
