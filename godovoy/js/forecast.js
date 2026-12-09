/* ============================================================================
 *  forecast.js — расчётное ядро годового прогноза (Нади-традиция).
 *  Положения планет — из проверенного эфемеридного модуля (ephemeris.js,
 *  аянамша Лахири). Логика даш/гочары/Саде-сати/аштакаварги перенесена из
 *  приложения «Джйотиш-прогноз» (парашари) и работает на этих положениях.
 *  Чистый JS — проверяется офлайн через osascript (JXA).
 * ========================================================================== */
(function (root) {
  'use strict';

  var Eph = root.Eph;
  var MS_DAY = 86400000;
  var VYEAR = 365.25;                 // «джйотишский» год Вимшоттари
  var nd = Eph.norm360;

  // ── справочники ───────────────────────────────────────────────────────
  var SIGN_RU = ['Овен','Телец','Близнецы','Рак','Лев','Дева','Весы','Скорпион',
    'Стрелец','Козерог','Водолей','Рыбы'];
  var SIGN_LORD = ['Mars','Venus','Mercury','Moon','Sun','Mercury','Venus','Mars',
    'Jupiter','Saturn','Saturn','Jupiter'];
  var NAK_RU = ['Ашвини','Бхарани','Криттика','Рохини','Мригашира','Ардра','Пунарвасу',
    'Пушья','Ашлеша','Магха','Пурва Пхалгуни','Уттара Пхалгуни','Хаста','Читра','Свати',
    'Вишакха','Анурадха','Джйештха','Мула','Пурва Ашадха','Уттара Ашадха','Шравана',
    'Дхаништха','Шатабхиша','Пурва Бхадрапада','Уттара Бхадрапада','Ревати'];
  var PLN_RU = { Sun:'Солнце', Moon:'Луна', Mars:'Марс', Mercury:'Меркурий',
    Jupiter:'Юпитер', Venus:'Венера', Saturn:'Сатурн', Rahu:'Раху', Ketu:'Кету' };
  var PLANETS9 = ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];

  function signIdx(lon) { return Math.floor(nd(lon) / 30); }
  function relHouse(fromSign, toSign) { return ((toSign - fromSign + 12) % 12) + 1; }
  function nakIdx(lon) { return Math.floor(nd(lon) / (360 / 27)); }
  function pada(lon) { var k = nd(lon) % (360 / 27); return Math.floor(k / (360 / 27 / 4)) + 1; }

  // ── положение тела (сидерическое) на момент ms (UTC) ────────────────────
  function jdFromMs(ms) { return ms / MS_DAY + 2440587.5; }
  var PKEY = { Mars:'mars', Mercury:'mercury', Jupiter:'jupiter', Venus:'venus', Saturn:'saturn' };
  function bodySid(ms, key) {
    var jd = jdFromMs(ms), trop;
    if (key === 'Sun') trop = Eph.sunLongitude(jd);
    else if (key === 'Moon') trop = Eph.moonLongitude(jd);
    else if (key === 'Rahu') trop = Eph.rahuLongitudeMean(jd);
    else if (key === 'Ketu') trop = Eph.rahuLongitudeMean(jd) + 180;
    else trop = Eph.planetLongitude(PKEY[key], jd);
    return nd(trop - Eph.ayanamshaLahiri(jd));
  }
  function signAtKey(key, ms) { return signIdx(bodySid(ms, key)); }

  // ── натальная карта → pos (сидер.) + мета ───────────────────────────────
  // input: { year, month, day, hour, minute, tzOffset, lat, lon }
  function natalChart(input) {
    var raw = Eph.computeChart(input);
    var pos = {
      Sun: raw.planets.sun, Moon: raw.planets.moon, Mars: raw.planets.mars,
      Mercury: raw.planets.mercury, Jupiter: raw.planets.jupiter, Venus: raw.planets.venus,
      Saturn: raw.planets.saturn, Rahu: raw.planets.rahu, Ketu: raw.planets.ketu,
      Lagna: raw.ascendant
    };
    var birthMs = Date.UTC(input.year, input.month - 1, input.day, input.hour, input.minute, 0)
                - input.tzOffset * 3600000;
    var mi = nakIdx(pos.Moon);
    return {
      input: input, raw: raw, pos: pos, birthMs: birthMs,
      moonSign: signIdx(pos.Moon),
      moonNak: mi, moonNakName: NAK_RU[mi], moonPada: pada(pos.Moon),
      lagnaSign: signIdx(pos.Lagna)
    };
  }

  /* ── ВИМШОТТАРИ-ДАША (перенос из «Джйотиш-прогноза») ──────────────────── */
  var DASHA_LORDS = ['Ketu','Venus','Sun','Moon','Mars','Rahu','Jupiter','Saturn','Mercury'];
  var DASHA_YEARS = { Ketu:7, Venus:20, Sun:6, Moon:10, Mars:7, Rahu:18, Jupiter:16, Saturn:19, Mercury:17 };

  function subPeriods(lord, startDay, durDays) {
    var idx = DASHA_LORDS.indexOf(lord), out = [], s = startDay;
    for (var k = 0; k < 9; k++) {
      var sub = DASHA_LORDS[(idx + k) % 9];
      var dd = durDays * (DASHA_YEARS[sub] / 120);
      out.push({ lord: sub, startDay: s, endDay: s + dd }); s += dd;
    }
    return out;
  }
  function buildTimeline(chart) {
    var moon = nd(chart.pos.Moon), nakSize = 360 / 27;
    var ni = Math.floor(moon / nakSize), frac = (moon % nakSize) / nakSize, startIdx = ni % 9;
    var startDay = -frac * DASHA_YEARS[DASHA_LORDS[startIdx]] * VYEAR;
    var mahas = [];
    for (var k = 0; k < 14; k++) {
      var lord = DASHA_LORDS[(startIdx + k) % 9], dur = DASHA_YEARS[lord] * VYEAR;
      mahas.push({ lord: lord, startDay: startDay, endDay: startDay + dur }); startDay += dur;
    }
    return { mahas: mahas, birthMs: chart.birthMs };
  }
  function dashaLevels(tl, ms) {
    var el = (ms - tl.birthMs) / MS_DAY;
    var find = function (a) { return a.find(function (x) { return el >= x.startDay && el < x.endDay; }); };
    var maha = find(tl.mahas); if (!maha) return null;
    var A = subPeriods(maha.lord, maha.startDay, maha.endDay - maha.startDay); var an = find(A) || A[A.length - 1];
    var P = subPeriods(an.lord, an.startDay, an.endDay - an.startDay); var pr = find(P) || P[P.length - 1];
    var S = subPeriods(pr.lord, pr.startDay, pr.endDay - pr.startDay); var so = find(S) || S[S.length - 1];
    return { maha: maha.lord, antar: an.lord, prat: pr.lord, sook: so.lord,
      mahaEndMs: tl.birthMs + maha.endDay * MS_DAY,
      antarEndMs: tl.birthMs + an.endDay * MS_DAY,
      pratEndMs: tl.birthMs + pr.endDay * MS_DAY };
  }
  // смены даши уровня level в окне [msA,msB]
  function dashaSegments(tl, msA, msB, level) {
    var dayA = (msA - tl.birthMs) / MS_DAY, dayB = (msB - tl.birthMs) / MS_DAY;
    var segs = tl.mahas.map(function (m) { return { lord: m.lord, startDay: m.startDay, endDay: m.endDay, path: [m.lord] }; });
    for (var L = 2; L <= level; L++) {
      var next = [];
      segs.forEach(function (s) {
        subPeriods(s.lord, s.startDay, s.endDay - s.startDay).forEach(function (sub) {
          next.push({ lord: sub.lord, startDay: sub.startDay, endDay: sub.endDay, path: s.path.concat(sub.lord) });
        });
      });
      segs = next;
    }
    return segs.filter(function (s) { return s.endDay > dayA && s.startDay < dayB; })
      .map(function (s) { return { path: s.path, msStart: tl.birthMs + s.startDay * MS_DAY, msEnd: tl.birthMs + s.endDay * MS_DAY }; });
  }

  /* ── ГОЧАРА (транзиты от натальной Луны, Пхаладипика) ─────────────────── */
  var GOCHARA_GOOD = { Sun:[3,6,10,11], Moon:[1,3,6,7,10,11], Mars:[3,6,11], Mercury:[2,4,6,8,10,11],
    Jupiter:[2,5,7,9,11], Venus:[1,2,3,4,5,8,9,11,12], Saturn:[3,6,11], Rahu:[3,6,10,11], Ketu:[3,6,11] };
  var GOCHARA_NOTE = {
    Sun:{ g:'прилив сил, признание, поддержка начальства, продвижение дел.', b:'спад энергии, трения с властью и отцом, усталость.' },
    Moon:{ g:'ровный эмоциональный фон, поддержка окружения, лёгкость в общении.', b:'переменчивое настроение, тревожность, усталость ума.' },
    Mars:{ g:'смелость, инициатива, победа над соперниками, деловая энергия.', b:'раздражительность, конфликты, риск травм и ссор, спешка.' },
    Mercury:{ g:'ясность ума, удачные переговоры, учёба, торговля, связи.', b:'путаница в делах и словах, недопонимания, нервозность.' },
    Jupiter:{ g:'удача, покровительство, рост, благоприятно для семьи, детей, знаний.', b:'застой в росте, избыточность, ослабление опоры и оптимизма.' },
    Venus:{ g:'гармония в отношениях, комфорт, творчество, приятные приобретения.', b:'охлаждение в любви, лишние траты, недовольство в союзе.' },
    Saturn:{ g:'дисциплина даёт плоды, устойчивый труд, признание упорства.', b:'нагрузка, задержки, ответственность, усталость, испытания.' },
    Rahu:{ g:'нестандартные возможности, рост через новое и зарубежное.', b:'наваждения, тревога, запутанные обстоятельства, иллюзии.' },
    Ketu:{ g:'отрешённость помогает, интуиция, завершение старого.', b:'потери, неясность целей, уход энергии, изоляция.' }
  };
  function gocharaRow(key, ms, moonSign) {
    var sign = signAtKey(key, ms);
    var rel = relHouse(moonSign, sign);
    var good = GOCHARA_GOOD[key].indexOf(rel) !== -1;
    return { key: key, ru: PLN_RU[key], sign: sign, signRu: SIGN_RU[sign], house: rel,
      good: good, note: good ? GOCHARA_NOTE[key].g : GOCHARA_NOTE[key].b };
  }

  /* ── САДЕ-САТИ / малые панчоти Сатурна ────────────────────────────────── */
  function shaniStatus(moonSign, ms) {
    var rel = relHouse(moonSign, signAtKey('Saturn', ms));
    var phase = null, small = null;
    if (rel === 12) phase = 'восходящая фаза (Сатурн в 12-м от Луны)';
    else if (rel === 1) phase = 'пик (Сатурн над натальной Луной)';
    else if (rel === 2) phase = 'нисходящая фаза (Сатурн во 2-м от Луны)';
    if (rel === 4) small = 'Канта́ка-Шани (4-й от Луны)';
    if (rel === 8) small = 'Аштама-Шани (8-й от Луны)';
    return { rel: rel, phase: phase, small: small, active: !!phase };
  }

  /* ── АШТАКАВАРГА (Парашари): бинду Сарва по знакам ────────────────────── */
  var AV = {
    Sun:{Sun:[1,2,4,7,8,9,10,11],Moon:[3,6,10,11],Mars:[1,2,4,7,8,9,10,11],Mercury:[3,5,6,9,10,11,12],Jupiter:[5,6,9,11],Venus:[6,7,12],Saturn:[1,2,4,7,8,9,10,11],Lagna:[3,4,6,10,11,12]},
    Moon:{Sun:[3,6,7,8,10,11],Moon:[1,3,6,7,10,11],Mars:[2,3,5,6,9,10,11],Mercury:[1,3,4,5,7,8,10,11],Jupiter:[1,2,4,7,8,10,11],Venus:[3,4,5,7,9,10,11],Saturn:[3,5,6,11],Lagna:[3,6,10,11]},
    Mars:{Sun:[3,5,6,10,11],Moon:[3,6,11],Mars:[1,2,4,7,8,10,11],Mercury:[3,5,6,11],Jupiter:[6,10,11,12],Venus:[6,8,11,12],Saturn:[1,4,7,8,9,10,11],Lagna:[1,3,6,10,11]},
    Mercury:{Sun:[5,6,9,11,12],Moon:[2,4,6,8,10,11],Mars:[1,2,4,7,8,9,10,11],Mercury:[1,3,5,6,9,10,11,12],Jupiter:[6,8,11,12],Venus:[1,2,3,4,5,8,9,11],Saturn:[1,2,4,7,8,9,10,11],Lagna:[1,2,4,6,8,10,11]},
    Jupiter:{Sun:[1,2,3,4,7,8,9,10,11],Moon:[2,5,7,9,11],Mars:[1,2,4,7,8,10,11],Mercury:[1,2,4,5,6,9,10,11],Jupiter:[1,2,3,4,7,8,10,11],Venus:[2,5,6,9,10,11],Saturn:[3,5,6,12],Lagna:[1,2,4,5,6,7,9,10,11]},
    Venus:{Sun:[8,11,12],Moon:[1,2,3,4,5,8,9,11,12],Mars:[3,5,6,9,11,12],Mercury:[3,5,6,9,11],Jupiter:[5,8,9,10,11],Venus:[1,2,3,4,5,8,9,10,11],Saturn:[3,4,5,8,9,10,11],Lagna:[1,2,3,4,5,8,9,11]},
    Saturn:{Sun:[1,2,4,7,8,10,11],Moon:[3,6,11],Mars:[3,5,6,10,11,12],Mercury:[6,8,9,10,11,12],Jupiter:[5,6,11,12],Venus:[6,11,12],Saturn:[3,5,6,11],Lagna:[1,3,4,6,10,11]}
  };
  function computeAshtakavarga(pos) {
    var refs = { Sun:signIdx(pos.Sun), Moon:signIdx(pos.Moon), Mars:signIdx(pos.Mars),
      Mercury:signIdx(pos.Mercury), Jupiter:signIdx(pos.Jupiter), Venus:signIdx(pos.Venus),
      Saturn:signIdx(pos.Saturn), Lagna:signIdx(pos.Lagna) };
    var bav = {}, sav = new Array(12).fill(0);
    for (var planet in AV) {
      var arr = new Array(12).fill(0), tbl = AV[planet];
      for (var c in tbl) { var r = refs[c]; tbl[c].forEach(function (h) { arr[(r + h - 1) % 12]++; }); }
      bav[planet] = arr; for (var i = 0; i < 12; i++) sav[i] += arr[i];
    }
    return { bav: bav, sav: sav };
  }

  /* ── ПАНЧАНГА: имена и календарь на восходе ──────────────────────────── */
  var TITHI_BASE = ['Пратипада','Двития','Трития','Чатуртхи','Панчами','Шаштхи','Саптами','Аштами','Навами','Дашами','Экадаши','Двадаши','Трайодаши','Чатурдаши'];
  var YOGA_RU = ['Вишкумбха','Прити','Аюшман','Саубхагья','Шобхана','Атиганда','Сукарма','Дхрити','Шула','Ганда','Вриддхи','Дхрува','Вьягхата','Харшана','Ваджра','Сиддхи','Вьятипата','Варияна','Паригха','Шива','Сиддха','Садхья','Шубха','Шукла','Брахма','Индра','Вайдхрити'];
  var YOGA_HEAVY = { 0: 1, 5: 1, 8: 1, 9: 1, 12: 1, 16: 1, 18: 1, 26: 1 };
  var KARANA_MOV = ['Бава','Балава','Каулава','Тайтила','Гара','Ваниджа','Вишти'];
  var VARA_RU = ['Рави','Сома','Мангала','Будха','Гуру','Шукра','Шани'];
  var VARA_FULL = ['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'];

  function tithiName(i) {
    if (i === 14) return 'Пурнима';
    if (i === 29) return 'Амавасья';
    return (i < 15 ? 'Шукла' : 'Кришна') + ' · ' + TITHI_BASE[i % 15];
  }
  function karanaName(k) {
    if (k === 0) return 'Кимстугхна';
    if (k === 57) return 'Шакуни';
    if (k === 58) return 'Чатушпада';
    if (k === 59) return 'Нага';
    return KARANA_MOV[(k - 1) % 7];
  }
  function isVishti(k) { return k >= 1 && k <= 56 && ((k - 1) % 7) === 6; }

  // месяц 1..12, на восходе Солнца в точке lat/lonEast. Каждый день — объект панчанги.
  function panchangaMonth(year, month, lat, lonEast) {
    var dim = new Date(Date.UTC(year, month, 0)).getUTCDate();
    var days = [];
    for (var d = 1; d <= dim; d++) {
      var jd = Eph.sunriseJulian(year, month, d, lat, lonEast);
      var p = Eph.panchangaAt(jd);
      var vara = new Date(Date.UTC(year, month - 1, d)).getUTCDay();
      days.push({
        y: year, m: month, d: d,
        jd: jd,
        ms: (jd - 2440587.5) * MS_DAY,
        tithiIndex: p.tithiIndex, tithi: tithiName(p.tithiIndex),
        nakIndex: p.nakIndex, nakshatra: NAK_RU[p.nakIndex],
        yogaIndex: p.yogaIndex, yoga: YOGA_RU[p.yogaIndex], yogaHeavy: !!YOGA_HEAVY[p.yogaIndex],
        karanaIndex: p.karanaIndex, karana: karanaName(p.karanaIndex), vishti: isVishti(p.karanaIndex),
        varaIndex: vara, vara: VARA_RU[vara], varaFull: VARA_FULL[vara],
        elong: p.elong
      });
    }
    return days;
  }

  root.Forecast = {
    MS_DAY: MS_DAY, SIGN_RU: SIGN_RU, NAK_RU: NAK_RU, PLN_RU: PLN_RU, PLANETS9: PLANETS9,
    DASHA_YEARS: DASHA_YEARS, SIGN_LORD: SIGN_LORD,
    signIdx: signIdx, relHouse: relHouse, nakIdx: nakIdx, pada: pada,
    bodySid: bodySid, signAtKey: signAtKey, natalChart: natalChart,
    buildTimeline: buildTimeline, dashaLevels: dashaLevels, dashaSegments: dashaSegments,
    gocharaRow: gocharaRow, shaniStatus: shaniStatus, computeAshtakavarga: computeAshtakavarga,
    GOCHARA_GOOD: GOCHARA_GOOD, GOCHARA_NOTE: GOCHARA_NOTE,
    panchangaMonth: panchangaMonth, tithiName: tithiName, YOGA_RU: YOGA_RU
  };

})(typeof window !== 'undefined' ? window : this);
