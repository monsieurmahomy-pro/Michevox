"use client";

import { useEffect, useState } from "react";
import { Sparkles, UserCheck, Settings2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

type AiSettings = {
  autoReplyEnabled: boolean;
  suggestRepliesEnabled: boolean;
  qualifyLeadsEnabled: boolean;
  systemPrompt: string | null;
  model: string;
};

export default function AiHub() {
  const [settings, setSettings] = useState<AiSettings | null>(null);
  const [hasOpenAi, setHasOpenAi] = useState(false);
  const [insight, setInsight] = useState("");
  const [contactId, setContactId] = useState("");
  const [qualifyResult, setQualifyResult] = useState("");

  useEffect(() => {
    void fetch("/api/ai/settings", { credentials: "include" })
      .then((r) => r.json())
      .then((d: { settings?: AiSettings; hasOpenAi?: boolean }) => {
        setSettings(d.settings ?? null);
        setHasOpenAi(Boolean(d.hasOpenAi));
      });
  }, []);

  async function saveSettings(patch: Partial<AiSettings>) {
    const res = await fetch("/api/ai/settings", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const d = (await res.json()) as { settings?: AiSettings };
    if (d.settings) setSettings(d.settings);
  }

  async function loadInsight() {
    const res = await fetch("/api/ai/suggest", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "performance_insight" }),
    });
    const d = (await res.json()) as { text?: string };
    setInsight(d.text ?? "");
  }

  async function qualify() {
    if (!contactId.trim()) return;
    const res = await fetch("/api/ai/qualify", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contactId: contactId.trim() }),
    });
    const d = (await res.json()) as { qualification?: unknown };
    setQualifyResult(JSON.stringify(d.qualification, null, 2));
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Settings2 className="h-5 w-5 text-primary" />
            Assistant IA commercial
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {hasOpenAi
              ? "OpenAI connecté via OPENAI_API_KEY."
              : "Mode heuristique : ajoutez OPENAI_API_KEY dans .env pour l’IA complète."}
          </p>
          {settings && (
            <div className="space-y-3">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={settings.suggestRepliesEnabled}
                  onChange={(e) =>
                    void saveSettings({ suggestRepliesEnabled: e.target.checked })
                  }
                />
                Suggestions de réponses dans Messages
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={settings.qualifyLeadsEnabled}
                  onChange={(e) =>
                    void saveSettings({ qualifyLeadsEnabled: e.target.checked })
                  }
                />
                Qualification automatique des prospects
              </label>
              <Textarea
                placeholder="Prompt système personnalisé (optionnel)"
                value={settings.systemPrompt ?? ""}
                onChange={(e) =>
                  setSettings({ ...settings, systemPrompt: e.target.value })
                }
                onBlur={() =>
                  void saveSettings({ systemPrompt: settings.systemPrompt })
                }
                rows={3}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Sparkles className="h-5 w-5 text-primary" />
            Analyse des performances
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button type="button" variant="outline" onClick={() => void loadInsight()}>
            Générer des recommandations
          </Button>
          {insight && (
            <p className="text-sm whitespace-pre-wrap rounded-lg bg-muted p-3">{insight}</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <UserCheck className="h-5 w-5 text-primary" />
            Qualifier un prospect
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <input
            className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
            placeholder="ID du contact (depuis l’URL Contacts)"
            value={contactId}
            onChange={(e) => setContactId(e.target.value)}
          />
          <Button type="button" onClick={() => void qualify()}>
            Analyser avec l’IA
          </Button>
          {qualifyResult && (
            <pre className="text-xs bg-muted p-3 rounded-lg overflow-auto">{qualifyResult}</pre>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
