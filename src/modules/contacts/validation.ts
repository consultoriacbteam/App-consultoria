import { z } from "zod";

export const priorityLabels = { HOT: "Quente", WARM: "Morno", COLD: "Frio" } as const;
export const statusLabels = { OPEN: "Em aberto", LOST: "Perdida", ARCHIVED: "Arquivada", WON: "Ganha" } as const;

export function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return null;
  return digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;
}

export function moneyToCents(value: string) {
  const clean = value.trim().replace(/\s|R\$/g, "");
  if (!clean) return 0;
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(clean) && !/^\d+\.\d{1,2}$/.test(clean)) return NaN;
  const normalized = clean.includes(",") ? clean.replace(/\./g, "").replace(",", ".") : /^\d{1,3}(?:\.\d{3})+$/.test(clean) ? clean.replace(/\./g, "") : clean;
  const [whole, fraction = ""] = normalized.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

export function parseLocalDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2})?$/.test(value)) return null;
  const [date, time = "00:00"] = value.split("T");
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (year < 2000 || year > 2100 || check.toISOString().slice(0, 10) !== date || hour > 23 || minute > 59) return null;
  return new Date(`${date}T${time}:00-03:00`);
}

export function localInput(date: Date | string = new Date(), dateOnly = false) {
  const shifted = new Date(new Date(date).getTime() - 3 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, dateOnly ? 10 : 16);
}

const text = (max = 2000) => z.string().trim().max(max).optional().default("");
const dateTime = z.string().refine(v => Boolean(parseLocalDate(v)), "Informe uma data e hora válidas.").transform(v => parseLocalDate(v)!);

export const leadSchema = z.object({
  id: z.uuid(), opportunityId: z.string().optional().default(""),
  version: z.coerce.number().int().nonnegative().default(0),
  name: z.string().trim().min(2, "Informe o nome completo.").max(120),
  phone: text(30).refine(v => !v || /^\+?[\d\s().-]+$/.test(v) && (normalizePhone(v)?.length ?? 0) >= 10 && (normalizePhone(v)?.length ?? 0) <= 15, "Informe um telefone válido, com DDD."),
  email: text(254).transform(v => v.toLowerCase()).refine(v => !v || z.email().safeParse(v).success, "Informe um e-mail válido."),
  instagram: text(100).transform(v => v.replace(/^@/, "")),
  enteredAt: dateTime, channelId: z.uuid(), referrer: text(120), objectiveId: text(40),
  objectiveDetail: text(), difficulty: text(), trainingSituation: text(), interest: text(), purchaseTiming: text(),
  priority: z.enum(["HOT", "WARM", "COLD"]), stageId: z.uuid(),
  value: text(30).refine(v => Number.isSafeInteger(moneyToCents(v)) && moneyToCents(v) >= 0 && moneyToCents(v) <= 2147483647, "Informe um valor válido em reais."),
  observations: text(4000), objections: text(), planId: text(40), presentedAt: text(30),
  nextAction: z.string().trim().min(2, "Defina a próxima ação.").max(240), nextAt: dateTime,
  acknowledgeDuplicates: z.string().optional().transform(v => v === "on"),
  includeDay14: z.string().optional().transform(v => v === "on"),
}).superRefine((data, ctx) => {
  if (Boolean(data.planId) !== Boolean(data.presentedAt) || data.presentedAt && !parseLocalDate(data.presentedAt)) ctx.addIssue({ code: "custom", path: ["presentedAt"], message: "Para registrar uma apresentação, informe o plano e a data válidos." });
  if (data.enteredAt > new Date()) ctx.addIssue({ code: "custom", path: ["enteredAt"], message: "A entrada não pode estar no futuro." });
  if (data.presentedAt && parseLocalDate(data.presentedAt)! > new Date()) ctx.addIssue({ code: "custom", path: ["presentedAt"], message: "A apresentação não pode estar no futuro." });
});

export const eventSchema = z.object({
  opportunityId: z.uuid(), requestId: z.uuid(),
  kind: z.enum(["interaction", "note"]),
  description: z.string().trim().min(2, "Descreva a interação ou observação.").max(4000),
  channel: z.enum(["WhatsApp", "Instagram", "E-mail", "Ligação", "Outro"]),
  direction: z.enum(["outbound", "inbound"]),
  awaitingReply: z.string().optional().transform(v => v === "on"),
  occurredAt: dateTime.refine(v => v <= new Date(), "O contato não pode estar no futuro."),
});

export type LeadInput = z.output<typeof leadSchema>;
export type EventInput = z.output<typeof eventSchema>;
export type ActionState = { error: string; success?: string; duplicates?: { id: string; name: string }[] };
