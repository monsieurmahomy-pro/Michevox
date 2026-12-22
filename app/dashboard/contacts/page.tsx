import DashboardLayout from "@/components/dashboard/DashboardLayout";
import ContactsWorkspace from "@/components/contacts/ContactsWorkspace";
import { prisma } from "@/lib/prisma";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId } from "@/lib/account";
import { redirect } from "next/navigation";

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: { shopId?: string; source?: string };
}) {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) redirect("/login");

  const ownerId = await getAccountOwnerId(currentUser.userId);
  const shopId = searchParams.shopId;
  const source = searchParams.source;

  const [contacts, shops] = await Promise.all([
    prisma.contact.findMany({
      where: {
        userId: ownerId,
        ...(shopId ? { shopId } : {}),
        ...(source ? { source } : {}),
      },
      orderBy: { updatedAt: "desc" },
      include: {
        shop: { select: { id: true, name: true, slug: true } },
        _count: { select: { contactNotes: true, schedules: true } },
      },
    }),
    prisma.shop.findMany({
      where: { userId: ownerId },
      select: { id: true, name: true, slug: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const serialized = contacts.map((c) => ({
    ...c,
    lastContact: c.lastContact.toISOString(),
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  }));

  return (
    <DashboardLayout>
      <ContactsWorkspace
        initialContacts={serialized as any}
        shops={shops}
        initialShopId={shopId ?? ""}
        initialSource={source ?? ""}
      />
    </DashboardLayout>
  );
}
