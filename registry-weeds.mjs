// Names and filter categories follow the farm's working weed list.
const catalogue = [
  ['Двудольные','Однолетние',`Марь белая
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
Сурепка обыкновенная
Пастушья сумка обыкновенная
Крестовник обыкновенный
Ромашка непахучая
Дрёма белая`],
  ['Злаковые','Однолетние',`Ежовник обыкновенный|Куриное просо|Просо куриное
Щетинник зелёный
Щетинник сизый
Овсюг обыкновенный
Метлица полевая
Просо сорнополевое|Сорное просо
Мятлик однолетний`],
  ['Злаковые','Многолетние',`Пырей ползучий
Кострец безостый
Свинорой пальчатый
Овсяница луговая`],
  ['Споровые','Многолетние','Хвощ полевой']
];
const norm=s=>s.toLowerCase().replace(/ё/g,'е');
export const weeds=catalogue.flatMap(([type,cycle,list])=>list.split('\n').map(line=>{
  const names=line.split('|'), label=names[0];
  const patterns=names.map(name=>norm(name).split(' ').map(word=>{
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
const groupPattern=/(?:(некоторые\s+)?((?:однолетние|многолетние|зимующие)(?:\s+и\s+(?:некоторые\s+)?(?:однолетние|многолетние|зимующие))*)\s+)?(некоторые\s+)?((?:двудольные|злаковые|споровые)(?:\s+и\s+(?:некоторые\s+)?(?:двудольные|злаковые|споровые))*)/g;
function groupMatch(text,weed){
  for(const m of text.matchAll(groupPattern)){
    if(!m[4].includes(types[weed.type]))continue;
    if(m[2]&&!m[2].includes(cycles[weed.cycle]))continue;
    return m[0].includes('некоторые')?'По группе «некоторые» · вид требует сверки':'По группе в регламенте';
  }
  return '';
}
export function weedBasis(rule,key){
  const weed=byKey.get(key);
  if(!weed)return '';
  const text=norm(rule.target||'').replace(/(одно|много)[-\s]+летние/g,'$1летние').replace(/дву[-\s]+дольные/g,'двудольные').replace(/злако[-\s]+вые/g,'злаковые');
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
