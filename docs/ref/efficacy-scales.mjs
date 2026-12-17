// Ordinal display only. Never replace a published grade with an estimated percentage.
// Keys are restricted to the source series because letters and even scale directions vary.
const tones = ['red', 'yellow', 'blue', 'green'];
const standard = {NC:0, N:0, P:1, S:1, F:2, G:3, VG:3, E:3};
const scales = new Map([
  ...['ksu-weed-guide','wsu-potato','mw-vegetable','se-vegetable','vt-orchards']
    .map(series => [series, standard]),
  ['midwest-fruit', {i:0, s:1, F:2, G:3, E:3}],
  ['isip-field', {'○':0, '◔':1, '◑':2, '◕':[2,3], '●':3, '+':1, '++':2, '++(+)':3, '+++':3}],
  ['arvalis-fc', {Faible:1, Moyenne:2, Bonne:3}],
  ['psu-orchards', {1:3, 2:3, 3:2, 4:1}],
  ['lfl-bavaria', {1:0, 2:[0,1], 3:1, 4:[1,2], 5:2, 6:[2,3], 7:3, 8:3, 9:3}],
  // Embrapa reports 20-point intervals. Show every intersected colour.
  ['brazil-field', {F:0, R:[0,1], B:[1,2], MB:[2,3], E:3}]
]);

export function sourceBands(o, source) {
  const id = o.source || '', series = source.series;
  const value = String(o.value);
  if(/^эффекта нет(?: \(N\))?$/iu.test(value))return ['red'];
  const august = value.match(/^([0-3]) из 3 по шкале «Августа»$/u);
  if (august) return [tones[august[1]]];
  if (source.type==='manufacturer') {
    if (/^(?:Хороший контроль|Высокая чувствительность|Контролируется|Высокая эффективность по описанию|Высокочувствителен|Чувствителен по этикетке)$/iu.test(value)) return ['green'];
    if (/^Среднечувствителен$/iu.test(value)) return ['blue'];
    if (/^Недостаточно чувствителен$/iu.test(value)) return ['yellow'];
  }
  if (o.metric !== 'Оценка по шкале источника' || /не расшифрован/i.test(value)) return [];
  let code = String(o.sourceRating ?? '').trim(), scale = scales.get(series);
  if (id.startsWith('full-uc-')) {
    scale = {N:0, T:1, P:1, C:3};
    code = code.replace(/[+^124]/g, '');
  } else if (id.startsWith('onhub-')) {
    scale = {'Species is NOT controlled':0, 'Species controlled if emerged':3, Control:3, Suppression:1};
  } else if (id.startsWith('on-pest-')) {
    scale = {0:0, 1:1, 2:2, 3:3, 4:3};
  } else if (id.startsWith('catalogue-all-') || (id.startsWith('archive1k-') && /чувствительн|не контролируется/i.test(value))) {
    scale = {0:0, 1:1, 2:2, 3:3};
  } else if (id.startsWith('full-cpn-') || id.startsWith('archive1k-')) {
    scale = standard;
    code = code.replace(/a$/,'');
  } else if (series === 'midwest-fruit') {
    if (code==='F2' && /частичное подавление/iu.test(value)) return ['yellow','blue'];
    code = code.replace(/^S$/,'s').replace(/\*$/,'').replace(/\[[rR]\]$/, '').replace(/^s[([]([GFE])[)\]]$/, 's-$1');
  } else if (series === 'wsu-potato') {
    code = code.replace(/\s*\(.*$/, '').replace(/^Excellent$/,'E').replace(/^Good$/,'G');
  } else if (series === 'isip-field') {
    code = code.replace(/!$/,'');
  } else if (series === 'se-vegetable' && /^(?:—|\+{1,5})$/.test(code)) {
    if (code==='—') return ['red'];
    scale = { '+':1, '++':1, '+++':2, '++++':3, '+++++':3};
  } else if (series === 'tennessee-guide' || series === 'mississippi-insects') {
    const score = code.match(/^(\d+)\/(10|5)$/);
    if (score && +score[1] <= +score[2]) return [tones[Math.max(0, Math.ceil(4*score[1]/score[2])-1)]];
  } else if (series === 'se-orchard-guide' && code === 'Неэффективен') return ['red'];
  if (!scale) return [];
  const ranks = code.split(/[-–—/]/).flatMap(c => Object.hasOwn(scale,c) ? scale[c] : NaN);
  if (!ranks.every(Number.isInteger)) return [];
  return tones.slice(Math.min(...ranks), Math.max(...ranks)+1);
}
