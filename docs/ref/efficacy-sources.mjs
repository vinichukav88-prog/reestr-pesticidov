export const sourceOptions = [
  ['all', 'Все источники'],
  ['study', 'Исследования'],
  ['manufacturer', 'Производители'],
  ['official', 'Официальные материалы и экспертные сводки'],
  ['ontario', 'Справочник Онтарио'],
  ['lfl-bavaria', 'Баварский институт сельского хозяйства (LfL)'],
  ['ndsu-hettinger', 'Хеттингер · полевые опыты Северной Дакоты'],
  ['ksu-field', 'Канзас · полевые испытания гербицидов'],
  ['ksu-weed-guide', 'Канзас · справочник по сорнякам'],
  ['tennessee-guide', 'Теннесси · справочник по сорнякам'],
  ['ksu-ent', 'Канзас · испытания по вредителям'],
  ['illinois-trials', 'Иллинойс · испытания фунгицидов'],
  ['canada-pmrr', 'Канада · отчёты полевых испытаний PMRR'],
  ['mississippi-insects', 'Миссисипи · справочник по вредителям'],
  ['us-proso', 'США · полевые опыты по просу сорнополевому'],
  ['russian-field', 'Россия · полевые испытания'],
  ['belarus-npc', 'Беларусь · «Земледелие и селекция в Беларуси»'],
  ['kz-field', 'Казахстан · полевые испытания'],
  ['ua-field', 'Украина · полевые испытания'],
  ['ua-melnychuk-2021', 'Украина · опыты Ф. Мельничука на орошении'],
  ['cis-field', 'Беларусь, Молдова и Центральная Азия · другие испытания'],
  ['regional-lab', 'Лабораторные опыты · Россия и соседние страны'],
  ['regional-review', 'Обзоры исследований · Россия и соседние страны'],
  ['arvalis-fc', 'Франция · справочник ARVALIS по фунгицидам зерновых'],
  ['wsu-weeds', 'Вашингтон · полевые испытания гербицидов WSU'],
  ['sbreb-field', 'Сахарная свёкла · полевые опыты Миннесоты и Северной Дакоты'],
  ['brazil-field', 'Бразилия · сеть полевых испытаний фунгицидов'],
  ['uw-vegetable', 'Висконсин · испытания защиты овощных культур'],
  ['ir4-ehc', 'IR-4 · испытания защиты декоративных культур'],
  ['aarhus-dca', 'Орхусский университет · полевые опыты DCA'],
  ['esa-amt', 'Arthropod Management Tests · испытания средств защиты от вредителей'],
  ['sdsu-weed-trials', 'Южная Дакота · полевые испытания гербицидов'],
  ['iowa-insects', 'Айова · полевые испытания средств против вредителей'],
  ['psu-orchards', 'Пенсильвания · защита плодовых культур'],
  ['vt-orchards', 'Виргиния · справочник по защите плодовых культур'],
  ['se-orchard-guide', 'Юго-восток США · справочник по защите яблони'],
  ['midwest-fruit', 'Средний Запад США · справочник по защите плодовых и ягодных культур'],
  ['se-vegetable', 'Юго-восток США · справочник по защите овощных культур'],
  ['mw-vegetable', 'Средний Запад США · справочник по защите овощных культур'],
  ['wsu-potato', 'Вашингтон · справочник по защите картофеля WSU'],
  ['isip-field', 'Германия · материалы служб защиты растений ISIP'],
  ['far-nz', 'Новая Зеландия · полевые испытания FAR'],
  ['ahdb-field', 'Великобритания · полевые испытания AHDB'],
  ['uswbsi-field', 'США · опыты USWBSI по защите от фузариоза колоса'],
  ['slu-sweden', 'Швеция · многолетние полевые опыты SLU']
];

const studies = new Set(['doi', 'journal', 'trial_station', 'field_trials', 'conference',
  'research', 'dissertation', 'thesis', 'field', 'laboratory', 'bioassay', 'lab', 'controlled']);
const manufacturers = new Set(['manufacturer', 'label', 'product_label', 'vendor', 'product_report']);

export function sourceKind(source) {
  // Identify the government guide and its earlier editions, including the archived 75A PDF.
  const url = source?.url || '';
  if (/^https?:\/\/cropprotectionhub\.omafra\.gov\.on\.ca(?:\/|$)/i.test(url)
    || /^https?:\/\/(?:www\.)?publications\.gov\.on\.ca\/store\/20170501121\/Free_Download_Files\/(?:030000|300645|300243)\.pdf(?:[#?]|$)/i.test(url)
    || /\/OMAFRA-Guide-To-Weed-Control-Field-Crops-2019\.pdf(?:[#?]|$)/i.test(url)) return 'ontario';
  if (manufacturers.has(source?.type)) return 'manufacturer';
  if (studies.has(source?.type)) return 'study';
  return source ? 'official' : null;
}

export function matchesSource(source, filter) {
  if (filter === 'all' || sourceKind(source) === filter || source?.series === filter) return true;
  if (filter === 'ua-melnychuk-2021') return source?.url?.split('#')[0] === 'https://dspace.dsau.dp.ua/server/api/core/bitstreams/1ef5276d-33b8-40bd-bec4-5abf8413b01a/content';
  if (filter === 'wsu-potato') return source?.url?.startsWith('https://cpg.potatoes.wsu.edu/') || false;
  return filter === 'lfl-bavaria' && /^https?:\/\/(?:www\.)?lfl\.bayern\.de\//i.test(source?.url || '');
}

export function observationSource(observation, sources) {
  const external = observation.external;
  return sources[observation.source] || (external && {
    type: external.source_type,
    title: external.all_sources?.[0]?.[0] || 'Источник',
    url: external.source_reference,
    region: external.region, years: external.year, cropType: external.culture_evidence
  });
}
