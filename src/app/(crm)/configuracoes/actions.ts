"use server";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { businessSchema } from "@/modules/settings/validation";

export async function saveBusiness(_previous: { error: string; success: string }, form: FormData) {
  const { user, business } = await requireOwner();
  const result = businessSchema.safeParse(Object.fromEntries(form));
  if (!result.success) return { error: "Confira o nome do negócio e o nome do profissional.", success: "" };
  try {
    await db.$transaction(async tx => {
      const updated = await tx.business.updateMany({
        where: { id: business.id, version: result.data.version },
        data: { name: result.data.name, professionalName: result.data.professionalName, version: { increment: 1 } },
      });
      if (!updated.count) throw new Error("CONFLICT");
      await tx.user.update({ where: { id: user.id }, data: { name: result.data.professionalName } });
      await tx.auditEvent.create({ data: {
        businessId: business.id, actorId: user.id, action: "business.updated",
        entityType: "business", entityId: business.id,
        metadata: { fields: ["name", "professionalName"] },
      } });
    });
  } catch (error) {
    return { error: error instanceof Error && error.message === "CONFLICT" ? "Os dados mudaram em outra aba. Atualize esta página antes de salvar." : "Não foi possível salvar. Tente novamente.", success: "" };
  }
  revalidatePath("/", "layout");
  return { error: "", success: "Dados do negócio salvos." };
}
