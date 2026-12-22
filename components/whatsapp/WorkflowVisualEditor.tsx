"use client";

import { useCallback, useEffect, useState } from "react";
import {
  GripVertical,
  Plus,
  Trash2,
  Zap,
  ArrowDown,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  ACTION_OPTIONS,
  STAGE_OPTIONS,
  TRIGGER_OPTIONS,
  defaultAction,
  emptyWorkflowState,
  payloadToState,
  stateToPayload,
  type WorkflowActionNode,
  type WorkflowActionType,
  type WorkflowVisualState,
} from "@/lib/workflow-visual";

type Agent = { id: string; name: string };

type Props = {
  initial?: {
    trigger: string;
    triggerConfig: string | null;
    actions: string;
    visualLayout?: string | null;
  };
  onSubmit: (payload: ReturnType<typeof stateToPayload>) => void;
  submitLabel?: string;
};

export default function WorkflowVisualEditor({
  initial,
  onSubmit,
  submitLabel = "Enregistrer le workflow",
}: Props) {
  const [state, setState] = useState<WorkflowVisualState>(() =>
    initial
      ? payloadToState(initial)
      : emptyWorkflowState()
  );
  const [agents, setAgents] = useState<Agent[]>([]);
  const [dragId, setDragId] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/team/agents", { credentials: "include" })
      .then((r) => r.json())
      .then((d: { agents?: Agent[] }) => setAgents(d.agents ?? []));
  }, []);

  const reorder = useCallback((fromId: string, toId: string) => {
    if (fromId === toId) return;
    setState((s) => {
      const list = [...s.actions];
      const fromIdx = list.findIndex((a) => a.id === fromId);
      const toIdx = list.findIndex((a) => a.id === toId);
      if (fromIdx < 0 || toIdx < 0) return s;
      const [item] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, item);
      return { ...s, actions: list };
    });
  }, []);

  function updateAction(id: string, patch: Partial<WorkflowActionNode>) {
    setState((s) => ({
      ...s,
      actions: s.actions.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  }

  function updateActionConfig(id: string, key: string, value: unknown) {
    setState((s) => ({
      ...s,
      actions: s.actions.map((a) =>
        a.id === id ? { ...a, config: { ...a.config, [key]: value } } : a
      ),
    }));
  }

  function addAction(type: WorkflowActionType) {
    setState((s) => ({
      ...s,
      actions: [...s.actions, defaultAction(type)],
    }));
  }

  function removeAction(id: string) {
    setState((s) => ({
      ...s,
      actions: s.actions.filter((a) => a.id !== id),
    }));
  }

  function renderActionConfig(node: WorkflowActionNode) {
    const cfg = node.config;
    switch (node.type) {
      case "send_message":
        return (
          <Textarea
            rows={2}
            className="text-sm mt-2"
            placeholder="Message WhatsApp"
            value={String(cfg.message ?? "")}
            onChange={(e) => updateActionConfig(node.id, "message", e.target.value)}
          />
        );
      case "schedule_followup":
        return (
          <div className="mt-2 space-y-2">
            <Input
              type="number"
              min={1}
              className="h-8 text-sm"
              placeholder="Délai (heures)"
              value={String(cfg.delayHours ?? 24)}
              onChange={(e) =>
                updateActionConfig(node.id, "delayHours", Number(e.target.value))
              }
            />
            <Textarea
              rows={2}
              className="text-sm"
              placeholder="Message de relance"
              value={String(cfg.message ?? "")}
              onChange={(e) => updateActionConfig(node.id, "message", e.target.value)}
            />
          </div>
        );
      case "assign_agent":
      case "notify_agent":
        return (
          <select
            className="mt-2 flex h-9 w-full rounded-lg border border-input bg-background px-2 text-sm"
            value={String(cfg.agentId ?? "")}
            onChange={(e) => updateActionConfig(node.id, "agentId", e.target.value)}
          >
            <option value="">Sélectionner un agent</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        );
      case "update_stage":
        return (
          <select
            className="mt-2 flex h-9 w-full rounded-lg border border-input bg-background px-2 text-sm"
            value={String(cfg.stage ?? "contacted")}
            onChange={(e) => updateActionConfig(node.id, "stage", e.target.value)}
          >
            {STAGE_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        );
      case "add_tag":
        return (
          <Input
            className="mt-2 h-8 text-sm"
            placeholder="Nom du tag"
            value={String(cfg.tag ?? "")}
            onChange={(e) => updateActionConfig(node.id, "tag", e.target.value)}
          />
        );
      default:
        return null;
    }
  }

  return (
    <div className="space-y-4">
      {/* Canvas */}
      <div className="relative rounded-2xl border-2 border-dashed border-muted-foreground/20 bg-muted/20 p-6 min-h-[320px]">
        {/* Trigger node */}
        <div className="max-w-md mx-auto">
          <div className="rounded-xl border-2 border-amber-400/60 bg-amber-50 dark:bg-amber-950/30 p-4 shadow-sm">
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-semibold text-sm mb-2">
              <Zap className="h-4 w-4" />
              SI (déclencheur)
            </div>
            <select
              value={state.trigger}
              onChange={(e) =>
                setState((s) => ({
                  ...s,
                  trigger: e.target.value as WorkflowVisualState["trigger"],
                  triggerConfig: {},
                }))
              }
              className="flex h-9 w-full rounded-lg border border-input bg-background px-2 text-sm"
            >
              {TRIGGER_OPTIONS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            {state.trigger === "stage_change" && (
              <select
                className="mt-2 flex h-9 w-full rounded-lg border border-input bg-background px-2 text-sm"
                value={state.triggerConfig.stage ?? ""}
                onChange={(e) =>
                  setState((s) => ({
                    ...s,
                    triggerConfig: { stage: e.target.value },
                  }))
                }
              >
                <option value="">Toute étape →</option>
                {STAGE_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    → {st}
                  </option>
                ))}
              </select>
            )}
            {(state.trigger === "tag_added" ||
              state.trigger === "message_received") && (
              <Input
                className="mt-2 h-8 text-sm"
                placeholder={
                  state.trigger === "message_received"
                    ? "Mot-clé dans le message (optionnel)"
                    : "Tag concerné"
                }
                value={
                  state.triggerConfig.tag ??
                  state.triggerConfig.keyword ??
                  ""
                }
                onChange={(e) =>
                  setState((s) => ({
                    ...s,
                    triggerConfig:
                      s.trigger === "message_received"
                        ? { ...s.triggerConfig, keyword: e.target.value }
                        : { ...s.triggerConfig, tag: e.target.value },
                  }))
                }
              />
            )}
          </div>

          <div className="flex justify-center py-2 text-muted-foreground">
            <ArrowDown className="h-5 w-5" />
          </div>

          {/* Action nodes */}
          <div className="space-y-3">
            {state.actions.map((node, index) => {
              const meta = ACTION_OPTIONS.find((o) => o.value === node.type);
              return (
                <div key={node.id}>
                  <div
                    draggable
                    onDragStart={() => setDragId(node.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragId) reorder(dragId, node.id);
                      setDragId(null);
                    }}
                    onDragEnd={() => setDragId(null)}
                    className={cn(
                      "rounded-xl border-2 border-primary/30 bg-card p-4 shadow-sm transition-opacity",
                      dragId === node.id && "opacity-50"
                    )}
                  >
                    <div className="flex items-start gap-2">
                      <button
                        type="button"
                        className="mt-1 cursor-grab text-muted-foreground hover:text-foreground"
                        aria-label="Glisser pour réordonner"
                      >
                        <GripVertical className="h-4 w-4" />
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-primary">
                            ALORS {index + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeAction(node.id)}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <select
                          value={node.type}
                          onChange={(e) =>
                            updateAction(node.id, {
                              type: e.target.value as WorkflowActionType,
                              config: defaultAction(
                                e.target.value as WorkflowActionType
                              ).config,
                            })
                          }
                          className="mt-1 flex h-9 w-full rounded-lg border border-input bg-background px-2 text-sm font-medium"
                        >
                          {ACTION_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                        {meta && (
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            {meta.description}
                          </p>
                        )}
                        {renderActionConfig(node)}
                      </div>
                    </div>
                  </div>
                  {index < state.actions.length - 1 && (
                    <div className="flex justify-center py-1 text-muted-foreground">
                      <ArrowDown className="h-4 w-4" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex justify-center pt-4">
            <div className="relative group">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1"
                onClick={() => addAction("send_message")}
              >
                <Plus className="h-4 w-4" />
                Ajouter une action
              </Button>
              <select
                className="absolute inset-0 opacity-0 cursor-pointer"
                value=""
                onChange={(e) => {
                  if (e.target.value) {
                    addAction(e.target.value as WorkflowActionType);
                    e.target.value = "";
                  }
                }}
              >
                <option value="">—</option>
                {ACTION_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <Button
        type="button"
        className="w-full sm:w-auto gap-2"
        onClick={() => onSubmit(stateToPayload(state))}
      >
        <MessageSquare className="h-4 w-4" />
        {submitLabel}
      </Button>
    </div>
  );
}
