(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var M = window.NU || { v: '1', img: {}, vid: {} };
  var mob = matchMedia('(max-width:767px) and (min-height:501px)').matches;
  var vm = mob ? '-m' : '-d';

  // Bilder: nur einsetzen, wenn vorhanden – sonst Element ausblenden (keine Platzhalter)
  $$('img[data-src]').forEach(function (im) {
    var k = im.getAttribute('data-src'), box = im.closest('figure,.look,.poster') || im;
    if (!M.img[k]) { box.classList.add('missing'); if (im.closest('.barbers')) im.style.visibility = 'hidden'; return; }
    if (!im.closest('#t0858')) im.loading = 'lazy';
    im.src = 'assets/img/' + k + (mob && M.img[k] > 1 ? '-m' : '') + '.jpg?v=' + M.v;
  });
  $$('.poster.missing').forEach(function (p) { p.classList.remove('missing'); });

  // Filme: Scroll spult (All-Intra), Datei je Gerät genau einmal setzen
  var films = $$('.film').map(function (sec) {
    var key = sec.getAttribute('data-film'), v = $('.vid', sec), dur = 0;
    var f = { sec: sec, v: v, key: key, loaded: false, dur: function () { return dur; }, steps: $$('.steps li', sec) };
    if (M.vid[key]) v.addEventListener('loadedmetadata', function () { dur = v.duration; sec.classList.add('has-vid'); requestAnimationFrame(frame); });
    return f;
  });
  var load = function (f) { if (f.loaded || !M.vid[f.key]) return; f.loaded = true; f.v.src = 'assets/vid/' + f.key + vm + '.mp4?v=' + M.v; f.v.load(); };
  if (films[0]) load(films[0]);
  var lio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; films.forEach(function (f) { if (f.sec === e.target) load(f); }); lio.unobserve(e.target); }); }, { rootMargin: '120% 0px' });
  films.slice(1).forEach(function (f) { lio.observe(f.sec); });

  // Uhr
  var ticks = $('.dial .ticks');
  for (var i = 0; i < 60; i++) {
    var a = i * 6 * Math.PI / 180, h = i % 5 === 0, r1 = h ? 78 : 86, r2 = 92;
    var l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    l.setAttribute('x1', 100 + r1 * Math.sin(a)); l.setAttribute('y1', 100 - r1 * Math.cos(a));
    l.setAttribute('x2', 100 + r2 * Math.sin(a)); l.setAttribute('y2', 100 - r2 * Math.cos(a));
    if (h) l.setAttribute('class', 'h'); ticks.appendChild(l);
  }
  var mins = function (t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; };
  var st = $$('.station').map(function (s) { return { el: s, m: mins(s.getAttribute('data-t')), l: s.getAttribute('data-l') }; });
  var hH = $('.h-hand'), mH = $('.m-hand'), tEls = $$('.clock .time,.mbar .time'), lab = $$('.clock .label,.mbar .mlabel'), mh = $('.mbar .mh'), mM = $('.mbar .mm'), clock = $('.clock'), stops = $$('.stops a');
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var lastTxt = '';
  function setClock(m, label) {
    var hh = Math.floor(m / 60), mm = Math.floor(m % 60);
    hH.setAttribute('transform', 'rotate(' + (((hh % 12) + mm / 60) * 30) + ' 100 100)');
    mH.setAttribute('transform', 'rotate(' + (m % 60) * 6 + ' 100 100)');
    var txt = pad(hh) + ':' + pad(mm);
    if (txt !== lastTxt) { tEls.forEach(function (e) { e.textContent = txt; }); lastTxt = txt; }
    lab.forEach(function (e) { if (e.textContent !== label) e.textContent = label; });
    if (mh) { mh.setAttribute('transform', 'rotate(' + (((hh % 12) + mm / 60) * 30) + ' 20 20)'); mM.setAttribute('transform', 'rotate(' + (m % 60) * 6 + ' 20 20)'); }
    document.body.style.setProperty('--tint', Math.max(0, Math.min(1, (m - 538) / (1185 - 538))).toFixed(3));
  }

  var nav = $('.nav');
  function frame() {
    var vh = innerHeight, mid = vh * .5;
    // Filme spulen
    films.forEach(function (f) {
      var r = f.sec.getBoundingClientRect(), span = f.sec.offsetHeight - vh;
      var p = Math.min(1, Math.max(0, -r.top / span));
      f.sec.style.setProperty('--p', p.toFixed(4));
      if (f.dur() && r.top < vh && r.bottom > 0) { var t = p * (f.dur() - .05); if (Math.abs(f.v.currentTime - t) > .03) f.v.currentTime = t; }
      f.steps.forEach(function (li) { li.classList.toggle('on', p >= parseFloat(li.getAttribute('data-at'))); });
    });
    // Uhrzeit aus Scrollstand: zwischen zwei Stationen gleitend
    var cur = 0, ref = 4; // Bezugslinie oben: Station erreicht = genau ihre Uhrzeit
    for (var i = 0; i < st.length; i++) if (st[i].el.getBoundingClientRect().top <= ref) cur = i;
    var a = st[cur], b = st[cur + 1], m = a.m;
    if (b) {
      var ta = a.el.getBoundingClientRect().top, tb = b.el.getBoundingClientRect().top;
      var k = Math.min(1, Math.max(0, (ref - ta) / Math.max(1, tb - ta)));
      m = a.m + (b.m - a.m) * k;
    }
    setClock(m, a.l);
    stops.forEach(function (s, i) { s.classList.toggle('on', i === cur); });
    // dunkle Flächen: Uhr hell schalten
    var darkNow = films.some(function (f) { var r = f.sec.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; }) ||
      $$('.night,.termin').some(function (s) { var r = s.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
    clock.classList.toggle('dark', darkNow);
    var overFilm = films.some(function (f) { var r = f.sec.getBoundingClientRect(); return r.top <= 1 && r.bottom > 70; });
    nav.classList.toggle('solid', !overFilm);
  }
  addEventListener('scroll', function () { requestAnimationFrame(frame); }, { passive: true });
  addEventListener('resize', frame);
  frame();
  // Film läuft beim Laden kurz an (Aktion ab der ersten Sekunde)
  setTimeout(function () { var f = films[0]; if (f && f.dur() && scrollY < 10) { f.v.play().catch(function () {}); setTimeout(function () { f.v.pause(); }, 1400); } }, 700);

  // Öffnungsstatus (Europe/Berlin): Mo–Fr 08:58–19:45, Sa 08:58–16:00
  function berlin() {
    var s = new Date().toLocaleString('en-US', { timeZone: 'Europe/Berlin', hour12: false, weekday: 'short', hour: '2-digit', minute: '2-digit' });
    var d = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(s.slice(0, 3)), hm = s.match(/(\d+):(\d+)/);
    return { d: d, m: (+hm[1] % 24) * 60 + +hm[2] };
  }
  function status() {
    var b = berlin(), end = b.d === 6 ? 960 : 1185, open = b.d >= 1 && b.m >= 538 && b.m < end;
    document.body.classList.toggle('closed', !open);
    $$('.open-short').forEach(function (e) { e.textContent = open ? 'Jetzt offen' : 'Geschlossen'; });
    $$('.hours tr').forEach(function (tr) { tr.classList.toggle('today', +tr.getAttribute('data-d') === b.d); });
  }
  status(); setInterval(status, 60000);

  // Reinlaufen: Zähler, Balken, Kinetik, Bild-Zoom
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target; io.unobserve(el);
      if (el.matches('.kinetic,.wide')) { el.classList.add('in'); return; }
      if (el.matches('.timeline,.rhythm')) { var b0 = performance.now(); (function g(t) { var k = Math.min(1, (t - b0) / 1300); el.style.setProperty('--g', (1 - Math.pow(1 - k, 3)).toFixed(3)); $$('li', el).forEach(function (li) { li.style.setProperty('--g', (1 - Math.pow(1 - k, 3)).toFixed(3)); }); if (k < 1) requestAnimationFrame(g); })(b0); return; }
      var to = parseFloat(el.getAttribute('data-count')), dec = +(el.getAttribute('data-dec') || 0), s0 = performance.now();
      (function step(t) { var k = Math.min(1, (t - s0) / 1500), v = to * (1 - Math.pow(1 - k, 3)); el.textContent = dec ? v.toFixed(dec).replace('.', ',') : Math.round(v).toLocaleString('de-DE'); if (k < 1) requestAnimationFrame(step); })(s0);
    });
  }, { threshold: .35 });
  $$('[data-count],.kinetic,.timeline,.rhythm,.wide').forEach(function (e) { io.observe(e); });

  // Termin am Zifferblatt
  var bd = $('.bdial'), bt = $('.bticks'), hand = $('.bhand'), knob = $('.knob'), tOut = $('.pick-time b');
  for (var hh = 1; hh <= 12; hh++) {
    var ang = hh * 30 * Math.PI / 180, x = 150 + 112 * Math.sin(ang), y = 150 - 112 * Math.cos(ang);
    var tx = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    var real = hh >= 9 ? hh : hh + 12; tx.textContent = real > 19 || real === 8 ? hh : real;
    if (hh === 8) tx.setAttribute('class', 'off');
    tx.setAttribute('x', x); tx.setAttribute('y', y); bt.appendChild(tx);
  }
  var pick = { m: 720 };
  function setPick(deg) {
    var h12 = ((deg % 360) + 360) % 360 / 30;           // 0..12
    var half = Math.round(h12 * 2) / 2; if (half >= 12) half -= 12;
    var h = Math.floor(half), mm = half % 1 ? 30 : 0, H = h >= 9 ? h : h + 12;
    if (H < 9) H = 9; if (H > 19 || (H === 19 && mm)) { H = 19; mm = 0; }
    pick.m = H * 60 + mm;
    var a = ((H % 12) + mm / 60) * 30;
    hand.setAttribute('transform', 'rotate(' + a + ' 150 150)'); knob.setAttribute('transform', 'rotate(' + a + ' 150 150)');
    var s = pad(H) + ':' + pad(mm); tOut.textContent = s; bd.setAttribute('aria-valuenow', H); bd.setAttribute('aria-valuetext', s);
    summary();
  }
  function angleFrom(ev) { var r = bd.getBoundingClientRect(), x = ev.clientX - r.left - r.width / 2, y = ev.clientY - r.top - r.height / 2; return Math.atan2(x, -y) * 180 / Math.PI; }
  var drag = false;
  bd.addEventListener('pointerdown', function (e) { drag = true; bd.setPointerCapture(e.pointerId); setPick(angleFrom(e)); });
  bd.addEventListener('pointermove', function (e) { if (drag) setPick(angleFrom(e)); });
  bd.addEventListener('pointerup', function () { drag = false; });
  bd.addEventListener('keydown', function (e) { var d = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15 }[e.key]; if (!d) return; e.preventDefault(); var cur = ((pick.m / 60) % 12) * 30; setPick(cur + d); });

  // Tage: die nächsten 6 Öffnungstage
  var days = $('.days'), wd = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], dt = new Date(), n = 0;
  while (n < 6) { dt.setDate(dt.getDate() + 1); if (dt.getDay() === 0) continue;
    var btn = document.createElement('button'); btn.setAttribute('role', 'radio'); btn.setAttribute('aria-checked', n === 0 ? 'true' : 'false');
    btn.textContent = wd[dt.getDay()] + ' ' + dt.getDate() + '.' + (dt.getMonth() + 1) + '.'; days.appendChild(btn); n++; }
  $$('[role=radiogroup]').forEach(function (g) { g.addEventListener('click', function (e) { var b = e.target.closest('[role=radio]'); if (!b) return; $$('[role=radio]', g).forEach(function (x) { x.setAttribute('aria-checked', x === b); }); summary(); }); });
  function summary() {
    var d = $('.days [aria-checked=true]'), b = $('.barbers [aria-checked=true]'), s = $('.svc [aria-checked=true]');
    $('.sum').textContent = (d ? d.textContent : '') + ' · ' + tOut.textContent + ' · ' + (b ? b.getAttribute('data-b') : '') + ' · ' + (s ? s.textContent + ' (' + s.getAttribute('data-m') + ' Min)' : '');
  }
  setPick(360); // 12:00
  $('.confirm').addEventListener('click', function () { $('.sum').textContent = 'Beispiel: ' + $('.sum').textContent + ' – Demo, es wurde nichts gebucht.'; });

  // Beispiel-Bewertungen nacheinander
  var qs = $$('.quotes blockquote'), qi = 0;
  setInterval(function () { qs[qi].classList.remove('on'); qi = (qi + 1) % qs.length; qs[qi].classList.add('on'); }, 5200);

  // Menü
  var burger = $('.burger'), menu = $('.menu');
  burger.addEventListener('click', function () { var o = menu.hidden; menu.hidden = !o; burger.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; nav.classList.toggle('solid', o || nav.classList.contains('solid')); });
  $$('.menu a').forEach(function (a) { a.addEventListener('click', function () { menu.hidden = true; burger.setAttribute('aria-expanded', false); document.body.style.overflow = ''; }); });

  // Demo-Bewerbung
  var f = $('.apply'); if (f) f.addEventListener('submit', function () { $('.sent', f).hidden = false; });
})();
