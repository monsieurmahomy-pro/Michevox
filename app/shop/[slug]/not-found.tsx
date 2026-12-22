import NotFoundScreen from "@/components/errors/NotFoundScreen";

export default function ShopNotFound() {
  return (
    <NotFoundScreen
      variant="shop"
      title="Boutique introuvable"
      description="Cette boutique n’existe pas, n’est plus publiée ou le lien que vous avez suivi n’est plus valide."
      homeLabel="Découvrir Michevox"
      showDashboardLink={false}
    />
  );
}
