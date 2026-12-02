"use client";
import { useActionState } from "react";
import { routineItems } from "../defaults";
import { routineAction } from "@/app/(crm)/tarefas/actions";
import { ActionForm, Feedback } from "@/modules/contacts/components/action-form";
import type { ActionState } from "@/modules/contacts/validation";
function RoutineItem({ code, title, minutes, completed }: { code: string; title: string; minutes: number; completed: boolean }) {
  const [state, action, pending] = useActionState(routineAction, { error: "" } as ActionState);
  return <ActionForm action={action} className="routine-item"><input type="hidden" name="code" value={code} /><input type="hidden" name="completed" value={completed ? "no" : "yes"} /><div><strong>{title}</strong><span>{minutes} minutos</span></div><button className={`button ${completed ? "primary" : "secondary"}`} disabled={pending} aria-label={`${completed ? "Desmarcar" : "Concluir"} ${title}`}>{completed ? "Concluída" : "Concluir"}</button><Feedback state={{ error: state.error }} /></ActionForm>;
}
export function Routine({ completed, friday }: { completed: string[]; friday: boolean }) {
  const minutes = routineItems.filter(i => completed.includes(i.code)).reduce((sum, i) => sum + i.minutes, 0);
  return <section className="panel routine-panel"><div className="panel-heading"><h2>Rotina de hoje</h2><span className="subtle-tag">{completed.length}/3 · {minutes}/65 min</span></div><progress max={65} value={minutes} aria-label="Progresso da rotina diária" />{routineItems.map(item => <RoutineItem key={item.code} {...item} completed={completed.includes(item.code)} />)}<p className="footnote">{friday ? "Hoje é sexta-feira: reserve um momento para revisar a semana." : "Sexta-feira é dia de revisão comercial."} <a className="text-link" href="/revisao-semanal">Abrir revisão semanal.</a></p></section>;
}
