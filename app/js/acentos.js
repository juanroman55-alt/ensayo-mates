// Bloque de Llengua: acentos, con el sistema del escenario (dic. 2026). Tres juegos sobre las mismas palabras (data/palabras.json):
//   El compás (tocar el pulso fuerte, contar desde el final, ¿lleva tilde?)
//   Los cajones del vestuario (guardar cada palabra en aguda / llana / esdrújula)
//   La tiara (poner la tilde en la vocal correcta o dejarla en el joyero)
// Solo se usan palabras del idioma de la asignatura: castellano y catalán no se mezclan. Todo texto sale de i18n.js.
import * as audio from './audio.js';
import { say, sayThen, hasTTS, stop, plain } from './voice.js';
import { pickWords, pickLearn, accentPattern, isAccentSpot, ACCENTED, stretched } from './acentos-logic.js';
import { store, recordResult, dueWords } from './store.js';
import { shuffle } from './circulo-logic.js';
import { t } from './i18n.js';
import { screen, backRound, lightsRow, dancerSvg, ICON } from './escenari.js';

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

/** Sílabas como pulsos de colores alternos. opts: on (resaltada), counts (desde el final), dim, glow, lit, big, bars, disabled. */
function sylRow(w, { on = -1, counts = false, dim = [], glow = -1, disabled = false, lit = -1, big = -1, bars = false } = {}) {
  return `<div class="sils" role="group">${w.syl.map((s, i) => `<button type="button" class="sil ${i === on ? 'on' : ''} ${dim.includes(i) ? 'dim' : ''} ${i === glow ? 'glow' : ''} ${i === lit ? 'lit' : ''} ${i === lit && i === big ? 'strong' : ''}"
    data-act="syl" data-i="${i}" ${disabled ? 'disabled' : ''}>${esc(s)}<small>${counts ? w.n - i : t('count', i + 1)}</small>${bars ? `<span class="barwrap" aria-hidden="true"><i class="bar2 ${i === w.t ? 'tall' : ''}"></i></span>` : ''}</button>`).join('')}</div>`;
}

/**
 * Una pista ya escrita con su etiqueta en <strong> ("Pista 2 · mira") se pinta en el panel dorado, con la etiqueta
 * en su pastilla. Devuelve el HTML y la frase para la voz (con pausas).
 */
function pistaBox(h, almost) {
  const m = /^<strong>(.*?)<\/strong>\s*([\s\S]*)$/.exec(h || '');
  const label = m ? m[1] : '';
  const body = m ? m[2] : (h || '');
  return {
    html: `<div class="pista">${label ? `<span class="etiqueta">${label}</span>` : ''}<p>${almost ? `<b>${t('ceAlmost')}</b> ` : ''}${body}</p></div>`,
    speech: plain(`${label ? `${label}. ` : ''}${almost ? `${t('ceAlmost')} ` : ''}${body}`),
  };
}

/**
 * mode: 'compas' | 'cajones' | 'tiara' | 'learn'
 * env: { app, settings, home(), restart() } · list: { lang, words: [...] }
 */
export function runAcentos(mode, env, list) {
  const { app, settings } = env;
  const lang = list.lang;
  const due = dueWords(lang, 2);
  const stats = new Map(); // palabra -> { miss }
  const tune = [];
  let lastNote = 4;
  document.body.classList.add('escena');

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
    // La tiara, equilibrada: 3 palabras que llevan tilde y 3 que no (si no, a veces casi todas iban al joyero).
    const accented = (h) => ACCENTED.test(h);
    const withT = pickWords({ lang, words: list.words.filter(accented) }, 3, { due: due.filter(accented) });
    const withoutT = pickWords({ lang, words: list.words.filter((h) => !accented(h)) }, 3, { due: due.filter((h) => !accented(h)) });
    steps = shuffle([...withT, ...withoutT]).map((w) => ({ kind: 'tiara', w }));
  }
  const gameName = { compas: t('compas'), learn: t('compas'), cajones: t('cajones'), tiara: t('tiara') }[mode];

  let i = 0;
  let spoken = '';
  const seen = new Set();
  const state = { onClick: () => {}, dead: false };
  const speak = (text) => say(text, lang);
  const speakSlow = (text) => say(text, lang, 0.45);
  /** Lo que acaba de pasar (resultado, pista): queda para el altavoz y, con lectura automática, se dice ya. */
  const announce = (text) => { spoken = plain(text); if (settings.read && spoken) speak(spoken); };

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

  /** El marco de cada pantalla: barra con luces y el contenido. */
  function frame(kicker, inner, speech) {
    spoken = plain(speech || '');
    app.innerHTML = screen({
      back: backRound(t('ceBackAria')),
      lights: lightsRow(steps.length, i, t('progress', i + 1, steps.length)),
      inner: `<p class="etapa">${kicker}</p>${inner}`,
    });
    window.scrollTo(0, 0);
    return app.querySelector('.pantalla');
  }
  const resultBox = (body, nextLabel = t('next')) => `<div class="resultat"><span class="titol">${t('good')}</span>${body}
    <button class="boto principal" type="button" data-act="next">${nextLabel}</button></div>`;
  const nextLabel = () => (i + 1 < steps.length ? t('next') : t('seeResult'));

  function show() {
    if (state.dead) return;
    const st = steps[i];
    if (!st) return finish();
    ({ learn: learnScreen, strong: strongScreen, cls: classScreen, tilde: tildeScreen, drawers: drawersScreen, tiara: tiaraScreen })[st.kind](st);
    // Lectura automática en el mismo toque que abre la pantalla: Safari no deja arrancar la voz un rato después.
    if (settings.read && spoken) speak(spoken);
  }

  function advance() { i += 1; show(); }
  function back() { if (i <= 0) { env.home(); return; } stop(); i -= 1; show(); }

  const hearRow = (withExag) => `<button class="boto secundari" type="button" data-act="word">${ICON.speaker} ${t('acWordBtn')}</button>
    <button class="boto lleuger" type="button" data-act="slow">${t('acSlowBtn')}</button>
    ${withExag ? `<button class="boto principal" type="button" data-act="exag">${ICON.speaker} ${t('acExagBtn')}</button>` : ''}`;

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
    // La voz dice la palabra con la vocal fuerte muy alargada («cááááása») y después normal, en una sola frase.
    if (hasTTS) { sayThen(`${stretched(w, lang)}... ${w.word}`, lang, run, 0.5); setTimeout(run, 8000); /* si la voz se atasca, el compás suena igual */ } else run();
  }

  /* ---------- Aprender cómo suena el golpe fuerte (de lo concreto a la regla) ---------- */
  function learnScreen(st) {
    const { w } = st;
    let heard = false; // terminó la demostración
    let shown = false; // ya empezó: las barras se ven y no se quitan
    let busy = false;
    const where = t('acLearnWhere')[w.p];
    const root = frame(t('ceLearn'), `<h1>${t('compas')}</h1><p class="text">${t('acLearnQ')}</p><div id="sylbox"></div>
      <div id="fb"></div><span class="empenta"></span>
      <div id="ctrl"><button class="boto principal" type="button" data-act="demo">${ICON.speaker} ${t('acLearnBtn')}</button>
      <button class="boto lleuger" type="button" data-act="slow">${t('acSlowBtn')}</button></div>`, t('acLearnQ'));
    const $ = (sel) => root.querySelector(sel);
    function render(lit = -1) {
      $('#sylbox').innerHTML = sylRow(w, { on: heard ? w.t : -1, lit, big: w.t, bars: shown, disabled: true });
      $('#fb').innerHTML = heard ? `<div class="resultat"><p>${t('acLearnSays', esc(w.syl[w.t]), where)}</p></div>` : '';
      if (heard) $('#ctrl').innerHTML = `<button class="boto principal" type="button" data-act="next">${nextLabel()}</button>
        <button class="boto lleuger" type="button" data-act="demo">${t('acLearnBtn')}</button>`;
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
          onDone: () => { busy = false; heard = true; if (!state.dead) { render(); announce(t('acLearnSays', esc(w.syl[w.t]), where)); } },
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
    let almost = false;
    const root = frame(gameName, `<h1>${t('cpStrongQ')}</h1><div id="sylbox"></div><div id="hear"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`, t('cpStrongQ'));
    const $ = (s) => root.querySelector(s);
    const pos = t('posNames');
    const hintText = () => {
      // Pista 3: sin oído. Con tilde, se mira cómo se escribe; sin tilde, se deduce del final de la palabra.
      const h3 = w.has ? t('cpHint3Word', markWord(w)) : t('cpHint3Rule', t('accDefault'), t('accEnds', esc(w.end)), pos[w.p]);
      return [null, t('cpHint1'), t('cpHint2'), h3, t('cpHint4', w.syl[w.t])][hint];
    };

    function render(lit = -1) {
      const bars = answered || (hint >= 2 && heard);
      $('#hear').innerHTML = answered ? '' : hearRow(hint >= 2);
      $('#sylbox').innerHTML = sylRow(w, { on: answered ? w.t : -1, glow: hint >= 4 && !answered ? w.t : -1, lit, big: w.t, bars: bars || lit >= 0, disabled: answered });
      $('#fb').innerHTML = !answered && hint ? pistaBox(hintText(), almost).html : '';
      if (answered) $('#ctrl').innerHTML = resultBox(`<p class="paraula">${markWord(w)}</p>`);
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
          spoken = plain(`${t('good')} ${w.word}`);
          demo(); // se refuerza: la sílaba fuerte suena exagerada y su barra crece (la palabra la dice la demo)
        } else {
          stat(w).miss = true;
          almost = true;
          hint = Math.min(4, hint + 1);
          render();
          announce(pistaBox(hintText(), true).speech);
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
    const root = frame(gameName, `<h1>${t('cpClassQ')}</h1><div id="sylbox"></div><div class="opcions" id="opts"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`, t('cpClassQ'));
    const $ = (s) => root.querySelector(s);
    const pos = t('posNames');
    const cls = t('classNames');
    const opts = [0, 1, 2].filter((p) => p < w.n);
    const hintText = () => [null, t('cpClassHint1'), t('cpClassHint2'), t('cpClassHint3', w.n - w.t)][Math.min(hint, 3)];

    function render() {
      $('#sylbox').innerHTML = sylRow(w, { on: w.t, counts: hint >= 2 || answered, disabled: true });
      $('#opts').innerHTML = opts.map((p) => `<button type="button" class="opcio ${answered && p === w.p ? 'be' : ''} ${hint >= 3 && !answered && p === w.p ? 'glow' : ''}" data-act="cls" data-p="${p}" ${answered ? 'disabled' : ''}>${pos[p]} · <b>${cls[p]}</b></button>`).join('');
      $('#fb').innerHTML = !answered && hint ? pistaBox(hintText(), true).html : '';
      if (answered) $('#ctrl').innerHTML = resultBox(`<p>${pos[w.p]} · <b>${cls[w.p]}</b></p>`);
    }
    render();

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'cls' && !answered) {
        if (+b.dataset.p === w.p) {
          answered = true;
          audio.note(w.p * 2);
          render();
          announce(`${t('good')} ${pos[w.p]}, ${cls[w.p]}.`);
        } else {
          stat(w).miss = true;
          hint = Math.min(3, hint + 1);
          render();
          announce(pistaBox(hintText(), true).speech);
        }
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
    let almost = false;
    const root = frame(gameName, `<h1>${t('tildeQ')}</h1><div id="sylbox"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`, t('tildeQ'));
    const $ = (s) => root.querySelector(s);
    const cls = t('classNames')[w.p];
    const rule = t('accRules')[w.p];
    const ends = w.p < 2 ? t('accEnds', esc(w.end)) : '';
    const hintText = () => [null, t('tildeHint1', rule), t('tildeHint2', rule, ends), t('tildeHint3', cls, esc(w.end), w.need)][hint];

    function render() {
      $('#sylbox').innerHTML = sylRow(w, { on: w.t, disabled: true });
      $('#fb').innerHTML = !answered && hint ? pistaBox(hintText(), almost).html : '';
      $('#ctrl').innerHTML = answered
        ? resultBox(`<p class="paraula">${markWord(w)}</p><p>${t('cpExpl', esc(w.word), cls, w.need)}</p>`, nextLabel())
        : `<div class="fila"><button class="boto secundari resposta" type="button" data-act="til" data-v="1">${t('yes')}</button>
            <button class="boto secundari resposta" type="button" data-act="til" data-v="0">${t('no')}</button></div>
          ${hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>` : ''}`;
    }
    render();

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'til' && !answered) {
        if ((b.dataset.v === '1') === w.need) {
          answered = true;
          wordDone(w, repeat);
          render();
          announce(`${t('good')} ${t('cpExpl', esc(w.word), cls, w.need)}`);
        } else {
          stat(w).miss = true;
          almost = true;
          hint = Math.min(3, hint + 1);
          render();
          announce(pistaBox(hintText(), true).speech);
        }
      } else if (a === 'hint') {
        almost = false;
        hint = Math.min(3, hint + 1);
        render();
        announce(pistaBox(hintText(), false).speech);
      } else if (a === 'next') {
        advance();
      }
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

    const root = frame(gameName, `<h1>${t('cajones')}</h1><p class="text">${t('cjIntro')}</p>
      <div id="chips" class="fitxes"></div><div id="fb" aria-live="polite"></div><div id="drawers" class="calaixos"></div><span class="empenta"></span><div id="ctrl"></div>`, t('cjIntro'));
    const $ = (s) => root.querySelector(s);
    const byHyph = (h) => ws.find((x) => x.hyph === h);

    function render() {
      $('#chips').innerHTML = ws.filter((w) => !placed.has(w.hyph)).map((w) => {
        const on = sel === w.hyph;
        return `<button type="button" class="fitxa ${on ? 'sel' : ''}" data-act="pick" data-h="${esc(w.hyph)}" aria-pressed="${on}">${w.syl.map((s) => `<span>${esc(s)}</span>`).join('')}</button>`;
      }).join('');
      const glowP = lastWord && (misses.get(lastWord.hyph) || 0) >= 3 && !placed.has(lastWord.hyph) ? lastWord.p : -1;
      $('#drawers').innerHTML = [0, 1, 2].map((p) => `<button type="button" class="calaix ${p === glowP ? 'glow' : ''}" data-act="drawer" data-p="${p}">
        <b>${cls[p]}</b><small>${pos[p]}</small>
        <span class="dins">${ws.filter((w) => placed.get(w.hyph) === p).map((w) => `<span>${esc(w.word)}</span>`).join('')}</span></button>`).join('');
      $('#chips').hidden = !$('#chips').innerHTML;
    }
    const note = (html) => { $('#fb').innerHTML = html; };
    render();

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'pick') {
        sel = sel === b.dataset.h ? null : b.dataset.h;
        if (sel) { lastWord = byHyph(sel); speak(lastWord.word); note(`<p class="text" style="text-align:center">${t('cjPicked', esc(lastWord.word))}</p>`); } else note('');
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
          note('');
          render();
          if (ws.every((x) => placed.has(x.hyph))) {
            $('#ctrl').innerHTML = resultBox(`<p>${t('cjDone')}</p>`, nextLabel());
            announce(`${t('good')} ${t('cjDone')}`);
          }
        } else {
          stat(w).miss = true;
          const m = (misses.get(w.hyph) || 0) + 1;
          misses.set(w.hyph, m);
          const box = pistaBox([null, t('cjHint1', esc(w.word)), t('cjHint2', esc(w.syl[w.t]), t('cjAfter', w.n - 1 - w.t)), t('cjHint3')][Math.min(m, 3)], true);
          note(box.html);
          render();
          announce(box.speech);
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
    const root = frame(gameName, `<h1>${t('tiara')}</h1><p class="text">${t('tiIntro')}</p>
      <button class="boto secundari" type="button" data-act="word">${ICON.speaker} ${t('acWordBtn')}</button>
      <div id="wordbox" class="tparaula"></div><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`, t('tiIntro'));
    const $ = (s) => root.querySelector(s);

    function wordHtml(chosen) {
      return w.syl.map((s, si) => `<span class="tsil">${[...s].map((c, ci) => {
        const isV = /[aeiouüï]/i.test(c);
        if (!isV) return `<span>${esc(c)}</span>`;
        const here = chosen && chosen.si === si && chosen.ci === ci;
        const ok = answered && isAccentSpot(w, si, ci);
        const shown = ok ? [...w.accented[si]][ci] : c;
        return `<button type="button" class="vocal ${here ? 'provada' : ''} ${ok ? 'be' : ''}" data-act="vow" data-si="${si}" data-ci="${ci}" ${answered ? 'disabled' : ''}>${esc(shown)}</button>`;
      }).join('')}</span>`).join('');
    }
    const hintText = () => (diph ? t('tiDiph') : [null, t('tiHint1'), t('tiHint2', esc(w.syl[w.t]), t('classNames')[w.p], esc(w.end)), t('tiHint3', w.need, esc(w.syl[w.t]))][Math.min(hint, 3)]);

    function render(chosen = null) {
      $('#wordbox').innerHTML = wordHtml(chosen);
      $('#fb').innerHTML = !answered && (hint || diph) ? pistaBox(hintText(), true).html : '';
      $('#ctrl').innerHTML = answered
        ? resultBox(`<p>${t('tiOk', w.need ? markWord(w) : esc(w.word), w.need)}</p>`, nextLabel())
        : `<button class="boto secundari" type="button" data-act="jewel">${t('tiJewel')}</button>`;
    }
    render();

    const wrong = (chosen) => { stat(w).miss = true; hint = Math.min(3, hint + 1); render(chosen); announce(pistaBox(hintText(), true).speech); };
    const right = () => { answered = true; diph = false; wordDone(w, repeat); render(); announce(`${t('good')} ${t('tiOk', w.word, w.need)}`); };

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'word') return speak(w.word);
      if (a === 'vow' && !answered) {
        const si = +b.dataset.si;
        const ci = +b.dataset.ci;
        if (isAccentSpot(w, si, ci)) return right();
        // Sílaba buena pero otra vocal del diptongo: se avisa de la regla en vez de subir la pista.
        diph = w.has && si === w.accSyl;
        if (diph) { stat(w).miss = true; render({ si, ci }); announce(pistaBox(t('tiDiph'), true).speech); return undefined; }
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
    if (mode === 'compas' || mode === 'learn') store.set('learnDoneAc', true);
    const asked = stats.size;
    const first = [...stats.values()].filter((s) => !s.miss).length;
    app.innerHTML = screen({
      back: backRound(t('ceBackAria')),
      inner: `
        <div class="escenari pla"><div class="elenc">${['var(--c3)', 'var(--c9)', 'var(--c5)'].map((c) => `<figure>${dancerSvg(c)}</figure>`).join('')}</div></div>
        <h1>${t('endTitle')}</h1>
        ${asked ? `<p class="text">${t('accEnd', first, asked)}</p>` : ''}
        <p class="nota">${t('endNote')}</p>
        <span class="empenta"></span>
        ${tune.length ? `<button class="boto secundari" type="button" data-act="melody">${t('melodyBtn')}</button>` : ''}
        <div class="fila">
          <button class="boto secundari" type="button" data-act="again">${t('againBtn')}</button>
          <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>
        </div>`,
    });
    window.scrollTo(0, 0);
    spoken = plain(`${t('endTitle')} ${asked ? t('accEnd', first, asked) : ''}`);
    if (settings.read) speak(spoken);
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'melody') audio.melody(tune);
      else if (a === 'again') env.restart();
      else if (a === 'theme') env.home();
    };
  }

  show();

  return {
    onClick: (b) => {
      if (b.dataset.act === 'read') return speak(spoken);
      if (b.dataset.act === 'back') return (steps[i] ? back() : env.home());
      return state.onClick(b);
    },
    dispose() {
      state.dead = true;
      document.body.classList.remove('escena');
    },
  };
}
