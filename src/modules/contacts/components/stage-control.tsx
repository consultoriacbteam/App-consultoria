"use client";
import { useState, useTransition } from "react";
import { moveStageAction } from "@/app/(crm)/leads/actions";
import { Feedback } from "./action-form";
import type { ActionState } from "../validation";

export function StageControl({ id, currentStage, version, stages }: { id: string; currentStage: string; version: number; stages: { id: string; name: string; code: string }[] }) {
  const [state, setState] = useState<ActionState>({ error: "" });
  const [pending, start] = useTransition();
  return <div className="form-stack"><label>Alterar etapa<select value={currentStage} disabled={pending} onChange={e => { const stageId = e.target.value; start(async () => { try { setState(await moveStageAction({ opportunityId: id, stageId, version })); } catch { setState({ error: "Não foi possível conectar. Atualize a página e tente novamente." }); } }); }}>{stages.map(stage => <option key={stage.id} value={stage.id} disabled={["onboarding", "retention"].includes(stage.code)}>{stage.name}</option>)}</select></label><Feedback state={state} /></div>;
}
