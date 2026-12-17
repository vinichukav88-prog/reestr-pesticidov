import {registryText} from './registry-core.mjs?v=94e58412f30a73b7';
import {weeds} from './registry-weeds.mjs?v=94e58412f30a73b7';
import {allCrops} from './efficacy-overview.mjs?v=94e58412f30a73b7';
import {displayedResult, selectRecords} from './efficacy-matrix.mjs?v=94e58412f30a73b7';
import {organizeColumns} from './efficacy-families.mjs?v=94e58412f30a73b7';
import {bilingualName, russianName} from './efficacy-names.mjs?v=94e58412f30a73b7';

const collator = new Intl.Collator('ru', {numeric:true});
const cycles = new Map();
for (const weed of weeds) {
  for (const label of weed.label.split(' / ')) cycles.set(registryText(label),weed.cycle);
}

export function objectChoices(index) {
  const choices = [];
  for (const [type, group] of index.groups) {
    const category = group.heading === 'Вид сорняка' ? 'Сорняки' : type;
    for (const [key,row] of group.rows) {
      if (!row.pairs.size) continue;
      // An unknown life cycle must not be inferred from a similar name.
      const cycle = cycles.get(key) || cycles.get(registryText(russianName(row.name))) || 'Не указан';
      choices.push({key,category,type,cycle,label:bilingualName(row.name)});
    }
  }
  return choices.sort((a,b)=>collator.compare(a.label,b.label));
}

// Reuse the crop-qualified records and the same scoring rules as combinedTable.
// Each matrix is temporary, including the maps that organizeColumns can rename.
export function objectMatrix(index, type, key, {
  crop=allCrops, source='all', order='many', hideRows=true, hideColumns=true, crops=[]
}={}) {
  const group=index.groups.get(type);
  const row=group?.rows.get(key);
  if (!row) return {rows:[],columns:[]};
  const counts=new Map(), pairs=new Map();
  for (const [name,cell] of row.pairs) {
    const results=new Map();
    for (const [culture,part] of cell.byCrop) {
      if (crop!==allCrops && culture!==crop) continue;
      if (!counts.has(culture)) counts.set(culture,0);
      const pair=selectRecords({registered:part.registered,reviews:[]},part.records,source);
      if (!displayedResult(pair,true)) continue;
      results.set(culture,pair);
      counts.set(culture,counts.get(culture)+1);
    }
    if (!hideRows || results.size) pairs.set(name,{ingredients:cell.ingredients,results});
  }
  if (!hideRows) {
    for (const other of group.rows.values()) {
      for (const [name,cell] of other.pairs) {
        if (!pairs.has(name)) pairs.set(name,{ingredients:cell.ingredients,results:new Map()});
      }
    }
  }
  if (!hideColumns && crop===allCrops) {
    for (const culture of crops) if (!counts.has(culture)) counts.set(culture,0);
  }
  const actives={heading:group.heading,rows:[{pairs}],columns:[...pairs.keys()]};
  organizeColumns(actives);
  const rows=actives.columns.map(name=>({name,header:actives.headers.get(name),pairs:pairs.get(name).results}));
  const columns=crop===allCrops ? [...counts.keys()].filter(c=>!hideColumns || counts.get(c)) : [crop];
  // Rank by populated intersections, not by repeated measurements in a trial.
  const many=order==='many';
  if (order!=='class') rows.sort((a,b)=>(many && b.pairs.size-a.pairs.size) || collator.compare(a.name,b.name));
  columns.sort((a,b)=>(many && counts.get(b)-counts.get(a)) || collator.compare(bilingualName(a),bilingualName(b)));
  return {rows,columns,heading:group.heading,object:row.name,source};
}
