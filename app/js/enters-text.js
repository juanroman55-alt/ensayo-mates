// Textos del tema «Els nombres enters» (grupo PLUS / MINUS), en catalán y en castellano.
// Separados de i18n.js para que el tema pueda crecer sin hacer enorme ese archivo; las claves del catálogo
// (nombre del tema y del juego) siguen en i18n.js. Un test comprueba que los dos idiomas tienen las mismas claves.
// Nada de ballet en este tema (decisión del abuelo, 14 dic. 2026): es moda y escenario K-pop.
import { getLang } from './i18n.js';
import { fmt, fmtPar, MINUS_SIGN } from './enters-logic.js';

const WORDS = {
  ca: ['zero', 'un', 'dos', 'tres', 'quatre', 'cinc', 'sis', 'set', 'vuit', 'nou', 'deu', 'onze', 'dotze'],
  es: ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'],
};
const word = (l, n) => WORDS[l][Math.abs(n)] ?? String(Math.abs(n));
/** «més tres», «menys tres», «zero». */
const signed = (l, n) => (n === 0 ? word(l, 0) : `${n > 0 ? (l === 'ca' ? 'més' : 'más') : (l === 'ca' ? 'menys' : 'menos')} ${word(l, n)}`);
const team = (t) => (t === 'plus' ? 'PLUS' : 'MINUS');
const exprPlain = (it) => `${fmt(it.a)} ${it.op === '+' ? '+' : MINUS_SIGN} ${fmtPar(it.b)}`;
const left = (it) => Math.abs(it.result);
const leftTeam = (it) => (it.result > 0 ? 'PLUS' : 'MINUS');

export const DICT = {
  /* =================== CATALÀ =================== */
  ca: {
    kicker: 'Matemàtiques · Nombres enters',
    gameName: 'Parelles zero',
    intro: 'Una PLUS i una MINUS juntes fan 0. Amb aquestes <b>parelles zero</b> sumaràs i restaràs nombres enters.',
    itemsN: (n) => `${n} exercicis`,
    encore: 'Encore',
    encoreTitle: 'Encore: el que costa, una altra vegada',
    reviewIntro: (n) => `${n === 1 ? 'Hi ha 1 exercici' : `Hi ha ${n} exercicis`} que et van costar. Tornen a sortir fins que et surtin a la primera.`,
    toEncore: (n) => `Encore (${n})`,
    tempo: 'Tempo',
    tempoAria: 'Tempo de la música',
    tempoNames: ['Lent', 'Mitjà', 'Ràpid'],
    musicAria: (lv) => `Música: ${['apagada', 'suau', 'normal'][lv]}. Toca per canviar-la.`,
    groupAria: "El grup PLUS / MINUS a l'escenari: les MINUS a l'esquerra, la ZERA al centre, al 0, i les PLUS a la dreta.",
    zeraAria: 'La ZERA, al centre de l\'escenari',
    welcomeTitle: 'Benvinguda, ZERA',
    welcomeText: "Ets la nova integrant de PLUS / MINUS i la <b>líder de coreografia</b>. El teu lloc és el <b>0</b>, al centre: a la teva dreta, les PLUS (+); a l'esquerra, les MINUS (−).",
    stickAsk: 'Tria el color del lightstick de les EQUALS, el teu fandom.',
    stickNames: ['Rosa', 'Daurat', 'Blau cel', 'Verd menta'],
    welcomeGo: 'Som-hi',
    hintFirst: 'Pista',
    hintMore: 'Una altra pista',
    hintNames: ['Recorda', 'Pas a pas', 'Mira-ho'],
    // Aprèn 1: un pas i un pas
    s1Title: 'Una PLUS i una MINUS',
    s1Plus: 'Una <b>PLUS</b> val <b>+1</b>: un pas a la dreta.',
    s1Minus: 'Una <b>MINUS</b> val <b>−1</b>: un pas a l\'esquerra.',
    s1Play: '▶ Mira-ho',
    s1Again: '▶ Una altra vegada',
    s1Back: 'Un pas a la dreta i un a l\'esquerra: la ZERA torna al <b>0</b>.',
    s1Instr: 'Ara tu: ajunta la MINUS amb la PLUS.',
    s1InstrSpeech: 'Ara tu: arrossega la MINUS fins a la PLUS, o toca una i després l\'altra.',
    s1Done: '+1 i −1 fan <b>0</b>: és una <b>parella zero</b>. No val res, per això pot sortir de l\'escenari.',
    // Aprèn 2: números i fitxes
    s2Title: 'Números i fitxes',
    s2Plus: '<b>+5</b> vol dir <b>5 PLUS</b>.',
    s2Minus: '<b>(−3)</b> vol dir <b>3 MINUS</b>.',
    s2Note: 'El número diu quantes fitxes hi ha. El signe diu de quin equip són.',
    // la regla
    ruleTitle: 'La regla per sumar',
    rule1: 'Fes parelles zero i treu-les.',
    rule2: 'Compta les fitxes que queden.',
    rule3: 'Si són PLUS, el resultat és <b>+</b>. Si són MINUS, és <b>−</b>. Si no en queda cap, és <b>0</b>.',
    // suma
    sumTitle: 'Fes parelles zero',
    sumInstr: 'Ajunta cada MINUS amb una PLUS.',
    sumInstrSpeech: 'Ajunta cada MINUS amb una PLUS: arrossega-la, o toca una i després l\'altra.',
    noPairs: 'Totes són del mateix equip: no hi ha parelles.',
    teamAsk: 'Quines fitxes queden?',
    teamNone: 'Cap',
    countAsk: (t) => `Quantes ${team(t)} queden?`,
    hSum1: 'Una PLUS i una MINUS fan 0. Treu totes les parelles.',
    hSum2: 'Ajunta aquestes dues que brillen.',
    hSum3: 'Mira: la primera parella ja surt. Fes tu les altres.',
    hTeam1: 'Fixa\'t en el signe que porten: + o −.',
    hTeam2: 'Les fitxes que queden brillen. Quin signe tenen?',
    hTeam3: 'Les fitxes amb <b>+</b> són PLUS. Les fitxes amb <b>−</b> són MINUS.',
    hCount1: "Compta-les d'una en una.",
    hCount2: 'Les que queden brillen. Compta-les.',
    hCount3: "Toca cada fitxa: s'hi escriu el número. L'última et diu quantes n'hi ha.",
    wrongTeam: 'Aquest no és l\'equip de les fitxes que queden.',
    wrongCount: 'Torna a comptar-les.',
    // resta
    subTitle: 'Treu les fitxes',
    subInstr: (n, t) => `Restar és <b>treure</b>. Treu ${n} ${team(t)}.`,
    takeAsk: (t) => `Toca les ${team(t)} per treure-les.`,
    missing: (t) => `No hi ha prou ${team(t)}. Fes entrar una parella zero: porta una ${team(t)} i val 0.`,
    enterBtn: 'Fes entrar una parella zero',
    hSub1: (n, t) => `Restar ${t === 'plus' ? `(+${n})` : `(${MINUS_SIGN}${n})`} és treure ${n} ${team(t)}. Si en falten, entren parelles zero.`,
    hSub2: 'Toca el que brilla.',
    hSub3: 'Mira: aquesta la faig jo. Continua tu.',
    bridge: "Restar és sumar l'oposat.",
    bridgePairs: (n, t) => `Mira les ${team(t === 'plus' ? 'minus' : 'plus')} que brillen: van entrar amb les parelles zero i s'han quedat. Treure ${n} ${team(t)} és el mateix que posar ${n} ${team(t === 'plus' ? 'minus' : 'plus')}.`,
    bridgeSpeech: (it) => `Restar ${signed('ca', it.b)} és sumar ${signed('ca', -it.b)}.`,
    okText: (it) => (it.result ? `Queden ${left(it)} ${leftTeam(it)}: <b>${exprPlain(it)} = ${fmt(it.result)}</b>` : `No en queda cap: <b>${exprPlain(it)} = 0</b>`),
    toLine: 'Comprova-ho a la recta ▸',
    lineRule: "Cada PLUS és un pas a la dreta. Cada MINUS, un pas a l'esquerra.",
    lineAria: (a, r) => `La recta: la ZERA surt del ${a} i arriba al ${r}.`,
    lineStart: (a, n, dir) => `La ZERA surt del ${a} i fa ${n} ${n === 1 ? 'pas' : 'passos'} cap a ${dir > 0 ? 'la dreta' : "l'esquerra"}…`,
    lineEnd: (a, n, dir, r) => `Del ${a}, ${n} ${n === 1 ? 'pas' : 'passos'} cap a ${dir > 0 ? 'la dreta' : "l'esquerra"}: arriba al <b>${r}</b>. Coincideix amb les fitxes!`,
    contexts: [
      { fits: (it) => it.op === '+' && it.a > 0 && it.b < 0 && it.a > -it.b, text: (it) => `A l'assaig obert entren ${it.a} fans (PLUS) i en ${-it.b === 1 ? 'surt 1' : `surten ${-it.b}`} (MINUS).` },
      { fits: (it) => it.op === '+' && it.a < 0 && it.b > 0, text: (it) => `La plataforma de l'escenari és al soterrani ${fmt(it.a)} i puja ${it.b} ${it.b === 1 ? 'pis' : 'pisos'}.` },
      { fits: (it) => it.op !== '+' && it.a > 0 && it.b > 0 && it.a > it.b, text: (it) => `Hi ha ${it.a} llums enceses a l'escenari i se n'apaguen ${it.b}.` },
    ],
    toPractice3: 'Ara, 3 exercicis ▸',
    toSong: 'A la cançó! ▸',
    finalKicker: 'Zero Point · 1st Mini Album',
    finalTitle: 'Parelles zero · la cançó',
    finalText: 'Sonen les capes que has guanyat i, al final, totes juntes. Les EQUALS encenen els lightsticks!',
    layersAria: (n) => `${n} de 6 capes de la cançó`,
    layerNames: ['Pad', 'Bombo', 'Hi-hat', 'Baix', 'Palmes', 'Killing part'],
    again: 'Una altra vegada',
    pauseText: "Has acabat l'assaig de Parelles zero.",
  },

  /* =================== CASTELLANO =================== */
  es: {
    kicker: 'Matemáticas · Números enteros',
    gameName: 'Parejas cero',
    intro: 'Una PLUS y una MINUS juntas hacen 0. Con estas <b>parejas cero</b> sumarás y restarás números enteros.',
    itemsN: (n) => `${n} ejercicios`,
    encore: 'Encore',
    encoreTitle: 'Encore: lo que cuesta, otra vez',
    reviewIntro: (n) => `${n === 1 ? 'Hay 1 ejercicio' : `Hay ${n} ejercicios`} que te costaron. Vuelven a salir hasta que te salgan a la primera.`,
    toEncore: (n) => `Encore (${n})`,
    tempo: 'Tempo',
    tempoAria: 'Tempo de la música',
    tempoNames: ['Lento', 'Medio', 'Rápido'],
    musicAria: (lv) => `Música: ${['apagada', 'suave', 'normal'][lv]}. Toca para cambiarla.`,
    groupAria: 'El grupo PLUS / MINUS en el escenario: las MINUS a la izquierda, ZERA en el centro, en el 0, y las PLUS a la derecha.',
    zeraAria: 'ZERA, en el centro del escenario',
    welcomeTitle: 'Bienvenida, ZERA',
    welcomeText: 'Eres la nueva integrante de PLUS / MINUS y la <b>líder de coreografía</b>. Tu sitio es el <b>0</b>, en el centro: a tu derecha, las PLUS (+); a la izquierda, las MINUS (−).',
    stickAsk: 'Elige el color del lightstick de las EQUALS, tu fandom.',
    stickNames: ['Rosa', 'Dorado', 'Azul cielo', 'Verde menta'],
    welcomeGo: 'Vamos',
    hintFirst: 'Pista',
    hintMore: 'Otra pista',
    hintNames: ['Recuerda', 'Paso a paso', 'Míralo'],
    s1Title: 'Una PLUS y una MINUS',
    s1Plus: 'Una <b>PLUS</b> vale <b>+1</b>: un paso a la derecha.',
    s1Minus: 'Una <b>MINUS</b> vale <b>−1</b>: un paso a la izquierda.',
    s1Play: '▶ Míralo',
    s1Again: '▶ Otra vez',
    s1Back: 'Un paso a la derecha y uno a la izquierda: ZERA vuelve al <b>0</b>.',
    s1Instr: 'Ahora tú: junta la MINUS con la PLUS.',
    s1InstrSpeech: 'Ahora tú: arrastra la MINUS hasta la PLUS, o toca una y después la otra.',
    s1Done: '+1 y −1 hacen <b>0</b>: es una <b>pareja cero</b>. No vale nada, por eso puede salir del escenario.',
    s2Title: 'Números y fichas',
    s2Plus: '<b>+5</b> quiere decir <b>5 PLUS</b>.',
    s2Minus: '<b>(−3)</b> quiere decir <b>3 MINUS</b>.',
    s2Note: 'El número dice cuántas fichas hay. El signo dice de qué equipo son.',
    ruleTitle: 'La regla para sumar',
    rule1: 'Haz parejas cero y quítalas.',
    rule2: 'Cuenta las fichas que quedan.',
    rule3: 'Si son PLUS, el resultado es <b>+</b>. Si son MINUS, es <b>−</b>. Si no queda ninguna, es <b>0</b>.',
    sumTitle: 'Haz parejas cero',
    sumInstr: 'Junta cada MINUS con una PLUS.',
    sumInstrSpeech: 'Junta cada MINUS con una PLUS: arrástrala, o toca una y después la otra.',
    noPairs: 'Todas son del mismo equipo: no hay parejas.',
    teamAsk: '¿Qué fichas quedan?',
    teamNone: 'Ninguna',
    countAsk: (t) => `¿Cuántas ${team(t)} quedan?`,
    hSum1: 'Una PLUS y una MINUS hacen 0. Quita todas las parejas.',
    hSum2: 'Junta estas dos que brillan.',
    hSum3: 'Mira: la primera pareja ya sale. Haz tú las demás.',
    hTeam1: 'Fíjate en el signo que llevan: + o −.',
    hTeam2: 'Las fichas que quedan brillan. ¿Qué signo tienen?',
    hTeam3: 'Las fichas con <b>+</b> son PLUS. Las fichas con <b>−</b> son MINUS.',
    hCount1: 'Cuéntalas de una en una.',
    hCount2: 'Las que quedan brillan. Cuéntalas.',
    hCount3: 'Toca cada ficha: se escribe el número. La última te dice cuántas hay.',
    wrongTeam: 'Ese no es el equipo de las fichas que quedan.',
    wrongCount: 'Vuelve a contarlas.',
    subTitle: 'Quita las fichas',
    subInstr: (n, t) => `Restar es <b>quitar</b>. Quita ${n} ${team(t)}.`,
    takeAsk: (t) => `Toca las ${team(t)} para quitarlas.`,
    missing: (t) => `No hay suficientes ${team(t)}. Haz entrar una pareja cero: trae una ${team(t)} y vale 0.`,
    enterBtn: 'Haz entrar una pareja cero',
    hSub1: (n, t) => `Restar ${t === 'plus' ? `(+${n})` : `(${MINUS_SIGN}${n})`} es quitar ${n} ${team(t)}. Si faltan, entran parejas cero.`,
    hSub2: 'Toca lo que brilla.',
    hSub3: 'Mira: esta la hago yo. Sigue tú.',
    bridge: 'Restar es sumar el opuesto.',
    bridgePairs: (n, t) => `Mira las ${team(t === 'plus' ? 'minus' : 'plus')} que brillan: entraron con las parejas cero y se han quedado. Quitar ${n} ${team(t)} es lo mismo que poner ${n} ${team(t === 'plus' ? 'minus' : 'plus')}.`,
    bridgeSpeech: (it) => `Restar ${signed('es', it.b)} es sumar ${signed('es', -it.b)}.`,
    okText: (it) => (it.result ? `Quedan ${left(it)} ${leftTeam(it)}: <b>${exprPlain(it)} = ${fmt(it.result)}</b>` : `No queda ninguna: <b>${exprPlain(it)} = 0</b>`),
    toLine: 'Compruébalo en la recta ▸',
    lineRule: 'Cada PLUS es un paso a la derecha. Cada MINUS, un paso a la izquierda.',
    lineAria: (a, r) => `La recta: ZERA sale del ${a} y llega al ${r}.`,
    lineStart: (a, n, dir) => `ZERA sale del ${a} y da ${n} ${n === 1 ? 'paso' : 'pasos'} hacia la ${dir > 0 ? 'derecha' : 'izquierda'}…`,
    lineEnd: (a, n, dir, r) => `Del ${a}, ${n} ${n === 1 ? 'paso' : 'pasos'} hacia la ${dir > 0 ? 'derecha' : 'izquierda'}: llega al <b>${r}</b>. ¡Coincide con las fichas!`,
    contexts: [
      { fits: (it) => it.op === '+' && it.a > 0 && it.b < 0 && it.a > -it.b, text: (it) => `Al ensayo abierto entran ${it.a} fans (PLUS) y ${-it.b === 1 ? 'sale 1' : `salen ${-it.b}`} (MINUS).` },
      { fits: (it) => it.op === '+' && it.a < 0 && it.b > 0, text: (it) => `La plataforma del escenario está en el sótano ${fmt(it.a)} y sube ${it.b} ${it.b === 1 ? 'piso' : 'pisos'}.` },
      { fits: (it) => it.op !== '+' && it.a > 0 && it.b > 0 && it.a > it.b, text: (it) => `Hay ${it.a} luces encendidas en el escenario y se apagan ${it.b}.` },
    ],
    toPractice3: 'Ahora, 3 ejercicios ▸',
    toSong: '¡A la canción! ▸',
    finalKicker: 'Zero Point · 1st Mini Album',
    finalTitle: 'Parejas cero · la canción',
    finalText: 'Suenan las capas que has ganado y, al final, todas juntas. ¡Las EQUALS encienden los lightsticks!',
    layersAria: (n) => `${n} de 6 capas de la canción`,
    layerNames: ['Pad', 'Bombo', 'Hi-hat', 'Bajo', 'Palmas', 'Killing part'],
    again: 'Otra vez',
    pauseText: 'Has terminado el ensayo de Parejas cero.',
  },
};

/** Texto del tema en el idioma actual. */
export function tx(key, ...args) {
  const l = getLang() === 'es' ? 'es' : 'ca';
  const v = DICT[l][key] ?? DICT.ca[key];
  return typeof v === 'function' ? v(...args) : v;
}

/** Cómo se lee una operación: «més cinc, sumar, menys tres» (el signo de la operación se dice como verbo). */
export function exprSpeech(it) {
  const l = getLang() === 'es' ? 'es' : 'ca';
  return `${signed(l, it.a)}, ${it.op === '+' ? 'sumar' : 'restar'}, ${signed(l, it.b)}`;
}
