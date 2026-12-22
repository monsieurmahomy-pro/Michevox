import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { AUTH_COOKIE_NAME, verifyAuthToken } from "@/lib/auth";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import DashboardStats from "@/components/dashboard/DashboardStats";
import QuickActions from "@/components/dashboard/QuickActions";
import RecentMessages from "@/components/dashboard/RecentMessages";

async function getCurrentUser() {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const payload = await verifyAuthToken(token);
    return payload as { userId: string; email: string };
  } catch {
    return null;
  }
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const recentSchedules = await prisma.scheduledMessage.findMany({
    where: { userId: user.userId },
    orderBy: { scheduledAt: "desc" },
    take: 5,
    include: { contact: { select: { name: true } } },
  });

  const serialized = recentSchedules.map((s) => ({
    id: s.id,
    title: s.title,
    status: s.status,
    scheduledAt: s.scheduledAt.toISOString(),
    contact: s.contact ? { name: s.contact.name } : null,
  }));

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Tableau de bord</h1>
          <p className="text-muted-foreground mt-1">
            Vue d'ensemble de votre activité
          </p>
        </div>

        <DashboardStats />
        <QuickActions />
        <RecentMessages items={serialized} />
      </div>
    </DashboardLayout>
  );
}
