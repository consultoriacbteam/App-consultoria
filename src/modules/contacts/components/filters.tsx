import Link from "next/link";
import type { Filters, Catalogs } from "../queries";
export function LeadFilters({ values, catalogs, pipeline = false }: { values: Filters; catalogs: Catalogs; pipeline?: boolean }) {
  const v = (key: string) => typeof values[key] === "string" ? values[key] : "";
  return <form className="lead-filters" action={pipeline ? "/pipeline" : "/leads"}>
    <label className="search-field">Pesquisar<input type="search" name="q" defaultValue={v("q")} placeholder="Nome ou telefone" maxLength={120} /></label>
    <label>Origem<select name="channel" defaultValue={v("channel")}><option value="">Todas as origens</option>{catalogs.channels.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    <label>Prioridade<select name="priority" defaultValue={v("priority")}><option value="">Todas</option><option value="HOT">Quente</option><option value="WARM">Morno</option><option value="COLD">Frio</option></select></label>
    {!pipeline && <><label>Etapa<select name="stage" defaultValue={v("stage")}><option value="">Todas as etapas</option>{catalogs.stages.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label><label>Situação<select name="status" defaultValue={v("status") || "OPEN"}><option value="OPEN">Em aberto</option><option value="LOST">Perdidas</option><option value="ARCHIVED">Arquivadas</option><option value="ALL">Todas não arquivadas</option></select></label></>}
    <label>Entrada de<input type="date" name="from" defaultValue={v("from")} /></label><label>Até<input type="date" name="to" defaultValue={v("to")} /></label><div className="filter-buttons"><button className="button secondary">Filtrar</button><Link href={pipeline ? "/pipeline" : "/leads"}>Limpar</Link></div>
  </form>;
}
