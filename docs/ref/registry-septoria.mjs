import {registryText, substanceKey} from './registry-core.mjs?v=94e58412f30a73b7';
import {objects, objectBasis} from './registry-objects.mjs?v=94e58412f30a73b7';

const target = 'Септориоз';
const evidence = [];
const wheat = 'Пшеница';
const doi = id => 'https://doi.org/' + id;

// RU covers every Russian region equally. Publications are ranked by trial evidence, not by effect size.
// Each observation belongs to the tested host and set of actives (including microbial strains).
function source(title, url, region, years, geography, tier = 'doi') {
  return {title, url, region, years, geography, tier};
}
function add(study, host, actives, value, detail, supportsControl = true) {
  const ingredients = actives.split(' + ');
  evidence.push({...study, host, ingredients, keys: ingredients.map(substanceKey), value:
    typeof value === 'number' ? value.toLocaleString('ru-RU') + ' %' : value, detail, supportsControl});
}

const omsk = source('Омский АНЦ · таблица 1, варианты без подкормки', doi('10.12731/2658-6649-2024-16-5-1038'), 'Омская область', '2018–2021', 'RU');
add(omsk, wheat, 'Пираклостробин + Эпоксиконазол', 84.7, 'Омская 36, вторая культура после пара. Развитие септориоза при обработке Абакусом Ультра составило 0,9 %, в контроле 5,9 %. Среднее за четыре сезона.');
add(omsk, wheat, 'Пропиконазол + Тебуконазол', 55.9, 'Омская 36, вторая культура после пара. Вариант Титул Дуо без подкормки. Развитие болезни 2,6 %, в контроле 5,9 %.');
const station = source('Омский АНЦ · отчёт за 2023 год, таблица 10', 'https://anc55.ru/wp-content/uploads/2024/08/otchet-ssc-2023-o-nirt.pdf#page=27', 'Омская область', 'отчёт 2023 г., период усреднения в таблице не указан', 'RU', 'trial');
for (const [actives, value, variant] of [
  ['Эпоксиконазол',73.1,'Рекс С, 0,7 л/га'], ['Пираклостробин + Эпоксиконазол',71.2,'Абакус Ультра, 1,5 л/га'],
  ['Тебуконазол + Биксафен',71.8,'Зантара, 0,9 л/га'], ['Эпоксиконазол + Ципроконазол',67.3,'Ракурс, 0,35 л/га'],
  ['Флутриафол',57,'Импакт 500, 0,25 л/га'], ['Пропиконазол + Тебуконазол',65.4,'Колосаль Про, 0,35 л/га, 300 + 200 г/л'],
  ['Пропиконазол + Тебуконазол',53.2,'Титул Дуо, 0,3 л/га, 200 + 200 г/л']
]) add(station, wheat, actives, value, variant + '. Яровая пшеница после пара. Учёт через 20 дней. Развитие болезни в контроле 15,6 %.');

const novosibirsk = source('Торопова и соавт. · Агрохимия, таблицы 6–8', doi('10.1134/S0002188119050107'), 'Новосибирская область, Краснозёрский район', '2016', 'RU');
add(novosibirsk, wheat, 'Пропиконазол + Ципроконазол', 78, 'Баганская 95, Альто Супер, таблица 6. Указана биологическая эффективность по септориозу листьев.');
add(novosibirsk, wheat, 'Пираклостробин + Эпоксиконазол', 84, 'Баганская 95, Абакус, таблица 6. Производственный опыт при сильном развитии болезни.');
add({...novosibirsk, years:'2017'}, wheat, 'Азоксистробин + Ципроконазол', 65.2, 'Таблица 7, среднее авторов для Амистар Экстра по пяти посевам. Значения от 49,2 до 78,1 %. Авторы связали меньший эффект на Новосибирской 31 с запоздалой обработкой. В отдельном опыте на Омской 36 получили 86 % после пара и 89 % после пшеницы (таблица 8).');
const rsc = source('Челябинский Россельхозцентр · обзор за 2022 г., раздел о септориозе', 'https://rosselhoscenter.ru/upload/iblock/d43/xlmkfhoegswdg5wb5p0nmx59i6t3ah3h/obzor22_23.pdf', 'Челябинская область', '2022', 'RU', 'trial');
add(rsc, wheat, 'Пропиконазол + Тебуконазол', 85, 'Комиссар на яровой пшенице, 0,3 л/га. Оперативная оценка регионального филиала.');
add(rsc, wheat, 'Пропиконазол + Ципроконазол', 'Высокая', 'Альпари на яровой пшенице, 0,45 л/га. Филиал приводит диапазон 84–92 %, среднее не опубликовано.');
add(rsc, 'Ячмень', 'Пропиконазол + Ципроконазол', 80, 'Фильтерр на ячмене, 0,4 л/га. Вид возбудителя в обзоре не уточнён.');

const voronezh = source('Голубцов и соавт. · таблица 1', doi('10.53914/issn2071-2243_2022_3_79-86'), 'Воронежская область', '2016', 'RU');
for (const [actives, year, day28, day14] of [
  ['Тебуконазол',2016,74,42], ['Протиоконазол + Тебуконазол',2016,85,67],
  ['Протиоконазол + Тебуконазол',2018,79,92], ['Протиоконазол + Тебуконазол + Спироксамин',2018,55,91],
  ['Спироксамин + Протиоконазол',2020,86,90], ['Пропиконазол + Тебуконазол',2020,68,79]
]) add({...voronezh, years:String(year)}, wheat, actives, day28, 'Озимая пшеница Алая заря. На 28-й день получено ' + day28 + ' %, на 14-й — ' + day14 + ' %. В засушливом 2019 году развитие болезни было недостаточным для оценки.');

const south = source('Астарханова и соавт. · опыт с Таксисом', doi('10.12731/2658-6649-2025-17-5-1154'), 'Дагестан', '2022–2023', 'RU');
add(south, wheat, 'Азоксистробин + Эпоксиконазол', 'Высокая', 'Яровая пшеница Прохоровка. По учётам септориоза листьев 82,9–90,8 %. Состав испытанной смеси 240 + 160 г/л, две обработки.');
const krasnodar = source('Полевые опыты ФНЦ биологической защиты растений', doi('10.12737/2073-0462-2021-5-10'), 'Краснодарский край', '2019–2020', 'RU');
for (const [actives, value, variant] of [
  ['Bacillus subtilis BКМ В-2604D + Bacillus subtilis BКМ В-2605D',47.1,'Витаплан, СП'],
  ['Bacillus subtilis, штамм 26 Д',50,'Фитоспорин-М, СП'],
  ['Pseudomonas aureofaciens, штамм BS 1393',50,'Псевдобактерин-2, Ж'],
  ['Азоксистробин + Ципроконазол',91.4,'Амистар Экстра, СК']
]) add(krasnodar, wheat, actives, value, variant + '. Два сезона, озимая пшеница Гром, септориоз листьев. В фазу цветения развитие болезни в контроле составляло в среднем 3,5 %.');

const stavropol = source('Вестник АПК Верхневолжья · таблица 2', doi('10.35694/YARCX.2024.68.4.002'), 'Ставропольский край', '2023–2024', 'RU');
for (const [actives, value, variant] of [
  ['Пропиконазол + Азоксистробин',63,'Балий'], ['Эпоксиконазол + Крезоксим-метил + Дифеноконазол',60.9,'Терапевт ПРО'],
  ['Pseudomonas aureofaciens, штамм BS 1393',62.5,'Псевдобактерин-2']
]) add(stavropol, wheat, actives, value, variant + '. Снижение степени развития септориоза на флаговом листе озимой пшеницы. Развитие в контроле 18,4 %.');

const europe = source('Jørgensen и соавт. · таблицы 4 и 5', doi('10.3389/fpls.2022.1060428'), 'Семь стран Европы', '2019–2021', 'INT');
for (const [active, mean, continental, islands] of [
  ['Флуксапироксад',73.3,83.7,45.7], ['Биксафен',55.4,62.6,36.4], ['Бензовиндифлупир',53.7,62,31.8],
  ['Флуопирам',30.3,32.2,25.4], ['Протиоконазол',45.7,49.1,36.5], ['Мефентрифлуконазол',77.8,80.6,70.4]
]) add({...europe, years:active==='Флуопирам'?'2019–2020':europe.years}, wheat, active, mean,
  'Таблица 4. Zymoseptoria tritici на подфлаговом листе. Континентальные площадки — ' + continental.toLocaleString('ru') +
  ' %, Ирландия и Великобритания — ' + islands.toLocaleString('ru') + ' %. Авторы отмечают региональные различия чувствительности возбудителя.');
for (const [actives, value, variant] of [
  ['Флуксапироксад + Мефентрифлуконазол',88.2,'Revystar XL'], ['Флуксапироксад + Мефентрифлуконазол',85.7,'Revytrex'],
  ['Бензовиндифлупир + Протиоконазол',78.7,'Elatus ERA'], ['Биксафен + Флуопирам + Протиоконазол',84.1,'Ascra Xpro'],
  ['Биксафен + Флуопирам',79,'Silvron Xpro'], ['Фенпикоксамид',83.7,'Questar']
]) add({...europe, years:'2021'}, wheat, actives, value, variant + '. Септориоз подфлагового листа, среднее по сети опытов, таблица 5. Составы и соотношения веществ приведены в таблице 2.');

const us = source('NCERA-184 · оценки полевых испытаний, Septoria leaf blotch', 'https://www.montana.edu/extension/plantpath/resources/NCERA184Wheatfungicidetable2019.html', 'США', 'сводка 2019 г., сезоны по вариантам не указаны', 'INT', 'trial');
for (const actives of ['Пропиконазол','Протиоконазол','Пикоксистробин','Пираклостробин','Тебуконазол + Трифлоксистробин',
  'Пикоксистробин + Ципроконазол','Протиоконазол + Трифлоксистробин','Флуксапироксад + Пираклостробин','Пропиконазол + Азоксистробин'])
  add(us, wheat, actives, 'Высокая', 'Оценка VG (очень хорошая) в графе септориоза листьев. Для стробилуринов источник отмечает снижение действия при устойчивости возбудителя.');
const uk = source('AHDB · таблица активности на пшенице, Septoria tritici', 'https://ahdb.org.uk/knowledge-library/foliar-fungicide-activity-and-seed-treatment-options-for-wheat', 'Великобритания', 'сводная оценка, годы отдельных испытаний не указаны', 'INT', 'trial');
for (const [actives, score] of [['Азоксистробин',1],['Трифлоксистробин',1],['Пираклостробин',1],['Прохлораз',1],['Метконазол',2],['Фолпет',2],['Сера',2],['Изофлуципрам',4],['Пидифлуметофен',5],['Биксафен + Протиоконазол',3],['Флуксапироксад + Метконазол',3],['Флуопирам + Изофлуципрам + Протиоконазол',5],['Изофлуципрам + Протиоконазол',4],['Флуоксастробин + Протиоконазол',2]])
  add(uk, wheat, actives, score>=4?'Высокая':score===3?'Средняя':'Низкая', 'Оценка AHDB ' + score + ' из 5. Шкала приложения объединяет баллы 1–2, 3 и 4–5. В сводке есть оценки с ограниченной базой испытаний.');

const ohio = source('Cruz и соавт. · Plant Disease', doi('10.1094/PDIS-94-7-0820'), 'США, Огайо', '2006–2008', 'INT');
for (const active of ['Флутриафол','Тебуконазол'])
  add(ohio, 'Соя', active, 'Эффект не выявлен', 'На двух площадках обработка в фазу R3 или R5 не дала статистически значимого снижения Septoria glycines. Вывод ограничен этими опытами.', false);
for (const active of ['Азоксистробин','Пираклостробин'])
  add(ohio, 'Соя', active, 'Снижение подтверждено', 'В фазу R3 конечная поражённость была значимо ниже контроля. Величина эффекта в резюме не приведена, прибавка урожая наблюдалась лишь в части опытов.');
const sunflower = source('Лысов и соавт. · Агрохимия, таблица 3', doi('10.31857/S0002188124120052'), 'Белгородская область', '2021', 'RU');
add(sunflower, 'Подсолнечник', 'Протиоконазол + Флуопирам', 20.2, 'Химическая система, Пропульс, без осеннего биофунгицида. Снижение развития по данным таблицы 3 за 2021 г. рассчитано как 100 × (1 − 8,7 / 10,9). Показатель конкретной системы защиты.');
add(sunflower, 'Подсолнечник', 'Bacillus subtilis, штамм В-10 ВИЗР', 16.5, 'Биологизированная система, Алирин-Б, без осеннего биофунгицида. Расчёт по таблице 3 за 2021 г. составляет 100 × (1 − 9,1 / 10,9).');
const currant = source('Новосибирский ГАУ · опыт СХА «Сады Сибири», с. 47–48', 'https://vetom.ru/images/content_images/17-nauka/39-monografii/NGAU2016.pdf', 'Западная Сибирь', '2008–2010', 'RU', 'trial');
add(currant, 'Смородина', 'Пенконазол', 85, 'Чёрная смородина Галинка, химический эталон Топаз. Среднее за три сезона.');

for (const [host, value, doc] of [
  ['Соя','≈84 %','broshyura-rekomendatsii-po-primeneniyu-preparatov-basf-dlya-zashchity-soi'],
  ['Подсолнечник','82 %','rekomendatsii-po-primeneniyu-preparatov-basf-dlya-zashchity-podsolnechnika']
]) add(source('BASF · диаграмма опытов Пиктор Актив', 'https://www.agro.basf.ru/documents/'+doc+'/', 'Регион в сводной оценке не установлен', 'годы не установлены', 'unknown', 'vendor'), host, 'Пираклостробин + Боскалид', value, 'Оценка производителя, смесь 250 + 150 г/л. Отдельные первичные протоколы к сводной оценке не приложены.');

const saratov = source('Силаев и соавт. · Аграрный научный журнал, таблица 2', doi('10.28983/asj.y2024i10pp82-87'), 'Саратовская область', '2022–2023', 'RU');
for (const [actives, year1, year2] of [
  ['Пропиконазол + Ципроконазол',68,55], ['Тебуконазол',65,58], ['Пропиконазол + Тебуконазол',50,48]
]) add(saratov,'Рожь',actives,(year1+year2)/2,
  'Саратовская 6. Среднее двух сезонных оценок на 10-е сутки. В 2022 г. — '+year1+' %, в 2023 г. — '+year2+' %. На 20-е сутки эффект снизился.');
const triticale = source('РУДН · испытания на озимой тритикале, таблицы 14 и 15', 'https://www.rudn.ru/storage/media/science_dissertation/d816c7f7-ecb7-4688-b243-0f8bab18a420/QH31C0p8A4dT4Smg63cTOF4qAJrMVRvC4xTuMb8a.pdf', 'Центральное Нечерноземье России', '2022–2023', 'RU','trial');
add(triticale,'Тритикале','Карбендазим + Флутриафол',90,'Импакт Эксклюзив. Среднее 92 % (2022) и 88 % (2023) в опыте на озимой тритикале.');
add(triticale,'Тритикале','Азоксистробин + Флутриафол',97,'Консул, две обработки. Среднее 98 % (2022) и 96 % (2023).');
add({...triticale,years:'2022'},'Тритикале','Пропиконазол + Ципроконазол',94,'Альто Супер, таблица 14. Снижение септориоза озимой тритикале.');
const belarus = source('Крупенько и Одинцова · Вестник защиты растений, таблица 3', doi('10.31993/2308-6459-2020-103-4-13741'), 'Беларусь', '2012–2014', 'INT');
add(belarus,wheat,'Карбендазим',35,'Понезим, 500 г/л. Среднее снижение поражения за сезон по четырём учётам. Значения от 16,4 до 47,4 %.');
const seedStudy = source('Ставропольский ГАУ · таблицы 16–17, рисунок 3','https://old.stgau.ru/science/dis/avtoreferat/ystimova_2023/1.pdf','Ставропольский край','2018–2020','RU','trial');
for (const [actives, development] of [
  ['Тиаметоксам + Дифеноконазол + Мефеноксам',34.3],['Тиаметоксам + Дифеноконазол + Флудиоксонил',17.5],
  ['Тиаметоксам + Тебуконазол + Флудиоксонил',9.3],['Протиоконазол + Тебуконазол + Клотианидин + Флуоксастробин',4.7]
]) add({...seedStudy,method:'Обработка семян'},wheat,actives,Math.round(1000*(1-development/51.8))/10,
  'Обработка семян, оценка в весеннее кущение. Снижение степени развития рассчитано по средним из таблицы как 100 × (1 − '+development.toLocaleString('ru')+' / 51,8).');

const targetObject = objects.get(target);
const centralBlackEarth = source('Полевой опыт в Центральном Черноземье · таблица 5',
  'https://www.earthpapers.net/agroekologicheskoe-obosnovanie-razlichnyh-sposobov-primeneniya-regulyatorov-rosta-rasteniy-na-posevah-ozimoy-pshenitsy-v-',
  'Центральное Черноземье России','2002–2004','RU','trial');
add(centralBlackEarth,wheat,'Ципроконазол',60.9,'Озимая пшеница, химический стандарт Альто-400. Авторы отдельно приводят биологическую эффективность против септориоза.');
add(source('AHDB · полевые опыты 2015–2018','https://ahdb.org.uk/fungicide-performance-in-wheat-barley-and-oilseed-rape-2015-18','Великобритания','2015–2018','INT','trial'),
  wheat,'Хлороталонил','Высокая','В профилактическом варианте Bravo обеспечивал хорошую защиту пшеницы от Z. tritici на нескольких площадках. Оценка качественная.');
add({...source('BCPC · полевые данные производителя по обработке семян',
  'https://www.bcpc.org/wp-content/uploads/2022/04/Seed-Treatment-Progress-and-Prospects-Cereal-seed-treatments.pdf',
  'США','материалы 1994 г., сезоны для этого объекта не выделены','INT','vendor'),method:'Обработка семян'},
  wheat,'Дифеноконазол','Высокая','Таблица 1. Авторы указывают высокую активность против поражения всходов, вызванного семенной инфекцией Parastagonospora nodorum. Вывод касается протравливания.');
add({...source('Данные университета штата Северная Каролина · защита от семенной инфекции',
  'https://content.ces.ncsu.edu/pdf/disease-control/2024-02-14/11_e_Chapter_10.pdf','США, Северная Каролина','сводка 2024 г., годы опытов не указаны','INT','trial'),method:'Обработка семян'},
  wheat,'Дифеноконазол + Мефеноксам','Средняя','Университет указывает умеренный контроль семенной инфекции P. nodorum при протравливании смесью.');
const copper = source('Материалы регистрационных испытаний Бордоской жидкости, ВСК',
  'https://ovos.ecom.su/bitstream/handle/123456789/638/Бордоская%20Жидкость%2C%20ВСК.pdf?sequence=1',
  'Тамбовская область','2010','RU','trial');
add(copper,'Смородина','Меди сульфат трехосновный',77.2,'Ранневесенняя обработка, вариант 3 %. Третий учёт. При 2,5 % получили 72,7 %.');
add({...copper,region:'Московская область'},'Смородина','Меди сульфат трехосновный','Высокая','Диапазон при ранневесенней обработке 93,4–97,8 %. Источник отмечает неблагоприятные для развития болезни условия.');
add({...copper,region:'Волгоградская область'},'Смородина','Меди сульфат трехосновный','Средняя','При ранневесенней обработке в источнике приведён диапазон 69,7–71,2 %. В августе растения пострадали от засухи.');
add(copper,'Смородина','Меди сульфат + Кальция гидроксид',72.7,'Эталонная бордоская смесь, третий учёт, ранневесеннее опрыскивание.');
add({...copper,region:'Московская и Волгоградская области',years:'серия испытаний 2009–2010 гг.'},'Крыжовник','Меди сульфат + Кальция гидроксид',61.1,
  'Среднее двух региональных оценок эталона после трёх обработок. Московская область — 57,1 % по баллам (1 − 0,75 / 1,75), Волгоградская — 65 % (1 − 0,35 / 1). Каждый опыт имеет одинаковый вес.');
const productCache = new WeakMap();
const aliases = new Map();
for (const study of evidence) {
  for (const key of study.keys) {
    // Genitive ending only for known triazoles and strobilurins, never for salts or strains.
    if (/(?:зол|стробин)$/.test(key)) aliases.set(key+'а',key);
  }
}
function profile(p) {
  if (productCache.has(p)) return productCache.get(p);
  const keys = new Set(p.substances.map(substanceKey).map(k=>aliases.get(k)||k));
  const candidates = p.groups?.some(g => registryText(g).includes('фунгицид'))
    ? evidence.filter(e => e.keys.every(k => keys.has(k))) : [];
  const registeredHosts = new Set(), methodsByHost=new Map();
  for (const r of p.rules || []) {
    if (!objectBasis(r, targetObject) || !registryText(r.group_name).includes('фунгицид')) continue;
    const method=registryText(r.method).replace(/\s+/g,'');
    for (const host of r.cultures || []) {
      const key=registryText(host);
      registeredHosts.add(key);
      if (!methodsByHost.has(key)) methodsByHost.set(key,new Set());
      if (/протравлив|обработк[аи]семян/.test(method)) methodsByHost.get(key).add('Обработка семян');
      if (/опрыскиван/.test(method)) methodsByHost.get(key).add('по листу');
    }
  }
  const entry = {candidates, registeredHosts, methodsByHost, keys};
  productCache.set(p, entry);
  return entry;
}

function lastTrialYear(row) {
  return /^\d{4}(?:–\d{4})?$/.test(row.years) ? Number(row.years.slice(-4)) : 0;
}
// Regional names play no role. A verified mixture comes before its components.
// Use a comparable measurement, then the Russian evidence base, then recency.
// Never mix trials across crops or average individual components to predict a mixture.
function compareEvidence(a,b) {
  return b.keys.length-a.keys.length ||
    Number(a.tier==='vendor')-Number(b.tier==='vendor') ||
    Number(b.geography==='RU')-Number(a.geography==='RU') ||
    Number(b.tier==='doi')-Number(a.tier==='doi') ||
    lastTrialYear(b)-lastTrialYear(a) || a.title.localeCompare(b.title,'ru') ||
    a.ingredients.join().localeCompare(b.ingredients.join(),'ru');
}
export function septoriaEvidence(p, cultures, researchOnly = false) {
  const {candidates, registeredHosts, methodsByHost, keys} = profile(p);
  let hosts = cultures?.size ? cultures : registeredHosts;
  if (!researchOnly && cultures?.size && registeredHosts.size) {
    const intersection=new Set([...cultures].filter(host=>registeredHosts.has(host)));
    if(intersection.size)hosts=intersection;
  }
  const matches = candidates.filter(e => {
    const host=registryText(e.host), methods=methodsByHost.get(host);
    return (!hosts.size || hosts.has(host)) && (researchOnly || !methods?.size || methods.has(e.method||'по листу'));
  });
  matches.sort(compareEvidence);
  const primary = researchOnly ? matches.find(e => e.tier==='doi' && e.supportsControl) : matches[0];
  if (!primary) return [];
  const partial = primary.keys.length < keys.size;
  const metric = primary.host + ' · ' + (primary.method || 'по листу') + ' · ' + (partial ? 'по части состава' : keys.size>1 ? 'опыт по смеси' : 'опыт по ДВ');
  return [{...primary,target,metric,detail:primary.region+', '+primary.years+'. '+primary.detail,
    sources:[[primary.title,primary.url]], observations:matches, partial}];
}
