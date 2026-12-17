// The query is temporary. Only choices in the popup change the underlying filter.
export function filterMarkup(id,label,empty,attributes='',extra=''){
  return `<div class="registry-picker"><label for="${id}-query">${label}</label><div class="filter-entry">
    <input id="${id}-query" type="search" role="combobox" placeholder="${empty}" autocomplete="off" aria-haspopup="dialog" aria-controls="${id}-options" aria-expanded="false">
    <details class="registry-multi" name="filter-menus" ${attributes}><summary aria-label="Открыть список · ${label}"></summary>
    <div id="${id}-options" role="dialog" aria-label="${label}">${extra}<div class="registry-choices"></div></div></details></div></div>`;
}

export const filterInput=details=>details.previousElementSibling;
let outsideBound=false;
export function bindFilter(details,render){
  if(!outsideBound){
    document.addEventListener('click',closeOutside,true);
    outsideBound=true;
  }
  const input=filterInput(details), root=details.parentElement;
  function open(){
    details.open=true;
    render();
  }
  function close(){
    details.open=false;
    input.value='';
  }
  input.addEventListener('click',open);
  input.addEventListener('input',open);
  root.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&details.open){e.preventDefault();close();input.focus();}
    if(e.target===input&&e.key==='ArrowDown'){
      e.preventDefault();open();details.querySelector('.registry-choices :is(label:not([hidden]) input,button)')?.focus();
    }
    if(e.target===input&&e.key==='Enter'){
      e.preventDefault();
      if(!details.open)open();
      else details.querySelector('.registry-choices :is(label:not([hidden]) input,button)')?.click();
    }
    if(details.contains(e.target)&&['ArrowUp','ArrowDown'].includes(e.key)&&e.target.matches('input[type=checkbox],button')){
      const choices=[...details.querySelectorAll('.registry-choices :is(label:not([hidden]) input,button)')];
      const index=choices.indexOf(e.target)+(e.key==='ArrowUp'?-1:1);
      e.preventDefault();
      (choices[index]||(index<0?input:e.target)).focus();
    }
  });
  root.addEventListener('focusout',e=>{
    if(e.relatedTarget&&!root.contains(e.relatedTarget))close();
  });
  details.addEventListener('toggle',()=>{
    input.setAttribute('aria-expanded',String(details.open));
    if(!details.open)input.value='';
    else if(!details.contains(document.activeElement)||document.activeElement===details.querySelector('summary'))render();
  });
  return close;
}
function closeOutside(e){
  for(const details of document.querySelectorAll('.filter-entry>details[open]')){
    if(!details.parentElement.contains(e.target))details.open=false;
  }
}

export const filterText=value=>value.trim().toLocaleLowerCase('ru').replaceAll('ё','е');

export function initSelectFilters(selectors){
  let count=0;
  for(const select of document.querySelectorAll(selectors)){
    const label=select.getAttribute('aria-label')||[...(select.labels?.[0]?.childNodes||[])].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim()||'Выбор';
    const id='single-filter-'+(++count);
    const wrapper=document.createElement('span');
    wrapper.className='single-filter';
    select.before(wrapper);
    // Keep the select as the source of truth, including changes made by other controls.
    wrapper.append(select);
    const template=document.createElement('template');
    template.innerHTML=filterMarkup(id,'','');
    const entry=template.content.querySelector('.filter-entry');
    wrapper.append(entry);
    const details=entry.querySelector('details'),input=filterInput(details),list=details.querySelector('.registry-choices');
    input.setAttribute('aria-label',label);
    details.querySelector('summary').setAttribute('aria-label','Открыть список · '+label);
    details.querySelector('[role=dialog]').setAttribute('aria-label',label);
    select.tabIndex=-1;
    select.setAttribute('aria-hidden','true');
    function options(){
      input.placeholder=select.selectedOptions[0]?.label||'';
      const query=filterText(input.value);
      const buttons=[];
      for(const opt of select.options){
        if(opt.disabled||opt.hidden||!filterText(opt.label).includes(query))continue;
        const b=document.createElement('button');
        b.type='button';b.dataset.index=opt.index;b.textContent=opt.label;
        b.setAttribute('aria-pressed',String(opt.selected));buttons.push(b);
      }
      list.replaceChildren(...buttons);
      if(!buttons.length)list.textContent='Совпадений нет.';
    }
    const close=bindFilter(details,options);
    new MutationObserver(()=>{
      if(select.disabled)close();
      else if(details.open)options();
    }).observe(select,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','hidden','label']});
    input.addEventListener('change',e=>e.stopPropagation());
    list.onclick=e=>{
      const button=e.target.closest('[data-index]');
      if(!button)return;
      const changed=select.selectedIndex!==Number(button.dataset.index);
      select.selectedIndex=Number(button.dataset.index);
      close();
      input.focus();
      if(changed){
        select.dispatchEvent(new Event('input',{bubbles:true}));
        select.dispatchEvent(new Event('change',{bubbles:true}));
      }
    };
    select.addEventListener('invalid',()=>input.focus());
  }
}

export function bindCheckboxFilter(details){
  const list=details.querySelector('.registry-choices');
  const empty=document.createElement('small');
  empty.textContent='Совпадений нет.';
  list.after(empty);
  function filter(){
    const query=filterText(filterInput(details).value);
    let matches=0;
    for(const label of list.querySelectorAll('label')){
      label.hidden=!filterText(label.textContent).includes(query);
      if(!label.hidden)matches++;
    }
    empty.hidden=matches>0||!query;
  }
  bindFilter(details,filter);
  filter();
  return filter;
}
