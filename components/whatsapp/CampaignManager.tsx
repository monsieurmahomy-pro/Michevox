"use client";

import { useCallback, useEffect, useState } from "react";
import { Megaphone, Play, Loader2, Plus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

type Campaign = {
  id: string;
  name: string;
  channel: string;
  status: string;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  message: string;
};

const statusVariant: Record<string, "success" | "warning" | "info" | "secondary"> = {
  completed: "success",
  running: "info",
  scheduled: "warning",
  draft: "secondary",
};

export default function CampaignManager() {
  const [items, setItems] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    message: "",
    channel: "facebook" as "facebook" | "tiktok",
    landingUrl: "",
    budgetGnf: "",
    segmentStage: "",
    segmentTags: "",
  });

  const load = useCallback(async () => {
    const res = await fetch("/api/campaigns", { credentials: "include" });
    const data = (await res.json()) as { campaigns?: Campaign[] };
    setItems(data.campaigns ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createCampaign(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/campaigns", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        message: form.message,
        channel: form.channel,
        landingUrl: form.landingUrl || undefined,
        budgetGnf: form.budgetGnf ? Number(form.budgetGnf) : undefined,
        segmentStage: form.segmentStage || undefined,
        segmentTags: form.segmentTags || undefined,
        antiBanEnabled: false,
      }),
    });
      setForm({
        name: "",
        message: "",
        channel: "facebook",
        landingUrl: "",
        budgetGnf: "",
        segmentStage: "",
        segmentTags: "",
      });
    await load();
  }

  async function runCampaign(id: string) {
    setRunning(id);
    await fetch(`/api/campaigns/${id}/run`, {
      method: "POST",
      credentials: "include",
    });
    await load();
    setRunning(null);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Plus className="h-5 w-5 text-primary" />
            Nouvelle campagne Facebook / TikTok
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void createCampaign(e)} className="space-y-3">
            <Input
              placeholder="Nom de la campagne"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <select
              value={form.channel}
              onChange={(e) =>
                setForm({
                  ...form,
                  channel: e.target.value as "facebook" | "tiktok",
                })
              }
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="facebook">Facebook</option>
              <option value="tiktok">TikTok</option>
            </select>
            <Textarea
              placeholder="Texte de la publication (offre, bénéfices, appel à l’action)"
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              required
              rows={3}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                placeholder="URL de destination (boutique ou produit)"
                value={form.landingUrl}
                onChange={(e) => setForm({ ...form, landingUrl: e.target.value })}
              />
              <Input
                type="number"
                placeholder="Budget (GNF)"
                value={form.budgetGnf}
                onChange={(e) => setForm({ ...form, budgetGnf: e.target.value })}
              />
              <Input
                placeholder="Audience CRM — étape (ex. new)"
                value={form.segmentStage}
                onChange={(e) => setForm({ ...form, segmentStage: e.target.value })}
              />
              <Input
                placeholder="Audience CRM — tag"
                value={form.segmentTags}
                onChange={(e) => setForm({ ...form, segmentTags: e.target.value })}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Les campagnes ciblent Facebook ou TikTok. L’audience CRM sert à dimensionner le public.
            </p>
            <Button type="submit">Créer et préparer les destinataires</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Megaphone className="h-5 w-5 text-primary" />
            Campagnes
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading && (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          )}
          {!loading && items.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">
              Aucune campagne. Créez-en une ci-dessus.
            </p>
          )}
          {items.map((c) => (
            <div
              key={c.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border bg-card"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-medium">{c.name}</p>
                  <Badge variant={statusVariant[c.status] ?? "secondary"}>
                    {c.status}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                  {c.message}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {c.channel === "tiktok" ? "TikTok" : c.channel === "facebook" ? "Facebook" : c.channel}
                  {" · "}
                  {c.sentCount}/{c.totalRecipients} diffusés
                  {c.failedCount > 0 && ` · ${c.failedCount} échecs`}
                </p>
              </div>
              {c.status !== "completed" && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={running === c.id}
                  onClick={() => void runCampaign(c.id)}
                >
                  {running === c.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Play className="h-4 w-4 mr-1" />
                      Publier
                    </>
                  )}
                </Button>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
