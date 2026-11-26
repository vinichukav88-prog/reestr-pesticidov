import {hasIngredientStudies,ingredientStudy} from './registry-comparison.mjs?v=37';
import {productLabel} from './formulation.mjs';
import {registryCrops} from './registry-crops.mjs';
import {diseases,pests,objects,objectBasis} from './registry-objects.mjs';
import {weeds} from './registry-weeds.mjs?v=31';
import {studies, evidenceFor, targetBasis} from './registry-evidence.mjs?v=31';
import {substanceLabel, substanceKey, groupRegistryProducts, regulationSearch, matchesText, registryText, registryMatches} from './registry-core.mjs?v=46';

const PAGE_SIZE=30;
const FIELDS=[['substance','Действующее вещество','Все вещества'],['culture','Культура','Все культуры']];
const TARGET_FIELDS=[['weed-species','Сорняк','Все виды',weeds],['disease','Болезнь','Все',diseases],['pest','Вредитель','Все',pests]];
const COLUMNS=[['name','Наименование'],['composition','Содержание д.в.'],['applicant','Заявитель'],['page','Страница PDF']];
const dateLabel=value=>value?.split('-').reverse().join('.')||'—';
const collator=new Intl.Collator('ru',{numeric:true,sensitivity:'base'});

export function initRegistry({getData,save,esc,toast}){
  const $=id=>document.getElementById(id);
  $('registry-root').insertAdjacentHTML('afterbegin',`
    <section id="registry-panel">
      <div class="registry-bar">
        <strong id="registry-date">Данные реестра</strong>
        <button id="registry-refresh">Обновить данные на экране</button>
      </div>
      <p id="registry-message" role="status" hidden></p>
      <div id="registry-content" hidden>
        <div class="registry-bar" aria-label="Вкладки реестра">
          <button id="registry-all" aria-pressed="true">Все препараты</button>
          <button id="registry-favorites" aria-pressed="false">Избранные</button>
        </div>
        <div class="registry-filters">
          <div class="registry-searches">
            <label>Название препарата<input id="registry-query" type="search" placeholder="Введите название"></label>
            <label>Поиск по тексту реестра<input id="registry-rule-text" type="search" placeholder="Например, десикац или соль"></label>
            <label>Заявитель<input id="registry-applicant" type="search" placeholder="Введите название заявителя"></label>
          </div>
          <label>Группа препарата<select id="registry-group"><option value="">Все группы</option></select></label>
          <label>Статус регистрации<select id="registry-status"><option value="">Все статусы</option><option>Действует</option><option>Не действует</option></select></label>
          ${FIELDS.map(([key,label,empty])=>`<div class="registry-picker"><span>${label}</span>
            <details class="registry-multi" data-field="${key}"><summary aria-label="${label}"><span>${empty}</span></summary>
            <div><label>Поиск<input type="search" aria-label="Поиск по фильтру «${label}»"></label>
            ${key==='substance'?'<label>Совпадение<select id="registry-substance-mode"><option value="any">ИЛИ — хотя бы одно вещество</option><option value="all">И — все выбранные вещества</option></select></label>':''}
            <div class="registry-choices"></div></div>
          </details></div>`).join('')}
          <label>Сорняки · тип<select id="weed-type"><option value="">Все типы</option>${['Двудольные','Злаковые','Споровые'].map(x=>`<option>${x}</option>`).join('')}</select></label>
          <label>Сорняки · цикл<select id="weed-cycle"><option value="">Все циклы</option>${['Однолетние','Многолетние','Зимующие'].map(x=>`<option>${x}</option>`).join('')}</select></label>
          ${TARGET_FIELDS.map(([id,label,empty])=>`<div class="registry-picker"><span>${label}</span>
            <details class="registry-multi" data-target-field="${id}">
              <summary aria-label="${label}"><span>${empty}</span></summary>
              <div><label>Поиск<input type="search" aria-label="Поиск по фильтру «${label}»"></label>
              <label>Совпадение<select aria-label="Совпадение по фильтру «${label}»"><option value="any">ИЛИ — хотя бы один объект</option><option value="all">И — все выбранные объекты</option></select></label>
              <div class="registry-choices"></div></div>
            </details></div>`).join('')}
          <label hidden><input id="study-enabled" type="checkbox"> Показывать также по исследованиям ДВ</label>
          <label class="check registry-grouping"><input id="registry-group-composition" type="checkbox"> Группировка по ДВ</label>
          <button id="registry-reset" type="button">Сбросить фильтры</button>
        </div>
        <div id="registry-active-filters" aria-label="Выбранные фильтры"></div>
        <div class="table-panel">
          <div class="table-scroll"><table class="registry-table">
            <thead><tr>${COLUMNS.map(([key,label])=>`<th scope="col"><button type="button" data-sort="${key}">${label}<span></span></button></th>`).join('')}<th scope="col">Статус</th><th scope="col">Действия</th></tr></thead>
            <tbody id="registry-rows"></tbody>
          </table></div>
          <div class="registry-pagination"><span id="registry-count" aria-live="polite"></span><button id="registry-prev">Назад</button><span id="registry-page"></span><button id="registry-next">Вперёд</button></div>
        </div>
        <section id="study-results" hidden></section><div id="registry-missing"></div>
      </div>
    </section>`);
  document.body.insertAdjacentHTML('beforeend',`
    <dialog id="registry-card" class="registry-card"><header class="dialog-head"><h2 id="registry-card-name"></h2><button type="button" class="close" data-close="registry-card" aria-label="Закрыть">×</button></header><div class="dialog-body" id="registry-card-body"></div></dialog>`);
  let edition=null, byId=new Map(), loading=false;
  let page=1, favoriteView=false, sortKey='name', ascending=true;
  const expandedGroups=new Set();
  const selected=Object.fromEntries(FIELDS.map(([key])=>[key,new Set()]));
  const dictionaries=Object.fromEntries(FIELDS.map(([key])=>[key,new Map()]));
  const filters=FIELDS.map(([key,label,empty])=>({key,label,empty,element:document.querySelector(`[data-field="${key}"]`)}));
  const favorites=()=>getData().registryFavorites||[];
  const pdf=(p,release=edition.release)=>`<a href="./data/${esc(release.digest)}.pdf#page=${esc(p.page)}" target="_blank" rel="noopener noreferrer" aria-label="Открыть PDF, страница ${esc(p.page)}">${esc(p.page)}</a>`;

  function showSelection(filter,count){
    const caption=count?`Выбрано: ${count}`:filter.empty;
    const summary=filter.element.querySelector('summary');
    summary.querySelector('span').textContent=caption;
    summary.setAttribute('aria-label',filter.label+' · '+caption);
  }

  function choices(filter){
    const {key,element}=filter, chosen=selected[key], input=element.querySelector('input');
    const query=key==='substance'?substanceKey(input.value):registryText(input.value);
    const found=[...dictionaries[key]].filter(([id])=>!query||id.includes(query));
    const shown=found.slice(0,100);
    for (const id of chosen) if(!shown.some(([value])=>value===id))shown.unshift([id,dictionaries[key].get(id)||id]);
    showSelection(filter,chosen.size);
    element.querySelector('.registry-choices').innerHTML=shown.map(([id,label])=>`<label><input type="checkbox" value="${esc(id)}"${chosen.has(id)?' checked':''}> ${esc(label)}</label>`).join('')
      +(found.length>100?'<p class="field-note">Уточните поиск, чтобы увидеть другие варианты.</p>':'')
      +(!shown.length?'<p class="field-note">Совпадений нет.</p>':'');
  }

  let displayedGroup=null;
  function refreshSubstances(){
    const group=$('registry-group').value;
    if(displayedGroup===group)return;
    displayedGroup=group;
    const options=new Map();
    for(const p of byId.values()){
      if(group&&!p.groups.includes(group))continue;
      for(const raw of p.substances){
        const label=substanceLabel(raw), id=substanceKey(raw);
        if(id&&!options.has(id))options.set(id,label);
      }
    }
    dictionaries.substance=new Map([...options].sort((a,b)=>collator.compare(a[1],b[1])));
    for(const id of selected.substance)if(!options.has(id))selected.substance.delete(id);
    choices(filters.find(f=>f.key==='substance'));
  }
  function loadOptions(){
    displayedGroup=null;
    const group=$('registry-group'), previous=group.value;
    const groups=new Set();
    for(const dict of Object.values(dictionaries))dict.clear();
    const add=(kind,label)=>{const id=registryText(label);if(id&&!dictionaries[kind].has(id))dictionaries[kind].set(id,label);};
    for(const p of byId.values()){
      p.groups.forEach(g=>groups.add(g));
      for(const r of p.rules){
        r.cultures=registryCrops(r.culture);
        r.cultures.forEach(x=>add('culture',x));
      }
    }
    group.innerHTML='<option value="">Все группы</option>'+[...groups].sort(collator.compare).map(g=>`<option>${esc(g)}</option>`).join('');
    if(groups.has(previous))group.value=previous;
    for(const filter of filters){
      const dict=dictionaries[filter.key];
      dictionaries[filter.key]=new Map([...dict].sort((a,b)=>collator.compare(a[1],b[1])));
      choices(filter);
    }
  }

  function weedOptions(){
    return weeds.filter(w=>(!$('weed-type').value||w.type===$('weed-type').value)&&
      (!$('weed-cycle').value||w.cycle===$('weed-cycle').value));
  }
  function refreshWeeds(){
    const available=new Set(weedOptions().map(w=>w.key));
    for(const key of targetFilters[0].selected)if(!available.has(key))targetFilters[0].selected.delete(key);
  }
  const targetFilters=TARGET_FIELDS.map(([id,label,empty,items])=>({
    id,label,empty,items:[...items].sort((a,b)=>collator.compare(a.label,b.label)),
    selected:new Set(),
    element:document.querySelector(`[data-target-field="${id}"]`)
  }));
  const targetMode=filter=>filter.element.querySelector('select');
  const activeTargets=()=>targetFilters.find(f=>f.selected.size);
  const targetNameForKey=key=>targets.find(t=>t.key===key)?.label.split(' / ')[0]||key;
  function targetChoices(filter){
    const {id,items,element,selected}=filter;
    showSelection(filter,selected.size);
    if(!element.open)return;
    const query=registryText(element.querySelector('input').value);
    const available=id==='weed-species'?new Set(weedOptions().map(w=>w.key)):null;
    const shown=items.filter(o=>(!available||available.has(o.key))&&registryText(o.label).includes(query));
    element.querySelector('.registry-choices').innerHTML=shown.map(o=>
      `<label><input type="checkbox" value="${esc(o.key)}"${selected.has(o.key)?' checked':''}> ${esc(o.label)}</label>`).join('')
      ||'<p class="field-note">Совпадений нет.</p>';
  }
  function showActiveFilters(){
    const bar=$('registry-active-filters');
    bar.replaceChildren();
    function chip(label,clear){
      const b=document.createElement('button');
      b.type='button';
      b.textContent=label+' ×';
      b.setAttribute('aria-label','Убрать: '+label);
      b.onclick=()=>{clear();refilter();};
      bar.append(b);
    }
    for(const f of filters)for(const value of selected[f.key]){
      const prefix=f.key==='substance'?'ДВ':f.label;
      chip(prefix+' · '+(dictionaries[f.key].get(value)||value),()=>{
        selected[f.key].delete(value);choices(f);
      });
    }
    const fields={'registry-query':'Препарат','registry-applicant':'Заявитель','registry-rule-text':'Текст',
      'registry-group':'Группа','registry-status':'Статус','weed-type':'Тип сорняка','weed-cycle':'Цикл'};
    for(const [id,title] of Object.entries(fields)){
      const field=$(id);
      if(field.value.trim())chip(title+' · '+(field.selectedOptions?.[0]?.textContent||field.value),()=>{
        field.value='';
        if(id==='weed-type'||id==='weed-cycle')refreshWeeds();
      });
    }
    for(const f of targetFilters){
      for(const key of f.selected)chip(f.label+' · '+(f.items.find(o=>o.key===key)?.label||key),()=>{f.selected.delete(key);});
      if(f.selected.size>1&&targetMode(f).value==='all')
        chip(f.label+' · совпадают все',()=>{targetMode(f).value='any';});
    }
    if(selected.substance.size>1 && $('registry-substance-mode').value==='all')
      chip('ДВ · совпадают все',()=>{$('registry-substance-mode').value='any';});
    if($('study-enabled').checked)chip('По исследованиям ДВ',()=>{$('study-enabled').checked=false;});
  }
  function renderResults(){
    if(!edition)return;
    refreshSubstances();
    targetFilters.forEach(targetChoices);
    showActiveFilters();
    const marks=new Set(favorites().map(p=>p.registration));
    const filter={
      ...selected,
      text:regulationSearch($('registry-rule-text').value),
      query:registryText($('registry-query').value),
      applicant:registryText($('registry-applicant').value),
      substanceMode:$('registry-substance-mode').value,
      group:$('registry-group').value,
      status:$('registry-status').value,
    };
    const targetFilter=activeTargets();
    const requireAll=targetFilter&&targetMode(targetFilter).value==='all';
    const grouped=Boolean($('weed-type').value||$('weed-cycle').value);
    const keys=targetFilter?[...targetFilter.selected]:grouped?weedOptions().map(w=>w.key):[];
    const needsTarget=Boolean(targetFilter||grouped);
    const basisCache=new Map();
    const ruleBasis=(r,key,crops=filter.culture)=>{
      const object=objects.get(key);
      const id=JSON.stringify([key,r.group_name,r.target,object?r.culture:'',crops===filter.culture]);
      if(!basisCache.has(id)){
        basisCache.set(id,object?objectBasis(r,object,crops):targetBasis(r,key));
      }
      return basisCache.get(id);
    };
    const incompatibleHost=key=>{
      const hosts=objects.get(key)?.hosts;
      return hosts?.length&&filter.culture.size&&!hosts.some(c=>filter.culture.has(registryText(c)));
    };
    const candidates=[...byId.values()].filter(p=>(!favoriteView||marks.has(p.registration))&&registryMatches(p,filter));
    const sameCulture=r=>!filter.culture.size||r.cultures.some(c=>filter.culture.has(registryText(c)));
    const basis=new Map();
    const extra=[];
    const productMatches=new Map();
    const registeredMatches=(p,key)=>{
      if(incompatibleHost(key))return '';
      let productRules=productMatches.get(p.registration);
      if(!productRules){
        productRules=p.rules.filter(r=>sameCulture(r)&&(!filter.group||filter.group===r.group_name)&&matchesText(p,r,filter.text));
        productMatches.set(p.registration,productRules);
      }
      const reasons=productRules.map(r=>ruleBasis(r,key)).filter(Boolean);
      return reasons.find(s=>s.startsWith('Вид указан'))||reasons.find(s=>!s.includes('«некоторые»'))||reasons[0];
    };
    const results=candidates.filter(p=>{
      if(!needsTarget)return true;
      if(!targetFilter){
        for(const key of keys){
          const reason=registeredMatches(p,key);
          if(!reason)continue;
          basis.set(p.registration,reason);
          return true;
        }
        return false;
      }
      const matching=keys.map(key=>[key,registeredMatches(p,key)]).filter(([,reason])=>reason);
      if(!matching.length||(requireAll&&matching.length!==keys.length))return false;
      const label=keys.length>1?matching.map(([key])=>targetNameForKey(key)).join(', '):matching[0][1];
      basis.set(p.registration,label);
      return true;
    });
    const box=$('study-results');
    const studyKeys=targetFilter?keys.filter(key=>studies[key]||hasIngredientStudies(key)):[];
    box.hidden=!studyKeys.length||!$('study-enabled').checked;
    if(!box.hidden){
      const productFilters={...filter,culture:new Set(),target:new Set()};
      for(const p of byId.values()){
        if(basis.has(p.registration)||(favoriteView&&!marks.has(p.registration))||!registryMatches(p,productFilters))continue;
        const evidence=new Map();
        for(const key of studyKeys){
          if(incompatibleHost(key)||registeredMatches(p,key))continue;
          const study=evidenceFor(p,key)||ingredientStudy(p,key,filter.culture);
          if(study)evidence.set(key,study);
        }
        if(requireAll&&!keys.every(key=>evidence.has(key)||registeredMatches(p,key)))continue;
        for(const [key,study] of evidence){
          const elsewhere=filter.culture.size&&p.rules.some(r=>!sameCulture(r)&&ruleBasis(r,key,null));
          extra.push({p,key,study,elsewhere});
        }
      }
      extra.sort((a,b)=>collator.compare(a.p.name,b.p.name));
      box.innerHTML=`<h3>По исследованиям действующих веществ · ${extra.length}</h3><p>Опыт относится к указанному веществу и условиям исследования. Сведения о применении конкретного препарата приведены в его регламенте.</p>`+
        (extra.length?`<div class="table-scroll"><table><thead><tr><th>Препарат</th><th>Основание совпадения</th><th>Исследование</th></tr></thead><tbody>${extra.map(({p,key,study,elsewhere})=>`<tr><td><button class="registry-name" data-study-card="${esc(p.registration)}" data-study-target="${esc(key)}">${esc(p.name)}</button><br>${esc(p.status)}</td><td><strong style="color:#805500">По ДВ · подходящий регламент не найден</strong>${elsewhere?'<br>Объект указан для другой культуры.':''}<br>${esc(study.ingredient)} · ${esc(targetNameForKey(key))}</td><td>${studyLink(study)}</td></tr>`).join('')}</tbody></table></div>`:'<p>Дополнительных препаратов с проверенной публикацией нет.</p>');
    }
    results.sort((a,b)=>(ascending?1:-1)*collator.compare(a[sortKey],b[sortKey])||a.page-b.page);
    const groupedByComposition=$('registry-group-composition').checked;
    const entries=groupedByComposition?groupRegistryProducts(results):results.map(p=>({products:[p]}));
    const pages=Math.max(1,Math.ceil(entries.length/PAGE_SIZE));
    page=Math.min(page,pages);
    const start=(page-1)*PAGE_SIZE;
    $('registry-all').setAttribute('aria-pressed',String(!favoriteView));
    $('registry-favorites').setAttribute('aria-pressed',String(favoriteView));
    $('registry-favorites').textContent=`Избранные (${marks.size})`;
    $('registry-count').textContent=entries.length?`${start+1}–${Math.min(start+PAGE_SIZE,entries.length)} из ${entries.length}`+
        (groupedByComposition?` позиций · препаратов: ${results.length}`:''):'0 препаратов';
    $('registry-page').textContent=`Страница ${page} из ${pages}`;
    $('registry-prev').disabled=page===1;
    $('registry-next').disabled=page===pages;
    document.querySelectorAll('#registry-panel [data-sort]').forEach(b=>{
      const active=b.dataset.sort===sortKey;
      b.querySelector('span').textContent=active?(ascending?' ↑':' ↓'):'';
      b.closest('th').setAttribute('aria-sort',active?(ascending?'ascending':'descending'):'none');
    });
    const productRow=(p,member=false)=>{
      const id=esc(p.registration), inactive=p.status==='Не действует', favorite=marks.has(p.registration);
      return `<tr data-record="${id}" class="${inactive?'registry-inactive':'registry-active'}${member?' registry-composition-member':''}"><td><button type="button" class="registry-name" data-action="open">${esc(productLabel(p))}</button>${p.groups.length?`<small class="registry-product-groups">${esc(p.groups.join('; '))}</small>`: ''}${basis.has(p.registration)?`<small>${esc(basis.get(p.registration))}</small>`:''}</td>
        <td>${esc(p.composition)}</td><td>${esc(p.applicant)}</td><td>${pdf(p)}</td><td>${esc(p.status)}</td>
        <td><div class="registry-actions">
        <button type="button" data-action="favorite" aria-pressed="${favorite}">${favorite?'Убрать из избранного':'В избранное'}</button></div></td></tr>`;
    };
    $('registry-rows').innerHTML=entries.slice(start,start+PAGE_SIZE).map(entry=>{
      if(entry.products.length===1)return productRow(entry.products[0]);
      const open=expandedGroups.has(entry.key);
      const composition=esc(entry.substances.join(' + '));
      return `<tr class="registry-composition-group" data-composition-group="${esc(entry.key)}"><td>
        <button class="registry-name" type="button" aria-expanded="${open}" aria-label="Группа (${entry.products.length}) · ${composition}">
          <span aria-hidden="true">${open?'▾':'▸'}</span> Группа (${entry.products.length})
        </button></td><td>${composition}</td><td></td><td></td><td></td><td></td></tr>`
        +(open?entry.products.map(p=>productRow(p,true)).join(''):'');
    }).join('')||'<tr><td class="empty" colspan="6">Препараты не найдены.</td></tr>';
    const missing=favoriteView?favorites().filter(p=>!byId.has(p.registration)):[];
    $('registry-missing').innerHTML=missing.length?'<h3>Отсутствуют в текущем выпуске</h3><ul>'+missing.map(p=>`<li>${esc(p.name)} <button type="button" data-remove="${esc(p.registration)}">Убрать из избранного</button></li>`).join('')+'</ul>':'';
  }

  function studyLink(s){
    return `${esc(s.result)} <a href="https://doi.org/${esc(s.doi)}" target="_blank" rel="noopener noreferrer">DOI ${esc(s.doi)}</a>`;
  }
  $('study-results').onclick=e=>{
    const button=e.target.closest('[data-study-card]');
    if(button)card(byId.get(button.dataset.studyCard),button.dataset.studyTarget);
  };
  function card(p, studyKey){
    const study=evidenceFor(p,studyKey)||ingredientStudy(p,studyKey,selected.culture);
    // Registration IDs remain available for deduplication. Suppress their lines in the visible source block.
    let dateCaption='';
    const info=p.info.trim().split('\n').map((line,index,lines)=>{
      const value=line.trim(), key=value.replace(/\s/g,'');
      if(key===p.registration||key.startsWith(p.registration+'/')){
        dateCaption=key===p.registration?'Дата государственной регистрации':'Дата дополнения к записи';
        return '';
      }
      if(/^(?:I{1,3}|IV|[1-4]|[-–])\s*\/\s*(?:I{1,3}|IV|[1-4]|[-–])$/i.test(value))return 'Классы опасности (для человека / для пчёл): '+value;
      if(/^\d{2}\.\d{2}\.\d{4}$/.test(value)){
        const caption=dateCaption||(index===lines.length-1?'Дата окончания регистрации':'Дата в реестре');
        dateCaption='';
        return caption+': '+value;
      }
      return value;
    }).filter(Boolean).join('\n');
    $('registry-card-name').textContent=`${p.name}, ${p.formulation}`;
    $('registry-card-body').innerHTML=`<p class="${p.status==='Не действует'?'registry-inactive':'registry-active'}"><strong>${esc(p.status)}</strong>
      ${p.exclusion_date?` · дата исключения ${esc(dateLabel(p.exclusion_date))}`:''}
      ${p.exclusion_reason?` · ${esc(p.exclusion_reason)}`:''}</p>
      <div><p><strong>Действующее вещество:</strong> ${esc(p.composition)}</p><p>Заявитель: ${esc(p.applicant)}${p.applicant_ids.filter(x=>/^\d+$/.test(x.value)).map(x=>` · ${esc(x.kind)} ${esc(x.value)}`).join('')}</p>
      <p>Группы: ${esc(p.groups.join('; '))} · PDF, стр. ${pdf(p)}</p></div>
      <details><summary>Информативный блок</summary><p class="registry-info">${esc(info)}</p></details>
      ${study?`<details><summary>Исследование ДВ · ${esc(study.label)}</summary><p>${esc(study.ingredient)}. ${studyLink(study)}</p></details>`:''}
      <h3>Регламенты применения</h3><div class="table-scroll"><table class="registry-table"><thead><tr>
      ${['Культура','Вредный объект / назначение','Норма','Способ и время обработки','Срок ожидания','Сроки выхода','Страница PDF'].map(x=>`<th scope="col">${x}</th>`).join('')}
      </tr></thead><tbody>${p.rules.map(r=>`<tr><td>${esc(r.culture)}</td><td>${esc(r.target)}</td><td>${esc(r.rate)}</td><td>${esc(r.method)}</td><td>${esc(r.waiting)}</td><td>${esc(r.reentry)}</td><td>${pdf(r)}</td></tr>`).join('')}</tbody></table></div>`;
    $('registry-card').showModal();
  }

  function toggleFavorite(registration,name){
    try{
      const next=structuredClone(getData()), current=next.registryFavorites||[];
      next.registryFavorites=current.some(p=>p.registration===registration)?current.filter(p=>p.registration!==registration):[...current,{registration,name}];
      save(next);
    }catch(e){toast(e.message);}
  }

  async function refresh(){
    if(loading)return;
    loading=true;
    const message=$('registry-message');
    $('registry-refresh').disabled=true;
    try{
      const read=async path=>{
        const response=await fetch('./data/'+path+'.json',{cache:'no-store'});
        if(!response.ok)throw Error('Обновите страницу и проверьте подключение к сайту.');
        return response.json();
      };
      const status=await read('status');
      const state=status.import;
      if(status.release&&(!edition||edition.release.digest!==status.release.digest||edition.release.edition!==status.release.edition)){
        const next=await read('edition');
        if(next){
          edition=next;
          byId=new Map(next.products.map(p=>[p.registration,p]));
          loadOptions();
          renderResults();
        }
      }
      $('registry-date').textContent=edition?`Выпуск от ${dateLabel(edition.release.edition)} · ${edition.release.products} записей`:'Данные реестра';
      $('registry-content').hidden=!edition;
      message.textContent=state.state==='importing'?`Проверяется ${state.file}. Обработано страниц: ${state.page}.`:state.message||(!edition?'Положите файл реестра в папку «Реестр → Входящие».':'');
      message.classList.toggle('error',state.state==='error');
      message.hidden=!message.textContent;
    }catch(e){message.textContent=e.message;message.classList.add('error');message.hidden=false;}
    finally{$('registry-refresh').disabled=false;loading=false;}
  }

  const refilter=()=>{page=1;renderResults();};
  const targets=[...weeds,...diseases,...pests];
  const filterFields=['registry-query','registry-rule-text','registry-applicant','registry-group','registry-status'];
  for(const id of ['weed-cycle','weed-type'])$(id).onchange=()=>{
    for(const filter of targetFilters.slice(1))filter.selected.clear();
    refreshWeeds();
    refilter();
  };
  $('study-enabled').onchange=refilter;
  $('registry-group-composition').onchange=()=>{
    expandedGroups.clear();
    refilter();
  };
  for(const id of filterFields)$(id).addEventListener('input',refilter);
  $('registry-substance-mode').addEventListener('change',refilter);
  $('registry-all').onclick=()=>{favoriteView=false;refilter();};
  $('registry-favorites').onclick=()=>{favoriteView=true;refilter();};
  $('registry-refresh').onclick=refresh;
  $('registry-reset').onclick=()=>{
    for(const id of filterFields)$(id).value='';
    $('study-enabled').checked=false;
    $('registry-group-composition').checked=false;
    expandedGroups.clear();
    for(const id of ['weed-cycle','weed-type'])$(id).value='';
    for(const filter of targetFilters){
      filter.selected.clear();
      targetMode(filter).value='any';
    }
    $('registry-substance-mode').value='any';
    for(const filter of filters){
      selected[filter.key].clear();
      choices(filter);
    }
    for(const menu of searchMenus)closeSearch(menu);
    refilter();
  };
  $('registry-prev').onclick=()=>{page--;renderResults();};
  $('registry-next').onclick=()=>{page++;renderResults();};
  document.querySelectorAll('#registry-panel [data-sort]').forEach(b=>b.onclick=()=>{
    const key=b.dataset.sort;ascending=key===sortKey?!ascending:true;sortKey=key;refilter();
  });
  const searchMenus=[
    ...filters.map(filter=>({element:filter.element,render:()=>choices(filter)})),
    ...targetFilters.map(filter=>({element:filter.element,render:()=>targetChoices(filter)}))
  ];
  function closeSearch(menu){
    if(!menu.element.open)return;
    menu.element.open=false;
    menu.element.querySelector('input').value='';
    menu.render();
  }
  document.addEventListener('click',e=>{
    for(const menu of searchMenus)if(!menu.element.contains(e.target))closeSearch(menu);
  },true);
  for(const menu of searchMenus){
    const {element,render}=menu, input=element.querySelector('input');
    element.addEventListener('toggle',()=>{
      if(element.open){
        for(const other of searchMenus)if(other!==menu)closeSearch(other);
      }else input.value='';
      render();
    });
    element.addEventListener('keydown',e=>{
      if(e.key!=='Escape'||!element.open)return;
      e.preventDefault();
      closeSearch(menu);
      element.querySelector('summary').focus();
    });
    input.addEventListener('input',render);
  }
  for(const filter of targetFilters){
    targetMode(filter).onchange=refilter;
    filter.element.querySelector('.registry-choices').onchange=e=>{
      const {checked,value}=e.target;
      if(checked){
        filter.selected.add(value);
        for(const other of targetFilters)if(other!==filter)other.selected.clear();
        if(filter.id!=='weed-species')for(const id of ['weed-cycle','weed-type'])$(id).value='';
      }else filter.selected.delete(value);
      refilter();
      filter.element.querySelector(`input[type="checkbox"][value="${CSS.escape(value)}"]`)?.focus();
    };
  }
  for(const filter of filters){
    filter.element.onchange=e=>{
      if(e.target.type!=='checkbox')return;
      const set=selected[filter.key];
      if(e.target.checked)set.add(e.target.value);else set.delete(e.target.value);
      showSelection(filter,set.size);
      refilter();
    };
  }
  $('registry-rows').onclick=e=>{
    if(e.target.closest('a'))return;
    const group=e.target.closest('[data-composition-group]');
    if(group){
      const key=group.dataset.compositionGroup;
      if(expandedGroups.has(key))expandedGroups.delete(key);else expandedGroups.add(key);
      renderResults();
      const row=[...$('registry-rows').querySelectorAll('[data-composition-group]')].find(row=>row.dataset.compositionGroup===key);
      row?.querySelector('button').focus({preventScroll:true});
      return;
    }
    const row=e.target.closest('[data-record]'), p=byId.get(row?.dataset.record);
    if(!p)return;
    const action=e.target.closest('button')?.dataset.action;
    if(action==='favorite')return toggleFavorite(p.registration,p.name);
    card(p);
  };
  $('registry-missing').onclick=e=>{
    const id=e.target.closest('[data-remove]')?.dataset.remove;
    if(id)toggleFavorite(id);
  };
  refresh();
  setInterval(refresh,60000);
  return renderResults;
}
