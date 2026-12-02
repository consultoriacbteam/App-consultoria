import { randomUUID } from "node:crypto";
import { db } from "@/server/db/client";
import type { Prisma } from "@/generated/prisma/client";
import { type LeadInput, type EventInput, normalizePhone, moneyToCents, parseLocalDate } from "./validation";
import { generateCadence, reconcileCadence, stopCadences } from "@/modules/productivity/cadence";

type Actor = { businessId: string; userId: string };
type Tx = Prisma.TransactionClient;
export class CommercialError extends Error {
  constructor(message: string, public duplicates?: { id: string; name: string }[]) { super(message); }
}

async function event(tx: Tx, opportunityId: string, actor: Actor, kind: string, description: string) {
  await tx.commercialEvent.create({ data: { opportunityId, actorId: actor.userId, requestId: randomUUID(), kind, description } });
}
async function audit(tx: Tx, actor: Actor, id: string, action: string) {
  await tx.auditEvent.create({ data: { businessId: actor.businessId, actorId: actor.userId, entityType: "opportunity", entityId: id, action } });
}
async function owned(tx: Tx, actor: Actor, id: string) {
  const opportunity = await tx.opportunity.findFirst({ where: { id, businessId: actor.businessId }, include: { contact: true, stage: true, tasks: { where: { status: "PENDING" }, orderBy: { dueAt: "asc" } }, offers: { orderBy: { createdAt: "desc" }, take: 1 } } });
  if (!opportunity) throw new CommercialError("Oportunidade não encontrada.");
  return opportunity;
}
async function claim(tx: Tx, actor: Actor, id: string, version: number) {
  const changed = await tx.opportunity.updateMany({ where: { id, businessId: actor.businessId, version }, data: { version: { increment: 1 } } });
  if (!changed.count) throw new CommercialError("Este lead mudou em outra aba. Atualize a página antes de continuar.");
}
async function stageAllowed(tx: Tx, actor: Actor, id: string) {
  const stage = await tx.pipelineStage.findFirst({ where: { id, businessId: actor.businessId, active: true } });
  if (!stage) throw new CommercialError("Selecione uma etapa válida.");
  if (["onboarding", "retention"].includes(stage.code)) throw new CommercialError("Esta etapa exige uma venda confirmada. Confirme a contratação pelo módulo de vendas.");
  return stage;
}
async function move(tx: Tx, actor: Actor, opportunity: Awaited<ReturnType<typeof owned>>, stage: { id: string; name: string }) {
  if (opportunity.stageId === stage.id) return;
  await tx.opportunity.update({ where: { id: opportunity.id }, data: { stageId: stage.id } });
  await tx.stageHistory.create({ data: { opportunityId: opportunity.id, fromStageId: opportunity.stageId, toStageId: stage.id, fromStageName: opportunity.stage.name, toStageName: stage.name, actorId: actor.userId } });
  await event(tx, opportunity.id, actor, "stage.changed", `Etapa alterada: ${opportunity.stage.name} → ${stage.name}.`);
}

export async function saveLead(actor: Actor, data: LeadInput) {
  return db.$transaction(async tx => {
    // Serializes duplicate detection and repeated submissions within this business.
    await tx.$queryRaw`SELECT id FROM "Business" WHERE id = ${actor.businessId} FOR NO KEY UPDATE`;
    const current = data.opportunityId ? await owned(tx, actor, data.opportunityId) : null;
    if (current && (current.contactId !== data.id || current.status !== "OPEN" || current.contact.archivedAt)) throw new CommercialError("Reabra ou restaure a oportunidade antes de editar seus dados.");
    if (!current) {
      const previous = await tx.contact.findFirst({ where: { id: data.id, businessId: actor.businessId } });
      if (previous) return previous.id;
    }
    const stage = await stageAllowed(tx, actor, data.stageId);
    const channel = await tx.acquisitionChannel.findFirst({ where: { id: data.channelId, businessId: actor.businessId, active: true } });
    if (!channel) throw new CommercialError("Selecione uma origem válida.");
    if (data.objectiveId && !await tx.catalogOption.findFirst({ where: { id: data.objectiveId, businessId: actor.businessId, kind: "objective", active: true } })) throw new CommercialError("Selecione um objetivo válido.");
    const plan = data.planId ? await tx.plan.findFirst({ where: { id: data.planId, businessId: actor.businessId, active: true } }) : null;
    if (data.planId && !plan) throw new CommercialError("Selecione um plano válido.");
    const phoneNormalized = normalizePhone(data.phone);
    const match: Prisma.ContactWhereInput[] = [];
    if (phoneNormalized) match.push({ phoneNormalized });
    if (data.email) match.push({ email: data.email });
    const duplicates = match.length ? await tx.contact.findMany({ where: { businessId: actor.businessId, id: { not: data.id }, OR: match }, select: { id: true, name: true }, take: 10 }) : [];
    if (duplicates.length && !data.acknowledgeDuplicates) throw new CommercialError("Já existem cadastros com esse telefone ou e-mail. Confira antes de continuar.", duplicates);
    const contactData = {
      name: data.name, phone: data.phone || null, phoneNormalized, email: data.email || null,
      instagram: data.instagram || null, enteredAt: data.enteredAt, channelId: channel.id,
      referrer: channel.code === "referral" ? data.referrer || null : null,
      objectiveId: data.objectiveId || null, objectiveDetail: data.objectiveDetail || null,
      difficulty: data.difficulty || null, trainingSituation: data.trainingSituation || null,
      interest: data.interest || null, purchaseTiming: data.purchaseTiming || null,
    };
    let opportunityId: string;
    if (current) {
      await claim(tx, actor, current.id, data.version);
      await tx.contact.update({ where: { id: data.id }, data: contactData });
      await tx.opportunity.update({ where: { id: current.id }, data: { priority: data.priority, valueCents: moneyToCents(data.value), observations: data.observations || null, objections: data.objections || null } });
      await move(tx, actor, current, stage);
      const next = current.tasks[0];
      if (!next || next.title !== data.nextAction || next.dueAt.getTime() !== data.nextAt.getTime()) {
        if (next) {
          await tx.commercialTask.update({ where: { id: next.id }, data: { title: data.nextAction, dueAt: data.nextAt, version: { increment: 1 } } });
        } else await tx.commercialTask.create({ data: { opportunityId: current.id, title: data.nextAction, dueAt: data.nextAt } });
        await event(tx, current.id, actor, "task.changed", `Próxima ação definida: ${data.nextAction}.`);
      }
      opportunityId = current.id;
      await event(tx, current.id, actor, "lead.updated", "Dados comerciais atualizados.");
    } else {
      await tx.contact.create({ data: { id: data.id, businessId: actor.businessId, ...contactData } });
      const opportunity = await tx.opportunity.create({ data: {
        businessId: actor.businessId, contactId: data.id, stageId: stage.id, ownerId: actor.userId,
        priority: data.priority, valueCents: moneyToCents(data.value), observations: data.observations || null, objections: data.objections || null,
        tasks: { create: { title: data.nextAction, dueAt: data.nextAt } },
      } });
      opportunityId = opportunity.id;
      await tx.stageHistory.create({ data: { opportunityId, toStageId: stage.id, toStageName: stage.name, actorId: actor.userId } });
      await event(tx, opportunityId, actor, "lead.created", `Lead cadastrado na etapa ${stage.name}.`);
    }
    if (plan && data.presentedAt) {
      const latest = current?.offers[0];
      const presentedAt = parseLocalDate(data.presentedAt)!;
      const valueCents = moneyToCents(data.value);
      if (!latest || latest.planId !== plan.id || latest.valueCents !== valueCents || latest.presentedAt.getTime() !== presentedAt.getTime()) {
        const offer = await tx.offer.create({ data: { opportunityId, planId: plan.id, planName: plan.name, valueCents, presentedAt } });
        await generateCadence(tx, actor, offer, data.includeDay14);
        await event(tx, opportunityId, actor, "offer.presented", `Apresentação registrada: ${plan.name}.`);
      }
    }
    await audit(tx, actor, opportunityId, current ? "lead.updated" : "lead.created");
    return data.id;
  });
}

export async function changeStage(actor: Actor, id: string, stageId: string, version: number) {
  return db.$transaction(async tx => {
    const opportunity = await owned(tx, actor, id);
    if (opportunity.status !== "OPEN" || opportunity.contact.archivedAt) throw new CommercialError("Somente oportunidades abertas podem ser movimentadas.");
    if (!opportunity.tasks.length) throw new CommercialError("Defina uma próxima ação antes de movimentar este lead.");
    const stage = await stageAllowed(tx, actor, stageId);
    if (opportunity.stageId === stage.id) return;
    await claim(tx, actor, id, version);
    await move(tx, actor, opportunity, stage);
    await audit(tx, actor, id, "opportunity.stage_changed");
  });
}

export async function addEvent(actor: Actor, data: EventInput) {
  return db.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM "Opportunity" WHERE id=${data.opportunityId} AND "businessId"=${actor.businessId} FOR NO KEY UPDATE`;
    const opportunity = await owned(tx, actor, data.opportunityId);
    if (opportunity.contact.archivedAt) throw new CommercialError("Restaure o lead antes de registrar uma interação.");
    if (opportunity.contact.doNotContact && data.kind === "interaction" && data.direction === "outbound") throw new CommercialError("Este contato pediu para não receber mensagens. Registre apenas respostas recebidas ou observações.");
    const existing = await tx.commercialEvent.findUnique({ where: { requestId: data.requestId } });
    if (existing) {
      if (existing.opportunityId !== opportunity.id) throw new CommercialError("Solicitação inválida.");
      return;
    }
    await tx.commercialEvent.create({ data: { ...data, actorId: actor.userId, channel: data.kind === "interaction" ? data.channel : null, direction: data.kind === "interaction" ? data.direction : null, awaitingReply: data.kind === "interaction" && data.direction === "outbound" && data.awaitingReply } });
    await audit(tx, actor, opportunity.id, `lead.${data.kind}_added`);
  });
}

export async function changeStatus(actor: Actor, id: string, version: number, action: "lose" | "archive" | "reopen", reason: string, nextAction: string, nextAt: Date | null, doNotContact: boolean) {
  return db.$transaction(async tx => {
    const opportunity = await owned(tx, actor, id);
    if (opportunity.status === "WON") throw new CommercialError("Gerencie cancelamento e renovação pelo contrato da cliente.");
    await claim(tx, actor, id, version);
    if (action === "reopen") {
      if (opportunity.status === "OPEN") throw new CommercialError("Esta oportunidade não pode ser reaberta.");
      if (opportunity.contact.doNotContact) throw new CommercialError("Este contato pediu para não ser contatado. A restrição impede a reabertura comercial.");
      if (!nextAt || nextAction.trim().length < 2) throw new CommercialError("Informe a próxima ação e seu prazo para reabrir.");
      await tx.contact.update({ where: { id: opportunity.contactId }, data: { archivedAt: null } });
      await tx.opportunity.update({ where: { id }, data: { status: "OPEN", closedAt: null, lossReason: null } });
      await tx.commercialTask.create({ data: { opportunityId: id, title: nextAction.trim(), dueAt: nextAt } });
      await event(tx, id, actor, "lead.reopened", "Oportunidade reaberta com nova próxima ação.");
    } else {
      if (action === "lose" && (reason.trim().length < 2 || opportunity.status !== "OPEN")) throw new CommercialError("Informe o motivo da perda de uma oportunidade aberta.");
      if (action === "archive" && opportunity.contact.archivedAt) throw new CommercialError("Este lead já está arquivado.");
      await tx.opportunity.update({ where: { id }, data: { status: action === "lose" ? "LOST" : "ARCHIVED", closedAt: new Date(), ...(action === "lose" ? { lossReason: reason.trim() } : {}) } });
      await stopCadences(tx, id, action === "lose" ? reason.trim() : "Lead arquivado.");
      await tx.commercialTask.updateMany({ where: { opportunityId: id, status: "PENDING" }, data: { status: "CANCELED", canceledAt: new Date() } });
      await tx.contact.update({ where: { id: opportunity.contactId }, data: { ...(action === "archive" ? { archivedAt: new Date() } : {}), ...(doNotContact ? { doNotContact: true } : {}) } });
      await event(tx, id, actor, action === "lose" ? "opportunity.lost" : "lead.archived", action === "lose" ? `Oportunidade perdida: ${reason.trim()}.${doNotContact ? " Contato comercial não autorizado." : ""}` : "Lead arquivado. Tarefas pendentes canceladas; histórico preservado.");
    }
    await audit(tx, actor, id, `opportunity.${action}`);
  });
}

export async function completeNextAction(actor: Actor, id: string, version: number, description: string, nextAction: string, nextAt: Date) {
  return db.$transaction(async tx => {
    const opportunity = await owned(tx, actor, id);
    if (opportunity.status !== "OPEN" || !opportunity.tasks.length) throw new CommercialError("Não há próxima ação pendente nesta oportunidade aberta.");
    await claim(tx, actor, id, version);
    const task = opportunity.tasks[0];
    await tx.commercialTask.update({ where: { id: task.id }, data: { status: "COMPLETED", completedAt: new Date(), result: description, version: { increment: 1 } } });
    await tx.commercialTask.create({ data: { opportunityId: id, title: nextAction, dueAt: nextAt } });
    await tx.commercialEvent.create({ data: { opportunityId: id, actorId: actor.userId, requestId: randomUUID(), kind: "interaction", channel: "Outro", direction: "outbound", description: `Resultado da atividade ${task.title}: ${description}` } });
    await reconcileCadence(tx, task.cadenceId);
    await event(tx, id, actor, "task.completed", `Ação concluída: ${task.title}. Resultado: ${description}. Próxima ação: ${nextAction}.`);
    await audit(tx, actor, id, "task.completed");
  });
}
