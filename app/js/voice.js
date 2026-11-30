// Voz del sistema (Web Speech API). Castellano es-ES. Sin servicios externos.
let voices = [];
let lastError = '';
let defaultRate = 0.7;
let current = null; // Chrome descarta la frase (y se queda mudo) si no hay una referencia viva
let unlockActive = false;
const trace = { voice: '', local: null, started: false, ended: false };
export const hasTTS = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
export const setRate = (r) => { defaultRate = r; };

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

/** Cancela lo que suena dejando claro que lo hemos cortado nosotros (no es un fallo). */
function cancelOurs() {
  if (current) current.ours = true;
  try { speechSynthesis.cancel(); } catch { /* nada */ }
}

// Duración mínima creíble de una frase: si acaba antes, Safari la ha cortado por su cuenta.
const minDuration = (text, rate) => Math.max(600, (text.length * 30) / rate);

function speak(text, lang, rate, { useVoice = true, attempt = 0 } = {}) {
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

    const retry = (opts) => {
      u.ours = true;
      setTimeout(() => { if (current === u) speak(text, lang, rate, { ...opts, attempt: attempt + 1 }); }, 250);
    };
    u.onstart = () => { if (current === u) { trace.started = true; u.t0 = Date.now(); } };
    u.onend = () => {
      if (current !== u || u.ours) return;
      // ¿Acabó demasiado pronto? Safari a veces corta la frase: se repite una vez.
      if (attempt < 1 && u.t0 && Date.now() - u.t0 < minDuration(text, rate)) return retry({ useVoice });
      trace.ended = true;
    };
    u.onerror = (e) => {
      if (current !== u || u.ours) return;
      if (attempt < 1 && (e.error === 'interrupted' || e.error === 'canceled')) return retry({ useVoice });
      lastError = e.error || 'desconocido';
    };
    current = u;
    speechSynthesis.resume(); // a veces se queda en pausa
    speechSynthesis.speak(u);

    // Si en un momento no ha empezado, se reintenta una vez dejando que el sistema elija la voz.
    if (useVoice) {
      setTimeout(() => {
        if (current === u && !trace.started && !lastError && !u.ours) {
          cancelOurs();
          setTimeout(() => speak(text, lang, rate, { useVoice: false, attempt: attempt + 1 }), 150);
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
    const busy = speechSynthesis.speaking || speechSynthesis.pending;
    // La frase muda del desbloqueo no cuenta: cancelarla corta la primera lectura real.
    if (busy && !unlockActive) {
      // En Safari, speak() justo después de cancel() se pierde: hay que dejar un respiro.
      cancelOurs();
      setTimeout(() => speak(text, lang, rate), 150);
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
    const done = () => { unlockActive = false; };
    u.onend = done;
    u.onerror = done;
    unlockActive = true;
    setTimeout(done, 1500);
    speechSynthesis.speak(u);
  } catch { /* nada */ }
}

export function stop() {
  // Sin frase nuestra, no hay nada que cortar (cancelar el desbloqueo estropea la primera lectura).
  if (!current) return;
  cancelOurs();
  current = null;
}

/** Texto plano de un fragmento HTML, para poder leerlo en voz alta. */
export const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
