// Voz del sistema (Web Speech API). Castellano es-ES. Sin servicios externos.
let voices = [];
let lastError = '';
let defaultRate = 0.7;
export const setRate = (r) => { defaultRate = r; };
let current = null; // Chrome descarta la frase (y se queda mudo) si no hay una referencia viva
const trace = { voice: '', local: null, started: false, ended: false };
export const hasTTS = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

const load = () => { try { voices = speechSynthesis.getVoices(); } catch { /* nada */ } };
if (hasTTS) {
  load();
  try { speechSynthesis.addEventListener('voiceschanged', load); } catch { /* nada */ }
}

const norm = (l) => l.toLowerCase().replace('_', '-');

// Preferimos voces del propio dispositivo: las de red pueden fallar en silencio.
function findVoice(lang) {
  const mine = voices.filter((x) => norm(x.lang).startsWith(lang));
  const exact = mine.filter((x) => norm(x.lang) === `${lang}-es`);
  const pool = exact.length ? exact : mine;
  return pool.find((x) => x.localService) || pool[0];
}

/** Para el botón de prueba: qué ve este dispositivo y qué pasó con la última frase. */
export function voiceStatus(lang = 'es') {
  if (!hasTTS) return 'Este navegador no puede leer en voz alta.';
  load();
  const n = voices.filter((v) => norm(v.lang).startsWith(lang)).length;
  if (!voices.length) return 'El dispositivo aún no ha cargado ninguna voz. Espera unos segundos y vuelve a probar.';
  if (!n) return 'No hay ninguna voz en español instalada. Ve a Ajustes, Accesibilidad, Contenido leído, Voces, Español, y descarga una.';
  const sn = (b) => (b ? 'sí' : 'no');
  return `Voces en español: ${n}. Última prueba → voz: ${trace.voice || 'ninguna elegida'}`
    + `${trace.local === null ? '' : trace.local ? ' (local)' : ' (en red)'}; empezó: ${sn(trace.started)}; terminó: ${sn(trace.ended)}`
    + `${lastError ? `; error: ${lastError}` : ''}.`;
}

function speak(text, lang, rate, useVoice = true) {
  try {
    load();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = `${lang}-ES`;
    const v = useVoice ? findVoice(lang) : null;
    if (v) u.voice = v;
    u.rate = rate;
    trace.voice = v ? v.name : '';
    trace.local = v ? v.localService : null;
    trace.started = false;
    trace.ended = false;
    lastError = '';
    u.onstart = () => { if (current === u) trace.started = true; };
    u.onend = () => { if (current !== u) return; trace.ended = true; };
    u.onerror = (e) => { if (current !== u) return; lastError = e.error || 'desconocido'; };
    current = u;
    speechSynthesis.resume(); // a veces se queda en pausa
    speechSynthesis.speak(u);
    // Si en un momento no ha empezado, se reintenta una vez dejando que el sistema elija la voz.
    if (useVoice) {
      setTimeout(() => {
        if (current === u && !trace.started && !lastError) {
          try { speechSynthesis.cancel(); } catch { /* nada */ }
          setTimeout(() => speak(text, lang, rate, false), 120);
        }
      }, 1800);
    }
  } catch (e) {
    lastError = String(e && e.message ? e.message : e);
  }
}

export function say(text, lang = 'es', rate = defaultRate) {
  if (!hasTTS || !text) return;
  try {
    // En Safari, speak() justo después de cancel() se pierde: hay que dejar un respiro.
    if (speechSynthesis.speaking || speechSynthesis.pending) {
      speechSynthesis.cancel();
      setTimeout(() => speak(text, lang, rate), 120);
    } else {
      speak(text, lang, rate);
    }
  } catch (e) {
    lastError = String(e && e.message ? e.message : e);
  }
}

let unlocked = false;
/**
 * Safari solo deja usar la voz si la primera frase sale justo en un toque del usuario.
 * Se "desbloquea" con una frase muda en el primer toque; después la lectura automática funciona.
 */
export function unlockVoice() {
  if (!hasTTS || unlocked) return;
  unlocked = true;
  try {
    const u = new SpeechSynthesisUtterance('.');
    u.volume = 0;
    speechSynthesis.speak(u);
  } catch { /* nada */ }
}

export function stop() {
  current = null;
  if (hasTTS) try { speechSynthesis.cancel(); } catch { /* nada */ }
}

/** Texto plano de un fragmento HTML, para poder leerlo en voz alta. */
export const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
