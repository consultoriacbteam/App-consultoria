import Link from "next/link";
import { Users, Plus, Columns3, Clock3 } from "lucide-react";
import { requireOwner } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { buildFilter, commercialInclude, getCatalogs, type Filters } from "@/modules/contacts/queries";
import { priorityLabels, statusLabels } from "@/modules/contacts/validation";
import { LeadFilters } from "@/modules/contacts/components/filters";
import { InteractionDialog } from "@/modules/contacts/components/interaction-dialog";
import { formatMoney, formatDate } from "@/lib/format";

export default async function LeadsPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const { business } = await requireOwner();
  const input = await searchParams;
  const filter = buildFilter(business.id, input);
  const [catalogs, total, leads] = await Promise.all([
    getCatalogs(business.id), db.opportunity.count({ where: filter.where }),
    db.opportunity.findMany({ where: filter.where, include: commercialInclude, orderBy: [{ contact: { enteredAt: "desc" } }, { id: "asc" }], skip: (filter.page - 1) * 25, take: 25 }),
  ]);
  const pageHref = (page: number) => { const params = new URLSearchParams(); for (const [key, value] of Object.entries(input)) if (typeof value === "string" && key !== "page") params.set(key, value); params.set("page", String(page)); return `/leads?${params}`; };
  return <><div className="page-heading"><div><p className="eyebrow">CADA CONVERSA CONTA</p><h1>Leads e oportunidades</h1><p>Conheça cada pessoa. Saiba sempre qual é o próximo passo.</p></div><div className="heading-actions"><Link className="button secondary" href="/pipeline"><Columns3 size={17} /> Ver pipeline</Link><Link className="button primary" href="/leads/novo"><Plus size={17} /> Novo lead</Link></div></div>
    <LeadFilters values={input} catalogs={catalogs} />{filter.error && <p className="form-error" role="alert">{filter.error}</p>}
    <div className="list-heading"><strong>{total} {total === 1 ? "oportunidade encontrada" : "oportunidades encontradas"}</strong><span>Dados do seu negócio</span></div>
    {!leads.length ? <section className="empty-state panel"><span className="empty-icon"><Users size={30} /></span><h2>{filter.q || Object.keys(input).length ? "Nenhum lead para estes filtros." : "Sua próxima relação começa aqui."}</h2><p>Cadastre um lead com sua próxima ação para começar a organizar o acompanhamento comercial.</p><Link className="button primary" href="/leads/novo">Cadastrar primeiro lead</Link></section> : <div className="lead-table-wrapper"><table className="lead-table"><thead><tr><th>Lead / origem</th><th>Etapa / prioridade</th><th>Próxima ação</th><th>Valor</th><th><span className="sr-only">Ações</span></th></tr></thead><tbody>{leads.map(lead => { const next = lead.tasks[0]; const late = next && next.dueAt < new Date(); return <tr key={lead.id}><td><Link className="lead-name" href={`/leads/${lead.contactId}`}>{lead.contact.name}</Link><span className="cell-secondary">{lead.contact.phone || "Telefone não informado"}</span><span className="cell-secondary">{lead.contact.channel.name}</span></td><td><span>{lead.stage.name}</span><div className="badge-row"><span className={`priority-tag ${lead.priority.toLowerCase()}`}>{priorityLabels[lead.priority]}</span>{lead.status !== "OPEN" && <span className="subtle-tag">{statusLabels[lead.status]}</span>}</div></td><td>{next ? <><span>{next.title}</span><span className={`cell-secondary ${late ? "overdue" : ""}`}><Clock3 size={13} /> {formatDate(next.dueAt)} · {new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Fortaleza", hour: "2-digit", minute: "2-digit" }).format(next.dueAt)}{late && " · atrasada"}</span></> : <span className={lead.status === "OPEN" ? "overdue" : "muted"}>{lead.status === "OPEN" ? "Atenção: sem próxima ação" : "Oportunidade encerrada"}</span>}</td><td className="money-cell">{formatMoney(lead.valueCents)}</td><td>{!lead.contact.archivedAt && <InteractionDialog opportunityId={lead.id} name={lead.contact.name} compact />}<Link className="text-link" href={`/leads/${lead.contactId}`}>Abrir perfil</Link></td></tr>; })}</tbody></table></div>}
    <div className="pagination"><span>Página {filter.page} de {Math.max(1, Math.ceil(total / 25))}</span><div>{filter.page > 1 && <Link className="button secondary" href={pageHref(filter.page - 1)}>Anterior</Link>}{filter.page * 25 < total && <Link className="button secondary" href={pageHref(filter.page + 1)}>Próxima</Link>}</div></div>
  </>;
}
