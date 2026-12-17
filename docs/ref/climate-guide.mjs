import {districts} from './omsk-locations.mjs?v=6cb3064098909828';
import {loadVarieties,cropGroup,norm} from './variety-catalog.mjs?v=6cb3064098909828';
import {climateModel,climateEstimate} from './climate-core.mjs?v=6cb3064098909828';
import {loadClimatePoint,phaseTable} from './climate-results.mjs?v=6cb3064098909828';

const months=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const compare=(a,b)=>a.localeCompare(b,'ru');
const modelCard=species=>({crop:cropGroup(species),cropSpecies:species});

const selectable=row=>!['линия','родительский компонент'].includes(norm(row.category));
export const canForecastVariety=row=>selectable(row)&&Boolean(climateModel(modelCard(row.crop)).thresholds);

export function initClimateGuide(esc){
  const panel=document.createElement('section');
  panel.id='climate-guide';panel.hidden=true;
  const monthDay=label=>`<fieldset class="guide-date"><legend>${label}</legend><select aria-label="${label}, месяц" data-month></select><select aria-label="${label}, число" data-day></select></fieldset>`;
  panel.innerHTML=`<form class="ws-panel ws-pad guide-form">
    <div class="grid2"><label>Район<select name="district" required></select></label>
      <label>Населённый пункт<select name="place" required disabled><option value="">Выберите район</option></select></label></div>
    <div class="grid2"><label>Культура<select name="species" required disabled></select></label>
      <label>Сорт или гибрид<input type="search" name="variety" list="guide-varieties" autocomplete="off" placeholder="Введите часть названия" disabled></label>
      <datalist id="guide-varieties"></datalist></div>
    <p class="field-note">Пороги развития заданы для культуры. Индивидуальные поправки по сортам пока не определены.</p>
    <div class="guide-sowing">${monthDay('Начало сева')}<label class="check"><input type="checkbox" name="period"> Сев в несколько дней</label>${monthDay('Окончание сева')}</div>
    <button class="primary" type="submit">Рассчитать сроки</button></form>
    <p class="error" data-error role="alert" hidden></p><div data-result aria-live="polite"></div>`;
  document.querySelector('footer').before(panel);
  const form=panel.querySelector('form'),f=form.elements;
  const result=panel.querySelector('[data-result]'),error=panel.querySelector('[data-error]');
  const dates=[...form.querySelectorAll('.guide-date')];
  let catalog,loading,request=0;
  let varietyChoices=[];
  const suggestions=panel.querySelector('#guide-varieties');
  function matchVarieties(){
    const query=norm(f.variety.value);
    const matches=varietyChoices.filter(v=>v.key.includes(query));
    suggestions.replaceChildren(...matches.map(v=>new Option(v.name,v.name)));
    const exact=matches.find(v=>v.key===query);
    f.variety.setCustomValidity(!query||exact?'':'Выберите сорт из списка или очистите поле для расчёта без сорта.');
  }

  f.district.replaceChildren(new Option('Выберите район',''),...[...districts].sort((a,b)=>compare(a[1],b[1])).map(([code,name])=>new Option(name,code)));
  function places(){
    const points=districts.find(([id])=>id===f.district.value)?.[2]||[];
    f.place.replaceChildren(new Option(points.length?'Выберите населённый пункт':'Выберите район',''),
      ...[...points].sort((a,b)=>compare(a[1],b[1])).map(([id,name])=>new Option(name,id)));
    f.place.disabled=!points.length;
  }
  function varieties(){
    const rows=catalog.items.filter(r=>r.crop===f.species.value&&selectable(r));
    rows.sort((a,b)=>compare(a.name,b.name));
    varietyChoices=rows.map(r=>({name:r.name,key:norm(r.name)}));
    f.variety.value='';
    matchVarieties();
    f.variety.disabled=!rows.length;
  }
  function loadCatalog(){
    if(catalog)return Promise.resolve();
    if(!loading)loading=loadVarieties().then(data=>{
      catalog=data;
      const crops=data.crops.filter(species=>climateModel(modelCard(species)).thresholds);
      f.species.replaceChildren(...crops.map(s=>new Option(s,s)));
      if(crops.includes('Пшеница мягкая яровая'))f.species.value='Пшеница мягкая яровая';
      f.species.disabled=false;varieties();
    }).finally(()=>{loading=null;});
    return loading;
  }
  function days(box){
    const month=box.querySelector('[data-month]'),day=box.querySelector('[data-day]');
    const selected=Number(day.value)||15;
    const count=new Date(Date.UTC(2001,Number(month.value),0)).getUTCDate();
    day.replaceChildren(...Array.from({length:count},(_,i)=>new Option(i+1,i+1)));
    day.value=String(Math.min(selected,count));
  }
  for(const box of dates){
    const month=box.querySelector('[data-month]');
    month.replaceChildren(...months.map((m,i)=>new Option(m,i+1)));
    month.value='5';days(box);
  }
  dates[1].hidden=true;
  const dateValue=box=>'2001-'+[...box.querySelectorAll('select')].map(el=>el.value.padStart(2,'0')).join('-');
  async function calculate(selection){
    const token=++request;error.hidden=true;result.replaceChildren();
    try{
      await loadCatalog();
      if(token!==request||panel.hidden)return;
      if(selection?.species){
        f.species.value=selection.species;
        varieties();
        f.variety.value=selection.variety;
        matchVarieties();
      }
      if(!f.place.value||!f.species.value)return;
      if(!f.variety.validity.valid)return;
      const card=modelCard(f.species.value),start=dateValue(dates[0]),end=f.period.checked?dateValue(dates[1]):start;
      if(end<start)throw Error('Окончание сева должно быть в день начала или позже.');
      result.textContent='Расчёт по погодному архиву…';
      const {point,weather}=await loadClimatePoint(f.place.value);
      if(token!==request||panel.hidden)return;
      const values=climateEstimate(card,start,end,weather),family=climateModel(card).family;
      const variety=varietyChoices.find(v=>v.key===norm(f.variety.value));
      const summary=[point.name,card.cropSpecies,variety?.name].filter(Boolean).join(' · ');
      result.innerHTML='<section class="ws-panel ws-pad"><h2>Прогноз по фазам</h2><p>'+esc(summary)+'</p>'+
        phaseTable(family,values,esc)+'<p class="field-note">Типичный срок — медиана по годам, когда фаза была достигнута. Разброс показывает самые ранние и поздние даты по архиву ERA5 за 2010–2025 годы.'+
        (point.approximate?' Привязка населённого пункта к погодной ячейке приближённая.':'')+'</p></section>';
    }catch(e){
      if(token===request&&!panel.hidden){result.replaceChildren();error.textContent=e.message;error.hidden=false;}
    }
  }
  f.variety.oninput=()=>{
    matchVarieties();
    if(f.variety.validity.valid)calculate();
    else {request++;result.replaceChildren();error.hidden=true;}
  };
  form.onchange=e=>{
    if(e.target===f.variety)return;
    if(e.target===f.district)places();
    if(e.target===f.species&&catalog)varieties();
    if(e.target.hasAttribute('data-month'))days(e.target.closest('fieldset'));
    if(e.target===f.period){
      dates[1].hidden=!f.period.checked;
      if(f.period.checked){
        dates[1].querySelector('[data-month]').value=dates[0].querySelector('[data-month]').value;
        days(dates[1]);dates[1].querySelector('[data-day]').value=dates[0].querySelector('[data-day]').value;
      }
    }
    calculate();
  };
  form.onsubmit=e=>{e.preventDefault();calculate();};
  return {render(view,selection){
    const visible=view==='climate-guide',wasHidden=panel.hidden;panel.hidden=!visible;
    if(!visible){request++;return;}
    document.getElementById('title').textContent=document.getElementById('breadcrumb').textContent='Климатические сроки';
    document.getElementById('subtitle').textContent='Только для Омской области. Ориентировочные сроки развития культур по дате сева и погодному архиву.';
    if(wasHidden||selection)calculate(selection);
  }};
}
