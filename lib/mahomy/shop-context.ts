import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";

export async function buildMahomyShopContext(input: {
  shopSlug: string;
  customerUserId?: string | null;
}) {
  const shop = await prisma.shop.findUnique({
    where: { slug: input.shopSlug.toLowerCase() },
    include: {
      user: { select: { name: true } },
      products: {
        where: { isPublished: true },
        select: {
          id: true,
          title: true,
          description: true,
          price: true,
          promoPrice: true,
          status: true,
          stock: true,
          allowNegotiation: true,
          isFeatured: true,
        },
        orderBy: [{ isFeatured: "desc" }, { title: "asc" }],
        take: 40,
      },
      _count: { select: { orders: true, products: true } },
    },
  });

  if (!shop || !shop.isPublished || shop.isSuspended) {
    throw new Error("Boutique indisponible");
  }

  const [paidOrdersCount, heldEscrowCount, recentOrdersSummary] = await Promise.all([
    prisma.shopOrder.count({
      where: { shopId: shop.id, paymentStatus: { in: ["paid", "free"] } },
    }),
    prisma.shopOrder.count({
      where: { shopId: shop.id, escrowStatus: "held" },
    }),
    prisma.shopOrder.groupBy({
      by: ["status"],
      where: { shopId: shop.id },
      _count: { id: true },
    }),
  ]);

  const productLines = shop.products.map((p) => {
    const price =
      p.status === "free"
        ? "Gratuit"
        : p.promoPrice != null
          ? `${formatCurrency(p.promoPrice, shop.currency)} (promo, était ${formatCurrency(p.price ?? 0, shop.currency)})`
          : p.price != null
            ? formatCurrency(p.price, shop.currency)
            : "Prix sur demande";
    const stock =
      p.stock === null ? "stock illimité" : p.stock > 0 ? `${p.stock} en stock` : "rupture";
    const neg = p.allowNegotiation ? " — négociation possible (humain requis)" : "";
    const desc = p.description ? ` — ${p.description.slice(0, 120)}` : "";
    return `- ${p.title} : ${price}, ${stock}${neg}${desc}`;
  });

  let customerOrdersBlock = "";
  if (input.customerUserId) {
    const orders = await prisma.shopOrder.findMany({
      where: { shopId: shop.id, customerUserId: input.customerUserId },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        totalAmount: true,
        currency: true,
        status: true,
        paymentStatus: true,
        escrowStatus: true,
        createdAt: true,
        items: { select: { titleSnapshot: true, quantity: true } },
      },
    });
    if (orders.length > 0) {
      customerOrdersBlock =
        "\n### Commandes de CE client sur cette boutique\n" +
        orders
          .map(
            (o) =>
              `- ${new Date(o.createdAt).toLocaleDateString("fr-FR")} : ${formatCurrency(o.totalAmount, o.currency)} — paiement ${o.paymentStatus}, escrow ${o.escrowStatus}, statut ${o.status} — ${o.items.map((i) => `${i.quantity}× ${i.titleSnapshot}`).join(", ")}`
          )
          .join("\n");
    } else {
      customerOrdersBlock = "\n### Commandes de ce client\nAucune commande pour le moment sur cette boutique.";
    }
  }

  const statusSummary = recentOrdersSummary
    .map((s) => `${s.status}: ${s._count.id}`)
    .join(", ");

  return {
    shop,
    contextText: `
## Boutique : ${shop.name} (slug: ${shop.slug})
- Propriétaire : ${shop.user.name}
- Description : ${shop.description ?? "Non renseignée"}
- Devise : ${shop.currency}
- WhatsApp boutique : ${shop.whatsappPhone ?? "non renseigné"}
- Produits publiés : ${shop._count.products}
- Commandes totales payées : ${paidOrdersCount}
- Commandes en escrow (bloquées) : ${heldEscrowCount}
- Répartition statuts commandes : ${statusSummary || "aucune"}

### Catalogue produits (${shop.name} uniquement)
${productLines.length ? productLines.join("\n") : "Aucun produit publié."}
${customerOrdersBlock}

IMPORTANT : Tu ne dois parler QUE de la boutique "${shop.name}". Ne mentionne jamais d'autres boutiques ou vendeurs.
`.trim(),
    whatsappPhone: shop.whatsappPhone,
    shopOwnerUserId: shop.userId,
    shopId: shop.id,
  };
}
