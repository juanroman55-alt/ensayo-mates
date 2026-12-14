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
    welcomeTitle: 'Benvinguda, ZERA',
    welcomeText: "Ets la nova integrant de PLUS / MINUS i la <b>líder de coreografia</b>. El teu lloc és el <b>0</b>, al centre: a la teva dreta, les PLUS (+); a l'esquerra, les MINUS (−).",
    stickAsk: 'Tria el color del lightstick de les EQUALS, el teu fandom.',
    stickNames: ['Rosa', 'Daurat', 'Blau cel', 'Verd menta'],
    welcomeGo: 'Som-hi',
    hintNames: ['Recorda', 'Pas a pas', 'Mira-ho'],
    keypadAria: 'Teclat de la resposta',
    delAria: 'Esborrar',
    check: 'Comprova',
    needSign: 'Falta el signe: queden PLUS (+) o MINUS (−)?',
    needDigits: 'Primer escriu el resultat amb el teclat: el signe i el número.',
    sameNumber: 'El número és bo, però el signe no. Mira de quin equip són les fitxes que queden: PLUS és +, MINUS és −.',
    pairsLeft: 'Encara queden parelles zero per fer.',
    // suma
    sumTitle: 'Fes parelles zero',
    sumInstr: 'Arrossega cada MINUS fins a una PLUS (o toca una i després l\'altra).',
    noPairs: 'Aquí no hi ha parelles: totes les fitxes són del mateix equip.',
    pairsDone: 'Ja no queden parelles. Quantes fitxes queden, i de quin equip?',
    answerAsk: 'Quantes fitxes queden, i de quin equip? Escriu el resultat amb el seu signe.',
    answerAskZero: 'No queda cap fitxa. Quant val?',
    hSum1: 'Una PLUS i una MINUS juntes valen 0. Treu totes les parelles: el que queda és el resultat.',
    hSum2Pair: "Comença per aquestes dues que brillen: ajunta-les.",
    hSum3Pair: 'Mira com surten totes les parelles. Després compta les que queden.',
    hCount2: "Compta les fitxes que queden. El seu equip et dona el signe: PLUS és +, MINUS és −.",
    hCount3: 'Les fitxes que queden estan numerades. Quin és l\'últim número? I de quin equip són?',
    // resta
    subTitle: "Treu les fitxes",
    subInstr: (n, t) => `Restar vol dir treure. Has de treure ${n} ${team(t)}.`,
    mLook: 'Mira',
    mEnter: 'Entren',
    mTake: 'Treu',
    lookAsk: (n, t) => `Has de treure ${n} ${team(t)}. N'hi ha prou a l'escenari?`,
    enoughYes: "Sí, n'hi ha prou",
    enoughNo: "No, no n'hi ha prou",
    enterAsk: (c, n, t) => `Ara hi ha ${c} ${team(t)} i n'has de treure ${n}. Fes entrar parelles zero: valen 0 i no canvien res.`,
    enterBtn: 'Fes entrar una parella zero',
    enterDone: (n, t) => `Ja n'hi ha prou. Ara treu ${n} ${team(t)}.`,
    takeAsk: (n, t) => (n === 1 ? `Toca 1 ${team(t)} per treure-la.` : `Toca ${n} ${team(t)} per treure-les.`),
    takeDone: 'Fet! Quantes fitxes queden, i de quin equip?',
    hSub1: (n, t) => `Restar ${t === 'plus' ? `(+${n})` : `(${MINUS_SIGN}${n})`} vol dir treure ${n} ${team(t)}. Si no n'hi ha prou, primer entren parelles zero.`,
    hLook2: (t) => `Compta les ${team(t)} que brillen.`,
    hLook3: (h, t) => (h ? `N'hi ha ${h} de ${team(t)}: compara-ho amb les que has de treure.` : `No hi ha cap ${team(t)} a l'escenari.`),
    hEnter2: (n, t) => `Toca el botó fins que hi hagi ${n} ${team(t)}.`,
    hEnter3: 'Mira com entren les parelles que falten.',
    hTake2: (t) => `Toca les ${team(t)} que brillen.`,
    hTake3: 'Mira com surten les que calia treure.',
    bridge: "Restar és sumar l'oposat.",
    bridgeSpeech: (it) => `Restar ${signed('ca', it.b)} és sumar ${signed('ca', -it.b)}.`,
    okText: (it, learning) => {
      const end = `${exprPlain(it)} = ${fmt(it.result)}.`;
      const rest = it.result ? `en queden ${left(it)} ${leftTeam(it)}` : 'no en queda cap';
      if (it.op === '+') return `Les parelles zero han sortit i ${rest}: <b>${end}</b>${learning ? ' Les parelles zero no compten: valen 0.' : ''}`;
      return `Has tret ${Math.abs(it.b)} ${team(it.b > 0 ? 'plus' : 'minus')} i ${rest}: <b>${end}</b>`;
    },
    toLine: 'Comprova-ho a la recta ▸',
    lineAria: (a, r) => `La recta: la ZERA surt del ${a} i arriba al ${r}.`,
    lineStart: (a, n, dir) => `La ZERA surt del ${a} i fa ${n} ${n === 1 ? 'pas' : 'passos'} cap a ${dir > 0 ? 'la dreta (+)' : "l'esquerra (−)"}…`,
    lineEnd: (a, n, dir, r) => `Del ${a}, ${n} ${n === 1 ? 'pas' : 'passos'} cap a ${dir > 0 ? 'la dreta' : "l'esquerra"}: arriba al <b>${r}</b>. Coincideix amb les fitxes!`,
    // Aprèn
    l1Title: 'Una parella zero',
    l1Cards: 'Una PLUS val més u. Una MINUS val menys u.',
    l1Instr: 'Arrossega la MINUS fins a la PLUS (o toca una i després l\'altra).',
    l1Done1: 'Una PLUS i una MINUS juntes valen <b>0</b>: és una <b>parella zero</b>. Surten de l\'escenari i no canvien res.',
    l1More: 'Ara, tres i tres',
    l1Instr2: 'Fes totes les parelles zero.',
    l1Done2: 'No en queda cap: tres PLUS i tres MINUS fan <b>0</b>.',
    ruleTitle: 'La regla, ara que ja ho has fet',
    rule1: 'Per sumar: fes <b>parelles zero</b> i treu-les.',
    rule2: 'Les fitxes que <b>queden</b> són el resultat: el seu <b>equip</b> dona el signe i les que hi ha, el número.',
    contexts: [
      { fits: (it) => it.op === '+' && it.a > 0 && it.b < 0 && it.a > -it.b, text: (it) => `A l'assaig obert entren ${it.a} fans i després en surten ${-it.b}.` },
      { fits: (it) => it.op === '+' && it.a < 0 && it.b > 0, text: (it) => `La plataforma de l'escenari és al soterrani ${fmt(it.a)} i puja ${it.b} ${it.b === 1 ? 'pis' : 'pisos'}.` },
      { fits: (it) => it.op !== '+' && it.a > it.b, text: (it) => `Concert a l'aire lliure: a la tarda fa ${fmt(it.a)} graus i a la nit, ${fmt(it.b)}. Quants graus de diferència hi ha?` },
    ],
    // final
    toSong: 'A la cançó! ▸',
    finalKicker: 'Zero Point · 1st Mini Album',
    finalTitle: 'Parelles zero · la cançó',
    finalText: 'Sonen juntes les capes que has guanyat. Les EQUALS encenen els lightsticks i la ZERA, al centre!',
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
    welcomeTitle: 'Bienvenida, ZERA',
    welcomeText: 'Eres la nueva integrante de PLUS / MINUS y la <b>líder de coreografía</b>. Tu sitio es el <b>0</b>, en el centro: a tu derecha, las PLUS (+); a la izquierda, las MINUS (−).',
    stickAsk: 'Elige el color del lightstick de las EQUALS, tu fandom.',
    stickNames: ['Rosa', 'Dorado', 'Azul cielo', 'Verde menta'],
    welcomeGo: 'Vamos',
    hintNames: ['Recuerda', 'Paso a paso', 'Míralo'],
    keypadAria: 'Teclado de la respuesta',
    delAria: 'Borrar',
    check: 'Comprobar',
    needSign: 'Falta el signo: ¿quedan PLUS (+) o MINUS (−)?',
    needDigits: 'Primero escribe el resultado con el teclado: el signo y el número.',
    sameNumber: 'El número está bien, pero el signo no. Mira de qué equipo son las fichas que quedan: PLUS es +, MINUS es −.',
    pairsLeft: 'Todavía quedan parejas cero por hacer.',
    sumTitle: 'Haz parejas cero',
    sumInstr: 'Arrastra cada MINUS hasta una PLUS (o toca una y después la otra).',
    noPairs: 'Aquí no hay parejas: todas las fichas son del mismo equipo.',
    pairsDone: 'Ya no quedan parejas. ¿Cuántas fichas quedan y de qué equipo?',
    answerAsk: '¿Cuántas fichas quedan y de qué equipo? Escribe el resultado con su signo.',
    answerAskZero: 'No queda ninguna ficha. ¿Cuánto vale?',
    hSum1: 'Una PLUS y una MINUS juntas valen 0. Quita todas las parejas: lo que queda es el resultado.',
    hSum2Pair: 'Empieza por estas dos que brillan: júntalas.',
    hSum3Pair: 'Mira cómo salen todas las parejas. Después cuenta las que quedan.',
    hCount2: 'Cuenta las fichas que quedan. Su equipo te da el signo: PLUS es +, MINUS es −.',
    hCount3: 'Las fichas que quedan están numeradas. ¿Cuál es el último número? ¿Y de qué equipo son?',
    subTitle: 'Quita las fichas',
    subInstr: (n, t) => `Restar quiere decir quitar. Tienes que quitar ${n} ${team(t)}.`,
    mLook: 'Mira',
    mEnter: 'Entran',
    mTake: 'Quita',
    lookAsk: (n, t) => `Tienes que quitar ${n} ${team(t)}. ¿Hay bastantes en el escenario?`,
    enoughYes: 'Sí, hay bastantes',
    enoughNo: 'No, no hay bastantes',
    enterAsk: (c, n, t) => `Ahora hay ${c} ${team(t)} y tienes que quitar ${n}. Haz entrar parejas cero: valen 0 y no cambian nada.`,
    enterBtn: 'Haz entrar una pareja cero',
    enterDone: (n, t) => `Ya hay bastantes. Ahora quita ${n} ${team(t)}.`,
    takeAsk: (n, t) => (n === 1 ? `Toca 1 ${team(t)} para quitarla.` : `Toca ${n} ${team(t)} para quitarlas.`),
    takeDone: '¡Hecho! ¿Cuántas fichas quedan y de qué equipo?',
    hSub1: (n, t) => `Restar ${t === 'plus' ? `(+${n})` : `(${MINUS_SIGN}${n})`} quiere decir quitar ${n} ${team(t)}. Si no hay bastantes, primero entran parejas cero.`,
    hLook2: (t) => `Cuenta las ${team(t)} que brillan.`,
    hLook3: (h, t) => (h ? `Hay ${h} de ${team(t)}: compáralo con las que tienes que quitar.` : `No hay ninguna ${team(t)} en el escenario.`),
    hEnter2: (n, t) => `Toca el botón hasta que haya ${n} ${team(t)}.`,
    hEnter3: 'Mira cómo entran las parejas que faltan.',
    hTake2: (t) => `Toca las ${team(t)} que brillan.`,
    hTake3: 'Mira cómo salen las que había que quitar.',
    bridge: 'Restar es sumar el opuesto.',
    bridgeSpeech: (it) => `Restar ${signed('es', it.b)} es sumar ${signed('es', -it.b)}.`,
    okText: (it, learning) => {
      const end = `${exprPlain(it)} = ${fmt(it.result)}.`;
      const rest = it.result ? `quedan ${left(it)} ${leftTeam(it)}` : 'no queda ninguna';
      if (it.op === '+') return `Las parejas cero han salido y ${rest}: <b>${end}</b>${learning ? ' Las parejas cero no cuentan: valen 0.' : ''}`;
      return `Has quitado ${Math.abs(it.b)} ${team(it.b > 0 ? 'plus' : 'minus')} y ${rest}: <b>${end}</b>`;
    },
    toLine: 'Compruébalo en la recta ▸',
    lineAria: (a, r) => `La recta: ZERA sale del ${a} y llega al ${r}.`,
    lineStart: (a, n, dir) => `ZERA sale del ${a} y da ${n} ${n === 1 ? 'paso' : 'pasos'} hacia la ${dir > 0 ? 'derecha (+)' : 'izquierda (−)'}…`,
    lineEnd: (a, n, dir, r) => `Del ${a}, ${n} ${n === 1 ? 'paso' : 'pasos'} hacia la ${dir > 0 ? 'derecha' : 'izquierda'}: llega al <b>${r}</b>. ¡Coincide con las fichas!`,
    l1Title: 'Una pareja cero',
    l1Cards: 'Una PLUS vale más uno. Una MINUS vale menos uno.',
    l1Instr: 'Arrastra la MINUS hasta la PLUS (o toca una y después la otra).',
    l1Done1: 'Una PLUS y una MINUS juntas valen <b>0</b>: es una <b>pareja cero</b>. Salen del escenario y no cambian nada.',
    l1More: 'Ahora, tres y tres',
    l1Instr2: 'Haz todas las parejas cero.',
    l1Done2: 'No queda ninguna: tres PLUS y tres MINUS hacen <b>0</b>.',
    ruleTitle: 'La regla, ahora que ya lo has hecho',
    rule1: 'Para sumar: haz <b>parejas cero</b> y quítalas.',
    rule2: 'Las fichas que <b>quedan</b> son el resultado: su <b>equipo</b> da el signo y las que hay, el número.',
    contexts: [
      { fits: (it) => it.op === '+' && it.a > 0 && it.b < 0 && it.a > -it.b, text: (it) => `Al ensayo abierto entran ${it.a} fans y después salen ${-it.b}.` },
      { fits: (it) => it.op === '+' && it.a < 0 && it.b > 0, text: (it) => `La plataforma del escenario está en el sótano ${fmt(it.a)} y sube ${it.b} ${it.b === 1 ? 'piso' : 'pisos'}.` },
      { fits: (it) => it.op !== '+' && it.a > it.b, text: (it) => `Concierto al aire libre: por la tarde hace ${fmt(it.a)} grados y por la noche, ${fmt(it.b)}. ¿Cuántos grados de diferencia hay?` },
    ],
    toSong: '¡A la canción! ▸',
    finalKicker: 'Zero Point · 1st Mini Album',
    finalTitle: 'Parejas cero · la canción',
    finalText: 'Suenan juntas las capas que has ganado. ¡Las EQUALS encienden los lightsticks y ZERA, en el centro!',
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
