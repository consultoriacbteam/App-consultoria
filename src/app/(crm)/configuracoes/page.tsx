import { PlanForm, RenewalSettings } from "@/modules/clients/components/forms";
import { requireOwner } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { formatMoney } from "@/lib/format";
import { BusinessForm } from "./business-form";

export default async function SettingsPage() {
  const { user, business } = await requireOwner();
  const [plans, stages, channels] = await Promise.all([
    db.plan.findMany({ where: { businessId: business.id }, orderBy: { durationMonths: "asc" } }),
    db.pipelineStage.findMany({ where: { businessId: business.id }, orderBy: { position: "asc" } }),
    db.acquisitionChannel.findMany({ where: { businessId: business.id }, orderBy: { code: "asc" } }),
  ]);
  return <><div className="page-heading"><div><p className="eyebrow">DO SEU JEITO</p><h1>Configurações</h1><p>As informações que dão identidade ao seu negócio.</p></div></div><section className="panel settings-panel"><h2>Dados do negócio</h2><p className="muted">Mantenha o nome da consultoria e seus dados atualizados.</p><BusinessForm name={business.name} professionalName={business.professionalName} version={business.version} /></section><div className="bottom-grid"><section className="panel"><h2>Preferências regionais</h2><dl className="detail-list"><div><dt>Idioma</dt><dd>Português brasileiro</dd></div><div><dt>Moeda</dt><dd>Real brasileiro (R$)</dd></div><div><dt>Datas</dt><dd>DD/MM/AAAA</dd></div><div><dt>Fuso horário</dt><dd>America/Fortaleza</dd></div></dl></section><section className="panel"><h2>Sua conta</h2><dl className="detail-list"><div><dt>E-mail</dt><dd>{user.email}</dd></div><div><dt>Permissão</dt><dd>Proprietário</dd></div><div><dt>Cadastro público</dt><dd>Desativado</dd></div></dl><p className="footnote">Recuperação por e-mail depende da configuração do serviço de envio.</p></section></div><section className="panel settings-panel"><div className="panel-heading"><h2>Parâmetros iniciais</h2><span className="subtle-tag">Salvos no banco</span></div><p className="muted">Planos editáveis abaixo. Canais e etapas mantêm os parâmetros comerciais existentes.</p><section className="settings-panel"><h3>Lembretes de renovação</h3><RenewalSettings key={business.version} days={business.renewalDays} version={business.version}/></section><div className="parameters-grid"><div><h3>Planos comerciais</h3>{plans.map(plan => <details key={`${plan.id}-${plan.version}`}><summary>{plan.name} · {formatMoney(plan.priceCents)}</summary><PlanForm plan={plan}/></details>)}</div><div><h3>Canais de aquisição</h3>{channels.map(channel => <p className="parameter-row" key={channel.id}><span>{channel.name}</span>{channel.targetPercent !== null && <strong>{channel.targetPercent}%</strong>}</p>)}<p className="footnote">Percentuais são metas, não resultados.</p></div><div><h3>Etapas do funil</h3><div className="stage-tags">{stages.map(stage => <span key={stage.id}>{stage.name}</span>)}</div></div></div></section></>;
}
