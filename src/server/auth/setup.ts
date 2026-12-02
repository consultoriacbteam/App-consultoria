import { randomUUID, timingSafeEqual } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { db } from "@/server/db/client";
import { setupSchema } from "@/modules/settings/validation";
import { initialPlans, initialChannels, initialStages, initialOptions, initialTargets } from "@/modules/settings/defaults";
import { initialMessages } from "@/modules/productivity/defaults";

export function validSetupToken(token: string, expected = process.env.SETUP_TOKEN) {
  if (!expected || expected.length < 32) return false;
  const left = Buffer.from(token);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function createOwner(input: unknown) {
  const data = setupSchema.parse(input);
  if (!validSetupToken(data.token)) throw new Error("SETUP_DENIED");
  // Do the expensive password hash before acquiring the transaction lock.
  const password = await hashPassword(data.password);
  return db.$transaction(async (tx) => {
    // Serializes bootstrap across simultaneous requests/processes.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(82461107)`;
    if (await tx.user.count()) throw new Error("SETUP_CLOSED");
    const userId = randomUUID();
    await tx.user.create({ data: {
      id: userId, name: data.professionalName, email: data.email,
      accounts: { create: { id: randomUUID(), accountId: userId, providerId: "credential", password } },
    } });
    const business = await tx.business.create({ data: {
      name: data.name, professionalName: data.professionalName,
      members: { create: { userId } },
      plans: { create: initialPlans }, channels: { create: initialChannels },
      stages: { create: initialStages }, options: { create: initialOptions },
      targets: { create: initialTargets },
      messageTemplates: { create: initialMessages },
    } });
    await tx.auditEvent.create({ data: {
      businessId: business.id, actorId: userId, action: "business.created",
      entityType: "business", entityId: business.id,
    } });
    return business.id;
  });
}
