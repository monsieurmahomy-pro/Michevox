"use client";

import { useCallback, useEffect, useState } from "react";
import { Zap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Item = { id: string; title: string; body: string; shortcut: string | null };

export default function QuickRepliesManager() {
  const [items, setItems] = useState<Item[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/quick-replies", { credentials: "include" });
    const d = (await res.json()) as { quickReplies?: Item[] };
    setItems(d.quickReplies ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/quick-replies", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, body }),
    });
    setTitle("");
    setBody("");
    await load();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Zap className="h-5 w-5 text-primary" />
          Réponses rapides
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={(e) => void add(e)} className="space-y-2">
          <Input
            placeholder="Titre (ex. Prix)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <Textarea
            placeholder="Message"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            required
            rows={2}
          />
          <Button type="submit" size="sm">
            Ajouter
          </Button>
        </form>
        <ul className="space-y-2">
          {items.map((q) => (
            <li key={q.id} className="text-sm p-2 rounded-lg border">
              <span className="font-medium">{q.title}</span>
              <p className="text-muted-foreground text-xs mt-0.5">{q.body}</p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
