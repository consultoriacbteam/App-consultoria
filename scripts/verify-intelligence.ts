import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {intelligenceFixture,at} from '../tests/fixtures/intelligence';
const {databaseUrl}=JSON.parse(readFileSync('.local/e2e.json','utf8'));const url=new URL(databaseUrl);assert.equal(url.hostname,'127.0.0.1');assert.equal(url.pathname,'/crm_e2e');process.env.DATABASE_URL=databaseUrl;
const {db}=await import('../src/server/db/client');
const {reportFor,goalResult}=await import('../src/modules/intelligence/report');
const {saveGoal,saveReview}=await import('../src/modules/intelligence/service');
try{
 const owner=await db.businessMember.findFirstOrThrow();const fixture=intelligenceFixture();const business=await db.business.create({data:{name:'Base controlada Fase 5',professionalName:'Teste isolado'}});
 await db.$transaction(async tx=>{
  for(const c of fixture.channels)await tx.acquisitionChannel.create({data:{...c,businessId:business.id}});
  for(const s of fixture.stages)await tx.pipelineStage.create({data:{...s,businessId:business.id}});
  for(const p of fixture.plans)await tx.plan.create({data:{...p,businessId:business.id}});
  for(const c of fixture.contacts)await tx.contact.create({data:{...c,businessId:business.id}});
  for(const o of fixture.opportunities){const {movements,offers,events,tasks,...data}=o;await tx.opportunity.create({data:{...data,businessId:business.id,ownerId:owner.userId}});for(const h of movements)await tx.stageHistory.create({data:{...h,opportunityId:o.id,toStageName:fixture.stages.find(s=>s.id===h.toStageId)!.name,actorId:owner.userId}});for(const f of offers)await tx.offer.create({data:{...f,opportunityId:o.id}});for(const e of events)await tx.commercialEvent.create({data:{...e,opportunityId:o.id,actorId:owner.userId,requestId:randomUUID()}});for(const t of tasks)await tx.commercialTask.create({data:{...t,opportunityId:o.id}});}
  const clients=new Set<string>();for(const c of fixture.contracts){if(!clients.has(c.clientId)){await tx.client.create({data:{id:c.clientId,contactId:c.client.contactId,businessId:business.id,createdAt:c.client.createdAt}});clients.add(c.clientId);}const {client,sale,payments,...data}=c;await tx.contract.create({data:{...data,paymentMethod:'Teste isolado'}});await tx.sale.create({data:{...sale!,requestId:randomUUID(),contractId:c.id,opportunityId:c.previousId?null:c.opportunityId}});for(const p of payments)await tx.payment.create({data:{...p,contractId:c.id,actorId:owner.userId,requestId:randomUUID(),method:'Teste isolado'}});}
 },{timeout:30000});
 const filters={period:'custom',from:'2026-11-01',to:'2026-11-07'};const r=await reportFor(business.id,filters,7,at('2026-11-07'));
 for(const [key,expected] of Object.entries({leads:4,qualified:2,offers:3,sales:3,renewals:1,conversion:75,cohort:50,contracted:65000,received:13000,refunds:2000,balance:62000,ticket:16250,renewalRate:100,active:4}))assert.equal(r.current.metrics[key].value,expected,key);
 for(const key of ['contracted','received','refunds','balance'])assert.equal(r.current.metrics[key].records.reduce((s,r)=>s+(r.cents||0),0),r.current.metrics[key].value);
 assert.equal(r.current.losses.reasons[0].count,1);assert.equal(r.current.funnel[2].passed,2);
 const other=await reportFor(owner.businessId,filters);assert(!other.source.contacts.some(c=>fixture.contacts.some(f=>f.id===c.id)));await assert.rejects(reportFor(owner.businessId,{channel:fixture.channels[0].id}),/Canal inválido/);
 const input={id:randomUUID(),metric:'leads',title:'Meta controlada',channelId:'',minimum:4,maximum:8,startsOn:'2026-11-01',endsOn:'2026-11-30'};
 const first=await saveGoal(business.id,input);assert.equal((await saveGoal(business.id,input)).id,first.id);const revised=await saveGoal(business.id,{...input,id:randomUUID(),supersedesId:first.id,minimum:6});assert.equal(revised.supersedesId,first.id);assert.equal((await db.commercialTarget.findUniqueOrThrow({where:{id:first.id}})).minimum,4);await assert.rejects(saveGoal(owner.businessId,{...input,id:randomUUID(),supersedesId:revised.id}),/já foi revisada/);await assert.rejects(saveGoal(business.id,{...input,id:randomUUID()}),/sobreposto/);await assert.rejects(saveGoal(business.id,{...input,id:randomUUID(),minimum:9,maximum:8}),/limites/);assert.equal(goalResult((await reportFor(business.id,filters)).source,{...revised,revision:null},at('2026-11-07')),4);
 const review=await saveReview(business.id,owner.userId,{id:randomUUID(),startsOn:'2026-11-02',worked:'Acompanhamento',failed:'Prazo',bottleneck:'Agenda',decisions:'Reorganizar',priorities:'Retomadas',actions:'Revisar tarefas'});const snapshot=JSON.stringify(review.snapshot);
 await db.contact.create({data:{businessId:business.id,name:'Cadastro posterior controlado',channelId:fixture.channels[0].id,createdAt:at('2026-11-03')}});
 assert.equal(JSON.stringify((await db.weeklyReview.findUniqueOrThrow({where:{id:review.id}})).snapshot),snapshot);
 await assert.rejects(db.weeklyReview.update({where:{id:review.id},data:{notes:{}}}),/immutable/);await assert.rejects(db.commercialTarget.update({where:{id:first.id},data:{minimum:2}}),/immutable/);
 await assert.rejects(saveReview(business.id,owner.userId,{id:randomUUID(),startsOn:'2026-11-02',worked:'',failed:'',bottleneck:'',decisions:'',priorities:'',actions:''}),/já possui/);
 console.log('Fase 5: base isolada conferida (4 leads, 2 qualificados, 3 ofertas, 3 novas vendas, 1 renovação; contratado 65000, líquido 13000, estornos 2000, saldo 62000 centavos). Coortes, funil, canal, evidências, isolamento, metas versionadas e revisão imutável aprovados.');
}finally{await db.$disconnect();}
