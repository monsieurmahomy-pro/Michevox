"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Cookie } from "lucide-react";
import { Button } from "@/components/ui/button";

export const CONSENT_KEY = "michevox-consent";
export const CONSENT_EVENT = "michevox-consent";

export function getStoredConsent(): "all" | "essential" | null {
  if (typeof window === "undefined") return null;
  const value = window.localStorage.getItem(CONSENT_KEY);
  if (value === "all" || value === "essential") return value;
  return null;
}

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(!getStoredConsent());
  }, []);

  function save(value: "all" | "essential") {
    window.localStorage.setItem(CONSENT_KEY, value);
    window.dispatchEvent(new Event(CONSENT_EVENT));
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-labelledby="cookie-title"
      className="fixed bottom-4 left-4 right-4 z-[80] mx-auto max-w-3xl rounded-2xl border bg-card p-4 shadow-2xl sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Cookie className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p id="cookie-title" className="font-semibold">
            Cookies et mesure d&apos;audience
          </p>
          <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
            Michevox utilise des cookies essentiels (connexion, thème) pour faire
            fonctionner le site. Avec votre accord, nous mesurons aussi
            l&apos;audience de façon agrégée, sans publicité.{" "}
            <Link href="/legal/cookies" className="text-primary underline underline-offset-2">
              Politique cookies
            </Link>
          </p>
          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => save("essential")}>
              Essentiels uniquement
            </Button>
            <Button onClick={() => save("all")}>Tout accepter</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
