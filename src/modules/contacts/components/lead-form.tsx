"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import type { Catalogs } from "../queries";
import { localInput, type ActionState } from "../validation";
import { saveLeadAction } from "@/app/(crm)/leads/actions";
import { ActionForm, Feedback } from "./action-form";

export type LeadDefaults = Record<string, string>;
type Choices = { channels: Pick<Catalogs["channels"][number], "id" | "name" | "code">[]; stages: Pick<Catalogs["stages"][number], "id" | "name" | "code">[]; objectives: Pick<Catalogs["objectives"][number], "id" | "label">[]; plans: Pick<Catalogs["plans"][number], "id" | "name" | "priceCents">[] };
export function LeadForm({ catalogs, initial, ownerName }: { catalogs: Choices; initial: LeadDefaults; ownerName: string }) {
  const [state, action, pending] = useActionState(saveLeadAction, { error: "" } as ActionState);
  const [channelId, setChannelId] = useState(initial.channelId || catalogs.channels.find(c => c.code === "referral")?.id || "");
  const [value, setValue] = useState(initial.value || "");
  const editing = Boolean(initial.opportunityId);
  return <ActionForm action={action} className="form-stack lead-form">
    <input type="hidden" name="id" value={initial.id} /><input type="hidden" name="opportunityId" value={initial.opportunityId || ""} /><input type="hidden" name="version" value={initial.version || "0"} />
    <section className="panel"><div className="panel-heading"><h2>Quem é o lead?</h2><span className="subtle-tag">Identificação</span></div><div className="form-grid">
      <label>Nome completo *<input name="name" defaultValue={initial.name} required minLength={2} maxLength={120} autoComplete="name" /></label>
      <label>Telefone / WhatsApp<input name="phone" defaultValue={initial.phone} type="tel" placeholder="(85) 99999-9999" maxLength={30} autoComplete="tel" /></label>
      <label>E-mail<input name="email" defaultValue={initial.email} type="email" maxLength={254} autoComplete="email" /></label>
      <label>Instagram<input name="instagram" defaultValue={initial.instagram} placeholder="@perfil" maxLength={100} /></label>
      <label>Data de entrada *<input name="enteredAt" type="date" defaultValue={initial.enteredAt || localInput(new Date(), true)} required /></label>
      <label>Origem *<select name="channelId" value={channelId} onChange={e => setChannelId(e.target.value)} required>{catalogs.channels.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      {catalogs.channels.find(c => c.id === channelId)?.code === "referral" && <label>Quem indicou?<input name="referrer" defaultValue={initial.referrer} maxLength={120} /></label>}
    </div></section>
    <section className="panel"><h2>Próximo passo</h2><p className="muted">Todo lead ativo precisa de uma ação com prazo. Você pode completar o restante do cadastro depois.</p><div className="form-grid">
      <label>Próxima ação *<input name="nextAction" defaultValue={initial.nextAction} placeholder="Ex.: conversar sobre os objetivos" required minLength={2} maxLength={240} /></label>
      <label>Data e hora da próxima ação *<input name="nextAt" type="datetime-local" defaultValue={initial.nextAt} required /><small>Horário de Fortaleza.</small></label>
      <label>Prioridade *<select name="priority" defaultValue={initial.priority || "WARM"}><option value="HOT">Quente</option><option value="WARM">Morno</option><option value="COLD">Frio</option></select></label>
      <label>Etapa comercial *<select name="stageId" defaultValue={initial.stageId || catalogs.stages[0]?.id}>{catalogs.stages.map(s => <option key={s.id} value={s.id} disabled={["onboarding", "retention"].includes(s.code)}>{s.name}{["onboarding", "retention"].includes(s.code) ? " · requer venda" : ""}</option>)}</select></label>
    </div><p className="footnote">Responsável: {ownerName}</p></section>
    <details className="panel optional-fields" open={editing || undefined}><summary>Qualificação e negociação <span>Opcional no primeiro cadastro</span></summary><div className="form-grid">
      <label>Objetivo principal<select name="objectiveId" defaultValue={initial.objectiveId || ""}><option value="">Ainda não informado</option>{catalogs.objectives.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}</select></label>
      <label>Detalhes do objetivo<input name="objectiveDetail" defaultValue={initial.objectiveDetail} maxLength={2000} /></label>
      <label>Dificuldade atual<textarea name="difficulty" defaultValue={initial.difficulty} maxLength={2000} rows={2} /></label>
      <label>Situação atual de treinamento<textarea name="trainingSituation" defaultValue={initial.trainingSituation} maxLength={2000} rows={2} /></label>
      <label>Interesse na consultoria<input name="interest" defaultValue={initial.interest} maxLength={2000} /></label>
      <label>Momento de compra<input name="purchaseTiming" defaultValue={initial.purchaseTiming} maxLength={2000} /></label>
      <label>Plano apresentado<select name="planId" defaultValue={initial.planId || ""} onChange={e => { const plan = catalogs.plans.find(p => p.id === e.target.value); if (plan && !value) setValue((plan.priceCents / 100).toFixed(2).replace(".", ",")); }}><option value="">Ainda não apresentado</option>{catalogs.plans.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label>Valor da oportunidade (R$)<input name="value" value={value} onChange={e => setValue(e.target.value)} inputMode="decimal" placeholder="0,00" maxLength={30} /></label>
      <label>Data da apresentação<input name="presentedAt" type="datetime-local" defaultValue={initial.presentedAt} /><small>Preencha junto com o plano para registrar uma oferta apresentada.</small></label>
      <label className="checkbox-label"><input type="checkbox" name="includeDay14" /> Considero apropriado incluir a reabertura D+14 nesta nova apresentação.</label>
      <label>Objeções identificadas<textarea name="objections" defaultValue={initial.objections} maxLength={2000} rows={2} /></label>
    </div><label className="field-spacing">Observações comerciais<textarea name="observations" defaultValue={initial.observations} maxLength={4000} rows={3} /></label><p className="footnote">Registre apenas informações comerciais necessárias, sem dados clínicos.</p></details>
    <Feedback state={state} />
    {state.duplicates?.length ? <div className="duplicate-warning"><strong>Possíveis cadastros duplicados</strong><ul>{state.duplicates.map(d => <li key={d.id}><Link href={`/leads/${d.id}`} target="_blank">{d.name} · abrir cadastro</Link></li>)}</ul><label className="checkbox-label"><input type="checkbox" name="acknowledgeDuplicates" /> Conferi os cadastros e quero salvar mesmo assim.</label></div> : null}
    <div className="form-bottom"><Link className="button secondary" href={editing ? `/leads/${initial.id}` : "/leads"}>Cancelar</Link><button className="button primary" disabled={pending}>{pending ? "Salvando…" : editing ? "Salvar lead" : "Cadastrar lead"}</button></div>
  </ActionForm>;
}
