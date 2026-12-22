"use client";

import { useEffect, useState } from "react";
import { Sparkles, Zap, FileText, LayoutTemplate } from "lucide-react";
import { Button } from "@/components/ui/button";

type QuickReply = { id: string; title: string; body: string };
type LocalTemplate = { id: string; name: string; body: string };
type WaTemplate = { name: string; language: string; status: string };
type Agent = { id: string; name: string };

type Props = {
  contactId: string;
  shopId: string | null;
  onInsertText: (text: string) => void;
  onTemplateSent?: () => void;
};

export default function MessageToolsBar({
  contactId,
  shopId,
  onInsertText,
  onTemplateSent,
}: Props) {
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>([]);
  const [templates, setTemplates] = useState<LocalTemplate[]>([]);
  const [waTemplates, setWaTemplates] = useState<WaTemplate[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [suggesting, setSuggesting] = useState(false);
  const [waParam, setWaParam] = useState("");

  useEffect(() => {
    const qs = shopId ? `?shopId=${encodeURIComponent(shopId)}` : "";
    void fetch(`/api/quick-replies${qs}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d: { quickReplies?: QuickReply[] }) => setQuickReplies(d.quickReplies ?? []));
    void fetch("/api/message-templates", { credentials: "include" })
      .then((r) => r.json())
      .then((d: { templates?: LocalTemplate[] }) => setTemplates(d.templates ?? []));
    void fetch(`/api/whatsapp/templates${qs}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d: { templates?: WaTemplate[] }) => setWaTemplates(d.templates ?? []))
      .catch(() => setWaTemplates([]));
    void fetch("/api/team/agents", { credentials: "include" })
      .then((r) => r.json())
      .then((d: { agents?: Agent[] }) => setAgents(d.agents ?? []));
  }, [shopId]);

  async function suggestAi() {
    setSuggesting(true);
    try {
      const res = await fetch("/api/ai/suggest", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contactId, mode: "suggest_reply" }),
      });
      const d = (await res.json()) as { text?: string };
      if (d.text) onInsertText(d.text);
    } finally {
      setSuggesting(false);
    }
  }

  async function assign(agentId: string) {
    await fetch(`/api/contacts/${contactId}/assign`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignedToUserId: agentId || null }),
    });
  }

  async function sendMetaTemplate(templateName: string, language: string) {
    const res = await fetch("/api/messages/template", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contactId,
        shopId,
        templateName,
        languageCode: language,
        bodyParameters: waParam.trim() ? [waParam.trim()] : [],
      }),
    });
    if (res.ok) {
      setWaParam("");
      onTemplateSent?.();
    }
  }

  return (
    <div className="px-3 py-2 border-b flex flex-wrap items-center gap-2 bg-muted/20">
      {quickReplies.length > 0 && (
        <select
          className="h-8 text-xs rounded-lg border bg-background px-2 max-w-[130px]"
          defaultValue=""
          onChange={(e) => {
            const q = quickReplies.find((x) => x.id === e.target.value);
            if (q) onInsertText(q.body);
            e.target.value = "";
          }}
        >
          <option value="">Réponse rapide</option>
          {quickReplies.map((q) => (
            <option key={q.id} value={q.id}>
              {q.title}
            </option>
          ))}
        </select>
      )}
      {templates.length > 0 && (
        <select
          className="h-8 text-xs rounded-lg border bg-background px-2 max-w-[120px]"
          defaultValue=""
          onChange={(e) => {
            const t = templates.find((x) => x.id === e.target.value);
            if (t) onInsertText(t.body);
            e.target.value = "";
          }}
        >
          <option value="">Modèle local</option>
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      )}
      {waTemplates.length > 0 && (
        <div className="flex items-center gap-1">
          <LayoutTemplate className="h-3.5 w-3.5 text-emerald-600" />
          <select
            className="h-8 text-xs rounded-lg border bg-background px-2 max-w-[120px]"
            defaultValue=""
            onChange={(e) => {
              const name = e.target.value;
              if (!name) return;
              const t = waTemplates.find((x) => x.name === name);
              if (t) void sendMetaTemplate(t.name, t.language);
              e.target.value = "";
            }}
          >
            <option value="">Modèle Meta ✓</option>
            {waTemplates.map((t) => (
              <option key={t.name} value={t.name}>
                {t.name}
              </option>
            ))}
          </select>
          <input
            className="h-8 w-20 text-xs rounded-lg border px-2"
            placeholder="Var."
            value={waParam}
            onChange={(e) => setWaParam(e.target.value)}
          />
        </div>
      )}
      {agents.length > 0 && (
        <select
          className="h-8 text-xs rounded-lg border bg-background px-2 max-w-[120px]"
          defaultValue=""
          onChange={(e) => void assign(e.target.value)}
        >
          <option value="">Assigner à</option>
          {agents.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      )}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-8 text-xs gap-1"
        disabled={suggesting}
        onClick={() => void suggestAi()}
      >
        <Sparkles className="h-3.5 w-3.5" />
        IA
      </Button>
      <a
        href="/dashboard/automation"
        className="inline-flex items-center h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
      >
        <Zap className="h-3.5 w-3.5 mr-1" />
        Auto
      </a>
      <a
        href="/dashboard/campaigns"
        className="inline-flex items-center h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
      >
        <FileText className="h-3.5 w-3.5 mr-1" />
        Campagnes
      </a>
    </div>
  );
}
