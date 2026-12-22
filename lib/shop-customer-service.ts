import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { runAutomations } from "@/lib/automation-engine";

export async function getPublishedShopBySlug(slug: string) {
  return prisma.shop.findUnique({
    where: { slug: slug.toLowerCase() },
    select: {
      id: true,
      name: true,
      slug: true,
      userId: true,
      isPublished: true,
      isSuspended: true,
    },
  });
}

export async function ensureShopCustomerContact(input: {
  shopId: string;
  shopOwnerUserId: string;
  userId: string;
  name: string;
  phone: string;
  email?: string | null;
  city?: string | null;
}) {
  const existing = await prisma.shopCustomer.findUnique({
    where: { shopId_userId: { shopId: input.shopId, userId: input.userId } },
    include: { contact: true },
  });
  if (existing) {
    const contact = await prisma.contact.update({
      where: { id: existing.contactId },
      data: {
        name: input.name.trim(),
        phone: input.phone.trim(),
        email: input.email?.trim() || null,
        city: input.city?.trim() || undefined,
        lastContact: new Date(),
      },
    });
    return { shopCustomer: existing, contact };
  }

  const contact = await prisma.contact.create({
    data: {
      userId: input.shopOwnerUserId,
      shopId: input.shopId,
      name: input.name.trim(),
      phone: input.phone.trim(),
      email: input.email?.trim() || null,
      city: input.city?.trim() || null,
      source: "shop",
      stage: "new",
      tags: "client-boutique",
    },
  });

  const shopCustomer = await prisma.shopCustomer.create({
    data: {
      shopId: input.shopId,
      userId: input.userId,
      contactId: contact.id,
    },
  });

  void runAutomations({
    type: "new_contact",
    userId: input.shopOwnerUserId,
    contactId: contact.id,
    shopId: input.shopId,
  });

  return { shopCustomer, contact };
}

export async function registerShopCustomer(input: {
  shopSlug: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  city?: string;
}) {
  const shop = await getPublishedShopBySlug(input.shopSlug);
  if (!shop || !shop.isPublished || shop.isSuspended) {
    throw new Error("Boutique indisponible");
  }

  const email = input.email.toLowerCase().trim();
  const existingUser = await prisma.user.findUnique({ where: { email } });

  if (existingUser && existingUser.role !== "customer") {
    throw new Error("Cet email est déjà utilisé par un compte marchand");
  }

  let user = existingUser;
  if (!user) {
    const passwordHash = await bcrypt.hash(input.password, 10);
    user = await prisma.user.create({
      data: {
        name: input.name.trim(),
        email,
        phone: input.phone.trim(),
        passwordHash,
        role: "customer",
        subscriptionPlan: "free",
        isActive: true,
      },
    });
  } else {
    const valid = await bcrypt.compare(input.password, user.passwordHash);
    if (!valid) {
      throw new Error("Compte existant — connectez-vous avec votre mot de passe");
    }
  }

  const { shopCustomer, contact } = await ensureShopCustomerContact({
    shopId: shop.id,
    shopOwnerUserId: shop.userId,
    userId: user.id,
    name: input.name,
    phone: input.phone,
    email,
    city: input.city,
  });

  return { user, shop, shopCustomer, contact };
}

export async function loginShopCustomer(input: {
  shopSlug: string;
  email: string;
  password: string;
}) {
  const shop = await getPublishedShopBySlug(input.shopSlug);
  if (!shop || !shop.isPublished || shop.isSuspended) {
    throw new Error("Boutique indisponible");
  }

  const user = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase().trim() },
  });
  if (!user || !user.isActive) {
    throw new Error("Email ou mot de passe incorrect");
  }
  if (user.role !== "customer" && user.role !== "admin") {
    throw new Error("Utilisez l'espace marchand pour ce compte");
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw new Error("Email ou mot de passe incorrect");
  }

  const { shopCustomer, contact } = await ensureShopCustomerContact({
    shopId: shop.id,
    shopOwnerUserId: shop.userId,
    userId: user.id,
    name: user.name,
    phone: user.phone ?? "",
    email: user.email,
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  return { user, shop, shopCustomer, contact };
}

export async function requireShopCustomer(userId: string, shopSlug: string) {
  const shop = await getPublishedShopBySlug(shopSlug);
  if (!shop) throw new Error("Boutique introuvable");

  const membership = await prisma.shopCustomer.findUnique({
    where: { shopId_userId: { shopId: shop.id, userId } },
    include: { contact: true, user: true },
  });
  if (!membership) throw new Error("Inscrivez-vous sur cette boutique pour continuer");

  return { shop, membership };
}

export async function syncContactFromOrder(input: {
  shopId: string;
  shopOwnerUserId: string;
  customerUserId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  deliveryCity?: string | null;
}) {
  return ensureShopCustomerContact({
    shopId: input.shopId,
    shopOwnerUserId: input.shopOwnerUserId,
    userId: input.customerUserId,
    name: input.customerName,
    phone: input.customerPhone,
    email: input.customerEmail,
    city: input.deliveryCity,
  });
}
