/* ============================================================================
 *  app.js — форма, расчёт 12 месяцев 2027 (или соляра), сборка отчёта в
 *  фирменном стиле (обложка по лунному знаку, служебные поля, натальная карта,
 *  обзор года, помесячный прогноз, упайи) и экспорт PDF.
 * ========================================================================== */
(function () {
  'use strict';
  var F = window.Forecast, I = window.Interp, $ = function (id) { return document.getElementById(id); };
  var clientMode = false, demoMode = false, orderUrl = 'https://goroskop1008.ru', promoCode = '';

  var MONTH_RU = ['Январь','Февраль','Март','Апрель','Май','Июнь',
    'Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
  // вводные строки месяцев (связь с индийским календарём/сезоном) — нади-колорит
  var RITUAL = [
    'Январь в индийском календаре отвечает месяцу Пауша. Раньше в полнолуние этого месяца цари совершали пушьяснану — ритуальное омовение; поэтому месяц благоприятен для очищения, воды и внутренней тишины.',
    'Февраль близок месяцу Магха — времени паломничеств и омовений в святых водах. Хорош для обетов, благотворительности и духовных начинаний.',
    'Март связан с Пхалгуной и праздником Холи — временем обновления, прощения и радости. Благоприятен для примирения и новых замыслов.',
    'Апрель отвечает Чайтре — началу лунного года. Время посадки семян дел, почитания Богини и свежих начинаний.',
    'Май близок Вайшакхе — месяцу щедрости и дарения воды. Благоприятен для благотворительности и укрепления достатка.',
    'Июнь связан с Джйештхой — временем почитания воды и предков, терпения в жару жизни.',
    'Июль отвечает Ашадхе — преддверию сезона дождей и Чатурмасьи, времени обетов, умеренности и духовной сосредоточенности.',
    'Август близок Шраване — священному месяцу Шивы; понедельники особо благоприятны для почитания и обетов.',
    'Сентябрь связан с Бхадрападой — временем почитания Ганеши; хорош для устранения препятствий и начала учёбы.',
    'Октябрь отвечает Ашвину с Наваратри и Дашахарой — победой света над тьмой; время силы Богини и завершения старых битв.',
    'Ноябрь близок Картике с Дивали — праздником света и Лакшми; благоприятен для достатка, чистоты и новых союзов.',
    'Декабрь связан с Маргаширшей — месяцем, который Кришна назвал лучшим среди месяцев; время преданности и внутреннего света.'
  ];
  var SIGN_IMG = ['01-aries.webp','02-taurus.jpg','03-gemini.jpg','04-cancer.jpg','05-leo.jpg','06-virgo.jpg',
    '07-libra.jpg','08-scorpio.jpg','09-sagittarius.jpg','10-capricorn.jpg','11-aquarius.jpg','12-pisces.jpg'];
  var HINDU_MONTH = ['Пауша','Магха','Пхалгуна','Чайтра','Вайшакха','Джйештха',
    'Ашадха','Шравана','Бхадрапада','Ашвин','Картика','Маргаширша'];

  // золотой медальон с лотосом и номером месяца
  function medallion(num) {
    var p = '';
    for (var i = 0; i < 8; i++) {
      p += '<ellipse cx="50" cy="23" rx="6" ry="13" fill="#df2227" fill-opacity="0.16" ' +
        'stroke="#c9a24b" stroke-width="1" transform="rotate(' + (i * 45) + ' 50 50)"/>';
    }
    return '<svg class="md-medallion" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">' +
      '<circle cx="50" cy="50" r="47" fill="#fffdf6" stroke="#c9a24b" stroke-width="2"/>' + p +
      '<circle cx="50" cy="50" r="17" fill="#fff" stroke="#c9a24b" stroke-width="1.5"/>' +
      '<text x="50" y="58" text-anchor="middle" font-size="22" font-family="Arial" font-weight="bold" fill="#b8860b">' + num + '</text></svg>';
  }
  // праздничный разделитель месяца
  function monthDivider(moIndex, name) {
    var word = String(name).split(' ')[0];
    return '<div class="month-divider"><div class="md-rule left"></div>' +
      '<div class="md-center">' + medallion(moIndex + 1) +
      '<div class="md-title font-jaipur">' + esc(word.toUpperCase()) + '</div>' +
      '<div class="md-sub">месяц ' + HINDU_MONTH[moIndex] + '</div></div>' +
      '<div class="md-rule right"></div></div>';
  }

  function esc(s){ return String(s==null?'':s).replace(/[&<>]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c];}); }
  function ruDate(iso){ if(!iso)return ''; var p=iso.split('-'); return p.length===3?p[2]+'.'+p[1]+'.'+p[0]:iso; }

  // 12 месяцев календарного 2027 (или от дня рождения — соляр)
  function buildMonths(chart, tl, mode, birth) {
    var months = [];
    for (var k = 0; k < 12; k++) {
      var midMs;
      if (mode === 'solar') {
        // от месяца рождения: k-й месяц солярного года
        var dt = new Date(Date.UTC(2027, (birth.month - 1 + k), 15, 12, 0, 0));
        midMs = dt.getTime();
      } else {
        midMs = Date.UTC(2027, k, 15, 12, 0, 0);
      }
      var d = F.dashaLevels(tl, midMs);
      var sade = F.shaniStatus(chart.moonSign, midMs);
      var moLabel = new Date(midMs).getUTCMonth();
      months.push({ name: MONTH_RU[moLabel] + ' ' + new Date(midMs).getUTCFullYear(),
        midMs: midMs, ritual: RITUAL[moLabel],
        maha: d.maha, antar: d.antar, prat: d.prat, sade: sade, moIndex: moLabel });
    }
    return months;
  }

  function planetTable(nchart) {
    var rows = ['<table class="r-table"><tr><th>Планета</th><th>Знак</th><th>Дом</th><th>Накшатра</th><th>Пада</th></tr>'];
    rows.push('<tr><td><b>Лагна</b></td><td>' + nchart.lagna.sign + '</td><td>1</td><td>' + nchart.lagna.nakshatra + '</td><td>' + nchart.lagna.pada + '</td></tr>');
    nchart.planets.forEach(function (p) {
      rows.push('<tr><td><b>' + p.name + '</b></td><td>' + p.sign + '</td><td>' + p.house + '</td><td>' + p.nakshatra + '</td><td>' + p.pada + '</td></tr>');
    });
    return rows.join('') + '</table>';
  }

  function ctaBlock(url, promo) {
    var promoHtml = promo ? '<div class="promo-line">🎁 Ваш промокод на полную версию: <b>' + esc(promo) + '</b></div>' : '';
    return '<div class="cta-block"><div class="cta-title font-jaipur">Это — ознакомительная версия</div>' +
      '<p>Полный персональный прогноз на 2027 год включает:</p><ul>' +
      '<li>подробный разбор <b>всех 12 месяцев</b> — положение планет, что это значит для вас, упайи;</li>' +
      '<li><b>практический календарь</b> по всем сферам: деньги и вложения, отношения, переезд, новые начинания;</li>' +
      '<li><b>духовные практики (садханы)</b> с мантрами — что, сколько и как читать;</li>' +
      '<li>разбор личности и натальную карту;</li>' +
      '<li>готовый <b>PDF</b> — сохранить и распечатать.</li></ul>' + promoHtml +
      '<a class="cta-btn" href="' + esc(url) + '" target="_blank" rel="noopener">Заказать полный гороскоп →</a></div>';
  }

  function buildReport(data) {
    var chart = data.chart, nchart = data.nchart, months = data.months;
    var astrologer = esc(data.astrologer || 'Светлана Кройцер');
    var fullName = esc(data.name || 'Клиент');
    var footline = 'мастер — ' + astrologer + ' — астролог тамильской традиции Наади';
    var signImg = 'images/signs/' + SIGN_IMG[chart.moonSign];
    var yearTitle = data.mode === 'solar' ? 'Солярный прогноз' : 'Астрологический прогноз на 2027 год';

    // ── обложка ──
    var html = '<div class="page"><div class="page-bar-top"></div>' +
      '<div class="report-content cover">' +
        '<div class="cover-title font-jaipur">' + yearTitle + '</div>' +
        '<div class="cover-type">Гороскоп по традиции Нади · лунный знак ' + F.SIGN_RU[chart.moonSign] + '</div>' +
        '<div class="cover-frame" style="padding:6mm;">' +
          '<img src="' + signImg + '" alt="" style="max-width:88%;max-height:150mm;border-radius:8px;" ' +
            'onerror="this.style.display=\'none\'">' +
          '<div class="cover-client" style="margin-top:8mm;"><div class="name font-jaipur">' + fullName + '</div>' +
          '<div class="sub">' + esc(ruDate(data.dob)) + (data.tob ? ', ' + esc(data.tob) : '') + (data.place ? ' · ' + esc(data.place) : '') + '</div></div>' +
        '</div>' +
        '<div class="cover-meta">' +
          '<div><span class="lbl">метод:</span> <b>Тамильская астрология Наади</b></div>' +
          '<div><span class="lbl">система:</span> <b>Нирайна (сидерическая) · Лахири</b></div>' +
          '<div><span class="lbl">лунный знак:</span> <b>' + F.SIGN_RU[chart.moonSign] + ' (накшатра ' + chart.moonNakName + ')</b></div>' +
          '<div><span class="lbl">дата составления:</span> <b>' + esc(ruDate(data.reportDate)) + '</b></div>' +
          '<div><span class="lbl">астролог:</span> <b>' + astrologer + '</b></div>' +
        '</div>' +
      '</div><div class="page-bar-bottom"><div class="footline">' + footline + '</div></div></div>';

    // ── тело ──
    var b = ['<div class="report-body"><div class="report-content">'];
    b.push('<div class="r-h1 font-jaipur">Гороскоп по традиции Нади</div><div class="gold-sep"></div>');

    // мистическая фраза-характеристика года
    var ep = I.yearEpithet(chart, months);
    b.push('<div class="year-epithet"><div class="ye-phrase font-jaipur">«' + esc(ep.p) + '»</div>' +
      '<div class="ye-line">' + esc(ep.l) + '</div></div>');
    if (data.demo) b.push('<div class="demo-badge">Ознакомительная версия</div>');

    // приветственное слово астролога
    b.push('<div class="welcome-block"><div class="welcome-title font-jaipur">Приветственное слово</div>' +
      '<p>Дорогой друг!</p>' +
      '<p>Перед вами персональный астрологический прогноз, составленный по древней традиции Нади — ' +
      'живому знанию, что веками передавалось от учителя к ученику. Я составила его с вниманием и ' +
      'заботой о вас, опираясь на мудрость священных текстов и точный расчёт движения планет.</p>' +
      '<p>Пусть этот гороскоп станет для вас добрым спутником на весь год: он подскажет, где искать ' +
      'опору, когда действовать смело, а когда — переждать и накопить силы. Но помните: звёзды лишь ' +
      'указывают направление ветра — паруса же ставите вы сами. Никакое предсказание не отменяет вашей ' +
      'свободной воли и не является приговором.</p>' +
      '<p>Читайте его с открытым сердцем, доверяйте своей интуиции и берегите себя. Пусть наступающий ' +
      'год принесёт вам ясность, благополучие и свет.</p>' +
      '<div class="welcome-sign">С любовью и уважением,<br><b>' + astrologer + '</b><br>' +
      'астролог тамильской традиции Нади</div></div>');

    // личность + карта
    b.push('<div class="r-h2 font-jaipur">Кто вы по карте рождения</div>');
    b.push('<p>' + esc(I.personality(chart)) + '</p>');
    b.push('<div class="chart-wrap">' + window.Jyotish.renderSVG(nchart, { size: 320 }) + '</div>');
    b.push('<div class="chart-legend">Северо-индийский стиль · цифры — номера знаков (1 — Овен … 12 — Рыбы)</div>');
    b.push(planetTable(nchart));

    // обзор года
    b.push('<div class="r-h2 font-jaipur">Обзор года</div>');
    var info = { maha: months[0].maha, antar: months[0].antar, midMs: months[5].midMs, sade: months[5].sade };
    I.yearOverview(chart, info).forEach(function (p) { b.push('<p>' + esc(p) + '</p>'); });

    if (data.demo) {
      // ── ДЕМО: тизер календаря + один месяц + призыв заказать ──
      var pc = I.practicalCalendar(chart, months);
      b.push('<div class="r-h2 font-jaipur">Практический календарь года</div>');
      b.push('<p>' + esc(pc[0]) + '</p>');
      if (pc[1]) b.push('<p>' + esc(pc[1]) + '</p>');
      b.push('<p class="locked">🔒 Полный календарь по всем сферам — деньги и вложения, отношения, ' +
        'переезд, новые начинания, а также месяцы осторожности — в полной версии прогноза.</p>');

      b.push('<div class="r-h1 font-jaipur" style="margin-top:14px;">Заглянем в один месяц</div><div class="gold-sep"></div>');
      var dm = months[0];
      b.push('<div class="month-block">' + monthDivider(dm.moIndex, dm.name) +
        '<img class="month-img" src="images/months/' + (dm.moIndex + 1) + '.jpg" alt="" onerror="this.style.display=\'none\'">');
      I.monthText(chart, dm).forEach(function (p) { b.push('<p>' + esc(p) + '</p>'); });
      b.push('</div>');
      b.push('<p class="locked">🔒 Остальные 11 месяцев, духовные практики и упайи — в полной версии.</p>');
      b.push(ctaBlock(data.orderUrl, data.promo));
    } else {
      // ── ПОЛНАЯ ВЕРСИЯ ──
      b.push('<div class="r-h2 font-jaipur">Практический календарь года</div>');
      I.practicalCalendar(chart, months).forEach(function (p) { b.push('<p>' + esc(p) + '</p>'); });

      b.push('<div class="r-h2 font-jaipur">Духовная практика на год</div>');
      I.yearSpiritual(chart, months).forEach(function (p) { b.push('<p>' + esc(p) + '</p>'); });

      b.push('<div class="r-h1 font-jaipur" style="margin-top:14px;">Прогноз по месяцам</div><div class="gold-sep"></div>');
      months.forEach(function (m) {
        b.push('<div class="month-block">' + monthDivider(m.moIndex, m.name) +
          '<img class="month-img" src="images/months/' + (m.moIndex + 1) + '.jpg" alt="" onerror="this.style.display=\'none\'">');
        I.monthText(chart, m).forEach(function (p) { b.push('<p>' + esc(p) + '</p>'); });
        b.push('</div>');
      });

      b.push('<div class="r-h2 font-jaipur">Список литературы и источников</div>');
      b.push('<p>Прогноз опирается на классические тексты ведической астрологии (Джйотиш), прежде всего ' +
        'традиции Нади:</p>');
      b.push('<ul class="biblio">' +
        '<li><b>Ломаша-самхита</b> (Lomasa Samhita) — основной источник традиции, метода и голоса;</li>' +
        '<li><b>Брихат Парашара Хора Шастра</b> (Махариши Парашара) — система Вимшоттари-даши;</li>' +
        '<li><b>Пхаладипика</b> (Мантешвара) — результаты транзитов планет (гочара);</li>' +
        '<li><b>Брихат-самхита</b> (Варахамихира) — учение о гочаре и Веддхе;</li>' +
        '<li><b>Бхригу Нанди Нади</b> — подход традиции Нади;</li>' +
        '<li>классические трактаты по прогностике индийской астрологии.</li></ul>');
      b.push('<p class="biblio-note">Положения планет рассчитаны по высокоточным эфемеридам; аянамша — ' +
        'Лахири, сидерический зодиак (Нирайна), узлы средние. Прогноз носит информационно-просветительский ' +
        'характер и не отменяет вашей свободной воли.</p>');
    }

    // подвал
    b.push('<div class="report-footer"><div class="school font-jaipur">Школа астрологии</div>' +
      '<div class="lines">Тамильская традиция Наади Джйотиш<br>Сидерический зодиак (Нирайна) · Аянамша Лахири</div>' +
      '<div class="sign">Астролог: <b>' + astrologer + '</b></div></div>');
    b.push('</div></div>');

    var furniture = '<div class="print-furniture"><div class="pf-top"></div><div class="pf-bottom"></div>' +
      '<div class="pf-foot">' + footline + '</div></div>';
    return html + b.join('') + furniture;
  }

  function generate() {
    var dob = $('dob').value.split('-'), tob = ($('tob').value || '12:00').split(':');
    var input = { year: +dob[0], month: +dob[1], day: +dob[2], hour: +tob[0], minute: +tob[1],
      tzOffset: +$('tz').value, lat: +$('lat').value, lon: +$('lon').value };
    var chart = F.natalChart(input);
    var tl = F.buildTimeline(chart);
    var mode = $('mode').value;
    var months = buildMonths(chart, tl, mode, input);
    var nchart = window.Jyotish.build(chart.raw);
    var data = { chart: chart, nchart: nchart, months: months, mode: mode,
      name: $('cname').value, dob: $('dob').value, tob: $('tob').value, place: $('place').value,
      astrologer: $('astrologer').value, reportDate: $('reportDate').value,
      demo: demoMode, orderUrl: orderUrl, promo: promoCode };
    $('report-root').innerHTML = buildReport(data);
    $('reportWrap').style.display = 'block';
    var cl = $('clientLoading'); if (cl) cl.style.display = 'none';
    if (!clientMode) $('reportWrap').scrollIntoView({ behavior: 'smooth' });
  }

  function downloadPDF() {
    if (typeof html2pdf === 'undefined') { alert('Модуль PDF не загрузился'); return; }
    var src = $('report-root').cloneNode(true);
    var pf = src.querySelector('.print-furniture'); if (pf) pf.remove();
    var stage = document.createElement('div'); stage.className = 'pdf-stage';
    var holder = document.createElement('div'); holder.className = 'pdf-doc';
    while (src.firstChild) holder.appendChild(src.firstChild);
    stage.appendChild(holder); document.body.appendChild(stage);
    var opt = { margin: [12, 12, 14, 12], filename: 'prognoz-2027.pdf',
      image: { type: 'jpeg', quality: 0.95 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff', windowWidth: 1000 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] } };
    var done = function () { if (stage.parentNode) stage.parentNode.removeChild(stage); };
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () {
      html2pdf().set(opt).from(holder).save().then(done).catch(done);
    });
  }

  // исторический часовой пояс по IANA-зоне на дату рождения
  function offsetForDate(iana, y, mo, d, h, mi) {
    try {
      function offAt(instant) {
        var dtf = new Intl.DateTimeFormat('en-US', { timeZone: iana, hour12: false,
          year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
        var p = {}; dtf.formatToParts(instant).forEach(function (x) { p[x.type] = x.value; });
        var hh = p.hour === '24' ? 0 : +p.hour;
        return (Date.UTC(+p.year, +p.month - 1, +p.day, hh, +p.minute, +p.second) - instant.getTime()) / 3600000;
      }
      var g = Date.UTC(y, mo - 1, d, h, mi, 0), o1 = offAt(new Date(g));
      return Math.round(offAt(new Date(g - o1 * 3600000)) * 4) / 4;
    } catch (e) { return null; }
  }
  // геокодирование города (онлайн) → координаты + пояс → генерация
  function geocodeAndGen() {
    var place = $('place').value.trim();
    fetch('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(place) + '&count=1&language=ru&format=json')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var r = data && data.results && data.results[0];
        if (r) {
          $('lat').value = r.latitude; $('lon').value = r.longitude;
          var dob = $('dob').value.split('-'), tob = ($('tob').value || '12:00').split(':');
          var off = r.timezone ? offsetForDate(r.timezone, +dob[0], +dob[1], +dob[2], +tob[0] || 0, +tob[1] || 0) : null;
          $('tz').value = (off == null) ? Math.round(r.longitude / 15) : off;
        }
        generate();
      }).catch(function () { generate(); });
  }

  function init() {
    var t = new Date();
    $('reportDate').value = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
    $('btnGen').addEventListener('click', generate);
    $('btnPDF').addEventListener('click', downloadPDF);
    $('btnPDF2').addEventListener('click', downloadPDF);

    var q = new URLSearchParams(location.search);
    var hasParams = q.has('dob') || q.has('place');
    var set = function (id, key) { var v = q.get(key); if (v != null && v !== '') $(id).value = v; };
    set('cname', 'name'); set('cname', 'cname'); set('dob', 'dob'); set('tob', 'tob');
    set('place', 'place'); set('lat', 'lat'); set('lon', 'lon'); set('tz', 'tz');
    set('astrologer', 'astrologer'); set('mode', 'mode');
    if (q.get('date')) $('reportDate').value = q.get('date');
    demoMode = q.has('demo');
    if (q.get('order')) orderUrl = q.get('order');
    if (q.get('promo')) promoCode = q.get('promo');

    if (hasParams) {
      // режим клиента: прячем форму, показываем сразу готовый гороскоп
      clientMode = true;
      var fw = document.querySelector('.wrap-form'); if (fw) fw.style.display = 'none';
      $('clientbar').style.display = 'block';
      if ($('place').value && (!$('lat').value || !$('tz').value)) geocodeAndGen();
      else generate();
    } else {
      // образец по умолчанию (тестовая карта): 20.05.1990 14:30 Москва
      $('cname').value = 'Анна Иванова';
      $('dob').value = '1990-05-20'; $('tob').value = '14:30';
      $('lat').value = '55.7558'; $('lon').value = '37.6173'; $('tz').value = '4';
      $('place').value = 'Москва';
      generate();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
