import {independent,summarize} from './efficacy-summary.mjs?v=28989526609d61c5';
import {band,buildCultureMatrices, selectRecords, displayedResult, cellAppearance, rating, sourceKind} from './efficacy-matrix.mjs?v=28989526609d61c5';
import {registryText, substanceKey, isSafener} from './registry-core.mjs?v=28989526609d61c5';
import {isTrialProgram} from './efficacy-spectrum.mjs?v=28989526609d61c5';

export const allCrops = 'Все культуры';
export function actives(names) {
  return names.filter(name=>!isSafener(name));
}
function composition(names) {
  return [...new Set(names.map(substanceKey))].sort().join('\u001f');
}
function entries(map,key,create) {
  if (!map.has(key)) map.set(key,create());
  return map.get(key);
}

// A single sparse index serves the multi-crop view and all product cards.
// Only keep real observations, not the Cartesian product of all axes.
const cache=new WeakMap();
export function overviewIndex(data) {
  if (!cache.has(data)) cache.set(data,buildIndex(data).catch(error=>{cache.delete(data);throw error;}));
  return cache.get(data);
}
async function buildIndex(data) {
  const groups=new Map(), crops=new Map(), links=new Map();
  let lastYield=performance.now();
  for (const [culture,pages] of Map.groupBy(data.pages,p=>p.culture)) {
    const crop=entries(crops,registryText(culture),()=>new Map());
    const tables=buildCultureMatrices({...data,pages},culture,'all');
    for (const [category,table] of Object.entries(tables)) {
      const group=entries(groups,category,()=>({heading:table.heading,rows:new Map(),names:new Map()}));
      const columns=new Set(table.columns);
      for (const row of table.rows) {
        const key=registryText(row.name);
        const target=entries(crop,key,()=>({name:row.name,heading:table.heading,results:new Map()}));
        const merged=entries(group.rows,key,()=>({name:row.name,pairs:new Map()}));
        for (const [name,pair] of row.pairs) {
          if (!columns.has(name) || !displayedResult(pair,true)) continue;
          const ingredients=pair.ingredients || [name];
          const heading=entries(group.names,pair.tank || composition(ingredients),()=>name);
          const cell=entries(merged.pairs,heading,()=>({ingredients,byCrop:new Map()}));
          const records=[...pair.studies,...pair.manufacturers];
          const part=entries(cell.byCrop,culture,()=>({records:[],registered:false, reviews:[]}));
          part.records.push(...records);
          part.registered ||= pair.registered;
          const keyForRegistry=!pair.tank && productKey(ingredients);
          if (keyForRegistry) entries(target.results,keyForRegistry,()=>[]).push(...records);
        }
      }
    }
    for (const page of pages) {
      const key=registryText(page.label);
      const target=crop.get(key) || crop.get(registryText(page.object));
      if (!target) continue;
      crop.set(registryText(page.object),target);
      for(const alias of page.aliases||[])crop.set(registryText(alias),target);
      for (const ref of page.regulations || []) {
        const byCrop=entries(links,ref,()=>new Map());
        entries(byCrop,registryText(culture),()=>new Set()).add(target);
      }
    }
    if (performance.now()-lastYield>35) {
      await new Promise(resolve=>setTimeout(resolve,0));
      lastYield=performance.now();
    }
  }
  return {groups,crops,links,edition:data.edition,productIngredients:data.productIngredients};
}

export function combinedTable(index,category,filter) {
  const group=index.groups.get(category);
  if (!group) return;
  const rows=[],columns=new Set();
  for (const row of group.rows.values()) {
    const pairs=new Map();
    for (const [name,cell] of row.pairs) {
      const byCrop=[];
      const colors=new Set();
      for (const [culture,part] of cell.byCrop) {
        const pair=selectRecords({registered:part.registered, reviews:[]},part.records,filter);
        if (!displayedResult(pair,true)) continue;
        byCrop.push({culture,pair});
        for (const color of cellAppearance(pair,true).bands) if (color!=='none') colors.add(color);
      }
      if (!byCrop.length) continue;
      const bands=tones.filter(c=>colors.has(c));
      const appearance=byCrop.length===1 ? cellAppearance(byCrop[0].pair,true) :
        {bands:bands.length ? bands : ['none'],kind:bands.length>1?'difference':'single'};
      pairs.set(name,{ingredients:cell.ingredients,byCrop,appearance});
      columns.add(name);
    }
    if (pairs.size) rows.push({name:row.name,pairs});
  }
  return {rows,columns:[...columns],heading:group.heading};
}

export function productKey(names) {
  return isTrialProgram(names) ? '' : composition(actives(names));
}
export const tones=['red','yellow','blue','green'];
// Ordinal categories, never fabricated percentages. Even samples take the
// lower central category. A range spanning several bins has no single rank.
export function median(values) {
  const ranks=values.map(v=>tones.indexOf(v)).filter(i=>i>=0).sort((a,b)=>a-b);
  return tones[ranks[Math.floor((ranks.length-1)/2)]] || 'none';
}
export function independentTone(records) {
  const eligible=records.filter(r=>r.comparable!==false&&independent(r));
  const summary=summarize(eligible,rating,band);
  if(summary?.kind==='median')return summary.bands[0];
  return median(eligible.map(r=>{
    const bands=rating(r);
    return bands.length===1 ? bands[0] : 'none';
  }));
}
