import { z } from "zod";
import { parseLocalDate } from "@/modules/contacts/validation";
import { messageCategories } from "./defaults";
const optional = (max = 2000) => z.string().trim().max(max).optional().default("");
export const taskSchema = z.object({
  opportunityId: z.uuid(), taskId: optional(40), requestId: z.uuid(), version: z.coerce.number().int().positive().default(1),
  title: z.string().trim().min(2, "Descreva a atividade.").max(240),
  kind: z.enum(["MANUAL", "FOLLOW_UP", "CALL", "DIAGNOSIS", "OTHER"]),
  dueAt: z.string().refine(v => Boolean(parseLocalDate(v)), "Informe uma data e hora válidas.").transform(v => parseLocalDate(v)!),
  templateId: optional(80),
});
export const taskCommandSchema = z.object({
  taskId: z.uuid(), version: z.coerce.number().int().positive(), command: z.enum(["complete", "cancel"]),
  result: z.string().trim().min(2, "Registre o resultado ou o motivo do cancelamento.").max(4000),
  response: optional(4000), channel: z.enum(["WhatsApp", "Instagram", "E-mail", "Ligação", "Outro"]),
  nextTaskId: optional(40), nextAction: optional(240), nextAt: optional(30),
  awaitingReply: z.string().optional().transform(v => v === "on"),
});
export const templateSchema = z.object({
  id: z.uuid(), version: z.coerce.number().int().nonnegative(),
  category: z.string().refine(v => Object.hasOwn(messageCategories, v), "Selecione uma categoria válida."),
  title: z.string().trim().min(2).max(120), body: z.string().trim().min(5).max(4000),
});
export type TaskInput = z.output<typeof taskSchema>;
export type TaskCommand = z.output<typeof taskCommandSchema>;
