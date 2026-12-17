import {summaryLabel} from './efficacy-summary.mjs?v=6cb3064098909828';
import {buildCultureMatrices, displayedResult, cellAppearance, levels} from './efficacy-matrix.mjs?v=6cb3064098909828';
import {organizeColumns, headerLines} from './efficacy-families.mjs?v=6cb3064098909828';
import {hasDose, assessment, resultHTML, valueOf, sourceLink} from './efficacy-result.mjs?v=6cb3064098909828';
import {overviewIndex, allCrops, combinedTable, actives} from './efficacy-overview.mjs?v=6cb3064098909828';
import {initTableHelp, types} from './efficacy-table-help.mjs?v=6cb3064098909828';
import {sourceOptions, matchesSource} from './efficacy-sources.mjs?v=6cb3064098909828';
import {loadEfficacyData} from './efficacy-data.mjs?v=6cb3064098909828';
import {checkDetails} from './efficacy-checks.mjs?v=6cb3064098909828';
import {bilingualName} from './efficacy-names.mjs?v=6cb3064098909828';

import {registryText} from './registry-core.mjs?v=6cb3064098909828';
import {objectChoices, objectMatrix} from './efficacy-objects.mjs?v=6cb3064098909828';

const title = 'Таблицы эффективности';
const orderField = `<label class="em-order">Порядок <select>
  <option value="many">Больше данных в начале</option>
  <option value="az">По алфавиту</option>
  <option value="class">По классам ДВ</option></select></label>`;
const sourceOptionsHTML = sourceOptions.map(([id,label])=>`<option value="${id}">${label}</option>`).join('');
const modeIcon = vertical => `<svg width="19" height="16" viewBox="0 0 20 16" fill="none" stroke="currentColor" aria-hidden="true">
  <rect x="1" y="1.5" width="18" height="13" rx="1"/><path d="M1 6h18M1 10h18M7 2v12M13 2v12"/>
  <rect x="1" y="1.5" width="${vertical?6:18}" height="${vertical?13:4.5}" fill="currentColor" fill-opacity=".35"/></svg>`;
const filterIcon = '<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h16l-6.3 7.4v5L8.3 17v-6.6Z"/></svg>';

export function initEfficacyTables({esc,navigate}) {
  document.querySelector('[data-view=registry]').insertAdjacentHTML('afterend',
    '<button class="nav" data-view="efficacy-tables">' + title + '</button>');
  const panel = document.createElement('section');
  panel.id = 'efficacy-tables';
  panel.dataset.mode='crops';
  panel.hidden = true;
  document.querySelector('footer').before(panel);
  panel.innerHTML = `
    <div class="em-modes" role="group" aria-label="Вид таблиц эффективности">
      <button type="button" data-mode="crops" aria-pressed="true">${modeIcon(false)}По культурам</button>
      <button type="button" data-mode="objects" aria-pressed="false" disabled>${modeIcon(true)}По вредным объектам</button>
    </div>
    <div class="em-toolbar">
      <div class="em-tabs em-object-groups" role="group" aria-label="Группа вредных объектов">
        ${['Сорняки','Болезни','Вредители'].map((label,i)=>`<button type="button" data-category="${label}" aria-pressed="${!i}">${label}</button>`).join('')}
      </div>
      <label class="em-weed-type">Тип сорняка<select><option value="">Все типы</option>
        ${types.slice(0,3).map(t=>`<option>${t}</option>`).join('')}</select></label>
      <label class="em-weed-cycle">Цикл<select><option value="">Все циклы</option></select></label>
      <label class="em-object-name">Наименование<select></select></label>
      <label class="em-crop">Культура <select disabled></select></label>
      <label class="em-source">Источники <select disabled>${sourceOptionsHTML}</select></label>
      <button class="em-help-button" type="button" title="Справка о таблицах" aria-label="Справка о таблицах" aria-haspopup="dialog" disabled><span aria-hidden="true">?</span>Справка о таблицах</button>
      <div class="em-tabs em-crop-groups" aria-label="Группа вредных объектов" role="group">${types.map((t, i) =>
      `<button type="button" data-type="${i}" aria-pressed="${i === 0}">${i < 2 ? t + ' сорняки' : t}</button>`).join('')}</div></div>
    <div class="em-object-order"><span role="status"></span>${orderField}</div>
    <button type="button" class="em-scale-button" aria-controls="em-legend" aria-expanded="false">
      <strong>Шкала</strong>${levels.filter(([, ,range]) => range).map(([key,label,range]) =>
        `<span class="em-${key}" aria-label="${label} ${range}">${range.replace(' ', '')}</span>`).join('')}
    </button>
    <div class="em-legend" id="em-legend" aria-label="Шкала эффективности"><b>Шкала</b>${levels.map(([key, label, range]) =>
      `<span class="em-key"><i class="em-${key}"></i><span>${label}<small>${range}</small></span></span>`).join('')}
      <span class="em-key em-unscaled-key" hidden><i class="em-unscaled"></i><span>Иная шкала<small>Оценка в карточке</small></span></span>
      <span class="em-key em-phase-key" hidden><i></i><span>Две фазы<small>Ранняя слева, поздняя справа</small></span></span>
      <span class="em-key em-difference-key" hidden><i></i><span>Разные оценки<small>Штриховка поверх цветов источников</small></span></span>
      <span class="em-key em-range-key" hidden><i></i><span>Диапазон<small>Пунктир под цветами диапазона</small></span></span></div>
    <div class="em-visibility" role="group" aria-label="Вид таблицы">
      <label><input type="checkbox" data-hide="columns"> Убрать пустые столбцы</label>
      <label><input type="checkbox" data-hide="rows"> Убрать пустые строки</label>
      <label title="Учитываются только оценки, в карточке которых указана дозировка"><input type="checkbox" data-dose-only disabled> Только с дозировкой</label>
      <span class="em-instruction">Нажмите на название строки для сравнения по культурам или на воронку для отбора столбцов.</span>
    </div>
    <div class="em-filters" aria-live="polite"></div>
    <p class="em-status" role="status"></p>
    <div class="em-scroll em-crop-grid" role="region" aria-label="Эффективность действующих веществ" tabindex="0" hidden></div>
    <div class="em-scroll em-object-grid" role="region" aria-label="Действующие вещества и культуры" tabindex="0" hidden></div>
    <dialog class="em-comparison" aria-labelledby="em-comparison-title">
      <header class="dialog-head">
        <div><h2 id="em-comparison-title"></h2><small></small></div>
        <form method="dialog"><button type="submit" class="close" aria-label="Закрыть" autofocus>×</button></form>
      </header>
      <div class="em-object-order">${orderField}<span role="status"></span></div>
      <div class="em-scroll em-object-grid" role="region" aria-label="Сравнение по всем культурам" tabindex="0"></div>
    </dialog>
    <dialog class="em-dialog" aria-labelledby="em-detail-title">
      <header class="dialog-head"><h2 id="em-detail-title"></h2>
        <form method="dialog"><button type="submit" class="close" aria-label="Закрыть" autofocus>×</button></form></header>
      <div class="em-actions"><span class="em-families"></span><button class="em-registry" type="button">Найти в реестре</button></div>
      <div class="em-detail"></div>
    </dialog>`;
  const scaleButton = panel.querySelector('.em-scale-button');
  scaleButton.addEventListener('click', () => {
    scaleButton.setAttribute('aria-expanded', String(scaleButton.getAttribute('aria-expanded') !== 'true'));
  });
  const grid = panel.querySelector('.em-scroll');
  const detail = panel.querySelector('.em-detail');
  const dialog = panel.querySelector('.em-dialog');
  const hideColumns = panel.querySelector('[data-hide="columns"]');
  const hideRows = panel.querySelector('[data-hide="rows"]');
  const status = panel.querySelector('.em-status');
  const doseOnly=panel.querySelector('[data-dose-only]');
  function recordFilter(){
    const source=sourceSelect.value;
    return doseOnly.checked ? r=>matchesSource(r.source,source) && hasDose(r) : source;
  }
  const sourceSelect = panel.querySelector('.em-source select');
  const cropSelect = panel.querySelector('.em-crop select');
  const filters = panel.querySelector('.em-filters');
  let focusRow, focusColumn;
  const resetAxes = () => { focusRow = focusColumn = null; };
  let tables, sources, loading, data, visibleTable, index;
  const comparison=panel.querySelector('.em-comparison');
  const helpButton = panel.querySelector('.em-help-button');
  initTableHelp(helpButton, () => data, esc);
  let type = types[0];
  const selections = new Map();

  let selectedIngredients;
  dialog.querySelector('.em-registry').onclick = () => {
    dialog.close();
    if (comparison.open) comparison.close();
    const names=actives(selectedIngredients);
    navigate('registry', {requiredIngredients:names.length ? names : selectedIngredients});
  };
  function openDetails(rowIndex, colIndex) {
    const row = visibleTable.rows[rowIndex], name = visibleTable.columns[colIndex];
    showPair(row.name, name, visibleTable.headers.get(name), row.pairs.get(name), visibleTable.heading, sourceSelect.value);
  }
  function showPair(object, name, header, pair, heading, source, culture) {
    selectedIngredients = header.ingredients;
    dialog.querySelector('h2').textContent = bilingualName(object) + ' × ' + name + (culture ? ' · '+bilingualName(culture) : '');
    const tank=name.startsWith('Баковая смесь · ');
    dialog.querySelector('.em-registry').hidden=tank || !!header.program;
    dialog.querySelector('.em-families').textContent = header.program
      ? 'Оценка программы на дату учёта. К этому моменту могли провести только часть обработок. Вклад отдельных препаратов не установлен.'
      : tank
      ? 'Оценка всей смеси. Действующие вещества из таблицы · '+selectedIngredients.join(' + ')
      : header.label;
    if (pair?.byCrop) {
      detail.innerHTML=`<h3>Результаты по культурам · ${pair.byCrop.length}</h3>`+
        pair.byCrop.map(({culture,pair:p},i)=>{
          const primary=displayedResult(p,true);
          const count=p.studies.length+p.manufacturers.length;
          const bands=cellAppearance(p,true).bands;
          const tone=bands.length===1?bands[0]:'none';
          return `<details class="em-by-crop" ${i===0?'open':''}>
            <summary><b>${esc(bilingualName(culture))}</b><span class="em-score em-${tone}">${esc(summaryLabel(p.summary,assessment(primary.o)))}</span><small>Оценок · ${count}</small></summary>
            ${pairHTML(p,true,heading,source)}</details>`;
        }).join('');
    } else detail.innerHTML=pairHTML(pair,includesManufacturer(source),heading,source);
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  function pairHTML(pair,includeManufacturer,heading,source) {
    const primary = displayedResult(pair, includeManufacturer);
    if (doseOnly.checked && !primary) return '<p>В выбранных источниках нет оценки с указанной дозировкой.</p>';
    const others = [...(pair?.studies || []), ...(includeManufacturer ? pair?.manufacturers || [] : [])]
      .filter(record => record !== primary);
    const review = pair?.reviews.find(r => r.outcome === 'searched');
    const checked = (review?.sources || []).map(id => sources[id]).filter(s =>
      matchesSource(s, source)).filter(Boolean);
    const showReview = checked.length > 0 && checked.length === review.sources.length;
    const empty = (showReview && review.summary) || (pair
      ? 'В выбранных источниках нет отдельной оценки для этой культуры.'
      : 'В базе нет записи для этой пары на выбранной культуре.');
    return `${resultHTML(primary,others,heading,esc,empty,pair?.summary)}
      ${pair && !pair.registered ? '<p>Совпадающий регламент для пары в выборке не найден.</p>' : ''}
      ${checked.length && !primary ? `<details><summary>Проверенные источники</summary>
        ${showReview && review.note ? '<p>' + esc(review.note) + '</p>' : ''}${checked.map(source=>sourceLink(source,esc)).join(' · ')}</details>` : ''}
      ${doseOnly.checked ? '' : checkDetails(data.decemberChecks?.[pair?.checkIndex],sources,source,esc)}`;
  }
  function includesManufacturer(source=sourceSelect.value) {
    return ['all', 'manufacturer'].includes(source);
  }
  let request=0;
  let cropScope;
  const scope=()=>cropSelect.value+'|'+sourceSelect.value+'|'+doseOnly.checked;
  async function refresh() {
    const ticket=++request;
    if (byObject()) return drawObject();
    cropScope=null;
    if (cropSelect.value===allCrops) {
      tables=null;
      grid.hidden=true;
      grid.replaceChildren();
      filters.replaceChildren();
      status.textContent='Собираем оценки по всем культурам…';
      try {
        index=await overviewIndex(data);
        if (ticket!==request) return;
        tables=Object.fromEntries(types.map(t=>[t,combinedTable(index,t,recordFilter())]).filter(([,v])=>v));
      } catch (error) {
        console.error(error);
        status.innerHTML='Не удалось собрать таблицы. <button type="button" data-retry>Повторить</button>';
        return;
      }
    } else tables = buildCultureMatrices(data, cropSelect.value, recordFilter());
    cropSelect.disabled=sourceSelect.disabled=helpButton.disabled=doseOnly.disabled=false;
    panel.querySelector('[data-mode="objects"]').disabled=false;
    cropScope=scope();
    resetAxes();
    for (const table of Object.values(tables)) organizeColumns(table);
    if (!tables[type]?.rows.length) type = types.find(name => tables[name]?.rows.length) || types[0];
    draw();
  }
  function cellHTML(pair,includeManufacturer,label,name,i,j,kinds) {
    const result=pair?.byCrop || displayedResult(pair,includeManufacturer);
    const {bands,kind}=pair?.appearance || cellAppearance(pair,includeManufacturer);
    const unscaled=result && bands[0]==='none';
    kinds.add(unscaled?'unscaled':kind);
    const stops=bands.length>1 ? bands.map((b,k) => `var(--em-tone-${b}) ${100*k/bands.length}% ${100*(k+1)/bands.length}%`).join(',') : '';
    const value=pair?.byCrop ? 'Культур с оценками · '+pair.byCrop.length : result ? summaryLabel(pair?.summary,valueOf(result.o)) : 'нет оценки';
    const hint=label+' × '+esc(name)+' — '+esc(value);
    return `<td><button type="button" class="em-cell em-${bands[0]}${unscaled?' em-unscaled':''}"
      ${stops ? `style="--em-fill:linear-gradient(to right,${stops})"` : ''} data-kind="${kind}" data-row="${i}" data-col="${j}"
      aria-label="${hint}" title="${hint}" aria-haspopup="dialog" aria-pressed="false" tabindex="-1"></button></td>`;
  }
  function rowCells(row,i,label,positions,sparse,kinds,columnLabel=name=>name) {
      const includeManufacturer=includesManufacturer();
      const cells=[];
      let at=0;
      function skipTo(end) {
        while (at<end) {
          const count=Math.min(end-at,999);
          cells.push(`<td class="em-gap" data-gap="${at}" colspan="${count}"></td>`);
          at+=count;
        }
      }
      const names=sparse ? [...row.pairs.keys()].filter(n=>positions.has(n)).sort((a,b)=>positions.get(a)-positions.get(b)) : positions.keys();
      for (const name of names) {
        const j=positions.get(name);
        skipTo(j);
        cells.push(cellHTML(row.pairs.get(name),includeManufacturer,label,columnLabel(name),i,j,kinds));
        at=j+1;
      }
      skipTo(positions.size);
      return cells.join('');
  }
  function showLegend(kinds) {
    for (const [legend,kind] of [['phase','phases'],['difference','difference'],['range','range'],['unscaled','unscaled']]) {
      panel.querySelector('.em-'+legend+'-key').hidden = !kinds.has(kind);
    }
  }
  let cropKinds;
  function draw() {
    const full = tables[type], includeManufacturer = includesManufacturer();
    const has = (row, name) => Boolean(row.pairs.get(name)?.byCrop || displayedResult(row.pairs.get(name), includeManufacturer));
    let rows = full?.rows || [], columns = full?.columns || [];
    if (focusRow) columns = columns.filter(n => has(focusRow,n));
    if (focusColumn) rows = rows.filter(r => has(r,focusColumn));
    if (hideRows.checked) rows = rows.filter(r => columns.some(n => has(r,n)));
    if (hideColumns.checked) columns = columns.filter(n => rows.some(r => has(r,n)));
    const table = visibleTable = {...full, rows, columns};
    const filterButton = (key,label) => `<button type="button" data-clear="${key}" aria-label="Снять фильтр ${esc(label)}">${esc(label)} ×</button>`;
    filters.innerHTML = [
      focusRow ? filterButton('row','Столбцы с оценкой · '+bilingualName(focusRow.name)) : '',
      focusColumn ? filterButton('column','Строки с оценкой · '+focusColumn) : '',
      focusRow && focusColumn ? '<button type="button" data-clear="both">Сбросить оба фильтра</button>' : ''
    ].join('');
    const kinds = cropKinds = new Set();
    for (const selector of panel.querySelectorAll('.em-phase-key,.em-range-key,.em-difference-key,.em-unscaled-key')) selector.hidden=true;
    for (const b of panel.querySelectorAll('[data-type]')) {
      const group = types[Number(b.dataset.type)];
      b.hidden = !tables[group]?.rows.length;
      b.setAttribute('aria-pressed', group === type);
    }
    if (!table?.rows.length || !table.columns.length) {
      grid.hidden = true;
      grid.replaceChildren();
      status.textContent = focusRow || focusColumn ? 'Для выбранного заголовка нет оценок. Снимите фильтр выше.' : full?.rows.length && full.columns.length ? 'Для выбранного источника в этой группе нет оценок.' : 'Для этой группы в базе пока нет данных.';
      return;
    }
    grid.hidden = false;
    status.textContent = '';
    // A combined matrix can exceed 700,000 intersections. Blank stretches
    // share one grid-lined cell. Their logical column numbers stay unchanged.
    const sparse=cropSelect.value===allCrops && rows.length*columns.length>25000;
    const positions=new Map(columns.map((name,j)=>[name,j]));
    const markup = rows.map((row, i) => {
      const label = esc(bilingualName(row.name));
      const cells=rowCells(row,i,label,positions,sparse,kinds);
      const action=focusRow===row ? 'Снять фильтр' : 'Только столбцы с оценкой';
      return `<tr><th scope="row" data-object-row="${i}"><div class="em-row-tools">
        <button type="button" class="em-axis" data-compare="${i}" aria-haspopup="dialog" title="Сравнить по культурам · ${label}">${label}</button>
        <button type="button" class="em-axis em-funnel" data-focus-row="${i}" aria-pressed="${focusRow===row}" aria-label="${action} · ${label}" title="${action}">${filterIcon}</button>
        </div></th>${cells}</tr>`;
    }).join('');
    showLegend(kinds);
    const headings = columns.map((name,j) => {
      const header = table.headers.get(name);
      const groupStart = j && table.headers.get(columns[j-1]).label!==header.label;
      const hint = esc([name,header.label,focusColumn===name?'Снять фильтр':'Только строки с оценкой'].join('\n'));
      return `<th scope="col" data-focus-col="${j}" title="${hint}" class="${groupStart?'em-group-start':''}"><button type="button" class="em-axis" aria-label="${esc(name)}" aria-pressed="${focusColumn===name}">${headerLines(header).map(line=>`<span>${esc(line)}</span>`).join('')}</button></th>`;
    }).join('');
    grid.innerHTML = `<table class="em-table${sparse?' em-sparse':''}" style="--em-columns:${columns.length}" aria-label="${esc(type + ' · ' + bilingualName(cropSelect.value))}">
      <thead><tr><th scope="col">${esc(table.heading)}</th>${headings}</tr></thead><tbody>${markup}</tbody></table>`;
    const selected = selections.get(cropSelect.value + '|' + type);
    const savedRow = table.rows.findIndex(row => row.name === selected?.row);
    const i = Math.max(0, savedRow);
    const j = Math.max(0, table.columns.indexOf(selected?.column));
    const active = grid.querySelector(`[data-row="${i}"][data-col="${j}"]`);
    const current=active || grid.querySelector('.em-cell');
    if (current) choose(current);
    grid.scrollTop = grid.scrollLeft = 0;
    if (active && selected && (i > 0 || j > 0)) {
      grid.scrollTop = Math.max(0, active.closest('tr').offsetTop - grid.querySelector('thead').offsetHeight);
      grid.scrollLeft = Math.max(0, active.closest('td').offsetLeft - grid.querySelector('th').offsetWidth);
    }
  }
  function choose(button,container=grid) {
    const previous = container.querySelector('.em-cell[tabindex="0"]');
    if (previous) {
      previous.tabIndex = -1;
      previous.setAttribute('aria-pressed', 'false');
      previous.closest('tr').classList.remove('em-current');
    }
    button.tabIndex = 0;
    button.setAttribute('aria-pressed', 'true');
    button.closest('tr').classList.add('em-current');
    if (container!==grid) return;
    selections.set(cropSelect.value + '|' + type, {
      row: visibleTable.rows[button.dataset.row].name, column: visibleTable.columns[button.dataset.col]
    });
  }
  const objectGrid=panel.querySelector('.em-object-grid');
  const popupGrid=comparison.querySelector('.em-object-grid');
  const objectOrder=panel.querySelector('.em-object-order');
  const popupOrder=comparison.querySelector('.em-object-order');
  const weedType=panel.querySelector('.em-weed-type select');
  const weedCycle=panel.querySelector('.em-weed-cycle select');
  const objectName=panel.querySelector('.em-object-name select');
  const objectTables=new Map();
  const byObject=()=>panel.dataset.mode==='objects';
  const hiddenAxes={crops:[false,false],objects:[true,true]};
  const selectedNames=new Map([['Сорняки',registryText('Марь белая')]]);
  let category='Сорняки', choices, crops, popupTarget;

  function hasSelection(choice) {
    const row=index.groups.get(choice.type).rows.get(choice.key);
    for (const cell of row.pairs.values()) {
      for (const [crop,part] of cell.byCrop) {
        if (cropSelect.value!==allCrops && cropSelect.value!==crop) continue;
        if (part.records.some(record=>matchesSource(record.source,sourceSelect.value) && (!doseOnly.checked || hasDose(record)))) return true;
      }
    }
    return false;
  }

  function fillObjects() {
    const weed=category==='Сорняки';
    panel.querySelector('.em-toolbar').classList.toggle('em-no-weeds',!weed);
    for (const b of panel.querySelectorAll('[data-category]')) b.setAttribute('aria-pressed',b.dataset.category===category);
    let matches=choices.filter(o=>o.category===category);
    if (weed) {
      if (weedType.value) matches=matches.filter(o=>o.type===weedType.value);
      const cycle=weedCycle.value;
      const cycles=new Set(matches.map(o=>o.cycle));
      weedCycle.replaceChildren(new Option('Все циклы',''),...['Однолетние','Многолетние','Зимующие','Не указан']
        .filter(c=>cycles.has(c)).map(c=>new Option(c,c)));
      if (cycles.has(cycle)) weedCycle.value=cycle;
      if (weedCycle.value) matches=matches.filter(o=>o.cycle===weedCycle.value);
    }
    // On entering a group, prefer an object with results in the current scope.
    // Explicit crop or source changes keep the object even if the intersection is empty.
    const wanted=matches.find(o=>o.key===selectedNames.get(category));
    const initial=wanted && hasSelection(wanted) ? wanted : matches.find(hasSelection);
    objectName.replaceChildren(...matches.map(o=>{
      const opt=new Option(o.label,o.key);
      opt.dataset.type=o.type;
      return opt;
    }));
    if (initial) objectName.value=initial.key;
    objectName.disabled=!matches.length;
    drawObject();
  }

  function switchMode(mode) {
    if (mode===panel.dataset.mode || !index) return;
    hiddenAxes[panel.dataset.mode]=[hideRows.checked,hideColumns.checked];
    [hideRows.checked,hideColumns.checked]=hiddenAxes[mode];
    panel.dataset.mode=mode;
    for (const b of panel.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed',b.dataset.mode===mode);
    if (byObject()) {
      ++request;
      choices ||= objectChoices(index);
      category=types.slice(0,3).includes(type) ? 'Сорняки' : type;
      const previousType=objectName.selectedOptions[0]?.dataset.type || types[0];
      if (category==='Сорняки' && previousType!==type) {
        weedType.value=type;
        weedCycle.value='';
      }
      fillObjects();
    } else {
      const nextType=objectName.selectedOptions[0]?.dataset.type || type;
      if (cropScope!==scope() || !tables) {
        type=nextType;
        refresh();
      } else if (nextType!==type && tables[nextType]?.rows.length) {
        type=nextType;
        resetAxes();
        draw();
      } else showLegend(cropKinds);
    }
  }

  function compare(row) {
    popupTarget={type,key:registryText(row.name)};
    comparison.querySelector('h2').textContent=bilingualName(row.name);
    comparison.querySelector('small').textContent='По всем культурам · '+sourceSelect.selectedOptions[0].label+(doseOnly.checked?' · Только с дозировкой':'');
    drawObject(true);
    comparison.showModal();
  }

  function drawObject(popup=false) {
    const container=popup ? popupGrid : objectGrid;
    const bar=popup ? popupOrder : objectOrder;
    const order=bar.querySelector('select').value;
    const target=popup ? popupTarget : {type:objectName.selectedOptions[0]?.dataset.type,key:objectName.value};
    const table=objectMatrix(index,target.type,target.key,{
      crop:popup ? allCrops : cropSelect.value, source:recordFilter(), order, crops,
      hideRows:popup || hideRows.checked, hideColumns:popup || hideColumns.checked
    });
    const {columns,rows}=table;
    objectTables.set(container,table);
    const count=bar.querySelector('[role=status]');
    container.hidden=!rows.length || !columns.length;
    if (container.hidden) {
      count.textContent='Нет оценок для выбранных условий.';
      container.replaceChildren();
      if (!popup) showLegend(new Set());
      return;
    }
    const units={one:'культура',few:'культуры',many:'культур'};
    count.textContent='ДВ и смеси · '+rows.length+' / '+columns.length+' '+units[new Intl.PluralRules('ru').select(columns.length)];
    const kinds=new Set(), positions=new Map(columns.map((name,i)=>[name,i]));
    const sparse=columns.length*rows.length>25000;
    const headings=columns.map((culture,j)=>{
      const label=esc(bilingualName(culture));
      const action=cropSelect.value===allCrops ? 'Оставить только эту культуру' : 'Показать все культуры';
      const content=popup ? `<div class="em-axis" title="${label}"><span>${label}</span></div>` :
        `<button class="em-axis" type="button" title="${action} · ${label}" data-culture="${j}" aria-label="${action} · ${label}"><span>${label}</span></button>`;
      return `<th scope="col">${content}</th>`;
    }).join('');
    const body=rows.map((row,i)=>{
      const label=esc(row.name), family=esc(row.header.label);
      const cells=rowCells(row,i,label,positions,sparse,kinds,bilingualName);
      return `<tr><th scope="row" data-object-row="${i}" title="${family}">${label}${order==='class' ? '<small>'+family+'</small>' : ''}</th>${cells}</tr>`;
    }).join('');
    const single=columns.length===1;
    container.classList.toggle('em-one-crop',single);
    container.innerHTML=`<table class="em-table${sparse?' em-sparse':''}" style="--em-columns:${columns.length}" aria-label="${esc(bilingualName(table.object))}">
      <thead><tr><th scope="col">Действующее вещество или смесь</th>${headings}</tr></thead><tbody>${body}</tbody></table>`;
    if (!popup) showLegend(kinds);
    const first=container.querySelector('.em-cell:not([data-kind="none"])') || container.querySelector('.em-cell');
    if (first) first.tabIndex=0;
    container.scrollTop=container.scrollLeft=0;
  }

  for (const b of panel.querySelectorAll('[data-mode]')) b.onclick=()=>switchMode(b.dataset.mode);
  for (const b of panel.querySelectorAll('[data-category]')) b.onclick=()=>{
    category=b.dataset.category;
    fillObjects();
  };
  weedType.onchange=weedCycle.onchange=fillObjects;
  objectName.onchange=()=>{
    selectedNames.set(category,objectName.value);
    drawObject();
  };
  objectOrder.querySelector('select').onchange=()=>drawObject();
  popupOrder.querySelector('select').onchange=()=>drawObject(true);
  objectGrid.addEventListener('click',e=>{
    const header=e.target.closest('[data-culture]');
    if (!header) return;
    cropSelect.value=cropSelect.value===allCrops ? objectTables.get(objectGrid).columns[header.dataset.culture] : allCrops;
    drawObject();
  });

  function openCell(container,i,j) {
    if (container===grid) return openDetails(i,j);
    const table=objectTables.get(container), row=table.rows[i], culture=table.columns[j];
    showPair(table.object,row.name,row.header,row.pairs.get(culture),table.heading,sourceSelect.value,culture);
  }

  for (const input of [hideRows, hideColumns]) input.addEventListener('change', () => {
    if (byObject()) drawObject();
    else if (tables) draw();
  });
  doseOnly.addEventListener('change',refresh);
  sourceSelect.addEventListener('change', async () => {
    if (!data) return;
    const {scrollLeft, scrollTop} = grid;
    await refresh();
    grid.scrollLeft = scrollLeft;
    grid.scrollTop = scrollTop;
  });
  cropSelect.addEventListener('change', () => { if (data) refresh(); });
  panel.addEventListener('click', e => {
    const target=e.target.closest('[data-compare]');
    if (target) return compare(visibleTable.rows[target.dataset.compare]);
    const axis = e.target.closest('[data-focus-row],[data-focus-col],[data-clear]');
    if (axis) {
      const {focusRow:i, focusCol:j, clear} = axis.dataset;
      const {scrollTop,scrollLeft} = grid;
      if (i!=null) {
        const r = visibleTable.rows[i];
        focusRow = focusRow===r ? null : r;
      } else if (j!=null) {
        const n = visibleTable.columns[j];
        focusColumn = focusColumn===n ? null : n;
      } else {
        if (clear!=='column') focusRow=null;
        if (clear!=='row') focusColumn=null;
      }
      draw();
      grid.scrollTop = i!=null ? scrollTop : 0;
      grid.scrollLeft = j!=null ? scrollLeft : 0;
      const button = i!=null || j!=null ? grid.querySelector(i!=null ? `[data-focus-row="${i}"]` : `[data-focus-col="${j}"] button`) : null;
      (button || filters.querySelector('button') || grid).focus({preventScroll:true});
      return;
    }
    const tab = e.target.closest('[data-type]');
    if (tab && tables && types[Number(tab.dataset.type)] !== type) {
      type = types[Number(tab.dataset.type)]; resetAxes(); draw();
    }
    const gap=e.target.closest('.em-gap');
    if (gap) {
      const bounds=gap.getBoundingClientRect();
      const offset=Math.floor((e.clientX-bounds.left)*gap.colSpan/bounds.width);
      const j=Number(gap.dataset.gap)+Math.max(0,Math.min(gap.colSpan-1,offset));
      openCell(gap.closest('.em-scroll'),Number(gap.parentNode.firstElementChild.dataset.objectRow),j);
      return;
    }
    const cell = e.target.closest('.em-cell');
    if (cell) {
      const container=cell.closest('.em-scroll');
      choose(cell,container);
      cell.focus({preventScroll:true});
      openCell(container,Number(cell.dataset.row), Number(cell.dataset.col));
    }
    if (e.target.closest('[data-retry]')) data ? refresh() : render('efficacy-tables');
  });
  panel.addEventListener('keydown', e => {
    const cell = e.target.closest('.em-cell');
    const step = {ArrowLeft: [0,-1], ArrowRight: [0,1], ArrowUp: [-1,0], ArrowDown: [1,0]}[e.key];
    if (!cell || !step) return;
    const container=cell.closest('.em-scroll');
    const table=container===grid ? visibleTable : objectTables.get(container);
    e.preventDefault();
    let i=Number(cell.dataset.row)+step[0], j=Number(cell.dataset.col)+step[1];
    let next;
    while (table.rows[i] && table.columns[j]) {
      if (!container.querySelector('.em-sparse') || table.rows[i].pairs.has(table.columns[j])) {
        next=container.querySelector(`[data-row="${i}"][data-col="${j}"]`);
        break;
      }
      i+=step[0]; j+=step[1];
    }
    if (next) { choose(next,container); next.focus(); }
  });
  function render(view) {
    panel.hidden = view !== 'efficacy-tables';
    if (panel.hidden) return;
    document.getElementById('breadcrumb').textContent = document.getElementById('title').textContent = title;
    document.getElementById('subtitle').textContent = '';
    if (tables || loading || byObject()) return;
    status.textContent = 'Загрузка данных…';
    loading = loadEfficacyData().then(loaded => {
      data = loaded;
      sources = data.sources;
      crops=[...new Set(data.pages.map(page => page.culture))];
      cropSelect.replaceChildren(new Option(allCrops,allCrops), ...crops.map(crop => new Option(bilingualName(crop), crop)));
      cropSelect.value = allCrops;
      return refresh();
    }).catch(() => {
      tables = null;
      status.innerHTML = 'Не удалось загрузить таблицы. <button type="button" data-retry>Повторить</button>';
    }).finally(() => { loading = null; });
  }
  return {render};
}
