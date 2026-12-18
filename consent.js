/*
 * Ostia cookie consent, following the GOV.UK Design System cookie banner and cookies page patterns.
 *
 * - HubSpot tracking (analytics) only loads after the visitor accepts analytics cookies.
 * - The banner shows on every page until a choice is made (not on the cookies page itself).
 * - The cookies page (/cookies.html) has a Yes/No form to change the choice at any time.
 * - The choice is stored in this browser for 12 months, then we ask again.
 * - Bump POLICY_VERSION when cookies change, to ask everyone again.
 */
(function () {
  'use strict';
  var KEY = 'ostia_consent';
  var POLICY_VERSION = 2;
  var MAX_AGE_MS = 365 * 24 * 3600 * 1000;
  var HUBSPOT_SRC = 'https://js-ap1.hs-scripts.com/443985744.js';
  var HUBSPOT_COOKIES = ['__hstc', 'hubspotutk', '__hssc', '__hssrc', '__hs_initial_opt_in', '__hs_cookie_cat_pref'];
  var COOKIES_PAGE = '/cookies.html';

  /* ---------- stored choice ---------- */
  function read() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!c || c.v !== POLICY_VERSION || Date.now() - c.t > MAX_AGE_MS) return null;
      return c;
    } catch (e) { return null; }
  }
  function save(analytics) {
    try { localStorage.setItem(KEY, JSON.stringify({ v: POLICY_VERSION, t: Date.now(), analytics: !!analytics })); } catch (e) {}
  }

  /* ---------- HubSpot ---------- */
  function loadHubSpot() {
    if (document.getElementById('hs-script-loader')) return;
    var s = document.createElement('script');
    s.id = 'hs-script-loader'; s.async = true; s.defer = true; s.src = HUBSPOT_SRC;
    document.body.appendChild(s);
  }
  function removeHubSpot() {
    try { (window._hsq = window._hsq || []).push(['revokeCookieConsent']); } catch (e) {}
    var parts = location.hostname.split('.');
    var domains = ['', location.hostname, '.' + location.hostname];
    if (parts.length >= 2) domains.push('.' + parts.slice(-2).join('.'));
    HUBSPOT_COOKIES.forEach(function (name) {
      domains.forEach(function (d) {
        document.cookie = name + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
      });
    });
  }
  function apply(analytics) { if (analytics) loadHubSpot(); else removeHubSpot(); }

  /* ---------- helpers ---------- */
  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]);
    if (text) e.textContent = text;
    return e;
  }
  function onCookiesPage() { return location.pathname.replace(/\/+$/, '') === COOKIES_PAGE.replace(/\/+$/, ''); }

  /* ---------- banner ---------- */
  function showBanner() {
    var banner = el('div', { class: 'cookie-banner', role: 'region', 'aria-label': 'Cookies on Ostia Consultancy' });
    var wrap = el('div', { class: 'wrap' });
    banner.appendChild(wrap);

    var question = el('div', { class: 'cookie-message' });
    question.appendChild(el('h2', { class: 'cookie-heading' }, 'Cookies on Ostia Consultancy'));
    question.appendChild(el('p', null, 'We use some essential cookies to make this website work.'));
    question.appendChild(el('p', null, 'We\u2019d also like to use analytics cookies so we can understand how you use the website and make improvements.'));
    var actions = el('div', { class: 'cookie-actions' });
    var accept = el('button', { type: 'button', class: 'btn cookie-btn' }, 'Accept analytics cookies');
    var reject = el('button', { type: 'button', class: 'btn cookie-btn' }, 'Reject analytics cookies');
    var view = el('a', { href: COOKIES_PAGE, class: 'cookie-view' }, 'View cookies');
    actions.appendChild(accept); actions.appendChild(reject); actions.appendChild(view);
    question.appendChild(actions);
    wrap.appendChild(question);

    function confirm(analytics) {
      save(analytics); apply(analytics);
      var done = el('div', { class: 'cookie-message', tabindex: '-1' });
      var p = el('p', null, analytics ? 'You\u2019ve accepted analytics cookies. ' : 'You\u2019ve rejected analytics cookies. ');
      p.appendChild(document.createTextNode('You can '));
      p.appendChild(el('a', { href: COOKIES_PAGE }, 'change your cookie settings'));
      p.appendChild(document.createTextNode(' at any time.'));
      done.appendChild(p);
      var hide = el('button', { type: 'button', class: 'btn cookie-btn' }, 'Hide cookie message');
      hide.addEventListener('click', function () { banner.remove(); });
      done.appendChild(el('div', { class: 'cookie-actions' })).appendChild(hide);
      wrap.replaceChildren(done);
      done.focus();
    }
    accept.addEventListener('click', function () { confirm(true); });
    reject.addEventListener('click', function () { confirm(false); });

    document.body.insertBefore(banner, document.body.firstChild);
  }

  /* ---------- cookies page form ---------- */
  function setupForm() {
    var form = document.getElementById('cookie-settings-form');
    if (!form) return;
    var current = read();
    var yes = form.querySelector('input[name="analytics"][value="yes"]');
    var no = form.querySelector('input[name="analytics"][value="no"]');
    if (current && current.analytics) yes.checked = true; else no.checked = true;
    form.hidden = false;
    var fallback = document.getElementById('cookie-settings-nojs');
    if (fallback) fallback.hidden = true;

    var back = null;
    try {
      if (document.referrer) {
        var r = new URL(document.referrer);
        if (r.origin === location.origin && r.pathname !== location.pathname) back = r.pathname + r.search;
      }
    } catch (e) {}

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var analytics = yes.checked;
      save(analytics); apply(analytics);
      var note = document.getElementById('cookie-saved');
      note.replaceChildren();
      note.appendChild(el('h2', { class: 'saved-title' }, 'Success'));
      note.appendChild(el('p', { class: 'saved-text' }, 'You\u2019ve set your cookie preferences.'));
      if (back) {
        var p = el('p'); p.appendChild(el('a', { href: back }, 'Go back to the page you were looking at')); note.appendChild(p);
      }
      note.hidden = false;
      note.focus();
      window.scrollTo({ top: note.getBoundingClientRect().top + window.scrollY - 100 });
    });
  }

  /* ---------- start ---------- */
  function init() {
    var c = read();
    if (c && c.analytics) loadHubSpot();
    if (!c && !onCookiesPage()) showBanner();
    setupForm();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
