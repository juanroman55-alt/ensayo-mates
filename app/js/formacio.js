// La formació (tema «Els nombres enters», dic. 2026): sumas encadenadas y quitar paréntesis.
// Paso 1 («cada número amb el seu signe»): de izquierda a derecha, ella decide a qué fila va cada número (PLUS o MINUS)
// según el signo que tiene delante; delante de un paréntesis, un − es un mirall y el signo se gira (se ve el espejo).
// Paso 2 («els dos equips»): las fichas en dos filas, las parejas cero se van; signo y cuánto (sin teclado).
// Aprèn (3): el ascensor 5 − 8 + 3 − 2 → los dos equipos → fuera paréntesis 2 + (−3) − (+5) − (−4). Practica de 5.
// Diseño aprobado: referencia/enters-propostes.html («Joc 4 · La formació»: «Cada número amb el seu signe», «Fora parèntesis»).
import * as mus from './kpop-musica.js';
import { say, plain } from './voice.js';
import { store, recordResult } from './store.js';
import { t } from './i18n.js';
import { tx } from './formacio-text.js';
import { screen, backRound, backPill, lightsRow } from './escenari.js';
import { figura, fitxa, grupEscena, mirall as vidre } from './kpop.js';
import { fmt } from './enters-logic.js';
import { signed, mirror, total, teams, text, magOptions, itemKey, buildRound, LEARN } from './formacio-logic.js';

const SCENES = 3;
const ROUND = 5;
const LEARNED = 'aprenDoneFormacio';
const STICK = 'kpopLlum';
const STICKS = ['#ff5fa8', '#ffc46b', '#8fe6ff', '#5fe0b0'];
const NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18.5a3 3 0 1 1-2-2.83V5.5l11-2.5v12.5a3 3 0 1 1-2-2.83V7.1l-7 1.6z" fill="currentColor"/></svg>';
const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const cls = (n) => (n > 0 ? 'p' : n < 0 ? 'm' : 'z');
const chip = (n, extra = '') => `<span class="ch ${cls(n)} ${extra}">(${fmt(n)})</span>`;

/** env: { app, settings, home() } */
export function runFormacio(env) {
  const { app, settings } = env;
  const state = { dead: false, onClick: () => {}, back: () => {} };
  let scr = 0;
  let spoken = '';
  const speak = (s) => say(s);
  const announce = (s) => { spoken = plain(s); if (settings.read && spoken) speak(spoken); };
  const later = (fn, ms) => { const mine = scr; setTimeout(() => { if (!state.dead && mine === scr) fn(); }, reduced() ? Math.min(ms, 150) : ms); };
  document.body.classList.add('escena', 'kpop');

  function paint(html, speech) {
    scr += 1;
    spoken = plain(speech || '');
    app.innerHTML = html;
    window.scrollTo(0, 0);
    if (settings.read && spoken) speak(spoken);
    return app.querySelector('.pantalla');
  }
  const musicBtn = () => `<button class="rodo musica n${mus.getLevel()}" type="button" data-act="music" aria-label="${tx('musicAria', mus.getLevel())}">${NOTE}</button>`;
  const frame = (inner, { back = backRound(t('ceBackAria')), lights = '' } = {}) => screen({ back, lights, inner, tools: musicBtn() });
  function pista(level, body, almost) {
    const label = t('ceHintLabel', level, tx('hintNames')[Math.min(level, 3) - 1]);
    return {
      html: `<div class="pista"><span class="etiqueta">${label}</span><p>${almost ? `<b>${t('ceAlmost')}</b> ` : ''}${body}</p></div>`,
      speech: plain(`${label}. ${almost ? `${t('ceAlmost')} ` : ''}${body}`),
    };
  }
  const glass = () => `<svg class="vidre-f" viewBox="0 0 26 50" aria-hidden="true">${vidre(2, 2, 22, 46)}</svg>`;

  /** La expresión: cada término, con su operador; los ya colocados, como ficha de color. `cur`: el que toca. */
  function exprHtml(e, done, cur, mark = 0) {
    return `<div class="formacio-f">${e.map((tm, k) => {
      const isDone = k < done;
      const op = k === 0 ? (tm.op === '−' ? '−' : '') : tm.op;
      const n = tm.paren ? `(${fmt(tm.v)})` : String(tm.v);
      const flip = isDone && mirror(tm) ? 'gira-f' : '';
      return `<span class="terme-f ${k === cur ? 'ara-f' : ''} ${isDone ? 'fet-f' : ''}">
        <span class="orig-f">${op ? `<span class="op-f ${k === cur && mark ? `marca-f ${op === '−' ? 'm' : 'p'}` : ''}">${op}</span>` : ''}${mirror(tm) ? glass() : ''}<span class="n-f ${k === cur && mark >= 2 && tm.paren ? 'marca-f' : ''}">${n}</span></span>
        ${isDone ? chip(signed(tm), flip) : '<span class="ch buit-f">?</span>'}</span>`;
    }).join('')}</div>`;
  }
  function tokensSvg(P, M, pairs) {
    const n = Math.max(P, M, 1);
    const r = Math.min(13, 250 / (2.5 * n));
    const X = 78;
    const row = (k0, cy, nom) => Array.from({ length: k0 }, (_, k) => fitxa(nom, X + r + k * r * 2.5, cy, r)).join('');
    const links = pairs ? Array.from({ length: Math.min(P, M) }, (_, k) => `<line x1="${X + r + k * r * 2.5}" y1="${30 + r}" x2="${X + r + k * r * 2.5}" y2="${80 - r}" class="parella-a"/>`).join('') : '';
    return `<svg class="fitxes-a" viewBox="0 0 340 110" aria-hidden="true"><text x="6" y="36" class="fila-f p">${tx('rowP')}</text><text x="6" y="86" class="fila-f m">${tx('rowM')}</text>${links}${row(P, 30, 'Noa')}${row(M, 80, 'Gala')}</svg>`;
  }

  /* =================== un ejercicio =================== */
  /** opts: { frame, title, intro, onlySigns, startTeams, rule, nextLabel, onDone(missed, hinted) } */
  function item(e, { frame: fr, title = tx('gameName'), intro = '', onlySigns = false, startTeams = false, elevator = false, autoPlain = false, rule = '', nextLabel = t('next'), onDone }) {
    let done = startTeams ? e.length : 0;
    let phase = startTeams ? 'tsign' : 'term'; // term → tsign → tmag → end
    let hint = 0;
    let almost = false;
    let note = '';
    let missed = false;
    let hinted = false;
    const { P, M } = teams(e);
    const R = total(e);
    const opts = magOptions(e);
    const root = paint(fr(`<h1>${title}</h1>${intro ? `<p class="text">${intro}</p>` : ''}<div id="ex"></div><div id="eq"></div>
      ${elevator ? '<div id="asc" class="asc-f"></div>' : ''}<div id="tm"></div><p class="text consigna" id="ask"></p><div id="fb" aria-live="polite"></div><span class="empenta"></span><div id="ctrl"></div>`),
    `${title}. ${plain(intro)} ${text(e)}. ${startTeams ? tx('resSign') : tx('signAsk', e[0])}`);
    const $ = (q) => root.querySelector(q);

    function hintBody() {
      const H = (a, b, c) => [a, b, c][hint - 1];
      if (phase === 'term') {
        const tm = e[done];
        return tm.paren ? H(tx('pH1'), tx('pH2', tm), tx('pH3', tm)) : H(tx('tH1'), tx('tH2', tm), tx('tH3', tm));
      }
      if (phase === 'tsign') return H(tx('rsH1'), tx('rsH2', P, M), tx('rsH3'));
      return H(tx('rmH1'), tx('rmH2', P, M), tx('rmH3'));
    }
    // el ascensor (Aprèn 1): sube y baja con cada número colocado
    function elevatorSvg() {
      const pos = e.slice(0, done).reduce((a, tm) => a + signed(tm), 0);
      const y = (v) => 150 - (v + 4) * 14;
      let s = '<rect x="30" y="2" width="44" height="152" rx="6" class="pou-f"/>';
      for (let v = -4; v <= 6; v += 1) s += `<line x1="74" y1="${y(v)}" x2="82" y2="${y(v)}" class="tic-f"/><text x="88" y="${y(v) + 5}" class="pis-f ${cls(v)}">${v === 0 ? '0' : fmt(v)}</text>`;
      s += `<g class="cab-f" style="transform:translateY(${y(pos)}px)"><rect x="34" y="-10" width="36" height="20" rx="4"/></g>`;
      return `<svg viewBox="0 0 130 160" aria-hidden="true">${s}</svg>`;
    }
    function render() {
      if (elevator) $('#asc').innerHTML = elevatorSvg();
      $('#ex').innerHTML = phase === 'term' || onlySigns ? exprHtml(e, done, phase === 'term' ? done : -1, phase === 'term' ? (hint >= 3 ? 1 : hint >= 2 && e[done].paren ? 2 : 0) : 0) : '';
      $('#eq').innerHTML = done === e.length ? `<p class="suma-f">${e.map((tm) => chip(signed(tm))).join(' + ')}</p>` : '';
      const showTeams = phase === 'tsign' || phase === 'tmag' || (phase === 'end' && !onlySigns);
      $('#tm').innerHTML = showTeams ? `<p class="text">${tx('teamsText')}</p>${tokensSvg(P, M, phase !== 'tsign' || hint >= 3)}` : '';
      $('#ask').innerHTML = phase === 'term' ? tx('signAsk', e[done]) : phase === 'tsign' ? tx('resSign') : phase === 'tmag' ? tx('resMag') : '';
      const hintBtn = phase !== 'end' && hint < 3 ? `<button class="boto lleuger" type="button" data-act="hint">💡 ${hint ? tx('hintMore') : tx('hintFirst')}</button>` : '';
      $('#fb').innerHTML = phase === 'end' ? '' : note || (hint ? pista(hint, hintBody(), almost).html : '');
      let ctrl = '';
      if (phase === 'term' || phase === 'tsign') ctrl = `<div class="tria-a"><button type="button" class="p" data-act="s" data-v="1">${tx('pos')}</button><button type="button" class="m" data-act="s" data-v="-1">${tx('neg')}</button></div>${hintBtn}`;
      else if (phase === 'tmag') ctrl = `<div class="tria-a quatre">${opts.map((v) => `<button type="button" class="${cls(R)}" data-act="mag" data-v="${v}">${R < 0 ? '−' : '+'}${v}</button>`).join('')}</div>${hintBtn}`;
      else {
        const chain = `${text(e)} = ${e.map((tm) => `(${fmt(signed(tm))})`).join(' + ')} = <span class="ch ${cls(R)}">${fmt(R)}</span>`;
        ctrl = `<div class="exit">${onlySigns ? '' : `<p class="ok-z cadena-f">✓ ${chain}</p>`}${rule ? `<div class="regla"><p>${rule}</p></div>` : ''}</div>
          <button class="boto principal" type="button" data-act="next">${nextLabel}</button>`;
      }
      $('#ctrl').innerHTML = ctrl;
    }
    function reset() { hint = 0; almost = false; note = ''; }
    function wrong(msg) {
      missed = true;
      hinted = true;
      almost = true;
      hint = Math.min(3, hint + 1);
      mus.error();
      const p = pista(hint, `${msg} ${hintBody()}`, true);
      note = p.html;
      render();
      announce(p.speech);
    }
    function finish() {
      phase = 'end';
      mus.result();
      later(() => mus.bar(), 700);
      render();
      announce(`${t('good')} ${onlySigns ? '' : `${text(e)} = ${e.map((tm) => fmt(signed(tm))).join(' + ')} = ${fmt(R)}.`} ${plain(rule)}`);
    }
    const autoOk = (k) => autoPlain && k > 0 && !e[k].paren;
    /** Coloca solos los términos fáciles (sin paréntesis) y para en el siguiente que hay que pensar. */
    function advance() {
      while (done < e.length && autoOk(done)) { mus.token(signed(e[done]) > 0 ? 'plus' : 'minus'); done += 1; }
      if (done < e.length) { render(); announce(tx('signAsk', e[done])); }
      else if (onlySigns) finish();
      else { phase = 'tsign'; render(); announce(`${tx('teamsText')} ${tx('resSign')}`); }
    }
    if (phase === 'term' && autoOk(done)) advance(); else render();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'hint') {
        almost = false;
        note = '';
        hint = Math.min(3, hint + 1);
        hinted = true;
        render();
        announce(pista(hint, hintBody(), false).speech);
      } else if (a === 's' && phase === 'term') {
        const tm = e[done];
        if (Math.sign(signed(tm)) !== +b.dataset.v) { wrong(tx('signWrong')); return; }
        done += 1;
        reset();
        mus.token(signed(tm) > 0 ? 'plus' : 'minus');
        if (mirror(tm)) mus.zeroPair();
        advance();
      } else if (a === 's' && phase === 'tsign') {
        if (Math.sign(R) !== +b.dataset.v) { wrong(tx('signWrong')); return; }
        phase = 'tmag';
        reset();
        mus.token(R > 0 ? 'plus' : 'minus');
        render();
        announce(tx('resMag'));
      } else if (a === 'mag' && phase === 'tmag') {
        const v = +b.dataset.v;
        if (v !== Math.abs(R)) { wrong(tx('magWrong', v)); return; }
        finish();
      } else if (a === 'next' && phase === 'end') onDone(missed, hinted);
    };
  }

  /* =================== Aprèn, portada, Practica, final =================== */
  function learn(i) {
    const fr = (inner) => frame(`<p class="etapa">${t('ceSceneLabel', i + 1)}</p>${inner}`, { lights: lightsRow(SCENES, i, t('ceSceneAria', i + 1, SCENES)) });
    mus.setLayers(i + 1);
    state.back = () => (i > 0 ? learn(i - 1) : portada());
    if (i === 0) item(LEARN.plain, { frame: fr, title: tx('s1Title'), intro: tx('s1Text'), onlySigns: true, elevator: true, rule: tx('s1Rule'), onDone: () => learn(1) });
    else if (i === 1) item(LEARN.plain, { frame: fr, title: tx('s2Title'), intro: tx('s2Text'), startTeams: true, onDone: () => learn(2) });
    else item(LEARN.paren, { frame: fr, title: tx('s3Title'), intro: tx('s3Text'), rule: tx('s3Rule'), nextLabel: tx('toPractice'), onDone: () => { store.set(LEARNED, true); practice(buildRound(2), { short: true }); } });
  }

  const stick = () => STICKS[store.get(STICK, 0)] || STICKS[0];
  function dueList(max = 99) {
    const leitner = store.get('leitner', {});
    return Object.values(leitner).filter((x) => x.fo && x.box <= 2)
      .sort((p, q) => p.box - q.box || p.last - q.last).slice(0, max);
  }

  function portada() {
    const learned = store.get(LEARNED, false);
    const due = dueList().length;
    paint(frame(`${grupEscena(200, { stick: stick(), aria: plain(tx('intro')) })}
        <p class="etapa">${tx('kicker')}</p><h1>${tx('gameName')}</h1><p class="text">${tx('intro')}</p>
        <div class="parts">
          <button class="part ${learned ? '' : 'ara'}" type="button" data-act="learn"><span class="n ${learned ? 'feta' : ''}">1</span><b>${t('ceLearn')}</b><small>${t('ceScenes', SCENES)}</small></button>
          <button class="part ${learned ? 'ara' : ''}" type="button" data-act="practice"><span class="n">2</span><b>${t('cePractice')}</b><small>${tx('itemsN', ROUND)}</small></button>
          <button class="part" type="button" data-act="review"><span class="n">3</span><b>${tx('encore')}</b><small>${t('cePending', due)}</small></button>
        </div><span class="empenta"></span>
        <button class="boto principal" type="button" data-act="${learned ? 'practice' : 'learn'}">${learned ? t('ceGoPractice') : t('ceStart')}</button>`,
    { back: backPill(t('ceHome')) }), `${tx('gameName')}. ${tx('intro')}`);
    state.back = () => env.home();
    state.onClick = (b) => {
      const a = b.dataset.act;
      if (a === 'learn') learn(0);
      else if (a === 'practice') practice(buildRound(ROUND, { due: dueList(2).map((x) => x.fo) }));
      else if (a === 'review') reviewList();
    };
  }

  function practice(round, { review = false, short = false } = {}) {
    let i = 0;
    let good = 0;
    const bonus = short ? 3 : 0;
    function show() {
      const e = round[i];
      mus.setLayers(Math.min(6, good + bonus + 1));
      const fr = (inner) => frame(`<p class="etapa">${review ? tx('encore') : t('cePractice')} · ${tx('gameName')}</p>${inner}`,
        { lights: lightsRow(round.length, i, t('mdStepAria', i + 1, round.length)) });
      item(e, {
        frame: fr,
        autoPlain: i > 0 || short,
        nextLabel: i + 1 === round.length ? tx('toFinal') : t('next'),
        onDone: (missed, hinted) => {
          good += 1;
          recordResult(itemKey(e), text(e), { fo: e }, { missed, firstTry: !missed && !hinted });
          i += 1;
          if (i < round.length) show(); else finale(good + bonus, review);
        },
      });
      state.back = () => portada();
    }
    show();
  }

  function finale(good, review) {
    mus.setLayers(Math.min(6, good));
    const calm = reduced() || mus.getLevel() === 1;
    paint(frame(`<div class="final ${calm ? 'quiet' : ''}">${grupEscena(230, { final: true, fans: true, stick: stick(), aria: tx('finalText') })}</div>
      <p class="etapa">${tx('finalKicker')}</p><h1>${tx('finalTitle')}</h1><p class="text">${tx('finalText')}</p>
      <span class="empenta"></span>
      <div class="fila"><button class="boto secundari" type="button" data-act="again">▶ ${tx('again')}</button>
      <button class="boto principal" type="button" data-act="pause">${t('next')}</button></div>`,
    { back: backPill(tx('gameName')) }), '');
    spoken = plain(`${tx('finalTitle')}. ${tx('finalText')}`);
    const root = app.querySelector('.pantalla');
    const play = () => { const secs = mus.song(2, { drop: true }); if (secs && !calm) root.style.setProperty('--beat', `${60 / mus.TEMPOS[mus.getTempoIx()]}s`); };
    play();
    state.back = () => portada();
    state.onClick = (b) => {
      if (b.dataset.act === 'again') play();
      else if (b.dataset.act === 'pause') { mus.silence(); pause(review); }
    };
  }

  function pause(review) {
    const dueN = dueList().length;
    paint(frame(`<div class="pausa-ico" aria-hidden="true"><svg viewBox="-60 -150 120 160">${figura('Olivia', 0, 0, { escala: 0.95, pose: 'saluda', cames: 'cadera', content: true })}</svg></div>
      <h1>${t('endTitle')}</h1><p class="text">${tx('pauseText')}</p><p class="nota">${t('endNote')}</p><span class="empenta"></span>
      <div class="fila">${!review && dueN ? `<button class="boto secundari" type="button" data-act="review">${tx('toEncore', dueN)}</button>` : ''}
        <button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button></div>`, { back: backPill(tx('gameName')) }),
    `${t('endTitle')} ${tx('pauseText')} ${t('endNote')}`);
    state.back = () => portada();
    state.onClick = (b) => {
      if (b.dataset.act === 'review') reviewList();
      else if (b.dataset.act === 'theme') portada();
    };
  }

  function reviewList() {
    const due = dueList(ROUND);
    const body = due.length ? `<p class="text">${tx('reviewIntro', due.length)}</p>
      <div class="llista">${due.map((x) => {
        const on = Math.max(0, Math.min(2, x.box - 1));
        return `<div class="carta"><span class="num expr-mini">${text(x.fo)}</span><div class="info"><span>${t('ceBoxText', x.box)}</span>
          <div class="domini" role="img" aria-label="${t('ceLightsAria', on, 2)}">${[0, 1].map((j) => `<i class="${j < on ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
      }).join('')}</div><p class="nota">${t('ceReviewNote')}</p><span class="empenta"></span>
      <button class="boto principal" type="button" data-act="start">${t('ceReviewStart')}</button>`
      : `<p class="text">${t('ceReviewNone')}</p><span class="empenta"></span><button class="boto principal" type="button" data-act="theme">${t('ceToTheme')}</button>`;
    paint(frame(`<p class="etapa">${tx('encore')}</p><h1>${tx('encoreTitle')}</h1>${body}`, { back: backPill(tx('gameName')) }),
      `${tx('encoreTitle')}. ${due.length ? tx('reviewIntro', due.length) : t('ceReviewNone')}`);
    state.back = () => portada();
    state.onClick = (b) => {
      if (b.dataset.act === 'start') practice(due.map((x) => x.fo), { review: true });
      else if (b.dataset.act === 'theme') portada();
    };
  }

  portada();

  return {
    onClick: (b) => {
      const a = b.dataset.act;
      if (a === 'read') return speak(spoken);
      if (a === 'back') return state.back();
      if (a === 'music') {
        const lv = mus.cycleLevel();
        b.className = `rodo musica n${lv}`;
        b.setAttribute('aria-label', tx('musicAria', lv));
        if (lv) mus.bar();
        return undefined;
      }
      return state.onClick(b);
    },
    dispose() {
      state.dead = true;
      mus.silence();
      document.body.classList.remove('escena', 'kpop');
    },
  };
}
