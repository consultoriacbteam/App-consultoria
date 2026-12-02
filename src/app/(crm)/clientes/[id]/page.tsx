import { RestrictClientForm } from "@/modules/clients/components/forms";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOwner } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { ContractCard } from "@/modules/clients/components/contract-card";
import { InteractionDialog } from "@/modules/contacts/components/interaction-dialog";
import { formatDate } from "@/lib/format";
const eventLabels: Record<string, string> = { "sale.confirmed": "Contratação confirmada", "contract.renewed": "Renovação confirmada", "contract.canceled": "Cancelamento", "client.activity": "Acompanhamento", "payment.recorded": "Movimentação financeira", "contact.restricted": "Restrição de contato", "lead.created": "Cadastro", "lead.updated": "Atualização", "stage.changed": "Movimentação", "offer.presented": "Oferta apresentada", interaction: "Interação", note: "Observação", objection: "Objeção" };
export default async function ClientProfile({ params }: { params: Promise<{ id: string }> }) {
  const { business } = await requireOwner(); const { id } = await params;
  const c = await db.client.findFirst({ where: { id, businessId: business.id }, include: { contact: { include: { opportunities: { include: { events: { orderBy: { occurredAt: "desc" } } } } } }, contracts: { include: { payments: true, client: { include: { contact: true } } }, orderBy: { createdAt: "desc" } } } });
  if (!c) notFound();
  const events = c.contact.opportunities.flatMap(o => o.events).sort((a,b) => b.occurredAt.getTime() - a.occurredAt.getTime());
  return <><Link className="back-link" href="/clientes">Clientes / Perfil</Link><div className="page-heading"><div><h1>{c.contact.name}</h1><p>{c.contact.phone} · {c.contact.email || "E-mail não informado"}</p></div><div className="heading-actions"><Link className="button secondary" href={`/leads/${c.contactId}`}>Histórico comercial e cadastro</Link>{c.contact.opportunities[0] && !c.contact.archivedAt && <InteractionDialog opportunityId={c.contact.opportunities[0].id} name={c.contact.name}/>}</div></div>{c.contact.doNotContact && <p className="form-error">Contato comercial restrito. Não enviar mensagens de renovação.</p>}{!c.contact.doNotContact && <RestrictClientForm clientId={c.id}/>}<h2>Contratos, vendas e acompanhamento</h2><div className="contract-grid">{c.contracts.map(k => <ContractCard key={k.id} contract={k} days={business.renewalDays}/>)}</div><section className="panel history-panel"><h2>Histórico de relacionamento</h2><ol className="timeline">{events.map(e => <li key={e.id}><div className="timeline-dot"/><div><strong>{formatDate(e.occurredAt)} · {e.category || eventLabels[e.kind] || "Registro"}</strong><p>{e.description}</p>{e.response && <p>Resposta: {e.response}</p>}{e.outcome && <p>Resultado: {e.outcome}</p>}</div></li>)}</ol></section></>;
}
