import { randomUUID } from "node:crypto";
import { db } from "@/server/db/client";
import type { Prisma } from "@/generated/prisma/client";
import { CommercialError } from "@/modules/contacts/service";
import { stopCadences } from "@/modules/productivity/cadence";
import { parseLocalDate } from "@/modules/contacts/validation";
import { finances, onboarding } from "./rules";
import { lifecycleSchema, objectionSchema, planSchema, type SaleInput, type PaymentInput } from "./validation";
type Actor = { businessId: string; userId: string };
type Tx = Prisma.TransactionClient;
async function lock(tx: Tx, actor: Actor, id: string) {
  await tx.$queryRaw`SELECT id FROM "Opportunity" WHERE id=${id} AND "businessId"=${actor.businessId} FOR NO KEY UPDATE`;
  const o = await tx.opportunity.findFirst({ where: { id, businessId: actor.businessId }, include: { contact: { include: { channel: true } }, stage: true } });
  if (!o) throw new CommercialError("Oportunidade não encontrada.");
  return o;
}
async function contractLock(tx: Tx, actor: Actor, id: string) {
  const ref = await tx.contract.findFirst({ where: { id, client: { businessId: actor.businessId } } });
  if (!ref) throw new CommercialError("Contrato não encontrado.");
  await lock(tx, actor, ref.opportunityId);
  return tx.contract.findUniqueOrThrow({ where: { id }, include: { client: { include: { contact: true } }, payments: true, renewal: true } });
}
async function event(tx: Tx, actor: Actor, opportunityId: string, kind: string, description: string, entityId: string) {
  await tx.commercialEvent.create({ data: { opportunityId, actorId: actor.userId, requestId: randomUUID(), kind, description } });
  await tx.auditEvent.create({ data: { businessId: actor.businessId, actorId: actor.userId, action: kind, entityType: "contract", entityId } });
}
export async function confirmSale(actor: Actor, input: SaleInput) {
  // Actions validate raw input; exported service also enforces critical invariants.
  if (!input.confirm || input.value < 0 || input.endsAt < input.startsAt || input.contractedAt > new Date()) throw new CommercialError("Confira os dados e confirme a contratação.");
  return db.$transaction(async tx => {
    const o = await lock(tx, actor, input.opportunityId);
    const priorRequest = await tx.sale.findUnique({ where: { requestId: input.requestId }, include: { contract: true } });
    if (priorRequest) { if (priorRequest.contract.opportunityId !== o.id) throw new CommercialError("Solicitação inválida."); return priorRequest.contractId; }
    const previous = input.previousId ? await tx.contract.findFirst({ where: { id: input.previousId, opportunityId: o.id, client: { businessId: actor.businessId } }, include: { renewal: true } }) : null;
    if (input.previousId && (!previous || previous.renewal || previous.canceledAt)) throw new CommercialError("Contrato indisponível ou já renovado.");
    if (previous && input.startsAt <= previous.endsAt) throw new CommercialError("A renovação deve começar após o último dia do contrato anterior.");
    if (!previous && (o.status !== "OPEN" || o.version !== input.version)) throw new CommercialError("Oportunidade encerrada ou alterada. Atualize a página.");
    if (previous && previous.version !== input.version) throw new CommercialError("O contrato mudou. Atualize a página.");
    if (o.contact.archivedAt || o.contact.doNotContact) throw new CommercialError("Contato arquivado ou com restrição comercial.");
    const plan = await tx.plan.findFirst({ where: { id: input.planId, businessId: actor.businessId, active: true } });
    if (!plan) throw new CommercialError("Plano inválido.");
    const business = await tx.business.findUniqueOrThrow({ where: { id: actor.businessId } });
    const client = await tx.client.upsert({ where: { contactId: o.contactId }, update: {}, create: { businessId: actor.businessId, contactId: o.contactId } });
    const c = await tx.contract.create({ data: { clientId: client.id, opportunityId: o.id, planId: plan.id, planName: plan.name, durationMonths: plan.durationMonths, valueCents: input.value, contractedAt: input.contractedAt, startsAt: input.startsAt, endsAt: input.endsAt, paymentMethod: input.method, originName: previous?.originName || o.contact.channel.name, notes: input.notes, previousId: previous?.id } });
    await tx.sale.create({ data: { requestId: input.requestId, opportunityId: previous ? null : o.id, contractId: c.id } });
    if (!previous) {
      await stopCadences(tx, o.id, "Contratação confirmada.");
      await tx.commercialTask.updateMany({ where: { opportunityId: o.id, contractId: null, status: "PENDING" }, data: { status: "CANCELED", canceledAt: new Date(), version: { increment: 1 } } });
      const stage = await tx.pipelineStage.findFirstOrThrow({ where: { businessId: actor.businessId, code: "onboarding" } });
      await tx.opportunity.update({ where: { id: o.id }, data: { status: "WON", closedAt: new Date(), stageId: stage.id, valueCents: input.value, version: { increment: 1 } } });
      await tx.stageHistory.create({ data: { opportunityId: o.id, fromStageId: o.stageId, fromStageName: o.stage.name, toStageId: stage.id, toStageName: stage.name, actorId: actor.userId } });
    } else {
      await tx.contract.update({ where: { id: previous.id }, data: { version: { increment: 1 } } });
      await tx.commercialTask.updateMany({ where: { contractId: previous.id, kind: "RENEWAL", status: "PENDING" }, data: { status: "COMPLETED", completedAt: new Date(), result: "Renovação confirmada.", version: { increment: 1 } } });
    }
    for (const [i, title] of onboarding.entries()) await tx.commercialTask.create({ data: { opportunityId: o.id, contractId: c.id, lifecycleCode: `ONBOARDING_${i}`, title, kind: "ONBOARDING", dueAt: c.startsAt, status: i === 0 ? "COMPLETED" : "PENDING", completedAt: i === 0 ? new Date() : null, result: i === 0 ? "Contratação confirmada pelo profissional." : null } });
    await tx.commercialTask.create({ data: { opportunityId: o.id, contractId: c.id, lifecycleCode: "RENEWAL", title: "Conversar sobre renovação", kind: "RENEWAL", dueAt: new Date(c.endsAt.getTime() - business.renewalDays * 86400000) } });
    await event(tx, actor, o.id, previous ? "contract.renewed" : "sale.confirmed", `${previous ? "Renovação" : "Contratação"} confirmada: ${plan.name}. Pagamentos registrados separadamente.`, c.id);
    return c.id;
  });
}
export async function recordPayment(actor: Actor, input: PaymentInput) {
  if (!input.confirm || input.amount <= 0 || !Number.isSafeInteger(input.amount) || input.receivedAt > new Date()) throw new CommercialError("Recebimento inválido.");
  return db.$transaction(async tx => {
    const c = await contractLock(tx, actor, input.contractId);
    const existing = await tx.payment.findUnique({ where: { requestId: input.requestId } });
    if (existing) { if (existing.contractId !== c.id) throw new CommercialError("Solicitação inválida."); return; }
    const f = finances(c.valueCents, c.payments);
    if (input.kind === "REFUND" && input.amount > f.net) throw new CommercialError("O estorno não pode ultrapassar o valor recebido líquido.");
    if (input.kind === "RECEIPT" && input.amount > f.balance) throw new CommercialError("O recebimento não pode ultrapassar o saldo pendente.");
    await tx.payment.create({ data: { contractId: c.id, requestId: input.requestId, kind: input.kind, amountCents: input.amount, receivedAt: input.receivedAt, method: input.method, notes: input.notes, actorId: actor.userId } });
    await event(tx, actor, c.opportunityId, "payment.recorded", `${input.kind === "REFUND" ? "Estorno" : "Recebimento"} registrado para o contrato ${c.id.slice(0, 8)}.`, c.id);
  });
}
export async function updateLifecycle(actor: Actor, raw: unknown) {
  const d = lifecycleSchema.parse(raw);
  return db.$transaction(async tx => {
    const ref = await tx.commercialTask.findFirst({ where: { id: d.taskId, contract: { client: { businessId: actor.businessId } } } });
    if (!ref?.contractId) throw new CommercialError("Atividade não encontrada.");
    const c = await contractLock(tx, actor, ref.contractId);
    const task = await tx.commercialTask.findUniqueOrThrow({ where: { id: ref.id } });
    if (c.canceledAt || task.version !== d.version || task.lifecycleCode === "ONBOARDING_0") throw new CommercialError("Atividade alterada ou indisponível.");
    if (task.kind === "RENEWAL" && (c.client.contact.doNotContact || c.client.contact.archivedAt || c.renewal)) throw new CommercialError("Contato restrito, arquivado ou contrato já renovado.");
    const due = parseLocalDate(d.dueAt);
    if (d.command === "reschedule" && !due) throw new CommercialError("Informe uma data válida.");
    await tx.commercialTask.update({ where: { id: task.id }, data: { status: d.command === "complete" ? "COMPLETED" : d.command === "cancel" ? "CANCELED" : "PENDING", completedAt: d.command === "complete" ? new Date() : null, canceledAt: d.command === "cancel" ? new Date() : null, result: d.result, notes: d.result, ...(d.command === "reschedule" ? { dueAt: due! } : {}), version: { increment: 1 } } });
    await event(tx, actor, c.opportunityId, "client.activity", `${task.title}: ${d.result}`, c.id);
    if (task.kind === "ONBOARDING") {
      const pending = await tx.commercialTask.count({ where: { opportunityId: c.opportunityId, kind: "ONBOARDING", status: { not: "COMPLETED" }, contract: { canceledAt: null } } });
      const stage = await tx.pipelineStage.findFirstOrThrow({ where: { businessId: actor.businessId, code: pending ? "onboarding" : "retention" } });
      const o = await tx.opportunity.findUniqueOrThrow({ where: { id: c.opportunityId }, include: { stage: true } });
      if (o.stageId !== stage.id) {
        await tx.opportunity.update({ where: { id: o.id }, data: { stageId: stage.id, version: { increment: 1 } } });
        await tx.stageHistory.create({ data: { opportunityId: o.id, fromStageId: o.stageId, fromStageName: o.stage.name, toStageId: stage.id, toStageName: stage.name, actorId: actor.userId } });
      }
    }
  });
}
export async function cancelContract(actor: Actor, id: string, version: number, reason: string) {
  if (reason.trim().length < 2) throw new CommercialError("Informe o motivo do cancelamento.");
  await db.$transaction(async tx => {
    const c = await contractLock(tx, actor, id);
    if (c.version !== version || c.canceledAt) throw new CommercialError("Contrato alterado ou já cancelado.");
    await tx.contract.update({ where: { id }, data: { canceledAt: new Date(), cancelReason: reason, version: { increment: 1 } } });
    await tx.commercialTask.updateMany({ where: { contractId: id, status: "PENDING" }, data: { status: "CANCELED", canceledAt: new Date(), version: { increment: 1 } } });
    await event(tx, actor, c.opportunityId, "contract.canceled", `Contrato cancelado: ${reason}. Recebimentos e estornos permanecem independentes.`, id);
  });
}
export async function recordObjection(actor: Actor, raw: unknown) {
  const d = objectionSchema.parse(raw);
  await db.$transaction(async tx => {
    await lock(tx, actor, d.opportunityId);
    const old = await tx.commercialEvent.findUnique({ where: { requestId: d.requestId } });
    if (old) { if (old.opportunityId !== d.opportunityId) throw new CommercialError("Solicitação inválida."); return; }
    await tx.commercialEvent.create({ data: { ...d, actorId: actor.userId, kind: "objection" } });
    await tx.auditEvent.create({ data: { businessId: actor.businessId, actorId: actor.userId, action: "objection.recorded", entityType: "opportunity", entityId: d.opportunityId } });
  });
}
export async function savePlan(actor: Actor, raw: unknown) {
  const d = planSchema.parse(raw);
  await db.$transaction(async tx => {
    const updated = await tx.plan.updateMany({ where: { id: d.id, businessId: actor.businessId, version: d.version }, data: { name: d.name, priceCents: d.price, durationMonths: d.months, version: { increment: 1 } } });
    if (!updated.count) throw new CommercialError("Plano alterado ou indisponível.");
    await tx.auditEvent.create({ data: { businessId: actor.businessId, actorId: actor.userId, action: "plan.updated", entityType: "plan", entityId: d.id } });
  });
}
export async function saveRenewalDays(actor: Actor, days: number, version: number) {
  if (!Number.isInteger(days) || days < 0 || days > 180) throw new CommercialError("Antecedência deve ficar entre 0 e 180 dias.");
  await db.$transaction(async tx => {
    const changed = await tx.business.updateMany({ where: { id: actor.businessId, version }, data: { renewalDays: days, version: { increment: 1 } } });
    if (!changed.count) throw new CommercialError("Configurações alteradas. Atualize a página.");
    // Existing reminders retain deliberate reschedules; new contracts use the new default.
    await tx.auditEvent.create({ data: { businessId: actor.businessId, actorId: actor.userId, action: "renewal.settings", entityType: "business", entityId: actor.businessId, metadata: { days } } });
  });
}

export async function restrictClientContact(actor: Actor, clientId: string, reason: string) {
  if (reason.trim().length < 2 || reason.length > 2000) throw new CommercialError("Informe o motivo da restrição.");
  await db.$transaction(async tx => {
    const client = await tx.client.findFirst({ where: { id: clientId, businessId: actor.businessId } });
    if (!client) throw new CommercialError("Cliente não encontrada.");
    const opportunities = await tx.opportunity.findMany({ where: { contactId: client.contactId, businessId: actor.businessId }, orderBy: { id: "asc" } });
    for (const ref of opportunities) {
      const o = await lock(tx, actor, ref.id);
      await stopCadences(tx, o.id, reason);
      if (o.status === "OPEN") await tx.opportunity.update({ where: { id: o.id }, data: { status: "LOST", lossReason: reason, closedAt: new Date(), version: { increment: 1 } } });
      await tx.commercialTask.updateMany({ where: { opportunityId: o.id, status: "PENDING", OR: [{ contractId: null }, { kind: "RENEWAL" }] }, data: { status: "CANCELED", canceledAt: new Date(), result: reason, version: { increment: 1 } } });
      await event(tx, actor, o.id, "contact.restricted", `Contato comercial bloqueado: ${reason}`, clientId);
    }
    await tx.contact.update({ where: { id: client.contactId }, data: { doNotContact: true } });
  });
}
