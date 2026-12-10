/* ============================================================================
 *  enrich.js — полная версия годового прогноза: упайи, цвета, удачные даты,
 *  аштакаварга и тексты панчанги. Всё считается от карты (даша, дом, достоинство,
 *  гочара, тара, титхи), а не из заготовленных «предсказаний на всех».
 *  Демо использует только monthTeaser.
 * ========================================================================== */
(function (root) {
  'use strict';
  var F = root.Forecast, I = root.Interp;

  var SPHERE_K = {
    money: ['Jupiter', 'Mercury', 'Venus'],
    love:  ['Venus', 'Jupiter'],
    move:  ['Moon', 'Mercury', 'Mars'],
    start: ['Sun', 'Jupiter', 'Mars']
  };
  var SPHERE_TITLE = {
    money: 'Деньги', love: 'Отношения', move: 'Переезд', start: 'Начинания'
  };
  var SPHERE_ORDER = ['money', 'love', 'move', 'start'];
  var VARA_LORD = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  var TARA_NAME = ['Джанма', 'Сампат', 'Випат', 'Кшема', 'Пратьяк', 'Садхана', 'Найдхана', 'Митра', 'Атимитра'];
  var TARA_SCORE = [0, 2, -2, 2, -2, 2, -2, 2, 2];
  var MONTH_GEN = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
  var DOW_ABBR = ['вс','пн','вт','ср','чт','пт','сб'];
  var LOW = { Sun:'sun', Moon:'moon', Mars:'mars', Mercury:'mercury', Jupiter:'jupiter', Venus:'venus', Saturn:'saturn', Rahu:'rahu', Ketu:'ketu' };

  // пороги подобраны по распределению баллов (см. комментарий у scoreDay)
  var SCORE_GOOD = 5;
  var SCORE_MILD = 3;

  var COLORS = {
    Sun:     { title: 'красный, медно-золотой, шафран', hex: '#c41d21', ink: '#ffffff' },
    Moon:    { title: 'белый, молочный, серебристый',   hex: '#f3f0e8', ink: '#2b2118' },
    Mars:    { title: 'алый, коралловый, красно-оранжевый', hex: '#e24b32', ink: '#ffffff' },
    Mercury: { title: 'зелёный, травяной, изумрудный',  hex: '#1f9e63', ink: '#ffffff' },
    Jupiter: { title: 'жёлтый, золотистый, шафрановый', hex: '#e0b322', ink: '#2b2118' },
    Venus:   { title: 'белый, розовый, кремовый',       hex: '#f3c1d8', ink: '#2b2118' },
    Saturn:  { title: 'тёмно-синий, индиго, чёрный',    hex: '#1a3fa0', ink: '#ffffff' },
    Rahu:    { title: 'дымчатый, серый, электрик',      hex: '#5c6b7a', ink: '#ffffff' },
    Ketu:    { title: 'пепельно-коричневый, серо-дымчатый', hex: '#8d7348', ink: '#ffffff' }
  };

  var UPAYA = {
    Sun:     { day: 'воскресеньям', deity: 'Сурья', daan: 'пшеницу, медь или красную ткань — на восходе, тому, кто нуждается', gem: 'рубин' },
    Moon:    { day: 'понедельникам', deity: 'Чандра и Богиня-Мать', daan: 'рис, молоко или белую ткань', gem: 'жемчуг' },
    Mars:    { day: 'вторникам', deity: 'Хануман', daan: 'красную чечевицу или медь', gem: 'красный коралл' },
    Mercury: { day: 'средам', deity: 'Вишну', daan: 'зелёный маш, зелёную ткань или книгу', gem: 'изумруд' },
    Jupiter: { day: 'четвергам', deity: 'Брихаспати', daan: 'жёлтые сладости, куркуму или книгу — учителю и в храм', gem: 'жёлтый сапфир' },
    Venus:   { day: 'пятницам', deity: 'Лакшми', daan: 'белые цветы, сахар или благовоние', gem: 'бриллиант (горный хрусталь — мягкая замена)' },
    Saturn:  { day: 'субботам', deity: 'Шани', daan: 'чёрный кунжут, горчичное масло и, главное, живую помощь пожилым и нуждающимся', gem: 'синий сапфир' },
    Rahu:    { day: 'субботам', deity: 'Дурга', daan: 'кокос или дымчатую ткань; меру в желаниях держите сами', gem: 'гессонит (гомеда)' },
    Ketu:    { day: 'вторникам и субботам', deity: 'Ганеша', daan: 'пёструю ткань или помощь тем, кто остался без опоры, и животным', gem: 'кошачий глаз' }
  };

  var HOUSE_NOTE = {
    1: 'Берегите тело и режим дня: планета говорит через самочувствие.',
    2: 'Следите за речью и семейной казной — здесь кармичны слово и трата.',
    3: 'Сила копится в маленьких ежедневных усилиях и в поддержке близких.',
    4: 'Опора — дом и внутренний покой: наведите тишину там, где живёте.',
    5: 'Питайте разум, творчество и детей: щедрость сердца возвращается удачей.',
    6: 'Нагрузка, долги и здоровье смягчаются ровным трудом и служением, а не борьбой на износ.',
    7: 'Планета просит такта в союзе: мягкое слово лечит больше, чем победа в споре.',
    8: 'Не торопите чужие ресурсы и тайные дела; лучше честность и умеренность.',
    9: 'Удачи прибавляется через учителя, благодарность и широту взгляда.',
    10: 'Статус растёт из ответственности: делайте дело чисто, без погони за блеском.',
    11: 'Желания исполняются через круг людей — будьте тем, кто отдаёт первым.',
    12: 'Расходы и уединение становятся благом, если в них есть тишина, а не бегство.'
  };

  var NAK_UPAYA = [
    { deity: 'Ашвини Кумары', line: 'врачи богов. В дни своей накшатры хорошо начинать лечение, помогать в дороге и делиться простой чистой пищей.' },
    { deity: 'Яма', line: 'хранитель закона. Уместны сдержанность, исполнение обещаний и тихая помощь тому, кто несёт тяжёлую ношу.' },
    { deity: 'Агни', line: 'огонь. Поддержите живой огонь — лампаду или свечу — и поделитесь тёплой едой.' },
    { deity: 'Брахма-Праджапати', line: 'творец. Благоприятны забота о семье, цветы и благодарность за плодородие жизни.' },
    { deity: 'Сома', line: 'Луна. Берегите сон и ум, предлагайте молоко или рис и не перегружайте чувства.' },
    { deity: 'Рудра', line: 'грозный и милостивый. Хороши охлаждение гнева, вода и короткая молитва о защите.' },
    { deity: 'Адити', line: 'мать богов. Уместны забота о матери и старших, возвращение к доброй привычке и мягкость.' },
    { deity: 'Брихаспати', line: 'наставник богов. Поднесите жёлтые цветы или угощение учителю, почитайте знание.' },
    { deity: 'Наги', line: 'змеиные хранители. Полезны спокойствие речи, отказ от резких слов и тихое подношение у воды.' },
    { deity: 'Питри', line: 'предки. Вспомните ушедших добрым словом, поставьте лампаду и сделайте что-то полезное для рода.' },
    { deity: 'Бхага', line: 'податель доли и радости. Уместны щедрость, творчество и благодарность за то, что уже есть.' },
    { deity: 'Арьяман', line: 'покровитель союзов. Поддержите честное слово в семье и дружбе, соберите близких за столом.' },
    { deity: 'Савитар', line: 'солнечный вдохновитель. Хороши ранний подъём, работа руками и ясное завершение начатого.' },
    { deity: 'Тваштар', line: 'небесный мастер. Уместны ремесло, порядок в делах и аккуратность в том, что вы создаёте.' },
    { deity: 'Ваю', line: 'ветер. Полезны прогулка на воздухе, прямой честный разговор и свобода от лишних обязательств.' },
    { deity: 'Индра и Агни', line: 'сила и огонь цели. Хорошо доводить начатое, не распыляться и делиться плодом.' },
    { deity: 'Митра', line: 'друг и хранитель договоров. Уместны верность слову, примирение и дружеская помощь.' },
    { deity: 'Индра', line: 'царь богов. Полезны ответственность за своих, защита слабого и отказ от пустой гордости.' },
    { deity: 'Ниррити', line: 'богиня завершения. Хорошо отпускать старое, наводить чистоту и не цепляться за отжившее.' },
    { deity: 'Апах', line: 'воды. Уместны омовение, вода в дар и мягкость в чувствах.' },
    { deity: 'Вишведевы', line: 'всебоги. Полезна молитва «во благо всех», гостеприимство и один бескорыстный шаг.' },
    { deity: 'Вишну', line: 'вседержитель. Хороши слушание мудрого слова, порядок и служение тому, что больше личной выгоды.' },
    { deity: 'Васу', line: 'божества достатка и ритма. Уместны мантра или музыка, щедрость и ровный распорядок.' },
    { deity: 'Варуна', line: 'хранитель вод и обетов. Полезны чистота, исполнение обета и честность с самим собой.' },
    { deity: 'Аджа Экапад', line: 'огонь подвижничества. Уместны умеренность, сосредоточенность и одна ясная цель.' },
    { deity: 'Ахирбудхнья', line: 'змей глубин. Хороши тишина, глубина вместо суеты и забота о сне.' },
    { deity: 'Пушан', line: 'пастырь путей. Уместны помощь в дороге, забота о тех, кто рядом, и спокойное завершение дел.' }
  ];

  function joinRu(arr) {
    if (!arr.length) return '';
    if (arr.length === 1) return String(arr[0]);
    if (arr.length === 2) return arr[0] + ' и ' + arr[1];
    return arr.slice(0, -1).join(', ') + ' и ' + arr[arr.length - 1];
  }
  function monthKey(m) {
    var dt = new Date(m.midMs);
    return dt.getUTCFullYear() + '-' + dt.getUTCMonth();
  }
  function taraIndex(birthNak, dayNak) {
    return ((dayNak - birthNak + 27) % 27) % 9;
  }
  function taraOf(birthNak, dayNak) {
    var t = taraIndex(birthNak, dayNak);
    return { index: t, name: TARA_NAME[t], good: TARA_SCORE[t] > 0, bad: TARA_SCORE[t] < 0 };
  }
  function ensureG(chart, day) {
    if (day.g) return;
    day.g = {};
    F.PLANETS9.forEach(function (k) { day.g[k] = F.gocharaRow(k, day.ms, chart.moonSign).good; });
  }

  /* Балл дня для сферы. Слагаемые — только то, что считается по карте и панчанге:
   * день недели управителя сферы, гочара Луны и планет сферы, тара от натальной
   * накшатры, пустая титхи (рикта), карана Вишти, Саде-сати месяца.
   * Типичный диапазон примерно от −12 до +10; «удачный» день — от SCORE_GOOD. */
  function scoreDay(chart, m, day, sph) {
    ensureG(chart, day);
    var s = 0;
    var ks = SPHERE_K[sph];
    if (ks.indexOf(VARA_LORD[day.varaIndex]) !== -1) s += 2;
    s += day.g.Moon ? 2 : -1;
    s += TARA_SCORE[taraIndex(chart.moonNak, day.nakIndex)];
    var t = (day.tithiIndex % 15) + 1;
    if (t === 4 || t === 9 || t === 14) s -= 2;
    else s += 1;
    if (day.vishti) s -= 2;
    ks.forEach(function (k) { if (k !== 'Moon') s += day.g[k] ? 1 : -1; });
    if (m && m.sade && m.sade.active) s += (sph === 'love') ? -1 : -2;
    else if (m && m.sade && m.sade.small) s -= 1;
    return s;
  }

  function rankDays(chart, m, days, sph) {
    var ranked = (days || []).map(function (d) {
      return { day: d, score: scoreDay(chart, m, d, sph) };
    });
    ranked.sort(function (a, b) { return b.score - a.score || a.day.d - b.day.d; });
    return ranked;
  }
  function takeKind(ranked) {
    var good = ranked.filter(function (x) { return x.score >= SCORE_GOOD; }).slice(0, 3);
    if (good.length) return { kind: 'good', items: good };
    var mild = ranked.filter(function (x) { return x.score >= SCORE_MILD; }).slice(0, 2);
    if (mild.length) return { kind: 'mild', items: mild };
    return { kind: 'none', items: [] };
  }
  function formatDays(items) {
    var groups = [];
    items.slice().sort(function (a, b) { return a.day.ms - b.day.ms; }).forEach(function (it) {
      var d = it.day;
      var last = groups[groups.length - 1];
      var label = d.d + ' (' + DOW_ABBR[d.varaIndex] + ')';
      if (!last || last.m !== d.m || last.y !== d.y) groups.push({ y: d.y, m: d.m, parts: [label] });
      else last.parts.push(label);
    });
    return joinRu(groups.map(function (g) { return joinRu(g.parts) + ' ' + MONTH_GEN[g.m - 1]; }));
  }
  function formatMonthDays(items) {
    var sorted = items.slice().sort(function (a, b) { return a.day.d - b.day.d; });
    return joinRu(sorted.map(function (it) {
      return it.day.d + ' (' + DOW_ABBR[it.day.varaIndex] + ')';
    }));
  }
  function spherePhrase(pack) {
    if (pack.kind === 'good') return formatMonthDays(pack.items);
    if (pack.kind === 'mild') return 'без яркого окна, спокойнее ' + formatMonthDays(pack.items);
    return 'яркого окна нет';
  }

  function yearBest(chart, months, dayMap, sph, limit) {
    var all = [];
    months.forEach(function (m) {
      var days = dayMap[monthKey(m)] || [];
      days.forEach(function (d) { all.push({ day: d, score: scoreDay(chart, m, d, sph) }); });
    });
    all.sort(function (a, b) { return b.score - a.score || a.day.ms - b.day.ms; });
    var out = [], per = {};
    for (var i = 0; i < all.length && out.length < limit; i++) {
      if (all[i].score < SCORE_GOOD) break;
      var mk = all[i].day.y + '-' + all[i].day.m;
      if ((per[mk] || 0) >= 2) continue;
      per[mk] = (per[mk] || 0) + 1;
      out.push(all[i]);
    }
    out.sort(function (a, b) { return a.day.ms - b.day.ms; });
    return out;
  }

  function calendarWithDates(chart, months, dayMap) {
    var lines = I.practicalCalendar(chart, months).slice();
    if (!dayMap) return lines;
    var si = 0;
    for (var i = 0; i < lines.length; i++) {
      if (lines[i].indexOf('— Для ') === 0 && si < SPHERE_ORDER.length) {
        var best = yearBest(chart, months, dayMap, SPHERE_ORDER[si], 6);
        if (best.length) lines[i] += ' Удачные даты: ' + formatDays(best) + '.';
        si++;
      }
    }
    return lines;
  }

  function luckySection(chart, months, dayMap) {
    var intro = ['Удачная дата здесь — не лотерея и не «счастливое число». День получает балл, только если сходятся опоры вашей карты: день недели планеты этой сферы, добрая тара от накшатры вашей Луны (' +
      chart.moonNakName + '), титхи не из пустых (рикта — 4-я, 9-я и 14-я лунные сутки), карана не Вишти и Луна в хорошем гочаре от вашей Луны. В месяцы Саде-сати планка выше, поэтому ярких окон меньше — так и должно быть.'];
    var spheres = SPHERE_ORDER.map(function (sph) {
      var best = dayMap ? yearBest(chart, months, dayMap, sph, 6) : [];
      return { title: SPHERE_TITLE[sph], text: best.length ? formatDays(best) : 'в этом сочетании ярких дат года нет — смотрите более ровные дни внутри месяцев и не форсируйте сферу.' };
    });
    var byMonth = months.map(function (m) {
      var days = dayMap ? (dayMap[monthKey(m)] || []) : [];
      var bits = SPHERE_ORDER.map(function (sph) {
        var pack = takeKind(rankDays(chart, m, days, sph));
        return SPHERE_TITLE[sph] + ' — ' + spherePhrase(pack);
      });
      return { name: m.name, text: bits.join('. ') + '.' };
    });
    return { intro: intro, spheres: spheres, months: byMonth };
  }

  function monthLuckyLine(chart, m, days) {
    if (!days || !days.length) return '';
    var bits = SPHERE_ORDER.map(function (sph) {
      return SPHERE_TITLE[sph] + ' — ' + spherePhrase(takeKind(rankDays(chart, m, days, sph)));
    });
    return 'Удачные даты месяца. ' + bits.join('. ') + '.';
  }

  function monthColorLine(chart, m) {
    var col = COLORS[m.prat];
    var h = I.houseOf(chart, m.prat);
    var s = 'Цвет месяца — цвет пратьянтары ' + I.SIG[m.prat].who + ': ' + col.title +
      '. ' + I.SIG[m.prat].who + ' у вас в ' + h + '-м доме (' + I.HOUSE_THEME[h] +
      '), поэтому оттенок уместен в одежде и дома, когда вы занимаетесь этими темами.';
    if (m.sade && m.sade.active) s += ' По субботам добавьте тёмно-синий или индиго — цвет Шани: не как траур, а как знак дисциплины.';
    return s;
  }
  function monthExtras(chart, m, days) {
    var lines = [monthColorLine(chart, m)];
    var lucky = monthLuckyLine(chart, m, days);
    if (lucky) lines.push(lucky);
    return lines;
  }

  function pickTransit(chart, m) {
    var preferGood = ['Jupiter', 'Venus', 'Mercury', 'Sun', 'Mars'];
    var preferBad = ['Saturn', 'Mars', 'Rahu', 'Sun', 'Mercury'];
    var good = null, bad = null;
    preferGood.forEach(function (k) {
      if (good) return;
      var g = F.gocharaRow(k, m.midMs, chart.moonSign);
      if (g.good) good = g;
    });
    preferBad.forEach(function (k) {
      if (bad) return;
      var g = F.gocharaRow(k, m.midMs, chart.moonSign);
      if (!g.good) bad = g;
    });
    return { good: good, bad: bad };
  }
  function monthTeaser(chart, m) {
    var h = I.houseOf(chart, m.prat);
    var out = ['Тон месяца задаёт пратьянтара ' + I.SIG[m.prat].who + ' — дни ' + I.SIG[m.prat].theme +
      '. В вашей карте ' + I.SIG[m.prat].who + ' занимает ' + h + '-й дом (' + I.HOUSE_THEME[h] + ').'];
    var gb = pickTransit(chart, m);
    var bits = [];
    if (gb.good) bits.push(gb.good.ru + ' поддерживает (' + gb.good.house + '-й от Луны)');
    if (gb.bad) bits.push(gb.bad.ru + ' просит осторожности (' + gb.bad.house + '-й от Луны)');
    if (m.sade && m.sade.active) bits.push('Саде-сати, ' + m.sade.phase);
    else if (m.sade && m.sade.small) bits.push(m.sade.small);
    var sp = I.monthSpheres(chart, m);
    var tail = '';
    if (sp.good.length) tail = ' Ближе удача для ' + sp.good[0] + '.';
    else if (sp.bad.length) tail = ' Осторожнее со сферой ' + sp.bad[0] + '.';
    if (bits.length) out.push(bits.join('; ') + '.' + tail);
    else if (tail) out.push(tail.trim());
    return out;
  }

  function pushPlanet(list, planet, reason, pri) {
    var f = null;
    for (var i = 0; i < list.length; i++) if (list[i].planet === planet) f = list[i];
    if (!f) list.push({ planet: planet, reasons: [reason], pri: pri });
    else {
      if (f.reasons.indexOf(reason) === -1) f.reasons.push(reason);
      if (pri < f.pri) f.pri = pri;
    }
  }
  function dignityNote(chart, planet) {
    var D = root.AstroData && root.AstroData.DIGNITY;
    if (!D || !D[LOW[planet]]) return '';
    var d = D[LOW[planet]];
    var s = F.signIdx(chart.pos[planet]);
    if (d.exalt && d.exalt[0] === s) return 'Планета в экзальтации: упайя не «чинит» её, а помогает держать силу спокойно.';
    if (d.debil && d.debil[0] === s) return 'Планета в падении: поддержка здесь особенно уместна — мягко, без фанатизма.';
    if (d.own && d.own.indexOf(s) !== -1) return 'Планета в своей обители: это опора карты, её стоит питать регулярно.';
    return '';
  }
  function isDebilitated(chart, planet) {
    var D = root.AstroData && root.AstroData.DIGNITY;
    if (!D || !D[LOW[planet]] || !D[LOW[planet]].debil) return false;
    return F.signIdx(chart.pos[planet]) === D[LOW[planet]].debil[0];
  }
  function lordOfHouse(chart, houseNum) {
    return F.SIGN_LORD[(chart.lagnaSign + houseNum - 1) % 12];
  }
  function upayaPlan(chart, months) {
    var list = [];
    if (months.some(function (m) { return m.sade && m.sade.active; })) {
      pushPlanet(list, 'Saturn', 'идёт Саде-сати — Шани просит уважения и служения', 0);
    }
    pushPlanet(list, F.SIGN_LORD[chart.lagnaSign], 'управитель Лагны — опора жизненной силы', 1);
    var seenMaha = [];
    months.forEach(function (m) {
      if (seenMaha.indexOf(m.maha) !== -1) return;
      seenMaha.push(m.maha);
      pushPlanet(list, m.maha, seenMaha.length === 1
        ? 'управитель махадаши, с которой начинается год'
        : 'махадаша, которая включается в течение года', 2);
    });
    F.PLANETS9.forEach(function (p) {
      if (isDebilitated(chart, p)) pushPlanet(list, p, 'планета в падении — её темы нуждаются в мягкой поддержке', 3);
    });
    pushPlanet(list, lordOfHouse(chart, 6), 'управитель 6-го дома — долги, нагрузка и здоровье', 4);
    list.sort(function (a, b) { return a.pri - b.pri; });
    return list.slice(0, 5);
  }
  function sadhanaParagraph(planet) {
    var s = I.SADHANA[planet];
    var u = UPAYA[planet];
    return 'Мантра ' + s.deity + ': «' + s.ru + '» (' + s.mantra + '). Читайте 108 раз, лицом на ' + s.face +
      ', по ' + u.day + '; чётки — ' + s.mala + '. Лучшее время — ' + s.phase + '. Это даёт: ' + s.aim + '.';
  }
  function upayaSection(chart, months, dayMap) {
    var intro = ['Упайя — не замена поступку и не обещание чуда. Это спокойная настройка: мантра, день, даан и цвет планеты, которая в вашей карте реально включена — дашей года, Лагной, падением или Саде-сати. Камень традиция знает, но надевать его стоит только после личной консультации: камень усиливает планету, и это не всегда нужно.'];
    var items = upayaPlan(chart, months).map(function (it) {
      var p = it.planet;
      var h = I.houseOf(chart, p);
      var ruled = I.housesRuled(chart, p);
      var u = UPAYA[p];
      var where = I.SIG[p].who + ' в вашей карте стоит в ' + h + '-м доме (' + I.HOUSE_THEME[h] + ')';
      if (ruled.length) where += ' и управляет ' + (ruled.length > 1 ? 'домами ' : 'домом ') + ruled.join(' и ');
      where += '. ' + (HOUSE_NOTE[h] || '');
      var dig = dignityNote(chart, p);
      if (dig) where += ' ' + dig;
      var practice = sadhanaParagraph(p) + ' Почитание — ' + u.deity + '. Даан: ' + u.daan +
        '. В одежде в этот день уместны ' + COLORS[p].title + '.';
      var gem = 'Камень традиции (только после консультации): ' + u.gem + '.';
      return { title: I.SIG[p].who, reason: it.reasons.join('; '), paras: [where, practice, gem] };
    });
    var nak = NAK_UPAYA[chart.moonNak];
    var nakParas = ['Божество накшатры — ' + nak.deity + ', ' + nak.line];
    if (dayMap) {
      var hits = [];
      for (var m = 0; m < 12; m++) {
        (dayMap['2027-' + m] || []).forEach(function (d) { if (d.nakIndex === chart.moonNak) hits.push(d); });
      }
      if (hits.length) {
        nakParas.push('В 2027 году Луна на восходе снова проходит вашу накшатру ' + chart.moonNakName +
          ' в такие дни: ' + formatDays(hits.map(function (d) { return { day: d }; })) +
          '. В эти даты личная упайя накшатры особенно уместна.');
      }
    }
    return {
      intro: intro,
      items: items,
      nak: { title: 'Накшатра вашей Луны — ' + chart.moonNakName, paras: nakParas }
    };
  }

  function binduTone(n) {
    if (n >= 30) return 'сильный';
    if (n <= 25) return 'слабый';
    return 'средний';
  }
  function ashtakaSection(chart, months) {
    var av = F.computeAshtakavarga(chart.pos);
    var sav = av.sav;
    var rows = [];
    for (var i = 0; i < 12; i++) rows.push({ sign: F.SIGN_RU[i], bindu: sav[i], tone: binduTone(sav[i]) });
    var strong = rows.filter(function (r) { return r.tone === 'сильный'; }).map(function (r) { return r.sign + ' (' + r.bindu + ')'; });
    var weak = rows.filter(function (r) { return r.tone === 'слабый'; }).map(function (r) { return r.sign + ' (' + r.bindu + ')'; });
    var mid = months[Math.min(5, months.length - 1)].midMs;
    var jSign = F.signIdx(F.bodySid(mid, 'Jupiter'));
    var sSign = F.signIdx(F.bodySid(mid, 'Saturn'));
    function fruit(n) {
      if (n >= 30) return 'знак держит плоды транзита щедро';
      if (n <= 25) return 'знак отдаёт плоды скупо — не ждите от этого транзита избытка';
      return 'знак средней силы: плоды ровные, без излишества';
    }
    var paras = ['Сарва-аштакаварга показывает, сколько бинду поддержки собрано в каждом знаке вашей карты. Ориентир традиции: 30 и выше — знак сильный, 25 и ниже — слабый, между ними — ровная середина. Это не приговор месяцу, а почва, по которой идут транзиты.'];
    if (strong.length) paras.push('Сильнее других держат плоды: ' + strong.join(', ') + '.');
    if (weak.length) paras.push('Скупее отдают: ' + weak.join(', ') + '.');
    paras.push('В середине года Юпитер идёт по знаку ' + F.SIGN_RU[jSign] + ' (' + sav[jSign] + ' бинду) — ' + fruit(sav[jSign]) +
      '. Сатурн — по знаку ' + F.SIGN_RU[sSign] + ' (' + sav[sSign] + ' бинду) — ' + fruit(sav[sSign]) + '.');
    return { paras: paras, rows: rows };
  }

  function colorSection(chart, months) {
    var lagnaLord = F.SIGN_LORD[chart.lagnaSign];
    var moonLord = F.SIGN_LORD[chart.moonSign];
    var mahas = [];
    months.forEach(function (m) { if (mahas.indexOf(m.maha) === -1) mahas.push(m.maha); });
    var sade = months.some(function (m) { return m.sade && m.sade.active; });
    var chips = [];
    function addChip(planet, role) {
      for (var i = 0; i < chips.length; i++) {
        if (chips[i].planet === planet) { chips[i].role += '; ' + role; chips[i].text = chips[i].role + ': ' + COLORS[planet].title; return; }
      }
      chips.push({ planet: planet, role: role, text: role + ': ' + COLORS[planet].title, hex: COLORS[planet].hex, ink: COLORS[planet].ink });
    }
    addChip(lagnaLord, 'цвет жизненной силы');
    mahas.forEach(function (p, i) { addChip(p, i === 0 ? 'цвет года' : 'цвет второй махадаши'); });
    addChip(moonLord, 'цвет покоя ума');
    if (sade) addChip('Saturn', 'суббота Шани');

    var hL = I.houseOf(chart, lagnaLord);
    var paras = ['Цвет в этой традиции — напоминание, а не талисман. Его берут у планеты, которая у вас реально включена: управитель Лагны держит жизненную силу весь год, управитель махадаши окрашивает период, управитель лунного знака успокаивает ум. Носите оттенок в день планеты и тогда, когда занимаетесь её домом.'];
    paras.push('Главный цвет — ' + COLORS[lagnaLord].title + ': им правит ' + I.SIG[lagnaLord].who +
      ', управитель Лагны (' + F.SIGN_RU[chart.lagnaSign] + '), в вашей карте в ' + hL + '-м доме (' + I.HOUSE_THEME[hL] + ').');
    mahas.forEach(function (p) {
      var h = I.houseOf(chart, p);
      paras.push('Цвет периода ' + I.SIG[p].who + ' (махадаша) — ' + COLORS[p].title +
        '. Планета стоит в ' + h + '-м доме (' + I.HOUSE_THEME[h] + '), и оттенок поддерживает именно эти дела.');
    });
    if (moonLord !== lagnaLord) {
      paras.push('Для покоя ума — цвет управителя лунного знака ' + F.SIGN_RU[chart.moonSign] + ', это ' + I.SIG[moonLord].who + ': ' + COLORS[moonLord].title + '.');
    }
    if (sade) paras.push('В месяцы Саде-сати по субботам уместны тёмно-синий и индиго. Это не повседневный траур, а цвет дисциплины Шани — рядом со светлым цветом Лагны, а не вместо него.');

    var monthRows = months.map(function (m) {
      var note = I.houseOf(chart, m.prat) + '-й дом';
      if (m.sade && m.sade.active) note += '; по субботам — индиго Шани';
      return { name: String(m.name).split(' ')[0], planet: I.SIG[m.prat].who, colors: COLORS[m.prat].title, note: note };
    });
    return { paras: paras, chips: chips, months: monthRows };
  }

  function panchangaIntro(chart, place) {
    var where = place ? ('для места рождения — ' + place) : 'для координат вашей карты';
    return [
      'Панчанга — пять конечностей дня: вара (день недели), титхи (лунные сутки), накшатра, йога и карана. Ниже она посчитана на восход Солнца каждого дня 2027 года ' + where + '. Это подарок к полному прогнозу: общий календарь неба и личная помета по вашей Луне.',
      'Как считается. Титхи — каждые 12° между Луной и Солнцем, карана — половина титхи (6°). Накшатра — сидерическая долгота Луны, йога — сумма сидерических долгот Солнца и Луны; зодиак сидерический, аянамша Лахири, как и вся карта. Вара — день недели этого восхода. Момент восхода взят по уравнению восхода (диск Солнца и средняя рефракция), без поправки на высоту города над морем.',
      'Колонка «тара» — личный счёт от вашей накшатры ' + chart.moonNakName + '. Зелёным подсвечены поддерживающие тары: Сампат, Кшема, Садхана, Митра и Атимитра. Знаком † отмечены тяжёлые йоги (Вишкумбха, Атиганда, Шула, Ганда, Вьягхата, Вьятипата, Паригха, Вайдхрити) и карана Вишти: в такое утро традиция не советует начинать важное. Если титхи сменяется в считанные минуты от восхода, соседний календарь может назвать соседние лунные сутки — у аналитических эфемерид погрешность в несколько угловых минут. Короткая титхи иногда выпадает между двумя восходами, длинная стоит два утра подряд: таблица это показывает. За полярным кругом, где восхода нет, панчанга этого дня взята на местный полдень.'
    ];
  }
  function panchangaLegend() {
    return 'Вара: Рави — воскресенье, Сома — понедельник, Мангала — вторник, Будха — среда, Гуру — четверг, Шукра — пятница, Шани — суббота. Шукла — светлая половина лунного месяца, Кришна — тёмная.';
  }
  function panchangaMonthBlurb(days, birthNak) {
    if (!days || !days.length) return '';
    var ek = [], pur = [], ama = [], good = 0;
    days.forEach(function (d) {
      var n = (d.tithiIndex % 15) + 1;
      if (n === 11) ek.push(d.d);
      if (d.tithiIndex === 14) pur.push(d.d);
      if (d.tithiIndex === 29) ama.push(d.d);
      if (taraOf(birthNak, d.nakIndex).good) good++;
    });
    function list(arr) { return arr.length ? joinRu(arr) : 'нет на восходе'; }
    return 'Экадаши: ' + list(ek) + '. Пурнима: ' + list(pur) + '. Амавасья: ' + list(ama) +
      '. Дней с поддерживающей для вас тарой: ' + good + '.';
  }

  root.Enrich = {
    monthTeaser: monthTeaser,
    monthExtras: monthExtras,
    calendarWithDates: calendarWithDates,
    luckySection: luckySection,
    upayaSection: upayaSection,
    colorSection: colorSection,
    ashtakaSection: ashtakaSection,
    panchangaIntro: panchangaIntro,
    panchangaLegend: panchangaLegend,
    panchangaMonthBlurb: panchangaMonthBlurb,
    taraOf: taraOf,
    scoreDay: scoreDay
  };
})(typeof window !== 'undefined' ? window : this);
