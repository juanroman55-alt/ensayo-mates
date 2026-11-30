import * as audio from './audio.js';
import { say, stop, hasTTS, voiceStatus, setRate, unlockVoice } from './voice.js';
import { store, failureList, clearFailures } from './store.js';
import { runCirculo } from './circulo.js';
import { APP_VERSION } from './version.js';

const app = document.getElementById('app');
const homeBtn = document.getElementById('home');
const RATES = [0.5, 0.6, 0.7, 0.85, 1];
const RATE_NAMES = ['muy lenta', 'lenta', 'tranquila', 'normal', 'rápida'];
const settings = { sound: true, read: false, size: 1, voice: 2, ...store.get('settings', {}) };
let active = null;
let pendingReload = false;

function applySettings() {
  document.documentElement.dataset.size = settings.size;
  audio.setEnabled(settings.sound);
  setRate(RATES[settings.voice] ?? 0.7);
  store.set('settings', settings);
}

function leave() {
  if (active && active.dispose) active.dispose();
  active = null;
  stop();
}

function home() {
  if (pendingReload) { location.reload(); return; }
  leave();
  homeBtn.hidden = true;
  const bridgeDone = store.get('bridgeDone', false);
  app.innerHTML = `
    <h2>Matemáticas · divisibilidad</h2>
    <div class="grid">
      <button class="lvl" data-start="3"><b>El círculo del 3</b><span>Baila las cifras y descubre cuándo un número se reparte en grupos de 3</span></button>
      <button class="lvl locked" disabled><b>El círculo del 9</b><span>Pronto</span></button>
      <button class="lvl locked" disabled><b>Última cifra: 2, 5 y 10</b><span>Pronto</span></button>
    </div>
    ${bridgeDone ? '<div class="row"><button class="soft" data-bridge="3">Ver otra vez el puente: grupos y círculo</button></div>' : ''}
    <h2>Lengua · acentos</h2>
    <div class="grid"><button class="lvl locked" disabled><b>El compás</b><span>Pronto</span></button></div>
    <div class="settings">
      <button data-set="sound" aria-pressed="${settings.sound}">Música: ${settings.sound ? 'sí' : 'no'}</button>
      <button data-set="read" aria-pressed="${settings.read}">Leer las preguntas solas: ${settings.read ? 'sí' : 'no'}</button>
      <button data-set="smaller" aria-label="Letra más pequeña">A−</button>
      <button data-set="bigger" aria-label="Letra más grande">A+</button>
      <button data-set="slower">Voz más lenta</button>
      <button data-set="faster">Voz más rápida</button>
      <button data-test>Probar sonido y voz</button>
      <button data-adult>Panel del adulto</button>
    </div>
    <p class="note" id="voice-status" aria-live="polite"></p>
    <p class="note">¿No se oye la voz? Quita el modo silencio (interruptor lateral del iPhone o iPad) y sube el volumen.</p>
    <p class="note">Rondas cortas, sin reloj y sin perder vidas. Todo se guarda solo en este dispositivo. Versión ${APP_VERSION}.${hasTTS ? '' : ' Este navegador no puede leer en voz alta.'}</p>`;
}

function adultPanel() {
  leave();
  homeBtn.hidden = false;
  const list = failureList();
  app.innerHTML = `<h2>Panel del adulto</h2>
    <div class="card">
      <p>Ejercicios que han fallado, y cuántas veces. Sirve para comentarlo con la tutora.</p>
      ${list.length
        ? `<table class="fails"><thead><tr><th>Ejercicio</th><th>Veces</th></tr></thead><tbody>${list.map((f) => `<tr><td>${f.label}</td><td>${f.count}</td></tr>`).join('')}</tbody></table>`
        : '<p><b>Todavía no hay fallos registrados.</b></p>'}
      <div class="row"><button data-clear ${list.length ? '' : 'disabled'}>Borrar el registro</button></div>
    </div>`;
}

function startCirculo(k, opts) {
  leave();
  homeBtn.hidden = false;
  active = runCirculo(k, { app, settings, restart: () => startCirculo(k) }, opts);
}

app.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  audio.unlock(); // iOS: el sonido solo empieza tras un toque
  unlockVoice(); // y la voz también
  const d = b.dataset;
  if (d.start) return startCirculo(+d.start);
  if (d.bridge) return startCirculo(+d.bridge, { bridgeOnly: true });
  if (d.adult !== undefined) return adultPanel();
  if (d.test !== undefined) {
    audio.melody([0, 2, 4, 5], 0.3);
    say('Hola, ¿me oyes?');
    // Tras un instante, dice qué ve el dispositivo (voces instaladas, errores).
    setTimeout(() => {
      const el = document.getElementById('voice-status');
      if (el) el.textContent = voiceStatus();
    }, 3200);
    return;
  }
  if (d.clear !== undefined) {
    if (confirm('¿Borrar el registro de fallos y el repaso pendiente?')) { clearFailures(); adultPanel(); }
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
      say(`Voz ${RATE_NAMES[settings.voice]}. Así suena ahora.`);
      const el = document.getElementById('voice-status');
      if (el) el.textContent = `Velocidad de la voz: ${RATE_NAMES[settings.voice]}.`;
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
