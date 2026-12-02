import { db } from "@/server/db/client";
import { contractState, finances } from "./rules";
export async function contracts(businessId: string, days: number, params: { q?: string; status?: string; payment?: string }) {
  const q = (params.q || "").trim().slice(0, 120), digits = q.replace(/\D/g, "");
  const rows = await db.contract.findMany({ where: { client: { businessId, ...(q ? { contact: { OR: [{ name: { contains: q, mode: "insensitive" } }, ...(digits ? [{ phoneNormalized: { contains: digits } }] : [])] } } : {}) } }, include: { client: { include: { contact: true } }, payments: true, sale: true, renewal: true, tasks: true }, orderBy: { createdAt: "desc" } });
  return rows.filter(c => (!params.status || contractState(c, days) === params.status) && (!params.payment || finances(c.valueCents, c.payments).status === params.payment));
}
