"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireOwner } from "@/server/auth/session";
import { leadSchema, eventSchema, parseLocalDate, type ActionState } from "@/modules/contacts/validation";
import { saveLead, addEvent, changeStage, changeStatus, completeNextAction, CommercialError } from "@/modules/contacts/service";

function invalidate() { revalidatePath("/", "layout"); }
function failure(error: unknown): ActionState {
  if (error instanceof CommercialError) return { error: error.message, duplicates: error.duplicates };
  console.error("Falha em operação comercial", error instanceof Error ? error.name : "unknown");
  return { error: "Não foi possível salvar. Tente novamente; se você já enviou esta operação, atualize a página para conferir." };
}
export async function saveLeadAction(_state: ActionState, form: FormData): Promise<ActionState> {
  const { user, business } = await requireOwner();
  const parsed = leadSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  let id: string;
  try { id = await saveLead({ businessId: business.id, userId: user.id }, parsed.data); }
  catch (error) { return failure(error); }
  invalidate(); redirect(`/leads/${id}`);
}
export async function addEventAction(_state: ActionState, form: FormData): Promise<ActionState> {
  const { user, business } = await requireOwner();
  const parsed = eventSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  try { await addEvent({ businessId: business.id, userId: user.id }, parsed.data); }
  catch (error) { return failure(error); }
  invalidate(); return { error: "", success: "Registro salvo no histórico." };
}
export async function moveStageAction(input: unknown): Promise<ActionState> {
  const { user, business } = await requireOwner();
  const parsed = z.object({ opportunityId: z.uuid(), stageId: z.uuid(), version: z.number().int().positive() }).safeParse(input);
  if (!parsed.success) return { error: "Movimentação inválida." };
  try { await changeStage({ businessId: business.id, userId: user.id }, parsed.data.opportunityId, parsed.data.stageId, parsed.data.version); }
  catch (error) { return failure(error); }
  invalidate(); return { error: "", success: "Etapa atualizada e registrada no histórico." };
}
export async function statusAction(_state: ActionState, form: FormData): Promise<ActionState> {
  const { user, business } = await requireOwner();
  const parsed = z.object({ opportunityId: z.uuid(), version: z.coerce.number().int().positive(), action: z.enum(["lose", "archive", "reopen"]), reason: z.string().max(2000), nextAction: z.string().max(240), nextAt: z.string().max(30), confirmation: z.literal("on"), doNotContact: z.string().optional() }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Confira os dados e confirme a operação." };
  const data = parsed.data;
  try { await changeStatus({ businessId: business.id, userId: user.id }, data.opportunityId, data.version, data.action, data.reason, data.nextAction, parseLocalDate(data.nextAt), data.doNotContact === "on"); }
  catch (error) { return failure(error); }
  invalidate(); return { error: "", success: "Situação atualizada. O histórico foi preservado." };
}
export async function completeAction(_state: ActionState, form: FormData): Promise<ActionState> {
  const { user, business } = await requireOwner();
  const parsed = z.object({ opportunityId: z.uuid(), version: z.coerce.number().int().positive(), description: z.string().trim().min(2).max(2000), nextAction: z.string().trim().min(2).max(240), nextAt: z.string().refine(v => Boolean(parseLocalDate(v))) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Registre o resultado e defina a próxima ação com prazo." };
  const data = parsed.data;
  try { await completeNextAction({ businessId: business.id, userId: user.id }, data.opportunityId, data.version, data.description, data.nextAction, parseLocalDate(data.nextAt)!); }
  catch (error) { return failure(error); }
  invalidate(); return { error: "", success: "Ação concluída e próxima ação agendada." };
}
