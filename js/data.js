'use strict';
// =====================================================================
//  DATA – veškerý obsah hry: místnosti, předměty, postavy, dialogy.
//  Tohle je soubor, který budeš upravovat nejčastěji.
//
//  Ve funkcích máš k dispozici objekt `g` (herní API):
//    g.f('flag')            – hodnota flagu (undefined, pokud není)
//    g.set('flag', v=true)  – nastaví flag
//    g.add('flag', n=1)     – přičte k číselnému flagu
//    g.has('item')          – má hráč předmět?
//    g.give('item') / g.take('item')
//    g.perk('id')           – má hráč perk?   g.addPerk('id') – přidá perk
//    g.stat('energy')       – hodnota statu 0–100
//    g.mod('energy', +10)   – změní stat     g.setStat('stress', 0)
//    g.say('text', 'npcId'?) – bublina nad hráčem (nebo nad NPC)
//    g.toast('text')        – oznámení v rohu
//    g.advance(minuty)      – posune herní čas
//    g.goto('roomId')       – přesune hráče (např. výtahem)
//    g.hour, g.day, g.dayName, g.room, g.name (jméno hráče), g.company
//    g.npcRoom('id')        – ve které místnosti je NPC
//    g.endDay()             – ukončí den
//
//  Souřadnice: místnost je vysoká 720 px, zeď končí na floorTop (300).
//  Objekty mají (x, y) = střed spodní hrany – "kde stojí na zemi".
// =====================================================================

/**
 * PATRA – pořadí shora dolů tak, jak jsou na ovládacím panelu výtahu.
 * room = místnost, kde výtah na daném patře zastaví.
 */
const FLOORS = [
  { label: '5', room: 'boss_ante', name: 'Vedení společnosti', desc: 'Ředitel Vrána a jeho asistentka. Koberec, golf, vize.' },
  { label: '4', room: 'ucetni', name: 'Účtárna', desc: 'Účetní oddělení. Počítadla, faktury, treska.' },
  { label: '3', room: 'meet_hall', name: 'Zasedací patro', desc: 'Meetingová místnost. Porady út–čt v 9:00' },
  { label: '2', room: 'office', name: 'Front office', desc: 'Front office, kukaň vedoucího, kuchyňka' },
  { label: '1', room: 'hr', name: 'Personální oddělení', desc: 'HR, vstupní dotazníky, kávovar „POUZE PRO HR“' },
  { label: 'P', room: 'recepce', name: 'Přízemí – recepce', desc: 'Hlavní vchod, zadní dveře ke kuřárně' },
  { label: '−1', room: 'it_hall', name: 'Suterén – IT', desc: 'IT oddělení, úklid. Bez oken, bez slitování.' },
];
/** Výtah v dané místnosti – po kliknutí ukáže ovládací panel. */
const lift = (room, x) => {
  const f = FLOORS.find((q) => q.room === room);
  return { id: 'elevator_' + room, type: 'elevator', x, y: 300, name: 'Výtah', verb: 'Přivolat', panel: true,
    links: FLOORS.filter((q) => q.room !== room).map((q) => q.room), floorText: `▲ ${f.label} ▼` };
};

/** Je Ajťák Ondra u sebe ve sklepě? */
const inIT = (g) => g.npcRoom('ajtak') === 'it_office';
// ---------------------------------------------------------------------
//  IT HELPDESK – hlasový automat (volá se z pevné linky na stole)
//  Strom je schválně obrovský. Ven z něj vedou jen dvě cesty:
//  vytrvat až k operátorovi (přes eskalaci), nebo zavěsit.
// ---------------------------------------------------------------------
const AUTO = 'Hlasový automat';
/** Každé zmáčknutí tlačítka stojí minutu a kapku nervů. */
const hd = (g) => { g.advance(1); g.mod('stress', 1); };
/** Volba automatu: klávesa, popis, kam vede (nebo null = zůstat), odpověď automatu. */
const key = (k, t, next, r, extra) => ({ text: `Stisknout ${k} – ${t}`, do: hd, ...(next ? { next } : {}), ...(r ? { replyWho: AUTO, reply: r } : {}), ...(extra || {}) });
const BACK = key('✱', 'zpět do hlavní nabídky', 'hd_menu');
/** Uzel automatu – vždy s možností vrátit se do hlavní nabídky (pokud back !== false). */
const hdNode = (text, choices, back = true) => ({ who: AUTO, text, exitText: 'Zavěsit', choices: back ? [...choices, BACK] : choices });

const HD_MAIN = [
  key(1, 'hardware a periferie', 'hd_hw'),
  key(2, 'software a aplikace', 'hd_sw'),
  key(3, 'přístupy, hesla a digitální identita', 'hd_id'),
  key(4, 'jiný požadavek', 'hd_other'),
  key(0, 'operátor', null, 'Volba nula je vyhrazena členům vedení. Pokud jste člen vedení, nemusíte volat – volá se za vás. Děkujeme za pochopení.'),
];

const HD_NODES = {
  hd_root: hdNode([
    '*tůůt* Dobrý den, dovolali jste se do Centra digitální podpory společnosti Corpora. Hovor může být nahráván za účelem zvyšování kvality, která se zvyšuje průběžně od roku 2011.',
    'Abychom vám mohli poskytnout co nejrelevantnější péči, zvolte prosím oblast svého požadavku.',
  ], HD_MAIN, false),
  hd_menu: hdNode('Hlavní nabídka. Hardware jedna. Software dvě. Přístupy tři. Jiný požadavek čtyři.', HD_MAIN, false),

  // ---------- HARDWARE ----------
  hd_hw: hdNode('Hardware a periferie. Týká se váš požadavek zařízení, které je fyzicky přítomno, stiskněte jedna. Které je přítomno, ale nereaguje, stiskněte dvě. Které není přítomno, ale je vedeno v evidenci majetku, stiskněte tři.', [
    key(1, 'zařízení je přítomno', 'hd_hw_present'),
    key(2, 'zařízení nereaguje', 'hd_hw_dead'),
    key(3, 'zařízení je jen v evidenci', null, 'Zařízení existující pouze v evidenci majetku spravuje oddělení inventury. Inventura proběhne v termínu, který bude oznámen v rámci příští inventury.'),
  ]),
  hd_hw_present: hdNode('Děkujeme. Zařízení je přítomno. Je zapnuté? Ano, stiskněte jedna. Ne, stiskněte dvě. Pokud si nejste jistý, co znamená „zapnuté“, stiskněte tři.', [
    key(1, 'ano, je zapnuté', 'hd_hw_on'),
    key(2, 'ne', null, 'Zapněte prosím zařízení a zavolejte znovu. Pokud zařízení zapnout nelze, zapněte prosím jiné zařízení a zavolejte z něj.'),
    key(3, 'nejsem si jistý', null, 'Rozumíme. Přepojujeme vás na e-learningový modul „Elektřina a vy“. Modul je momentálně ve fázi pilotního provozu bez účastníků. Vracíme vás zpět.'),
  ]),
  hd_hw_on: hdNode('Zařízení je přítomno, zapnuto, a přesto voláte. To je statisticky neobvyklá kombinace. Pro popis obrazu na monitoru stiskněte jedna. Pro popis zvuku, který zařízení vydává, stiskněte dvě.', [
    key(1, 'popsat obraz', 'hd_screen'),
    key(2, 'popsat zvuk', 'hd_sound'),
  ]),
  hd_sound: hdNode('Jaký zvuk zařízení vydává? Rovnoměrné bzučení, jedna. Pravidelné pípání, dvě. Ticho, které je slyšet, tři.', [
    key(1, 'bzučení', null, 'Rovnoměrné bzučení odpovídá standardnímu provoznímu stavu kancelářského zařízení v pondělí. Nevyžaduje zásah.'),
    key(2, 'pípání', null, 'Pípání je zvukový signál. Pro jeho interpretaci si vyžádejte příručku zvukových signálů. Příručka je dostupná na zařízení, které pípá.'),
    key(3, 'ticho, které je slyšet', null, 'Slyšitelné ticho evidujeme jako kategorii „existenciální“. Tu podporuje oddělení HR. Paní Zahořklá vás ráda vyslechne. Tedy vyslechne.'),
  ]),
  hd_screen: hdNode('Popište prosím barvu obrazovky. Černá, jedna. Modrá, dvě. Jiná, tři.', [
    key(1, 'černá', null, 'Černá obrazovka znamená, že zařízení šetří energii. Gratulujeme, aktivně přispíváte k plnění cílů udržitelnosti.'),
    key(2, 'modrá', 'hd_shade'),
    key(3, 'jiná', null, 'Jiné barvy podporujeme v rámci prémiového tarifu Rainbow Care. Váš tarif: Grayscale Basic.'),
  ]),
  hd_shade: hdNode('Upřesněte prosím odstín modré. Královská modř, jedna. Ocelová, dvě. Dynamická korporátní modř, tři. Modrá se smutným smajlíkem, čtyři.', [
    key(1, 'královská', null, 'Tento odstín v naší databázi není. Zkuste prosím obrazovku přirovnat k jinému odstínu.'),
    key(2, 'ocelová', null, 'Ocelová modř je stav „Šedá s ambicí“. Řešíme ji v rámci kategorie Jiná barva. Ta vyžaduje tarif Rainbow Care.'),
    key(3, 'dynamická korporátní', null, 'Dynamická korporátní modř není chyba. Je to brand. Doporučujeme nechat obrazovku tak, jak je, a sdílet ji na sociálních sítích.'),
    key(4, 'se smutným smajlíkem', 'hd_blue'),
  ]),
  hd_hw_dead: hdNode('Zařízení nereaguje. Pro myš stiskněte jedna. Pro klávesnici dvě. Pro monitor tři. Pro počítač jako celek čtyři.', [
    key(1, 'myš', null, 'Otočte prosím myš o sto osmdesát stupňů. Pokud se nyní kurzor pohybuje opačně, myš je funkční a problém spočívá v orientaci uživatele.'),
    key(2, 'klávesnice', null, 'Pro potvrzení poruchy klávesnice stiskněte libovolnou klávesu na klávesnici. …Děkujeme. Klávesnice je funkční.'),
    key(3, 'monitor', null, 'Pokud tuto zprávu neslyšíte, problém je v telefonu. Pokud ji slyšíte, monitor je z pohledu telefonu v pořádku.'),
    key(4, 'počítač jako celek', 'hd_pc'),
  ]),
  hd_pc: hdNode('Počítač jako celek. Oceňujeme holistický přístup. Jedná se o stolní počítač, jedna. Notebook, dvě. Zařízení, o kterém nevíte, co to je, tři.', [
    key(1, 'stolní počítač', 'hd_screen'),
    key(2, 'notebook', null, 'Notebooky podporuje externí partner. Partner je od pondělí ve výpovědní lhůtě, kterou čerpá formou dovolené.'),
    key(3, 'nevím, co to je', null, 'Takových zařízení evidujeme dvě stě čtrnáct. Většinou jde o tiskárny. Tiskárny nespadají pod IT. Spadají pod pana Nováka.'),
  ]),

  // ---------- SOFTWARE ----------
  hd_sw: hdNode('Software a aplikace. Kancelářský balík, jedna. E-mail, dvě. Interní platforma Corpora Synergy, tři. Operační systém, čtyři.', [
    key(1, 'kancelářský balík', null, 'Kancelářský balík je stabilní, protože jsme neprodloužili licenci a nové verze nám nechodí. Stabilita je zaručena smluvně.'),
    key(2, 'e-mail', 'hd_mail'),
    key(3, 'Corpora Synergy', 'hd_synergy'),
    key(4, 'operační systém', 'hd_os'),
  ]),
  hd_mail: hdNode('E-mail. Pokud vám e-maily nechodí, stiskněte jedna. Pokud vám chodí příliš, stiskněte dvě.', [
    key(1, 'nechodí', null, 'Nedoručené e-maily jsou důsledkem antispamové ochrany, která všechny e-maily vyhodnotila jako spam. Na zachování tohoto stavu intenzivně pracujeme.'),
    key(2, 'chodí jich moc', null, 'Pro snížení počtu příchozích e-mailů prosím zašlete e-mail se žádostí o snížení počtu příchozích e-mailů. Kopii pošlete všem.'),
  ]),
  hd_synergy: hdNode('Corpora Synergy je platforma pro sdílení, spolupráci a synergii. Pro sdílení, jedna. Pro spolupráci, dvě. Pro synergii, tři.', [
    key(1, 'sdílení', null, 'Sdílení je součástí roadmapy na rok 2027. Svou zpětnou vazbu prosím sdílejte v Corpora Synergy.'),
    key(2, 'spolupráce', null, 'Spolupráce vyžaduje aktivaci druhého uživatele. Druhý uživatel zatím nebyl aktivován.'),
    key(3, 'synergie', null, 'Synergie je výsledkem sdílení a spolupráce. Viz volby jedna a dvě.'),
  ]),
  hd_os: hdNode('Operační systém. Pokud systém hlásí chybu, stiskněte jedna. Pokud nehlásí nic, ale vypadá, že by chtěl, stiskněte dvě.', [
    key(1, 'hlásí chybu', 'hd_err'),
    key(2, 'mlčí, ale tváří se', null, 'Systém, který nic nehlásí, je zdravý systém. Doporučujeme ho nechat být a nic nedělat. Stejně jako my.'),
  ]),
  hd_err: hdNode('Jakou barvu má chybové hlášení? Modrou, jedna. Žlutou, dvě. Hlášení nemá barvu, je to spíš pocit, tři.', [
    key(1, 'modrou', 'hd_shade'),
    key(2, 'žlutou', null, 'Žlutá hlášení jsou varování. Varování neřešíme, dokud z nich nevyrostou chyby. Držíme jim palce.'),
    key(3, 'spíš pocit', null, 'Pocity spadají pod oddělení HR. Číslo na HR je k dispozici v intranetu. Intranet je k dispozici na funkčním počítači.'),
  ]),

  // ---------- PŘÍSTUPY ----------
  hd_id: hdNode('Přístupy, hesla a digitální identita. Zapomenuté heslo, jedna. Zablokovaný účet, dvě. Ověření totožnosti, tři.', [
    key(1, 'zapomenuté heslo', null, 'Pro obnovu hesla se přihlaste do portálu pro obnovu hesel. K přihlášení použijte své heslo.'),
    key(2, 'zablokovaný účet', null, 'Účet se zablokuje po třech chybných pokusech. Váš účet zatím nebyl založen, je tedy nezablokovatelný. Gratulujeme k nejvyšší úrovni zabezpečení.'),
    key(3, 'ověření totožnosti', 'hd_verify'),
  ]),
  hd_verify: hdNode('Po zvukovém signálu prosím zřetelně vyslovte své celé jméno. *píp*', [
    { text: 'Říct své jméno', do: hd, replyWho: AUTO, reply: (g) => `„${g.name}“… Rozpoznáno: „Sešívačka z HR“. Ověření se nezdařilo. Zkuste prosím být víc sám sebou.` },
    { text: 'Říct „Radek Šváb“', once: true, do: hd, replyWho: AUTO, reply: 'Hlas neodpovídá vzorku. Radek Šváb by nikdy nevolal na helpdesk.' },
  ]),

  // ---------- JINÉ ----------
  hd_other: hdNode('Jiný požadavek. Pokud jde o požadavek, který ve skutečnosti jiný není, vraťte se prosím do hlavní nabídky. Pokud jde o opravdu jiný požadavek, stiskněte dvě.', [
    key(2, 'opravdu jiný požadavek', 'hd_other2'),
  ]),
  hd_other2: hdNode('Opravdu jiné požadavky dělíme na urgentní, jedna, velmi urgentní, dvě, a požadavky vedení, tři.', [
    key(1, 'urgentní', null, 'Urgentní požadavky řešíme v pořadí, v jakém byly označeny jako urgentní. Jako urgentní jsou označeny všechny požadavky.'),
    key(2, 'velmi urgentní', null, 'Velmi urgentní požadavky přijímáme výhradně s číslem ticketu. Číslo ticketu vám přidělí operátor. K operátorovi se dostanete po vyřešení velmi urgentního požadavku.'),
    key(3, 'požadavek vedení', null, 'Ověřuji, zda jste člen vedení… Nejste. Člen vedení nikdy nevolá. Člen vedení nechává volat.'),
  ]),

  // ---------- MODRÁ SMRT → ESKALACE → OPERÁTOR ----------
  hd_blue: hdNode('Modrá obrazovka se smutným smajlíkem. Děkujeme, jde o náš nejoblíbenější požadavek. Nejedná se o chybu, nýbrž o vlastnost systému. Chcete-li se o této vlastnosti dozvědět víc, stiskněte jedna. Trváte-li přesto na řešení, stiskněte dvě. Pro zklidňující hudbu stiskněte tři.', [
    key(1, 'víc o vlastnosti', null, 'Modrá je barva důvěry, stability a klidu. Byla vybrána po čtyřech workshopech a jednom teambuildingu. Smajlík je smutný, aby uživatel nebyl na svůj smutek sám.'),
    key(2, 'trvám na řešení', 'hd_survey'),
    key(3, 'hudba', null, 'Hraje panflétna verze „Eye of the Tiger“. Tu už znáš z výtahu. Neoficiální firemní hymna.', { once: true }),
  ]),
  hd_survey: hdNode('Než budeme pokračovat: jak jste dosud spokojen s naší samoobsluhou? Velmi spokojen, jedna. Neutrální, tři. Velmi nespokojen, pět.', [
    key(1, 'velmi spokojen', 'hd_escalate', 'Děkujeme! Vaše hodnocení nám pomáhá zůstat přesně takoví, jací jsme.'),
    key(3, 'neutrální', 'hd_escalate', 'Děkujeme. Neutrální hodnocení započítáváme jako velmi spokojen.'),
    key(5, 'velmi nespokojen', 'hd_escalate', 'Děkujeme. Vaše hodnocení bylo předáno oddělení, které hodnocení nečte, ale pečlivě je archivuje.'),
  ]),
  hd_escalate: hdNode('Eskalace. Abychom mohli váš požadavek správně zařadit, ohodnoťte prosím jeho dopad na podnikání. Žádný dopad, jedna. Střední, tři. Kritický, pět.', [
    key(1, 'žádný dopad', null, 'Požadavky bez dopadu na podnikání jsou automaticky uzavírány jako vyřešené. Váš požadavek byl uzavřen. Gratulujeme, nikdy nebyl vyřešen rychleji. …Prosím, zvolte znovu.'),
    key(3, 'střední dopad', null, 'Střední dopad vyžaduje písemný popis v rozsahu tisíc znaků. Pro diktování stiskněte hvězdičku. Hvězdička je vyhrazena pro návrat do hlavní nabídky.'),
    key(5, 'kritický dopad', 'hd_crit'),
  ]),
  hd_crit: hdNode('Kritický dopad. Potvrďte prosím, že berete na vědomí, že neoprávněné označení požadavku jako kritického je porušením směrnice 412 z roku 2024. Potvrzuji, jedna. Raději ne, dvě.', [
    key(1, 'potvrzuji', 'hd_final'),
    key(2, 'raději ne', 'hd_escalate', 'Moudré rozhodnutí. Vracíme vás o úroveň zpět.'),
  ]),
  hd_final: hdNode([
    'Děkujeme. Vyčerpali jste všechny možnosti automatické samoobsluhy. Jsme na vás hrdí.',
    'Nyní máte dvě možnosti. Pro spojení s živým operátorem stiskněte devět. Pro ukončení hovoru zavěste. Možnost návratu do hlavní nabídky byla zrušena v rámci optimalizace procesů.',
  ], [key(9, 'spojit s operátorem', 'hd_queue')], false),

  hd_queue: {
    who: AUTO, exitText: 'Zavěsit', sfx: 'hold',
    text: 'Přepojuji na operátora. Vaše pozice ve frontě: čtyřicet sedm. Váš hovor je pro nás stále důležitý. Stále.',
    do: (g) => { g.advance(25); g.mod('stress', 10); },
    next: 'hd_wait',
  },
  hd_wait: { exitText: 'Zavěsit', text: 'Dvacet pět minut šumění, cvakání a vzdáleného zvuku mikrovlnky. Někde hluboko pod tebou se někdo směje. Pak to cvakne.', next: 'hd_ring' },
  hd_ring: { who: AUTO, exitText: 'Zavěsit', sfx: 'dial', text: 'Jste první v pořadí. Vytáčím pracovníka podpory. *tůůt… tůůt… tůůt…*', next: 'hd_noanswer' },
  hd_noanswer: {
    who: AUTO, exitText: 'Zavěsit',
    text: [
      'Pracovník podpory hovor nepřijímá. Pravděpodobná příčina: pracovní vytížení.',
      'Váš požadavek byl automaticky zaevidován pod číslem 4711. Pořadí ve frontě: tři sta dvanáct. Odhadovaný termín vyřešení: příští kvartál.',
      'Osobní návštěvy přijímá IT oddělení v suterénu. Nepřijímá. Děkujeme za trpělivost, kterou jste právě prokázal.',
    ],
    do: (g) => { g.set('helpdesk_done'); g.give('ticket'); g.toast('Získáno: Ticket č. 4711 🎫'); },
    choices: [{ text: 'Poslouchat, jestli to přece jen někdo nezvedne', once: true, reply: 'V pozadí je slyšet cinknutí pingpongového míčku a smích. Pak už jen tón.' }],
  },
};

/** Objednávka květin (vylákání asistentky). via: 'phone' | 'eshop', back: uzel pro návrat. */
const flowerNodes = (via, back) => ({
  flowers: {
    text: via === 'eshop'
      ? 'E-shop „Kytka do 60 minut“. Doručení pouze na recepci. Pro koho?'
      : '„Květinářství Kytka do 60 minut, dobrý den. Doručujeme jen na recepci. Pro koho to bude?“',
    choices: [
      { text: 'Pro asistentku ředitele, Vendulu', next: 'flowers_time' },
      { text: 'Pro paní Zahořklou z HR', once: true, reply: '„Zahořklá? Ta od nás dostává kytku každý rok k výročí. Sama sobě. Nebudeme jí kazit tradici.“' },
      { text: 'Pro ředitele Vránu', once: true, reply: '„Ředitel Vrána má u nás zákaz. Loni nám vrátil kytici, že nemá firemní barvy.“' },
    ],
  },
  flowers_time: {
    text: 'Na kolik hodin to bude? Kurýr ji předá na recepci osobně do ruky.',
    choices: (g) => [9, 10, 11, 13, 14, 15, 16].filter((h) => h >= g.hour + 0.25).map((h) => ({
      text: `Na ${h}:00`,
      do: (g2) => { g2.set('flowers_at', h); g2.advance(5); g2.toast(`💐 Květiny pro Vendulu dorazí na recepci v ${h}:00.`); },
      reply: 'Objednáno. Anonymně. Na kartičce stojí jen „Od obdivovatele z firmy“.',
      next: back,
    })),
  },
});

// ---------------------------------------------------------------------
//  PRACOVNÍ DEN A PORADY
//  Den v týdnu: 1 = pondělí. Porady: út briefing, st brainstorming,
//  čt retrospektiva (9:00–10:00). V pátek paří vyšší management.
// ---------------------------------------------------------------------
const MEET_TYPES = { 2: 'briefing', 3: 'brainstorm', 4: 'retro' };
const MEET_NAMES = { briefing: 'briefing', brainstorm: 'brainstorming', retro: 'retrospektiva' };
const meetingToday = (g) => MEET_TYPES[g.dow] || null;
const partyToday = (g) => g.dow === 5;

/**
 * Rozvrh pracovního dne NPC: příchod (první položka `day`), vlastní body dne,
 * v den porady 8:54–10:00 místo v meetingovce (`meet`), v pátek případně
 * večírek managementu (`party`), odchod domů v `leave`.
 */
function workday({ leave = 18, day, meet, party }) {
  return (g) => {
    let s = (typeof day === 'function' ? day(g) : day).map((e) => ({ ...e }));
    const seat = meetingToday(g) ? meet : partyToday(g) ? party : null;
    if (seat) {
      const from = 8.9, to = partyToday(g) ? 10.5 : 10;
      const sorted = s.slice().sort((a, b) => a.at - b.at);
      const back = sorted.filter((e) => e.at <= to).pop() || sorted[0];
      s = s.filter((e) => e.at < from || e.at > to);
      s.push({ at: from, room: 'meeting', x: seat.x, y: seat.y }, { ...back, at: to });
    }
    s = s.filter((e) => e.at < leave);
    s.push({ at: leave, room: 'home' });
    return s.sort((a, b) => a.at - b.at);
  };
}

/** Texty porad: [kdo, co říká]. Jedna replika každé 4 herní minuty; `null` = dotaz na hráče. */
const MEETINGS = {
  briefing: [
    ['dusan', 'Vítám vás na briefingu. Agenda: shrnutí, výhled a různé. Začneme různým.'],
    ['sarka', 'Zapisuju: zahájeno v 9:00. Pan vedoucí přišel včas. Ostatní také, ale to se nezapisuje.'],
    ['dusan', 'Minulý týden jsme udělali velký krok vpřed. Kterým směrem, ukáže až další kvartál.'],
    ['ludmila', '*vzdychne si* Připomínám, že formulář B-12 stále čeká na schválení formuláře B-11.'],
    ['dusan', 'Výborně. Přesně ten typ proaktivity, který potřebujeme. Zapište to jako quick win.'],
    ['kreativka', 'Klient chce logo víc kulaté. Už je to kruh. Navrhla jsem kouli.'],
    ['dusan', 'Koule! Třetí rozměr! To je škálovatelné myšlení.'],
    null,
    ['dusan', 'Podívejme se na čísla. *ukáže na prázdný flipchart* Jak vidíte, křivka mluví za vše.'],
    ['sarka', 'Zapisuju: křivka mluví za vše.'],
    ['ludmila', 'Videokonference s IT se stále připojuje. Od března.'],
    ['dusan', 'IT je s námi duchem. Tomu se říká hybridní spolupráce.'],
    ['kreativka', 'Můžeme si někdy říct, na jakém projektu vlastně děláme?'],
    ['dusan', 'Skvělá otázka. Vezmeme si ji offline.'],
    ['dusan', 'Shrnuji: synergie roste. Akční kroky rozešlu e-mailem. Zítra brainstorming.'],
  ],
  brainstorm: [
    ['dusan', 'Brainstorming! Žádný nápad není špatný. Kromě těch, které nejsou moje.'],
    ['kreativka', 'Co kdybychom inovovali naši inovaci?'],
    ['dusan', 'Inovace inovace. To je inovace na druhou. Zapište to.'],
    ['sarka', 'Zapisuju: inovace². S horním indexem.'],
    ['ludmila', '*vzdychne si* Na inovace máme formulář I-3. Nikdo ho nikdy nevyplnil.'],
    ['dusan', 'Tak inovujme formulář! Kdo má lepicí papírky?'],
    ['kreativka', 'Lepím na tabuli papírek „Lepit víc papírků“.'],
    null,
    ['dusan', 'Co kdyby náš produkt byl… platforma?'],
    ['ludmila', 'Jaký produkt?'],
    ['dusan', 'Přesně! To je ten disruptivní pohled zvenčí.'],
    ['sarka', 'Zapisuju: produkt – doplnit později.'],
    ['kreativka', 'Tabule je plná. Fotím ji. Tu fotku už nikdy nikdo neotevře.'],
    ['dusan', 'Fantastická energie. Cítíte to? To je synergie. Nebo klimatizace.'],
    ['dusan', 'Děkuji. Nápady vyhodnotíme na zítřejší retrospektivě. Tedy zapomeneme.'],
  ],
  retro: [
    ['dusan', 'Retrospektiva. Podíváme se na to, co se nepovedlo, a přejmenujeme to.'],
    ['ludmila', 'Nepovedlo se dodat nic z toho, co jsme si slíbili v úterý.'],
    ['dusan', 'Tedy: získali jsme cenné learning experience. Zapište.'],
    ['sarka', 'Zapisuju: learning experience, čtrnáct kusů.'],
    ['kreativka', 'Tiskárna tiskne jen tehdy, když se nikdo nedívá.'],
    ['dusan', 'To je příležitost ke zlepšení našeho dívání.'],
    ['ludmila', 'Videokonference s IT se nepřipojila ani dnes.'],
    null,
    ['dusan', 'Co si z tohoto týdne odneseme? Já začnu: odnesu si uznání.'],
    ['kreativka', 'Já si odnesu svůj hrnek. Někdo mi ho pořád bere.'],
    ['ludmila', 'Já si odnesu zápis. Do šanonu. Kde zůstane navždy.'],
    ['dusan', 'Co budeme dělat jinak? Nic. Ale budeme tomu říkat agilně.'],
    ['sarka', 'Zapisuju: agilně nic.'],
    ['dusan', 'Výborná retrospektiva. Navrhuji udělat retrospektivu této retrospektivy.'],
    ['dusan', 'Děkuji. Zítra má poradu vyšší management. Já tam samozřejmě budu. Pravděpodobně.'],
  ],
};

/** Vyhodnocení porady – volá se z onTick. */
function meetingTick(g) {
  const type = meetingToday(g);
  if (!type || g.f('meet_done') === g.day) return;
  const h = g.hour, inRoom = g.room === 'meeting';
  // 9:00 – kdo tu byl dřív, dostane pochvalu
  if (h >= 9 && g.f('meet_started') !== g.day) {
    g.set('meet_started', g.day);
    if (g.f('meet_state') === 'early' && inRoom) {
      g.add('karma'); g.relAdd('dusan', 1); g.set('meet_praised', g.day);
      g.say('Vidím, že někdo tu byl dřív než já. To si zapamatuju. Minimálně do oběda.', 'dusan');
      g.toast('Na poradě jsi byl první. +1 karma');
    }
  }
  // repliky nad hlavami (jedna za 4 herní minuty)
  if (h >= 9 && h < 10) {
    const i = Math.floor((h - 9) * 15), script = MEETINGS[type];
    if (i !== g.f('meet_line') || g.f('meet_line_day') !== g.day) {
      g.set('meet_line', i); g.set('meet_line_day', g.day);
      const ln = script[i];
      if (ln && !(i === 0 && g.f('meet_praised') === g.day)) g.say(ln[1], ln[0]); // pochvalu za včasný příchod nepřepisovat
      else if (ln === null && inRoom && g.f('meet_asked') !== g.day) { g.set('meet_asked', g.day); g.dialog('meeting', 'dusan', type === 'briefing' && g.f('q_onb') === 1 ? 'briefing_onb' : type); }
    }
  }
  // 10:00 – konec; kdo nepřišel, dostane výtku
  if (h >= 10) {
    g.set('meet_done', g.day);
    if (!g.f('meet_state')) {
      const n = (g.f('meet_missed') || 0) + 1;
      g.set('meet_missed', n);
      g.add('karma', -1); g.relAdd('dusan', -1, true);
      if (n >= 3) {
        g.toast('📞 Paní Zahořklá si tě předvolává na personální. Hned.');
        g.set('fired'); g.set('fired_reason', 'meetings');
        return g.endDay();
      }
      g.mail(n === 1
        ? { from: 'Dušan (vedoucí FO)', subj: 'Zpětná vazba: neúčast na poradě', body: `Ahoj,\n\ndneska jsi chyběl na poradě (${MEET_NAMES[type]}, 9:00, zasedačka, 3. patro).\nVnímám to jako příležitost k růstu. Tvému.\n\nÚčast na poradách je povinná. Smysl porad povinný není.\n\nD.\n\nOdesláno z mého mindsetu` }
        : { from: 'Ludmila Zahořklá (HR)', subj: 'DRUHÁ neúčast na poradě', body: 'Zapsala jsem si to. Podruhé.\n\nPři třetí neúčasti si vás předvolám na personální oddělení. To nechcete. Naposledy jsem si někoho předvolala v roce 2019. Byl to stážista č. 7.\n\nL. Zahořklá' });
      g.toast(`Porada skončila bez tebe. −1 karma (${n}. neúčast)`);
    }
  }
}

/** Kolegové sedící na front office (kvůli hromadným změnám vztahů). */
const FRONT = ['franta', 'jitka', 'radim', 'sarka', 'zdenek', 'kreativka'];
/** Otázka „O čem je vlastně tahle práce?“ – dostupná, dokud běží quest Zaškolení. */
const about = (text, reply) => ({ text, if: (g) => g.f('q_onb') === 1, once: true, reply });

/**
 * Hlavní quest 3 – Velký obchodní případ.
 * q_deal: 'pending' → 'called' → 1 (sháníš Frantovy maily) → 2 (poptávka je u tebe, subquest „Zjistit cenu Pterodaktylu“)
 * Cesta A (Frantův počítač): rep_smoke_asked → gossip (Ludmila v kuchyňce) → rep_scene (cigareta s Navrátilem)
 *   → rep_friend / rep_bailed → šroubovák → šuplík → plakát (heslo „biceps“) → Frantův e-mail.
 * Cesta B (IT): it_incident → bulb_task → bulb_shelf_checked → know_rep_pass → bulb_ordered → invoice
 *   → floor_ucetni → inv_queue → boban_food_req → invoice_paid → balíček → bulb_fixed.
 */
const POPTAVKA = {
  from: 'Ing. Kalous (Kalous & syn s.r.o.)',
  subj: 'Poptávka služeb Corpora pro celou síť našich poboček',
  body: 'Dobrý den,\n\nnaše společnost Kalous & syn provozuje síť poboček po celé republice. Pro celou síť poptáváme 1 000 ks Pterodaktylu.\n\nRádi bychom věděli, jakou cenu a jakou slevu nám při tomto objemu dokážete nabídnout. Podle toho se rozhodneme, zda Pterodaktyl koupíme od společnosti Corpora, nebo od konkurenční společnosti Pocora.\n\nDěkujeme za rychlou odpověď.\n\nS pozdravem\nIng. Kalous\nnákup, Kalous & syn s.r.o.',
};
/** Poptávka se dostala do hráčovy pošty (z Frantova počítače, nebo ji přeposlalo IT). */
const dealForward = (g, via) => {
  if (g.f('q_deal') !== 1) return;
  g.set('q_deal', 2); g.set('deal_via', via);
  g.mail(via === 'it'
    ? { from: 'IT oddělení', subj: 'FW: ' + POPTAVKA.subj, body: 'Posíláme, co jsi chtěl. Kytky děkujou.\n\n— IT (odpověď napsala AI)\n\n-------- Přeposlaná zpráva --------\nOd: ' + POPTAVKA.from + '\n\n' + POPTAVKA.body }
    : { from: 'Franta (přeposláno)', subj: 'FW: ' + POPTAVKA.subj, body: '-------- Přeposlaná zpráva --------\nOd: ' + POPTAVKA.from + '\n\n' + POPTAVKA.body });
  g.toast('Poptávka je ve tvém Outlooku. Nový úkol: zjistit cenu Pterodaktylu.');
};
/** IT dostalo novou zářivku: lampa svítí a poptávku přepošlou. */
const itBulbFix = (g) => {
  g.take('package'); g.set('bulb_fixed');
  ['ajtak', 'kaja', 'mirek', 'sam', 'vitek'].forEach((id) => g.relAdd(id, 1, true));
  dealForward(g, 'it');
};
/** Volby u každého ajťáka (cesta B). */
const IT_DEAL = [
  { text: 'Psal vám Dušan, že mi máte přeposlat maily od Franty?', if: (g) => g.f('q_deal') === 1 && !g.f('it_incident'), do: (g) => g.set('it_incident'),
    reply: '*koukne do mailu* Dušan? Jo, něco psal. Ale teď fakt nemůžem. Řešíme bezpečnostní incident. Rozbila se žárovka v lampě na… bazalku.' },
  { text: 'Můžu vám s výměnou pomoct.', if: (g) => g.f('q_deal') === 1 && g.f('it_incident') && !g.f('bulb_task'), do: (g) => g.set('bulb_task'),
    reply: 'Fakt? Když seženeš novou zářivku, přepošlem ti ty maily z Frantova počítače. Ale spěchej. Kytky nerostou.' },
  { text: 'Nesu novou zářivku.', if: (g) => g.has('package'), do: (g) => itBulbFix(g),
    reply: '*Vítek ji vytrhne z krabice a běží ke skříni* Světlo! Ony žijou! …Dobře, slib je slib. Poptávka od Franty letí k tobě.' },
];
/** Zářivku jde ajťákům předat i přímo z inventáře. */
const itOnItem = (g, item) => { if (item !== 'package') return false; itBulbFix(g); g.say('Světlo! Ony žijou! Poptávka od Franty letí k tobě.', 'vitek'); return 'keep'; };

/** Boban dostal jídlo: přednostně proplatí fakturu a zboží je hned na cestě. */
const bobanPays = (g) => {
  if (g.f('invoice_paid')) return;
  g.take('food'); g.take('invoice'); g.set('invoice_paid'); g.relAdd('boban', 2, true);
  g.toast('Faktura proplacena. Na recepci čeká balíček 🎁');
};

/** Kdo může hráči ukázat cestu do účtárny (odemkne 4. patro). */
const whereAccounting = (reply) => ({
  text: 'Kde najdu účetní?', if: (g) => !g.f('floor_ucetni') && (g.has('invoice') || g.f('invoice_taken') || g.f('bulb_ordered')),
  do: (g) => { g.set('floor_ucetni'); g.toast('Odemčeno: 4. patro – účtárna'); }, reply,
});

/** Časové okno, kdy je postava jinde (drby v kuchyňce, cigareta s opravářem). Platí jen v daný den. */
const windowed = (base, getWin) => (g) => {
  let s = (typeof base === 'function' ? base(g) : base).map((e) => ({ ...e }));
  const w = getWin(g);
  if (!w || !(w.to > w.from) || !s.length) return s;
  const sorted = s.slice().sort((a, b) => a.at - b.at);
  const back = sorted.filter((e) => e.at <= w.to).pop() || sorted[0];
  s = s.filter((e) => e.at < w.from || e.at > w.to);
  s.push({ at: w.from, ...w.place }, { ...back, at: w.to });
  return s.sort((a, b) => a.at - b.at);
};
/** Ludmila a kolegové z front office drbou Dušana v kuchyňce. */
const gossipWin = (place) => (g) => (g.f('gossip_day') === g.day ? { from: g.f('gossip_from'), to: g.f('gossip_until'), place } : null);
/** Opravář Navrátil na cigaretě v kuřárně. */
const smokeWin = (g) => (g.f('smoke_day') === g.day ? { from: g.f('smoke_from'), to: g.f('smoke_until'), place: { room: 'kurarna', x: 700, y: 480 } } : null);
/** Opravář je v budově, dokud hráč shání Frantovy maily. */
const repairing = (g) => g.f('q_deal') === 1;

/** Běžný pracovní den Franty (bez sick day). */
const frantaDay = workday({
  leave: 17,
  day: [
    { at: 8, room: 'office', x: 2150, y: 490 },
    { at: 10, room: 'home' },
    { at: 11.5, room: 'office', x: 2150, y: 490 },
    { at: 14, room: 'home' },
    { at: 15.5, room: 'office', x: 2150, y: 490 },
  ],
  meet: { x: 900, y: 450 },
});

const GAME_DATA = {
  title: 'CORPORA',
  subtitle: 'Kancelářská adventura o přežití prvního pracovního dne',
  company: 'Corpora a.s.',
  start: { room: 'recepce', x: 260, y: 470 },
  floors: FLOORS,
  liftMusic: 'Z reproduktoru hraje panflétna verze „Eye of the Tiger“.',
  liftAllButtons: 'Výtah se urazil a pět vteřin nic nedělá. Pak to přejde. Jako šéfovi.',
  liftSameFloor: 'Tady už jsi. Výtah to ví. A trochu se ti směje.',
  dayStart: 7,       // od kdy se počítá čas (nejdřívější příchod – ranní ptáče)
  firstDayStart: 8,  // první den nastupuje hráč v 8:00
  /** V kolik hráč přijde do práce (od druhého dne podle perku). Sova občas zaspí. */
  startHour: (g) => {
    if (g.perk('ranni')) return 7;
    if (g.perk('sova') && Math.random() < 0.45) { g.set('overslept', g.day); return 9.5; }
    return 8;
  },
  /** V kolik hráči končí pracovní den: sova zůstává přesčas do 20:00. */
  dayEnd: (g) => (g.perk('sova') ? 20 : 18),
  exitDoor: 'main_door', // kudy NPC přicházejí a odcházejí
  skipWeekends: true,    // po pátku následuje pondělí
  /**
   * Kam hráče pustí výtah. Vrací true, nebo důvod, proč ne.
   * Bez ohlášení na recepci nikam; bez karty jen na personální; vedení až na pozvání.
   */
  floorAccess(g, room) {
    if (room === 'recepce') return true;
    if (!g.f('met_dana')) return 'Tlačítka jsou mrtvá. Od recepce se ozve: „Haló! Nejdřív se ohlásit!“';
    if (!g.has('badge')) return room === 'hr' ? true : 'Bez zaměstnanecké karty je výtah odblokovaný jen do 1. patra, na personální.';
    if (room === 'ucetni' && !g.f('floor_ucetni')) return 'Čtečka pípne červeně: „ÚČTÁRNA – PŘÍSTUP JEN PRO OPRÁVNĚNÉ“. Kdo tě sem pustí, to musíš zjistit.';
    if (room === 'boss_ante' && !g.f('ceo_access')) return 'Čtečka pípne červeně: „VEDENÍ – VSTUP POUZE NA POZVÁNÍ“. Tvoje karta sem neplatí.';
    return true;
  },

  player: {
    name: 'José Ernando', // výchozí jméno – hráč si ho zadá při nové hře
    role: 'Nováček na front office',
    look: { skin: '#e8b98f', hair: '#2b1d14', hairStyle: 'short', shirt: '#ffffff', jacket: '#2f3e5c', pants: '#2a2f3a', tie: '#b8323a', shoes: '#1a1a1a' },
    speed: 230,
  },

  // ---------------------------------------------------------------
  //  STATY – zobrazují se v HUD jako lišty (0–100)
  // ---------------------------------------------------------------
  stats: [
    { id: 'energy', name: 'Energie', icon: '⚡', color: '#f2c14e' },
    { id: 'stress', name: 'Stres', icon: '😬', color: '#e74c3c' },
  ],
  startStats: { energy: 75, stress: 15 },

  // ---------------------------------------------------------------
  //  PERKY – získávají se ve vstupním dotazníku u Ludmily.
  //  Perky se stejnou `group` se navzájem vylučují.
  // ---------------------------------------------------------------
  perks: {
    ranni: { name: 'Ranní ptáče', icon: '🌅', group: 'chrono', desc: 'Ráno ti energie ubývá pomaleji, odpoledne rychleji. Ranní káva je nejlepší.' },
    sova: { name: 'Sova', icon: '🦉', group: 'chrono', desc: 'Ráno se rozjíždíš pomalu, odpoledne jsi ve formě. Ajťáci tě chápou.' },
    nekurak: { name: 'Nekuřák', icon: '🚭', group: 'smoke', desc: 'Energie ti ubývá o něco pomaleji a nehrozí abstinence.' },
    kurak: { name: 'Kuřák', icon: '🚬', group: 'smoke', desc: 'Pauza za budovou sníží stres a dozvíš se drby. Bez cigarety stres roste.' },
  },

  // ---------------------------------------------------------------
  //  PŘEDMĚTY v inventáři
  // ---------------------------------------------------------------
  items: {
    badge: { name: 'Zaměstnanecká karta', icon: '🪪', desc: 'Fotka vypadá jako z policejní kartotéky.' },
    mug: { name: 'Prázdný hrnek', icon: '🍵', desc: 'Nápis „Nejlepší zaměstnanec“. Ironie.' },
    coffee: { name: 'Hrnek kafe', icon: '☕', desc: 'Horké, černé, firemní. Chutná jako porada.' },
    water: { name: 'Kelímek vody', icon: '🥛', desc: 'Voda z barelu. Údajně z pramene.' },
    chocolate: { name: 'Čokoláda z HR', icon: '🍫', desc: 'Z šuplíku paní Zahořklé. Hořká. Jako ona.' },
    report: { name: 'Čtvrtletní report', icon: '📄', desc: '27 stran grafů, které rostou. Hlavně ty grafy.' },
    ticket: { name: 'Ticket č. 4711', icon: '🎫', desc: 'Číslo požadavku z helpdesku. Pořadí ve frontě: 312. Odhad vyřešení: příští kvartál.' },
    photo: { name: 'Fotka šéfa IT', icon: '🖼️', desc: 'Radek Šváb, zaměstnanec měsíce od března 2019. Neusmívá se. Nikdy.' },
    cardboard: { name: 'Karton', icon: '📦', desc: 'Velký karton od tiskárny, která se nikdy nevybalila.' },
    lighter: { name: 'Zapalovač', icon: '🔥', desc: 'Levný plastový zapalovač s logem pumpy u dálnice. Od pana Nováka. Má jich dvacet.' },
    screwdriver: { name: 'Šroubovák', icon: '🪛', desc: 'Šroubovák z Navrátilovy bedny. Páčidlo to není, ale na šuplík to stačí.' },
    arnold: { name: 'Plakát Arnolda Schwarzeneggera', icon: '🖼️', desc: 'Z Frantova šuplíku. Arnold ve fitness póze, něco je na něm zakroužkované.', detail: 'arnold' },
    invoice: { name: 'Faktura za zářivku', icon: '🧾', desc: 'ElektroPajzl s.r.o. – 1× zářivka 120 cm (pěstební spektrum). K proplacení v účtárně.' },
    food: { name: 'Krabička s řízkem', icon: '🍱', desc: 'Z lednice v kuchyňce. Na víčku: „VENDULA – NESAHAT“. Pro dobrou věc.' },
    package: { name: 'Balíček se zářivkou', icon: '🎁', desc: 'Zářivka 120 cm. Na dodejce třikrát „URGENTNÍ“. Pro IT.' },
    cigarettes: { name: 'Krabička cigaret', icon: '🚬', desc: 'Polovina krabičky. Varování na obalu je delší než tvoje pracovní smlouva.' },
    locker_key: { name: 'Klíček od skříňky', icon: '🔑', desc: 'Malý klíček s přívěskem „SKŘÍŇKA – V.“. Cítíš se provinile už teď.' },
    bra: { name: 'Podprsenka', icon: '👙', desc: 'Předmět, kvůli kterému se nikdy nebudeš moct podívat do očí nikomu z 2. patra.' },
  },

  // ---------------------------------------------------------------
  //  MÍSTNOSTI
  //  Dveře = objekt typu 'door' s `to: 'idMistnosti'`.
  //  Výtah = objekt s `links: [...]` (kam vede) a dialogem s volbou patra.
  //  Volitelně: outdoor (venku), flicker (blikající zářivky).
  // ---------------------------------------------------------------
  rooms: {
    // ===================== PŘÍZEMÍ =====================
    recepce: {
      name: 'Recepce · přízemí',
      width: 1600,
      ambience: ['lobby', 'hvac'],
      wall: { color: '#e4e0ea', trim: '#c4bccf' },
      floor: { type: 'wood', color: '#a47b55', color2: '#93694a' },
      objects: [
        { id: 'main_door', type: 'door', x: 170, y: 300, name: 'Hlavní vchod', sign: 'VCHOD', color: '#5d7b8c', glass: true, verb: 'Použít', dialog: 'exit' },
        { type: 'poster', x: 400, y: 225, lines: ['VIZE 2030', 'Být lídrem', 'v něčem'], color: '#4a235a' },
        lift('recepce', 700),
        { type: 'clock', x: 545, y: 150 },
        // Zeď slávy: zaměstnanci měsíce
        { type: 'sign', x: 1070, y: 160, w: 330, text: 'ZAMĚSTNANEC MĚSÍCE', color: '#8a6a1a', name: 'Zeď slávy', look: 'Zeď slávy. Za posledních pět let tu visí šest „zaměstnanců“. Dva z nich nejsou lidi.' },
        { type: 'portrait', x: 870, y: 270, label: 'ING. VRÁNA', skin: '#eab896', hair: '#9a9a9a', shirt: '#1d1d22', tie: '#d4af37', name: 'Portrét: Ing. Vrána', look: 'Ředitel Vrána. Zaměstnanec měsíce leden, únor, březen… posledních 37 měsíců. Nominoval se sám.' },
        { id: 'portrait_it', type: 'portrait', x: 950, y: 270, label: 'R. ŠVÁB – IT', skin: '#f0c8a0', hair: '#3b2a1f', shirt: '#2d2d2d', glasses: true, empty: (g) => g.f('photo_taken'), name: 'Portrét: Radek Šváb (IT)', verb: 'Prohlédnout',
          onUse: (g) => {
            if (g.f('photo_taken')) return g.say('Prázdný rámeček. Radek by si to nezasloužil. Nebo jo.');
            if (!g.f('scanner_tried')) return g.say('Radek Šváb, vedoucí IT. Zaměstnanec měsíce březen 2019. Na fotce se neusmívá. Asi to má v popisu práce.');
            g.set('photo_taken'); g.give('photo'); g.toast('Získáno: Fotka šéfa IT 🖼️');
            g.say('Obličej, který zná každý skener v budově. Vyndáš fotku z rámečku. Pardon, Radku.');
            if (g.npcRoom('dana') === 'recepce') g.say('Já nic neviděla. Monitoruju vstupní prostory, ne zdi.', 'dana');
          } },
        { type: 'portrait', x: 1030, y: 270, label: 'L. ZAHOŘKLÁ', skin: '#efc3a4', hair: '#7b6a5a', shirt: '#8a6f9e', glasses: true, name: 'Portrét: Ludmila Zahořklá', look: 'Ludmila Zahořklá, březen 1998. Jediný měsíc, kdy byl ředitel na dovolené. Na fotce se skoro usmívá.' },
        { type: 'portrait', x: 1110, y: 270, label: 'KÁVOVAR', thing: 'coffee', name: 'Portrét: Kávovar', look: 'Kávovar z kuchyňky, červenec 2022. Nejvíc odpracovaných hodin, nikdy si nestěžoval. Pak se porouchal a dostal výtku.' },
        { type: 'portrait', x: 1190, y: 270, label: 'F. BOHOUŠ', thing: 'plant', name: 'Portrét: Fíkus Bohouš', look: 'Fíkus Bohouš, srpen 2021. Nominace od Kreativky, schváleno jednomyslně (jedním hlasem).' },
        { type: 'portrait', x: 1270, y: 270, label: 'STÁŽISTA Č. 7', skin: '#f5d0b5', hair: '#c9a36b', shirt: '#7fa7c9', name: 'Portrét: Stážista č. 7', look: 'Stážista č. 7, září 2019. V říjnu 2019 sešel do sklepa pro toner. Od té doby ho nikdo neviděl.' },
        { id: 'door_kurarna', type: 'door', x: 1420, y: 300, name: 'Zadní dveře (kuřárna)', sign: 'ZA BUDOVU', to: 'kurarna', verb: 'Jít', color: '#7f8790',
          locked: (g) => (!g.f('met_dana') ? 'Recepční na mě volá: „Haló! Kam jdete? Nejdřív se ohlásit!“' : false) },
        { type: 'plant', x: 540, y: 365, name: 'Kytka', look: 'Kytka s cedulkou „Zalévá jen Dana“.' },
        { type: 'reception', x: 1010, y: 485, logo: 'CORPORA a.s.', name: 'Recepce', pc: 'dana', look: 'Recepce. Zvoneček je přilepený, aby nikdo nezvonil.' },
        { type: 'bench', x: 400, y: 620, name: 'Lavička', look: 'Lavička pro návštěvy. Naposledy tu někdo seděl v roce 2019.' },
        { type: 'plant', x: 1550, y: 660, big: true },
      ],
    },

    kurarna: {
      name: 'Za budovou · kuřárna',
      width: 1280,
      ambience: ['outdoor'],
      outdoor: true,
      wall: { color: '#9c5a3c', trim: '#6d6d6d', bricks: true },
      floor: { type: 'tiles', color: '#8d9196', color2: '#858a8f' },
      objects: [
        { id: 'door_k_recepce', type: 'door', x: 200, y: 300, name: 'Zpět do budovy', sign: 'CORPORA a.s.', to: 'recepce', verb: 'Jít', color: '#7f8790' },
        { type: 'sign', x: 640, y: 175, w: 210, text: 'KUŘÁCKÁ ZÓNA', name: 'Cedule', look: 'Kuřácká zóna. Dva metry čtvereční svobody.' },
        { id: 'door_k_ulicka', type: 'fencegate', x: 960, y: 300, name: 'Za budovu', label: 'ZA BUDOVU', to: 'ulicka', verb: 'Jít' },
        { id: 'ashtray', type: 'ashtray', x: 560, y: 420, name: 'Popelník', verb: 'Použít', stand: { x: 612, y: 436 }, onUse: (g) => {
          if (g.perk('kurak')) {
            if (!g.has('lighter')) { g.mod('stress', 3); return g.say('Sakra, zapomněl jsem doma zapalovač.'); }
            g.advance(10); g.mod('stress', -25); g.mod('energy', 5); g.set('last_smoke', g.hour);
            return g.say('Dlouhý potah. Svět je na chvíli tichý. Pak si vzpomeneš na report.');
          }
          if (g.perk('nekurak')) return g.say('Popelník. Voní to tu jako hospoda v roce 1999. Ne, díky.');
          g.say('Kouřím vůbec? To se asi dozvím až ve vstupním dotazníku.');
        } },
        { type: 'bench', x: 760, y: 470, name: 'Lavička', verb: 'Sednout si', onUse: (g) => {
          g.advance(10); g.mod('stress', -8);
          g.say('Sedíš za budovou a koukáš na kontejner. Zen.');
        } },
        { id: 'paperbin', type: 'dumpster', x: 1110, y: 410, name: 'Kontejner na papír', label: 'PAPÍR', onUse: (g) => {
          // karton jde vzít až poté, co hráč prozkoumal vyústění ventilační šachty
          if (g.f('saw_ventout') && !g.has('cardboard') && !g.f('cardboard_in')) {
            g.give('cardboard'); g.toast('Získáno: Karton 📦');
            return g.say('Mezi papíry trčí velký karton od tiskárny. Tiskárna se nikdy nevybalila. Karton ano. Bereš ho, člověk nikdy neví.');
          }
          g.say('Kontejner na papír. Plný loňských strategií a jedné letošní.');
        } },
        { type: 'bin', x: 320, y: 470 },
        { type: 'plant', x: 1220, y: 660, name: 'Plevel', look: 'Jediná zeleň za budovou. Roste z popela. Respekt.' },
      ],
    },

    // ===================== 1. PATRO =====================
    hr: {
      name: 'Personální oddělení · 1. patro',
      width: 1280,
      ambience: ['fluoro', 'hvac'],
      flicker: true,
      wall: { color: '#e8dcc0', trim: '#c9b98f' },
      floor: { type: 'carpet', color: '#8a8d91', color2: '#7f8287' },
      objects: [
        lift('hr', 150),
        { type: 'certificate', x: 330, y: 205, label: 'ISO 9001', name: 'Certifikát', look: 'ISO 9001. Vyhráno v roce 1998 za nejpečlivěji založený šanon.' },
        { type: 'certificate', x: 415, y: 222, label: 'DIPLOM', name: 'Diplom', look: '„Za 25 let věrnosti firmě – L. Zahořklá“. Pod tím někdo připsal tužkou: „a ještě nekončí“.' },
        { type: 'poster', x: 590, y: 228, lines: ['KVALITA', 'je naše priorita', '(1994)'], color: '#008080', accent: '#ff69b4', name: 'Plakát', look: 'Motivační plakát z roku 1994. Je starší než polovina zaměstnanců.' },
        { id: 'board', type: 'noticeboard', x: 850, y: 240, name: 'Nástěnka', verb: 'Číst', dialog: 'board' },
        { type: 'window', x: 1080, y: 235 },
        { type: 'chair', x: 560, y: 416, color: '#6d4c41' },
        { id: 'ludmila_desk', type: 'desk', x: 560, y: 470, name: 'Stůl paní Zahořklé', verb: 'Prohledat', papers: true, mug: '#8a6f9e', screen: 'work',
          onUse: (g) => {
            if (g.npcRoom('ludmila') === 'hr') return g.say('Šuplík paní Zahořklé. Ludmila mě probodává pohledem. Radši ne.');
            if (!g.f('choco_taken')) { g.set('choco_taken'); g.give('chocolate'); g.toast('Získáno: Čokoláda z HR 🍫'); return g.say('V šuplíku je čokoláda a lísteček „Nesahat. Vím, kdo jsi.“ … Vzal jsem ji. Nebo zachránil?'); }
            g.say('V šuplíku zůstal jen lísteček. A výčitky.');
          } },
        { id: 'ludmila_pc', type: 'hotspot', x: 560, y: 471, name: 'Počítač paní Zahořklé', verb: 'Použít', pc: 'ludmila', stand: { x: 560, y: 525 } },
        { type: 'chair', x: 870, y: 428 },
        { id: 'oldpc', type: 'desk', x: 870, y: 480, crt: true, screen: 'dos', name: 'Starý počítač', verb: 'Použít', dialog: 'oldpc' },
        { type: 'sparks', x: 870, y: 396, on: (g) => g.npcRoom('navratil') === 'hr' },
        { id: 'toolbox', type: 'toolbox', x: 1060, y: 580, screwdriver: (g) => !g.f('screwdriver_taken'), name: 'Bedna s nářadím', verb: 'Prohrabat', onUse: (g) => {
          if (!g.npcRoom('navratil') || g.npcRoom('navratil') === 'home') return g.say('Prázdné místo, kde stávala bedna s nářadím.');
          if (g.f('screwdriver_taken')) return g.say('Kladivo, klíče, izolepa. Nic, co by se hodilo na šuplík.');
          if (g.npcRoom('navratil') === 'hr' && !g.f('rep_friend')) return g.say('Na to nehrab! To je moje nářadí.', 'navratil');
          g.set('screwdriver_taken'); g.give('screwdriver');
          if (g.npcRoom('navratil') === 'hr') return g.say('Půjč si, co chceš. Ale jmenuje se to Navrátil.', 'navratil');
          g.say('Sakra, páčidlo ani šperhák tady nejsou. Tak vezmu aspoň šroubovák.');
        } },
        { type: 'desk', x: 330, y: 610, screen: 'off', name: 'Prázdný stůl', look: 'Třetí stůl. Prý tu sedí „nový kolega“ už od roku 2021. Ještě nenastoupil.' },
        { id: 'hrcoffee', type: 'coffee', x: 700, y: 372, name: 'Kávovar HR', verb: 'Použít', dialog: 'hrcoffee', display: 'POUZE PRO HR' },
        { type: 'cabinet', x: 1210, y: 340, name: 'Skříň s dokumenty', look: 'Šanony „Směrnice 1/1997“ až „Směrnice 412/2024“. Směrnice 87 ruší směrnici 86. Směrnice 88 ruší směrnici 87.' },
        { type: 'plant', x: 60, y: 660, name: 'Kytka', look: 'Kytka, která přežila tři reorganizace. Má víc odpracovaných let než ty.' },
        { type: 'bin', x: 680, y: 482 },
      ],
    },

    // ===================== 2. PATRO =====================
    // Chodba ke kuchyňce (vchází se z front office): dveře na front office | automat | kuchyňka
    corridor: {
      name: 'Chodba ke kuchyňce · 2. patro',
      width: 1600,
      ambience: ['hvac', 'vending'],
      wall: { color: '#e4e0ea', trim: '#c4bccf' },
      floor: { type: 'wood', color: '#a47b55', color2: '#93694a' },
      objects: [
        { id: 'door_c_office', type: 'door', x: 200, y: 300, name: 'Front office', sign: 'FRONT OFFICE', to: 'office', verb: 'Jít', color: '#6f8fa8', glass: true },
        { type: 'poster', x: 430, y: 225, lines: ['TEAMWORK', 'makes the', 'dream work'], color: '#8e2b2b' },
        { type: 'window', x: 720, y: 235 },
        { type: 'clock', x: 960, y: 150 },
        { id: 'door_c_kitchen', type: 'door', x: 1250, y: 300, name: 'Kuchyňka', sign: 'KUCHYŇKA', to: 'kitchen', verb: 'Jít', color: '#6f8fa8', glass: true },
        { type: 'noticeboard', x: 1460, y: 240, name: 'Nástěnka', look: '„Myčku vyndává ten, kdo ji naposledy viděl plnou.“ Zatím ji nikdo plnou neviděl. Pod tím: „Kdo si půjčil hasicí přístroj, vraťte ho. — Údržba“.' },
        { type: 'plant', x: 560, y: 365, name: 'Kytka', look: 'Kytka s cedulkou „Zalévá jen Dana“. Dana je v přízemí. Kytka to ví.' },
        { id: 'vending', type: 'vending', x: 1010, y: 390, name: 'Automat na sladkosti', verb: 'Použít', dialog: 'vending' },
        { type: 'bench', x: 420, y: 620, name: 'Lavička', look: 'Lavička u automatu. Čeká se tu na kafe, na zpětnou vazbu a na důchod.' },
        { type: 'plant', x: 1550, y: 660, big: true },
      ],
    },

    // FRONT OFFICE – výtah ústí přímo sem. Zleva doprava:
    // tvůj stůl | výtah | tiskárna | stoly kolegů | dveře ke kuchyňce | prosklená kukaň vedoucího (vpravo)
    office: {
      name: 'Front office · 2. patro',
      width: 3160,
      ambience: ['hvac', 'keyboards'],
      wall: { color: '#dfe3e8', trim: '#c7ced6' },
      floor: { type: 'carpet', color: '#5d6d7e', color2: '#566575' },
      objects: [
        // --- na zdi ---
        { type: 'window', x: 260, y: 235 },
        { type: 'poster', x: 520, y: 225, lines: ['SYNERGIE', 'Společně dosáhneme', 'více za méně'], color: '#1f3a5f', icon: 'mountain' },
        { type: 'window', x: 800, y: 235, blinds: true },
        { type: 'clock', x: 1010, y: 150, name: 'Hodiny', look: (g) => `Hodiny ukazují ${g.timeStr}. Ručičky se hýbou podezřele pomalu.` },
        lift('office', 1150),
        { type: 'calendar', x: 1322, y: 250, name: 'Kalendář', look: (g) => `${g.dayName}. Do pátku zbývá ${Math.max(0, 5 - ((g.day - 1) % 7))} dní. Věčnost.` },
        { type: 'whiteboard', x: 1490, y: 255, name: 'Tabule', lines: ['SPRINT 47', '- refaktor refaktoru', '- meeting o meetinzích', 'DEADLINE: VČERA'], look: 'Na tabuli někdo dopsal: „Pomoc“. Pak to někdo jiný přeškrtl.' },
        { type: 'window', x: 1820, y: 235 },
        { id: 'door_corridor', type: 'door', x: 2060, y: 300, name: 'Chodba ke kuchyňce', sign: 'KUCHYŇKA →', to: 'corridor', verb: 'Jít', color: '#6f8fa8', glass: true },
        // prosklená kukaň vedoucího: přes sklo je vidět dovnitř, dokud Dušan nezatáhne žaluzie
        { id: 'booth_glass', type: 'glasswall', x: 2560, y: 300, w: 500, shows: 'dusan', interior: 'booth', label: 'VEDOUCÍ FRONT OFFICE',
          blinds: (g) => g.hour < (g.f('dusan_blinds_until') || 0),
          name: 'Kukaň vedoucího', verb: 'Dívat se', look: (g) => {
            if (g.hour < (g.f('dusan_blinds_until') || 0)) return 'Žaluzie jsou zatažené. Zevnitř je slyšet: „Ano! Synergie! Deleguju!“ A pak dlouhé ticho. A pak zvuk pasiánsu.';
            if (g.npcRoom('dusan') === 'dusan') return 'Dušan sedí v kukani a tváří se zaneprázdněně. Na monitoru má něco zeleného. Vypadá to jako pasiáns.';
            return 'Prázdná kukaň. Na tabuli stojí „FEEDBACK“. Na židli visí sako, aby to vypadalo, že Dušan je někde poblíž.';
          } },
        { id: 'door_dusan', type: 'door', x: 2950, y: 300, name: 'Kancelář vedoucího', sign: 'DUŠAN', to: 'dusan', verb: 'Jít', color: '#8fb3c9', glass: true },

        // --- nábytek ---
        { type: 'cooler', x: 120, y: 350, name: 'Barel s vodou', onUse: (g) => {
          if (g.has('water')) return g.say('Jeden kelímek stačí. Je tu i ekologická politika. Někde.');
          g.give('water'); g.say('Bublá to. Kelímek vody, prosím.');
        } },
        { id: 'plant1', type: 'plant', x: 70, y: 670, big: true, name: 'Firemní fíkus', wilted: (g) => !g.f('watered'), onUse: (g) => {
          if (g.f('watered')) return g.say('Fíkus Bohouš vypadá spokojeně. Aspoň někdo.');
          if (g.has('water')) { g.take('water'); g.set('watered'); g.add('karma'); g.mod('stress', -5); g.toast('Fíkus zalit. +1 karma 🌱'); return g.say('Tak, Bohouši. Pij.'); }
          g.say('Fíkus vypadá žíznivě. Barel s vodou je kousek odsud.');
        } },
        // tvůj stůl: počítač chce heslo, po zadání úkolu od ředitele dostane modrou smrt
        { type: 'chair', x: 400, y: 416 },
        { id: 'mydesk', type: 'desk', x: 400, y: 470, name: 'Tvůj počítač', verb: 'Použít', papers: true, stand: { x: 400, y: 520 }, pc: 'player', pcIf: (g) => g.f('pc_fixed'),
          screen: (g) => (!g.f('pc_fixed') ? 'bsod' : g.f('report_written') ? 'report' : 'work'), dialog: 'pc' },
        { id: 'myphone', type: 'phone', x: 462, y: 471, name: 'Pevná linka', verb: 'Zvednout', dialog: 'phone', stand: { x: 470, y: 525 } },
        { type: 'bin', x: 520, y: 482, name: 'Koš', look: 'Koš plný papírových kelímků a zmačkaných motivačních e-mailů.' },
        { type: 'flipchart', x: 650, y: 372, name: 'Flipchart', lines: ['Q3 CÍLE:', '↑ synergie', '↑ engagement', '↓ náklady (na nás)'], chart: true,
          look: 'Flipchart z poslední porady. Graf ukazuje růst. Čeho, to nikdo neví.' },
        { type: 'chair', x: 920, y: 416, color: '#c0563f' },
        { type: 'desk', x: 920, y: 470, name: 'Stůl Kreativky', verb: 'Počítač', pc: 'bara', screen: 'design', lamp: true, toy: true, mug: '#ff6f61',
          look: 'Na stole je 14 odstínů béžové na vzorníku. Prý se liší.' },
        { type: 'plant', x: 1080, y: 362, name: 'Kytka', look: 'Umělá kytka. Jediná věc v kanceláři, která neumře.' },
        { id: 'printer', type: 'printer', x: 1330, y: 382, name: 'Tiskárna',
          jam: (g) => g.f('print_sent') && !g.f('printer_fixed'),
          paperOut: (g) => g.f('printer_fixed') && !g.f('report_taken'),
          onUse: (g) => {
            if (g.f('print_sent') && !g.f('printer_fixed')) { g.mod('stress', 5); return g.say('Bliká: „ZASEKNUTÝ PAPÍR V ZÁSOBNÍKU C“. Tahle tiskárna má jen zásobníky A a B.'); }
            if (g.f('printer_fixed') && g.f('print_sent') && !g.f('report_taken')) { g.give('report'); g.set('report_taken'); g.toast('Získáno: Čtvrtletní report 📄'); return g.say('Report je ještě teplý. Voní tonerem a úspěchem.'); }
            g.say('Tiskárna. Tiskne jen tehdy, když se nedíváš.');
          } },
        { type: 'stool', x: 1340, y: 565, color: '#4a6fa5' }, { type: 'stool', x: 1460, y: 565, color: '#4a6fa5' },
        { type: 'table', x: 1400, y: 630, w: 240, name: 'Zasedací stolek', laptop: true, look: 'Stolek na „rychlé sync-upy“. Nejkratší proběhl za 2 hodiny.' },
        { type: 'chair', x: 1600, y: 428 },
        { type: 'desk', x: 1600, y: 480, w: 250, monitors: 3, name: 'Stůl Ajťáka', verb: 'Počítač', pc: 'ondra_up', screen: ['code', 'code', 'work'], mug: '#333',
          look: 'Tři monitory, nikdo u nich. Cedulka: „NEPTEJ SE. Jsem ve sklepě. Tam se taky neptej.“' },
        { type: 'server', x: 1830, y: 380, name: 'Server', look: 'Server „PROD-01“. Je přilepený izolepou. Neodlepovat.' },
        // kolegové z front office (každý má stůl s počítačem)
        { type: 'chair', x: 2040, y: 428, color: '#16a085' },
        { type: 'desk', x: 2040, y: 480, name: 'Stůl Franty', verb: 'Počítač', pc: 'franta', screen: 'work', mug: '#1abc9c', toy: true,
          look: 'Proteinový šejkr, gripper na předloktí a diář plný „schůzek s klienty“.' },
        { id: 'franta_drawer', type: 'hotspot', x: 2100, y: 481, w: 50, h: 70, name: 'Šuplík Frantova stolu', verb: 'Prozkoumat',
          look: (g) => (g.f('drawer_open') ? 'Vypáčený šuplík. Zbyla v něm jen proteinová tyčinka z roku 2019.' : 'Zamčený šuplík. Na zámku je nálepka „MOJE“.'),
          onItem: (g, item) => {
            if (item !== 'screwdriver' || g.f('drawer_open')) return false;
            g.set('drawer_open'); g.give('arnold'); g.advance(5);
            g.say('Krk, krk… a je to. V šuplíku je srolovaný plakát. Arnold.');
            return true;
          } },
        { type: 'bookshelf', x: 2210, y: 334, name: 'Knihovna', look: 'Knihy „Agilně za 5 minut“, „Kdo mi ukradl sýr“ a 40 šanonů nadepsaných „NEVYHAZOVAT“.' },
        { type: 'chair', x: 2420, y: 428, color: '#e84393' },
        { type: 'desk', x: 2420, y: 480, name: 'Stůl Jitky', verb: 'Počítač', pc: 'jitka', screen: 'work', papers: true, mug: '#e84393' },
        { type: 'chair', x: 2720, y: 428, color: '#7f8c8d' },
        { type: 'desk', x: 2720, y: 480, name: 'Stůl Radima', verb: 'Počítač', pc: 'radim', screen: 'report', papers: true, lamp: true },
        { type: 'chair', x: 760, y: 596, color: '#9b59b6' },
        { type: 'desk', x: 760, y: 650, name: 'Stůl Šárky', verb: 'Počítač', pc: 'sarka', screen: 'work', papers: true, mug: '#9b59b6' },
        { type: 'chair', x: 1060, y: 596, color: '#d35400' },
        { type: 'desk', x: 1060, y: 650, name: 'Stůl Zdeňka', verb: 'Počítač', pc: 'zdenek', screen: 'solitaire', mug: '#d35400' },
        { type: 'plant', x: 3100, y: 365, big: true, name: 'Palma', look: 'Palma. Nejbližší dovolená, jakou letos uvidíš.' },
        { type: 'sofa', x: 2300, y: 660, name: 'Gauč', verb: 'Sednout si', onUse: (g) => {
          g.advance(15); g.mod('stress', -15); g.mod('energy', 5);
          g.say('Na čtvrt hodiny zavřeš oči. Nikdo si nevšiml. Doufáš.');
        } },
      ],
    },

    // Kukaň vedoucího front office – prosklená místnost na pravé straně front office
    dusan: {
      name: 'Kukaň vedoucího · front office',
      width: 1280,
      ambience: ['hvac'],
      wall: { color: '#e6edf3', trim: '#bccbd8' },
      floor: { type: 'carpet', color: '#4f6276', color2: '#495b6e' },
      objects: [
        { id: 'door_d_office', type: 'door', x: 160, y: 300, name: 'Front office', sign: 'FRONT OFFICE', to: 'office', verb: 'Jít', color: '#8fb3c9', glass: true },
        { type: 'certificate', x: 360, y: 215, label: 'MANAŽER ROKU', name: 'Diplom', look: '„Manažer roku“. Nominace: Dušan. Porota: Dušan. Jednomyslně.' },
        { type: 'certificate', x: 445, y: 232, label: 'LEADERSHIP', name: 'Certifikát', look: 'Certifikát z víkendového kurzu „Leadership pro leadery“. Dvoudenní. Jeden den chyběl.' },
        { type: 'whiteboard', x: 660, y: 255, name: 'Tabule', lines: ['FEEDBACK:', '1. dávat', '2. dávat víc', '3. viz bod 1'], look: 'Tabule se zpětnou vazbou. V rohu je malým písmem: „Co vlastně děláme? – zjistit (Q4)“.' },
        { type: 'window', x: 980, y: 235, blinds: true },
        { type: 'poster', x: 1180, y: 225, w: 112, lines: ['DELEGUJ', 'Kdo deleguje,', 'nechybuje'], color: '#34495e' },
        { type: 'chair', x: 700, y: 416, color: '#34495e' },
        { id: 'dusan_desk', type: 'desk', x: 700, y: 470, name: 'Dušanův stůl', verb: 'Počítač', pc: 'dusan', screen: 'solitaire', lamp: true, mug: '#e74c3c', papers: true },
        { type: 'phone', x: 640, y: 471, name: 'Dušanův telefon', look: 'Zvoní vždycky přesně ve chvíli, kdy po Dušanovi někdo něco chce. Podezřele přesně.' },
        { type: 'stool', x: 560, y: 600, color: '#8fb3c9' },
        { type: 'plant', x: 1200, y: 660, big: true, name: 'Kytka', look: 'Dušanova kytka. Zalévá ji zpětnou vazbou. Usychá.' },
        { type: 'sofa', x: 300, y: 660, w: 190, color: '#34495e', name: 'Pohovka na „1:1“', look: 'Pohovka na schůzky jeden na jednoho. Dušan jim říká „growth session“. Ostatní „kobereček“.' },
      ],
    },

    kitchen: {
      name: 'Kuchyňka · 2. patro',
      width: 1280,
      ambience: ['fridge', 'hvac'],
      wall: { color: '#f2ead8', trim: '#d9cdb3', tiles: true },
      floor: { type: 'tiles', color: '#d8d3c8', color2: '#c9c3b6' },
      objects: [
        { id: 'door_k_corridor', type: 'door', x: 130, y: 300, name: 'Chodba', sign: 'CHODBA', to: 'corridor', verb: 'Jít', color: '#6f8fa8', glass: true },
        { type: 'poster', x: 270, y: 215, w: 112, lines: ['UMYJ SI', 'svůj hrnek.', 'Karma vidí.'], color: '#27ae60', accent: '#fff' },
        { type: 'window', x: 1140, y: 235 },
        { id: 'dishwasher', type: 'dishwasher', x: 300, y: 360, name: 'Myčka', open: (g) => g.f('mug_found'), onUse: (g) => {
          if (!g.f('mug_found')) { g.set('mug_found'); g.give('mug'); g.toast('Získáno: Prázdný hrnek 🍵'); return g.say('Hrnek s nápisem „Nejlepší zaměstnanec“. Teď je můj.'); }
          g.say('Myčka je plná. Nikdo ji nikdy nevyndává. Je to firemní kultura.');
        } },
        { type: 'counter', x: 560, y: 360, w: 420, sink: true, microwave: true, kettle: true, name: 'Linka', look: 'Ve dřezu leží hrnky z minulého kvartálu. Některé už mají vlastní ekosystém.' },
        { id: 'coffee', type: 'coffee', x: 830, y: 360, name: 'Kávovar', verb: 'Použít', dialog: 'coffee',
          display: (g) => (g.has('mug') ? 'Vložte hrnek ✓' : 'Vyberte nápoj') },
        { type: 'fridge', x: 950, y: 360, name: 'Lednice', look: 'Lísteček na lednici: „KDO MI SNĚDL JOGURT?! Vím, kdo jsi. — B.“', onUse: (g) => {
          if (g.f('boban_food_req') && !g.f('invoice_paid') && !g.has('food') && !g.f('food_taken')) {
            g.set('food_taken'); g.give('food');
            return g.say('Krabička s řízkem. Na víčku: „VENDULA – NESAHAT. Jím jen z vlastních krabiček.“ …Pro dobrou věc, Vendulo.');
          }
          g.say('Lísteček na lednici: „KDO MI SNĚDL JOGURT?! Vím, kdo jsi. — B.“');
        } },
        { type: 'stool', x: 580, y: 540 }, { type: 'stool', x: 700, y: 540, color: '#81b29a' },
        { type: 'table', x: 640, y: 600, fruit: true, name: 'Stůl', look: 'Firemní ovoce. Banány zmizí v 8:05, jablka zůstanou do konce věků.' },
        { type: 'bin', x: 1050, y: 380 },
        { type: 'plant', x: 1220, y: 660, name: 'Bylinky', look: 'Bazalka. Někdo ji zalévá kafem. Vypadá energicky.' },
      ],
    },

    boss: {
      name: 'Kancelář ředitele · 5. patro – vedení',
      width: 1280,
      ambience: ['hvac', 'putt'],
      wall: { color: '#e8dcc8', trim: '#c9b48f', wainscot: '#7a5236' },
      floor: { type: 'carpet', color: '#7b2d2d', color2: '#722828' },
      objects: [
        { id: 'door_b_ante', type: 'door', x: 160, y: 300, name: 'Předsíň', sign: 'PŘEDSÍŇ', to: 'boss_ante', verb: 'Jít', color: '#5b3a24' },
        { type: 'window', x: 520, y: 235, blinds: true },
        { type: 'window', x: 790, y: 235, blinds: true },
        { type: 'frame', x: 1030, y: 220, name: 'Fotka', look: 'Ředitel s golfovou holí a podpisem „Já“.' },
        { type: 'bigdesk', x: 640, y: 500, name: 'Ředitelský stůl', verb: 'Počítač', pc: 'boss', plate: 'ING. VRÁNA', look: 'Stůl z mahagonu. Na něm jediný papír: „Strategie: ???“.' },
        { type: 'bookshelf', x: 1150, y: 334, color: '#5b3a24', name: 'Knihovna', look: 'Knihy jsou jen hřbety nalepené na desce. Jako celá firma.' },
        { type: 'plant', x: 1200, y: 660, big: true },
        { type: 'sofa', x: 1050, y: 655, w: 190, color: '#3b2a1f', name: 'Kožená pohovka', look: 'Kožená pohovka. Sem se sedá na „zpětnou vazbu“.' },
        { type: 'golfmat', x: 640, y: 600, w: 540, block: false, name: 'Minigolfová dráha', look: 'Umělý trávník přes perský koberec. Jamka má cedulku „Q3“. Míček ji míjí s kvartální pravidelností.' },
      ],
    },

    // ===================== 3. PATRO – VEDENÍ =====================
    // Předsíň ředitele: výtah (vlevo) | stůl asistentky | kancelář ředitele (vpravo)
    boss_ante: {
      name: 'Předsíň ředitele · 5. patro – vedení',
      width: 1280,
      ambience: ['lobby', 'hvac'],
      wall: { color: '#efe4ec', trim: '#cdb9c8' },
      floor: { type: 'carpet', color: '#6d7a8c', color2: '#677385' },
      objects: [
        lift('boss_ante', 170),
        { type: 'frame', x: 400, y: 215, name: 'Fotka', look: 'Ředitel Vrána podává ruku ministrovi. Ministr se tváří, že netuší, kdo to je.' },
        { type: 'values', x: 600, y: 255, title: 'NAŠE HODNOTY', words: ['SÍLA', 'DISCIPLÍNA', 'CÍLEVĚDOMOST', 'PROFIT'], name: 'Firemní hodnoty', look: '„Naše hodnoty: Síla. Disciplína. Cílevědomost. Profit.“ Někdo tužkou připsal pod to drobně: „Lidi?“ A někdo jiný to vygumoval.' },
        { type: 'calendar', x: 790, y: 250, name: 'Kalendář', look: 'Ředitelův kalendář. Pondělí: golf. Úterý: golf (networking). Středa: porada o golfu.' },
        { id: 'door_a_boss', type: 'door', x: 1080, y: 300, name: 'Kancelář ředitele', sign: 'ING. VRÁNA', to: 'boss', verb: 'Jít', color: '#5b3a24',
          locked: (g) => (!g.f('onboarded') && g.npcRoom('vendula') === 'boss_ante' ? 'Asistentka si odkašle: „Bez vstupního dotazníku pro pana ředitele neexistujete.“' : false) },
        { type: 'chair', x: 600, y: 416, color: '#b03a6b' },
        { id: 'vendula_desk', type: 'desk', x: 600, y: 470, name: 'Stůl asistentky', verb: 'Prohledat', papers: true, lamp: true, mug: '#ff8fb1', screen: 'work',
          onUse: (g) => {
            if (g.npcRoom('vendula') === 'boss_ante') return g.say('Asistentka mě sleduje přes brýle. Na její stůl se nesahá. Ani pohledem.');
            if (!g.f('key_found')) { g.set('key_found'); g.give('locker_key'); g.toast('Získáno: Klíček od skříňky 🔑'); return g.say('V šuplíku: lak na nehty, 14 propisek s logem a klíček s přívěskem „SKŘÍŇKA – V.“.'); }
            g.say('Zásobník na poštu. Všechno je nadepsané „URGENTNÍ“. Proto už nic urgentní není.');
          } },
        { id: 'vendula_pc', type: 'hotspot', x: 600, y: 471, name: 'Počítač asistentky', verb: 'Použít', pc: 'vendula', stand: { x: 600, y: 530 } },
        { type: 'shoes', x: 975, y: 372, name: 'Boty a kabelky', look: 'Čtyři páry lodiček a dvě kabelky vyrovnané u skříňky. Tahle skříňka má jednoznačnou majitelku.' },
        { id: 'vendula_locker', type: 'locker', x: 880, y: 360, name: 'Skříňka asistentky', verb: 'Otevřít', label: 'V.',
          onUse: (g) => {
            if (g.npcRoom('vendula') === 'boss_ante') return g.say('Ani na to nemysli. Dívá se. Vždycky se dívá.');
            if (g.f('locker_robbed')) return g.say('Skříňka je zase zamčená. Tvoje svědomí ne.');
            if (!g.has('locker_key')) return g.say('Zamčeno. Klíček bude někde blízko. Asistentky nosí klíče blízko.');
            if (!g.f('bra_offer')) return g.say('Mám klíček. Nemám důvod. Zatím.');
            g.take('locker_key'); g.give('bra'); g.set('locker_robbed'); g.set('bra_from', 'locker'); g.add('karma', -2); g.mod('stress', 15);
            g.toast('Získáno: Podprsenka 👙 (−2 karma)');
            g.say('Na ramínkách visí oblečky, které firemní dress code nezná, plyšový jednorožec a… ano. Cítíš se jako zločinec. Protože jsi.');
          } },
        { type: 'chair', x: 260, y: 560, color: '#6d4c41' }, { type: 'chair', x: 360, y: 560, color: '#6d4c41' },
        { type: 'table', x: 310, y: 640, w: 150, name: 'Křesla pro čekající', look: 'Na stolku časopisy „Golf Revue“ z roku 2016. Jiné tu nikdy nebyly.' },
        { type: 'plant', x: 1220, y: 660, big: true },
      ],
    },

    // ===================== 3. PATRO – ZASEDACÍ =====================
    // Chodba: výtah (vlevo) | prosklená stěna meetingovky | skleněné dveře (vpravo)
    // Na patro později přibudou další místnosti.
    meet_hall: {
      name: 'Chodba · 3. patro – zasedací',
      width: 1600,
      ambience: ['hvac'],
      wall: { color: '#e2e6ea', trim: '#c2c9d1' },
      floor: { type: 'carpet', color: '#6a7480', color2: '#636d79' },
      objects: [
        lift('meet_hall', 200),
        { id: 'glass', type: 'glasswall', x: 760, y: 300, shows: 'meeting', label: 'ZASEDACÍ MÍSTNOST', party: (g) => partyToday(g) && g.hour >= 8.9 && g.hour < 10.5,
          name: 'Prosklená stěna', verb: 'Dívat se', look: (g) => {
            const n = g.npcsIn('meeting').length;
            if (partyToday(g) && n) return 'Porada vyššího managementu. Finanční ředitelka tančí na stole, obchodní ředitel pije přímo z lahve a ředitel Vrána diriguje golfovou holí. Tomu se říká „strategická komunikace“.';
            if (n) return 'Za sklem probíhá porada. Všichni kývají. Nikdo neposlouchá. Na flipchartu roste křivka.';
            return 'Prázdná zasedačka. Na flipchartu zůstal graf, který roste. Videokonference se pořád připojuje.';
          } },
        { id: 'door_m_room', type: 'door', x: 1200, y: 300, name: 'Zasedací místnost', sign: 'MEETING', to: 'meeting', verb: 'Jít', color: '#8fb3c9', glass: true,
          locked: (g) => (partyToday(g) && g.hour >= 8.5 && g.hour < 10.5 ? 'Zamčeno. Cedulka: „PORADA VYŠŠÍHO MANAGEMENTU – NERUŠIT, STRATEGIZUJEME“. Zevnitř duní hudba a někdo křičí „SYNERGIE!“.' : false) },
        { type: 'clock', x: 1380, y: 150 },
        { type: 'noticeboard', x: 1460, y: 245, name: 'Rozvrh porad', look: (g) => `Rozvrh: ÚT briefing · ST brainstorming · ČT retrospektiva · PÁ porada vyššího managementu (jen pro zvané). Vždy v 9:00. Dnes je ${g.dayName.toLowerCase()}.` },
        { type: 'bench', x: 520, y: 600, name: 'Lavička', look: 'Lavička pro ty, kdo přišli pozdě a bojí se vejít.' },
        { type: 'plant', x: 1550, y: 660, big: true },
      ],
    },

    meeting: {
      name: 'Zasedací místnost · 3. patro',
      width: 1280,
      ambience: ['hvac'],
      wall: { color: '#dfe6ee', trim: '#bcc7d3' },
      floor: { type: 'carpet', color: '#55606e', color2: '#4f5a67' },
      objects: [
        { id: 'door_r_hall', type: 'door', x: 160, y: 300, name: 'Chodba', sign: 'CHODBA', to: 'meet_hall', verb: 'Jít', color: '#8fb3c9', glass: true },
        { type: 'projector', x: 520, y: 290, name: 'Projektor', lines: (g) => {
          const t = meetingToday(g);
          if (t === 'briefing') return ['BRIEFING', 'Shrnutí', 'Výhled', 'Různé', 'Shrnutí různého'];
          if (t === 'brainstorm') return ['BRAINSTORMING', 'Inovace', 'Inovace inovace', 'Synergie', '???'];
          if (t === 'retro') return ['RETROSPEKTIVA', 'Co se povedlo: –', 'Learning experience: 14×', 'Akční kroky: agilně nic'];
          return ['VIZE 2030', 'Být lídrem', 'v něčem', '(doplnit)'];
        }, look: 'Projektor. Lampa má odsvíceno 9 000 hodin, z toho 8 990 na slajdu „Agenda“.' },
        { type: 'videoconf', x: 880, y: 250, label: 'IT (suterén) – připojování…', name: 'Videokonference', look: 'Videokonference s IT. Připojuje se od března. Na obrazovce zamrzlý Ondra uprostřed zívnutí. Funguje jen tehdy, když ji nikdo nepotřebuje.' },
        { type: 'flipchart', x: 1080, y: 372, name: 'Flipchart', lines: ['POKROK:', '↑ roste', '↑ pořád', '(čeho?)'], chart: true, look: 'Graf, který roste. Osa X: čas. Osa Y: nepopsaná. Všichni jsou s ním spokojení.' },
        { type: 'cooler', x: 1200, y: 350, name: 'Barel s vodou', onUse: (g) => {
          if (g.has('water')) return g.say('Kelímek už mám. Na poradě se voda nepije. Na poradě se voda drží.');
          g.give('water'); g.say('Bublá to. Jediný zvuk na poradě, který dává smysl.');
        } },
        { type: 'chair', x: 470, y: 470, color: '#3b4a5a' }, { type: 'chair', x: 640, y: 470, color: '#3b4a5a' }, { type: 'chair', x: 810, y: 470, color: '#3b4a5a' },
        { type: 'table', x: 640, y: 560, w: 460, laptop: true, name: 'Zasedací stůl', look: 'Stůl pro dvanáct lidí. Sedí tu čtyři a mluví jeden.' },
        { type: 'plant', x: 60, y: 660, big: true },
      ],
    },

    // Kumbál opraváře: z chodby před IT (suterén). Regály, zavirovaný počítač, jehličková tiskárna.
    kumbal: {
      name: 'Kumbál opraváře · suterén',
      width: 1280,
      flicker: true,
      dim: 0.16,
      ambience: ['hvac', 'drip'],
      wall: { color: '#9a958a', trim: '#6d6a62' },
      floor: { type: 'tiles', color: '#7a776f', color2: '#726f68' },
      objects: [
        { id: 'door_k_hall', type: 'door', x: 160, y: 300, name: 'Chodba', sign: 'CHODBA', to: 'it_hall', verb: 'Jít', color: '#6b6f76' },
        { type: 'calendar', x: 380, y: 250, name: 'Kalendář', look: 'Kalendář s auty. A se slečnami na autech. Rok 2019. Nikdo ho nepřetočil, protože nikdo nechtěl.' },
        { type: 'sign', x: 640, y: 170, w: 260, text: 'ZÁKAZ KOUŘENÍ', color: '#c0392b', name: 'Cedule', look: '„ZÁKAZ KOUŘENÍ“. Pod cedulí je popelník. Plný.' },
        { type: 'cobweb', x: 1240, y: 108 },
        { id: 'kumbal_shelf', type: 'bookshelf', x: 1130, y: 334, color: '#6d6a62', name: 'Regály s materiálem', verb: 'Prohledat', onUse: (g) => {
          if (g.f('q_deal') === 1 && g.f('bulb_task') && !g.f('bulb_ordered')) {
            g.set('bulb_shelf_checked');
            return g.say('Hadry, kladívko, 40 rolí izolepy na servery… Zářivky došly. Na prázdné krabici stojí fixou: „ZÁŘIVKY – OBJEDNAT (Navrátil)“.');
          }
          g.say('Hadry, kladívko, 40 rolí izolepy na servery a krabice nadepsaná „ZÁŘIVKY“. Prázdná.');
        } },
        { type: 'chair', x: 600, y: 416, color: '#555' },
        { id: 'navratil_desk', type: 'desk', x: 600, y: 470, crt: true, screen: 'dos', papers: true, mug: '#7a5236', name: 'Počítač opraváře', verb: 'Počítač', pc: 'navratil' },
        { id: 'dotprinter', type: 'dotprinter', x: 860, y: 470, name: 'Jehličková tiskárna', verb: 'Použít', paper: (g) => g.f('invoice_printed') && !g.f('invoice_taken'),
          onUse: (g) => {
            if (g.f('invoice_printed') && !g.f('invoice_taken')) {
              g.set('invoice_taken'); g.give('invoice');
              return g.say('Z jehličkové tiskárny vyjela faktura. Ještě voní horkým plastem a rokem 1994.');
            }
            g.say('Jehličková tiskárna. Rachotí jako kulomet, i když netiskne.');
          } },
        { type: 'table', x: 380, y: 630, w: 220, name: 'Ponk', look: 'Ponk s rozebranými zdroji, svačinou a jedním šroubkem, který nikam nepatří.' },
        { type: 'toolbox', x: 1000, y: 640, screwdriver: false, name: 'Prázdná bedna', look: 'Prázdná bedna na nářadí. Nářadí je teď na personálním, s Navrátilem.' },
      ],
    },

    // ===================== 4. PATRO – ÚČTÁRNA =====================
    ucetni: {
      name: 'Účtárna · 4. patro',
      width: 1600,
      ambience: ['hvac', 'keyboards'],
      wall: { color: '#efe8dc', trim: '#cfc3ad' },
      floor: { type: 'carpet', color: '#7d7466', color2: '#766d60' },
      objects: [
        lift('ucetni', 170),
        { type: 'poster', x: 420, y: 225, lines: ['PŘESNOST', 'na haléř', '(ručně)'], color: '#2c3e50', name: 'Plakát', look: '„PŘESNOST NA HALÉŘ“. Haléře se zrušily v roce 2008. Účtárna to ještě nezaregistrovala.' },
        { type: 'window', x: 640, y: 235, blinds: true },
        { type: 'clock', x: 860, y: 150 },
        { type: 'window', x: 1080, y: 235, blinds: true },
        { type: 'certificate', x: 1300, y: 215, label: 'BEZ CHYBY', name: 'Certifikát', look: '„Rok bez jediné chyby – 1997“. Od té doby se nic nekontrolovalo, aby se to nepokazilo.' },
        { type: 'cabinet', x: 1500, y: 340, name: 'Šanony', look: 'Šanony „Faktury přijaté 2003“ až „Faktury přijaté – nezaúčtované – NEOTVÍRAT“.' },
        { type: 'chair', x: 440, y: 416, color: '#7a5236' },
        { type: 'desk', x: 440, y: 470, papers: true, mug: '#e84393', screen: 'report', name: 'Stůl účetní', look: 'Kalkulačka s páskou, počítadlo a tři razítka. Razítko „PROPLACENO“ je nejméně opotřebované.' },
        { type: 'abacus', x: 400, y: 471 },
        { type: 'chair', x: 740, y: 416, color: '#7a5236' },
        { type: 'desk', x: 740, y: 470, papers: true, mug: '#9b59b6', screen: 'report', name: 'Stůl účetní', look: 'Na monitoru tabulka. Na stole počítadlo, kterým se ta tabulka kontroluje.' },
        { type: 'abacus', x: 700, y: 471 },
        { type: 'chair', x: 1040, y: 416, color: '#7a5236' },
        { type: 'desk', x: 1040, y: 470, papers: true, mug: '#c0392b', screen: 'report', name: 'Stůl účetní', look: 'Krabička od oběda. Treska. To vysvětluje leccos.' },
        { type: 'abacus', x: 1000, y: 471 },
        { type: 'chair', x: 1340, y: 416, color: '#2c3e50' },
        { type: 'desk', x: 1340, y: 470, w: 200, papers: true, screen: 'work', name: 'Bobanův stůl', look: 'Bobanův stůl. Jediný stůl v účtárně, na kterém se reálně něco děje.' },
        { type: 'paperstack', x: 1290, y: 471 },
        { id: 'boban_mug', type: 'hotspot', x: 1400, y: 471, w: 40, h: 120, name: 'Bobanův hrnek', look: 'Hrnek s čajem. Místo sáčku z něj visí šňůrka od tamponu. Boban ho občas zamíchá, vytáhne a zase ponoří.' },
        { type: 'plant', x: 60, y: 660, big: true },
        { type: 'plant', x: 1560, y: 660, big: true, name: 'Kytka', look: 'Kytka v účtárně. Zalévaná přesně podle rozpisu. Na mililitry.' },
      ],
    },

    // ===================== SUTERÉN (−1) =====================
    // Chodba před IT: výtah (vlevo) | úklidová komora | trubky | dveře IT se skenerem (vpravo)
    it_hall: {
      name: 'Chodba před IT kanceláří · sklep',
      width: 1600,
      ambience: ['vent', 'robovac', 'fluoro'],
      flicker: true,
      dim: 0.22,
      wall: { color: '#8d9093', trim: '#5f6266' },
      floor: { type: 'tiles', color: '#6f7377', color2: '#676b6f' },
      objects: [
        lift('it_hall', 170),
        { type: 'cobweb', x: 60, y: 108, name: 'Pavučina', look: 'Pavučina přes půl rohu. Pavouk tu pracuje déle než většina IT. A víc.' },
        { type: 'cobweb', x: 1560, y: 108 },
        { id: 'door_h_uklid', type: 'door', x: 440, y: 300, name: 'Úklidová komora', sign: 'ÚKLID', to: 'uklid', verb: 'Jít', color: '#4a7a5a' },
        { id: 'door_h_kumbal', type: 'door', x: 600, y: 300, name: 'Kumbál opraváře', sign: 'SERVIS', to: 'kumbal', verb: 'Jít', color: '#7f8790' },
        { type: 'pipes', x: 850, y: 290, name: 'Trubky', look: 'Trubky. Jedna kape. Pod ní stojí kelímek s cedulkou „NEVYLÉVAT – MĚŘENÍ“.' },
        { type: 'camera', x: 690, y: 110, pir: true, name: 'Kamera s čidlem', look: 'Kamera a PIR čidlo. Čidlo pípne pokaždé, když se pohneš. A někdy i když ne.' },
        { type: 'poster', x: 1110, y: 230, lines: ['POZOR', 'Objekt střežen', 'vysavačem'], color: '#b71c1c', name: 'Cedule', look: '„POZOR – OBJEKT STŘEŽEN VYSAVAČEM“. Pod tím menším písmem: „Vysavač je ozbrojen. Mina je skutečná. (Není.)“' },
        { type: 'camera', x: 1160, y: 110, flip: true, name: 'Kamera', look: 'Kamera míří přímo na tebe. Druhá je za kytkou. Třetí u větráku. Čtvrtou nevidíš, ale ona tebe ano.' },
        { id: 'door_it', type: 'door', x: 1290, y: 300, name: 'IT oddělení', sign: 'IT · NEKLEPAT', to: 'it_office', verb: 'Jít', color: '#3b4a5a',
          locked: (g) => (g.f('it_door_open') ? false : 'Zamčeno. Za dveřmi je slyšet smích a cvakání klávesnic. Cedulka: „NEKLEPAT. NAPIŠTE TICKET.“') },
        { id: 'scanner', type: 'scanner', x: 1405, y: 250, name: 'Skener obličeje', verb: 'Použít', dialog: 'scanner', open: (g) => g.f('it_door_open') },
        { type: 'vent', x: 1520, y: 190, duct: true, fan: true, name: 'Ventilace', onUse: (g) => {
          g.say('Vzduchotechnika z IT. Hučí, fouká a voní pizzou. Šipka ukazuje kamsi ven.');
        } },
        { type: 'bin', x: 300, y: 470, name: 'Koš', look: 'Plechovky od energiťáků a jedna od piva. Ta je asi z „krizového meetingu“.' },
        { id: 'robovac', type: 'robovac', x: 860, y: 560, range: 230, block: false, name: 'Robotický vysavač', look: 'Robotický vysavač s „minou“ z kartonu a izolepy. Nápis: „DÁLKOVĚ OVLÁDÁNO – IT“. Projel ti po botě. Bum.' },
        { type: 'plant', x: 1500, y: 380, wilted: true, name: 'Povadlá kytka', look: 'V listech je schovaná kamera. Kytka je mrtvější než kamera.' },
      ],
    },

    it_office: {
      name: 'IT oddělení · suterén',
      width: 1900,
      ambience: ['servers', 'vent'],
      dim: 0.14,
      wall: { color: '#3c4450', trim: '#2b313a' },
      floor: { type: 'carpet', color: '#4a4f57', color2: '#454a52' },
      objects: [
        { id: 'door_i_hall', type: 'door', x: 160, y: 300, name: 'Chodba', sign: 'CHODBA', to: 'it_hall', verb: 'Jít', color: '#3b4a5a' },
        { type: 'poster', x: 390, y: 225, lines: ['NEPTEJ SE', '(ale napiš', 'ticket)'], color: '#111111', name: 'Plakát', look: '„NEPTEJ SE (ale napiš ticket)“. Pod tím menším písmem: „(ticket nečteme)“.' },
        { type: 'vent', x: 640, y: 200, name: 'Ventilační mřížka', look: 'Ventilace. Hučí jako startující letadlo a voní jako pizza z minulého týdne.' },
        { type: 'whiteboard', x: 900, y: 255, name: 'Tabule', lines: ['UPTIME 99,9 %', '(zbytek: pondělí)', 'AI → dělá vše', 'my → dozor'], look: 'Pod tím někdo připsal: „Dozor nad dozorem: Mirek“. A pod tím: „Pingpong turnaj – finále v pátek v 9:00 (pracovní doba)“.' },
        { type: 'clock', x: 1100, y: 150, name: 'Hodiny', look: 'Hodiny jdou o dvě hodiny pozadu. Nikomu tady to nevadí. Denní světlo tu stejně nikdo neviděl.' },
        { type: 'poster', x: 1240, y: 228, w: 112, lines: ['STAR WARS', 'May the uptime', 'be with you'], color: '#000000', accent: '#f2c14e', name: 'Plakát Star Wars', look: 'Plakát Star Wars s podpisem „Kája, 1999, fronta na premiéru“. Je to nejcennější věc v budově. Pojištěný je líp než servery.' },
        { type: 'sign', x: 1460, y: 150, w: 200, text: 'SERVEROVNA', color: '#2c3e50', name: 'Cedule', look: '„SERVEROVNA – VSTUP JEN PRO OPRÁVNĚNÉ“. Oprávnění jsou všichni, kdo mají žízeň.' },
        { type: 'chair', x: 420, y: 416, color: '#222' },
        { type: 'desk', x: 420, y: 470, w: 250, monitors: 3, screen: ['code', 'code', 'work'], mug: '#333', papers: true, name: 'Stůl Ondry', verb: 'Počítač', pc: 'ondra', look: 'Tři monitory. Na jednom běží kód, na druhém kód a na třetím stream o kódu. Pod stolem čtyři prázdné hrnky a jedna ponožka.' },
        { type: 'chair', x: 760, y: 416, color: '#7a1f1f' },
        { type: 'desk', x: 760, y: 470, monitors: 2, screen: ['solitaire', 'code'], toy: true, papers: true, name: 'Stůl Káji', verb: 'Počítač', pc: 'kaja', look: 'Figurky z Pána prstenů, tři energiťáky a vitrínka s trofejemi: rozlitá klávesnice, myš z roku 1998 a jedno prázdné místo.' },
        { type: 'chair', x: 1100, y: 466, color: '#1f3a5f' },
        { type: 'desk', x: 1100, y: 520, screen: 'code', mug: '#3ddc84', name: 'Stůl Mirka', verb: 'Počítač', pc: 'mirek', look: 'Monitor s chatem s AI. Poslední zpráva: „Napiš mi odpověď pro uživatele, ať to vypadá, že jsem se snažil.“' },
        { type: 'server', x: 1330, y: 380, name: 'Server', look: 'Server „PROD-02“. PROD-01 je nahoře, přilepený izolepou. Tenhle je přilepený lepší izolepou.' },
        { type: 'server', x: 1420, y: 380, name: 'AI server', look: 'Cedulka „AI – NEVYPÍNAT. Dělá za nás 80 % práce. Zbylých 20 % taky.“' },
        { type: 'server', x: 1510, y: 380 },
        { type: 'crate', x: 1380, y: 480, w: 80, bottles: true, label: 'PIVO', name: 'Basa piva', look: 'Basa piva v serverovně. Na faktuře stojí „chlazení serverů“. Servery se chladí pivem, pivo se chladí servery. Uzavřený ekosystém.' },
        { type: 'crate', x: 1490, y: 480, w: 80, bottles: true, label: 'PIVO', name: 'Další basa piva', look: 'Druhá basa. Prázdná. Na boku fixou: „Incident 14. 2. – vyřešeno“.' },
        { type: 'miner', x: 1660, y: 380, name: 'Těžební rig', look: 'Dvacet grafických karet ve dvou řadách. Těží bitcoiny za firemní elektřinu. Na faktuře je to vedeno jako „vytápění suterénu“.' },
        { type: 'growbox', x: 1810, y: 380, lit: (g) => g.f('q_deal') !== 1 || g.f('bulb_fixed'), name: 'Skříň s fialovým světlem', look: 'Ze skříně prosvítá fialové světlo. Cedulka: „BAZALKA“. Bazalka takhle nevoní. Ani takhle neroste.' },
        { type: 'junk', x: 1710, y: 660, name: 'Stará technika', look: 'Hřbitov techniky: CRT monitory, klávesnice bez kláves a počítač s nálepkou „Stážista č. 7 – nevyhazovat“.' },
        { type: 'junk', x: 620, y: 700, block: false },
        { type: 'sofa', x: 280, y: 650, color: '#3a3f47', name: 'Gauč', look: 'Gauč s otiskem ajťáka, dvěma polštáři a jednou ponožkou. Druhá je pod Ondrovým stolem. Tady se „monitoruje“.' },
        { id: 'pingpong', type: 'pingpong', x: 760, y: 640, name: 'Pingpongový stůl', verb: 'Zahrát si', onUse: (g) => {
          if (g.f('it_hostile')) return g.say('Kája přikryje pálky rukou: „Udavači nehrajou.“');
          if (g.f('pingpong_day') === g.day) return g.say('Jedna hra denně stačí. Mirek pořád trvá na tom, že ten poslední míček byl „mimo protokol“.');
          g.set('pingpong_day', g.day); g.advance(10); g.mod('stress', -12); g.mod('energy', -3);
          g.say('Deset minut pingpongu s Mirkem. Prohraješ 11:3. Mirek se u každého bodu ptá AI, jestli platí.');
        } },
        { type: 'pizzabox', x: 470, y: 670, n: 4, name: 'Krabice od pizzy', look: 'Sedm krabic od pizzy. V jedné je pizza. Nikdo neví ve které a nikdo to nechce zjistit.' },
        { type: 'pizzabox', x: 1150, y: 640, n: 2 },
        { type: 'bin', x: 960, y: 560, name: 'Koš', look: 'Koš přetéká plechovkami, kabely a jedním vyřešeným ticketem z roku 2017. Zarámovat.' },
      ],
    },

    uklid: {
      name: 'Úklidová komora · sklep',
      width: 1280,
      ambience: ['drip', 'hvac'],
      dim: 0.12,
      wall: { color: '#a9b8a2', trim: '#7d8c77', tiles: true },
      floor: { type: 'tiles', color: '#9a9d93', color2: '#92958b' },
      objects: [
        { id: 'door_u_hall', type: 'door', x: 160, y: 300, name: 'Chodba', sign: 'CHODBA', to: 'it_hall', verb: 'Jít', color: '#4a7a5a' },
        { type: 'sign', x: 640, y: 170, w: 330, text: 'ÚKLID · ZTRÁTY A NÁLEZY', color: '#2e7d32', name: 'Cedule', look: 'Ztráty a nálezy. Hlavně ztráty.' },
        { type: 'pipes', x: 1020, y: 290 },
        { type: 'cabinet', x: 420, y: 340, name: 'Regál', look: 'Čisticí prostředky, 40 rolí toaletního papíru a krabice „Vánoční večírek 2019 – NEOTVÍRAT“.' },
        { id: 'lostfound', type: 'crate', x: 780, y: 450, label: 'ZTRÁTY A NÁLEZY', stuff: true, name: 'Ztráty a nálezy', verb: 'Prohrabat', dialog: 'lostfound' },
        { type: 'bin', x: 1040, y: 470, name: 'Kbelík s mopem', look: 'Mop je starší než výtah. A spolehlivější.' },
      ],
    },

    // ===================== ZA BUDOVOU =====================
    // Servisní ulička: z kuřárny (vlevo) k vyústění ventilační šachty ze sklepa (IT)
    ulicka: {
      name: 'Servisní ulička za budovou',
      width: 1280,
      ambience: ['outdoor', 'ventout'],
      outdoor: true,
      wall: { color: '#8e5338', trim: '#6d6d6d', bricks: true },
      floor: { type: 'tiles', color: '#7d8186', color2: '#767a7f' },
      objects: [
        { id: 'door_ul_kurarna', type: 'fencegate', x: 200, y: 300, name: 'Zpět do kuřárny', label: 'KUŘÁRNA', to: 'kurarna', verb: 'Jít' },
        { type: 'pipes', x: 470, y: 290, name: 'Trubky', look: 'Trubky vedou ze země do zdi a zase do země. Nikdo neví proč. Ani trubky.' },
        { type: 'sign', x: 900, y: 160, w: 240, text: 'VZDUCHOTECHNIKA', color: '#7f8c8d', name: 'Cedule', look: '„VZDUCHOTECHNIKA – NEZAKRÝVAT“. Pod tím někdo fixou nakreslil smajlíka. Smutného.' },
        { id: 'ventout', type: 'ventout', x: 700, y: 440, name: 'Vyústění ventilační šachty', verb: 'Prozkoumat', dialog: 'ventout', smoke: (g) => g.f('it_smoke'), card: (g) => g.f('cardboard_in') && !g.f('it_smoke') },
        { type: 'plant', x: 60, y: 660, name: 'Plevel', look: 'Plevel. Roste tu z kondenzátu z ventilace. Je to nejzdravější rostlina ve firmě.' },
      ],
    },
  },

  // ---------------------------------------------------------------
  //  POSTAVY
  //  role: pracovní pozice (zobrazuje se v dialogu)
  //  schedule: [{ at: hodina, room, x, y }] – v danou hodinu NPC odejde
  //  na nové místo (i přes víc místností a výtahem).
  //  talkFrom: { dx, dy } – kam se hráč postaví, když s NPC mluví.
  // ---------------------------------------------------------------
  npcs: {
    // Zhruba třetina lidí chodí už v 7:00 (Dana, Ludmila, Novák, Božena), ostatní v 8:00.
    // Většina odchází v 18:00. Rozvrh skládá funkce workday() – viz nahoře.
    ludmila: {
      name: 'Ludmila Zahořklá', role: 'HR recruiter', dialog: 'ludmila',
      look: { skin: '#efc3a4', hair: '#9b8a7a', hairStyle: 'bun', glasses: '#444', shirt: '#8a6f9e', skirt: '#4a4a5a', legs: '#3b3b45', shoes: '#3b2a1f' },
      speed: 110,
      // při drbech o Dušanovi odběhne na hodinu do kuchyňky
      schedule: windowed(workday({
        day: [{ at: 7, room: 'hr', x: 680, y: 470 }, { at: 12, room: 'kitchen', x: 780, y: 500 }, { at: 13, room: 'hr', x: 680, y: 470 }],
        meet: { x: 560, y: 440 },
      }), gossipWin({ room: 'kitchen', x: 760, y: 520 })),
    },
    ajtak: {
      name: 'Ajťák Ondra', role: 'IT podpora', dialog: 'ajtak',
      onItem: itOnItem,
      look: { skin: '#f0c8a0', hair: '#5a3b22', hairStyle: 'curly', beard: '#5a3b22', shirt: '#2d2d2d', pants: '#3b4a6b', glasses: true, headphones: '#d63031', shoes: '#eeeeee' },
      // sedí ve sklepě, na oběd chodí v 11:59 (nejlepší místo u mikrovlnky), zůstává do noci (deploy)
      schedule: workday({
        leave: 20,
        day: [{ at: 8, room: 'it_office', x: 580, y: 500 }, { at: 11.98, room: 'kitchen', x: 520, y: 560 }, { at: 12.75, room: 'it_office', x: 580, y: 500 }],
      }),
    },
    kaja: {
      name: 'Ajťák Kája', role: 'IT podpora, 2. linie', dialog: 'kaja',
      onItem: itOnItem,
      look: { skin: '#f1c9a8', hair: '#1f1f1f', hairStyle: 'ponytail', beard: '#1f1f1f', shirt: '#4b2a6b', pants: '#2b2b35', glasses: '#111', shoes: '#222', belly: true },
      schedule: workday({ day: [{ at: 8, room: 'it_office', x: 920, y: 500 }] }),
    },
    mirek: {
      name: 'Ajťák Mirek', role: 'IT podpora, operátor AI', dialog: 'mirek',
      onItem: itOnItem,
      look: { skin: '#e9bf9c', hair: '#c9a36b', hairStyle: 'spiky', shirt: '#1e824c', pants: '#3b4a6b', headphones: '#222', shoes: '#eeeeee' },
      facing: -1,
      schedule: workday({ day: [{ at: 8, room: 'it_office', x: 1240, y: 560 }] }),
    },
    sam: {
      name: 'Ajťák Sam', role: 'IT podpora, „infrastruktura“', dialog: 'sam',
      onItem: itOnItem,
      look: { skin: '#c99772', hair: '#111', hairStyle: 'short', shirt: '#f39c12', pants: '#222', cap: '#111', shoes: '#eee' },
      schedule: workday({ day: [{ at: 8, room: 'it_office', x: 1640, y: 480 }] }),
    },
    vitek: {
      name: 'Ajťák Vítek', role: 'IT podpora, „botanika“', dialog: 'vitek',
      onItem: itOnItem,
      look: { skin: '#f0d0b0', hair: '#7a5a2a', hairStyle: 'long', beard: '#7a5a2a', shirt: '#3d7a3d', pants: '#5a4a3a', shoes: '#6b4a2a' },
      facing: -1,
      schedule: workday({ day: [{ at: 8, room: 'it_office', x: 1800, y: 560 }] }),
    },
    vendula: {
      name: 'Asistentka Vendula', role: 'Asistentka ředitele', dialog: 'vendula',
      look: { skin: '#f3cfb6', hair: '#3b2418', hairStyle: 'long', glasses: '#8e2b5f', shirt: '#f5f0f7', jacket: '#b03a6b', skirt: '#2e2e3a', legs: '#2b2b33', shoes: '#7a1f3d' },
      speed: 130,
      talkFrom: { dx: 0, dy: 112 },
      // když jí někdo objedná květiny, jde si pro ně na půl hodiny na recepci
      schedule: workday({
        day: (g) => {
          const s = [{ at: 8, room: 'boss_ante', x: 600, y: 418 }, { at: 12, room: 'kitchen', x: 1000, y: 520 }, { at: 13, room: 'boss_ante', x: 600, y: 418 }];
          const f = g.f('flowers_at');
          if (f) s.push({ at: f, room: 'recepce', x: 820, y: 580 }, { at: f + 0.5, room: 'boss_ante', x: 600, y: 418 });
          return s;
        },
        party: { x: 500, y: 520 },
      }),
    },
    bozena: {
      name: 'Uklízečka Božena', role: 'Úklid', dialog: 'bozena',
      look: { skin: '#e2b08c', hair: '#b8b0a8', hairStyle: 'curly', shirt: '#e8e0d0', overalls: '#4a7a5a', pants: '#4a7a5a', belly: true, shoes: '#3b3b3b' },
      speed: 100,
      schedule: workday({
        leave: 19,
        day: [
          { at: 7, room: 'uklid', x: 580, y: 530 },
          { at: 10, room: 'corridor', x: 1500, y: 570 },
          { at: 11.5, room: 'uklid', x: 580, y: 530 },
          { at: 13, room: 'recepce', x: 640, y: 580 },
          { at: 14.5, room: 'uklid', x: 580, y: 530 },
          { at: 16, room: 'it_hall', x: 640, y: 520 },
          { at: 18, room: 'office', x: 1700, y: 600 },
        ],
      }),
    },
    kreativka: {
      name: 'Kreativka Bára', role: 'Grafická designérka', dialog: 'kreativka',
      look: { skin: '#f2c9a5', hair: '#b5306b', hairStyle: 'bun', shirt: '#f4b400', skirt: '#3c3c64', legs: '#2b2b3d', glasses: '#b5306b', shoes: '#7a2848' },
      schedule: workday({
        day: [
          { at: 8, room: 'office', x: 1030, y: 480 },
          { at: 9, room: 'office', x: 720, y: 430 },
          { at: 10, room: 'office', x: 1030, y: 480 },
          { at: 12, room: 'kitchen', x: 660, y: 520 },
          { at: 13, room: 'office', x: 1030, y: 480 },
          { at: 14.5, room: 'office', x: 2250, y: 560 },
          { at: 15.5, room: 'kitchen', x: 860, y: 450 },
          { at: 16, room: 'office', x: 1030, y: 480 },
        ],
        meet: { x: 760, y: 440 },
      }),
    },
    udrzbar: {
      name: 'Údržbář Novák', role: 'Správa budovy', dialog: 'udrzbar',
      look: { skin: '#d9a07a', hair: '#8a8a8a', hairStyle: 'bald', mustache: '#6b6b6b', shirt: '#c9c9c9', overalls: '#2f5d8a', pants: '#2f5d8a', cap: '#2f5d8a', shoes: '#3b2a1f' },
      speed: 120,
      // každou celou hodinu jde na čtvrt hodiny kouřit za budovu, mezitím obchází budovu
      schedule: workday({
        day: (() => {
          const rounds = [['corridor', 860, 400], ['kitchen', 420, 470], ['office', 1220, 470], ['hr', 1000, 600], ['corridor', 540, 560], ['recepce', 1300, 600]];
          const out = [{ at: 7, room: 'corridor', x: 860, y: 400 }];
          for (let h = 8; h <= 17; h++) {
            const [room, x, y] = rounds[h % rounds.length];
            out.push({ at: h, room: 'kurarna', x: 640, y: 470 }, { at: h + 0.25, room, x, y });
          }
          return out;
        })(),
      }),
    },
    dana: {
      name: 'Recepční Dana', role: 'Recepční', dialog: 'dana',
      look: { skin: '#f5d0b5', hair: '#e0c068', hairStyle: 'long', shirt: '#7b4ea3', pants: '#2e2e3a', lanyard: '#e67e22', shoes: '#222' },
      facing: -1, talkFrom: { dx: 0, dy: 112 }, // mluví se s ní před pultem
      schedule: workday({ day: [{ at: 7, room: 'recepce', x: 1010, y: 418 }] }),
    },
    boss: {
      name: 'Ředitel Vrána', role: 'Ředitel', dialog: 'boss',
      look: { skin: '#eab896', hair: '#9a9a9a', hairStyle: 'receding', shirt: '#ffffff', jacket: '#1d1d22', pants: '#1d1d22', tie: '#d4af37', belly: true, shoes: '#000', club: true },
      // hraje minigolf na koberci (look.club); porady vede Dušan, ředitel jen v pátek paří s vedením
      schedule: workday({
        day: [{ at: 8, room: 'boss', x: 330, y: 600 }],
        party: { x: 640, y: 520 },
      }),
    },
    // ---------- front office ----------
    dusan: {
      name: 'Dušan', role: 'Vedoucí front office', dialog: 'dusan',
      look: { skin: '#f0c39a', hair: '#2a1a10', hairStyle: 'short', shirt: '#cfe3f7', jacket: '#34495e', pants: '#2c3e50', tie: '#e74c3c', shoes: '#5b3a24' },
      talkFrom: { dx: 0, dy: 112 },
      // sedí v kukani, vede porady; na páteční poradu vedení zvaný není, ale postává u skla
      schedule: (g) => {
        if (partyToday(g)) return [{ at: 8, room: 'dusan', x: 700, y: 418 }, { at: 8.9, room: 'meet_hall', x: 1000, y: 420 }, { at: 10.5, room: 'dusan', x: 700, y: 418 }, { at: 17.5, room: 'home' }];
        return workday({ leave: 17.5, day: [{ at: 8, room: 'dusan', x: 700, y: 418 }], meet: { x: 300, y: 500 } })(g);
      },
    },
    franta: {
      name: 'Franta', role: 'Senior specialista front office', dialog: 'franta',
      look: { skin: '#e0a878', hair: '#2b2b2b', hairStyle: 'spiky', shirt: '#1abc9c', pants: '#2c3e50', shoes: '#eeeeee' },
      // dvakrát denně má „schůzku s klientem“ (ve skutečnosti fitko naproti); v den sick day nepřijde vůbec
      schedule: (g) => (g.f('franta_sick_day') === g.day ? [] : frantaDay(g)),
    },
    jitka: {
      name: 'Jitka', role: 'Specialistka front office', dialog: 'jitka',
      look: { skin: '#f5d0b5', hair: '#d9b25f', hairStyle: 'long', shirt: '#e84393', pants: '#2e2e3a', headphones: '#333', shoes: '#222' },
      schedule: windowed(workday({
        day: [{ at: 8, room: 'office', x: 2530, y: 490 }, { at: 11.5, room: 'kitchen', x: 880, y: 600 }, { at: 12, room: 'office', x: 2530, y: 490 }],
        meet: { x: 560, y: 640 },
      }), gossipWin({ room: 'kitchen', x: 900, y: 560 })),
    },
    radim: {
      name: 'Radim', role: 'Specialista front office', dialog: 'radim',
      look: { skin: '#eac4a0', hair: '#6b6b6b', hairStyle: 'receding', glasses: '#333', shirt: '#95a5a6', pants: '#34495e', tie: '#2c3e50', shoes: '#222' },
      schedule: workday({
        day: [{ at: 8, room: 'office', x: 2830, y: 490 }, { at: 12.5, room: 'kitchen', x: 880, y: 600 }, { at: 13, room: 'office', x: 2830, y: 490 }],
        meet: { x: 720, y: 640 },
      }),
    },
    sarka: {
      name: 'Šárka', role: 'Specialistka front office', dialog: 'sarka',
      look: { skin: '#f2c9a5', hair: '#7a3b1e', hairStyle: 'ponytail', shirt: '#9b59b6', skirt: '#3c3c64', legs: '#2b2b3d', shoes: '#5a2848' },
      schedule: windowed(workday({
        day: [{ at: 8, room: 'office', x: 870, y: 664 }, { at: 13, room: 'kitchen', x: 600, y: 640 }, { at: 13.5, room: 'office', x: 870, y: 664 }],
        meet: { x: 400, y: 620 },
      }), gossipWin({ room: 'kitchen', x: 1000, y: 640 })),
    },
    zdenek: {
      name: 'Zdeněk', role: 'Specialista front office', dialog: 'zdenek',
      look: { skin: '#e2b08c', hair: '#555', hairStyle: 'bald', mustache: '#555', shirt: '#d35400', pants: '#3b3b45', belly: true, shoes: '#3b2a1f' },
      schedule: windowed(workday({
        day: [{ at: 8, room: 'office', x: 1170, y: 664 }, { at: 11, room: 'kitchen', x: 760, y: 640 }, { at: 11.5, room: 'office', x: 1170, y: 664 }],
        meet: { x: 1000, y: 540 },
      }), gossipWin({ room: 'kitchen', x: 600, y: 640 })),
    },
    // ---------- quest 3: opravář a účtárna ----------
    navratil: {
      name: 'Opravář Navrátil', role: 'Servis výpočetní techniky (externí)', dialog: 'navratil',
      look: { skin: '#e0a07a', hair: '#6b6b6b', hairStyle: 'receding', mustache: '#555', shirt: '#9aa3ad', overalls: '#5d6d7e', pants: '#5d6d7e', belly: true, shoes: '#3b2a1f' },
      speed: 105,
      // opravuje starý počítač na personálním, dokud hráč shání Frantovy maily
      schedule: (g) => (repairing(g) ? windowed(workday({ day: [{ at: 8, room: 'hr', x: 960, y: 520 }] }), smokeWin)(g) : []),
    },
    boban: {
      name: 'Boban', role: 'Účetní (jediný muž v účtárně)', dialog: 'boban',
      look: { skin: '#e9bf9c', hair: '#3b2a1f', hairStyle: 'short', beard: '#3b2a1f', shirt: '#ffffff', pants: '#2c3e50', tie: '#8e44ad', glasses: '#333', belly: true, shoes: '#111' },
      talkFrom: { dx: 0, dy: 112 },
      schedule: workday({ day: [{ at: 8, room: 'ucetni', x: 1340, y: 418 }] }),
      // jídlo za přednostní proplacení faktury
      onItem: (g, item) => {
        if (item !== 'food') return false;
        if (!g.f('boban_food_req')) { g.say('Jídlo? Od tebe? To je podezřelý. Nejdřív mi řekni, co chceš.', 'boban'); return 'keep'; }
        bobanPays(g);
        return true;
      },
    },
    ucetni1: {
      name: 'Účetní Marcela', role: 'Účetní', dialog: 'ucetni',
      look: { skin: '#f3cfb6', hair: '#5a3b22', hairStyle: 'bun', glasses: '#333', shirt: '#ffffff', skirt: '#2c3e50', legs: '#2b2b33', shoes: '#111' },
      talkFrom: { dx: 0, dy: 112 },
      schedule: workday({ day: [{ at: 8, room: 'ucetni', x: 440, y: 418 }] }),
    },
    ucetni2: {
      name: 'Účetní Jiřina', role: 'Účetní', dialog: 'ucetni',
      look: { skin: '#efc3a4', hair: '#b5b5b5', hairStyle: 'curly', glasses: '#8e2b5f', shirt: '#ffffff', skirt: '#34495e', legs: '#2b2b33', shoes: '#7a1f3d' },
      talkFrom: { dx: 0, dy: 112 },
      schedule: workday({ day: [{ at: 8, room: 'ucetni', x: 740, y: 418 }] }),
    },
    ucetni3: {
      name: 'Účetní Hana', role: 'Účetní', dialog: 'ucetni',
      look: { skin: '#f5d0b5', hair: '#c9a36b', hairStyle: 'long', glasses: '#444', shirt: '#ffffff', skirt: '#1d1d22', legs: '#2b2b33', shoes: '#c0392b' },
      talkFrom: { dx: 0, dy: 112 },
      schedule: workday({ day: [{ at: 8, room: 'ucetni', x: 1040, y: 418 }] }),
    },
    // vyšší management – v budově jen v pátek na „poradě“
    radek: {
      name: 'Radek Šváb', role: 'Vedoucí IT', dialog: 'manager',
      look: { skin: '#f0c8a0', hair: '#3b2a1f', hairStyle: 'short', shirt: '#2d2d2d', pants: '#222', glasses: true, shoes: '#111' },
      schedule: (g) => (partyToday(g) ? [{ at: 8.9, room: 'meeting', x: 800, y: 520 }, { at: 10.5, room: 'home' }] : []),
    },
    sykorova: {
      name: 'Ing. Sýkorová', role: 'Finanční ředitelka', dialog: 'manager',
      look: { skin: '#f3cfb6', hair: '#c9a36b', hairStyle: 'bun', shirt: '#ffffff', jacket: '#2c3e50', skirt: '#2c3e50', legs: '#2b2b33', shoes: '#111' },
      schedule: (g) => (partyToday(g) ? [{ at: 8.9, room: 'meeting', x: 940, y: 480 }, { at: 10.5, room: 'home' }] : []),
    },
    holub: {
      name: 'Mgr. Holub', role: 'Obchodní ředitel', dialog: 'manager',
      look: { skin: '#e0b090', hair: '#555', hairStyle: 'bald', shirt: '#ffffff', jacket: '#5b3a24', pants: '#3b2a1f', tie: '#c0392b', belly: true, shoes: '#111' },
      schedule: (g) => (partyToday(g) ? [{ at: 8.9, room: 'meeting', x: 380, y: 520 }, { at: 10.5, room: 'home' }] : []),
    },
  },

  // ---------------------------------------------------------------
  //  POČÍTAČE
  //  Objekt v místnosti na počítač odkazuje přes `pc: 'id'`.
  //  owner    – NPC, kterému patří; je-li v místnosti, hráče k němu nepustí
  //  password – unikátní heslo (jak ho zjistit, určují jednotlivé questy)
  //  badge    – přihlášení zaměstnaneckou kartou (hráčův počítač)
  //  inbox / sent – e-maily { from, to, subj, body, time }
  //  files / trash – soubory { name, body, info }
  //  icons    – další ikony na ploše { icon, label, dialog: ['idDialogu', 'uzel'], if }
  //  compose  – volby v okně „Napsat e-mail“ (vždy se přidá „Nechci nyní psát…“)
  //  Vše může být i funkce (g) => …
  // ---------------------------------------------------------------
  pcs: {
    // Hráčův počítač: výchozí heslo nováčků je „lopata“ (prozradí ho Franta, nebo čtvrtý den Dušan).
    // Po prvním přihlášení už heslo nechce (stay). Soubor onboarding.mp4 uzavírá quest Zaškolení.
    player: {
      user: (g) => g.name, password: 'lopata', stay: true, motto: 'první den',
      hint: 'výchozí heslo nastavilo IT – zná ho kolega, který vás zaškoluje',
      onOpen: (g) => { g.set('desk_seen'); if (g.f('q_deal') === 1) g.set('deal_checked'); },
      icons: [
        { icon: '🎬', label: 'onboarding.mp4', alert: (g) => (g.f('onb_watched')
          ? { title: 'onboarding.mp4', text: 'Video už jsi viděl. Podruhé se na něj dobrovolně nedívá nikdo.' }
          : {
            title: 'onboarding.mp4', text: 'Školení o BOZP a požární bezpečnosti trvalo 2 hodiny.', close: true,
            then: (g2) => { g2.set('onb_watched'); g2.advance(120); g2.set('q_onb', 2); g2.toast('Zaškolení dokončeno ✔'); g2.dialog('dusan_call'); },
          }) },
        { icon: '📝', label: 'Report Q3', if: (g) => !!g.f('q_report'), dialog: ['pc', 'menu'] },
        { icon: '🃏', label: 'Solitaire', dialog: ['pc', 'solitaire'] },
        { icon: '💐', label: 'Kytka do 60 minut', if: (g) => !g.f('flowers_at'), dialog: ['pc', 'flowers'] },
      ],
      inbox: (g) => [
        ...g.mails,
        { from: 'Ludmila Zahořklá (HR)', subj: 'Vítejte (formálně)', time: 'Pondělí 7:58', body: 'Dobrý den,\n\nvítejte ve společnosti Corpora a.s. Tento e-mail je automatický. Radost z vašeho nástupu také.\n\nPřipomínám: porady front office se konají v úterý, ve středu a ve čtvrtek v 9:00 v zasedací místnosti ve 3. patře. Účast je povinná.\n\nL. Zahořklá' },
        { from: 'Dušan (vedoucí FO)', subj: 'Vítej v rodině!!!', time: 'Pondělí 7:45', body: 'Ahoj,\n\nvítej v týmu. Jsme jedna rodina. Všechno ti ukáže Franta.\n\nPokud bys cokoliv potřeboval, moje dveře jsou vždycky otevřené. (Žaluzie občas ne.)\n\nD.\n\nOdesláno z mého mindsetu' },
        { from: 'IT helpdesk (automat)', subj: 'Váš účet byl založen', time: 'Pondělí 6:00', body: 'Váš účet byl založen. Výchozí heslo vám sdělí kolega pověřený zaškolením.\n\nNa tento e-mail neodpovídejte. Nikdo ho nečte.' },
        { from: 'B. (grafika)', subj: 'RE: RE: FW: Kdo si vzal můj jogurt', time: 'Pátek 15:12', body: 'Byl jahodový. Byl podepsaný. Vím, kdo jsi.\n\nB.' },
        { from: 'Teambuilding', subj: 'Paintball s vedením – závazná přihláška', time: 'Čtvrtek 16:44', body: 'Vedení bude mít pušky. Zaměstnanci budou mít vesty. Zábava zaručena jedné ze stran.' },
      ],
      sent: [],
      files: (g) => [
        { name: 'Uvítací balíček.pdf', info: '1 strana', body: 'Vítejte! Váš balíček obsahuje: tuto stránku.' },
        ...(g.f('onb_watched') ? [{ name: 'Certifikát_BOZP.pdf', info: 'platí 1 rok', body: 'Držitel absolvoval dvouhodinové školení o BOZP a požární bezpečnosti a ví, kde je hasicí přístroj. (Hasicí přístroj si někdo půjčil.)' }] : []),
        ...(g.f('old_report') ? [{ name: 'REPORT_FINAL_FINAL2.doc', info: 'z archivu HR', body: 'Čtvrtletní report (loňský). Grafy rostou. Stačí přepsat rok.' }] : []),
        ...(g.f('report_written') ? [{ name: 'Report_Q3.docx', info: '27 stran', body: 'Čtvrtletní report. Synergie ↑, engagement ↑, náklady ↓ (na nás). Všechno roste, i to, co klesá.' }] : []),
      ],
      trash: [{ name: 'Motivace.txt', info: 'smazáno dnes', body: '„Dnes bude skvělý den!“\n\n(soubor byl smazán v 8:05)' }],
    },
    dusan: {
      owner: 'dusan', user: 'Dušan (vedoucí FO)', password: 'JsemLeader#1', motto: 'deleguj',
      guard: 'Hej! To je manažerský počítač. Jsou tam manažerské věci. Ruce pryč.',
      inbox: (g) => [
        ...(g.f('hr_reported') ? [{ from: 'Ludmila Zahořklá (HR)', subj: 'ESKALACE: zaškolení nováčka!!!', time: 'dnes', body: 'Dušane,\n\nváš nový člověk sedí druhý… první… prostě sedí u zamčeného počítače a nikdo ho nezaškolil. Franta nic. Vy nic.\n\nOčekávám nápravu. Tento e-mail zakládám do spisu.\n\nL. Zahořklá' }] : []),
        { from: 'Ing. Vrána', subj: 'Report. Dnes.', time: 'Pondělí 7:20', body: 'Dušane, čtvrtletní report. Do pěti. Osobně.\n\nV.' },
        { from: 'Kurz Leadership pro leadery', subj: 'Chybějící docházka (den 2)', time: 'minulý týden', body: 'Certifikát jsme vám vystavili podmíněně. Druhý den kurzu jste nebyl přítomen.' },
      ],
      sent: [{ to: 'Ing. Vrána', subj: 'RE: Report. Dnes.', time: 'Pondělí 7:21', body: 'Jasně, šéfe. Osobně na tom dělám. Mám to on top of mind.\n\nD.' }],
      files: [{ name: 'Co_vlastne_delame.doc', info: 'prázdný', body: '(dokument neobsahuje žádný text)' }, { name: 'Feedback_sablona.doc', info: '1 věta', body: '„Vnímám to jako příležitost k růstu.“' }],
      trash: [{ name: 'Report_Q3.doc', info: 'smazáno po 4 minutách', body: 'Čtvrtletní report\n\n(delegovat)' }],
    },
    // Heslo „biceps“ zná hráč z plakátu Arnolda ve Frantově šuplíku.
    franta: {
      owner: 'franta', user: 'Franta', password: 'biceps', motto: 'čas jsou peníze',
      guard: 'Hele, hele. Do mýho kalendáře mi nikdo koukat nebude.',
      inbox: (g) => [
        ...(g.f('q_deal') ? [
          { ...POPTAVKA, time: 'včera 16:58', onRead: (g2) => dealForward(g2, 'franta') },
          { from: 'Dušan (vedoucí FO)', subj: 'RE: RE: mrtvej tah', time: 'včera 14:12', body: 'Franto, 140 na mrtvým tahu. Bez opasku. Kdo je tady leader?\n\nD.\n\nOdesláno z posilovny' },
          { from: 'Dušan (vedoucí FO)', subj: 'RE: RE: RE: RE: mrtvej tah', time: 'včera 14:31', body: '160?! To je fake. Chci video. A ten nováček ať mi neleze do kukaně.\n\nD.' },
        ] : []),
        { from: 'Iron Gym s.r.o.', subj: 'Permanentka – prodloužení', time: 'Pondělí', body: 'Vaše permanentka „Dopolední + odpolední vstup“ byla prodloužena. Děkujeme, že cvičíte v pracovní době, je u nás volněji.' },
        { from: 'Dušan (vedoucí FO)', subj: 'Zaškol nováčka', time: 'Pondělí 8:35', body: 'Franto, zaškol toho nového. Deleguju to na tebe. Díky. D.' },
      ],
      sent: (g) => [
        ...(g.f('q_deal') ? [
          { to: 'Dušan (vedoucí FO)', subj: 'RE: RE: RE: mrtvej tah', time: 'včera 14:20', body: '160. A to jsem měl včera v noci šest panáků. Zítra si beru sick day, ať to vyleží.\n\nFranta' },
        ] : []),
        { to: 'Dušan (vedoucí FO)', subj: 'RE: Zaškol nováčka', time: 'Pondělí 8:36', body: 'Jasně. Hned po schůzce s klientem.' },
      ],
      files: [{ name: 'Klienti_schuzky.xls', info: '2 klienti', body: '10:00–11:30 klient „Hrudník a triceps“\n14:00–15:30 klient „Nohy“ (v pondělí se nevynechává)' }],
      trash: [
        { name: 'selfie_biceps_01.jpg', icon: '🖼️', info: 'fotka', body: 'Franta v zrcadle fitka. Napnutý biceps, zatnutá čelist. Filtr „Beast mode“.' },
        { name: 'selfie_biceps_02.jpg', icon: '🖼️', info: 'fotka', body: 'Totéž, jen z jiného úhlu. A s jiným filtrem. A s jinou čelistí.' },
        { name: 'mrtvy_tah_160.mp4', icon: '🎬', info: 'video', body: 'Video, jak Franta zvedá 160 kg. Druhý pokus. První byl smazán „z technických důvodů“.' },
        { name: 'po_treninku_v_kancelari.jpg', icon: '🖼️', info: 'fotka', body: 'Franta se sportovní taškou u svého stolu. V kalendáři v pozadí: „10:00 schůzka s klientem“.' },
      ],
    },
    // Opravářův počítač v kumbálu: heslo „lakatos67“ prozradí sám Navrátil. Plocha je strašně zavirovaná.
    navratil: {
      owner: 'navratil', user: 'Navrátil (servis)', password: 'lakatos67', motto: 'když to nejde silou…', virus: true,
      guard: 'Hele! Na mý mašině mám rozdělanou práci. Ruce pryč.',
      icons: [
        { icon: '📦', label: 'Objednávky materiálu', alert: (g) => {
          if (g.f('bulb_ordered')) return { title: 'Objednávky materiálu', text: 'Objednávka č. 1: zářivka 120 cm (pěstební spektrum) – ODESLÁNO.\nFaktura se vytiskla na jehličkové tiskárně.' };
          if (!g.f('bulb_task')) return { title: 'Objednávky materiálu', text: 'Žádné rozpracované objednávky.\nPoslední objednávka: 200 rolí izolepy (2019).' };
          return {
            title: 'Objednávky materiálu',
            text: 'Nová objednávka:\n1× zářivka 120 cm (pěstební spektrum, „na bazalku“)\nDodavatel: ElektroPajzl s.r.o.\n\nObjednávka odeslána. Jehličková tiskárna v rohu se rozrachotila a tiskne fakturu.',
            then: (g2) => { g2.set('bulb_ordered'); g2.set('invoice_printed'); g2.toast('Faktura se tiskne na jehličkové tiskárně 🧾'); },
          };
        } },
        { icon: '🔥', label: 'HORKE_FOTKY_2019.exe', alert: { title: 'Windows', text: 'Soubor je poškozený. Stejně jako tento počítač. A tvoje představivost.' } },
        { icon: '🎰', label: 'VYHRAL_JSTE.exe', alert: { title: 'GRATULUJEME!!!', text: 'Jste 1 000 000. návštěvník!\nPro vyzvednutí výhry zadejte číslo své karty.\n\n(Nezadávej.)' } },
      ],
      inbox: [
        { from: 'Horké singles ve vašem sklepě', subj: 'Čekají na vás!!!', time: 'dnes 3:12', body: 'V suterénu vaší budovy je 5 osamělých mužů, kteří… (zpráva byla zablokována antivirem z roku 2011)' },
        { from: 'Nigerijský princ', subj: 'Výhodná investice', time: 'včera', body: 'Vážený pane Lakatoši, potřebuji vaši pomoc s převodem 4 000 000 USD…' },
        { from: 'Ludmila Zahořklá (HR)', subj: 'POČÍTAČ NA PERSONÁLNÍM!!!', time: 'dnes 7:03', body: 'Pane Navrátile, počítač na personálním zase nejede. Bez něj neodejdou mzdy. Mzdy se totiž počítají v systému, který jede jenom v DOSu.\n\nL. Z.' },
      ],
      sent: [{ to: 'ElektroPajzl s.r.o.', subj: 'izolepa', time: '2019', body: 'Pošlete 200 rolí izolepy. Na servery. A na všechno ostatní.' }],
      files: [{ name: 'Zapojení_486.txt', info: 'návod', body: 'Když to nejde silou, tak větší silou.\nKdyž to nejde ani tak, tak to vypnout a jít na cígo.' }],
      trash: [{ name: 'Kalendar_2020.jpg', icon: '🖼️', info: 'kalendář', body: 'Kalendář s auty a slečnami na autech. Rok 2020. Smazán, protože v roce 2020 stejně nikdo nikam nejezdil.' }],
    },
    jitka: {
      owner: 'jitka', user: 'Jitka', password: 'NemamCas!', motto: 'mám hovor',
      guard: 'Promiň, mám hovor. *nemá* A na počítač mi nesahej.',
      inbox: [{ from: 'Zákazník', subj: 'Už podruhé se ptám', time: 'březen', body: 'Dobrý den, už podruhé se ptám, co vlastně vaše firma dělá. Děkuji.' }],
      sent: [{ to: 'Zákazník', subj: 'RE: Už podruhé se ptám', time: 'březen', body: 'Dobrý den, děkujeme za váš dotaz. Předáváme ho příslušnému oddělení.' }],
      files: [], trash: [],
    },
    radim: {
      owner: 'radim', user: 'Radim', password: 'Uzaverka_03', motto: 'čísla musí sedět',
      guard: 'Nesahat! Mám tam uzávěrku. Když se na ni někdo podívá, přestane sedět.',
      inbox: [{ from: 'Účtárna', subj: 'Uzávěrka za březen', time: 'duben, květen, červen…', body: 'Radime, kde je ta uzávěrka? (opakovaná zpráva č. 31)' }],
      sent: [], files: [{ name: 'uzaverka_brezen_v94.xls', info: 'nesedí o 3 Kč', body: 'Součet: nesedí o 3 Kč.\nPříčina: neznámá.\nStav: hledám (od března).' }], trash: [],
    },
    sarka: {
      owner: 'sarka', user: 'Šárka', password: 'Nova4roky', motto: 'jsem tu nová',
      guard: 'Jé, to ne, prosím. Já ještě nevím, jestli na to někdo smí sahat. Jsem tu nová.',
      inbox: [{ from: 'Franta', subj: 'Zaškolení', time: 'před 4 lety', body: 'Jo, zaškolím tě. Hned po schůzce s klientem.' }],
      sent: [], files: [{ name: 'Zápisy_z_porad.doc', info: '412 stran', body: 'Zapisuju: zahájeno. Zapisuju: křivka mluví za vše. Zapisuju: agilně nic.' }], trash: [],
    },
    zdenek: {
      owner: 'zdenek', user: 'Zdeněk', password: 'ZeptejSeFranty', motto: 'to není moje agenda',
      guard: 'To není tvoje agenda, mladej. A moje vlastně taky ne.',
      inbox: [{ from: 'HR', subj: 'Váš popis pracovní pozice', time: '2011', body: 'Popis vaší pracovní pozice je ve schvalovacím procesu. Do té doby dělejte, co je potřeba.' }],
      sent: [], files: [{ name: 'Důchod_odpočet.xls', info: 'zbývá 1 947 dní', body: 'Zbývá: 1 947 pracovních dní.\nPorad: cca 1 168.' }], trash: [],
    },
    ludmila: {
      owner: 'ludmila', user: 'Ludmila Zahořklá', password: 'B-12cekaNaB-11', motto: 'pořádek musí být',
      guard: '*odkašle si* Na můj počítač sahám jen já. A směrnice 14/2003.',
      inbox: [
        { from: 'Ing. Vrána', subj: 'Potřebuji nového člověka. Včera.', time: 'Pátek 17:02', body: 'Paní Zahořklá, seženete mi někoho na front office. Ať umí report.\n\nV.' },
        { from: 'Vendula Krásná', subj: 'Stížnost č. 3 – IT a „sázky“', time: 'Čtvrtek 10:15', body: 'Kája z IT se mě zase ptal na velikost. Prý kvůli „evidenci“. Žádám o zápis.\n\nV. K.' },
        { from: 'Květinářství Kytka do 60 minut', subj: 'Vaše výroční objednávka', time: 'Středa 8:00', body: 'Děkujeme za objednávku kytice „K 27 letům ve firmě“. Adresát: L. Zahořklá. Odesílatel: L. Zahořklá.' },
      ],
      sent: [{ to: 'Všichni', subj: 'Kdo si půjčil sešívačku z HR', time: 'Úterý 14:30', body: 'Vraťte ji. Vím, kdo jste.\n\nL. Z.' }],
      files: [{ name: 'Formulář B-12.doc', info: 'čeká na B-11', body: 'Žádost o výměnu zářivek. Stav: čeká na schválení formuláře B-11.' }, { name: 'Formulář B-11.doc', info: 'čeká na B-12', body: 'Žádost o schválení žádosti. Stav: čeká na podání formuláře B-12.' }],
      trash: [{ name: 'Výpověď (koncept).doc', info: 'smazáno 27×', body: 'Vážený pane řediteli,\n\ntímto…\n\n(nedopsáno, od roku 1999)' }],
    },
    bara: {
      owner: 'kreativka', user: 'Bára (grafika)', password: 'mango#f4b400', motto: 'víc kulaté',
      guard: 'Hej! Na ten monitor nesahej, mám tam rozdělaný kruh.',
      inbox: [
        { from: 'Klient', subj: 'RE: RE: RE: logo', time: 'Pondělí 7:30', body: 'Je to hezké, ale mohlo by to být víc kulaté? A zároveň hranatější. Děkuji.' },
        { from: 'Ing. Vrána', subj: 'Barvy', time: 'Pátek 11:11', body: 'Modrá a oranžová. Všechno. Vždycky. I ta koule.' },
      ],
      sent: [{ to: 'Klient', subj: 'logo_final_v38_opravdu_final.png', time: 'Pátek 18:40', body: 'V příloze kruh. Je kulatější o 2 %.' }],
      files: [{ name: 'kruh_v1.psd', info: '412 MB', body: 'Kruh.' }, { name: 'kruh_v38.psd', info: '412 MB', body: 'Kruh. Kulatější.' }, { name: 'Bohouš_zalévání.xls', info: 'deník fíkusu', body: 'Po: nikdo. Út: nikdo. St: já. Čt: nikdo. Pá: Bohouš to nevzdává.' }],
      trash: [{ name: 'ctverec.psd', info: 'smazáno klientem', body: 'Čtverec. Klient chtěl kruh.' }],
    },
    ondra_up: {
      user: 'Ondra (IT) – stanice na front office', password: 'NEPTEJSE', motto: 'neptej se',
      inbox: [{ from: 'Monitoring', subj: 'PROD-01: izolepa povoluje', time: 'Pondělí 6:00', body: 'Varování: server PROD-01 se odlepuje. Doporučená akce: další izolepa.' }],
      sent: [{ to: 'Všichni', subj: 'Jsem ve sklepě', time: 'březen', body: 'Stůl nahoře nepoužívám. Neptejte se. Dole se taky neptejte.' }],
      files: [{ name: 'hesla_ostatnich.txt', info: 'prázdný', body: '(Tady nic není. Fakt. Jdi pryč.)' }],
      trash: [],
    },
    ondra: {
      owner: 'ajtak', user: 'Ondra (IT)', password: 'deployVpatek23:59', motto: 'deploy v pátek',
      guard: 'Sáhni na tu klávesnici a přejmenuju ti účet na „Sešívačka“.',
      inbox: [{ from: 'Helpdesk automat', subj: 'Ticket 4711 (modrá obrazovka)', time: 'dnes', body: 'Nový ticket. Priorita: kritická. Zařazeno na pozici 312.' }],
      sent: [], files: [{ name: 'TODO.txt', info: '1 řádek', body: '1) nic' }], trash: [],
    },
    kaja: {
      owner: 'kaja', user: 'Kája (IT)', password: 'Legolas1998', motto: 'vitrína čeká',
      guard: 'Ruce pryč. Mám tam rozehranou kampaň.',
      inbox: [{ from: 'Účtárna', subj: 'Sázka platí', time: 'Pátek', body: 'Do konce měsíce. Jinak myješ nádobí v kuchyňce. Všechno. I ty hrnky z minulého kvartálu.' }],
      sent: [], files: [{ name: 'vitrina_inventar.xls', info: '3 položky', body: 'Klávesnice (kafe, ředitel). Myš (1998). Toner (funkční!). Volné místo: 1.' }], trash: [],
    },
    mirek: {
      owner: 'mirek', user: 'Mirek (IT)', password: 'ZeptejSeAI', motto: 'AI to zařídí',
      guard: 'Moment, zeptám se AI, jestli můžeš. …AI říká, že ne.',
      inbox: [{ from: 'AI', subj: 'RE: Odpověz za mě na všechno', time: 'dnes', body: 'Odpovězeno na 214 e-mailů. Ve 213 případech jsem doporučila restart.' }],
      sent: [{ to: 'Uživatelé', subj: 'RE: Nefunguje mi…', time: 'dnes, 214×', body: 'Dobrý den, zkuste to prosím vypnout a zapnout. S pozdravem Mirek (AI)' }],
      files: [], trash: [],
    },
    boss: {
      owner: 'boss', user: 'Ing. Vrána', password: 'Hole-in-1', motto: 'synergie',
      guard: '*zvedne hůl* Na ten počítač nesahá ani moje asistentka. Je tam strategie.',
      inbox: [
        { from: 'Centrála', subj: 'Čtvrtletní report – kde je?', time: 'Pondělí 7:00', body: 'Očekáváme report do konce dne. Loni jste poslal fotku golfového hřiště.' },
        { from: 'Golf Club Corpora', subj: 'Potvrzení: turnaj „Strategický meeting“', time: 'Pátek', body: 'Váš strategický meeting (18 jamek) je potvrzen na příští středu.' },
      ],
      sent: [{ to: 'Centrála', subj: 'RE: Čtvrtletní report', time: 'Pondělí 7:05', body: 'Na reportu intenzivně pracuji. Osobně.' }],
      files: [{ name: 'Strategie.doc', info: '1 slovo', body: '???' }],
      trash: [{ name: 'Report_Q3_muj_pokus.doc', info: 'smazáno', body: 'Graf. Roste. (nedokončeno)' }],
    },
    vendula: {
      owner: 'vendula', user: 'Vendula Krásná', password: 'Jednorozec_7', motto: 'filtruji přístup',
      guard: 'Na můj stůl se nesahá. Ani pohledem. Na počítač už vůbec ne.',
      inbox: [{ from: 'Ing. Vrána', subj: 'Kde mám dveře?', time: 'dnes', body: 'Vendulo, kde mám dveře?\n\nV.' }],
      sent: [{ to: 'Ing. Vrána', subj: 'RE: Kde mám dveře?', time: 'dnes', body: 'Vpravo, pane řediteli. Jako včera.' }],
      files: [{ name: 'Kdo co bere z kuchyňky.xls', info: '412 řádků', body: 'Jogurt (jahodový): podezřelý č. 1 – IT. Hrnek „Nejlepší zaměstnanec“: nový z marketingu.' }],
      trash: [],
    },
    dana: {
      owner: 'dana', user: 'Recepce', password: 'Monitoruju12let', motto: 'vstupní prostory',
      guard: 'Tohle je recepce, ne internetová kavárna.',
      inbox: [{ from: 'Kurýr', subj: 'Balík pro „IT, suterén“', time: 'každý den', body: 'Sedm pizz. Jako vždy. Nechám na recepci, dolů nejdu.' }],
      sent: [], files: [{ name: 'Návštěvy_2019-2026.xls', info: '1 řádek', body: '2019: 1 návštěva (seděla na lavičce).' }], trash: [],
    },
  },

  // ---------------------------------------------------------------
  //  DIALOGY
  //  start: id uzlu (nebo funkce vracející id)
  //  who:   výchozí mluvčí ('npc' | 'player' | 'narrator')
  //  uzel:  { text, who?, do?(g), next?, choices: [...] }
  //         text může být i pole – řádky se vypíšou postupně
  //  volba: { text, if?(g), once?, do?(g), reply?, next?, end? }
  //   - `reply` = odpověď a návrat k volbám aktuálního uzlu
  //   - `next`  = přechod na jiný uzel (s `reply` se nejdřív vypíše odpověď)
  //  Volba „Ukončit rozhovor“ se přidává automaticky.
  // ---------------------------------------------------------------
  dialogs: {
    // ---------- Ludmila Zahořklá: vstupní dotazník (z Corpora_poc) ----------
    ludmila: {
      start: (g) => (g.f('onboarded') ? 'root' : 'intro'),
      nodes: {
        intro: {
          text: (g) => [
            `*vzdychne si* No tak… ${g.name}, že jo? Takže vy jste ta nová posila na front office.`,
            `Já jsem Ludmila Zahořklá z personálního oddělení. Vítejte ve firmě ${g.company}, i když si myslím, že jste měl začínat až příští týden.`,
            'No ale už jste tady, tak si asi budu muset udělat čas. Potřebuju po vás, abyste vyplnil povinný vstupní dotazník.',
            'Je to další byrokracie, ale bez toho vás nemůžu pustit do systému. Takže se ptám – jste spíše ranní ptáče, nebo noční sova?',
          ],
          choices: [
            { text: 'Rozhodně ranní ptáče', do: (g) => { g.addPerk('ranni'); g.setStat('energy', 85); }, reply: 'No konečně něco rozumného. Ranní ptáče aspoň nepřijdou pozdě na porady. Zapíšu si to.', next: 'smoking' },
            { text: 'Noční sova', do: (g) => { g.addPerk('sova'); g.setStat('energy', 60); }, reply: 'Hmm, noční sova… To znamená, že budete nejspíš chodit pozdě a stěžovat si na ranní schůzky. Typické.', next: 'smoking' },
            { text: 'Co to znamená?', next: 'explain' },
          ],
        },
        explain: {
          text: [
            '*podrážděně si povzdychne* No super, další, který neví, na co se ho ptám…',
            'Ptám se na to, protože někteří lidé pracují líp ráno, jiní večer. Nic složitého na tom není.',
            'Takže se rozhodněte – jste ranní typ, nebo večerní? A prosím vás, tentokrát odpovězte přímo.',
          ],
          choices: [
            { text: 'Rozhodně ranní ptáče', do: (g) => { g.addPerk('ranni'); g.setStat('energy', 85); }, reply: 'No konečně něco rozumného. Zapíšu si to.', next: 'smoking' },
            { text: 'Noční sova', do: (g) => { g.addPerk('sova'); g.setStat('energy', 60); }, reply: 'Hmm, noční sova… Typické.', next: 'smoking' },
          ],
        },
        smoking: {
          text: 'Dobře, další otázka. Kouříte?',
          choices: [
            { text: 'Jsem nekuřák', do: (g) => g.addPerk('nekurak'), reply: 'Dobře, aspoň nebudete smrdět kouřem a chodit každou chvíli na pauzu. To oceňuju.', next: 'teambuilding' },
            { text: 'Ano, kouřím', do: (g) => { g.addPerk('kurak'); g.give('cigarettes'); }, reply: 'Hmm… No tak aspoň budete mít společnost u kuřáků za budovou. Ale nezneužívejte to s pauzami.', next: 'teambuilding' },
          ],
        },
        teambuilding: {
          text: 'Poslední otázka. Jak se stavíte k firemním teambuildingům?',
          choices: [
            { text: 'Miluju je!', reply: '*dlouze se na vás podívá* Zapíšu si „podezřelé“.', next: 'done' },
            { text: 'Jsou povinné?', reply: 'Jsou.', next: 'done' },
            { text: 'Mám alergii na lanová centra.', reply: 'Tu má každý. Zapíšu si „ano“.', next: 'done' },
          ],
        },
        done: {
          text: (g) => [
            `No tak, hotovo. Dokumenty máte vyplněné, ${g.name}. Teď už vás nemůžu držet.`,
            'Tady je vaše zaměstnanecká karta. Výtah vás s ní pustí jen do pater, kde máte co dělat.',
            'A teď jděte za svým vedoucím. Dušan, front office, druhé patro. Sedí v té prosklené kukani. A snažte se nedělat problémy, mám už tak dost práce.',
          ],
          do: (g) => { g.set('onboarded'); g.give('badge'); g.toast('Získáno: Zaměstnanecká karta 🪪'); },
          choices: [{ text: 'Děkuji za čas, paní Zahořklá.', reply: '*vzdychne si* Jo jo.', end: true }],
        },
        root: {
          text: (g) => (g.npcRoom('ludmila') === 'kitchen' ? (g.f('gossip_day') === g.day && g.hour < g.f('gossip_until') ? '*šeptem* Pssst. Teď ne. Probíráme Dušana.' : 'Mám pauzu. Na obědě nejsem personální oddělení. Jsem jen žena s řízkem.')
            : g.npcRoom('navratil') === 'hr' ? '*nervózně přechází* Jestli to neopraví, tak neodejdou mzdy! Ty se totiž počítají v systému, který jede jenom v DOSu!'
            : '*vzdychne si* Zase vy? No super…'),
          choices: [
            { text: 'V kuchyňce na front office se probírají drby o Dušanovi.', if: (g) => g.f('rep_smoke_asked') && !g.f('gossip_day') && g.npcRoom('ludmila') === 'hr' && g.npcRoom('navratil') === 'hr',
              do: (g) => { g.set('gossip_day', g.day); g.set('gossip_from', g.hour); g.set('gossip_until', g.hour + 1); },
              reply: '*oči jí zasvítí* O Dušanovi? …Jdu si jen pro kafe. Na pět minut. Pane Navrátile, ať je to hotový, než se vrátím!', end: true },
            whereAccounting('Účtárna? Čtvrté patro. Odblokuju vám to na kartě. A pozdravujte Bobana. Chudák.'),
            { text: 'Franta mě měl zaškolit. Nezaškolil.', if: (g) => g.f('q_onb') === 1 && !g.f('know_pass') && !g.f('hr_reported') && !g.f('snitched'), next: 'hr_escalate' },
            { text: 'Franta finguje schůzky s klienty. Chodí místo nich do fitka.', if: (g) => g.f('gossip_franta') && g.f('q_onb') === 1 && !g.f('snitched') && !g.f('know_pass'), next: 'hr_snitch' },
            about('O čem je vlastně moje práce?', 'O hodnotách. Síla, disciplína, cílevědomost, profit. Máte to v popisu pracovní pozice. Ten vám dodám, až bude schválený. Podán byl v roce 2021.'),
            { text: 'Nesu vám čokoládu.', if: (g) => g.has('chocolate'), next: 'choco', do: (g) => { g.take('chocolate'); g.add('karma', 2); g.mod('stress', -5); g.relAdd('ludmila', 2); } },
            { text: 'Musím vám něco nahlásit. Týká se to IT.', if: (g) => g.f('bra_offer') && !g.f('pc_fixed') && !g.f('reported_it'), next: 'report' },
            { text: 'Můžu dostat jinou fotku na kartu?', once: true, reply: 'Ne. Typické.' },
            { text: 'Jak dlouho tady pracujete?', once: true, reply: 'Dvacet sedm let. Přežila jsem čtyři ředitele, tři fúze a jednu „digitální transformaci“. Ta byla nejhorší.' },
            { text: 'Proč tu blikají zářivky?', once: true, reply: 'Žádost o výměnu jsem podala v roce 2019. Formulář B-12. Čeká se na schválení formuláře B-11.' },
            { text: 'Kde je tu kuřárna?', if: (g) => g.perk('kurak'), once: true, reply: 'Za budovou. Zadními dveřmi z recepce. A nechoďte tam každou hodinu, já to vidím.' },
            { text: 'Ten šéf se úplně zbláznil…', once: true, reply: '*skoro se usměje* To si nezapíšu.' },
          ],
        },
        // stížnost na Frantu: HR to „eskaluje“, ale nic se nestane (jen Dušan je naštvaný)
        hr_escalate: {
          text: [
            '*praští propiskou o stůl* Franta! To je celý front office! Nikdo nikoho nezaškolí, nikdo nic neví, a pak se diví, že jim lidi utíkají ve zkušebce.',
            'Tohle budu eskalovat. Hned píšu Dušanovi e-mail. *ťuk ťuk ťuk* Odesláno. S vykřičníkem. Se třemi.',
            'Tak. Vyřízeno. Běžte, oni si vás teď zaškolí. *vrátí se k papírům*',
          ],
          do: (g) => { g.set('hr_reported'); g.relAdd('dusan', -1); },
        },
        // napráskání Franty na HR: Ludmila je nadšená, front office hráče nenávidí
        hr_snitch: {
          text: [
            'Já to věděla! No jasný, přece by nezhubnul jen tak.',
            '*zapisuje si to třemi různými propiskami* Fitko. V pracovní době. Místo klientů. Tohle jde do osobního spisu. Jeho.',
            'Vy jste první slušný člověk z front office za dvacet sedm let. Vyřiďte mu, že vás má zaškolit. Hned. Jinak si ho předvolám.',
          ],
          do: (g) => {
            g.set('snitched', 'hr'); g.relAdd('ludmila', 4);
            FRONT.forEach((id) => g.relAdd(id, -4, true));
            g.toast('Front office se to dozví do pěti minut. Všichni kolegové ▼▼');
          },
        },
        report: {
          text: [
            '*poprvé za celý den zvedne oči od papírů* …Podprsenku. Asistentky ředitele. Za opravu počítače.',
            '*vzdychne si* Dvacet sedm let. Tohle je potřetí. Pokaždé Kája.',
            '*vytočí číslo* Radku? Zahořklá. Ano, zase Kája. Ne, nechci slyšet nic o sázce. Počítač nového kolegy na front office. Hned. Ano, HNED.',
            'Tak. Do deseti minut to máte opravené. A ve sklepě vás teď budou nenávidět. Zapíšu si to. Jako „statečné“.',
          ],
          do: (g) => { g.set('reported_it'); g.set('it_hostile'); ['ajtak', 'kaja', 'mirek', 'sam', 'vitek'].forEach((id) => g.relAdd(id, -2, true)); g.relAdd('ludmila', 1); g.set('pc_fixed'); g.take('ticket'); g.add('karma'); g.advance(10); g.toast('Počítač opraven na příkaz HR 💻 · IT tě teď nemá rádo'); },
        },
        choco: {
          text: [
            '*zarazí se* To je… moje čokoláda. Z mého šuplíku.',
            '*dlouhá pauza* …Ale nikdo mi za dvacet sedm let nic nevrátil. Děkuju. Zapíšu si to. Pozitivně.',
          ],
          do: (g) => g.toast('Ludmila tě má (skoro) ráda. +2 karma'),
        },
      },
    },

    boss: {
      start: (g) => (!g.f('onboarded') ? 'nopapers' : !g.f('q_report') ? 'intro' : g.f('q_report') === 2 ? 'done' : g.has('report') ? 'deliver' : 'waiting'),
      nodes: {
        nopapers: {
          text: 'Vy jste kdo? Nový? *prohlíží si vás* Nejdřív papíry u paní Zahořklé. Bez vstupního dotazníku pro mě neexistujete.',
          choices: [{ text: 'Ale já jsem…', reply: 'Neexistujete. Ještě. Personální je v prvním patře.' }],
        },
        intro: {
          text: (g) => `*soustředěně pateuje, míček těsně mine jamku* …Á, vy jste ten od Dušana. ${g.name}, že? Dušan mi slíbil report. Dušan mi vždycky něco slíbí a pak pošle někoho jiného. Potřebuju ho na stole ${g.hour < 13 ? 'do pěti' : 'do zítřka do pěti, jsem velkorysý'}. Žádné výmluvy, žádné „počítač nefunguje“.`,
          choices: [
            { text: 'Rozumím, šéfe.', next: 'accept' },
            { text: 'Můj počítač ale nefunguje…', if: (g) => g.f('pc_broken_seen') && !g.f('pc_fixed'), reply: (g) => `Co jsem právě říkal? Synergie, ${g.name}!` },
            { text: 'Je to můj první den…', once: true, reply: 'Tak to máte jedinečnou příležitost udělat první dojem. Do pěti.' },
            { text: 'Jsem tu už od sedmi.', if: (g) => g.perk('ranni') && g.hour < 10, once: true, do: (g) => { g.add('karma'); g.relAdd('boss', 1); }, reply: 'Od sedmi? To se mi líbí. Já jsem tu od devíti, ale moje vize je tu od šesti.' },
            { text: 'Nejlíp pracuju večer.', if: (g) => g.perk('sova'), once: true, do: (g) => g.mod('stress', 5), reply: 'Večer? Výborně. Pak můžete zůstat přesčas. Neplaceně, samozřejmě – to je investice do kariéry.' },
          ],
        },
        accept: {
          text: 'Výborně. A pamatujte – v reportu musí všechno růst. I to, co klesá.',
          // od téhle chvíle má hráčův počítač modrou smrt (pc_fixed = false)
          do: (g) => {
            g.set('q_report', 1); g.set('pc_fixed', false); g.set('report_due', g.hour < 13 ? g.day : 'next'); g.mod('stress', 10);
            g.toast(g.hour < 13 ? 'Nový úkol: čtvrtletní report do 17:00' : 'Nový úkol: čtvrtletní report do zítřejších 17:00');
          },
        },
        waiting: {
          text: (g) => (g.hour >= 15 ? '*pat* Tik tak. *pat* Tik tak.' : '*nezvedne oči od míčku* Report? Ne? Tak co tady děláte? Rušíte mi strategii.'),
          do: (g) => { if (g.hour >= 15) g.mod('stress', 5); },
          choices: [
            { text: 'Co přesně má v reportu být?', reply: 'Čísla. Grafy. Hlavně ať to vypadá, že rosteme.' },
            { text: 'Můj počítač pořád nefunguje.', if: (g) => g.f('pc_broken_seen') && !g.f('pc_fixed'), once: true, reply: '*zamíří, patuje, mine* Vidíte? Ani já nemám vždycky ideální podmínky. A taky si nestěžuju. Od toho máme IT. Někde dole.' },
            { text: 'Hrajete golf? Teď? V kanceláři?', once: true, reply: 'Strategický meeting. Každý pat je rozhodnutí. Každá jamka je kvartál. Tahle jamka je… letošní třetí kvartál.' },
            { text: 'Kdy máte vlastně volno vy?', once: true, reply: 'Já? Já mám golf. To je taky práce. Networking.' },
          ],
        },
        deliver: {
          text: 'To je report? Ukažte…',
          choices: [{ text: 'Předat report', next: 'delivered', do: (g) => { g.take('report'); g.set('q_report', 2); g.set('report_done_day', g.day); g.add('karma', (g.f('insider') ? 3 : 2) - (g.f('report_late') ? 1 : 0)); if (!g.f('report_late')) g.relAdd('boss', 1); g.mod('stress', -25); } }],
        },
        delivered: {
          text: (g) => (g.f('insider')
            ? `Hm. Modrá a oranžová! Grafy rostou a jsou přesně v korporátních barvách. ${g.name}, vy jste talent! Možná z vás jednou bude středně vyšší management.`
            : `Hm. Grafy rostou. Barvy jsou… skoro korporátní. Dobře, ${g.name}. Možná z vás jednou bude středně vyšší management.`),
          do: (g) => g.toast(g.f('insider') ? 'Úkol splněn! +3 karma ⭐' : 'Úkol splněn! +2 karma ⭐'),
        },
        done: {
          text: 'Report jsem přeposlal do centrály. Pod svým jménem, samozřejmě.',
          choices: [{ text: 'Pod SVÝM jménem?', once: true, reply: (g) => `Týmová práce, ${g.name}. Týmová práce.` }],
        },
      },
    },

    // ---------- IT ve sklepě ----------
    ajtak: {
      start: 'root',
      nodes: {
        root: {
          text: (g) => (g.npcRoom('ajtak') === 'kitchen' ? 'Nevidíš, že obědvám? Moje mikrovlnka, můj čas.'
            : g.f('it_hostile') ? '*ani se neotočí* Á, udavač. Co zas?'
            : g.f('pc_fixed') ? 'Zase ty? Co zas nefunguje?'
            : g.f('it_ready') ? '*sundá jedno sluchátko* No?'
            : g.f('it_restart_order') ? (g.f('it_restart_done') ? '*ani se neotočí* Tak co? Restartováno?' : '*ani se neotočí* Už jsi to restartoval? Ne? Tak co tu děláš.')
            : g.f('it_smoke') ? '*kašle* Někdo nám podpálil ventilaci! Bod tři, větrat… *všimne si tě* Kdo jsi? To je fuk. Co chceš?'
            : '*sundá jedno sluchátko* Kdo tě sem pustil? …To je fuk. Co chceš?'),
          choices: [
            { text: 'Můj počítač má modrou obrazovku.', if: (g) => inIT(g) && !g.f('pc_fixed') && !g.f('it_laughed'), next: 'laugh1' },
            { text: 'Restartoval jsem to. Pořádně. Nepomohlo.', if: (g) => inIT(g) && g.f('it_restart_done') && !g.f('it_ready') && !g.f('pc_fixed'), next: 'terms' },
            { text: 'Vždyť jsem to restartoval už ráno!', if: (g) => inIT(g) && g.f('it_restart_order') && !g.f('it_restart_done') && !g.f('pc_fixed'), reply: 'To říká každej. Nevěřím. Běž nahoru a restartuj to pořádně.' },
            { text: 'Tak mi s tím pomoz. Prosím.', if: (g) => inIT(g) && g.f('it_ready') && !g.f('pc_fixed'), next: 'terms' },
            { text: 'Tady je ticket. A kafe.', if: (g) => inIT(g) && g.f('it_ready') && !g.f('pc_fixed') && g.has('ticket') && g.has('coffee'), next: 'fix' },
            { text: 'Ticket mám. A taky jsem byl vzhůru do tří.', if: (g) => inIT(g) && g.f('it_ready') && !g.f('pc_fixed') && g.has('ticket') && g.perk('sova') && !g.has('coffee'), next: 'owl_fix' },
            { text: 'Kde vezmu kafe?', if: (g) => g.f('it_ready') && !g.f('pc_fixed') && !g.has('coffee'), reply: 'Kuchyňka ve druhém patře, chodbou z front office. Hrnky jsou v myčce. Čisté. Teoreticky.' },
            { text: 'Spravíš mi to teď? Když už jsi tady…', if: (g) => g.npcRoom('ajtak') === 'kitchen' && !g.f('pc_fixed'), reply: 'Na obědě nejsem IT. Jsem jen chlap s gulášem. Za tři čtvrtě hodiny ve sklepě.' },
            { text: 'Tiskárna hlásí zásobník C.', if: (g) => g.f('print_sent') && !g.f('printer_fixed'), reply: 'Tiskárny? To není IT, to je okultismus. Za tím jdi za panem Novákem, údržbářem.' },
            about('Nevíš, co vlastně nahoře děláme?', 'Tickety. Všechno, co děláte, skončí jako ticket. Tak asi vyrábíte tickety.'),
            ...IT_DEAL,
            { text: 'Proč sedíte ve sklepě?', once: true, reply: 'Nepotřebujem okna. Svět je v monitoru. A ve sklepě nás nenajde ředitel. Zatím to funguje.' },
            { text: 'Proč máte před dveřmi vysavač s minou?', once: true, reply: 'Bezpečnost. Mina je falešná. Vysavač bohužel ne, ten tě fakt přejede.' },
            { text: 'Ten šéf se úplně zbláznil…', once: true, reply: 'Je to magor.' },
            { text: 'Nečum.', once: true, reply: 'Nečumim, kámo.' },
          ],
        },
        laugh1: { text: '*otočí se ke klukům* Slyšíte to? Modrou obrazovku!', next: 'laugh2' },
        laugh2: { who: 'kaja', text: '*řehtá se* A zkoušel jsi to vypnout a zapnout? Hahaha. Nový, co?', next: 'laugh3' },
        laugh3: { who: 'mirek', text: 'Moment, zeptám se AI. …AI říká, ať se zeptáš AI.', next: 'restart_order', do: (g) => g.set('it_laughed') },
        restart_order: {
          text: 'Tak hele, nováčku. Zkoušel jsi to restartovat?',
          choices: [
            { text: 'Ano. Desetkrát.', do: (g) => g.set('it_restart_order'), reply: 'To říká každej. Nevěřím ti ani slovo. Běž nahoru, restartuj to pořádně a pak přijď. Nebo nechoď.', end: true },
            { text: 'Ne…', do: (g) => g.set('it_restart_order'), reply: 'No vidíš. Devadesát procent naší práce. Běž nahoru, restartuj to a pak přijď. Nebo nechoď.', end: true },
          ],
        },
        terms: {
          do: (g) => g.set('it_ready'),
          text: (g) => [
            'Restartoval a nepomohlo. Hm. To se stává asi tak… pokaždé.',
            'Hele. Nahoru nejezdíme. Výtah tam jezdí, my ne. Nahoře je denní světlo a ředitel. Obojí nám škodí.',
            g.has('ticket')
              ? 'Ticket máš, to je začátek. Ale bez kafe nefunguju. Ani já, ani tvůj počítač. Dones kafe a spravím ti to vzdáleně.'
              : 'Vzdáleně bych to spravil. Ale bez ticketu nic nedělám. Zavolej helpdesk. Ano, ticket ti nic nevyřeší. Ale bez něj se nic nevyřeší.',
          ],
          choices: [
            { text: 'Fakt nikdo nepůjde nahoru?', if: (g) => !g.f('bra_offer') && !g.f('it_hostile'), once: true, replyWho: 'kaja', reply: '*ztiší hlas* Já bych šel. Ale něco to stojí. Pojď pak za mnou.', do: (g) => g.set('kaja_hint') },
          ],
        },
        fix: {
          text: 'Konečně… *srk* Ticket 4711, jo. *ťuk ťuk ťuk* Vzdálená plocha, restart… Hotovo. Nainstaloval jsem ti aktualizace. Všech 147.',
          do: (g) => { g.take('coffee'); g.take('ticket'); g.set('pc_fixed'); g.advance(15); g.relAdd('ajtak', 1); g.toast('Počítač opraven 💻'); },
        },
        owl_fix: {
          text: ['*poprvé se na tebe pořádně podívá* Do tří? Deploy v pátek večer?', 'Jeden z nás. Sovy drží spolu. Kafe nepotřebuju, ticket stačí. …*ťuk ťuk* Hotovo, vzdáleně.'],
          do: (g) => { g.take('ticket'); g.set('pc_fixed'); g.add('karma'); g.advance(15); g.relAdd('ajtak', 1); g.toast('Počítač opraven – sovy drží spolu 🦉'); },
        },
      },
    },

    kaja: {
      start: 'root',
      nodes: {
        root: {
          text: (g) => (g.f('it_hostile') ? '*zaklapne notebook* Hele, udavač. Tady nic, tady nikdo.' : g.f('pc_fixed') ? '*hraje hru* Hm?' : '*nehne se od monitoru* Co je?'),
          choices: [
            { text: 'Prý bys šel nahoru spravit počítač?', if: (g) => g.f('it_ready') && !g.f('pc_fixed') && !g.f('bra_offer') && !g.f('it_hostile'), next: 'offer' },
            { text: 'Tak ještě jednou. Co přesně chceš?', if: (g) => g.f('bra_offer') && !g.f('pc_fixed') && !g.has('bra'), reply: 'Podprsenku asistentky ředitele. Do vitríny. Je to sázka s klukama z účtárny. Dlouhá historie.' },
            { text: 'Mám to.', if: (g) => g.has('bra') && !g.f('pc_fixed'), next: 'deal' },
            ...IT_DEAL,
            { text: 'Co je to za vitrínu?', once: true, reply: 'Trofeje. Klávesnice, do které ředitel vylil kafe. Myš z roku 1998. Poslední funkční toner. A jedno volné místo.' },
            { text: 'Nečum.', once: true, reply: 'Nečumim. Monitoruju.' },
          ],
        },
        offer: {
          text: ['*rozhlédne se a ztiší hlas* Jo, šel bych. Osobně. Nahoru. Po schodech.', 'Ale něco za něco. Přines mi podprsenku asistentky ředitele.'],
          do: (g) => { g.set('bra_offer'); g.toast('Kája chce… protislužbu. 🙈'); },
          choices: [
            { text: 'Cože?!', once: true, reply: 'Do vitríny. Je to sázka. Neptej se.' },
            { text: 'To nemyslíš vážně.', once: true, reply: 'Myslím. A pospěš si, ve čtyři mi končí směna. Teda… jako by mi začínala.' },
            { text: 'Tohle nahlásím.', once: true, reply: '*pokrčí rameny* Klidně. Uvidíme, komu se pak bude restartovat počítač. Pořád dokola.' },
          ],
        },
        deal: {
          text: (g) => [
            g.f('bra_from') === 'locker'
              ? '*převezme ji s posvátnou úctou* Ty jo. Přímo z její skříňky? Jsi legenda. Tohle se nikdy nestalo.'
              : '*převezme ji s posvátnou úctou* Ty jo. To je ona? …Jo. To je ona. Určitě.',
            'Slovo ajťáka. Jedu nahoru. *odchází k výtahu a na dvacet minut mizí v denním světle*',
          ],
          do: (g) => {
            g.take('bra'); g.take('ticket'); g.set('pc_fixed'); g.set('bra_deal'); g.relAdd('kaja', 2); g.advance(20); g.add('karma', -1);
            g.toast('Počítač opraven. Kája má novou trofej 🏆 (−1 karma)');
          },
        },
      },
    },

    mirek: {
      start: 'root',
      nodes: {
        root: {
          text: 'Moment, zeptám se AI.',
          choices: [
            ...IT_DEAL,
            { text: 'Co tady vlastně děláš?', once: true, reply: 'Zadávám úkoly AI. AI je dělá. Pak AI kontroluje, jestli je udělala. Já kontroluju, jestli kontrolovala. Plný úvazek.' },
            { text: 'Může mi AI spravit počítač?', if: (g) => !g.f('pc_fixed'), reply: 'AI říká: „Zkuste to vypnout a zapnout.“ Vidíš? Už je skoro jako my.' },
            { text: 'Kdo je vlastně váš šéf?', once: true, reply: 'Radek. Šéf IT. Pořád sedí na poradách nahoře. Visí dole na recepci jako zaměstnanec měsíce, březen 2019. Skener ho zná líp než my.' },
            { text: 'Nečum.', once: true, reply: 'Nečumim. Zeptám se AI, jestli čumim.' },
          ],
        },
      },
    },

    // ---------- asistentka ředitele a uklízečka ----------
    vendula: {
      start: 'root',
      nodes: {
        root: {
          text: (g) => (g.npcRoom('vendula') === 'kitchen' ? 'Mám oběd. Přístup k panu řediteli se teď nefiltruje. Bohužel.'
            : g.npcRoom('vendula') === 'recepce' ? '*drží obří kytici* Někdo mi poslal květiny! Dvanáct let nic a teď růže. …To jste nebyl vy, že ne?'
            : !g.f('onboarded') ? 'Dobrý den. Máte domluvenou schůzku? Nemáte. Máte vůbec kartu? Nemáte. Personální je v prvním patře.'
            : 'Pan ředitel má strategický meeting. Hraje minigolf na koberci. Běžte dál, ale nic nerozbijte. A nešlapejte na jamku.'),
          choices: [
            { text: 'Můžu jít za panem ředitelem?', reply: (g) => (g.f('onboarded') ? 'Dveře vpravo. Klepat nemusíte, stejně neodpoví.' : 'Bez vstupního dotazníku pro něj neexistujete. Pro mě taky ne.') },
            { text: 'Jak dlouho tady pracujete?', once: true, reply: 'Dost dlouho na to, abych věděla, kdo co bere z kuchyňky. A kdo co bere odjinud.' },
            { text: 'Máte ráda květiny?', once: true, reply: 'Kdo nemá? Za dvanáct let mi tu nikdo neposlal ani kaktus. Kurýr by stejně musel nechat kytku na recepci, sem nahoru nikoho cizího nepouštím.' },
            { text: 'Kdo ví…', if: (g) => g.npcRoom('vendula') === 'recepce', once: true, do: (g) => g.relAdd('vendula', 1), reply: '*zčervená* Kdo ví… No. Musím je dát do vody. A pak zpátky nahoru. Pan ředitel beze mě neví, kde má dveře.' },
            whereAccounting('Účtárna je ve čtvrtém. Odblokuji vám to. Pan ředitel tam stejně nikdy nejezdí, říká, že tam „smrdí realita“.'),
            { text: 'Kdy chodíte na oběd?', once: true, reply: 'Ve dvanáct. A skříňku mám zamčenou, kdyby vás to zajímalo. …Proč by vás to zajímalo?' },
            { text: 'Hezké… boty.', once: true, do: (g) => { g.mod('stress', 3); g.relAdd('vendula', -1); }, reply: 'Tohle si zapíšu. A nebude to pozitivní.' },
            { text: 'Nepůjčila byste mi… podprsenku?', if: (g) => g.f('bra_offer') && !g.has('bra') && !g.f('pc_fixed'), next: 'outrage' },
            { text: 'Nečum.', once: true, reply: 'Já nečumím. Já filtruju přístup.' },
          ],
        },
        outrage: {
          text: ['*dlouhé, velmi dlouhé ticho*', 'Cože jste to řekl?', '*zvedne telefon* Paní Zahořklá? Tady Vendula. Máme tu… situaci. Ano, ten nový. Ano. Hned.'],
          choices: [
            { text: 'To byl vtip! Pro ajťáky! Je to sázka!', next: 'fired' },
            { text: '*mlčet a doufat*', next: 'fired' },
          ],
        },
        fired: {
          who: 'ludmila',
          text: (g) => [
            `*o deset minut později na personálním* *vzdychne si* Dvacet sedm let. A tohle je poprvé, co vyhazuju někoho v první den${g.hour < 12 ? ' ještě před obědem' : ''}.`,
            `Zapíšu si to, ${g.name}. Kartu, prosím.`,
          ],
          choices: [{ text: 'Odevzdat kartu', do: (g) => { g.take('badge'); g.set('fired'); g.endDay(); } }],
        },
      },
    },

    bozena: {
      start: 'root',
      nodes: {
        root: {
          text: (g) => (g.npcRoom('bozena') === 'uklid' ? 'Tady se nepleteš. Tady se uklízí. Co chceš?' : '*vytírá* Nešlapej mi na mokrý. Já to uklidím, ty si dej pozor, kdo co bere.'),
          choices: [
            about('Nevíte, o čem tahle firma vlastně je?', 'O bordelu. Všechno je to o bordelu. Vy ho děláte, já ho uklízím. Zbytek jsou porady.'),
            { text: 'Hledám… podprsenku. Pro Káju.', if: (g) => g.f('bra_offer') && !g.has('bra') && !g.f('pc_fixed') && !g.f('bra_lost_taken'), next: 'give_bra' },
            { text: 'Co je v té krabici ztrát a nálezů?', once: true, reply: 'Všechno, co tu lidi ztratí. Klíče, nervy, podprsenky z vánočního večírku. Nesahat.' },
            { text: 'Jak dlouho tu uklízíte?', once: true, reply: 'Od doby, kdy tu byl ještě koberec. Koberec odešel. Já zůstala.' },
            { text: 'Proč je v chodbě vysavač s minou?', once: true, reply: 'To je ajťáků. Můj vysavač je normální. Jen mi ho vždycky ukradnou a nalepí na něj krabici.' },
            { text: 'Nečum.', once: true, reply: 'Já nečumím. Já vidím špínu.' },
          ],
        },
        give_bra: {
          text: ['*dlouze se na tebe podívá* Pro Káju, co? Každej rok někdo přijde.', '*sáhne do krabice* Na. Je tu od vánočního večírku 2019. Čí je, nevím. Ale Kája to taky nepozná.'],
          do: (g) => { g.give('bra'); g.set('bra_lost_taken'); g.set('bra_from', 'bozena'); g.mod('stress', 5); g.toast('Získáno: Podprsenka 👙 (z ostudy, ne z krádeže)'); },
        },
      },
    },

    kreativka: {
      start: 'root',
      nodes: {
        root: {
          text: (g) => (g.npcRoom('kreativka') === 'kitchen' ? 'Mňam, quinoa s avokádem. Chceš ochutnat? Ne? Tvoje škoda.' : 'Ahoj. Co potřebuješ?'),
          choices: [
            about('Ty, o čem je vlastně naše práce?', 'O spokojenosti zákazníků. Myslím. Já jim dělám kruhy. Co s nimi dělá front office, to fakt nevím.'),
            { text: 'Na čem pracuješ?', once: true, reply: 'Na novém logu pro klienta. Je to kruh. Klient chce, aby byl víc kulatý.' },
            { text: 'Nevíš, kde mám hrnek?', if: (g) => g.f('it_ready') && !g.f('mug_found'), reply: 'Nový hrnek? V myčce v kuchyňce jich je spousta. Vezmi ten „Nejlepší zaměstnanec“, ten nikdo nechce.' },
            { text: 'Tiskárna nefunguje.', if: (g) => g.f('print_sent') && !g.f('printer_fixed'), reply: 'Na tu sahá jen pan Novák, údržbář. Poznáš ho podle cinkání klíčů. A podle kouře, chodí kouřit za budovu.' },
            { text: 'Jaké jsou korporátní barvy?', if: (g) => g.f('q_report') === 1 && !g.f('report_written') && g.rel('kreativka') >= 3, once: true, reply: 'Oficiálně? „Dynamická modř a progresivní oranž“. Neoficiálně modrá a oranžová. Vrána nic jiného nepozná.', do: (g) => g.set('insider') },
            { text: 'Taky nekouříš?', if: (g) => g.perk('nekurak'), once: true, reply: 'Ne, já jen vapuju mango. To se nepočítá. To je aromaterapie.' },
            { text: 'Zalil jsem fíkus.', if: (g) => g.f('watered') && !g.f('bara_plant'), do: (g) => { g.set('bara_plant'); g.add('karma'); g.relAdd('kreativka', 1); }, reply: 'Fakt? Ty jsi poklad! Fíkus Bohouš ti děkuje. Já taky.' },
            { text: 'Ten šéf se úplně zbláznil…', once: true, reply: 'Je to magor.' },
            { text: 'Nečum.', once: true, reply: 'Nečumim, kámo.' },
          ],
        },
      },
    },

    udrzbar: {
      start: (g) => (g.npcRoom('udrzbar') === 'kurarna' && !g.has('lighter') && !g.f('lighter_given') ? 'lighter' : 'root'),
      nodes: {
        lighter: {
          text: (g) => (g.perk('kurak')
            ? ['*potáhne* Co tu stojíš s cigárem v puse a nic? Nemáš oheň, co?', '*hodí ti zapalovač* Nech si ho. Mám jich dvacet. Nikdo tu nic nezamyká, tak všechno skončí u mě.']
            : ['*potáhne* Co je? Mám pauzu.', '*vytáhne z kapsy zapalovač a strčí ti ho do ruky* Na, ať tu nestojíš jak tvrdý Y. Nech si ho, mám jich dvacet. Člověk nikdy neví, kdy bude potřebovat oheň.']),
          do: (g) => { g.set('lighter_given'); g.give('lighter'); g.toast('Získáno: Zapalovač 🔥'); },
          next: 'root',
        },
        root: {
          text: (g) => (g.npcRoom('udrzbar') === 'kurarna' ? '*potáhne* Co je? Mám pauzu.' : 'Co je? Spěchám. Někdo zase spláchnul do záchodu hrnek.'),
          choices: [
            about('Nevíte, co se tu vlastně dělá?', 'Já tu dělám údržbu. Co děláte vy nahoře, to nevím. Ale svítíte u toho hodně.'),
            { text: 'Tiskárna hlásí zaseknutý papír v zásobníku C.', if: (g) => g.f('print_sent') && !g.f('printer_fixed'), next: 'printer' },
            { text: 'Zapálíme si? (10 min)', if: (g) => g.perk('kurak') && g.npcRoom('udrzbar') === 'kurarna' && !g.f('smoked_novak'), next: 'smoke' },
            { text: 'Vy tady kouříte?', if: (g) => !g.perk('kurak') && g.npcRoom('udrzbar') === 'kurarna', once: true, reply: 'Ne, já tu větrám. A ty tu co děláš, když nekouříš? Jdi pracovat.' },
            { text: 'Co je tamhle za rohem?', if: (g) => g.npcRoom('udrzbar') === 'kurarna', once: true, reply: 'Servisní ulička. Končí tam ventilace ze sklepa, od ajťáků. Občas je odtamtud slyšet, jak se smějou. Nevím čemu. Asi nám.' },
            { text: 'Znáte ajťáky ze sklepa?', once: true, reply: 'Jednou jsem jim šel opravit topení. Ten jejich vysavač s minou mě honil až do výtahu. Od té doby si topí sami. Pizzou.' },
            { text: 'Proč máte u sebe tolik klíčů?', once: true, reply: 'Protože tady nikdo nic nezamyká. Tak to zamykám já.' },
            { text: 'Jak dlouho tu pracujete?', once: true, reply: 'Od doby, kdy to tu byla státní tiskárna. Tiskárny mě nenáviděj odjakživa. Já je taky.' },
          ],
        },
        printer: {
          text: 'Zásobník C? Ten neexistuje. Klasika. Musí se do ní kopnout z levé strany, na úrovni loga… *odchází, ozve se rána* …Hotovo. Tiskne.',
          do: (g) => { g.set('printer_fixed'); g.advance(15); g.mod('stress', -5); g.toast('Tiskárna opravena 🖨️'); },
        },
        smoke: {
          text: [
            '*podá ti zapalovač* No vida, kolega. Konečně někdo normální z front office.',
            'Víš, co ti řeknu? Vrána reporty nečte. Kouká jen, jestli grafy rostou a jestli jsou v korporátních barvách. Modrá a oranžová. Nic víc.',
          ],
          do: (g) => { g.set('smoked_novak'); g.set('insider'); g.relAdd('udrzbar', 1); g.set('last_smoke', g.hour); g.advance(10); g.mod('stress', -25); g.mod('energy', 5); g.toast('Insider info: Vrána miluje modrou a oranžovou 🤫'); },
        },
      },
    },

    dana: {
      start: (g) => (g.f('met_dana') ? 'root' : 'first'),
      nodes: {
        first: {
          text: (g) => [
            `Dobrý den, ${g.company}, jak vám mohu… Aha! Vy budete ten nový. ${g.name}, že?`,
            'Kartičku zaměstnance ještě nemáte, takže vás budova nezná. Odblokuju vám výtah do prvního patra, na personální. Jinam vás to zatím nepustí.',
            'Paní Zahořklá vás čeká. Teda nečeká, ale musíte za ní.',
          ],
          do: (g) => { g.set('met_dana'); g.toast('Nový úkol: vstupní dotazník na personálním'); },
          choices: [
            { text: 'Je tu někde kafe?', once: true, reply: 'Kuchyňka je ve druhém patře, chodbou z front office. Kávovar tam je. Hrnky… teoreticky.' },
            { text: 'Jak se tu pracuje?', once: true, reply: 'Dobře. Teda, já jsem tu teprve dvanáct let. Ještě se rozkoukávám.' },
          ],
        },
        root: {
          text: (g) => (g.perk('ranni') && g.hour < 10 ? 'Dobré ráno! Vy jste taky ranní? Konečně někdo, kdo nechodí v 9:58.' : `Dobrý den, ${g.company}, jak vám mohu… jo, to jsi ty. Ahoj.`),
          choices: [
            about('Co se vlastně na front office dělá?', 'Front office? To jste vy vepředu. Děláte… to přední. Hlavně s úsměvem. Víc nevím, já jsem recepce.'),
            { text: 'Nemáte tu pro mě balíček?', if: (g) => g.f('invoice_paid') && !g.f('package_taken'), do: (g) => { g.set('package_taken'); g.give('package'); },
              reply: 'Fíha, to je rychlost! Zrovna přišel. Jedna zářivka. Na dodejce třikrát „URGENTNÍ“. To tu nikdo nikdy nenapsal ani jednou.' },
            whereAccounting('Účetní? Čtvrté patro. Odblokuju vám ho. A pokud tam bude smrdět treska, tak to není porucha, to je provoz.'),
            { text: 'Kde je personální?', if: (g) => !g.f('onboarded'), reply: 'První patro. Výtah. Paní Zahořklá. Hodně štěstí.' },
            { text: 'Kde najdu ředitele?', reply: (g) => (!g.f('ceo_access') ? 'Ředitele? V pátém. Ale tam vás karta nepustí, vedení je jen na pozvání. Váš šéf je Dušan, druhé patro.' : g.f('q_report') ? 'Nahoře ve čtvrtém. Vendula vám řekne víc. Nebo míň. Spíš míň.' : 'Čtvrté patro, vedení. Výtahem až nahoru. Nejdřív ale musíte přes Vendulu. Hodně štěstí.') },
            { text: 'Kde sedí IT?', once: true, reply: 'Ve sklepě. Výtahem na mínus jedničku. Nikdo tam nejezdí dobrovolně. Stážista č. 7 tam jel pro toner v roce 2019.' },
            { text: 'Kde je tu kuřárna?', if: (g) => g.perk('kurak'), once: true, reply: 'Zadními dveřmi za recepcí. Za budovou, vedle kontejneru na strategie.' },
            { text: 'Kdy je oběd?', once: true, reply: 'Ve dvanáct. Ajťák chodí v 11:59, aby měl nejlepší místo u mikrovlnky.' },
            { text: 'Funguje výtah?', once: true, reply: 'Funguje. Jen občas zastaví mezi patry, aby sis promyslel svá životní rozhodnutí.' },
            { text: 'Nečum.', once: true, reply: 'Já nečumím. Já monitoruju vstupní prostory.' },
          ],
        },
      },
    },

    // ---------- dialogy s předměty ----------
    exit: {
      who: 'narrator',
      start: 'root',
      nodes: {
        root: {
          text: 'Hlavní vchod. Venku je svět, kde nikdo neříká „pojďme si to sesynchronizovat“.',
          choices: [
            { text: 'Jít domů (ukončit den)', if: (g) => g.hour >= 17 || g.f('report_done_day') === g.day, next: 'leave' },
            { text: 'Jít domů hned teď', if: (g) => !(g.hour >= 17 || g.f('report_done_day') === g.day), reply: 'Ne. Šéf by tě viděl na kameře. Má kameru i ve vchodu. Hlavně ve vchodu.' },
            { text: 'Jít se projít ven', once: true, reply: 'Venku začalo pršet. Vždycky, když se chceš jít projít, prší. To je firemní benefit.' },
          ],
        },
        leave: { text: 'Dveře se za tebou zavírají. Konec směny.', do: (g) => g.endDay() },
      },
    },

    pc: {
      who: 'narrator',
      start: (g) => (g.f('pc_fixed') ? 'menu' : 'broken'),
      nodes: {
        broken: {
          text: 'Modrá obrazovka smrti. Pod smutným smajlíkem stojí: „Váš počítač narazil na problém. Kontaktujte IT. IT nekontaktujte.“',
          do: (g) => g.set('pc_broken_seen'),
          choices: [
            { text: 'Zkusit ho restartovat (10 min)', if: (g) => !(g.f('it_restart_order') && !g.f('it_restart_done')), do: (g) => { g.advance(10); g.mod('stress', 5); }, reply: 'Restart trvá deset minut a skončí stejnou modrou obrazovkou. Tohle chce IT.' },
            { text: 'Restartovat pořádně, jak chtěl Ondra (10 min)', if: (g) => g.f('it_restart_order') && !g.f('it_restart_done'), do: (g) => { g.advance(10); g.mod('stress', 5); g.set('it_restart_done'); }, reply: 'Vypneš. Počkáš. Zapneš. Počkáš. …Modrá obrazovka. Smajlík vypadá, že to čekal. Ty taky.' },
            { text: 'Hledat kontakt na IT', once: true, reply: 'Na rámečku monitoru je nalepený vybledlý lísteček: „IT HELPDESK – linka 4711“. Pod tím: „Nevolat po 16:00. Ani před.“' },
            { text: 'Kopnout do počítače', once: true, do: (g) => g.mod('stress', -3), reply: 'Počítač se ani nehne. Smajlík se tváří ještě smutněji. Ulevilo se ti, jemu ne.' },
          ],
        },
        ...flowerNodes('eshop', 'menu'),
        menu: {
          text: (g) => (g.f('report_written') ? 'Report je hotový. Na ploše bliká ikona tiskárny.' : 'Prázdný dokument „Report_Q3.docx“. Kurzor bliká. Vyčítavě.'),
          choices: [
            { text: (g) => (g.f('old_report') ? 'Napsat report podle loňského (20 min)' : 'Napsat čtvrtletní report (1 h)'), if: (g) => g.f('q_report') === 1 && !g.f('report_written'), next: 'write' },
            { text: 'Napsat report… o čem vlastně?', if: (g) => !g.f('q_report'), reply: 'Zatím po tobě žádný report nikdo nechce. Užij si to, dokud to jde.' },
            { text: 'Poslat report na tiskárnu', if: (g) => g.f('report_written') && !g.f('print_sent'), do: (g) => g.set('print_sent'), reply: 'Odesláno. Z tiskárny se ozval zvuk, který nevěstí nic dobrého.' },
          ],
        },
        solitaire: {
          text: 'Solitaire. Karty jsou rozdané od minulého kvartálu. Někdo tu hru nechal v půlce. Asi tvůj předchůdce.',
          choices: [{ text: 'Zahrát si (30 min)', do: (g) => { g.advance(30); g.mod('stress', -10); }, reply: 'Vyhrál jsi. Nikdo to neviděl. Jako všechny tvé úspěchy.' }],
        },
        write: {
          text: (g) => [
            g.f('old_report')
              ? 'Otevřeš loňský report z archivu HR, změníš rok a tři čísla. Hotovo za dvacet minut. Ludmila by byla hrdá. Nebo by tě nahlásila.'
              : 'Zkopíruješ loňský report, změníš čísla, přidáš slova „synergie“, „agilní“ a „škálovatelný“. Hotovo.',
            g.f('insider') ? 'Grafy přebarvíš na modrou a oranžovou. Korporátně dokonalé.' : '',
          ],
          do: (g) => {
            g.advance((g.f('old_report') ? 20 : 60) + (g.f('it_hostile') ? 20 : 0)); g.mod('energy', -10); g.set('report_written'); g.toast('Report napsán. Teď ho vytisknout.');
            if (g.f('it_hostile')) g.toast('IT ti „náhodou“ spustilo povinné aktualizace. +20 minut.');
          },
          next: 'menu',
        },
      },
    },

    phone: {
      who: 'narrator',
      start: 'idle',
      sound: { open: 'pickup', close: 'hangup', keys: true },
      nodes: {
        idle: {
          text: 'Pevná linka. Béžová, s kroucenou šňůrou a štítkem „RYCHLÁ VOLBA: 1 – IT HELPDESK · 2 – KVĚTINÁŘSTVÍ · 3 – PIZZERIE (jen pro IT)“.',
          exitText: 'Položit sluchátko',
          choices: [
            { text: 'Zavolat IT helpdesk (rychlá volba 1)', if: (g) => !g.f('helpdesk_done'), do: hd, next: 'hd_root' },
            { text: 'Zavolat IT helpdesk znovu', if: (g) => g.f('helpdesk_done'), do: hd, reply: 'Automat tě pozná podle čísla: „Váš ticket 4711 je ve frontě na pozici 311. Gratulujeme k postupu.“ *cvak*' },
            { text: 'Zavolat do květinářství (rychlá volba 2)', if: (g) => !g.f('flowers_at'), next: 'flowers' },
            { text: 'Zavolat do pizzerie (rychlá volba 3)', once: true, reply: '„Pizzerie Bit & Byte. Doručujeme jen do suterénu, máme tam stálé zákazníky. Sedm pizz denně. Vy nejste z IT? Tak to bohužel.“' },
          ],
        },
        ...flowerNodes('phone', 'idle'),
        ...HD_NODES,
      },
    },

    oldpc: {
      who: 'narrator',
      start: 'root',
      nodes: {
        root: {
          text: 'Starý počítač s Windows 98. Ventilátor zní jako startující letadlo. Nikdo ho nevypnul od roku 2004.',
          choices: [
            { text: 'Prohledat archiv', if: (g) => !g.f('old_report'), do: (g) => { g.set('old_report'); g.advance(10); g.toast('Nalezeno: loňský report v archivu 💾'); }, reply: 'Ve složce REPORTY_FINAL_FINAL2 najdeš loňský čtvrtletní report. Ušetří ti spoustu práce. Pošleš si ho mailem.' },
            { text: 'Přečíst „Zápis z porady 2003“', once: true, reply: '„Bod 1: Zavést nový systém. Bod 2: Zrušit nový systém.“ Nic se nezměnilo.' },
            { text: 'Zahrát Hledání min (15 min)', do: (g) => g.advance(15), reply: 'Bouchl jsi na prvním políčku. Jako na první poradě.' },
          ],
        },
      },
    },

    board: {
      who: 'narrator',
      start: 'root',
      nodes: {
        root: {
          text: 'Firemní nástěnka. Připínáčky drží spíš ze zvyku.',
          choices: [
            { text: 'Číst oznámení', reply: ['„Teambuilding: lanové centrum. Účast povinná, zábava dobrovolná.“', '„Kdo si půjčil sešívačku z HR, vraťte ji. Víme, kdo jste. — L. Z.“'] },
            { text: 'Nabídky práce', reply: '„Hledáme: senior junior specialistu s 10 lety praxe do 25 let. Nabízíme: ovoce ve středu.“' },
            { text: 'Menu na tento týden', once: true, reply: '„Pondělí: řízek. Úterý: řízek. Středa: zdravá středa (řízek bez tatarky).“' },
          ],
        },
      },
    },

    hrcoffee: {
      who: 'narrator',
      start: 'root',
      nodes: {
        root: {
          text: 'Kávovar s laminovanou cedulkou „POUZE PRO HR“.',
          choices: [
            { text: 'Natočit si kávu (+energie)', if: (g) => g.f('hrcoffee_day') !== g.day,
              do: (g) => { g.set('hrcoffee_day', g.day); g.mod('energy', 25); g.advance(5); if (g.npcRoom('ludmila') === 'hr') g.mod('stress', 10); },
              reply: (g) => (g.npcRoom('ludmila') === 'hr'
                ? 'Ludmila si odkašle. Hlasitě. Káva je výborná, ale cítíš se provinile.'
                : 'Káva z HR je o třídu lepší než ta v kuchyňce. Teď chápeš, proč má cedulku.') },
            { text: 'Natočit si další', if: (g) => g.f('hrcoffee_day') === g.day, reply: 'Na displeji naskočí: „Denní limit pro jiná oddělení vyčerpán.“ Jak to ví?' },
          ],
        },
      },
    },

    vending: {
      who: 'narrator',
      start: 'root',
      nodes: {
        root: {
          text: 'Automat na sladkosti. Polovina políček je prázdná, druhá polovina je prošlá.',
          choices: [
            { text: 'Koupit tyčinku (+energie)', if: (g) => g.f('snack_day') !== g.day, do: (g) => { g.set('snack_day', g.day); g.mod('energy', 15); }, reply: 'Tyčinka se zasekla. Po třech ranách vypadly dvě. Dobrý den.' },
            { text: 'Koupit další', if: (g) => g.f('snack_day') === g.day, reply: 'Automat ti vrátil minci. Pak ji snědl. Dnes už ne.' },
            { text: 'Zatřást automatem', once: true, reply: 'Vypadl lísteček: „Vidím tě. — Údržba“.' },
          ],
        },
      },
    },

    scanner: {
      who: 'narrator',
      start: 'root',
      nodes: {
        root: {
          text: (g) => (g.f('it_door_open') ? 'Terminál svítí zeleně: „DVEŘE ODEMČENY. DĚKUJEME, ŽE JSTE NEZDRŽOVAL.“' : 'Terminál s obličejovým skenerem. Displej: „PŘISTUPTE. NEUSMÍVEJTE SE. NIKDY.“'),
          // stačí se na skener podívat – od teď dává smysl fotka šéfa IT na recepci
          do: (g) => g.set('scanner_tried'),
          choices: [
            { text: 'Postavit se před skener', if: (g) => !g.f('it_door_open'), sfx: 'scanFail', do: (g) => g.set('scanner_tried'), reply: 'SKENUJI… OBLIČEJ NEROZPOZNÁN. ZAMĚSTNANEC? NEPRAVDĚPODOBNÉ.' },
            { text: 'Přiložit zaměstnaneckou kartu', if: (g) => g.has('badge') && !g.f('it_door_open'), sfx: 'scanFail', reply: 'KARTY NEJSOU PODPOROVÁNY OD ROKU 2015. POUŽIJTE OBLIČEJ.' },
            { text: 'Udělat ředitelský výraz', once: true, sfx: 'scanFail', reply: 'ROZPOZNÁNO: ING. VRÁNA. PŘÍSTUP ODEPŘEN. ŘEDITEL DO SKLEPA NESMÍ (SMĚRNICE 112).' },
            { text: 'Přiložit fotku šéfa IT', if: (g) => g.has('photo') && !g.f('it_door_open'), sfx: 'scanOk',
              do: (g) => { g.take('photo'); g.set('it_door_open'); g.set('it_door_by', 'photo'); g.toast('Dveře do IT odemčeny 🔓'); },
              reply: ['SKENUJI… VÍTEJTE, RADKU. MÁTE 4 812 NEVYŘEŠENÝCH TICKETŮ.', '*cvak* Dveře do IT se odemkly. Fotku si terminál nechal. Asi ji má rád.'] },
          ],
        },
      },
    },

    ventout: {
      who: 'narrator',
      start: 'root',
      nodes: {
        root: {
          text: (g) => (g.f('it_smoke') ? 'Z vyústění se pořád kouří. Ve sklepě je teď asi pořádně „vyvětráno“.'
            : g.f('cardboard_in') ? 'V rámu vyústění vězí karton. Čeká. Jako všichni v téhle firmě.'
            : 'Vyústění ventilační šachty ze sklepa. Rám je přelepený lepicí páskou. Fouká z něj teplý vzduch a vůně pizzy. Tady dýchá IT.'),
          // prozkoumáním šachty se odemkne karton v kontejneru v kuřárně
          do: (g) => g.set('saw_ventout'),
          choices: [
            { text: 'Podívat se do šachty', once: true, do: (g) => g.set('saw_ventout'), reply: 'Šachta vede šikmo dolů, do sklepa. Slyšíš z ní smích a cvakání klávesnic. Ajťáci. A vůně pizzy.' },
            { text: 'Zastrčit do vyústění karton', if: (g) => g.has('cardboard') && !g.f('cardboard_in'), do: (g) => { g.take('cardboard'); g.set('cardboard_in'); }, reply: 'Karton zapadl do rámu. Sedí tam, jako by tam vždycky patřil.' },
            { text: 'Zapálit karton', if: (g) => g.f('cardboard_in') && !g.f('it_smoke') && g.has('lighter'),
              do: (g) => { g.set('it_smoke'); g.set('it_door_open'); g.set('it_door_by', 'smoke'); g.add('karma', -1); g.mod('stress', 8); g.advance(5); g.toast('🚨 Ve sklepě se rozječel požární hlásič! (−1 karma)'); g.sfx('alarm'); },
              reply: ['Karton chytne. Ventilace funguje obráceně, jako všechno v téhle firmě, a kouř nasaje dovnitř.', 'Zpod země se ozve siréna, kašel a výkřik: „Otevřete dveře! Vyvětrat! Bod tři!“'] },
            { text: 'Zapálit karton', if: (g) => g.f('cardboard_in') && !g.f('it_smoke') && !g.has('lighter'), reply: 'Čím? Pohledem?' },
          ],
        },
      },
    },

    lostfound: {
      who: 'narrator',
      start: 'root',
      nodes: {
        root: {
          text: 'Krabice „ZTRÁTY A NÁLEZY“. Deštníky, jedna bota, klíče od neexistujících dveří a… nechtěj vědět.',
          choices: [
            { text: 'Prohrabat se tím', once: true, reply: 'Najdeš firemní propisku z roku 2003. Pořád nepíše. Taky jmenovku „Stážista č. 7“. Co se s ním asi stalo?' },
            { text: 'Vzít podprsenku z vánočního večírku', if: (g) => g.f('bra_offer') && !g.has('bra') && !g.f('pc_fixed') && !g.f('bra_lost_taken') && g.npcRoom('bozena') !== 'uklid',
              do: (g) => { g.give('bra'); g.set('bra_lost_taken'); g.set('bra_from', 'lost'); g.add('karma', -1); g.toast('Získáno: Podprsenka 👙 (−1 karma)'); },
              reply: 'Vytáhneš ji dvěma prsty. Někde v budově se otřásla lidská důstojnost. Hlavně tvoje.' },
            { text: 'Vzít podprsenku z vánočního večírku', if: (g) => g.f('bra_offer') && !g.has('bra') && !g.f('pc_fixed') && !g.f('bra_lost_taken') && g.npcRoom('bozena') === 'uklid',
              reply: 'Paní Božena si odkašle: „Do ztrát a nálezů se sahá přese mě.“' },
          ],
        },
      },
    },

    // =================================================================
    //  FRONT OFFICE – seznámení se šéfem a quest „Zaškolení“
    //  q_onb: 1 = zaškolení běží, 2 = hotovo (zhlédnuté onboarding.mp4)
    //  know_pass = hráč zná heslo „lopata“; snitched = komu napráskal Frantu
    // =================================================================
    dusan: {
      start: (g) => (g.npcRoom('dusan') === 'meet_hall' ? 'uninvited' : !g.f('q_onb') ? 'intro'
        : g.f('q_deal') === 'called' ? 'deal' : g.f('q_deal') === 1 ? 'deal_busy' : 'root'),
      nodes: {
        intro: {
          text: (g) => [
            `Áááá, tady ho máme! ${g.name}! Čerstvá krev! Pojď dál, sedni si. Vlastně si nesedej, nemám čas.`,
            'Já jsem Dušan. Vedoucí front office. Pro tebe prostě Dušan. Jsme tu jedna velká rodina. Rodina, která dodává value.',
            'Co přesně děláme? Skvělá otázka, tu mám rád. Děláme front office. To je to vepředu. Detaily ti řeknou kolegové, já to menežuju.',
            'Důležitý jsou porady. Úterý briefing, středa brainstorming, čtvrtek retrospektiva. Vždycky v devět, třetí patro. Tam ti dám zpětnou vazbu. Zpětnou vazbu dávám rád. V pátek má poradu vyšší management, tam… tam mají jinou agendu.',
          ],
          next: 'call',
        },
        call: {
          // Franta přijde do kukaně, jen když je zrovna na front office
          do: (g) => {
            const r = g.npcRoom('franta');
            if (r === 'office' || r === 'dusan') { g.npcPlace('franta', 'dusan', 520, 570); g.set('franta_called', true); } else g.set('franta_called', false);
          },
          text: (g) => (g.f('franta_called')
            ? ['*zmáčkne interkom* Franto! Ke mně! …Výborně, tady je.', 'Franto, tohle je náš nový kolega. Zaškolíš ho. Všechno mu ukaž. Máš na to tolik času, kolik potřebuješ. Do oběda.']
            : ['*zmáčkne interkom* Franto! …Franto? *podívá se přes sklo na prázdnou židli*', 'Franta je na schůzce s klientem. Skvělej chlap, pořád u klientů. Až se vrátí, zaškolí tě. Deleguju to na něj.']),
          next: (g) => (g.f('franta_called') ? 'franta' : 'outro'),
        },
        franta: {
          who: 'franta',
          text: ['*ani nezvedne oči od telefonu* Jo. Jasně. Zaškolím.', 'Hele, běž si zatím sednout na svoje místo. Ten stůl úplně vlevo, u okna. Já za tebou dojdu.'],
          next: 'outro',
        },
        outro: {
          text: 'Tak. Vyřešeno. Delegováno. Vidíš? To je management. A teď běž, běž, mám call.',
          do: (g) => { g.set('q_onb', 1); g.set('onb_start', g.hour); g.set('onb_day', g.day); g.npcResume('franta'); g.toast('Nový úkol: zaškolení'); },
        },
        root: {
          text: (g) => (g.f('q_report') === 2 ? 'Report pro CEO odevzdán? Výborně. Skvělá práce. Moje.'
            : g.f('q_onb') === 2 ? 'Tak co ten report pro CEO? Hlavně ať tam je vidět moje vedení.'
            : 'No? Rychle, mám za minutu call.'),
          choices: [
            { text: 'Franta mě nezaškolil. Nemám ani heslo k…', if: (g) => g.f('q_onb') === 1 && !g.f('know_pass') && !g.f('snitched'), next: 'phone' },
            { text: 'Franta ty schůzky s klienty finguje. Chodí místo nich do fitka.', if: (g) => g.f('gossip_franta') && g.f('q_onb') === 1 && !g.f('snitched') && !g.f('know_pass'), next: 'snitch' },
            about('O čem je vlastně naše práce?', 'Skvělá otázka! O value. O deliveringu. O tom být customer-centric. Vezmeme si to offline.'),
            { text: 'Kdy že jsou ty porady?', reply: 'Úterý briefing, středa brainstorming, čtvrtek retro. V devět, třetí patro. Kdo přijde pozdě, dostane zpětnou vazbu. Kdo nepřijde, dostane e-mail.' },
            { text: 'Co vlastně děláš ty?', once: true, reply: 'Já? Dávám zpětnou vazbu. Briefinguju. Menežuju. Bez toho by se to tu rozpadlo. Co přesně, to se nedá říct jednou větou. Ani dvěma.' },
            { text: 'Nečum.', once: true, do: (g) => g.relAdd('dusan', -1), reply: 'Já nečumím. Já monitoruju výkon. A tohle si zapíšu do zpětné vazby.' },
          ],
        },
        // začne vysvětlovat situaci → zazvoní telefon → vyhodí hráče a zatáhne žaluzie
        phone: {
          sfx: 'ring',
          text: ['Franta tě neza— moment. *zvoní telefon* Ano? ANO! Jasně že jsem on top of it! Synergie, přesně!', '*zakryje sluchátko* Teď ne! Mám důležitej call. Zpátky na front, šup šup!'],
          // žaluzie zůstanou hodinu zatažené
          do: (g) => { g.set('dusan_blinds_until', g.hour + 1); g.set('dusan_tried'); },
          exitText: 'Vycouvat z kukaně',
          choices: [{ text: 'Ale já jen…', do: (g) => g.goto('office') }],
        },
        snitch: {
          text: [
            'Cože? Fitko? V pracovní době? *zamyslí se* …A mě nepozval?',
            'Výborně, že jsi přišel rovnou za mnou. To je ownership. To je loajalita. To si budu pamatovat. Minimálně do příští porady.',
            'Vyřiď Frantovi, že jsem řekl, ať tě zaškolí. Hned. A ať mi pošle rozpis tréninků. Kvůli… kontrole.',
          ],
          do: (g) => { g.set('snitched', 'dusan'); g.relAdd('franta', -4); g.relAdd('dusan', 1); },
        },
        // ---------- quest 3: velký obchodní případ ----------
        deal: {
          text: [
            'Á, tady jsi. Zavři. Tohle je důvěrný.',
            'Franta má otevřený velký obchodní případ. Kalous & syn. Největší případ kvartálu. A Franta si zrovna dneska vzal sick day. *ztiší hlas* Včera se vylil jak kytka.',
            'Takže to dotáhneš ty. Všechny informace k tomu má Franta v e-mailu. Zavolám na IT, ať ti ty maily z jeho schránky přepošlou. Zkusím nezapomenout.',
            'Máš k tomu nějaký otázky?',
          ],
          do: (g) => g.set('q_deal', 1),
          choices: [
            { text: 'O jakého klienta přesně jde?', once: true, reply: 'Velkýho. Strategickýho. Kalous & syn. Detaily máš v mailu. Teda budeš mít.' },
            { text: 'Co přesně mám dotáhnout?', once: true, reply: 'Ten případ. Dotáhnout. Až do konce. Do closingu. To je takový to… finále.' },
            { text: 'Co je Frantovi?', once: true, reply: 'Sick day. Prý chřipka. Na Instagramu měl včera v noci šest panáků a selfie s barmanem, takže… chřipka.' },
            { text: 'Co tady vlastně děláme?', do: (g) => g.add('karma', -1), reply: 'Na takový blbý otázky fakt nemám čas. Běž dotahovat.', end: true },
            { text: 'Žádné otázky. Jdu na to.', reply: 'Skvělý. Proaktivita. To je přesně ten mindset. Běž.', end: true },
          ],
        },
        // po zadání se k Dušanovi hráč už nedostane
        deal_busy: {
          do: (g) => g.set('dusan_blinds_until', Math.max(g.f('dusan_blinds_until') || 0, g.hour + 1)),
          text: (g) => (g.f('deal_checked')
            ? ['IT? Jo, IT. Řešim to. *zvoní mu telefon* Ano! Jasně! Synergie!', '*zakryje sluchátko* Teď fakt ne. Mám call. A pak další call. Ven!']
            : ['Teď ne, mám call. Ten případ je teď tvůj. Běž dotahovat.']),
          exitText: 'Vycouvat z kukaně',
          choices: [{ text: 'Ale…', do: (g) => g.goto('office') }],
        },
        uninvited: {
          text: 'Já jsem samozřejmě zvaný. Jen čekám na vhodný moment ke vstupu. Timing je základ leadershipu. Běž pracovat.',
          choices: [{ text: 'Ty dveře jsou zamčené.', once: true, reply: 'Zamčené zvenku. To je jiná věc než zamčené pro mě.' }],
        },
      },
    },

    franta: {
      start: 'root',
      nodes: {
        root: {
          text: (g) => (g.f('franta_told') ? 'Heslo máš, video máš. Tím jsi zaškolenej. Co ještě?'
            : g.f('snitched') ? '*založí ruce na prsou* Tak tys mě napráskal. Gratuluju. Co chceš?'
            : g.f('q_onb') === 1 ? '*kouká do telefonu* Jo, jo. Hned jsem u tebe. Za chvilku.'
            : 'Hm? Ty jsi ten novej? Hele, teď nemůžu, mám za chvíli klienta.'),
          choices: [
            { text: 'Měl jsi mě přijít zaškolit.', if: (g) => g.f('q_onb') === 1 && !g.f('know_pass') && !g.f('snitched'), once: true, do: (g) => g.add('fr_asked'), reply: 'Jo, jasně. Hele, je to jednoduchý. Prostě děláš front office. Klienti, procesy, takový ty věci. To se poddá.' },
            { text: 'A co mám tedy konkrétně dělat?', if: (g) => g.f('q_onb') === 1 && !g.f('know_pass') && !g.f('snitched'), once: true, do: (g) => g.add('fr_asked'), reply: 'Konkrétně? No… konkrétně to, co je zrovna potřeba. Hlavně nic nepokaz. A kdyby něco, zeptej se.' },
            { text: 'Fakt to potřebuju. Řekni mi aspoň heslo k počítači.', if: (g) => g.f('q_onb') === 1 && !g.f('know_pass') && !g.f('snitched') && (g.f('fr_asked') || 0) >= 2, do: (g) => g.set('fr_refused'), reply: 'Hele, narovinu. Já z toho nic nemám. Za zaškolení mi nikdo nic nedá a jen mi to sežere čas. A čas jsou peníze, kámo.' },
            // po vyslechnutí drbů: dvě cesty, hráč si musí vybrat jednu
            { text: 'Ty jsi teda vymakanej. Kam chodíš cvičit?', if: (g) => g.f('gossip_franta') && g.f('q_onb') === 1 && !g.f('know_pass') && !g.f('snitched'), next: 'flatter' },
            { text: 'Vím, že ty tvoje „schůzky s klienty“ jsou ve fitku.', if: (g) => g.f('gossip_franta') && g.f('q_onb') === 1 && !g.f('know_pass') && !g.f('snitched'), next: 'blackmail' },
            // po napráskání na HR nebo u Dušana
            { text: (g) => (g.f('snitched') === 'hr' ? 'Paní Zahořklá vzkazuje, že mě máš zaškolit. Hned.' : 'Dušan říkal, ať mě zaškolíš. Hned.'), if: (g) => g.f('snitched') && g.f('q_onb') === 1 && !g.f('franta_told'), next: 'forced' },
            about('O čem je vlastně tahle práce?', 'O klientech. Hlavně o schůzkách s klienty. Těch mám hodně. Proto nemám čas.'),
            { text: 'Kam pořád chodíš?', once: true, reply: 'Za klienty. Budování vztahů. To je dřina, kámo. Úplně cítím, jak roste… portfolio.' },
            { text: 'Nečum.', once: true, reply: 'Nečumim. Skenuju příležitosti.' },
          ],
        },
        flatter: {
          text: [
            '*poprvé zvedne oči od telefonu a rozzáří se* Je to vidět, co? Fitko naproti. Dvakrát denně. Nohy v pondělí nikdy nevynechávám.',
            'Hele, ty jsi v pohodě. Tak poslouchej: IT dává nováčkům první heslo vždycky stejný. „lopata“. Malým, bez háčků.',
            'A na ploše máš soubor onboarding.mp4. Pusť si to a máš zaškoleno. Víc toho tady nikdo neví ani po deseti letech.',
          ],
          do: (g) => { g.relAdd('franta', 1); g.set('know_pass'); g.set('franta_told'); g.toast('Heslo k tvému počítači: lopata'); },
        },
        blackmail: {
          text: [
            '*zbledne a schová telefon* Kdo ti to… Potichu! Tohle nikomu neříkej.',
            'Dobře, dobře! Heslo je „lopata“. IT ho dává všem nováčkům. A na ploše máš onboarding.mp4, to si pusť a jsi zaškolenej.',
            'A teď na mě nemluv. A hlavně o tom nemluv.',
          ],
          do: (g) => { g.relAdd('franta', -4); g.set('know_pass'); g.set('franta_told'); g.toast('Heslo k tvému počítači: lopata'); },
        },
        forced: {
          text: [
            '*procedí mezi zuby* Heslo je „lopata“. Na ploše máš onboarding.mp4. Pusť si to.',
            'Tím jsi zaškolenej. A až budeš příště něco potřebovat, zeptej se toho, komu jsi žaloval.',
          ],
          do: (g) => { g.set('know_pass'); g.set('franta_told'); g.toast('Heslo k tvému počítači: lopata'); },
        },
      },
    },

    // kolegové z front office: zaškolit nemůže nikdo, každý má svůj důvod
    jitka: {
      start: 'root',
      nodes: {
        root: {
          text: (g) => (g.rel('jitka') <= 1 ? '*sundá si sluchátko* S práskači se nebavím. Mám hovor.' : '*ukáže na sluchátka* Promiň, mám hovor. *nikdo na lince není*'),
          choices: [
            { text: 'Mohla bys mi ukázat, co mám dělat?', if: (g) => g.f('q_onb') === 1 && !g.f('know_pass'), reply: 'Ráda bych, ale mám hovor. A pak další hovor. A pak hovor o těch hovorech. Zkus Frantu.' },
            about('O čem je vlastně tahle práce?', 'O zákaznících. Hlavně jim nikdy nic neslibuj. A nic jim neříkej. A když zavolají, přepoj je.'),
            { text: 'S kým pořád mluvíš?', once: true, reply: 'Se zákazníky. Ptají se, co naše firma dělá. Přepojuju je na oddělení, které to ví. Zatím jsem ho nenašla.' },
            { text: 'Nečum.', once: true, reply: 'Nečumím. Poslouchám. To je moje práce.' },
          ],
        },
      },
    },
    radim: {
      start: 'root',
      nodes: {
        root: {
          text: (g) => (g.rel('radim') <= 1 ? '*nezvedne oči* Udavač. Běž, nebo mi přestane sedět další sloupec.' : '*nezvedne oči od tabulky* Teď ne. Nesedí mi to o tři koruny.'),
          choices: [
            { text: 'Mohl bys mě zaškolit? Franta nepřišel.', if: (g) => g.f('q_onb') === 1 && !g.f('know_pass'), reply: 'Teď opravdu ne. Dělám uzávěrku. Za březen. Až ji dodělám, rád ti všechno ukážu. Počítej tak s příštím březnem.' },
            about('Co tady vlastně děláme?', 'Čísla. Čísla musí sedět. S čím mají sedět, to nikdo neví, ale musí.'),
            { text: 'Tři koruny?', once: true, reply: 'Tři koruny. Od března. Dušan říká, ať to zaokrouhlím. Dušan nikdy nedělal uzávěrku.' },
            { text: 'Nečum.', once: true, reply: 'Já nečumím. Já kontroluju součty.' },
          ],
        },
      },
    },
    sarka: {
      start: 'root',
      nodes: {
        root: {
          text: (g) => (g.rel('sarka') <= 1 ? '*odvrátí se* Já… já se s tebou asi bavit nemám. Promiň.' : 'Ahoj! Ty jsi nový? Já taky. Teda… čtvrtým rokem.'),
          choices: [
            { text: 'Mohla bys mi ukázat, co a jak?', if: (g) => g.f('q_onb') === 1 && !g.f('know_pass'), reply: 'Já bych moc ráda, ale sama ještě nejsem zaškolená. Franta říkal, že za mnou dojde. To bylo před čtyřmi lety. Nechci ho uhánět.' },
            about('Nevíš, o čem tahle práce vlastně je?', 'O profitu? Asi? Nebo o spokojenosti zákazníků. Na poradách se říká obojí. Já si to jen zapisuju.'),
            { text: 'Jak ses dostala do počítače?', if: (g) => g.f('q_onb') === 1 && !g.f('know_pass'), once: true, reply: 'To už si nepamatuju. Bylo to nějaké nářadí. Nebo zelenina? Promiň, je to čtyři roky.' },
            { text: 'Nečum.', once: true, reply: 'Promiň! Já nechtěla. Zapíšu si, že nemám čumět.' },
          ],
        },
      },
    },
    zdenek: {
      start: 'root',
      nodes: {
        root: {
          text: (g) => (g.rel('zdenek') <= 1 ? '*zavře pasiáns* Práskače tu nemáme rádi, mladej.' : '*přepne okno s pasiánsem* Co potřebuješ, mladej?'),
          choices: [
            { text: 'Nezaškolil byste mě?', if: (g) => g.f('q_onb') === 1 && !g.f('know_pass'), reply: 'Zaškolení není moje agenda. To má Franta. Já mám agendu… jinou. Momentálně srdcovou sedmu na pikovou osmu.' },
            about('O čem je vlastně tahle práce?', 'O procesech. Proces je takovej: něco nevíš, zeptáš se Franty. Franta neví, zeptá se Dušana. Dušan svolá poradu.'),
            { text: 'Jak dlouho tu jste?', once: true, reply: 'Dvaadvacet let. Popis pracovní pozice mi schvalujou od roku 2011. Tak dělám, co je potřeba. Zatím nebylo potřeba nic.' },
            { text: 'Nečum.', once: true, reply: 'Nečumim. V mým věku se tomu říká dohled.' },
          ],
        },
      },
    },

    // drby: nekuřák je vyslechne v kuchyňce, kuřák v kuřárně (při prvním vstupu)
    gossip: {
      who: 'narrator',
      start: 'n0',
      nodes: {
        n0: {
          text: (g) => (g.room === 'kurarna'
            ? 'Za kontejnerem kouří dvě paní z účtárny. Stojí zády a nevšimly si tě.'
            : 'U kávovaru stojí dvě paní z účtárny. Stojí zády a nevšimly si tě.'),
          do: (g) => g.set('gossip_franta'),
          next: 'n1',
        },
        n1: { who: 'Paní z účtárny', text: 'Slyšelas? Vrána zase poslal do centrály místo reportu fotku golfového hřiště.', next: 'n2' },
        n2: { who: 'Druhá paní z účtárny', text: 'A Dušan si nechal postavit tu skleněnou kukaň, aby bylo vidět, jak je zaneprázdněnej. Hraje tam pasiáns.', next: 'n3' },
        n3: { who: 'Paní z účtárny', text: 'A Franta z front office! Ten má každej den dvě „schůzky s klientem“. Víš, kde ty klienty má? Ve fitku naproti. Viděla jsem ho tam s činkama.', next: 'n4' },
        n4: { who: 'Druhá paní z účtárny', text: 'Nepovídej! Tak proto tak zhubnul. A já myslela, že má tolik práce.', next: 'n5' },
        n5: {
          text: 'Všimly si tě. Rozhovor okamžitě přejde na počasí.',
          do: (g) => g.toast('Drb: Franta finguje schůzky s klienty a chodí místo nich do fitka 🤫'),
        },
      },
    },

    // telefonát po dokončení zaškolení: Dušan deleguje report pro CEO
    dusan_call: {
      who: 'dusan',
      start: 'ring',
      sound: { close: 'hangup' },
      nodes: {
        ring: { who: 'narrator', sfx: 'ring', text: 'Sotva video doběhne, rozdrnčí se pevná linka na tvém stole.', next: 'talk' },
        talk: {
          text: (g) => [
            `${g.name}! Tady Dušan. Slyšel jsem, že jsi zaškolenej. Výborně. Moje práce.`,
            'Hele, potřebuju od tebe drobnost. CEO, inženýr Vrána, chce zpracovat nějaký report. Já na to teď nemám kapacitu, mám briefing o briefingu.',
            'Zajdi za ním do pátého patra a vyřeš to za mě. Kartu jsem ti nechal odblokovat. A ať to vypadá, že jsem to dělal já.',
          ],
          do: (g) => { g.set('ceo_access'); g.toast('Nový úkol: zajdi za ředitelem Vránou (5. patro)'); },
          exitText: 'Zavěsit',
          choices: [
            { text: 'Dobře…', reply: 'Skvělý. Deleguju, tedy jsem. *cvak*', end: true },
            { text: 'A co je to za report?', reply: 'Report. S grafy. Detaily jsou operativa, tu já nedělám. *cvak*', end: true },
          ],
        },
      },
    },

    // čtvrtý den bez zaškolení: Dušan si hráče zavolá a seřve ho
    dusan_yell: {
      start: 'n0',
      nodes: {
        n0: { who: 'narrator', text: 'Sotva vyjdeš z výtahu, rozletí se dveře kukaně.', next: 'yell' },
        yell: {
          text: (g) => [
            `${g.name}! Ke mně! Tři dny! TŘI DNY tu sedíš a nic neděláš! Ani ses nepřihlásil do počítače!`,
            'A jak to, že jsi dávno něco neřekl?! Komunikace! Proaktivita! To jsou přece naše hodnoty! Nebo něco podobnýho.',
            'Heslo je „lopata“. Má ho každej nováček. Na ploše máš video, pusť si ho. A příště přijď hned! Ale ne teď, mám call.',
          ],
          do: (g) => { g.set('know_pass'); g.set('yelled'); g.relAdd('dusan', -2); g.mod('stress', 10); g.toast('Heslo k tvému počítači: lopata'); },
          choices: [
            { text: 'Ale já za tebou byl…', reply: 'Výmluvy! Zpětná vazba: méně výmluv, víc ownershipu. Běž.', end: true },
            { text: 'Ano, šéfe.', reply: 'Dušane. Jsme rodina. A teď běž, rodino.', end: true },
          ],
        },
      },
    },

    // =================================================================
    //  QUEST 3 – opravář Navrátil, cigareta, účtárna
    // =================================================================
    navratil: {
      start: 'root',
      nodes: {
        root: {
          text: (g) => (g.npcRoom('navratil') === 'kurarna' ? '*potáhne* Konečně chvilka klidu.'
            : g.f('rep_friend') ? 'Á, kolega od cíga. Potřebuješ něco?'
            : g.f('rep_bailed') ? '*ani se neotočí* Hm.'
            : '*šťourá šroubovákem v rozebraném počítači, odletí jiskra* Au. No? Co je?'),
          choices: [
            { text: 'Co se tomu počítači děje?', once: true, reply: 'Vím přesně, co tomu je. Je to rozbitý.' },
            { text: 'Neměl by se na to podívat někdo z IT?', once: true, reply: 'Tohle je ještě stará poctivá práce. Procesor 486, grafika GeForce 2 a zvukovka SoundBlaster. Tomuhle ti kluci dole už vůbec nerozumí.' },
            { text: 'Nepůjčil byste mi páčidlo?', if: (g) => !g.f('rep_friend') && !g.f('screwdriver_taken'), once: true, reply: 'Myslíš si, že jsem snad půjčovna nářadí?' },
            { text: 'Nepůjčil bys mi páčidlo?', if: (g) => g.f('rep_friend') && !g.f('screwdriver_taken'),
              do: (g) => { g.set('screwdriver_taken'); g.give('screwdriver'); },
              reply: 'Půjč si, co chceš. Ale jmenuje se to Navrátil. *ukáže na bednu* Páčidlo nemám, vezmi si šroubovák. A vrať ho. Navrátil, jasný?' },
            // kuřák ho může vytáhnout na cigaretu
            { text: 'Nechcete jít radši na cígo?', if: (g) => g.perk('kurak') && !g.f('rep_smoke_asked') && g.npcRoom('navratil') === 'hr', do: (g) => g.set('rep_smoke_asked'),
              reply: 'Rád bych. Ale jestli teď půjdu a neopravím to, tak Ludmile praskne žilka. *Ludmila za ním nervózně přešlapuje*' },
            { text: 'Ludmila je pryč. Tak co, to cígo?', if: (g) => g.perk('kurak') && g.f('rep_smoke_asked') && !g.f('rep_scene') && g.npcRoom('navratil') === 'hr' && g.npcRoom('ludmila') !== 'hr',
              do: (g) => {
                g.relAdd('navratil', 1); g.set('rep_scene', 1);
                g.set('smoke_day', g.day); g.set('smoke_from', g.hour); g.set('smoke_until', g.hour + 1.5);
                g.npcPlace('navratil', 'kurarna', 700, 480); g.npcPlace('udrzbar', 'kurarna', 520, 520);
                g.goto('kurarna');
              } },
            { text: 'Došly zářivky. Kde seženu nové?', if: (g) => g.f('bulb_shelf_checked') && !g.f('know_rep_pass'), do: (g) => { g.set('know_rep_pass'); g.toast('Heslo k Navrátilovu počítači: lakatos67'); },
              reply: 'Jestli došly, tak je objednej z mýho počítače. Je v kumbálu v suterénu, vedle úklidu. Heslo je lakatos67. A na nic jinýho tam neklikej.' },
            whereAccounting('Účtárna je ve čtvrtým. Odblokuju ti to na kartě, mám tu servisní kartičku. Ale nedýchej tam moc zhluboka.'),
            { text: 'Nečum.', once: true, reply: 'Nečumim. Měřim napětí. Pohledem.' },
          ],
        },
      },
    },

    // cigareta s opravářem v kuřárně: útrpně dělnický rozhovor
    rep_smoke: {
      who: 'navratil',
      exitText: 'Típnout to a jít',
      start: 'n1',
      nodes: {
        n1: {
          text: ['*zapálí si a dlouze vydechne* Ty jo. To je ono.', 'Víš, jak to je. Doma mi žena řekla, že buď ona, nebo garáž. Tak teď spím v garáži.'],
          // scéna se už znovu nespustí; když hráč odejde dřív, opravář si dá ještě půlhodinku
          do: (g) => { g.set('rep_scene', 'talk'); g.set('smoke_until', g.hour + 0.75); g.advance(15); },
          choices: [
            { text: 'To je mi líto. A jak to zvládáte?', next: 'n2' },
            { text: 'Tak to máte aspoň klid, ne?', next: 'n2' },
            { text: 'Hm. Já už budu muset jít.', next: 'bail' },
          ],
        },
        n2: {
          text: ['V garáži je zima. Ale aspoň tam mám pivo. *odplivne si* Teda měl jsem. Pivo zase zdražilo.', 'Za mlada jsem za dvacku měl dvě piva a rohlík. Teď mám za dvacku jen ten rohlík. Včerejší.'],
          do: (g) => g.advance(15),
          choices: [
            { text: 'To je fakt hrůza. Všechno zdražuje.', next: 'n3' },
            { text: 'Tak pijte míň.', next: 'bail' },
          ],
        },
        n3: {
          text: ['A do toho ten zánět na prdeli. Doktor říkal, ať nesedím. Tak stojím. Celý dny stojím. Vidíš, i teď stojím.', 'A když jdu domů, teda do garáže, tak tam taky stojím. Tam není kde sedět.'],
          do: (g) => g.advance(15),
          choices: [
            { text: 'A pomáhá to aspoň?', next: 'n4' },
            { text: 'Tohle jsem fakt nemusel slyšet.', next: 'bail' },
          ],
        },
        n4: {
          text: ['*potáhne* Nejhorší je, že ten počítač na personálním mi zase vypadne. Pokaždý, když ho spravím, tak se rozbije. Jako všechno.', 'Jako ta garáž. Jako to pivo. Jako ta prdel.'],
          do: (g) => g.advance(15),
          choices: [
            { text: 'Vy to zvládnete. Bez vás by tu nic nejelo.', next: 'done' },
            { text: 'Tak ho nespravujte. Ať si koupí nový.', next: 'bail' },
          ],
        },
        // přečkal to: opravář je kamarád, ale uteče hodina
        done: {
          text: ['*típne cigaretu a poprvé se usměje* Hele, kámo, s tebou je řeč. To se tady nestává.', 'Kdybys něco potřeboval, tak mi řekni. A teď jdu spravit ten krám, než Ludmile praskne žilka.'],
          do: (g) => { g.relAdd('navratil', 4); g.set('rep_friend'); g.set('rep_scene', 2); g.set('smoke_until', g.hour); },
        },
        // lhostejnost: opravář se urazí, ale zůstane na cígu ještě půl hodiny
        bail: {
          text: '*zamračí se* No jo, mladý. Nikoho nic nezajímá. *otočí se zády a zapálí si další*',
          do: (g) => { g.relAdd('navratil', -4); g.set('rep_bailed'); g.set('rep_scene', 2); g.set('smoke_until', g.hour + 0.5); },
        },
      },
    },

    // účetní: všechny dělají strašně důležitou práci
    ucetni: {
      start: 'root',
      nodes: {
        root: {
          text: 'Prosím vás, my tady děláme strašně důležitou práci. S čímkoliv běžte za Bobanem.',
          choices: [
            { text: 'Co tady počítáte?', once: true, reply: 'Všechno. Dvakrát. Jednou na počítadle, jednou na kalkulačce. A když to nesedí, tak potřetí. Na počítadle.' },
            { text: 'Proč máte dětská počítadla?', once: true, reply: 'Kalkulačka se může splést. Počítadlo nikdy. Počítadlo je spolehlivé jako… počítadlo.' },
            { text: 'Co je to tady za smrad?', once: true, reply: 'To je Marcelina treska. Úterý je rybí den. Každý den je rybí den.' },
            { text: 'Nečum.', once: true, reply: 'Já nečumím. Já kontroluju. To je rozdíl, který se zaúčtovává.' },
          ],
        },
      },
    },

    boban: {
      start: 'root',
      nodes: {
        root: {
          text: (g) => (g.f('invoice_paid') ? 'Proplaceno, odesláno, zaúčtováno. Další!' : 'Ahoj! Konečně chlap. Teda… ty jsi chlap? Promiň, už to tady nepoznám.'),
          choices: [
            { text: 'Jak se tady pracuje?', once: true, reply: 'Pátý rok jsem tu jediný chlap. Zvykl jsem si. Dokonce si všímám, že mi rostou prsa. A sladil se mi cyklus s Jiřinou.' },
            { text: 'Co to máte v tom hrnku?', once: true, reply: 'Čaj. Pytlíky došly, tak jsem si půjčil… *zamíchá, vytáhne tampon a zase ho ponoří* …to, co bylo v šuplíku. Louhuje to stejně.' },
            { text: 'Proč jste tu jediný chlap?', once: true, reply: 'Předchozí dva odešli. Jeden na mateřskou. Ten druhej taky. Nikdo neví proč.' },
            { text: 'Nesu fakturu k proplacení.', if: (g) => g.has('invoice') && !g.f('inv_queue'), do: (g) => g.set('inv_queue'),
              reply: 'Proplatím. Ale předtím mám na stole 5 482 jiných faktur. *poklepe na hromadu* Tak… duben? Kterýho roku, to ještě nevím.' },
            { text: 'Nešlo by to udělat přednostně?', if: (g) => g.f('inv_queue') && !g.f('boban_food_req') && !g.f('invoice_paid'), do: (g) => g.set('boban_food_req'),
              reply: 'Šlo. Ale něco za něco. Holky tu jedí jen celer a rýžový chlebíčky. Já jím treskový pachy. Dones mi něco pořádnýho k jídlu.' },
            { text: 'Tady máte něco pořádnýho k jídlu.', if: (g) => g.f('boban_food_req') && g.has('food') && !g.f('invoice_paid'), next: 'pay' },
            { text: 'Nečum.', once: true, reply: 'Nečumim. Jen hormonálně reaguju.' },
          ],
        },
        pay: {
          do: (g) => bobanPays(g),
          text: ['*sní řízek dřív, než stihneš dopovědět větu*', '*razítko, razítko, podpis, razítko* Proplaceno. Zboží je prý už na cestě. ElektroPajzl je rychlejší než my.'],
        },
      },
    },

    // ---------- další ajťáci ----------
    sam: {
      start: 'root',
      nodes: {
        root: {
          text: (g) => (g.f('it_hostile') ? '*otočí monitor* Udavačům kurz neříkám.' : '*kouká na graf* Roste. Roste! …Klesá. To je dobrý, to je korekce.'),
          choices: [
            ...IT_DEAL,
            { text: 'Co to tam hučí?', once: true, reply: 'Topení. Firemní. Shodou okolností produkuje bitcoiny. Elektřinu platí firma, teplo má sklep, zisk mám já. Synergie.' },
            { text: 'Ví o tom ředitel?', once: true, reply: 'Ředitel si myslí, že blockchain je řetěz na kolo. Nechme ho při tom.' },
            { text: 'Spravíš mi počítač?', if: (g) => !g.f('pc_fixed'), reply: 'Já dělám infrastrukturu. Tvůj počítač je periferie. Periferie dělá Ondra. Když se mu chce.' },
            { text: 'Nečum.', once: true, reply: 'Nečumim. Sleduju trh.' },
          ],
        },
      },
    },
    vitek: {
      start: 'root',
      nodes: {
        root: {
          text: (g) => (g.f('it_hostile') ? '*zavře skříň* Tady nic neroste. Hlavně ne pro tebe.' : '*zalévá něco ve skříni* Ticho, prosím. Jsou citlivé na stres.'),
          choices: [
            ...IT_DEAL,
            { text: 'Co to pěstuješ?', once: true, reply: 'Bazalku. Je to napsané na cedulce. Fialové světlo potřebuje, protože je to… italská bazalka.' },
            { text: 'Voní to tu zvláštně.', once: true, reply: 'To je ventilace. A pizza. A bazalka. Hlavně bazalka. Neptej se.' },
            { text: 'Spravíš mi počítač?', if: (g) => !g.f('pc_fixed'), reply: 'Já jsem na zeleň. Kdyby ti zvadl monitor, tak přijď.' },
            { text: 'Nečum.', once: true, reply: 'Já nečumím, kámo. Já jsem úplně v klidu.' },
          ],
        },
      },
    },
    manager: {
      start: 'root',
      nodes: {
        root: {
          text: 'Vy jste kdo? Vyšší management? Ne? Tak tohle jste neviděl.',
          choices: [{ text: 'Nic jsem neviděl.', reply: 'Výborně. Máte budoucnost.' }],
        },
      },
    },

    // ---------- dotaz na hráče během porady (spouští meetingTick) ----------
    meeting: {
      start: 'briefing',
      nodes: {
        briefing: {
          text: (g) => (g.f('q_report') === 2
            ? `${g.name}! Ten report pro CEO, co jsme odevzdali. Shrň nám ho. Jednou větou. Bez čísel.`
            : `${g.name}! Jak to vypadá s tím reportem pro CEO, co jsem ti svěřil?`),
          choices: [
            { text: 'Všechno roste. Hlavně to, co klesá.', do: (g) => { g.add('karma'); g.relAdd('dusan', 1); }, reply: 'Vidíte? Tohle je člověk, který poslouchá! Berte si příklad.', end: true },
            { text: 'Upřímně? Většinu dne jsem strávil na telefonu s automatem.', do: (g) => { g.add('karma', -1); g.relAdd('dusan', -1); g.relAdd('kreativka', 1); }, reply: '*ticho* …To si vezmeme offline. *Bára se dusí smíchy*', end: true },
            { text: 'Byl bych dál, kdyby Bára dodala grafy včas.', do: (g) => { g.add('karma', -1); g.relAdd('kreativka', -2); }, replyWho: 'kreativka', reply: 'Cože?! Já jsem žádné grafy… Dobře. Dobře. To si zapamatuju.', end: true },
          ],
        },
        // briefing v době, kdy hráč ještě není zaškolený
        briefing_onb: {
          text: (g) => `${g.name}! Náš nováček. Jak probíhá zaškolení? Franta hlásí, že výborně.`,
          choices: [
            { text: 'Výborně. Franta je skvělý mentor.', do: (g) => { g.add('karma'); g.relAdd('dusan', 1); g.relAdd('franta', 1); }, reply: 'To rád slyším! Vidíš, Franto? Já věděl, že delegovat je umění.', end: true },
            { text: 'Zatím jsem viděl hlavně přihlašovací obrazovku.', do: (g) => { g.add('karma', -1); g.relAdd('dusan', -1); g.relAdd('sarka', 1); }, reply: 'Haha. Humor. Ten si necháme na teambuilding. *Šárka se směje do zápisníku*', end: true },
            { text: 'Franta mě nezaškolil vůbec.', do: (g) => { g.add('karma', -1); g.relAdd('franta', -2); }, replyWho: 'franta', reply: 'Cože? Vždyť jsem řekl, že dojdu! Hned po schůzce s klientem. *Dušan: „Vezmeme si to offline.“*', end: true },
          ],
        },
        brainstorm: {
          text: 'A co náš nováček? Sem s nápadem! Hlavně ať je odvážný.',
          choices: [
            { text: 'Spojme synergii s inovací. Synovace.', do: (g) => { g.add('karma'); g.relAdd('dusan', 1); }, reply: 'SYNOVACE! Šárko, zaregistrujte ochrannou známku. Ihned.', end: true },
            { text: 'Co kdybychom zkusili… pracovat?', do: (g) => { g.add('karma', -1); g.relAdd('dusan', -1); g.relAdd('ludmila', 1); }, reply: 'Haha. Hahaha. Ne. *Ludmila se skoro usměje*', end: true },
            { text: 'Nápad bych měl, ale paní Zahořklá mi nevydala formulář I-3.', do: (g) => { g.add('karma', -1); g.relAdd('ludmila', -2); }, replyWho: 'ludmila', reply: '*velmi dlouze se na tebe podívá* Zapíšu si to. Tužkou, která se nedá vygumovat.', end: true },
          ],
        },
        retro: {
          text: 'Nováčku, tys měl ten incident s počítačem. Co sis z toho odnesl?',
          choices: [
            { text: 'Že každá modrá obrazovka je příležitost k růstu.', do: (g) => { g.add('karma'); g.relAdd('dusan', 1); }, reply: 'Learning experience! Přesně tak. Šárko, zapište to tučně.', end: true },
            { text: 'Že helpdesk má víc pater než tahle budova.', do: (g) => { g.add('karma', -1); g.relAdd('dusan', -1); g.relAdd('kreativka', 1); }, reply: '*Bára se směje, Ludmila si odkašle* Humor na poradu nepatří. Zapište to.', end: true },
            { text: 'Že ajťáci se dole jen flákají a těží bitcoiny.', do: (g) => { g.add('karma', -1); ['ajtak', 'kaja', 'mirek', 'sam', 'vitek'].forEach((id) => g.relAdd(id, -1, true)); g.toast('IT se o tvém vystoupení na poradě dozví. Všichni ajťáci ▼'); }, reply: 'Opravdu? To si prověřím. Šárko, napište do IT. Až se připojí videokonference.', end: true },
          ],
        },
      },
    },

    coffee: {
      who: 'narrator',
      start: 'root',
      nodes: {
        root: {
          text: 'Kávovar bliká: VYBERTE NÁPOJ.',
          choices: [
            { text: 'Espresso do hrnku s sebou (5 min)', if: (g) => g.has('mug'), do: (g) => { g.take('mug'); g.give('coffee'); g.advance(5); g.toast('Získáno: Hrnek kafe ☕'); }, reply: 'Kávovar chroptí, syčí a nakonec vydá hrnek horkého kafe.' },
            { text: 'Vypít espresso hned (+energie)', if: (g) => g.has('mug'),
              do: (g) => { g.advance(5); g.mod('energy', g.perk('ranni') && g.hour < 10 ? 40 : 30); },
              reply: (g) => (g.perk('ranni') && g.hour < 10 ? 'Ranní káva je nejlepší! Energie stoupá jako grafy v reportu.' : 'Kofein ti proudí žilami. Vidíš zvuky. Hrnek ti zůstal.') },
            { text: 'Cappuccino', if: (g) => g.has('mug'), reply: 'Mléko došlo. Kávovar nabízí „cappuccino bez mléka“. To je espresso.' },
            { text: 'Kafe bez hrnku', if: (g) => !g.has('mug') && !g.has('coffee'), reply: 'Kávovar chvíli přemýšlí a pak vylije kafe přímo do odkapávače. Gratuluju. Chce to hrnek.' },
            { text: 'Kopnout do kávovaru', once: true, reply: 'Kávovar ti oplatí pohled. Neprohrává poprvé.' },
          ],
        },
      },
    },
  },

  // ---------------------------------------------------------------
  //  PLYNUTÍ ČASU – energie ubývá, stres roste (ovlivňují to perky)
  //  m = počet uplynulých herních minut
  // ---------------------------------------------------------------
  onTick(g, m) {
    const h = g.hour;
    meetingTick(g);
    if (g.f('fired')) return;
    // termín reportu: 17:00 v den zadání (při zadání po 13:00 až druhý den)
    const due = g.f('report_due');
    // drby: nekuřák je uslyší v kuchyňce, kuřák v kuřárně – při prvním vstupu
    const gossipAt = g.perk('kurak') ? 'kurarna' : g.perk('nekurak') ? 'kitchen' : null;
    if (gossipAt && g.room === gossipAt && !g.f('gossip_franta') && g.f('q_onb') !== 2 && h < 18) return g.dialog('gossip');
    if (g.f('q_onb') === 1 && !g.f('know_pass')) {
      // Franta slíbil, že přijde. Nepřijde.
      if (g.f('desk_seen') && !g.f('fr_wait') && g.room === 'office' && (g.day > g.f('onb_day') || h > g.f('onb_start') + 0.5)) {
        g.set('fr_wait'); g.say('Půl hodiny. Franta nikde. Asi si pro to zaškolení budu muset dojít sám.');
      }
      // čtvrtý den bez zaškolení si hráče zavolá Dušan, seřve ho a heslo mu řekne sám
      // (viz níže; quest 3 se týká až dnů po reportu)
      if (g.day >= 4 && g.room === 'office' && g.npcRoom('dusan') === 'dusan') return g.dialog('dusan_yell', 'dusan');
    }
    // quest 3: cigareta s opravářem začne po příchodu do kuřárny
    if (g.f('rep_scene') === 1 && g.room === 'kurarna' && g.npcRoom('navratil') === 'kurarna') return g.dialog('rep_smoke', 'navratil');
    if (repairing(g) && g.room === 'hr' && g.npcRoom('ludmila') === 'hr' && g.npcRoom('navratil') === 'hr') {
      // Ludmila nervózně přechází a lamentuje
      if (g.npcIdle('ludmila')) g.npcWalk('ludmila', g.f('lud_side') ? 620 : 780, 560), g.set('lud_side', !g.f('lud_side'));
      if (h - (g.f('lament_at') || 0) > 0.25) {
        g.set('lament_at', h);
        g.say(['Jestli to neopraví, tak neodejdou mzdy!', 'Mzdy se počítají v systému, který jede jenom v DOSu!', 'Pane Navrátile, ten počítač musí jet. MUSÍ.'][Math.floor(h * 4) % 3], 'ludmila');
      }
    }
    // drby o Dušanovi v kuchyňce
    if (g.room === 'kitchen' && g.f('gossip_day') === g.day && h < g.f('gossip_until') && g.npcRoom('ludmila') === 'kitchen' && h - (g.f('gossip_line_at') || 0) > 0.07) {
      g.set('gossip_line_at', h);
      const L = [['ludmila', 'Víte, že si Dušan nechal udělat tu kukaň jen kvůli žaluziím?'], ['jitka', 'On tam hraje pasiáns! Viděla jsem to přes sklo!'], ['zdenek', 'Dvaadvacet let tu jsem. Neviděl jsem ho nic dělat. Ani jednou.'], ['sarka', 'Zapisuju si to. Jen tak, pro sebe.'], ['ludmila', 'A ten certifikát Leadership? Druhý den kurzu tam vůbec nebyl!'], ['jitka', 'Prý si objednal židli s nápisem „CEO“. Pro jistotu.']];
      const ln = L[(g.f('gossip_i') || 0) % L.length]; g.add('gossip_i');
      g.say(ln[1], ln[0]);
    }
    if (g.f('q_deal') === 'pending' && g.room === 'office' && g.npcRoom('dusan') === 'dusan') {
      g.set('q_deal', 'called');
      g.say('Nováčku! Ke mně do kukaně! Hned!', 'dusan');
      g.toast('Dušan si tě volá do kukaně.');
    }
    if (g.f('q_report') === 1 && !g.f('report_late') && typeof due === 'number' && (g.day > due || (g.day === due && h >= 17))) {
      g.set('report_late'); g.add('karma', -1);
      g.toast('⏰ 17:00. Termín reportu vypršel. Ředitel si toho všimne, až dohraje jamku. (−1 karma)');
    }
    if (g.f('flowers_at') && h >= g.f('flowers_at') && !g.f('flowers_toast')) {
      g.set('flowers_toast');
      g.toast('💐 Na recepci dorazil kurýr s květinami pro Vendulu. Předsíň ředitele je na půl hodiny bez dozoru.');
    }
    let drain = 0.12;
    if (g.perk('ranni')) drain *= h < 12 ? 0.5 : h >= 14 ? 1.4 : 1;
    if (g.perk('sova')) drain *= h < 10 ? 1.6 : h >= 13 ? 0.5 : 1;
    if (g.perk('nekurak')) drain *= 0.9;
    g.mod('energy', -drain * m);

    let stress = 0.02;
    if (g.perk('kurak') && h - (g.f('last_smoke') || 8) > 1.5) stress += 0.05; // abstinence
    if (g.f('q_report') === 1 && h >= 15) stress += 0.08; // deadline se blíží
    g.mod('stress', stress * m);

    if (g.stat('energy') < 15 && g.f('tired_day') !== g.day) {
      g.set('tired_day', g.day);
      g.say('Potřebuju kafe… Hned… Nebo aspoň tyčinku z automatu.');
    }
    if (g.stat('energy') <= 0) {
      g.advance(20); g.setStat('energy', 25);
      g.toast('😴 Mikrospánek. Ztratil jsi 20 minut.');
      g.say('Zzz… cože? Neusnul jsem. Jen jsem meditoval.');
    }
    if (g.stat('stress') >= 100) {
      g.advance(20); g.setStat('stress', 65);
      g.toast('🫠 Zíral jsi 20 minut do zdi. Pomohlo to.');
    }
  },
  /** Rychlost chůze hráče (násobek) – unavený chodí pomaleji. */
  playerSpeed(g) {
    if (g.stat('energy') < 15) return 0.7;
    if (g.stat('stress') > 85) return 1.15;
    return 1;
  },

  // ---------------------------------------------------------------
  //  ÚKOLY – co se zobrazuje v HUD (vrací pole textů)
  //  Texty začínající „Bonus“ nebo „Tip“ se zobrazí menším stylem.
  // ---------------------------------------------------------------
  objectives(g) {
    const out = [];
    const q = g.f('q_report');
    const onb = g.f('q_onb');
    if (!g.f('met_dana')) out.push('Ohlas se na recepci. Bez toho tě nikam nepustí.');
    else if (!g.f('onboarded')) out.push('Výtah jede jen do 1. patra. Vyplň vstupní dotazník u paní Zahořklé.');
    else if (!onb) out.push('Představ se vedoucímu Dušanovi (front office, 2. patro, prosklená kukaň úplně vpravo).');
    else if (onb === 1) {
      // quest Zaškolení
      if (g.f('login_player')) out.push('Pusť si na ploše svého počítače onboarding.mp4.');
      else if (g.f('know_pass')) out.push('Přihlas se ke svému počítači. Heslo: lopata.');
      else if (!g.f('desk_seen')) out.push('Běž na své pracovní místo (stůl úplně vlevo). Franta tě přijde zaškolit.');
      else {
        out.push('Franta nejde a počítač chce heslo. Sežeň si zaškolení sám.');
        if (g.f('snitched')) out.push('Tip: Franta tě teď zaškolí. Nerad, ale zaškolí.');
        else if (g.f('gossip_franta')) out.push('Tip: víš o Frantových „schůzkách“. Dá se s tím naložit různě.');
      }
    } else if (!q) out.push('Dušan na to nemá čas. Zajdi za ředitelem Vránou (5. patro) a vyřeš report za něj.');
    else if (q === 1) {
      if (!g.f('report_written')) {
        if (!g.f('pc_fixed')) {
          if (!g.f('pc_broken_seen')) out.push('Napiš report na svém počítači (front office, 2. patro).');
          else if (!g.f('it_laughed')) {
            if (!g.f('helpdesk_done') && !g.f('it_door_open')) out.push('Modrá smrt. Kontaktuj IT podporu.');
            else if (!g.f('it_door_open')) {
              out.push('IT sedí v suterénu (výtahem na −1). Dostaň se dovnitř.');
              if (g.f('scanner_tried') && !g.has('photo')) out.push('Tip: skener chce obličej. Nemusí být nutně tvůj.');
            } else out.push('Dveře do IT jsou otevřené. Promluv s ajťáky.');
          } else if (!g.f('it_ready')) out.push(g.f('it_restart_done') ? 'Restart nepomohl. Vrať se za ajťáky do suterénu.' : 'Ajťáci ti nevěří. Běž nahoru a restartuj počítač.');
          else if (g.has('bra')) out.push('Dones Kájovi, co chtěl. (Nebo si to ještě rozmysli.)');
          else {
            out.push('Přemluv ajťáky, ať ti počítač spraví.');
            if (!g.has('ticket')) out.push('Tip: Ondra bez ticketu z helpdesku nic nedělá.');
            else if (!g.has('coffee') && !g.perk('sova')) out.push(g.has('mug') ? 'Tip: Ondra chce kafe. Kávovar je v kuchyňce.' : 'Tip: Ondra chce kafe. Hrnky jsou v myčce v kuchyňce.');
            if (g.f('bra_offer')) out.push('Bonus: Kája chce podprsenku asistentky. Nebo to nahlaš na HR.');
          }
        } else out.push('Napiš report na svém počítači.');
      } else if (!g.f('print_sent')) out.push('Pošli report na tiskárnu (z počítače).');
      else if (!g.f('printer_fixed')) out.push('Tiskárna se zasekla. Najdi údržbáře.');
      else if (!g.has('report')) out.push('Vyzvedni report z tiskárny.');
      else out.push('Odnes report řediteli.');
    } else if (g.f('q_deal') === 'pending') out.push('Dorazit na front office (2. patro).');
    else if (g.f('q_deal') === 'called') out.push('Dušan si tě volá do kukaně.');
    else if (g.f('q_deal') === 1) {
      out.push(g.f('deal_checked') ? 'IT nic nepřeposlalo a Dušan nemá čas. Sežeň Frantovy maily k případu Kalous & syn jinak.' : 'Zkontroluj na svém počítači e-mail. IT ti má přeposlat Frantovy maily.');
      // cesta přes IT – kroky, které hráči někdo zadal
      if (g.has('package')) out.push('Odnes zářivku do IT (suterén).');
      else if (g.f('invoice_paid')) out.push('Vyzvedni balíček na recepci.');
      else if (g.f('boban_food_req')) out.push('Boban chce za přednostní proplacení něco k jídlu.');
      else if (g.has('invoice')) out.push(g.f('floor_ucetni') ? 'Odnes fakturu k proplacení do účtárny (4. patro).' : 'Fakturu je potřeba proplatit v účtárně. Zjisti, kde je a kdo tě tam pustí.');
      else if (g.f('invoice_printed') && !g.f('invoice_taken')) out.push('Vyzvedni fakturu z jehličkové tiskárny v kumbálu.');
      else if (g.f('know_rep_pass') && !g.f('bulb_ordered')) out.push('Objednej zářivku z Navrátilova počítače v kumbálu (suterén). Heslo: lakatos67.');
      else if (g.f('bulb_shelf_checked')) out.push('Zářivky došly. Zeptej se opraváře Navrátila (personální).');
      else if (g.f('bulb_task')) out.push('IT: sežeň novou zářivku do lampy.');
      if (g.has('arnold')) out.push('Tip: plakát z Frantova šuplíku si můžeš prohlédnout v inventáři.');
    } else if (g.f('q_deal') === 2) out.push('Zjisti cenu Pterodaktylu pro Kalous & syn. (Pokračování se připravuje.)');
    else out.push(g.hour >= 17 ? 'Padla. Hlavním vchodem můžeš jít domů.' : g.day === 1 ? 'Hotovo! Hlavním vchodem můžeš jít domů.' : 'Přežij pracovní den. Odejít můžeš po 17:00.');
    const mt = meetingToday(g);
    if (mt && g.f('meet_done') !== g.day && !g.f('meet_state')) out.unshift(`V 9:00 je ${MEET_NAMES[mt]} v zasedací místnosti (3. patro).`);
    if (!g.f('watered')) out.push('Bonus: fíkus na front office vypadá žíznivě.');
    if (g.perk('kurak') && !g.f('insider') && q === 1) out.push('Bonus: za budovou se prý dozvíš drby.');
    if (q === 1 && !g.f('old_report') && !g.f('report_written')) out.push('Tip: starý počítač na personálním má archiv.');
    return out;
  },

  // ---------------------------------------------------------------
  //  UDÁLOSTI
  // ---------------------------------------------------------------
  /** Hráč vešel do místnosti – tady se eviduje příchod na poradu. */
  onEnterRoom(g, to, from) {
    if (to === 'ucetni' && !g.f('ucetni_seen')) { g.set('ucetni_seen'); setTimeout(() => g.say('Sakra, tady snad někdo obědval tresku nebo co… to je smrad.'), 500); }
    if (!meetingToday(g) || g.f('meet_done') === g.day) return;
    const h = g.hour;
    if (to === 'meeting' && !g.f('meet_state')) {
      if (h < 9) g.set('meet_state', 'early');
      else if (h <= 9 + 10 / 60) g.set('meet_state', 'ontime');
      else if (h < 10) {
        g.set('meet_state', 'late'); g.add('karma', -1); g.relAdd('dusan', -1, true);
        g.toast('Na poradu jsi přišel pozdě. −1 karma');
        setTimeout(() => g.say('Zapisuju: pozdní příchod. S vykřičníkem. Dvěma.', 'sarka'), 600);
      }
    }
    // kdo přišel dřív, ale před začátkem zase odešel, ten tu nebyl
    if (from === 'meeting' && g.f('meet_state') === 'early' && h < 9) g.set('meet_state', false);
  },
  onStart(g) {
    g.set('pc_fixed', true); // počítač funguje, dokud ředitel nezadá report – pak přijde modrá smrt
    g.toast(`Pondělí, 8:00. První den ve firmě ${g.company}.`);
    setTimeout(() => g.say('První den v nové práci. Měl bych se ohlásit na recepci.'), 900);
  },
  onNewDay(g) {
    // quest 3 začíná ráno po dni, kdy hráč odevzdal report; Franta má ten den sick day
    if (g.f('q_report') === 2 && !g.f('q_deal') && g.f('report_done_day') < g.day) {
      g.set('q_deal', 'pending'); g.set('franta_sick_day', g.day);
      g.npcPlace('franta', 'home', 0, 0);
    }
    g.setStat('energy', g.perk('ranni') ? 85 : g.perk('sova') ? 65 : 75);
    g.setStat('stress', 20);
    g.set('last_smoke', g.hour);
    ['flowers_at', 'flowers_toast', 'meet_state'].forEach((k) => g.set(k, false));
    if (g.f('report_due') === 'next') g.set('report_due', g.day);
    // nedokončené zaškolení se táhne do dalšího dne a leze na nervy (+5 na desetistupňové škále)
    if (g.f('q_onb') === 1) { g.mod('stress', 50); g.toast('Další den a pořád nejsi zaškolený. Stres +5.'); }
    const mt = meetingToday(g);
    if (g.f('overslept') === g.day) {
      // noční sova zaspala: přijde v 9:30 a někdo jí to vždycky vytmaví
      g.mod('stress', 10);
      g.toast(`${g.dayName}, 9:30. Zaspal jsi. Budík zvonil. Třikrát.`);
      setTimeout(() => g.say(mt ? 'No to je dost! Porada začala v devět. Vendula si to už zapisuje.' : 'Dobré poledne! Devět třicet. Já to neviděla. Ale kamera jo.', 'dana'), 900);
    } else g.toast(`${g.dayName}, ${g.timeStr}. Nový den, stejné problémy.`);
    if (g.dow === 1) g.toast('Víkend utekl. Jako vždycky.');
    if (mt) g.toast(`Dnes v 9:00: ${MEET_NAMES[mt]} v zasedací místnosti (3. patro).`);
    if (partyToday(g)) g.toast('Dnes má poradu vyšší management. Tebe se netýká. Koukat přes sklo ale můžeš.');
  },
  onDayEnd(g) {
    const q = g.f('q_report');
    const karma = g.f('karma') || 0;
    let text;
    if (g.f('fired')) {
      return {
        title: 'Vyhazov',
text: g.f('fired_reason') === 'meetings'
          ? 'Tři zmeškané porady. Paní Zahořklá si tě předvolala, podívala se přes brýle a řekla jen: „Zapíšu si to. Naposledy.“ Na poradě o tvém odchodu jsi mimochodem taky chyběl.'
          : (g.hour < 12 ? 'Tvůj první pracovní den skončil dřív než oběd.' : 'Tvůj první pracovní den skončil dřív než pracovní doba.') + ' Do vitríny v IT nepřibylo nic, do osobního spisu v HR přibyla jedna velmi dlouhá poznámka. Kája prý sázku prohrál.',
        stats: [`Karma: ${karma}`, 'Report: ✘ chybí', 'Zaměstnanecká karta: odevzdána', 'Konec hry – zkus to znovu a slušněji (nebo aspoň šikovněji).'],
        final: true,
      };
    }
    if (q === 2) text = 'Report odevzdán. Ředitel je spokojený (respektive méně nespokojený než obvykle).';
    else if (q === 1) text = g.f('report_late') ? 'Report jsi nestihl. Zítra tě čeká „zpětná vazba“ na kožené pohovce.' : 'Report ještě nemáš. Termín běží. Ředitel taky – po koberci za míčkem.';
    else if (g.f('q_onb') === 2) text = 'Zaškolený jsi. Za ředitelem jsi ale ještě nezašel. Dušan to „má on top of mind“.';
    else if (g.f('q_onb') === 1) text = 'Den za tebou a pořád nevíš, co je tvoje práce. Franta tě zaškolí. Určitě. Hned po schůzce s klientem.';
    else if (g.f('onboarded')) text = 'Za svým vedoucím jsi ani nezašel. Odvážné. Velmi odvážné.';
    else text = 'Nevyplnil jsi ani vstupní dotazník. Oficiálně jsi tu dnes vůbec nebyl.';
    // sova, která vydrží do noci, si u Ludmily šplhne
    const overtime = g.perk('sova') && g.hour >= 19.5;
    if (overtime && g.f('overtime_day') !== g.day) { g.set('overtime_day', g.day); g.add('karma'); g.relAdd('ludmila', 1, true); }
    const perks = Object.entries(GAME_DATA.perks).filter(([id]) => g.perk(id)).map(([, p]) => `${p.icon} ${p.name}`).join(', ') || '—';
    return {
      title: `Konec dne ${g.day}`,
      text,
      stats: [
        `Karma: ${karma}`, g.f('q_onb') === 2 ? 'Zaškolení: ✔ hotovo' : 'Zaškolení: ✘ čeká na Frantu',
        q === 2 ? 'Report: ✔ odevzdán' : q === 1 ? 'Report: ✘ chybí' : 'Report: zatím nezadán', `Perky: ${perks}`,
        `Energie: ${Math.round(g.stat('energy'))} · Stres: ${Math.round(g.stat('stress'))}`,
        `Odchod z práce: ${g.timeStr}`,
        ...(overtime ? ['Přesčas do noci: paní Zahořklá si to zapsala. Pozitivně. (+1 karma)'] : []),
        ...(g.f('meet_missed') ? [`Zmeškané porady: ${g.f('meet_missed')} (při třetí si tě předvolá HR)`] : []),
        ...(g.f('it_smoke') ? ['Incident: požární poplach ve sklepě (pachatel neznámý, zatím)'] : []),
        ...(g.f('it_hostile') ? ['IT oddělení: tě nenávidí'] : g.f('bra_deal') ? ['IT oddělení: legenda (ve vitríně je nová trofej)'] : []),
      ],
    };
  },
};
