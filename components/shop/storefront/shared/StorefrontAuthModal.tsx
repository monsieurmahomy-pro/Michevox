"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { StorefrontState } from "@/components/shop/storefront/useStorefront";

type Variant = "light" | "dark" | "gold";

export function StorefrontAuthForm({
  sf,
  variant = "light",
}: {
  sf: StorefrontState;
  variant?: Variant;
}) {
  const inputClass =
    variant === "dark"
      ? "bg-zinc-900 border-zinc-700 text-zinc-100"
      : variant === "gold"
        ? "border-amber-200 bg-white"
        : "";

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => sf.setAuthMode("login")}
          className={cn(
            "flex-1 text-sm font-medium py-2.5 rounded-lg transition-colors",
            sf.authMode === "login"
              ? "bg-primary text-primary-foreground"
              : variant === "dark"
                ? "bg-zinc-800 text-zinc-300"
                : "bg-muted text-muted-foreground"
          )}
        >
          Connexion
        </button>
        <button
          type="button"
          onClick={() => sf.setAuthMode("register")}
          className={cn(
            "flex-1 text-sm font-medium py-2.5 rounded-lg transition-colors",
            sf.authMode === "register"
              ? "bg-primary text-primary-foreground"
              : variant === "dark"
                ? "bg-zinc-800 text-zinc-300"
                : "bg-muted text-muted-foreground"
          )}
        >
          Inscription
        </button>
      </div>

      {sf.authMode === "register" && (
        <>
          <Input
            value={sf.authName}
            onChange={(e) => sf.setAuthName(e.target.value)}
            placeholder="Nom complet *"
            className={inputClass}
          />
          <Input
            value={sf.authPhone}
            onChange={(e) => sf.setAuthPhone(e.target.value)}
            placeholder="Téléphone *"
            className={inputClass}
          />
        </>
      )}

      <Input
        type="email"
        value={sf.authEmail}
        onChange={(e) => sf.setAuthEmail(e.target.value)}
        placeholder="Email *"
        className={inputClass}
      />
      <Input
        type="password"
        value={sf.authPassword}
        onChange={(e) => sf.setAuthPassword(e.target.value)}
        placeholder="Mot de passe *"
        className={inputClass}
      />

      {sf.authError && (
        <p className="text-xs text-destructive bg-destructive/10 p-2.5 rounded-lg">{sf.authError}</p>
      )}

      <Button
        type="button"
        className="w-full"
        size="lg"
        loading={sf.authSubmitting}
        onClick={() => void sf.submitAuth()}
      >
        {sf.authMode === "register" ? "Créer mon compte client" : "Se connecter"}
      </Button>

      <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
        Votre compte est lié à cette boutique. Vos informations seront ajoutées au CRM du vendeur
        avec le statut « Nouveau ».
      </p>
    </div>
  );
}

export default function StorefrontAuthModal({
  sf,
  variant = "light",
}: {
  sf: StorefrontState;
  variant?: Variant;
}) {
  if (!sf.showAuthModal) return null;

  const panelClass =
    variant === "dark"
      ? "bg-zinc-950 text-zinc-100 border-zinc-800"
      : variant === "gold"
        ? "bg-gradient-to-b from-amber-50 to-white border-amber-200"
        : "bg-background";

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4"
      onClick={() => sf.setShowAuthModal(false)}
    >
      <div
        className={cn("w-full max-w-md rounded-2xl border shadow-2xl p-6 animate-slide-up", panelClass)}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-semibold">
              {sf.authMode === "register" ? "Créer un compte" : "Se connecter"}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Accédez à votre espace client sur cette boutique
            </p>
          </div>
          <button
            type="button"
            onClick={() => sf.setShowAuthModal(false)}
            className={cn(
              "p-2 rounded-lg",
              variant === "dark" ? "hover:bg-zinc-800" : "hover:bg-muted"
            )}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <StorefrontAuthForm sf={sf} variant={variant} />
      </div>
    </div>
  );
}
