import { randomUUID } from "node:crypto";
import Link from "next/link";
import { requireOwner } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { messageCategories } from "@/modules/productivity/defaults";
import { TemplateForm, TemplateActions } from "@/modules/productivity/components/template-form";
export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ category?: string; archived?: string }> }) {
  const { business } = await requireOwner();
  const params = await searchParams;
  const archived = params.archived === "yes";
  const category = params.category && Object.hasOwn(messageCategories, params.category) ? params.category : undefined;
  const templates = await db.messageTemplate.findMany({ where: { businessId: business.id, archivedAt: archived ? { not: null } : null, category }, orderBy: [{ category: "asc" }, { createdAt: "asc" }] });
  const newId = randomUUID();
  return <><div className="page-heading"><div><p className="eyebrow">CONVERSAS COM MAIS ATENÇÃO</p><h1>Biblioteca de mensagens</h1><p>Modelos editáveis para apoiar seu contato pessoal. O envio é sempre manual.</p></div><Link href="/tarefas" className="button secondary">Voltar às tarefas</Link></div><details className="panel new-template"><summary>+ Criar modelo de mensagem</summary><TemplateForm key={newId} template={{ id: newId, version: 0, title: "", body: "", category: "FIRST_CONTACT" }} /></details><form className="task-filters"><label>Categoria<select name="category" defaultValue={category || ""}><option value="">Todas as categorias</option>{Object.entries(messageCategories).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label><label>Situação<select name="archived" defaultValue={archived ? "yes" : "no"}><option value="no">Ativos</option><option value="yes">Arquivados</option></select></label><button className="button secondary">Filtrar modelos</button></form><div className="template-grid">{templates.map(template => <section className="panel template-card" key={`${template.id}-${template.version}`}><span className="pill neutral">{messageCategories[template.category as keyof typeof messageCategories]}</span><h2>{template.title}</h2><p className="long-text">{template.body}</p>{archived ? <p className="footnote">Modelo arquivado, preservado para histórico.</p> : <><details><summary>Editar modelo</summary><TemplateForm template={template} /></details><TemplateActions id={template.id} version={template.version} body={template.body} /></>}</section>)}</div>{!templates.length && <section className="panel dashboard-empty"><h2>Nenhum modelo nesta seleção.</h2></section>}</>;
}
