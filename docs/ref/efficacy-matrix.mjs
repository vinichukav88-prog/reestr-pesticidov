import {summarize} from './efficacy-summary.mjs?v=94e58412f30a73b7';
import {extraWeeds} from './efficacy-weed-types.mjs?v=94e58412f30a73b7';
import {tableSubjects, oppositeSpectrum} from './efficacy-spectrum.mjs?v=94e58412f30a73b7';
import {weeds} from './registry-weeds.mjs?v=94e58412f30a73b7';
import {labelBands} from './efficacy-label-ratings.mjs?v=94e58412f30a73b7';
import {sourceBands} from './efficacy-scales.mjs?v=94e58412f30a73b7';
import {catalogueEntries} from './wheat-manufacturer-catalogue.mjs?v=94e58412f30a73b7';
import {sourceKind, matchesSource} from './efficacy-sources.mjs?v=94e58412f30a73b7';
export {sourceKind};

// A change on the same plot cannot stand in for a comparison to an untreated plot.
function comparableTrial(o) {
  const a=o.audit;
  return !a?.referenceOnly && !a?.conflict && !a?.beforeAfter && !a?.discrepancy && !a?.lowBaseline && o.comparison!=='active_benchmark';
}

export const levels = [
  ['none', 'Нет данных', ''],
  ['red', 'Неэффективен', '≤25 %'],
  ['yellow', 'Низкая', '>25–50 %'],
  ['blue', 'Средняя', '>50–75 %'],
  ['green', 'Высокая', '>75–100 %']
];

export function band(value) {
  if (!Number.isFinite(value) || value < 0 || value > 100) return 'none';
  if (value <= 25) return 'red';
  if (value <= 50) return 'yellow';
  if (value <= 75) return 'blue';
  return 'green';
}

const typeOfWeed = new Map(weeds.flatMap(w => w.label.split(' / ').map(name => [name, w.type])));
typeOfWeed.set('Амброзия трёхраздельная', 'Двудольные');
// В опытах встречаются также группы и виды вне исходного справочника.
// Смешанные учёты и однодольные без указания семейства остаются в «Других».
for (const name of [
  'Жерушник болотный', 'Щавель курчавый', 'Двудольные сорняки', 'Однолетние двудольные сорняки', 'Многолетние двудольные сорняки',
  'Ромашка лекарственная', 'Пастушья сумка', 'Дурнишник калифорнийский',
  'Незабудка садовая', 'Дурнишник эльбский', 'Горец птичий', 'Полынь обыкновенная',
  'Акалифа южная', 'Подмаренник мягкий', 'Песчанка тимьянолистная', 'Падалица свёклы',
  'Пикульник красивый', 'Щирица жминдовидная', 'Конопля сорная', 'Просвирник низкий',
  'Дескурайния Софии',
  'Малолетние двудольные сорняки', 'Прочие двудольные сорняки', 'Падалица рапса',
  'Падалица подсолнечника', 'Горцы (группа)', 'Дымянка лекарственная', 'Пикульники (группа)',
  'Горчак ползучий', 'Дурнишник обыкновенный', 'Фиалка трёхцветная', 'Вероника персидская',
  'Торица полевая', 'Горец шероховатый', 'Молокан татарский', 'Марь гибридная', 'Осот огородный',
  'Яснотка стеблеобъемлющая', 'Осоты (группа)', 'Портулак огородный', 'Осот колючий',
  'Молочай прутьевидный', 'Чистец полевой', 'Повилика (вид не уточнён)', 'Повилика полевая', 'Очный цвет полевой',
  'Лебеда татарская', 'Молочай огородный', 'Незабудка полевая', 'Пикульники',
  'Бородавник обыкновенный', 'Вероника плющелистная', 'Аистник цикутовый',
  'Подсолнечник чечевицеобразный (Helianthus lenticularis)', 'Чистец однолетний',
  'Горец земноводный', 'Мята полевая', 'Лапчатка лежачая',
  'Мак самосейка', 'Трёхрёберник непахучий, горец вьюнковый и горец почечуйный (общая оценка)',
  'Дурнишник обыкновенный и бодяк полевой (совместный учёт)', 'Циклахена дурнишниколистная',
  'Галинсога мелкоцветковая', 'Вероника полевая', 'Ясколка полевая', 'Сушеница топяная',
  'Трёхрёберник непахучий', 'Щирица синеватая', 'Щирица (виды)', 'Марь (виды)', 'Гречишка вьюнковая'
]) typeOfWeed.set(name, 'Двудольные');
for (const name of [
  'Костёр кровельный', 'Злаковые сорняки (без мятлика однолетнего)', 'Злаковые сорняки', 'Однолетние злаковые сорняки', 'Прочие злаковые сорняки',
  'Малолетние злаковые сорняки', 'Мятлик полевой', 'Падалица озимого ячменя',
  'Щетинники сизый и зелёный (совместный учёт)', 'Шерстняк мохнатый',
  'Щетинники (группа)', 'Метлица обыкновенная', 'Просо волосовидное', 'Мятлик луговой',
  'Дикий ячмень', 'Щетинники', 'Щетинник (виды)',
  'Щетинник сизый и ежовник обыкновенный (совместный учёт)',
  'Просовидные сорняки (щетинники и просо, совместный учёт)'
]) typeOfWeed.set(name, 'Злаковые');

export const weedGroup=page=>typeOfWeed.get(page.object)||typeOfWeed.get(page.label)||extraWeeds.get(page.object)||extraWeeds.get(page.label)||
  page.aliases?.map(n=>typeOfWeed.get(n)||extraWeeds.get(n)).find(Boolean);
function percentBand(value) {
  if (typeof value === 'number') return band(value);
  // A published interval colours a cell only when it fits entirely in one bin.
  const text = String(value).toLowerCase().replaceAll(',', '.').replace(/^обычно\s+/, '').trim();
  const range = text.match(/^(\d+(?:\.\d+)?)\s*[–—-]\s*(\d+(?:\.\d+)?)\s*%/);
  if (range) {
    const [low, high] = range.slice(1).map(Number);
    return low <= high && band(low) === band(high) ? band(low) : 'none';
  }
  const lower = text.match(/^(более|свыше|≥|>)\s*(\d+(?:\.\d+)?)\s*%/);
  if (lower) {
    const n = Number(lower[2]);
    return n <= 100 && (n > 75 || (n === 75 && lower[1] !== '≥')) && (n < 100 || lower[1] === '≥') ? 'green' : 'none';
  }
  const negative = text.match(/^[−-]\d+(?:\.\d+)?\s*%$/);
  if (negative) return 'red';
  const exact = text.match(/^(\d+(?:\.\d+)?)\s*%$/);
  return exact ? band(Number(exact[1])) : 'none';
}

function rangeBands(value) {
  const match = String(value).replaceAll(',','.').match(/^(\d+(?:\.\d+)?)\s*[–—-]\s*(\d+(?:\.\d+)?)\s*%/u);
  if (!match) {
    const lower = String(value).replace(',', '.').match(/^(?:более|свыше|>)\s*(\d+(?:\.\d+)?)\s*%$/iu);
    if (lower && Number(lower[1])<100) return ['red','yellow','blue','green'].slice([25,50,75].filter(n=>n<=Number(lower[1])).length);
    const upper = String(value).replace(',', '.').match(/^(?:менее|<)\s*(\d+(?:\.\d+)?)\s*%$/iu);
    if (!upper || Number(upper[1])<=0 || Number(upper[1])>100) return [];
    return ['red','yellow','blue','green'].slice(0, [0,25,50,75].filter(n=>n<Number(upper[1])).length);
  }
  const [low,high] = match.slice(1).map(Number);
  if (low < 0 || high > 100 || high < low) return [];
  return [...new Set([low,...[25,50,75].filter(n => low<=n && n<high).map(n => n+0.00001),high].map(band))];
}

const cerealLabels = new Set(['review-20261127-1-ger','review-20261127-1-dma','review-20261127-1-mcpa','demetra','magnum','wheat-232-s20','review-20261127-1-lor','wheat-232-kk','wheat-232-cor26']);

function evidence(o, sources) {
  const ext = o.external || {};
  const source = sources[o.source] || {type: ext.source_type, title: ext.all_sources?.[0]?.[0], url: ext.source_reference, region: ext.region, years: ext.year};
  let crop = o.cropType || source.cropType || ext.culture_evidence || '';
  if (cerealLabels.has(o.source) && !/^(?:озимая |яровая )?пшеница/iu.test(crop))
    crop = 'Зерновые, включая пшеницу. Общий спектр препарата, без отдельного опыта на пшенице.';
  // The Lysterra matrix is a product-wide score. Only include selective products
  // whose cereal use is corroborated; do not transfer desiccation or fallow scores.
  if (o.source === 'wheat-200-lys' && ['Левират','Перфектус','ПиноКвинто','Губернатор','Авантикс Экстра','Корректор'].includes(o.treatment))
    crop = 'Зерновые, включая пшеницу по регламенту препарата. Балл общего справочника без разбивки по культурам.';
  // Other crops, pooled wheat/barley results and unspecified cereals also occur on wheat pages.
  const wheatOnly = /^(?:(?:яровая|озимая)\s+(?:(?:мягкая|краснозёрная|твёрдая)\s+)?)?пшеница(?:\s|,|$)/iu.test(crop)
    && !/\s(?:либо|или)\s|ячмен|горох/iu.test(crop);
  const maker = sourceKind(source) === 'manufacturer';
  const cereal = maker && !/пшеница не указана|кроме пшеницы|за исключением пшеницы/iu.test(crop) &&
    (/^(?:озимые |яровые )?зерновые(?:[ .,;]|$)|^этикетка для пшеницы|^международные полевые испытания на зерновых/iu.test(crop)
      || /^яровая пшеница либо яровой ячмень/iu.test(crop));
  const wheat = wheatOnly || cereal;
  const metric = o.metric || '';
  // Residual regrowth and modelled doses are not measured percentages of weed control.
  const comparable = wheat && comparableTrial(o) && !/^отрастание|^снижение (?:числа|количества) семян/iu.test(metric)
    && !/по модели/iu.test(String(o.value));
  const color = comparable ? percentBand(o.value) : 'none';
  const qualitative = comparable && color === 'none' && sourceKind(source) === 'manufacturer'
    && !/\d\s*%/u.test(String(o.value)) ? labelBands(o.value) : [];
  const range = comparable ? rangeBands(o.value) : [];
  return {o, source, crop, wheat, wheatOnly, color, qualitative, range, comparable};
}

function firstRating(records) {
  const eligible = records.filter(record => record.color !== 'none');
  return eligible.find(record => typeof record.o.value === 'number') || eligible[0];
}

export function displayedResult(pair, includeManufacturer) {
  if (!pair) return;
  return pair.primary || (includeManufacturer && pair.manufacturerResult) || pair.studies[0];
}

export function rating(record) {
  return record.qualitative.length ? record.qualitative : record.color !== 'none' ? [record.color] : record.range;
}

// Keep the original values in the card. A difference between publications is
// distinct from two growth stages explicitly described by the same publisher.
export function cellAppearance(pair, includeManufacturer) {
  const result = displayedResult(pair, includeManufacturer);
  if (!result) return {bands:['none'], kind:'none', maker:false};
  const maker = sourceKind(result.source) === 'manufacturer';
  const summary=pair.summary?.primary===result ? pair.summary : null;
  const bands = summary?.bands || rating(result);
  if(summary?.kind==='mixed')return {bands:bands.length?bands:['none'],kind:bands.length>1?'difference':'single',maker};
  if(summary?.kind==='median')return {bands,kind:'single',maker};
  const rated = includeManufacturer ? pair.manufacturers.filter(r => rating(r).length) : [];
  const different = new Set(rated.map(r => rating(r).join())).size > 1;
  if (maker && different) {
    return {bands:[...new Set(rated.flatMap(rating))], kind:'difference', maker, different};
  }
  return {bands:bands.length ? bands : ['none'], kind:bands.length > 1 ? (result.range.length ? 'range' : 'phases') : 'single', maker, different};
}

export function buildWheatMatrices(data, extended = false) {
  const groups = Object.fromEntries(['Двудольные', 'Злаковые'].map(name => [name, {rows: [], columns: []}]));
  for (const page of data.pages) {
    if (page.culture !== 'Пшеница' || page.category !== 'Сорняки') continue;
    const table = groups[weedGroup(page)];
    if (!table) continue;
    const pairs = new Map();
    for (const subject of tableSubjects(page,weedGroup(page))) {
      if (!extended && subject.ingredients.length !== 1) continue;
      const records = subject.observations.map(o => evidence(o, data.sources));
      if (!subject.ruleIds.length && subject.checkIndex == null && !records.some(record => record.wheat)) continue;
      const raw = subject.ingredients.join(' + ').trim();
      const name = subject.tank || (raw[0].toLocaleUpperCase('ru') + raw.slice(1))
        .replace(/^2,4-д(?=\s|$)/iu, '2,4-Д').replace(/^мцпа(?=\s|$)/iu, 'МЦПА');
      const pair = pairs.get(name) || {ingredients:subject.ingredients, tank:subject.tank, studies: [], manufacturers: [], reviews: [], registered: false};
      for (const record of records) {
        if (!record.wheat) continue;
        const kind = sourceKind(record.source);
        if (kind === 'study' || (extended && (kind === 'official' || kind === 'ontario'))) pair.studies.push(record);
        if (kind === 'manufacturer') pair.manufacturers.push(record);
      }
      if (subject.review) pair.reviews.push(subject.review);
      if (subject.checkIndex != null) pair.checkIndex = subject.checkIndex;
      pair.registered ||= subject.ruleIds.length > 0;
      pair.originalColumn ||= pair.registered || subject.checkIndex != null || records.some(r => r.wheatOnly);
      pairs.set(name, pair);
    }
    for (const pair of pairs.values()) {
      // A label can fill a gap, but cannot supersede a measured research band.
      pair.primary = firstRating(pair.studies);
      pair.manufacturerResult = firstRating(pair.manufacturers)
        || pair.manufacturers.find(record => rating(record).length) || pair.manufacturers[0];
    }
    table.rows.push({name: page.object, pairs});
  }
  for (const table of Object.values(groups)) {
    const counts = new Map();
    for (const row of table.rows) for (const [name, pair] of row.pairs) {
      counts.set(name, (counts.get(name) || 0) + Number(Boolean(pair.primary)));
    }
    table.columns = [...counts.keys()].filter(name => table.rows.some(r => r.pairs.get(name)?.originalColumn))
      .sort((a, b) => counts.get(b) - counts.get(a) || a.localeCompare(b, 'ru'));
    const first = table.columns.indexOf('Трибенурон-метил');
    if (first >= 0 && table === groups['Двудольные']) table.columns.unshift(...table.columns.splice(first, 1));
  }
  // Resolve the axes before importing manufacturer information. A new label
  // may fill an empty intersection but cannot introduce a new substance or weed.
  for (const entry of catalogueEntries) {
    const table = Object.values(groups).find(t => t.rows.some(r => r.name === entry.weed));
    if (!table?.columns.includes(entry.active) || oppositeSpectrum([entry.active],table===groups['Злаковые']?'Злаковые':'Двудольные')) continue;
    const row = table.rows.find(r => r.name === entry.weed);
    const pair = row.pairs.get(entry.active) || {studies:[], manufacturers:[], reviews:[], registered:false};
    const record = evidence(entry.observation, {[entry.observation.source]:entry.source});
    if (!record.wheat) throw Error('Не указана применимая культура: ' + entry.source.title);
    if (!pair.manufacturers.some(r => r.source.url === record.source.url &&
      r.o.value === record.o.value && r.o.treatment === record.o.treatment && r.o.conditions === record.o.conditions)) {
      pair.manufacturers.push(record);
    }
    pair.manufacturerResult = firstRating(pair.manufacturers) ||
      pair.manufacturers.find(r => rating(r).length) || pair.manufacturers[0];
    row.pairs.set(entry.active, pair);
  }
  return groups;
}

export function selectRecords(pair, records, filter) {
  // Apply an optional record-level predicate before selecting or aggregating scores.
  const include = typeof filter==='function' ? filter : record=>matchesSource(record.source,filter);
  const bySource = kind => records.filter(r => sourceKind(r.source) === kind && include(r));
  pair.studies = [...bySource('study'), ...bySource('official'), ...bySource('ontario')];
  pair.manufacturers = bySource('manufacturer');
  const selected=pair.studies.length&&pair.studies.some(r=>rating(r).length) ? pair.studies :
    pair.manufacturers.length?pair.manufacturers:pair.studies;
  pair.summary=summarize(selected,rating,band);
  pair.primary=selected===pair.studies ? pair.summary?.primary : undefined;
  pair.manufacturerResult=selected===pair.manufacturers ? pair.summary?.primary : pair.manufacturers[0];
  return pair;
}

export function buildCultureMatrices(data, culture, filter) {
  const groups = culture === 'Пшеница' ? buildWheatMatrices(data, true) : {};
  for (const table of Object.values(groups)) {
    table.heading = 'Вид сорняка';
  }
  for (const page of data.pages) {
    if (page.culture !== culture) continue;
    // Споровые (например, хвощ полевой) также доступны на вкладке «Другие сорняки».
    const weedType = weedGroup(page);
    const name = page.category === 'Сорняки'
      ? (['Двудольные', 'Злаковые'].includes(weedType) ? weedType : 'Другие сорняки') : page.category;
    if (culture === 'Пшеница' && ['Двудольные', 'Злаковые'].includes(name)) continue;
    const table = groups[name] ??= {rows: [], columns: [], heading: page.category === 'Сорняки' ? 'Вид сорняка' : page.category === 'Вредители' ? 'Вредитель' : 'Болезнь'};
    const pairs = new Map();
    for (const subject of tableSubjects(page,weedType)) {
      if (!subject.ruleIds.length && !subject.observations.length && subject.checkIndex == null) continue;
      const name = subject.tank || subject.ingredients.join(' + ');
      if (!table.columns.includes(name)) table.columns.push(name);
      pairs.set(name, {ingredients:subject.ingredients, tank:subject.tank, registered: subject.ruleIds.length > 0, checkIndex:subject.checkIndex, reviews: subject.review ? [subject.review] : [],
        records: subject.observations.map(o => {
          const record = evidence(o, data.sources);
          const metric = o.metric || '';
          const comparable = comparableTrial(o) && !/меньше\s*[—–-]\s*лучше|исходный балл тяжести/iu.test(metric) && (!/распростран[её]нность|доля пораж|остаточн|отрастание/i.test(metric)
            || /снижени/i.test(metric)) && !/урожай/i.test(metric);
          return {...record, comparable, color: comparable ? percentBand(o.value) : 'none',
            qualitative: comparable && sourceKind(record.source) === 'manufacturer' ? labelBands(String(o.value)) : [],
            range: comparable ? rangeBands(o.value) : []};
        })});
    }
    table.rows.push({name: page.label, pairs});
  }
  for (const table of Object.values(groups)) for (const row of table.rows) for (const pair of row.pairs.values()) {
    const records = pair.records || [...pair.studies, ...pair.manufacturers];
    for (const record of records) {
      if (!record.comparable || rating(record).length) continue;
      const bands = sourceBands(record.o,record.source);
      if (bands.length === 1) record.color = bands[0];
      if (bands.length > 1) record.range = bands;
    }
    selectRecords(pair, records, filter);
  }
  return groups;
}
