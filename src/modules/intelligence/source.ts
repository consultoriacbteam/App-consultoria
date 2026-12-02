import { cache } from "react";
import { db } from "@/server/db/client";
import type { Prisma } from "@/generated/prisma/client";
async function source(tx: Prisma.TransactionClient, businessId: string) {
  // A shared, consistent business-scoped snapshot. No analytics database or duplicated facts.
  const [contacts, opportunities, stages, channels, plans, contracts, targets] = await Promise.all([
    tx.contact.findMany({ where: { businessId }, select: { id: true, name: true, channelId: true, createdAt: true, enteredAt: true, doNotContact: true, archivedAt: true } }),
    tx.opportunity.findMany({ where: { businessId }, select: { id: true, contactId: true, createdAt: true, stageId: true, status: true, valueCents: true, closedAt: true, lossReason: true, movements: { orderBy: { createdAt: "asc" }, select: { id: true, createdAt: true, toStageId: true, fromStageId: true } }, offers: { orderBy: { presentedAt: "asc" }, select: { id: true, planId: true, planName: true, presentedAt: true, valueCents: true } }, events: { orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }], select: { id: true, kind: true, category: true, description: true, occurredAt: true, direction: true, awaitingReply: true } }, tasks: { select: { id: true, title: true, kind: true, dueAt: true, status: true, completedAt: true, contractId: true } } } }),
    tx.pipelineStage.findMany({ where: { businessId }, orderBy: { position: "asc" } }),
    tx.acquisitionChannel.findMany({ where: { businessId } }),
    tx.plan.findMany({ where: { businessId } }),
    tx.contract.findMany({ where: { client: { businessId } }, select: { id: true, clientId: true, opportunityId: true, previousId: true, contractedAt: true, startsAt: true, endsAt: true, canceledAt: true, planId: true, planName: true, durationMonths: true, valueCents: true, originName: true, client: { select: { contactId: true, createdAt: true } }, sale: { select: { id: true, createdAt: true } }, payments: { select: { id: true, kind: true, amountCents: true, receivedAt: true } } } }),
    tx.commercialTarget.findMany({ where: { businessId }, include: { revision: { select: { id: true } } }, orderBy: { createdAt: "desc" } }),
  ]);
  return { contacts, opportunities, stages, channels, plans, contracts, targets };
}
export const loadSource = cache((businessId: string) => db.$transaction(tx => source(tx, businessId), { isolationLevel: "RepeatableRead", timeout: 30000 }));
export type Source = Awaited<ReturnType<typeof source>>;
