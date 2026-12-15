// Arranque y navegación: portada → asignaturas → asignatura (temas y juegos) → juego.
// Las asignaturas de lengua fijan su idioma mientras se está dentro (catalán y castellano no se mezclan);
// al volver al menú se recupera el idioma de los ajustes. El catálogo está en cataleg.js.
import * as audio from './audio.js';
import * as mus from './kpop-musica.js';
import { say, stop, plain, hasTTS, voiceStatus, voiceLog, logVoice, setRate, holdSpeech } from './voice.js';
import { store, failureList, clearFailures } from './store.js';
import { runCercle } from './cercle.js';
import { runUltima } from './ultima.js';
import { runMapa } from './mapa.js';
import { runCoreo } from './coreo.js';
import { runMcd } from './mcd.js';
import { runMcm } from './mcm.js';
import { runPrimers } from './primers.js';
import { runParelles } from './parelles.js';
import { runRecta } from './recta.js';
import { runMirall } from './mirall.js';
import { runAssaig } from './assaig.js';
import { runGira, loadGira } from './gira.js';
import { runFormacio } from './formacio.js';
import { runProblemes, loadProblems } from './problemes.js';
import { runAcentos, loadWords } from './acentos.js';
import { runGeo, loadGeo } from './geo.js';
import { subjectById, gameById } from './cataleg.js';
import { coverHtml, menuHtml, subjectHtml, settingsHtml, adultHtml } from './inici.js';
import { t, setLang, getLang, DEFAULT_LANG } from './i18n.js';
import { parseWord, stretchedAt } from './acentos-logic.js';

const app = document.getElementById('app');
const homeBtn = document.getElementById('home');
const RATES = [0.5, 0.6, 0.7, 0.85, 1];
const settings = { sound: true, read: false, size: 1, voice: 2, stretch: 0, lang: DEFAULT_LANG, ...store.get('settings', {}) };
let active = null; // la pantalla o el juego actual: { onClick(b), dispose() }
let inGame = false;
let pendingReload = false;
let token = 0; // para ignorar una carga de palabras que llega cuando ya se ha salido

function applyChrome() {
  document.title = t('appName');
  const title = document.getElementById('title');
  if (title) title.firstChild.nodeValue = t('appName');
  const sub = document.getElementById('subtitle');
  if (sub) sub.textContent = t('subtitle');
  homeBtn.textContent = t('homeBtn');
}

/** Idioma de la pantalla: el de la asignatura (si tiene) o el de los ajustes. */
function useLang(lang, subj = '') {
  setLang(lang || settings.lang);
  // la asignatura en curso: Socials no lleva el telón del escenario (es la aventura de Oli, sin ballet)
  document.documentElement.dataset.assig = subj;
  // la barra del sistema (Android) toma este color: en Socials, el morado del fondo en vez del granate del telón
  const theme = document.querySelector('meta[name="theme-color"]');
  if (theme) theme.setAttribute('content', subj === 'soc' ? '#120c1c' : '#8a1b2d');
  applyChrome();
}

function applySettings() {
  document.documentElement.dataset.size = settings.size;
  audio.setEnabled(settings.sound);
  setRate(RATES[settings.voice] ?? 0.7);
  store.set('settings', settings);
  useLang(null);
}

function leave() {
  token += 1;
  if (active && active.dispose) active.dispose();
  active = null;
  inGame = false;
  stop();
}

/** Pinta una pantalla de menú con el estilo del escenario. `onBack` es lo que hace su botón de volver. */
function showScreen(html, { onBack = null, speech = '' } = {}) {
  if (pendingReload) { location.reload(); return; }
  leave();
  document.body.classList.add('escena');
  homeBtn.hidden = true;
  app.innerHTML = html;
  window.scrollTo(0, 0);
  const spoken = plain(speech);
  active = {
    onClick: (b) => {
      if (b.dataset.act === 'read') say(spoken);
      else if (b.dataset.act === 'back' && onBack) onBack();
    },
    dispose() {},
  };
  if (settings.read && spoken) say(spoken);
}

/* ---------------- pantallas ---------------- */
function goCover() {
  useLang(null);
  showScreen(coverHtml(), { speech: `${t('appName')}. ${t('coverTag')}` });
}

function goMenu() {
  useLang(null);
  showScreen(menuHtml(), { onBack: goCover, speech: t('menuTitle') });
}

function goSubject(id) {
  const s = subjectById(id);
  if (!s) return goMenu();
  useLang(s.lang, s.id);
  return showScreen(subjectHtml(s), { onBack: goMenu, speech: t(s.name) });
}

function goSettings(status = '') {
  useLang(null);
  showScreen(settingsHtml(settings, t('rateNames')[settings.voice], hasTTS), { onBack: goMenu, speech: t('settingsTitle') });
  if (status) document.getElementById('voice-status').textContent = status;
}

function goAdult() {
  useLang(null);
  showScreen(adultHtml(failureList()), { onBack: () => goSettings() });
}

/* ---------------- juegos ---------------- */
function startGame(id) {
  const found = gameById(id);
  if (!found) return;
  const { subject, game } = found;
  useLang(subject.lang, subject.id);
  leave();
  inGame = true;
  const back = () => goSubject(subject.id);
  homeBtn.hidden = true; // los juegos nuevos traen su propia barra con el botón de volver
  if (game.kind === 'cercle') active = runCercle(game.arg, { app, settings, home: back });
  else if (game.kind === 'ultima') active = runUltima({ app, settings, home: back });
  else if (game.kind === 'mapa') active = runMapa({ app, settings, home: back });
  else if (game.kind === 'coreo') active = runCoreo({ app, settings, home: back });
  else if (game.kind === 'mcd') active = runMcd({ app, settings, home: back });
  else if (game.kind === 'mcm') active = runMcm({ app, settings, home: back });
  else if (game.kind === 'criba') active = runPrimers({ app, settings, home: back });
  else if (game.kind === 'parelles') active = runParelles({ app, settings, home: back });
  else if (game.kind === 'recta') active = runRecta({ app, settings, home: back });
  else if (game.kind === 'mirall') active = runMirall({ app, settings, home: back });
  else if (game.kind === 'assaig') active = runAssaig({ app, settings, home: back });
  else if (game.kind === 'gira') startGira(back);
  else if (game.kind === 'formacio') active = runFormacio({ app, settings, home: back });
  else if (game.kind === 'problemes') startProblemes(back);
  else if (game.kind === 'acentos') startAcentos(subject, back);
  else if (game.kind === 'geo') startGeo(game.arg, back);
}

/** El juego de problemas carga antes sus enunciados (data/problemes.json). */
async function startProblemes(back) {
  const mine = token;
  inGame = true;
  homeBtn.hidden = true;
  document.body.classList.add('escena');
  app.innerHTML = '<main class="pantalla"></main>';
  try {
    const all = await loadProblems();
    if (mine !== token) return;
    active = runProblemes({ app, settings, home: back }, all);
  } catch {
    if (mine !== token) return;
    app.innerHTML = `<main class="pantalla"><div class="contingut"><p class="text">${t('acLoadFail')}</p>
      <button class="boto principal" type="button" data-nav="menu">${t('menuKicker')}</button></div></main>`;
  }
}

/** La gira (enteros) carga antes sus enunciados (data/gira.json). */
async function startGira(back) {
  const mine = token;
  inGame = true;
  homeBtn.hidden = true;
  document.body.classList.add('escena');
  app.innerHTML = '<main class="pantalla"></main>';
  try {
    const all = await loadGira();
    if (mine !== token) return;
    active = runGira({ app, settings, home: back }, all);
  } catch {
    if (mine !== token) return;
    app.innerHTML = `<main class="pantalla"><div class="contingut"><p class="text">${t('acLoadFail')}</p>
      <button class="boto principal" type="button" data-nav="menu">${t('menuKicker')}</button></div></main>`;
  }
}

/** Los juegos de Socials cargan antes su contenido y sus mapas (data/geo.json y data/mapes.json). */
async function startGeo(gameId, back) {
  const mine = token;
  inGame = true;
  homeBtn.hidden = true;
  document.body.classList.add('escena');
  app.innerHTML = '<main class="pantalla"></main>';
  try {
    const data = await loadGeo();
    if (mine !== token) return;
    active = runGeo({ app, settings, home: back }, data, gameId);
  } catch {
    if (mine !== token) return;
    app.innerHTML = `<main class="pantalla"><div class="contingut"><p class="text">${t('gLoadFail')}</p>
      <button class="boto principal" type="button" data-nav="menu">${t('menuKicker')}</button></div></main>`;
  }
}

/** Los juegos de acentos cargan antes sus palabras (data/palabras.json). */
async function startAcentos(subject, back) {
  const mine = token;
  inGame = true;
  homeBtn.hidden = true;
  document.body.classList.add('escena');
  app.innerHTML = '<main class="pantalla"></main>';
  try {
    const words = await loadWords();
    if (mine !== token) return;
    const lang = subject.lang;
    active = runAcentos({ app, settings, home: back }, { lang, words: words[lang] });
  } catch {
    if (mine !== token) return;
    app.innerHTML = `<main class="pantalla"><div class="contingut"><p class="text">${t('acLoadFail')}</p>
      <button class="boto principal" type="button" data-nav="menu">${t('menuKicker')}</button></div></main>`;
  }
}

/* ---------------- toques ---------------- */
app.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  // Si este toque despierta el audio (el primero, o tras una pausa de iOS), la voz espera un poco: el cambio de
  // sesión de audio cortaba la frase que empezaba a la vez, y eso pasaba "a veces y en sitios distintos".
  if (audio.wakes()) { logVoice("desperta l'àudio"); holdSpeech(800); }
  audio.unlock(); // iOS: el sonido solo empieza tras un toque
  const d = b.dataset;
  if (d.nav === 'menu') return goMenu();
  if (d.nav === 'settings') return goSettings();
  if (d.nav === 'adult') return goAdult();
  if (d.subject) return goSubject(d.subject);
  if (d.game) return startGame(d.game);
  if (d.lang) {
    settings.lang = d.lang;
    applySettings();
    return goSettings();
  }
  if (d.test !== undefined) {
    audio.melody([0, 2, 4, 5], 0.3);
    say(t('testSay'));
    // Tras un instante, dice qué ve el dispositivo (voces instaladas, errores).
    setTimeout(() => {
      const el = document.getElementById('voice-status');
      if (el) el.textContent = voiceStatus();
    }, 3200);
    return undefined;
  }
  if (d.stretch !== undefined) {
    // Elegir de oído cómo alarga la voz la sílaba fuerte: suena el ejemplo con la manera elegida.
    settings.stretch = +d.stretch;
    applySettings();
    goSettings();
    const lang = getLang();
    say(stretchedAt(parseWord('es-ce-na', lang), lang, 1, settings.stretch), lang, 0.5);
    return undefined;
  }
  if (d.song !== undefined) {
    // la canción final de los juegos de enteros, con todas las capas: para comprobarla en el iPhone desde Ajustos
    if (mus.getLevel() === 0) mus.cycleLevel();
    mus.setLayers(6);
    mus.song(2, { drop: true });
    return undefined;
  }
  if (d.log !== undefined) {
    const el = document.getElementById('voice-log');
    if (el) { el.hidden = false; el.textContent = voiceLog() || t('voiceLogEmpty'); }
    return undefined;
  }
  if (d.clear !== undefined) {
    if (confirm(t('clearConfirm'))) { clearFailures(); goAdult(); }
    return undefined;
  }
  if (d.set) {
    if (d.set === 'sound' || d.set === 'read') settings[d.set] = !settings[d.set];
    if (d.set === 'bigger') settings.size = Math.min(2, settings.size + 1);
    if (d.set === 'smaller') settings.size = Math.max(0, settings.size - 1);
    if (d.set === 'slower') settings.voice = Math.max(0, settings.voice - 1);
    if (d.set === 'faster') settings.voice = Math.min(RATES.length - 1, settings.voice + 1);
    const rateChanged = d.set === 'slower' || d.set === 'faster';
    applySettings();
    const name = t('rateNames')[settings.voice];
    goSettings(rateChanged ? t('rateStatus', name) : '');
    if (rateChanged) say(t('rateSay', name));
    return undefined;
  }
  const screenBefore = app.firstElementChild;
  if (active) active.onClick(b);
  // Si el toque no cambió de pantalla y ha aparecido el resultado o una pista, se baja hasta verlos con su botón:
  // así no hace falta hacer scroll para seguir.
  if (app.firstElementChild === screenBefore) setTimeout(reveal, 60);
  return undefined;
});

const smooth = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
function reveal() {
  const el = app.querySelector('.resultat') || app.querySelector('.boto.principal:not([disabled])') || app.querySelector('.pista');
  if (!el) return;
  const r = el.getBoundingClientRect();
  if (r.bottom > window.innerHeight - 8 || r.top < 0) el.scrollIntoView({ block: r.height > window.innerHeight * 0.8 ? 'start' : 'end', behavior: smooth() });
}

homeBtn.addEventListener('click', () => goMenu());

// Al dejar el dedo apretado sobre una imagen o un mapa, Chrome (Android) abría su menú de «Descargar, Imprimir, Compartir…».
// En la app no hace falta: se anula, salvo en los campos de texto (para poder pegar).
document.addEventListener('contextmenu', (e) => {
  if (!(e.target instanceof Element) || !e.target.closest('input, textarea')) e.preventDefault();
});

applySettings();
goCover();

if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  // Cuando llega una versión nueva, recarga: ya mismo si no se está jugando, o al salir del juego.
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    if (inGame) pendingReload = true; else location.reload();
  });
  navigator.serviceWorker.register('./sw.js').catch(() => { /* sin sw: funciona igual, solo sin offline */ });
}
