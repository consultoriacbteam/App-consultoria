"use client";
import { startTransition } from "react";
import type { ActionState } from "../validation";

export function ActionForm({ action, children, className = "form-stack", id }: { action: (form: FormData) => void; children: React.ReactNode; className?: string; id?: string }) {
  return <form id={id} className={className} onSubmit={event => { event.preventDefault(); const form = new FormData(event.currentTarget); startTransition(() => action(form)); }}>{children}</form>;
}
export function Feedback({ state }: { state: ActionState }) {
  return <>{state.error && <p className="form-error" role="alert">{state.error}</p>}{state.success && <p className="form-success" role="status">{state.success}</p>}</>;
}
