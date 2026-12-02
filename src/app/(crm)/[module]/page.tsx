import { notFound } from "next/navigation";
import Link from "next/link";
import { Layers3 } from "lucide-react";

const modules: Record<string, { title: string; description: string; phase: string }> = {
  leads: { title: "Leads e oportunidades", description: "Cadastro, qualificação e histórico de cada pessoa interessada na sua consultoria.", phase: "Fase 2 · Gestão comercial" },
  pipeline: { title: "Pipeline comercial", description: "Uma visão do relacionamento, da aquisição à retenção, com cada movimentação registrada.", phase: "Fase 2 · Gestão comercial" },
  tarefas: { title: "Follow-ups e tarefas", description: "Suas próximas ações, lembretes e conversas organizados em uma rotina simples.", phase: "Fase 3 · Produtividade" },
  clientes: { title: "Clientes", description: "Contratações, onboarding e renovações conectados ao histórico comercial.", phase: "Fase 4 · Conversão e clientes" },
  vendas: { title: "Vendas e faturamento", description: "Acompanhe contratos e pagamentos com clareza sobre o que foi vendido e recebido.", phase: "Fase 4 · Conversão e clientes" },
  relatorios: { title: "Relatórios", description: "Indicadores, metas e revisões para entender o desempenho comercial da consultoria.", phase: "Fase 5 · Inteligência comercial" },
};

export default async function ModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  const item = modules[module];
  if (!item) notFound();
  return <><div className="page-heading"><div><p className="eyebrow">OPERAÇÃO COMERCIAL</p><h1>{item.title}</h1><p>{item.description}</p></div></div><section className="empty-state panel"><span className="empty-icon"><Layers3 size={32} strokeWidth={1.4} /></span><span className="pill neutral">{item.phase}</span><h2>Este espaço será sua próxima ferramenta.</h2><p>O módulo faz parte do planejamento aprovado e será implementado na etapa indicada. Por enquanto, você pode revisar os dados iniciais do seu negócio.</p><Link href="/configuracoes" className="button secondary">Ver configurações do negócio</Link></section></>;
}
