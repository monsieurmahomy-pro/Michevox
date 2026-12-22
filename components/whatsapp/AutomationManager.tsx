"use client";

import { useCallback, useEffect, useState } from "react";
import { Workflow, Plus, Zap, Pencil, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import WorkflowVisualEditor from "@/components/whatsapp/WorkflowVisualEditor";
import { TRIGGER_OPTIONS } from "@/lib/workflow-visual";

type WorkflowItem = {
  id: string;
  name: string;
  trigger: string;
  isActive: boolean;
  description: string | null;
  triggerConfig: string | null;
  actions: string;
  visualLayout: string | null;
};

const triggerLabel = (t: string) =>
  TRIGGER_OPTIONS.find((o) => o.value === t)?.label ?? t;

export default function AutomationManager() {
  const [items, setItems] = useState<WorkflowItem[]>([]);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<WorkflowItem | null>(null);
  const [meta, setMeta] = useState({ name: "", description: "" });

  const load = useCallback(async () => {
    const res = await fetch("/api/automation/workflows", { credentials: "include" });
    const data = (await res.json()) as { workflows?: WorkflowItem[] };
    setItems(data.workflows ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setMeta({ name: "", description: "" });
    setEditorOpen(true);
  }

  function openEdit(w: WorkflowItem) {
    setEditing(w);
    setMeta({ name: w.name, description: w.description ?? "" });
    setEditorOpen(true);
  }

  async function saveWorkflow(payload: {
    trigger: string;
    triggerConfig: string;
    actions: string;
    visualLayout: string;
  }) {
    if (!meta.name.trim()) return;
    const body = {
      name: meta.name.trim(),
      description: meta.description.trim() || undefined,
      ...payload,
      isActive: true,
    };
    if (editing) {
      await fetch(`/api/automation/workflows/${editing.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } else {
      await fetch("/api/automation/workflows", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    }
    setEditorOpen(false);
    await load();
  }

  async function remove(id: string) {
    if (!confirm("Supprimer ce workflow ?")) return;
    await fetch(`/api/automation/workflows/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button onClick={openCreate} className="gap-2">
          <Plus className="h-4 w-4" />
          Nouveau workflow visuel
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Workflow className="h-5 w-5 text-primary" />
            Workflows actifs
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {items.map((w) => (
            <div
              key={w.id}
              className="flex items-center justify-between p-3 rounded-xl border gap-2"
            >
              <div className="min-w-0">
                <p className="font-medium text-sm flex items-center gap-2">
                  <Zap className="h-4 w-4 text-amber-500 flex-shrink-0" />
                  {w.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  SI {triggerLabel(w.trigger)}
                </p>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <Badge variant={w.isActive ? "success" : "secondary"}>
                  {w.isActive ? "Actif" : "Inactif"}
                </Badge>
                <Button variant="ghost" size="icon-sm" onClick={() => openEdit(w)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon-sm" onClick={() => void remove(w.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
          {items.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">
              Créez votre premier workflow : glissez-déposez les actions, style Zapier / Make.
            </p>
          )}
        </CardContent>
      </Card>

      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editing ? "Modifier le workflow" : "Éditeur visuel de workflow"}
        description="Construisez votre automatisation SI → ALORS par glisser-déposer."
        size="xl"
      >
        <div className="space-y-4 mb-4">
          <Input
            placeholder="Nom du workflow *"
            value={meta.name}
            onChange={(e) => setMeta({ ...meta, name: e.target.value })}
            required
          />
          <Input
            placeholder="Description (optionnel)"
            value={meta.description}
            onChange={(e) => setMeta({ ...meta, description: e.target.value })}
          />
        </div>
        <WorkflowVisualEditor
          initial={
            editing
              ? {
                  trigger: editing.trigger,
                  triggerConfig: editing.triggerConfig,
                  actions: editing.actions,
                  visualLayout: editing.visualLayout,
                }
              : undefined
          }
          onSubmit={saveWorkflow}
          submitLabel={editing ? "Mettre à jour" : "Créer le workflow"}
        />
      </Modal>
    </div>
  );
}
