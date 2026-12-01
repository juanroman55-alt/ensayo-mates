// Juego "Última cifra" (2, 5 y 10). Flujo de una sesión:
//   Audición (decenas ya hechas + sueltas que se agrupan) · La regla (tocar cada última cifra del 0 al 9)
//   — una vez por divisor, solo la primera vez — y después los ejercicios con pista graduada.
// Todos los textos salen de i18n.js (catalán por defecto).
import * as audio from './audio.js';
import { say, stop, plain } from './voice.js';
import { dancerIcon } from './circle.js';
import { KS, AUDITION, lastDigit, leftover, buildItems } from './ultima-logic.js';
import { store, recordResult, dueItems } from './store.js';
import { t, getLang } from './i18n.js';

const SPK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
const pick = (a) => a[Math.floor(Math.random() * a.length)];

const digitsHtml = (n, cur = -1) =>
  `<div class="big digits" role="img" aria-label="${n}">${String(n).split('')
    .map((d, i) => `<span class="${i === cur ? 'cur' : ''}">${d}</span>`).join('')}</div>`;

// Dibujo de la pista 2: las d bailarinas sueltas en grupos de k; las que no completan grupo, con borde discontinuo.
const groupsHtml = (d, k) => {
  const full = Math.floor(d / k);
  const r = d % k;
  const grp = (n, cls = '') => `<span class="grp ${cls}">${dancerIcon().repeat(n)}</span>`;
  return d === 0 ? '' : `<div class="hintgroups" role="img" aria-label="${t('groupsAria', full, k, r)}">${grp(k).repeat(full)}${r ? grp(r, 'left') : ''}</div>`;
};

/**
 * env: { app, settings, restart() }
 * opts: { introOnly }
 */
export function runUltima(env, opts = {}) {
  const { app, settings } = env;
  const lang = getLang();
  const introDone = store.get('introDoneU', false);
  const due = KS.flatMap((k) => dueItems(k, 1));

  const steps = [];
  if (!introDone || opts.introOnly) {
    for (const a of AUDITION) { steps.push({ kind: 'aud', ...a }); steps.push({ kind: 'rule', k: a.k }); }
  }
  if (!opts.introOnly) steps.push(...buildItems({ due }).map((it) => ({ kind: 'q', ...it })));

  let i = 0;
  let spoken = '';
  let first = 0;
  let asked = 0;
  const seen = new Set(); // ejercicios ya hechos: al repetirlos no cuentan otra vez
  const tune = [];
  let lastNote = 4;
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
    const st = steps[i];
    if (!st) return finish();
    ({ aud: audScreen, rule: ruleScreen, q: questionScreen })[st.kind](st);
    // Lectura automática en el mismo toque que abre la pantalla: Safari no deja arrancar la voz un rato después.
    if (settings.read && spoken) speak(spoken);
  }

  function advance() { i += 1; show(); }
  function back() { if (i <= 0) return; stop(); i -= 1; show(); }

  /* ---------- audición: decenas ya hechas y sueltas que se agrupan ---------- */
  function audScreen(st) {
    const { k, n } = st;
    const tens = Math.floor(n / 10);
    const u = n % 10;
    const r = leftover(u, k);
    const slots = Math.ceil(u / k) * k;
    let placed = 0;
    const group = `<span class="grp">${dancerIcon().repeat(k)}</span>`;
    const rows = Array.from({ length: tens }, () => `<div class="tenrow">${group.repeat(10 / k)}</div>`).join('');
    const intro = t('audIntro', n, k, tens, u);

    const card = frame(
      `<p class="q" id="instr">${intro}</p>
       <div class="tens" role="img" aria-label="${t('tensAria', tens)}">${rows}</div>
       <div class="rows" style="--cols:${k}">${Array.from({ length: slots }, (_, j) => `<div class="slot" data-slot="${j}"></div>`).join('')}</div>
       <div class="wings" aria-label="${t('wings')}">${Array.from({ length: u }, () => `<button class="wait" data-act="place" aria-label="${t('placeAria')}">${dancerIcon()}</button>`).join('')}</div>
       <div id="fb"></div>`,
      plain(intro),
    );
    const fb = card.querySelector('#fb');

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'place' && placed < u) {
        const slot = card.querySelector(`[data-slot="${placed}"]`);
        slot.innerHTML = dancerIcon();
        slot.classList.add('filled');
        audio.note(placed);
        b.remove();
        placed += 1;
        if (placed === u) {
          if (r) for (let j = u - r; j < u; j++) card.querySelector(`[data-slot="${j}"]`).classList.add('left');
          else audio.chord();
          const msg = r === 0 ? t('audEndZero', k, u) : t('audEndLeft', k, u, r);
          fb.innerHTML = `<div class="fb ok">${msg}<div class="row"><button class="primary" data-act="next">${t('next')}</button></div></div>`;
          spoken = plain(msg);
          if (settings.read) speak(spoken);
        }
      } else if (a === 'next') {
        advance();
      }
    };
  }

  /* ---------- la regla: tocar cada última cifra del 0 al 9 ---------- */
  function ruleScreen(st) {
    const { k } = st;
    let seq = []; // cifras tocadas, en orden: forman un número
    const lastSeen = new Set(); // últimas cifras distintas probadas (con 4 aparece la regla)
    const intro = t('ruleUIntro', k);
    const card = frame(
      `<p class="q" id="instr">${intro}</p>
       <div class="digitpad">${Array.from({ length: 10 }, (_, d) => `<button data-act="dig" data-d="${d}" aria-label="${t('digitAria', d)}">${d}</button>`).join('')}</div>
       <div id="seq" class="seq" aria-live="polite"></div>
       <div id="fb" aria-live="polite"></div>`,
      plain(intro),
    );
    const fb = card.querySelector('#fb');
    const rule = () => (lastSeen.size >= 4
      ? `<div class="rule">${t('ruleUBox', k)}</div><div class="row"><button class="primary" data-act="next">${t('understood')}</button></div>` : '');

    function paint() {
      const lastD = seq[seq.length - 1];
      card.querySelectorAll('[data-act="dig"]').forEach((el) => {
        const d = +el.dataset.d;
        el.classList.toggle('sel', seq.includes(d) && d !== lastD);
        el.classList.toggle('last', d === lastD);
      });
      // El número formado, con la última cifra en dorado.
      card.querySelector('#seq').innerHTML = seq.length
        ? `<div class="big digits" role="img" aria-label="${seq.join('')}">${seq.map((d, j) => `<span class="${j === seq.length - 1 ? 'cur' : ''}">${d}</span>`).join('')}</div>
           <div class="row"><button class="soft" data-act="clear">${t('otherNumber')}</button></div>` : '';
    }

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'clear') {
        seq = [];
        paint();
        fb.innerHTML = rule();
        spoken = intro;
      } else if (a === 'dig') {
        const d = +b.dataset.d;
        // Tocar una cifra que ya está marcada reinicia el número: queda vacío, listo para empezar otro.
        if (seq.includes(d)) {
          seq = [];
          paint();
          fb.innerHTML = rule();
          spoken = intro;
          return;
        }
        seq.push(d);
        lastSeen.add(d);
        paint();
        const r = leftover(d, k);
        if (r === 0) audio.chord(); else audio.note(d);
        const msg = r === 0 ? t('digitOk', d, k) : t('digitNo', d, k, r);
        fb.innerHTML = `<div class="fb ${r === 0 ? 'ok' : 'hint'}">${msg}${rule()}</div>`;
        spoken = `${seq.join('')}. ${plain(msg)}${lastSeen.size >= 4 ? ` ${plain(t('ruleUBox', k))}` : ''}`;
      } else if (a === 'next') {
        advance();
      }
    };
  }

  /* ---------- ejercicios con pista graduada ---------- */
  function questionScreen(st) {
    const { n, k, divisible } = st;
    const d = lastDigit(n);
    const r = leftover(d, k);
    let hint = 0;
    let missed = false;
    let answered = false;
    const repeat = seen.has(i);
    seen.add(i);

    const card = frame(
      `<p class="q" id="instr"></p><div id="digits"></div><div id="controls"></div><div id="fb"></div>`,
      '',
    );
    const $ = (s) => card.querySelector(s);

    const hintHtml = (level) => (level === 1 ? t('hintU1', d, k) : level === 2 ? t('hintU2', d, k) + groupsHtml(d, k) : t('hintU3', d, k, r) + groupsHtml(d, k));

    function render() {
      $('#instr').innerHTML = answered ? t('result', n, divisible, k) : t('instrAsk', n, k, true);
      // El número se lee como número ("cent trenta-set"), no cifra a cifra.
      spoken = plain($('#instr').innerHTML) + ($('#instr').innerHTML.includes(`>${n}<`) ? '' : t('numberIs', n));
      $('#digits').innerHTML = digitsHtml(n, hint >= 1 ? String(n).length - 1 : -1);
      $('#controls').innerHTML = answered ? '' : `<div class="row"><button data-act="ans" data-v="1">${t('yes')}</button><button data-act="ans" data-v="0">${t('no')}</button></div>`
        + (hint < 3 ? `<div class="row"><button class="soft" data-act="hint">${t('hintBtn')}</button></div>` : '');
    }

    function renderHint(prefix = '') {
      $('#fb').innerHTML = hint ? `<div class="fb hint">${prefix}${hintHtml(hint)}</div>` : '';
    }

    function answer(yes) {
      if (yes !== divisible) {
        missed = true;
        hint = Math.min(3, hint + 1);
        render();
        renderHint(t('almost'));
        return;
      }
      answered = true;
      if (!missed && !repeat) first += 1;
      if (!repeat) recordResult(`u${k}:${n}`, `${n} ÷ ${k}`, { n, k }, { missed, firstTry: !missed && hint === 0 });
      if (divisible) audio.chord();
      else {
        lastNote = Math.max(0, Math.min(8, lastNote + pick([-2, -1, 1, 2])));
        if (!repeat) tune.push(lastNote);
        audio.note(lastNote);
      }
      render();
      $('#fb').innerHTML = `<div class="fb ok"><b>${t('good')}</b> ${t('explU', n, d, k, r)}<div class="row"><button class="primary" data-act="next">${i + 1 < steps.length ? t('next') : t('seeResult')}</button></div></div>`;
      spoken = plain($('#fb').innerHTML);
      if (settings.read) speak(spoken);
    }

    if (!repeat) asked += 1;
    render();

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'hint') {
        hint = Math.min(3, hint + 1);
        render();
        renderHint();
      } else if (a === 'ans') {
        answer(b.dataset.v === '1');
      } else if (a === 'next') {
        advance();
      }
    };
  }

  /* ---------- final ---------- */
  function finish() {
    if (state.dead) return;
    store.set('introDoneU', true);
    spoken = '';
    app.innerHTML = `<div class="card end"><h2>${t('endTitle')}</h2>
      ${asked ? `<p>${t('endText', first, asked)}</p>` : ''}
      <div class="row">${tune.length ? `<button data-act="melody">${t('melodyBtn')}</button>` : ''}<button data-act="back">← ${t('backBtn')}</button><button class="primary" data-act="again">${t('againBtn')}</button></div>
      <p class="note">${t('endNote')}</p></div>`;
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'melody') audio.melody(tune);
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
