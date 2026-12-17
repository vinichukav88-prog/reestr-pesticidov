import {russianName} from './efficacy-names.mjs?v=94e58412f30a73b7';

// Exact translations only. Never turn a genus, joint count, seed assay or
// unspecified species into a field rating for one specific pathogen.
const labels=new Map([
  ['Пиренофороз (жёлтая пятнистость листьев)','Пиренофороз'],
  ['Пиренофороз (жёлтая пятнистость)','Пиренофороз'],
  ['Церкоспореллёзная прикорневая гниль (глазковая пятнистость)','Церкоспореллёзная прикорневая гниль'],
  ['Фузариоз колоса (Fusarium spp.)','Фузариоз колоса'],
  ['Склеротиниоз (белая гниль)','Склеротиниоз'],
  ['Alternaria alternata','Альтернария (Alternaria alternata)'],
  ['Bipolaris sorokiniana','Биполярис (Bipolaris sorokiniana)'],
  ['Fusarium graminearum','Возбудитель фузариоза (Fusarium graminearum)'],
  ['Fusarium oxysporum','Возбудитель фузариоза (Fusarium oxysporum)'],
  ['Alternaria spp. (семенная инфекция)','Заражённость семян Alternaria spp.'],
  ['Bipolaris sorokiniana (семенная инфекция)','Заражённость семян Bipolaris sorokiniana'],
  ['Fusarium spp. (семенная инфекция)','Заражённость семян Fusarium spp.'],
  ['Pseudomonas spp. (семенная инфекция)','Заражённость семян Pseudomonas spp.'],
  ['Penicillium spp. (плесневение семян)','Плесневение семян (Penicillium spp.)'],
  ['Fall spanworm','Пяденица (fall spanworm)'],
  ['Leaf blotch','Пятнистость листьев (leaf blotch)'],
  ['Bacterial blight','Бактериальное поражение (bacterial blight)'],
  ['Armyworm','Совка (armyworm, вид не уточнён)'],
  ['Латук татарский','Молокан татарский'],
  ['Гречишка вьюнковая','Горец вьюнковый'],
  ['Кохия веничная','Бассия веничная'],
  ['Щирица Палмера','Щирица Пальмера'],
  ['Ромашка аптечная','Ромашка лекарственная'],
  ['Трёхрёберник непахучий','Ромашка непахучая'],
  ['Осот шероховатый','Осот колючий'],
  ['Яковея обыкновенная','Якобея обыкновенная'],
  ['Крестовник Якова','Якобея обыкновенная'],
  ['Эриохлоа мохнатая','Шерстняк мохнатый'],
  ['Райграс многоукосный','Плевел многоцветковый'],
  ['Лисохвост полевой','Лисохвост мышехвостный'],
  ['Горцы развесистый и почечуйный','Горец почечуйный и горец развесистый'],
  ['Щетинники сизый и зелёный (совместная оценка)','Щетинники сизый и зелёный (совместный учёт)'],
  ['Злаковые сорняки (группа)','Злаковые сорняки'],
  ['Двудольные сорняки (группа)','Двудольные сорняки'],
  ['Пикульники','Пикульники (группа)'], ['Пикульник (виды)','Пикульники (группа)'],
  ['Осот (виды)','Осоты (группа)'], ['Горец (виды)','Горцы (группа)'],
  ['Щетинники','Щетинники (группа)'], ['Щетинник (виды)','Щетинники (группа)'],
  ['Щирицы (группа)','Щирица (виды)'], ['Вероника (виды)','Вероники (группа)'],
  ['Ежовник (виды)','Ежовники (виды)'], ['Мари (группа)','Марь (виды)'],
  ['Ипомеи однолетние','Однолетние ипомеи (группа)'], ['Однолетние ипомеи','Однолетние ипомеи (группа)'],
  ['Ипомея однолетняя (группа)','Однолетние ипомеи (группа)'],
  ['Совка Hypena scabra','Зелёная клеверная совка (Hypena scabra)'],
  ['Совка Trichoplusia ni','Совка капустная американская (Trichoplusia ni)']
]);
// Only remove a repeated host name on that host. Do not infer pathogens,
// or collapse a specific pathogen into a general disease or syndrome.
const sameHost=new Map([
  ['Пшеница',['пшеницы','Септориоз листьев']],
  ['Подсолнечник',['подсолнечника','Фомопсис','Ржавчина','Бактериоз']],
  ['Ячмень',['ячменя','Карликовая ржавчина','Пыльная головня','Полосатая пятнистость','Рамуляриоз']],
  ['Соя',['сои','Мучнистая роса','Склеротиниоз']],
  ['Кукуруза',['кукурузы','Обыкновенная ржавчина','Смоляная пятнистость']],
  ['Горох',['гороха','Мучнистая роса','Ржавчина']],
  ['Овёс',['овса','Корончатая ржавчина']],
  ['Картофель',['картофеля','Ризоктониоз']],
  ['Яблоня',['яблони','Парша']],
]);
export function canonicalObject(name,culture,category){
  const ru=russianName(name);
  if(category==='Болезни'&&name==='Leaf rust'){
    if(culture==='Ячмень')return 'Карликовая ржавчина';
    if(['Пшеница','Рожь','Тритикале'].includes(culture))return 'Бурая ржавчина';
  }
  const label=labels.get(name)||labels.get(ru)||ru;
  // Both maize trials explicitly identify this weed as Geranium pusillum.
  // Joint counts with Erodium remain separate.
  if(category==='Сорняки'&&culture==='Кукуруза'&&label==='Герань маленькая')return 'Герань мелкая';
  // In the soybean series the unqualified rows explicitly cite Cerotoma trifurcata.
  if(culture==='Соя'&&category==='Вредители'&&label==='Бобовый листоед (Cerotoma trifurcata)')return 'Бобовый листоед';
  if(category==='Болезни'&&culture==='Пшеница'){
    if(label==='Септориоз листьев (Zymoseptoria tritici)')return 'Септориоз листьев пшеницы (Zymoseptoria tritici)';
    if(label==='Септориоз (Parastagonospora nodorum)')return 'Септориоз пшеницы (Parastagonospora nodorum)';
  }
  if(category==='Болезни'&&sameHost.has(culture)){
    const [host,...names]=sameHost.get(culture);
    return names.find(short=>label===short+' '+host)||label;
  }
  return label;
}

// Retain precise salts, isomers, concentrations and strain IDs.
// The dictionary deliberately omits ambiguous spellings and commercial names.
const substances = new Map(Object.entries({
  'polyoxin d zinc salt':'Цинковая соль полиоксина D',
  'reynoutria sachalinensis extract':'Экстракт горца сахалинского (Reynoutria sachalinensis)',
  'swinglea glutinosa extract':'Экстракт Swinglea glutinosa',
  'cold pressed orange oil':'Апельсиновое масло холодного отжима',
  'garlic oil':'Чесночное масло', 'garlic powder':'Чесночный порошок',
  'tri-basic copper sulphate':'Трёхосновный сульфат меди',
  'potassium salts of fatty acids and pyrethrin':'Калиевые соли жирных кислот и пиретрин',
  'blad polypeptide':'Полипептид BLAD', 'spinosad bait':'Приманка со спиносадом',
  'citric and lactic acid':'Лимонная и молочная кислоты',
  'didecyl dimethyl ammonium chloride 7.5%':'Дидецилдиметиламмония хлорид, 7,5 %',
  'pheromone, oriental fruit moth and codling moth':'Феромон восточной и яблонной плодожорок',
  'cydia pomonella granulovirus':'Вирус гранулёза яблонной плодожорки (Cydia pomonella)',
  'cydia pomonella granulovirus (cpgv) isolate v-22':'Вирус гранулёза яблонной плодожорки (CpGV), изолят V-22',
  'plutella xylostella granulovirus (plxygv)':'Вирус гранулёза капустной моли (PlxyGV)',
  'lymantria dispar nucleopolyhedrovirus':'Вирус ядерного полиэдроза непарного шелкопряда (Lymantria dispar)',
  'autographa californica nucleopolyhedrovirus (acmnpv)':'Вирус ядерного полиэдроза Autographa californica (AcMNPV)',
  'autographa californica nucleopolyhedrovirus fv11':'Вирус ядерного полиэдроза Autographa californica FV11',
  'mild pepino mosaic virus isolate vc1':'Вирус мозаики пепино, слабый изолят VC1',
  'mild pepino mosaic virus isolate vx1':'Вирус мозаики пепино, слабый изолят VX1',
  tefluthrin:'Тефлутрин', isocycloseram:'Изоциклосерам', broflanilide:'Брофланилид',
  methoxyfenozide:'Метоксифенозид', oxamyl:'Оксамил', novaluron:'Новалурон',
  cyclaniliprole:'Цикланилипрол', thiamethoxam:'Тиаметоксам', difenoconazole:'Дифеноконазол',
  fludioxonil:'Флудиоксонил', cyantraniliprole:'Циантранилипрол', penflufen:'Пенфлуфен',
  prothioconazole:'Протиоконазол', phosmet:'Фосмет', naled:'Налед', phorate:'Форат',
  trifloxystrobin:'Трифлоксистробин', fluopyram:'Флуопирам', mefentrifluconazole:'Мефентрифлуконазол',
  pyraclostrobin:'Пираклостробин', azoxystrobin:'Азоксистробин', dimethomorph:'Диметоморф',
  mandipropamid:'Мандипропамид', 'copper sulphate':'Сульфат меди', fluopicolide:'Флуопиколид',
  fenamidone:'Фенамидон', 'copper octanoate':'Октаноат меди', ametoctradin:'Аметоктрадин',
  cymoxanil:'Цимоксанил', famoxadone:'Фамоксадон', cyazofamid:'Циазофамид', zoxamide:'Зоксамид',
  'hydrogen peroxide':'Пероксид водорода', benzovindiflupyr:'Бензовиндифлупир',
  thiram:'Тирам', mandestrobin:'Мандестробин', isofetamid:'Изофетамид', 'fosetyl al':'Фосэтил алюминия',
  myclobutanil:'Миклобутанил', 'potassium bicarbonate':'Гидрокарбонат калия', 'peroxyacetic acid':'Надуксусная кислота',
  pyriofenone:'Пириофенон', metrafenone:'Метрафенон', flutianil:'Флутианил', fenhexamid:'Фенгексамид',
  triforine:'Трифорин', 'calcium polysulphide':'Полисульфид кальция', iprodione:'Ипродион',
  propamocarb:'Пропамокарб', fenazaquin:'Феназахин', folpet:'Фолпет', kasugamycin:'Касугамицин',
  'citric acid':'Лимонная кислота','lactic acid':'Молочная кислота', dodine:'Додин', streptomycin:'Стрептомицин',
  etridiazole:'Этридиазол', fluoxapiprolin:'Флуоксапипролин', spiroxamine:'Спироксамин',
  ipflufenoquin:'Ипфлуфенохин', picoxystrobin:'Пикоксистробин', flonicamid:'Флоникамид',
  afidopyropen:'Афидопиропен', spirotetramat:'Спиротетрамат', pyrethrins:'Пиретрины',
  sulfoxaflor:'Сульфоксафлор', kaolin:'Каолин', capsaicin:'Капсаицин', 'ferric phosphate':'Фосфат железа (III)',
  fenpropathrin:'Фенпропатрин', spinosad:'Спиносад', tebufenozide:'Тебуфенозид', spirodiclofen:'Спиродиклофен',
  acequinocyl:'Ацехиноцил', fluazaindolizine:'Флуазаиндолизин', fluensulfone:'Флуенсульфон',
  metaldehyde:'Метальдегид', cyflumetofen:'Цифлуметофен', clothianidin:'Клотианидин',
  imidacloprid:'Имидаклоприд', cyromazine:'Циромазин', pymetrozine:'Пиметрозин',
  'fenbutatin oxide':'Оксид фенбутатина', methomyl:'Метомил', chlorfenapyr:'Хлорфенапир',
  pyriproxifen:'Пирипроксифен', fenpyroximate:'Фенпироксимат', thiacloprid:'Тиаклоприд',
  buprofezin:'Бупрофезин', etoxazole:'Этоксазол', dicamba:'Дикамба', eptc:'ЭПТК', ethafluralin:'Эталфлуралин',
  'mineral oil':'Минеральное масло','canola oil':'Рапсовое масло','metalaxyl-m and s-isomer':'Металаксил-М и S-изомер',
  'metalaxyl-m and s':'Металаксил-М и S-изомер','pyrethrin':'Пиретрин','fatty acids':'Жирные кислоты',
  'prohexadione calcium':'Прогексадион кальция','orange oil':'Апельсиновое масло',
  'potassium phosphite':'Фосфит калия', 'mono- and di-potassium salts of phosphorous acid':'Моно- и дикалиевые соли фосфористой кислоты',
  'mono- and dibasic sodium, potassium and ammonium phosphites':'Одно- и двузамещённые фосфиты натрия, калия и аммония'
}));
// Explicit strain codes only. Different formulations, a missing code, or a
// different suffix are insufficient to identify the same trial organism.
const strainAliases=new Map([
  ['burkholderia rinojensis a396','Burkholderia rinojensis A396'],
  ['beauveria bassiana gha','Beauveria bassiana GHA'],
  ['metarhizium anisopliae f52','Metarhizium anisopliae F52'],
  ['beauveria bassiana ppri 5339','Beauveria bassiana PPRI 5339'],
  ['chromobacterium subtsugae praa4-1t','Chromobacterium subtsugae PRAA4-1T']
]);
function translateActive(s){
  const a=s.trim().toLowerCase();
  if(substances.has(a))return substances.get(a);
  const strain=strainAliases.get(a.replace(' strain ',' '));
  if(strain)return strain;
  if(!/^[a-z]/i.test(s))return s;
  const parts=a.split(/\s*([/,])\s*/);
  if(parts.length>1&&parts.every((x,i)=>i%2||substances.has(x)))return parts.map((x,i)=>i%2?' '+x+' ':substances.get(x)).join('');
  const m=a.match(/^([a-z]+)\s+\((\d+) g\/l\)$/);
  return m&&substances.has(m[1])?substances.get(m[1])+' ('+m[2]+' г/л)':s;
}
// These four spelling corrections are scoped to the exact product and
// original Ontario record. No general fuzzy matching of active substances.
// Corroborating records already in this edition are listed on each line.
const products=new Map([
  ['difenoconozole',['57a12232-5345-4d57-82df-2423bb47ae96','Miravis Duo','Дифеноконазол']], // can-pmrr-2021-p44
  ['madipropamid',['ccae1de0-385f-4941-830e-51c608586ca9','Orondis Ultra','Мандипропамид']], // se-vegetable-2026
  ['piconazole',['53575a75-ee1a-479a-8601-607b57343842','Miravis Ace','Пропиконазол']], // dis299-cpn
  ['pyrifluquinanzon',['01539a7f-0847-44a3-8dfe-704b3f8a9787','Rycar','Пирифлухиназон']], // ir4pdf-6edb1b5abe
]);
function translatedIngredients(s){
  return s.ingredients.flatMap(text=>{
    const key=text.trim().toLowerCase();
    const p=products.get(key);
    if(p&&s.observations.length&&s.observations.every(o=>o.source==='on-pest-'+p[0]&&o.treatment===p[1]))return [p[2]];
    if(key==='prothioconazole & fluopyram')return ['Протиоконазол','Флуопирам'];
    return [translateActive(text)];
  });
}
function subjectKey(row){
  // The labels may differ by case only. Do not fold salts by registry shorthand.
  return JSON.stringify(row.ingredients.map(n=>n.trim().toLowerCase()).sort());
}
export function mergeNames(data){
  const pages=new Map();
  for(const orig of data.pages){
    const culture=russianName(orig.culture);
    const label=canonicalObject(orig.label,culture,orig.category);
    const id=JSON.stringify([culture,orig.category,label]);
    if(!pages.has(id))pages.set(id,{...orig,culture,label,object:orig.label===orig.object?label:orig.object,
      subjects:new Map(),regulations:new Set(),aliases:new Set()});
    const dest=pages.get(id);
    for(const key of [orig.object,orig.label,...(orig.aliases||[])])dest.aliases.add(key);
    for(const r of orig.regulations)dest.regulations.add(r);
    for(const raw of orig.subjects){
      const ingredients=translatedIngredients(raw);
      const changes=[culture!==orig.culture?orig.culture:'',orig.label!==label?orig.label:'',
        ingredients.some((x,i)=>x!==raw.ingredients[i])?raw.ingredients.join(' + '):''].filter(Boolean).join(' · ');
      const observations=changes?raw.observations.map(o=>({...o,originalLabel:o.originalLabel||changes})):raw.observations;
      const s={...raw,ingredients,observations};
      const key=subjectKey(s);
      const current=dest.subjects.get(key);
      if(!current){dest.subjects.set(key,s);continue;}
      current.ruleIds=[...new Set(current.ruleIds.concat(s.ruleIds))];
      current.observations=current.observations.concat(s.observations);
      current.checkIndex??=s.checkIndex;
      if(current.review&&s.review){
        const a=current.review,b=s.review;
        current.review={...a,summary:[a.summary,b.summary].filter(Boolean).join(' · '),
          note:[a.note,b.note].filter(Boolean).join(' · '),sources:[...new Set([...(a.sources||[]),...(b.sources||[])])],
          related:[...(a.related||[]),...(b.related||[])]};
      }else current.review??=s.review;
    }
  }
  return {...data,pages:[...pages.values()].map(p=>({...p,subjects:[...p.subjects.values()],regulations:[...p.regulations],aliases:[...p.aliases]}))};
}

