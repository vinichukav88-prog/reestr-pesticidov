export const FORMULATION_GROUPS = [
  ['1. Кондиционеры воды', ['Кондиционер воды']],
  ['2. Водорастворимые пакеты и капсулы', ['ВРПак', 'ВРКап']],
  ['3. Сухие формы', ['ВРП', 'СП', 'ВДГ', 'ВГ', 'СТП', 'СТС']],
  ['4. Суспензии и пасты', ['ВСК', 'КС', 'СК', 'МКС', 'ТС', 'ТПС']],
  ['5. Эмульсии, дисперсии и коллоидные растворы', ['МЭ', 'КЭ', 'СЭ', 'МКЭ', 'МД', 'ЭМВ', 'ВЭ', 'ККР']],
  ['6. Водорастворимые формы', ['ВРК', 'ВР']],
  ['7. ПАВ и адъюванты', ['ПАВ']],
  ['Другие формы из реестра', ['ВК','ВГР','ВРГ','В','КНЭ']],
];
export const FORMULATIONS = FORMULATION_GROUPS.flatMap(([, forms]) => forms);

const suffix = new RegExp('(?:,\\s*|\\s+)('+FORMULATIONS.join('|')+')$', 'iu');
const packNumber = new Intl.NumberFormat('ru-RU',{maximumFractionDigits:12});
export function productNameParts(product){
  const raw=product.name.trim(), match=raw.match(suffix);
  return {name:match?raw.slice(0,match.index).trim():raw,
    formulation:product.formulation||FORMULATIONS.find(form=>form.toLowerCase()===match?.[1].toLowerCase())};
}
export function productLabel(product){
  const {name,formulation}=productNameParts(product);
  return [name,formulation,product.pack!=null&&product.unit?packNumber.format(product.pack)+' '+product.unit:null].filter(Boolean).join(', ');
}
