import { loadSource, type Source } from './source';
import { calculate } from './calculate';
import { periodRange, DAY, type Filters } from './period';
import { localInput, parseLocalDate } from '@/modules/contacts/validation';
export async function reportFor(businessId:string, filters:Filters, renewalDays=7, now=new Date()) {
  const source=await loadSource(businessId);
  if(filters.channel&&!source.channels.some(c=>c.id===filters.channel))throw new Error('Canal inválido para este negócio.');
  if(filters.plan&&!source.plans.some(p=>p.id===filters.plan))throw new Error('Plano inválido para este negócio.');
  const period=periodRange(filters,now);
  const current=calculate(source,period,filters,renewalDays);
  const previous=calculate(source,{...period,start:period.previousStart,end:period.previousEnd,label:`${localInput(period.previousStart,true)} a ${localInput(new Date(period.previousEnd.getTime()-DAY),true)}`},filters,renewalDays);
  return {source,period,current,previous};
}
export const goalMetrics={leads:'Leads mensais',qualified:'Leads qualificados',offers:'Ofertas apresentadas',sales:'Novas vendas',contracted_cents:'Contratado em novas vendas',received_cents:'Recebimentos líquidos',renewal_cents:'Contratado em renovações',share:'Participação do canal'};
export function goalResult(source:Source,goal:Source['targets'][number],now=new Date()) {
  if(!goal.startsOn||!goal.endsOn)return null;
  const start=parseLocalDate(goal.startsOn.toISOString().slice(0,10))!,end=new Date(parseLocalDate(goal.endsOn.toISOString().slice(0,10))!.getTime()+DAY);
  const period={...periodRange({},now),start,end,label:`${localInput(start,true)} a ${localInput(new Date(end.getTime()-DAY),true)}`};
  const r=calculate(source,period,{channel:goal.metric==='share'?undefined:goal.channelId||undefined});
  if(goal.metric==='share'){const channel=source.channels.find(c=>c.id===goal.channelId);return r.channels.find(c=>c.name===channel?.name)?.share??null;}
  const key=({contracted_cents:'newRevenue',received_cents:'received',renewal_cents:'renewalRevenue'} as Record<string,string>)[goal.metric]||goal.metric;
  return r.metrics[key]?.value??null;
}
