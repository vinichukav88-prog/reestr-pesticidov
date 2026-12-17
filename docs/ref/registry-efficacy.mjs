import {registrySubstances, registryText} from './registry-core.mjs?v=94e58412f30a73b7';
import {registryCrops} from './registry-crops.mjs?v=94e58412f30a73b7';
import {weeds, weedBasis} from './registry-weeds.mjs?v=94e58412f30a73b7';
import {objects,objectBasis} from './registry-objects.mjs?v=94e58412f30a73b7';
import {actives,productKey,independentTone,median} from './efficacy-overview.mjs?v=94e58412f30a73b7';

import {regulationTargets,targetIssue,purposeOnly} from './regulation-targets.mjs?v=94e58412f30a73b7';

const objectNames=[...objects.values()].filter(o=>!o.filterOnly);
const norm=registryText;
const byName=new Map([...objectNames,...weeds].map(o=>[norm(o.label.split(' / ')[0]),o]));
// Historical links cannot override the current wording, crop or an exclusion.
export function linkedTargetMatches(rule,culture,label){
  if(purposeOnly(rule)||targetIssue(rule))return false;
  const entry=byName.get(norm(label));
  if(!entry)return true;
  if(entry.pattern)return Boolean(objectBasis(rule,entry,new Set([norm(culture)])));
  const match=weedBasis(rule,entry.key);
  return Boolean(match&&!match.includes('некоторые'));
}
const order=new Intl.Collator('ru',{sensitivity:'base',numeric:true});

function mapTargets(rule,culture,index,compatible) {
  const items=regulationTargets(rule);
  if(!items.length)return [];
  const key=norm(culture), catalogue=index.crops.get(key);
  const found=new Map();
  const add=(name,target,group=false)=>{
    const label=target?.name || name;
    const key=norm(label);
    if (!found.has(key)) found.set(key,{name:label,aliases:new Set(),group});
    const entry=found.get(key);
    if (target) entry.aliases.add(target);
    entry.group &&= group;
    return entry;
  };
  if (compatible&&!targetIssue(rule)) for (const id of rule.reference_ids||[]) {
    const scoped={...rule,cultures:[culture]};
    for (const target of index.links.get(id)?.get(key)||[]) {
      if(linkedTargetMatches(scoped,culture,target.name))add(target.name,target,true);
    }
  }
  const isWeed=(/гербицид/i.test(rule.group_name || '')&&!/клоп вредная черепашка|крестоцветные блошки|свекловичн[а-я]+ долгоносик|свекловичная листовая тля/iu.test(rule.target)) || /сорн(?:ые|яки)|двудольные/i.test(rule.target);
  for (const item of items) {
    const part={...rule,cultures:[culture],target:item,parsedTarget:item};
    if (isWeed && /гербицид/i.test(rule.group_name)) part.group_name='Гербицид';
    let matched=false;
    const direct=catalogue?.get(norm(item));
    if (isWeed) {
      if (direct) { add(item,direct); matched=true; }
      for (const weed of weeds) {
        const basis=weedBasis(part,weed.key);
        if (!basis || basis.includes('некоторые')) continue;
        const group=basis.startsWith('По группе');
        const label=weed.label.split(' / ')[0];
        const target=catalogue?.get(norm(label));
        if (target || !group) { add(label,target,group); matched=true; }
      }
    } else {
      const exact=[];
      for (const object of objectNames) {
        const basis=objectBasis(part,object);
        if (!basis || basis.includes('некоторые')) continue;
        const label=object.label.split(' / ')[0];
        const target=catalogue?.get(norm(label));
        const group=basis.startsWith('По группе');
        const entry=add(label,target,group);
        if (!group) exact.push(entry);
        matched=true;
      }
      // Preserve the specific disease and organism, not just the generic parent.
      if(/^.+ (?:корневая гниль|корневые гнили|гниль ягод)$/iu.test(item) && !exact.some(e=>norm(e.name)===norm(item))) {
        add(item,direct);
        continue;
      }
      // Join only synonyms identified unambiguously for this host.
      if (direct && exact.length===1) exact[0].aliases.add(direct);
      else if (direct) add(item,direct);
    }
    // A missing dictionary match must not remove an object from a regulation.
    if (!matched || /некоторые|кроме|исключая|исключени/i.test(item)) add(item,direct);
  }
  return found.values();
}

export function productMatrix(product,edition,index) {
  const compatible=Boolean(index.edition && index.edition===edition.reference_edition);
  // A prior edition can supply references, never replace a current ingredient or strain.
  const ingredients=actives(registrySubstances(product));
  const composition=productKey(ingredients);
  const columns=new Map(), rows=new Map(), seen=new Set(), rules=[];
  for (const rule of product.rules) {
    if(purposeOnly(rule))continue;
    const labels=rule.culture ? registryCrops(rule.culture) : rule.cultures || [];
    // Registry filters may include a parent alongside the actual crop.
    const crops=labels.filter(c=>!labels.some(x=>x.startsWith(c+' ') && norm(x)===norm(rule.culture)));
    const raw=JSON.stringify([rule.culture,rule.target]);
    if (!seen.has(raw)) {rules.push(rule);seen.add(raw);}
    if(!regulationTargets(rule).length)continue;
    for (const culture of crops) {
      const key=norm(culture);
      columns.set(key,culture);
      const id=JSON.stringify([key,rule.target,rule.group_name,rule.reference_ids]);
      if (seen.has(id)) continue;
      seen.add(id);
      for (const {name,aliases,group} of mapTargets(rule,culture,index,compatible)) {
        const object=norm(name);
        if (!rows.has(object)) rows.set(object,{name,cells:new Map()});
        const cells=rows.get(object).cells;
        if (!cells.has(key)) cells.set(key,{records:new Set(),group:true,targets:new Set()});
        const cell=cells.get(key);
        cell.group &&= group;
        cell.targets.add(rule.target);
        for (const target of aliases) {
          cell.heading ??= target.heading;
          for (const r of target.results.get(composition)||[]) cell.records.add(r);
        }
      }
    }
  }
  const votes=[];
  let rated=0;
  for (const row of rows.values()) for (const cell of row.cells.values()) {
    cell.records=[...cell.records];
    if (cell.records.length) {
      rated++;
      const vote=independentTone(cell.records);
      if (vote!=='none') votes.push(vote);
    }
  }
  return {ingredients, columns:[...columns.values()], rows:[...rows.values()].sort((a,b)=>order.compare(a.name,b.name)),
    rules, rated, independent:votes.length, tone:median(votes)};
}
