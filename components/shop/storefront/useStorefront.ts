"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { CartItem, StorefrontProduct, StorefrontShop } from "@/lib/storefront/types";
import { effectiveUnitPrice } from "@/lib/commerce/pricing";

export type StorefrontCustomer = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
};

export function useStorefront(shop: StorefrontShop) {
  const searchParams = useSearchParams();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customer, setCustomer] = useState<StorefrontCustomer | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authError, setAuthError] = useState("");
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [deliveryCity, setDeliveryCity] = useState("Conakry");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<string | "all" | "featured">("all");
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
  } | null>(null);
  const [loyaltyPoints, setLoyaltyPoints] = useState(0);
  const [redeemPoints, setRedeemPoints] = useState(0);

  const currency = shop.currency ?? "XOF";
  const accent = shop.themeColor ?? "#25D366";
  const paidOrderId = searchParams.get("order");
  const paymentSyncToken = searchParams.get("sync");
  const justPaid = searchParams.get("paid") === "1";
  const authQuery = searchParams.get("auth");

  async function loadCustomer() {
    setAuthLoading(true);
    try {
      const res = await fetch(`/api/public/shop/${shop.slug}/auth/me`, { credentials: "include" });
      if (res.ok) {
        const data = (await res.json()) as { customer: StorefrontCustomer | null };
        setCustomer(data.customer);
        if (data.customer) {
          setAuthName(data.customer.name);
          setAuthPhone(data.customer.phone ?? "");
          setAuthEmail(data.customer.email);
        }
      } else {
        setCustomer(null);
      }
    } catch {
      setCustomer(null);
    } finally {
      setAuthLoading(false);
    }
  }

  useEffect(() => {
    void loadCustomer();
  }, [shop.slug]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`michevox_cart_${shop.id}`);
      if (!raw) return;
      const parsed = JSON.parse(raw) as CartItem[];
      if (Array.isArray(parsed) && parsed.length) setCart(parsed);
    } catch {
      /* ignore */
    }
  }, [shop.id]);

  useEffect(() => {
    try {
      localStorage.setItem(`michevox_cart_${shop.id}`, JSON.stringify(cart));
    } catch {
      /* ignore */
    }
  }, [cart, shop.id]);

  useEffect(() => {
    if (!customer) return;
    const t = setTimeout(() => {
      void fetch(`/api/public/shop/${shop.slug}/cart`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart,
          subtotal: cart.reduce(
            (s, i) => s + (i.unitPrice == null ? 0 : i.unitPrice * i.quantity),
            0
          ),
        }),
      });
    }, 8000);
    return () => clearTimeout(t);
  }, [cart, customer, shop.slug]);

  useEffect(() => {
    if (!customer) {
      setLoyaltyPoints(0);
      return;
    }
    void (async () => {
      const res = await fetch(`/api/customer/shop/${shop.slug}/loyalty`, {
        credentials: "include",
      });
      if (!res.ok) return;
      const data = (await res.json()) as { points?: number };
      setLoyaltyPoints(data.points ?? 0);
    })();
  }, [customer, shop.slug]);

  useEffect(() => {
    if (authQuery === "login" || authQuery === "register") {
      setAuthMode(authQuery);
      setShowAuthModal(true);
    }
  }, [authQuery]);

  useEffect(() => {
    if (!justPaid || !paidOrderId) return;

    const confirmUrl = sessionStorage.getItem(`michevox_confirm_${paidOrderId}`);

    void (async () => {
      try {
        const res = await fetch("/api/payments/lengopay/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: paidOrderId, token: paymentSyncToken }),
        });
        const data = (await res.json()) as { success?: boolean; status?: string; error?: string };

        if (res.ok && data.success) {
          setSuccess(
            confirmUrl
              ? `Paiement enregistré. Suivez votre commande dans Mon compte. Confirmation livraison : ${confirmUrl}`
              : "Paiement enregistré. Consultez Mon compte pour suivre votre commande."
          );
          return;
        }

        if (res.status === 202) {
          setSuccess("Paiement en cours de confirmation chez LengoPay.");
          return;
        }

        if (confirmUrl) {
          setSuccess(`Paiement reçu. Confirmation livraison : ${confirmUrl}`);
        }
      } catch {
        if (confirmUrl) {
          setSuccess(`Paiement reçu. Confirmation livraison : ${confirmUrl}`);
        }
      }
    })();
  }, [justPaid, paidOrderId, paymentSyncToken]);

  const rootCategories = useMemo(
    () => (shop.categories ?? []).filter((c) => !c.parentId),
    [shop.categories]
  );

  const featured = useMemo(
    () => shop.products.filter((p) => p.isFeatured),
    [shop.products]
  );

  const filteredProducts = useMemo(() => {
    let list = shop.products;
    if (categoryId === "featured") {
      list = list.filter((p) => p.isFeatured);
    } else if (categoryId !== "all") {
      const childIds =
        rootCategories
          .find((c) => c.id === categoryId)
          ?.children?.map((ch) => ch.id) ?? [];
      list = list.filter(
        (p) =>
          p.categoryId === categoryId ||
          (p.categoryId && childIds.includes(p.categoryId))
      );
    }
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((p) =>
        [p.title, p.description ?? ""].join(" ").toLowerCase().includes(q)
      );
    }
    return list;
  }, [shop.products, categoryId, search, rootCategories]);

  const total = useMemo(
    () =>
      cart.reduce((sum, item) => {
        if (item.unitPrice === null) return sum;
        return sum + item.unitPrice * item.quantity;
      }, 0),
    [cart]
  );

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  function addToCart(
    product: StorefrontProduct,
    options?: { variantId?: string; size?: string; color?: string }
  ) {
    const variants = product.variants ?? [];
    const variant =
      variants.find((v) => v.id === options?.variantId) ??
      variants.find(
        (v) =>
          (options?.size ? v.size === options.size : !v.size) &&
          (options?.color ? v.color === options.color : !v.color)
      );
    const optionLabel = [variant?.size, variant?.color].filter(Boolean).join(" · ");
    const unitPrice = effectiveUnitPrice(product);
    setCart((prev) => {
      const existing = prev.find(
        (item) => item.productId === product.id && (item.variantId ?? "") === (variant?.id ?? "")
      );
      if (existing) {
        return prev.map((item) =>
          item.productId === product.id && (item.variantId ?? "") === (variant?.id ?? "")
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          variantId: variant?.id ?? null,
          title: optionLabel ? `${product.title} (${optionLabel})` : product.title,
          size: variant?.size ?? null,
          color: variant?.color ?? null,
          quantity: 1,
          unitPrice,
        },
      ];
    });
    setShowCart(true);
  }

  function updateQuantity(lineKey: string, delta: number) {
    setCart((prev) =>
      prev
        .map((item) => {
          const key = `${item.productId}::${item.variantId ?? ""}`;
          return key === lineKey
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item;
        })
        .filter((item) => item.quantity > 0)
    );
  }

  function createDiscussLink(product: StorefrontProduct) {
    const phone = (shop.whatsappPhone ?? "").replace(/[^\d]/g, "");
    if (!phone) return "#";
    const text = encodeURIComponent(
      `Bonjour, je souhaite discuter du prix pour : ${product.title}`
    );
    return `https://wa.me/${phone}?text=${text}`;
  }

  async function submitAuth() {
    setAuthError("");
    setAuthSubmitting(true);
    try {
      const endpoint =
        authMode === "register"
          ? `/api/public/shop/${shop.slug}/auth/register`
          : `/api/public/shop/${shop.slug}/auth/login`;
      const body =
        authMode === "register"
          ? { name: authName, email: authEmail, phone: authPhone, password: authPassword }
          : { email: authEmail, password: authPassword };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error ?? "Erreur");
        return;
      }
      await loadCustomer();
      setShowAuthModal(false);
      setSuccess(
        authMode === "register"
          ? "Compte créé ! Vous êtes inscrit chez cette boutique. Finalisez votre commande."
          : "Connecté. Vous pouvez commander."
      );
    } catch {
      setAuthError("Erreur réseau");
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function submitOrder() {
    setError("");
    setSuccess("");
    if (!customer) {
      setError("Créez un compte ou connectez-vous sur cette boutique pour commander.");
      setAuthMode("login");
      setShowAuthModal(true);
      return;
    }
    if (!deliveryCity || cart.length === 0) {
      setError("Zone de livraison et panier sont obligatoires.");
      return;
    }
    if (!acceptTerms) {
      setError("Veuillez accepter les conditions de vente et de livraison Michevox.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/public/shop/${shop.slug}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          customerName: customer.name,
          customerPhone: customer.phone ?? authPhone,
          customerEmail: customer.email,
          deliveryCity,
          deliveryAddress,
          acceptTerms: true,
          notes,
          couponCode: appliedCoupon?.code ?? "",
          redeemPoints,
          items: cart.map((item) => ({
            productId: item.productId,
            variantId: item.variantId ?? undefined,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Commande impossible");
        return;
      }
      if (data.checkoutUrl) {
        try {
          sessionStorage.setItem(
            `michevox_confirm_${data.order?.id ?? ""}`,
            data.confirmDeliveryUrl ?? ""
          );
        } catch {
          /* ignore */
        }
        window.location.href = data.checkoutUrl;
        return;
      }
      const confirmHint = data.confirmDeliveryUrl
        ? ` Lien confirmation livraison : ${data.confirmDeliveryUrl}`
        : "";
      setSuccess(`Commande enregistrée ! Suivez-la dans Mon compte.${confirmHint}`);
      setCart([]);
      setAppliedCoupon(null);
      setCouponInput("");
      setRedeemPoints(0);
      try {
        localStorage.removeItem(`michevox_cart_${shop.id}`);
      } catch {
        /* ignore */
      }
    } catch {
      setError("Erreur réseau, veuillez réessayer.");
    } finally {
      setSubmitting(false);
    }
  }

  function openAuth(mode: "login" | "register") {
    setAuthMode(mode);
    setShowAuthModal(true);
  }

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch {
      /* ignore */
    }
    setCustomer(null);
    setAuthEmail("");
    setAuthPassword("");
    setAuthName("");
    setAuthPhone("");
    setSuccess("Vous êtes déconnecté.");
  }

  return {
    cart,
    customer,
    authLoading,
    authMode,
    setAuthMode,
    authEmail,
    setAuthEmail,
    authPassword,
    setAuthPassword,
    authName,
    setAuthName,
    authPhone,
    setAuthPhone,
    authError,
    authSubmitting,
    submitAuth,
    deliveryCity,
    setDeliveryCity,
    deliveryAddress,
    setDeliveryAddress,
    acceptTerms,
    setAcceptTerms,
    notes,
    setNotes,
    error,
    success,
    submitting,
    showCart,
    setShowCart,
    showAuthModal,
    setShowAuthModal,
    openAuth,
    logout,
    search,
    setSearch,
    categoryId,
    setCategoryId,
    currency,
    accent,
    shopSlug: shop.slug,
    rootCategories,
    featured,
    filteredProducts,
    total,
    couponInput,
    setCouponInput,
    couponError,
    appliedCoupon,
    applyCoupon: async () => {
      setCouponError("");
      const res = await fetch(`/api/public/shop/${shop.slug}/coupon`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponInput, subtotal: total }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAppliedCoupon(null);
        setCouponError(data.error ?? "Code invalide");
        return;
      }
      setAppliedCoupon({
        code: data.coupon.code,
        discountAmount: data.coupon.discountAmount,
      });
    },
    loyaltyPoints,
    redeemPoints,
    setRedeemPoints,
    payableTotal: Math.max(
      0,
      total - (appliedCoupon?.discountAmount ?? 0) - redeemPoints * 10
    ),
    cartCount,
    addToCart,
    updateQuantity,
    createDiscussLink,
    submitOrder,
  };
}

export type StorefrontState = ReturnType<typeof useStorefront>;
