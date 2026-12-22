import CustomerAccountPage from "@/components/shop/CustomerAccountPage";

export default function ShopCustomerAccountRoute({
  params,
}: {
  params: { slug: string };
}) {
  return <CustomerAccountPage slug={params.slug} />;
}
