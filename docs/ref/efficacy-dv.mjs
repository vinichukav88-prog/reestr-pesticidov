import {readPublic as fetch} from './public-assets.mjs?v=423a34167a2df07f';
import {weeds} from './registry-weeds.mjs?v=423a34167a2df07f';
import {registryText} from './registry-core.mjs?v=423a34167a2df07f';
import {filterMarkup,bindFilter,filterInput,filterText} from './search-filters.mjs?v=423a34167a2df07f';

const targetFields=[
  ['weed','Сорняк','Все виды'],['disease','Болезнь','Все'],['pest','Вредитель','Все']
];
const weedIndex=new Map();
for(const w of weeds)for(const name of w.label.split(' / '))weedIndex.set(registryText(name),w);
const category=o=>o.group==='Болезни'?'disease':o.group==='Вредители'?'pest':'weed';
export function matchWeed(o,type,cycle){
  if(category(o)!=='weed')return false;
  const ref=weedIndex.get(registryText(o.name));
  const kind=o.group==='Другие сорняки'?(ref?.type||o.group):o.group;
  return (!type||kind===type)&&(!cycle||(ref?.cycle||'Не указан')===cycle);
}

const title='Эффективность ДВ';
const number=new Intl.NumberFormat('ru',{maximumFractionDigits:6});
const plural=new Intl.PluralRules('ru');
const words=(n,one,few,many)=>number.format(n)+' '+({one,few,many}[plural.select(n)]||many);
const names=a=>a.dv.join(' + ')||'Состав ДВ не установлен';
const amount=a=>(a.converted?'≈ ':'')+a.amounts.join(a.original?' · ':' + ');
const fold=x=>filterText(x).replace(/[‐‑–—−]/gu,'-').replace(/\s+/gu,' ');
const includes=(v,q)=>q.split(/\s+/u).every(word=>fold(v).includes(word));
const rank=(v,q)=>fold(v)===q?0:fold(v).startsWith(q)?1:2;
const byName=(a,b,q)=>rank(a.name,q)-rank(b.name,q)||a.name.localeCompare(b.name,'ru');
const arrow='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 8 5 5 5-5"/></svg>';
const lens='<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8" cy="8" r="5.6"/><path d="m12 12 5 5"/></svg>';
const pct=n=>number.format(n)+' %';
const tone=n=>n>75?'good':n>50?'mid':n>25?'low':'weak';
const badge=n=>typeof n==='string'?`<b class="dv-score dv-reading">${String(n).replace(/[^0-9,. /]/g,'')}</b>`:`<b class="dv-score dv-${tone(n)}">${pct(n)}</b>`;
const compact=timing=>timing.replace(/^Через (\d+) дн\. после обработки$/u,'$1 дн.').replace(/^Дней после обработки — (\d+)$/u,'$1 дн.');
const strings=items=>items.filter(Boolean).join(' · ');
const activeLabel=a=>a.active?'Норма ДВ':a.original?'Дозировка в источнике':a.mix?'Нормы средств в смеси':'Норма средства в опыте';

// One result is a measured point, not an average over doses, dates or fields.
// Intersect at arm + time first. The same substance in another trial cannot fill gaps.
export function findSeries(crop,targets,query=''){
  if(!targets.length)return [];
  const q=fold(query),found=[];
  crop.studies.forEach((study,index)=>{
    // A missing time does not establish that two observations were simultaneous.
    if(study.unknown&&targets.length>1)return;
    const byStage=new Map();
    study.arms.forEach((arm,id)=>{
      if(q&&(!arm.dv.length||!includes(names(arm),q)))return;
      const at=new Map();
      for(const [key,time,value,stage] of arm.points){
        if(!targets.includes(key))continue;
        if(!at.has(time))at.set(time,new Map());
        at.get(time).set(key,{value,stage});
      }
      for(const [time,points] of at){
        if(!targets.every(k=>points.has(k)))continue;
        const ordered=targets.map(k=>points.get(k));
        const stages=ordered.map(p=>p.stage),key=JSON.stringify(stages);
        if(!byStage.has(key))byStage.set(key,{stages,slots:new Map()});
        const slots=byStage.get(key).slots;
        if(!slots.has(time))slots.set(time,[]);
        slots.get(time).push({id,arm,points:ordered});
      }
    });
    for(const [key,{stages,slots}] of byStage){
      const times=[...slots.keys()];
      const variants=new Map([...slots.values()].flat().map(v=>[v.id,v]));
      found.push({index:index+':'+key,study,slots,times,variants,stages});
    }
  });
  // Coverage and context determine the initial view. A high score must never win the sort.
  const quality=t=>Number(!t.study.lab)*32+Number(!t.study.unknown)*16+Number(!t.study.derived)*8+Number(!!t.study.stage)*4+Number(!!t.study.site)*2+Number(!!t.study.year);
  return found.sort((a,b)=>quality(b)-quality(a)||b.variants.size-a.variants.size||b.times.length-a.times.length);
}
export function initDv({navigate,esc}){
  const el=id=>document.getElementById(id);
  document.querySelector('.ws-references [data-view=registry]')?.insertAdjacentHTML('afterend',
    `<button type="button" class="nav" data-view="efficacy-dv">${title}</button>`);
  const panel=document.createElement('section');
  panel.id='dv-panel';panel.hidden=true;
  document.querySelector('footer').before(panel);
  el('registry-panel').insertAdjacentHTML('afterbegin',`<div class="dv-return" id="dv-return" hidden>
    <button type="button">← Вернуться к оценкам ДВ</button><span>Поиск по составу. Сверьте культуру, объект и норму в регламенте.</span>
  </div>`);
  const back=el('dv-return');
  back.querySelector('button').onclick=()=>navigate('efficacy-dv',{restoreDv:true});
  panel.innerHTML=`
    <div id="dv-loading" role="status">Загружаем результаты исследований…</div>
    <div id="dv-ready" hidden>
      <div class="dv-filters">
        ${filterMarkup('dv-crop','Культура','Выберите культуру')}
        <button type="button" id="dv-add">＋ Ещё объект</button>
        <label class="dv-query">Действующее вещество
          <span>${lens}<input type="search" id="dv-search" autocomplete="off" placeholder="Все ДВ и смеси"></span>
        </label>
      </div>
      <details id="dv-objects" class="reg-section reg-objects" open>
        <summary><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22v-9M12 16C4 16 3 12 3 7c6 0 9 4 9 9Zm0-3C12 6 16 3 21 3c0 6-2 10-9 10Z"/></svg>Вредные объекты</summary>
        <div class="reg-fields">
          <label>Сорняки · тип<select id="dv-weed-type"><option value="">Все типы</option>${['Двудольные','Злаковые','Споровые','Другие сорняки'].map(x=>`<option>${x}</option>`).join('')}</select></label>
          <label>Сорняки · цикл<select id="dv-weed-cycle"><option value="">Все циклы</option>${['Однолетние','Многолетние','Зимующие','Не указан'].map(x=>`<option>${x}</option>`).join('')}</select></label>
          ${targetFields.map(([key,label,empty])=>filterMarkup('dv-'+key,label,empty)).join('')}
        </div>
      </details>
      <div class="dv-chosen" id="dv-chosen"></div>
      <div class="dv-line"><span role="status" id="dv-summary"></span>
        <button type="button" class="dv-link" id="dv-info" aria-controls="dv-help" aria-expanded="false">Как читать оценки ${arrow}</button>
      </div>
      <div id="dv-help" hidden>
        <p>Показаны исследования с подтверждённой дозировкой. Оценки относятся к условиям конкретного опыта. Данные производителей исключены.</p>
        <p>Пометка «Срок учёта неизвестен» означает, что для этой оценки не удалось установить срок наблюдения. Общий график опыта или номер учёта можно посмотреть в условиях, если они известны. Такие результаты доступны по одному объекту, без совместного сравнения.</p>
        <p>Лабораторные исследования, биотесты и тепличные опыты отмечены отдельно. Их результаты нельзя напрямую переносить на поле. Баллы и доли приведены в исходной шкале без цветовой оценки эффективности.</p>
        <p>Варианты с одинаковыми ДВ могут различаться формой и концентрацией. Норма средства в опыте не является рекомендацией для другого средства. Перед применением проверьте его регламент.</p>
        <p>При выборе двух или трёх объектов остаются совместные учёты. «Сравнить» показывает два варианта одного опыта в общие сроки. Отсутствие данных не означает нулевого эффекта.</p>
        <div class="dv-scale">${['До 25 %','Свыше 25 до 50 %','Свыше 50 до 75 %','Свыше 75 %'].map((v,i)=>`<span class="dv-${['weak','low','mid','good'][i]}">${v}</span>`).join('')}</div>
      </div>
      <div id="dv-results"></div>
    </div>`;

  let data,loading=false,crop,targets=[],found=[],savedY=0,adding=false;
  const input=el('dv-search'),results=el('dv-results'),add=el('dv-add');
  const cropBox=el('dv-crop-query'),objects=el('dv-objects');
  const weedType=el('dv-weed-type'),weedCycle=el('dv-weed-cycle');
  const boxes=targetFields.map(([key,,empty])=>({key,empty,box:el('dv-'+key+'-query')}));
  const eligible=o=>matchWeed(o,weedType.value,weedCycle.value);
  const available=key=>crop.objects.filter(o=>(key==='weed'?eligible(o):category(o)===key)&&(!adding||!targets.includes(o.id)));
  const selected=()=>targets.map(k=>crop.objects[k]);
  const stageTitle=t=>strings(t.stages.map((stage,i)=>stage&&selected()[i].name+' — '+stage));
  function bindPicker(box,build,choose){
    const details=box.nextElementSibling,list=details.querySelector('.registry-choices');
    const close=bindFilter(details,()=>{
      const q=fold(filterInput(details).value);
      list.innerHTML=build(q)||'<p>Совпадений в этой выборке нет.</p>';
      list.scrollTop=0;
    });
    list.onclick=e=>{
      const b=e.target.closest('[data-choice]');
      if(!b)return;
      close();box.focus({preventScroll:true});choose(+b.dataset.choice);
    };
    return close;
  }
  const option=(key,text,chosen,meta='')=>`<button type="button" data-choice="${key}" aria-pressed="${chosen}">${esc(text)}${meta?`<small>${esc(meta)}</small>`:''}</button>`;
  const closeCrop=bindPicker(cropBox,q=>data.crops.map((c,i)=>({c,i})).filter(({c})=>includes(c.name,q))
    .sort((a,b)=>byName(a.c,b.c,q)).map(({c,i})=>option(i,c.name,c===crop)).join(''),i=>{
      if(crop===data.crops[i])return;
      const prev=selected();
      crop=data.crops[i];weedType.value=weedCycle.value='';
      const keep=prev.map(v=>crop.objects.find(o=>o.group===v.group&&o.name===v.name));
      targets=keep.every(Boolean)?keep.map(o=>o.id):[];input.value='';adding=false;refresh();
    });
  const closeTargets=boxes.map(({key,box})=>bindPicker(box,q=>{
    const rows=available(key).filter(o=>includes(o.name,q)).sort((a,b)=>byName(a,b,q));
    return rows.map(o=>option(o.id,o.name,targets.includes(o.id),o.count)).join('');
  },id=>{
    targets=adding?[...targets,id]:[id];adding=false;input.value='';
    if(!selected().some(o=>category(o)==='weed'))weedType.value=weedCycle.value='';
    refresh();
  }));
  function syncTarget(){
    const current=selected();
    for(const {key,empty,box} of boxes){
      const chosen=current.filter(o=>category(o)===key);
      const choices=available(key);
      box.placeholder=adding&&choices.length?'Добавить…':chosen.length>1?words(chosen.length,'объект','объекта','объектов'):chosen[0]?.name||empty;
      box.title=chosen.map(o=>o.name).join(', ');
    }
    add.hidden=!targets.length||targets.length>=3||crop.objects.length<=targets.length;
    add.textContent=adding?'Отмена':'＋ Ещё объект';
    add.setAttribute('aria-pressed',String(adding));
    input.disabled=!targets.length;
    el('dv-chosen').innerHTML=targets.length>1||adding||!objects.open?current.map(o=>`<button type="button" data-remove="${o.id}" aria-label="Убрать ${esc(o.name)}">${esc(o.name)} <span>×</span></button>`).join(''):'';
  }
  for(const select of [weedType,weedCycle])select.onchange=()=>{
    const kept=selected().filter(o=>category(o)!=='weed'||eligible(o));
    targets=kept.map(o=>o.id);
    if(!targets.length){adding=false;input.value=''}
    refresh(true);
  };
  objects.ontoggle=()=>{
    if(!crop)return;
    if(!objects.open){adding=false;closeTargets.forEach(close=>close())}
    syncTarget();
  };
  add.onclick=()=>{
    adding=!adding;objects.open=true;syncTarget();
    if(!adding)return;
    const key=category(selected().at(-1));
    const next=boxes.find(b=>b.key===key&&available(b.key).length) || boxes.find(b=>available(b.key).length);
    if(next){next.box.focus();next.box.click()}
    else{weedType.focus()}
  };
  objects.addEventListener('keydown',e=>{
    if(adding&&e.key==='Escape'){adding=false;syncTarget()}
  });
  el('dv-chosen').onclick=e=>{
    const b=e.target.closest('[data-remove]');if(!b)return;
    targets=targets.filter(x=>x!==+b.dataset.remove);adding=false;
    if(!targets.length){input.value='';objects.open=true}
    refresh();
  };
  input.oninput=()=>refresh(true);
  el('dv-info').onclick=e=>{
    el('dv-help').hidden=!el('dv-help').hidden;
    e.currentTarget.setAttribute('aria-expanded',String(!el('dv-help').hidden));
  };
  function refresh(keep=false){
    cropBox.placeholder=crop.name;syncTarget();
    const previous=new Map(keep?found.map(s=>[s.index,s.time]):[]);
    found=findSeries(crop,targets,input.value);
    for(const s of found){
      const last=previous.get(s.index);
      s.time=s.slots.has(last)?last:s.times[0];
    }
    const n=new Set(found.map(t=>t.study.source)).size;
    const variants=found.reduce((sum,t)=>sum+t.variants.size,0);
    el('dv-summary').textContent=found.length?words(n,'источник','источника','источников')+' · '+words(variants,'вариант','варианта','вариантов')+' в выборке':targets.length?'Нет совпадений':'';
    drawList();
  }
  function registryButtons(arm){
    if(!arm.dv.length)return '';
    return `<div class="dv-actions">
      <button class="dv-reg" data-reg="-1">${arm.partial?'Найти известные ДВ':'Найти в реестре'}</button>
      ${arm.dv.length>1?`<details><summary>По отдельным ДВ</summary><div>${arm.dv.map((dv,i)=>`<button data-reg="${i}">${esc(dv)}</button>`).join('')}</div></details>`:''}
    </div>`;
  }
  function sourceLink(s){
    const ref=strings([s.page?'с. '+s.page:'',s.table?'табл. '+s.table:'']);
    return `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">Первоисточник${ref?' · '+esc(ref):''} ↗</a>`;
  }
  function composition(arm){
    return arm.matched?arm.dv.map((d,i)=>esc(d)+' · '+esc(arm.amounts[i])).join('<br>'):esc(names(arm));
  }
  function tags(arm){
    return (arm.partial&&arm.dv.length?'<span class="dv-warning">Состав указан частично</span>':'')+
      (arm.ounce?'<span class="dv-warning">Вид унции не указан</span>':'')+
      (arm.note?`<span class="dv-tag">${esc(arm.note)}</span>`:'')+
      (arm.mix?'<span class="dv-tag">Баковая смесь</span>':'')+
      (arm.aux?`<span class="dv-aux">С адъювантом · ${esc(arm.aux)}</span>`:'')+
      (arm.warning?'<span class="dv-warning">Выше диапазона в статье</span>':'');
  }
  function drawList(){
    if(!targets.length){
      const filtered=weedType.value||weedCycle.value;
      const picks=filtered?available('weed'):[...crop.objects];
      results.innerHTML=`<div class="dv-empty"><h3>${picks.length?'Выберите '+(filtered?'сорняк':'вредный объект'):'Для такого типа и цикла нет данных'}</h3>
        <p>${picks.length?'Варианты с наибольшим числом оценок по выбранной культуре.':'Измените фильтры или сбросьте их.'}</p>
        ${!picks.length?'<button data-reset-weeds>Сбросить тип и цикл</button>':''}
        ${picks.sort((a,b)=>b.count-a.count).slice(0,5).map(o=>`<button data-only="${o.id}">${esc(o.name)}</button>`).join('')}</div>`;
      return;
    }
    if(!found.length){
      const filtered=!!filterText(input.value);
      results.innerHTML=`<div class="dv-empty"><h3>${filtered?'Для этого ДВ совпадений нет':'Совместных учётов в выборке нет'}</h3>
        <p>${filtered?'Проверьте написание или уберите фильтр ДВ.':'По каждому объекту можно посмотреть результаты отдельно.'} Отсутствие данных не означает нулевую эффективность.</p>
        ${filtered?'<button data-clear>Показать все ДВ</button>':selected().map(o=>`<button data-only="${o.id}">${esc(o.name)}</button>`).join('')}</div>`;
      return;
    }
    results.replaceChildren();
    const cards=document.createDocumentFragment();
    found.forEach((series,i)=>{
      const card=document.createElement('section');
      card.className='dv-study';
      card.setAttribute('aria-label','Условия '+(i+1)+' из '+found.length);
      renderStudy(card,series,i);
      cards.append(card);
    });
    results.append(cards);
    results.insertAdjacentHTML('beforeend','<p class="dv-caveat">Дозы относятся к испытанным составам. Даже при одинаковых ДВ концентрация и форма могут отличаться. Проверяйте регламент конкретного препарата.</p>');
  }
  results.addEventListener('click',e=>{
    if(e.target.closest('[data-clear]')){input.value='';refresh();input.focus({preventScroll:true})}
    if(e.target.closest('[data-reset-weeds]')){weedType.value=weedCycle.value='';refresh();return}
    const only=e.target.closest('[data-only]');
    if(only){targets=[+only.dataset.only];refresh()}
  });
  // Each card keeps its own timing, expanded row and two-way comparison.
  function renderStudy(card,series,position){
    let time=series.time,compare=null,expanded=null;
    function detailsOf(v){
      const {arm,id}=v,s=series.study;
      const facts=[['Состав ДВ',composition(arm)],[activeLabel(arm),esc(amount(arm))],
        ['Культура и сорт',esc(strings([s.crop||crop.name,s.variety]))],['Место и период',esc(strings([s.site,s.year]))],
        ['Фаза культуры при обработке',esc(s.stage)],
        ...v.points.map((p,i)=>['Стадия объекта · '+selected()[i].name,esc(p.stage)]),
        ['Показатель',esc(s.metric)],['Срок учёта',s.unknown?esc(s.timingNote||'Неизвестен'):esc(time)],['Что учитывали',esc(s.part)],
        ['Оценка',s.derived?'Расчёт по данным исследования':'Указана в исследовании']];
      if(s.lab)facts.push(['Условия исследования',s.labType||'Лабораторное исследование']);
      if(s.method)facts.push(['Способ внесения',esc(s.method)]);
      if(s.reps)facts.push(['Повторностей',s.reps]);
      if(arm.aux)facts.push(['Адъювант',esc(arm.aux)]);
      if(s.passes)facts.push(['Число обработок',s.passes]);
      const other=series.times.flatMap(t=>{
        const row=series.slots.get(t).find(x=>x.id===id);
        if(!row||t===time)return [];
        return [`<button data-time="${series.times.indexOf(t)}"><span>${esc(t)}</span>${row.points.map((p,i)=>`<span>${targets.length>1?esc(selected()[i].name)+' ':''}${badge(p.value)}</span>`).join('')}</button>`];
      });
      return `<div class="dv-proof" data-arm="${id}">
        <div class="dv-links">${registryButtons(arm)}${sourceLink(s)}</div>
        ${arm.mix?`<p>Оценка относится ко всей баковой смеси. ${arm.matched?'':'Нормы указаны в порядке источника. Привязка каждой нормы к конкретному ДВ не подтверждена.'}</p>`:''}
        <dl>${facts.map(([k,val])=>`<div><dt>${esc(k)}</dt><dd>${val||'Нет данных'}</dd></div>`).join('')}</dl>
        ${other.length?`<div class="dv-other"><b>Другие сроки учёта</b>${other.join('')}</div>`:''}
        ${arm.aux?'<p>Результат получен с адъювантом. Его расход указан отдельно.</p>':''}
        ${arm.ounce?'<p>В источнике не уточнено, идёт ли речь о массе или объёме. Единицы сохранены без пересчёта.</p>':''}
        ${arm.partial?'<p>Полный состав варианта не установлен. Оценка относится к испытанному варианту целиком.</p>':''}
        ${arm.converted?'<p>Дозировка пересчитана в метрические единицы.</p>':''}
      </div>`;
    }
    function row(v){
      const {id,arm,points}=v,multi=points.length>1;
      const score=multi?`<span class="dv-bars">${points.map((p,i)=>`<span class="dv-bar">
        <span>${esc(selected()[i].name)}</span>${typeof p.value==='number'?`<i><i class="dv-${tone(p.value)}" style="width:${Math.max(0,p.value)}%"></i></i>`:'<span></span>'}${badge(p.value)}</span>`).join('')}</span>`:badge(points[0].value);
      return `<article class="dv-arm">
        <button type="button" class="dv-open" data-expand="${id}" aria-expanded="${expanded===id}">
          <span class="dv-label"><small>Вариант ${id+1} · <span>${expanded===id?'Свернуть':arm.dv.length?'Условия и реестр':'Условия опыта'}</span></small><strong>${esc(names(arm))}</strong>${tags(arm)}</span>
          <span class="dv-dose"><small>${activeLabel(arm)}</small>${esc(amount(arm))}</span>
          ${score}${arrow}
        </button>
        ${expanded===id?detailsOf(v):''}
      </article>`;
    }
    function duel(rows){
      const select=(id,side)=>{
        const v=rows.find(x=>x.id===id),{arm}=v;
        return `<div class="dv-contender" data-arm="${id}">
          <label>Вариант ${side?'Б':'А'}<select data-side="${side}">${rows.map(x=>`<option value="${x.id}" ${x.id===id?'selected':''}>№ ${x.id+1} · ${esc(names(x.arm))} · ${esc(amount(x.arm))}${x.arm.aux?' + адъювант':''}</option>`).join('')}</select></label>
          <strong>${esc(names(arm))}</strong>
          <div class="dv-dose"><small>${activeLabel(arm)}</small>${esc(amount(arm))}</div>
          ${tags(arm)}
          <button class="dv-link" data-expand="${id}" aria-expanded="${expanded===id}">Условия опыта ${arrow}</button>
          <button class="dv-reg" data-reg="-1">Найти в реестре</button>
        </div>`;
      };
      const block=selected().map((obj,i)=>{
        const items=series.times.map(t=>{
          const pair=compare.map(id=>series.slots.get(t).find(v=>v.id===id));
          if(pair.some(v=>!v))return '';
          return `<div class="dv-pair">${badge(pair[0].points[i].value)}<span>${esc(t)}</span>${badge(pair[1].points[i].value)}</div>`;
        });
        return `<div class="dv-pair-group"><strong>${esc(obj.name)}</strong>${items.join('')}</div>`;
      }).join('');
      return `<div class="dv-versus">${select(compare[0],0)}${select(compare[1],1)}</div>
        ${expanded!=null?detailsOf(rows.find(v=>v.id===expanded)):''}${block}
        <p class="dv-caveat">Варианты из одного опыта. Разница в процентах сама по себе не доказывает преимущества.</p>`;
    }
    function draw(focus){
      const s=series.study,rows=series.slots.get(time);
      const controls=s.unknown?'':series.times.length>1&&series.times.length<=5&&series.times.every(t=>compact(t).length<35)
        ?series.times.map((t,i)=>`<button data-time="${i}" aria-pressed="${time===t}">${esc(compact(t))}</button>`).join('')
        :series.times.length===1?`<b>${esc(time)}</b>`:
          `<select aria-label="Срок учёта" data-timing>${series.times.map((t,i)=>`<option value="${i}" ${t===time?'selected':''}>${esc(t)}</option>`).join('')}</select>`;
      card.innerHTML=`
          <div class="dv-study-head">
            <div>${s.lab||s.unknown?`<div class="dv-flags">
              ${s.lab?`<span class="dv-lab">${s.labType==='Тепличный опыт'?'Тепличный опыт · лабораторная группа':s.labType?'Лабораторное исследование · биотест':'Лабораторное исследование'}</span>`:''}
              ${s.unknown?'<span class="dv-unknown">Срок учёта неизвестен</span>':''}
            </div>`:''}<h2>${esc(s.stage||s.crop||crop.name)}</h2><span>${esc(strings([s.site,s.year])||'Место и год не указаны')}</span>
              ${stageTitle(series)?`<span>${esc(stageTitle(series))}</span>`:''}</div>
            ${found.length>1?`<span class="dv-position">${position+1} из ${found.length}</span>`:''}
          </div>
          ${s.unknown?'':`<div class="dv-times"><span>Срок учёта</span>${controls}</div>`}
          <div class="dv-key">
            <span><b>${esc(s.metric)}</b>${s.derived?' · расчёт по данным опыта':''}${s.passes>1?' · обработок '+s.passes:''}</span>
            ${rows.length>1&&!s.unknown&&!s.reading&&rows.every(v=>!v.arm.partial)?`<button type="button" data-compare aria-pressed="${!!compare}">${compare?'← К списку':'Сравнить'}</button>`:''}
          </div>
          ${[...series.slots.values()].some(group=>group.some(v=>v.points.some(p=>p.value<0)))?'<p class="dv-negative">В этом опыте есть отрицательные значения. Минус означает, что измеренный показатель в обработанном варианте оказался выше, чем в контроле.</p>':''}
          ${compare?duel(rows):`<div class="dv-list ${targets.length>1?'dv-multi':''}">${rows.map(row).join('')}</div>`}
          <div class="dv-bottom"><span>${esc(strings([s.crop||crop.name,s.variety]))}</span>${sourceLink(s)}</div>
        `;
      if(focus)card.querySelector(focus)?.focus({preventScroll:true});
    }
    card.addEventListener('change',e=>{
      const select=e.target;
      if(select.matches('[data-timing]'))changeTime(+select.value,'[data-timing]');
      if(select.matches('[data-side]')){
        const i=+select.dataset.side,value=+select.value;
        if(compare[1-i]===value)compare[1-i]=compare[i];
        compare[i]=value;expanded=null;draw(`[data-side="${i}"]`);
      }
    });
    function changeTime(i,focus){
      time=series.time=series.times[i];expanded=null;
      if(compare&&!compare.every(id=>series.slots.get(time).some(v=>v.id===id)))compare=null;
      draw(focus);
    }
    card.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      const arg=b.dataset;
      if('reg'in arg){
        const id=+b.closest('[data-arm]').dataset.arm,arm=series.variants.get(id).arm;
        const names=+arg.reg===-1?arm.dv:[arm.dv[+arg.reg]];
        savedY=window.scrollY;
        navigate('registry',{requiredIngredients:names,fromDv:true});
      }else if('time'in arg){
        const fromProof=!!b.closest('.dv-proof');
        changeTime(+arg.time,`[data-time="${arg.time}"]`);
        if(fromProof)card.querySelector('.dv-times').scrollIntoView({block:'nearest'});
      }else if('expand'in arg){
        expanded=expanded===+arg.expand?null:+arg.expand;draw(`[data-expand="${arg.expand}"]`);
      }else if('compare'in arg){
        compare=compare?null:series.slots.get(time).slice(0,2).map(x=>x.id);
        expanded=null;draw('[data-compare]');
      }
    });
    draw();
  }
  async function load(){
    if(loading)return;
    loading=true;
    const status=el('dv-loading');
    status.textContent='Загружаем результаты исследований…';
    try{
      const response=await fetch('./dv-local.json',{cache:'no-cache'});
      if(!response.ok)throw Error('HTTP '+response.status);
      const payload=await response.json();
      if(!payload.crops?.length)throw Error('Нет данных');
      data=payload;crop=data.crops[0];targets=[crop.objects[0].id];
      refresh();status.hidden=true;el('dv-ready').hidden=false;
    }catch(error){
      console.warn(error);data=null;
      status.innerHTML='Не удалось открыть выборку ДВ. <button type="button">Повторить</button>';
      status.querySelector('button').onclick=load;
    }finally{loading=false}
  }
  return {render(view,selection){
    panel.hidden=view!=='efficacy-dv';
    back.hidden=!(view==='registry'&&selection?.fromDv);
    if(panel.hidden){closeTargets.forEach(close=>close());closeCrop();return}
    el('title').textContent=el('breadcrumb').textContent=title;
    el('subtitle').textContent='Исследования с подтверждённой дозировкой';
    if(!data)load();
    if(selection?.restoreDv)requestAnimationFrame(()=>{if(!panel.hidden)window.scrollTo(0,savedY)});
  }};
}
