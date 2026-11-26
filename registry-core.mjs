import {productNameParts, FORMULATIONS} from './formulation.mjs';

export const registryText = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase('ru')
  .replace(/ё/g,'е').replace(/\s+/g,' ').trim();

const lookalikes={a:'а',c:'с',e:'е',o:'о',p:'р',x:'х',y:'у'};
// Fold attested case variants without stripping endings from arbitrary chemical names.
const substanceCases=new Map([
  ...['азоксистробин','бифентрин','десмедифам','мефеноксам','пираклостробин','пропиконазол',
    'с-метолахлор','седаксан','тебуконазол','фенмедифам','флорасулам','флудиоксонил','флурохлоридон',
    'флутриафол','хлорсульфурон','цимоксанил','антидот изоксадифен-этил','антидот клоквинтосет-мексил',
    'антидот мефенпир-диэтил'].map(name=>[name+'а',name]),
  ['бензиладенина','6-бензиладенин'],
  ['кислоты галоксифоп-п-метила','галоксифоп-П-метил'],
  ['2,4-д кислоты','2,4-Д кислота'],
  ['дикамба кислоты','дикамба кислота'],
  ['глифосат кислоты','глифосат'],
  ['глифосата кислота','глифосат'],
  ['глифосата кислоты','глифосат'],
  ['дикват дибромида','дикват дибромид'],
  ['диквата дибромида','дикват дибромид'],
]);
export function substanceLabel(value){
  const clean=String(value??'').normalize('NFKC').trim().replace(/\s+/g,' ')
    .replace(/\s*[-‐‑–−]\s*/g,'-')
    .replace(/(?<=[а-яё])[aceopxy](?=[а-яё])/giu,c=>lookalikes[c.toLowerCase()]);
  const base=clean.split('(',1)[0].trimEnd();
  const canonical=substanceCases.get(registryText(base));
  const label=canonical?canonical+clean.slice(base.length):clean;
  return label.replace(/\p{L}/u,c=>c.toLocaleUpperCase('ru'));
}
export const substanceKey=value=>registryText(substanceLabel(value));

export function groupRegistryProducts(products){
  const entries=new Map();
  for(const product of products){
    const names=product.substances.map(substanceLabel).filter(name=>name&&!/^антидот(?:а)?(?=$|[\s(:-])/iu.test(name));
    const substances=new Map(names.map(name=>[registryText(name),name]));
    const keys=[...substances.keys()].sort();
    const key=keys.length?`composition:${JSON.stringify(keys)}`:`registration:${product.registration}`;
    if(!entries.has(key))entries.set(key,{key,substances:keys.map(key=>substances.get(key)),products:[]});
    entries.get(key).products.push(product);
  }
  return [...entries.values()];
}

export const registrationKey = value => /^\d{2,5}(?:\([\d,]+\))?-\d{1,2}(?:\([\d,]+\))?-\d{2,7}-\d$/.test(String(value));

export function registryDuplicate(products, candidate, exceptId){
  const incoming=productNameParts(candidate);
  return products.find(p=>{
    if(p.id===exceptId)return false;
    if(p.registration&&candidate.registration)return p.registration===candidate.registration;
    const existing=productNameParts(p);
    return registryText(existing.name)===registryText(incoming.name)&&registryText(existing.formulation)===registryText(incoming.formulation);
  });
}

const texts=new WeakMap();
function indexedText(item,fields){
  if(!texts.has(item))texts.set(item,fields.map(field=>registryText(item[field])).join('\n'));
  return texts.get(item);
}
export function regulationSearch(input){
  const query=registryText(input);
  if(!query)return null;
  const literal=query.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  return new RegExp(literal,'u');
}
export function matchesText(product,rule,pattern){
  return !pattern||pattern.test(indexedText(product,['name','composition','applicant','formulation','info']))||
    pattern.test(indexedText(rule,['culture','target','rate','method','waiting','reentry','group_name']));
}

export function registryMatches(p, filters){
  if(filters.query&&!registryText(p.name).includes(filters.query))return false;
  if(filters.applicant&&!registryText(p.applicant).includes(filters.applicant))return false;
  if(filters.status&&p.status!==filters.status)return false;
  if(filters.group&&!p.groups.includes(filters.group))return false;
  if(filters.substance.size){
    const substances=p.substances.map(substanceKey);
    const matches=filters.substanceMode==='all'
      ? [...filters.substance].every(value=>substances.includes(value))
      : substances.some(value=>filters.substance.has(value));
    if(!matches)return false;
  }
  if(!filters.text&&!filters.culture.size&&!filters.target?.size)return true;
  return p.rules.some(r=>matchesText(p,r,filters.text)&&
    (!filters.group||r.group_name===filters.group)&&
    (!filters.culture.size||r.cultures.some(x=>filters.culture.has(registryText(x))))&&
    (!filters.target?.size||r.targets.some(x=>filters.target.has(registryText(x)))));
}

const liquid=new Set(['ВРК','ВР','ВК','ВКР','ВКЭ','ВКС','ВСК','КС','СК','МКС','ТС','ТПС','КЭ','МЭ','МКЭ','МД','ЭМВ','ВЭ','СЭ','ККР','Ж','ВГР']);
const solid=new Set(['ВДГ','ВГ','ВРГ','ВРП','СП','СТС','СТП','Г','ГР','П','РП','ТАБ']);
export function registryDraft(p, release){
  const formulation=FORMULATIONS.find(form=>registryText(form)===registryText(p.formulation))||p.formulation;
  const groups=new Set();
  for(const group of p.groups){
    const name=registryText(group);
    if(name.includes('гербицид'))groups.add('Гербициды');
    if(name.includes('фунгицид'))groups.add('Фунгициды');
    if(name.includes('инсектицид')||name.includes('акарицид'))groups.add('Инсектициды');
    if(name.includes('десикант')||name.includes('дефолиант'))groups.add('Десиканты и дефолианты');
    if(name.includes('нематицид'))groups.add('Нематициды');
    if(name.includes('родентицид'))groups.add('Родентициды');
    if(name.includes('регулятор'))groups.add('Регуляторы роста');
    if(name.includes('моллюскоцид'))groups.add('Моллюскоциды');
    if(name.includes('репеллент'))groups.add('Репелленты');
    if(name.includes('феромон'))groups.add('Феромоны');
  }
  if(p.rules.some(r=>/^[\d,.–\-\s]+(?:л|кг)\s*\/\s*т(?=\s|\(|$)/u.test(r.rate)&&/сем|клубн/i.test(r.method)))groups.add('Протравители');
  const explicit=new Set();
  for(const r of p.rules){
    const unit=r.rate.match(/^[\d,.–\-\s]+(мл|л|кг|г)\s*(?:\/|на\s)/u)?.[1];
    if(unit)explicit.add(unit==='мл'||unit==='л'?'л':'кг');
  }
  const byForm=liquid.has(formulation)?'л':solid.has(formulation)?'кг':'';
  const unit=explicit.size===1?([...explicit][0]===byForm||!byForm?[...explicit][0]:''):explicit.size===0?byForm:'';
  return {
    registration:p.registration,name:p.name,formulation,ingredients:p.composition,groups:[...groups],unit,pack:null,
    crops:[...new Set(p.rules.map(r=>r.culture))].join('; '),
    rate:[...new Set(p.rules.map(r=>r.rate))].join('; '),note:'',
    source:`Реестр пестицидов ${release.edition.split('-').reverse().join('.')}, стр. PDF ${p.page}`,
  };
}
