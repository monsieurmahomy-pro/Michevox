import DashboardLayout from "@/components/dashboard/DashboardLayout";
import MessagesWorkspace from "@/components/messages/MessagesWorkspace";

export default function MessagesPage() {
  return (
    <DashboardLayout>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Messages</h1>
          <p className="text-muted-foreground mt-1">
            Envoyez et recevez des messages WhatsApp (webhook + API Cloud)
          </p>
        </div>

        <MessagesWorkspace />
      </div>
    </DashboardLayout>
  );
}
