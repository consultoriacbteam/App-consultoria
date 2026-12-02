"use client";
import { useActionState } from "react";
import { setupAction } from "./actions";

export function SetupForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(setupAction, { error: "" });
  return <form action={action} className="form-stack"><input type="hidden" name="token" value={token} /><label htmlFor="professionalName">Seu nome<input id="professionalName" name="professionalName" autoComplete="name" minLength={2} maxLength={100} required /></label><label htmlFor="name">Nome do negócio<input id="name" name="name" autoComplete="organization" minLength={2} maxLength={100} required /></label><label htmlFor="email">E-mail de acesso<input id="email" name="email" type="email" autoComplete="username" maxLength={254} required /></label><label htmlFor="password">Crie sua senha<input id="password" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required /><small>Use pelo menos 12 caracteres.</small></label><label htmlFor="confirmPassword">Confirme sua senha<input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={128} required /></label>{state.error && <p className="form-error" role="alert">{state.error}</p>}<button className="button primary full-width" disabled={pending}>{pending ? "Preparando seu espaço…" : "Criar meu espaço"}</button></form>;
}
