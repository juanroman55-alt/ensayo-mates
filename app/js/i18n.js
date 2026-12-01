// Textos de la app en catalán (por defecto: toda la educación de la alumna es en catalán) y en castellano.
// Cada clave existe en los dos idiomas (lo comprueba un test). Los valores pueden ser funciones.

const NUM = {
  ca: ['zero', 'un', 'dos', 'tres', 'quatre', 'cinc', 'sis', 'set', 'vuit', 'nou'],
  es: ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'],
};

const yn = (b, y, n) => (b ? y : n);

// Últimas cifras que hacen divisible un número entre 2, 5 y 10.
// Por qué 10 bailarinas nunca dejan sobrantes: se reparten justas en parejas, en 2 grupos de 5 o en 1 grupo de 10.
const WHY = {
  ca: { 2: 'en parelles, sense que en sobri cap', 5: 'en 2 grups de 5, sense que en sobri cap', 10: 'en 1 grup de 10, sense que en sobri cap' },
  es: { 2: 'en parejas, sin que sobre ninguna', 5: 'en 2 grupos de 5, sin que sobre ninguna', 10: 'en 1 grupo de 10, sin que sobre ninguna' },
};
const why = (l, k) => WHY[l][k] || WHY[l][2];

const LAST = {
  ca: { 2: '0, 2, 4, 6 o 8', 5: '0 o 5', 10: '0' },
  es: { 2: '0, 2, 4, 6 u 8', 5: '0 o 5', 10: '0' },
};

const DICT = {
  /* =================== CATALÀ =================== */
  ca: {
    langName: 'Català',
    htmlLang: 'ca',
    appName: 'Assaig',
    subtitle: 'Nom provisional · Mates al teu ritme',
    homeBtn: 'Inici',
    count: (s) => `i-${s <= 9 ? NUM.ca[s] : s}`,
    sumWord: 'més',
    equalsWord: 'igual a',

    // inici
    hMath: 'Matemàtiques · divisibilitat',
    circle3: 'El cercle del 3',
    circle3Desc: 'Balla les xifres i descobreix quan un número es reparteix en grups de 3',
    circle9: 'El cercle del 9',
    circle9Desc: 'El mateix cercle, ara amb 9 posicions: descobreix quan un número es reparteix en grups de 9',
    lastDigit: 'Última xifra: 2, 5 i 10',
    soon: 'Aviat',
    bridgeAgain: 'Torna a veure el pont del 3: grups i cercle',
    bridgeAgain9: 'Torna a veure el pont del 9: grups i cercle',
    hLang: 'Llengua · accents',
    compas: 'El compàs',
    compasDesc: 'Escolta les síl·labes com els pulsos d\'un compàs i troba el cop fort',
    cajones: 'Els calaixos del vestuari',
    cajonesDesc: 'Guarda cada paraula al calaix: aguda, plana o esdrúixola',
    tiara: 'La tiara',
    tiaraDesc: "Posa l'accent a la vocal correcta, o deixa la tiara al joier",
    setMusic: (on) => `Música: ${yn(on, 'sí', 'no')}`,
    setRead: (on) => `Llegir les preguntes soles: ${yn(on, 'sí', 'no')}`,
    smaller: 'Lletra més petita',
    bigger: 'Lletra més gran',
    slower: 'Veu més lenta',
    faster: 'Veu més ràpida',
    testBtn: 'Provar so i veu',
    adultBtn: "Tauler de l'adult",
    langBtn: (name) => `Idioma: ${name}`,
    voiceTip: "No s'escolta la veu? Treu el mode silenci (interruptor lateral de l'iPhone o de l'iPad) i apuja el volum.",
    footer: (v) => `Rondes curtes, sense rellotge i sense perdre vides. Tot es guarda només en aquest dispositiu. Versió ${v}.`,
    noTTS: ' Aquest navegador no pot llegir en veu alta.',
    rateNames: ['molt lenta', 'lenta', 'tranquil·la', 'normal', 'ràpida'],
    testSay: 'Hola, em sents?',
    rateSay: (name) => `Veu ${name}. Així sona ara.`,
    rateStatus: (name) => `Velocitat de la veu: ${name}.`,

    // veu (diagnòstic)
    voiceNoTTS: 'Aquest navegador no pot llegir en veu alta.',
    voiceNoneLoaded: "El dispositiu encara no ha carregat cap veu. Espera uns segons i torna-ho a provar.",
    voiceNoLang: "No hi ha cap veu en català instal·lada. Ves a Ajustos, Accessibilitat, Contingut locutat, Veus, Català, i descarrega'n una.",
    voiceReport: (n, voice, where, started, ended, err) =>
      `Veus en català: ${n}. Última prova → veu: ${voice || 'cap triada'}${where}; ha començat: ${yn(started, 'sí', 'no')}; ha acabat: ${yn(ended, 'sí', 'no')}${err ? `; error: ${err}` : ''}.`,
    voiceLocal: ' (local)',
    voiceNet: ' (en xarxa)',

    // tauler de l'adult
    adultTitle: "Tauler de l'adult",
    adultIntro: 'Exercicis que han fallat i quantes vegades. Serveix per comentar-ho amb la tutora.',
    adultNone: 'Encara no hi ha errors registrats.',
    thExercise: 'Exercici',
    thTimes: 'Vegades',
    clearBtn: 'Esborrar el registre',
    clearConfirm: "Vols esborrar el registre d'errors i el repàs pendent?",

    // sessió
    progress: (i, total) => `${i} de ${total}`,
    listen: 'Escoltar',
    backBtn: 'Enrere',
    backAria: 'Tornar a l’exercici anterior',
    next: 'Següent',
    seeResult: 'Veure el resultat',
    yes: 'Sí',
    no: 'No',
    hintBtn: 'Pista',
    stepBtn: 'Fer un pas',
    tableAria: (k) => `Taula del ${k}`,
    tableBtn: (k, open) => (open ? `Amagar la taula del ${k}` : `Veure la taula del ${k}`),

    // pont
    wings: 'Camerino',
    placeAria: 'Col·locar una ballarina',
    bridgeIntro: (n, k) => `Hi ha <b>${n}</b> ballarines. Col·loca-les en files de <b>${k}</b>: toca'n una al camerino per portar-la a l'escenari.`,
    bridgeSpoken: (n, k) => `Hi ha ${n} ballarines. Col·loca-les en files de ${k}.`,
    groupsOk: (rows, k) => `${rows} files de ${k} i no sobra ningú!`,
    groupsLeft: (rows, k, r) => `${rows} files de ${k} i ${yn(r > 1, 'sobren', 'sobra')} <b>${r}</b>: ${yn(r > 1, 'es queden soles', 'es queda sola')} a l'escenari.`,
    toCircleBtn: 'Ara, al cercle',
    toCircleText: (n, k) => `Les mateixes <b>${n}</b> ballarines, ara al cercle del <b>${k}</b>. Fes un pas per cada ballarina i mira on acabes.`,
    bridgeEndZero: 'Ha tornat al <b>0</b>! No sobra ningú: <b>grups complets = tornar al principi</b> del cercle.',
    bridgeEndPos: (pos) => `Ha acabat al <b>${pos}</b>: ${yn(pos > 1, 'sobren', 'sobra')} <b>${pos}</b>. <b>Si sobra algú, no torna al 0</b>.`,

    // exercicis
    instrDiscover: 'Cada xifra són passos. Toca <b>Fer un pas</b> i compta: <b>i-un, i-dos…</b>',
    instrJump: 'Ara cada xifra és <b>un salt</b>. Toca la xifra que està activa.',
    instrAsk: (n, k, apply) => `És <b>${n}</b> divisible per <b>${k}</b>?${apply ? '' : ' Mira on ha acabat la ballarina.'}`,
    numberIs: (n) => ` El número és ${n}.`,
    jumpOf: (d) => `salt de ${d}`,
    hint1Dance: '<strong>Pista 1 · recorda</strong> Si la ballarina acaba al <b>0</b>, ha tornat al principi i no sobra ningú: sí que és divisible.',
    hint2Dance: (pos) => `<strong>Pista 2 · mira</strong> La ballarina ha acabat al <b>${pos}</b>. És el 0?`,
    hint3Dance: (pos) => `<strong>Pista 3 · gairebé</strong> ${pos === 0 ? 'Ha acabat al <b>0</b>: ha tornat al principi.' : `Ha acabat al <b>${pos}</b>, no al 0.`} Ara decideix tu.`,
    hint1Apply: (k) => `<strong>Pista 1 · recorda</strong> Regla del ${k}: <b>suma les xifres</b>. Si el resultat surt a la taula del ${k}, sí que és divisible.`,
    hint2Apply: '<strong>Pista 2 · balla</strong> Balla les xifres una a una al cercle i mira on acaba la ballarina.',
    hint3Apply: (sumLine, table, sum, yes, k) => `<strong>Pista 3 · suma</strong> <div>${sumLine}</div>${table}<div>${sum} ${yn(yes, 'sí', 'no')} surt a la taula del ${k}. Ara decideix tu.</div>`,
    almost: '<strong>Gairebé.</strong> Mira aquesta pista i torna-ho a provar. ',
    good: 'Molt bé!',
    explZero: (n, k) => `Ha tornat al 0: no sobra ningú. <b>${n}</b> sí que és divisible per ${k}.`,
    explPos: (pos, n, k) => `Ha acabat al ${pos}, no al 0: ${yn(pos > 1, 'sobren', 'sobra')} ${pos}. <b>${n}</b> no és divisible per ${k}.`,
    explApply: (sumLine, sum, yes, n, k) => `${sumLine}. ${sum} ${yn(yes, 'sí', 'no')} surt a la taula del ${k}, així que <b>${n}</b> ${yn(yes, 'sí', 'no')} és divisible.`,
    result: (n, yes, k) => `<b>${n}</b> ${yn(yes, 'sí', 'no')} és divisible per <b>${k}</b>.`,

    // truc de la suma
    ruleIntro: (n) => `Un truc. Mira el número <b>${n}</b>. En lloc de ballar cada xifra, <b>suma-les</b>.`,
    ruleSpoken: (n) => `Un truc. Mira el número ${n}. En lloc de ballar cada xifra, suma-les.`,
    sumBtn: 'Sumar les xifres',
    danceSum: (sum) => `Ballar ${sum} passos d'una vegada`,
    ruleDone: (pos) => `<b>El mateix destí!</b> Sumar les xifres et porta al mateix lloc que ballar-les una a una: la ballarina acaba al <b>${pos}</b>.`,
    ruleBox: (k) => `Regla del ${k}: <b>suma les xifres</b>. Si el resultat surt a la taula del ${k}, el número és divisible per ${k}.`,
    ruleSpokenEnd: (k) => `Regla del ${k}: suma les xifres. Si el resultat surt a la taula del ${k}, el número és divisible per ${k}.`,
    understood: 'Ho he entès',

    // última xifra (2, 5 i 10)
    lastDigitDesc: 'Només importa la darrera xifra: descobreix el truc del 2, del 5 i del 10',
    bridgeAgainU: "Torna a veure la introducció de l'última xifra",
    tensAria: (tens) => `${tens} files de 10 ballarines`,
    audIntro: (n, k, tens, u) => `Hi ha <b>${n}</b> ballarines: ${tens} ${yn(tens > 1, 'files', 'fila')} de 10 ja fetes, repartides en grups de ${k}, i <b>${u}</b> de soltes. Fes grups de <b>${k}</b> amb les soltes: toca'n una al camerino.`,
    audEndZero: (k, u) => `No en sobra cap! Mira les files de 10: ja estaven en grups de ${k} i no sobrava ningú. Només les ${u} soltes podien sobrar, per això només mires la <b>darrera xifra</b>.`,
    audEndLeft: (k, u, r) => `${yn(r > 1, 'Sobren', 'Sobra')} <b>${r}</b>! Mira les files de 10: ja estaven en grups de ${k} i no sobrava ningú. Només les ${u} soltes podien sobrar, per això només mires la <b>darrera xifra</b>.`,
    ruleUIntro: (k) => `Només cal mirar la <b>darrera xifra</b>. Toca cada xifra del 0 al 9 i mira si un número que acaba així es pot repartir en grups de <b>${k}</b>.`,
    digitAria: (d) => `Acaba en ${d}`,
    otherNumber: 'Un altre número',
    digitOk: (d, k) => `Acaba en <b>${d}</b>: no en sobra cap. <b>Sí</b> és divisible per ${k}.`,
    digitNo: (d, k, r) => `Acaba en <b>${d}</b>: ${yn(r > 1, 'sobren', 'sobra')} <b>${r}</b>. <b>No</b> és divisible per ${k}.`,
    ruleUBox: (k) => `Regla del ${k}: mira la <b>darrera xifra</b>. Si és <b>${LAST.ca[k] || LAST.ca[2]}</b>, el número és divisible per ${k}.`,
    groupsAria: (full, k, r) => `${full} grups de ${k} i ${r} fora dels grups`,
    hintU1: (d, k) => `<strong>Pista 1 · recorda</strong> Només has de mirar la darrera xifra, la daurada: el <b>${d}</b>.<br>Per què? Perquè 10 ballarines sempre es poden posar ${why('ca', k)}. Per això les altres xifres no importen: només importa el que queda a la dreta.`,
    hintU2: (d, k) => `<strong>Pista 2 · mira</strong> ${d === 0 ? "La darrera xifra és <b>0</b>: no hi ha cap ballarina solta." : `Tens <b>${d}</b> ballarines soltes (la darrera xifra).`}<br>Posa-les en grups de ${k}. Les que queden amb la ratlla discontínua no tenen grup. Quantes són?`,
    hintU3: (d, k, r) => `<strong>Pista 3 · gairebé</strong> ${r === 0 ? 'No en sobra cap.' : `${yn(r > 1, 'En sobren', 'En sobra')} <b>${r}</b>.`}<br>Si no en sobra cap, el número <b>sí</b> és divisible per ${k}. Si en sobra alguna, <b>no</b> ho és.<br>Ara decideix tu.`,
    explU: (n, d, k, r) => (r === 0
      ? `La darrera xifra és ${d}: no en sobra cap. <b>${n}</b> sí que és divisible per ${k}.`
      : `La darrera xifra és ${d}: ${yn(r > 1, 'sobren', 'sobra')} ${r}. <b>${n}</b> no és divisible per ${k}.`),

    // mapa del 1 al 100
    mapa: 'El mapa del 1 al 100',
    mapaDesc: 'Encén un número i descobreix on cauen els seus múltiples',
    mapaTitle: 'El mapa del 1 al 100',
    mapaIntro: 'Toca un o més números de dalt per encendre els seus múltiples. Després toca qualsevol número del mapa. Quins patrons hi veus?',
    mapaLight: 'Encén els múltiples de…',
    mapaDivAria: (k) => `Múltiples del ${k}`,
    mapaMult: (n, k, q) => `${n} = ${k} × ${q}`,
    mapaNot: (n, k) => `${n} no surt a la taula del ${k}.`,
    mapaPickOn: 'Encén un número de dalt per veure si aquest és un múltiple.',
    mapaFindBtn: 'Què hi veus?',
    mapaMany: 'Els números amb diversos colors són múltiples de tots els números encesos. Quins són?',
    mapaClear: 'Apagar-ho tot',
    mapaFact: (k) => ({
      2: "Només s'il·luminen els números que acaben en 0, 2, 4, 6 o 8: surten columnes, una sí i una no.",
      3: 'Fa un zig-zag, sense columnes! Mira el 12 (1 + 2 = 3) i el 21 (2 + 1 = 3): les xifres sumen un número de la taula del 3.',
      5: 'Només dues columnes: les dels números que acaben en 0 o en 5.',
      9: "Fa una diagonal: a cada fila es mou una casella cap a l'esquerra. Mira el 18 (1 + 8 = 9) i el 63 (6 + 3 = 9): les xifres sumen un número de la taula del 9.",
      10: 'Una sola columna: la dels números que acaben en 0.',
    }[k] || ''),

    // la coreografia final
    coreo: 'La coreografia final',
    coreoDesc: 'Quins grups poden ballar un número? Cada encert afegeix un compàs a la música',
    coreoLabel: (n) => `Coreografia: ${n}`,
    coreoAsk: (n) => `Quins grups poden ballar el <b>${n}</b>? Un grup el balla si les ballarines poden fer files d'aquella mida <b>sense que en sobri cap</b>. En pots triar més d'un, o cap.`,
    coreoGroup: (k) => `grup de ${k}`,
    coreoDance: 'Ballar!',
    coreoBar: (count) => (count ? 'Compàs afegit a la música: sona amb les notes dels grups que ballen.' : 'Cap grup pot ballar-lo: el compàs és tranquil, d\'una sola nota.'),
    coreoMelodyBtn: 'Escoltar la coreografia',
    coreoEnd: (first, asked) => `${first} de ${asked} a la primera. Cada encert ha afegit un compàs a la teva coreografia.`,
    coreoHint1: '<strong>Pista 1 · recorda</strong> Per al <b>2, 5 i 10</b> mira la darrera xifra. Per al <b>3 i 9</b> suma les xifres i mira la taula del 3 o del 9.',
    coreoHint2: (d, sumLine) => `<strong>Pista 2 · mira</strong> La darrera xifra és <b>${d}</b>. Les xifres sumen ${sumLine}.`,
    coreoHint3: (k, d, sum) => `<strong>Pista 3 · torna-hi</strong> Revisa el grup del <b>${k}</b>: ${k === 3 || k === 9 ? `les xifres sumen ${sum}. Surt a la taula del ${k}?` : `amb ${d} ballarines soltes en grups de ${k}, en sobra alguna?`}`,
    coreoHint3Ok: '<strong>Pista 3 · gairebé</strong> Torna a mirar els cinc grups un per un. Quan estiguis segura, balla!',
    coreoWhyDigits: (k, d, sum, ok, sumLine) => (ok ? `${sumLine}: surt a la taula del ${k}.` : `${sumLine}: no surt a la taula del ${k}.`),
    coreoWhyLast: (k, d, sum, ok) => (ok ? `Acaba en ${d}: no en sobra cap.` : `Acaba en ${d}: ${yn(d % k > 1, 'sobren', 'sobra')} ${d % k}.`),

    // acentos: comuns
    acLoadFail: "No s'han pogut carregar les paraules. Torna-ho a provar amb connexió.",
    acLabel: (w) => `Accent: ${w}`,
    acSlowBtn: 'Escoltar-la lenta',
    acLearnQ: 'Toca el botó: primer sentiràs la paraula i després el compàs. La síl·laba forta és una nota <b>més alta, més llarga i més forta</b>, i la seva barra creix. Pica de mans més fort quan hi arribis!',
    acLearnBtn: 'Escoltar el cop fort',
    acLearnWhere: ["és l'última síl·laba (aguda)", 'és la penúltima síl·laba (plana)', "és l'antepenúltima síl·laba (esdrúixola)"],
    acLearnSays: (syl, where) => `El cop fort és a <b>${syl}</b>: ${where}.`,
    acLearnAgain: 'Torna a veure com sona el cop fort',
    acExagBtn: 'Escoltar el cop fort',
    accDefault: "Si no porta accent, el cop cau a la penúltima quan acaba en vocal, vocal + s, -en o -in; en els altres casos, a l'última.",
    cpHint3Word: (word) => `<strong>Pista 3 · mira com s'escriu</strong> L'accent marca on cau el cop fort: <span class="wordbig">${word}</span>`,
    cpHint3Rule: (rule, ends, where) => `<strong>Pista 3 · mira el final</strong> ${rule}<br>${ends}: el cop cau a la <b>${where}</b>.`,
    acWordBtn: 'Escoltar la paraula',
    posNames: ['última', 'penúltima', 'antepenúltima'],
    classNames: ['aguda', 'plana', 'esdrúixola'],
    accRules: [
      'Agudes: porten accent si acaben en vocal, vocal + s, -en o -in.',
      'Planes: porten accent si NO acaben en vocal, vocal + s, -en ni -in.',
      'Esdrúixoles: porten accent sempre.',
    ],
    accEnds: (e) => `Acaba en <b>-${e}</b>`,
    accEnd: (first, asked) => `${first} de ${asked} a la primera. Cada encert ha afegit una nota a la teva melodia.`,
    // el compàs
    cpStrongQ: 'Quina síl·laba sona més forta? Toca-la.',
    cpHint1: '<strong>Pista 1 · recorda</strong> La síl·laba forta és la que sona més alta, més llarga i més forta. Escolta la paraula (també lenta) i prova de dir-la tu en veu alta.',
    cpHint2: '<strong>Pista 2 · el compàs</strong> Toca «Escoltar el cop fort»: primer la paraula i després el compàs, on la síl·laba forta és una nota <b>més alta, més llarga i més forta</b> i la seva barra creix.',
    cpHint4: (syl) => `<strong>Pista 4 · mira</strong> El cop cau aquí: <b>${syl}</b>. Toca-la tu.`,
    cpClassQ: 'Compta les síl·labes des del final: on cau el cop?',
    cpClassHint1: '<strong>Pista 1 · recorda</strong> Compta les síl·labes començant pel final: 1 última, 2 penúltima, 3 antepenúltima.',
    cpClassHint2: '<strong>Pista 2 · compta</strong> Mira els números sota les síl·labes: compten des del final. Quin número té la síl·laba forta?',
    cpClassHint3: (num) => `<strong>Pista 3 · mira</strong> El cop és a la síl·laba número <b>${num}</b> comptant des del final.`,
    tildeQ: 'Porta accent?',
    tildeHint1: (rule) => `<strong>Pista 1 · recorda</strong> ${rule}`,
    tildeHint2: (rule, ends) => `<strong>Pista 2 · mira</strong> ${rule}<br>${ends}`,
    tildeHint3: (cls, e, need) => `<strong>Pista 3 · aplica-ho</strong> És ${cls} i acaba en <b>-${e}</b>: per aquesta regla ${need ? '<b>sí</b> porta accent' : '<b>no</b> porta accent'}. Decideix tu.`,
    cpExpl: (word, cls, need) => `<b>${word}</b> és ${cls}: ${need ? 'porta accent' : 'no porta accent'}.`,
    // els calaixos del vestuari
    cjIntro: "Guarda cada paraula al calaix que li toca. Toca una paraula i després el calaix: aguda, plana o esdrúixola.",
    cjPicked: (w) => `Has triat <b>${w}</b>. Ara toca el calaix.`,
    cjHint1: (w) => `<strong>Pista 1 · recorda</strong> Digues «${w}» i busca on cau el cop. Compta les síl·labes des del final.`,
    cjHint2: (syl, after) => `<strong>Pista 2 · mira</strong> El cop cau a <b>${syl}</b>. Quantes síl·labes hi ha després? ${after}`,
    cjHint3: "<strong>Pista 3 · mira</strong> Fixa't en el calaix que brilla.",
    cjAfter: (n) => (n === 0 ? 'Cap: és l\'última.' : `${n}.`),
    cjOk: (w, cls) => `<b>${w}</b> és ${cls}.`,
    cjDone: 'Calaixos plens!',
    // la tiara
    tiIntro: "On va l'accent d'aquesta paraula? Toca la vocal, o deixa la tiara al joier si no en porta.",
    tiJewel: 'No porta accent: al joier',
    tiHint1: '<strong>Pista 1 · recorda</strong> Escolta la paraula i busca la síl·laba forta. Compta des del final i mira com acaba.',
    tiHint2: (syl, cls, e) => `<strong>Pista 2 · mira</strong> El cop cau a <b>${syl}</b>: és ${cls} i acaba en <b>-${e}</b>. Segons la regla, porta accent?`,
    tiHint3: (need, syl) => (need
      ? `<strong>Pista 3 · gairebé</strong> Sí que porta accent, a la síl·laba <b>${syl}</b>. Tria la vocal.`
      : '<strong>Pista 3 · gairebé</strong> Aquesta paraula no porta accent: deixa la tiara al joier.'),
    tiDiph: "<strong>Pista · dues vocals juntes</strong> En un diftong, l'accent va a la vocal forta (a, e, o).",
    tiOk: (word, need) => (need ? `<b>${word}</b> porta accent.` : `<b>${word}</b> no porta accent: la tiara es queda al joier.`),

    // final
    endTitle: 'Assaig acabat!',
    endText: (first, asked) => `${first} de ${asked} a la primera. Cada encert ha afegit una nota a la teva melodia.`,
    melodyBtn: 'Escoltar la meva melodia',
    againBtn: 'Un altre assaig',
    endNote: "Consell: fes una pausa curta abans del següent. Aixeca't, estira't i beu aigua.",
  },

  /* =================== CASTELLANO =================== */
  es: {
    langName: 'Castellano',
    htmlLang: 'es',
    appName: 'Ensayo',
    subtitle: 'Nombre provisional · Mates a tu ritmo',
    homeBtn: 'Inicio',
    count: (s) => `y-${s <= 9 ? NUM.es[s] : s}`,
    sumWord: 'más',
    equalsWord: 'igual a',

    hMath: 'Matemáticas · divisibilidad',
    circle3: 'El círculo del 3',
    circle3Desc: 'Baila las cifras y descubre cuándo un número se reparte en grupos de 3',
    circle9: 'El círculo del 9',
    circle9Desc: 'El mismo círculo, ahora con 9 posiciones: descubre cuándo un número se reparte en grupos de 9',
    lastDigit: 'Última cifra: 2, 5 y 10',
    soon: 'Pronto',
    bridgeAgain: 'Ver otra vez el puente del 3: grupos y círculo',
    bridgeAgain9: 'Ver otra vez el puente del 9: grupos y círculo',
    hLang: 'Lengua · acentos',
    compas: 'El compás',
    compasDesc: 'Escucha las sílabas como los pulsos de un compás y encuentra el golpe fuerte',
    cajones: 'Los cajones del vestuario',
    cajonesDesc: 'Guarda cada palabra en su cajón: aguda, llana o esdrújula',
    tiara: 'La tiara',
    tiaraDesc: 'Pon la tilde en la vocal correcta, o deja la tiara en el joyero',
    setMusic: (on) => `Música: ${yn(on, 'sí', 'no')}`,
    setRead: (on) => `Leer las preguntas solas: ${yn(on, 'sí', 'no')}`,
    smaller: 'Letra más pequeña',
    bigger: 'Letra más grande',
    slower: 'Voz más lenta',
    faster: 'Voz más rápida',
    testBtn: 'Probar sonido y voz',
    adultBtn: 'Panel del adulto',
    langBtn: (name) => `Idioma: ${name}`,
    voiceTip: '¿No se oye la voz? Quita el modo silencio (interruptor lateral del iPhone o iPad) y sube el volumen.',
    footer: (v) => `Rondas cortas, sin reloj y sin perder vidas. Todo se guarda solo en este dispositivo. Versión ${v}.`,
    noTTS: ' Este navegador no puede leer en voz alta.',
    rateNames: ['muy lenta', 'lenta', 'tranquila', 'normal', 'rápida'],
    testSay: 'Hola, ¿me oyes?',
    rateSay: (name) => `Voz ${name}. Así suena ahora.`,
    rateStatus: (name) => `Velocidad de la voz: ${name}.`,

    voiceNoTTS: 'Este navegador no puede leer en voz alta.',
    voiceNoneLoaded: 'El dispositivo aún no ha cargado ninguna voz. Espera unos segundos y vuelve a probar.',
    voiceNoLang: 'No hay ninguna voz en español instalada. Ve a Ajustes, Accesibilidad, Contenido leído, Voces, Español, y descarga una.',
    voiceReport: (n, voice, where, started, ended, err) =>
      `Voces en español: ${n}. Última prueba → voz: ${voice || 'ninguna elegida'}${where}; empezó: ${yn(started, 'sí', 'no')}; terminó: ${yn(ended, 'sí', 'no')}${err ? `; error: ${err}` : ''}.`,
    voiceLocal: ' (local)',
    voiceNet: ' (en red)',

    adultTitle: 'Panel del adulto',
    adultIntro: 'Ejercicios que han fallado, y cuántas veces. Sirve para comentarlo con la tutora.',
    adultNone: 'Todavía no hay fallos registrados.',
    thExercise: 'Ejercicio',
    thTimes: 'Veces',
    clearBtn: 'Borrar el registro',
    clearConfirm: '¿Borrar el registro de fallos y el repaso pendiente?',

    progress: (i, total) => `${i} de ${total}`,
    listen: 'Escuchar',
    backBtn: 'Atrás',
    backAria: 'Volver al ejercicio anterior',
    next: 'Siguiente',
    seeResult: 'Ver resultado',
    yes: 'Sí',
    no: 'No',
    hintBtn: 'Pista',
    stepBtn: 'Dar un paso',
    tableAria: (k) => `Tabla del ${k}`,
    tableBtn: (k, open) => (open ? `Ocultar la tabla del ${k}` : `Ver la tabla del ${k}`),

    wings: 'Camerino',
    placeAria: 'Colocar una bailarina',
    bridgeIntro: (n, k) => `Hay <b>${n}</b> bailarinas. Colócalas en filas de <b>${k}</b>: toca una en el camerino para llevarla al escenario.`,
    bridgeSpoken: (n, k) => `Hay ${n} bailarinas. Colócalas en filas de ${k}.`,
    groupsOk: (rows, k) => `¡${rows} filas de ${k} y no sobra nadie!`,
    groupsLeft: (rows, k, r) => `${rows} filas de ${k} y ${yn(r > 1, 'sobran', 'sobra')} <b>${r}</b>: ${yn(r > 1, 'se quedan solas', 'se queda sola')} en el escenario.`,
    toCircleBtn: 'Ahora, en el círculo',
    toCircleText: (n, k) => `Las mismas <b>${n}</b> bailarinas, ahora en el círculo del <b>${k}</b>. Da un paso por cada bailarina y mira dónde acabas.`,
    bridgeEndZero: '¡Volvió al <b>0</b>! No sobra nadie: <b>grupos completos = volver al principio</b> del círculo.',
    bridgeEndPos: (pos) => `Terminó en el <b>${pos}</b>: ${yn(pos > 1, 'sobran', 'sobra')} <b>${pos}</b>. <b>Sobras = no volver al 0</b>.`,

    instrDiscover: 'Cada cifra son pasos. Toca <b>Dar un paso</b> y cuenta: <b>y-uno, y-dos…</b>',
    instrJump: 'Ahora cada cifra es <b>un salto</b>. Toca la cifra que está activa.',
    instrAsk: (n, k, apply) => `¿Es <b>${n}</b> divisible entre <b>${k}</b>?${apply ? '' : ' Mira dónde terminó la bailarina.'}`,
    numberIs: (n) => ` El número es ${n}.`,
    jumpOf: (d) => `salto de ${d}`,
    hint1Dance: '<strong>Pista 1 · recuerda</strong> Si la bailarina termina en el <b>0</b>, ha vuelto al principio y no sobra nadie: sí es divisible.',
    hint2Dance: (pos) => `<strong>Pista 2 · mira</strong> La bailarina terminó en el <b>${pos}</b>. ¿Es el 0?`,
    hint3Dance: (pos) => `<strong>Pista 3 · casi</strong> ${pos === 0 ? 'Terminó en el <b>0</b>: volvió al principio.' : `Terminó en el <b>${pos}</b>, no en el 0.`} Ahora decide tú.`,
    hint1Apply: (k) => `<strong>Pista 1 · recuerda</strong> Regla del ${k}: <b>suma las cifras</b>. Si el resultado está en la tabla del ${k}, sí es divisible.`,
    hint2Apply: '<strong>Pista 2 · baila</strong> Baila las cifras una a una con el círculo y mira dónde termina la bailarina.',
    hint3Apply: (sumLine, table, sum, yes, k) => `<strong>Pista 3 · suma</strong> <div>${sumLine}</div>${table}<div>${sum} ${yn(yes, 'sí', 'no')} está en la tabla del ${k}. Ahora decide tú.</div>`,
    almost: '<strong>Casi.</strong> Mira esta pista y prueba otra vez. ',
    good: '¡Bien!',
    explZero: (n, k) => `Volvió al 0: no sobra nadie. <b>${n}</b> sí es divisible entre ${k}.`,
    explPos: (pos, n, k) => `Terminó en el ${pos}, no en el 0: ${yn(pos > 1, 'sobran', 'sobra')} ${pos}. <b>${n}</b> no es divisible entre ${k}.`,
    explApply: (sumLine, sum, yes, n, k) => `${sumLine}. ${sum} ${yn(yes, 'sí', 'no')} está en la tabla del ${k}, así que <b>${n}</b> ${yn(yes, 'sí', 'no')} es divisible.`,
    result: (n, yes, k) => `<b>${n}</b> ${yn(yes, 'sí', 'no')} es divisible entre <b>${k}</b>.`,

    ruleIntro: (n) => `Un atajo. Mira el número <b>${n}</b>. En vez de bailar cada cifra, <b>súmalas</b>.`,
    ruleSpoken: (n) => `Un atajo. Mira el número ${n}. En vez de bailar cada cifra, súmalas.`,
    sumBtn: 'Sumar las cifras',
    danceSum: (sum) => `Bailar ${sum} pasos de una vez`,
    ruleDone: (pos) => `<b>¡Mismo destino!</b> Sumar las cifras te lleva al mismo sitio que bailar cada una: la bailarina termina en el <b>${pos}</b>.`,
    ruleBox: (k) => `Regla del ${k}: <b>suma las cifras</b>. Si el resultado está en la tabla del ${k}, el número es divisible entre ${k}.`,
    ruleSpokenEnd: (k) => `Regla del ${k}: suma las cifras. Si el resultado está en la tabla del ${k}, el número es divisible entre ${k}.`,
    understood: 'Entendido',

    // última cifra (2, 5 y 10)
    lastDigitDesc: 'Solo importa la última cifra: descubre el truco del 2, del 5 y del 10',
    bridgeAgainU: 'Ver otra vez la introducción de la última cifra',
    tensAria: (tens) => `${tens} filas de 10 bailarinas`,
    audIntro: (n, k, tens, u) => `Hay <b>${n}</b> bailarinas: ${tens} ${yn(tens > 1, 'filas', 'fila')} de 10 ya hechas, repartidas en grupos de ${k}, y <b>${u}</b> sueltas. Haz grupos de <b>${k}</b> con las sueltas: toca una en el camerino.`,
    audEndZero: (k, u) => `¡No sobra ninguna! Mira las filas de 10: ya estaban en grupos de ${k} y no sobraba nadie. Solo las ${u} sueltas podían sobrar, por eso solo miras la <b>última cifra</b>.`,
    audEndLeft: (k, u, r) => `¡${yn(r > 1, 'Sobran', 'Sobra')} <b>${r}</b>! Mira las filas de 10: ya estaban en grupos de ${k} y no sobraba nadie. Solo las ${u} sueltas podían sobrar, por eso solo miras la <b>última cifra</b>.`,
    ruleUIntro: (k) => `Solo hay que mirar la <b>última cifra</b>. Toca cada cifra del 0 al 9 y mira si un número que termina así se puede repartir en grupos de <b>${k}</b>.`,
    digitAria: (d) => `Termina en ${d}`,
    otherNumber: 'Otro número',
    digitOk: (d, k) => `Termina en <b>${d}</b>: no sobra ninguna. <b>Sí</b> es divisible entre ${k}.`,
    digitNo: (d, k, r) => `Termina en <b>${d}</b>: ${yn(r > 1, 'sobran', 'sobra')} <b>${r}</b>. <b>No</b> es divisible entre ${k}.`,
    ruleUBox: (k) => `Regla del ${k}: mira la <b>última cifra</b>. Si es <b>${LAST.es[k] || LAST.es[2]}</b>, el número es divisible entre ${k}.`,
    groupsAria: (full, k, r) => `${full} grupos de ${k} y ${r} fuera de los grupos`,
    hintU1: (d, k) => `<strong>Pista 1 · recuerda</strong> Solo tienes que mirar la última cifra, la dorada: el <b>${d}</b>.<br>¿Por qué? Porque 10 bailarinas siempre se pueden poner ${why('es', k)}. Por eso las otras cifras no importan: solo importa lo que queda a la derecha.`,
    hintU2: (d, k) => `<strong>Pista 2 · mira</strong> ${d === 0 ? 'La última cifra es <b>0</b>: no hay ninguna bailarina suelta.' : `Tienes <b>${d}</b> bailarinas sueltas (la última cifra).`}<br>Ponlas en grupos de ${k}. Las que quedan con la raya discontinua no tienen grupo. ¿Cuántas son?`,
    hintU3: (d, k, r) => `<strong>Pista 3 · casi</strong> ${r === 0 ? 'No sobra ninguna.' : `${yn(r > 1, 'Sobran', 'Sobra')} <b>${r}</b>.`}<br>Si no sobra ninguna, el número <b>sí</b> es divisible entre ${k}. Si sobra alguna, <b>no</b> lo es.<br>Ahora decide tú.`,
    explU: (n, d, k, r) => (r === 0
      ? `La última cifra es ${d}: no sobra ninguna. <b>${n}</b> sí es divisible entre ${k}.`
      : `La última cifra es ${d}: ${yn(r > 1, 'sobran', 'sobra')} ${r}. <b>${n}</b> no es divisible entre ${k}.`),

    // mapa del 1 al 100
    mapa: 'El mapa del 1 al 100',
    mapaDesc: 'Enciende un número y descubre dónde caen sus múltiplos',
    mapaTitle: 'El mapa del 1 al 100',
    mapaIntro: 'Toca uno o más números de arriba para encender sus múltiplos. Después toca cualquier número del mapa. ¿Qué patrones ves?',
    mapaLight: 'Enciende los múltiplos de…',
    mapaDivAria: (k) => `Múltiplos del ${k}`,
    mapaMult: (n, k, q) => `${n} = ${k} × ${q}`,
    mapaNot: (n, k) => `${n} no está en la tabla del ${k}.`,
    mapaPickOn: 'Enciende un número de arriba para ver si este es un múltiplo.',
    mapaFindBtn: '¿Qué ves?',
    mapaMany: 'Los números con varios colores son múltiplos de todos los números encendidos. ¿Cuáles son?',
    mapaClear: 'Apagarlo todo',
    mapaFact: (k) => ({
      2: 'Solo se iluminan los números que terminan en 0, 2, 4, 6 u 8: salen columnas, una sí y una no.',
      3: '¡Hace un zigzag, sin columnas! Mira el 12 (1 + 2 = 3) y el 21 (2 + 1 = 3): las cifras suman un número de la tabla del 3.',
      5: 'Solo dos columnas: las de los números que terminan en 0 o en 5.',
      9: 'Hace una diagonal: en cada fila se mueve una casilla hacia la izquierda. Mira el 18 (1 + 8 = 9) y el 63 (6 + 3 = 9): las cifras suman un número de la tabla del 9.',
      10: 'Una sola columna: la de los números que terminan en 0.',
    }[k] || ''),

    // la coreografía final
    coreo: 'La coreografía final',
    coreoDesc: '¿Qué grupos pueden bailar un número? Cada acierto añade un compás a la música',
    coreoLabel: (n) => `Coreografía: ${n}`,
    coreoAsk: (n) => `¿Qué grupos pueden bailar el <b>${n}</b>? Un grupo lo baila si las bailarinas pueden hacer filas de ese tamaño <b>sin que sobre ninguna</b>. Puedes elegir más de uno, o ninguno.`,
    coreoGroup: (k) => `grupo de ${k}`,
    coreoDance: '¡Bailar!',
    coreoBar: (count) => (count ? 'Compás añadido a la música: suena con las notas de los grupos que bailan.' : 'Ningún grupo puede bailarlo: el compás es tranquilo, de una sola nota.'),
    coreoMelodyBtn: 'Escuchar la coreografía',
    coreoEnd: (first, asked) => `${first} de ${asked} a la primera. Cada acierto ha añadido un compás a tu coreografía.`,
    coreoHint1: '<strong>Pista 1 · recuerda</strong> Para el <b>2, 5 y 10</b> mira la última cifra. Para el <b>3 y 9</b> suma las cifras y mira la tabla del 3 o del 9.',
    coreoHint2: (d, sumLine) => `<strong>Pista 2 · mira</strong> La última cifra es <b>${d}</b>. Las cifras suman ${sumLine}.`,
    coreoHint3: (k, d, sum) => `<strong>Pista 3 · vuelve a mirar</strong> Revisa el grupo del <b>${k}</b>: ${k === 3 || k === 9 ? `las cifras suman ${sum}. ¿Está en la tabla del ${k}?` : `con ${d} bailarinas sueltas en grupos de ${k}, ¿sobra alguna?`}`,
    coreoHint3Ok: '<strong>Pista 3 · casi</strong> Vuelve a mirar los cinco grupos uno por uno. Cuando estés segura, ¡baila!',
    coreoWhyDigits: (k, d, sum, ok, sumLine) => (ok ? `${sumLine}: está en la tabla del ${k}.` : `${sumLine}: no está en la tabla del ${k}.`),
    coreoWhyLast: (k, d, sum, ok) => (ok ? `Termina en ${d}: no sobra ninguna.` : `Termina en ${d}: ${yn(d % k > 1, 'sobran', 'sobra')} ${d % k}.`),

    // acentos: comunes
    acLoadFail: 'No se han podido cargar las palabras. Vuelve a intentarlo con conexión.',
    acLabel: (w) => `Tilde: ${w}`,
    acSlowBtn: 'Escucharla lenta',
    acLearnQ: 'Toca el botón: primero oirás la palabra y después el compás. La sílaba fuerte es una nota <b>más alta, más larga y más fuerte</b>, y su barra crece. ¡Da una palmada más fuerte cuando llegues!',
    acLearnBtn: 'Escuchar el golpe fuerte',
    acLearnWhere: ['es la última sílaba (aguda)', 'es la penúltima sílaba (llana)', 'es la antepenúltima sílaba (esdrújula)'],
    acLearnSays: (syl, where) => `El golpe fuerte está en <b>${syl}</b>: ${where}.`,
    acLearnAgain: 'Volver a ver cómo suena el golpe fuerte',
    acExagBtn: 'Escuchar el golpe fuerte',
    accDefault: 'Si no lleva tilde, el golpe cae en la penúltima cuando termina en vocal, n o s; en los demás casos, en la última.',
    cpHint3Word: (word) => `<strong>Pista 3 · mira cómo se escribe</strong> La tilde marca dónde cae el golpe fuerte: <span class="wordbig">${word}</span>`,
    cpHint3Rule: (rule, ends, where) => `<strong>Pista 3 · mira el final</strong> ${rule}<br>${ends}: el golpe cae en la <b>${where}</b>.`,
    acWordBtn: 'Escuchar la palabra',
    posNames: ['última', 'penúltima', 'antepenúltima'],
    classNames: ['aguda', 'llana', 'esdrújula'],
    accRules: [
      'Agudas: llevan tilde si terminan en vocal, n o s.',
      'Llanas: llevan tilde si NO terminan en vocal, n ni s.',
      'Esdrújulas: llevan tilde siempre.',
    ],
    accEnds: (e) => `Termina en <b>-${e}</b>`,
    accEnd: (first, asked) => `${first} de ${asked} a la primera. Cada acierto ha añadido una nota a tu melodía.`,
    // el compás
    cpStrongQ: '¿Qué sílaba suena más fuerte? Tócala.',
    cpHint1: '<strong>Pista 1 · recuerda</strong> La sílaba fuerte es la que suena más alta, más larga y más fuerte. Escucha la palabra (también lenta) y prueba a decirla tú en voz alta.',
    cpHint2: '<strong>Pista 2 · el compás</strong> Toca «Escuchar el golpe fuerte»: primero la palabra y después el compás, donde la sílaba fuerte es una nota <b>más alta, más larga y más fuerte</b> y su barra crece.',
    cpHint4: (syl) => `<strong>Pista 4 · mira</strong> El golpe cae aquí: <b>${syl}</b>. Tócala tú.`,
    cpClassQ: 'Cuenta las sílabas desde el final: ¿dónde cae el golpe?',
    cpClassHint1: '<strong>Pista 1 · recuerda</strong> Cuenta las sílabas empezando por el final: 1 última, 2 penúltima, 3 antepenúltima.',
    cpClassHint2: '<strong>Pista 2 · cuenta</strong> Mira los números bajo las sílabas: cuentan desde el final. ¿Qué número tiene la sílaba fuerte?',
    cpClassHint3: (num) => `<strong>Pista 3 · mira</strong> El golpe está en la sílaba número <b>${num}</b> contando desde el final.`,
    tildeQ: '¿Lleva tilde?',
    tildeHint1: (rule) => `<strong>Pista 1 · recuerda</strong> ${rule}`,
    tildeHint2: (rule, ends) => `<strong>Pista 2 · mira</strong> ${rule}<br>${ends}`,
    tildeHint3: (cls, e, need) => `<strong>Pista 3 · aplícalo</strong> Es ${cls} y termina en <b>-${e}</b>: por esta regla ${need ? '<b>sí</b> lleva tilde' : '<b>no</b> lleva tilde'}. Decide tú.`,
    cpExpl: (word, cls, need) => `<b>${word}</b> es ${cls}: ${need ? 'lleva tilde' : 'no lleva tilde'}.`,
    // los cajones del vestuario
    cjIntro: 'Guarda cada palabra en el cajón que le toca. Toca una palabra y después el cajón: aguda, llana o esdrújula.',
    cjPicked: (w) => `Has elegido <b>${w}</b>. Ahora toca el cajón.`,
    cjHint1: (w) => `<strong>Pista 1 · recuerda</strong> Di «${w}» y busca dónde cae el golpe. Cuenta las sílabas desde el final.`,
    cjHint2: (syl, after) => `<strong>Pista 2 · mira</strong> El golpe cae en <b>${syl}</b>. ¿Cuántas sílabas hay después? ${after}`,
    cjHint3: '<strong>Pista 3 · mira</strong> Fíjate en el cajón que brilla.',
    cjAfter: (n) => (n === 0 ? 'Ninguna: es la última.' : `${n}.`),
    cjOk: (w, cls) => `<b>${w}</b> es ${cls}.`,
    cjDone: '¡Cajones llenos!',
    // la tiara
    tiIntro: '¿Dónde va la tilde de esta palabra? Toca la vocal, o deja la tiara en el joyero si no lleva.',
    tiJewel: 'No lleva tilde: al joyero',
    tiHint1: '<strong>Pista 1 · recuerda</strong> Escucha la palabra y busca la sílaba fuerte. Cuenta desde el final y mira cómo termina.',
    tiHint2: (syl, cls, e) => `<strong>Pista 2 · mira</strong> El golpe cae en <b>${syl}</b>: es ${cls} y termina en <b>-${e}</b>. Según la regla, ¿lleva tilde?`,
    tiHint3: (need, syl) => (need
      ? `<strong>Pista 3 · casi</strong> Sí lleva tilde, en la sílaba <b>${syl}</b>. Elige la vocal.`
      : '<strong>Pista 3 · casi</strong> Esta palabra no lleva tilde: deja la tiara en el joyero.'),
    tiDiph: '<strong>Pista · dos vocales juntas</strong> En un diptongo, la tilde va en la vocal fuerte (a, e, o).',
    tiOk: (word, need) => (need ? `<b>${word}</b> lleva tilde.` : `<b>${word}</b> no lleva tilde: la tiara se queda en el joyero.`),

    endTitle: '¡Ensayo terminado!',
    endText: (first, asked) => `${first} de ${asked} a la primera. Cada acierto ha añadido una nota a tu melodía.`,
    melodyBtn: 'Escuchar mi melodía',
    againBtn: 'Otro ensayo',
    endNote: 'Consejo: haz una pausa corta antes del siguiente. Levántate, estira y bebe agua.',
  },
};

export const LANGS = Object.keys(DICT);
export const DICTIONARIES = DICT; // para los tests
export const DEFAULT_LANG = 'ca';

let lang = DEFAULT_LANG;
export const getLang = () => lang;

export function setLang(l) {
  lang = DICT[l] ? l : DEFAULT_LANG;
  if (typeof document !== 'undefined') document.documentElement.lang = DICT[lang].htmlLang;
}

/** Texto en el idioma actual. Si el valor es una función, se llama con los argumentos. */
export function t(key, ...args) {
  const v = DICT[lang][key];
  if (v === undefined) throw new Error(`Falta el texto "${key}" en ${lang}`);
  return typeof v === 'function' ? v(...args) : v;
}
