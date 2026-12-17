import {phaseFamily} from './phase-core.mjs?v=e90dc639ded915b2';
import {fieldStages} from './field-crop-models.mjs?v=e90dc639ded915b2';
import {norm,sowingForm} from './variety-catalog.mjs?v=e90dc639ded915b2';
// Published NDAWN/MCO thresholds in Fahrenheit degree-days, converted as differences (5/9).
// Missing phase mappings are intentional. No interpolation or cultivar coefficients.
const raw={wheat:{leaf2:[395,395],leaf3:[538,538],tillerStart:[538,538],tillerEnd:[824,967],flagStart:[1181,1181],flagFull:[1255,1255],boot:[1396,1396],headingStart:[1567,1567],headingEnd:[1682,1682],flowerStart:[1739,1739],flowerEnd:[1768,1768]},sunflower:{leaf2:[276,276],leaf4:[347,347],leaf6:[417,417],leaf8:[487,487],leaf10:[557,557],bud:[1048,1048],flowerStart:[1609,1609],flowerEnd:[1889,1889],mature:[2310,2310]}};
for(const [family,stages] of Object.entries(fieldStages)){
 raw[family]=Object.fromEntries(stages.map(([id,,low,high=low])=>[id,[low,high]]));
}
const seasonal=new Set(['wheat','barley','canola','oat']);
export function climateModel(card){
 const crop=card?.crop,family=phaseFamily(crop),species=norm(card?.cropSpecies);
 if(!family)return {reason:'Для этой культуры пока нет климатической модели.'};
 if((family==='sunflower'&&species&&species!=='подсолнечник')||
    (family==='corn'&&species&&species!=='кукуруза')||
    (family==='barley'&&species.includes('гриваст'))||
    (family==='wheat'&&species&&!/^пшеница (мягкая|твердая) (яровая|озимая)$/.test(species)))
   return {reason:'Для выбранного вида культуры пока нет климатической модели.'};
 if(seasonal.has(family)){
   const fromSpecies=sowingForm(species);
   if(fromSpecies&&card.cropSeason&&fromSpecies!==card.cropSeason)return {reason:'Форма и вид культуры в карточке расходятся. Проверьте оба поля.'};
   const season=card.cropSeason||fromSpecies;
   if(!season)return {reason:'Укажите форму культуры в карточке. Расчёт доступен для яровой формы.'};
   if(season!=='Яровая')return {reason:'Для формы «'+season+'» этой культуры пока нет климатической модели.'};
 }
 return {family,thresholds:raw[family]};
}
const DAY=86400000;
export function dailyHeat(min,max,family,accumulated=0,mean){
 if(!Number.isFinite(min)||!Number.isFinite(max)||min>max)throw Error('Неполный температурный ряд.');
 if(family==='wheat'||family==='barley'){
  const twoLeaves=raw[family].leaf2[0]*5/9;
  return (Math.max(0,min)+Math.min(Math.max(0,max),accumulated<twoLeaves?(70-32)*5/9:35))/2;
 }
 if(family==='corn')return (Math.min(30,Math.max(10,min))+Math.min(30,Math.max(10,max)))/2-10;
 if(family==='canola')return (Math.max(5,min)+Math.max(5,max))/2-5;
 if(family==='oat'){
  if(!Number.isFinite(mean))throw Error('Для овса нужен архив среднесуточной температуры.');
  return Math.max(0,mean);
 }
 if(family==='sunflower'){const base=(44-32)*5/9;return (Math.max(base,min)+Math.max(base,max))/2-base;}
 throw Error('Для культуры пока нет модели.');
}
const median=a=>{const s=[...a].sort((a,b)=>a-b),m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2;};
export function climateEstimate(card,sowFrom,sowTo,weather){
 const {family,thresholds:model,reason}=climateModel(card);
 if(reason)throw Error(reason);
 const oat=family==='oat',unit=oat?1:5/9;
 const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 if(!validDate(sowFrom)||!validDate(sowTo)||sowFrom>sowTo||sowFrom.slice(0,4)!==sowTo.slice(0,4))throw Error('Укажите период сева в пределах одного года в карточке культуры.');
 if(sowFrom.slice(5)==='02-29'||sowTo.slice(5)==='02-29')throw Error('Для многолетнего расчёта выберите дату сева, отличную от 29 февраля.');
 if(weather.start!=='2010-01-01'||weather.min.length!==5844||weather.max.length!==5844)throw Error('Погодный архив неполон.');
 if(oat&&weather.mean?.length!==5844)throw Error('Для овса нужен архив среднесуточной температуры.');
 const origin=Date.UTC(2010,0,1),result={};
 const ordinal=date=>{const dt=new Date(date);return Math.round((Date.UTC(2000,dt.getUTCMonth(),dt.getUTCDate())-Date.UTC(2000,0,1))/DAY);};
 for(const key of Object.keys(model))result[key]={years:[],missing:0};
 for(let year=2010;year<=2025;year++){
  const bounds=[];
  for(const sow of [sowFrom,sowTo]){
   const date=Date.parse(year+sow.slice(4)+'T00:00:00Z'),first=Math.round((date-origin)/DAY)+(oat?0:1),last=Math.round((Date.UTC(year,11,31)-origin)/DAY);let sum=0;const reached={};
   for(let i=first;i<=last;i++){
    sum+=dailyHeat(weather.min[i],weather.max[i],family,sum,weather.mean?.[i]);
    for(const [key,range] of Object.entries(model)){
     reached[key]??=[null,null];
     for(let j=0;j<2;j++)if(reached[key][j]===null&&sum>=range[j]*unit)reached[key][j]=ordinal(origin+i*DAY);
    }
   }
   bounds.push(reached);
  }
  for(const key of Object.keys(model)){
   const lo=bounds[0][key]?.[0],hi=bounds[1][key]?.[1];
   if(lo==null||hi==null){result[key].missing++;continue;}
   result[key].years.push({year,from:lo,to:hi});
  }
 }
 for(const r of Object.values(result))if(r.years.length){r.from=Math.round(median(r.years.map(x=>x.from)));r.to=Math.round(median(r.years.map(x=>x.to)));r.earliest=Math.min(...r.years.map(x=>x.from));r.latest=Math.max(...r.years.map(x=>x.to));}
 return result;
}
export function dayLabel(n){return n==null?'не достигнута':new Date(Date.UTC(2000,0,1)+n*DAY).toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit',timeZone:'UTC'});}
