import { z } from 'zod';
import { db } from '@/server/db/client';
import { goalMetrics, reportFor } from './report';
import { DAY } from './period';
import { parseLocalDate, localInput } from '@/modules/contacts/validation';
import type { Prisma } from '@/generated/prisma/client';
export class IntelligenceError extends Error {}
const targetSchema=z.object({id:z.uuid(),supersedesId:z.union([z.uuid(),z.literal('')]).optional(),metric:z.enum(Object.keys(goalMetrics) as [keyof typeof goalMetrics,...(keyof typeof goalMetrics)[]]),title:z.string().trim().max(120),channelId:z.union([z.uuid(),z.literal('')]),minimum:z.coerce.number().finite().min(0).max(100000000),maximum:z.coerce.number().finite().min(0).max(100000000),startsOn:z.iso.date(),endsOn:z.iso.date()});
export async function saveGoal(businessId:string,input:unknown){
  const parsed=targetSchema.safeParse(input);if(!parsed.success)throw new IntelligenceError('Preencha a meta, os valores e as datas corretamente.');
  const d=parsed.data,money=d.metric.endsWith('_cents'),min=money?Math.round(d.minimum*100):d.minimum,max=money?Math.round(d.maximum*100):d.maximum;
  if(max>2147483647||min>max||d.startsOn>d.endsOn||(!money&&d.metric!=='share'&&(!Number.isInteger(min)||!Number.isInteger(max)))||(d.metric==='share'&&(!d.channelId||max>100)))throw new IntelligenceError('Confira os limites e o período da meta; participação exige canal e valores até 100%.');
  if(d.metric==='share'&&(!Number.isInteger(min)||!Number.isInteger(max)))throw new IntelligenceError('Utilize percentuais inteiros nas metas de participação.');
  const startsOn=new Date(d.startsOn),endsOn=new Date(d.endsOn),periodDays=Math.round((endsOn.getTime()-startsOn.getTime())/DAY)+1;
  if(periodDays>1096)throw new IntelligenceError('O período máximo da meta é de três anos.');
  return db.$transaction(async tx=>{
    await tx.$queryRaw`SELECT id FROM "Business" WHERE id = ${businessId} FOR NO KEY UPDATE`;
    const exists=await tx.commercialTarget.findFirst({where:{id:d.id,businessId}});if(exists)return exists;
    if(d.channelId&&!await tx.acquisitionChannel.findFirst({where:{id:d.channelId,businessId}}))throw new IntelligenceError('Canal não pertence ao negócio.');
    if(d.supersedesId){const old=await tx.commercialTarget.findFirst({where:{id:d.supersedesId,businessId},include:{revision:true}});if(!old||old.revision)throw new IntelligenceError('A meta já foi revisada. Atualize a página.');if(old.startsOn?.getTime()!==startsOn.getTime()||old.endsOn?.getTime()!==endsOn.getTime()||old.metric!==d.metric||old.channelId!==(d.channelId||null))throw new IntelligenceError('Para outro período ou indicador, crie uma nova meta.');}
    const overlap=await tx.commercialTarget.findFirst({where:{businessId,metric:d.metric,channelId:d.channelId||null,startsOn:{lte:endsOn},endsOn:{gte:startsOn},revision:null,...(d.supersedesId?{id:{not:d.supersedesId}}:{})}});
    if(overlap)throw new IntelligenceError('Já existe uma meta deste indicador e canal com período sobreposto.');
    return tx.commercialTarget.create({data:{id:d.id,businessId,metric:d.metric,title:d.title||null,channelId:d.channelId||null,minimum:min,maximum:max,startsOn,endsOn,periodDays,supersedesId:d.supersedesId||null}});
  });
}
export const reviewQuestions={worked:'O que funcionou?',failed:'O que não funcionou?',bottleneck:'Qual foi o principal gargalo?',decisions:'Quais decisões foram tomadas?',priorities:'Quais serão as prioridades da próxima semana?',actions:'Quais ações precisam ser executadas?'};
export async function saveReview(businessId:string,actorId:string,input:Record<string,unknown>,renewalDays=7){
  const schema=z.object({id:z.uuid(),startsOn:z.iso.date(),...Object.fromEntries(Object.keys(reviewQuestions).map(k=>[k,z.string().trim().max(4000)]))});
  const parsed=schema.safeParse(input);if(!parsed.success)throw new IntelligenceError('Confira a semana e os textos (até 4.000 caracteres por campo).');
  const start=parseLocalDate(String(parsed.data.startsOn))!,now=new Date();
  if(new Date(start.getTime()-3*3600000).getUTCDay()!==1||start>now)throw new IntelligenceError('Escolha a segunda-feira de uma semana já iniciada.');
  const end=new Date(start.getTime()+6*DAY),to=localInput(end>now?now:end,true);
  const r=await reportFor(businessId,{period:'custom',from:String(parsed.data.startsOn),to},renewalDays,now);
  // For an ongoing week compare the same elapsed number of days one week earlier.
  const prev=await reportFor(businessId,{period:'custom',from:localInput(new Date(start.getTime()-7*DAY),true),to:localInput(new Date(parseLocalDate(to)!.getTime()-7*DAY),true)},renewalDays,now);
  const notes=Object.fromEntries(Object.keys(reviewQuestions).map(k=>[k,input[k]||'']));
  const snapshot=JSON.parse(JSON.stringify({version:1,cutoff:now.toISOString(),partial:end.getTime()+DAY>now.getTime(),period:r.current.period,previousPeriod:prev.current.period,metrics:r.current.metrics,previousMetrics:prev.current.metrics,losses:r.current.losses,alerts:r.current.alerts})) as Prisma.InputJsonValue;
  return db.$transaction(async tx=>{
    await tx.$queryRaw`SELECT id FROM "Business" WHERE id = ${businessId} FOR NO KEY UPDATE`;
    const existing=await tx.weeklyReview.findFirst({where:{businessId,startsOn:new Date(String(parsed.data.startsOn))}});
    if(existing){if(existing.id===parsed.data.id)return existing;throw new IntelligenceError('Esta semana já possui uma revisão preservada no histórico.');}
    return tx.weeklyReview.create({data:{id:String(parsed.data.id),businessId,actorId,startsOn:new Date(String(parsed.data.startsOn)),endsOn:new Date(localInput(end,true)),snapshot,notes:notes as Prisma.InputJsonValue}});
  });
}
