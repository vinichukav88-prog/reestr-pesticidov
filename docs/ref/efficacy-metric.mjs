// NIST SP 811, Appendix B.9. A volume denominator describes a concentration,
// not a field rate. Preserve original units and precision in the observation.
const acreHa=4046.8564224/10000, gallonMl=3785.411784, poundG=453.59237;
const fmt=new Intl.NumberFormat('ru-RU',{maximumSignificantDigits:4,useGrouping:false});
const us=s=>/^США(?:$|[\s,.])/i.test(s?.region||'');
const expression=/(?<![\p{L}\d.,/–—-])(\d+(?:[.,]\d+)?|[.,]\d+)(?:\s*[-–—]\s*(\d+(?:[.,]\d+)?|[.,]\d+))?\s*(fl[. ]*oz|жидк\.?\s*унц(?:ии|ий|ия)?|oz|унц(?:ии|ий|ия)?|lbs?|фунт(?:а|ов)?|qts?|кварт(?:ы)?|pts?|пинт(?:ы)?|gal(?:lon)?s?|галл(?:он(?:а|ов)?)?|ml|мл|kg|кг|g|г)\.?(?!\p{L})(?:\s*(a\.?\s*i\.?|д\.\s*в\.?|a\.?\s*e\.?)(?!\p{L}))?(?:\s*(?:\/|на\s+|per\s+)\s*(?:(acres?|ac|a|акр)|(\d+(?:[.,]\d+)?)?\s*(gal(?:lon)?s?|галл(?:он(?:а|ов)?)?))\.?(?![\p{L}\d/]))?/giu;
const implicitLb=/^Фунты д\.\s*в\.\/акр\s*·\s*/iu;
const implicitAc=/^(?:На акр|Нормы препаратов на акр, добавки в %)\s*·\s*/iu;
const implicitOz=/\s*· если единицы не указаны отдельно, (oz|qt)\/акр\s*$/iu;
const suppliedEquivalent=/^\s*(?:США\s*)?(?:\([\d.,]+\s*oz\.?\/a\)\s*)?\(\s*(?:США,\s*)?(?:[\d.,]+\s*г\s*\+\s*)?≈\s*[\d.,–— +\-]+\s*(?:мл|л|кг|г)(?!\p{L})/iu;
const dec=s=>Number(s.replace(',','.'));
function normalizedUnit(s){
  return s.toLowerCase().replace(/[. ]/g,'')
    .replace(/^жидкунц.*$/u,'floz').replace(/^унц.*$/u,'oz')
    .replace(/^(?:фунт.*|lbs)$/u,'lb').replace(/^(?:кварт.*|qts)$/u,'qt')
    .replace(/^(?:пинт.*|pts)$/u,'pt').replace(/^галл.*|^gallons?|^gals$/u,'gal')
    .replace(/^мл$/u,'ml').replace(/^кг$/u,'kg').replace(/^г$/u,'g');
}
function rate(a,b,factor,liquid,suffix,active){
  const large=Math.abs(a*factor)>=1000;
  const unit=liquid?(large?'л':'мл'):(large?'кг':'г');
  const scale=x=>fmt.format(x*factor/(large?1000:1));
  return scale(a)+(b===null?'':'–'+scale(b))+' '+unit+active+suffix;
}
// Keep product names, percentages and application order. Never turn a
// formulation strength or the amount of carrier into an application rate.
export function metricDose(original,source){
  if(!original||!us(source))return null;
  const rotation=original.trim().match(/^(\d+(?:[.,]\d+)? fl oz\/\d+ pots) → (.+)$/i);
  if(rotation){
    const drench=metricDose(rotation[1],source),spray=metricDose(rotation[2],source);
    if(drench&&spray)return {...spray,text:drench.text+' → '+spray.text,
      converted:drench.converted+spray.converted,notes:[...drench.notes,...spray.notes]};
    return null;
  }
  const unit=original.trim().match(/^(\d+(?:[.,]\d+)?) (g|fl oz)\/(ft (?:of tree )?(?:ht|height)|in(?:ch)? dbh|gal media|\d+ gal pot|\d+-in pot|\d+ pots|1500 4” pots)$/i);
  if(unit){
    const [,amount,measure,basis]=unit,n=dec(amount),f=measure.toLowerCase()==='g'?1:gallonMl/128;
    const label=f===1?' г':' мл';
    let text;
    if(/^ft/i.test(basis))text=fmt.format(n*f/.3048)+label+' на метр высоты растения';
    else if(/^in/i.test(basis))text=fmt.format(n*f/2.54)+label+' на 1 см диаметра ствола на высоте груди';
    else if(/media/i.test(basis))text=fmt.format(n*f*1000/gallonMl)+label+' на 1 л субстрата';
    else if(/-in pot/i.test(basis))text=fmt.format(n*f)+label+' на горшок размером '+fmt.format(parseInt(basis)*2.54)+' см';
    else if(/^\d+ pots/i.test(basis))text=fmt.format(n*f)+label+' на '+parseInt(basis)+' горшков';
    else if(/gal pot/i.test(basis))text=fmt.format(n*f)+label+' на один горшок объёмом '+fmt.format(parseInt(basis)*gallonMl/1000)+' л';
    else text=fmt.format(n*f)+label+' на 1500 горшков размером 10,16 см';
    return {text,notes:[],converted:1,ambiguous:false,concentration:false};
  }
  if(!/oz|акр|унц|галл|lbs?|qts?|pts?|gal|\/a\b|\/acre/iu.test(original))return null;
  let text=original.trim(),converted=0,ambiguous=false,liquidMeasure=false,concentration=false;
  text=text.replace(/галлонов США\/акр/gu,'галлонов/акр')
    .replace(/\bfluid oz\b/gi,'fl oz')
    .replace(/(\d+(?:[.]\d+)?)\/акр oz/gu,'$1 oz/акр');
  const dry=text.match(/^(\d+(?:\.\d+)?) oz dry rate\/100 gal$/i);
  if(dry)text=String(dec(dry[1])*poundG/16)+' g/100 gal';
  // Older Oregon tables put the common unit after all mixture rates.
  if(/\s+\(фунты д\.\s*в\.\/акр\)$/iu.test(text))
    text='Фунты д. в./акр · '+text.slice(0,text.lastIndexOf('(')).trim();
  const perAcre=implicitAc.test(text)||implicitOz.test(text);
  if(implicitLb.test(text)){
    text=text.replace(implicitLb,'').replace(/(\s)(\d+(?:[.,]\d+)?)(?=(?:\s+(?:PRE|POST|PPI))?(?:\s*(?:[+→·]|$)))/gu,'$1$2 lb ai/A');
  }else if(implicitOz.test(text)){
    const u=text.match(implicitOz)[1];
    text=text.replace(implicitOz,'').replace(/(\s)(\d+(?:[.,]\d+)?)(?=(?:\s+(?:PRE|POST|PPI|EPOST|LPOST|MPOST|Fall|Spring))?(?:;|$))/gu,'$1$2 '+u+'/A');
  }
  text=text.replace(implicitAc,'');
  // A fractional mass in an IR-4 mixture shares the dilution volume with the other components.
  text=text.replace(/(^|\+\s*)(\d+)\/([1-9]\d*)\s+lb(?=\s*(?:\+|на\s+\d+\s+галлонов))/giu,
    (_,separator,a,b)=>separator+String(Number(a)/Number(b))+' lb');
  const common=text.match(/^(?:\d+(?:[.,]\d+)?\s*(?:fl oz|oz|lb|g)\s*\+\s*)+\d+(?:[.,]\d+)?\s*(?:fl oz|oz|lb|g)\s*(на\s+\d+\s+галлонов)$/iu);
  if(common)text=text.split(/\s*\+\s*/).map((s,i,x)=>i+1<x.length?s+' '+common[1]:s).join(' + ');
  text=text.replace(expression,(raw,a,b,u,aiTag,ac,volume,gal,idx,str)=>{
    const key=normalizedUnit(u),v=dec(a),w=b?dec(b):null,rest=str.slice(idx+raw.length);
    if(!(ac||gal||perAcre)||/^\s*(?:\/|per\b|на\s+|[×*]|\d+\s*\/)/iu.test(rest))return raw;
    if(!ac&&!gal&&/^\s*(?:dry|media|v\/v)\b/iu.test(rest))return raw;
    if(/(?:^|\s)(?:dry|imp\.?|imperial)\s*$/iu.test(str.slice(0,idx)))return raw;
    // A source-specific conversion can resolve e.g. dry oz. Do not add an
    // alternative liquid rate. Check each component separately in mixtures.
    const afterUnit=str[idx-1]==='('&&rest.startsWith(')')?rest.slice(1):rest;
    if(suppliedEquivalent.test(afterUnit)||/^\s+воды\s+\([\d.,]+\s*мл\/л\)/iu.test(rest))return raw;
    // Preserve disputed units and a formulation strength in parentheses.
    if(/^\s+по (?:сводке,|таблице\s*(?:\(единица|\. По д\. в\.))/iu.test(rest))return raw;
    if(gal&&!volume&&key==='lb'&&str[idx-1]==='('&&rest.startsWith(')'))return raw;
    if(gal&&volume!=null&&dec(volume)<=0)return raw;
    const divisor=gal?100000/((volume?dec(volume):1)*gallonMl):1/acreHa;
    const suffix=gal?'/100 л':'/га';
    const active=!aiTag?'':/^a\.?\s*e/i.test(aiTag)?' кислотного эквивалента':' д. в.';
    const metric=(factor,liquid=false)=>rate(v,w,divisor*factor,liquid,suffix,active);
    if(!Number.isFinite(divisor)||!Number.isFinite(v)||w!==null&&(!Number.isFinite(w)||w<v))return raw;
    if(gal)concentration=true;
    converted++;
    switch(key){
      case 'floz':return metric(gallonMl/128,true);
      case 'lb':return metric(poundG);
      case 'oz':
        ambiguous=true;
        return '('+metric(poundG/16)+' по массе или '+metric(gallonMl/128,true)+' по объёму)';
      case 'qt':case 'pt':
        liquidMeasure=true;
        return metric(gallonMl/(key==='qt'?4:8),true);
      case 'gal':return metric(gallonMl,true);
      case 'g':return metric(1);
      case 'kg':return metric(1000);
      case 'ml':return metric(1,true);
      default:converted--;return raw;
    }
  });
  if(!converted)return null;
  const notes=[];
  if(ambiguous)notes.push('В записи не уточнён вид унции (oz). Даны две трактовки. Массу и объём нельзя подменять друг другом.');
  if(liquidMeasure)notes.push('Пинты и кварты рассчитаны как жидкие меры США.');
  if(concentration)notes.push('Концентрация приведена на 100 л. Для нормы на гектар нужен расход рабочей жидкости.');
  return {text,notes,converted,ambiguous,concentration};
}
export function metricHeight(value){
  if(!value||!value.includes('дюйм'))return value;
  return value.replace(/(?<![\d.,/–-])(\d+(?:[.,]\d+)?)(?:\s*[-–]\s*(\d+(?:[.,]\d+)?))?\s*дюйм\./gu,
    (s,lo,hi)=>s+' (≈ '+(hi?fmt.format(dec(lo)*2.54)+'–':'')+fmt.format(dec(hi||lo)*2.54)+' см)');
}
