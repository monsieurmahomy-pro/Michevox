"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import ProductCard from "@/components/shop/storefront/shared/ProductCard";
import type { StorefrontProduct } from "@/lib/storefront/types";
import { shopHref } from "@/lib/shop-url";

type Review = {
  id: string;
  rating: number;
  body: string | null;
  imageUrl: string | null;
  author: string;
  createdAt: string;
};

export default function ProductReviews({
  slug,
  productId,
  accent,
  currency,
  onAdd,
  discussHref,
  canReview,
}: {
  slug: string;
  productId: string;
  accent: string;
  currency: string;
  onAdd: (p: StorefrontProduct) => void;
  discussHref: (p: StorefrontProduct) => string;
  canReview: boolean;
}) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [avg, setAvg] = useState(0);
  const [oftenBought, setOftenBought] = useState<StorefrontProduct[]>([]);
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const res = await fetch(
      `/api/public/shop/${slug}/product-extras?productId=${encodeURIComponent(productId)}`
    );
    if (!res.ok) return;
    const data = await res.json();
    setReviews(data.reviews ?? []);
    setAvg(data.ratingAvg ?? 0);
    setOftenBought(data.oftenBought ?? []);
  }

  useEffect(() => {
    void load();
  }, [slug, productId]);

  async function submit() {
    setMessage("");
    const res = await fetch(`/api/public/shop/${slug}/reviews`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, rating, body }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.error ?? "Avis non enregistré");
      return;
    }
    setBody("");
    setMessage("Merci pour votre avis !");
    await load();
  }

  return (
    <div className="space-y-8">
      {oftenBought.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Souvent acheté avec</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {oftenBought.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                accent={accent}
                currency={currency}
                href={shopHref(slug, `/produit/${p.id}`)}
                onAdd={() => onAdd(p)}
                discussHref={discussHref(p)}
              />
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">
          Avis clients {avg > 0 ? `· ${avg}/5` : ""}
        </h2>
        {canReview && (
          <div className="rounded-xl border p-4 space-y-3">
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} étoiles`}>
                  <Star
                    className={`h-5 w-5 ${n <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`}
                  />
                </button>
              ))}
            </div>
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Comment s'est passé votre achat ?"
              rows={3}
            />
            <Button type="button" onClick={() => void submit()}>
              Publier l&apos;avis
            </Button>
            {message && <p className="text-sm text-muted-foreground">{message}</p>}
          </div>
        )}
        {reviews.length === 0 ? (
          <p className="text-sm text-muted-foreground">Pas encore d&apos;avis. Soyez le premier.</p>
        ) : (
          <ul className="space-y-3">
            {reviews.map((r) => (
              <li key={r.id} className="rounded-xl border p-3">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <span>{r.author}</span>
                  <span className="text-amber-500">{"★".repeat(r.rating)}</span>
                </div>
                {r.body && <p className="text-sm text-muted-foreground mt-1">{r.body}</p>}
                {r.imageUrl && (
                  <img src={r.imageUrl} alt="" className="mt-2 h-24 rounded-lg object-cover" />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
