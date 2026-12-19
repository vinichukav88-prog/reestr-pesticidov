// Names and filter categories follow the farm's working weed list.
const catalogue = [
  ['Двудольные','Однолетние',`Марь белая
Паслён чёрный|Solanum nigrum
Редька дикая|Raphanus raphanistrum
Дурман обыкновенный|Datura stramonium
Щирица запрокинутая
Дескурайния Софии
Горчица полевая
Гулявник Лезеля
Канатник Теофраста
Звездчатка средняя|Мокрица
Горец вьюнковый
Горец развесистый
Горец почечуйный
Дурнишник зобовидный
Подмаренник цепкий
Липучка обыкновенная
Курай
Пикульник обыкновенный|Жабрей
Василёк синий
Фиалка полевая
Дымянка аптечная
Куколь обыкновенный
Гибискус тройчатый
Циклахена дурнишниковая
Амброзия полыннолистная
Заразиха подсолнечника`],
  ['Двудольные','Многолетние',`Осот полевой|Осот жёлтый
Бодяк полевой|Осот розовый
Вьюнок полевой|Берёзка
Латук татарский|Молокан
Молочай лозный
Полынь горькая
Одуванчик лекарственный
Лютик ползучий
Клевер ползучий
Щавель обыкновенный`],
  ['Двудольные','Зимующие',`Ярутка полевая
Мелколепестник канадский|Erigeron canadensis|Conyza canadensis
Сурепка обыкновенная
Пастушья сумка обыкновенная
Крестовник обыкновенный
Ромашка непахучая
Дрёма белая`],
  ['Злаковые','Однолетние',`Ежовник обыкновенный|Куриное просо|Просо куриное
Росичка кроваво-красная|Digitaria sanguinalis
Щетинник зелёный
Щетинник сизый
Овсюг обыкновенный
Метлица полевая
Просо сорнополевое|Сорное просо
Мятлик однолетний`],
  ['Злаковые','Многолетние',`Пырей ползучий
Гумай|Сорго алеппское|Sorghum halepense
Кострец безостый
Свинорой пальчатый
Овсяница луговая`],
  ['Споровые','Многолетние','Хвощ полевой']
];
const norm=s=>s.toLowerCase().replace(/ё/g,'е');
export const weeds=catalogue.flatMap(([type,cycle,list])=>list.split('\n').map(line=>{
  const names=line.split('|'), label=names[0];
  const patterns=names.map(name=>norm(name).split(' ').map(word=>{
    if(word==='пырей')return 'пыр(?:ей|е[яюем])';
    if(word==='осот')return 'осот[а-я]{0,3}';
    const stem=word.replace(/(?:ый|ой|ая|ое|ий|яя|ые|а|я|ь|й)$/,'');
    return stem+'[а-я]{0,4}';
  }).join('\\s+'));
  return {key:label==='Осот полевой'?'sow':label,label:names.join(' / '),type,cycle,
    namePattern:new RegExp('(?<![а-я])(?:'+patterns.join('|')+')(?![а-я])','u')};
}));
const byKey=new Map(weeds.map(w=>[w.key,w]));
const types={'Двудольные':'двудольные','Злаковые':'злаковые','Споровые':'споровые'};
const cycles={'Однолетние':'однолетние','Многолетние':'многолетние','Зимующие':'зимующие'};
// Keep coordinated qualifiers in the same phrase. A new cycle after a type starts a new group.
const cycleWord='(?:однолетние|двулетние|двухлетние|многолетние|зимующие)';
const typeWord='(?:двудольные|злаковые|споровые)';
const joint='(?:\\s*,\\s*(?:и\\s+)?|\\s+и\\s+|\\s+или\\s+)';
const groupPattern=new RegExp('(?:(некоторые\\s+)?('+cycleWord+'(?:'+joint+'(?:некоторые\\s+)?'+cycleWord+')*)\\s+)?(некоторые\\s+)?('+typeWord+'(?:'+joint+'(?:некоторые\\s+)?'+typeWord+')*)','g');
const brokenWords=[...Object.values(cycles),...Object.values(types),'двулетние','двухлетние','некоторые'].map(word=>[new RegExp([...word].join('[\\s‐‑–-]*'),'g'),word]);
function groupMatch(text,weed){
  for(const m of text.matchAll(groupPattern)){
    if(!m[4].includes(types[weed.type]))continue;
    const annualFleabane = weed.key==='Мелколепестник канадский' && m[2]?.includes('однолетние');
    if(m[2]&&!m[2].includes(cycles[weed.cycle])&&!annualFleabane)continue;
    // A bare adjective in «злаковые мухи» describes an insect, not a group of weeds.
    if(!m[2]&&!/^(?:\s*(?:сорн|сорняк|растени|нежелательн)|\s*(?:[,.;)]|$))/.test(text.slice(m.index+m[0].length)))continue;
    if(!m[2]&&new RegExp(cycleWord).test(text.slice(0,m.index).split(/[.;]/).at(-1)))continue;
    // «Однолетние и некоторые многолетние» only qualifies the second cycle.
    // The same holds for «злаковые и некоторые двудольные».
    const limited=(clause,term)=>clause?.includes('некоторые')&&clause.indexOf(term)>clause.indexOf('некоторые');
    const partial=m[1]||m[3]||limited(m[2],annualFleabane?'однолетние':cycles[weed.cycle])||limited(m[4],types[weed.type]);
    return partial?'По группе «некоторые» · вид требует сверки':'По группе в регламенте';
  }
  return '';
}
import {regulationTargets} from './regulation-targets.mjs?v=423a34167a2df07f';
const prepared=new WeakMap();
function weedText(rule){
  if(prepared.has(rule))return prepared.get(rule);
  let text=norm(rule.parsedTarget??regulationTargets(rule).join(', '));
  for(const [pattern,word] of brokenWords)text=text.replace(pattern,word);
  text=text.replace(/(некоторые|летние|зимующие)(?=летние|многолетние|однолетние|злаковые|двудольные|споровые)/g,'$1 ')
    .replace(/(двудольные|злаковые)(?=сорные|сорняки)/g,'$1 ');
  prepared.set(rule,text);
  return text;
}
export function weedBasis(rule,key){
  const weed=byKey.get(key);
  if(!weed)return '';
  let text=weedText(rule);
  if(!text)return '';
  text=text.replace(/(однолетние|многолетние),\s+(?=двудольные|злаковые)/gu,'$1 ');
  text=text.replace(/(дольные|злаковые|летние|зимующие)\s*и\s*(?=злаковые|двудольные|споровые|двухлетние|двулетние|многолетние|однолетние|некоторые)/g,'$1 и ');
  const [positive,negative='']=text.split(/(?:за\s+исключени\s*ем|кроме|исключая)/,2);
  const genus=norm(weed.label.split(' ')[0]).replace(/[йьяа]$/,'');
  if(weed.namePattern.test(negative)||negative.includes(genus)||groupMatch(negative,weed))return '';
  if(key==='Заразиха подсолнечника'){
    if(!rule.cultures?.includes('Подсолнечник'))return '';
    return /заразих/.test(positive)?'Растение-паразит указано в регламенте':'';
  }
  if(weed.namePattern.test(positive))return 'Вид указан в регламенте';
  if(rule.group_name!=='Гербицид')return '';
  // Resolve an explicitly listed genus before expanding the broader group.
  if(key==='sow' && /(?:^|[\s,(])осот(?:а|ы|ов)?(?=\s*(?:[,.)]|$|и\s|\())/.test(positive))return 'По группе в регламенте';
  const scope=positive.replace(/\([^()]*\)/g,' ').replace(/\s+/g,' ');
  return groupMatch(scope,weed);
}
