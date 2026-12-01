// Accents a escena / Acentos en escena (dic. 2026), con la estructura de las matemáticas:
//   Aprèn    4 escenas: quina ballarina fa el pas fort · comptar des del final · la clau de la tiara · tot junt.
//   Practica 3 juegos: El pas fort (oír la sílaba fuerte comparando) · Els llums (aguda, plana o esdrúixola)
//            · La tiara (¿lleva tilde y dónde?).
//   Repassa  las palabras que costaron (cajas de Leitner), en La tiara.
// Cada sílaba es una bailarina; la fuerte hace un relevé bajo el foco. La voz dice la palabra alargando la sílaba que
// se toca («escéééééna» suena bien, «ééééscena» suena rara), pero nada depende solo de la voz: la sílaba probada se ve
// grande y ella la dice en voz alta. Palabras en data/palabras.json; solo las del idioma de la asignatura. Textos en i18n.js.
import * as audio from './audio.js';
import { say, plain } from './voice.js';
import { parseWord, pickByClass, pickWords, stretchedAt, isAccentSpot, ACCENTED } from './acentos-logic.js';
import { store, recordResult } from './store.js';
import { shuffle } from './circulo-logic.js';
import { t } from './i18n.js';
import { screen, backRound, backPill, lightsRow, dancerSvg, ICON } from './escenari.js';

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

const LEARN_WORDS = { ca: ['es-ce-na', 'ca-mió'], es: ['es-ce-na', 'ca-mión'] };
const SCENES = 4;
const PER_GAME = 6;
const LEARNED = 'learnDoneAcc';
/** Colores alternos de las sílabas (y de sus bailarinas). */
const COL = ['var(--c3)', 'var(--c2)'];
const col = (i) => COL[i % 2];
/** Color de cada marca: 1 aguda, 2 plana/llana, 3 esdrúixola/esdrújula. */
const PCOL = ['var(--c3)', 'var(--c2)', 'var(--c9)'];
const TIARA = '<svg class="tiara" viewBox="0 0 30 20" aria-hidden="true"><path d="M2 17 L4 6 L10 12 L15 2 L20 12 L26 6 L28 17 Z" fill="#ffd27a" stroke="#fff4d6" stroke-width="1"/><circle cx="15" cy="3" r="2" fill="#ff5fa8"/></svg>';

/** Palabra bien escrita con la tilde resaltada. */
const markWord = (w) => esc(w.word).replace(new RegExp(`(${ACCENTED.source})`), '<em>$1</em>');
/** La palabra sin tilde, con la sílaba `k` en grande (lo que se ha probado). */
const triedHtml = (w, k) => w.syl.map((s, i) => (i === k ? `<b class="fort">${esc(s.toUpperCase())}</b>` : esc(s))).join('');

/**
 * env: { app, settings, home() } · list: { lang, words: [...] }
 */
export function runAcentos(env, list) {
  const { app, settings } = env;
  const lang = list.lang;
  const state = { dead: false, onClick: () => {}, back: () => {} };
  let spoken = '';
  const speak = (text, rate) => say(text, lang, rate);
  /** Lo que acaba de pasar (resultado, pista): queda para el altavoz y, con lectura automática, se dice ya. */
  const announce = (text) => { spoken = plain(text); if (settings.read && spoken) speak(spoken); };
  document.body.classList.add('escena');

  function paint(html, speech) {
    spoken = plain(speech || '');
    app.innerHTML = html;
    window.scrollTo(0, 0);
    // Lectura automática en el mismo toque que abre la pantalla: Safari no deja arrancar la voz un rato después.
    if (settings.read && spoken) speak(spoken);
    return app.querySelector('.pantalla');
  }

  /* ---------- piezas ---------- */
  const posNames = () => t('posNames');
  const clsNames = () => t('classNames');

  /** Las bailarinas de una palabra. lit: la del relevé · tried: la que se está probando · glow: pista final · counts: número desde el final. */
  function dancers(w, { lit = -1, tried = -1, glow = -1, counts = null, act = 'syl', disabled = false } = {}) {
    return `<div class="escenari pla"><div class="fila-ball">${w.syl.map((s, i) => `<button type="button"
      class="ball ${i === lit ? 'releve' : ''} ${i === tried && i !== lit ? 'provant' : ''} ${i === glow ? 'glow' : ''}"
      data-act="${act}" data-i="${i}" ${disabled ? 'disabled' : ''} aria-label="${esc(s)}">
      ${dancerSvg(col(i))}<span class="s" style="color:${col(i)}">${esc(s)}</span>
      ${counts ? `<span class="compt">${counts[i] ?? ''}</span>` : ''}</button>`).join('')}</div></div>`;
  }

  /** Las tres marcas del escenario, en el orden en que se ven: 3 · 2 · 1. */
  function marks({ on = -1, glow = -1, disabled = false } = {}) {
    return `<div class="marques">${[2, 1, 0].map((p) => `<button type="button" class="marca ${p === on ? 'on' : ''} ${p === glow ? 'glow' : ''}"
      data-act="mark" data-p="${p}" ${disabled ? 'disabled' : ''} style="--c:${PCOL[p]}">
      <span class="num">${p + 1}</span><b>${clsNames()[p]}</b><small>${posNames()[p]}</small></button>`).join('')}</div>`;
  }

  /** Tarjeta de la clave: las tres normas y las terminaciones. `open` = qué filas se ven abiertas (todas si es null). */
  function keyCard(open = null) {
    const rules = t('xRules');
    const ex = t('xExamples');
    return `<div class="clau">${[2, 1, 0].map((p) => {
      const shown = !open || open.has(p);
      return `<button type="button" class="r ${shown ? 'oberta' : ''}" data-act="rule" data-p="${p}" style="--c:${PCOL[p]}">
        <span class="num">${p + 1}</span><span class="cos"><span class="tip">${clsNames()[p]}</span>
        ${shown ? `<span class="regla-t">${rules[p]}</span><span class="ex">${ex[p]}</span>` : ''}</span></button>`;
    }).join('')}
      <div class="regla clau-fins"><p><b>${t('xKey')}:</b> <span class="fins">${t('xKeyEnds').map((e) => `<i>${e}</i>`).join('')}</span></p></div></div>`;
  }

  /** Panel dorado de pista con su etiqueta. Devuelve el HTML y la frase para la voz. */
  function pista(level, names, text, almost) {
    const label = t('ceHintLabel', level, names[level - 1]);
    return {
      html: `<div class="pista"><span class="etiqueta">${label}</span><p>${almost ? `<b>${t('ceAlmost')}</b> ` : ''}${text}</p></div>`,
      speech: plain(`${label}. ${almost ? `${t('ceAlmost')} ` : ''}${text}`),
    };
  }

  const resultBox = (body, last) => `<div class="resultat"><span class="titol">${t('good')}</span>${body}
    <button class="boto principal" type="button" data-act="next">${last ? t('seeResult') : t('next')}</button></div>`;
  const wordBtn = `<button class="boto secundari" type="button" data-act="word">${ICON.speaker} ${t('acWordBtn')}</button>`;

  /* =================== ejercicios (los usan Aprèn y Practica) =================== */

  /** El pas fort: tocar cada bailarina para oír la palabra alargando esa sílaba y elegir la que suena como la de verdad. */
  function pasFortItem({ w, frame, learn = false, last = false, onDone }) {
    let tried = -1;
    let hint = 0;
    let almost = false;
    let missed = false;
    let answered = false;
    const root = paint(frame(`<h1>${t('pfTitle')}</h1><p class="text">${t('pfInstr')}</p>
      <div id="stage"></div>${wordBtn}<div id="bub" aria-live="polite"></div><div id="fb" aria-live="polite"></div>
      <span class="empenta"></span><div id="ctrl"></div>`), `${t('pfTitle')} ${t('pfInstr')}`);
    const $ = (q) => root.querySelector(q);
    const hintText = () => [t('pfH1'), t('pfH2', esc(w.syl.join(''))),
      w.has ? t('pfH3Word', markWord(w)) : t('pfH3Rule', t('accEnds', esc(w.end)), posNames()[w.p])][hint - 1];
    const okText = () => (learn ? `<p>${t('pfLearnOk', esc(w.syl[w.t]), esc(w.word))}</p>` : `<p class="paraula">${markWord(w)}</p><p>${t('pfOk', esc(w.syl[w.t]))}</p>`);

    function render() {
      $('#stage').innerHTML = dancers(w, { lit: answered ? w.t : -1, tried, glow: hint >= 3 && !answered ? w.t : -1, disabled: answered });
      $('#bub').innerHTML = tried >= 0 && !answered
        ? `<div class="bombolla"><p>${t('pfTried', triedHtml(w, tried))}</p><p>${t('pfSayIt', esc(w.syl.join('')))}</p></div>` : '';
      $('#fb').innerHTML = hint && !answered ? pista(hint, t('pfHintNames'), hintText(), almost).html : '';
      $('#ctrl').innerHTML = answered
        ? resultBox(okText(), last)
        : `<button class="boto principal" type="button" data-act="this" ${tried < 0 ? 'disabled' : ''}>${t('pfThis')}</button>
           ${hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>` : ''}`;
    }
    render();

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'word') speak(w.word);
      else if (a === 'syl' && !answered) {
        tried = +b.dataset.i;
        speak(stretchedAt(w, lang, tried, settings.stretch || 0), 0.5);
        render();
      } else if (a === 'this' && !answered && tried >= 0) {
        if (tried === w.t) {
          answered = true;
          audio.chord();
          render();
          announce(`${t('good')} ${okText()}`);
        } else {
          missed = true;
          almost = true;
          hint = Math.min(3, hint + 1);
          render();
          announce(pista(hint, t('pfHintNames'), hintText(), true).speech);
        }
      } else if (a === 'hint' && !answered) {
        almost = false;
        hint = Math.min(3, hint + 1);
        render();
        announce(pista(hint, t('pfHintNames'), hintText(), false).speech);
      } else if (a === 'next') onDone(missed, hint);
    };
  }

  /** Els llums: la bailarina fuerte ya está arriba; contar desde el final y tocar su marca. */
  function llumsItem({ w, frame, last = false, onDone }) {
    let hint = 0;
    let almost = false;
    let missed = false;
    let answered = false;
    const root = paint(frame(`<h1>${t('llTitle')}</h1><p class="text">${t('llInstr')}</p>
      <div id="stage"></div>${wordBtn}<div id="fb" aria-live="polite"></div><div id="marks"></div>
      <span class="empenta"></span><div id="ctrl"></div>`), `${t('llTitle')} ${t('llInstr')}`);
    const $ = (q) => root.querySelector(q);
    const hintText = () => [t('llH1'), t('llH2'), t('llH3')][hint - 1];
    const counts = () => w.syl.map((_, i) => (answered || hint >= 2 ? w.n - i : ''));

    function render() {
      $('#stage').innerHTML = dancers(w, { lit: w.t, counts: counts(), act: 'none', disabled: true });
      $('#fb').innerHTML = hint && !answered ? pista(hint, t('llHintNames'), hintText(), almost).html : '';
      $('#marks').innerHTML = marks({ on: answered ? w.p : -1, glow: hint >= 3 && !answered ? w.p : -1, disabled: answered });
      $('#ctrl').innerHTML = answered
        ? resultBox(`<p class="paraula">${markWord(w)}</p><p>${t('llOk', w.p + 1, clsNames()[w.p])}</p>`, last)
        : (hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>` : '');
    }
    render();

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'word') speak(w.word);
      else if (a === 'mark' && !answered) {
        if (+b.dataset.p === w.p) {
          answered = true;
          audio.note(w.p * 2 + 2);
          render();
          announce(`${t('good')} ${t('llOk', w.p + 1, clsNames()[w.p])}`);
        } else {
          missed = true;
          almost = true;
          hint = Math.min(3, hint + 1);
          render();
          announce(pista(hint, t('llHintNames'), hintText(), true).speech);
        }
      } else if (a === 'hint' && !answered) {
        almost = false;
        hint = Math.min(3, hint + 1);
        render();
        announce(pista(hint, t('llHintNames'), hintText(), false).speech);
      } else if (a === 'next') onDone(missed, hint);
    };
  }

  /** La tiara: con los pasos de la clave a la vista, tocar la vocal que la lleva o dejarla en el joyero. */
  function tiaraItem({ w, frame, title = t('tiTitle'), last = false, onDone }) {
    let hint = 0;
    let almost = false;
    let missed = false;
    let answered = false;
    let diph = false;
    let showKey = false;
    let chosen = null;
    const root = paint(frame(`<h1>${title}</h1><p class="text">${t('tiTouch')}</p>${wordBtn}
      <div id="word" class="tparaula2"></div><div id="steps"></div><div id="fb" aria-live="polite"></div>
      <div id="key"></div><span class="empenta"></span><div id="ctrl"></div>`), `${title} ${t('tiTouch')}`);
    const $ = (q) => root.querySelector(q);
    const ends = t('accEnds', esc(w.end));
    const hintText = () => {
      if (diph) return t('tiDiph2');
      if (hint <= 1) return t('accRules')[w.p];
      if (hint === 2) return w.p === 2 ? t('accRules')[2] : t('tiH2', ends);
      return w.has ? t('tiH3Yes', esc(w.syl[w.t])) : t('tiH3No');
    };
    const okText = () => t('tiOk', w.has ? markWord(w) : esc(w.word), w.has);

    function render() {
      $('#word').innerHTML = w.syl.map((s, si) => `<span class="tsil" style="color:${col(si)}">${[...s].map((c, ci) => {
        if (!/[aeiouüï]/i.test(c)) return `<span>${esc(c)}</span>`;
        const ok = answered && isAccentSpot(w, si, ci);
        const glow = hint >= 3 && !answered && !diph && isAccentSpot(w, si, ci);
        const here = chosen && chosen.si === si && chosen.ci === ci && !answered;
        return `<button type="button" class="v ${ok ? 'be' : ''} ${glow ? 'glow' : ''} ${here ? 'provada' : ''}" data-act="vow" data-si="${si}" data-ci="${ci}"
          ${answered ? 'disabled' : ''} aria-label="${esc(c)}">${esc(ok ? [...w.accented[si]][ci] : c)}${ok ? TIARA : ''}</button>`;
      }).join('')}</span>`).join('');
      const step3 = w.p === 2 ? t('tiStep3Esd') : t('tiStep3', ends);
      $('#steps').innerHTML = `<div class="passos">
        <div class="p fet"><span class="n">1</span><span>${t('tiStep1', esc(w.syl[w.t]), posNames()[w.p])}</span></div>
        <div class="p fet"><span class="n">2</span><span>${t('tiStep2', w.p + 1, clsNames()[w.p])}</span></div>
        <div class="p ${answered ? 'fet' : 'ara'}"><span class="n">3</span><span>${step3}</span></div></div>`;
      $('#fb').innerHTML = (hint || diph) && !answered ? pista(Math.max(1, hint), t('tiHintNames'), hintText(), almost).html : '';
      $('#key').innerHTML = showKey && !answered ? keyCard() : '';
      $('#ctrl').innerHTML = answered
        ? resultBox(`<p>${okText()}</p>`, last)
        : `<button class="boto secundari ${hint >= 3 && !w.has ? 'glow' : ''}" type="button" data-act="jewel">${t('tiJewel')}</button>
           <div class="botons-taula"><button class="boto lleuger" type="button" data-act="key" aria-expanded="${showKey}">${t('tiKeyBtn', showKey)}</button>
           ${hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">${t('ceMoreHint')}</button>` : ''}</div>`;
    }
    render();

    const right = () => {
      answered = true;
      diph = false;
      audio.chord();
      render();
      announce(`${t('good')} ${okText()}`);
    };
    const wrong = () => {
      missed = true;
      almost = true;
      hint = Math.min(3, hint + 1);
      render();
      announce(pista(Math.max(1, hint), t('tiHintNames'), hintText(), true).speech);
    };

    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'word') speak(w.word);
      else if (a === 'key') { showKey = !showKey; render(); }
      else if (a === 'vow' && !answered) {
        const si = +b.dataset.si;
        const ci = +b.dataset.ci;
        chosen = { si, ci };
        if (isAccentSpot(w, si, ci)) return right();
        // Sílaba buena pero la otra vocal del diptongo: se recuerda esa norma en vez de subir la pista.
        diph = w.has && si === w.accSyl;
        if (diph) { missed = true; almost = true; render(); announce(pista(Math.max(1, hint), t('tiHintNames'), hintText(), true).speech); return undefined; }
        wrong();
      } else if (a === 'jewel' && !answered) {
        chosen = null;
        diph = false;
        if (!w.has) right(); else wrong();
      } else if (a === 'hint' && !answered) {
        almost = false;
        diph = false;
        hint = Math.min(3, hint + 1);
        render();
        announce(pista(hint, t('tiHintNames'), hintText(), false).speech);
      } else if (a === 'next') onDone(missed, hint);
      return undefined;
    };
  }

  /* =================== portada =================== */
  function dueList(max = 99) {
    const leitner = store.get('leitner', {});
    return Object.values(leitner)
      .filter((x) => x.lang === lang && x.box <= 2 && typeof x.w === 'string' && list.words.includes(x.w))
      .sort((a, b) => a.box - b.box || a.last - b.last)
      .slice(0, max);
  }

  const stageCast = () => `<div class="escenari pla" role="img" aria-label="${t('xStageAria')}">
    <div class="elenc">${['var(--c3)', 'var(--c2)', 'var(--c9)'].map((c) => `<figure>${dancerSvg(c)}</figure>`).join('')}</div></div>`;

  function portada() {
    const learned = store.get(LEARNED, false);
    const due = dueList().length;
    paint(screen({
      back: backPill(t('ceHome')),
      inner: `${stageCast()}
        <p class="etapa">${t('xKicker')}</p>
        <h1>${t('accGame')}</h1>
        <p class="text">${t('xIntro')}</p>
        <div class="parts">
          <button class="part ${learned ? '' : 'ara'}" type="button" data-act="learn"><span class="n ${learned ? 'feta' : ''}">1</span><b>${t('ceLearn')}</b><small>${t('ceScenes', SCENES)}</small></button>
          <button class="part ${learned ? 'ara' : ''}" type="button" data-act="pick"><span class="n">2</span><b>${t('cePractice')}</b><small>${t('xGames')}</small></button>
          <button class="part" type="button" data-act="review"><span class="n">3</span><b>${t('ceReview')}</b><small>${t('cePending', due)}</small></button>
        </div>
        <span class="empenta"></span>
        <button class="boto principal" type="button" data-act="${learned ? 'pick' : 'learn'}">${learned ? t('ceGoPractice') : t('ceStart')}</button>`,
    }), `${t('accGame')}. ${t('xIntro')}`);
    state.back = () => env.home();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'learn') learn(0);
      else if (a === 'pick') pick();
      else if (a === 'review') reviewList();
    };
  }

  /** Practica: elegir uno de los tres juegos. */
  function pick() {
    const games = [['pf', 'pasFort', 'pasFortDesc', 'var(--c3)'], ['ll', 'llums', 'llumsDesc', 'var(--c2)'], ['ti', 'tiara', 'tiaraDesc', 'var(--c9)']];
    paint(screen({
      back: backPill(t('accGame')),
      inner: `<p class="etapa">${t('cePractice')}</p><h1>${t('xPickTitle')}</h1>
        <div class="llista-gran">${games.map(([id, name, desc, c]) => `<button class="joc" type="button" data-act="play" data-g="${id}" style="--c:${c}">
          <span class="punt" aria-hidden="true"></span><span class="nom"><b>${t(name)}</b><small>${t(desc)}</small></span>
          <span class="fletxa" aria-hidden="true">›</span></button>`).join('')}</div>`,
    }), t('xPickTitle'));
    state.back = () => portada();
    state.onClick = (b) => { if (b.dataset.act === 'play') practice(b.dataset.g); };
  }

  /* =================== Aprèn =================== */
  function learn(i) {
    const [w1, w2] = LEARN_WORDS[lang].map((h) => parseWord(h, lang));
    const frame = (inner) => screen({
      back: backRound(t('ceBackAria')),
      lights: lightsRow(SCENES, i, t('ceSceneAria', i + 1, SCENES)),
      inner: `<p class="etapa">${t('ceSceneLabel', i + 1)}</p>${inner}`,
    });
    const next = () => learn(i + 1);
    if (i === 0) pasFortItem({ w: w1, frame, learn: true, onDone: next });
    else if (i === 1) countScene(w1, frame, next);
    else if (i === 2) keyScene(frame, next);
    else tiaraItem({ w: w2, frame, title: t('x4Title'), last: true, onDone: () => { store.set(LEARNED, true); pick(); } });
    state.back = () => (i > 0 ? learn(i - 1) : portada());
  }

  /** Escena 2: tocar las bailarinas desde la última (1, 2, 3...) y llevar la fuerte a su marca. */
  function countScene(w, frame, next) {
    const counted = [];
    let hint = 0;
    let answered = false;
    let note = '';
    const root = paint(frame(`<h1>${t('x2Title')}</h1><p class="text">${t('x2Instr')}</p>
      <div id="stage"></div><div id="note" aria-live="polite"></div><div id="marks"></div>
      <span class="empenta"></span><div id="ctrl"></div>`), `${t('x2Title')} ${t('x2Instr')}`);
    const $ = (q) => root.querySelector(q);
    const all = () => counted.length === w.n;
    function render() {
      $('#stage').innerHTML = dancers(w, { lit: w.t, counts: w.syl.map((_, i) => (counted.includes(i) ? w.n - i : '')), act: 'count', disabled: all() });
      $('#note').innerHTML = answered ? '' : note ? `<p class="text destaca">${note}</p>` : '';
      $('#marks').innerHTML = all() ? marks({ on: answered ? w.p : -1, glow: hint >= 2 && !answered ? w.p : -1, disabled: answered }) : '';
      $('#ctrl').innerHTML = answered ? resultBox(`<p>${t('x2Ok', w.n - w.t, esc(w.word), clsNames()[w.p])}</p>`) : '';
    }
    render();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'count' && !all()) {
        const k = +b.dataset.i;
        if (counted.includes(k)) return;
        if (k !== w.n - 1 - counted.length) { note = t('x2Order'); render(); announce(note); return; }
        counted.push(k);
        audio.note(counted.length * 2);
        note = all() ? t('x2Then') : '';
        render();
        if (all()) announce(note);
      } else if (a === 'mark' && !answered) {
        if (+b.dataset.p === w.p) {
          answered = true;
          audio.chord();
          render();
          announce(`${t('good')} ${t('x2Ok', w.n - w.t, esc(w.word), clsNames()[w.p])}`);
        } else {
          hint += 1;
          note = hint >= 2 ? t('llH3') : t('llH2');
          render();
          announce(note);
        }
      } else if (a === 'next') next();
    };
  }

  /** Escena 3: la clave. Se abren las tres normas tocándolas. */
  function keyScene(frame, next) {
    const open = new Set();
    const root = paint(frame(`<h1>${t('x3Title')} ${TIARA}</h1><p class="text">${t('x3Instr')}</p>
      <div id="key"></div><div id="fi" aria-live="polite"></div><span class="empenta"></span>
      <button class="boto principal" type="button" data-act="next" id="next" disabled>${t('next')}</button>`), `${t('x3Title')}. ${t('x3Instr')}`);
    const $ = (q) => root.querySelector(q);
    function render() {
      $('#key').innerHTML = keyCard(open);
      $('#fi').innerHTML = open.size === 3 ? `<p class="destaca">${t('x3Done')}</p>` : '';
      $('#next').disabled = open.size < 3;
    }
    render();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'rule') {
        const p = +b.dataset.p;
        open.add(p);
        audio.note(p * 2 + 2);
        render();
        announce(`${clsNames()[p]}: ${t('xRules')[p]} ${open.size === 3 ? t('x3Done') : ''}`);
      } else if (a === 'next') next();
    };
  }

  /* =================== Practica (y el repaso) =================== */
  function wordsFor(kind, due) {
    if (kind === 'ti') {
      const acc = (h) => ACCENTED.test(h);
      const withT = pickWords({ lang, words: list.words.filter(acc) }, PER_GAME / 2, { due: due.filter(acc) });
      const without = pickWords({ lang, words: list.words.filter((h) => !acc(h)) }, PER_GAME / 2, { due: due.filter((h) => !acc(h)) });
      return shuffle([...withT, ...without]);
    }
    // En El pas fort, palabras cortas y de menos a más: con 2 o 3 bailarinas se oye mejor la diferencia.
    const ws = pickByClass(list, PER_GAME / 3, { due, maxSyl: kind === 'pf' ? 3 : 4 });
    return kind === 'pf' ? ws.sort((a, b) => a.n - b.n) : ws;
  }

  function practice(kind, { review = false, words = null } = {}) {
    const due = dueList(2).map((x) => x.w);
    const ws = words || wordsFor(kind, due);
    const item = { pf: pasFortItem, ll: llumsItem, ti: tiaraItem }[kind];
    const name = { pf: t('pasFort'), ll: t('llums'), ti: t('tiara') }[kind];
    let idx = 0;
    let first = 0;
    const tune = [];
    let note = 4;
    const done = new Set();

    function show() {
      const w = ws[idx];
      const frame = (inner) => screen({
        back: backRound(t('ceBackAria')),
        lights: lightsRow(ws.length, idx, t('xWordAria', idx + 1, ws.length)),
        inner: `<p class="etapa">${review ? t('ceReview') : name}</p>${inner}`,
      });
      item({
        w,
        frame,
        last: idx + 1 === ws.length,
        onDone: (missed, hint) => {
          if (!done.has(idx)) {
            done.add(idx);
            const firstTry = !missed && hint === 0;
            if (firstTry) first += 1;
            recordResult(`a:${lang}:${w.hyph}`, t('acLabel', w.word), { lang, w: w.hyph }, { missed, firstTry });
            note = Math.max(0, Math.min(8, note + [-2, -1, 1, 2][Math.floor(Math.random() * 4)]));
            tune.push(note);
            audio.note(note);
          }
          idx += 1;
          if (idx < ws.length) show(); else end();
        },
      });
      state.back = () => portada();
    }

    function end() {
      const dueN = dueList().length;
      paint(screen({
        back: backPill(t('accGame')),
        inner: `${stageCast()}
          <h1>${t('endTitle')}</h1>
          <p class="text">${t('accEnd', first, ws.length)}</p>
          <p class="nota">${t('endNote')}</p>
          <span class="empenta"></span>
          ${tune.length ? `<button class="boto secundari" type="button" data-act="melody">${t('melodyBtn')}</button>` : ''}
          <div class="fila">
            ${!review && dueN ? `<button class="boto secundari" type="button" data-act="review">${t('ceToReview', dueN)}</button>` : ''}
            ${!review ? `<button class="boto secundari" type="button" data-act="again">${t('againBtn')}</button>` : ''}
            <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>
          </div>`,
      }), `${t('endTitle')} ${t('accEnd', first, ws.length)}`);
      state.back = () => portada();
      state.onClick = (b) => {
        const a = b.dataset.act;
        if (a === 'melody') audio.melody(tune);
        else if (a === 'review') reviewList();
        else if (a === 'again') practice(kind);
        else if (a === 'theme') portada();
      };
    }

    show();
  }

  /* =================== Repassa =================== */
  function reviewList() {
    const due = dueList(PER_GAME);
    const ws = due.map((x) => parseWord(x.w, lang));
    const body = due.length ? `
      <p class="text">${t('xReviewIntro', due.length)}</p>
      <div class="llista">${due.map((x, j) => {
        const on = Math.max(0, Math.min(2, x.box - 1));
        return `<div class="carta"><span class="num paraula-rep">${ws[j].syl.map(esc).join('·')}</span>
          <div class="info"><span>${t('ceBoxText', x.box)}</span><div class="domini" role="img" aria-label="${t('ceLightsAria', on, 2)}">${[0, 1].map((k) => `<i class="${k < on ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
      }).join('')}</div>
      <p class="nota">${t('ceReviewNote')}</p>
      <span class="empenta"></span>
      <button class="boto principal" type="button" data-act="start">${t('ceReviewStart')}</button>`
      : `<p class="text">${t('ceReviewNone')}</p><span class="empenta"></span>
         <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>`;
    paint(screen({ back: backPill(t('accGame')), inner: `<p class="etapa">${t('ceReview')}</p><h1>${t('ceReviewTitle')}</h1>${body}` }),
      `${t('ceReviewTitle')}. ${due.length ? t('xReviewIntro', due.length) : t('ceReviewNone')}`);
    state.back = () => portada();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'start') practice('ti', { review: true, words: ws });
      else if (a === 'theme') portada();
    };
  }

  portada();

  return {
    onClick: (b) => {
      const a = b.dataset.act;
      if (a === 'read') return speak(spoken);
      if (a === 'back') return state.back();
      return state.onClick(b);
    },
    dispose() {
      state.dead = true;
      document.body.classList.remove('escena');
    },
  };
}
