// Match the registered species and the full denomination. Unlisted varieties stay unclassified.
const rapool='https://www.rapool.ru/dl/?file=35A99AB99C1B9B538792BB8A1883E41C4B524B25A3F6C94908302F1074DA5FFB97934C109F057799D6594E1DAF448980729202498D9D968CDD28EB5DCAE7439B59&filename=Pricelist+Sommerraps+2025.pdf';
const groups=[
  ['Подсолнечник','Экспресс','https://npo-triymf.ru/catalog/',['ЕСАУЛ']],
  ['Подсолнечник','Клеарфилд','https://npo-triymf.ru/catalog/',['САРМАТ','ГЕПАРД']],
  ['Подсолнечник','Классика','https://npo-triymf.ru/catalog/',['ОЛЕЙ','ГЕЛИОС']],
  ['Подсолнечник','Классика','https://betaren.ru/catalog/semena/semena-podsolnechnika/',['АРЭВ','ДАХА','ФРЭЯ']],
  ['Подсолнечник','Классика','https://betaren.ru/catalog/semena/semena-podsolnechnika/semena-klassicheskikh-gibridov/bazik/',['БАЗИК']],
  ['Подсолнечник','Экспресс','https://www.syngenta.ru/news/20160122-Sumiko-first-Syngenta-sunflower-hybrid-optimized-for-DuPont-Express-herbicide/',['СУМИКО']],
  ['Подсолнечник','Клеарфилд','https://www.syngenta.ru/products/nk-neoma/',['НК НЕОМА']],
  ['Рапс яровой','Клеарфилд','https://www.rapool.ru/products/jarowoj-rapss/ssolar-kl/',['СОЛАР КЛ']],
  ['Рапс яровой','Клеарфилд',rapool,['КУЛЬТУС КЛ','КЮРРИ КЛ','ЦЕБРА КЛ','КОНТРА КЛ','ЦИКЛУС КЛ','ЧИП КЛ','КОЛЕТ КЛ']],
  ['Рапс яровой','Классика',rapool,['ТРАППЕР','СМИЛЛА','АХАТ','МИРАКЛЬ','ДРАГО','ЛЮМЭН','ЛЕКСУС','ЛАНЦИЯ','ЛАГОНДА','ЛАВИНА','ЛАКРИЦ','ЛАГУН']],
  ['Рапс озимый','Клеарфилд','https://www.rapool.ru/products/osimyj-rapss/edimakss-kl/',['ЕДИМАКС КЛ']],
  ['Свекла сахарная','КОНВИЗО СМАРТ','https://www.kws.com/ru/media/pdf-variety-pages/ru_conviso_smart_vguide.pdf',['СМАРТ НАРНИЯ КВС','СМАРТ КАЛЛЕДОНИЯ КВС']]
];
const bySpecies=new Map();
for(const [crop,technology,source,names] of groups) {
  for(const name of names)bySpecies.set(crop+'|'+name,{technology,source});
}
export const technologyEvidence=row=>bySpecies.get(row.crop+'|'+row.name);
