// La coreografía final: dado un número, elegir qué grupos (2, 3, 5, 9, 10) pueden bailarlo.
// Cada acierto añade un compás a la música (las notas de los grupos que bailan). Pistas graduadas, sin castigo.
// Todos los textos salen de i18n.js (catalán por defecto).
import * as audio from './audio.js';
import { say, stop, plain } from './voice.js';
import { GROUPS, digitsOf, digitSum, lastDigit, groupsFor, wrongGroup, barFor, buildItems } from './coreo-logic.js';
import { store, recordResult, dueItems } from './store.js';
import { t, getLang } from './i18n.js';
import { tableStrip } from './tabla.js';

const SPK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';

const sumLineOf = (n) => `${digitsOf(n).join(' + ')} = <b>${digitSum(n)}</b>`;

export function runCoreo(env) {
  const { app, settings } = env;
  const lang = getLang();
  const steps = buildItems({ due: dueItems(0, 2) });

  let i = 0;
  let spoken = '';
  let first = 0;
  let asked = 0;
  const seen = new Set(); // ejercicios ya hechos: al repetirlos no cuentan otra vez
  const tune = []; // un compás (lista de notas) por cada acierto
  const state = { onClick: () => {}, dead: false };
  const speak = (text) => say(text, lang);

  function frame(inner, speech) {
    spoken = speech || '';
    const pct = Math.round((i / steps.length) * 100);
    app.innerHTML = `<div class="bar">${i > 0 ? `<button class="soft say" data-act="back" aria-label="${t('backAria')}">← ${t('backBtn')}</button>` : ''}<span>${t('progress', i + 1, steps.length)}</span><div class="prog"><i style="width:${pct}%"></i></div>
      <button class="say" data-act="read" aria-label="${t('listen')}">${SPK}</button></div><div class="card">${inner}</div>`;
    window.scrollTo(0, 0);
    return app.querySelector('.card');
  }

  function show() {
    if (state.dead) return;
    if (!steps[i]) return finish();
    questionScreen(steps[i]);
    // Lectura automática en el mismo toque que abre la pantalla: Safari no deja arrancar la voz un rato después.
    if (settings.read && spoken) speak(spoken);
  }

  function advance() { i += 1; show(); }
  function back() { if (i <= 0) return; stop(); i -= 1; show(); }

  function questionScreen(st) {
    const { n } = st;
    const truth = groupsFor(n);
    const d = lastDigit(n);
    const chosen = new Set();
    let hint = 0;
    let missed = false;
    let answered = false;
    let tableOpen = null; // tabla que se está viendo: 3, 9 o ninguna
    const repeat = seen.has(i);
    seen.add(i);

    const card = frame(
      `<p class="q" id="instr"></p><div id="digits"></div><div id="groups" class="groups"></div><div id="controls"></div><div id="tblbtns"></div><div id="tbl"></div><div id="fb"></div>`,
      '',
    );
    const $ = (s) => card.querySelector(s);

    const hintHtml = (level) => {
      if (level === 1) return t('coreoHint1');
      if (level === 2) return t('coreoHint2', d, sumLineOf(n));
      const k = wrongGroup(n, chosen);
      return k === null ? t('coreoHint3Ok') : t('coreoHint3', k, d, digitSum(n));
    };

    function renderGroups() {
      $('#groups').innerHTML = GROUPS.map((k) => {
        const on = chosen.has(k);
        const cls = answered ? (truth.includes(k) ? 'yes' : 'off') : on ? 'on' : '';
        return `<button class="gbtn ${cls}" data-act="grp" data-k="${k}" aria-pressed="${on}" ${answered ? 'disabled' : ''}>
          <b>${k}</b><small>${t('coreoGroup', k)}</small></button>`;
      }).join('');
    }

    function render() {
      $('#instr').innerHTML = t('coreoAsk', n);
      // El número se lee como número, no cifra a cifra.
      spoken = plain($('#instr').innerHTML);
      $('#digits').innerHTML = `<div class="big digits" role="img" aria-label="${n}">${digitsOf(n).map((x) => `<span>${x}</span>`).join('')}</div>`;
      renderGroups();
      $('#controls').innerHTML = answered ? ''
        : `<div class="row"><button class="primary big-btn" data-act="dance">${t('coreoDance')}</button></div>`
          + (hint < 3 ? `<div class="row"><button class="soft" data-act="hint">${t('hintBtn')}</button></div>` : '');
      renderTable();
    }

    // Apoyo, no pista: la tabla del 3 o del 9, completa y sin marcar ningún número.
    function renderTable() {
      $('#tblbtns').innerHTML = answered ? '' : `<div class="row">${[3, 9].map((k) =>
        `<button class="soft" data-act="table" data-k="${k}" aria-expanded="${tableOpen === k}">${t('tableBtn', k, tableOpen === k)}</button>`).join('')}</div>`;
      $('#tbl').innerHTML = !answered && tableOpen ? tableStrip(tableOpen) : '';
    }

    function renderHint(prefix = '') {
      $('#fb').innerHTML = hint ? `<div class="fb hint">${prefix}${hintHtml(hint)}</div>` : '';
    }

    function why(k) {
      const ok = truth.includes(k);
      const sum = digitSum(n);
      return k === 3 || k === 9 ? t('coreoWhyDigits', k, d, sum, ok, sumLineOf(n)) : t('coreoWhyLast', k, d, sum, ok, '');
    }

    function check() {
      if (wrongGroup(n, chosen) !== null) {
        missed = true;
        hint = Math.min(3, hint + 1);
        render();
        renderHint(t('almost'));
        return;
      }
      answered = true;
      if (!missed && !repeat) first += 1;
      if (!repeat) {
        recordResult(`f:${n}`, t('coreoLabel', n), { n, k: 0 }, { missed, firstTry: !missed && hint === 0 });
        tune.push(barFor(n));
      }
      audio.melody(barFor(n), 0.2); // el compás de este acierto
      render();
      const rows = GROUPS.map((k) => `<li class="${truth.includes(k) ? 'yes' : 'no'}"><b>${k}</b> ${truth.includes(k) ? '✓' : '✗'} ${why(k)}</li>`).join('');
      const bar = t('coreoBar', truth.length);
      $('#fb').innerHTML = `<div class="fb ok"><b>${t('good')}</b> ${bar}<ul class="why">${rows}</ul>
        <div class="row"><button class="primary" data-act="next">${i + 1 < steps.length ? t('next') : t('seeResult')}</button></div></div>`;
      spoken = plain(`${t('good')} ${bar} ${GROUPS.map(why).join(' ')}`);
      if (settings.read) speak(spoken);
    }

    if (!repeat) asked += 1;
    render();

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'grp' && !answered) {
        const k = +b.dataset.k;
        if (chosen.has(k)) chosen.delete(k); else { chosen.add(k); audio.note(GROUPS.indexOf(k)); }
        renderGroups();
      } else if (a === 'table') {
        const k = +b.dataset.k;
        tableOpen = tableOpen === k ? null : k;
        renderTable();
      } else if (a === 'dance') {
        check();
      } else if (a === 'hint') {
        hint = Math.min(3, hint + 1);
        render();
        renderHint();
      } else if (a === 'next') {
        advance();
      }
    };
  }

  /* ---------- final: la coreografía entera suena ---------- */
  function finish() {
    if (state.dead) return;
    store.set('coreoDone', true);
    spoken = '';
    const flat = tune.flat();
    app.innerHTML = `<div class="card end"><h2>${t('endTitle')}</h2>
      ${asked ? `<p>${t('coreoEnd', first, asked)}</p>` : ''}
      <div class="row">${flat.length ? `<button data-act="melody">${t('coreoMelodyBtn')}</button>` : ''}<button data-act="back">← ${t('backBtn')}</button><button class="primary" data-act="again">${t('againBtn')}</button></div>
      <p class="note">${t('endNote')}</p></div>`;
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'melody') audio.melody(flat, 0.26);
      else if (a === 'again') env.restart();
    };
  }

  show();

  return {
    onClick: (b) => {
      if (b.dataset.act === 'read') return speak(spoken);
      if (b.dataset.act === 'back') return back();
      return state.onClick(b);
    },
    dispose() { state.dead = true; },
  };
}
