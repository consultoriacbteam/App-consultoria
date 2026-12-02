import { redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/server/db/client";
import { validSetupToken } from "@/server/auth/setup";
import { Brand } from "@/components/brand";
import { SetupForm } from "./setup-form";

export const dynamic = "force-dynamic";

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  if (await db.user.count()) redirect("/login");
  const { token } = await searchParams;
  if (!token || !validSetupToken(token)) return <main className="standalone-message"><Brand /><h1>Primeiro acesso protegido</h1><p>Use o link de configuração fornecido na instalação para criar sua conta.</p><Link className="button secondary" href="/login">Ir para o acesso</Link></main>;
  return <main className="setup-page"><div className="setup-card"><Brand /><p className="eyebrow">VAMOS COMEÇAR</p><h1>Um espaço para o seu negócio.</h1><p>Cadastre seus dados e escolha uma senha. Só você terá acesso ao CRM.</p><SetupForm token={token} /></div></main>;
}
