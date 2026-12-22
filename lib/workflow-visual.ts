export type WorkflowTrigger =
  | "new_contact"
  | "stage_change"
  | "tag_added"
  | "message_received";

export type WorkflowActionType =
  | "send_message"
  | "notify_agent"
  | "assign_agent"
  | "schedule_followup"
  | "update_stage"
  | "add_tag";

export type WorkflowActionNode = {
  id: string;
  type: WorkflowActionType;
  config: Record<string, unknown>;
};

export type WorkflowVisualState = {
  trigger: WorkflowTrigger;
  triggerConfig: Record<string, string>;
  actions: WorkflowActionNode[];
};

export type WorkflowCanvasLayout = {
  actionOrder: string[];
};

export const TRIGGER_OPTIONS: { value: WorkflowTrigger; label: string }[] = [
  { value: "new_contact", label: "Nouveau prospect" },
  { value: "message_received", label: "Message reçu" },
  { value: "stage_change", label: "Changement d'étape CRM" },
  { value: "tag_added", label: "Tag ajouté" },
];

export const ACTION_OPTIONS: {
  value: WorkflowActionType;
  label: string;
  description: string;
}[] = [
  {
    value: "send_message",
    label: "Envoyer un message WhatsApp",
    description: "Texte automatique au contact",
  },
  {
    value: "schedule_followup",
    label: "Programmer une relance",
    description: "Message planifié après X heures",
  },
  {
    value: "assign_agent",
    label: "Assigner à un agent",
    description: "Attribuer la conversation",
  },
  {
    value: "notify_agent",
    label: "Notifier un agent",
    description: "Alerte dans l'activité",
  },
  {
    value: "update_stage",
    label: "Mettre à jour l'étape CRM",
    description: "new → contacted → qualified…",
  },
  {
    value: "add_tag",
    label: "Ajouter un tag",
    description: "Segmenter le contact",
  },
];

export const STAGE_OPTIONS = [
  "new",
  "contacted",
  "qualified",
  "proposal",
  "won",
  "lost",
];

export function newActionId() {
  return `act_${Math.random().toString(36).slice(2, 10)}`;
}

export function defaultAction(type: WorkflowActionType): WorkflowActionNode {
  switch (type) {
    case "send_message":
      return {
        id: newActionId(),
        type,
        config: { message: "Bonjour ! Merci de nous avoir contactés." },
      };
    case "schedule_followup":
      return {
        id: newActionId(),
        type,
        config: {
          delayHours: 24,
          message: "Bonjour, nous revenons vers vous concernant votre demande.",
        },
      };
    case "assign_agent":
      return { id: newActionId(), type, config: { agentId: "" } };
    case "notify_agent":
      return { id: newActionId(), type, config: { agentId: "" } };
    case "update_stage":
      return { id: newActionId(), type, config: { stage: "contacted" } };
    case "add_tag":
      return { id: newActionId(), type, config: { tag: "automation" } };
    default:
      return { id: newActionId(), type: "send_message", config: {} };
  }
}

export function stateToPayload(state: WorkflowVisualState) {
  return {
    trigger: state.trigger,
    triggerConfig: JSON.stringify(state.triggerConfig),
    actions: JSON.stringify(
      state.actions.map(({ type, config }) => ({ type, config }))
    ),
    visualLayout: JSON.stringify({
      actionOrder: state.actions.map((a) => a.id),
    } satisfies WorkflowCanvasLayout),
  };
}

export function payloadToState(input: {
  trigger: string;
  triggerConfig: string | null;
  actions: string;
  visualLayout?: string | null;
}): WorkflowVisualState {
  let triggerConfig: Record<string, string> = {};
  try {
    if (input.triggerConfig) {
      triggerConfig = JSON.parse(input.triggerConfig) as Record<string, string>;
    }
  } catch {
    triggerConfig = {};
  }

  let parsedActions: { type: WorkflowActionType; config?: Record<string, unknown> }[] =
    [];
  try {
    parsedActions = JSON.parse(input.actions) as typeof parsedActions;
  } catch {
    parsedActions = [];
  }

  let order: string[] = [];
  try {
    if (input.visualLayout) {
      const layout = JSON.parse(input.visualLayout) as WorkflowCanvasLayout;
      order = layout.actionOrder ?? [];
    }
  } catch {
    order = [];
  }

  const nodes: WorkflowActionNode[] = parsedActions.map((a, i) => ({
    id: order[i] ?? newActionId(),
    type: a.type,
    config: a.config ?? {},
  }));

  if (order.length > 0) {
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const ordered = order.map((id) => byId.get(id)).filter(Boolean) as WorkflowActionNode[];
    const rest = nodes.filter((n) => !order.includes(n.id));
    return {
      trigger: (input.trigger as WorkflowTrigger) || "new_contact",
      triggerConfig,
      actions: [...ordered, ...rest],
    };
  }

  return {
    trigger: (input.trigger as WorkflowTrigger) || "new_contact",
    triggerConfig,
    actions: nodes,
  };
}

export function emptyWorkflowState(): WorkflowVisualState {
  return {
    trigger: "new_contact",
    triggerConfig: {},
    actions: [
      defaultAction("send_message"),
      defaultAction("schedule_followup"),
    ],
  };
}
