"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bot, MessageCircle, Send, User, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { StorefrontShop } from "@/lib/storefront/types";
import { shopHref } from "@/lib/shop-url";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

const WELCOME = (shopName: string) =>
  `Bonjour ! Je suis **Mahomy**, l'assistant commercial de **${shopName}** sur Michevox. Je peux vous renseigner sur nos produits, vos commandes, le paiement LengoPay et la politique de livraison. Comment puis-je vous aider ?`;

export default function StorefrontMahomyWidget({
  shop,
  accent,
  variant = "light",
}: {
  shop: StorefrontShop;
  accent: string;
  variant?: "light" | "dark" | "gold";
}) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [handoff, setHandoff] = useState(false);
  const [aiWarning, setAiWarning] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadHistory = useCallback(async () => {
    const res = await fetch(`/api/public/shop/${shop.slug}/mahomy/chat`, {
      credentials: "include",
    });
    const data = await res.json();
    if (data.customer) {
      setLoggedIn(true);
      if (data.messages?.length) {
        setMessages(
          data.messages.map((m: { id: string; role: string; content: string }) => ({
            id: m.id,
            role: m.role as "user" | "assistant",
            content: m.content,
          }))
        );
        return;
      }
    } else {
      setLoggedIn(false);
    }
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content: WELCOME(shop.name),
      },
    ]);
  }, [shop.slug, shop.name]);

  useEffect(() => {
    if (open && messages.length === 0) {
      void loadHistory();
    }
  }, [open, messages.length, loadHistory]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
    };
    const history = messages
      .filter((m) => m.id !== "welcome")
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(`/api/public/shop/${shop.slug}/mahomy/chat`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: "assistant",
            content: data.error ?? "Désolé, une erreur est survenue.",
          },
        ]);
        return;
      }
      if (data.handoff) setHandoff(true);
      setAiWarning(data.degraded && data.warning ? String(data.warning) : null);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.reply,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: "Connexion impossible. Réessayez dans un instant.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const panelClass =
    variant === "dark"
      ? "bg-zinc-950 border-zinc-800 text-zinc-100"
      : variant === "gold"
        ? "bg-white border-amber-200"
        : "bg-background border-border";

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-[70] flex items-center gap-2 rounded-full px-4 py-3 shadow-lg shadow-black/20 text-white font-medium text-sm transition-transform hover:scale-105"
          style={{ backgroundColor: accent }}
          aria-label="Ouvrir le chat Mahomy"
        >
          <MessageCircle className="h-5 w-5" />
          <span className="hidden sm:inline">Mahomy</span>
        </button>
      )}

      {open && (
        <div className="fixed bottom-5 right-5 z-[70] w-[min(100vw-2rem,380px)] flex flex-col rounded-2xl border shadow-2xl overflow-hidden animate-slide-up max-h-[min(85vh,560px)]">
          <div
            className="flex items-center justify-between px-4 py-3 text-white shrink-0"
            style={{ backgroundColor: accent }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-9 w-9 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                <Bot className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-sm truncate">Mahomy</p>
                <p className="text-[11px] text-white/80 truncate">Assistant {shop.name}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-lg hover:bg-white/20"
              aria-label="Fermer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {handoff && (
            <div className="bg-amber-50 text-amber-900 text-xs px-3 py-2 border-b border-amber-200">
              Un conseiller humain prendra le relais pour la négociation.
            </div>
          )}

          {aiWarning && !handoff && (
            <div className="bg-sky-50 text-sky-900 text-xs px-3 py-2 border-b border-sky-200">
              Mode limité : {aiWarning}
            </div>
          )}

          {loggedIn === false && (
            <div className="text-xs px-3 py-2 bg-muted/50 border-b flex flex-wrap items-center gap-2">
              <User className="h-3.5 w-3.5" />
              <span>Connectez-vous pour voir vos commandes.</span>
              <Link
                href={shopHref(shop.slug, "/", "?auth=login")}
                className="text-primary underline font-medium"
                onClick={() => setOpen(false)}
              >
                S&apos;inscrire
              </Link>
            </div>
          )}

          <div className={cn("flex-1 overflow-y-auto p-3 space-y-3 min-h-[280px]", panelClass)}>
            {messages.map((m) => (
              <div
                key={m.id}
                className={cn(
                  "rounded-2xl px-3 py-2 text-sm max-w-[90%] whitespace-pre-wrap",
                  m.role === "user"
                    ? "ml-auto bg-primary text-primary-foreground rounded-br-md"
                    : variant === "dark"
                      ? "bg-zinc-900 text-zinc-100 rounded-bl-md"
                      : "bg-muted rounded-bl-md"
                )}
              >
                {m.content.split("**").map((part, i) =>
                  i % 2 === 1 ? <strong key={i}>{part}</strong> : part
                )}
              </div>
            ))}
            {loading && (
              <div className="text-xs text-muted-foreground animate-pulse">Mahomy réfléchit…</div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className={cn("border-t p-3 flex gap-2 shrink-0", panelClass)}>
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Votre message…"
              rows={2}
              className="min-h-[44px] resize-none text-sm"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
            />
            <Button
              type="button"
              size="icon"
              className="shrink-0 self-end"
              style={{ backgroundColor: accent }}
              disabled={loading || !input.trim()}
              onClick={() => void send()}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
