import { LifecycleForm } from "@/modules/clients/components/forms";
import Link from "next/link";
import { requireOwner } from "@/server/auth/session";
import { db } from "@/server/db/client";
import type { Prisma } from "@/generated/prisma/client";
import { localInput, priorityLabels } from "@/modules/contacts/validation";
import { dayWindow } from "@/modules/productivity/rules";
import { productivitySummary, pendingTaskScope } from "@/modules/productivity/queries";
import { TaskEditDialog, TaskFinishForm } from "@/modules/productivity/components/task-forms";
import { Communication } from "@/modules/productivity/components/communication";
import { Routine } from "@/modules/productivity/components/routine";
import { taskKinds } from "@/modules/productivity/defaults";

export default async function TasksPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { business } = await requireOwner();
  const params = await searchParams;
  const view = ["today", "late", "next", "done"].includes(params.view || "") ? params.view! : "today";
  const now = new Date(), { start, end } = dayWindow(now);
  const scope = { businessId: business.id, status: "OPEN" as const, contact: { archivedAt: null, doNotContact: false } };
  const where: Prisma.CommercialTaskWhereInput = view === "done" ? { opportunity: { businessId: business.id }, status: "COMPLETED" } : pendingTaskScope(business.id);
  const filterKinds = { ...taskKinds, ONBOARDING: "Onboarding", RENEWAL: "Renovação" };
  if (view === "today") where.dueAt = { gte: start, lt: end };
  if (view === "late") where.dueAt = { lt: now };
  if (view === "next") where.dueAt = { gte: end };
  if (params.lead) where.opportunityId = params.lead;
  if (params.kind && Object.hasOwn(filterKinds, params.kind)) where.kind = params.kind;
  const page = Math.max(1, Math.min(10000, Number.parseInt(params.page || "1", 10) || 1));
  const [summary, tasks, total, opportunities, templates, checks] = await Promise.all([
    productivitySummary(business.id, now),
    db.commercialTask.findMany({ where, include: { opportunity: { include: { contact: true, stage: true, tasks: { where: { status: "PENDING" }, orderBy: { dueAt: "asc" } } } } }, orderBy: view === "done" ? { completedAt: "desc" } : { dueAt: "asc" }, skip: (page - 1) * 30, take: 30 }),
    db.commercialTask.count({ where }),
    db.opportunity.findMany({ where: scope, include: { contact: true }, orderBy: { contact: { name: "asc" } } }),
    db.messageTemplate.findMany({ where: { businessId: business.id, archivedAt: null }, orderBy: { category: "asc" } }),
    db.routineCheck.findMany({ where: { businessId: business.id, day: new Date(`${localInput(now, true)}T00:00:00Z`) } }),
  ]);
  const choices = opportunities.map(o => ({ id: o.id, name: o.contact.name }));
  const filterChoices = (await db.opportunity.findMany({ where: { businessId: business.id, tasks: { some: { status: view === "done" ? "COMPLETED" : "PENDING" } } }, select: { id: true, contact: { select: { name: true } } }, orderBy: { contact: { name: "asc" } } })).map(o => ({ id: o.id, name: o.contact.name }));
  const href = (targetView: string, targetPage = 1) => { const q = new URLSearchParams({ view: targetView, page: String(targetPage) }); if (params.lead) q.set("lead", params.lead); if (params.kind) q.set("kind", params.kind); return `/tarefas?${q}`; };
  const format = (date: Date) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Fortaleza", dateStyle: "short", timeStyle: "short" }).format(date);
  return <><div className="page-heading"><div><p className="eyebrow">UM PASSO DE CADA VEZ</p><h1>Follow-ups e tarefas</h1><p>Sua rotina comercial, com cada próximo passo à vista.</p></div><div className="heading-actions"><Link href="/mensagens" className="button secondary">Biblioteca de mensagens</Link><TaskEditDialog opportunities={choices} templates={templates} /></div></div>
    <div className="productivity-stats">{[["Tarefas de hoje", summary.today], ["Concluídas hoje", summary.completed], ["Pendentes", summary.totalPending], ["Atrasadas", summary.overdue], ["Follow-ups de hoje", summary.followups], ["Aguardando resposta", summary.waiting.length], ["Sem próxima ação", summary.withoutAction]].map(([label, count]) => <div className={`stat-card ${["Atrasadas", "Sem próxima ação"].includes(String(label)) && Number(count) > 0 ? "attention" : ""}`} key={label}><span>{label}</span><strong>{count}</strong></div>)}</div>
    {summary.overdue > 0 && <p className="attention-banner">Há {summary.overdue} tarefas com prazo vencido. <Link href="/tarefas?view=late">Revisar atrasadas</Link></p>}
    {summary.withoutAction > 0 && <p className="form-error">Há oportunidades sem próxima ação. <Link href="/leads">Revise os leads ativos</Link>.</p>}
    <nav className="task-tabs" aria-label="Visualizações de tarefas">{[["today", "Hoje"], ["late", "Atrasadas"], ["next", "Próximas"], ["done", "Concluídas"]].map(([key, title]) => <Link href={href(key)} key={key} className={view === key ? "selected" : ""} aria-current={view === key ? "page" : undefined}>{title}</Link>)}</nav>
    <form className="task-filters"><input type="hidden" name="view" value={view} /><label>Lead<select name="lead" aria-label="Filtrar por lead" defaultValue={params.lead || ""}><option value="">Todos os leads</option>{filterChoices.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label><label>Tipo<select name="kind" aria-label="Filtrar por tipo" defaultValue={params.kind || ""}><option value="">Todos os tipos</option>{Object.entries(filterKinds).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label><button className="button secondary">Filtrar tarefas</button><Link href={`/tarefas?view=${view}`} className="text-link">Limpar</Link></form><p className="footnote">Hoje inclui atividades pendentes deste dia, inclusive as que já atrasaram. Atrasadas considera o horário atual. Próximas começa amanhã. Concluídas mostra o histórico.</p>
    <div className="productivity-layout"><div><div className="list-heading"><strong>{total} tarefas nesta visualização</strong></div><div className="task-list">{tasks.map(task => {
      const o = task.opportunity; const data = { id: task.id, opportunityId: task.opportunityId, title: task.title, dueAt: task.dueAt.toISOString(), kind: task.kind, version: task.version, cadenceId: task.cadenceId, templateId: task.templateId };
      return <article className={`panel task-card ${task.status === "PENDING" && task.dueAt < now ? "is-overdue" : ""}`} key={`${task.id}-${task.version}`}><div className="task-card-heading"><div><Link className="lead-name" href={`/leads/${o.contactId}`}>{o.contact.name}</Link><h2>{task.title}</h2></div><span className={`priority-tag ${o.priority.toLowerCase()}`}>{priorityLabels[o.priority]}</span></div><div className="task-meta"><span>{filterKinds[task.kind as keyof typeof filterKinds] || task.kind}{task.cadenceDay ? ` · D+${task.cadenceDay}` : ""}</span><span>{o.stage.name}</span><strong>{format(task.dueAt)}</strong><span>{task.status === "COMPLETED" ? "Concluída" : task.dueAt < now ? "Pendente · atrasada" : "Pendente"}</span></div>{task.result && <p className="long-text">Resultado: {task.result}</p>}{task.contractId && <Link className="text-link" href={`/contratos/${task.contractId}`}>Ver contrato e acompanhamento</Link>}{task.status === "PENDING" && task.contractId && <LifecycleForm task={{ ...task, dueAt: task.dueAt.toISOString() }}/>}
{task.status === "PENDING" && !task.contractId && <><TaskEditDialog task={data} opportunities={choices} templates={templates} /><TaskFinishForm task={data} otherTasks={o.tasks.filter(t => t.id !== task.id).map(t => ({ id: t.id, title: t.title, dueAt: t.dueAt.toISOString() }))} /><Communication opportunityId={o.id} name={o.contact.name} phone={o.contact.phoneNormalized} business={business.name} templates={templates} defaultTemplateId={task.templateId} restricted={o.contact.doNotContact} /></>}</article>;
    })}{tasks.length === 0 && <section className="panel dashboard-empty"><h2>Nenhuma tarefa nesta visualização.</h2><p>Confira as outras abas ou programe uma atividade para um lead ativo.</p></section>}</div><div className="pagination"><span>Página {page} de {Math.max(1, Math.ceil(total / 30))}</span><div>{page > 1 && <Link className="button secondary" href={href(view, page - 1)}>Anterior</Link>}{page * 30 < total && <Link className="button secondary" href={href(view, page + 1)}>Próxima</Link>}</div></div></div><aside><Routine completed={checks.map(c => c.code)} friday={new Intl.DateTimeFormat("en-US", { timeZone: "America/Fortaleza", weekday: "short" }).format(now) === "Fri"} />{summary.waiting.length > 0 && <section className="panel waiting-panel"><h2>Aguardando resposta</h2><p className="muted">Última interação marcada como resposta aguardada.</p><ul>{summary.waiting.map(o => <li key={o.contactId}><Link className="text-link" href={`/leads/${o.contactId}`}>{o.contact.name}</Link></li>)}</ul></section>}</aside></div>
  </>;
}
