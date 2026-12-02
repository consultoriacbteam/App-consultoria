import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { db } from "@/server/db/client";

export const requireOwner = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const membership = await db.businessMember.findUnique({
    where: { userId: session.user.id }, include: { business: true },
  });
  if (!membership || membership.role !== "OWNER") redirect("/acesso-negado");
  return { user: session.user, business: membership.business };
});
