import {readPublic as fetch} from './public-assets.mjs?v=e90dc639ded915b2';
import {dayLabel} from './climate-core.mjs?v=e90dc639ded915b2';
import {PHASES} from './phase-core.mjs?v=e90dc639ded915b2';

const cache=new Map();
function archiveFile(path){
  if(!cache.has(path)){
    cache.set(path,fetch(path).then(response=>{
      if(!response.ok)throw Error('Не удалось открыть локальный погодный архив.');
      return response.json();
    }).catch(error=>{cache.delete(path);throw error;}));
  }
  return cache.get(path);
}

export async function loadClimatePoint(code){
  const places=await archiveFile('./climate/locations.json');
  const point=places[code];
  if(!point)throw Error('Для выбранного населённого пункта погодный ряд не найден.');
  if(!/^\d{2}\.\d{2}-\d{2}\.\d{2}$/.test(point.groupId))throw Error('Некорректная погодная группа.');
  return {point,weather:await archiveFile('./climate/'+point.groupId+'.json')};
}

export function dateRange(a,b){
  if(a==null||b==null)return 'Не рассчитано';
  return dayLabel(a)+(a===b?'':' — '+dayLabel(b));
}

export function phaseTable(family,values,esc){
  const rows=PHASES[family].map(([key,label])=>{
    const r=values[key];
    return `<tr><td>${esc(label)}</td><td>${r?dateRange(r.from,r.to):'Нет порога модели'}</td><td>${r?dateRange(r.earliest,r.latest):'—'}</td><td>${r?r.years.length+' / 16':'—'}</td></tr>`;
  }).join('');
  return '<div class="table-scroll"><table><thead><tr><th>Фаза</th><th>Типичный срок</th><th>Разброс за 16 лет</th><th>Рассчитано лет</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
}
