// Voz del sistema (Web Speech API). Castellano es-ES. Sin servicios externos.
let voices = [];
let lastError = '';
export const hasTTS = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

const load = () => { try { voices = speechSynthesis.getVoices(); } catch { /* nada */ } };
if (hasTTS) {
  load();
  try { speechSynthesis.addEventListener('voiceschanged', load); } catch { /* nada */ }
}

const norm = (l) => l.toLowerCase().replace('_', '-');
const findVoice = (lang) => voices.find((x) => norm(x.lang) === `${lang}-es`)
  || voices.find((x) => norm(x.lang).startsWith(lang));

/** Para el botón de prueba: qué ve este dispositivo. */
export function voiceStatus(lang = 'es') {
  if (!hasTTS) return 'Este navegador no puede leer en voz alta.';
  load();
  const n = voices.filter((v) => norm(v.lang).startsWith(lang)).length;
  if (lastError) return `La voz dio un error: ${lastError}.`;
  if (!voices.length) return 'El dispositivo aún no ha cargado ninguna voz. Espera unos segundos y vuelve a probar.';
  if (!n) return 'No hay ninguna voz en español instalada. Ve a Ajustes, Accesibilidad, Contenido leído, Voces, Español, y descarga una.';
  return `Voces en español encontradas: ${n}. Si no la oyes, sube el volumen.`;
}

function speak(text, lang, rate) {
  try {
    load();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = `${lang}-ES`;
    const v = findVoice(lang);
    if (v) u.voice = v;
    u.rate = rate;
    u.onerror = (e) => { lastError = e.error || 'desconocido'; };
    u.onstart = () => { lastError = ''; };
    speechSynthesis.resume(); // iOS a veces la deja en pausa
    speechSynthesis.speak(u);
  } catch (e) {
    lastError = String(e && e.message ? e.message : e);
  }
}

export function say(text, lang = 'es', rate = 0.85) {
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

export function stop() {
  if (hasTTS) try { speechSynthesis.cancel(); } catch { /* nada */ }
}

/** Texto plano de un fragmento HTML, para poder leerlo en voz alta. */
export const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
