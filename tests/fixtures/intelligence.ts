import { randomUUID } from 'node:crypto';
import type { Source } from '../../src/modules/intelligence/source';
export const at=(day:string)=>new Date(`${day}T12:00:00-03:00`);
export function intelligenceFixture():Source {
 const channels=['Indicação','Instagram','Prospecção ativa','Outros'].map((name,i)=>({id:randomUUID(),name,code:`channel${i}`,businessId:'fixture',active:true,targetPercent:null}));
 const stages=['Aquisição','Captação','Qualificação','Diagnóstico','Apresentação','Fechamento','Onboarding','Retenção'].map((name,position)=>({id:randomUUID(),name,position,code:`stage${position}`,businessId:'fixture',active:true}));
 const plan={id:randomUUID(),name:'Plano de teste',businessId:'fixture',code:'test',priceCents:10000,durationMonths:1,active:true,version:1,createdAt:at('2026-10-01'),updatedAt:at('2026-10-01')};
 const contacts=Array.from({length:6},(_,i)=>({id:randomUUID(),name:`Controle ${i+1}`,channelId:channels[i%2].id,createdAt:at(i<4?'2026-11-01':'2026-10-01'),enteredAt:at('2026-10-01'),doNotContact:false,archivedAt:null}));
 const opportunities=contacts.map((c,i)=>({id:randomUUID(),contactId:c.id,createdAt:c.createdAt,stageId:stages[i===3?4:0].id,status:(i<2||i>3?'WON':i===2?'LOST':'OPEN') as 'WON'|'LOST'|'OPEN',valueCents:10000,closedAt:i===2?at('2026-11-05'):null,lossReason:i===2?'Financeira':null,movements:[{id:randomUUID(),createdAt:c.createdAt,toStageId:stages[0].id,fromStageId:null as string|null}],offers:[] as Source['opportunities'][number]['offers'],events:[] as Source['opportunities'][number]['events'],tasks:[] as Source['opportunities'][number]['tasks']}));
 for(const i of [0,1]){for(const [day,pos] of [['2026-11-02',2],['2026-11-03',4],['2026-11-04',2]] as const)opportunities[i].movements.push({id:randomUUID(),createdAt:at(day),toStageId:stages[pos].id,fromStageId:stages[0].id});}
 for(const i of [0,1,3])opportunities[i].offers.push({id:randomUUID(),planId:plan.id,planName:plan.name,presentedAt:at('2026-11-02'),valueCents:10000});
 opportunities[0].offers.push({...opportunities[0].offers[0],id:randomUUID(),presentedAt:at('2026-11-03')});
 opportunities[3].tasks.push({id:randomUUID(),title:'Retomar conversa',kind:'FOLLOW_UP',dueAt:at('2026-11-05'),status:'PENDING',completedAt:null,contractId:null});
 opportunities[3].events.push({id:randomUUID(),kind:'interaction',category:null,description:'Contato realizado',occurredAt:at('2026-11-04'),direction:'outbound',awaitingReply:true});
 opportunities[0].events.push({id:randomUUID(),kind:'objection',category:'Financeira',description:'Condição discutida sem perda',occurredAt:at('2026-11-02'),direction:null,awaitingReply:false});
 const contracts=[0,1,4,5].map((ci,i)=>({id:randomUUID(),clientId:randomUUID(),opportunityId:opportunities[ci].id,previousId:null as string|null,contractedAt:at(i===3?'2026-10-01':`2026-11-0${i+3}`),startsAt:at(i===3?'2026-10-01':'2026-11-03'),endsAt:at(i===3?'2026-11-03':'2026-12-03'),canceledAt:null as Date|null,planId:plan.id,planName:plan.name,durationMonths:1,valueCents:i===3?10000:(i+1)*10000,originName:channels[ci%2].name,client:{contactId:contacts[ci].id,createdAt:at('2026-10-01')},sale:{id:randomUUID(),createdAt:at(i===3?'2026-10-01':`2026-11-0${i+3}`)},payments:[] as Source['contracts'][number]['payments']}));
 contracts.push({...contracts[3],id:randomUUID(),previousId:contracts[3].id,contractedAt:at('2026-11-02'),startsAt:at('2026-11-04'),endsAt:at('2026-12-04'),valueCents:5000,sale:{id:randomUUID(),createdAt:at('2026-11-02')},payments:[]});
 contracts[0].payments.push({id:randomUUID(),kind:'RECEIPT',amountCents:10000,receivedAt:at('2026-11-03')},{id:randomUUID(),kind:'REFUND',amountCents:2000,receivedAt:at('2026-11-04')});
 contracts[3].payments.push({id:randomUUID(),kind:'RECEIPT',amountCents:5000,receivedAt:at('2026-11-01')});
 return {contacts,opportunities,channels,stages,plans:[plan],contracts,targets:[]};
}
