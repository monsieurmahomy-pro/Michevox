"use client";

import { useState } from "react";
import { Sparkles, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Modal } from "@/components/ui/modal";

export type AiProductFormPayload = {
  title: string;
  description: string;
  price: string;
  promoPrice: string;
  sku: string;
  status: string;
  allowNegotiation: boolean;
  isPublished: boolean;
  isFeatured: boolean;
  featuredImageUrl: string;
  galleryImages: string[];
  categoryId: string;
  stock: string;
  tagIds: string[];
  promoEndsAt?: string;
  sizesText?: string;
  colorsText?: string;
  variants?: { size: string; color: string; stock: string; sku: string }[];
  sizes?: string[];
  colors?: string[];
};

export default function AiProductCreator({
  open,
  shopId,
  onClose,
  onDraft,
}: {
  open: boolean;
  shopId: string;
  onClose: () => void;
  onDraft: (payload: AiProductFormPayload) => void;
}) {
  const [hint, setHint] = useState("");
  const [urls, setUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  async function uploadFiles(files: File[]) {
    const payload = new FormData();
    files.forEach((f) => payload.append("files", f));
    const res = await fetch("/api/uploads/images", { method: "POST", body: payload });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "Upload impossible");
    return (data.urls ?? []) as string[];
  }

  async function handleFiles(files: File[]) {
    setError("");
    setUploading(true);
    try {
      const uploaded = await uploadFiles(files);
      setUrls((prev) => [...prev, ...uploaded].slice(0, 8));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload échoué");
    } finally {
      setUploading(false);
    }
  }

  async function generate() {
    if (!shopId) {
      setError("Sélectionnez une boutique");
      return;
    }
    if (urls.length === 0) {
      setError("Ajoutez au moins une photo du produit");
      return;
    }
    setError("");
    setGenerating(true);
    try {
      const res = await fetch("/api/shop/products/ai-draft", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shopId, imageUrls: urls, hint: hint.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Génération impossible");
        return;
      }
      const draft = data.draft as {
        title: string;
        description: string;
        price: number | null;
        promoPrice: number | null;
        sku: string | null;
        status: string;
        allowNegotiation: boolean;
        featuredImageUrl: string;
        galleryImages: string[];
        categoryId: string | null;
        sizes?: string[];
        colors?: string[];
      };
      onDraft({
        title: draft.title,
        description: draft.description,
        price: draft.price != null ? String(draft.price) : "",
        promoPrice: draft.promoPrice != null ? String(draft.promoPrice) : "",
        sku: draft.sku ?? "",
        status: draft.status ?? "sale",
        allowNegotiation: draft.allowNegotiation ?? false,
        isPublished: true,
        isFeatured: false,
        featuredImageUrl: draft.featuredImageUrl,
        galleryImages: draft.galleryImages ?? [],
        categoryId: draft.categoryId ?? "",
        stock: "",
        tagIds: [],
        sizes: draft.sizes ?? [],
        colors: draft.colors ?? [],
      });
      setHint("");
      setUrls([]);
      onClose();
    } catch {
      setError("Erreur réseau");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Créer un produit avec l’IA"
      description="Photos + un message : prix, promo, tailles, couleurs. L’agent remplit la fiche, enrichit la photo principale et génère d’autres visuels. Vous validez avant publication."
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Photos du produit</label>
          <Input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              if (files.length) void handleFiles(files);
            }}
          />
          {uploading && <p className="text-xs text-muted-foreground">Upload en cours…</p>}
          {urls.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {urls.map((url) => (
                <div key={url} className="relative group">
                  <img src={url} alt="" className="h-16 w-16 rounded-lg object-cover border" />
                  <button
                    type="button"
                    onClick={() => setUrls((prev) => prev.filter((u) => u !== url))}
                    className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-destructive text-white flex items-center justify-center opacity-0 group-hover:opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Ce que l’agent doit faire</label>
          <Textarea
            value={hint}
            onChange={(e) => setHint(e.target.value)}
            placeholder="Ce produit coûte 150000 GNF, promo 110000 GNF, tailles L, XL, M, couleurs rouge, bleu, vert. Enrichis la photo et génère d’autres visuels qui attirent le client."
            rows={5}
            maxLength={2000}
          />
          <p className="text-[11px] text-muted-foreground">{hint.length}/2000</p>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button type="button" onClick={() => void generate()} disabled={generating || uploading}>
            {generating ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 mr-2" />
            )}
            {generating ? "L’agent génère la fiche…" : "Améliorer et remplir"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
