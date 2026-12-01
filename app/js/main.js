import * as audio from './audio.js';
import { say, stop, hasTTS, voiceStatus, setRate, holdSpeech } from './voice.js';
import { store, failureList, clearFailures } from './store.js';
import { runCirculo } from './circulo.js';
import { runUltima } from './ultima.js';
import { runMapa } from './mapa.js';
import { runCoreo } from './coreo.js';
import { runAcentos, loadWords } from './acentos.js';
import { APP_VERSION } from './version.js';
import { t, setLang, getLang, LANGS, DEFAULT_LANG, DICTIONARIES } from './i18n.js';

const app = document.getElementById('app');
const homeBtn = document.getElementById('home');
const RATES = [0.5, 0.6, 0.7, 0.85, 1];
const settings = { sound: true, read: false, size: 1, voice: 2, lang: DEFAULT_LANG, ...store.get('settings', {}) };
let active = null;
let pendingReload = false;
let firstTap = true;
let token = 0; // para ignorar una carga de palabras que llega cuando ya se ha salido

function applyChrome() {
  document.title = t('appName');
  const title = document.getElementById('title');
  if (title) title.firstChild.nodeValue = t('appName');
  const sub = document.getElementById('subtitle');
  if (sub) sub.textContent = t('subtitle');
  homeBtn.textContent = t('homeBtn');
}

function applySettings() {
  setLang(settings.lang);
  document.documentElement.dataset.size = settings.size;
  audio.setEnabled(settings.sound);
  setRate(RATES[settings.voice] ?? 0.7);
  store.set('settings', settings);
  applyChrome();
}

function leave() {
  token += 1;
  if (active && active.dispose) active.dispose();
  active = null;
  stop();
}

function home() {
  if (pendingReload) { location.reload(); return; }
  leave();
  homeBtn.hidden = true;
  const bridgeDone = store.get('bridgeDone', false);
  const bridgeDone9 = store.get('bridgeDone9', false);
  const introDoneU = store.get('introDoneU', false);
  const learnDoneAc = store.get('learnDoneAc', false);
  const other = LANGS.find((l) => l !== getLang());
  app.innerHTML = `
    <h2>${t('hMath')}</h2>
    <div class="grid">
      <button class="lvl" data-start="3"><b>${t('circle3')}</b><span>${t('circle3Desc')}</span></button>
      <button class="lvl" data-start="9"><b>${t('circle9')}</b><span>${t('circle9Desc')}</span></button>
      <button class="lvl" data-ultima><b>${t('lastDigit')}</b><span>${t('lastDigitDesc')}</span></button>
      <button class="lvl" data-mapa><b>${t('mapa')}</b><span>${t('mapaDesc')}</span></button>
      <button class="lvl" data-coreo><b>${t('coreo')}</b><span>${t('coreoDesc')}</span></button>
    </div>
    ${bridgeDone ? `<div class="row"><button class="soft" data-bridge="3">${t('bridgeAgain')}</button></div>` : ''}
    ${bridgeDone9 ? `<div class="row"><button class="soft" data-bridge="9">${t('bridgeAgain9')}</button></div>` : ''}
    ${introDoneU ? `<div class="row"><button class="soft" data-ultima-intro>${t('bridgeAgainU')}</button></div>` : ''}
    <h2>${t('hLang')}</h2>
    <div class="grid">
      <button class="lvl" data-acentos="compas"><b>${t('compas')}</b><span>${t('compasDesc')}</span></button>
      <button class="lvl" data-acentos="cajones"><b>${t('cajones')}</b><span>${t('cajonesDesc')}</span></button>
      <button class="lvl" data-acentos="tiara"><b>${t('tiara')}</b><span>${t('tiaraDesc')}</span></button>
    </div>
    ${learnDoneAc ? `<div class="row"><button class="soft" data-acentos="learn">${t('acLearnAgain')}</button></div>` : ''}
    <div class="settings">
      <button data-set="sound" aria-pressed="${settings.sound}">${t('setMusic', settings.sound)}</button>
      <button data-set="read" aria-pressed="${settings.read}">${t('setRead', settings.read)}</button>
      <button data-set="smaller" aria-label="${t('smaller')}">A−</button>
      <button data-set="bigger" aria-label="${t('bigger')}">A+</button>
      <button data-set="slower">${t('slower')}</button>
      <button data-set="faster">${t('faster')}</button>
      <button data-lang="${other}">${t('langBtn', DICTIONARIES[other].langName)}</button>
      <button data-test>${t('testBtn')}</button>
      <button data-adult>${t('adultBtn')}</button>
    </div>
    <p class="note" id="voice-status" aria-live="polite"></p>
    <p class="note">${t('voiceTip')}</p>
    <p class="note">${t('footer', APP_VERSION)}${hasTTS ? '' : t('noTTS')}</p>`;
}

function adultPanel() {
  leave();
  homeBtn.hidden = false;
  const list = failureList();
  app.innerHTML = `<h2>${t('adultTitle')}</h2>
    <div class="card">
      <p>${t('adultIntro')}</p>
      ${list.length
        ? `<table class="fails"><thead><tr><th>${t('thExercise')}</th><th>${t('thTimes')}</th></tr></thead><tbody>${list.map((f) => `<tr><td>${f.label}</td><td>${f.count}</td></tr>`).join('')}</tbody></table>`
        : `<p><b>${t('adultNone')}</b></p>`}
      <div class="row"><button data-clear ${list.length ? '' : 'disabled'}>${t('clearBtn')}</button></div>
    </div>`;
}

async function startAcentos(mode) {
  leave();
  const mine = token;
  homeBtn.hidden = false;
  app.innerHTML = '<div class="card"><p class="q">…</p></div>';
  try {
    const words = await loadWords();
    if (mine !== token) return;
    const lang = getLang();
    active = runAcentos(mode, { app, settings, restart: () => startAcentos(mode) }, { lang, words: words[lang] });
  } catch {
    if (mine !== token) return;
    app.innerHTML = `<div class="card"><p class="q">${t('acLoadFail')}</p></div>`;
  }
}

function startCoreo() {
  leave();
  homeBtn.hidden = false;
  active = runCoreo({ app, settings, restart: () => startCoreo() });
}

function startMapa() {
  leave();
  homeBtn.hidden = false;
  active = runMapa({ app, settings });
}

function startUltima(opts) {
  leave();
  homeBtn.hidden = false;
  active = runUltima({ app, settings, restart: () => startUltima() }, opts);
}

function startCirculo(k, opts) {
  leave();
  homeBtn.hidden = false;
  active = runCirculo(k, { app, settings, restart: () => startCirculo(k) }, opts);
}

app.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (firstTap) { firstTap = false; holdSpeech(800); } // el primer toque activa el audio: que la voz espere
  audio.unlock(); // iOS: el sonido solo empieza tras un toque
  const d = b.dataset;
  if (d.start) return startCirculo(+d.start);
  if (d.acentos) return startAcentos(d.acentos);
  if (d.coreo !== undefined) return startCoreo();
  if (d.mapa !== undefined) return startMapa();
  if (d.ultima !== undefined) return startUltima();
  if (d.ultimaIntro !== undefined) return startUltima({ introOnly: true });
  if (d.bridge) return startCirculo(+d.bridge, { bridgeOnly: true });
  if (d.adult !== undefined) return adultPanel();
  if (d.lang) {
    settings.lang = d.lang;
    applySettings();
    home();
    document.getElementById('voice-status').textContent = '';
    return;
  }
  if (d.test !== undefined) {
    audio.melody([0, 2, 4, 5], 0.3);
    say(t('testSay'));
    // Tras un instante, dice qué ve el dispositivo (voces instaladas, errores).
    setTimeout(() => {
      const el = document.getElementById('voice-status');
      if (el) el.textContent = voiceStatus();
    }, 3200);
    return;
  }
  if (d.clear !== undefined) {
    if (confirm(t('clearConfirm'))) { clearFailures(); adultPanel(); }
    return;
  }
  if (d.set) {
    if (d.set === 'sound' || d.set === 'read') settings[d.set] = !settings[d.set];
    if (d.set === 'bigger') settings.size = Math.min(2, settings.size + 1);
    if (d.set === 'smaller') settings.size = Math.max(0, settings.size - 1);
    if (d.set === 'slower') settings.voice = Math.max(0, settings.voice - 1);
    if (d.set === 'faster') settings.voice = Math.min(RATES.length - 1, settings.voice + 1);
    const rateChanged = d.set === 'slower' || d.set === 'faster';
    applySettings();
    home();
    if (rateChanged) {
      const name = t('rateNames')[settings.voice];
      say(t('rateSay', name));
      document.getElementById('voice-status').textContent = t('rateStatus', name);
    }
    return;
  }
  if (active) active.onClick(b);
});

homeBtn.addEventListener('click', home);

applySettings();
home();

if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  // Cuando llega una versión nueva, recarga: ya mismo si está en el inicio, o al volver a él.
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    if (active) pendingReload = true; else location.reload();
  });
  navigator.serviceWorker.register('./sw.js').catch(() => { /* sin sw: funciona igual, solo sin offline */ });
}
