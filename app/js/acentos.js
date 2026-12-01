// Bloque de Llengua: acentos. Tres juegos sobre las mismas palabras (data/palabras.json):
//   El compás (tocar el pulso fuerte, contar desde el final, ¿lleva tilde?)
//   Los cajones del vestuario (guardar cada palabra en aguda / llana / esdrújula)
//   La tiara (poner la tilde en la vocal correcta o dejarla en el joyero)
// Solo se usan palabras del idioma activo: castellano y catalán no se mezclan. Todo texto sale de i18n.js.
import * as audio from './audio.js';
import { say, sayThen, hasTTS, stop, plain } from './voice.js';
import { pickWords, pickLearn, accentPattern, vowelSlots, isAccentSpot, ACCENTED } from './acentos-logic.js';
import { store, recordResult, dueWords } from './store.js';
import { t, getLang } from './i18n.js';

const SPK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let cache = null;
/** Palabras del JSON (separadas del motor). Se guardan en la copia sin conexión del service worker. */
export async function loadWords() {
  if (cache) return cache;
  const res = await fetch('data/palabras.json');
  if (!res.ok) throw new Error(`palabras.json: ${res.status}`);
  cache = await res.json();
  return cache;
}

/** Palabra con la tilde resaltada, para enseñarla bien escrita. */
const markWord = (w) => esc(w.word).replace(new RegExp(`(${ACCENTED.source})`), '<em>$1</em>');

/** Sílabas como botones de colores alternos. opts: on (índice resaltado), counts, dim (índices), glow, disabled. */
function sylRow(w, { on = -1, counts = false, dim = [], glow = -1, disabled = false, lit = -1, big = -1, bars = false, action = 'syl' } = {}) {
  return `<div class="syl" role="group">${w.syl.map((s, i) => `<button class="${i === on ? 'on' : ''} ${dim.includes(i) ? 'dim' : ''} ${i === glow ? 'glow' : ''} ${i === lit ? 'lit' : ''} ${i === lit && i === big ? 'strong' : ''}"
    data-act="${action}" data-i="${i}" ${disabled ? 'disabled' : ''}>${esc(s)}<small>${counts ? w.n - i : t('count', i + 1)}</small>${bars ? `<span class="barwrap" aria-hidden="true"><i class="bar2 ${i === w.t ? 'tall' : ''}"></i></span>` : ''}</button>`).join('')}</div>`;
}

/**
 * mode: 'compas' | 'cajones' | 'tiara'
 * env: { app, settings, restart() } · list: { lang, words: [...] }
 */
export function runAcentos(mode, env, list) {
  const { app, settings } = env;
  const lang = list.lang;
  const due = dueWords(lang, 2);
  const stats = new Map(); // palabra -> { miss }
  const tune = [];
  let lastNote = 4;

  /* ---------- pasos de la sesión ---------- */
  let steps;
  if (mode === 'compas') {
    // Primero lo fácil: palabras de hasta 4 sílabas, de menos a más. La primera vez, antes se enseña cómo suena el golpe.
    const easy = { lang, words: list.words.filter((h) => h.split('-').length <= 4) };
    const learn = store.get('learnDoneAc', false) ? [] : pickLearn(list).map((w) => ({ kind: 'learn', w }));
    const picked = pickWords(easy, 4, { due }).sort((a, b) => a.n - b.n);
    steps = [...learn, ...picked.flatMap((w) => [{ kind: 'strong', w }, { kind: 'cls', w }, { kind: 'tilde', w }])];
  } else if (mode === 'learn') {
    steps = pickLearn(list).map((w) => ({ kind: 'learn', w }));
  } else if (mode === 'cajones') {
    const ws = pickWords(list, 10, { due });
    steps = [{ kind: 'drawers', ws: ws.slice(0, 5) }, { kind: 'drawers', ws: ws.slice(5) }];
  } else {
    steps = pickWords(list, 6, { due }).map((w) => ({ kind: 'tiara', w }));
  }

  let i = 0;
  let spoken = '';
  const seen = new Set();
  const state = { onClick: () => {}, dead: false };
  const speak = (text) => say(text, lang);
  const speakSlow = (text) => say(text, lang, 0.45);

  const stat = (w) => { if (!stats.has(w.hyph)) stats.set(w.hyph, { miss: false, done: false }); return stats.get(w.hyph); };
  /** Una palabra terminada por primera vez: se apunta para el repaso y suma una nota a la melodía. */
  function wordDone(w, repeat) {
    const s = stat(w);
    if (repeat || s.done) return;
    s.done = true;
    recordResult(`a:${lang}:${w.hyph}`, `${t('acLabel', w.word)}`, { lang, w: w.hyph }, { missed: s.miss, firstTry: !s.miss });
    lastNote = Math.max(0, Math.min(8, lastNote + [-2, -1, 1, 2][Math.floor(Math.random() * 4)]));
    tune.push(lastNote);
    audio.note(lastNote);
  }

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
    ({ learn: learnScreen, strong: strongScreen, cls: classScreen, tilde: tildeScreen, drawers: drawersScreen, tiara: tiaraScreen })[st.kind](st);
    // Lectura automática en el mismo toque que abre la pantalla: Safari no deja arrancar la voz un rato después.
    if (settings.read && spoken) speak(spoken);
  }

  function advance() { i += 1; show(); }
  function back() { if (i <= 0) return; stop(); i -= 1; show(); }

  const hearRow = (withExag) => `<div class="row"><button class="say" data-act="word">${SPK} ${t('acWordBtn')}</button><button class="soft" data-act="slow">${t('acSlowBtn')}</button>${withExag ? `<button class="primary" data-act="exag">${SPK} ${t('acExagBtn')}</button>` : ''}</div>`;
  /**
   * El golpe fuerte exagerado. Primero la palabra con la voz (una sola frase, que es lo estable) y después el compás con
   * sonido sintetizado: la sílaba fuerte es una nota más alta, más larga y más fuerte; las demás, cortas y bajitas.
   * onPart(k) avisa de la sílaba que suena (k = -1 al terminar el compás); onDone() al acabar.
   */
  function playDemo(w, { onPart, onDone }) {
    const pattern = accentPattern(w.n, w.t);
    let started = false;
    const run = () => {
      if (started || state.dead) return;
      started = true;
      const total = audio.playPattern(pattern);
      pattern.forEach((p, k) => setTimeout(() => { if (!state.dead) onPart(k); }, p.at * 1000));
      setTimeout(() => { if (state.dead) return; onPart(-1); onDone(); }, total * 1000);
    };
    if (hasTTS) { sayThen(w.word, lang, run); setTimeout(run, 6000); /* si la voz se atasca, el compás suena igual */ } else run();
  }

  /* ---------- Aprender cómo suena el golpe fuerte (de lo concreto a la regla) ---------- */
  function learnScreen(st) {
    const { w } = st;
    let heard = false; // terminó la demostración
    let shown = false; // ya empezó: las barras se ven y no se quitan
    let busy = false;
    const where = t('acLearnWhere')[w.p];
    const card = frame(`<p class="q" id="instr">${t('acLearnQ')}</p><div id="sylbox"></div>
      <div class="row"><button class="primary" data-act="demo">${SPK} ${t('acLearnBtn')}</button><button class="soft" data-act="slow">${t('acSlowBtn')}</button></div><div id="fb"></div>`, t('acLearnQ'));
    const $ = (sel) => card.querySelector(sel);
    function render(lit = -1) {
      $('#sylbox').innerHTML = sylRow(w, { on: heard ? w.t : -1, lit, big: w.t, bars: shown, disabled: true });
      $('#fb').innerHTML = heard ? `<div class="fb ok">${t('acLearnSays', esc(w.syl[w.t]), where)}<div class="row"><button class="primary" data-act="next">${t('next')}</button></div></div>` : '';
    }
    render();

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'slow') return speakSlow(w.word);
      if (a === 'demo') {
        if (busy) return undefined;
        busy = true;
        playDemo(w, {
          onPart: (k) => { shown = true; if (!state.dead) render(k); },
          onDone: () => { busy = false; heard = true; if (!state.dead) { render(); spoken = plain($('#fb').textContent); } },
        });
      } else if (a === 'next') {
        advance();
      }
      return undefined;
    };
  }

  /* ---------- El compás · 1. ¿qué sílaba suena más fuerte? ---------- */
  function strongScreen(st) {
    const { w } = st;
    let hint = 0;
    let answered = false;
    let busy = false;
    let heard = false; // ¿ya ha oído la versión exagerada? Entonces se enseñan las barras
    const card = frame(`<p class="q" id="instr">${t('cpStrongQ')}</p><div id="hear"></div><div id="sylbox"></div><div id="fb"></div>`, t('cpStrongQ'));
    const $ = (s) => card.querySelector(s);
    const pos = t('posNames');

    function render(lit = -1) {
      const bars = answered || (hint >= 2 && heard);
      $('#hear').innerHTML = hearRow(hint >= 2 && !answered);
      $('#sylbox').innerHTML = sylRow(w, { on: answered ? w.t : -1, glow: hint >= 4 && !answered ? w.t : -1, lit, big: w.t, bars: bars || lit >= 0, disabled: answered });
      // Pista 3: sin oído. Con tilde, se mira cómo se escribe; sin tilde, se deduce del final de la palabra.
      const h3 = w.has
        ? t('cpHint3Word', markWord(w))
        : t('cpHint3Rule', t('accDefault'), t('accEnds', esc(w.end)), pos[w.p]);
      const h = [null, t('cpHint1'), t('cpHint2'), h3, t('cpHint4', w.syl[w.t])][hint];
      $('#fb').innerHTML = answered
        ? `<div class="fb ok"><b>${t('good')}</b> <span class="wordbig">${markWord(w)}</span><div class="row"><button class="primary" data-act="next">${t('next')}</button></div></div>`
        : h ? `<div class="fb hint">${t('almost')}${h}</div>` : '';
    }
    render();

    const demo = () => {
      if (busy) return;
      busy = true;
      playDemo(w, {
        onPart: (k) => { heard = true; if (!state.dead) render(k); }, // las barras se quedan hasta el final
        onDone: () => { busy = false; if (!state.dead) render(); },
      });
    };

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'word') return speak(w.word);
      if (a === 'slow') return speakSlow(w.word);
      if (a === 'exag') return demo();
      if (a === 'syl' && !answered) {
        const k = +b.dataset.i;
        if (k === w.t) {
          answered = true;
          render();
          spoken = plain($('#fb').textContent);
          demo(); // se refuerza: la sílaba fuerte suena exagerada y su barra crece
        } else {
          stat(w).miss = true;
          hint = Math.min(4, hint + 1);
          render();
        }
      } else if (a === 'next') {
        advance();
      }
      return undefined;
    };
  }

  /* ---------- El compás · 2. contar desde el final: aguda, llana o esdrújula ---------- */
  function classScreen(st) {
    const { w } = st;
    let hint = 0;
    let answered = false;
    const card = frame(`<p class="q" id="instr">${t('cpClassQ')}</p><div id="sylbox"></div><div class="rows3" id="opts"></div><div id="fb"></div>`, t('cpClassQ'));
    const $ = (s) => card.querySelector(s);
    const pos = t('posNames');
    const cls = t('classNames');
    const opts = [0, 1, 2].filter((p) => p < w.n);

    function render() {
      $('#sylbox').innerHTML = sylRow(w, { on: w.t, counts: hint >= 2, disabled: true });
      $('#opts').innerHTML = opts.map((p) => `<button class="${answered && p === w.p ? 'right' : ''} ${hint >= 3 && !answered && p === w.p ? 'glow' : ''}" data-act="cls" data-p="${p}" ${answered ? 'disabled' : ''}>${pos[p]} · <b>${cls[p]}</b></button>`).join('');
      const h = [null, t('cpClassHint1'), t('cpClassHint2'), t('cpClassHint3', w.n - w.t)][Math.min(hint, 3)];
      $('#fb').innerHTML = answered
        ? `<div class="fb ok"><b>${t('good')}</b> ${pos[w.p]} · <b>${cls[w.p]}</b><div class="row"><button class="primary" data-act="next">${t('next')}</button></div></div>`
        : h ? `<div class="fb hint">${t('almost')}${hint === 1 ? '<br>' : ''}${h}</div>` : '';
    }
    render();

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'cls' && !answered) {
        if (+b.dataset.p === w.p) { answered = true; audio.note(w.p * 2); render(); spoken = plain($('#fb').textContent); if (settings.read) speak(spoken); } else { stat(w).miss = true; hint = Math.min(3, hint + 1); render(); }
      } else if (a === 'next') {
        advance();
      }
    };
  }

  /* ---------- El compás · 3. ¿lleva tilde? ---------- */
  function tildeScreen(st) {
    const { w } = st;
    const repeat = seen.has(i);
    seen.add(i);
    let hint = 0;
    let answered = false;
    const card = frame(`<p class="q" id="instr">${t('tildeQ')}</p><div id="sylbox"></div><div id="fb"></div><div id="controls"></div>`, t('tildeQ'));
    const $ = (s) => card.querySelector(s);
    const cls = t('classNames')[w.p];
    const rule = t('accRules')[w.p];
    const ends = w.p < 2 ? t('accEnds', esc(w.end)) : '';

    function render() {
      $('#sylbox').innerHTML = sylRow(w, { on: w.t, disabled: true });
      $('#controls').innerHTML = answered ? '' : `<div class="row"><button data-act="til" data-v="1">${t('yes')}</button><button data-act="til" data-v="0">${t('no')}</button></div>`
        + (hint < 3 ? `<div class="row"><button class="soft" data-act="hint">${t('hintBtn')}</button></div>` : '');
      const h = [null, t('tildeHint1', rule), t('tildeHint2', rule, ends), t('tildeHint3', cls, esc(w.end), w.need)][hint];
      $('#fb').innerHTML = answered
        ? `<div class="fb ok"><b>${t('good')}</b> <span class="wordbig">${markWord(w)}</span> ${t('cpExpl', esc(w.word), cls, w.need)}<div class="row"><button class="primary" data-act="next">${i + 1 < steps.length ? t('next') : t('seeResult')}</button></div></div>`
        : h ? `<div class="fb hint">${hint ? t('almost') : ''}${h}</div>` : '';
    }
    render();

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'til' && !answered) {
        if ((b.dataset.v === '1') === w.need) {
          answered = true;
          wordDone(w, repeat);
          render();
          spoken = plain($('#fb').textContent);
          if (settings.read) speak(spoken);
        } else { stat(w).miss = true; hint = Math.min(3, hint + 1); render(); }
      } else if (a === 'hint') { hint = Math.min(3, hint + 1); render(); } else if (a === 'next') { advance(); }
    };
  }

  /* ---------- Los cajones del vestuario ---------- */
  function drawersScreen(st) {
    const { ws } = st;
    const repeat = seen.has(i);
    seen.add(i);
    const cls = t('classNames');
    const pos = t('posNames');
    const placed = new Map(); // hyph -> clase
    const misses = new Map();
    let sel = null;
    let lastWord = null;

    const card = frame(`<p class="q" id="instr">${t('cjIntro')}</p><div id="chips" class="chips2"></div><div id="drawers" class="drawers"></div><div id="fb" aria-live="polite"></div>`, t('cjIntro'));
    const $ = (s) => card.querySelector(s);
    const byHyph = (h) => ws.find((x) => x.hyph === h);

    function render() {
      $('#chips').innerHTML = ws.filter((w) => !placed.has(w.hyph)).map((w) => {
        const wasOn = sel === w.hyph;
        return `<button class="wchip ${wasOn ? 'sel' : ''}" data-act="pick" data-h="${esc(w.hyph)}" aria-pressed="${wasOn}">${w.syl.map((s) => `<span>${esc(s)}</span>`).join('')}</button>`;
      }).join('');
      const glowP = lastWord && (misses.get(lastWord.hyph) || 0) >= 3 && !placed.has(lastWord.hyph) ? lastWord.p : -1;
      $('#drawers').innerHTML = [0, 1, 2].map((p) => `<button class="drawer ${p === glowP ? 'glow' : ''}" data-act="drawer" data-p="${p}">
        <b>${cls[p]}</b><small>${pos[p]}</small>
        <div class="in">${ws.filter((w) => placed.get(w.hyph) === p).map((w) => `<span>${esc(w.word)}</span>`).join('')}</div></button>`).join('');
      $('#chips').hidden = !$('#chips').innerHTML;
    }

    function note(html, kind = 'hint') { $('#fb').innerHTML = html ? `<div class="fb ${kind}">${html}</div>` : ''; }

    render();

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'pick') {
        sel = sel === b.dataset.h ? null : b.dataset.h;
        if (sel) { lastWord = byHyph(sel); speak(lastWord.word); note(t('cjPicked', esc(lastWord.word)), ''); } else note('');
        render();
      } else if (a === 'drawer') {
        if (!sel) return;
        const w = byHyph(sel);
        const p = +b.dataset.p;
        if (p === w.p) {
          placed.set(w.hyph, p);
          audio.note(p * 2);
          sel = null;
          lastWord = w;
          wordDone(w, repeat);
          const left = ws.filter((x) => !placed.has(x.hyph)).length;
          if (left === 0) {
            $('#fb').innerHTML = `<div class="fb ok"><b>${t('cjDone')}</b><div class="row"><button class="primary" data-act="next">${i + 1 < steps.length ? t('next') : t('seeResult')}</button></div></div>`;
            spoken = t('cjDone');
            if (settings.read) speak(spoken);
          } else note('');
          render();
        } else {
          stat(w).miss = true;
          const m = (misses.get(w.hyph) || 0) + 1;
          misses.set(w.hyph, m);
          const h = [null, t('cjHint1', esc(w.word)), t('cjHint2', esc(w.syl[w.t]), t('cjAfter', w.n - 1 - w.t)), t('cjHint3')][Math.min(m, 3)];
          note(`${t('almost')}${h}`);
          render();
        }
      } else if (a === 'next') {
        advance();
      }
    };
  }

  /* ---------- La tiara ---------- */
  function tiaraScreen(st) {
    const { w } = st;
    const repeat = seen.has(i);
    seen.add(i);
    let hint = 0;
    let answered = false;
    let diph = false;
    const slots = vowelSlots(w);
    const card = frame(`<p class="q" id="instr">${t('tiIntro')}</p>
      <div class="row"><button class="say" data-act="word">${SPK} ${t('acWordBtn')}</button></div>
      <div id="wordbox" class="tword"></div><div class="row"><button data-act="jewel">${t('tiJewel')}</button></div><div id="fb"></div>`, t('tiIntro'));
    const $ = (s) => card.querySelector(s);

    function wordHtml(chosen) {
      return w.syl.map((s, si) => `<span class="tsyl">${[...s].map((c, ci) => {
        const isV = /[aeiouüï]/i.test(c);
        if (!isV) return `<span>${esc(c)}</span>`;
        const here = chosen && chosen.si === si && chosen.ci === ci;
        const show = answered && isAccentSpot(w, si, ci) ? [...w.accented[si]][ci] : c;
        return `<button class="vow ${here ? 'tried' : ''} ${answered && isAccentSpot(w, si, ci) ? 'right' : ''}" data-act="vow" data-si="${si}" data-ci="${ci}" ${answered ? 'disabled' : ''}>${esc(show)}</button>`;
      }).join('')}</span>`).join('');
    }

    function render(chosen = null) {
      $('#wordbox').innerHTML = wordHtml(chosen);
      const lvl = Math.min(hint, 3);
      const h = diph ? t('tiDiph') : [null, t('tiHint1'), t('tiHint2', esc(w.syl[w.t]), t('classNames')[w.p], esc(w.end)), t('tiHint3', w.need, esc(w.syl[w.t]))][lvl];
      $('#fb').innerHTML = answered
        ? `<div class="fb ok"><b>${t('good')}</b> ${t('tiOk', w.need ? markWord(w) : esc(w.word), w.need)}<div class="row"><button class="primary" data-act="next">${i + 1 < steps.length ? t('next') : t('seeResult')}</button></div></div>`
        : h ? `<div class="fb hint">${t('almost')}${h}</div>` : '';
      $('[data-act="jewel"]').disabled = answered;
    }
    render();

    const wrong = (chosen) => { stat(w).miss = true; hint = Math.min(3, hint + 1); render(chosen); };
    const right = () => { answered = true; diph = false; wordDone(w, repeat); render(); spoken = plain($('#fb').textContent); if (settings.read) speak(spoken); };

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'word') return speak(w.word);
      if (a === 'vow' && !answered) {
        const si = +b.dataset.si;
        const ci = +b.dataset.ci;
        if (isAccentSpot(w, si, ci)) return right();
        // Sílaba buena pero otra vocal del diptongo: se avisa de la regla en vez de subir la pista.
        diph = w.has && si === w.accSyl;
        if (diph) { stat(w).miss = true; render({ si, ci }); return undefined; }
        wrong({ si, ci });
      } else if (a === 'jewel' && !answered) {
        diph = false;
        if (!w.has) right(); else wrong(null);
      } else if (a === 'next') { advance(); }
      return undefined;
    };
  }

  /* ---------- final ---------- */
  function finish() {
    if (state.dead) return;
    spoken = '';
    if (mode === 'compas' || mode === 'learn') store.set('learnDoneAc', true);
    const asked = stats.size;
    const first = [...stats.values()].filter((s) => !s.miss).length;
    app.innerHTML = `<div class="card end"><h2>${t('endTitle')}</h2>
      ${asked ? `<p>${t('accEnd', first, asked)}</p>` : ''}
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
