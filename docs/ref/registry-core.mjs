import {targetIssue} from './regulation-targets.mjs?v=6cb3064098909828';
import {productNameParts, FORMULATIONS} from './formulation.mjs?v=6cb3064098909828';

export const registryText = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase('ru')
  .replace(/ё/g,'е').replace(/\s+/g,' ').trim();

const lookalikes={a:'а',c:'с',e:'е',o:'о',p:'р',x:'х',y:'у'};
// Fold attested case variants without stripping endings from arbitrary chemical names.
const substanceCases=new Map([
  ...['азоксистробин','бифентрин','десмедифам','мефеноксам','пираклостробин','пропиконазол',
    'с-метолахлор','седаксан','тебуконазол','фенмедифам','флорасулам','флудиоксонил','флурохлоридон',
    'флутриафол','хлорсульфурон','цимоксанил','антидот изоксадифен-этил','антидот клоквинтосет-мексил',
    'антидот мефенпир-диэтил'].map(name=>[name+'а',name]),
  ['триэтаноламмониевая соль ортокрезоксиуксусной кислоты','ортокрезоксиуксусной кислоты триэтаноламмониевая соль'],
  ['медь оксихлорид','меди оксихлорид'],['6-бензиламинопурин','6-бензиладенин'],
  ['2-хлорэтилфосфоновая кислота','этефон'],
  ['дифеноноконазол','дифеноконазол'],['флудиоксанил','флудиоксонил'],['протиоконазала','протиоконазол'],
  ['меди гидроокись','меди гидроксид'],['меди хлорокись','меди оксихлорид'],['хлорокись меди','меди оксихлорид'],
  ['гиббереллиновые кислоты а4','гиббереллиновая кислота А4'],
  ['бензиладенина','6-бензиладенин'],
  ['галоксифоп-р-метил','галоксифоп-П-метил'],
  ['кислоты галоксифоп-п-метила','галоксифоп-П-метил'],
  ['2,4-д кислоты','2,4-Д кислота'],
  ['дикамба кислоты','дикамба кислота'],
  ['глифосат кислоты','глифосат'],
  ['глифосата кислота','глифосат'],
  ['глифосата кислоты','глифосат'],
  ['дикват дибромида','дикват дибромид'],
  ['диквата дибромида','дикват дибромид'],
  ['пропамокарб-гидрохлорид','пропамокарб гидрохлорид'],
  ['йодосульфуронметил-натрия','йодосульфурон-метил-натрий'],
  ['йодосульфурон-метил-натрия','йодосульфурон-метил-натрий'],
]);
export function substanceLabel(value){
  let clean=String(value??'').normalize('NFKC').trim().replace(/\s+/g,' ')
    .replace(/\s*[-‐‑–—−]\s*/g,'-').replace(/^антидот(?:а)?[- :]+/iu,'антидот ')
    .replace(/(?<=[а-яё])[aceopxy](?=[а-яё])/giu,c=>lookalikes[c.toLowerCase()]);
  if(clean.endsWith(')')&&clean.split(')').length===clean.split('(').length+1)clean=clean.slice(0,-1);
  const base=clean.split('(',1)[0].trimEnd();
  const canonical=substanceCases.get(registryText(base));
  const label=canonical?canonical+clean.slice(base.length):clean;
  return label.replace(/^(2,4-д|дикамба) кислота (?=\()/iu,'$1 ')
    .replace(/^2,4-д \(470 г\/л 2,4-д \(2-этилгексиловый эфир\)\)$/iu,'2,4-Д (2-этилгексиловый эфир)')
    .replace(/^2,4-д \(сложный 2-этилгексиловый эфир\)$/iu,'2,4-Д (2-этилгексиловый эфир)')
    .replace(/^дикамба \(диметиламинные соли\)$/iu,'Дикамба (диметиламинная соль)')
    .replace(/^(дикамба|клопиралид) \((?:сложный )?2-этилгексиловы(?:й эфир|е эфиры)\)$/iu,'$1 (2-этилгексиловый эфир)')
    .replace(/^6 мг\/диспенсер (?=\(E,Z\)-3,8-тетрадекадиен-1-ил-ацетата$)/iu,'')
    .replace(/^дикват дибромид(?: \(\d+(?:[.,]\d+)? г\/л в пересчете на дикват ион\))?$/iu,'Дикват (дибромид)')
    .replace(/^мцпа кислоты \(смесь диметиламинной, калиевой, натриевой солей\)$/iu,'МЦПА (калиевая, натриевая и диметиламинная соли)')
    .replace(/^мцпа кислоты (?=\()/iu,'МЦПА ')
    .replace(/^(2,4-д|дикамба) кислота$/iu,'$1')
    .replace(/^ортокрезоксиуксусной кислоты \(триэтаноламмониевая соль\)$/iu,'Ортокрезоксиуксусной кислоты триэтаноламмониевая соль')
    .replace(/^(Bacillus|Beauveria|Pseudomonas|Streptomyces|Trichoderma)(?=subtilis|thuringiensis|bassiana|aureofaciens|fluorescens|rimosus|sp\.|reesei|atroviride|longibrachiatu)/iu,'$1 ')
    .replace(/longibrachiatu m/iu,'longibrachiatum')
    .replace(/(, штамм)(?=[А-ЯЁA-Z])/iu,'$1 ')
    .replace(/\p{L}/u,c=>c.toLocaleUpperCase('ru'));
}
export const substanceKey=value=>registryText(substanceLabel(value));

export const isSafener=name=>/^(?:антидот(?:\s|-)|мефенпир-диэтил$|клоквинтосет-мексил$|изоксадифен-этил$|ципросульфамид$|фурилазол$)/iu.test(name);

export function registryComposition(product){
  // A few printed amounts repeat the identical unit. Preserve the original in the source block.
  return String(product.composition??'').replace(/(\d\s+)((?:мкг|мг|кг|г|мл)\/(?:мл|кг|г|л))(?:\s+\2)+(?=\s)/giu,'$1$2');
}

const compositionCache=new WeakMap();
const amountPattern=/^((?:не менее\s+)?\d+(?:[.,]\d+)?(?:\s*[-–]\s*\d+(?:[.,]\d+)?)?(?:\s*[×хx]\s*10)?(?:[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+|\^[-+]?\d+)?(?:\s*\([\d.,]+\))?)\s*(%|(?:мкг|мг|г|кг|мл|кое|спор|живых клеток и спор)\s*\/\s*(?:диспенсер|см³|см3|кг|мл|л|г))\s+(.+)$/iu;
function decimalAmount(raw){
  if(!/^\d+(?:[.,]\d+)?$/.test(raw))return raw.toLowerCase().replaceAll(',','.').replace(/[хx]/gu,'×').replace(/\s/g,'');
  return raw.replace(',','.').replace(/^0+(?=\d)/,'').replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,'');
}
// Express metric ratios in matching dimensions. A mass fraction and a mass per litre
// remain distinct; the source supplies no density or basis for an unqualified percent.
const metricUnits={мкг:['масса',-6],мг:['масса',-3],г:['масса',0],кг:['масса',3],
  мл:['объём',-3],л:['объём',0],диспенсер:['диспенсер',0]};
function strength(raw,unit){
  const amount=decimalAmount(raw);
  const [top,bottom]=unit.split('/').map(x=>metricUnits[x]);
  if(!top||!bottom||!/^\d+(?:\.\d+)?$/.test(amount))return [amount,unit];
  const [whole,decimal='']=amount.split('.');
  const digits=(whole+decimal).replace(/^0+/,''), significant=digits.replace(/0+$/,'');
  const exponent=top[1]-bottom[1]-decimal.length+digits.length-significant.length;
  return [significant?significant+'e'+exponent:'0',top[0]+'/'+bottom[0]];
}
function compositionParts(text){
  const parts=[];
  let depth=0,start=0;
  for(let i=0;i<text.length;i++){
    if(text[i]==='(')depth++;
    else if(text[i]===')')depth=Math.max(0,depth-1);
    else if(text[i]==='+'&&!depth&&text[i-1]!=='^'){
      parts.push(text.slice(start,i));
      start=i+1;
    }
  }
  return [...parts,text.slice(start)];
}
function compositionOf(product){
  if(compositionCache.has(product))return compositionCache.get(product);
  const paired=(product.substances||[]).some(n=>/^гиббереллиновые кислоты а4$/iu.test(n));
  const component=raw=>paired&&/^а7$/iu.test(raw)?'Гиббереллиновая кислота А7':substanceLabel(raw);
  const headings=(product.substances||[]).map(component).filter(Boolean);
  const layout=s=>registryText(s).replace(/\s/g,'').replace(/[‐‑–—−]/g,'-');
  const terms=new Map(headings.map(name=>[layout(name),name]));
  for(const raw of product.substances||[])terms.set(layout(raw),component(raw));
  const amounts=[], ingredients=new Map();
  let complete=true;
  // Keep each amount with its ingredient. Do not infer strength from formulation or from
  // a different salt, or turn an exponent in a microbial titre into a decimal quantity.
  const parts=compositionParts(product.composition||'');
  for(const part of parts){
    const match=part.trim().match(amountPattern);
    if(!match){complete=false;continue;}
    const unit=match[2].toLowerCase().replace(/\s/g,'');
    const rawName=match[3].replace(/^(г\s*\/\s*(?:кг|л))\s+/iu,(prefix,repeated)=>repeated.toLowerCase().replace(/\s/g,'')===unit?'':prefix);
    const descriptor=rawName.match(/^(?:споры|грибов|изолята\s+мг\s*\/\s*л)\s+/iu)?.[0]||'';
    const heading=terms.get(layout(rawName))||terms.get(layout(substanceLabel(rawName)))||
      (descriptor&&terms.get(layout(rawName.slice(descriptor.length))));
    const name=heading||substanceLabel(rawName);
    const id=substanceKey(name);
    if(ingredients.has(id)||!heading||/^\d+\s*(?:мг|г)\s*\//iu.test(rawName))complete=false;
    ingredients.set(id,name);
    amounts.push([id,...strength(match[1],unit),registryText(descriptor)]);
  }
  // Section headings remain authoritative for unquantified or biologically expressed ingredients.
  const names=new Map(headings.map(name=>[substanceKey(name),name]));
  // The printed mixture heading may end in a cut-off word (e.g. «магни»).
  // Replace only a unique prefix supported by the fully quantified composition.
  if(amounts.length===parts.length){
    for(const id of names.keys()){
      if(!ingredients.has(id)&&id.length>=4&&[...ingredients.keys()].filter(other=>other.startsWith(id)).length===1)names.delete(id);
    }
  }
  if(names.has('baci')&&[...ingredients.keys()].some(k=>k.startsWith('bacillus')))names.delete('baci');
  for(const [id,name] of ingredients)names.set(id,name);
  // A single amount for two components does not specify their individual strengths.
  if(names.delete('гиббереллиновые кислоты а4, а7')){
    for(const code of ['А4','А7'])names.set('гиббереллиновая кислота '+code.toLowerCase(),'Гиббереллиновая кислота '+code);
    complete=false;
  }
  for(const [id,name] of names){
    const items=name.split(/,\s*(?=(?:Bacillus subtilis|Trichoderma harzianum), штамм )/iu);
    if(items.length<2)continue;
    names.delete(id);
    for(const item of items)names.set(substanceKey(item),item);
    complete=false;
  }
  const quantified=complete&&amounts.length&&amounts.length===names.size
    ? amounts.sort((a,b)=>a[0].localeCompare(b[0],'ru')) : null;
  const strict=quantified&&product.formulation?JSON.stringify([registryText(product.formulation),quantified]):null;
  const value={names:[...names.values()],strict,ingredientsKey:quantified?JSON.stringify(quantified):null};
  compositionCache.set(product,value);
  return value;
}
export const registrySubstances=p=>compositionOf(p).names;
export const registryIngredientsKey=p=>compositionOf(p).ingredientsKey;
export const registryIngredientLines=p=>compositionParts(registryComposition(p)).map(part=>part.trim()).filter(Boolean);
export const sameFullComposition=members=>{
  const key=compositionOf(members[0]).strict;
  return Boolean(key)&&members.every(p=>compositionOf(p).strict===key);
};

export function groupRegistryProducts(products,fullAnalogs=false){
  const entries=new Map();
  for(const product of products){
    const composition=compositionOf(product);
    const names=composition.names.filter(name=>!isSafener(name));
    const substances=new Map(names.map(name=>[registryText(name),name]));
    const keys=[...substances.keys()].sort();
    const signature=fullAnalogs?composition.strict:keys.length&&JSON.stringify(keys);
    const key=signature?(fullAnalogs?'analog:':'composition:')+signature:`registration:${product.registration}`;
    if(!entries.has(key))entries.set(key,{key,substances:keys.map(key=>substances.get(key)),products:[]});
    entries.get(key).products.push(product);
  }
  return [...entries.values()];
}

export const registrationKey = value => /^\d{2,5}(?:\([\d,]+\))?-\d{1,2}(?:\([\d,]+\))?-\d{2,7}-\d$/.test(String(value));

export function registryDuplicate(products, candidate, exceptId){
  const incoming=productNameParts(candidate);
  const tradeKey=value=>registryText(value).replace(/[«»„“”"]/g,'').replace(/\s*[-‐‑–—−]\s*/g,'-').trim();
  if(candidate.registration){
    const linked=products.filter(p=>p.id!==exceptId&&p.registration===candidate.registration);
    if(linked.length)return linked.find(p=>tradeKey(productNameParts(p).name)===tradeKey(incoming.name))||linked[0];
  }
  return products.find(p=>{
    if(p.id===exceptId)return false;
    if(p.registration&&candidate.registration)return p.registration===candidate.registration;
    const existing=productNameParts(p);
    return tradeKey(existing.name)===tradeKey(incoming.name)&&registryText(existing.formulation)===registryText(incoming.formulation);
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

const selectedAny=(list,values)=>!values?.size||list?.some(x=>values.has(registryText(x)));
const insecticideSections=new Set(['Инсектицид (акарицид)','Инсектицид (акарицид), фунгицид']);
export function registryFilterGroup(section){
  return insecticideSections.has(section)?'Инсектицид':section;
}
export function hasRegistryGroup(product,group){
  return product.groups.some(section=>registryFilterGroup(section)===group);
}
export function ruleMatches(p,r,filters){
  return matchesText(p,r,filters.text)&&(!filters.group||registryFilterGroup(r.group_name)===filters.group)&&
    selectedAny(r.cultures,filters.culture)&&selectedAny(r.targets,filters.target)&&
    selectedAny(r.methods,filters.method)&&(!filters.ruleIds||filters.ruleIds.has(r.id));
}

export function registryMatches(p, filters){
  if(filters.query&&!registryText(p.name).includes(filters.query))return false;
  if(filters.applicant&&!registryText(p.applicant).includes(filters.applicant))return false;
  if(filters.status&&p.status!==filters.status)return false;
  if(filters.group&&!hasRegistryGroup(p,filters.group))return false;
  if(!selectedAny(p.hazard_bees,filters.bees)||!selectedAny(p.hazard_human,filters.human))return false;
  if(filters.substance.size){
    const substances=registrySubstances(p).map(substanceKey)
      .filter(id=>!isSafener(id)||filters.substance.has(id));
    const matches=filters.substanceMode==='exact'
      ? substances.length===filters.substance.size && substances.every(value=>filters.substance.has(value))
      : filters.substanceMode==='all'
      ? [...filters.substance].every(value=>substances.includes(value))
      : substances.some(value=>filters.substance.has(value));
    if(!matches)return false;
  }
  if(!filters.text&&!filters.culture.size&&!filters.target?.size&&!filters.method?.size&&!filters.ruleIds)return true;
  return p.rules.some(r=>ruleMatches(p,r,filters));
}

const currentRuleIndex=new WeakMap();
export function resolveEvidenceRules(edition,sourceEdition,requested){
  if(!sourceEdition||edition.reference_edition!==sourceEdition)return null;
  if(!currentRuleIndex.has(edition)){
    const index=new Map();
    for(const p of edition.products){
      if(p.status!=='Действует')continue;
      for(const rule of p.rules)for(const ref of rule.reference_ids||[]){
        if(!index.has(ref))index.set(ref,[]);
        index.get(ref).push(rule.id);
      }
    }
    currentRuleIndex.set(edition,index);
  }
  const index=currentRuleIndex.get(edition),ids=new Set();
  let missing=0;
  for(const ref of new Set(requested)){
    const matches=index.get(ref);
    if(!matches)missing++;
    else for(const id of matches)ids.add(id);
  }
  return {ids,missing};
}

// Physical forms and default rate units are defined on pp. 3–4 of the register.
const liquid=new Set(['ВРК','ВР','ВК','ВКР','ВКЭ','ВКС','ВСК','КС','СК','МКС','ТС','ТПС','КЭ','МЭ','МКЭ','МД','ЭМВ','ВЭ','СЭ','ККР','Ж','ВГР','ГР','КМЭ','КНЭ','МК','МСК','ММЭ','ТКС','КОЛР','ФЛО','Р','ВС']);
const solid=new Set(['ВДГ','ВГ','ВРГ','ВРП','СП','СТС','СТП','Г','П','РП','ТАБ','ТБ','КРП','МБ']);
function formUnit(formulation){
  const units=String(formulation??'').toUpperCase().split(/\s*,\s*/).map(f=>liquid.has(f)?'л':solid.has(f)?'кг':'');
  return units.every(u=>u===units[0])?units[0]:'';
}
export function rateUnitNote(p,r){
  if(!/^\s*\d+(?:[.,]\d+)?(?:\s*[-–—]\s*\d+(?:[.,]\d+)?)?\s*(?:\([А-ЯA-Z ,]+\))?\s*$/iu.test(r.rate))return '';
  const unit=formUnit(p.formulation);
  if(!unit)return 'Единицу уточнить по PDF';
  if(!r.methods?.length||r.methods.some(m=>['Требует проверки','Не указано'].includes(m)))return 'Единицу уточнить по PDF';
  const dressing=r.methods.includes('Обработка семян (протравливание)');
  if(dressing&&r.methods.some(m=>['Опрыскивание в период вегетации','Внесение в почву','Полив'].includes(m)))return 'Единицу уточнить по PDF';
  if(!dressing&&!r.methods.some(m=>['Опрыскивание','Обработка почвы','Внесение в почву','Обработка растений в период вегетации'].includes(m)))return 'Единицу уточнить по PDF';
  if(r.methods.some(m=>['Фумигация','Обработка при хранении','Обработка посадочного материала','Обработка плодов'].includes(m)))return 'Единицу уточнить по PDF';
  return unit+(dressing?'/т':'/га')+' по предисловию, стр. 3';
}

export function registryWarnings(product){
  const warnings=[...new Set(product.rules.map(r=>targetIssue(r)&&targetIssue(r)+' (стр. '+r.page+'). Сверьте с PDF.').filter(Boolean))];
  if(/\d+\s*мг\/диспенсер\s+\d+\s*мг\/диспенсер/iu.test(product.composition))warnings.push('Две дозировки подряд в графе состава. Сверьте состав с PDF.');
  if(product.substances?.some(n=>/^f7$/i.test(n)))warnings.push('В исходном составе указано «F7». Расшифровка требует сверки с заявителем.');
  if(product.rules.some(r=>r.group_name==='Гербицид'&&/клоп вредная черепашка|крестоцветные блошки|свекловичн[а-я]+ долгоносик/iu.test(r.target)))
    warnings.push('Требует проверки: в разделе «Гербицид» для этой регистрации указаны насекомые. Сверьте раздел и объекты по PDF.');
  if(product.rules.some(r=>r.method&&r.target===r.method))
    warnings.push('В исходном PDF текст вредного объекта повторён в графе способа обработки.');
  return warnings;
}

function priceRuleNotes(p){
  // A single product can have hundreds of rows; keep the crop/rate link compact for Excel.
  const rates=new Map();
  for(const r of p.rules){
    const label=[r.culture,r.rate,rateUnitNote(p,r)].filter(Boolean).join(' · ');
    if(!rates.has(label))rates.set(label,new Set());
    rates.get(label).add(r.page||p.page);
  }
  return [...rates].map(([label,pages])=>label+' · PDF, стр. '+[...pages].sort((a,b)=>a-b).join(', ')).join('\n');
}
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
  if(p.rules.some(r=>r.methods?.includes('Обработка семян (протравливание)')||(/^[\d,.–\-\s]+(?:л|кг)\s*\/\s*т(?=\s|\(|$)/u.test(r.rate)&&/сем|клубн/i.test(r.method))))groups.add('Протравители');
  const explicit=new Set();
  for(const r of p.rules){
    const unit=r.rate.match(/^[\d,.–—\-\s]+(мл|л|кг|мг|г)(?=\s*\/|\s*на\s|\s*\()/u)?.[1];
    if(unit)explicit.add(unit==='мл'||unit==='л'?'л':'кг');
  }
  const byForm=formUnit(formulation);
  const unit=explicit.size===1?([...explicit][0]===byForm||!byForm?[...explicit][0]:''):explicit.size===0?byForm:'';
  return {
    registration:p.registration,name:p.name,formulation,ingredients:registryComposition(p),groups:[...groups],unit,pack:null,
    crops:[...new Set(p.rules.map(r=>r.culture))].join('; '),
    rate:[...new Set(p.rules.map(r=>r.rate))].join('; '),
    note:priceRuleNotes(p),
    source:`Реестр пестицидов ${release.edition.split('-').reverse().join('.')}, стр. PDF ${p.page}`,
  };
}
