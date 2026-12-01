// El mapa del 1 al 100, con el sistema del escenario (dic. 2026). Un juego de descubrir: sin puntos, sin fallos y sin reloj.
// Se encienden divisores (2, 3, 5, 9, 10) y se iluminan sus múltiplos: aparecen columnas y diagonales.
// Al tocar un número se ve en qué tablas está (n = k × q). "Què hi veus?" confirma el patrón después de mirarlo.
import * as audio from './audio.js';
import { say, plain } from './voice.js';
import { DIVISORS, MAX, COLORS, litBy, background } from './mapa-logic.js';
import { t, getLang } from './i18n.js';
import { screen, backPill } from './escenari.js';

/** env: { app, settings, home() } */
export function runMapa(env) {
  const { app, settings } = env;
  const lang = getLang();
  const active = new Set();
  let picked = null; // número tocado
  let revealed = false; // ¿ha pedido ver el patrón?
  let lit = new Set(); // casillas encendidas la última vez (para animar solo las nuevas)
  let pickedSpeech = ''; // lo que se dice al tocar un número, con sus pausas
  let spoken = plain(t('mapaIntro'));
  const speak = (text) => say(text, lang);
  const announce = (text) => { spoken = plain(text); if (settings.read && spoken) speak(spoken); };
  document.body.classList.add('escena');

  app.innerHTML = screen({
    back: backPill(t('ceHome')),
    inner: `
      <p class="etapa">${t('mapaKicker')}</p>
      <h1>${t('mapaTitle')}</h1>
      <p class="text">${t('mapaIntro')}</p>
      <div class="grupbtns" role="group" aria-label="${t('mapaLight')}">${DIVISORS.map((k) =>
        `<button class="gb" type="button" data-act="div" data-k="${k}" style="--c:${COLORS[k]}" aria-pressed="false" aria-label="${t('mapaDivAria', k)}">
          <span class="punt" style="background:${COLORS[k]}"></span><b>${k}</b><small>${t('coreoGroup', k)}</small></button>`).join('')}</div>
      <div class="quadricula" role="group" aria-label="${t('mapaTitle')}">${Array.from({ length: MAX }, (_, j) =>
        `<button class="casella" type="button" data-act="cell" data-n="${j + 1}">${j + 1}</button>`).join('')}</div>
      <div id="info" aria-live="polite"></div>`,
  });
  window.scrollTo(0, 0);
  if (settings.read) speak(spoken);
  const root = app.querySelector('.pantalla');
  const cells = [...root.querySelectorAll('.casella')];
  const $ = (q) => root.querySelector(q);

  function renderInfo() {
    const ks = DIVISORS.filter((k) => active.has(k));
    let html = '';
    if (picked) {
      pickedSpeech = `${picked}. ${ks.length ? ks.map((k) => (picked % k === 0 ? t('mapaMult', picked, k, picked / k) : t('mapaNot', picked, k))).join('. ') : t('mapaPickOn')}`;
      const lines = ks.length
        ? ks.map((k) => (picked % k === 0
          ? `<span class="linia" style="--c:${COLORS[k]}">${t('mapaMult', picked, k, picked / k)}</span>`
          : `<span class="linia no">${t('mapaNot', picked, k)}</span>`)).join('')
        : `<span class="linia no">${t('mapaPickOn')}</span>`;
      html += `<div class="pista triat"><span class="gran">${picked}</span>${lines}</div>`;
    }
    if (ks.length === 1) {
      html += revealed
        ? `<div class="regla"><span class="etiqueta">${t('mapaFindBtn')}</span><p>${t('mapaFact', ks[0])}</p></div>`
        : `<button class="boto principal" type="button" data-act="reveal">${t('mapaFindBtn')}</button>`;
    } else if (ks.length > 1) {
      html += `<div class="regla"><p>${t('mapaMany')}</p></div>`;
    }
    if (ks.length || picked) html += `<button class="boto lleuger" type="button" data-act="clear">${t('mapaClear')}</button>`;
    $('#info').innerHTML = html;
  }

  function paint() {
    const now = new Set();
    cells.forEach((el, j) => {
      const n = j + 1;
      const divs = litBy(n, active);
      el.style.background = background(divs);
      el.classList.toggle('encesa', divs.length > 0);
      el.classList.toggle('triada', n === picked);
      el.setAttribute('aria-label', divs.length ? `${n}: ${divs.map((k) => t('mapaDivAria', k)).join(', ')}` : `${n}`);
      if (divs.length) {
        now.add(n);
        if (!lit.has(n)) { // las que se acaban de encender aparecen una tras otra
          el.classList.remove('nova');
          void el.offsetWidth;
          el.style.animationDelay = `${(n % 25) * 14}ms`;
          el.classList.add('nova');
        }
      } else {
        el.classList.remove('nova');
      }
    });
    lit = now;
    root.querySelectorAll('[data-act="div"]').forEach((b) => {
      const on = active.has(+b.dataset.k);
      b.setAttribute('aria-pressed', on);
      b.classList.toggle('encesa', on);
    });
    renderInfo();
  }

  const onClick = (b) => {
    const a = b.dataset.act;
    if (a === 'read') return speak(spoken);
    if (a === 'back') return env.home();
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
      announce(pickedSpeech);
    } else if (a === 'reveal') {
      revealed = true;
      audio.chord();
      renderInfo();
      announce($('#info .regla p')?.textContent || '');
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
  return { onClick, dispose() { document.body.classList.remove('escena'); } };
}
