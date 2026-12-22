import { redirect } from "next/navigation";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import ShopManager from "@/components/shop/ShopManager";
import { getCurrentUserFromCookie } from "@/lib/current-user";
import { getAccountOwnerId } from "@/lib/account";
import { loadDashboardShopData } from "@/lib/shop/dashboard-data";

export default async function ShopPage() {
  const currentUser = await getCurrentUserFromCookie();
  if (!currentUser) redirect("/login");

  const ownerId = await getAccountOwnerId(currentUser.userId);
  const data = await loadDashboardShopData(ownerId);

  return (
    <DashboardLayout>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">Boutique</h1>
          <p className="text-muted-foreground mt-1">
            Boutiques indépendantes, catalogue, commandes et paiements LengoPay
          </p>
        </div>
        <ShopManager
          initialShops={data.shops}
          initialProducts={data.products}
          initialOrders={data.orders}
          initialCategories={data.categories}
          initialTags={data.tags}
          initialPlatformAccess={data.platformAccess}
          activeShopId={data.activeShopId}
        />
      </div>
    </DashboardLayout>
  );
}
