(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var M = window.NU || { v: '1', img: {} };
  var mob = matchMedia('(max-width:767px) and (min-height:501px)').matches;

  // Bilder nur einsetzen, wenn vorhanden – sonst Element ausblenden (keine Platzhalter)
  $$('img[data-src]').forEach(function (im) {
    var k = im.getAttribute('data-src'), box = im.closest('figure,.looks a') || im;
    if (!M.img[k]) { box.classList.add('missing'); if (im.closest('.barbers')) im.remove(); return; }
    im.loading = 'lazy'; im.decoding = 'async';
    im.src = '../assets/img/' + k + (mob && M.img[k] > 1 ? '-m' : '') + '.jpg?v=' + M.v;
  });

  // Kopfzeile: über dem Hero transparent, danach hell
  var top = $('.top'), hero = $('.hero'), dock = $('.dock'), book = $('#termin');
  function onScroll() {
    var hb = hero.getBoundingClientRect().bottom;
    top.classList.toggle('solid', hb < 70 || !$('.sheet').hidden);
    if (dock) { var r = book.getBoundingClientRect(); dock.classList.toggle('off', scrollY < innerHeight * .5 || (r.top < innerHeight && r.bottom > 0)); }
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Menü
  var burger = $('.burger'), sheet = $('.sheet');
  function setMenu(o) { sheet.hidden = !o; burger.setAttribute('aria-expanded', o); burger.setAttribute('aria-label', o ? 'Menü schließen' : 'Menü öffnen'); document.body.style.overflow = o ? 'hidden' : ''; onScroll(); }
  burger.addEventListener('click', function () { setMenu(sheet.hidden); });
  $$('.sheet a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) setMenu(false); });

  // Öffnungsstatus (Europe/Berlin): Mo–Fr 08:58–19:45, Sa 08:58–16:00
  function status() {
    var s = new Date().toLocaleString('en-US', { timeZone: 'Europe/Berlin', hour12: false, weekday: 'short', hour: '2-digit', minute: '2-digit' });
    var d = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(s.slice(0, 3)), hm = s.match(/(\d+):(\d+)/), m = (+hm[1] % 24) * 60 + +hm[2];
    var open = d >= 1 && m >= 538 && m < (d === 6 ? 960 : 1185);
    document.body.classList.toggle('closed', !open);
    $$('.open-short').forEach(function (e) { e.textContent = open ? 'Jetzt offen' : 'Geschlossen'; });
    $$('.hours tr').forEach(function (tr) { tr.classList.toggle('today', +tr.getAttribute('data-d') === d); });
  }
  status(); setInterval(status, 60000);

  // Termin: Tage, Zeiten, Auswahl
  var wd = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], dt = new Date(), n = 0, days = $('.days'), times = $('.times');
  function radio(txt, on, extra) { var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', on ? 'true' : 'false'); b.textContent = txt; if (extra) b.setAttribute('data-sat', '1'); return b; }
  while (n < 6) { dt.setDate(dt.getDate() + 1); if (dt.getDay() === 0) continue; days.appendChild(radio(wd[dt.getDay()] + ' ' + dt.getDate() + '.' + (dt.getMonth() + 1) + '.', n === 0, dt.getDay() === 6)); n++; }
  function fillTimes() {
    var sat = $('.days [aria-checked=true]').hasAttribute('data-sat'), last = sat ? 15 * 60 : 19 * 60, keep = $('.times [aria-checked=true]'), kept = keep ? keep.textContent : '12:00';
    times.innerHTML = '';
    for (var m = 9 * 60; m <= last; m += 30) { var t = (m / 60 | 0) + ':' + (m % 60 ? '30' : '00'); t = (t.length < 5 ? '0' : '') + t; times.appendChild(radio(t, t === kept)); }
    if (!$('.times [aria-checked=true]')) times.children[Math.min(6, times.children.length - 1)].setAttribute('aria-checked', 'true');
  }
  fillTimes();
  $$('[role=radiogroup]').forEach(function (g) {
    g.addEventListener('click', function (e) { var b = e.target.closest('[role=radio]'); if (!b) return; $$('[role=radio]', g).forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); }); if (g === days) fillTimes(); summary(); });
    g.addEventListener('keydown', function (e) { var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; var all = $$('[role=radio]', g), i = all.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); var nb = all[(i + d + all.length) % all.length]; nb.focus(); nb.click(); });
  });
  function summary() {
    var d = $('.days [aria-checked=true]'), t = $('.times [aria-checked=true]'), b = $('.barbers [aria-checked=true]'), s = $('.svc [aria-checked=true]');
    $('.sum').textContent = [d && d.textContent, t && t.textContent + ' Uhr', b && b.getAttribute('data-b'), s && s.textContent].filter(Boolean).join(' · ');
  }
  summary();
  $('.confirm').addEventListener('click', function () { summary(); $('.sum').textContent = 'Beispiel: ' + $('.sum').textContent + ' – Demo, es wurde nichts gebucht.'; });

  // Demo-Bewerbung
  var f = $('.apply');
  f.addEventListener('submit', function (e) { e.preventDefault(); if (!f.checkValidity()) { f.reportValidity(); return; } $('.sent', f).hidden = false; });
})();
