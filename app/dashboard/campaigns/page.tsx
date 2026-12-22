import DashboardLayout from "@/components/dashboard/DashboardLayout";
import CampaignManager from "@/components/whatsapp/CampaignManager";

export default function CampaignsPage() {
  return (
    <DashboardLayout>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Campagnes marketing</h1>
          <p className="text-muted-foreground mt-1">
            Diffusez vos offres sur Facebook et TikTok, avec ciblage de votre audience CRM.
          </p>
        </div>
        <CampaignManager />
      </div>
    </DashboardLayout>
  );
}
