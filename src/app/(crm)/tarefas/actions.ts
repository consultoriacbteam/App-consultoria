"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { type ActionState, localInput, parseLocalDate } from "@/modules/contacts/validation";
import { CommercialError } from "@/modules/contacts/service";
import { saveTask, finishTask, startExistingCadence, cancelCadence } from "@/modules/productivity/service";
import { taskSchema, taskCommandSchema, templateSchema } from "@/modules/productivity/validation";
import { routineItems } from "@/modules/productivity/defaults";

function failed(error: unknown): ActionState { return { error: error instanceof CommercialError ? error.message : "Não foi possível salvar. Atualize a página e tente novamente." }; }
function done(success: string): ActionState { revalidatePath("/", "layout"); return { error: "", success }; }
export async function saveTaskAction(_state: ActionState, form: FormData): Promise<ActionState> {
  const { business, user } = await requireOwner();
  const parsed = taskSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  try { await saveTask({ businessId: business.id, userId: user.id }, parsed.data); } catch (error) { return failed(error); }
  return done("Tarefa salva.");
}
export async function taskCommandAction(_state: ActionState, form: FormData): Promise<ActionState> {
  const { business, user } = await requireOwner();
  const parsed = taskCommandSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  try { await finishTask({ businessId: business.id, userId: user.id }, parsed.data); } catch (error) { return failed(error); }
  return done(parsed.data.command === "complete" ? "Tarefa concluída e interação registrada." : "Tarefa cancelada.");
}
export async function startCadenceAction(_state: ActionState, form: FormData): Promise<ActionState> {
  const { business, user } = await requireOwner();
  const offerId = z.uuid().safeParse(form.get("offerId"));
  if (!offerId.success) return { error: "Oferta inválida." };
  try { await startExistingCadence({ businessId: business.id, userId: user.id }, offerId.data, form.get("includeDay14") === "on"); } catch (error) { return failed(error); }
  return done("Cadência gerada.");
}
export async function cancelCadenceAction(_state: ActionState, form: FormData): Promise<ActionState> {
  const { business, user } = await requireOwner();
  const parsed = z.object({ cadenceId: z.uuid(), mode: z.enum(["pause", "refusal", "restriction"]), reason: z.string().trim().min(2).max(2000), nextAction: z.string().max(240), nextAt: z.string().max(30), confirm: z.literal("on") }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Informe o motivo e confirme o cancelamento." };
  const d = parsed.data;
  try { await cancelCadence({ businessId: business.id, userId: user.id }, d.cadenceId, d.mode, d.reason, d.nextAction, parseLocalDate(d.nextAt)); } catch (error) { return failed(error); }
  return done("Cadência interrompida e histórico atualizado.");
}
export async function saveTemplateAction(_state: ActionState, form: FormData): Promise<ActionState> {
  const { business, user } = await requireOwner();
  const parsed = templateSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Preencha título, categoria e texto da mensagem." };
  const d = parsed.data;
  try { await db.$transaction(async tx => {
    if (d.version === 0) {
      const existing = await tx.messageTemplate.findFirst({ where: { id: d.id, businessId: business.id } });
      if (existing) return;
      await tx.messageTemplate.create({ data: { id: d.id, businessId: business.id, title: d.title, category: d.category, body: d.body } });
    } else {
      const changed = await tx.messageTemplate.updateMany({ where: { id: d.id, businessId: business.id, version: d.version, archivedAt: null }, data: { title: d.title, category: d.category, body: d.body, version: { increment: 1 } } });
      if (!changed.count) throw new CommercialError("O modelo mudou. Atualize a página.");
    }
    await tx.auditEvent.create({ data: { businessId: business.id, actorId: user.id, entityType: "messageTemplate", entityId: d.id, action: "message.saved" } });
  }); } catch (error) { return failed(error); }
  return done("Modelo salvo.");
}
export async function archiveTemplateAction(_state: ActionState, form: FormData): Promise<ActionState> {
  const { business, user } = await requireOwner();
  const parsed = z.object({ id: z.uuid(), version: z.coerce.number().int().positive(), confirm: z.literal("on") }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Confirme o arquivamento." };
  try { await db.$transaction(async tx => {
    const changed = await tx.messageTemplate.updateMany({ where: { id: parsed.data.id, businessId: business.id, version: parsed.data.version, archivedAt: null }, data: { archivedAt: new Date(), version: { increment: 1 } } });
    if (!changed.count) throw new CommercialError("Modelo indisponível ou alterado.");
    await tx.auditEvent.create({ data: { businessId: business.id, actorId: user.id, entityType: "messageTemplate", entityId: parsed.data.id, action: "message.archived" } });
  }); } catch (error) { return failed(error); }
  return done("Modelo arquivado. O histórico foi preservado.");
}
export async function routineAction(_state: ActionState, form: FormData): Promise<ActionState> {
  const { business } = await requireOwner();
  const code = String(form.get("code"));
  if (!routineItems.some(item => item.code === code) || !["yes", "no"].includes(String(form.get("completed")))) return { error: "Atividade inválida." };
  const day = new Date(`${localInput(new Date(), true)}T00:00:00Z`);
  try {
    if (form.get("completed") === "yes") await db.routineCheck.upsert({ where: { businessId_code_day: { businessId: business.id, code, day } }, create: { businessId: business.id, code, day }, update: {} });
    else await db.routineCheck.deleteMany({ where: { businessId: business.id, code, day } });
  } catch (error) { return failed(error); }
  return done("Rotina atualizada.");
}
