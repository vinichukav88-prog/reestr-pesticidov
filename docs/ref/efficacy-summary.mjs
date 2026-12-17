import {sourceKind} from './efficacy-sources.mjs?v=6cb3064098909828';

const independentTypes=new Set(['guide','government_guide','official','expert','extension','university','university_extension','review','rosselhozcenter','regulator','regulatory']);
export function independent(r){
  if (/^(onhub-label-|on-pest-)/.test(r.o?.source))return false;
  return sourceKind(r.source)==='study'||independentTypes.has(r.source?.type);
}
const number=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:4});
export const percent=n=>number.format(n)+' %';
const normal=s=>String(s||'').toLowerCase().replaceAll('ё','е').replace(/\s+/g,' ').trim();
const ordered=['red','yellow','blue','green'];
const categoryNames=['Неэффективен','Низкая','Средняя','Высокая'];

export function exactPercent(record){
  if(record.comparable===false||record.o.comparison==='active_benchmark')return;
  const value=record.o.value;
  const m=typeof value==='number'?null:String(value).trim().match(/^([−-]?\d+(?:[.,]\d+)?)\s*%$/u);
  const n=typeof value==='number'?value:m?Number(m[1].replace(',','.').replace('−','-')):NaN;
  // A negative change can be real. Never clip an increase in damage to zero.
  if(Number.isFinite(n)&&n<=100)return n;
}
const direct=/^(?:биологическая|техническая) эффективность(?:\s|,|$)/u;
function tier(r){
  if(!independent(r))return sourceKind(r.source)==='manufacturer'?4:3;
  if(r.o.audit?.assay||['lab','laboratory','bioassay','controlled'].includes(r.source.type))return 1;
  return sourceKind(r.source)==='study'?0:2;
}
function stable(a,b){
  const k=r=>[r.o.source,r.o.fullTableCell,r.o.metric,r.o.treatment,r.o.conditions,r.o.value].join('\u001f');
  return k(a).localeCompare(k(b),'ru');
}
const med=sorted=>(sorted[(sorted.length-1)>>1]+sorted[sorted.length>>1])/2;

// Used both by the registry and the large efficacy tables. A summary is a view,
// never an observation. Its value must never be attributed to an original source.
export function summarize(records,rating,band){
  if(!records.length)return;
  if(records.length===1){
    const primary=records[0];
    return {primary,bands:rating(primary),kind:primary.comparable===false?'context':'single'};
  }
  const usable=records.filter(r=>r.comparable!==false&&rating(r).length);
  if(!usable.length){
    return {primary:[...records].sort(stable)[0],bands:[],kind:'context'};
  }
  const priority=usable.reduce((n,r)=>Math.min(n,tier(r)),Infinity);
  const matching=usable.filter(r=>tier(r)===priority);
  // Do not give a trial extra weight by counting the reported multi-year
  // mean and its individual years together. All remain in the details.
  const pool=matching.filter(r=>!r.o.audit?.aggregate || !matching.some(other=>
    !other.o.audit?.aggregate && r.o.source===other.o.source &&
    r.o.treatment===other.o.treatment && r.o.metric===other.o.metric &&
    r.o.audit.timing===other.o.audit?.timing));
  const groups=new Map();
  for(const r of pool){
    const n=exactPercent(r);
    if(n==null)continue;
    const metric=normal(r.o.metric).replace(/\s*,?\s*%$/,'');
    // Unknown endpoints are kept separate even when the value looks like a percentage.
    if(!metric||/^(?:результат в условиях источника|испытания|оценка по шкале источника|данные производителя|отдельный опыт)$/u.test(metric))continue;
    const key=JSON.stringify([metric,r.o.comparison||'']);
    if(!groups.has(key))groups.set(key,{metric,entries:[]});
    groups.get(key).entries.push({r,n});
  }
  const ranked=[...groups.values()].sort((a,b)=>Number(direct.test(b.metric))-Number(direct.test(a.metric))
    ||b.entries.length-a.entries.length||a.metric.localeCompare(b.metric,'ru'));
  const [group,second]=ranked;
  const tie=second&&direct.test(group.metric)===direct.test(second.metric)&&group.entries.length===second.entries.length;
  if(group && !tie){
    const entries=group.entries.sort((a,b)=>a.n-b.n||stable(a.r,b.r));
    const values=entries.map(e=>e.n);
    const value=med(values),members=entries.map(e=>e.r);
    const primary=members[(members.length-1)>>1];
    return {kind:members.length>1?'median':'single',primary,members,value,metric:primary.o.metric,
      min:values[0],max:values.at(-1),bands:[value<0?'red':band(value)]};
  }
  const bands=ordered.filter(c=>pool.some(r=>rating(r).includes(c)));
  const primary=pool.sort(stable)[0];
  if(pool.length===1)return {primary,bands,kind:'single'};
  if(!groups.size && bands.length===1) return {primary,bands,kind:'grade',label:categoryNames[ordered.indexOf(bands[0])]};
  return {primary,bands,kind:'mixed',label:groups.size?'Разные показатели':'Разные оценки'};
}
export function summaryLabel(summary,fallback){
  if(summary?.kind==='median')return 'Медиана '+percent(summary.value);
  if(summary?.kind==='context')return 'См. условия';
  return summary?.label||fallback;
}

