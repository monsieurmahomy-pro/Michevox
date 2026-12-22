"use client";

import { useRouter } from "next/navigation";
import ContactsList from "@/components/contacts/ContactsList";
import ShopTasksPanel from "@/components/contacts/ShopTasksPanel";

type Shop = { id: string; name: string; slug: string };

export default function ContactsWorkspace({
  initialContacts,
  shops,
  initialShopId,
  initialSource,
}: {
  initialContacts: any[];
  shops: Shop[];
  initialShopId: string;
  initialSource: string;
}) {
  const router = useRouter();

  function applyFilters(shopId: string, source: string) {
    const params = new URLSearchParams();
    if (shopId) params.set("shopId", shopId);
    if (source) params.set("source", source);
    const q = params.toString();
    router.push(q ? `/dashboard/contacts?${q}` : "/dashboard/contacts");
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold">Contacts</h1>
        <p className="text-muted-foreground mt-1">
          Pipeline CRM — clients boutique inscrits avec le statut « Nouveau »
        </p>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <select
          className="h-10 rounded-lg border px-3 text-sm bg-background"
          value={initialShopId}
          onChange={(e) => applyFilters(e.target.value, initialSource)}
        >
          <option value="">Toutes les boutiques</option>
          {shops.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          className="h-10 rounded-lg border px-3 text-sm bg-background"
          value={initialSource}
          onChange={(e) => applyFilters(initialShopId, e.target.value)}
        >
          <option value="">Toutes les sources</option>
          <option value="shop">Clients boutique</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="manual">Manuel</option>
        </select>
      </div>

      <ShopTasksPanel shopId={initialShopId} shops={shops} />

      <ContactsList initialContacts={initialContacts} />
    </div>
  );
}
