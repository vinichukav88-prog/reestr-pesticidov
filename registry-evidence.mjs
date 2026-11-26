import {weedBasis} from './registry-weeds.mjs?v=31';
// Each record describes one independently tested active ingredient.
export const studies = {
  sow: {label:'Осот полевой', species:'Sonchus arvensis', ingredient:'Клопиралид', doi:'10.1017/S0043174500058082',
    result:'Опыт на растениях. Клопиралид снижал накопление сухой массы осота. В двух вариантах опыта видимое повреждение составило 65 и 95 %.'},
  mildew: {label:'Мучнистая роса огурца', species:'Podosphaera xanthii', ingredient:'Дифеноконазол', doi:'10.1007/s10658-022-02612-9',
    result:'Теплица и открытый грунт, огурец. Вариант с дифеноконазолом сильнее всего подавлял болезнь среди испытанных средств. Авторы также отметили повреждения листьев и пыльцы.'},
  beetle: {label:'Колорадский жук', species:'Leptinotarsa decemlineata', ingredient:'Хлорантранилипрол', doi:'10.1371/journal.pone.0303238',
    result:'Чехия, личинки колорадского жука. В биотестах с хлорантранилипролом смертность составила 86,7–100 %. В работе также представлены полевые опыты на картофеле.'}
};

const compact = s => String(s ?? '').toLowerCase().replace(/ё/g,'е').replace(/[\s–-]+/g,'');

export function evidenceFor(product, key){
  const study=studies[key];
  if(!study?.doi)return null;
  // Match the entire substance field, including any salt or ester qualifier.
  return product.substances.some(s=>compact(s)===compact(study.ingredient)) ? study : null;
}

export function targetBasis(rule,key){
  const target=compact(rule.target);
  if(!key)return '';
  const exclusion=target.search(/кроме|исключ[её]ни/);
  const positive=exclusion<0?target:target.slice(0,exclusion);
  const negative=exclusion<0?'':target.slice(exclusion);
  if(key!=='beetle'&&key!=='mildew')return weedBasis(rule,key);
  if(key==='beetle' && !/колорадск/.test(negative) && /колорадск[а-я]{1,4}жук|жукколорадск/.test(positive))return 'Вид указан в регламенте';
  if(key==='mildew' && /огурец|огурц/.test(compact(rule.culture)) &&
      !/мучнист/.test(negative) && !/регулятор/i.test(rule.group_name) &&
      /мучнистаяроса/.test(positive.replace(/ложнаямучнистаяроса/g,'')))return 'Болезнь указана на огурце';
  return '';
}
