import {isSafener} from './registry-core.mjs?v=28989526609d61c5';

// In the trial catalogue a named sequence occupies its own column. The
// programme title is never a chemical identifier for a registered product.
export function isTrialProgram(ingredients) {
  return ingredients?.length===1 && /^Программа «(?:.+ → .+|.+ и .+ \((?:порядок не указан|способ сочетания не уточнён)\))»$/u.test(ingredients[0]);
}

// Narrow single-active uses only. Do not infer spectrum from a chemistry or
// HRAC group, the frequency of a rating, or a missing registration for a crop.
// Compare the base name for the listed salts/esters only. Never change the
// substance key in the registry or combine ratings for different formulations.
const grassOnly=new Set([
  'галоксифоп-п','галоксифоп-п-метил','кислоты галоксифоп-п-метила','диклофоп-метил','квизалофоп-п-тефурил','квизалофоп-п-этил',
  'клетодим','клодинафоп-пропаргил','пиноксаден','пропаквизафоп','пропахизафоп',
  'сетоксидим','тралкоксидим','феноксапроп','феноксапроп-п-этил','феноксапроп-этил',
  'флуазифоп','флуазифоп-п','флуазифоп-п-бутил','флуазифоп-бутил',
  'хизалофоп','хизалофоп-п','хизалофоп-п-тефурил','цигалофоп-бутил','цихалофоп-бутил','cyhalofop-butyl','хизалофоп-п-этил','хизалофоп-п-тефурил','циклоксидим',
  'fenoxaprop-p-ethyl','pinoxaden','clethodim','clodinafop-propargyl','quizalofop-p-ethyl'
]);
const broadOnly=new Set([
  '2,4-д','2,4-д кислота','2,4-д кислоты','2,4-дб','2,4-d','2,4-db','мцпа','мцпа кислоты','мцпа кислота','mcpa','mcpb',
  'дикамба','dicamba','дихлорпроп-п','мекопроп','аминопиралид','клопиралид','пиклорам',
  'флуроксипир','флуроксипир-мептил','галауксифен','галауксифен-метил','триклопир',
  'ацифлуорфен','бентазон','бромоксинил','иоксинил','карфентразон','карфентразон-этил',
  'пирафлуфен','пирафлуфен-этил','пиридат','фенмедифам','фомесафен','флутиацет-метил',
  'тифенсульфурон','тифенсульфурон-метил','трибенурон','трибенурон-метил',
  'метсульфурон','метсульфурон-метил','триасульфурон','этаметсульфурон-метил',
  'амидосульфурон','трифлусульфурон','трифлусульфурон-метил','флорасулам','флуметсулам'
]);
export function narrowGroup(ingredients) {
  const base=ingredients.filter(v=>!isSafener(v));
  if(base.length!==1)return;
  const key=base[0].toLowerCase().trim().replace(/[‑–]/g,'-').replace(/([а-я])-[pр]-/g,'$1-п-')
    .replace(/^2,\s*4\s*-\s*/,'2,4-').replace(/\s+\([^()]+\)$/u,'');
  if(grassOnly.has(key))return 'Злаковые';
  if(broadOnly.has(key))return 'Двудольные';
}
export function oppositeSpectrum(ingredients,group) {
  if(group!=='Злаковые'&&group!=='Двудольные')return false;
  const target=narrowGroup(ingredients);
  return !!target&&target!==group;
}

// Keep signed tank treatments separate from their individual ingredients.
// An adjuvant belongs in the conditions and does not expand the crop spectrum.
export function tableSubjects(page,group) {
  const checkSpectrum=page.category==='Сорняки'&&['Двудольные','Злаковые'].includes(group);
  // Equivalent titles can occur under separate source spellings. Collect the
  // entire page before making a column, so later subjects cannot erase earlier ones.
  const rows=[], mixes=new Map();
  for(const subject of page.subjects){
    const opposite=checkSpectrum&&oppositeSpectrum(subject.ingredients,group);
    if(!opposite && !subject.observations.some(o=>o.audit?.tankMix)){rows.push(subject);continue;}
    if(!opposite)rows.push({...subject,observations:subject.observations.filter(o=>!o.audit?.tankMix)});
    for(const o of subject.observations){
      if(o.audit?.adjuvant&&!o.audit.tankMix)continue;
      const title=o.audit?.tankMix || o.tankMix || o.treatment || '';
      // A surfactant alone does not add another herbicide to a narrow active.
      if(opposite && !o.audit?.program && !title.includes('→') &&
         /^[^+]+\s\+\s*(?:ПАВ|ПАР|Тренд[ -]?90|прилипатель|адъювант)(?:\s|,|$)[^+]*$/iu.test(title))continue;
      if(!o.audit?.tankMix && (!opposite || (!o.tankMix&&!/\s\+\s|баковая смесь/iu.test(title))))continue;
      const tank='Баковая смесь · '+title;
      if(!mixes.has(tank))mixes.set(tank,{ingredients:subject.ingredients,tank,ruleIds:[],observations:[]});
      mixes.get(tank).observations.push(o);
    }
  }
  return rows.concat([...mixes.values()]);
}

