import {readPublic as fetch} from './public-assets.mjs?v=423a34167a2df07f';
import {technologyEvidence} from './variety-technologies.mjs?v=423a34167a2df07f';
export const norm = value => String(value ?? '').trim().toLocaleLowerCase('ru').replaceAll('ё','е');
export const regionNames = {
  '1':'Северный','2':'Северо-Западный','3':'Центральный','4':'Волго-Вятский',
  '5':'Центрально-Чернозёмный','6':'Северо-Кавказский','7':'Средневолжский','8':'Нижневолжский',
  '9':'Уральский','10':'Западно-Сибирский','11':'Восточно-Сибирский','12':'Дальневосточный',
  '12.1':'Дальневосточный Северный','12.2':'Дальневосточный Южный'
};
export const patentLabels = {active:'Действующий патент', expired:'Патент прекратил действие', none:'Без действующего патента', unknown:'Нет подтверждённых сведений'};
export const defaultCrops = ['Пшеница','Ячмень','Овёс','Рожь','Тритикале','Горох','Гречиха','Кукуруза','Лён','Многолетние травы','Подсолнечник','Рапс','Соя','Картофель','Свёкла','Морковь','Капуста','Пар','Другая культура'];
export const legacySunflower = ['Подсолнечник Клеарфилд','Подсолнечник Экспресс'];
export const baseCrop = crop => legacySunflower.includes(crop) ? 'Подсолнечник' : crop;
export const legacyTechnology = crop => legacySunflower.includes(crop) ? crop.split(' ')[1] : '';
export function cardCropLabel(card) {
  return [card.cropSpecies||baseCrop(card.crop), card.cropSpecies?'':card.cropSeason, card.cropTechnology||legacyTechnology(card.crop)].filter(Boolean).join(' · ');
}
export function cropGroup(species) {
  const key=norm(species);
  if (key.startsWith('капуста ') || ['кольраби','брокколи'].includes(key)) return 'Капуста';
  for (const crop of defaultCrops) {
    const base=norm(crop);
    if(key===base || key.startsWith(base+' ') || key.startsWith(base+'-')) return crop;
  }
  return 'Другая культура';
}
export function cropSpecies(data,crop) {
  if (crop==='Многолетние травы') return data.crops.filter(s=>/^(Люцерна|Клевер (луговой|гибридный|ползучий)|Тимофеевка|Кострец|Ежа сборная|Овсяница|Мятлик луговой|Эспарцет|Лядвенец|Пырей|Житняк)/i.test(s));
  return data.crops.filter(s=>cropGroup(s)===crop);
}
export function sowingForm(species) {
  if (/озим/i.test(species)) return 'Озимая';
  if (/яров/i.test(species)) return 'Яровая';
  if (/зимующ/i.test(species)) return 'Зимующая';
  return '';
}
export function technologies(crop,species) {
  if (crop==='Подсолнечник' && !norm(species).includes('декоратив')) return ['Классика','Клеарфилд','Экспресс'];
  if (crop==='Рапс') return ['Классика','Клеарфилд','Экспресс'];
  if (crop==='Свёкла' && norm(species)==='свекла сахарная') return ['Классика','КОНВИЗО СМАРТ'];
  return [];
}
export function matchesRegion(row, code) {
  if (!code) return true;
  if (code.startsWith('pdf:')) return row.pdfLightZones?.includes(code.slice(4)) ?? false;
  if (code==='?') return !row.regions.length;
  return row.regions.includes(code) || (Boolean(regionNames[code]) && row.regions.includes('*'));
}
export function regionLabel(code) {
  if(code==='*')return 'Все регионы';
  if(regionNames[code])return code+' · '+regionNames[code];
  if(/^[IVX]+$/i.test(code))return 'Световая зона '+code;
  return code;
}
const speciesTraits=new Map();
export function varietyTraits(crop) {
  if(!speciesTraits.has(crop)){
    const group=cropGroup(crop);
    const wheat=group==='Пшеница'?crop.replace(/^Пшеница\s*/i,'').replace(/\s+(озимая|яровая)$/i,'').trim().replace(/^твердая$/i,'твёрдая'):'';
    speciesTraits.set(crop,{group,season:sowingForm(crop),wheat:wheat.charAt(0).toUpperCase()+wheat.slice(1),technologies:technologies(group,crop)});
  }
  return speciesTraits.get(crop);
}
const texts=new WeakMap();
function recordText(r) {
  if(!texts.has(r)){
    const tech=technologyEvidence(r)?.technology;
    const aliases={'Клеарфилд':'Clearfield','Экспресс':'Express','КОНВИЗО СМАРТ':'Conviso Smart'};
    const parts=[r.name,r.id,r.crop,r.family,r.year,r.category,r.maturity,...r.regions.map(regionLabel),
      ...(r.pdfLightZones||[]).map(z=>'Световая зона '+z),patentLabels[r.patentStatus],r.patent,
      r.patentEnd,r.patentMatch,r.patentNote,tech,aliases[tech]];
    texts.set(r,norm(parts.filter(Boolean).join(' ')));
  }
  return texts.get(r);
}
export function filterVarieties(items,params={}) {
  const selected=key=>new Set([].concat(params[key]||[]).filter(Boolean));
  const crops=selected('crop'),regions=[...selected('region')],maturity=selected('maturity'),patent=selected('patent');
  const seasons=selected('season'),wheat=selected('wheat'),tech=selected('technology');
  const search=norm(params.query),terms=norm(params.text).split(/\s+/).filter(Boolean);
  return items.filter(r=>{
    const traits=varietyTraits(r.crop);
    if(crops.size&&!crops.has(r.crop)&&!crops.has('group:'+traits.group))return false;
    if(seasons.size&&!seasons.has(traits.season))return false;
    if(wheat.size&&!wheat.has(traits.wheat))return false;
    if(tech.size&&(!traits.technologies.length||!tech.has(technologyEvidence(r)?.technology||'?')))return false;
    if(regions.length&&!regions.some(code=>matchesRegion(r,code)))return false;
    if(maturity.size&&!maturity.has(r.maturity||'?'))return false;
    if(patent.size&&!patent.has(r.patentStatus)&&!(patent.has('none')&&r.patentStatus==='expired'))return false;
    if(search&&!norm(r.name).includes(search)&&!r.id.includes(search))return false;
    return terms.every(term=>recordText(r).includes(term));
  });
}
let pending;
export function loadVarieties() {
  if (!pending) pending=fetch('./varieties.json?v=61').then(response=>{
    if(!response.ok) throw Error('Не удалось открыть справочник сортов.');
    return response.json();
  }).catch(err=>{pending=null;throw err;});
  return pending;
}
