"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  CreditCard,
  Eye,
  ExternalLink,
  Loader2,
  Lock,
  Palette,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatTemplatePrice, TEMPLATE_PRICE_GNF } from "@/lib/storefront/templates";
import type { StorefrontTemplateMeta } from "@/lib/storefront/templates";
import { shopHref } from "@/lib/shop-url";

type TemplateRow = StorefrontTemplateMeta & {
  owned: boolean;
  active: boolean;
};

type ShopAppearance = {
  id: string;
  storefrontTemplateId: string;
  themeColor: string;
  themeFont: string;
  headerLayout: string;
  footerText: string | null;
};

const FONTS = [
  { value: "Inter", label: "Inter (moderne)" },
  { value: "Georgia", label: "Georgia (élégant)" },
  { value: "system-ui", label: "Système" },
];

const HEADERS = [
  { value: "default", label: "Standard" },
  { value: "centered", label: "Centré" },
  { value: "minimal", label: "Minimal" },
];

function TemplatePreviewMock({ template }: { template: TemplateRow }) {
  return (
    <div
      className={cn(
        "h-32 rounded-lg bg-gradient-to-br relative overflow-hidden border",
        template.previewGradient
      )}
    >
      <div
        className="absolute bottom-3 left-3 right-3 h-14 rounded-md bg-white/90 dark:bg-zinc-900/90 backdrop-blur shadow-sm flex items-center gap-2 px-2"
      >
        <div
          className="h-8 w-8 rounded shrink-0"
          style={{ backgroundColor: template.previewAccent }}
        />
        <div className="flex-1 space-y-1">
          <div className="h-2 w-16 rounded bg-muted" />
          <div className="h-2 w-10 rounded bg-muted/60" />
        </div>
      </div>
      {!template.isFree && (
        <span className="absolute top-2 right-2 text-[10px] font-bold uppercase tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded-full">
          LengoPay
        </span>
      )}
    </div>
  );
}

function TemplateCard({
  tpl,
  isActive,
  canUse,
  saving,
  purchasing,
  onPurchase,
  onApply,
  onPreview,
}: {
  tpl: TemplateRow;
  isActive: boolean;
  canUse: boolean;
  saving: boolean;
  purchasing: string | null;
  onPurchase: () => void;
  onApply: () => void;
  onPreview: () => void;
}) {
  return (
    <Card
      className={cn(
        "overflow-hidden transition-all",
        isActive && "ring-2 ring-primary shadow-md"
      )}
    >
      <CardContent className="p-4 space-y-3">
        <TemplatePreviewMock template={tpl} />
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold">{tpl.name}</h3>
            <p className="text-xs text-muted-foreground">{tpl.tagline}</p>
          </div>
          {tpl.isFree ? (
            <Badge variant="success">Gratuit</Badge>
          ) : tpl.owned ? (
            <Badge variant="success">Acquis</Badge>
          ) : (
            <Badge variant="secondary">{formatTemplatePrice(tpl.priceGnf)}</Badge>
          )}
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">{tpl.description}</p>
        <div className="flex flex-wrap gap-2">
          {!tpl.isFree && !tpl.owned && (
            <Button
              size="sm"
              className="flex-1"
              loading={purchasing === tpl.id}
              onClick={onPurchase}
            >
              <CreditCard className="h-3.5 w-3.5 mr-1.5" />
              Acheter — LengoPay
            </Button>
          )}
          {canUse && (
            <Button
              size="sm"
              variant={isActive ? "default" : "outline"}
              className="flex-1"
              disabled={saving || isActive}
              onClick={onApply}
            >
              {isActive ? (
                <>
                  <Check className="h-3.5 w-3.5 mr-1" /> Actif
                </>
              ) : (
                "Appliquer"
              )}
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={onPreview} title="Aperçu">
            <Eye className="h-4 w-4" />
          </Button>
          {!canUse && (
            <span className="inline-flex items-center text-xs text-muted-foreground gap-1 px-2">
              <Lock className="h-3 w-3" /> Premium
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function ShopAppearancePanel({
  shopId,
  shopSlug,
  onSaved,
}: {
  shopId: string;
  shopSlug: string;
  onSaved?: () => void;
}) {
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [shop, setShop] = useState<ShopAppearance | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const [themeColor, setThemeColor] = useState("#25D366");
  const [themeFont, setThemeFont] = useState("Inter");
  const [headerLayout, setHeaderLayout] = useState("default");
  const [footerText, setFooterText] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("classic");

  const load = useCallback(async () => {
    if (!shopId) return;
    setLoading(true);
    const res = await fetch(`/api/shop/templates?shopId=${encodeURIComponent(shopId)}`, {
      credentials: "include",
    });
    const data = await res.json();
    if (res.ok) {
      setTemplates(data.templates ?? []);
      const s = data.shop as ShopAppearance;
      setShop(s);
      setThemeColor(s.themeColor ?? "#25D366");
      setThemeFont(s.themeFont ?? "Inter");
      setHeaderLayout(s.headerLayout ?? "default");
      setFooterText(s.footerText ?? "");
      setSelectedTemplate(s.storefrontTemplateId ?? "classic");
    }
    setLoading(false);
  }, [shopId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("template_paid") && params.get("shopId") === shopId) {
      setMsg("Paiement LengoPay reçu ! Le modèle est activé sur votre boutique.");
      void load();
      onSaved?.();
    }
    if (params.get("template_failed") && params.get("shopId") === shopId) {
      setError("Paiement LengoPay annulé ou échoué. Vous pouvez réessayer.");
    }
  }, [shopId, load, onSaved]);

  async function openPreview(templateId?: string) {
    setError("");
    const tokenRes = await fetch("/api/shop/preview-token", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shopId }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenRes.ok) {
      setError(tokenData.error ?? "Aperçu impossible");
      return;
    }
    let url = tokenData.previewUrl as string;
    if (templateId) url += `&draft_template=${templateId}`;
    setPreviewUrl(url);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  async function purchaseTemplate(templateId: string) {
    setPurchasing(templateId);
    setError("");
    setMsg("");
    try {
      const res = await fetch("/api/shop/templates/purchase", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shopId, templateId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Impossible d'ouvrir le paiement LengoPay");
        return;
      }
      if (data.alreadyOwned) {
        setMsg(data.message);
        void load();
        return;
      }
      const payUrl = data.checkoutUrl ?? data.paymentUrl;
      if (!payUrl) {
        setError("LengoPay n'a pas renvoyé d'URL de paiement. Réessayez ou contactez le support.");
        return;
      }
      setMsg("Redirection vers LengoPay…");
      window.location.assign(payUrl);
    } catch {
      setError("Erreur réseau — impossible de joindre LengoPay.");
    } finally {
      setPurchasing(null);
    }
  }

  async function applyTemplate(templateId: string, withDefaults: boolean) {
    setSaving(true);
    setError("");
    const res = await fetch("/api/shop/appearance", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shopId,
        storefrontTemplateId: templateId,
        applyTemplateDefaults: withDefaults,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "Application impossible");
      return;
    }
    setSelectedTemplate(templateId);
    setMsg("Modèle appliqué à votre boutique.");
    void load();
    onSaved?.();
  }

  async function saveCustomization() {
    setSaving(true);
    setError("");
    const res = await fetch("/api/shop/appearance", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shopId,
        themeColor,
        themeFont,
        headerLayout,
        footerText: footerText.trim() || null,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "Enregistrement impossible");
      return;
    }
    setMsg("Personnalisation enregistrée.");
    onSaved?.();
  }

  if (!shopId) {
    return (
      <p className="text-muted-foreground text-sm">Sélectionnez une boutique pour gérer l&apos;apparence.</p>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Palette className="h-5 w-5 text-primary" />
            Modèles de vitrine
          </h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            <strong>Classique Michevox</strong> est gratuit. <strong>Luxe Noir</strong> et{" "}
            <strong>Prestige Gold</strong> : {TEMPLATE_PRICE_GNF.toLocaleString("fr-FR")} GNF chacun,
            paiement unique par boutique via <strong>LengoPay</strong> (bouton Acheter).
          </p>
        </div>
        <Button variant="outline" onClick={() => void openPreview()}>
          <Eye className="h-4 w-4 mr-2" />
          Aperçu boutique
        </Button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>
      )}
      {msg && (
        <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 text-sm">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl">
        {templates.map((tpl) => (
          <TemplateCard
            key={tpl.id}
            tpl={tpl}
            isActive={tpl.active || selectedTemplate === tpl.id}
            canUse={tpl.isFree || tpl.owned}
            saving={saving}
            purchasing={purchasing}
            onPurchase={() => void purchaseTemplate(tpl.id)}
            onApply={() => void applyTemplate(tpl.id, true)}
            onPreview={() => void openPreview(tpl.id)}
          />
        ))}
      </div>

      <Card>
        <CardContent className="p-6 space-y-5">
          <h3 className="font-semibold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Personnalisation
          </h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Couleur d&apos;accent</label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={themeColor}
                  onChange={(e) => setThemeColor(e.target.value)}
                  className="h-10 w-14 rounded-lg border cursor-pointer"
                />
                <Input value={themeColor} onChange={(e) => setThemeColor(e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Police</label>
              <select
                className="w-full h-10 rounded-lg border bg-background px-3 text-sm"
                value={themeFont}
                onChange={(e) => setThemeFont(e.target.value)}
              >
                {FONTS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Style d&apos;en-tête</label>
              <select
                className="w-full h-10 rounded-lg border bg-background px-3 text-sm"
                value={headerLayout}
                onChange={(e) => setHeaderLayout(e.target.value)}
              >
                {HEADERS.map((h) => (
                  <option key={h.value} value={h.value}>
                    {h.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <label className="text-sm font-medium">Texte de pied de page</label>
              <Textarea
                value={footerText}
                onChange={(e) => setFooterText(e.target.value)}
                placeholder="Ex. Livraison Conakry — Paiement sécurisé LengoPay"
                rows={2}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => void saveCustomization()} loading={saving}>
              Enregistrer la personnalisation
            </Button>
            {previewUrl && (
              <Button variant="outline" asChild>
                <a href={previewUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Rouvrir l&apos;aperçu
                </a>
              </Button>
            )}
            <Button variant="outline" asChild>
              <a href={shopHref(shopSlug)} target="_blank" rel="noopener noreferrer">
                Vitrine publique
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
