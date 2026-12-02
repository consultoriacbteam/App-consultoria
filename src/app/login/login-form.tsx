"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/components/auth-client";

export function LoginForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setError("");
    const data = new FormData(event.currentTarget);
    try {
      const result = await authClient.signIn.email({
        email: String(data.get("email")).trim().toLowerCase(), password: String(data.get("password")),
      });
      if (result.error) {
        setError(result.error.status === 429 ? "Muitas tentativas. Aguarde um minuto antes de tentar novamente." : "Não foi possível entrar. Confira seu e-mail e sua senha.");
        setPending(false); return;
      }
      router.replace("/dashboard"); router.refresh();
    } catch { setError("Não foi possível conectar. Tente novamente em instantes."); setPending(false); }
  }
  return <form onSubmit={submit} className="form-stack"><label htmlFor="email">E-mail<input id="email" name="email" type="email" autoComplete="username" placeholder="voce@exemplo.com" required maxLength={254} /></label><label htmlFor="password">Senha<input id="password" name="password" type="password" autoComplete="current-password" placeholder="Sua senha" required maxLength={128} /></label>{error && <p className="form-error" role="alert">{error}</p>}<button className="button primary full-width" disabled={pending}>{pending ? "Entrando…" : "Entrar no meu CRM"}</button></form>;
}
