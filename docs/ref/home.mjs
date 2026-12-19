import {readPublic as fetch} from './public-assets.mjs?v=423a34167a2df07f';
import {landscape} from './field-landscape.mjs?v=423a34167a2df07f';

const icons={
  molecule:'M10 4h4m-3 0v6l-7 9a1.3 1.3 0 0 0 1 2h14a1.3 1.3 0 0 0 1-2l-7-9V4M8 14h8M11 17h.3',
  book:'M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14',
  grid:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM9 3v18m6 0V3M3 9h18M3 15h18',
  wheat:'M3 21 18 6m-4 4Q9 9 11 3q5 2 3 7Zm-4 4q-5-1-3-7 5 2 3 7Zm-4 4q-5-1-3-7 5 2 3 7Zm8-8q1 5 7 3-2-5-7-3Zm-4 4q1 5 7 3-2-5-7-3Zm-4 4q1 5 7 3-2-5-7-3ZM17 7q-1-5 5-5 0 6-5 5Z',
  sun:'M9 2v2M3 5l1 1M1 11h2M16 5l-2 2m-8 6a4 4 0 1 1 7-4M8 20h11a3 3 0 0 0 0-6 5 5 0 0 0-10-1 3.6 3.6 0 0 0-1 7Z',
  arrow:'M4 12h16m-6-6 6 6-6 6', down:'M6 9l6 6 6-6',
  briefcase:'M4 7h16a2 2 0 0 1 2 2v10q0 2-2 2H4q-2 0-2-2V9q0-2 2-2ZM8 7V5q0-2 2-2h4q2 0 2 2v2M2 12q10 4 20 0M12 13v3',
  tag:'M4 3h8l10 10-9 9L3 12V4Zm3 4h.5M7 6a1 1 0 1 1 0 2 1 1 0 1 1 0-2Z',
  tractor:'M11 16a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm10 2a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM4 4h8m-6 0v8m4-8 3 7h6l2 3m-4 4h-6m5-7V6',
  list:'M8 5H5a2 2 0 0 0-2 2v13q0 2 2 2h14q2 0 2-2V7a2 2 0 0 0-2-2h-3M8 3h8v4H8ZM8 12h8m-8 5h8',
  file:'M5 2h9l5 5v15H5ZM14 2v6h5M9 12h6m-6 5h6',
  exit:'M10 4H4v16h6m-1-8h13m-5-5 5 5-5 5'
};
const icon=name=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
const plural=new Intl.PluralRules('ru');
const amount=new Intl.NumberFormat('ru-RU');
const endings={registry:['запись','записи','записей'],efficacy:['оценка','оценки','оценок'],'climate-guide':['расчётная зона','расчётные зоны','расчётных зон']};
function showCount(key,n){
  const el=document.querySelector(`#start [data-count="${key}"]`);
  if(!el||!Number.isSafeInteger(n))return;
  const words=endings[key]||endings[key==='varieties'?'registry':'efficacy'];
  const idx={one:0,few:1,many:2}[plural.select(n)]??2;
  el.textContent=amount.format(n)+' '+words[idx];
  el.hidden=false;
}
const entries=[
  ['registry','book','Реестр пестицидов','Проверьте регламент и откройте <b>«Эффективность»</b> под названием препарата. Сравните оценки по культурам и вредным объектам.'],
  ['efficacy-tables','grid','Таблицы эффективности','Сравните действующие вещества и смеси по культурам или вредным объектам. Оставьте только оценки с дозировкой и откройте ячейку, чтобы увидеть условия опыта.'],
  ['varieties','wheat','Реестр сортов и гибридов','Найдите сорт или гибрид по культуре и региону допуска. Для поддерживаемых культур из карточки можно перейти к прогнозу фаз.'],
  ['climate-guide','sun','Климатические сроки','Укажите населённый пункт и даты сева, чтобы узнать примерные сроки наступления фаз. <b>Только для Омской области.</b>']
];
const entry=([key,symbol,name,desc])=>`<button type="button" class="start-item" data-open="${key}">
  <span class="start-icon">${icon(symbol)}</span>
  <span class="start-text"><span class="start-label">${name}</span><span class="start-n" data-count="${key}" hidden></span>
    <span class="start-desc">${desc}</span></span>${icon('arrow')}</button>`;
const item=(key,label)=>`<button type="button" data-open="${key}">${label}</button>`;
const tools=[
  ['tag',item('price','Прайс и продажи')],
  ['wheat',item('portfolio','Хозяйства'),item('treatments','Схемы обработок')],
  ['tractor',item('schedule','Нагрузка на опрыскиватель')],
  ['list',item('order','Заявка'),item('multi-order','Сводная заявка'),item('deliveries','Отгрузки')],
  ['file',item('exchange','Предложения и отчёты')]
];
export function initHome(navigate,productCount,includeDv=false){
  const priority=entries.slice(0,2);
  if(includeDv)priority.splice(1,0,['efficacy-dv','molecule','Эффективность ДВ','Выберите культуру и вредные объекты. Сравните действующие вещества и смеси в одном опыте, проверьте дозы и найдите препараты в реестре.']);
  const sidebar=document.querySelector('.sidebar'),brand=sidebar.querySelector('.brand');
  const refs=sidebar.querySelector('.ws-references');
  refs.id='ref-links';
  brand.insertAdjacentHTML('afterend',`
    <div class="home-menu"><button type="button" class="ref-toggle" aria-expanded="false" aria-controls="ref-links">Справочники ${icon('down')}</button></div>
    <button type="button" class="open-office" aria-label="Кабинет менеджера">${icon('briefcase')}<span>Кабинет менеджера</span></button>`);
  const menu=sidebar.querySelector('.home-menu'),trigger=menu.querySelector('.ref-toggle');
  menu.append(refs);
  const logout=document.getElementById('session-logout');
  const primary=document.querySelector('main');
  primary.insertAdjacentHTML('afterbegin',`<section id="start" hidden aria-label="Главная">
    <div class="start-directory"><h1>Справочники</h1>
      <div class="start-priority">${priority.map(entry).join('')}</div>
      <div class="start-varieties" role="group" aria-label="Выбор сорта и прогноз фаз развития">${entries.slice(2).map(entry).join('')}</div>
    </div>
    <section class="start-office" aria-labelledby="office-title">
      <canvas width="1440" height="564" aria-hidden="true"></canvas>
      <h2 id="office-title">Кабинет менеджера</h2>
      <p>Составьте схему защиты для хозяйства, рассчитайте стоимость и подготовьте коммерческое предложение.</p>
      <ul>${tools.map(([symbol,...links])=>`<li>${icon(symbol)}<div>${links.join('<span aria-hidden="true"> · </span>')}</div></li>`).join('')}</ul>
      <button type="button" data-open="price" class="start-cta">Открыть кабинет ${icon('arrow')}</button>
    </section>
  </section>`);
  if (logout) primary.insertAdjacentHTML('beforeend','<p class="site-notice">Сайт находится в разработке. Коммерческая деятельность на сайте не ведётся.</p>');
  const start=document.getElementById('start');
  const dropdown=open=>{menu.classList.toggle('is-open',open);trigger.setAttribute('aria-expanded',String(open));};
  trigger.onclick=()=>dropdown(!menu.classList.contains('is-open'));
  document.addEventListener('click',e=>{if(!menu.contains(e.target))dropdown(false);});
  menu.onfocusout=e=>{if(e.relatedTarget&&!menu.contains(e.relatedTarget))dropdown(false);};
  menu.onkeydown=e=>{if(e.key==='Escape'){dropdown(false);trigger.focus();}};
  sidebar.querySelector('.open-office').onclick=()=>navigate('price');
  brand.onclick=e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();navigate('home');}};
  start.onclick=e=>{
    const button=e.target.closest('[data-open]');
    if(button)navigate(button.dataset.open);
  };
  let drawn=false,totals;
  function counters(){
    productCount().then(n=>showCount('registry',n)).catch(console.warn);
    if(!totals)totals=fetch('./home-counts.json',{cache:'no-cache'}).then(r=>r.json()).then(counts=>{
      for(const [key,n] of Object.entries(counts))showCount(key,n);
    }).catch(e=>{totals=null;console.warn(e);});
  }
  return {render(view){
    const home=view==='home';
    dropdown(false);
    if(logout){
      if(home){
        logout.innerHTML=icon('exit')+'<span>Выйти</span>';
        logout.setAttribute('aria-label','Выйти');
        sidebar.querySelector('.open-office').after(logout);
      }else if(sidebar.contains(logout)){
        logout.textContent='Выйти';
        document.getElementById('save-status').after(logout);
      }
    }
    start.hidden=!home;
    if(!home)return;
    document.getElementById('title').textContent=document.getElementById('breadcrumb').textContent='Главная';
    counters();
    if(!drawn){landscape(start.querySelector('canvas'));drawn=true;}
  }};
}
