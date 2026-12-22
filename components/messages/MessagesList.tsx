"use client";

import { useMemo, useState } from "react";
import { Search, MessageSquare, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { ConversationSummary } from "@/components/messages/types";

function formatListTime(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "À l'instant";
  if (mins < 60) return `Il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `Il y a ${days} j`;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

type Props = {
  loading: boolean;
  error: string | null;
  conversations: ConversationSummary[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRefresh: () => void;
};

export default function MessagesList({
  loading,
  error,
  conversations,
  selectedId,
  onSelect,
  onRefresh,
}: Props) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(
    () =>
      conversations.filter((c) =>
        c.name.toLowerCase().includes(search.toLowerCase())
      ),
    [conversations, search]
  );

  return (
    <Card className="h-full min-h-[320px]">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-primary" />
            Conversations
          </CardTitle>
          <button
            type="button"
            onClick={() => onRefresh()}
            className="text-xs text-muted-foreground hover:text-foreground underline-offset-2 hover:underline"
          >
            Actualiser
          </button>
        </div>
        <Input
          icon={<Search className="h-4 w-4" />}
          placeholder="Rechercher..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="mt-2"
        />
      </CardHeader>
      <CardContent className="p-2 space-y-1">
        {loading && (
          <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground text-sm">
            <Loader2 className="h-5 w-5 animate-spin" />
            Chargement…
          </div>
        )}
        {!loading && error && (
          <p className="text-sm text-destructive px-2 py-6 text-center">{error}</p>
        )}
        {!loading && !error && filtered.length === 0 && (
          <p className="text-sm text-muted-foreground px-2 py-6 text-center">
            Aucun contact. Ajoutez un contact dans le CRM pour démarrer une
            conversation.
          </p>
        )}
        {!loading &&
          !error &&
          filtered.map((conv) => (
            <button
              key={conv.id}
              type="button"
              onClick={() => onSelect(conv.id)}
              className={cn(
                "w-full flex items-center gap-3 p-3 rounded-xl text-left transition-colors",
                selectedId === conv.id ? "bg-primary/10" : "hover:bg-muted"
              )}
            >
              <Avatar name={conv.name} size="md" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium text-sm truncate">{conv.name}</p>
                  <span className="text-[11px] text-muted-foreground flex-shrink-0">
                    {formatListTime(conv.lastMessageAt)}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {conv.lastMessage ?? "—"}
                </p>
              </div>
              {conv.unread > 0 && (
                <span className="h-5 min-w-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center px-1.5">
                  {conv.unread > 99 ? "99+" : conv.unread}
                </span>
              )}
            </button>
          ))}
      </CardContent>
    </Card>
  );
}
