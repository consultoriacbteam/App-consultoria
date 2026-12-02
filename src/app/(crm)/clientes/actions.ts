"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireOwner } from "@/server/auth/session";
import { CommercialError } from "@/modules/contacts/service";
import type { ActionState } from "@/modules/contacts/validation";
import { confirmSale, recordPayment, updateLifecycle, cancelContract, recordObjection, savePlan, saveRenewalDays, restrictClientContact } from "@/modules/clients/service";
import { saleSchema, paymentSchema } from "@/modules/clients/validation";
const fail = (e: unknown): ActionState => ({ error: e instanceof CommercialError ? e.message : e instanceof z.ZodError ? e.issues[0].message : "Não foi possível salvar. Confira os dados e atualize a página." });
async function actor() { const { business, user } = await requireOwner(); return { businessId: business.id, userId: user.id }; }
const done = (): ActionState => { revalidatePath("/", "layout"); return { error: "", success: "Registro salvo." }; };
export async function saleAction(_s: ActionState, form: FormData): Promise<ActionState> {
  const a = await actor(); let id: string;
  try { id = await confirmSale(a, saleSchema.parse(Object.fromEntries(form))); } catch (e) { return fail(e); }
  revalidatePath("/", "layout"); redirect(`/contratos/${id}`);
}
export async function paymentAction(_s: ActionState, form: FormData): Promise<ActionState> { const a = await actor(); try { await recordPayment(a, paymentSchema.parse(Object.fromEntries(form))); } catch(e) { return fail(e); } return done(); }
export async function lifecycleAction(_s: ActionState, form: FormData): Promise<ActionState> { const a = await actor(); try { await updateLifecycle(a, Object.fromEntries(form)); } catch(e) { return fail(e); } return done(); }
export async function objectionAction(_s: ActionState, form: FormData): Promise<ActionState> { const a = await actor(); try { await recordObjection(a, Object.fromEntries(form)); } catch(e) { return fail(e); } return done(); }
export async function planAction(_s: ActionState, form: FormData): Promise<ActionState> { const a = await actor(); try { await savePlan(a, Object.fromEntries(form)); } catch(e) { return fail(e); } return done(); }
export async function renewalSettingsAction(_s: ActionState, form: FormData): Promise<ActionState> { const a = await actor(); try { await saveRenewalDays(a, Number(form.get("days")), Number(form.get("version"))); } catch(e) { return fail(e); } return done(); }
export async function cancelContractAction(_s: ActionState, form: FormData): Promise<ActionState> {
  const a = await actor();
  try { const d = z.object({ id: z.uuid(), version: z.coerce.number().int().positive(), reason: z.string().trim().min(2).max(2000), confirm: z.literal("on") }).parse(Object.fromEntries(form)); await cancelContract(a, d.id, d.version, d.reason); } catch(e) { return fail(e); } return done();
}
export async function restrictClientAction(_s: ActionState, form: FormData): Promise<ActionState> {
  const a = await actor();
  try { const d = z.object({ clientId: z.uuid(), reason: z.string().trim().min(2).max(2000), confirm: z.literal("on") }).parse(Object.fromEntries(form)); await restrictClientContact(a, d.clientId, d.reason); } catch(e) { return fail(e); } return done();
}
