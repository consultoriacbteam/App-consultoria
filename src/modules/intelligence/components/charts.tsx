'use client';
import { useState } from 'react';
import { ResponsiveContainer,BarChart,Bar,LineChart,Line,XAxis,YAxis,Tooltip,Legend,CartesianGrid } from 'recharts';
type Row={name:string;[key:string]:string|number|null};
export function Chart({title,rows,series,money=false,line=false}:{title:string;rows:Row[];series:{key:string;label:string}[];money?:boolean;line?:boolean}){
  const [hidden,setHidden]=useState<string[]>([]);
  const colors=['#27675e','#bd8e54','#7186a0'];
  const data=rows.map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,money&&typeof v==='number'?v/100:v])));
  const common=<><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="name" tick={{fontSize:11}}/><YAxis width={64} tick={{fontSize:11}}/><Tooltip/><Legend/></>;
  return <section className="panel intelligence-chart"><h3>{title}</h3><div className="chart-toggles">{series.map(s=><label key={s.key}><input type="checkbox" checked={!hidden.includes(s.key)} onChange={()=>setHidden(hidden.includes(s.key)?hidden.filter(k=>k!==s.key):[...hidden,s.key])}/>{s.label}</label>)}</div><div role="img" aria-label={title} style={{height:260,width:'100%',minWidth:0}}><ResponsiveContainer width="100%" height="100%" minWidth={0}>{line?<LineChart data={data}>{common}{series.filter(s=>!hidden.includes(s.key)).map((s,i)=><Line key={s.key} dataKey={s.key} name={s.label} stroke={colors[i%3]} strokeWidth={2} isAnimationActive={false} connectNulls={false}/>)}</LineChart>:<BarChart data={data}>{common}{series.filter(s=>!hidden.includes(s.key)).map((s,i)=><Bar key={s.key} dataKey={s.key} name={s.label} fill={colors[i%3]} isAnimationActive={false} radius={[3,3,0,0]}/>)}</BarChart>}</ResponsiveContainer></div><details><summary>Ver dados do gráfico{money?' (R$)':''}</summary><div className="intelligence-scroll"><table><thead><tr><th>Período / categoria</th>{series.map(s=><th key={s.key}>{s.label}</th>)}</tr></thead><tbody>{data.map((r,i)=><tr key={i}><td>{r.name}</td>{series.map(s=><td key={s.key}>{r[s.key]===null?'Sem base de cálculo':Number(r[s.key]).toLocaleString('pt-BR',{maximumFractionDigits:2})}</td>)}</tr>)}</tbody></table></div></details></section>;
}
