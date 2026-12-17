import {loadEfficacyData} from './efficacy-data.mjs?v=e90dc639ded915b2';
import {overviewIndex} from './efficacy-overview.mjs?v=e90dc639ded915b2';
import {productMatrix} from './registry-efficacy.mjs?v=e90dc639ded915b2';
import {percent,summaryLabel} from './efficacy-summary.mjs?v=e90dc639ded915b2';
import {targetIssue} from './regulation-targets.mjs?v=e90dc639ded915b2';
import {registryText} from './registry-core.mjs?v=e90dc639ded915b2';
import {assessment,resultHTML} from './efficacy-result.mjs?v=e90dc639ded915b2';
import {levels,selectRecords,displayedResult,rating} from './efficacy-matrix.mjs?v=e90dc639ded915b2';
import {bilingualName} from './efficacy-names.mjs?v=e90dc639ded915b2';

const labels=new Map(levels);
const colors=levels.slice(1).map(([tone,name])=>`<span><i class="em-${tone}"></i>${name}</span>`).join('');
const hint=m=>m.independent ? labels.get(m.tone)+' · пар с независимой оценкой: '+m.independent :
  'Нет независимых оценок по цветовой шкале';

export function initProductEfficacy(esc) {
  const panel=document.createElement('dialog');
  panel.className='re-panel';
  panel.setAttribute('aria-labelledby','re-title');
  panel.innerHTML=`<header class="dialog-head"><h2 id="re-title"></h2>
    <form method="dialog"><button type="submit" class="close" aria-label="Закрыть" autofocus>×</button></form></header>
    <div class="re-content"></div>`;
  document.body.append(panel);
  const content=panel.querySelector('.re-content');
  const cache=new WeakMap();
  let generation=0, selected, loaded;
  function load() {
    return loaded ? Promise.resolve(loaded) : loadEfficacyData().then(overviewIndex).then(index=>loaded=index);
  }
  function matrix(p,edition) {
    if (!cache.has(p)) cache.set(p,productMatrix(p,edition,loaded));
    return cache.get(p);
  }
  async function decorate(container,edition,byId) {
    const ticket=++generation;
    const buttons=container.querySelectorAll('[data-action="efficacy"]');
    if (!buttons.length) return;
    try {
      await load();
      if (generation!==ticket) return;
      for (const b of buttons) {
        const product=byId.get(b.closest('[data-record]').dataset.record);
        const m=matrix(product,edition);
        b.classList.add('em-'+m.tone);
        b.title=hint(m);
        b.removeAttribute('aria-busy');
      }
    } catch (error) {
      console.error(error);
      for (const b of buttons) {
        b.removeAttribute('aria-busy');
        b.title='Не удалось загрузить оценки. Нажмите для повторной загрузки.';
      }
    }
  }
  async function open(product,edition) {
    selected=product;
    panel.querySelector('h2').textContent='Эффективность · '+product.name;
    content.innerHTML='<p role="status">Загружаем оценки…</p>';
    if (!panel.open) panel.showModal();
    try {
      await load();
      if (selected!==product || !panel.open) return;
      const m=matrix(product,edition);
      const {columns,rows}=m;
      const cells=[];
      function intersection(cell,culture,target) {
        if (!cell) return '<td class="re-out" title="Нет такого сочетания в регламенте">—</td>';
        const label=esc(target+' · '+culture);
        const note=esc([...cell.targets].join(' / '));
        if (!cell.records.length) return `<td title="${note}"><span class="re-empty">Нет данных</span></td>`;
        const pair=selectRecords({},cell.records,'all');
        const main=displayedResult(pair,true), summary=pair.summary, tones=summary?.bands||rating(main);
        const tone=tones.length===1 ? tones[0] : 'none';
        const count=cell.records.length;
        const i=cells.push({cell,main,culture,target,summary})-1;
        const score=esc(summaryLabel(summary,assessment(main.o)));
        const display=summary?.kind==='median'?
          `<span>${percent(summary.value)}</span><small>Медиана · ${summary.members.length} из ${count}</small>`:
          `<span>${score}</span>${count>1?`<small>Всего · ${count}</small>`:''}`;
        const fill=tones.length>1 ? `style="background:linear-gradient(to right,${tones.map(t=>'var(--em-tone-'+t+')').join(',')})"` : '';
        return `<td><button type="button" class="re-cell em-${tone}" ${fill} data-index="${i}" aria-label="${label} · ${score}" title="${note} · Оценок: ${count}">
          ${display}</button></td>`;
      }
      const table=rows.length && columns.length ? `<div class="re-scroll" tabindex="0">
        <table class="re-matrix"><thead><tr><th scope="col">Вредный объект</th>${columns.map(c=>`<th scope="col">${esc(bilingualName(c))}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(row=>`<tr><th scope="row">${esc(bilingualName(row.name))}</th>${columns.map(c=>intersection(row.cells.get(registryText(c)),c,row.name)).join('')}</tr>`).join('')}</tbody></table></div>` :
        '<p>Нет подтверждённых пар «культура и вредный объект». Назначение препарата можно посмотреть в регламенте.</p>';
      const issues=[...new Set(m.rules.filter(targetIssue).map(r=>targetIssue(r)+' (стр. '+r.page+').'))];
      content.innerHTML=`<div class="re-summary"><strong class="em-score em-${m.tone}">${esc(hint(m))}</strong>
        <span>${esc(m.ingredients.join(' + ') || 'Состав не указан')}</span></div>
        <p>Оценки по составу действующих веществ могут относиться к другим препаратам. Откройте ячейку, чтобы увидеть показатели, условия и источники.</p>
        ${issues.length?'<p class="registry-caution">'+issues.map(esc).join(' ')+' Неясные фрагменты исключены. Сверьте регламент с PDF.</p>':''}
        <div class="re-legend">${colors}<span>— Вне регламента</span></div>
        ${table}
        <details class="re-notes"><summary>Как рассчитан цвет кнопки и какие регламенты учтены</summary>
        <p>Для цвета кнопки используются только независимые оценки. Для каждой пары берётся медиана сопоставимых процентов или медианная категория, затем медианная категория по парам. При чётном числе категорий выбирается нижняя центральная.</p>
        <p>В ячейке приоритет у исследований и у прямых оценок биологической или технической эффективности. Для одного показателя берётся медиана точных процентов. Из показателей одного приоритета выбирается наиболее частый. При равном числе оценок разных показателей показаны их цвета без общей цифры. Интервалы, баллы и разные показатели в один процент не объединяются. Данные производителей доступны отдельно, когда есть независимые результаты.</p>
        ${m.rules.map(r=>`<p><b>${esc(r.culture||'—')}</b> · ${esc(r.target||'—')}</p>`).join('')}</details>`;
      content.scrollTop=0;
      content.onclick=e=>{
        const b=e.target.closest('[data-index]');
        if (!b) return;
        const {cell,main,culture,target,summary}=cells[b.dataset.index];
        const dialog=document.createElement('dialog');
        dialog.className='em-dialog re-details';
        dialog.setAttribute('aria-labelledby','re-detail-title');
        dialog.innerHTML=`<header class="dialog-head"><h2 id="re-detail-title">${esc(bilingualName(target))} · ${esc(bilingualName(culture))}</h2>
          <form method="dialog"><button class="close" aria-label="Закрыть" autofocus>×</button></form></header>
          <div class="em-detail"><strong>${esc(product.name)}</strong> · ${esc(m.ingredients.join(' + '))}
          <p>Сведения по составу. Название исследованного препарата указано у каждого результата, если оно известно.</p>
          <p>${cell.group?'По группе в регламенте':'В регламенте'} · ${esc([...cell.targets].join(' / '))}</p>
          ${resultHTML(main,cell.records.filter(r=>r!==main),cell.heading,esc,'Нет данных',summary)}</div>`;
        panel.append(dialog);
        dialog.onclose=()=>dialog.remove();
        dialog.showModal();
      };
    } catch (error) {
      console.error(error);
      content.innerHTML='<p>Не удалось загрузить оценки.</p><button type="button">Повторить</button>';
      content.onclick=()=>open(product,edition);
    }
  }
  panel.onclose=()=>{selected=null;content.onclick=null;content.replaceChildren();};
  return {decorate,open};
}
