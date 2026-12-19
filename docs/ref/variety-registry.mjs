import {filterMarkup,filterInput,bindFilter} from './search-filters.mjs?v=423a34167a2df07f';
import {defaultCrops,filterVarieties,loadVarieties,norm,patentLabels,regionLabel,varietyTraits} from './variety-catalog.mjs?v=423a34167a2df07f';
import {canForecastVariety} from './climate-guide.mjs?v=423a34167a2df07f';
import {technologyEvidence} from './variety-technologies.mjs?v=423a34167a2df07f';

const fields=[
  ['crop','Культура','Все культуры'],
  ['season','Форма культуры','Все формы'],
  ['wheat','Вид пшеницы','Все виды'],
  ['technology','Технология','Все технологии'],
  ['region','Регион допуска','Все регионы и зоны'],
  ['maturity','Группа спелости','Все группы'],
  ['patent','Наличие патента','Все статусы']
];
const options=values=>[...new Set(values)].filter(Boolean).sort((a,b)=>a.localeCompare(b,'ru',{numeric:true})).map(value=>[value,value]);

function makePicker(element,empty,esc,onChange){
  const search=filterInput(element),list=element.querySelector('.registry-choices');
  let choices=[];
  const selected=new Set();
  const selectedChoices=()=>choices.filter(([key])=>selected.has(key));
  function caption(){
    const labels=selectedChoices().map(([,label])=>label);
    search.placeholder=labels.length>1?`Выбрано: ${labels.length}`:labels[0]||empty;
    search.title=labels.join(', ');
  }
  function showChoices(){
    const q=norm(search.value);
    const shown=choices.filter(([,label])=>norm(label).includes(q));
    list.innerHTML=shown.map(([key,label])=>`<label><input type="checkbox" value="${esc(key)}"${selected.has(key)?' checked':''}> ${esc(label)}</label>`).join('')||'<small>Совпадений нет</small>';
  }
  bindFilter(element,showChoices);
  list.onchange=e=>{
    const box=e.target;
    if(box.checked)selected.add(box.value);else selected.delete(box.value);
    caption();onChange();
  };
  return {selected,selectedChoices,remove(key){
    selected.delete(key);caption();showChoices();
    onChange();
  },setChoices(next){
    choices=next;
    const keys=new Set(next.map(([key])=>key));
    for(const key of selected)if(!keys.has(key))selected.delete(key);
    element.closest('.registry-picker').hidden=!choices.length;
    if(!choices.length)element.open=false;
    caption();if(element.open)showChoices();
  },reset(){selected.clear();element.open=false;search.value='';caption();}};
}

export function initVarietyRegistry({esc,navigate}) {
  const $=id=>document.getElementById(id);
  document.querySelector('.sidebar nav').insertAdjacentHTML('beforeend','<button class="nav" data-view="varieties">Реестр сортов и гибридов</button>');
  document.querySelector('footer').insertAdjacentHTML('beforebegin',`<section id="variety-registry" hidden>
    <p class="field-note" id="vr-edition"></p>
    <form id="vr-filters" class="registry-filters">
      <div class="registry-searches">
        <label>Название или код<input name="query" type="search" placeholder="Введите часть названия"></label>
        <label>Поиск по тексту реестра<input name="text" type="search" placeholder="Например, пшеница озимая или номер патента"></label>
      </div>
      ${fields.map(([key,label,empty])=>filterMarkup('vr-'+key,label,empty,`data-vr-field="${key}"`)).join('')}
      <button type="reset">Сбросить фильтры</button>
    </form><div id="vr-active-filters" class="registry-active-filters" role="group" aria-label="Выбранные фильтры"></div><p id="vr-count" aria-live="polite"></p>
    <div class="table-scroll"><table class="registry-table"><thead><tr><th>Сорт / гибрид</th><th>Культура</th><th>Год включения</th><th>Допуск</th><th>Группа спелости</th><th>Патент</th></tr></thead><tbody id="vr-rows"></tbody></table></div>
    <div class="farm-toolbar" id="vr-pages"><button id="vr-back">Назад</button><button id="vr-next">Далее</button></div>
    </section><dialog id="vr-dialog" class="registry-card"><header class="dialog-head"><h2 id="vr-name"></h2><button type="button" class="close" data-close="vr-dialog" aria-label="Закрыть">×</button></header><div class="dialog-body" id="vr-detail"></div></dialog>`);
  const form=$('vr-filters'),f=form.elements,size=50;
  const confirmedByCrop=new Map();
  let catalog,page=0,rows=[],loading=false;
  const pickers=Object.fromEntries(fields.map(([key,,empty])=>[key,makePicker(form.querySelector(`[data-vr-field="${key}"]`),empty,esc,()=>{
    if(key==='crop')updateCropOptions();
    filter();
  })]));
  const regionText=r=>{
    const area=r.regions.map(regionLabel).join(', ')||'Нет сведений';
    return r.pdfLightZones?.length ? area+' · Световые зоны (2024): '+r.pdfLightZones.join(', ') : area;
  };
  const pdfLink='./ref/variety-register-2024.pdf';
  function updateCropOptions(){
    const selected=pickers.crop.selected;
    const species=catalog.crops.filter(c=>!selected.size||selected.has(c)||selected.has('group:'+varietyTraits(c).group));
    const traits=species.map(varietyTraits);
    pickers.season.setChoices(options(traits.map(t=>t.season)));
    pickers.wheat.setChoices(options(traits.map(t=>t.wheat)));
    const tech=options(species.flatMap(c=>[...(confirmedByCrop.get(c)||[])]));
    if(traits.some(t=>t.technologies.length))tech.push(['?','Нет подтверждённых сведений']);
    pickers.technology.setChoices(tech);
  }
  function fill(){
    for(const row of catalog.items){
      const technology=technologyEvidence(row)?.technology;
      if(!technology)continue;
      if(!confirmedByCrop.has(row.crop))confirmedByCrop.set(row.crop,new Set());
      confirmedByCrop.get(row.crop).add(technology);
    }
    const groupCount=new Map();
    for(const crop of catalog.crops){const g=varietyTraits(crop).group;groupCount.set(g,(groupCount.get(g)||0)+1);}
    const groups=defaultCrops.filter(g=>g!=='Другая культура'&&groupCount.get(g)>1).map(g=>['group:'+g,g+' · все виды']);
    pickers.crop.setChoices([...groups,...options(catalog.crops)]);
    updateCropOptions();
    const regions=new Set(catalog.items.flatMap(r=>r.regions));
    const regionOptions=options(regions).map(([code])=>[code,regionLabel(code)]);
    for(const zone of ['I','II','III','IV','V','VI','VII'])
      if(catalog.items.some(r=>r.pdfLightZones?.includes(zone)))regionOptions.push(['pdf:'+zone,'Световая зона '+zone+' · PDF 2024']);
    pickers.region.setChoices([...regionOptions,['?','Нет сведений']]);
    pickers.maturity.setChoices([...options(catalog.items.map(r=>r.maturity)),['?','Нет сведений']]);
    pickers.patent.setChoices(Object.entries(patentLabels));
    const date=catalog.retrieved.split('-').reverse().join('.');
    $('vr-edition').innerHTML=`<a href="${esc(catalog.source)}" target="_blank" rel="noopener">Электронный каталог</a> · сверка ${esc(date)} · ${catalog.items.length.toLocaleString('ru-RU')} записей · <a href="${pdfLink}" target="_blank" rel="noopener">Печатный выпуск от 31.05.2024 (PDF)</a>`;
  }
  function draw(){
    const start=page*size;
    $('vr-count').textContent=rows.length?`Показаны ${start+1}–${Math.min(start+size,rows.length)} из ${rows.length.toLocaleString('ru-RU')}`:'По выбранным условиям сортов не найдено.';
    $('vr-rows').innerHTML=rows.slice(start,start+size).map((r,i)=>`<tr><td><button class="registry-name" data-row="${start+i}">${esc(r.name)}</button><small>${esc(r.id)}</small></td><td>${esc(r.crop)}</td><td>${esc(r.year||'—')}</td><td>${esc(regionText(r))}</td><td>${esc(r.maturity||'Нет сведений')}</td><td>${esc(patentLabels[r.patentStatus]||patentLabels.unknown)}</td></tr>`).join('');
    $('vr-pages').hidden=rows.length<=size;$('vr-back').disabled=page===0;$('vr-next').disabled=start+size>=rows.length;
  }
  function showActiveFilters(){
    const bar=$('vr-active-filters');
    bar.replaceChildren();
    function chip(label,remove){
      const button=document.createElement('button');
      button.type='button';
      button.textContent=label+' ×';
      button.setAttribute('aria-label','Убрать: '+label);
      button.onclick=remove;
      bar.append(button);
    }
    for(const [key,label] of fields){
      const picker=pickers[key];
      for(const [value,title] of picker.selectedChoices())chip(label+' · '+title,()=>picker.remove(value));
    }
    for(const [input,label] of [[f.query,'Название или код'],[f.text,'Текст']]){
      if(input.value.trim())chip(label+' · '+input.value.trim(),()=>{input.value='';filter();});
    }
  }
  function filter(){
    showActiveFilters();
    if(!catalog)return;
    const params=Object.fromEntries(Object.entries(pickers).map(([key,picker])=>[key,[...picker.selected]]));
    rows=filterVarieties(catalog.items,{...params,query:f.query.value,text:f.text.value});page=0;draw();
  }
  f.query.oninput=f.text.oninput=filter;form.onsubmit=e=>e.preventDefault();
  form.onreset=e=>{
    e.preventDefault();
    f.query.value='';f.text.value='';
    for(const picker of Object.values(pickers))picker.reset();
    if(catalog)updateCropOptions();
    filter();
  };
  $('vr-back').onclick=()=>{if(page>0){page--;draw();}};$('vr-next').onclick=()=>{if((page+1)*size<rows.length){page++;draw();}};
  $('vr-rows').onclick=e=>{
    const b=e.target.closest('[data-row]');if(!b)return;
    const r=rows[Number(b.dataset.row)];
    $('vr-name').textContent=r.name;
    const entries=[['Культура',r.crop],['Код в реестре',r.id],['Категория',r.category||'Не указана'],['Год включения',r.year],['Регионы допуска / световые зоны',regionText(r)],['Группа спелости',r.maturity||'Нет сведений'],['Патент',patentLabels[r.patentStatus]||patentLabels.unknown]];
    if(r.patent)entries.push(['Номер патента',r.patent]);
    if(r.patentEnd)entries.push(['Дата прекращения действия',r.patentEnd]);
    if(r.patentMatch)entries.push(['Сопоставление патента',r.patentMatch]);
    if(r.patentNote)entries.push(['Сверка источников',r.patentNote]);
    $('vr-detail').innerHTML=entries.map(([k,v])=>`<p><strong>${esc(k)}</strong> · ${esc(v||'—')}</p>`).join('')+
      `<p><a href="${esc(r.url)}" target="_blank" rel="noopener">Карточка Госсорткомиссии</a></p><p><a href="${esc(r.patentStatus==='expired'?catalog.expiredSource:catalog.protectedSource)}" target="_blank" rel="noopener">Сведения о патентах</a></p>`;
    if(r.pdfPage)$('vr-detail').insertAdjacentHTML('beforeend',`<p><a href="${pdfLink}#page=${Number(r.pdfPage)}" target="_blank" rel="noopener">Печатный реестр 2024 · страница ${Number(r.pdfPage)}</a></p>`);
    if(r.patentEnd && r.patentStatus==='unknown')$('vr-detail').insertAdjacentHTML('beforeend',`<p><a href="${esc(catalog.expiredSource)}" target="_blank" rel="noopener">Перечень прекративших действие патентов</a></p>`);
    const ev=technologyEvidence(r);
    if(ev)$('vr-detail').insertAdjacentHTML('beforeend',` <p>${esc(ev.technology)} · <a href="${esc(ev.source)}" target="_blank" rel="noopener">Сведения производителя</a></p>`);
    if(canForecastVariety(r)){
      $('vr-detail').insertAdjacentHTML('afterbegin','<p><button type="button" class="primary" id="vr-climate">Посмотреть сроки фаз</button> · Омская область</p>');
      $('vr-climate').onclick=()=>{
        $('vr-dialog').close();
        navigate('climate-guide',{species:r.crop,variety:r.name});
      };
    }
    $('vr-dialog').showModal();
  };
  return {render(view){
    const visible=view==='varieties';$('variety-registry').hidden=!visible;
    if(!visible)return;
    $('title').textContent=$('breadcrumb').textContent='Реестр сортов и гибридов';
    $('subtitle').textContent='Сорта и гибриды, допущенные к использованию в России.';
    if(!catalog&&!loading){
      loading=true;$('vr-count').textContent='Загружается локальный справочник…';$('vr-pages').hidden=true;
      loadVarieties().then(data=>{catalog=data;fill();filter();}).catch(()=>{$('vr-count').textContent='Не удалось загрузить справочник. Откройте раздел повторно.';}).finally(()=>{loading=false;});
    }
  }};
}
