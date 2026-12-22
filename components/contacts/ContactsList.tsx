"use client";

import { useMemo, useState } from "react";
import {
  Search,
  Plus,
  Phone,
  Mail,
  MoreHorizontal,
  Edit3,
  Trash2,
  Tag,
  Building2,
  MapPin,
  Filter,
  LayoutGrid,
  List,
  X,
  ChevronDown,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Contact = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  group: string | null;
  tags: string;
  source: string;
  stage: string;
  score: number;
  notes: string | null;
  company: string | null;
  city: string | null;
  country: string | null;
  lastContact: string;
  _count?: { contactNotes: number; schedules: number };
};

type FormData = {
  name: string;
  phone: string;
  email: string;
  group: string;
  tags: string;
  stage: string;
  notes: string;
  company: string;
  city: string;
  country: string;
};

const emptyForm: FormData = {
  name: "",
  phone: "",
  email: "",
  group: "",
  tags: "",
  stage: "new",
  notes: "",
  company: "",
  city: "",
  country: "",
};

const stages = [
  { value: "new", label: "Nouveau", color: "bg-blue-500", badge: "info" as const },
  { value: "contacted", label: "Contacté", color: "bg-amber-500", badge: "warning" as const },
  { value: "qualified", label: "Qualifié", color: "bg-purple-500", badge: "secondary" as const },
  { value: "proposal", label: "Proposition", color: "bg-indigo-500", badge: "info" as const },
  { value: "won", label: "Gagné", color: "bg-emerald-500", badge: "success" as const },
  { value: "lost", label: "Perdu", color: "bg-red-500", badge: "destructive" as const },
];

export default function ContactsList({ initialContacts }: { initialContacts: Contact[] }) {
  const [contacts, setContacts] = useState<Contact[]>(initialContacts);
  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [view, setView] = useState<"list" | "kanban">("list");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const filteredContacts = useMemo(() => {
    let result = contacts;
    const q = query.trim().toLowerCase();
    if (q) {
      result = result.filter((c) =>
        [c.name, c.phone, c.email ?? "", c.group ?? "", c.tags, c.company ?? "", c.city ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
    }
    if (stageFilter !== "all") {
      result = result.filter((c) => c.stage === stageFilter);
    }
    return result;
  }, [contacts, query, stageFilter]);

  function openNew() {
    setEditingId(null);
    setForm(emptyForm);
    setIsModalOpen(true);
    setError("");
  }

  function openEdit(contact: Contact) {
    setEditingId(contact.id);
    setForm({
      name: contact.name,
      phone: contact.phone,
      email: contact.email ?? "",
      group: contact.group ?? "",
      tags: contact.tags,
      stage: contact.stage,
      notes: contact.notes ?? "",
      company: contact.company ?? "",
      city: contact.city ?? "",
      country: contact.country ?? "",
    });
    setIsModalOpen(true);
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    const isEdit = Boolean(editingId);
    const url = isEdit ? `/api/contacts/${editingId}` : "/api/contacts";
    const method = isEdit ? "PATCH" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Opération impossible");
        return;
      }
      if (isEdit) {
        setContacts((prev) => prev.map((c) => (c.id === data.contact.id ? data.contact : c)));
      } else {
        setContacts((prev) => [data.contact, ...prev]);
      }
      setIsModalOpen(false);
      setForm(emptyForm);
      setEditingId(null);
    } catch {
      setError("Erreur réseau");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/contacts/${id}`, { method: "DELETE" });
      if (res.ok) setContacts((prev) => prev.filter((c) => c.id !== id));
    } catch {}
  }

  async function handleStageChange(id: string, stage: string) {
    try {
      const res = await fetch(`/api/contacts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage }),
      });
      const data = await res.json();
      if (res.ok) {
        setContacts((prev) => prev.map((c) => (c.id === data.contact.id ? data.contact : c)));
      }
    } catch {}
  }

  const getStageInfo = (stage: string) => stages.find((s) => s.value === stage) ?? stages[0];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 justify-between">
        <div className="flex items-center gap-3 flex-1 w-full sm:w-auto">
          <Input
            icon={<Search className="h-4 w-4" />}
            placeholder="Rechercher un contact..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="max-w-sm"
          />
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
          >
            <option value="all">Tous les stages</option>
            {stages.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border bg-muted p-0.5">
            <button
              onClick={() => setView("list")}
              className={cn("p-1.5 rounded-md transition-colors", view === "list" ? "bg-background shadow-sm" : "text-muted-foreground")}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              onClick={() => setView("kanban")}
              className={cn("p-1.5 rounded-md transition-colors", view === "kanban" ? "bg-background shadow-sm" : "text-muted-foreground")}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
          <Button onClick={openNew}>
            <Plus className="h-4 w-4 mr-2" />
            Nouveau contact
          </Button>
        </div>
      </div>

      {/* Stats bar */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {stages.map((s) => {
          const count = contacts.filter((c) => c.stage === s.value).length;
          return (
            <button
              key={s.value}
              onClick={() => setStageFilter(stageFilter === s.value ? "all" : s.value)}
              className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors whitespace-nowrap",
                stageFilter === s.value
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card hover:bg-muted border-border"
              )}
            >
              <span className={cn("h-2 w-2 rounded-full", s.color)} />
              {s.label}
              <span className="text-xs opacity-70">{count}</span>
            </button>
          );
        })}
      </div>

      {filteredContacts.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Aucun contact"
          description="Ajoutez votre premier contact pour commencer."
          action={{ label: "Ajouter un contact", onClick: openNew }}
        />
      ) : view === "list" ? (
        /* List view */
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Contact</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">Téléphone</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden lg:table-cell">Entreprise</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Stage</th>
                    <th className="text-right py-3 px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredContacts.map((contact) => {
                    const stageInfo = getStageInfo(contact.stage);
                    return (
                      <tr key={contact.id} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <Avatar name={contact.name} size="sm" />
                            <div className="min-w-0">
                              <p className="font-medium text-sm truncate">{contact.name}</p>
                              <p className="text-xs text-muted-foreground truncate">
                                {contact.email ?? contact.group ?? contact.phone}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 hidden md:table-cell">
                          <span className="text-sm text-muted-foreground">{contact.phone}</span>
                        </td>
                        <td className="py-3 px-4 hidden lg:table-cell">
                          <span className="text-sm text-muted-foreground">{contact.company ?? "—"}</span>
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={contact.stage}
                            onChange={(e) => handleStageChange(contact.id, e.target.value)}
                            className="text-xs rounded-full px-2 py-1 border bg-background"
                          >
                            {stages.map((s) => (
                              <option key={s.value} value={s.value}>{s.label}</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="icon-sm" onClick={() => openEdit(contact)}>
                              <Edit3 className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon-sm" onClick={() => handleDelete(contact.id)} className="text-destructive hover:text-destructive">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : (
        /* Kanban view */
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          {stages.map((stage) => {
            const stageContacts = filteredContacts.filter((c) => c.stage === stage.value);
            return (
              <div key={stage.value} className="space-y-2">
                <div className="flex items-center gap-2 px-2 py-1">
                  <span className={cn("h-2.5 w-2.5 rounded-full", stage.color)} />
                  <span className="text-sm font-semibold">{stage.label}</span>
                  <span className="text-xs text-muted-foreground ml-auto">{stageContacts.length}</span>
                </div>
                <div className="space-y-2 min-h-[100px]">
                  {stageContacts.map((contact) => (
                    <Card
                      key={contact.id}
                      className="p-3 cursor-pointer hover:shadow-md transition-all"
                      onClick={() => openEdit(contact)}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <Avatar name={contact.name} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-sm truncate">{contact.name}</p>
                          <p className="text-[11px] text-muted-foreground truncate">{contact.phone}</p>
                        </div>
                      </div>
                      {contact.company && (
                        <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                          <Building2 className="h-3 w-3" />
                          {contact.company}
                        </p>
                      )}
                      {contact.tags && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {contact.tags.split(",").filter(Boolean).slice(0, 2).map((tag) => (
                            <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
                              {tag.trim()}
                            </span>
                          ))}
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingId ? "Modifier le contact" : "Nouveau contact"}
        description={editingId ? "Mettez à jour les informations du contact" : "Ajoutez un prospect ou client"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Nom *</label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="Nom complet" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Téléphone *</label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required placeholder="+242 06 000 0000" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Email</label>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@exemple.com" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Entreprise</label>
              <Input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Nom de l'entreprise" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Ville</label>
              <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Brazzaville, Kinshasa..." />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Groupe</label>
              <Input value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value })} placeholder="VIP, Prospect..." />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Stage</label>
              <select
                value={form.stage}
                onChange={(e) => setForm({ ...form, stage: e.target.value })}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                {stages.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Tags</label>
              <Input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="vip, urgent (séparés par des virgules)" />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Notes</label>
            <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Notes sur ce contact..." rows={3} />
          </div>
          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {editingId ? "Sauvegarder" : "Ajouter"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

