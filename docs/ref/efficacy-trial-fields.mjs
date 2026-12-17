// Fields supplied by an edition-specific check take precedence. A quantity
// in an unchecked context is used only when its basis can be read there.
// A registered use, a formulation strength, or spray volume is not a trial rate.
const format=s=>s.trim().replace(/\s+/g,' ');
const rates=/(?:^|[\s,(])\d+(?:[.,]\d+)?(?:\s*[–—-]\s*\d+(?:[.,]\d+)?)?\s*(?:[км]?г|м?л|kg|g|ml|l|fl\.?\s*oz|oz|lb|pt|qt|gal)\s*(?:д\.\s*в\.?\s*|ai\s*)?\/\s*(?:га|т|ha|ac|100\s*kg|acre|A|акр)(?![\p{L}/])/giu;
const unrelated=/урожай|раствор|рабоч(?:ей|ую) жидкост|объ[её]м воды|расход воды|масса (?:зерна|склероци)|фон удобрений|биомасс|сбор|внес[её]нный азот|контрол[ьея]\s+\d|эталон\s+\d|высев|исходная масса/iu;
export function trialDose(o,source,existing) {
  if(o.audit?.dose)return o.audit.dose;
  if(o.audit?.rateReview)return '';
  const t=o.conditions||'', drug=o.treatment||'';
  // Some legacy observations summarize several distinct treatments. Never
  // take the first treatment's rate as a universal dose for such a summary.
  if(t.includes('→')&&t.includes('%')){
    const grouped=[...t.matchAll(/(\d+(?:[.,]\d+)?)\s*г д\.в\.\/га\s*→\s*[\d., /]+\s*%/gu)];
    if(grouped.length>1)return 'Разные варианты · '+grouped.map(m=>m[1]).join(', ')+' г д.в./га';
  }
  if(o.dose&&!unrelated.test(o.dose))return o.dose;
  if(source.series==='sdsu-weed-trials')return '';
  if(source.series==='ksu-field'){
    const scheme=t.match(/(?:^| · )([^·]+?) · единицы таблицы: на акр/iu)?.[1];
    if(scheme&&/\d\s*(?:oz|qt|pt|gal|lb|fl oz)/iu.test(scheme))return 'На акр · '+format(scheme);
  }
  if(source.series==='us-proso'&&/Дозы в фунтах д\.в\.\/акр\./u.test(t)&&/\d/u.test(drug))return 'Фунты д.в./акр · '+drug;
  if(source.series==='ahdb-field')return t.match(/Доза (\d+(?:[.,]\d+)?% от полной нормы в опыте)/u)?.[1]||'';
  if(source.series==='ndsu-hettinger'||source.series==='wsu-weeds'){
    const parts=t.split(' · ').filter(s=>/\d\s*(?:fl\.?\s*oz|oz|lb|pt|qt|gal|g|ml)\/(?:acre|A|100 gal)(?![a-z])|\d\s*%\s*v\/v/iu.test(s));
    if(parts.length&&!parts.some(x=>unrelated.test(x)))return parts.map(format).join(' · ');
  }
  if(source.series==='aarhus-dca'){
    const m=t.match(/Норма в протоколе: (.+?)\. ·/u);
    return m?.[1]&&m[1].match(rates)?m[1]:'';
  }
  // An original column stating only "4 oz" does not establish per acre,
  // per 100 gal, or per plant. The verbatim note remains in the card.
  if(source.series==='ir4-ehc')return '';
  if(existing && !/^\d{3,}\s*(?:л\/га|l\/ha)/iu.test(existing) && /\d/u.test(existing) && (existing.match(rates)||/\d\s*%/u.test(existing))&&!unrelated.test(existing))return format(existing);
  const named=t.match(/(?:^|[.\s·])(?:Норма(?: из отч[её]та| препарата| расхода)?|Дозировка|Доза)\s*[:—]?\s+([^;·\n]+?)(?=\.\s|[;·\n]|$)/iu)?.[1];
  if(named?.match(rates) && !unrelated.test(named))return format(named);
  if(!['russian-field','ua-field','regional-lab','cis-field','kz-field','belarus-npc'].includes(source.series))return '';
  // Only one unambiguous, unit-bearing dose in the entire variant. Do not
  // relabel a partner's rate as a rate for the whole tank.
  const candidates=t.match(rates);
  if(candidates?.length!==1||/[+→&]|смесь|в смеси|адъювант|прилипател|регулятор|последовательн|ПАВ(?![\p{L}])|вариант сравнения|протравливание.*опрыскивание|или\s+\d|(?:\d|га)\s+и\s+\d/iu.test(t+' '+drug)||unrelated.test(t))return '';
  const value=candidates[0].replace(/^[\s,(]+/,'');
  if(/(?:^|\s)[0-9]+(?:[.,]\d+)?\s*т\/га/u.test(value)||/^\d{3,}\s*л\/га/iu.test(value))return '';
  return value;
}
export function observationTime(o){
  if(o.audit?.timing)return o.audit.timing;
  const t=o.conditions||'';
  const direct=t.match(/(?:^|[·.,]\s*)(?:[Чч]ерез\s+)?\d+(?:[–-]\d+)?\s*(?:дней|суток|сутки|день|дня|недели|недель)\s+после (?:последней |второй |первой )?(?:обработки|применения|внесения|опрыскивания|посева|всходов)(?=[.,· ]|$)/u)?.[0];
  if(direct)return direct.replace(/^[·.,]\s*/u,'');
  const when=t.match(/(?:^|[;|·]\s*|[Уу]чёт )(\d+)\s+(DAT|WAT)(?=\s*[.;|·,]|$)/u);
  if(when)return when[1]+(when[2]==='DAT'?' дн.':' нед.')+' после обработки';
  const date=t.match(/(?:[Уу]чёт|Дата учёта)\s*[:—]?\s*(\d\d\.\d\d\.\d{4}|\d{4}-\d\d-\d\d)(?!\d)/u)?.[1];
  return date || '';
}

