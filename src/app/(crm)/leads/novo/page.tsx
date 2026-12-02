import { randomUUID } from "node:crypto";
import { requireOwner } from "@/server/auth/session";
import { getCatalogs } from "@/modules/contacts/queries";
import { LeadForm } from "@/modules/contacts/components/lead-form";
export default async function NewLeadPage() {
  const { business, user } = await requireOwner();
  const catalogs = await getCatalogs(business.id);
  return <><div className="page-heading"><div><p className="eyebrow">UMA NOVA CONVERSA</p><h1>Novo lead</h1><p>Comece pelo essencial: quem é a pessoa e qual será o próximo passo.</p></div></div><LeadForm catalogs={catalogs} initial={{ id: randomUUID() }} ownerName={user.name} /></>;
}
