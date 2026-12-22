import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";

export default async function KpAdminRootLayout({ children }: { children: React.ReactNode }) {
  const session = await getCurrentUserFromCookie();
  if (!session) {
    redirect("/login?next=/kp-admin");
  }

  const admin = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { role: true, isActive: true },
  });

  if (!admin?.isActive || admin.role !== "admin") {
    redirect("/dashboard");
  }

  return children;
}
