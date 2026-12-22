"use client";

import { useCallback, useEffect, useState } from "react";
import { Store } from "lucide-react";
import MessagesList from "@/components/messages/MessagesList";
import MessageComposer from "@/components/messages/MessageComposer";
import type {
  ConversationSummary,
  MessageShopOption,
} from "@/components/messages/types";

export default function MessagesWorkspace() {
  const [items, setItems] = useState<ConversationSummary[]>([]);
  const [shops, setShops] = useState<MessageShopOption[]>([]);
  const [hasGlobalConfig, setHasGlobalConfig] = useState(false);
  const [shopId, setShopId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/messages/shops", { credentials: "include" })
      .then((r) => r.json())
      .then((data: { shops?: MessageShopOption[]; hasGlobalConfig?: boolean }) => {
        setShops(data.shops ?? []);
        setHasGlobalConfig(Boolean(data.hasGlobalConfig));
        if (data.hasGlobalConfig) {
          setShopId("");
        } else {
          const configured = (data.shops ?? []).find((s) => s.whatsappConfigured);
          if (configured) setShopId(configured.id);
        }
      })
      .catch(() => {});
  }, []);

  const refreshConversations = useCallback(async () => {
    const qs = shopId ? `?shopId=${encodeURIComponent(shopId)}` : "";
    const res = await fetch(`/api/conversations${qs}`, {
      credentials: "include",
    });
    if (!res.ok) {
      setError("Impossible de charger les conversations");
      return;
    }
    const data = (await res.json()) as {
      conversations?: ConversationSummary[];
    };
    setItems(data.conversations ?? []);
    setError(null);
  }, [shopId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      await refreshConversations();
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshConversations]);

  useEffect(() => {
    const id = window.setInterval(() => {
      void refreshConversations();
    }, 8000);
    return () => window.clearInterval(id);
  }, [refreshConversations]);

  useEffect(() => {
    setSelectedId(null);
  }, [shopId]);

  useEffect(() => {
    if (!loading && items.length > 0 && !selectedId) {
      setSelectedId(items[0].id);
    }
  }, [loading, items, selectedId]);

  const selected = items.find((c) => c.id === selectedId) ?? null;
  const activeShop = shops.find((s) => s.id === shopId);

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Store className="h-4 w-4" />
          <span className="font-medium text-foreground">Boutique WhatsApp</span>
        </div>
        <select
          value={shopId}
          onChange={(e) => setShopId(e.target.value)}
          className="flex h-9 max-w-xs rounded-lg border border-input bg-background px-3 text-sm"
        >
          {hasGlobalConfig && (
            <option value="">Configuration globale (.env)</option>
          )}
          {shops.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
              {s.whatsappConfigured ? "" : " (API non configurée)"}
            </option>
          ))}
        </select>
        {shopId && activeShop && !activeShop.whatsappConfigured && !hasGlobalConfig && (
          <p className="text-xs text-amber-600">
            Renseignez Phone Number ID et token dans les paramètres de la boutique.
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1">
          <MessagesList
            loading={loading}
            error={error}
            conversations={items}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onRefresh={refreshConversations}
          />
        </div>
        <div className="lg:col-span-2">
          <MessageComposer
            contact={selected}
            shopId={shopId || null}
            onRefreshConversations={refreshConversations}
          />
        </div>
      </div>
    </div>
  );
}