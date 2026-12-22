"use client";

import { ShoppingCart, X } from "lucide-react";
import type { StorefrontState } from "@/components/shop/storefront/useStorefront";
import { CartCheckoutForm, CartLineItems } from "@/components/shop/storefront/carts/cart-shared";

type Props = {
  sf: StorefrontState;
  accent: string;
  variant?: "light" | "dark";
  title?: string;
};

/** Panier tiroir droit (Classique, Luxe Noir, Prestige Gold). */
export default function StorefrontCartResolver({
  sf,
  accent,
  variant = "light",
  title = "Votre panier",
}: Props) {
  if (!sf.showCart) return null;

  const close = () => sf.setShowCart(false);
  const panelClass =
    variant === "dark" ? "bg-zinc-950 text-zinc-100 border-zinc-800" : "bg-background";

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex justify-end" onClick={close}>
      <div
        className={`w-full max-w-md h-full shadow-2xl flex flex-col animate-slide-up ${panelClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`flex items-center justify-between p-4 border-b ${variant === "dark" ? "border-zinc-800" : ""}`}
        >
          <h2 className="font-semibold text-lg flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" style={{ color: accent }} />
            {title}
          </h2>
          <button
            type="button"
            onClick={close}
            className={`p-2 rounded-lg ${variant === "dark" ? "hover:bg-zinc-800" : "hover:bg-muted"}`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <CartLineItems sf={sf} variant={variant} />
        </div>
        <div
          className={`border-t p-4 space-y-3 ${variant === "dark" ? "border-zinc-800 bg-zinc-950" : "bg-card"}`}
        >
          <CartCheckoutForm sf={sf} accent={accent} variant={variant} />
        </div>
      </div>
    </div>
  );
}
