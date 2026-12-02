"use client";
import { useActionState } from "react";
import { ActionForm, Feedback } from "@/modules/contacts/components/action-form";
import type { ActionState } from "@/modules/contacts/validation";
import { startCadenceAction, cancelCadenceAction } from "@/app/(crm)/tarefas/actions";
export function StartCadenceForm({ offerId }: { offerId: string }) {
  const [state, action, pending] = useActionState(startCadenceAction, { error: "" } as ActionState);
  return <ActionForm action={action}><input type="hidden" name="offerId" value={offerId} /><p className="muted">Esta oferta foi apresentada antes da cadência automática. Os prazos serão calculados a partir da data original, podendo aparecer como atrasados.</p><label className="checkbox-label"><input type="checkbox" name="includeDay14" /> Considero apropriado incluir D+14.</label><Feedback state={state} /><button className="button secondary" disabled={pending || Boolean(state.success)}>Gerar lembretes desta oferta</button></ActionForm>;
}
export function CancelCadenceForm({ cadenceId }: { cadenceId: string }) {
  const [state, action, pending] = useActionState(cancelCadenceAction, { error: "" } as ActionState);
  return <details className="task-completion"><summary>Interromper cadência</summary><ActionForm action={action}><input type="hidden" name="cadenceId" value={cadenceId} /><label>Como encerrar?<select name="mode" aria-label="Como encerrar cadência"><option value="pause">Cancelar lembretes e manter oportunidade aberta</option><option value="refusal">Recusa ou desinteresse definitivo (registrar perda)</option><option value="restriction">Pedido para não receber contatos (bloquear e encerrar)</option></select></label><label>Motivo da interrupção<textarea name="reason" required minLength={2} maxLength={2000} rows={2} /></label><label>Outra próxima ação, se não houver nenhuma<input name="nextAction" maxLength={240} /></label><label>Prazo da outra ação<input name="nextAt" type="datetime-local" /></label><label className="checkbox-label"><input name="confirm" type="checkbox" required /> Confirmo a interrupção da cadência.</label><Feedback state={state} /><button className="button secondary" disabled={pending || Boolean(state.success)}>Interromper lembretes</button></ActionForm></details>;
}
