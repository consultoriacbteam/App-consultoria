import { db } from "@/server/db/client";
import type { Prisma } from "@/generated/prisma/client";
import { normalizePhone, parseLocalDate } from "./validation";

export const commercialInclude = {
  contact: { include: { channel: true, objective: true } }, stage: true,
  tasks: { where: { status: "PENDING" as const, contractId: null }, orderBy: { dueAt: "asc" as const } },
  events: { where: { kind: "interaction" }, orderBy: { occurredAt: "desc" as const }, take: 1 },
  offers: { orderBy: { createdAt: "desc" as const }, take: 1 },
} satisfies Prisma.OpportunityInclude;

export function getCatalogs(businessId: string) {
  return Promise.all([
    db.acquisitionChannel.findMany({ where: { businessId, active: true }, orderBy: { name: "asc" } }),
    db.pipelineStage.findMany({ where: { businessId, active: true }, orderBy: { position: "asc" } }),
    db.catalogOption.findMany({ where: { businessId, kind: "objective", active: true }, orderBy: { position: "asc" } }),
    db.plan.findMany({ where: { businessId, active: true }, orderBy: { durationMonths: "asc" } }),
  ]).then(([channels, stages, objectives, plans]) => ({ channels, stages, objectives, plans }));
}

export type Catalogs = Awaited<ReturnType<typeof getCatalogs>>;
export type Filters = Record<string, string | string[] | undefined>;
export function buildFilter(businessId: string, input: Filters) {
  const value = (key: string) => typeof input[key] === "string" ? input[key] as string : "";
  const q = value("q").trim().slice(0, 120);
  const status = value("status") || "OPEN";
  const priority = value("priority");
  const from = value("from"), to = value("to");
  let error = "";
  const where: Prisma.OpportunityWhereInput = { businessId };
  if (["OPEN", "LOST", "ARCHIVED", "WON"].includes(status)) where.status = status as "OPEN" | "LOST" | "ARCHIVED" | "WON";
  else if (status !== "ALL") error = "Status inválido.";
  if (priority && !["HOT", "WARM", "COLD"].includes(priority)) error = "Prioridade inválida.";
  else if (priority) where.priority = priority as "HOT" | "WARM" | "COLD";
  if (value("stage")) where.stageId = value("stage");
  const contact: Prisma.ContactWhereInput = {};
  if (status !== "ARCHIVED") contact.archivedAt = null;
  if (value("channel")) contact.channelId = value("channel");
  if (q) {
    contact.OR = [{ name: { contains: q, mode: "insensitive" } }];
    const digits = q.replace(/\D/g, "");
    if (digits) contact.OR.push({ phoneNormalized: { contains: digits } });
    if (digits.length >= 10) contact.OR.push({ phoneNormalized: normalizePhone(q) });
  }
  if (from || to) {
    const start = from ? parseLocalDate(from) : null, end = to ? parseLocalDate(to) : null;
    if (from && !start || to && !end || start && end && start > end) error = "Confira o período: a data inicial deve ser anterior ou igual à final.";
    else contact.enteredAt = { ...(start ? { gte: start } : {}), ...(end ? { lt: new Date(end.getTime() + 86400000) } : {}) };
  }
  where.contact = contact;
  if (error) where.id = "invalid-filter";
  const page = Math.max(1, Math.min(10000, Number.parseInt(value("page"), 10) || 1));
  return { where, error, page, q, status };
}

export function getLead(businessId: string, contactId: string) {
  return db.opportunity.findFirst({
    where: { businessId, contactId }, orderBy: { createdAt: "desc" },
    include: { ...commercialInclude, events: { orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }] }, offers: { orderBy: { createdAt: "desc" } } },
  });
}
