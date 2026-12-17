import {isTrialProgram} from './efficacy-spectrum.mjs?v=e90dc639ded915b2';

// Explicit names in the local catalogue. Order is a display preference, not a
// potency ranking. The suffix of a name alone is never evidence of a class.
// https://hracglobal.com/tools/classification-lookup
// https://www.frac.info/media/a5vnynr3/frac-moa-poster-2025.pdf
// https://irac-online.org/mode-of-action/classification-online/
const dictionary = new Map();
const normalize = s => s.toLowerCase().replace(/ё/g,'е').replace(/[–‑−]/g,'-').trim();
let rank=0;
function family(code, label, names) {
  const group={rank:rank++, system:code.split(' ')[0], label:label+' · '+code.replace(' ','\u00a0')};
  for (const name of names.split('|')) dictionary.set(normalize(name), group);
}
family('HRAC 4','Феноксикарбоксилаты','2,4-Д|2,4-Д кислота|2,4-ДБ|МЦПА|МЦПА кислоты|2М-4ХМ|Мекопроп|Мекопроп-П|Дихлорпроп|Дихлорпроп-П|MCPA|2,4-D');
family('HRAC 2','Сульфонилмочевины','Амидосульфурон|Никосульфурон|Хлорсульфурон|Трибенурон-метил|Трибенурон|Римсульфурон|Тифенсульфурон-метил|Тифенсульфурон|Метсульфурон|Метсульфурон-метил|Этаметсульфурон-метил|Йодосульфурон-метил-натрий|Йодосульфурон|Йодосульфурон-метил-натрия|Мезосульфурон-метил|Мезосульфурон|Бенсульфурон|Бенсульфурон-метил|Галосульфурон-метил|Имазосульфурон|Пиразосульфурон-этил|Просульфурон|Пропирисульфурон|Сульфосульфурон|Триасульфурон|Тритосульфурон|Трифлусульфурон-метил|Трифлоксисульфурон|Флазасульфурон|Форамсульфурон|Хлоримурон-этил|Этоксисульфурон|tribenuron-methyl|nicosulfuron|rimsulfuron');
family('HRAC 2','Триазолопиримидины','Флорасулам|Флуметсулам|Пироксулам|Пеноксулам|Клорансулам-метил|Диклосулам|Метосулам');
family('HRAC 2','Имидазолиноны','Имазамокс|Имазапир|Имазапик|Имазетапир|Имазаквин|Имазаметабенз-метил');
family('HRAC 2','Триазолиноны','Тиенкарбазон|Тиенкарбазон-метил|Пропоксикарбазон|Пропоксикарбазон натрия|Флукарбазон|Флукарбазон натрия');
family('HRAC 2','Пиримидинилбензоаты','Биспирибак натрия|Пиритиобак-натрий');
family('HRAC 4','Бензоаты','Дикамба|Дикамба кислота|dicamba');
family('HRAC 4','Хлорпиколинаты','Клопиралид|Аминопиралид|Пиклорам');
family('HRAC 4','Арилпиколинаты','Галауксифен|Галауксифен-метил|Флорпирауксифен|Флорпирауксифен-бензил');
family('HRAC 4','Пиридилоксикарбоксилаты','Флуроксипир|Флуроксипир-мептил|Триклопир');
family('HRAC 4','Пиримидинкарбоксилаты','Аминоциклопирахлор');
family('HRAC 4/29','Хинолинкарбоксилаты','Квинмерак|Квинклорак');
family('HRAC 1','Арилоксифеноксипропионаты','Диклофоп-метил|Клодинафоп|Клодинафоп-пропаргил|Галоксифоп-П-метил|Галоксифоп-Р-метил|Квизалофоп-П-тефурил|Хизалофоп-П-тефурил|Квизалофоп-П-этил|Хизалофоп|Хизалофоп-П|Хизалофоп-П-этил|Метамифоп|Пропаквизафоп|Пропахизафоп|Феноксапроп|Феноксапроп-П-этил|Флуазифоп|Флуазифоп-П|Флуазифоп-П-бутил|Цигалофоп-бутил');
family('HRAC 1','Циклогександионы','Клетодим|Циклоксидим|Тралкоксидим|Сетоксидим|Тепралоксидим');
family('HRAC 1','Фенилпиразолины','Пиноксаден');
family('HRAC 3','Динитроанилины','Пендиметалин|Трифлуралин|Продиамин|Оризалин|Эталфлуралин|Бенфлуралин|pendimethalin');
family('HRAC 3','Бензамиды','Пропизамид');
family('HRAC 5','Триазины','Атразин|Тербутилазин|Прометрин|Симазин|Аметрин');
family('HRAC 5','Триазиноны','Метрибузин|Метамитрон|Гексазинон');
family('HRAC 5','Фенилкарбаматы','Фенмедифам|Десмедифам');
family('HRAC 5','Производные мочевины','Изопротурон|Диурон|Линурон|Хлортолурон|Флуометурон|Метобромурон|Сидурон');
family('HRAC 5','Урацилы','Ленацил|Бромацил|Тербацил');
family('HRAC 5','Триазолиноны','Амикарбазон');
family('HRAC 5','Пиридазиноны','Хлоридазон');
family('HRAC 6','Бензотиадиазиноны','Бентазон');
family('HRAC 6','Фенилпиридазины','Пиридат');
family('HRAC 6/24','Нитрилы','Бромоксинил|Иоксинил');
family('HRAC 9','Производные глицина','Глифосат|Глифосат кислота|Глифосат кислоты|glyphosate');
family('HRAC 10','Фосфиновые кислоты','Глюфосинат|Глюфосинат аммония|Глюфосинат-П аммония|Глюфосинат аммоний');
family('HRAC 12','Ингибиторы фитоендесатуразы','Дифлюфеникан|Дифлуфеникан|Флуртамон|Пиколинафен|Флурохлоридон|Бефлубутамид|Норфлуразон|Флуридон');
family('HRAC 13','Изоксазолидиноны','Кломазон');
family('HRAC 14','Дифениловые эфиры','Оксифлуорфен|Фомесафен|Лактофен|Бифенокс|Флуорогликофен-этил|Ацифлуорфен|Ацифлуорфен натрия');
family('HRAC 14','N-фенилимиды','Флумиоксазин|Сафлуфенацил|Тиафенацил|Трифлудимоксазин|Флумиклорак-пентил|Флутиацет-метил');
family('HRAC 14','N-фенилтриазолиноны','Карфентразон|Карфентразон-этил|Сульфентразон');
family('HRAC 14','Фенилпиразолы','Пирафлуфен|Пирафлуфен-этил');
family('HRAC 15','Хлорацетамиды','С-метолахлор|S-метолахлор|Метолахлор|Диметенамид-П|Диметенамид-Р|Диметенамид|Метазахлор|Пропизохлор|Ацетохлор|Претилахлор|Петоксамид|Алахлор');
family('HRAC 15','Тиокарбаматы','Триаллат|ЭПТК|Просульфокарб|Тиобенкарб|Циклоат');
family('HRAC 15','Оксиацетамиды','Флуфенацет');
family('HRAC 15','Изоксазолины','Пироксасульфон');
family('HRAC 15','Бензофураны','Этофумезат');
family('HRAC 19','Арилкарбоксилаты','Дифлуфензопир');
family('HRAC 22','Бипиридилии','Дикват|Паракват|Дикват дибромид');
family('HRAC 27','Трикетоны','Мезотрион|Темботрион|Бициклопирон|Сулькотрион|Сулкотрион');
family('HRAC 27','Пиразолы','Пирасульфотол|Толпиралат|Топрамезон');
family('HRAC 27','Изоксазолы','Изоксафлютол');
family('HRAC 29','Ингибиторы синтеза целлюлозы','Индазифлам|Изоксабен|Дихлобенил');
family('HRAC 32','Дифениловые эфиры','Аклонифен');

family('HRAC 3','Пиридины','Дитиопир');
family('HRAC 14','N-фенилоксадиазолоны','Оксадиазон');
family('Гербициды','Жирные кислоты','Пеларгоновая кислота|Каприловая кислота|Каприновая кислота');
family('Гербициды','Ацетамиды','Напропамид');
family('Гербициды','Фосфородитиоаты','Бенсулид');
family('Гербициды','Органические соединения мышьяка','Метиларсонат натрия|Метиларсонат мононатрия');

family('FRAC 3','Триазолы','Тебуконазол|Дифеноконазол|Пропиконазол|Ципроконазол|Эпоксиконазол|Метконазол|Мефентрифлуконазол|Флутриафол|Тритиконазол|Тетраконазол|Пенконазол|Триадименол|Триадимефон|Бромуконазол|Миклобутанил|Гексаконазол|Флузилазол|Ипконазол|Фенбуконазол|Диниконазол|Флуквинконазол|myclobutanil|tebuconazole|difenoconazole|propiconazole|metconazole|mefentrifluconazole');
family('FRAC 3','Триазолинтионы','Протиоконазол|prothioconazole');
family('FRAC 11','Стробилурины','Азоксистробин|Пираклостробин|Пикоксистробин|Трифлоксистробин|Флуоксастробин|Метоминостробин|Димоксистробин|Крезоксим-метил|azoxystrobin|pyraclostrobin|trifloxystrobin|kresoxim-methyl|fluoxastrobin');
family('FRAC 11','Другие ингибиторы QoI','Фамоксадон|Фенамидон|fenamidone|mandestrobin');
family('FRAC 3','Имидазолы','Имазалил|Прохлораз|Трифлумизол|triflumizole|imazalil');
family('FRAC 7','Ингибиторы сукцинатдегидрогеназы (SDHI)','Флуксапироксад|Флуопирам|Боскалид|Биксафен|Бензовиндифлупир|Пидифлуметофен|Пентиопирад|Инпирфлуксам|Седаксан|Флуиндапир|Изопиразам|Пенфлуфен|Циклобутрифлурам|Изофетамид|Изофлуципрам|Карбоксин|Флутоланил|Фураметпир|isofetamid|boscalid|fluxapyroxad|fluopyram|benzovindiflupyr|penthiopyrad|pydiflumetofen|flutolanil');
family('FRAC 1','Бензимидазолы','Карбендазим|Беномил|Тиабендазол|thiabendazole');
family('FRAC 1','Тиофанаты','Тиофанат-метил|thiophanate-methyl');
family('FRAC 2','Дикарбоксимиды','Ипродион|Процимидон|iprodione');
family('FRAC 4','Фениламиды','Металаксил|Металаксил-М|Мефеноксам|metalaxyl|metalaxyl-M|metalaxyl-M and S|metalaxyl-M and S-isomer|mefenoxam');
family('FRAC 5','Амины','Спироксамин|Фенпропидин|Фенпропиморф|Тридеморф');
family('FRAC 9','Анилинопиримидины','Ципродинил|Пириметанил|cyprodinil|pyrimethanil');
family('FRAC 12','Фенилпирролы','Флудиоксонил|fludioxonil');
family('FRAC 13','Аза-нафталины','Проквиназид|Хиноксифен|quinoxyfen');
family('FRAC 17','Гидроксианилиды','Фенгексамид|fenhexamid');
family('FRAC 19','Полиоксины','Полиоксин D|polyoxin D zinc salt');
family('FRAC 3','Пиперазины','triforine');
family('FRAC 22','Тиазолкарбоксамиды','Этабоксам|ethaboxam');
family('FRAC 24','Гексопиранозильные антибиотики','kasugamycin|Касугамицин');
family('FRAC 48','Полиены','Натамицин|natamycin');
family('FRAC P05','Антрахиноновые элиситоры','Reynoutria sachalinensis extract');
family('FRAC U12','Гуанидины','dodine|Додин');
family('FRAC 20','Фенилмочевины','Пенцикурон');
family('FRAC 30','Оловоорганические соединения','Фентин-гидроксид');
family('FRAC P04','Полисахаридные элиситоры','Ламинарин');
family('FRAC U06','Фенилацетамиды','Цифлуфенамид');
family('FRAC U13','Цианометилентиазолидины','Флутианил|flutianil');
family('FRAC 21','Ингибиторы QiI','Фенпикоксамид|Циазофамид|cyazofamid|Амисульбром|amisulbrom');
family('FRAC 22','Бензамиды','Зоксамид|zoxamide');
family('FRAC 27','Цианоацетамидоксимы','Цимоксанил|cymoxanil');
family('FRAC 28','Карбаматы','Пропамокарб|Пропамокарб гидрохлорид|propamocarb hydrochloride|propamocarb');
family('FRAC 29','Разобщители окислительного фосфорилирования','Флуазинам|fluazinam');
family('FRAC 40','Амиды карбоновых кислот (CAA)','Диметоморф|Мандипропамид|dimethomorph|mandipropamid|Валифеналат');
family('FRAC 43','Бензамиды','Флуопиколид|fluopicolide');
family('FRAC 45','Ингибиторы QoSI','Аметоктрадин|ametoctradin');
family('FRAC 49','Ингибиторы OSBPI','Оксатиапипролин|oxathiapiprolin');
family('FRAC 50','Арилфенилкетоны','Метрафенон|metrafenone|pyriofenone');
family('FRAC U17','Тетразолилоксимы','Пикарбутразокс');
family('FRAC M01','Соединения меди','Гидроксид меди|Хлорокись меди|Сульфат меди|copper sulphate|tri-basic copper sulphate|Соединения меди|Меди гидроксид|Меди хлорокись|copper octanoate|copper hydroxide|copper oxychloride|copper sulfate');
family('FRAC M02','Сера и неорганические полисульфиды','Сера|Полисульфид кальция|calcium polysulphide|sulfur');
family('FRAC M03','Дитиокарбаматы и родственные соединения','Манкоцеб|Тирам|Метирам|Цирам|Цинеб|mancozeb|thiram|ziram');
family('FRAC M04','Фталимиды','Каптан|Фолпет|captan|folpet');
family('FRAC M05','Хлоронитрилы','Хлороталонил|chlorothalonil');
family('FRAC P07','Фосфонаты','Фосфонаты|Фосфит калия|Фосфонаты калия|Фосэтил алюминия|fosetyl al|mono- and di-potassium salts of phosphorous acid|mono- and dibasic sodium, potassium and ammonium phosphites');

family('IRAC 3A','Пиретроиды и пиретрины','Лямбда-цигалотрин|Гамма-цигалотрин|Циперметрин|Альфа-циперметрин|Бета-циперметрин|Зета-циперметрин|Бифентрин|Бета-цифлутрин|Перметрин|Дельтаметрин|Эсфенвалерат|Фенвалерат|Фенпропатрин|Пиретрины|Цифлутрин|Тефлутрин|Тау-флювалинат|Этофенпрокс|pyrethrins|bifenthrin|lambda-cyhalothrin|fenpropathrin|deltamethrin|permethrin|cyfluthrin|beta-cyfluthrin|tau-fluvalinate|zeta-cypermethrin');
family('IRAC 4A','Неоникотиноиды','Тиаметоксам|Имидаклоприд|Ацетамиприд|Клотианидин|Динотефуран|Тиаклоприд|Нитенпирам|thiamethoxam|imidacloprid|acetamiprid|clothianidin|dinotefuran|thiacloprid');
family('IRAC 4C','Сульфоксимины','Сульфоксафлор|sulfoxaflor');
family('IRAC 4D','Бутенолиды','Флупирадифурон|flupyradifurone');
family('IRAC 28','Диамиды','Хлорантранилипрол|Циантранилипрол|Тетранилипрол|Цикланилипрол|Флубендиамид|cyclaniliprole|chlorantraniliprole|cyantraniliprole|tetraniliprole|flubendiamide');
family('IRAC 1A','Карбаматы','Карбарил|Метиокарб|Фуратиокарб|Метомил|Оксамил|Форметанат|Карбофуран|Алдикарб|Пиримикарб|carbaryl|methomyl|oxamyl');
family('IRAC 1B','Фосфорорганические соединения','Хлорпирифос|Диметоат|Малатион|Ацефат|Тербуфос|Фосмет|Форат|Фозалон|Фенитротион|Диазинон|Пиримифос-метил|Азинфос-метил|Налед|naled|Тебупиримфос|Профенофос|phosmet|acephate|chlorpyrifos|malathion|dimethoate');
family('IRAC 2B','Фенилпиразолы','Фипронил|fipronil');
family('IRAC 5','Спинозины','Спиносад|Спинеторам|spinosad|spinetoram');
family('IRAC 6','Авермектины и милбемицины','Абамектин|Эмамектин бензоат|Эмамектина бензоат|Милбемектин|abamectin|emamectin benzoate');
family('IRAC 7C','Аналоги ювенильного гормона','Пирипроксифен|pyriproxyfen');
family('IRAC 9B','Производные пиридина','Пиметрозин|Пирифлухиназон|pymetrozine|pyrifluquinazon');
family('IRAC 9D','Пиропены','Афидопиропен|afidopyropen');
family('IRAC 10A','Ингибиторы роста клещей','Гекситиазокс|Клофентезин|hexythiazox|clofentezine');
family('IRAC 10B','Ингибиторы роста клещей','Этоксазол|etoxazole');
family('IRAC 13','Пирролы','Хлорфенапир|chlorfenapyr');
family('IRAC 15','Бензоилмочевины','Новалурон|Люфенурон|Дифлубензурон|Тефлубензурон|novaluron|diflubenzuron|lufenuron');
family('IRAC 16','Ингибиторы биосинтеза хитина','Бупрофезин|buprofezin');
family('IRAC 18','Диацилгидразины','Метоксифенозид|Тебуфенозид|methoxyfenozide|tebufenozide');
family('IRAC 20B','Ингибиторы комплекса III','Ацеквиноцил|acequinocyl');
family('IRAC 20D','Ингибиторы комплекса III','Бифеназат|bifenazate');
family('IRAC 21A','Ингибиторы комплекса I (METI)','Пиридабен|Толфенпирад|Фенпироксимат|Феназахин|fenazaquin|fenpyroximate|tolfenpyrad|pyridaben');
family('IRAC 22A','Оксадиазины','Индоксакарб|indoxacarb');
family('IRAC 22B','Семикарбазоны','Метафлумизон|metaflumizone');
family('IRAC 23','Производные тетроновой и тетрамовой кислот','Спиротетрамат|Спиродиклофен|Спиромесифен|Спиромезифен|spirotetramat|spirodiclofen|spiromesifen');
family('IRAC 29','Модуляторы хордотональных органов','Флоникамид|flonicamid');
family('IRAC 30','Изоксазолины','Изоциклосерам|isocycloseram');

family('IRAC 8F','Источники метилизотиоцианата','Метам-натрий|Метам-калий|metam sodium|Дазомет');
family('IRAC 12B','Оловоорганические акарициды','Фенбутатиноксид|fenbutatin oxide');
family('IRAC 30','Мета-диамиды','broflanilide|Брофланилид');
family('IRAC 8A','Алкилгалогениды','Бромистый метил|1,3-дихлорпропен');
family('IRAC 8B','Фумиганты','Хлорпикрин');
family('IRAC 11A','Бактериальные агенты','Bacillus thuringiensis');
family('IRAC 25A','Производные бета-кетонитрилов','Цифлуметофен|cyflumetofen');
family('IRAC 31','Бакуловирусы','Cydia pomonella granulovirus|Autographa californica nucleopolyhedrovirus|Autographa californica nucleopolyhedrovirus FV11');
family('IRAC 32','Пептиды','GS-omega/kappa-Hxtx-Hv1a');
family('IRAC UN','Механизм действия не установлен','Пиридалил|Азадирахтин|azadirachtin|pyridalyl');
family('IRAC UNB','Бактериальные агенты','Burkholderia rinojensis');
family('IRAC UNF','Грибные агенты','Beauveria bassiana');
family('IRAC UNM','Физическое действие','Минеральное масло|mineral oil');
// Descriptive groups only when the source names a material but no RAC code is assigned here.
family('Растительные компоненты','Масла','canola oil|cold pressed orange oil|garlic oil|Масло чайного дерева|Масло розмарина|Масло перечной мяты|neem oil');
family('Растительные компоненты','Капсаициноиды','capsaicin');
family('Соли','Соли жирных кислот','Калийные соли жирных кислот|Калиевые соли жирных кислот|potassium salts of fatty acids');
family('Минеральные вещества','Гидрокарбонаты','potassium bicarbonate|Гидрокарбонат калия');
family('Минеральные вещества','Каолин','каолин|kaolin');
family('Минеральные вещества','Фосфаты','ferric phosphate|Фосфат железа');
family('Органические кислоты','Карбоновые кислоты','Лимонная кислота|Молочная кислота|Citric and lactic acid|Уксусная кислота');
family('Окислители','Пероксиды и пероксикислоты','peroxyacetic acid|hydrogen peroxide');
family('Полисахариды','Хитозан','Хитозан|chitosan');
family('Макроциклические лактоны','Авермектины','Аверсектин С|Аверсектин C');
family('FRAC BM02','Грибные агенты','Coniothyrium minitans');
// A genus identifies the biological agent, not necessarily its strain's MoA.
for (const genus of ['Bacillus','Pseudomonas','Streptomyces','Burkholderia','Azotobacter','Agrobacterium','Chromobacterium','Serratia'])
  family('Бактерии',genus,genus);
for (const genus of ['Trichoderma','Beauveria','Gliocladium','Metarhizium','Clonostachys','Glomus'])
  family('Грибы',genus,genus);
function lookup(key) {
  const known = dictionary.get(key);
  if (known) return known;
  if (/^\d+(?:\.\d+)?% mineral oil$/.test(key)) return dictionary.get('mineral oil');
  const microbe=key.match(/^(bacillus thuringiensis|beauveria bassiana|burkholderia rinojensis|bacillus|pseudomonas|streptomyces|burkholderia|azotobacter|agrobacterium|chromobacterium|serratia|trichoderma|beauveria|gliocladium|metarhizium|clonostachys|glomus)(?:\s|,)/);
  if (microbe && !key.includes(' + ')) return dictionary.get(microbe[1]);
}

const collate = new Intl.Collator('ru', {numeric:true, sensitivity:'base'});
const safener = /^(?:антидот(?:\s|-)|мефенпир-диэтил$|клоквинтосет-мексил$|изоксадифен-этил$|ципросульфамид$|фурилазол$)/iu;

function classify(name, ingredients, preferred) {
  if(isTrialProgram(ingredients))return {name,ingredients,program:true,
    label:'Программа обработок',block:4,key:'',count:0,form:0};
  const active = ingredients.filter(n => !safener.test(n)).flatMap(n=>{
    // Some source tables list several compounds in a single text field.
    // Split for display grouping only if every part is explicitly recognised.
    const parts = n.split(/\s*\/\s*|,\s+/);
    return parts.length>1 && parts.every(p=>dictionary.has(normalize(p))) ? parts : [n];
  });
  const groups = new Set();
  const unknown = [];
  for (const substance of active) {
    const key = normalize(substance).split(' (')[0];
    const group = lookup(key);
    if (group) groups.add(group);
    else unknown.push(substance);
  }
  const sorted = [...groups].sort((a,b) => a.rank-b.rank);
  const mixed = sorted.length>1;
  const families = sorted.map(g=>g.label);
  if (unknown.length || !active.length) families.push('Класс не подтверждён'+(unknown.length && sorted.length ? ' · '+unknown.join(', ') : ''));
  const form = /малолетуч/iu.test(name) ? 0 : /эфир/iu.test(name) ? 1 : 2;
  const relevant = sorted.some(g=>g.system===preferred || (preferred==='HRAC' && g.system==='Гербициды'));
  const block = unknown.length || !active.length ? 3 : mixed ? 2 : relevant ? 0 : 1;
  const key = sorted.map(g=>String(g.rank).padStart(3,'0')).join('/');
  return {name, ingredients, label:families.join(' + '), block, key, count:active.length, form};
}

// Preserve the original ingredients for exact registry matching. Safeners and
// specific salt/ester names are ignored only for family placement.
export function organizeColumns(table) {
  // Case variants can occur in disjoint rows of the same catalogue. Keep
  // both columns if any row has observations or reviews under both spellings.
  const canonical = new Map();
  table.columns = table.columns.filter(name=>{
    const key=name.toLowerCase();
    const other=canonical.get(key);
    if (!other) { canonical.set(key,name); return true; }
    if (table.rows.some(row=>row.pairs.has(name) && row.pairs.has(other))) return true;
    for (const row of table.rows) if (row.pairs.has(name)) {
      row.pairs.set(other,row.pairs.get(name));
      row.pairs.delete(name);
    }
    return false;
  });
  const ingredients = new Map();
  for (const row of table.rows) for (const [name,pair] of row.pairs) {
    if (pair.ingredients && !ingredients.has(name)) ingredients.set(name,pair.ingredients);
  }
  const preferred = table.heading==='Болезнь' ? 'FRAC' : table.heading==='Вредитель' ? 'IRAC' : 'HRAC';
  const items = table.columns.map(name=>classify(name,ingredients.get(name) || [name],preferred));
  items.sort((a,b) => a.block-b.block || collate.compare(a.key,b.key) ||
    a.count-b.count || a.form-b.form || collate.compare(a.name,b.name));
  table.columns = items.map(item=>item.name);
  table.headers = new Map(items.map(item=>[item.name,item]));
}

export function headerLines({name,ingredients}) {
  const compact = part => part.replace(/^мцпа/iu,'МЦПА').replace(/^2,4-д/iu,'2,4-Д').replace(/^антидот\s*[-:]?\s*/iu,'ант. ')
    .replace(/\(сложный 2-этилгексиловый эфир\)/iu,'(сл. 2-ЭГЭ)').replace(/\(2-этилгексиловый эфир\)/iu,'(2-ЭГЭ)')
    .replace(/диметиламинная соль/iu,'ДМА').replace(/малолетучие эфиры/iu,'МЛЭ')
    .replace(/малолетучий эфир/iu,'МЛЭ').replace(/форма не уточнена/iu,'форма н/у');
  const clip = (s,n) => s.length<=n ? s : s.slice(0,n-1).trimEnd()+'…';
  if (ingredients.length===1) {
    const single = compact(name);
    if (single.length<=20) return [single];
    const head = single.slice(0,19);
    const separator = Math.max(head.lastIndexOf(' '),head.lastIndexOf('-'));
    const pos = separator>=4 ? separator+1 : 19;
    return [head.slice(0,pos).trimEnd(),clip(single.slice(pos).trimStart(),19)];
  }
  const extra = ingredients.length>2 ? ' + '+(ingredients.length-2) : '';
  return [clip(compact(ingredients[0]),17)+' +', clip(compact(ingredients[1]),19-extra.length)+extra];
}
