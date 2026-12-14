(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var root = document.querySelector('.adv'), YM = +root.dataset.metrika, html = document.documentElement;

  /* Цели Метрики: счётчик ставит Тильда, здесь только reachGoal */
  function track(goal, p) {
    (window.dataLayer = window.dataLayer || []).push({ event: goal, params: p || {} });
    try { if (typeof window.ym === 'function') window.ym(YM, 'reachGoal', goal, p || {}); } catch (e) {}
  }

  /* Метки живут 30 дней: виджет GetCourse читает их из адреса страницы */
  try {
    var url = new URL(location.href), utm = {}, DAY = 864e5;
    url.searchParams.forEach(function (v, k) { if (/^utm_/.test(k) && v) utm[k] = v; });
    if (Object.keys(utm).length) localStorage.setItem('adv27_utm', JSON.stringify({ t: Date.now(), utm: utm }));
    else {
      var saved = JSON.parse(localStorage.getItem('adv27_utm') || 'null');
      if (saved && Date.now() - saved.t < 30 * DAY) {
        Object.keys(saved.utm).forEach(function (k) { url.searchParams.set(k, saved.utm[k]); });
        history.replaceState(null, '', url.href);
      }
    }
  } catch (e) {}

  /* Видео в телевизоре: без звука, по кругу, как на главной */
  var v = root.querySelector('.tv__video');
  if (v && v.play) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }

  /* Окна */
  var opener = null;
  function open(dlg, from) { opener = from || null; dlg.hidden = false; html.classList.add('adv-lock'); dlg.querySelector('.dlg__win').focus(); }
  function close(dlg) { dlg.hidden = true; html.classList.remove('adv-lock'); if (opener) opener.focus(); }
  root.querySelectorAll('.dlg').forEach(function (dlg) {
    dlg.querySelector('.dlg__x').addEventListener('click', function () { close(dlg); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(dlg); });
  });
  document.addEventListener('keydown', function (e) {
    var dlg = root.querySelector('.dlg:not([hidden])');
    if (!dlg) return;
    if (e.key === 'Escape') close(dlg);
    if (e.key === 'Tab') {
      var win = dlg.querySelector('.dlg__win'), f = win.querySelectorAll('a, button, iframe'), a = document.activeElement;
      if (!f.length) return;
      if (!win.contains(a) || (!e.shiftKey && a === f[f.length - 1])) { e.preventDefault(); f[0].focus(); }
      else if (e.shiftKey && (a === f[0] || a === win)) { e.preventDefault(); f[f.length - 1].focus(); }
    }
  });

  /* «полный доступ в клуб» — попап с тем, что входит в клуб */
  root.querySelectorAll('.club-open').forEach(function (b) {
    function go() { track('advent_club_info'); open($('clubDlg'), b); }
    b.addEventListener('click', go);
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });

  /* Оплата: виджет GetCourse по клику; где виджета нет, заглушка */
  var pay = $('payBox');
  function showForm(b) {
    var sid = b.dataset.sid, id = b.dataset.widget, ready = !!(sid && id);
    $('payStub').hidden = ready; $('payFail').hidden = true;
    pay.querySelectorAll('.pay__slot').forEach(function (s) { s.hidden = true; });
    if (!ready) return;
    var slot = $('slot-' + sid);
    if (!slot) {
      slot = document.createElement('div'); slot.className = 'pay__slot'; slot.id = 'slot-' + sid; pay.appendChild(slot);
      var s = document.createElement('script');
      s.id = sid; s.src = 'https://my.walk-walk.ru/pl/lite/widget/script?id=' + id;
      s.onload = function () { document.dispatchEvent(new Event('StartWidget' + sid)); };
      s.onerror = function () { $('payFail').hidden = false; };
      slot.appendChild(s);
    }
    slot.hidden = false;
  }
  root.querySelectorAll('.pay-open').forEach(function (b) {
    b.addEventListener('click', function () {
      track('advent_pay_open', { term: b.dataset.id });
      $('payDlgT').innerHTML = b.dataset.title;
      showForm(b);
      open($('payDlg'), b);
    });
  });
  var y = $('footerYear');
  if (y) y.textContent = new Date().getFullYear();
})();
