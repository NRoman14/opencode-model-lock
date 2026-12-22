import { Plugin } from "@opencode/plugin/tui";
import { batch, getOwner, onCleanup } from "solid-js";
import { findLocal, preserveModel } from "./adapter.ts";

export default Plugin.define({ id: "personal.modelo-estable", setup(context) {
  let installed = false;
  const remove = context.ui.slot({ append: "app", render: () => {
    const local = context.app.version === "2.6.4" ? findLocal(getOwner()) : undefined;
    if (!local) {
      context.ui.toast.show({ title: "Modelo estable", variant: "error",
        message: "No se pudo conservar el modelo: adaptador compatible solo con OpenCode 2.6.4." });
      return null;
    }
    const restore = preserveModel(local, batch);
    installed = true;
    onCleanup(() => { restore(); installed = false; });
    return null;
  } });
  context.keymap.layer(() => ({ mode: "global", commands: [{
    id: "personal.modelo-estable.status", title: "Estado de modelo estable", palette: true,
    slash: { name: "modelo-estable" }, run: () => {
      const model = context.ui.model.current();
      context.ui.toast.show({ title: "Modelo estable", variant: installed ? "info" : "error",
        message: installed ? `Activo · ${model?.providerID}/${model?.modelID} · cambiar de agente conserva el modelo y razonamiento.`
          : "Inactivo: no se pudo instalar el adaptador." });
    },
  }] }));
  return () => remove();
} });
