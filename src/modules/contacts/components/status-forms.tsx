"use client";
import { useActionState, useState } from "react";
import { completeAction, statusAction } from "@/app/(crm)/leads/actions";
import { type ActionState } from "../validation";
import { ActionForm, Feedback } from "./action-form";

export function CompleteTaskForm({ id, version }: { id: string; version: number }) {
  const [state, action, pending] = useActionState(completeAction, { error: "" } as ActionState);
  return <details className="task-completion"><summary>Concluir ação e definir a seguinte</summary><ActionForm action={action}><input type="hidden" name="opportunityId" value={id} /><input type="hidden" name="version" value={version} /><label>Resultado da ação<textarea name="description" required minLength={2} maxLength={2000} rows={2} /></label><label>Nova próxima ação<input name="nextAction" required minLength={2} maxLength={240} /></label><label>Prazo da nova ação<input type="datetime-local" name="nextAt" required /></label><Feedback state={state} /><button className="button primary" disabled={pending}>{pending ? "Salvando…" : "Concluir e agendar"}</button></ActionForm></details>;
}
export function StatusForm({ id, version, status, restricted }: { id: string; version: number; status: string; restricted: boolean }) {
  const [state, action, pending] = useActionState(statusAction, { error: "" } as ActionState);
  const [operation, setOperation] = useState(status === "OPEN" ? "lose" : "reopen");
  return <details className="panel status-panel"><summary>{status === "OPEN" ? "Encerrar ou arquivar oportunidade" : "Restaurar ou arquivar lead"}</summary><ActionForm action={action}><input type="hidden" name="opportunityId" value={id} /><input type="hidden" name="version" value={version} /><label>O que deseja fazer?<select name="action" value={operation} onChange={e => setOperation(e.target.value)}>{status === "OPEN" ? <option value="lose">Registrar perda / desinteresse</option> : <option value="reopen">{status === "ARCHIVED" ? "Restaurar e reabrir" : "Reabrir oportunidade"}</option>}{status !== "ARCHIVED" && <option value="archive">Excluir da lista ativa (arquivar)</option>}</select></label>
    <label className={operation === "lose" ? "" : "hidden-fields"}>Motivo da perda<textarea name="reason" required={operation === "lose"} minLength={2} maxLength={2000} rows={2} /></label>
    <div className={operation === "reopen" ? "form-stack" : "hidden-fields"}><label>Próxima ação ao reabrir<input name="nextAction" required={operation === "reopen"} maxLength={240} minLength={2} /></label><label>Prazo ao reabrir<input type="datetime-local" name="nextAt" required={operation === "reopen"} /></label>{restricted && <p className="form-error">Há uma restrição de contato. A reabertura está bloqueada.</p>}</div>
    {operation === "lose" && <label className="checkbox-label"><input type="checkbox" name="doNotContact" /> A pessoa pediu para não receber novos contatos comerciais.</label>}
    <p className="footnote">Perda e arquivamento cancelam as tarefas comerciais pendentes. Arquivar preserva os dados e o histórico; não é uma exclusão definitiva.</p>
    <label className="checkbox-label"><input type="checkbox" name="confirmation" required /> Conferi e confirmo esta alteração.</label><Feedback state={state} /><button className="button secondary" disabled={pending || operation === "reopen" && restricted}>{pending ? "Atualizando…" : "Confirmar alteração"}</button></ActionForm></details>;
}
