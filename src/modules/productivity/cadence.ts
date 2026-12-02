import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { cadenceSteps } from "./defaults";
import { cadenceDate } from "./rules";
type Tx = Prisma.TransactionClient;
export async function stopCadences(tx: Tx, opportunityId: string, reason: string) {
  const runs = await tx.cadence.findMany({ where: { opportunityId, status: "ACTIVE" }, select: { id: true } });
  if (!runs.length) return;
  await tx.commercialTask.updateMany({ where: { cadenceId: { in: runs.map(r => r.id) }, status: "PENDING" }, data: { status: "CANCELED", canceledAt: new Date(), version: { increment: 1 } } });
  await tx.cadence.updateMany({ where: { id: { in: runs.map(r => r.id) } }, data: { status: "CANCELED", stopReason: reason, stoppedAt: new Date() } });
}
export async function reconcileCadence(tx: Tx, cadenceId: string | null) {
  if (!cadenceId) return;
  if (!await tx.commercialTask.count({ where: { cadenceId, status: "PENDING" } })) {
    await tx.cadence.updateMany({ where: { id: cadenceId, status: "ACTIVE" }, data: { status: "FINISHED", stoppedAt: new Date() } });
  }
}
export async function generateCadence(tx: Tx, actor: { businessId: string; userId: string }, offer: { id: string; opportunityId: string; presentedAt: Date }, includeDay14: boolean) {
  const existing = await tx.cadence.findUnique({ where: { offerId: offer.id } });
  if (existing) return existing;
  const opportunity = await tx.opportunity.findFirst({ where: { id: offer.opportunityId, businessId: actor.businessId, status: "OPEN", contact: { archivedAt: null, doNotContact: false } } });
  if (!opportunity) throw new Error("Oportunidade indisponível para cadência.");
  await stopCadences(tx, opportunity.id, "Substituída por uma nova apresentação de oferta.");
  const run = await tx.cadence.create({ data: { opportunityId: opportunity.id, offerId: offer.id, includeDay14 } });
  const templates = await tx.messageTemplate.findMany({ where: { businessId: actor.businessId, archivedAt: null }, orderBy: { createdAt: "asc" } });
  for (const step of cadenceSteps.filter(s => s.day !== 14 || includeDay14)) {
    await tx.commercialTask.create({ data: { opportunityId: opportunity.id, title: step.title, dueAt: cadenceDate(offer.presentedAt, step.day), kind: "FOLLOW_UP", cadenceId: run.id, cadenceDay: step.day, templateId: templates.find(t => t.category === step.category)?.id } });
  }
  await tx.commercialEvent.create({ data: { opportunityId: opportunity.id, actorId: actor.userId, requestId: randomUUID(), kind: "cadence.started", description: `Cadência criada a partir da apresentação: D+2, D+5, D+7${includeDay14 ? " e D+14" : "; D+14 não habilitado"}. Envio manual.` } });
  return run;
}
