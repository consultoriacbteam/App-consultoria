"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { DndContext, PointerSensor, KeyboardSensor, useSensor, useSensors, useDraggable, useDroppable, type DragEndEvent } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Clock3, LockKeyhole } from "lucide-react";
import { formatMoney, formatDate } from "@/lib/format";
import { priorityLabels, type ActionState } from "../validation";
import { moveStageAction } from "@/app/(crm)/leads/actions";
import { StageControl } from "./stage-control";
import { InteractionDialog } from "./interaction-dialog";
import { Feedback } from "./action-form";

export type PipelineCard = { id: string; contactId: string; version: number; stageId: string; name: string; source: string; priority: "HOT" | "WARM" | "COLD"; objective: string; valueCents: number; lastContact: string | null; nextAction: string | null; nextAt: string | null };
type Stage = { id: string; name: string; code: string };
function Card({ card, stages, pending }: { card: PipelineCard; stages: Stage[]; pending: boolean }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: card.id, disabled: pending });
  const late = card.nextAt && new Date(card.nextAt) < new Date();
  return <article ref={setNodeRef} className={`pipeline-card ${isDragging ? "is-dragging" : ""}`} style={{ transform: CSS.Translate.toString(transform) }} data-testid={`card-${card.id}`}><div className="card-top"><span className={`priority-tag ${card.priority.toLowerCase()}`}>{priorityLabels[card.priority]}</span><button className="drag-handle" {...attributes} {...listeners} aria-label={`Arrastar ${card.name}`}><GripVertical size={18} /></button></div><Link className="lead-name" href={`/leads/${card.contactId}`}>{card.name}</Link><p className="card-source">{card.source}</p><p className="card-objective">{card.objective || "Objetivo ainda não informado"}</p><strong className="card-value">{formatMoney(card.valueCents)}</strong><p className="card-last-contact">Último contato: {card.lastContact ? formatDate(new Date(card.lastContact)) : "não registrado"}</p><div className={`card-next ${late || !card.nextAction ? "overdue" : ""}`}><Clock3 size={14} /><span>{card.nextAction || "Sem próxima ação"}<small>{card.nextAt ? `${formatDate(new Date(card.nextAt))}${late ? " · atrasada" : ""}` : "Defina uma ação no perfil"}</small></span></div><div className="card-actions"><details><summary>Mover etapa</summary><StageControl id={card.id} currentStage={card.stageId} version={card.version} stages={stages} /></details><InteractionDialog opportunityId={card.id} name={card.name} compact /></div></article>;
}
function Column({ stage, cards, stages, pending }: { stage: Stage; cards: PipelineCard[]; stages: Stage[]; pending: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.id });
  const locked = ["onboarding", "retention"].includes(stage.code);
  return <section ref={setNodeRef} className={`pipeline-column ${isOver ? "drop-target" : ""}`} aria-label={`Etapa ${stage.name}`} data-testid={`stage-${stage.code}`}><div className="column-heading"><h2>{stage.name}</h2><span>{cards.length}</span></div><p className="column-value">{formatMoney(cards.reduce((sum, card) => sum + card.valueCents, 0))}</p>{locked && <p className="column-note"><LockKeyhole size={13} /> Requer venda confirmada</p>}<div className="column-cards">{cards.map(card => <Card key={card.id} card={card} stages={stages} pending={pending} />)}{!cards.length && <p className="empty-column">Nenhuma oportunidade</p>}</div></section>;
}
export function PipelineBoard({ stages, cards }: { stages: Stage[]; cards: PipelineCard[] }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }), useSensor(KeyboardSensor));
  const [state, setState] = useState<ActionState>({ error: "" });
  const [pending, start] = useTransition();
  function dropped(event: DragEndEvent) {
    if (!event.over || pending) return;
    const card = cards.find(c => c.id === event.active.id);
    if (!card || card.stageId === event.over.id) return;
    const stageId = String(event.over.id);
    start(async () => { try { setState(await moveStageAction({ opportunityId: card.id, stageId, version: card.version })); } catch { setState({ error: "Não foi possível salvar a movimentação. Atualize a página e tente novamente." }); } });
  }
  return <><div aria-live="polite"><Feedback state={state} />{pending && <p className="muted">Salvando movimentação…</p>}</div><DndContext sensors={sensors} onDragEnd={dropped} accessibility={{ screenReaderInstructions: { draggable: "Use Espaço para iniciar o arraste, setas para mover e Espaço para soltar. Você também pode usar Mover etapa em cada card." } }}><div className="pipeline-scroll" tabIndex={0} role="region" aria-label="Funil comercial, deslize para ver todas as etapas"><div className="pipeline-board">{stages.map(stage => <Column key={stage.id} stage={stage} cards={cards.filter(card => card.stageId === stage.id)} stages={stages} pending={pending} />)}</div></div></DndContext></>;
}
