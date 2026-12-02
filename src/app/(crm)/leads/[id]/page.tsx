import { notFound } from "next/navigation";
import Link from "next/link";
import { Pencil, Phone, Clock3, MessageCircle } from "lucide-react";
import { requireOwner } from "@/server/auth/session";
import { getCatalogs, getLead } from "@/modules/contacts/queries";
import { priorityLabels, statusLabels } from "@/modules/contacts/validation";
import { InteractionDialog } from "@/modules/contacts/components/interaction-dialog";
import { StageControl } from "@/modules/contacts/components/stage-control";
import { CompleteTaskForm, StatusForm } from "@/modules/contacts/components/status-forms";
import { formatMoney, formatDate } from "@/lib/format";
import { ProfileProductivity } from "@/modules/productivity/components/profile-productivity";

const dateTime = (value: Date) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Fortaleza", dateStyle: "short", timeStyle: "short" }).format(value);
const eventNames: Record<string, string> = { "lead.created": "Cadastro", "lead.updated": "Atualização", "stage.changed": "Movimentação", "offer.presented": "Oferta apresentada", "task.changed": "Próxima ação", "task.completed": "Ação concluída", "lead.archived": "Arquivamento", "lead.reopened": "Reabertura", "opportunity.lost": "Perda", interaction: "Interação", note: "Observação" };

export default async function LeadProfile({ params }: { params: Promise<{ id: string }> }) {
  const { business, user } = await requireOwner();
  const { id } = await params;
  const [lead, catalogs] = await Promise.all([getLead(business.id, id), getCatalogs(business.id)]);
  if (!lead) notFound();
  const contact = lead.contact, next = lead.tasks[0], lastContact = lead.events.find(event => event.kind === "interaction");
  const editable = lead.status === "OPEN" && !contact.archivedAt;
  const fields = [["E-mail", contact.email], ["Instagram", contact.instagram ? `@${contact.instagram}` : null], ["Entrada", formatDate(contact.enteredAt)], ["Origem", contact.channel.name], ["Indicação de", contact.referrer], ["Objetivo", contact.objective?.label], ["Detalhes do objetivo", contact.objectiveDetail], ["Dificuldade atual", contact.difficulty], ["Situação de treinamento", contact.trainingSituation], ["Interesse na consultoria", contact.interest], ["Momento de compra", contact.purchaseTiming], ["Responsável", user.name], ["Status da oportunidade", statusLabels[lead.status]], ["Resultado final", lead.status === "LOST" ? lead.lossReason : lead.status === "ARCHIVED" ? "Arquivada" : "Em andamento"], ["Último contato", lastContact ? dateTime(lastContact.occurredAt) : null]];
  return <><Link className="back-link" href="/leads">Leads e oportunidades / Perfil</Link><div className="page-heading profile-heading"><div><p className="eyebrow">RELACIONAMENTO COMERCIAL</p><h1>{contact.name}</h1><div className="badge-row"><span className={`priority-tag ${lead.priority.toLowerCase()}`}>{priorityLabels[lead.priority]}</span><span className="subtle-tag">{lead.stage.name}</span><span className="subtle-tag">{statusLabels[lead.status]}</span></div></div><div className="heading-actions">{!contact.archivedAt && <InteractionDialog opportunityId={lead.id} name={contact.name} />}{editable && <Link className="button primary" href={`/leads/${id}/editar`}><Pencil size={16} /> Editar lead</Link>}</div></div>
    {contact.doNotContact && <p className="form-error">Esta pessoa pediu para não receber novos contatos comerciais.</p>}
    <div className="profile-grid"><div className="profile-main"><section className="panel"><h2>Sobre o lead</h2>{contact.phone && <div className="contact-phone"><Phone size={16} />{contact.phone}{!contact.doNotContact && !contact.archivedAt && <a className="text-link" href={`https://wa.me/${contact.phoneNormalized}`} target="_blank" rel="noreferrer"><MessageCircle size={15} /> Abrir WhatsApp</a>}</div>}<dl className="profile-fields">{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || "Não informado"}</dd></div>)}</dl></section>
      <section className="panel"><h2>Negociação</h2><p className="opportunity-value">{formatMoney(lead.valueCents)} <span>valor da oportunidade</span></p><h3>Objeções identificadas</h3><p className="long-text">{lead.objections || "Nenhuma objeção registrada."}</p><h3>Observações comerciais</h3><p className="long-text">{lead.observations || "Nenhuma observação registrada."}</p>{lead.offers.length > 0 && <><h3>Apresentações registradas</h3><ul className="offer-history">{lead.offers.map(offer => <li key={offer.id}><strong>{offer.planName} · {formatMoney(offer.valueCents)}</strong><span>{dateTime(offer.presentedAt)}</span></li>)}</ul></>}</section>
      <ProfileProductivity businessId={business.id} businessName={business.name} opportunityId={lead.id} name={contact.name} phone={contact.phoneNormalized} restricted={contact.doNotContact} active={editable} />
      <section className="panel history-panel"><div className="panel-heading"><h2>Histórico completo</h2><span className="subtle-tag">{lead.events.length} registros</span></div><ol className="timeline">{lead.events.map(event => <li key={event.id}><div className="timeline-dot" /><div><div className="event-meta"><strong>{eventNames[event.kind] || "Registro"}</strong><time dateTime={event.occurredAt.toISOString()}>{dateTime(event.occurredAt)}</time></div>{event.channel && <span className="cell-secondary">{event.channel} · {event.direction === "inbound" ? "Resposta recebida" : "Contato realizado"}{event.awaitingReply ? " · resposta aguardada" : ""}</span>}<p>{event.description}</p><small>Registrado por {user.name}</small></div></li>)}</ol></section>
    </div><aside className="profile-aside"><section className={`panel next-action-panel ${next && next.dueAt < new Date() ? "is-overdue" : ""}`}><div className="panel-heading"><h2>Próxima ação</h2><Clock3 size={18} /></div>{next ? <><h3>{next.title}</h3><p>{dateTime(next.dueAt)}</p>{next.dueAt < new Date() && <span className="priority-tag hot">Atrasada</span>}{editable && <CompleteTaskForm key={lead.version} id={lead.id} version={lead.version} />}</> : <p className={editable ? "overdue" : "muted"}>{editable ? "Atenção: defina uma próxima ação ao editar o lead." : "Não há ações pendentes nesta oportunidade encerrada."}</p>}</section>
      {editable && <section className="panel"><StageControl id={lead.id} currentStage={lead.stageId} version={lead.version} stages={catalogs.stages} /><p className="footnote">Cada movimentação é registrada no histórico. Onboarding e retenção exigem uma venda confirmada.</p></section>}
      <StatusForm key={`${lead.status}-${lead.version}`} id={lead.id} version={lead.version} status={lead.status} restricted={contact.doNotContact} />
    </aside></div>
  </>;
}
