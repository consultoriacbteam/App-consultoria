"use client";
import { useActionState, useState } from "react";
import { ActionForm, Feedback } from "@/modules/contacts/components/action-form";
import type { ActionState } from "@/modules/contacts/validation";
import { saveTemplateAction, archiveTemplateAction } from "@/app/(crm)/tarefas/actions";
import { messageCategories } from "../defaults";
export function TemplateForm({ template }: { template: { id: string; version: number; title: string; body: string; category: string } }) {
  const [state, action, pending] = useActionState(saveTemplateAction, { error: "" } as ActionState);
  return <ActionForm action={action}><input type="hidden" name="id" value={template.id} /><input type="hidden" name="version" value={template.version} /><label>Título do modelo<input name="title" defaultValue={template.title} required minLength={2} maxLength={120} /></label><label>Categoria<select aria-label="Categoria do modelo" name="category" defaultValue={template.category}>{Object.entries(messageCategories).map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select></label><label>Texto da mensagem<textarea name="body" defaultValue={template.body} required minLength={5} maxLength={4000} rows={5} /></label><p className="footnote">Use {"{nome}"} e {"{negocio}"} para personalizar ao abrir a mensagem de um lead. Cadastre somente benefícios e entregáveis reais.</p><Feedback state={state} /><button className="button primary" disabled={pending || Boolean(state.success)}>{pending ? "Salvando…" : "Salvar modelo"}</button></ActionForm>;
}
export function TemplateActions({ id, version, body }: { id: string; version: number; body: string }) {
  const [state, action, pending] = useActionState(archiveTemplateAction, { error: "" } as ActionState);
  const [notice, setNotice] = useState("");
  return <div className="template-actions"><button type="button" className="button secondary" onClick={async () => { try { await navigator.clipboard.writeText(body); setNotice("Modelo copiado. Substitua os campos antes de enviar."); } catch { setNotice("Selecione o texto do modelo e copie manualmente."); } }}>Copiar modelo</button>{notice && <p role="status" className="muted">{notice}</p>}<details><summary>Arquivar modelo</summary><ActionForm action={action}><input type="hidden" name="id" value={id} /><input type="hidden" name="version" value={version} /><label className="checkbox-label"><input type="checkbox" name="confirm" required /> Confirmo o arquivamento. O histórico será preservado.</label><Feedback state={state} /><button className="button secondary" disabled={pending}>Arquivar</button></ActionForm></details></div>;
}
