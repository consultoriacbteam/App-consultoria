import Link from "next/link";
import { productivitySummary } from "../queries";
export async function DailySummary({ businessId }: { businessId: string }) {
  const s = await productivitySummary(businessId);
  return <section className="daily-summary"><div className="section-heading"><div><h2>Produtividade de hoje</h2><p>Seu acompanhamento diário, atualizado pelos registros do CRM.</p></div><Link className="text-link" href="/tarefas">Abrir central de tarefas</Link></div><div className="productivity-stats">{[["Tarefas de hoje", s.today, "today"], ["Concluídas hoje", s.completed, "done"], ["Pendentes", s.totalPending, "next"], ["Atrasadas", s.overdue, "late"], ["Follow-ups de hoje", s.followups, "today"], ["Aguardando resposta", s.waiting.length, "today"], ["Sem próxima ação", s.withoutAction, "today"]].map(([label, value, view]) => <Link href={`/tarefas?view=${view}`} className={`stat-card ${label === "Atrasadas" && Number(value) > 0 ? "attention" : ""}`} key={label}><span>{label}</span><strong>{value}</strong></Link>)}</div></section>;
}
