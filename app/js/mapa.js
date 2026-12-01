// El mapa del 1 al 100: un juego de descubrir, sin puntos, sin fallos y sin reloj.
// Se encienden divisores (2, 3, 5, 9, 10) y se iluminan sus múltiplos: aparecen columnas y diagonales.
// Al tocar un número se ve cuántas veces cabe cada divisor encendido (n = k × q).
import * as audio from './audio.js';
import { say, plain } from './voice.js';
import { DIVISORS, MAX, COLORS, litBy, background } from './mapa-logic.js';
import { t, getLang } from './i18n.js';

const SPK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';

export function runMapa({ app, settings }) {
  const lang = getLang();
  const active = new Set();
  let picked = null; // número tocado
  let revealed = false; // ¿ha pedido ver qué patrón hay?
  let spoken = plain(t('mapaIntro'));
  let lit = new Set(); // números iluminados la última vez (para animar solo los nuevos)

  app.innerHTML = `<div class="bar"><span>${t('mapaTitle')}</span><span style="flex:1"></span>
      <button class="say" data-act="read" aria-label="${t('listen')}">${SPK}</button></div>
    <div class="card mapacard">
      <p class="q">${t('mapaIntro')}</p>
      <div class="divs" role="group" aria-label="${t('mapaLight')}">${DIVISORS.map((k) =>
        `<button class="div" data-act="div" data-k="${k}" style="--c:${COLORS[k]}" aria-pressed="false" aria-label="${t('mapaDivAria', k)}">${k}</button>`).join('')}</div>
      <div class="mapa" role="grid" aria-label="${t('mapaTitle')}">${Array.from({ length: MAX }, (_, j) =>
        `<button class="cell" data-act="cell" data-n="${j + 1}" aria-label="${j + 1}">${j + 1}</button>`).join('')}</div>
      <div id="info" aria-live="polite"></div>
    </div>`;
  const cells = [...app.querySelectorAll('.cell')];
  const $ = (s) => app.querySelector(s);

  function renderInfo() {
    const ks = DIVISORS.filter((k) => active.has(k));
    let html = '';
    if (picked) {
      const lines = ks.length
        ? ks.map((k) => (picked % k === 0
          ? `<div class="mline" style="--c:${COLORS[k]}">${t('mapaMult', picked, k, picked / k)}</div>`
          : `<div class="mline off">${t('mapaNot', picked, k)}</div>`)).join('')
        : `<div class="mline off">${t('mapaPickOn')}</div>`;
      html += `<div class="fb"><b class="pn">${picked}</b>${lines}</div>`;
    }
    if (ks.length === 1) {
      html += revealed
        ? `<div class="fb ok">${t('mapaFact', ks[0])}</div>`
        : `<div class="row"><button class="primary" data-act="reveal">${t('mapaFindBtn')}</button></div>`;
    } else if (ks.length > 1) {
      html += `<div class="fb">${t('mapaMany')}</div>`;
    }
    if (ks.length) html += `<div class="row"><button class="soft" data-act="clear">${t('mapaClear')}</button></div>`;
    $('#info').innerHTML = html;
  }

  function paint() {
    const now = new Set();
    cells.forEach((el, j) => {
      const n = j + 1;
      const divs = litBy(n, active);
      el.style.background = background(divs);
      el.classList.toggle('lit', divs.length > 0);
      el.classList.toggle('sel', n === picked);
      if (divs.length) {
        now.add(n);
        if (!lit.has(n)) { // los que se acaban de encender hacen un pequeño "pop", uno tras otro
          el.classList.remove('new');
          void el.offsetWidth;
          el.style.animationDelay = `${(n % 25) * 14}ms`;
          el.classList.add('new');
        }
      } else {
        el.classList.remove('new');
      }
    });
    lit = now;
    app.querySelectorAll('.div').forEach((b) => b.setAttribute('aria-pressed', active.has(+b.dataset.k)));
    renderInfo();
  }

  const onClick = (b) => {
    const a = b.dataset.act;
    if (a === 'read') return say(spoken, lang);
    if (a === 'div') {
      const k = +b.dataset.k;
      if (active.has(k)) active.delete(k); else { active.add(k); audio.melody([0, 2, 4, 5], 0.11); }
      revealed = false;
      paint();
      spoken = plain(t('mapaIntro'));
    } else if (a === 'cell') {
      picked = +b.dataset.n;
      audio.note(picked % 9);
      paint();
      spoken = plain($('#info .fb')?.textContent || t('mapaIntro'));
      if (settings.read) say(spoken, lang);
    } else if (a === 'reveal') {
      revealed = true;
      renderInfo();
      spoken = plain($('#info .fb.ok')?.textContent || '');
      if (settings.read) say(spoken, lang);
    } else if (a === 'clear') {
      active.clear();
      picked = null;
      revealed = false;
      paint();
      spoken = plain(t('mapaIntro'));
    }
    return undefined;
  };

  paint();
  if (settings.read) say(spoken, lang);
  return { onClick, dispose() {} };
}
