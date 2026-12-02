import { notFound } from "next/navigation";
import Link from "next/link";
import { requireOwner } from "@/server/auth/session";
import { getCatalogs, getLead } from "@/modules/contacts/queries";
import { localInput } from "@/modules/contacts/validation";
import { LeadForm, type LeadDefaults } from "@/modules/contacts/components/lead-form";
export default async function EditLeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { business, user } = await requireOwner();
  const { id } = await params;
  const [lead, catalogs] = await Promise.all([getLead(business.id, id), getCatalogs(business.id)]);
  if (!lead) notFound();
  if (lead.status !== "OPEN" || lead.contact.archivedAt) return <section className="empty-state panel"><h1>Reabra o lead para editar</h1><p>O histórico permanece disponível no perfil.</p><Link className="button primary" href={`/leads/${id}`}>Voltar ao perfil</Link></section>;
  const initial: LeadDefaults = {};
  for (const key of ["name", "phone", "email", "instagram", "channelId", "referrer", "objectiveId", "objectiveDetail", "difficulty", "trainingSituation", "interest", "purchaseTiming"] as const) initial[key] = lead.contact[key] ?? "";
  Object.assign(initial, { id, opportunityId: lead.id, version: String(lead.version), enteredAt: localInput(lead.contact.enteredAt, true), priority: lead.priority, stageId: lead.stageId, value: (lead.valueCents / 100).toFixed(2).replace(".", ","), observations: lead.observations || "", objections: lead.objections || "", nextAction: lead.tasks[0]?.title || "", nextAt: lead.tasks[0] ? localInput(lead.tasks[0].dueAt) : "", planId: lead.offers[0]?.planId || "", presentedAt: lead.offers[0] ? localInput(lead.offers[0].presentedAt) : "" });
  return <><div className="page-heading"><div><p className="eyebrow">RELACIONAMENTO COMERCIAL</p><h1>Editar lead</h1><p>{lead.contact.name}</p></div></div><LeadForm catalogs={catalogs} initial={initial} ownerName={user.name} /></>;
}
