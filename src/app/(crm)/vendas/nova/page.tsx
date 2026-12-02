import Link from "next/link";
import { requireOwner } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { SaleForm } from "@/modules/clients/components/forms";
export default async function NewSale({ searchParams }: { searchParams: Promise<{ opportunity?: string }> }) {
  const { business } = await requireOwner(); const p = await searchParams;
  const [opportunities, plans] = await Promise.all([db.opportunity.findMany({ where: { businessId: business.id, status: "OPEN", contact: { archivedAt: null, doNotContact: false } }, include: { contact: true }, orderBy: { contact: { name: "asc" } } }), db.plan.findMany({ where: { businessId: business.id, active: true }, orderBy: { durationMonths: "asc" } })]);
  const o = opportunities.find(o => o.id === p.opportunity);
  return <><Link className="back-link" href="/vendas">Vendas / Nova contratação</Link><div className="page-heading"><div><h1>Confirmar contratação</h1><p>A cliente será vinculada ao cadastro existente. O histórico comercial permanece disponível.</p></div></div><section className="panel settings-panel"><form className="form-stack"><label>Oportunidade de origem<select name="opportunity" defaultValue={o?.id || ""} required><option value="">Selecione a oportunidade</option>{opportunities.map(o => <option key={o.id} value={o.id}>{o.contact.name}</option>)}</select></label><button className="button secondary">Selecionar oportunidade</button></form></section>{o && <section className="panel settings-panel"><h2>{o.contact.name}</h2><SaleForm key={o.id} opportunityId={o.id} version={o.version} plans={plans}/></section>}</>;
}
