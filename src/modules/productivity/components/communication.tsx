"use client";
import { useState } from "react";
import { Copy, MessageCircle } from "lucide-react";
import { renderMessage } from "../rules";
import { InteractionDialog } from "@/modules/contacts/components/interaction-dialog";
export type MessageChoice = { id: string; title: string; body: string; category: string };
export function Communication({ opportunityId, name, phone, business, templates, defaultTemplateId, restricted = false }: { opportunityId: string; name: string; phone: string | null; business: string; templates: MessageChoice[]; defaultTemplateId?: string | null; restricted?: boolean }) {
  const [chosen, setChosen] = useState(defaultTemplateId || "");
  const [message, setMessage] = useState(renderMessage(templates.find(t => t.id === defaultTemplateId)?.body || "", { name, business }));
  const [notice, setNotice] = useState("");
  async function copy(value: string) { try { await navigator.clipboard.writeText(value); setNotice("Copiado."); } catch { setNotice("Não foi possível copiar. Selecione o texto e copie manualmente."); } }
  if (restricted) return <p className="form-error">Contato comercial bloqueado por solicitação da pessoa.</p>;
  return <details className="communication"><summary>WhatsApp e mensagens</summary><div className="form-stack"><label>Modelo de mensagem<select aria-label="Modelo de mensagem" value={chosen} onChange={e => { setChosen(e.target.value); setMessage(renderMessage(templates.find(t => t.id === e.target.value)?.body || "", { name, business })); }}><option value="">Escrever uma mensagem</option>{templates.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}</select></label><label>Mensagem para este contato<textarea value={message} onChange={e => setMessage(e.target.value)} rows={4} maxLength={4000} /></label><div className="heading-actions"><button type="button" className="button secondary" disabled={!message} onClick={() => copy(message)}><Copy size={15} /> Copiar mensagem</button>{phone && <><button type="button" className="button secondary" onClick={() => copy(phone)}>Copiar telefone</button><a className="button primary" href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer"><MessageCircle size={16} /> Abrir WhatsApp</a></>}</div><InteractionDialog opportunityId={opportunityId} name={name} /><p className="footnote">Revise a mensagem e envie manualmente. Abrir a conversa ou copiar o texto não registra um envio.</p>{notice && <p role="status" className="muted">{notice}</p>}</div></details>;
}
