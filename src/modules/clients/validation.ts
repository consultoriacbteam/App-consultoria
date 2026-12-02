import { z } from "zod";
import { moneyToCents, parseLocalDate } from "@/modules/contacts/validation";
import { methods, objections } from "./rules";
const text = (max = 2000) => z.string().trim().max(max).optional().default("");
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => Boolean(parseLocalDate(v)), "Data inválida.").transform(v => parseLocalDate(v)!);
const money = z.string().refine(v => Number.isSafeInteger(moneyToCents(v)) && moneyToCents(v) >= 0 && moneyToCents(v) <= 2147483647, "Valor inválido.").transform(moneyToCents);
export const saleSchema = z.object({ requestId: z.uuid(), opportunityId: z.uuid(), version: z.coerce.number().int().positive(), previousId: text(40), planId: z.uuid(), value: money, contractedAt: date, startsAt: date, endsAt: date, method: z.string().refine(v => methods.includes(v)), notes: text(4000), confirm: z.literal("on") }).superRefine((v, ctx) => {
  if (v.endsAt < v.startsAt) ctx.addIssue({ code: "custom", message: "Encerramento deve ser igual ou posterior ao início.", path: ["endsAt"] });
  if (v.contractedAt > new Date()) ctx.addIssue({ code: "custom", message: "Contratação não pode estar no futuro.", path: ["contractedAt"] });
});
export const paymentSchema = z.object({ requestId: z.uuid(), contractId: z.uuid(), kind: z.enum(["RECEIPT", "REFUND"]), amount: money.refine(v => v > 0, "Informe um valor positivo."), receivedAt: date.refine(v => v <= new Date(), "Recebimento não pode estar no futuro."), method: z.string().refine(v => methods.includes(v)), notes: text(4000), confirm: z.literal("on") });
export const lifecycleSchema = z.object({ taskId: z.uuid(), version: z.coerce.number().int().positive(), command: z.enum(["complete", "reopen", "reschedule", "cancel"]), result: z.string().trim().min(2, "Registre o resultado ou a observação.").max(4000), dueAt: text(30) });
export const objectionSchema = z.object({ opportunityId: z.uuid(), requestId: z.uuid(), category: z.string().refine(v => objections.includes(v)), description: z.string().trim().min(2).max(2000), response: z.string().trim().min(2).max(2000), outcome: z.string().trim().min(2).max(2000) });
export const planSchema = z.object({ id: z.uuid(), version: z.coerce.number().int().positive(), name: z.string().trim().min(2).max(120), price: money, months: z.coerce.number().int().min(1).max(36) });
export type SaleInput = z.output<typeof saleSchema>;
export type PaymentInput = z.output<typeof paymentSchema>;
