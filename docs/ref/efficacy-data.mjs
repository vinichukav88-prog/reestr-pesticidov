import {readPublic as fetch} from './public-assets.mjs?v=28989526609d61c5';
import {mergeNames} from './efficacy-aliases.mjs?v=28989526609d61c5';
let pending;

// The supplement uses the full crop-qualified name for the same disease.
// Join just this verified alias, keeping the original page and observation objects intact.
export function normalizeEfficacy(data){
  return mergeNames(joinPhoma(data));
}
function joinPhoma(data){
  // Empty placeholders have neither a regulation nor an observation to open.
  const pages=data.pages.filter(p=>p.subjects.length||p.regulations.length);
  const visible=pages.length===data.pages.length?data:{...data,pages};
  const phoma=p=>p.category==='Болезни'&&p.culture==='Рапс'&&p.label==='Фомоз рапса';
  const main=pages.find(p=>phoma(p)&&p.object==='Фомоз');
  const supplement=pages.find(p=>phoma(p)&&p.object==='Фомоз рапса'&&p.fullTableObject);
  if(!main||!supplement)return visible;
  const key=s=>JSON.stringify(s.ingredients);
  const subjects=new Map(main.subjects.map(s=>[key(s),s]));
  for(const s of supplement.subjects){
    const a=subjects.get(key(s));
    if(a&&(s.checkIndex!=null||s.review))return visible; // keep separately referenced reviews
    subjects.set(key(s),a?{...a,observations:a.observations.concat(s.observations),
      ruleIds:[...new Set([...a.ruleIds,...s.ruleIds])]}:s);
  }
  const joined={...main,subjects:[...subjects.values()],regulations:[...new Set([...main.regulations,...supplement.regulations])]};
  return {...data,pages:pages.filter(p=>p!==supplement).map(p=>p===main?joined:p)};
}

export function loadEfficacyData() {
  if (!pending) {
    pending = fetch('./efficacy-data.json', {cache: 'no-cache'}).then(response => {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json().then(normalizeEfficacy);
    }).catch(error => {
      pending = null;
      throw error;
    });
  }
  return pending;
}
