import { test } from "node:test";
import assert from "node:assert/strict";
import { findLocal, preserveModel, type LocalSelection, type Selection } from "./adapter.ts";

const compact: Selection = { providerID: "strata", modelID: "compact", variant: "low" };
const other: Selection = { providerID: "ollama", modelID: "codigo", variant: undefined };
function fixture() {
  let agent = "build";
  const selections: Record<string, Selection> = { build: { ...compact }, plan: { ...other } };
  const local: LocalSelection = {
    agent: { current: () => ({ id: agent }), set(id) { if (["build", "plan", "mentor"].includes(id)) agent = id; } },
    model: {
      selection: () => selections[agent] ?? other,
      set(value) {
        // Like the host, model.set accepts identity and resolves variant separately.
        const current = local.model.selection();
        const variant = current?.providerID === value.providerID && current.modelID === value.modelID
          ? current.variant : undefined;
        selections[agent] = { providerID: value.providerID, modelID: value.modelID, variant };
      },
      variant: { set(value) { selections[agent] = { ...local.model.selection()!, variant: value }; } },
    },
  };
  return local;
}
const batch = (work: () => void) => work();

test("conserva selección ante agente recordado y agente sin selección", () => {
  const local = fixture();
  preserveModel(local, batch);
  local.agent.set("plan");
  assert.deepEqual(local.model.selection(), compact);
  local.agent.set("mentor");
  assert.deepEqual(local.model.selection(), compact);
});
test("una elección manual nueva se conserva al volver al agente anterior", () => {
  const local = fixture();
  preserveModel(local, batch);
  local.agent.set("plan");
  local.model.set(other);
  local.agent.set("build");
  assert.deepEqual(local.model.selection(), other);
});
test("conserva razonamiento predeterminado sin recuperar el low del otro agente", () => {
  const local = fixture();
  preserveModel(local, batch);
  local.model.variant.set(undefined);
  local.agent.set("plan");
  assert.equal(local.model.selection()?.variant, undefined);
});
test("selecciones inválidas o repetidas no escriben el modelo", () => {
  const local = fixture();
  let writes = 0;
  local.model.set = () => { writes++; };
  preserveModel(local, batch);
  local.agent.set("missing");
  local.agent.set("build");
  assert.equal(writes, 0);
});
test("desactivar restaura el comportamiento nativo y respeta otro adaptador posterior", () => {
  const local = fixture();
  const original = local.agent.set;
  const restore = preserveModel(local, batch);
  restore();
  assert.equal(local.agent.set, original);
  local.agent.set("plan");
  assert.deepEqual(local.model.selection(), other);
  const restoreAgain = preserveModel(local, batch);
  const replacement = () => {};
  local.agent.set = replacement;
  restoreAgain();
  assert.equal(local.agent.set, replacement);
});
test("encuentra solo el proveedor completo en los ancestros de Solid", () => {
  const local = fixture();
  const key = Symbol("Local");
  assert.equal(findLocal({ context: {}, owner: { context: { [key]: local } } }), local);
  assert.equal(findLocal({ context: { [key]: { agent: local.agent } } }), undefined);
  assert.equal(findLocal(null), undefined);
});
