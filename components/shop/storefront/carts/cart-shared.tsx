"use client";

import Link from "next/link";
import { Minus, Plus, Send, User, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn, formatCurrency } from "@/lib/utils";
import type { StorefrontState } from "@/components/shop/storefront/useStorefront";
import { StorefrontAuthForm } from "@/components/shop/storefront/shared/StorefrontAuthModal";
import { shopHref } from "@/lib/shop-url";

type Variant = "light" | "dark";

export function CartLineItems({
  sf,
  variant = "light",
  rowClass = "",
}: {
  sf: StorefrontState;
  variant?: Variant;
  rowClass?: string;
}) {
  if (sf.cart.length === 0) {
    return (
      <p
        className={`text-center py-8 ${variant === "dark" ? "text-zinc-400" : "text-muted-foreground"}`}
      >
        Panier vide
      </p>
    );
  }

  return (
    <>
      {sf.cart.map((item) => (
        <div
          key={`${item.productId}::${item.variantId ?? ""}`}
          className={`flex gap-3 p-3 rounded-xl ${
            variant === "dark" ? "bg-zinc-900" : "bg-muted/50"
          } ${rowClass}`}
        >
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm truncate">{item.title}</p>
            <p
              className={`text-xs mt-0.5 ${
                variant === "dark" ? "text-zinc-400" : "text-muted-foreground"
              }`}
            >
              {item.unitPrice === null
                ? "Gratuit"
                : formatCurrency(item.unitPrice * item.quantity, sf.currency)}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => sf.updateQuantity(`${item.productId}::${item.variantId ?? ""}`, -1)}
              className={`h-8 w-8 rounded-lg border flex items-center justify-center ${
                variant === "dark" ? "border-zinc-700 bg-zinc-900" : "bg-background"
              }`}
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-6 text-center text-sm font-medium">{item.quantity}</span>
            <button
              type="button"
              onClick={() => sf.updateQuantity(`${item.productId}::${item.variantId ?? ""}`, 1)}
              className={`h-8 w-8 rounded-lg border flex items-center justify-center ${
                variant === "dark" ? "border-zinc-700 bg-zinc-900" : "bg-background"
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ))}
    </>
  );
}

function StorefrontAuthBlock({ sf, variant }: { sf: StorefrontState; variant: Variant }) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground text-center">
        Connectez-vous pour commander
      </p>
      <StorefrontAuthForm sf={sf} variant={variant} />
      <p className="text-center text-xs">
        <button
          type="button"
          className="text-primary underline"
          onClick={() => sf.setShowAuthModal(true)}
        >
          Ouvrir en plein écran
        </button>
      </p>
    </div>
  );
}

export function CartCheckoutForm({
  sf,
  accent,
  variant = "light",
}: {
  sf: StorefrontState;
  accent: string;
  variant?: Variant;
}) {
  const inputClass = variant === "dark" ? "bg-zinc-900 border-zinc-700" : "";

  if (sf.authLoading) {
    return <p className="text-sm text-muted-foreground text-center py-4">Chargement…</p>;
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-between text-lg font-bold">
        <span>Total</span>
        <span style={{ color: accent }}>{formatCurrency(sf.payableTotal, sf.currency)}</span>
      </div>
      {sf.appliedCoupon && (
        <p className="text-xs text-emerald-600">
          Code {sf.appliedCoupon.code} : −{formatCurrency(sf.appliedCoupon.discountAmount, sf.currency)}
        </p>
      )}

      {sf.customer && (
        <div className="space-y-2">
          <div className="flex gap-2">
            <Input
              value={sf.couponInput}
              onChange={(e) => sf.setCouponInput(e.target.value.toUpperCase())}
              placeholder="Code promo (ex. BIENVENUE10)"
              className={inputClass}
            />
            <Button type="button" variant="outline" onClick={() => void sf.applyCoupon()}>
              OK
            </Button>
          </div>
          {sf.couponError && <p className="text-xs text-destructive">{sf.couponError}</p>}
          {sf.loyaltyPoints > 0 && (
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={sf.redeemPoints > 0}
                onChange={(e) =>
                  sf.setRedeemPoints(
                    e.target.checked ? Math.min(sf.loyaltyPoints, Math.floor(sf.total / 20)) : 0
                  )
                }
              />
              Utiliser {sf.loyaltyPoints} point(s) fidélité
            </label>
          )}
        </div>
      )}

      {sf.customer ? (
        <div className={`rounded-xl border p-3 text-sm ${variant === "dark" ? "border-zinc-700" : ""}`}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-medium flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                {sf.customer.name}
              </p>
              <p className="text-xs text-muted-foreground mt-1">{sf.customer.email}</p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-8 px-2 text-muted-foreground"
              onClick={() => void sf.logout()}
            >
              <LogOut className="h-4 w-4 mr-1" />
              Déconnexion
            </Button>
          </div>
          <Link
            href={shopHref(sf.shopSlug, "/compte")}
            className="text-xs text-primary underline mt-2 inline-block"
          >
            Mon compte — commandes & messages
          </Link>
        </div>
      ) : (
        <StorefrontAuthBlock sf={sf} variant={variant} />
      )}

      {sf.customer && (
        <>
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Zone de livraison *</label>
            <select
              className={cn("w-full h-10 rounded-lg border bg-background px-3 text-sm", inputClass)}
              value={sf.deliveryCity}
              onChange={(e) => sf.setDeliveryCity(e.target.value)}
            >
              <option value="Conakry">Conakry (3 jours pour confirmer la réception)</option>
              <option value="Intérieur du pays">Intérieur du pays (7 jours)</option>
            </select>
          </div>
          <Input
            value={sf.deliveryAddress}
            onChange={(e) => sf.setDeliveryAddress(e.target.value)}
            placeholder="Quartier, commune, adresse précise..."
            className={inputClass}
          />
          <Textarea
            value={sf.notes}
            onChange={(e) => sf.setNotes(e.target.value)}
            placeholder="Instructions complémentaires..."
            rows={2}
            className={inputClass}
          />
          <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={sf.acceptTerms}
              onChange={(e) => sf.setAcceptTerms(e.target.checked)}
              className="mt-0.5 rounded border"
            />
            <span>
              J&apos;accepte les{" "}
              <a
                href="/legal/marketplace"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline"
              >
                conditions de vente et livraison Michevox
              </a>
              .
            </span>
          </label>
          <Button
            onClick={() => void sf.submitOrder()}
            loading={sf.submitting}
            disabled={sf.cart.length === 0}
            className="w-full"
            size="lg"
            style={{ backgroundColor: accent }}
          >
            <Send className="h-4 w-4 mr-2" />
            Commander — paiement LengoPay
          </Button>
        </>
      )}

      {sf.error && (
        <p className="text-sm text-destructive bg-destructive/10 p-2 rounded-lg">{sf.error}</p>
      )}
      {sf.success && (
        <p className="text-sm text-emerald-700 bg-emerald-50 dark:bg-emerald-900/30 p-2 rounded-lg">
          {sf.success}
        </p>
      )}
    </div>
  );
}
