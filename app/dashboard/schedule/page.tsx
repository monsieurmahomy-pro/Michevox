import { redirect } from "next/navigation";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import ScheduleManager from "@/components/schedule/ScheduleManager";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";

export default async function SchedulePage() {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) redirect("/login");

  const [schedules, contacts] = await Promise.all([
    prisma.scheduledMessage.findMany({
      where: { userId: currentUser.userId },
      include: { contact: { select: { id: true, name: true, phone: true } } },
      orderBy: { scheduledAt: "asc" },
    }),
    prisma.contact.findMany({
      where: { userId: currentUser.userId },
      select: { id: true, name: true, phone: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const serialized = schedules.map((item) => ({
    ...item,
    scheduledAt: item.scheduledAt.toISOString(),
    executedAt: item.executedAt ? item.executedAt.toISOString() : null,
    status: item.status as "scheduled" | "paused" | "sent" | "cancelled" | "failed",
  }));

  return (
    <DashboardLayout>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Planification</h1>
          <p className="text-muted-foreground mt-1">
            Programmez vos messages WhatsApp automatiques
          </p>
        </div>
        <ScheduleManager initialSchedules={serialized} contacts={contacts} />
      </div>
    </DashboardLayout>
  );
}
