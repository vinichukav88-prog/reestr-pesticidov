import {fieldStages} from './field-crop-models.mjs?v=423a34167a2df07f';
// Ordered planning labels. They do not establish product registrations or thermal targets.
export const PHASES={
 wheat:[['leaf2','2 листа'],['leaf3','3 листа'],['tillerStart','Начало кущения'],['tillerEnd','Конец кущения'],['stemStart','Начало выхода в трубку'],['node1','1-й узел'],['node2','2-й узел'],['flagStart','Появление флагового листа'],['flagFull','Флаговый лист развёрнут'],['boot','Влагалище флагового листа вздуто'],['headingStart','Начало колошения'],['headingEnd','Конец колошения'],['flowerStart','Начало цветения'],['flowerEnd','Конец цветения'],['milk','Молочная спелость'],['wax','Восковая спелость'],['ripe','Полная спелость']],
 sunflower:[['leaf2','2 настоящих листа'],['leaf4','4 настоящих листа'],['leaf6','6 настоящих листьев'],['leaf8','8 настоящих листьев'],['leaf10','10 настоящих листьев'],['bud','Бутонизация'],['flowerStart','Начало цветения'],['flowerEnd','Конец цветения'],['fill','Налив семян'],['mature','Физиологическая спелость']]
};
for(const [family,stages] of Object.entries(fieldStages))PHASES[family]=stages.map(([key,label])=>[key,label]);
const families=new Map([['Пшеница','wheat'],['Ячмень','barley'],['Кукуруза','corn'],['Рапс','canola'],['Овёс','oat'],['Подсолнечник','sunflower'],['Подсолнечник Клеарфилд','sunflower'],['Подсолнечник Экспресс','sunflower']]);
export const phaseFamily=crop=>families.get(crop)||null;
export const isBeforeSowing=stage=>stage.startsWith('Предпосевная')||stage.startsWith('Обработка семян');
export function validatePhaseWindows(card,stages){
 if(card.phaseWindows===undefined)return;
 if(!card.phaseWindows||Array.isArray(card.phaseWindows)||typeof card.phaseWindows!=='object')throw Error('Проверьте целевые фазы обработок.');
 for(const [stage,w] of Object.entries(card.phaseWindows)){
  if(!stages.includes(stage)||isBeforeSowing(stage))throw Error('Целевые фазы задаются для обработок по вегетации и десикации.');
  if(!w||typeof w!=='object'||typeof w.from!=='string'||typeof w.to!=='string'||!w.from.trim()||!w.to.trim()||w.from.length>150||w.to.length>150||typeof w.note!=='string'||w.note.length>1000)throw Error('Укажите обе границы целевой фазы.');
  const options=PHASES[phaseFamily(card.crop)];
  if(options){
   const a=options.findIndex(x=>x[0]===w.from),b=options.findIndex(x=>x[0]===w.to);
   // These four crops previously accepted free text, including in Excel backups.
   if((a<0||b<0)?!fieldStages[phaseFamily(card.crop)]:a>b)throw Error('Начальная фаза должна быть не позже конечной. Выберите фазы из списка.');
  }
 }
}
export function phaseLabel(card,stage){
 if(stage.startsWith('Обработка семян'))return 'До сева: подготовка семян. Полевой опрыскиватель не задействован.';
 if(stage.startsWith('Предпосевная'))return 'До сева культуры.';
 const w=card.phaseWindows?.[stage];if(!w)return 'Целевые фазы пока не заданы.';
 const options=PHASES[phaseFamily(card.crop)]||[];
 const label=id=>options.find(x=>x[0]===id)?.[1]||id;
 return 'Целевые фазы: '+label(w.from)+(w.to===w.from?'':' — '+label(w.to))+'.';
}
export function operationDays(area,capacity,stage){
 if(stage.startsWith('Обработка семян')||!Number.isFinite(capacity)||capacity<=0)return null;
 return area/capacity;
}
export function copyPhaseWindows(source,target){
 if(source.phaseWindows)target.phaseWindows=structuredClone(source.phaseWindows);else delete target.phaseWindows;
}
