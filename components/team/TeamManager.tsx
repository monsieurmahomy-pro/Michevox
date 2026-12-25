"use client";

import { useCallback, useEffect, useState } from "react";
import { Users, UserPlus, Copy, Check } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

type Member = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  permissions: string;
  status: string;
  inviteToken: string | null;
  user: { id: string; name: string; email: string } | null;
};

export default function TeamManager() {
  const [members, setMembers] = useState<Member[]>([]);
  const [form, setForm] = useState({ email: "", name: "", role: "agent" });
  const [lastInviteUrl, setLastInviteUrl] = useState("");
  const [inviteEmailed, setInviteEmailed] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/team/invite", { credentials: "include" });
    const data = (await res.json()) as { members?: Member[] };
    setMembers(data.members ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/team/invite", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = (await res.json()) as { inviteUrl?: string; emailSent?: boolean; error?: string };
    if (data.inviteUrl) {
      setLastInviteUrl(data.inviteUrl);
      setInviteEmailed(Boolean(data.emailSent));
      setForm({ email: "", name: "", role: "agent" });
      await load();
    }
  }

  async function copyInvite() {
    if (!lastInviteUrl) return;
    await navigator.clipboard.writeText(lastInviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <UserPlus className="h-5 w-5 text-primary" />
            Inviter un agent
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void invite(e)} className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <Input
                type="email"
                placeholder="Email *"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
              <Input
                placeholder="Nom affiché"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="agent">Agent (messages + contacts)</option>
              <option value="manager">Manager (accès étendu)</option>
            </select>
            <Button type="submit">Envoyer l&apos;invitation</Button>
          </form>
          {lastInviteUrl && (
            <div className="mt-4 p-3 rounded-lg bg-muted text-sm space-y-2">
              <p className="text-xs text-muted-foreground">
                {inviteEmailed
                  ? "Invitation envoyée par email. Vous pouvez aussi copier le lien."
                  : "Email non configuré : copiez ce lien et envoyez-le à votre agent."}
              </p>
              <div className="flex items-center gap-2">
                <span className="truncate flex-1">{lastInviteUrl}</span>
                <Button type="button" size="sm" variant="outline" onClick={() => void copyInvite()}>
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Users className="h-5 w-5 text-primary" />
            Équipe
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {members.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between p-3 rounded-xl border gap-2"
            >
              <div>
                <p className="font-medium text-sm">{m.user?.name ?? m.name ?? m.email}</p>
                <p className="text-xs text-muted-foreground">{m.email}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {m.role} · {m.permissions}
                </p>
              </div>
              <Badge variant={m.status === "active" ? "success" : "warning"}>
                {m.status}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
