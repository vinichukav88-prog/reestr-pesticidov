import {metricDose,metricHeight} from './efficacy-metric.mjs?v=423a34167a2df07f';
import {trialDose,observationTime} from './efficacy-trial-fields.mjs?v=423a34167a2df07f';
import {percent,summaryLabel} from './efficacy-summary.mjs?v=423a34167a2df07f';
import {bilingualName} from './efficacy-names.mjs?v=423a34167a2df07f';
import {sourceKind} from './efficacy-sources.mjs?v=423a34167a2df07f';

const statuses = new Map([
  ['doi','Публикация с DOI'], ['journal','Статья'], ['conference','Материалы конференции'], ['dissertation','Диссертация'],
  ['thesis','Диссертация'], ['guide','Справочник'], ['government_guide','Официальный справочник'],
  ['official','Официальные материалы'], ['regulatory','Регистрационные материалы'],
  ['regulator','Регистрационные материалы'], ['expert','Экспертная оценка'], ['patent','Патент'],
  ['extension','Консультационные материалы'], ['university_extension','Консультационные материалы'],
  ['university','Материалы университета'], ['vendor','Данные поставщика'],
  ['label','Этикетка препарата'], ['product_label','Этикетка препарата'],
  ['manufacturer','Данные производителя'], ['product_report','Отчёт о препарате'],
  ['laboratory','Лабораторное исследование'], ['bioassay','Биологическое исследование']
]);
const trialTypes = new Set(['field_trials','field','trial_station','laboratory','bioassay','research']);
export function sourceStatus(source) {
  if (sourceKind(source)==='ontario') return 'Справочник Онтарио';
  return statuses.get(source.type) || (trialTypes.has(source.type) ? 'Исследование' : '');
}

const empty = 'Нет данных';
// A quoted rate can still be disputed, e.g. two tables give different units.
const needsRateCheck = a => !!(a?.partialRate || (a?.rateReview && a.dose));
function present(s) {
  return s != null && !/^(?:[-—–]|не указано?|нет (?:сведений|данных))\.?$/i.test(String(s).trim()) ? String(s).trim() : '';
}
export function assessment(o) {
  return present(o.sourceRating) || (typeof o.value === 'number'
    ? o.value.toLocaleString('ru', {maximumFractionDigits:6})+' %' : present(o.value)) || empty;
}

function recordedDose(o,source,text) {
  const rate = /(?:^|[\s,(])\d+(?:[.,]\d+)?(?:\s*[–—-]\s*\d+(?:[.,]\d+)?)?\s*(?:[км]?г|м?л|kg|g|ml|l|fl\.?\s*oz|oz|lb)\s*(?:д\.\s*в\.\s*)?\/\s*(?:га|т|ha|ac|100\s*kg|acre|A)(?![\p{L}/])/iu;
  const explicit = text.match(/(?:норма (?:расхода|применения)|дозировка|доза)\s*[:—]\s*([^·;\n]+?)(?:\.\s|[·;\n]|$)/iu)?.[1];
  const treatment = present(o.treatment);
  const variant = text.split(/ · |\.\s+(?=[А-ЯЁA-Z0-9])/u).find(s=>{
    if (!rate.test(s) || s.length>120 || /урожай|валовый сбор|расход воды|рабочей жидкости/iu.test(s)) return false;
    return rate.exec(s).index===0 || (treatment && (s.startsWith(treatment+' ') || s.startsWith(treatment+',')));
  });
  const sweden = source.series==='slu-sweden' && variant?.match(/^Oxitril, ([\d,–]+ л\/га), (3–4 листа яровой культуры|возобновление весенней вегетации)$/u);
  const reportRate = text.match(/норма в единицах отч[её]та ([^·;\n]+?), срок применения/iu)?.[1];
  const tuberRate=text.match(/(?:^|,\s*)обработка клубней\s+\d{2}\.\d{2},\s*(\d+(?:[,.]\d+)?\s*(?:м?л|[км]?г)\/т)(?:\.|,|$)/iu)?.[1];
  const candidate = present(o.dose) || (rate.test(treatment) ? treatment : explicit) ||
    (sweden ? sweden[1] : variant) || reportRate || tuberRate;
  const dose=sourceKind(source)==='study'?trialDose(o,source,candidate):candidate;
  return {dose:present(dose),sweden};
}

// The same rule drives the table filter and the dose shown on the card.
const knownRates = new WeakMap();
export function hasDose({o,source}) {
  if (!knownRates.has(o)) {
    const {dose}=recordedDose(o,source,String(o.conditions||''));
    knownRates.set(o, /[0-9]/.test(dose));
  }
  return knownRates.get(o);
}

// Quote explicit fields or identifiable excerpts only. A geographic heading of
// a guide, a date of assessment or a registered rate is not a trial condition.
export function trialFacts({o,source}, heading) {
  const text = String(o.conditions || '');
  const atSite = ['trial','studySite'].includes(source.addressType) ||
    (source.addressType==='pooled' && trialTypes.has(source.type)) ||
    (!source.addressType && trialTypes.has(source.type));
  const place = o.audit?.siteReview ? '' : present(o.audit?.site) || present(o.trialLocation) || (atSite ? present(o.region) || present(source.region) : '');
  const {dose,sweden}=recordedDose(o,source,text);
  const crop = o.audit?.stageReview ? '' : present(o.audit?.cropStage) || present(o.cropStage) || sweden?.[2]
    || text.match(/(?:культура|пшеница|ячмень|кукуруза) (?:в фаз[еу]|на стадии) ([^.;·\n]+)/iu)?.[1]
    || text.match(/фаз[аы] (?:развития )?культуры\s*[:—]\s*([^·;\n.]+)/iu)?.[1]
    || text.match(/(?:^|[.,·]\s*)((?:весеннее |осеннее )?кущение|выход в трубку|колошение|до всходов культуры)(?=[.,·]|$)/iu)?.[1]
    || (source.series==='belarus-npc' && text.match(/До всходов(?=\.)/iu)?.[0])
    || text.match(/(?:обработк[аи]|опрыскивание|внесение)\s*(?:в фаз[еуы]\s*)?(BBCH\s*\d{2}(?:\s*[-–]\s*\d{2})?)(?!\d)/iu)?.[1];
  const weed = heading==='Вид сорняка';
  const target = o.audit?.stageReview ? '' : present(o.audit?.targetStage) || present(o.targetStage) || (weed ? present(o.weedStage) ||
    text.match(/сорняки (?:в фаз[еу]|на стадии) ([^.;·\n]+)/iu)?.[1] ||
    text.match(/фаз[аы] (?:развития )?сорняк(?:а|ов)\s*[:—]\s*([^·;\n.]+)/iu)?.[1] :
    text.match(/(?:стадия|фаза) (?:развития )?(?:вредителя|болезни)\s*[:—]\s*([^·;\n.]+)/iu)?.[1]);
  return [
    ['Статус источника',sourceKind(source)==='study' && ['Лабораторное исследование','Заключение регулятора'].includes(o.audit?.assay)
      ? o.audit.assay : sourceStatus(source)], ['Оценка',assessment(o)],
    ['Место проведения',place], ['Дозировка',dose],
    [sourceKind(source)==='study'?'Фаза культуры при обработке':'Фаза культуры',crop], [weed ? 'Фаза сорняка' : heading==='Болезнь' ? 'Стадия болезни' : 'Стадия вредителя',target]
  ].map(([key,value])=>[key,present(value) || empty]);
}

export const valueOf = o => typeof o.value === 'number' ? o.value.toLocaleString('ru', {maximumFractionDigits: 6}) + ' %' : o.value;
export function sourceLink(s,esc) {
  if (!s) return '';
  return /^https?:\/\//i.test(s.url || '')
    ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title || 'Открыть источник')} ↗</a>`
    : esc(s.title || '');
}
function derivedNote(o){
  const text=o.conditions||'';
  if(/приближ[её]нный пересч[её]т/iu.test(text))return 'Приближённый пересчёт по данным источника';
  if(/расч[её]т 100 [×*]/iu.test(text))return 'Расчёт по данным источника';
  return '';
}
function describe(record,heading,esc) {
  const {o,source,crop}=record, a=o.audit||{};
  const facts=trialFacts(record,heading);
  const study=sourceKind(source)==='study';
  const line=parts=>parts.filter(Boolean).map(s=>esc(String(s))).join(' · ');
  const metric=o.metric!=='Оценка по шкале источника'?o.metric:'';
  const assessmentNote=valueOf(o)!==assessment(o)?valueOf(o):'';
  const details=[];
  const add=(name,value)=>{if(value)details.push([name,value]);};
  if(study){
    const product=a.product||o.treatment;
    const treatment=product&&!facts[3][1].includes(product)?product:'';
    add('Препарат или вариант опыта',treatment);
    add('Культура и сорт',[a.crop||crop||o.cropType||source.cropType,a.variety].filter(Boolean).join(' · '));
    add('Адъювант',a.adjuvant);
    add('Срок учёта',observationTime(o));
    if(source.series==='ndsu-hettinger'&&/\boz\/a\b/iu.test(facts[3][1]))
      add('Единицы источника','oz/A — унции на акр. Вид унции в таблице не уточнён.');
    add('Срок обработки',a.application);
    add('Способ обработки',a.method?.replace('50 галлонов США на акр','50 галлонов США на акр (≈ 467,7 л/га)'));
    add('Дата посева',a.planted);
    add('Почва',a.soil);
    add('Высота сорняка при обработке',metricHeight(a.height));
    add('На момент учёта',a.counted);
    add('Повторности',a.reps);
    add('Число обработок',a.passes);
    if(facts[2][1]===empty&&source.region&&!a.siteReview)add('Регион по источнику',source.region);
    add('Период по источнику',a.year||source.years);
  }
  const pair=([label,v],className='',extra='')=>`<div class="${className}"><dt>${esc(label)}</dt><dd${v===empty?' class="em-missing"':''}>${esc(String(v))}</dd>${extra}</div>`;
  const pending=study && facts[3][1]!==empty && !a.dose;
  const rateLabel=pending?'Дозировка · предстоит сверка с оригиналом':needsRateCheck(a)?'Дозировка · требует уточнения':a.conflict&&a.dose?'Дозировка · есть расхождения в данных опыта':facts[3][0];
  const metricRate=study?metricDose(facts[3][1],source):null;
  const equivalent=metricRate?'<dt class="em-si-label">В метрических единицах</dt><dd class="em-si">≈ '+esc(metricRate.text)+'</dd>':'';
  const converted=pair([rateLabel,facts[3][1]],'em-dose',equivalent);
  const keyFacts=[pair(facts[1],'em-score'),converted];
  const conditions=[pair(facts[0]),pair(facts[2]),
    ...details.slice(0,2).map(x=>pair(x)),pair([facts[4][0],metricHeight(facts[4][1])]),pair([facts[5][0],metricHeight(facts[5][1])]),...details.slice(2).map(x=>pair(x))];
  const note=study&&facts[3][1]===empty
    ?'Дозировка не подтверждена. Оценку нельзя привязать к конкретной норме применения.'+(a.conflict?' Есть расхождение в данных опыта. Оценка не влияет на итоговый цвет.':'')
    :needsRateCheck(a)?'Дозировка или единицы требуют уточнения.'+(a.conflict?' Есть расхождение в данных опыта. Оценка не влияет на итоговый цвет.':'')
    :a.conflict?'В данных опыта есть противоречие. Оценка показана для справки и не влияет на итоговый цвет.':'';
  const point=a.point==='ratio'?'Расчёт по исходным значениям опыта и контроля':a.point==='reported'?'Оценка из публикации':derivedNote(o);
  const mix=a.mixedFormulations?'Сводная оценка включает баковые смеси и готовый препарат в разные годы.':
    a.tankUnclear?(a.program?'Оценка программы на момент учёта.':'Оценка всего варианта опыта.')+' Внесение в одном баке не подтверждено.':
    a.program?'Оценка программы на момент учёта.':
    a.tankMix?'Оценка баковой смеси. Вклад отдельных препаратов не определён.':
    a.adjuvantComparison?'Сравнение вариантов с адъювантом и без него.':
    a.adjuvant?'Оценка относится к препарату с адъювантом.':
    study&&!a.note&&/\s\+\s/.test(o.treatment||'')?'Оценка всего варианта опыта. Вклад отдельных компонентов не определён.':'';
  const focused=study?line([o.conditions]):line([source.region!==facts[2][1]&&source.region, o.treatment,o.conditions]);
  const measurement=line([assessmentNote,metric,point]);
  const where=line([a.locator||source.locator,o.originalLabel?'Название в исходной записи · '+o.originalLabel:'']);
  return `<dl class="em-facts">${keyFacts.join('')}</dl>
    ${metricRate?.notes.length?'<p class="em-dose-warning">'+esc(metricRate.notes.join(' '))+'</p>':''}
    ${note?'<p class="em-dose-warning">'+note+'</p>':''}
    ${a.arithmetic?'<p class="em-dose-warning">'+esc(a.arithmetic)+'</p>':''}
    ${measurement?'<p class="em-measure">'+measurement+'</p>':''}
    ${mix||a.note?'<p class="em-trial-note">'+line([mix,a.note])+'</p>':''}
    <dl class="em-facts em-conditions">${conditions.join('')}</dl>
    ${focused?study?'<div class="em-trial-conditions"><b>Условия опыта и ограничения</b><p>'+focused+'</p></div>':'<details class="em-context"><summary>Условия и примечания источника</summary><p>'+focused+'</p></details>':''}
    <p class="em-citation">${study?'':line([crop&&bilingualName(crop),source.years])} ${sourceLink(source,esc)} ${sourceLink(o.additionalSource,esc)}</p>
    ${where?'<p class="em-citation">'+where+'</p>':''}`;
}

function summaryHTML(summary,total,esc){
  if(!summary)return '';
  const {members,kind,metric,min,max}=summary;
  if(kind==='single'&&total===1)return '';
  if(kind==='context'&&summary.primary.o.audit?.lowBaseline)return '<p class="em-aggregate">Значение в контроле слишком мало для устойчивого сравнения. Оценка приведена для справки.</p>';
  if(kind==='context'&&summary.primary.o.audit?.beforeAfter)return '<p class="em-aggregate">Показано изменение относительно исходного уровня на том же участке. В сводную оценку относительно контроля оно не входит.</p>';
  if(kind==='context'&&(summary.primary.o.audit?.discrepancy||summary.primary.o.audit?.conflict))return '<p class="em-aggregate">В исходных данных есть расхождение. Оценка приведена для справки.</p>';
  if(kind==='context'&&summary.primary.comparable===false)return '<p class="em-aggregate">Исходный показатель приведён для справки. Он не используется как процент эффективности.</p>';
  if(kind==='context')return '';
  if(kind==='mixed'||kind==='grade')return `<div class="em-aggregate"><b>${esc(summaryLabel(summary,''))}</b> · Записей в ячейке — ${total}. Проценты, интервалы и баллы разных шкал показаны раздельно.</div>`;
  if(kind!=='median')return '<p class="em-aggregate">Показан отдельный результат. Остальные оценки и условия приведены ниже.</p>';
  const sources=new Set(members.map(r=>r.source.url||r.o.source||r.source.title));
  const treatments=[...new Set(members.map(r=>r.o.treatment).filter(Boolean))];
  const studies=members.filter(r=>sourceKind(r.source)==='study');
  const verified=studies.filter(({o})=>o.audit?.dose&&!o.audit.partialRate&&!o.audit.rateReview&&!o.audit.conflict);
  const unsureUnit=verified.filter(({o,source})=>metricDose(o.audit.dose,source)?.ambiguous).length;
  return `<div class="em-aggregate">
    <b>${esc(summaryLabel(summary,''))}</b> · ${esc(metric)}
    <div>${min!==max?'Разброс '+percent(min).replace(' %','')+'–'+percent(max)+' · ':''}Учтено записей — ${members.length} из ${total} · Источников — ${sources.size}</div>
    ${treatments.length?'<div>В опытах · '+treatments.slice(0,3).map(esc).join(', ')+(treatments.length>3?' и др.':'')+'</div>':''}
    ${studies.length?'<div>Дозировка сверена с источником у '+verified.length+' из '+studies.length+' исследовательских оценок.</div>':''}
    ${unsureUnit?'<div>Вид унции (oz) не указан в источнике. Таких оценок — '+unsureUnit+'.</div>':''}
    <small>Сводка по составу. Дозы, сроки и условия могут различаться. Для конкретной нормы смотрите отдельные результаты ниже.</small>
  </div>`;
}

function resultBrief(r,heading,esc){
  if(sourceKind(r.source)!=='study')return esc(assessment(r.o));
  const rate=trialFacts(r,heading)[3][1];
  return [assessment(r.o),r.o.audit?.discrepancy||r.o.audit?.conflict?'Расхождение в данных':r.o.audit?.lowBaseline?'Малое значение в контроле':r.o.audit?.beforeAfter?'До и после на одном участке':'',
    rate===empty?'Доза не подтверждена':needsRateCheck(r.o.audit)?'Доза требует уточнения':!r.o.audit?.dose?'Доза не сверена':'',
    rate===empty?'':rate].filter(Boolean).map(esc).join(' · ');
}

export function resultHTML(primary,others,heading,esc,empty="Нет данных",summary) {
  const members=new Set(summary?.members||[]);
  const aggregate=summaryHTML(summary,others.length+Number(!!primary),esc);
  const ordered=members.size?[...others].sort((a,b)=>Number(members.has(b))-Number(members.has(a))):others;
  return `${aggregate}<div class="em-selected">${summary?.kind==='median'?'<h3>Один из учтённых результатов</h3>':''}${primary ? describe(primary,heading,esc) : esc(empty)}</div>
      ${others.length ? `<h3>Другие результаты (${others.length})</h3>${ordered.map(r =>
        `<details class="em-observation"><summary>${resultBrief(r,heading,esc)}${summary?.kind==='median'&&members.has(r)?' · Учтено':''}${r.o.metric?' · '+esc(r.o.metric):''}</summary>${describe(r,heading,esc)}</details>`).join('')}` : ''}`;
}
