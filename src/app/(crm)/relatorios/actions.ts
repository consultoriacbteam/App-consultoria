'use server';
import { requireOwner } from '@/server/auth/session';
import { saveGoal,saveReview,IntelligenceError } from '@/modules/intelligence/service';
import { revalidatePath } from 'next/cache';
import type { ActionState } from '@/modules/contacts/validation';
export async function goalAction(_:ActionState,form:FormData):Promise<ActionState>{
  const {business}=await requireOwner();try{await saveGoal(business.id,Object.fromEntries(form));revalidatePath('/','layout');return {error:'',success:'Meta salva; versões anteriores preservadas.'};}catch(e){return {error:e instanceof IntelligenceError?e.message:'Não foi possível salvar a meta. Atualize e tente novamente.'};}
}
export async function reviewAction(_:ActionState,form:FormData):Promise<ActionState>{
  const {business,user}=await requireOwner();try{await saveReview(business.id,user.id,Object.fromEntries(form),business.renewalDays);revalidatePath('/','layout');return {error:'',success:'Revisão salva com uma versão imutável dos indicadores.'};}catch(e){return {error:e instanceof IntelligenceError?e.message:'Não foi possível salvar a revisão. Atualize e tente novamente.'};}
}
