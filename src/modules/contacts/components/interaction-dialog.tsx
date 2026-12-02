"use client";
import { useActionState, useEffect, useId, useRef, useState } from "react";
import { MessageSquarePlus, X } from "lucide-react";
import { addEventAction } from "@/app/(crm)/leads/actions";
import { localInput, type ActionState } from "../validation";
import { ActionForm, Feedback } from "./action-form";

function InteractionForm({ opportunityId }: { opportunityId: string }) {
  const [state, action, pending] = useActionState(addEventAction, { error: "" } as ActionState);
  const [requestId, setRequestId] = useState("");
  const [kind, setKind] = useState("interaction");
  useEffect(() => { setRequestId(crypto.randomUUID()); }, []);
  return <ActionForm action={action}>
    <input type="hidden" name="opportunityId" value={opportunityId} /><input type="hidden" name="requestId" value={requestId} />
    <label>Tipo de registro<select name="kind" value={kind} onChange={e => setKind(e.target.value)}><option value="interaction">Interação / contato</option><option value="note">Observação</option></select></label>
    <div className={kind === "note" ? "hidden-fields" : "form-grid"}><label>Canal<select name="channel" defaultValue="WhatsApp">{["WhatsApp", "Instagram", "E-mail", "Ligação", "Outro"].map(c => <option key={c}>{c}</option>)}</select></label><label>Direção<select name="direction"><option value="outbound">Contato realizado por mim</option><option value="inbound">Resposta recebida</option></select></label></div>
    <label>{kind === "note" ? "Observação" : "Resumo da conversa"}<textarea name="description" required minLength={2} maxLength={4000} rows={4} /></label>
    <label>Data e hora<input type="datetime-local" name="occurredAt" defaultValue={localInput()} required /></label>
    {kind === "interaction" && <label className="checkbox-label"><input type="checkbox" name="awaitingReply" /> Estou aguardando uma resposta.</label>}
    <Feedback state={state} /><button className="button primary" disabled={pending || !requestId || Boolean(state.success)}>{pending ? "Salvando…" : state.success ? "Registro salvo" : "Salvar no histórico"}</button>
    <p className="footnote">O registro não envia mensagens nem conclui automaticamente a próxima ação.</p>
  </ActionForm>;
}
export function InteractionDialog({ opportunityId, name, compact = false }: { opportunityId: string; name: string; compact?: boolean }) {
  const dialogId = useId();
  const ref = useRef<HTMLDialogElement>(null);
  const [sequence, setSequence] = useState(0);
  return <><button className={compact ? "icon-button" : "button secondary"} aria-label={`Registrar interação com ${name}`} onClick={() => { setSequence(s => s + 1); ref.current?.showModal(); }}><MessageSquarePlus size={17} />{!compact && "Registrar interação"}</button><dialog ref={ref} className="crm-dialog" aria-labelledby={`dialog-${dialogId}`}><div className="dialog-heading"><div><h2 id={`dialog-${dialogId}`}>Registrar interação</h2><p>{name}</p></div><button type="button" className="icon-button" aria-label="Fechar registro" onClick={() => ref.current?.close()}><X size={20} /></button></div>{sequence > 0 && <InteractionForm key={sequence} opportunityId={opportunityId} />}</dialog></>;
}
