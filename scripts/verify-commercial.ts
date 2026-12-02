import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const config = JSON.parse(readFileSync(".local/e2e.json", "utf8"));
const url = new URL(config.databaseUrl);
assert.equal(url.hostname, "127.0.0.1");
assert.equal(url.pathname, "/crm_e2e");
process.env.DATABASE_URL = config.databaseUrl;
const { db } = await import("../src/server/db/client");
const { saveLead, changeStage, addEvent, changeStatus } = await import("../src/modules/contacts/service");
const { leadSchema, localInput, eventSchema } = await import("../src/modules/contacts/validation");
try {
  const membership = await db.businessMember.findFirstOrThrow();
  const actor = { businessId: membership.businessId, userId: membership.userId };
  const channels = await db.acquisitionChannel.findMany({ where: { businessId: actor.businessId } });
  const stages = await db.pipelineStage.findMany({ where: { businessId: actor.businessId }, orderBy: { position: "asc" } });
  const plan = await db.plan.findFirstOrThrow({ where: { businessId: actor.businessId } });
  const input = leadSchema.parse({ id: randomUUID(), name: "Teste de integridade", phone: "85988887777", channelId: channels[0].id, stageId: stages[0].id, priority: "WARM", enteredAt: localInput(new Date(), true), nextAction: "Validar contato", nextAt: localInput(new Date(Date.now() + 86400000)), planId: plan.id, presentedAt: localInput(new Date(Date.now() - 60000)), value: "275,10" });
  const contactId = await saveLead(actor, input);
  assert.equal(await saveLead(actor, input), contactId);
  assert.equal(await db.contact.count({ where: { id: contactId } }), 1);
  let opportunity = await db.opportunity.findFirstOrThrow({ where: { contactId } });
  await assert.rejects(changeStage({ ...actor, businessId: randomUUID() }, opportunity.id, stages[1].id, opportunity.version), /não encontrada/);
  await assert.rejects(changeStage(actor, opportunity.id, stages[6].id, opportunity.version), /venda confirmada/);
  const foreign = await db.business.create({ data: { name: "Negócio isolado de teste", professionalName: "Teste", channels: { create: { code: "test", name: "Canal de outro negócio" } } }, include: { channels: true } });
  await assert.rejects(saveLead(actor, { ...input, id: randomUUID(), channelId: foreign.channels[0].id }), /origem válida/);
  assert.equal(await db.contact.count({ where: { businessId: foreign.id } }), 0);
  const concurrent = await Promise.allSettled([
    changeStage(actor, opportunity.id, stages[1].id, opportunity.version),
    changeStage(actor, opportunity.id, stages[2].id, opportunity.version),
  ]);
  assert.equal(concurrent.filter(r => r.status === "fulfilled").length, 1);
  assert.equal(concurrent.filter(r => r.status === "rejected").length, 1);
  assert.equal(await db.stageHistory.count({ where: { opportunityId: opportunity.id } }), 2);
  await assert.rejects(saveLead(actor, { ...input, id: randomUUID() }), /cadastros com esse telefone/);
  await saveLead(actor, { ...input, id: randomUUID(), acknowledgeDuplicates: true });
  const note = eventSchema.parse({ opportunityId: opportunity.id, requestId: randomUUID(), kind: "note", description: "Observação idempotente", channel: "Outro", direction: "outbound", occurredAt: localInput(new Date(Date.now() - 60000)) });
  await addEvent(actor, note); await addEvent(actor, note);
  assert.equal(await db.commercialEvent.count({ where: { requestId: note.requestId } }), 1);
  await db.plan.update({ where: { id: plan.id }, data: { priceCents: plan.priceCents + 10000 } });
  assert.equal((await db.offer.findFirstOrThrow({ where: { opportunityId: opportunity.id } })).valueCents, 27510);
  await db.plan.update({ where: { id: plan.id }, data: { priceCents: plan.priceCents } });
  opportunity = await db.opportunity.findUniqueOrThrow({ where: { id: opportunity.id } });
  await changeStatus(actor, opportunity.id, opportunity.version, "lose", "Recusa definitiva", "", null, true);
  assert.equal(await db.commercialTask.count({ where: { opportunityId: opportunity.id, status: "PENDING" } }), 0);
  opportunity = await db.opportunity.findUniqueOrThrow({ where: { id: opportunity.id } });
  await assert.rejects(changeStatus(actor, opportunity.id, opportunity.version, "reopen", "", "Retomar", new Date(), false), /não ser contatado/);
  console.log("Integração aprovada: isolamento de negócio, referências, idempotência, duplicados, concorrência, venda obrigatória, valores históricos e restrição de contato.");
} finally { await db.$disconnect(); }
