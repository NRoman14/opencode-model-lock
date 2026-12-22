export type Selection = { providerID: string; modelID: string; variant?: string };
export interface LocalSelection {
  agent: { current(): { id: string } | undefined; set(id: string): unknown };
  model: {
    selection(): Selection | undefined;
    set(model: Selection): unknown;
    variant: { set(value: string | undefined): unknown };
  };
}

function isLocal(value: unknown): value is LocalSelection {
  const local = value as LocalSelection | undefined;
  return !!local && typeof local.agent?.current === "function" && typeof local.agent?.set === "function"
    && typeof local.model?.selection === "function" && typeof local.model?.set === "function"
    && typeof local.model?.variant?.set === "function";
}

/** Private Solid provider in OpenCode 2.6.4; never import a second host runtime. */
export function findLocal(owner: { context?: object | null; owner?: unknown } | null): LocalSelection | undefined {
  for (let current = owner; current; current = current.owner as typeof owner) {
    if (!current.context) continue;
    for (const key of Reflect.ownKeys(current.context)) {
      const value = Reflect.get(current.context, key);
      if (isLocal(value)) return value;
    }
  }
}

/** Apply before native observers can commit the new agent's default model. */
export function preserveModel(local: LocalSelection, batch: (work: () => void) => void) {
  const original = local.agent.set;
  function set(this: LocalSelection["agent"], id: string) {
    let result: unknown;
    batch(() => {
      const before = local.model.selection();
      const selection = before && { ...before };
      const agent = this.current()?.id;
      result = original.call(this, id);
      if (!selection || this.current()?.id === agent) return;
      local.model.set(selection);
      if (local.model.selection()?.variant !== selection.variant) local.model.variant.set(selection.variant);
    });
    return result;
  }
  local.agent.set = set;
  return () => { if (local.agent.set === set) local.agent.set = original; };
}
