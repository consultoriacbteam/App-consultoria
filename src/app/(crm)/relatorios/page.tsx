import { requireOwner } from '@/server/auth/session';
import { IntelligenceDashboard } from '@/modules/intelligence/components/dashboard';
import { DailySummary } from '@/modules/productivity/components/daily-summary';
import type { Filters } from '@/modules/intelligence/period';
export default async function Reports({searchParams}:{searchParams:Promise<Filters>}){const {business}=await requireOwner();return <><div className="page-heading"><div><p className="eyebrow">DADOS PARA DECIDIR</p><h1>Inteligência comercial</h1><p>Indicadores rastreáveis da sua operação.</p></div></div><IntelligenceDashboard businessId={business.id} filters={await searchParams} renewalDays={business.renewalDays} productivity={<DailySummary businessId={business.id}/>}/></>;}
