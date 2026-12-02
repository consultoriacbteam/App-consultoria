import Link from "next/link";
import { Users, Columns3, Clock3, Plus } from "lucide-react";
import { requireOwner } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { formatDate, formatToday } from "@/lib/format";
import { InteractionDialog } from "@/modules/contacts/components/interaction-dialog";
import { DailySummary } from "@/modules/productivity/components/daily-summary";

import { IntelligenceDashboard } from "@/modules/intelligence/components/dashboard";
import type { Filters } from "@/modules/intelligence/period";

export default async function Dashboard({ searchParams }: { searchParams: Promise<Filters> }) {
  const { user, business } = await requireOwner();
  const next = await db.commercialTask.findMany({ where: { status: "PENDING", opportunity: { businessId: business.id, status: "OPEN", contact: { archivedAt: null } } }, include: { opportunity: { include: { contact: true } } }, orderBy: { dueAt: "asc" }, take: 6 });
  return <><div className="page-heading"><div><p className="eyebrow">SEU ESPAÇO COMERCIAL</p><h1>Olá, {user.name.split(" ")[0]}.</h1><p>Um lugar para cuidar de cada oportunidade.</p></div><span className="date-label">{formatToday()}</span></div><IntelligenceDashboard businessId={business.id} filters={await searchParams} renewalDays={business.renewalDays} productivity={<DailySummary businessId={business.id} />} /><section className="welcome-panel"><div className="welcome-copy"><span className="pill">Seu relacionamento, organizado</span><h2>Uma boa conversa.<br />Um próximo passo claro.</h2><p>Registre quem chegou, acompanhe o andamento das negociações e mantenha cada oportunidade com uma ação definida.</p><div className="heading-actions"><Link className="button primary" href="/leads/novo"><Plus size={17} /> Cadastrar lead</Link><Link className="button secondary" href="/pipeline"><Columns3 size={17} /> Abrir pipeline</Link></div></div><div className="dashboard-mark" aria-hidden="true"><Users size={90} strokeWidth={1} /></div></section><div className="section-heading"><div><h2>Próximas ações comerciais</h2><p>As primeiras ações por prazo, incluindo as que precisam de atenção.</p></div><Link className="text-link" href="/leads">Ver todos os leads</Link></div><section className="panel">{next.length ? <div>{next.map(task => <div className="dashboard-action" key={task.id}><Clock3 size={20} /><div><Link className="lead-name" href={`/leads/${task.opportunity.contactId}`}>{task.opportunity.contact.name}</Link><p>{task.title}</p></div><span className={task.dueAt < new Date() ? "overdue" : "muted"}>{formatDate(task.dueAt)}{task.dueAt < new Date() ? " · atrasada" : ""}</span><InteractionDialog opportunityId={task.opportunityId} name={task.opportunity.contact.name} compact /></div>)}</div> : <div className="dashboard-empty"><Clock3 size={28} /><h3>Nenhuma ação pendente por aqui.</h3><p>Ao cadastrar um lead, sua próxima ação aparecerá neste espaço.</p><Link className="button secondary" href="/leads/novo">Cadastrar primeiro lead</Link></div>}</section></>;
}
