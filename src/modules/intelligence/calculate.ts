import type { Source } from "./source";
import { DAY, percent, type Filters, type Period } from "./period";
import { localInput, parseLocalDate } from "@/modules/contacts/validation";
export type Evidence = { id: string; label: string; href: string; date?: string; cents?: number; note?: string; clientHref?: string; taskHref?: string };
export type Metric = { key: string; label: string; value: number | null; unit: "count" | "money" | "rate" | "days"; explanation: string; records: Evidence[]; base?: Evidence[]; position?: boolean };
export type Alert = Evidence & { category: string; urgency: number; rule: string };
const unique = <T extends { id: string }>(rows: T[]) => [...new Map(rows.map(r => [r.id,r])).values()];
const sum = (values: number[]) => values.reduce((a,b) => a+b,0);
export function calculate(data: Source, period: Period, filters: Filters, renewalDays = 7) {
  const cutoff = period.cutoff;
  const inPeriod = (d: Date | null) => Boolean(d && d >= period.start && d < period.end && d <= cutoff);
  const contacts = data.contacts.filter(c => c.createdAt <= cutoff && (!filters.channel || c.channelId === filters.channel));
  const contactMap = new Map(contacts.map(c => [c.id,c]));
  const opps = data.opportunities.filter(o => contactMap.has(o.contactId) && o.createdAt <= cutoff);
  const stageMap = new Map(data.stages.map(s => [s.id,s]));
  const channel = data.channels.find(c => c.id === filters.channel);
  const allContracts = data.contracts.filter(c => c.sale && c.sale.createdAt <= cutoff && c.contractedAt <= cutoff && (!filters.channel || c.originName === channel?.name) && (!filters.plan || c.planId === filters.plan));
  const selected = allContracts.filter(c => !filters.type || filters.type === "all" || (filters.type === "new" ? !c.previousId : Boolean(c.previousId)));
  const flow = selected.filter(c => inPeriod(c.contractedAt));
  const initial = allContracts.filter(c => !c.previousId), newSales = initial.filter(c => inPeriod(c.contractedAt));
  const renewed = allContracts.filter(c => c.previousId && inPeriod(c.contractedAt));
  const person = (id: string) => data.contacts.find(c => c.id === id);
  const contactRecord = (id: string): Evidence => ({ id, label: person(id)?.name || "Contato", href: `/leads/${id}` });
  const oppRecord = (o: typeof opps[number]): Evidence => ({ ...contactRecord(o.contactId), id: o.id, date: o.createdAt.toISOString() });
  const contractRecord = (c: typeof selected[number]): Evidence => ({ id: c.id, label: `${person(c.client.contactId)?.name || "Cliente"} · ${c.planName}`, href: `/contratos/${c.id}`, clientHref: `/clientes/${c.clientId}`, date: c.contractedAt.toISOString(), cents: c.valueCents });
  const leadCohort = contacts.filter(c => inPeriod(c.createdAt));
  const leadRecords = leadCohort.map(c => ({ ...contactRecord(c.id), date: c.createdAt.toISOString() }));
  const qualifiedDates = new Map<string,Date>();
  for (const o of opps) for (const h of o.movements) {
    const pos = stageMap.get(h.toStageId)?.position;
    if (pos !== undefined && pos >= 2 && pos <= 5 && h.createdAt <= cutoff && (!qualifiedDates.has(o.contactId) || h.createdAt < qualifiedDates.get(o.contactId)!)) qualifiedDates.set(o.contactId,h.createdAt);
  }
  const qualified = contacts.filter(c => inPeriod(qualifiedDates.get(c.id) || null));
  const offerOpps = opps.filter(o => o.offers.some(f => (!filters.plan || f.planId === filters.plan) && inPeriod(f.presentedAt)));
  const offerCohort = opps.filter(o => { const first = o.offers.filter(f => (!filters.plan || f.planId === filters.plan) && f.presentedAt <= cutoff)[0]; return first && inPeriod(first.presentedAt); });
  const wonOfferCohort = offerCohort.filter(o => initial.some(c => c.opportunityId === o.id && c.sale!.createdAt >= o.offers.filter(f => !filters.plan || f.planId === filters.plan)[0].presentedAt));
  const converted = leadCohort.filter(l => initial.some(c => c.client.contactId === l.id));
  const payments = selected.flatMap(c => c.payments.filter(p => p.receivedAt <= cutoff).map(p => ({ ...p, contract: c })));
  const paidFlow = payments.filter(p => inPeriod(p.receivedAt));
  const paymentRecords = paidFlow.map(p => ({ id:p.id, label: `${contractRecord(p.contract).label} · ${p.kind === "REFUND" ? "Estorno" : "Recebimento"}`, href:`/contratos/${p.contract.id}`, date:p.receivedAt.toISOString(), cents:p.kind === "REFUND" ? -p.amountCents : p.amountCents }));
  const net = (c: typeof selected[number]) => sum(c.payments.filter(p => p.receivedAt <= cutoff).map(p => p.kind === "REFUND" ? -p.amountCents : p.amountCents));
  const balance = (c: typeof selected[number]) => Math.max(0, c.valueCents-net(c));
  const today = parseLocalDate(localInput(cutoff,true))!;
  const active = selected.filter(c => (!c.canceledAt || c.canceledAt > cutoff) && c.startsAt <= cutoff && c.endsAt >= today);
  const activeClients = unique(active.map(c => ({ ...contractRecord(c), id:c.clientId, href:`/clientes/${c.clientId}`, cents:undefined })));
  const pending = selected.filter(c => balance(c) > 0);
  const eligible = selected.filter(c => inPeriod(c.endsAt) && (!c.canceledAt || c.canceledAt > c.endsAt));
  const renewedEligible = eligible.filter(c => data.contracts.some(r => r.previousId === c.id && r.sale && r.sale.createdAt <= cutoff && r.contractedAt <= cutoff && (!r.canceledAt || r.canceledAt > cutoff)));
  const taskContracts = new Map(selected.map(c => [c.id,c]));
  const allTasks = data.opportunities.flatMap(o => o.tasks.map(t => ({ ...t, opportunity:o })));
  const onboarding = selected.map(c => ({ c, tasks: allTasks.filter(t => t.contractId===c.id && t.kind==="ONBOARDING") })).filter(x => !x.c.canceledAt || x.c.canceledAt > cutoff);
  const onboardPending = onboarding.filter(x => x.tasks.some(t => t.status!=="COMPLETED"));
  const onboardDone = onboarding.filter(x => x.tasks.length===7 && x.tasks.every(t=>t.status==="COMPLETED") && inPeriod(new Date(Math.max(...x.tasks.map(t=>t.completedAt?.getTime() || 0)))));
  const expiring = active.filter(c => c.endsAt.getTime() <= today.getTime()+renewalDays*DAY);
  const pendingRenewal = allTasks.filter(t => t.kind==="RENEWAL" && t.status==="PENDING" && t.dueAt<=cutoff && t.contractId && taskContracts.has(t.contractId) && !taskContracts.get(t.contractId)!.canceledAt);
  const tasksDone = allTasks.filter(t => contactMap.has(t.opportunity.contactId) && inPeriod(t.completedAt) && t.status==="COMPLETED");
  const lateFollowups = allTasks.filter(t => contactMap.has(t.opportunity.contactId) && t.kind==="FOLLOW_UP" && t.status==="PENDING" && t.dueAt<cutoff && t.opportunity.status==="OPEN");
  const metrics: Record<string,Metric> = {};
  const add = (key: string,label: string,value: number|null,unit: Metric["unit"],explanation: string,records: Evidence[], base?: Evidence[], position=false) => { metrics[key]={key,label,value,unit,explanation,records,base,position}; };
  add("leads","Leads recebidos",leadCohort.length,"count","Contatos distintos pela data de cadastro no sistema (createdAt). Plano e tipo não restringem aquisição.",leadRecords);
  add("qualified","Leads qualificados",qualified.length,"count","Contatos distintos na primeira entrada registrada em Qualificação, Diagnóstico, Apresentação ou Fechamento. Retornos não duplicam a qualificação; venda isolada não a presume.",qualified.map(c=>({...contactRecord(c.id),date:qualifiedDates.get(c.id)!.toISOString()})));
  add("offers","Ofertas apresentadas",offerOpps.length,"count","Oportunidades distintas com oferta apresentada no período. Várias apresentações da mesma oportunidade contam uma vez neste período.",offerOpps.map(oppRecord));
  add("sales","Novas vendas",newSales.length,"count","Contratos iniciais com venda confirmada, pela data informada de contratação; renovações excluídas. Cancelamentos não apagam a contratação histórica.",newSales.map(contractRecord));
  add("renewals","Renovações realizadas",renewed.length,"count","Contratações confirmadas no período com contrato anterior vinculado; cancelamentos são apresentados separadamente.",renewed.map(contractRecord));
  add("conversion","Conversão do período",percent(newSales.length,leadCohort.length),"rate","Razão de volumes: novas vendas do período ÷ cadastros do período. Pode superar 100% por vendas de leads antigos. Não mede uma coorte.",newSales.map(contractRecord),leadRecords);
  add("cohort","Conversão por coorte",percent(converted.length,leadCohort.length),"rate","Contatos cadastrados no período com primeira contratação confirmada até a data de corte ÷ contatos da coorte. Plano restringe o sucesso no plano, não o denominador de aquisição.",converted.map(c=>contactRecord(c.id)),leadRecords);
  add("closing","Taxa de fechamento",percent(wonOfferCohort.length,offerCohort.length),"rate","Oportunidades cuja primeira oferta do plano selecionado ocorreu no período e que contrataram depois dela até a data de corte ÷ oportunidades dessa mesma coorte de ofertas.",wonOfferCohort.map(oppRecord),offerCohort.map(oppRecord));
  add("ticket","Ticket médio",flow.length ? sum(flow.map(c=>c.valueCents))/flow.length : null,"money","Valor histórico contratado ÷ contratações consideradas. Respeita o filtro de tipo: nova venda ou renovação.",flow.map(contractRecord));
  add("contracted","Faturamento contratado",sum(flow.map(c=>c.valueCents)),"money","Soma bruta dos valores históricos das contratações no período. Não é lucro nem recebimento; inclui contratações posteriormente canceladas.",flow.map(contractRecord));
  add("received","Recebimentos líquidos",sum(paymentRecords.map(p=>p.cents!)),"money","Recebimentos menos estornos pela data de cada movimentação, inclusive de contratos anteriores ao período. Pode ser negativo quando predominam estornos.",paymentRecords);
  add("refunds","Estornos",sum(paidFlow.filter(p=>p.kind==="REFUND").map(p=>p.amountCents)),"money","Total estornado no período, apresentado como valor positivo.",paymentRecords.filter(p=>p.cents!<0).map(p=>({...p,cents:-p.cents!})));
  add("balance","Saldo contratual pendente",sum(pending.map(balance)),"money","Posição na data de corte: soma de contratado menos recebimentos líquidos por contrato, incluindo saldos de cancelados. Não representa inadimplência: não há vencimentos de obrigações de pagamento cadastrados.",pending.map(c=>({...contractRecord(c),cents:balance(c)})),undefined,true);
  add("active","Clientes ativos",activeClients.length,"count","Clientes distintos com ao menos um contrato em vigência e não cancelado na data de corte. Encerramento é inclusivo.",activeClients,undefined,true);
  add("newRevenue","Contratado em novas vendas",sum(newSales.map(c=>c.valueCents)),"money","Soma dos contratos iniciais no período, sem renovações.",newSales.map(contractRecord));
  add("renewalRevenue","Contratado em renovações",sum(renewed.map(c=>c.valueCents)),"money","Soma de novos contratos de renovação no período.",renewed.map(contractRecord));
  add("monthlyEquivalent","Valor contratual mensal equivalente",sum(active.map(c=>c.valueCents/c.durationMonths)),"money","Referência econômica mensal da carteira vigente: valor histórico de cada contrato ÷ duração contratual em meses. Não é recebimento nem receita recorrente garantida.",active.map(c=>({...contractRecord(c),cents:c.valueCents/c.durationMonths})),undefined,true);
  const firstClients = unique(initial.filter(c=>!data.contracts.some(other=>!other.previousId && other.clientId===c.clientId && other.contractedAt<c.contractedAt)).filter(c=>inPeriod(c.contractedAt)).map(c=>({...contractRecord(c),id:c.clientId,href:`/clientes/${c.clientId}`})));
  add("newClients","Novos clientes",firstClients.length,"count","Clientes distintos cuja primeira contratação ocorreu no período.",firstClients);
  add("onboardPending","Onboardings pendentes",onboardPending.length,"count","Contratos não cancelados com checklist incompleto na posição atual; cada contrato conta uma vez.",onboardPending.map(x=>contractRecord(x.c)),undefined,true);
  add("onboardDone","Onboardings concluídos",onboardDone.length,"count","Checklists atualmente completos cuja última conclusão registrada ocorreu no período.",onboardDone.map(x=>contractRecord(x.c)));
  add("expiring","Contratos próximos do vencimento",expiring.length,"count",`Contratos vigentes que terminam nos próximos ${renewalDays} dias, conforme antecedência configurada. Posição atual.`,expiring.map(contractRecord),undefined,true);
  add("renewalPending","Renovações pendentes",pendingRenewal.length,"count","Tarefas de renovação pendentes cujo prazo chegou, em contratos não cancelados. Posição atual.",pendingRenewal.map(t=>({id:t.id,label:t.title,href:`/contratos/${t.contractId}`,date:t.dueAt.toISOString()})),undefined,true);
  add("expired","Contratos encerrados",selected.filter(c=>inPeriod(c.endsAt)&&c.endsAt<today&&!c.canceledAt).length,"count","Contratos com encerramento no período, já encerrados na data de corte e não cancelados.",selected.filter(c=>inPeriod(c.endsAt)&&c.endsAt<today&&!c.canceledAt).map(contractRecord));
  add("cancellations","Cancelamentos",selected.filter(c=>inPeriod(c.canceledAt)).length,"count","Contratos cancelados pela data do cancelamento, independentemente da data de contratação.",selected.filter(c=>inPeriod(c.canceledAt)).map(contractRecord));
  add("renewalRate","Taxa de renovação",percent(renewedEligible.length,eligible.length),"rate","Contratos com término no período, não cancelados até o término, que possuem sucessor confirmado e não cancelado até o corte ÷ contratos elegíveis. Renovação antecipada pertence ao contrato original; uma por contrato.",renewedEligible.map(contractRecord),eligible.map(contractRecord));
  add("tasksDone","Tarefas concluídas",tasksDone.length,"count","Tarefas atualmente concluídas pela data de conclusão, incluindo onboarding e renovação.",tasksDone.map(t=>({id:t.id,label:t.title,href:t.contractId?`/contratos/${t.contractId}`:`/leads/${t.opportunity.contactId}`,date:t.completedAt!.toISOString()})));
  add("lateFollowups","Follow-ups atrasados",lateFollowups.length,"count","Tarefas de follow-up pendentes com prazo vencido em oportunidades abertas. Posição atual.",lateFollowups.map(t=>({id:t.id,label:t.title,href:`/leads/${t.opportunity.contactId}`,date:t.dueAt.toISOString()})),undefined,true);
  const elapsed = newSales.map(c=>{const o=data.opportunities.find(o=>o.id===c.opportunityId);return o? (c.sale!.createdAt.getTime()-o.createdAt.getTime())/DAY:-1;}).filter(n=>n>=0).sort((a,b)=>a-b);
  add("closeMean","Tempo médio de fechamento",elapsed.length?sum(elapsed)/elapsed.length:null,"days","Dias entre criação da oportunidade e confirmação no sistema (Sale.createdAt). Amostras menores que cinco exigem cautela.",newSales.map(contractRecord));
  add("closeMedian","Mediana do fechamento",elapsed.length ? elapsed.length%2 ? elapsed[Math.floor(elapsed.length/2)] : (elapsed[elapsed.length/2-1]+elapsed[elapsed.length/2])/2 : null,"days","Mediana dos dias de fechamento; datas inconsistentes negativas são excluídas.",newSales.map(contractRecord));
  const channelNames = [...new Set([...data.channels.map(c=>c.name),...allContracts.map(c=>c.originName)])];
  const channels = channelNames.map(name=>{
    const ids=data.channels.filter(c=>c.name===name).map(c=>c.id), leads=leadCohort.filter(c=>ids.includes(c.channelId)), qs=qualified.filter(c=>ids.includes(c.channelId)), offers=offerOpps.filter(o=>ids.includes(contactMap.get(o.contactId)!.channelId)), sales=newSales.filter(c=>c.originName===name), cs=flow.filter(c=>c.originName===name);
    const cohort=leads.filter(l=>initial.some(c=>c.client.contactId===l.id));
    return {name,leads:leads.length,qualified:qs.length,offers:offers.length,sales:sales.length,conversion:percent(cohort.length,leads.length),periodConversion:percent(sales.length,leads.length),contracted:sum(cs.map(c=>c.valueCents)),ticket:cs.length?sum(cs.map(c=>c.valueCents))/cs.length:null,share:percent(leads.length,leadCohort.length),small:leads.length<20||sales.length<5,records:leads.map(c=>contactRecord(c.id)),salesRecords:sales.map(contractRecord)};
  }).filter(c=>!filters.channel||c.name===channel?.name);
  const lossEvents = opps.flatMap(o=>{ const events=o.events.filter(e=>e.kind==="opportunity.lost" && inPeriod(e.occurredAt)).slice(0,1); if(!events.length&&o.status==="LOST"&&inPeriod(o.closedAt))events.push({id:o.id,kind:"opportunity.lost",description:o.lossReason||"Não informado",occurredAt:o.closedAt!,category:null,direction:null,awaitingReply:false}); return events.map(e=>({o,e,stage:o.movements.filter(h=>h.createdAt<=e.occurredAt).at(-1)?.toStageId || o.stageId,plan:o.offers.filter(f=>f.presentedAt<=e.occurredAt).at(-1)}));}).filter(x=>!filters.plan||x.plan?.planId===filters.plan);
  const funnel = data.stages.filter(s=>s.position<=5).map(s=>{
    const passed=opps.filter(o=>o.movements.some(h=>h.toStageId===s.id&&inPeriod(h.createdAt))), advanced=passed.filter(o=>{const at=o.movements.find(h=>h.toStageId===s.id&&inPeriod(h.createdAt))!.createdAt;return o.movements.some(h=>h.createdAt>=at&&h.createdAt<=cutoff&&(stageMap.get(h.toStageId)?.position??-1)>s.position);});
    const times:number[]=[];for(const o of passed){let total=0;for(let i=0;i<o.movements.length;i++){const h=o.movements[i];if(h.toStageId===s.id&&h.createdAt<=cutoff){const exit=o.movements[i+1]?.createdAt || (o.status!=="OPEN"?o.closedAt:null) || cutoff; total+=Math.max(0,Math.min(exit.getTime(),cutoff.getTime())-h.createdAt.getTime());}}times.push(total/DAY);}
    const lost=lossEvents.filter(x=>x.stage===s.id), passedLost=lost.filter(x=>passed.some(o=>o.id===x.o.id));
    return {name:s.name,current:opps.filter(o=>o.status==="OPEN"&&o.stageId===s.id).length,passed:passed.length,advanced:advanced.length,advanceRate:percent(advanced.length,passed.length),lost:lost.length,lossRate:percent(passedLost.length,passed.length),days:times.length?sum(times)/times.length:null,records:passed.map(oppRecord),currentRecords:opps.filter(o=>o.status==="OPEN"&&o.stageId===s.id).map(oppRecord)};
  });
  const group = (rows: {name:string;record:Evidence}[]) => [...new Set(rows.map(r=>r.name))].map(name=>{const r=rows.filter(r=>r.name===name);return {name,count:r.length,share:percent(r.length,rows.length),records:r.map(r=>r.record)};}).sort((a,b)=>b.count-a.count);
  const losses = {
    reasons:group(lossEvents.map(x=>({name:x.e.description.replace(/^Oportunidade perdida:\s*/,"").replace(/\. Contato comercial não autorizado\.$/,"").replace(/\.$/,"")||x.o.lossReason||"Não informado",record:oppRecord(x.o)}))),
    stages:group(lossEvents.map(x=>({name:stageMap.get(x.stage)?.name||"Sem etapa",record:oppRecord(x.o)}))),
    channels:group(lossEvents.map(x=>({name:data.channels.find(c=>c.id===contactMap.get(x.o.contactId)?.channelId)?.name||"Não informado",record:oppRecord(x.o)}))),
    plans:group(lossEvents.map(x=>({name:x.plan?.planName||"Sem oferta",record:oppRecord(x.o)}))),
    objections:group(opps.flatMap(o=>o.events.filter(e=>e.kind==="objection"&&inPeriod(e.occurredAt)).map(e=>({name:e.category||"Outros",record:{...oppRecord(o),id:e.id,note:e.description}})))),
  };
  const alerts:Alert[]=[];
  const push=(record:Evidence,category:string,urgency:number,rule:string)=>alerts.push({...record,category,urgency,rule});
  for(const o of opps.filter(o=>o.status==="OPEN"&&!contactMap.get(o.contactId)!.doNotContact&&!contactMap.get(o.contactId)!.archivedAt)) {
    const next=o.tasks.filter(t=>t.status==="PENDING"&&!t.contractId), latest=o.events.find(e=>e.kind==="interaction"&&e.occurredAt<=cutoff);
    if(!next.length) push(oppRecord(o),"Lead sem próxima ação",0,"Oportunidade aberta sem tarefa comercial pendente.");
    for(const t of next.filter(t=>t.kind==="FOLLOW_UP"&&t.dueAt<cutoff))push({...oppRecord(o),id:t.id,date:t.dueAt.toISOString(),note:t.title},"Follow-up atrasado",1,"Prazo da tarefa anterior ao horário atual.");
    if(latest?.direction==="outbound"&&latest.awaitingReply)push({...oppRecord(o),date:latest.occurredAt.toISOString()},"Aguardando resposta",3,"Última interação de saída marcada como aguardando resposta.");
    const moved=o.movements.filter(h=>h.createdAt<=cutoff).at(-1)?.createdAt||o.createdAt;
    if(cutoff.getTime()-moved.getTime()>=7*DAY)push({...oppRecord(o),date:moved.toISOString()},"Oportunidade parada",2,"Sete dias corridos ou mais sem mudança de etapa. Não significa ausência de conversas.");
    if(o.offers.some(f=>f.presentedAt<=cutoff)&&!next.some(t=>t.dueAt>=cutoff))push(oppRecord(o),"Oferta sem acompanhamento",1,"Oferta registrada sem próxima tarefa comercial ainda no prazo.");
  }
  onboardPending.forEach(x=>push(contractRecord(x.c),"Onboarding incompleto",2,"Checklist do contrato contém etapa não concluída."));
  expiring.forEach(c=>push({...contractRecord(c),date:c.endsAt.toISOString()},"Contrato próximo do vencimento",1,`Término dentro da antecedência de ${renewalDays} dias.`));
  pendingRenewal.forEach(t=>{const c=taskContracts.get(t.contractId!)!;const ct=person(c.client.contactId);if(!ct?.doNotContact&&!ct?.archivedAt)push({...contractRecord(c),id:t.id,date:t.dueAt.toISOString()},"Renovação pendente",1,"Tarefa de renovação pendente com prazo atingido.");});
  pending.forEach(c=>push({...contractRecord(c),cents:balance(c)},"Recebimento pendente",4,"Saldo positivo. Sem vencimento de obrigação, não é classificado como inadimplência."));
  alerts.sort((a,b)=>a.urgency-b.urgency || (a.date||"9999").localeCompare(b.date||"9999"));
  const buckets=(weekly=false)=>{
    const map=new Map<string,{name:string;leads:number;contracted:number;received:number}>();
    const key=(d:Date)=>{if(!weekly)return localInput(d,true).slice(0,7); const day=parseLocalDate(localInput(d,true))!; const weekday=new Date(day.getTime()-3*3600000).getUTCDay();return localInput(new Date(day.getTime()-((weekday+6)%7)*DAY),true);};
    for(let t=period.start.getTime();t<period.end.getTime();t+=DAY){const name=key(new Date(t));if(!map.has(name))map.set(name,{name,leads:0,contracted:0,received:0});}
    leadCohort.forEach(c=>{map.get(key(c.createdAt))!.leads++;});flow.forEach(c=>{map.get(key(c.contractedAt))!.contracted+=c.valueCents;});paidFlow.forEach(p=>{map.get(key(p.receivedAt))!.received+=p.kind==="REFUND"?-p.amountCents:p.amountCents;});return [...map.values()];
  };
  const plans = [...new Set(flow.map(c=>c.planName))].map(name=>{const rows=flow.filter(c=>c.planName===name);return {name,count:rows.length,contracted:sum(rows.map(c=>c.valueCents)),ticket:sum(rows.map(c=>c.valueCents))/rows.length,records:rows.map(contractRecord)};});
  const expirations = [7,15,30].map(days=>{const rows=active.filter(c=>c.endsAt.getTime()<=today.getTime()+days*DAY);return {days,count:rows.length,value:sum(rows.map(c=>c.valueCents)),records:rows.map(c=>({...contractRecord(c),date:c.endsAt.toISOString(),taskHref: allTasks.some(t=>t.contractId===c.id&&t.kind==="RENEWAL")?`/contratos/${c.id}#renovacao`:undefined,note:data.contracts.some(r=>r.previousId===c.id&&r.sale&&!r.canceledAt)?"Renovação já confirmada":allTasks.some(t=>t.contractId===c.id&&t.kind==="RENEWAL")?"Consulte o estado da tarefa de renovação no contrato":"Sem tarefa de renovação"}))};});
  const openProposals=opps.filter(o=>o.status==="OPEN").flatMap(o=>{const f=o.offers.filter(f=>f.presentedAt<=cutoff&&(!filters.plan||f.planId===filters.plan)).at(-1);return f?[{...oppRecord(o),cents:f.valueCents}]:[];});
  return { metrics,channels,funnel,losses,alerts,monthly:buckets(),weekly:buckets(true),plans,expirations,openProposals,openProposalsCents:sum(openProposals.map(r=>r.cents)), cutoff:cutoff.toISOString(), period:period.label };
}
export type Report = ReturnType<typeof calculate>;
