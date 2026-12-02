"use server";
import { createOwner } from "@/server/auth/setup";
import { setupSchema } from "@/modules/settings/validation";
import { redirect } from "next/navigation";

export async function setupAction(_previous: { error: string }, form: FormData) {
  const parsed = setupSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Confira os dados e use uma senha com pelo menos 12 caracteres." };
  if (form.get("password") !== form.get("confirmPassword")) return { error: "As senhas precisam ser iguais." };
  try {
    await createOwner(parsed.data);
  } catch {
    return { error: "Não foi possível concluir. Verifique seu link de primeiro acesso ou entre na conta já criada." };
  }
  redirect("/login");
}
