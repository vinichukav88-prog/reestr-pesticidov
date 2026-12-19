import {readPublic as fetch} from './public-assets.mjs?v=423a34167a2df07f';
import {linkedTargetMatches} from './registry-efficacy.mjs?v=423a34167a2df07f';
import {initProductEfficacy} from './registry-efficacy-ui.mjs?v=423a34167a2df07f';
import {filterMarkup,filterInput,bindFilter} from './search-filters.mjs?v=423a34167a2df07f';
import {initComparison,hasIngredientStudies,ingredientStudy} from './registry-comparison.mjs?v=423a34167a2df07f';
import {productLabel} from './formulation.mjs?v=423a34167a2df07f';
import {registryCrops} from './registry-crops.mjs?v=423a34167a2df07f';
import {diseases,pests,objects,objectBasis} from './registry-objects.mjs?v=423a34167a2df07f';
import {weeds} from './registry-weeds.mjs?v=423a34167a2df07f';
import {studies, evidenceFor, targetBasis} from './registry-evidence.mjs?v=423a34167a2df07f';
import {substanceLabel, substanceKey, registrySubstances, registryComposition, registryIngredientsKey, registryIngredientLines, groupRegistryProducts, sameFullComposition, regulationSearch, ruleMatches, registryText, registryMatches, registryDraft, registryDuplicate, resolveEvidenceRules, rateUnitNote, registryWarnings, registryFilterGroup, hasRegistryGroup} from './registry-core.mjs?v=423a34167a2df07f';

const PAGE_SIZE=30;
const FIELDS=[['substance','Действующее вещество','Все вещества'],['culture','Культура','Все культуры'],
  ['method','Способ обработки','Все способы'],['bees','Класс опасности для пчёл','Все классы'],['human','Класс опасности для человека','Все классы']];
const TARGET_FIELDS=[['weed-species','Сорняк','Все виды',weeds],['disease','Болезнь','Все',diseases],['pest','Вредитель','Все',pests]];
const COLUMNS=[['name','Наименование'],['composition','Содержание д.в.'],['applicant','Заявитель'],['page','Страницы PDF']];
const dateLabel=value=>value?.split('-').reverse().join('.')||'—';
const collator=new Intl.Collator('ru',{numeric:true,sensitivity:'base'});

export function initRegistry({getData,save,esc,toast,showProduct,navigate}){
  const $=id=>document.getElementById(id);
  document.querySelector('nav').insertAdjacentHTML('afterbegin','<button class="nav" data-view="registry">Реестр пестицидов</button>');
  const fieldsFor=keys=>FIELDS.filter(([key])=>keys.includes(key)).map(([key,label,empty])=>filterMarkup('registry-'+key,label,empty,`data-field="${key}"`,
    key==='substance'?'<label>Совпадение<select id="registry-substance-mode"><option value="any">ИЛИ — хотя бы одно вещество</option><option value="all">И — все выбранные вещества</option><option value="exact">Точно — только выбранные ДВ</option></select></label>':'')).join('');
  const compactFilters=matchMedia('(max-width:1300px)').matches;
  const group=(name,title,path,content)=>`<details class="reg-section reg-${name}" ${name==='search'||!compactFilters?'open':''}>
    <summary><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>${title}</summary>
    <div class="reg-fields">${content}</div>
  </details>`;
  document.querySelector('footer').insertAdjacentHTML('beforebegin',`
    <section id="registry-panel" hidden>
      <p id="registry-message" role="status" hidden></p>
      <div id="registry-content" hidden>
        <div class="registry-bar" aria-label="Вкладки реестра">
          <button id="registry-toggle" type="button" aria-controls="registry-tools" aria-expanded="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h6m3 0h9M3 12h12m3 0h3M3 18h3m3 0h12M9 3v6m7 0v6M7 15v6"/></svg>Фильтры</button>
          <button id="registry-reset" type="button" aria-label="Сбросить фильтры"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5v6h6M4 10a8 8 0 1 1 1 7"/></svg>Сбросить</button>
          <button id="registry-all" aria-pressed="true">Все препараты</button>
          <button id="registry-favorites" aria-pressed="false">Избранные</button>
        </div>
        <div class="registry-filters reg-sections" id="registry-tools">
          ${group('search','Поиск','M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',`
            <label>Название препарата<input id="registry-query" type="search" placeholder="Введите название"></label>
            <label>Поиск по тексту реестра<input id="registry-rule-text" type="search" placeholder="Например, соль"></label>
            <label>Заявитель<input id="registry-applicant" type="search" placeholder="Организация"></label>
          `)}
          ${group('use','Препарат и применение','M9 3h6M10 3v7L4 20q0 1 1 1h14q1 0 1-1l-6-10V3M8 14h8',`
            <label>Группа препарата<select id="registry-group"><option value="">Все группы</option></select></label>
            ${fieldsFor(['substance','culture','method'])}
          `)}
          ${group('objects','Вредные объекты','M12 22v-9M12 16C4 16 3 12 3 7c6 0 9 4 9 9Zm0-3C12 6 16 3 21 3c0 6-2 10-9 10Z',`
            <label>Сорняки · тип<select id="weed-type"><option value="">Все типы</option>${['Двудольные','Злаковые','Споровые'].map(x=>`<option>${x}</option>`).join('')}</select></label>
            <label>Сорняки · цикл<select id="weed-cycle"><option value="">Все циклы</option>${['Однолетние','Многолетние','Зимующие'].map(x=>`<option>${x}</option>`).join('')}</select></label>
            ${TARGET_FIELDS.map(([id,label,empty])=>filterMarkup('registry-'+id,label,empty,`data-target-field="${id}"`,
            `<label>Совпадение<select aria-label="Совпадение по фильтру «${label}»"><option value="any">ИЛИ — хотя бы один объект</option><option value="all">И — все в одном регламенте</option></select></label>`)).join('')}
          `)}
          ${group('safety','Классы опасности','M12 2 3 6v6q1 6 9 10 8-4 9-10V6ZM12 8v5m0 3v.2',fieldsFor(['bees','human']))}
          ${group('status','Статус и группировка','M3 6h4m4 0h10M3 17h10m4 0h4M7 4h4v4H7zM13 15h4v4h-4z',`
            <label>Статус регистрации<select id="registry-status"><option value="">Все статусы</option><option>Действует</option><option>Не действует</option></select></label>
            <label hidden><input id="study-enabled" type="checkbox"> Показывать также по исследованиям ДВ</label>
            <label class="check registry-grouping"><input id="registry-group-composition" type="checkbox"> Группировка по ДВ</label>
            <label class="check registry-grouping" title="Полное совпадение веществ, их концентраций, антидота и препаративной формы"><input id="registry-full-analogs" type="checkbox" disabled> Учесть концентрацию и антидот</label>
          `)}
        </div>
        <div id="registry-active-filters" class="registry-active-filters" aria-label="Выбранные фильтры"></div>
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
    <dialog id="registry-card" class="registry-card" aria-labelledby="registry-card-name"><button type="button" class="atlas-close close" data-close="registry-card" aria-label="Закрыть">×</button><div id="registry-card-body"></div></dialog>`);
  $('subtitle').insertAdjacentHTML('afterend',`<div class="registry-edition">
    <span id="registry-date">Данные реестра</span>
    <button id="registry-refresh" type="button" aria-label="Обновить данные на экране" title="Обновить данные на экране">↻</button>
  </div>`);
  const efficacy=initProductEfficacy(esc);
  let edition=null, byId=new Map(), timer=null, loading=false;
  let page=1, favoriteView=false, sortKey='name', ascending=true;
  const expandedGroups=new Set();
  let efficacyScope=null;
  let matchingCardRule=null;
  const selected=Object.fromEntries(FIELDS.map(([key])=>[key,new Set()]));
  const dictionaries=Object.fromEntries(FIELDS.map(([key])=>[key,new Map()]));
  const filters=FIELDS.map(([key,label,empty])=>({key,label,empty,element:document.querySelector(`[data-field="${key}"]`)}));
  const favorites=()=>getData().registryFavorites||[];
  const pdfPage=page=>`<a href="./ref/data/registry.pdf#page=${esc(page)}" target="_blank" rel="noopener noreferrer" aria-label="Открыть PDF, страница ${esc(page)}">${esc(page)}</a>`;
  function productPageLinks(product){
    const pages=new Set([product.page,...product.rules.map(rule=>rule.page)]);
    return [...pages].sort((a,b)=>a-b).map(pdfPage).join(', ');
  }

  function showSelection(filter,count){
    const caption=count?`Выбрано: ${count}`:filter.empty;
    filterInput(filter.element).placeholder=caption;
  }

  const substanceAliases=new Map();
  function choices(filter){
    const {key,element}=filter, chosen=selected[key], input=filterInput(element);
    const query=key==='substance'?substanceKey(input.value):registryText(input.value);
    const found=[...dictionaries[key]].filter(([id])=>!query||id.includes(query)||
      key==='substance'&&substanceAliases.get(id)?.some(text=>text.includes(registryText(input.value))));
    const shown=found.slice(0,100);
    if(!query)for (const id of chosen) if(!shown.some(([value])=>value===id))shown.unshift([id,dictionaries[key].get(id)||id]);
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
    substanceAliases.clear();
    for(const p of byId.values()){
      if(group&&!hasRegistryGroup(p,group))continue;
      for(const raw of p.substances||[]){
        const id=substanceKey(raw),original=registryText(raw);
        if(original!==id){
          if(!substanceAliases.has(id))substanceAliases.set(id,[]);
          const aliases=substanceAliases.get(id);
          if(!aliases.includes(original))aliases.push(original);
        }
      }
      for(const raw of registrySubstances(p)){
        const label=substanceLabel(raw), id=substanceKey(raw);
        if(id&&!options.has(id))options.set(id,label);
      }
    }
    dictionaries.substance=new Map([...options].sort((a,b)=>collator.compare(a[1],b[1])));
    // Keep unmatched components in exact searches, even while loading a new edition.
    if($('registry-substance-mode').value==='any')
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
      p.groups.forEach(g=>groups.add(registryFilterGroup(g)));
      p.hazard_bees.forEach(x=>add('bees',x));
      p.hazard_human.forEach(x=>add('human',x));
      for(const r of p.rules){
        r.cultures=registryCrops(r.culture);
        r.cultures.forEach(x=>add('culture',x));
        r.methods.forEach(x=>add('method',x));
      }
    }
    group.innerHTML='<option value="">Все группы</option>'+[...groups].sort(collator.compare).map(g=>`<option>${esc(g)}</option>`).join('');
    if(groups.has(previous))group.value=previous;
    for(const filter of filters){
      const dict=dictionaries[filter.key];
      dictionaries[filter.key]=new Map([...dict].sort((a,b)=>collator.compare(a[1],b[1])));
      if(filter.key!=='substance')for(const id of selected[filter.key])if(!dict.has(id))selected[filter.key].delete(id);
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
    const query=registryText(filterInput(element).value);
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
    if(selected.substance.size && $('registry-substance-mode').value==='exact')
      chip('ДВ · точный состав',()=>{$('registry-substance-mode').value='any';});
    if($('study-enabled').checked)chip('По исследованиям ДВ',()=>{$('study-enabled').checked=false;});
    if(efficacyScope)chip(efficacyScope.culture+' · '+efficacyScope.label,()=>{efficacyScope=null;});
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
    const resolved=efficacyScope&&resolveEvidenceRules(edition,efficacyScope.edition,efficacyScope.ruleIds);
    if(efficacyScope)filter.ruleIds=new Set([...byId.values()].flatMap(p=>p.rules
      .filter(r=>resolved?.ids.has(r.id)&&linkedTargetMatches(r,efficacyScope.culture,efficacyScope.label)).map(r=>r.id)));
    const grouped=Boolean($('weed-type').value||$('weed-cycle').value);
    const keys=targetFilter?[...targetFilter.selected]:grouped?weedOptions().map(w=>w.key):[];
    const needsTarget=Boolean(targetFilter||grouped);
    const basisCache=new Map();
    const ruleBasis=(r,key,crops=filter.culture)=>{
      const object=objects.get(key);
      const id=JSON.stringify([key,r.group_name,r.target,object||key==='Заразиха подсолнечника'?r.culture:'',crops===filter.culture]);
      if(!basisCache.has(id)){
        basisCache.set(id,object?objectBasis(r,object,crops):targetBasis(r,key));
      }
      return basisCache.get(id);
    };
    const incompatibleHost=key=>{
      const hosts=objects.get(key)?.hosts;
      return hosts?.length&&filter.culture.size&&!hosts.some(c=>filter.culture.has(registryText(c)));
    };
    const targetsMatch=r=>!needsTarget||keys[requireAll?'every':'some'](key=>!incompatibleHost(key)&&ruleBasis(r,key));
    matchingCardRule=needsTarget||filter.method.size||filter.culture.size||filter.group||filter.text||efficacyScope
      ? (p,r)=>ruleMatches(p,r,filter)&&targetsMatch(r)
      : null;
    const candidates=[...byId.values()].filter(p=>(!favoriteView||marks.has(p.registration))&&registryMatches(p,filter));
    const sameCulture=r=>!filter.culture.size||r.cultures.some(c=>filter.culture.has(registryText(c)));
    const basis=new Map();
    const extra=[];
    const productMatches=new Map();
    const registeredMatches=(p,key)=>{
      if(incompatibleHost(key))return '';
      let productRules=productMatches.get(p.registration);
      if(!productRules){
        productRules=p.rules.filter(r=>ruleMatches(p,r,filter)&&(!requireAll||targetsMatch(r)));
        productMatches.set(p.registration,productRules);
      }
      const reasons=productRules.map(r=>ruleBasis(r,key)).filter(Boolean);
      return reasons.find(s=>s.startsWith('Вид указан'))||reasons.find(s=>!s.includes('«некоторые»'))||reasons[0];
    };
    const results=candidates.filter(p=>{
      if(efficacyScope&&p.status!=='Действует')return false;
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
    box.hidden=Boolean(efficacyScope)||!studyKeys.length||!$('study-enabled').checked;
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
    const fullAnalogs=groupedByComposition&&$('registry-full-analogs').checked;
    const entries=groupedByComposition?groupRegistryProducts(results,fullAnalogs):results.map(p=>({products:[p]}));
    const pages=Math.max(1,Math.ceil(entries.length/PAGE_SIZE));
    page=Math.min(page,pages);
    const start=(page-1)*PAGE_SIZE;
    $('registry-all').setAttribute('aria-pressed',String(!favoriteView));
    $('registry-favorites').setAttribute('aria-pressed',String(favoriteView));
    $('registry-favorites').textContent=`Избранные (${marks.size})`;
    $('registry-count').textContent=entries.length?`${start+1}–${Math.min(start+PAGE_SIZE,entries.length)} из ${entries.length}`+
        (groupedByComposition?` ${entries.length%10===1&&entries.length%100!==11?'позиции':'позиций'} · препаратов: ${results.length}`:''):'0 препаратов';
    if(efficacyScope&&!resolved)$('registry-count').textContent+=' · исходные ссылки на регламенты недоступны';
    else if(resolved?.missing)$('registry-count').textContent+=` · без совпадения в действующих регламентах: ${resolved.missing}`;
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
      const warnings=registryWarnings(p);
      const cropRules=selected.culture.size?p.rules.filter(r=>ruleMatches(p,r,filter)&&targetsMatch(r)):[];
      const preSowing=cropRules.length&&cropRules.every(r=>r.cultures.includes('Поля под посев'));
      return `<tr data-record="${id}" class="${inactive?'registry-inactive':'registry-active'}${member?' registry-composition-member':''}"><td><button type="button" class="registry-name" data-action="open">${esc(productLabel(p))}</button>${p.groups.length?`<small class="registry-product-groups">${esc(p.groups.join('; '))}</small>`: ''}${basis.has(p.registration)?`<small>${esc(basis.get(p.registration))}</small>`:''}${preSowing?'<small>Поле до посева или посадки</small>':''}${warnings.length?`<small class="registry-caution" title="${esc(warnings.join(' '))}">Сверить с PDF</small>`:''}<button type="button" data-action="efficacy" class="re-open" aria-busy="true" aria-haspopup="dialog" title="Загрузка оценок">Эффективность</button></td>
        <td>${esc(registryComposition(p)||'Не указано')}</td><td>${esc(p.applicant||'Не указано')}</td><td>${productPageLinks(p)}</td><td>${esc(p.status)}</td>
        <td><div class="registry-actions"><button type="button" data-action="price"${inactive?' disabled':''}>Добавить в прайс</button>
        <button type="button" data-action="favorite" aria-pressed="${favorite}">${favorite?'Убрать из избранного':'В избранное'}</button></div></td></tr>`;
    };
    $('registry-rows').innerHTML=entries.slice(start,start+PAGE_SIZE).map(entry=>{
      if(entry.products.length===1)return productRow(entry.products[0]);
      const open=expandedGroups.has(entry.key);
      const first=entry.products[0];
      const composition=esc(fullAnalogs?registryComposition(first)+' · '+first.formulation:entry.substances.join(' + '));
      return `<tr class="registry-composition-group" data-composition-group="${esc(entry.key)}"><td>
        <button class="registry-name" type="button" aria-expanded="${open}" aria-label="Группа (${entry.products.length}) · ${composition}">
          <span aria-hidden="true">${open?'▾':'▸'}</span> Группа (${entry.products.length})
        </button></td><td>${composition}${!fullAnalogs&&!sameFullComposition(entry.products)?'<small>Полное совпадение состава и формы не подтверждено</small>':''}</td><td></td><td></td><td></td><td></td></tr>`
        +(open?entry.products.map(p=>productRow(p,true)).join(''):'');
    }).join('')||'<tr><td class="empty" colspan="6">Препараты не найдены.</td></tr>';
    efficacy.decorate($('registry-rows'),edition,byId);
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

    const matches=new Set(matchingCardRule?p.rules.filter(r=>matchingCardRule(p,r)):[]);
    const rules=[...matches,...p.rules.filter(r=>!matches.has(r))];
    const study=evidenceFor(p,studyKey)||ingredientStudy(p,studyKey,selected.culture);
    // Registration IDs remain available for deduplication. Suppress their lines in the visible source block.
    let dateCaption='';
    const info=p.info.trim().split('\n').map((line,index,lines)=>{
      const value=line.trim(), key=value.replace(/\s/g,'');
      if(key===p.registration||key.startsWith(p.registration+'/')){
        dateCaption=key===p.registration?'Дата государственной регистрации':'Дата дополнения к записи';
        return '';
      }
      if(p.hazard_raw?.split('\n').some(v=>v.trim()===value))return 'Класс опасности в PDF: '+value;
      if(/^\d{2}\.\d{2}\.\d{4}$/.test(value)){
        const caption=dateCaption||(index===lines.length-1?'Дата окончания регистрации':'Дата в реестре');
        dateCaption='';
        return caption+': '+value;
      }
      return value;
    }).filter(Boolean).join('\n');
    const dialog=$('registry-card'), body=$('registry-card-body');
    const draft=registryDraft(p,edition.release);
    const existing=registryDuplicate(getData().products,draft);
    const marked=favorites().some(item=>item.registration===p.registration);
    const crops=[...new Set(p.rules.map(rule=>rule.culture).filter(Boolean))];
    const key=registryIngredientsKey(p);
    const analogs=key?edition.products.filter(other=>other.registration!==p.registration&&other.status==='Действует'&&registryIngredientsKey(other)===key).sort((a,b)=>collator.compare(a.name,b.name)):[];
    const list=values=>values.length?`<ul>${values.map(value=>`<li>${esc(value)}</li>`).join('')}</ul>`:'<p>Не указано</p>';
    const bands=new Map();
    for(const r of rules){
      const group=JSON.stringify([r.method,r.waiting,r.reentry]);
      if(!bands.has(group))bands.set(group,[]);
      bands.get(group).push(r);
    }
    function intervalLabels(value,firstLabel,secondLabel){
      const pair=/^\s*([\d.,–—\s-]+)\s*\(([\d.,–—\s-]+)\)\s*$/.exec(value||'');
      return pair?[[firstLabel,pair[1].trim()],[secondLabel,pair[2].trim()]]:[[firstLabel+' ('+secondLabel.toLowerCase()+')',value||'—']];
    }
    const regulations=[...bands.values()].map(rows=>{
      const first=rows[0];
      const method=(first.method||'').split(/(?=расход рабочей жидкости)/iu);
      const parameters=[...intervalLabels(first.waiting,'Срок ожидания, дни','Число обработок'),...intervalLabels(first.reentry,'Выход на ручные работы, дни','Механизированные работы, дни')];
      return `<tbody><tr class="atlas-band"><th scope="rowgroup" colspan="3"><strong>${esc(method[0]||'Способ не указан')}</strong>
        ${method.slice(1).map(line=>`<small>${esc(line)}</small>`).join('')}
        <div class="atlas-params">${parameters.map(([label,value])=>`<span>${esc(label)} <b>${esc(value)}</b></span>`).join('')}</div></th></tr>
        ${rows.map(r=>`<tr class="atlas-rule"><th scope="row">${esc(r.culture)||'—'}${matches.has(r)?'<small>Совпадает с фильтрами</small>':''}</th>
        <td data-label="Норма">${esc(r.rate)||'—'}<small>${esc(rateUnitNote(p,r))}</small></td>
        <td data-label="Вредный объект">${esc(r.target)||'—'}<small>PDF, стр. ${pdfPage(r.page)}</small></td></tr>`).join('')}</tbody>`;
    }).join('');
    body.innerHTML=`<header class="atlas-hero"><div><p class="atlas-kicker">Реестр пестицидов</p>
      <h2 id="registry-card-name">${esc(p.name)} <small>${esc(p.formulation)}</small></h2><p>${esc(p.groups.join(' · '))}</p>
      <div class="atlas-actions"><button type="button" data-star aria-pressed="${marked}">${marked?'В избранном':'В избранное'}</button>
      <button type="button" class="primary" data-price ${!existing&&p.status!=='Действует'?'disabled':''}>${existing?'Открыть в моём прайсе':'В мой прайс'}</button></div></div>
      <aside class="atlas-folio"><small>Регистрационный номер</small><strong>${esc(p.registration)}</strong>
      <span>${esc([p.status,p.exclusion_date&&dateLabel(p.exclusion_date),p.exclusion_reason].filter(Boolean).join(' · '))}</span>
      <small>Реестр от ${esc(dateLabel(edition.release.edition))} · PDF, стр. ${productPageLinks(p)}</small></aside></header>
      <dl class="atlas-id">${[['Заявитель',p.applicant],['Класс опасности для человека',p.hazard_human.join(', ')],['Класс опасности для пчёл',p.hazard_bees.join(', ')]].map(([label,value])=>`<div><dt>${label}</dt><dd>${esc(value||'Не указан')}</dd></div>`).join('')}</dl>
      <div class="atlas-facts"><section><h3>Действующие вещества</h3>${list(registryIngredientLines(p))}</section>
      <section><h3>Культуры в реестре</h3>${list(crops)}</section></div>
      <section><h3>Регламент применения</h3>${registryWarnings(p).map(w=>`<p class="registry-caution">${esc(w)}</p>`).join('')}
      ${regulations?`<table class="atlas-table"><thead><tr><th scope="col">Культура</th><th scope="col">Норма препарата</th><th scope="col">Вредный объект / назначение</th></tr></thead>${regulations}</table>`:'<p>В этой записи регламент не указан.</p>'}</section>
      <section><h3>Полные аналоги по действующим веществам</h3>
      ${analogs.length?`<p>Совпадают вещества, их концентрации и антидот при его наличии. Регламент указан в карточке каждого препарата.</p><ul class="atlas-analogs">${analogs.map(a=>`<li><button type="button" class="registry-name" data-analog="${esc(a.registration)}">${esc([a.name,a.formulation].filter(Boolean).join(', '))}</button> <small>${esc(a.registration)}</small></li>`).join('')}</ul>`:`<p>${key?'Других действующих регистраций с таким составом в этом выпуске не найдено.':'По данным этой записи точное совпадение состава подтвердить не удалось.'}</p>`}</section>
      <details><summary>Сведения исходной записи</summary><p class="registry-info">${esc(info)}</p>
      ${p.applicant_ids.map(x=>esc(x.kind)+' '+esc(x.value)).join(' · ')}<p>${esc(p.composition)}</p></details>
      <button type="button" id="registry-card-efficacy">Эффективность по составу</button>
      ${study?`<details><summary>Исследование ДВ · ${esc(study.label)}</summary><p>${esc(study.ingredient)}. ${studyLink(study)}</p></details>`:''}`;
    body.querySelector('[data-star]').onclick=event=>{
      toggleFavorite(p.registration,p.name);
      const active=favorites().some(item=>item.registration===p.registration);
      event.currentTarget.setAttribute('aria-pressed',String(active));
      event.currentTarget.textContent=active?'В избранном':'В избранное';
    };
    body.querySelector('[data-price]').onclick=()=>{
      dialog.close();
      navigate('price');
      if(existing?.hidden)toast('Позиция находится в архиве прайса.');
      showProduct(existing?.id||null,existing?null:draft);
    };
    body.querySelectorAll('[data-analog]').forEach(button=>button.onclick=()=>card(byId.get(button.dataset.analog)));
    $('registry-card-efficacy').onclick=()=>{
      $('registry-card').close();
      efficacy.open(p,edition);
    };
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
    dialog.querySelector('.atlas-close').focus({preventScroll:true});
  }

  function toggleFavorite(registration,name){
    try{
      const next=structuredClone(getData()), current=next.registryFavorites||[];
      next.registryFavorites=current.some(p=>p.registration===registration)?current.filter(p=>p.registration!==registration):[...current,{registration,name}];
      save(next);
    }catch(e){toast(e.message);}
  }

  async function readRegistry(path){
    const response=await fetch('./data/registry-'+path+'.json',{cache:'no-store'});
    if(!response.ok)throw Error('Не удалось загрузить реестр пестицидов.');
    return response.json();
  }
  let editionRequest=null;
  function releasedEdition(release){
    if(!release)throw Error('Нет опубликованного выпуска реестра.');
    if(edition&&edition.release.digest===release.digest&&edition.release.edition===release.edition)return Promise.resolve(edition);
    const key=release.edition+'/'+release.digest;
    if(editionRequest?.key!==key){
      const request={key,promise:readRegistry('edition')};
      editionRequest=request;
      request.promise.catch(()=>{if(editionRequest===request)editionRequest=null;});
    }
    return editionRequest.promise;
  }
  async function priceEdition(){
    const status=await readRegistry('status');
    return releasedEdition(status.release);
  }
  async function refresh(){
    if(loading)return;
    loading=true;
    const message=$('registry-message');
    $('registry-refresh').disabled=true;
    try{
      const status=await readRegistry('status');
      const state=status.import;
      if(status.release&&(!edition||edition.release.digest!==status.release.digest||edition.release.edition!==status.release.edition)){
        const next=await releasedEdition(status.release);
        if(next){
          edition=next;
          byId=new Map(next.products.map(p=>[p.registration,p]));
          loadOptions();
          renderResults();
        }
      }
      $('registry-date').textContent=edition?`${edition.release.products.toLocaleString('ru-RU')} записей · Выпуск от ${dateLabel(edition.release.edition)}`:'Данные реестра';
      $('registry-content').hidden=!edition;
      message.textContent=state.state==='importing'?`Проверяется ${state.file}. Обработано страниц: ${state.page}.`:state.message||(!edition?'Положите файл реестра в папку «Реестр → Входящие».':'');
      message.classList.toggle('error',state.state==='error');
      message.hidden=!message.textContent;
    }catch(e){message.textContent=e.message;message.classList.add('error');message.hidden=false;}
    finally{$('registry-refresh').disabled=false;loading=false;}
  }

  const refilter=()=>{page=1;renderResults();};
  const targets=[...weeds,...diseases,...pests];
  const targetName=t=>t.label.split(' / ');
  const filterFields=['registry-query','registry-rule-text','registry-applicant','registry-group','registry-status'];
  for(const id of ['weed-cycle','weed-type'])$(id).onchange=()=>{
    for(const filter of targetFilters.slice(1))filter.selected.clear();
    refreshWeeds();
    refilter();
  };
  $('study-enabled').onchange=refilter;
  $('registry-group-composition').onchange=()=>{
    $('registry-full-analogs').disabled=!$('registry-group-composition').checked;
    if($('registry-full-analogs').disabled)$('registry-full-analogs').checked=false;
    expandedGroups.clear();
    refilter();
  };
  $('registry-full-analogs').onchange=()=>{expandedGroups.clear();refilter();};
  for(const id of filterFields)$(id).addEventListener('input',refilter);
  $('registry-substance-mode').addEventListener('change',refilter);
  $('registry-all').onclick=()=>{favoriteView=false;refilter();};
  $('registry-favorites').onclick=()=>{favoriteView=true;refilter();};
  $('registry-refresh').onclick=refresh;
  $('registry-toggle').onclick=()=>{
    const panel=$('registry-tools');
    panel.hidden=!panel.hidden;
    $('registry-toggle').setAttribute('aria-expanded',String(!panel.hidden));
  };
  $('registry-reset').onclick=()=>{
    efficacyScope=null;
    for(const id of filterFields)$(id).value='';
    $('study-enabled').checked=false;
    $('registry-group-composition').checked=false;
    $('registry-full-analogs').checked=false;
    $('registry-full-analogs').disabled=true;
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
    for(const menu of searchMenus)menu.close();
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
  for(const menu of searchMenus)menu.close=bindFilter(menu.element,menu.render);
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
    if(action==='efficacy')return efficacy.open(p,edition);
    if(action==='favorite')return toggleFavorite(p.registration,p.name);
    if(action==='price'){
      if(p.status!=='Действует')return;
      const draft=registryDraft(p,edition.release),duplicate=registryDuplicate(getData().products,draft);
      if(duplicate)return toast(duplicate.hidden?'Препарат уже есть в архиве прайса.':'Препарат уже есть в прайсе.');
      return showProduct(null,draft);
    }
    card(p);
  };
  $('registry-missing').onclick=e=>{
    const id=e.target.closest('[data-remove]')?.dataset.remove;
    if(id)toggleFavorite(id);
  };
  return {
    priceEdition,
    productCount:async()=>(await readRegistry('status')).release?.products,
    createComparison(root){return initComparison(root,targets,esc,productLabel);},
    async comparisonContext(scope,sourceEdition){
      let current=edition;
      if(!current){
        const response=await fetch('./data/registry-edition.json',{cache:'no-store'});
        if(!response.ok)throw Error('Реестр недоступен');
        current=await response.json();
        for(const p of current.products)for(const r of p.rules)r.cultures=registryCrops(r.culture);
      }
      const ids=resolveEvidenceRules(current,sourceEdition,scope.regulations)?.ids;
      const target=targets.find(t=>targetName(t).some(n=>registryText(n)===registryText(scope.object)))?.key||'';
      const rows=ids?current.products.filter(p=>p.status==='Действует'&&p.rules.some(r=>ids.has(r.id)&&linkedTargetMatches(r,scope.culture,scope.label))):[];
      return {rows,target,edition:new Map(current.products.map(p=>[p.registration,p]))};
    },
    render(view,scope){
    const on=view==='registry';
    $('registry-panel').hidden=!on;
    if(!on){for(const menu of searchMenus)menu.close();if(timer!==null){clearInterval(timer);timer=null;}return;}
    if(scope){
      $('registry-reset').click();
      favoriteView=false;
      if(scope.requiredIngredients?.length || scope.exactIngredients?.length){
        $('registry-substance-mode').value=scope.requiredIngredients ? 'all' : 'exact';
        for(const name of scope.requiredIngredients || scope.exactIngredients)selected.substance.add(substanceKey(name));
        choices(filters.find(f=>f.key==='substance'));
      }else efficacyScope=scope;
    }
    $('breadcrumb').textContent=$('title').textContent='Реестр пестицидов';
    $('subtitle').textContent='';
    renderResults();
    if(timer===null){refresh();timer=setInterval(refresh,60000);}
  }};
}
