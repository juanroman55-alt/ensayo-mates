// Voz del sistema (Web Speech API). Castellano es-ES. Sin servicios externos.
let voices = [];
export const hasTTS = 'speechSynthesis' in window;

const load = () => { try { voices = speechSynthesis.getVoices(); } catch { /* nada */ } };
if (hasTTS) {
  load();
  try { speechSynthesis.onvoiceschanged = load; } catch { /* nada */ }
}

export function say(text, lang = 'es', rate = 0.85) {
  if (!hasTTS || !text) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = `${lang}-ES`;
    const v = voices.find((x) => x.lang.toLowerCase().replace('_', '-') === `${lang}-es`)
      || voices.find((x) => x.lang.toLowerCase().startsWith(lang));
    if (v) u.voice = v;
    u.rate = rate;
    speechSynthesis.speak(u);
  } catch { /* nada */ }
}

export function stop() {
  if (hasTTS) try { speechSynthesis.cancel(); } catch { /* nada */ }
}

/** Texto plano de un fragmento HTML, para poder leerlo en voz alta. */
export const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
