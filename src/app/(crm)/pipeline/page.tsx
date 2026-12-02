import Link from "next/link";
import { Plus, List } from "lucide-react";
import { requireOwner } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { getCatalogs, buildFilter, commercialInclude, type Filters } from "@/modules/contacts/queries";
import { LeadFilters } from "@/modules/contacts/components/filters";
import { PipelineBoard } from "@/modules/contacts/components/pipeline-board";
import { formatMoney } from "@/lib/format";

export default async function PipelinePage({ searchParams }: { searchParams: Promise<Filters> }) {
  const { business } = await requireOwner();
  const values = await searchParams;
  const filter = buildFilter(business.id, { ...values, status: "OPEN", stage: "" });
  const [catalogs, opportunities] = await Promise.all([getCatalogs(business.id), db.opportunity.findMany({ where: filter.where, include: commercialInclude, orderBy: { updatedAt: "desc" } })]);
  const won = await db.opportunity.findMany({ where: { businessId: business.id, status: "WON", contact: { archivedAt: null } }, include: { stage: true, contact: { include: { client: true } } }, orderBy: { updatedAt: "desc" } });
  const cards = opportunities.map(lead => ({ id: lead.id, contactId: lead.contactId, version: lead.version, stageId: lead.stageId, name: lead.contact.name, source: lead.contact.channel.name, priority: lead.priority, objective: lead.contact.objective?.label || lead.contact.objectiveDetail || "", valueCents: lead.valueCents, lastContact: lead.events[0]?.occurredAt.toISOString() || null, nextAction: lead.tasks[0]?.title || null, nextAt: lead.tasks[0]?.dueAt.toISOString() || null }));
  return <><div className="page-heading"><div><p className="eyebrow">DA PRIMEIRA CONVERSA AO RELACIONAMENTO</p><h1>Pipeline comercial</h1><p>Arraste pelo ícone do card ou use “Mover etapa”. Toda mudança fica no histórico.</p></div><div className="heading-actions"><Link className="button secondary" href="/leads"><List size={17} /> Ver lista</Link><Link className="button primary" href="/leads/novo"><Plus size={17} /> Novo lead</Link></div></div><LeadFilters values={values} catalogs={catalogs} pipeline />{filter.error && <p className="form-error">{filter.error}</p>}<div className="list-heading"><strong>{cards.length} oportunidades abertas</strong><span>{formatMoney(cards.reduce((sum, c) => sum + c.valueCents, 0))} em oportunidades · filtros aplicados</span></div><PipelineBoard stages={catalogs.stages} cards={cards} /><section className="panel"><h2>Clientes em onboarding e retenção</h2><p className="muted">Oportunidades ganhas. O acompanhamento continua nos contratos.</p><div className="contract-grid">{won.map(o => <article key={o.id}><strong>{o.contact.name}</strong><p>{o.stage.name} · Ganha</p><Link className="text-link" href={`/clientes/${o.contact.client?.id}`}>Abrir acompanhamento</Link></article>)}</div></section></>;
}
