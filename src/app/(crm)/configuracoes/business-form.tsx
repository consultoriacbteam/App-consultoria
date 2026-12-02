"use client";
import { useActionState } from "react";
import { saveBusiness } from "./actions";

export function BusinessForm({ name, professionalName, version }: { name: string; professionalName: string; version: number }) {
  const [state, action, pending] = useActionState(saveBusiness, { error: "", success: "" });
  return <form action={action} className="form-stack"><input type="hidden" name="version" value={version} /><div className="form-grid"><label htmlFor="name">Nome do negócio<input id="name" name="name" defaultValue={name} minLength={2} maxLength={100} required /></label><label htmlFor="professionalName">Nome do profissional<input id="professionalName" name="professionalName" defaultValue={professionalName} minLength={2} maxLength={100} required /></label></div>{state.error && <p className="form-error" role="alert">{state.error}</p>}{state.success && <p className="form-success" role="status">{state.success}</p>}<div className="form-actions"><button className="button primary" disabled={pending}>{pending ? "Salvando…" : "Salvar alterações"}</button></div></form>;
}
