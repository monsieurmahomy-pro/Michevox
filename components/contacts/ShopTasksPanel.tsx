"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CheckSquare, Plus } from "lucide-react";

type Task = {
  id: string;
  title: string;
  status: string;
  dueAt: string | null;
  contact: { name: string; phone: string };
  shop: { name: string };
};

type Shop = { id: string; name: string; slug: string };

export default function ShopTasksPanel({
  shopId,
  shops,
}: {
  shopId: string;
  shops: Shop[];
}) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [contactId, setContactId] = useState("");
  const [contacts, setContacts] = useState<{ id: string; name: string }[]>([]);
  const [selectedShop, setSelectedShop] = useState(shopId || shops[0]?.id || "");

  async function loadTasks() {
    if (!selectedShop) return;
    const params = new URLSearchParams({ shopId: selectedShop });
    const res = await fetch(`/api/shop/tasks?${params}`, { credentials: "include" });
    const d = await res.json();
    if (res.ok) setTasks(d.tasks ?? []);
  }

  async function loadContacts() {
    if (!selectedShop) return;
    const res = await fetch(`/api/contacts?shopId=${selectedShop}&source=shop`, {
      credentials: "include",
    });
    const d = await res.json();
    if (res.ok) setContacts((d.contacts ?? []).map((c: { id: string; name: string }) => ({ id: c.id, name: c.name })));
  }

  useEffect(() => {
    void loadTasks();
    void loadContacts();
  }, [selectedShop]);

  async function createTask() {
    if (!title.trim() || !contactId || !selectedShop) return;
    const res = await fetch("/api/shop/tasks", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shopId: selectedShop, contactId, title }),
    });
    if (res.ok) {
      setTitle("");
      void loadTasks();
    }
  }

  async function toggleDone(id: string, current: string) {
    await fetch(`/api/shop/tasks/${id}`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: current === "done" ? "todo" : "done" }),
    });
    void loadTasks();
  }

  if (shops.length === 0) return null;

  return (
    <Card>
      <CardHeader className="py-3 px-4">
        <CardTitle className="text-base flex items-center gap-2">
          <CheckSquare className="h-5 w-5 text-primary" />
          Tâches par boutique
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4 space-y-3">
        <select
          className="h-10 rounded-lg border px-3 text-sm bg-background w-full max-w-xs"
          value={selectedShop}
          onChange={(e) => setSelectedShop(e.target.value)}
        >
          {shops.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <div className="flex flex-wrap gap-2">
          <Input
            placeholder="Nouvelle tâche…"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="max-w-xs"
          />
          <select
            className="h-10 rounded-lg border px-3 text-sm bg-background"
            value={contactId}
            onChange={(e) => setContactId(e.target.value)}
          >
            <option value="">Client</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <Button size="sm" onClick={() => void createTask()}>
            <Plus className="h-4 w-4 mr-1" />
            Ajouter
          </Button>
        </div>
        <div className="space-y-2">
          {tasks.slice(0, 8).map((t) => (
            <div key={t.id} className="flex items-center justify-between gap-2 text-sm border rounded-lg px-3 py-2">
              <div>
                <p className="font-medium">{t.title}</p>
                <p className="text-xs text-muted-foreground">
                  {t.contact.name} — {t.shop.name}
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={() => void toggleDone(t.id, t.status)}>
                <Badge variant={t.status === "done" ? "success" : "secondary"}>{t.status}</Badge>
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
