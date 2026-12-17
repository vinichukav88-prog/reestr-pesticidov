import {buildCultureMatrices, sourceKind} from './efficacy-matrix.mjs?v=94e58412f30a73b7';
import {sourceOptions, matchesSource} from './efficacy-sources.mjs?v=94e58412f30a73b7';
import {bilingualName} from './efficacy-names.mjs?v=94e58412f30a73b7';
import {filterText} from './search-filters.mjs?v=94e58412f30a73b7';

export const types = ['Двудольные', 'Злаковые', 'Другие сорняки', 'Болезни', 'Вредители'];
const byCount = (a,b) => b.count - a.count || a.name.localeCompare(b.name, 'ru');
const number = new Intl.NumberFormat('ru-RU');
const increment = (map, key, n = 1) => map.set(key, (map.get(key) || 0) + n);

export async function tableStatistics(data) {
  const byCrop = new Map(), bySource = new Map(), crops = [];
  for (const page of data.pages) {
    if (!byCrop.has(page.culture)) byCrop.set(page.culture, []);
    byCrop.get(page.culture).push(page);
  }
  // Use the exact rows and columns offered by the tables, including the separate
  // wheat catalogue. Discard the matrices for each crop before building the next.
  let total = 0, lastYield = performance.now();
  for (const [crop, pages] of byCrop) {
    const tables = buildCultureMatrices({...data, pages}, crop, 'all');
    const groups = types.map((type, i) => {
      const table = tables[type];
      let count = 0;
      if (table) {
        const visible = new Set(table.columns);
        for (const row of table.rows) for (const [column, pair] of row.pairs) {
          if (!visible.has(column)) continue;
          for (const records of [pair.studies, pair.manufacturers]) {
            count += records.length;
            for (const record of records) increment(bySource, record.source);
          }
        }
      }
      return {name: i < 2 ? type + ' сорняки' : type, count};
    });
    const count = groups.reduce((sum, group) => sum + group.count, 0);
    crops.push({name: bilingualName(crop), count, groups});
    total += count;
    if (performance.now() - lastYield > 30) {
      await new Promise(resolve => setTimeout(resolve, 0));
      lastYield = performance.now();
    }
  }

  // Series are overlapping filters. Count them separately from the four
  // mutually exclusive source types, using the same URL rules as the selector.
  const kinds = new Map(), series = [];
  for (const [id, name] of sourceOptions) {
    if (id === 'all') continue;
    if (['study', 'manufacturer', 'official', 'ontario'].includes(id)) {
      kinds.set(id, {name, count: 0, titles: new Map()});
    } else {
      let count = 0;
      for (const [source, n] of bySource) if (matchesSource(source, id)) count += n;
      series.push({name, count});
    }
  }
  const sources = [...kinds.values()];
  for (const [source, count] of bySource) {
    const kind = kinds.get(sourceKind(source));
    kind.count += count;
    increment(kind.titles, source.title || source.url || 'Без названия', count);
  }
  for (const kind of sources) {
    kind.groups = [...kind.titles].map(([name, count]) => ({name, count})).sort(byCount);
    delete kind.titles;
  }
  return {total, crops: crops.sort(byCount), sources: sources.sort(byCount), series: series.sort(byCount)};
}

export function initTableHelp(button, getData, esc) {
  const dialog = document.createElement('dialog');
  dialog.className = 'em-help';
  dialog.setAttribute('aria-labelledby', 'em-help-title');
  dialog.innerHTML = `
    <header class="dialog-head"><h2 id="em-help-title">Справка о таблицах эффективности</h2>
      <form method="dialog"><button class="close" aria-label="Закрыть" autofocus>×</button></form></header>
    <div class="em-help-body"><p role="status">Подсчитываем записи по всем культурам…</p></div>`;
  document.body.append(dialog);
  const body = dialog.querySelector('.em-help-body');
  const line = item => `<span>${esc(item.name)}</span><b>${number.format(item.count)}</b>`;
  const row = item => `<div class="em-help-row">${line(item)}</div>`;
  const section = (name, search) => `<section>
    <h3>${name}</h3><input type="search" autocomplete="off" aria-label="${search}" placeholder="${search}">
    <div class="em-help-list"></div></section>`;

  function setupList(container, items, series) {
    const list = container.querySelector('.em-help-list');
    const input = container.querySelector('input');
    function draw() {
      const query = filterText(input.value);
      const matches = item => filterText(item.name).includes(query);
      const blocks = [];
      for (const item of items) {
        const match = matches(item);
        const groups = match ? item.groups : series ? item.groups.filter(matches) : [];
        if (!match && !groups.length) continue;
        blocks.push(`<details ${!match ? 'open' : ''}>
          <summary>${line(item)}</summary>${groups.map(row).join('')}</details>`);
      }
      const filtered = series?.filter(matches);
      if (filtered?.length) blocks.push(`<h4>Подборки из фильтра</h4>
        <p>Эти записи уже входят в группы источников.</p>${filtered.map(row).join('')}`);
      list.innerHTML = blocks.join('') || '<p>Совпадений нет.</p>';
      list.scrollTop = 0;
    }
    input.addEventListener('input', draw);
    draw();
  }

  let pending;
  button.addEventListener('click', () => {
    dialog.showModal();
    if (pending || !getData()) return;
    pending = tableStatistics(getData()).then(({total, crops, sources, series}) => {
      body.innerHTML = `<div class="em-help-total">
        <div>Всего записей<strong>${number.format(total)}</strong></div>
        <p>Учтены все культуры и источники независимо от фильтров. Каждая оценка в ячейке считается отдельно. Пустые ячейки не учитываются.</p>
      </div>
      <details class="em-method"><summary>Как читать цвета и заголовки</summary>
        <p>Если есть несколько точных процентов по одному показателю, цвет определяется по медиане. В приоритете исследования и опубликованная биологическая или техническая эффективность. Среди показателей одного приоритета выбирается самый частый. При чётном числе записей берётся среднее двух центральных значений. Условия отдельных учётов могут различаться.</p>
        <p>Проценты сравниваются с границами шкалы. Для букв, баллов и описаний цвет обозначает ближайшую категорию по ключу источника. Например, E в справочнике Канзаса означает отличное подавление. Точный процент из буквы получить нельзя.</p>
        <p>«Только с дозировкой» оставляет оценки, для которых в карточке указана норма. Цвет и сводный результат пересчитываются по этим записям. Замечания о сверке дозы остаются в карточке. Счётчики этой справки показывают всю базу.</p>
        <p>Белая ячейка означает отсутствие оценки. Точка отмечает данные, которые нельзя уверенно отнести к одной из категорий. Нажмите на ячейку, чтобы увидеть исходные оценки и условия.</p>
        <p>Во вкладке «По культурам» столбцы сгруппированы по химическим семействам и механизмам действия с учётом классификаций
        <a href="https://hracglobal.com/tools/classification-lookup" target="_blank" rel="noopener noreferrer">HRAC</a>,
        <a href="https://www.frac.info/media/a5vnynr3/frac-moa-poster-2025.pdf" target="_blank" rel="noopener noreferrer">FRAC</a> и
        <a href="https://irac-online.org/mode-of-action/classification-online/" target="_blank" rel="noopener noreferrer">IRAC</a>.
        Порядок групп выбран для навигации. Внутри группы сначала идут одиночные вещества, затем смеси той же группы. Смеси разных групп и составы с неподтверждённым классом идут дальше.</p>
        <p>В режиме «Все культуры» откройте ячейку, чтобы сравнить результаты по культурам. Кнопка «Найти в реестре» покажет препараты со всеми выбранными действующими веществами. В составе могут быть другие действующие вещества и антидоты.</p>
        <p>Наведите указатель на сокращённый заголовок или откройте ячейку для просмотра полного состава. Нажмите на заголовок ДВ, чтобы оставить только строки с оценками, или на воронку рядом с названием вредного объекта, чтобы оставить столбцы с оценками. Повторное нажатие снимает фильтр.</p>
        <p>Нажмите на название вредного объекта, чтобы сравнить оценки по всем культурам в отдельном окне. Сохраняется выбранный источник.</p>
        <p>Во вкладке «По вредным объектам» выберите название. В строках появятся действующие вещества и смеси, в столбцах — культуры. Нажмите на заголовок культуры, чтобы оставить один столбец. Ещё одно нажатие вернёт все культуры.</p>
        <p>Порядок «Больше данных в начале» ставит первыми строки и столбцы с большим числом заполненных ячеек. Для части сорняков в справочнике нет сведений о жизненном цикле. Найти их можно через «Не указан».</p>
      </details><div class="em-help-columns">
        ${section('По источникам', 'Найти источник или публикацию')}
        ${section('По культурам', 'Найти культуру')}
      </div>`;
      const [sourceList, cropList] = body.querySelectorAll('section');
      setupList(sourceList, sources, series);
      setupList(cropList, crops);
    }).catch(error => {
      console.error(error);
      body.innerHTML = '<p role="alert">Не удалось подсчитать записи. Закройте справку и откройте её снова.</p>';
      pending = null;
    });
  });
}
