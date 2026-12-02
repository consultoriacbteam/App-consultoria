import { randomUUID } from "node:crypto";
import { db } from "@/server/db/client";
import type { Prisma } from "@/generated/prisma/client";
import { CommercialError } from "@/modules/contacts/service";
import { parseLocalDate } from "@/modules/contacts/validation";
import { generateCadence, reconcileCadence, stopCadences } from "./cadence";
import type { TaskInput, TaskCommand } from "./validation";
type Actor = { businessId: string; userId: string };
type Tx = Prisma.TransactionClient;

async function lockOpportunity(tx: Tx, actor: Actor, id: string) {
  await tx.$queryRaw`SELECT id FROM "Opportunity" WHERE id=${id} AND "businessId"=${actor.businessId} FOR NO KEY UPDATE`;
  const opportunity = await tx.opportunity.findFirst({ where: { id, businessId: actor.businessId }, include: { contact: true } });
  if (!opportunity || opportunity.status !== "OPEN" || opportunity.contact.archivedAt || opportunity.contact.doNotContact) throw new CommercialError("A oportunidade está encerrada, indisponível ou com restrição de contato.");
  return opportunity;
}
async function record(tx: Tx, actor: Actor, id: string, kind: string, description: string) {
  await tx.commercialEvent.create({ data: { opportunityId: id, actorId: actor.userId, requestId: randomUUID(), kind, description } });
  await tx.auditEvent.create({ data: { businessId: actor.businessId, actorId: actor.userId, action: kind, entityType: "opportunity", entityId: id } });
  await tx.opportunity.update({ where: { id }, data: { version: { increment: 1 } } });
}
export async function saveTask(actor: Actor, data: TaskInput) {
  return db.$transaction(async tx => {
    await lockOpportunity(tx, actor, data.opportunityId);
    if (data.templateId && !await tx.messageTemplate.findFirst({ where: { id: data.templateId, businessId: actor.businessId, archivedAt: null } })) throw new CommercialError("Modelo de mensagem indisponível.");
    if (!data.taskId) {
      const existing = await tx.commercialTask.findUnique({ where: { requestId: data.requestId } });
      if (existing) { if (existing.opportunityId !== data.opportunityId) throw new CommercialError("Solicitação inválida."); return; }
      await tx.commercialTask.create({ data: { opportunityId: data.opportunityId, requestId: data.requestId, title: data.title, kind: data.kind, dueAt: data.dueAt, templateId: data.templateId || null } });
      await record(tx, actor, data.opportunityId, "task.created", `Atividade criada: ${data.title}.`);
      return;
    }
    const task = await tx.commercialTask.findFirst({ where: { id: data.taskId, opportunityId: data.opportunityId, status: "PENDING" } });
    if (!task || task.version !== data.version) throw new CommercialError("A tarefa mudou. Atualize a página antes de editar.");
    await tx.commercialTask.update({ where: { id: task.id }, data: { title: data.title, dueAt: data.dueAt, kind: task.cadenceId ? "FOLLOW_UP" : data.kind, templateId: data.templateId || null, version: { increment: 1 } } });
    const formatted = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Fortaleza", dateStyle: "short", timeStyle: "short" });
    await record(tx, actor, data.opportunityId, "task.updated", `Atividade atualizada: ${data.title}. Prazo: ${formatted.format(task.dueAt)} → ${formatted.format(data.dueAt)}.`);
  });
}
export async function finishTask(actor: Actor, data: TaskCommand) {
  return db.$transaction(async tx => {
    const reference = await tx.commercialTask.findFirst({ where: { id: data.taskId, opportunity: { businessId: actor.businessId } } });
    if (!reference) throw new CommercialError("Tarefa não encontrada.");
    await lockOpportunity(tx, actor, reference.opportunityId);
    const task = await tx.commercialTask.findUniqueOrThrow({ where: { id: data.taskId } });
    if (task.status !== "PENDING" || task.version !== data.version) throw new CommercialError("Esta tarefa já foi alterada ou encerrada. Atualize a página.");
    const other = await tx.commercialTask.findMany({ where: { opportunityId: task.opportunityId, status: "PENDING", id: { not: task.id } } });
    if (data.nextTaskId && !other.some(t => t.id === data.nextTaskId)) throw new CommercialError("Selecione uma próxima ação pendente desta oportunidade.");
    const newDate = parseLocalDate(data.nextAt);
    const newAction = data.nextAction.trim();
    if (!data.nextTaskId && (data.command === "complete" || !other.length) && (!newDate || newAction.length < 2)) throw new CommercialError("Defina a próxima ação com prazo ou selecione uma tarefa já programada.");
    if (!data.nextTaskId && (newAction || data.nextAt)) {
      if (!newDate || newAction.length < 2) throw new CommercialError("Preencha a descrição e o prazo da próxima ação.");
      await tx.commercialTask.create({ data: { opportunityId: task.opportunityId, title: newAction, dueAt: newDate } });
    }
    await tx.commercialTask.update({ where: { id: task.id }, data: { status: data.command === "complete" ? "COMPLETED" : "CANCELED", result: data.result, ...(data.command === "complete" ? { completedAt: new Date() } : { canceledAt: new Date() }), version: { increment: 1 } } });
    if (data.command === "complete") {
      await tx.commercialEvent.create({ data: { opportunityId: task.opportunityId, actorId: actor.userId, requestId: randomUUID(), kind: "interaction", channel: data.channel, direction: "outbound", awaitingReply: !data.response && data.awaitingReply, description: `Atividade concluída: ${task.title}. Resultado: ${data.result}` } });
      if (data.response) await tx.commercialEvent.create({ data: { opportunityId: task.opportunityId, actorId: actor.userId, requestId: randomUUID(), kind: "interaction", channel: data.channel, direction: "inbound", description: `Resposta recebida: ${data.response}` } });
    }
    await reconcileCadence(tx, task.cadenceId);
    await record(tx, actor, task.opportunityId, data.command === "complete" ? "task.completed" : "task.canceled", `${data.command === "complete" ? "Concluída" : "Cancelada"}: ${task.title}. ${data.result}`);
  });
}
export async function startExistingCadence(actor: Actor, offerId: string, includeDay14: boolean) {
  return db.$transaction(async tx => {
    const offer = await tx.offer.findFirst({ where: { id: offerId, opportunity: { businessId: actor.businessId } } });
    if (!offer) throw new CommercialError("Oferta não encontrada.");
    await lockOpportunity(tx, actor, offer.opportunityId);
    const latest = await tx.offer.findFirst({ where: { opportunityId: offer.opportunityId }, orderBy: { createdAt: "desc" } });
    if (latest?.id !== offer.id) throw new CommercialError("A cadência deve usar a apresentação mais recente.");
    const existing = await tx.cadence.findUnique({ where: { offerId } });
    if (existing) throw new CommercialError("Esta apresentação já possui cadência. Consulte suas etapas; não serão criadas duplicatas.");
    await generateCadence(tx, actor, offer, includeDay14);
    await record(tx, actor, offer.opportunityId, "cadence.confirmed", "Lembretes da oferta anterior habilitados manualmente.");
  });
}
export async function cancelCadence(actor: Actor, id: string, mode: "pause" | "refusal" | "restriction", reason: string, nextAction: string, nextAt: Date | null) {
  return db.$transaction(async tx => {
    const run = await tx.cadence.findFirst({ where: { id, opportunity: { businessId: actor.businessId } } });
    if (!run) throw new CommercialError("Cadência não encontrada.");
    const opportunity = await lockOpportunity(tx, actor, run.opportunityId);
    const current = await tx.cadence.findUniqueOrThrow({ where: { id } });
    if (current.status !== "ACTIVE") throw new CommercialError("Esta cadência já foi encerrada.");
    await stopCadences(tx, opportunity.id, reason);
    if (mode !== "pause") {
      await tx.opportunity.update({ where: { id: opportunity.id }, data: { status: "LOST", lossReason: reason, closedAt: new Date() } });
      await tx.commercialTask.updateMany({ where: { opportunityId: opportunity.id, status: "PENDING" }, data: { status: "CANCELED", canceledAt: new Date(), version: { increment: 1 } } });
      if (mode === "restriction") await tx.contact.update({ where: { id: opportunity.contactId }, data: { doNotContact: true } });
    } else if (!await tx.commercialTask.count({ where: { opportunityId: opportunity.id, status: "PENDING" } })) {
      if (!nextAt || nextAction.trim().length < 2) throw new CommercialError("Defina outra próxima ação para manter a oportunidade aberta.");
      await tx.commercialTask.create({ data: { opportunityId: opportunity.id, title: nextAction, dueAt: nextAt } });
    }
    await record(tx, actor, opportunity.id, "cadence.canceled", `Cadência interrompida: ${reason}${mode === "restriction" ? ". A pessoa solicitou não receber contato." : ""}`);
  });
}
