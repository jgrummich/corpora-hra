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
  { label: '6', room: 'marketing', name: 'Marketing', desc: 'Marketingové oddělení. Dog friendly: psi, generace Z a ring lighty.' },
  { label: '5', room: 'boss_ante', name: 'Vedení společnosti', desc: 'Ředitel Vrána, jeho asistentka a board. Koberec, golf, vize.' },
  { label: '4', room: 'ucetni', name: 'Účtárna', desc: 'Účetní oddělení. Počítadla, faktury, treska.' },
  { label: '3', room: 'meet_hall', name: 'Zasedací patro', desc: 'Meetingová místnost a místnost pohody. Porady út–čt v 9:00' },
  { label: '2', room: 'office', name: 'Front office', desc: 'Front office, kukaň vedoucího, kuchyňka, automat na sladkosti' },
  { label: '1', room: 'hr_hall', name: 'Personální a kantýna', desc: 'Personální oddělení (HR), kantýna s obědy, WC' },
  { label: 'P', room: 'recepce', name: 'Přízemí – recepce', desc: 'Hlavní vchod, zadní dveře ke kuřárně a do skladu' },
  { label: '−1', room: 'it_hall', name: 'Suterén – IT', desc: 'IT oddělení, úklid. Bez oken, bez slitování.' },
];
/** Výtah v dané místnosti – po kliknutí ukáže ovládací panel. */
const lift = (room, x) => {
  const f = FLOORS.find((q) => q.room === room);
  return { id: 'elevator_' + room, type: 'elevator', x, y: 300, name: 'Výtah', verb: 'Přivolat', panel: true,
    links: FLOORS.filter((q) => q.room !== room).map((q) => q.room), floorText: `▲ ${f.label} ▼` };
};

/** Popisek, který se při každém použití posune na další řádek (psi, krávy, utěrky…). Počítadla se neukládají. */
const LOOK_N = {};
const cycleLook = (key, lines) => () => lines[(LOOK_N[key] = ((LOOK_N[key] ?? -1) + 1) % lines.length)];

/** Zásobník na papírové utěrky (WC). */
const towelPull = (key) => {
  const next = cycleLook(key, [
    'Zatáhneš. Vyjede jedna utěrka a v půlce se utrhne. Druhá půlka zůstane v přístroji. Jako každý projekt tady.',
    'Zatáhneš jemně. Nic. Zatáhneš silněji. Vyjede jich pět najednou. Koš je zase o kus plnější.',
    'Utěrka je tak tenká, že přes ni vidíš svou budoucnost ve firmě. Je mokrá.',
  ]);
  return (g) => g.say(next());
};
/** Umyvadlo se zrcadlem (WC): umytí rukou stojí minutu. */
const washHands = (key, lines) => { const next = cycleLook(key, lines); return (g) => { g.advance(1); g.say(next()); }; };

/**
 * Robotická kráva ve skladu (prop `robocow`): popisek podle toho, co zrovna dělá (o.pose nastavuje game.js).
 * mode 'rogue' = porouchaná kráva, která honí ostatní; mode 'scared' = kráva, která se jí bojí (hlavní quest 4).
 */
function robocow(o) {
  const salary = 'Firma do robotizace investovala tolik, že nebudou třinácté platy. Krávy to vědí. Proto se ti nedívají do očí.';
  const walkFull = cycleLook(o.id + '_full', [`${o.label} nese balík. Kam, to neví ani ona. Ale jde tam s naprostým sebevědomím.`, salary]);
  const walkEmpty = cycleLook(o.id + '_empty', [`${o.label} se vrací pro další balík. Přešlapuje i za chůze.`, salary]);
  const rogueLook = cycleLook(o.id + '_rogue', [
    `${o.label} od Blostl Dynamics. Evidentně pošahaná kráva. Bliká rudě, dupe a vrhá se po ostatních kravách.`,
    'Porouchaná kráva. Kdykoli se jiná kráva přiblíží, vyrazí proti ní. Teritoriální chování. Jako Dušan na poradě.',
    'Na boku nálepka „Blostl Dynamics – záruka 24 měsíců“. Pod tím fixou: „Skončila včera.“',
  ]);
  const scaredLook = cycleLook(o.id + '_scared', [
    `${o.label} se krčí u regálu a třese se. Balík nenese. Bojí se vyjít.`,
    `Kdykoli se KRÁVA-2 přiblíží, ${o.label} couvne a rozbliká se oranžově. Expedice stojí.`,
  ]);
  const cow = {
    ...o, type: 'robocow', x: o.x1, verb: 'Prozkoumat',
    name: o.mode === 'rogue' ? 'Porouchaná kráva' : 'Robotická kráva',
    rage: o.mode === 'rogue' ? '*nakopne porouchanou krávu* Ty plechová potvoro! Kvůli tobě stojí celá expedice!' : '*nakopne krávu* Ty plechová krávo! Kvůli tobě nemám třináctej plat!',
    // porouchaná kráva + dojicí zařízení od Vlasty = minihra s dojením (Milk v apps.js)
    onItem: o.mode === 'rogue' ? (g, item) => {
      if (item !== 'dojicka' || g.f('q_stock') !== 3) return false;
      Milk.open(milkDone); return 'keep';
    } : undefined,
    look: (g) => {
      if (o.mode === 'rogue') {
        if (g) g.set('cow_seen');
        if (g && g.f('q_stock') >= 3) return g.has('dojicka') ? `${o.label} pořád řádí. Vlastinu vakuovou pumpu mám. Teď jen krávu chytit za vemeno.`
          : `${o.label} pořád řádí. Podle manuálu ji mám podojit. Dojicí zařízení prý leží na stole Vlasty.`;
        return rogueLook();
      }
      if (o.mode === 'scared') return scaredLook();
      const s = (cow.pose || {}).state;
      if (s === 'tipping' || s === 'fallen' || s === 'rising') return 'Kráva leží na zádech a hrabe nohama do vzduchu. Za chvíli se zvedne. Jako každé pondělí.';
      if (s === 'bump') return 'Kráva právě vrazila do regálu. Regál to přežil. Zatím. Kráva dělá, že to byl záměr.';
      if (s === 'idle') return 'Kráva přešlapuje na místě. Čeká na pokyn ze systému. Systém čeká na schválení rozpočtu.';
      return (cow.pose || {}).carry ? walkFull() : walkEmpty();
    },
  };
  return cow;
}
/** Porouchaná KRÁVA-2 (hlavní quest 4): běhá mezi x1 a x2. Její trasu znají i vyděšené krávy (mode 'scared'), aby před ní couvaly. */
const COW_ROGUE = { x1: 820, x2: 1640, y: 652 };
/** Kráva je porouchaná, dokud ji hráč neopraví (cow_fixed – pokračování questu 4 se připravuje). Pak zase normální provoz. */
const cowBroken = (g) => !g.f('cow_fixed');
/** Otázka na licence PREMIUM u Emila (jednou, v kterémkoli uzlu). */
const EMIL_CD = { text: 'Co jsou vlastně ty licence PREMIUM? Myslel jsem, že jsou digitální.', if: (g) => !!g.f('q_stock') && !g.f('emil_cd'), do: (g) => g.set('emil_cd'),
  reply: 'Digitální? *ukáže palcem na regál* Jsou na CD. V krabičce. S hologramem. Digitální je tak maximálně faktura.' };

/**
 * Vedlejší quest „Obchodník s deštěm“ (Richard Rejčo z front office, nabízí ho od začátku hlavního questu 4):
 * q_rain 1 (slíbeno; sklad vody za kuchyňkou se odemkne) → 2 (pan Česílko dal prázdný barel: voda je jen v nádrži na střeše)
 * → cert_asked (umývači oken v uličce chtějí osvědčení) → test na starém počítači na personálním (test_passed;
 * Ludmila ho doporučí, při vztahu 5 poradí odpovědi) → osvědčení od Ludmily (cert_given, item osvedceni)
 * → gondola_ok (umývači pustí na plošinu) → střecha: barel z nádrže (q_rain 3)
 * → výměna barelu na front office (q_rain 4): Richard vztah 5, +300 Kč, vztek 0, plná energie.
 */
/** Barel s vodou na front office je od začátku hlavního questu 4 prázdný, dokud ho hráč nevymění. */
const rainEmpty = (g) => !!g.f('q_stock') && g.f('q_rain') !== 4;
/** Výměna barelu (u barelu na front office nebo v rozhovoru s Richardem). Vrací true, když se povedla. */
const rainDone = (g) => {
  if (g.f('q_rain') !== 3 || !g.has('barel_plny')) return false;
  g.take('barel_plny'); g.set('q_rain', 4);
  g.relAdd('richard', 5, true, true);
  reward(g, 'rain', 300);
  g.setStat('stress', 0); g.setStat('energy', g.statMax('energy'));
  g.toast('Splněno: Obchodník s deštěm ✔ +300 Kč, vztek na nule, plná energie.');
  return true;
};
/** Umývači oken pustí hráče na plošinu (osvědčení si nechají). */
const gondolaOk = (g) => { if (g.f('gondola_ok')) return; g.take('osvedceni'); g.set('gondola_ok'); g.toast('Umývači oken tě pustí na plošinu.'); };
/** Umyvadla na WC: barel by se plnil do důchodu. */
const basinBarrel = (g, item) => {
  if (item !== 'barel') return false;
  g.say('Z kohoutku teče tenký pramínek. Tímhle tempem by byl barel plný v roce 2031. Nádrž na střeše bude rychlejší.');
  return 'keep';
};
/** Napuštění barelu z nádrže na střeše. */
const fillBarrel = (g) => {
  if (!g.has('barel')) return false;
  g.take('barel'); g.give('barel_plny'); g.set('q_rain', 3); g.advance(10);
  g.toast('Získáno: Barel se šedou vodou 💧');
  g.say('Otočím kohoutem. Do barelu se valí šedá voda. Trochu bublá a trochu voní holubem. Ale teče!');
  return true;
};
/** Test „Práce ve výškách“ na starém počítači na personálním: 8 otázek, správně je vždycky ta nejbyrokratičtější odpověď. */
const HEIGHT_TEST = [
  ['Co uděláte jako první, než vstoupíte na plošinu?', ['Zkontroluji lana a úvazek.', 'Pomodlím se.', 'Vyplním formulář o úmyslu vstoupit na plošinu.'], 2],
  ['Plošina se začne houpat. Jak postupujete?', ['Zahájím eskalaci na nadřízeného a do vyřešení se houpám.', 'Pevně se chytím zábradlí.', 'Houpu se s ní. Je to zážitek.'], 0],
  ['Na hlavu vám přistane holub. Jaký je správný postup?', ['Odeženu ho.', 'Nahlásím mimořádnou událost a holuba nechám na místě do příchodu komise.', 'Pozdravím ho. Je to kolega.'], 1],
  ['Jaká je nejvyšší rychlost větru, při které smíte mýt okna?', ['15 m/s.', 'Taková, kterou ještě ustojím.', 'Ta, která je uvedena v aktuální verzi směrnice. Aktuální verze je v přípravě.'], 2],
  ['Ze 30. patra vám upadne stěrka. Co uděláte?', ['Sepíšu protokol o ztrátě majetku a stěrku nechám odepsat.', 'Zakřičím „Pozor!“.', 'Skočím pro ni.'], 0],
  ['Kolik jisticích lan musí mít pracovník ve výškách?', ['Jedno.', 'Dvě.', 'Tolik, kolik je uvedeno v osvědčení, které právě získáváte.'], 2],
  ['Za oknem vidíte ředitele, jak hraje minigolf. Co uděláte?', ['Zamávám mu.', 'Nic jsem neviděl. Neumytá okna jsou podle směrnice neprůhledná.', 'Poradím mu, jak trefit jamku.'], 1],
  ['Kdy je okno umyté?', ['Když je čisté.', 'Když se v něm vidím.', 'Nikdy. Umývání oken je proces, ne výsledek.'], 2],
];
/** Uzly testu pro dialog starého počítače (test1 … test8, test_end). Chyby se počítají ve flagu test_err. */
const heightTestNodes = () => {
  const n = HEIGHT_TEST.length, nodes = {};
  HEIGHT_TEST.forEach(([q, answers, ok], i) => {
    nodes['test' + (i + 1)] = {
      text: `Otázka ${i + 1}/${n}: ${q}`,
      choices: answers.map((a, k) => ({ text: a, next: i + 1 < n ? 'test' + (i + 2) : 'test_end', ...(k === ok ? {} : { do: (g) => g.add('test_err', 1) }) })),
    };
  });
  nodes.test_end = {
    do: (g) => { if (!g.f('test_err')) g.set('test_passed'); },
    text: (g) => (g.f('test_err')
      ? `Výsledek: ${n - g.f('test_err')}/${n}. Neprospěl jste. Test můžete opakovat. Kolikrát chcete. Nikdo to nekontroluje.`
      : `Výsledek: ${n}/${n}. Gratulujeme, prospěl jste! Osvědčení vám vystaví personální oddělení.`),
  };
  return nodes;
};

/** Otázka na cestu na střechu u pana Česílka (jednou, v kterémkoli uzlu). */
const ROOF_ASK = { text: 'Jak se dostanu na střechu?', if: (g) => g.f('q_rain') === 2 && !g.f('roof_asked'), do: (g) => g.set('roof_asked'),
  reply: 'Přes kancelář pana ředitele je heliport. Ale tam vás nepustí, tam nesmím ani já. Jinak nevím. Já jsem vodník, ne horolezec. Teda… správce.' };

/**
 * Board (5. patro, dveře z předsíně ředitele): nikdo z místnosti neodchází, jen se po půlhodinách přesouvá
 * mezi svým stolem, barem, kulečníkem a stolkem s „cukrem“. spots = [{ x, y, sit?, face?, say? }], phase = posun v kolečku.
 */
const boardRoam = (spots, phase = 0) => Array.from({ length: 48 }, (_, i) => {
  const s = spots[(i + phase) % spots.length];
  return { at: i * 0.5, room: 'board', x: s.x, y: s.y, ...(s.sit ? { sit: s.sit } : {}), ...(s.face ? { face: s.face } : {}), ...(s.say ? { say: s.say } : {}) };
});
/** Místa v boardu: u baru, u stolku s „cukrem“ a u kulečníku. */
const BOARD_BAR = (x) => ({ x, y: 525, face: -1 });
const BOARD_COKE = (x, say) => ({ x, y: 624, face: 1, say });
const BOARD_POOL = (x, face) => ({ x, y: 690, face });
/** Člen boardu, který v pátek chodí na poradu vyššího managementu (Sýkorová, Holub): jinak board. */
const boardWithParty = (roam, seat) => (g) => (partyToday(g)
  ? [...roam.filter((e) => e.at < 8.9), { at: 8.9, room: 'meeting', ...seat }, ...roam.filter((e) => e.at >= 10.5)]
  : roam);
/** Dveře do boardu se otevřou, až má hráč vytištěný čínský manuál (hlavní quest 4). */
const boardOpen = (g) => !!g.f('manual_taken');
/** Sněžná pařba v boardu (hlavní quest 4): snow_day = den, kdy hráč naplnil sněžné dělo; snow_hangover = první den potom (nastaví onNewDay). */
const snowOn = (g) => !!g.f('snow_day') && g.f('snow_day') === g.day;
const hangover = (g) => !!g.f('snow_hangover') && g.f('snow_hangover') === g.day;
/** Náplně do sněžného děla: pytel „cukru“ od Kouřila (1 000 Kč, druhý den) nebo pytel sypání od Ramba (zadarmo). */
const BAGS = ['pytel_cukr', 'pytel_sypani'];
const RAVE_SAY = ['*šňup*', 'SNĚŽÍ! BONUSY!', 'KPI!!!', '*plazí se a olizuje koberec*', 'Synergie!!!', 'EBITDA nahoru!', '*šňup šňup*', 'Diverzifikace!', 'Kdo má bankovku?!', 'Disrupce!', 'Jsem sněhulák kvartálu!'];
const RAVE = {};
/** Pařba: člen boardu každé 3 herní minuty vyrazí jinam po celé kanceláři (občas něco zařve). */
const boardRave = (phase) => RAVE[phase] || (RAVE[phase] = Array.from({ length: 480 }, (_, i) => {
  const k = (Math.imul(i + 1, 2654435761) ^ Math.imul(phase + 7, 40503)) >>> 0;
  return { at: i * 0.05, room: 'board', x: 380 + k % 1900, y: 545 + (k >>> 12) % 150, ...((k >>> 20) % 3 === 0 ? { say: RAVE_SAY[(k >>> 8) % RAVE_SAY.length] } : {}) };
}));
/** Při pařbě se board chvílemi plazí po zemi (pomalu), jinak běhá (rychle). */
const raveCrawl = (a) => Math.floor(G.time / 2.2 + a.seed) % 3 === 0;
const raveSpeed = (g, a) => (snowOn(g) && a.room === 'board' ? (raveCrawl(a) ? 55 : 360) : 150);
const ravePose = (g, a) => (snowOn(g) && a.room === 'board' && a.moving && raveCrawl(a) ? 'crawl' : null);
/** Rozvrh člena boardu: ráno po pařbě leží na zemi, při pařbě běhá, jinak normální rozvrh. */
const boardMode = (normal, lie, phase) => (g) => (hangover(g) ? [{ at: 0, room: 'board', ...lie, sit: 'lie' }]
  : snowOn(g) ? boardRave(phase) : typeof normal === 'function' ? normal(g) : normal);
/** Ráno po pařbě jen ve spodním prádle (a v ponožkách). */
const hangLook = (look, extra) => (g) => (hangover(g) ? { skin: look.skin, hair: look.hair, hairStyle: look.hairStyle, glasses: look.glasses, lips: look.lips, mustache: look.mustache, belly: look.belly, shoes: '#f0f0f0', ...extra } : null);
/** Po podojení krávy (minihra Milk v apps.js): kráva je v pořádku, licence se vyskladní. */
const milkDone = (g) => {
  g.set('cow_fixed'); g.set('q_stock', 4); g.take('dojicka'); mainQuestDone(g);
  g.toast('Hlavní quest 4 hotový ✔ Kráva podojena.');
  if (g.npcRoom('rambo') === 'sklad') g.dialog('rambo', 'rambo', 'milked');
  else g.say('KRÁVA-2 se uklidnila a odjela pro balík. Za chvíli je ve skladu zase normální provoz. Teda normální na poměry skladu.');
};

/** Robotická kráva pro manuál (SVG). flip = vzhůru nohama (chyba tisku na obálce), nums = číslované popisky dílů. */
const COW_SVG = (flip, nums) => `<svg class="pdf-fig" viewBox="0 0 240 140" xmlns="http://www.w3.org/2000/svg"><g${flip ? ' transform="rotate(180 120 70)"' : ''} stroke="#222" stroke-width="2">
<path d="M44 52 q-18 4 -16 30 l-6 8" fill="none"/><rect x="18" y="88" width="9" height="6" fill="#999"/>
<rect x="44" y="38" width="124" height="56" rx="14" fill="#fff"/>
<path d="M62 42 q14 -6 24 6 q-4 16 -22 11 z M124 62 q15 -8 27 4 q-6 17 -25 12 z" fill="#222" stroke="none"/>
<line x1="64" y1="38" x2="64" y2="20"/><circle cx="64" cy="17" r="4" fill="#e74c3c"/>
<circle cx="104" cy="44" r="6" fill="#e74c3c"/>
<rect x="158" y="24" width="48" height="38" rx="10" fill="#fff"/><path d="M166 24 l-7 -12 M198 24 l7 -12" stroke-width="3"/>
<circle cx="191" cy="38" r="4.5" fill="#e74c3c"/><rect x="194" y="47" width="12" height="11" rx="3" fill="#f4b6c2"/>
<path d="M92 94 q12 18 26 0 z" fill="#f4b6c2"/><path d="M98 100 v7 M105 102 v7 M112 100 v7" />
<rect x="58" y="94" width="12" height="24" fill="#aaa"/><rect x="78" y="94" width="12" height="24" fill="#aaa"/><rect x="124" y="94" width="12" height="24" fill="#aaa"/><rect x="144" y="94" width="12" height="24" fill="#aaa"/>
<rect x="50" y="116" width="46" height="12" rx="6" fill="#555"/><rect x="116" y="116" width="46" height="12" rx="6" fill="#555"/></g>
${nums ? [[64, 17, 30, 12, 1], [104, 44, 104, 6, 2], [191, 38, 226, 30, 3], [105, 106, 105, 136, 4], [139, 122, 190, 130, 5], [24, 88, 10, 120, 6]].map(([x1, y1, x2, y2, n]) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#c0392b" stroke-width="1"/><circle cx="${x2}" cy="${y2}" r="7" fill="#c0392b"/><text x="${x2}" y="${y2 + 3.5}" font-size="10" font-weight="700" fill="#fff" text-anchor="middle" font-family="sans-serif">${n}</text>`).join('') : ''}</svg>`;
const PDF_HEAD = '<div class="pdf-head"><span>BLOSTL DYNAMICS</span><span>BD-3000 用户手册 V7.3.2</span></div>';
/** Čínský manuál k robotickým kravám (terminál ve skladu), 12 stran. Podstatná věta je v tabulce poruch (kap. 7):
 *  „如果奶牛卡住或者发疯，必须给它挤奶。“ = „Pokud se kráva zasekne nebo zešílí, je nutné ji podojit.“ Jak se dojí, manuál neříká. */
const MANUAL_PAGES = [
  `<div class="pdf-cover"><div class="pdf-logo">BLOSTL DYNAMICS</div><div class="pdf-big">机器奶牛 BD-3000</div><div class="pdf-sub">用户手册 · 安装、操作与维护</div>${COW_SVG(true)}
   <p class="pdf-small">型号：BD-3000 / BD-3000P　　版本：V7.3.2　　文件编号：BD-UM-3000-CN</p>
   <p class="pdf-small">请在使用前仔细阅读本手册，并妥善保管以备将来参考。</p><p class="pdf-small">深圳制造</p></div>`,
  `${PDF_HEAD}<h2>目录</h2><ol class="pdf-toc">
   <li>1　安全须知<span></span>3</li><li>2　产品概述<span></span>4</li><li>3　技术参数<span></span>5</li><li>4　安装与开机<span></span>6</li><li>5　日常操作<span></span>7</li>
   <li>6　指示灯与声音<span></span>8</li><li>7　故障排除<span></span>9</li><li>8　维护与保养<span></span>10</li><li>9　保修条款<span></span>11</li><li>10　联系方式<span></span>12</li></ol>
   <h3>前言</h3><p>感谢您选择 Blostl Dynamics 机器奶牛。BD-3000 是一款智能物流奶牛，可以自动把货物运送给客户，不需要司机，不需要休息，也不需要工资。</p>
   <p>本手册包含安全使用本产品所需的全部信息。如果本手册中的信息与奶牛的实际行为不同，以奶牛为准。</p>`,
  `${PDF_HEAD}<h2>1　安全须知</h2><p>使用奶牛之前，请阅读以下所有警告。不遵守这些警告可能导致人身伤害、财产损失或奶牛情绪低落。</p>
   <div class="pdf-warn">⚠ 警告<ul><li>请勿骑乘奶牛。奶牛不是交通工具。</li><li>请勿给奶牛喂食真正的草。</li><li>请勿在奶牛附近吸烟。电池可能会爆炸。</li>
   <li>儿童、孕妇和销售人员必须在监督下使用奶牛。</li><li>如果奶牛发出“哞”以外的声音，请立即远离。</li><li>请勿让奶牛观看电视。</li><li>奶牛不防水。请勿在雨中使用。</li></ul></div>
   <div class="pdf-danger">⚡ 危险：高压！打开电池舱之前，必须先关闭奶牛。</div>
   <p>请勿拆卸奶牛。奶牛内部没有用户可以维修的零件。奶牛内部也没有牛。</p>`,
  `${PDF_HEAD}<h2>2　产品概述</h2>${COW_SVG(false, true)}
   <table class="pdf-table"><tr><td>① 天线（GPS）</td><td>② 红色电源按钮</td></tr><tr><td>③ 眼部传感器</td><td>④ 挤奶接口</td></tr><tr><td>⑤ 履带</td><td>⑥ 充电线（尾巴）</td></tr></table>
   <p>BD-3000 每天最多可以运送 2000 个包裹。奶牛会自己找到客户，到达后会发出一声“哞”。</p><p>奶牛的外观仅供参考。实际产品可能更像奶牛，也可能更不像奶牛。</p>`,
  `${PDF_HEAD}<h2>3　技术参数</h2><table class="pdf-table">
   <tr><th>项目</th><th>参数</th></tr><tr><td>型号</td><td>BD-3000</td></tr><tr><td>重量</td><td>680 公斤</td></tr><tr><td>最大载重</td><td>250 公斤</td></tr>
   <tr><td>电池</td><td>48 V 锂电池（可拆卸）</td></tr><tr><td>续航时间</td><td>8 小时（理论上）</td></tr><tr><td>充电时间</td><td>12 小时</td></tr><tr><td>最高速度</td><td>3 公里/小时</td></tr>
   <tr><td>导航</td><td>GPS + 嗅觉传感器</td></tr><tr><td>噪音</td><td>85 分贝（“哞”）</td></tr><tr><td>工作温度</td><td>−10 °C 至 +40 °C</td></tr><tr><td>防水等级</td><td>IPX0</td></tr>
   <tr><td>认证</td><td>CE（中国出口）</td></tr><tr><td>软件版本</td><td>MooOS 2.1.7</td></tr></table><p class="pdf-small">技术参数如有更改，恕不另行通知。奶牛也不会通知您。</p>`,
  `${PDF_HEAD}<h2>4　安装与开机</h2><ol>
   <li>打开包装箱。请勿使用刀具，奶牛可能会受伤。</li><li>从包装箱中取出奶牛。需要四个人。</li><li>连接充电线，充电十二小时。</li>
   <li>按住背部的红色按钮三秒钟。</li><li>等待奶牛发出“哞”的声音。如果没有声音，请重复第 4 步。</li><li>使用手机应用程序“MooLink”设置客户地址。</li></ol>
   <div class="pdf-warn">注意：首次开机时，奶牛需要大约四十分钟下载更新。更新期间请勿关闭奶牛。进度停在 99% 是正常现象。</div>`,
  `${PDF_HEAD}<h2>5　日常操作</h2><h3>5.1　装货</h3><p>把包裹放在奶牛背上。最多 250 公斤。请勿超载。奶牛会记住。</p>
   <h3>5.2　发货</h3><p>按两下红色按钮，奶牛就会出发。请勿站在奶牛前面。</p>
   <h3>5.3　返回</h3><p>送货以后，奶牛会自动返回仓库。如果奶牛没有返回，可能是它找到了更好的工作。</p>
   <h3>5.4　多头奶牛</h3><p>多头奶牛可以一起工作。请勿让奶牛排队太久，它们会生气。奶牛之间会自动建立等级制度。</p>`,
  `${PDF_HEAD}<h2>6　指示灯与声音</h2><table class="pdf-table"><tr><th>信号</th><th>含义</th></tr>
   <tr><td>绿灯</td><td>正常工作</td></tr><tr><td>黄灯</td><td>电量低</td></tr><tr><td>红灯</td><td>故障</td></tr><tr><td>红灯闪烁</td><td>奶牛卡住或者发疯（见第 7 章）</td></tr>
   <tr><td>紫灯</td><td>未知。请联系客服。</td></tr><tr><td>一声“哞”</td><td>已到达客户</td></tr><tr><td>两声“哞”</td><td>已返回仓库</td></tr>
   <tr><td>连续“哞”</td><td>奶牛不高兴</td></tr><tr><td>唱歌</td><td>不可能。请立即联系客服。</td></tr></table>`,
  `${PDF_HEAD}<h2>7　故障排除</h2><table class="pdf-table"><tr><th>问题</th><th>可能原因</th><th>解决方法</th></tr>
   <tr><td>奶牛不动</td><td>电池没电</td><td>充电十二小时</td></tr><tr><td>奶牛走错方向</td><td>GPS 信号弱</td><td>把奶牛转过来</td></tr>
   <tr><td>奶牛一直“哞”</td><td>软件错误</td><td>重新启动奶牛</td></tr><tr><td>奶牛推开其他奶牛</td><td>等级制度</td><td>正常现象</td></tr>
   <tr class="hl"><td>奶牛卡住或者发疯</td><td>未知</td><td>必须给它挤奶</td></tr><tr><td>奶牛跑到街上</td><td>自由意志</td><td>联系当地警察</td></tr>
   <tr><td>奶牛在唱歌</td><td>不可能</td><td>立即联系客服</td></tr></table>
   <div class="pdf-danger">重要：如果奶牛卡住或者发疯，必须给它挤奶。请勿踢奶牛。</div>`,
  `${PDF_HEAD}<h2>8　维护与保养</h2><table class="pdf-table"><tr><th>周期</th><th>工作</th></tr>
   <tr><td>每天</td><td>用湿布擦拭眼部传感器。</td></tr><tr><td>每周</td><td>检查履带，清除口香糖和文件。</td></tr>
   <tr><td>每月</td><td>对奶牛说几句好话。研究表明，这可以延长电池寿命。</td></tr><tr><td>每年</td><td>更换电池。旧电池请交给专业回收点，不要扔进生物垃圾桶。</td></tr></table>
   <p>请勿使用酒精清洁奶牛。奶牛会醉。</p><p>如果奶牛长时间不使用，请把它放在干燥、凉爽、没有其他奶牛的地方。</p>`,
  `${PDF_HEAD}<h2>9　保修条款</h2><div class="pdf-stamp">保修已过期</div><p><b>保修期：自购买之日起 24 个月。</b></p><div class="pdf-legal">
   <p>9.1　以下情况不在保修范围内：奶牛被骑乘；奶牛被喂食真正的草；奶牛被用于团队建设活动；奶牛被升职；奶牛被要求加班。</p>
   <p>9.2　Blostl Dynamics 对奶牛的任何行为、情绪或政治观点不承担责任。</p><p>9.3　如需维修，请将奶牛寄回深圳。运费由客户承担。包装费由客户承担。奶牛的心理治疗费用由客户承担。</p>
   <p>9.4　本手册的中文版本为唯一有效版本。其他语言的版本不存在。</p><p>9.5　打开奶牛的包装即表示您同意本条款以及本公司将来发布的所有条款。</p>
   <p>9.6　本公司保留随时修改本条款的权利，无需通知客户、奶牛或任何其他人。如本条款的任何部分被认定无效，其余部分仍然有效，奶牛也仍然有效。</p></div>`,
  `${PDF_HEAD}<h2>10　联系方式</h2><p><b>Blostl Dynamics（深圳）有限公司</b></p><p>客户服务热线：400-MOO-3000</p>
   <p>工作时间：周一至周五 9:00–17:00（北京时间）。机器人客服二十四小时在线，但不会回答问题。</p>
   <svg class="pdf-qr" viewBox="0 0 21 21" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges"><rect width="21" height="21" fill="#fff"/>${[[0, 0], [14, 0], [0, 14]].map(([x, y]) => `<rect x="${x}" y="${y}" width="7" height="7" fill="#111"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#111"/>`).join('')}${Array.from({ length: 441 }, (_, i) => [i % 21, i / 21 | 0]).filter(([x, y]) => !((x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)) && ((x * 37 + y * 91 + x * y * 13) % 7) < 3).map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1" fill="#111"/>`).join('')}</svg>
   <p class="pdf-small" style="text-align:center">扫描二维码观看视频教程（视频正在制作中）</p><p class="pdf-small" style="text-align:center;margin-top:40px">© 2019 Blostl Dynamics. 保留所有权利。深圳制造。</p>`,
];
/** Tisk manuálu z terminálu (ikona na ploše i tlačítko Tisk ve čtečce PDF). */
const MANUAL_PRINT = (g) => (g.f('manual_sent')
  ? { title: 'Tisk', text: 'Manual_KRAVA_BD3000.pdf už je ve frontě. Tiskárna na front office hlásí: „Tisknu.“ Říká to od rána.' }
  : { title: 'Tisk', text: 'Manual_KRAVA_BD3000.pdf (12 stran)\nTiskárna: FRONT OFFICE (2. patro) – jediná tiskárna v síti.\n\nOdesláno. Tiskárna hlásí: „V pořádku.“ Což u ní nic neznamená.',
    then: (g2) => { if (!g2.f('manual_sent')) { g2.set('manual_sent'); g2.toast('Manuál odeslán na tiskárnu na front office 🖨️'); } } });
/** Kantýna v 1. patře: v přesčasu (a bez Terky) je zavřeno. */
const canteenClosed = (g) => afterHours(g) || g.npcRoom('terka') !== 'hr_hall';
/**
 * Polední menu v kantýně jede podle hospodářského cyklu: v pondělí expanze, v pátek krize,
 * v pondělí se začíná znovu. dishes: [co si hráč objedná, co k tomu řekne Terka].
 */
const LUNCH_MENU = [
  { sign: 'PO · EXPANZE', phase: 'expanze',
    today: 'Pondělí, expanze! Firma si věří. Svíčková se šesti knedlíky, nebo vepřo knedlo zelo v balení XXL. Porce rostou rychleji než tržby.',
    dishes: [['svíčkovou se šesti knedlíky', '*naloží talíř až po okraj* Šest knedlíků. Expanze na nové trhy. Hlavně na ten váš žaludek.'],
      ['vepřo knedlo zelo XXL', '*přidá ještě jednu porci zelí* Agresivní růst. Na začátku týdne si to můžeme dovolit.']] },
  { sign: 'ÚT · KONJUNKTURA', phase: 'konjunktura',
    today: 'Úterý, konjunktura. Vrchol cyklu! Řízek přes celý talíř, nebo kuřecí steak s hranolkami a omáčkou navíc. Užijte si to, lepší už to tento týden nebude.',
    dishes: [['řízek přes celý talíř', '*řízek přetéká přes okraj* Rekordní kvartál. Na talíři i v reportu.'],
      ['kuřecí steak s hranolkami', '*přidá omáčku navíc* Omáčka navíc. To jsou takové bonusy pro vedení, ale dneska je dostanou všichni.']] },
  { sign: 'ST · STAGNACE', phase: 'stagnace',
    today: 'Středa, stagnace. Guláš. Stejný jako minulou středu. Nebo rizoto, které vypadá stejně jako ten guláš. Nikdo si nestěžuje, nikdo nechválí. Ideální stav pro reporting.',
    dishes: [['guláš', '*naběračka, plesk* Guláš beze změny. Stabilní výkon, žádná překvapení.'],
      ['rizoto', '*naběračka, plesk* Rizoto. Z té samé hrnce jako guláš. Říká se tomu synergie.']] },
  { sign: 'ČT · RECESE', phase: 'recese',
    today: 'Čtvrtek, recese. Porce jsme optimalizovali. Polévka s půlkou knedlíku, nebo těstoviny s kečupem. Kečup je na příděl.',
    dishes: [['polévku s půlkou knedlíku', '*odkrojí půlku knedlíku a zbytek schová* Optimalizace porcí. Druhou půlku dostanete, až se zlepší výsledky.'],
      ['těstoviny s kečupem', '*kápne kečup, jednu kapku* Úsporná opatření. Kapka na zaměstnance.']] },
  { sign: 'PÁ · KRIZE', phase: 'krize',
    today: 'Pátek, krize. Restrukturalizace: všechno, co v týdnu zbylo, je teď v jednom hrnci a jmenuje se to „Synergie“. Nebo chleba se sádlem. V pondělí zase rosteme.',
    dishes: [['Synergii (zbytky z celého týdne)', '*nabere z hrnce kus knedlíku, řízku a něco zeleného* Restrukturalizace. Všechno je tam, jen to nikdo nepozná.'],
      ['chleba se sádlem', '*podá dva krajíce* Krizový balíček. Přežijete do pondělí. Většina oddělení taky.']] },
];
/** Dnešní menu (víkendy hra přeskakuje, takže stačí pondělí až pátek). */
const lunchMenu = (g) => LUNCH_MENU[((g.dow || 1) - 1) % 5];
/** Front office má výdej obědů od 12:00 do 12:30. */
const lunchOpen = (g) => !canteenClosed(g) && g.hour >= 12 && g.hour < 12.5;
/** Oběd: 20 minut (i s frontou), energie nahoru; pak si hráč sedne ke stolu. */
const eatLunch = (g) => { g.set('lunch_day', g.day); g.advance(20); g.mod('energy', 35); g.set('lunch_seat', true); };
/** Je postava na obědě (kuchyňka nebo kantýna)? */
const atLunch = (g, id) => ['kitchen', 'hr_hall'].includes(g.npcRoom(id));
/** Stůl v kantýně se dvěma židlemi z profilu. */
const canteenTable = (x, y, col) => [
  { type: 'sidechair', x: x - 108, y: y - 4, color: col, block: false },
  { type: 'sidechair', x: x + 108, y: y - 4, color: col, flip: true, block: false },
  { type: 'table', x, y, w: 180, diners: true, name: 'Stůl v kantýně', look: 'Stůl v kantýně. Ubrus je umělohmotný, aby se z něj daly smýt i porady.' },
];

/** Je vedoucí IT Šváb u sebe ve sklepě? */
const inIT = (g) => g.npcRoom('ajtak') === 'it_office';
// ---------------------------------------------------------------------
//  IT HELPDESK – hlasový automat (volá se z pevné linky na stole)
//  Strom je schválně obrovský. Ven z něj vedou jen dvě cesty:
//  vytrvat až k operátorovi (přes eskalaci), nebo zavěsit.
// ---------------------------------------------------------------------
const AUTO = 'Hlasový automat';
/** Každé zmáčknutí tlačítka stojí minutu a kapku nervů. */
const hd = (g) => { g.advance(1); };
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
    key(3, 'nevím, co to je', null, 'Takových zařízení evidujeme dvě stě čtrnáct. Většinou jde o tiskárny. Tiskárny nespadají pod IT. Spadají pod pana Navrátila.'),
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
    do: (g) => { g.advance(25); g.mod('stress', 1); },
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

/** Pracovní doba je pro všechny stejná (perky ji nemění): 8:00–16:30, od 16:45 přesčas do 20:00. */
const WORK_END = 16.5, OVERTIME_FROM = 16.75;
/** Běží přesčas? (energie ubývá 3× rychleji, kávovary a automat nejedou, kantýna je zavřená) */
const afterHours = (g) => g.hour >= OVERTIME_FROM;

/**
 * Rozvrh pracovního dne NPC: příchod (první položka `day`), vlastní body dne,
 * v den porady 8:54–10:00 místo v meetingovce (`meet`), v pátek případně
 * večírek managementu (`party`), odchod domů v `leave`.
 */
function workday({ leave = 17, day, meet, party }) {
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
    ['ludmila', 'Videokonference s IT hlásí „Nelze se připojit“. Od března.'],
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

/** Upozornění na poradu: od 8:45 visí v hláškách, se začátkem porady (9:00) zmizí. */
const MEET_REMIND_FROM = 8.75;
function meetingReminder(g) {
  const type = meetingToday(g), h = g.hour;
  if (type && g.f('meet_done') !== g.day && h >= MEET_REMIND_FROM && h < 9) g.toastSticky('meeting', `⏰ V 9:00 začíná porada: ${MEET_NAMES[type]} (zasedací místnost, 3. patro).`);
  else g.untoast('meeting');
}

/** Hlavní quest dokončen (zaškolení, report, velký obchodní případ) → další ráno začne hráč s nulovým stresem. */
function mainQuestDone(g) { g.set('calm_next', true); }

/** Vyhodnocení porady – volá se z onTick. */
function meetingTick(g) {
  meetingReminder(g);
  const type = meetingToday(g);
  if (!type || g.f('meet_done') === g.day) return;
  const h = g.hour, inRoom = g.room === 'meeting';
  // 9:00 – kdo tu byl dřív, dostane pochvalu
  if (h >= 9 && g.f('meet_started') !== g.day) {
    g.set('meet_started', g.day);
    if (g.f('meet_state') === 'early' && inRoom) {
      // první na poradě: stres −2 místo +1 za účast (jednou za poradu)
      if (g.f('meet_first') === g.day && g.f('meet_stress_day') !== g.day) { g.set('meet_stress_day', g.day); g.set('meet_stress_n', -2); g.mod('stress', -2); }
      g.relAdd('dusan', 1); g.set('meet_praised', g.day);
      g.say('Vidím, že někdo tu byl dřív než já. To si zapamatuju. Minimálně do oběda.', 'dusan');
      g.toast('Na poradě jsi byl první. Dušan si tě zapamatoval. 👍');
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
      g.relAdd('dusan', -1, true); g.mod('stress', 1);
      if (n >= 3) {
        g.toast('📞 Paní Zahořklá si tě předvolává na personální. Hned.');
        g.set('fired'); g.set('fired_reason', 'meetings');
        return g.endDay();
      }
      g.mail(n === 1
        ? { from: 'Dušan (vedoucí FO)', subj: 'Zpětná vazba: neúčast na poradě', body: `Ahoj,\n\ndneska jsi chyběl na poradě (${MEET_NAMES[type]}, 9:00, zasedačka, 3. patro).\nVnímám to jako příležitost k růstu. Tvému.\n\nÚčast na poradách je povinná. Smysl porad povinný není.\n\nD.\n\nOdesláno z mého mindsetu` }
        : { from: 'Ludmila Zahořklá (HR)', subj: 'DRUHÁ neúčast na poradě', body: 'Zapsala jsem si to. Podruhé.\n\nPři třetí neúčasti si vás předvolám na personální oddělení. To nechcete. Naposledy jsem si někoho předvolala v roce 2019. Byl to stážista č. 7.\n\nL. Zahořklá' });
      g.toast(`Porada skončila bez tebe (${n}. neúčast). Šárka si to zapsala.`);
    }
  }
}

/** Porady (019): kdo kromě Dušana (a případně dalších) sedí v zasedačce. */
const meetOthers = (g, ...skip) => g.npcsIn('meeting').map((a) => a.id).filter((id) => id !== 'dusan' && !skip.includes(id));
const npcName = (id) => (GAME_DATA.npcs[id] || { name: id }).name;
/** Podlézání manažerovi: Dušan ▲, ostatní účastníci porady ▼ (spare = koho se to netýká). */
const suckUp = (g, ...spare) => {
  g.relAdd('dusan', 1, true);
  const o = meetOthers(g, ...spare);
  o.forEach((id) => g.relAdd(id, -1, true, true));
  g.toast('Podlézání: Dušan ▲' + (o.length ? ' · ' + o.map(npcName).join(', ') + ' ▼' : ''));
};
/** Šedá myš: nenápadná odpověď – Dušan ▼, ostatním je to jedno. */
const greyMouse = (g) => { g.relAdd('dusan', -1, true); g.toast('Šedá myš: Dušan ▼, ostatním je to jedno.'); };
/** Nepřátelé postavy podle vztahů mezi NPC: soupeřící parta a výslovní nepřátelé (relations.enemies). */
const enemiesOf = (id) => {
  const R = GAME_DATA.relations, out = new Set((R.enemies && R.enemies[id]) || []);
  for (const gr of Object.values(R.groups)) {
    if (gr.leader !== id && !gr.members.includes(id)) continue;
    const riv = gr.rival && R.groups[gr.rival];
    if (riv) [riv.leader, ...riv.members].forEach((x) => out.add(x));
  }
  out.delete(id);
  return [...out];
};
/** Obvinění kolegy: obviněný → nejhorší vztah (1), jeho nepřátelé ▲. */
const accuse = (g, id) => {
  if (g.rel(id) > 1) g.relAdd(id, 1 - g.rel(id), true, true);
  const en = enemiesOf(id);
  en.forEach((e) => g.relAdd(e, 1, true, true));
  g.toast('Obvinění: ' + npcName(id) + ' tě teď nesnáší' + (en.length ? ' · ' + en.map(npcName).join(', ') + ' ▲' : ''));
};

/** Kolegové sedící na front office (kvůli hromadným změnám vztahů). */
const FRONT = ['franta', 'jitka', 'radim', 'sarka', 'zdenek', 'kreativka'];
/** Otázka „O čem je vlastně tahle práce?“ – dostupná, dokud běží quest Zaškolení. */
const about = (text, reply) => ({ text, if: (g) => g.f('q_onb') === 1, once: true, reply });

/**
 * Hlavní quest 3 – Velký obchodní případ (quest „Získat Frantův e-mail“). Jedna lineární posloupnost:
 * q_deal: 'pending' → 'called' → 1 (sháníš Kalousovu poptávku) → 2 (poptávka přečtená, quest „Zavolat Kalouse“:
 *         zavolat z pevné linky) → 3 (nabídka se slevou deal_discount 0/10/30/50, deal_call_day; ten den smí hráč domů dřív)
 *         → druhý den deal_dusan 'pending' → 'called' (Dušan v kukani) → 4 (hotovo, začíná q_stock: hlavní quest 4, sklad)
 *  1. deal_checked: ve vlastní poště nic není; Dušan nemá čas, IT je na teambuildingu (itAway – zavřeno, dokud se nenajde poptávka)
 *  2. heslo do Frantova PC, buď standardně: rep_smoke_asked → gossip (Ludmila v kuchyňce) → rep_scene (cigareta s Navrátilem,
 *     vztah celkem −1/0/+1) → tools_ok (trvalé svolení) → screwdriver_taken → drawer_open (šroubovák se zlomí, plakát Adolfa
 *     Schwarznegra; po přihlášení plakát zmizí), nebo zkratkou kaja_pw: Kája za pravou Vendulinu podprsenku (kajaLegend)
 *  3. inquiry_found: klik na poptávku spustí aktualizaci (upd_franta = čas spuštění), za 2 minuty se zasekne na 99 %; IT se vrátí
 *  4. it_incident → bulb_task → bulb_shelf_checked → know_rep_pass → bulb_ordered → invoice_taken → floor_ucetni
 *     → inv_queue → boban_food_req → invoice_paid → package_taken → bulb_fixed (IT aktualizaci dorazí, počítač jede)
 *  5. att_read: poptávka přečtená ve Frantově počítači → q_deal 2
 */
/** IT je na teambuildingu: od zadání questu, dokud hráč nenajde poptávku ve Frantově počítači. */
const itAway = (g) => g.f('q_deal') === 1 && !g.f('inquiry_found');
/** Hráč v questu s počítačem opravdu donesl Kájovi pravou Vendulinu podprsenku (ze skříňky, ne ze ztrát a nálezů). */
const kajaLegend = (g) => !!g.f('bra_deal') && g.f('bra_from') === 'locker' && !g.f('it_hostile');
/** Hráč ví, jaké má Franta heslo (z plakátu, nebo od Káji). Jinak se do Frantova počítače nepřihlásí. */
const frantaPwKnown = (g) => !!(g.f('drawer_open') || g.f('kaja_pw'));
const IT_CREW = ['ajtak', 'kaja', 'mirek', 'sam', 'vitek'];
/** Hráč shání opravu počítače s modrou smrtí (první quest s IT): Šváb i Kája jsou v IT až do 20:00. */
const pcRepair = (g) => !!g.f('q_report') && !g.f('pc_fixed');
/**
 * Rozvrh ajťáka: během teambuildingu odejde domů (případně jiný rozvrh away). Výslovný záznam „domů“
 * místo prázdného rozvrhu, aby rozvrhy postavu opravdu poslaly pryč (i třeba z oběda v kuchyňce) a zase zpátky.
 */
const IT_GONE = [{ at: 0, room: 'home' }];
const itSched = (base, away) => (g) => (itAway(g) ? (away && away(g)) || IT_GONE : base(g));
/** Kája místo teambuildingu: po půlhodinách střídá kantýnu a kuřárnu (8–17). */
const KAJA_ROAM_DAY = workday({
  day: (() => {
    const out = [];
    for (let h = 8; h < 17; h += 0.5) out.push(h % 1 ? { at: h, room: 'kurarna', x: 1000, y: 600, face: -1 } : { at: h, room: 'hr_hall', x: 1300, y: 455, face: -1 });
    return out;
  })(),
});
const KAJA_ROAM = (g) => (kajaLegend(g) ? KAJA_ROAM_DAY(g) : null);

/** Telefon na Ing. Kalouse (z poptávky). */
const KALOUS_TEL = '731 555 019';
const POPTAVKA = {
  from: 'Ing. Kalous (Kalous & syn s.r.o.)',
  subj: 'Poptávka služeb Corpora pro celou síť našich poboček',
  body: 'Dobrý den,\n\nmáme zájem o licence PREMIUM společnosti Corpora pro celou naši síť poboček.\n\nRádi bychom vás požádali o individuální cenovou nabídku s ohledem na rozsah plánované spolupráce.\n\nV současné době jednáme také s vaší konkurencí, společností Pocora, a.s. Na základě obdržených cenových nabídek se rozhodneme, se kterou společností navážeme spolupráci.\n\nCenovou nabídku nám prosím sdělte telefonicky. Volejte přímo mně na číslo ' + KALOUS_TEL + '.\n\nDěkujeme a těšíme se na vaši nabídku.',
};
/**
 * Poptávka ve Frantově počítači. Poprvé (q_deal 1) klik spustí aktualizaci, která se za 2 minuty zasekne na 99 %
 * (Desk: pc.screen 'update'), a ajťáci se vrátí z teambuildingu. Po výměně zářivky IT aktualizaci dorazí (bulb_fixed)
 * a poptávku jde přečíst: quest končí a začíná „Zavolat Kalouse“ (q_deal 2).
 */
const inquiryRead = (g) => {
  if (g.f('q_deal') !== 1) return null;
  if (!g.f('inquiry_found')) {
    g.set('inquiry_found'); g.set('upd_franta', Date.now());
    IT_CREW.forEach((id) => g.npcReset(id));
    // kdo počítač vyřešil přes HR, dveře IT nikdy neotevřel; po teambuildingu je IT nechá otevřené, ať se quest nezasekne
    if (!g.f('it_door_open')) { g.set('it_door_open'); g.set('it_door_by', 'deal'); }
    return null;
  }
  if (g.f('bulb_fixed') && !g.f('att_read')) {
    g.set('att_read'); g.set('q_deal', 2);
    g.toast('Splněno: Získat Frantův e-mail ✔ Nový úkol: zavolat Ing. Kalousovi a dát mu cenovou nabídku.');
  }
  return null;
};
/** Obsah přílohy z poptávky – jen pro starší uložené hry (dřív se poptávka přeposílala i s přílohou v karanténě). */
const SPEC_PREMIUM = 'Specifikace_PREMIUM.xlsx · list „Poptávka“\n\nZákazník: Kalous & syn s.r.o., celá síť poboček\n\nPoložka poptávky ............ Množství\nLicence PREMIUM ............. 1 000 ks\n\nPožadavek: individuální cena a sleva při tomto objemu.\nRozhodnutí: podle cenových nabídek Corpora a Pocora, a.s.';
/** Starší uložené hry: otevřená příloha ve vlastní poště ukončí quest stejně jako přečtená poptávka (jen jednou). */
const attachmentRead = (g) => {
  const first = g.f('q_deal') === 1 && !g.f('att_read');
  if (first) {
    g.set('att_read'); g.set('q_deal', 2);
    g.toast('Splněno: Získat Frantův e-mail ✔ Nový úkol: zavolat Ing. Kalousovi a dát mu cenovou nabídku.');
  }
  return { title: 'Specifikace_PREMIUM.xlsx', text: SPEC_PREMIUM + (first ? '\n\nTisíc licencí. Tak to je teda objednávka.' : '') };
};
/** Přílohy e-mailů. V uložené hře je u zprávy jen id (att), chování je tady. (premium: jen kvůli starším uloženým hrám, nové hry ji nedostanou.) */
const ATTACHMENTS = {
  premium: {
    name: 'Specifikace_PREMIUM.xlsx',
    // v karanténě, dokud ji IT neuvolní; otevřít jde jen ve vlastní poště
    blocked: (g, pc) => pc !== 'player' || !(g.f('att_released') || g.f('bulb_fixed')),
    blockedText: 'Zablokováno firemním bezpečnostním systémem',
    blockedMsg: (g, pc) => (pc !== 'player' && g.f('att_released')
      ? 'Na tomhle počítači zůstává příloha v karanténě. Uvolněnou ti IT poslalo do tvojí pošty.'
      : 'Příloha „Specifikace_PREMIUM.xlsx“ je v karanténě.\nDůvod: soubor obsahuje tabulku. Tabulky jsou riziko.\n\nUvolnění přílohy vyřizuje IT oddělení.'),
    open: (g) => attachmentRead(g),
  },
};
/** IT dostalo novou zářivku: lampa svítí a Frantův počítač zase jede (jen jednou). */
const itBulbFix = (g) => {
  if (g.f('bulb_fixed')) return;
  g.take('package'); g.set('bulb_fixed'); // IT vzdáleně dorazí zaseknutou aktualizaci na Frantově počítači
  g.relAdd('ajtak', 1); // Šváb (vedoucí IT) je opinion leader IT, ostatní ajťáci se přidají
  g.toast('Frantův počítač zase funguje. Můžeš si přečíst poptávku.');
};
/** Volby u každého ajťáka: zaseknutá aktualizace → kritický bezpečnostní incident (zářivka) → doručení. */
const IT_DEAL = [
  { text: 'Frantovi se na počítači zasekla aktualizace. Spravíte to?', if: (g) => g.f('q_deal') === 1 && g.f('inquiry_found') && !g.f('bulb_task'), next: 'att1' },
  { text: 'Nemůžete ten počítač spravit hned?', if: (g) => g.f('q_deal') === 1 && g.f('bulb_task') && !g.f('bulb_fixed') && !g.has('package'),
    reply: 'Bez světla nic. Kytky mají prioritu jedna, ty máš prioritu „někdy“. Nejdřív zářivka.' },
  { text: 'Nesu novou zářivku.', if: (g) => g.has('package') && g.f('inquiry_found') && !g.f('bulb_fixed'), do: (g) => itBulbFix(g),
    reply: '*vytrhne zářivku z krabice a běží ke skříni. Cvak. Fialové světlo.* Výborně. Bezpečnostní incident vyřešen. Frantovu mašinu jsme vzdáleně dokopali, aktualizace doběhla. Můžeš tam.' },
];
/** Uzly rozhovoru o zaseknuté aktualizaci (přidané do dialogu každého ajťáka). */
const IT_NODES = {
  att1: { text: 'Aktualizace na 99 %? Klasika. To ti vzdáleně dorazíme, ale teď řešíme kritickej bezpečnostní incident.', choices: [{ text: 'Co se stalo?', next: 'att2' }] },
  att2: { text: 'Praskla nám zářivka.', choices: [{ text: 'A to je bezpečnostní incident?', next: 'att3' }] },
  att3: {
    text: ['*ukáže na skříň s lampou nad kytkami. Lampa nesvítí.*', 'No samozřejmě. Kytky nerostou.'],
    do: (g) => g.set('it_incident'),
    choices: [{ text: 'Můžu vám s výměnou pomoct.', do: (g) => g.set('bulb_task'), reply: 'Sežeň nám novou a ten počítač ti hned rozchodíme. Ale musíš spěchat.', end: true }],
  },
};
/** Zářivku jde ajťákům předat i přímo z inventáře (odpoví ten, komu ji hráč dal). */
const itOnItem = (id) => (g, item) => {
  if (item !== 'package' || !g.f('inquiry_found') || g.f('bulb_fixed')) return false;
  itBulbFix(g); g.say('Výborně. Bezpečnostní incident vyřešen. Frantův počítač jsme ti rozchodili.', id);
  return 'keep';
};

/**
 * Cenová nabídka po telefonu. Ať hráč nabídne cokoliv, Kalous poděkuje a ozve se do zítřka;
 * druhý den si hráče zavolá Dušan (dusan → verdict) a reakce záleží na slevě.
 */
const KALOUS = 'Ing. Kalous';
const kalousOffer = (pct, text) => ({
  text, speak: true, next: 'kalous_end',
  do: (g) => { g.set('deal_discount', pct); g.set('deal_call_day', g.day); g.set('q_deal', 3); },
});
const KALOUS_NODES = {
  kalous: {
    who: KALOUS, exitText: 'Položit sluchátko',
    text: 'Kalous & syn, Kalous. Prosím?',
    choices: [{ text: (g) => `Dobrý den, tady ${g.name} z Corpory. Volám kvůli vaší poptávce na licence PREMIUM.`, speak: true, next: 'kalous_offer' }],
  },
  kalous_offer: {
    who: KALOUS, exitText: 'Položit sluchátko',
    text: ['Výborně, už jsem myslel, že se neozvete. Potřebujeme 1 000 licencí PREMIUM pro celou síť poboček. Tak co nám nabídnete?', 'Pocora nám svou nabídku poslala už včera. Tak schválně.'],
    choices: [
      kalousOffer(0, 'Nabídneme vám naše ceníkové ceny. A k tomu rotoped zdarma.'),
      kalousOffer(10, 'Můžeme vám nabídnout slevu 10 %.'),
      kalousOffer(30, 'Můžeme vám nabídnout slevu 30 %.'),
      kalousOffer(50, 'Můžeme vám nabídnout slevu 50 %.'),
      { text: 'Ještě si to musím ověřit. Zavolám vám zpátky.', speak: true, replyWho: KALOUS, reply: 'Dobře. Ale moc dlouho nečekejte. *cvak*', end: true },
    ],
  },
  kalous_end: {
    who: KALOUS, exitText: 'Položit sluchátko',
    do: (g) => g.toast('Ing. Kalous dá vědět do zítra.'),
    text: (g) => ({
      0: 'Ceníkové ceny. A rotoped. *chvíli ticho* …Rotoped. Děkuji. Promyslíme to a dám vám vědět do zítra. Na shledanou. *cvak*',
      10: 'Deset procent. Dobře, děkuji. Promyslíme to a dám vám vědět do zítra. Na shledanou. *cvak*',
      30: 'Třicet procent? *chvíli ticho* …Děkuji. Promyslíme to a dám vám vědět do zítra. Na shledanou. *cvak*',
      50: 'Padesát…? *zakašle* Děkuji. Moc vám děkuji. Promyslíme to a dám vám vědět do zítra. Na shledanou! *cvak*',
    })[g.f('deal_discount')],
  },
};
/** Dušanova reakce na slevu (druhý den v kukani). */
const DEAL_VERDICT = {
  0: ['Zavři. A sedni si. Teda ne, stůj.',
    'Volal mi Kalous. Víš, co mi řekl? Že jsi mu nabídl CENÍKOVÝ CENY. A k tomu ROTOPED! Ceníkový! Za ceníkový ceny přece nikomu neprodáváme! Ceník je jenom orientační. Pro lidi, co neumí vyjednávat.',
    'Chtěl jít ke konkurenci. K Pocoře! Ale já jsem to jako správnej manager zachránil. Jeden call, trocha small talku, trocha value. Hotovo. Zase jsem to musel vytáhnout já.'],
  10: ['Zavři. A sedni si. Teda ne, stůj.',
    'Volal mi Kalous. Deset procent? Deset?! To je sleva jak na včerejší rohlíky. S tímhle jsi ho chtěl udržet? Chtěl jít ke konkurenci. K Pocoře!',
    'Ale já jsem to jako správnej manager zachránil. Jeden call, trocha small talku, trocha value. Hotovo. Zase jsem to musel vytáhnout já.'],
  30: ['Zavři. A sedni si. Teda ne, stůj.',
    'Volal mi Kalous. Celej šťastnej. A víš proč? Protože jsi mu dal třicet procent slevy! Třicet! Ty ses snad zbláznil. Tohle není bazar.',
    'Ten rozdíl ti strhnu z výplaty. Splátkovej kalendář ti pošle účtárna. Boban.'],
  50: ['Zavři. A sedni si. Teda ne, stůj.',
    'Volal mi Kalous. Málem brečel štěstím. Padesát procent?! PADESÁT?! To jsme to rovnou mohli rozdávat před recepcí! Ty ses snad zbláznil!',
    'Ten rozdíl ti strhnu z výplaty. Do důchodu. Tvýho, ne mýho.'],
};

/** Čím jde Bobana uplatit: Ludmilin řízek z lednice v kuchyňce, včerejší treska od Terky, pizza, nebo „něco“ z bioodpadu. */
const BOBAN_FOOD = ['food', 'treska', 'pizza', 'neco'];
/** Který uzel Bobanova dialogu se k jídlu hodí. */
const BOBAN_NODE = { food: 'pay_food', pizza: 'pay_pizza', treska: 'fish', neco: 'neco' };
const bobanFood = (g) => BOBAN_FOOD.find((id) => g.has(id));
/** Boban dostal jídlo: přednostně proplatí fakturu a zářivka je hned na recepci. */
const bobanPays = (g, item, rel = 2) => {
  if (g.f('invoice_paid')) return;
  g.take(item || bobanFood(g)); g.take('invoice'); g.set('invoice_paid'); if (rel) g.relAdd('boban', rel, true);
  g.toast('Faktura proplacena. Na recepci čeká balíček se zářivkou 🎁');
};

/**
 * Cigareta s Navrátilem: každá odpověď má tón (+1 empatie, 0 zdvořile, −1 netaktně), dvě volby rozhovor ukončí dřív.
 * Výsledek za celou scénu: −1 / 0 / +1 vztahu (netaktní odchod vždy −1).
 */
const repChoices = (next, [kind, polite, rude]) => [
  { text: kind, do: (g) => g.add('rep_score', 1), next },
  { text: polite, next },
  { text: rude, do: (g) => g.add('rep_score', -1), next },
  { text: 'Promiňte, už se musím vrátit k práci.', do: (g) => g.set('rep_early', 'polite'), next: 'verdict' },
  { text: 'Hele, tohle fakt nemusím poslouchat.', do: (g) => g.set('rep_early', 'rude'), next: 'verdict' },
];
const repResult = (g) => {
  if (g.f('rep_early') === 'rude') return -1;
  const s = g.f('rep_score') || 0;
  return s >= 3 ? 1 : s <= -2 ? -1 : 0;
};
/** Konec cigarety: vztah jednou, trvalé svolení k bedně, Navrátil jde zpátky na personální. */
const repSmokeEnd = (g) => {
  if (g.f('tools_ok')) return;
  const r = repResult(g);
  if (r) g.relAdd('navratil', r);
  g.set('rep_result', r); g.set('tools_ok'); g.set('rep_scene', 2); g.set('smoke_until', g.hour);
  g.toast('Navrátil ti dovolil půjčit si nářadí z bedny na personálním 🧰');
};

/** Kdo může hráči ukázat cestu do účtárny (odemkne 4. patro). */
const whereAccounting = (reply) => ({
  text: 'Kde jsou účetní?', if: (g) => !g.f('floor_ucetni') && (g.has('invoice') || g.f('invoice_taken') || g.f('bulb_ordered')),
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
/** Ludmila (a pár lidí z front office) právě probírá Dušana v kuchyňce. */
const gossipNow = (g) => g.f('gossip_day') === g.day && g.hour < g.f('gossip_until');
const gossipWin = (place) => (g) => (g.f('gossip_day') === g.day ? { from: g.f('gossip_from'), to: g.f('gossip_until'), place } : null);
/** Navrátil na cigaretě s hráčem v kuřárně (quest 3). */
const smokeWin = (g) => (g.f('smoke_day') === g.day ? { from: g.f('smoke_from'), to: g.f('smoke_until'), place: { room: 'kurarna', x: 700, y: 480 } } : null);
/** Panák: velká úleva od stresu, ale může na to někdo přijít (svědek v místnosti, nebo to někdo ucítí). except = kdo nalévá (neprásknul by). */
const drinkShot = (g, safe, except) => {
  const n = g.f('shot_day') === g.day ? (g.f('shot_day_n') || 0) + 1 : 1;
  g.set('shot_day', g.day); g.set('shot_day_n', n);
  g.mod('stress', -4); g.advance(2);
  if (safe) return;
  const w = g.npcsIn(g.room).filter((a) => a.id !== except);
  if (w.length && Math.random() < 0.6) return boozeReported(g, w[Math.floor(Math.random() * w.length)].id);
  if (Math.random() < 0.15 + 0.1 * (n - 1)) g.set('booze_smell_at', g.hour + 0.5);
};
/**
 * Ing. Kouřil (013): každý den, kdy s ním hráč mluví, přibude další téma (a jen když vyslechl to předchozí);
 * pár témat navíc podle postupu v questech. Zapalovač a společná cigareta jsou dostupné vždycky.
 */
const kouStage = (g) => g.f('kou_stage') || 0;
const kouVisit = (g) => { if (g.f('kou_day') !== g.day) { g.set('kou_day', g.day); g.add('kou_stage', 1); } };
const kouTopic = (n, text, reply) => ({ text, reply, once: true, key: false,
  if: (g) => kouStage(g) >= n && (n === 1 || !!g.f('kou_t' + (n - 1))), do: (g) => g.set('kou_t' + n) });
/** Panák od Kouřila (014, návrh): od druhého dne známosti, když je hráč ve stresu, jednou denně a jen bez svědků. */
const kouShotOffer = (g) => kouStage(g) >= 2 && g.rel('kouril') >= 3 && g.stat('stress') >= 5 && g.f('kou_shot_day') !== g.day
  && g.npcsIn('kurarna').every((a) => a.id === 'kouril');

/** Přišlo se na to: výtka od HR, se svědkem se pokazí vztah. */
const boozeReported = (g, witness) => {
  g.set('booze_smell_at', false); g.add('booze_caught'); 
  if (witness) { g.say('Ty piješ v práci?! To se dozví HR.', witness); g.relAdd(witness, -1); } else g.toast('👃 Někdo ucítil slivovici. Doneslo se to na personální.');
  g.mail({ from: 'Ludmila Zahořklá (HR)', subj: 'Upozornění: alkohol na pracovišti', body: 'Dobrý den,\n\nbylo mi oznámeno, že jste na pracovišti požil alkohol. Zapsala jsem si to.\n\nPřipomínám, že alkohol je na pracovišti povolen pouze vyššímu managementu, a to výhradně v pátek na poradě.\n\nL. Zahořklá' });
};
/** Přidání se k partě na front office: vlastní parta ▲, soupeři ▼. */
const joinFaction = (g, gid) => {
  const R = GAME_DATA.relations.groups, me = R[gid], rival = R[me.rival];
  g.set('faction', gid);
  [me.leader, ...me.members].forEach((id) => g.relAdd(id, 1, true, true));
  [rival.leader, ...rival.members].forEach((id) => g.relAdd(id, -1, true, true));
  g.toast(`Přidal ses k partě ${me.name}. ${me.name} ▲ · ${rival.name} ▼`);
};

/** Pořadí odehraného pracovního dne (víkendy se nehrají): pondělí týdne 1 = 1, pátek = 5, další pondělí = 6… */
const workdayNo = (day) => Math.floor((day - 1) / 7) * 5 + Math.min((day - 1) % 7, 4) + 1;
/** Pizza z Bit & Byte: objednat jde do 16:00 a nejvýš jednou za tři odehrané dny. */
const PIZZA_DAYS = 3;
const pizzaBlocked = (g) => !!g.f('pizza_day') && workdayNo(g.day) < workdayNo(g.f('pizza_day')) + PIZZA_DAYS;
/** Pizza leží na recepci a dá se vyzvednout (jen v den objednávky, hodinu po objednání). */
const pizzaReady = (g) => g.f('pizza_wait') === g.day && g.hour >= g.f('pizza_at');

/** Jednorázový stres za vyptávání kolegů na zaškolení (společný příznak pro všechny kolegy). */
const onbAsk = (g) => { if (!g.f('onb_ask_stress')) { g.set('onb_ask_stress'); g.mod('stress', 1); } };

/** Zapálení kartonu ve vyústění: kouř do IT, dveře se otevřou, stres +2 (jen jednou – kouř je jen jednou). */
const lightCardboard = (g) => { g.set('it_smoke'); g.set('it_smoke_day', g.day); g.set('it_door_open'); g.set('it_door_by', 'smoke'); g.mod('stress', 2); g.advance(5); g.toast('🚨 Ve sklepě se rozječel požární hlásič!'); g.sfx('alarm'); };

/** Po vstupním dotazníku hráč nemůže odejít z personálního bez onboardingového balíčku: Ludmila ho zastaví a balíček vydá (jen jednou). */
const onbBoxStop = (g) => {
  if (!g.f('onboarded') || g.f('onb_box_given') || g.npcRoom('ludmila') !== 'hr') return false;
  g.dialog('ludmila', 'ludmila', 'onb_stop');
  return true;
};
const giveOnbBox = (g) => { if (g.f('onb_box_given')) return; g.set('onb_box_given'); g.give('onb_box'); g.toast('Získáno: Onboardingový balíček 🍱'); };

/** Quest s podprsenkou: hráč přijal Kájovu sázku, počítač má modrou smrt a skříňka asistentky ještě není vybraná – kytku jde objednat telefonem. */
const floristPhase = (g) => !!g.f('bra_accepted') && !g.f('pc_fixed') && !g.f('locker_robbed');

/** Den, kdy hráč zapálil karton ve ventilaci: dveře IT jsou otevřené a kouří se z nich. */
const itSmoking = (g) => !!g.f('it_smoke') && g.f('it_smoke_day') === g.day;

// ---------------------------------------------------------------------
//  PENÍZE (playtest 3, bod 001). Všechny částky jsou návrh k vybalancování.
// ---------------------------------------------------------------------
const START_MONEY = 300;
const PRICE = { lunch: 95, snack: 25, coffee: 20, pizza: 180, cigs: 140 };
const REWARD = { report: 500, reportColors: 300, reportOld: 200 };
/** Velký obchodní případ: provize, nebo srážka z výplaty podle slevy (Dušan to slíbil). */
const DEAL_MONEY = { 0: 300, 10: 300, 30: -300, 50: -600 };
const kc = (n) => n + ' Kč';
const canPay = (g, n) => g.money >= n;
/** Zaplatí, pokud na to hráč má (vrací true/false). */
const pay = (g, n) => { if (!canPay(g, n)) return false; g.addMoney(-n); return true; };
/** Jednorázová odměna za quest: key = za co (podruhé se nevyplatí). Vrací vyplacenou částku. */
const reward = (g, key, n) => { if (g.f('rw_' + key)) return 0; g.set('rw_' + key); g.addMoney(n); return n; };
/** Výsledek obchodu s Kalousem: provize (0 a 10 %), nebo srážka z výplaty (30 a 50 %). Jednou. */
const payDeal = (g) => {
  if (g.f('rw_deal')) return;
  g.set('rw_deal');
  const n = DEAL_MONEY[g.f('deal_discount')] || 0;
  if (!n) return;
  g.addMoney(n);
  g.toast(n > 0 ? '💰 Provize za obchod s Kalousem: ' + kc(n) : '💸 Dušan ti strhl z výplaty ' + kc(-n) + ' za slevu pro Kalouse.');
};
/** Report: barvy a loňská data podle stavu v okamžiku psaní (starší hry: podle aktuálních příznaků). */
const reportColors = (g) => (g.f('report_colors') != null ? !!g.f('report_colors') : !!g.f('insider'));
const reportOld = (g) => (g.f('report_old') != null ? !!g.f('report_old') : !!g.f('old_report'));
const payReport = (g) => {
  const c = reportColors(g), o = reportOld(g);
  const sum = reward(g, 'report', REWARD.report) + (c ? reward(g, 'report_colors', REWARD.reportColors) : 0) + (o ? reward(g, 'report_old', REWARD.reportOld) : 0);
  if (sum) g.toast('💰 Odměna za report: ' + kc(sum) + ' (základ ' + REWARD.report + (c ? ' + korporátní barvy ' + REWARD.reportColors : '') + (o ? ' + loňská data ' + REWARD.reportOld : '') + ')');
};
/** Kafe pro quest (Šváb, Božena) se dá vždycky natočit, i když hráč nemá na zaplacení. */
const questCoffee = (g) => !g.has('coffee') && ((g.f('it_ready') && !g.f('pc_fixed')) || (g.f('boz_coffee_req') && !g.f('boz_key_given')));

// ---------------------------------------------------------------------
//  KOUŘENÍ (002, 003): cigareta jen snižuje stres, po každé je hráč 30 min „Smraďoch“,
//  víc než 5 za den nebo 3 během hodiny = překouření (pomalá chůze, motání). Hodnoty jsou návrh.
// ---------------------------------------------------------------------
const CIG_PACK = 20, STINK_MIN = 30, OVERSMOKE_MIN = 90, CIG_DAY_MAX = 5, CIG_HOUR_MAX = 2;
const stinky = (g) => g.f('stink_day') === g.day && g.hour < g.f('stink_until');
const overSmoked = (g) => g.f('sick_smoke_day') === g.day && g.hour < g.f('sick_smoke_until');
/** Hráč vykouří cigaretu (vlastní nebo nabídnutou). min = kolik minut to trvá (0 = čas řeší scéna sama). */
const smoke = (g, min = 10) => {
  const h0 = g.hour;
  const n = g.f('cig_day') === g.day ? (g.f('cig_n') || 0) + 1 : 1;
  const times = (g.f('cig_times_day') === g.day ? g.f('cig_times') || [] : []).filter((t) => h0 - t < 1);
  times.push(h0);
  g.set('cig_day', g.day); g.set('cig_n', n); g.set('cig_times_day', g.day); g.set('cig_times', times);
  if (min) g.advance(min);
  g.mod('stress', -1); g.set('last_smoke', g.hour);
  g.set('stink_day', g.day); g.set('stink_until', g.hour + STINK_MIN / 60);
  if (!g.f('stink_told')) { g.set('stink_told'); g.toast('🦨 Smraďoch: půl hodiny z tebe táhne kouř. Někteří nekuřáci s tebou nebudou chtít mluvit.'); }
  if (n > CIG_DAY_MAX || times.length > CIG_HOUR_MAX) {
    const again = overSmoked(g);
    g.set('sick_smoke_day', g.day); g.set('sick_smoke_until', g.hour + OVERSMOKE_MIN / 60);
    g.toast(again ? '😵‍💫 Ještě jedna? Točí se ti hlava ještě víc.' : '😵‍💫 Překouřil ses. Točí se ti hlava a nohy tě neposlouchají. Chvíli to potrvá.');
  }
};
/** Vlastní cigareta z krabičky (z inventáře nebo u popelníku). */
const smokeOwn = (g) => {
  if (g.room !== 'kurarna') return g.say('Tady se nekouří. Na cígo se chodí za budovu do kuřárny.');
  if (!g.has('lighter')) return g.say('Cígo by bodlo. Jenže nemám čím zapálit.');
  if (!g.has('cigarettes')) return g.say('Cígo by bodlo. Jenže nemám co kouřit. Krabičky prodává Terka v kantýně.');
  const left = (g.f('cigs') || 1) - 1;
  g.set('cigs', left);
  if (left <= 0) { g.take('cigarettes'); g.toast('🚬 Krabička je prázdná.'); }
  smoke(g);
  g.say(overSmoked(g) ? 'Potah… a svět se zhoupne. Tohle už nebyl dobrý nápad.' : 'Dlouhý potah. Svět je na chvíli tichý. Pak si vzpomeneš na report.');
};

// ---------------------------------------------------------------------
//  BIOODPAD (004): zbytky z kantýny zdarma, trochu energie, za pár hodin nevolnost a nucený běh na WC.
//  Hodnoty jsou návrh k vybalancování.
// ---------------------------------------------------------------------
const BIO_ENERGY = 12, NAUSEA_DELAY = 2.5, NAUSEA_LOSS = 30;
const eatBio = (g) => {
  g.set('bio_day', g.day); g.advance(10); g.mod('energy', BIO_ENERGY);
  if (g.f('nausea_day') !== g.day || !g.f('nausea_at')) { g.set('nausea_day', g.day); g.set('nausea_at', g.hour + NAUSEA_DELAY); }
};
/** Nevolnost nepřeruší poradu, rage mód ani rozhovor (počká, až skončí). */
const nauseaSafe = (g) => (g.mode === 'play' || g.mode === 'desktop') && !g.rage
  && !(g.room === 'meeting' && meetingToday(g) && g.hour >= 8.9 && g.hour < 10);

// ---------------------------------------------------------------------
//  VYDĚRAČ (024, jen úvod): den po krádeži Ludmilina jídla lísteček na monitoru, v 11:00 pánské WC, kabinka č. 3.
//  Identita, požadavky a pokračování zatím nejsou dané.
// ---------------------------------------------------------------------
const BM = 'Hlas z vedlejší kabinky';
const BM_NOTE = '„Vím, že jsi ukradl jídlo Ludmile. Dojdi v jedenáct hodin na záchody pánský do kabinky tři.“';
const bmNoteVisible = (g) => !!g.f('bm_note_day') && g.day >= g.f('bm_note_day') && !g.f('bm_note_read');
/** Schůzka: od dne lístku každý den 11:00–11:30, dokud neproběhne (pravidla zmeškání jsou zatím otevřená). */
const bmMeetNow = (g) => !!g.f('bm_note_day') && g.day >= g.f('bm_note_day') && !g.f('bm_met') && g.hour >= 11 && g.hour < 11.5;
const readBmNote = (g) => {
  g.set('bm_note_read'); g.give('bm_note');
  g.toast('Získáno: Lísteček z monitoru 📝');
  g.say('Na monitoru je nalepený papírek. Tiskacím písmem: ' + BM_NOTE + ' …Paráda.');
};

/** Ztráty a nálezy: podprsenka, kterou hráč vydává za Vendulinu (Kája rozdíl nepozná). */
const fakeBra = (g) => g.f('bra_from') !== 'locker';
/** Božena dostala kafe: hrnek vrátí a půjčí klíč od úklidové komory. */
const bozenaCoffee = (g) => {
  if (!g.f('boz_coffee_req') || g.f('boz_key_given') || !g.has('coffee')) return false;
  g.take('coffee'); g.give('mug'); g.give('uklid_key'); g.set('boz_key_given');
  g.relAdd('bozena', 1);
  g.toast('Získáno: Klíč od úklidové komory 🗝️');
  return true;
};

/** Účetní, které v kuchyňce nebo v kuřárně drbou Frantu (skutečně tam stojí). */
/** Kuřačky z účtárny: v 10:00 a ve 14:00 na čtvrt hodiny do kuřárny. */
const accSmoke = (spot, desk) => [10, 14].flatMap((h) => [{ at: h, room: 'kurarna', ...spot }, { at: h + 0.25, room: 'ucetni', ...desk }]);
const accGossipWin = (id) => (g) => {
  if (g.f('accg_day') !== g.day) return null;
  const P = { kitchen: { ucetni1: [790, 470, 1], ucetni2: [900, 480, -1] }, kurarna: { ucetni1: [990, 500, 1], ucetni2: [1090, 530, -1] } }[g.f('accg_room')];
  if (!P) return null;
  const [x, y, face] = P[id];
  return { from: g.f('accg_from'), to: g.f('accg_until'), place: { room: g.f('accg_room'), x, y, face } };
};

/** Vendula: většinu hodiny sedí u počítače, mezitím zalévá kytku, dělá si kafe, upravuje se, rovná polštáře. */
const VEN_DESK = { room: 'boss_ante', x: 900, y: 506, sit: 'back' };
const VEN_ERRANDS = [
  { room: 'boss_ante', x: 1450, y: 640, face: 1, say: '*zalévá kytku* Tak, Fikusko. Aspoň ty tu rosteš podle plánu.' },
  { room: 'boss_ante', x: 1470, y: 440, face: 1, say: '*mačká tlačítko* Třetí kafe. Pan ředitel nesmí vědět, že čtvrté.' },
  { room: 'boss_ante', x: 1175, y: 430, face: 1, say: '*upraví si rtěnku v zrcátku na dvířkách skříně*' },
  { room: 'boss_ante', x: 720, y: 600, face: -1, say: '*srovná polštáře na pohovce* Kdo tu zase seděl? Návštěvy nemáme od roku 2016.' },
];
const vendulaDay = (g) => {
  const s = [];
  for (let h = 8; h < 17; h++) {
    if (h === 12) continue; // oběd v kantýně
    s.push({ at: h, ...VEN_DESK }, { at: h + 0.55, ...VEN_ERRANDS[h % VEN_ERRANDS.length] }, { at: h + 0.68, ...VEN_DESK });
  }
  s.push({ at: 12, room: 'hr_hall', x: 708, y: 578, sit: 'side', face: -1, eat: true });
  return s;
};
/** Květiny od „obdivovatele“: Vendula si pro ně na půl hodiny dojde na recepci. */
const flowersWin = (g) => (g.f('flowers_at') ? { from: g.f('flowers_at'), to: g.f('flowers_at') + 0.5, place: { room: 'recepce', x: 820, y: 580 } } : null);

/** Uklízečka Božena: běžný den (úklid, kuchyňka, recepce, chodba před IT, front office). */
const BOZ_DAY = workday({
  leave: 19,
  day: [
    { at: 7, room: 'uklid', x: 580, y: 530 },
    { at: 10, room: 'kitchen', x: 620, y: 600 },
    { at: 11.5, room: 'uklid', x: 580, y: 530 },
    { at: 13, room: 'recepce', x: 640, y: 580 },
    { at: 14.5, room: 'uklid', x: 580, y: 530 },
    { at: 15.5, room: 'kurarna', x: 700, y: 600, face: -1 }, // cigárko
    { at: 15.75, room: 'uklid', x: 580, y: 530 },
    { at: 16, room: 'it_hall', x: 700, y: 540 },
    { at: 18, room: 'office', x: 1700, y: 600 },
  ],
});
/** Během Kájovy „sázky“ je Božena celý den na chodbě před IT a vytírá. */
const BOZ_QUEST = workday({ leave: 19, day: [{ at: 7, room: 'it_hall', x: 700, y: 540 }] });

/** Šváb posílá hráče znovu restartovat: stres +3 (jen poprvé). */
const restartStress = (g) => { if (!g.f('restart_stress')) { g.set('restart_stress'); g.mod('stress', 3); } };

/** Navrátil opravuje starý počítač na personálním, dokud hráč shání Frantovy maily. */
const repairing = (g) => g.f('q_deal') === 1;
/** Papírek na dveřích dílny: Navrátil opravuje počítač na personálním a dílna je zamčená. */
const navratilAway = (g) => repairing(g) && !g.f('bulb_task');

/** Kde Navrátil stojí u ponku ve své dílně. */
const NAV_SPOT = { x: 1040, y: 545 };
/** Údržbář Navrátil: dílna ↔ kuřárna (každou celou hodinu vyrazí na cígo, v kuřárně je zhruba h:10–h:24), v poledne oběd v kantýně. */
const NAV_DAY = workday({
  leave: 18, // zamyká budovu
  day: (() => {
    const shop = { room: 'kumbal', x: NAV_SPOT.x, y: NAV_SPOT.y, face: 1 };
    const out = [{ at: 7, ...shop }];
    for (let h = 8; h <= 17; h++) {
      if (h === 12) { out.push({ at: 12, room: 'hr_hall', x: 812, y: 578, sit: 'side', face: 1, eat: true }, { at: 12.5, ...shop }); continue; }
      out.push({ at: h, room: 'kurarna', x: 640, y: 470 }, { at: h + 0.4, ...shop }); // cesta trvá ~10 min tam i zpět
    }
    return out;
  })(),
});

/** Běžný pracovní den Franty (bez sick day). */
const frantaDay = workday({
  leave: 17,
  day: [
    { at: 8, room: 'office', x: 920, y: 506, sit: 'back' },
    { at: 10, room: 'home' },
    { at: 11.5, room: 'office', x: 920, y: 506, sit: 'back' },
    { at: 14, room: 'home' },
    { at: 15.5, room: 'office', x: 920, y: 506, sit: 'back' },
  ],
  meet: { x: 900, y: 450 },
});

const GAME_DATA = {
  title: 'CORPORA',
  subtitle: 'Kancelářská adventura o přežití v korporátu',
  company: 'Corpora a.s.',
  start: { room: 'recepce', x: 260, y: 470 },
  floors: FLOORS,
  liftMusic: 'Z reproduktoru hraje panflétna verze „Eye of the Tiger“.',
  liftAllButtons: 'Výtah se urazil a pět vteřin nic nedělá. Pak to přejde. Jako šéfovi.',
  liftSameFloor: 'Tady už jsi. Výtah to ví. A trochu se ti směje.',
  dayStart: 7,       // od kdy se počítá čas (někteří kolegové chodí už v 7:00)
  firstDayStart: 8,  // první den nastupuje hráč v 8:00
  startHour: 8,      // hráč chodí do práce v 8:00 (bez ohledu na perk)
  workEnd: WORK_END, // v 16:30 končí pracovní doba: hlavním vchodem se dá odejít domů
  overtimeFrom: OVERTIME_FROM, // kdo do 16:45 neodejde, má přesčas (hodiny v HUD zčervenají)
  dayEnd: 20,        // ve 20:00 přesčas končí a den se ukončí sám
  exitDoor: 'main_door', // kudy NPC přicházejí a odcházejí
  skipWeekends: true,    // po pátku následuje pondělí
  /**
   * Kam hráče pustí výtah. Vrací true, nebo důvod, proč ne.
   * Bez ohlášení na recepci nikam; bez karty jen na personální; vedení až na pozvání.
   */
  floorAccess(g, room) {
    if (room === 'recepce') return true;
    if (!g.f('met_dana')) return 'Tlačítka jsou mrtvá. Od recepce se ozve: „Haló! Nejdřív se ohlásit!“';
    if (!g.has('badge')) return room === 'hr_hall' ? true : 'Bez zaměstnanecké karty je výtah odblokovaný jen do 1. patra, na personální.';
    if (room === 'marketing') return 'Čtečka pípne červeně: „MARKETING – JEN PRO KREATIVNÍ TÝM“. Tvoje karta je na to moc korporátní.';
    if (room === 'ucetni' && !g.f('floor_ucetni')) return 'Čtečka pípne červeně: „ÚČTÁRNA – PŘÍSTUP JEN PRO OPRÁVNĚNÉ“. Kdo tě sem pustí, to musíš zjistit.';
    if (room === 'boss_ante' && !g.f('ceo_access')) return 'Čtečka pípne červeně: „VEDENÍ – VSTUP POUZE NA POZVÁNÍ“. Tvoje karta sem neplatí.';
    return true;
  },

  /**
   * TESTOVÁNÍ: skoky do připravených bodů hry (klávesa F4 nebo tlačítko v konzoli F2). apply(s) dostane čerstvý stav
   * (newState) a nastaví ho tak, jako by hráč hrál normálně až sem; engine pak zavolá onNewDay jako při novém ránu.
   */
  jumps: {
    // čtvrtek ráno po telefonátu s Kalousem: Dušan si hráče zavolá a pošle ho do skladu (začátek hlavního questu 4)
    q4: {
      name: 'Před hlavním questem 4',
      apply(s) {
        s.day = 4; s.minutes = 60; // čtvrtek 8:00, recepce
        s.inv = ['badge'];
        s.stats = { ...s.stats, stress: 2 };
        Object.assign(s.flags, {
          money: START_MONEY + REWARD.report + REWARD.reportColors - PRICE.coffee,
          // den 1: recepce, HR, Dušan, zaškolení (Franta prozradil heslo po lichotce)
          met_dana: true, onboarded: true, onb_box_given: true, desk_seen: true, fr_refused: true, gossip_franta: true,
          know_pass: true, franta_told: true, login_player: true, onb_watched: true, q_onb: 2, onb_day: 1, onb_start: 9, ceo_access: true, mug_found: true,
          // den 2: report (fotka šéfa IT na skener, ticket a kafe, korporátní barvy od Báry, odevzdáno včas)
          q_report: 2, report_due: 2, pc_fixed: true, pc_broken_seen: true, helpdesk_done: true, scanner_tried: true, photo_taken: true,
          it_door_open: true, it_door_by: 'photo', it_hall_seen: true, it_laughed: true, it_restart_order: true, it_restart_done: true, it_ready: true,
          insider: true, report_written: true, report_colors: true, report_old: false, print_sent: true, printer_fixed: true, report_taken: true,
          report_done_day: 2, rw_report: true, rw_report_colors: true,
          // den 3: velký obchodní případ (cigareta s Navrátilem, šuplík, aktualizace, zářivka, účtárna s treskou, sleva 10 %)
          q_deal: 3, franta_sick_day: 3, deal_checked: true, rep_smoke_asked: true, rep_scene: 2, rep_result: 1, tools_ok: true,
          screwdriver_taken: true, drawer_seen: true, drawer_open: true, login_franta: true, inquiry_found: true, upd_franta: 1, upd_said: true,
          it_incident: true, bulb_task: true, bulb_shelf_checked: true, know_rep_pass: true, bulb_ordered: true, invoice_printed: true, invoice_taken: true,
          floor_ucetni: true, ucetni_seen: true, inv_queue: true, boban_food_req: true, treska_taken: true, invoice_paid: true, package_taken: true,
          bulb_fixed: true, att_read: true, deal_discount: 10, deal_call_day: 3,
        });
        for (const id of ['dana', 'ludmila', 'dusan', 'franta', 'jitka', 'radim', 'sarka', 'zdenek', 'kreativka', 'ajtak', 'kaja', 'mirek', 'sam', 'vitek',
          'vendula', 'boss', 'navratil', 'terka', 'boban', 'ucetni1', 'ucetni2', 'ucetni3']) s.met[id] = true;
        Object.assign(s.rel, { franta: 4, kreativka: 4, ajtak: 4, navratil: 4, boss: 4 });
      },
    },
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
    { id: 'energy', name: 'Energie', icon: '⚡', color: '#f2c14e', warnBelow: 20 }, // pulzuje na 2 dílcích z 10 a níž
    { id: 'stress', name: 'Vztek', icon: '😬', color: '#e74c3c', max: 10, segments: true, warnAt: 8 },
  ],
  // plná energie vystačí na dva pracovní dny, vztek (interně 'stress') začíná na nule a roste jen událostmi
  startStats: { energy: 100, stress: 0 },
  /** Běh dvojklikem: 1,8× rychleji, stojí 0,3 energie za sekundu běhu, jen při energii aspoň 25. */
  run: { mult: 1.8, cost: 0.3, minEnergy: 25, tiredText: 'Na běhání nemám sílu. Půjdu pěkně krokem.' },

  /** Starší uložené hry: zrušená chodba ke kuchyňce, hrnek z balíčku, karma, sloučený Novák/Navrátil, přestavěné místnosti, lineární quest 3. */
  migrate(s) {
    if (s.flags) delete s.flags.karma;
    if (s.room === 'corridor') { s.room = 'office'; s.player = { x: 2060, y: 380, facing: -1 }; }
    s.inv = (s.inv || []).map((id) => (id === 'mug_vitej' ? 'lanyard' : id));
    if (s.npcs) for (const id of Object.keys(s.npcs)) if (s.npcs[id].room === 'corridor') delete s.npcs[id];
    // údržbář Novák a opravář Navrátil jsou teď jedna postava (Navrátil)
    if (s.npcs && s.npcs.udrzbar) { delete s.npcs.udrzbar; delete s.npcs.navratil; }
    if (s.rel && s.rel.udrzbar != null) { s.rel.navratil = Math.max(s.rel.navratil ?? 3, s.rel.udrzbar); delete s.rel.udrzbar; }
    // hra uložená uprostřed cigarety: povídání začne znovu (pozvat jde i po skončení okna)
    if (s.flags && s.flags.rep_scene === 'talk' && !s.flags.tools_ok) s.flags.rep_scene = 1;
    // quest 3 je lineární: konec staré cigarety = trvalé svolení k nářadí (kradení šroubováku už není)
    if (s.flags && !s.flags.deal_v2) {
      const f = s.flags; f.deal_v2 = true;
      if (f.rep_friend || f.rep_bailed || f.rep_scene === 2) { f.tools_ok = true; f.rep_scene = 2; }
      // rozpracovaná cesta přes IT zůstává (zářivka, faktura…), jen je napřed potřeba najít poptávku ve Frantově počítači;
      // ajťáci jsou do té doby na teambuildingu → postaví se znovu podle rozvrhu
      if (f.q_deal === 1 && !f.inquiry_found && s.npcs) ['ajtak', 'kaja', 'mirek', 'sam', 'vitek'].forEach((id) => delete s.npcs[id]);
    }
    // peníze: nová hra začíná s START_MONEY; starší hry dostanou totéž a zpětně odměnu za odevzdaný report
    if (s.flags && s.flags.money == null) {
      const f = s.flags; let m = START_MONEY;
      if (f.q_report === 2) {
        m += REWARD.report; f.rw_report = true;
        if (f.insider) { m += REWARD.reportColors; f.rw_report_colors = true; }
        if (f.old_report) { m += REWARD.reportOld; f.rw_report_old = true; }
      }
      f.money = m;
    }
    // playtest 3: dřív stačilo Kájovu sázku jen vyslechnout; krabici ztrát a nálezů viděl každý, kdo byl v úklidové komoře
    if (s.flags && !s.flags.pt3) {
      const f = s.flags; f.pt3 = true;
      if (f.bra_offer) f.bra_accepted = true;
      if (f.uklid_open) f.lost_seen = true;
    }
    // ajťák Ondra je teď vedoucí IT Radek Šváb (id 'ajtak'); páteční postava 'radek' zanikla
    if (s.flags && !s.flags.radek_v1) {
      s.flags.radek_v1 = true;
      for (const k of ['npcs', 'rel', 'met', 'relAcc']) if (s[k]) delete s[k].radek;
    }
    if (s.flags && !s.flags.it_hall_v1) {
      const f = s.flags; f.it_hall_v1 = true;
      if (f.scanner_tried || f.photo_taken || f.it_door_open || f.it_laughed || f.cardboard_in || f.uklid_open || f.lost_seen || s.room === 'it_hall') f.it_hall_seen = true;
    }
    // přestavěná IT kancelář, účtárna a dílna: lidi z nich jednou postaví znovu podle rozvrhu
    if (s.flags && !s.flags.layout_v2) {
      s.flags.layout_v2 = true;
      if (s.npcs) for (const id of Object.keys(s.npcs)) if (['it_office', 'ucetni', 'kumbal'].includes(s.npcs[id].room)) delete s.npcs[id];
    }
  },

  // ---------------------------------------------------------------
  //  VZTAHY MEZI NPC (na pozadí, v UI nejsou vidět)
  //  Změna vztahu s opinion leaderem se přenese na celou jeho skupinu
  //  (× leaderWeight) a opačně na soupeřící skupinu (× rivalWeight).
  //  links: [kdo, koho ovlivňuje, váha] – např. co ví ředitel, ví asistentka.
  // ---------------------------------------------------------------
  relations: {
    leaderWeight: 1, rivalWeight: -0.5,
    groups: {
      matadori: { name: 'Matadoři', leader: 'zdenek', members: ['jitka', 'radim', 'richard'], rival: 'juniori' },
      juniori: { name: 'Junioři', leader: 'franta', members: ['sarka', 'kreativka'], rival: 'matadori' },
      it: { name: 'IT', leader: 'ajtak', members: ['kaja', 'mirek', 'sam', 'vitek'] },
      ucetni: { name: 'Účtárna', leader: 'ucetni2', members: ['ucetni1', 'ucetni3', 'boban'] },
      vedeni: { name: 'Vyšší management', leader: 'boss', members: ['ajtak', 'sykorova', 'holub', 'cmo', 'cto', 'vlasta'] },
    },
    links: [
      ['boss', 'vendula', 0.5], ['vendula', 'boss', 0.5],
      ['dusan', 'franta', 0.5],
      ['ludmila', 'dana', 0.5], ['dana', 'ludmila', 0.5],
      ['ludmila', 'happy', 0.5],
      ['navratil', 'bozena', 0.5], ['bozena', 'navratil', 0.5],
    ],
    // výslovní nepřátelé (kromě soupeřících part) – kdo se zaradoval, když hráč postavu na poradě obvinil
    enemies: { ludmila: ['kreativka', 'navratil'], sam: ['navratil'] },
  },
  /** Co řekne postava s vztahem 1, když s hráčem nemá nic důležitého (NPC může mít vlastní refuse). */
  refuseLines: ['S tebou nemluvím.', '*otočí se zády*', 'Nemám čas. Pro tebe nikdy.', 'Jdi pryč.', '*dělá, že tě nevidí*'],
  // onRefuse(g, id) – volitelně: co se stane, když NPC hráče odmítne
  /** Háček pro side questy z výrazně dobrého nebo špatného vztahu. */
  onRelChange(g, id, before, after, echo) {
    // opinion leader front office si tě při přátelském vztahu přetahuje do své party
    if (!echo && after >= 4 && !g.f('faction') && !g.f('faction_offer')) {
      const gid = ['matadori', 'juniori'].find((k) => GAME_DATA.relations.groups[k].leader === id);
      if (gid) g.set('faction_offer', gid);
    }
  },
  /** Začátek rage módu: hráč se dozví, co může dělat. */
  onRageStart(g) { g.toast(`😡 RAGE MÓD! Máš ${GAME_DATA.rage.seconds} sekund na to, abys někoho seřval. Klikni na kohokoliv. Jinak vybuchneš.`); },
  /** Shrnutí po infarktu z rage módu (obrazovka místo konce dne). */
  rageEnd(g, id, broken) {
    const n = id && GAME_DATA.npcs[id];
    return {
      title: 'Infarkt',
      text: n
        ? `Seřval jsi postavu ${n.name}. Uprostřed poslední věty tě skolil infarkt. Probudil ses v nemocnici s hadičkou v nose a s pocitem, že to stálo za to. Ráno jsi zase v práci – Corpora nemocenskou „nepreferuje“.`
        : 'Nestihl jsi nikoho seřvat. Vztek se obrátil dovnitř a skolil tě infarkt. Ráno jsi zase v práci – Corpora nemocenskou „nepreferuje“.',
      stats: [
        n ? `Seřvaná osoba: ${n.name} (vztah: nepřátelsky)` : 'Seřvaná osoba: nikdo (vztek šel rovnou do srdce)',
        `Rozmlácené věci: ${broken} (přes noc je údržba vyměnila, nikdo nic neviděl)`,
        'Vztek: 0 (prášky na uklidnění)',
        `Infarkty celkem: ${g.f('infarcts')}`,
      ],
    };
  },

  // ---------------------------------------------------------------
  //  PERKY – hra je zatím nepřiděluje (vstupní dotazník už žádné perky nedává).
  //  Kuřák/nekuřák zůstávají jen jako data. Perky se stejnou `group` se navzájem vylučují.
  // ---------------------------------------------------------------
  perks: {
    nekurak: { name: 'Nekuřák', icon: '🚭', group: 'smoke', desc: 'Nekouříš. Aspoň to tvrdíš.' },
    kurak: { name: 'Kuřák', icon: '🚬', group: 'smoke', desc: 'Kouříš. Ludmila to ví.' },
  },

  // ---------------------------------------------------------------
  //  PŘEDMĚTY v inventáři
  // ---------------------------------------------------------------
  items: {
    badge: { name: 'Zaměstnanecká karta', icon: '🪪', desc: 'Fotka vypadá jako z policejní kartotéky.' },
    mug: { name: 'Prázdný hrnek', icon: '🍵', desc: 'Nápis „Nejlepší zaměstnanec“. Ironie.' },
    // onboardingový balíček od Ludmily – kliknutím v inventáři se rozbalí (onClick)
    onb_box: { name: 'Onboardingový balíček', icon: '🍱', desc: 'Krabička jako na svačinu. Na víčku nálepka „VÍTEJ V RODINĚ“. Klikni a otevři ho.',
      onClick: (g) => {
        if (!g.has('onb_box')) return;
        g.take('onb_box');
        ['lanyard', 'lexaurin', 'pen'].forEach((id) => { if (!g.has(id)) g.give(id); });
        g.toast('V balíčku: šňůrka na krk, Lexaurin „Vydrž to“ a propiska');
        g.say('Šňůrka na krk, prášky a propiska. Firma přesně ví, co mě tu čeká.');
      } },
    lanyard: { name: 'Šňůrka na krk', icon: '🎗️', desc: 'Firemní šňůrka s logem Corpora, na kterou se věší karta. Korporátní smyčka kolem krku. Konečně i doslova.' },
    lexaurin: { name: 'Lexaurin „Vydrž to“', icon: '💊', desc: 'Firemní Lexaurin s etiketou „Vydrž to“. Klikni a spolkni – sníží vztek.',
      onClick: (g) => {
        if (g.stat('stress') <= 0) return g.say('Zatím to vydržím i bez něj. Zatím.');
        g.take('lexaurin'); g.mod('stress', -3);
        g.say('Spolknuto na sucho. Svět je najednou o něco víc… v pořádku.');
      } },
    pen: { name: 'Propiska', icon: '🖊️', desc: 'Propiska s logem Corpora. Píše jen první den. Jako všechno tady.' },
    coffee: { name: 'Hrnek kafe', icon: '☕', desc: 'Horké, černé, firemní. Chutná jako porada.' },
    water: { name: 'Kelímek vody', icon: '🥛', desc: 'Voda z barelu. Údajně z pramene.' },
    chocolate: { name: 'Čokoláda z HR', icon: '🍫', desc: 'Z šuplíku paní Zahořklé. Hořká. Jako ona.' },
    report: { name: 'Čtvrtletní report', icon: '📄', desc: '27 stran grafů, které rostou. Hlavně ty grafy.' },
    ticket: { name: 'Ticket č. 4711', icon: '🎫', desc: 'Číslo požadavku z helpdesku. Pořadí ve frontě: 312. Odhad vyřešení: příští kvartál.' },
    photo: { name: 'Fotka šéfa IT', icon: '🖼️', desc: 'Radek Šváb, zaměstnanec měsíce od března 2019. Neusmívá se. Nikdy.' },
    cardboard: { name: 'Karton', icon: '📦', desc: 'Velký karton od tiskárny, která se nikdy nevybalila.' },
    lighter: { name: 'Zapalovač', icon: '🔥', desc: 'Levný škrtací zapalovač s logem pumpy u dálnice. Od pana Kouřila. Má jich v kapse krabičku.',
      svg: '<svg class="inv-svg" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><rect x="11" y="15" width="17" height="22" rx="3" fill="#e63946"/><rect x="11" y="15" width="17" height="22" rx="3" fill="url(#lg)" opacity=".35"/><defs><linearGradient id="lg" x1="0" x2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect x="10" y="10" width="19" height="6" rx="1.5" fill="#b8c0c8"/><rect x="12" y="11" width="2" height="4" fill="#7d868f"/><rect x="16" y="11" width="2" height="4" fill="#7d868f"/><rect x="20" y="11" width="2" height="4" fill="#7d868f"/><circle cx="24" cy="9" r="3.6" fill="#7d868f"/><circle cx="24" cy="9" r="2.2" fill="#c9d0d7"/><path d="M15 9 q-1 -5 2 -8 q0 4 3 6 q0 2 -1 2 z" fill="#ffb703"/><path d="M16.3 8.6 q0 -3 1.4 -4.6 q.2 2.6 1.6 3.6 z" fill="#fff1a8"/><rect x="14" y="22" width="11" height="9" rx="1.5" fill="#fff" opacity=".85"/><text x="19.5" y="28.2" font-size="3.3" text-anchor="middle" font-family="Arial" font-weight="700" fill="#e63946">PUMPA</text></svg>' },
    pizza: { name: 'Pizza Bit & Byte', icon: '🍕', desc: 'Krabice z pizzerie Bit & Byte. Klikni a sněz ji – energie se doplní na maximum.',
      onClick: (g) => {
        if (!g.has('pizza')) return;
        g.take('pizza'); g.advance(10); g.setStat('energy', g.statMax('energy'));
        g.toast('🍕 Energie na maximu.');
        g.say('Gumová, vlažná, dokonalá. Konečně něco, co v téhle firmě funguje přesně podle popisu.');
      } },
    uklid_key: { name: 'Klíč od úklidové komory', icon: '🗝️', desc: 'Velký klíč na drátěném kroužku s visačkou „ÚKLID – B.“. Půjčený od paní Boženy. Vybrat a použít na dveře úklidové komory.' },
    screwdriver: { name: 'Šroubovák', icon: '🪛', desc: 'Šroubovák z Navrátilovy bedny. Páčidlo to není, ale na šuplík to stačí.' },
    arnold: { name: 'Plakát Adolfa Schwarznegra', icon: '🖼️', desc: 'Z Frantova šuplíku. Adolf Schwarznegr ve fitness póze, něco je na něm zakroužkované.', detail: 'arnold' }, // id zůstává kvůli uloženým hrám
    invoice: { name: 'Faktura za zářivku', icon: '🧾', desc: 'ElektroPajzl s.r.o. – 1× zářivka 120 cm (pěstební spektrum). K proplacení v účtárně.' },
    food: { name: 'Krabička s řízkem', icon: '🍱', desc: 'Z lednice v kuchyňce. Na víčku fixou: „L. ZAHOŘKLÁ – NESAHAT. Řízky mám spočítané.“ Pro dobrou věc. Snad.' },
    treska: { name: 'Včerejší treska', icon: '🐟', desc: 'Zbytek tresky ze včerejška v alobalu, od Terky z kantýny. Voní… výrazně. Pro Bobana.' },
    pytel_cukr: { name: 'Pytel „cukru“', icon: '🎒', desc: 'Pytel bílého prášku od pana Kouřila. Na pytli fixou „CUKR“. Stál tisícovku. Na cukr dost drahý.',
      svg: '<svg class="inv-svg" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><path d="M12 12 Q9 22 10 32 Q20 37 30 32 Q31 22 28 12 Z" fill="#f4f1ea" stroke="#b9b3a6"/><path d="M13 12 L16 6 L24 6 L27 12 Z" fill="#e8e3d8" stroke="#b9b3a6"/><rect x="15" y="9" width="10" height="3" fill="#8a6a4a"/><text x="20" y="25" font-size="6.5" font-weight="800" text-anchor="middle" fill="#2c3e50" font-family="sans-serif">CUKR</text></svg>' },
    pytel_sypani: { name: 'Pytel sypání', icon: '🎒', desc: 'Pytel od Ramba. Směs steroidů, kreatinu, prášku do pečiva a něčeho, co v popisu zboží nebylo. Na pytli čínské znaky a svalnatá kráva.',
      svg: '<svg class="inv-svg" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><path d="M12 12 Q9 22 10 32 Q20 37 30 32 Q31 22 28 12 Z" fill="#c0392b" stroke="#7b241c"/><path d="M13 12 L16 6 L24 6 L27 12 Z" fill="#a93226" stroke="#7b241c"/><rect x="15" y="9" width="10" height="3" fill="#f1c40f"/><text x="20" y="22" font-size="7" font-weight="800" text-anchor="middle" fill="#f1c40f">肌肉</text><circle cx="20" cy="28" r="3.5" fill="#fff"/><circle cx="18.5" cy="27.5" r="1" fill="#222"/></svg>' },
    dojicka: { name: 'Dojicí zařízení', icon: '🧴', desc: 'Vakuová pumpa s hadičkou a přísavkou ze stolu Vlasty. K čemu ji Vlasta používá, radši nevědět. Prý je „univerzální“.',
      svg: '<svg class="inv-svg" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><rect x="8" y="12" width="12" height="20" rx="4" fill="rgba(200,228,242,.85)" stroke="#7fa6b8"/><rect x="10" y="7" width="8" height="6" rx="2" fill="#2b2b2b"/><path d="M20 22 C26 22 26 30 31 30" fill="none" stroke="#2b2b2b" stroke-width="2"/><ellipse cx="32" cy="30" rx="4" ry="5" fill="#e84393"/><ellipse cx="14" cy="36" rx="7" ry="2" fill="rgba(0,0,0,.25)"/></svg>' },
    manual_cn: { name: 'Čínský manuál ke kravě', icon: '📑', desc: 'Vytištěný manuál Blostl Dynamics k robotickým kravám. Dvanáct listů, sepnutých kancelářskou sponkou, ještě teplých z tiskárny. Celý čínsky. Rozumíš jen obrázku krávy. Vzhůru nohama.',
      svg: '<svg class="inv-svg" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><rect x="9" y="8" width="21" height="27" rx="1" fill="#d6d6cf" stroke="#9a9a92" stroke-width=".6" transform="rotate(-11 20 21)"/><rect x="9" y="8" width="21" height="27" rx="1" fill="#e9e9e3" stroke="#a5a59d" stroke-width=".6" transform="rotate(7 20 21)"/><rect x="10" y="7" width="21" height="27" rx="1" fill="#fff" stroke="#a5a59d" stroke-width=".7"/><rect x="13" y="10" width="9" height="3" fill="#c0392b"/><path d="M13 16h15M13 19h12M13 22h15M13 25h10M13 28h14" stroke="#4a4a4a" stroke-width="1.2"/><path d="M14 4.5v8.5a2 2 0 0 0 4 0V6.5" fill="none" stroke="#7f8890" stroke-width="1.4" stroke-linecap="round"/></svg>' },
    barel: { name: 'Prázdný barel', icon: '🛢️', desc: 'Prázdný barel na vodu (19 l) od pana Česílka. Napustit ho jde z nádrže na střeše.' },
    barel_plny: { name: 'Barel se šedou vodou', icon: '💧', desc: 'Barel plný šedé vody z nádrže na střeše. Těžký. Trochu voní holubem. Pro Richarda.' },
    osvedceni: { name: 'Osvědčení o školení', icon: '📜', desc: 'Osvědčení o absolvování školení speciálního horolezeckého vybavení. Razítko, podpis, Zahořklá.' },
    neco: { name: 'Něco', icon: '🥡', desc: 'Něco z bioodpadu za budovou, zabalené v ubrousku. Je to měkké a trochu teplé. Pro Bobana. Snad.' },
    package: { name: 'Balíček se zářivkou', icon: '🎁', desc: 'Zářivka 120 cm. Na dodejce třikrát „URGENTNÍ“. Pro IT.' },
    // krabička z kantýny: počet kusů je ve flagu cigs; klik = zapálit si (jen v kuřárně)
    cigarettes: { name: (g) => `Krabička cigaret (${g.f('cigs') || 0} ks)`, icon: '🚬', desc: 'Z kantýny. Varování na obalu je delší než tvoje pracovní smlouva. Klikni a zapal si – ale jen v kuřárně za budovou.',
      onClick: smokeOwn },
    bm_note: { name: 'Lísteček z monitoru', icon: '📝', desc: 'Tiskacím písmem: ' + BM_NOTE },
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
    // ===================== 6. PATRO =====================
    // Marketing: dog friendly open space generace Z. Psi pobíhají (Pixel a Pepa jen s páníčkem), všude chaos a hovínka.
    // Zatím nepřístupné: floorAccess hráče do 6. patra nepustí (zpřístupní se později).
    marketing: {
      name: 'Marketing · 6. patro',
      width: 2240,
      ambience: ['hvac', 'keyboards', 'barks'],
      wall: { color: '#f4efe9', trim: '#d9cfc4' },
      floor: { type: 'wood', color: '#c9a77c', color2: '#bd9a6e' },
      objects: [
        lift('marketing', 150),
        { type: 'neon', x: 430, y: 215, text: 'GOOD VIBES ONLY', color: '#ff4fd8', flicker: true, name: 'Neonový nápis',
          look: '„GOOD VIBES ONLY“. Neon stál víc než roční rozpočet na mýdlo na záchodech. Bad vibes se sem nesmí. Psí hovínka ano.' },
        { type: 'window', x: 760, y: 235, name: 'Okno', look: 'Výhled ze šestého patra. Golden hour je tu podle marketingu „insane“. Podle IT je to jen slunce.' },
        { type: 'whiteboard', x: 1250, y: 235, lines: ['Q3 KAMPAŇ: #CorporaCore', 'cíl: virál', 'rozpočet: 0 Kč', 'deadline: včera', 'kdo: 🐶🐶🐶'], name: 'Tabule',
          look: 'Plán kampaně. Cíl: virál. Rozpočet: nula. Deadline: včera. Ve sloupci „Kdo“ jsou nakreslení tři psi.' },
        { type: 'window', x: 1560, y: 235 },
        { type: 'poster', x: 1800, y: 225, lines: ['BRAND', 'je pocit.', 'KPI taky.'], color: '#6c5ce7', accent: '#ffeaa7', name: 'Plakát',
          look: '„Brand je pocit. KPI taky.“ Pod tím psí tlapka. Nikdo neví, jestli jako podpis, nebo jako nehoda.' },
        { type: 'sign', x: 2060, y: 165, w: 250, text: 'DOG FRIENDLY ZONE', color: '#16a085', name: 'Cedule', look: 'Dog friendly zóna. Platí v celém patře. Psi to berou doslova.' },
        // stůl Stely
        { type: 'chair', x: 600, y: 520, color: '#6c5ce7', block: false },
        { type: 'desk', x: 600, y: 480, color: '#f5f0e8', screen: 'design', monitors: 2, lamp: true, mug: '#81ecec', name: 'Stůl marketingu',
          look: 'Na monitorech čtyřicet sedm verzí loga. Všechny stejné. Soubor se jmenuje „logo_final_FINAL_v47_tohle_uz_fakt.png“.' },
        // natáčecí koutek (Nela)
        { type: 'ringlight', x: 1160, y: 560, name: 'Ring light', look: 'Ring light s mobilem uprostřed. Svítí na obsah, který zatím nikdo nenatočil. Ale svítí krásně.' },
        // chill zóna (Matyáš)
        { type: 'beanbag', x: 1500, y: 612, color: '#e17055', name: 'Sedací vak', look: 'Sedací vak. Ergonomie podle generace Z: když se z toho dá vstát, je to málo chill.' },
        { type: 'beanbag', x: 1650, y: 646, color: '#00cec9' },
        // psí hovínka (jen jedno je „k prozkoumání“, ostatní dotváří atmosféru)
        { id: 'mkt_poop', type: 'poop', x: 840, y: 650, name: 'Psí hovínko', verb: 'Prozkoumat', look: 'Korporátní shit.' },
        { type: 'poop', x: 1380, y: 700, flies: 1 },
        { type: 'poop', x: 1830, y: 596, stink: false },
        { type: 'dogbed', x: 2080, y: 560, color: '#a29bfe', bowl: true, name: 'Pelíšek', look: 'Firemní pelíšek s miskou. Na misce je logo Corpory. Pes má lepší merch než zaměstnanci.' },
        // psi
        { id: 'dog_pixel', type: 'dog', noRage: true, x: 1000, y: 620, route: { x1: 320, x2: 1900, y1: 540, y2: 690 }, speed: 0.32, coat: '#d98e3a', legs: 8, ears: 'up', collar: '#e84393',
          hidden: (g) => g.npcRoom('matyas') !== 'marketing', name: 'Corgi Pixel',
          look: cycleLook('dog_pixel', [
            'Corgi Pixel. Krátké nohy, dlouhé ambice. Běhá po kanceláři, jako by měl KPI na kroky.',
            'Pixel má vlastní Instagram. Má víc followerů než celá firma.',
            'Pixel ti očichá boty a odběhne. Neprošel jsi vibe checkem.',
          ]) },
        { id: 'dog_pepa', type: 'dog', noRage: true, x: 1600, y: 650, route: { x1: 1250, x2: 1950, y1: 600, y2: 700 }, speed: 0.16, phase: 2, coat: '#3d3d3d', belly: '#d9d9d9', muzzle: '#2a2a2a', legs: 11, ears: 'up', size: 0.9, collar: '#f2c14e',
          hidden: (g) => g.npcRoom('stela') !== 'marketing', name: 'Buldoček Pepa',
          look: cycleLook('dog_pepa', [
            'Francouzský buldoček Pepa. Funí jako kopírka na konci kvartálu.',
            'Pepa se na tebe podívá, jako bys byl pondělí.',
            'Pepa má podle Stely „mental health day“. Proto běhá jen pomalu a jen tam, kde zrovna stojíš.',
          ]) },
        { id: 'dog_kpi', type: 'dog', noRage: true, x: 1960, y: 600, still: true, sit: true, face: -1, coat: '#e0b25a', belly: '#f3d9a0', legs: 20, ears: 'flop', size: 1.2, collar: '#2e86de',
          name: 'Retrívr KPI',
          look: cycleLook('dog_kpi', [
            'Zlatý retrívr KPI. Firemní pes. Sedí a upřeně tě sleduje. Vypadá, že něco chce.',
            'KPI pořád sedí a kouká na tebe. Něco chce. Co, to zatím nevíš.',
            'KPI tiše zakňučí. Kouká na tebe, jako by ses to měl domyslet sám.',
          ]) },
        { type: 'plant', x: 2170, y: 680, big: true, name: 'Monstera', look: 'Monstera. Jediná zelená věc v patře, kterou ještě nikdo neočůral. Zatím.' },
        { type: 'plant', x: 330, y: 660 },
      ],
    },

    // ===================== PŘÍZEMÍ =====================
    recepce: {
      name: 'Recepce · přízemí',
      width: 1600,
      ambience: ['lobby', 'hvac'],
      wall: { color: '#e4e0ea', trim: '#c4bccf' },
      floor: { type: 'wood', color: '#a47b55', color2: '#93694a' },
      objects: [
        { id: 'main_door', type: 'revolving', x: 170, y: 300, name: 'Hlavní vchod', sign: 'VEN Z BUDOVY', color: '#5d7b8c', glass: true, verb: 'Použít', dialog: 'exit' },
        { type: 'poster', x: 400, y: 225, lines: ['VIZE 2030', 'Být lídrem', 'v něčem'], color: '#4a235a', name: 'Plakát „Vize 2030“',
          look: 'Vize 2030: „Být lídrem v něčem.“ V čem, to má určit pracovní skupina, která se schází od roku 2019. Zatím schválila font.' },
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
        // TESTOVÁNÍ: zadní dveře (a tím kuřárna) jsou otevřené hned od začátku. Před vydáním vrátit zámek:
        //   locked: (g) => (!g.f('met_dana') ? 'Recepční na mě volá: „Haló! Kam jdete? Nejdřív se ohlásit!“' : false),
        { id: 'door_kurarna', type: 'door', x: 1420, y: 300, name: 'Zadní dveře (kuřárna)', sign: 'ZA BUDOVU', to: 'kurarna', verb: 'Jít', color: '#7f8790' },
        { type: 'plant', x: 540, y: 365, name: 'Kytka', look: 'Kytka s cedulkou „Zalévá jen Dana“.' },
        { type: 'reception', x: 1010, y: 485, logo: 'CORPORA a.s.', name: 'Recepce', pc: 'dana', look: 'Recepce. Zvoneček je přilepený, aby nikdo nezvonil.' },
        // zářivka po proplacení faktury: balíček se okamžitě objeví na pultu
        { id: 'package_box', type: 'parcel', x: 960, y: 487, elev: 104, h: 150, block: false, hidden: (g) => !g.f('invoice_paid') || g.f('package_taken'), name: 'Balíček se zářivkou', verb: 'Vzít',
          onUse: (g) => {
            if (!g.f('invoice_paid') || g.f('package_taken')) return;
            g.set('package_taken'); g.give('package'); g.toast('Získáno: Balíček se zářivkou 🎁');
            g.say('Fíha, to je rychlost.');
          } },
        // objednaná pizza čeká na pultu (jen v den objednávky; přes noc zmizí)
        { id: 'pizza_box', type: 'pizzabox', n: 1, x: 1062, y: 487, elev: 104, h: 150, block: false, hidden: (g) => !pizzaReady(g), name: 'Tvoje pizza', verb: 'Vzít',
          onUse: (g) => {
            if (!pizzaReady(g)) return;
            g.set('pizza_wait', false); g.give('pizza'); g.toast('Získáno: Pizza 🍕');
            if (g.npcRoom('dana') === 'recepce') g.say('Pizza pro vás. Kurýr říkal, že spropitné je dobrovolně povinné. Řekla jsem mu, že u nás je povinné jenom to dobrovolné.', 'dana');
            else g.say('Krabice je ještě teplá. Na víčku fixou: „FRONT OFFICE – NOVÁČEK“.');
          } },
        { type: 'bench', x: 400, y: 620, name: 'Lavička', look: 'Lavička pro návštěvy. Naposledy tu někdo seděl v roce 2019.' },
        { type: 'plant', x: 1550, y: 660, big: true },
      ],
    },

    kurarna: {
      name: 'Za budovou · kuřárna',
      width: 1600,
      ambience: ['outdoor'],
      outdoor: true,
      wall: { color: '#9c5a3c', trim: '#6d6d6d', bricks: true },
      floor: { type: 'tiles', color: '#8d9196', color2: '#858a8f' },
      objects: [
        { id: 'door_k_recepce', type: 'door', x: 200, y: 300, name: 'Zpět do budovy', sign: 'CORPORA a.s.', to: 'recepce', verb: 'Jít', color: '#7f8790' },
        { type: 'sign', x: 640, y: 175, w: 210, text: 'KUŘÁCKÁ ZÓNA', name: 'Cedule', look: 'Kuřácká zóna. Dva metry čtvereční svobody. Jeden z nich si už v roce 2009 zabral pan Kouřil.' },
        { id: 'door_k_ulicka', type: 'fencegate', x: 960, y: 300, name: 'Za budovu', label: 'ZA BUDOVU', to: 'ulicka', verb: 'Jít' },
        // vlastní cigareta: zapalovač + krabička z kantýny (002)
        { id: 'ashtray', type: 'ashtray', x: 560, y: 420, name: 'Popelník', verb: 'Zapálit si', stand: { x: 612, y: 436 }, onUse: smokeOwn },
        { type: 'bench', x: 760, y: 470, name: 'Lavička', verb: 'Sednout si', onUse: (g) => {
          g.advance(10);
          g.say('Sedíš za budovou a koukáš na kontejner. Zen. Vztek to neřeší, ale kontejner je aspoň upřímný.');
        } },
        { id: 'plastbin', type: 'dumpster', x: 300, y: 410, w: 104, color: '#d4a017', label: 'PLAST', labelColor: '#8a6d00', name: 'Popelnice na plast',
          look: 'Popelnice na plasty. Kelímky od kafe, fólie od tyčinek a jedna laminovaná vize firmy. Recykluje se jen ta vize. Každý rok.' },
        { id: 'biobin', type: 'dumpster', x: 410, y: 410, w: 104, color: '#6d4c2f', label: 'BIO', labelColor: '#5d3a1a', name: 'Popelnice na bioodpad', verb: 'Otevřít', dialog: 'biobin' },
        { id: 'paperbin', type: 'dumpster', x: 1110, y: 410, name: 'Kontejner na papír', label: 'PAPÍR', onUse: (g) => {
          // karton jde vzít až poté, co hráč prozkoumal vyústění ventilační šachty
          if (g.f('saw_ventout') && !g.has('cardboard') && !g.f('cardboard_in')) {
            g.give('cardboard'); g.toast('Získáno: Karton 📦');
            return g.say('Mezi papíry trčí velký karton od tiskárny. Tiskárna se nikdy nevybalila. Karton ano. Bereš ho, člověk nikdy neví.');
          }
          g.say('Kontejner na papír. Plný loňských strategií a jedné letošní.');
        } },
        { type: 'bin', x: 320, y: 470 },
        // rampa do skladu a logistiky: vrata se otevřou s hlavním questem 4 (q_stock)
        { id: 'door_k_sklad', type: 'rollgate', x: 1390, y: 300, sign: 'SKLAD · LOGISTIKA', inside: 'warehouse', to: 'sklad', name: 'Rampa do skladu', verb: 'Jít',
          open: (g) => (g.f('q_stock') ? 0.42 : 0),
          locked: (g) => (g.f('q_stock') ? false : 'Vrata jsou stažená a zamčená na visací zámek. Cedulka: „SKLAD – NEPOVOLANÝM VSTUP ZAKÁZÁN. Krávy nekrmit.“') },
        { type: 'plant', x: 1560, y: 660, name: 'Plevel', look: 'Jediná zeleň za budovou. Roste z popela. Respekt.' },
      ],
    },

    // ===================== SKLAD A LOGISTIKA =====================
    // Automatizovaný sklad za budovou (rampa z kuřárny, otevře se s hlavním questem 4). U vrat stůl manažera skladu Emila Bedny.
    // Porouchaná KRÁVA-2 honí ostatní krávy (mode rogue/scared); po opravě (cow_fixed) normální provoz: nosí balíky, narazí do regálu, upadne.
    sklad: {
      name: 'Sklad a logistika',
      width: 2240,
      ambience: ['hvac', 'robots'],
      wall: { color: '#b9bec4', trim: '#6d7378' },
      floor: { type: 'concrete', color: '#8f9499', color2: '#8a8f94' },
      objects: [
        { id: 'door_sklad_kurarna', type: 'rollgate', x: 200, y: 300, sign: 'KUŘÁRNA', inside: 'outside', to: 'kurarna', name: 'Rampa ven (kuřárna)', verb: 'Jít' },
        { type: 'sign', x: 660, y: 150, w: 280, text: 'SKLAD A LOGISTIKA', color: '#d35400', name: 'Cedule', look: 'Sklad a logistika. Lidskou obsluhu zrušila optimalizace. Zůstal jen pan Bedna, skladník Rambo a cedule.' },
        { type: 'sign', x: 1100, y: 150, w: 300, text: 'DNÍ BEZ PÁDU KRÁVY: 0', color: '#27ae60', name: 'Počítadlo', look: 'Tabule „Dní bez pádu krávy“. Nula. Přepisuje se každý den. Někdy dvakrát.' },
        { type: 'poster', x: 1580, y: 225, w: 190, lines: ['ROBOTIZACE', 'investice do budoucnosti', '(místo 13. platu)'], color: '#2c3e50', name: 'Plakát',
          look: 'Plakát z porady o robotizaci: „Investice do budoucnosti (místo 13. platu).“ Pod tím fixou: „Kráva má víc dovolené než já.“' },
        { type: 'clock', x: 1880, y: 150 },
        { type: 'safetyline', x: 1180, y: 492, w: 1960 },
        // regály (zadní řada) a nabíječka
        { id: 'rack1', type: 'rack', x: 520, y: 430, label: 'PREMIUM', sign: 'A1', seed: 2, name: 'Regál A1', look: 'Regál A1. Krabice s nápisem PREMIUM. Co přesně v nich je, nikdo neví. Ale jsou premium.' },
        { id: 'rack2', type: 'rack', x: 820, y: 430, label: 'STANDARD', sign: 'A2', seed: 7 },
        { type: 'charger', x: 1110, y: 470, name: 'Nabíjecí stanice', look: 'Nabíjecí stanice pro krávy. Nabíjejí se šest hodin, pracují čtyřicet minut. Pak mají poradu se servisem.' },
        { id: 'rack3', type: 'rack', x: 1400, y: 430, label: 'BASIC', sign: 'B1', seed: 3 },
        { id: 'rack4', type: 'rack', x: 1700, y: 430, sign: 'B2', seed: 11, name: 'Regál B2', look: 'Regál B2. Na krabicích nálepky „VRÁCENO“, „VRÁCENO ZNOVU“ a „NEOTVÍRAT, KRÁVA TO ZKOUŠELA“.' },
        // boční regál, do kterého naráží KRÁVA-1
        { id: 'rack5', type: 'rack', x: 2080, y: 640, sign: 'C1', seed: 5, name: 'Regál C1', look: 'Regál C1. Na boku je promáčklina ve výšce kravího čumáku. Několik promáčklin. Hodně promáčklin.' },
        { type: 'crate', x: 300, y: 650, stack: 2, label: 'PREMIUM' },
        { type: 'crate', x: 250, y: 700, label: 'EXPRES' },
        // stůl manažera skladu Emila Bedny hned u vrat (Emil stojí za ním a kouří)
        { type: 'desk', x: 470, y: 610, monitors: 1, monOffset: 48, papers: true, mug: '#7f8c8d', name: 'Stůl manažera skladu',
          look: 'Výdejky, dodací listy a popelník z víčka od barelu. Na monitoru kamery skladu. Na jedné je vidět, jak kráva honí krávu.' },
        // terminál skladu (heslo „bedna“ ví skladník Rambo): čínský manuál ke kravám
        { id: 'sklad_terminal', type: 'terminal', x: 1000, y: 470, name: 'Terminál skladu', verb: 'Použít', pc: 'sklad' },
        // normální provoz (až bude kráva opravená – pokračování questu 4)
        robocow({ id: 'cow1', label: 'KRÁVA-1', x1: 560, x2: 1860, y: 600, rack: 'rack5', period: 26, hidden: cowBroken }),
        robocow({ id: 'cow2', label: 'KRÁVA-2', x1: 700, x2: 1500, y: 684, falls: true, fallSide: -1, period: 24, phase: 9, hidden: cowBroken }),
        robocow({ id: 'cow3', label: 'KRÁVA-3', x1: 1020, x2: 1220, y: 530, period: 20, phase: 4, hidden: cowBroken }),
        // porouchaná KRÁVA-2 honí ostatní, KRÁVA-1 a KRÁVA-3 se krčí u regálů (hlavní quest 4)
        robocow({ id: 'cow_rogue', label: 'KRÁVA-2', mode: 'rogue', ...COW_ROGUE, hidden: (g) => !cowBroken(g) }),
        robocow({ id: 'cow_scared1', label: 'KRÁVA-1', mode: 'scared', x1: 640, y: 548, rogue: COW_ROGUE, hidden: (g) => !cowBroken(g) }),
        robocow({ id: 'cow_scared3', label: 'KRÁVA-3', mode: 'scared', x1: 1840, y: 566, rogue: COW_ROGUE, hidden: (g) => !cowBroken(g) }),

      ],
    },

    // ===================== 2. PATRO – SKLAD VODY =====================
    // Za kuchyňkou: pan Česílko (vodník) tankuje vodu do barelů, jenže od rána teče jen po kapkách.
    // Odemkne se s vedlejším questem „Obchodník s deštěm“.
    sklad_vody: {
      name: 'Sklad vody · 2. patro',
      width: 1280,
      ambience: ['hvac', 'drip'],
      wall: { color: '#cfd8dc', trim: '#78909c', tiles: true },
      floor: { type: 'tiles', color: '#90a4ae', color2: '#87999f' },
      objects: [
        { id: 'door_sv_kitchen', type: 'door', x: 160, y: 300, name: 'Kuchyňka', sign: 'KUCHYŇKA', to: 'kitchen', verb: 'Jít', color: '#4a7a9c' },
        { type: 'sign', x: 520, y: 150, w: 220, text: 'SKLAD VODY', color: '#2e86de', name: 'Cedule', look: 'Sklad vody. Pod tím menším písmem: „Užitková voda. Pitná jen po schválení.“' },
        { type: 'poster', x: 860, y: 225, lines: ['PIJTE VODU', '8 sklenic denně', '(z barelu na FO)'], color: '#2e86de', accent: '#fff', name: 'Plakát', look: '„Pijte vodu. 8 sklenic denně.“ Někdo připsal fixou: „Z čeho?“' },
        { id: 'mugshelf', type: 'mugshelf', x: 1080, y: 205, name: 'Polička s hrnky', look: 'Hrnky z kuchyňky otočené dnem vzhůru. Jeden se občas zachvěje. Asi průvan. Asi.' },
        { type: 'barrels', x: 420, y: 470, n: 6, name: 'Prázdné barely', look: 'Stoh prázdných barelů. Čekají na vodu. Čekají už od rána.' },
        { id: 'water_tap', type: 'tap', x: 740, y: 470, name: 'Kohoutek', look: 'Kohoutek na užitkovou vodu. Kap. … Kap. V barelu pod ním je asi deci. Za tu dobu by Navrátil vypil tři piva.' },
        { type: 'plant', x: 1220, y: 660, name: 'Kapradí', look: 'Kapradí. Jediná rostlina v budově, které je tu vlhko akorát.' },
      ],
    },

    // ===================== STŘECHA =====================
    // Heliport s ředitelovým vrtulníkem, nádrž na šedou vodu a holubi (všude trus). Sem vede plošina umývačů oken
    // (ze servisní uličky). Prosklené dveře do ředitelny jsou zamčené. „Obchodník s deštěm“: tady se napouští barel.
    strecha: {
      name: 'Střecha · heliport',
      width: 1920,
      outdoor: true,
      ambience: ['outdoor', 'pigeons'],
      wall: { color: '#8f9499', trim: '#6d7378', sky: true },
      floor: { type: 'tiles', color: '#6b6e70', color2: '#666a6c' },
      objects: [
        { id: 'roof_glassdoor', type: 'glassdoor', x: 240, y: 300, behind: 'office', sign: 'ŘEDITEL', name: 'Prosklené dveře do ředitelny', verb: 'Otevřít',
          onUse: (g) => g.say('Zamčeno. Za sklem je ředitelna. Kdyby mě tu ředitel viděl, byl by to můj poslední den. Nebo jeho první pracovní.') },
        { type: 'sign', x: 640, y: 150, w: 320, text: 'HELIPORT – JEN PRO VEDENÍ', color: '#c0392b', name: 'Cedule', look: '„HELIPORT – JEN PRO VEDENÍ“. A pro holuby. Holubi mají výjimku.' },
        { type: 'helipad', x: 760, y: 590 },
        { type: 'birdpoop', x: 330, y: 610, n: 4, seed: 1 }, { type: 'birdpoop', x: 560, y: 690, n: 3, seed: 2 }, { type: 'birdpoop', x: 980, y: 660, n: 5, seed: 3 },
        { type: 'birdpoop', x: 1150, y: 560, n: 3, seed: 4 }, { type: 'birdpoop', x: 1460, y: 650, n: 4, seed: 5 }, { type: 'birdpoop', x: 1690, y: 560, n: 3, seed: 6 },
        { type: 'birdpoop', x: 1300, y: 700, n: 3, seed: 7 }, { type: 'birdpoop', x: 760, y: 530, n: 4, seed: 8 }, { type: 'birdpoop', x: 420, y: 520, n: 2, seed: 9 },
        { type: 'helicopter', x: 760, y: 580, name: 'Vrtulník', look: 'Firemní vrtulník s nápisem CORPORA. Ředitel s ním letos letěl dvakrát na golf. Pokaždé do vedlejší ulice.' },
        { id: 'roof_tank', type: 'watertank', x: 1360, y: 450, name: 'Nádrž na šedou vodu', verb: 'Napustit',
          onUse: (g) => (g.has('barel') ? fillBarrel(g) : g.say(g.has('barel_plny') ? 'Barel je plný. Víc toho neunesu. A víc toho ani nechci.' : 'Nádrž na šedou vodu. „NEPITNÁ“. Na víku sedí holubi a přispívají k obsahu.')),
          onItem: (g, item) => (item === 'barel' && fillBarrel(g) ? 'keep' : false) },
        { type: 'pigeon', x: 420, y: 640, seed: 1, name: 'Holub', look: 'Holub. Kouká na tebe, jako bys mu dlužil drobky. Možná dlužíš.' },
        { type: 'pigeon', x: 1100, y: 690, seed: 2, flip: true, name: 'Holub', look: 'Holub. Zobe něco, co bývalo bagetou. Nebo holubem.' },
        { type: 'pigeon', x: 1540, y: 610, seed: 3 }, { type: 'pigeon', x: 1640, y: 690, seed: 4, flip: true }, { type: 'pigeon', x: 1210, y: 530, seed: 5 },
        { id: 'roof_gondola', type: 'gondola', x: 1720, y: 360, top: true, sign: 'PLOŠINA', to: 'ulicka', verb: 'Sjet dolů', name: 'Plošina umývačů oken' },
      ],
    },

    // ===================== 1. PATRO =====================
    // Společná chodba: výtah, hned vedle personální, kantýna s výdejním okénkem, zamčená kuchyně, stoly, WC
    hr_hall: {
      name: 'Chodba · 1. patro',
      width: 2000,
      ambience: ['fluoro', 'hvac'],
      wall: { color: '#ece6d6', trim: '#cbbf9f' },
      floor: { type: 'tiles', color: '#a9a49a', color2: '#a09b91' },
      objects: [
        lift('hr_hall', 150),
        { id: 'door_hh_hr', type: 'door', x: 355, y: 300, name: 'Personální oddělení', sign: 'PERSONÁLNÍ', to: 'hr', verb: 'Jít', color: '#8a6a4b' },
        { type: 'poster', x: 545, y: 225, lines: ['OBĚD', 'je investice', 'do výkonu'], color: '#b35a1f', name: 'Plakát', look: '„Oběd je investice do výkonu.“ Pod tím menším písmem: „Pauza na oběd: 20 minut včetně fronty.“' },
        // kantýna: okénko na zdi, před ním pult, mezi nimi baristka Terka
        { id: 'canteen_hatch', type: 'hatch', x: 900, y: 300, w: 420, closed: canteenClosed, name: 'Výdejní okénko',
          look: (g) => (canteenClosed(g) ? 'Roleta je stažená. Kantýna má zavřeno.' : 'Výdejní okénko kantýny. Z kuchyně je cítit guláš. Nebo svíčková. Podle barvy se to určit nedá.') },
        { id: 'canteen_counter', type: 'counter', x: 900, y: 390, w: 400, closed: canteenClosed, menu: (g) => lunchMenu(g).sign, name: 'Výdejní pult', verb: 'Objednat oběd',
          onUse: (g) => (canteenClosed(g) ? g.say('Prázdné gastronádoby. Kantýna má zavřeno.') : g.dialog('terka', 'terka')),
          look: (g) => (canteenClosed(g) ? 'Prázdné gastronádoby. Kantýna má zavřeno.' : 'Pět gastronádob: hnědá, béžová, bílá, zelená a „dnešní specialita“. Sklo proti kýchání je ukázkově okýchané.') },
        { id: 'door_hh_kitchen', type: 'door', x: 1195, y: 300, name: 'Kuchyně', sign: 'KUCHYNĚ', locked: true, color: '#9aa3ad', verb: 'Otevřít',
          onUse: (g) => g.say('Zamčeno. Cedulka: „Kuchyně – vstup pouze pro personál. Personál taky radši ne.“') },
        { type: 'clock', x: 1440, y: 150, name: 'Hodiny', look: (g) => `${g.timeStr}. Hodiny v kantýně jdou o pět minut napřed, aby se stihl oběd.` },
        ...canteenTable(600, 580, '#b5651d'),
        ...canteenTable(920, 580, '#b5651d'),
        ...canteenTable(1240, 580, '#b5651d'),
        ...canteenTable(1560, 580, '#b5651d'),
        { type: 'bin', x: 1290, y: 420, name: 'Koš', look: 'Koš na zbytky. Zbytky tu nejsou. Porce na to nejsou dost velké.' },
        { type: 'plant', x: 70, y: 670, name: 'Kytka', look: 'Fíkus vedle výtahu. Jako jediný tu má jistotu, že ho nikdo nereorganizuje.' },
        { id: 'door_wc_z', type: 'door', x: 1700, y: 300, name: 'WC ženy', sign: 'WC ŽENY', color: '#b0607a', to: 'wc_z', verb: 'Jít' },
        { id: 'door_wc_m', type: 'door', x: 1860, y: 300, name: 'WC muži', sign: 'WC MUŽI', color: '#5f7fa0', to: 'wc_m', verb: 'Jít' },
      ],
    },

    // pánské WC: umyvadla se zrcadly, zásobník na utěrky, koš, tři pisoáry a tři kabinky (v jedné má někdo pořád call)
    wc_m: {
      name: 'WC muži · 1. patro',
      width: 1500,
      ambience: ['fluoro', 'drip'],
      wall: { color: '#dfe6e9', trim: '#90a4ae', tiles: true },
      floor: { type: 'tiles', color: '#b0bec5', color2: '#a5b4bb' },
      objects: [
        { id: 'door_wc_hall', type: 'door', x: 160, y: 300, name: 'Chodba', sign: 'CHODBA', to: 'hr_hall', verb: 'Jít', color: '#5f7fa0' },
        { type: 'sign', x: 400, y: 72, w: 230, text: 'UMÝVEJTE SI RUCE', name: 'Cedule', look: '„UMÝVEJTE SI RUCE“. Pod tím fixou: „A svědomí.“' },
        { type: 'washbasin', onItem: basinBarrel, x: 330, y: 300, soap: 'empty', drip: true, name: 'Umyvadlo', verb: 'Umýt si ruce',
          onUse: washHands('wash_m1', [
            'Teče jen studená. Mýdlo došlo v roce 2021. Ruce máš mokré, svědomí zhruba stejné.',
            'Koukáš do zrcadla. Ten člověk vypadá unaveně. A to je teprve začátek kariéry.',
          ]) },
        { type: 'washbasin', onItem: basinBarrel, x: 470, y: 300, soap: 'empty', name: 'Umyvadlo', verb: 'Umýt si ruce',
          onUse: washHands('wash_m2', [
            'Z tohohle kohoutku teče ještě studenější voda než z vedlejšího. Tak osvěžující, že ti cukne oko.',
            'Zrcadlo. Zkoušíš sebevědomý výraz na poradu. Zrcadlo nevěří.',
          ]) },
        { type: 'towels', x: 600, y: 232, name: 'Zásobník na papírové utěrky', verb: 'Utrhnout utěrku', onUse: towelPull('towels_m') },
        { type: 'bin', x: 600, y: 392, name: 'Koš', look: 'Koš na papírové utěrky. Přetéká. Zásobník totiž vydává buď nic, nebo pět najednou.' },
        { type: 'urinal', x: 750, y: 300, fly: true, divider: true, name: 'Pisoár',
          look: 'Pisoár s muškou na terčíku. Mušku nalepil facility management „pro zvýšení přesnosti“. KPI zatím nesplněno.' },
        { type: 'urinal', x: 850, y: 300, divider: true, name: 'Prostřední pisoár',
          look: 'Prostřední pisoár. Podle nepsaných pravidel se nepoužívá, když jsou krajní volné. Proto je to nejčistší místo v budově.' },
        { type: 'urinal', x: 950, y: 300, outOfOrder: true, name: 'Pisoár mimo provoz', look: 'Na pisoáru cedulka „MIMO PROVOZ“. Pod tím fixou: „Založ si ticket.“' },
        { id: 'wc_cab1', type: 'door', x: 1110, y: 300, w: 96, h: 190, name: 'Kabinka č. 1', sign: 'KABINKA 1', color: '#8d6e63', verb: 'Otevřít',
          onUse: (g) => g.say('Obsazeno. Zevnitř se ozývá: „…ne, nejsem na mute, mluv dál.“ Někdo tu má call. Pořád.') },
        { id: 'wc_cab2', type: 'door', x: 1250, y: 300, w: 96, h: 190, name: 'Kabinka č. 2', sign: 'KABINKA 2', color: '#8d6e63', verb: 'Otevřít',
          onUse: (g) => g.say(g.f('nausea_seen') ? 'Kabinka č. 2. Na tu radši nevzpomínat.' : 'Kabinka č. 2. Volno. Na dveřích fixou: „Tady jsem přemýšlel o kariéře. — stážista č. 7“') },
        { id: 'wc_cab3', type: 'door', x: 1390, y: 300, w: 96, h: 190, name: 'Kabinka č. 3', sign: 'KABINKA 3', color: '#8d6e63', verb: 'Otevřít',
          onUse: (g) => {
            if (bmMeetNow(g)) return g.dialog('blackmail');
            // lísteček přečtený, ještě není jedenáct: dá se počkat v kabince
            if (g.f('bm_note_read') && !g.f('bm_met') && g.hour >= 10.5 && g.hour < 11) {
              g.advance(Math.ceil((11 - g.hour) * 60));
              return g.dialog('blackmail');
            }
            if (g.f('bm_note_read') && !g.f('bm_met') && g.hour < 10.5) return g.say('Kabinka č. 3. Prázdná. Ještě není jedenáct. Čekat tu hodinu na záchodě? Tak zoufalý zatím nejsem.');
            g.say(g.f('bm_met') ? 'Kabinka č. 3. Prázdná. Ve vedlejší taky nikdo. Jen noviny na zemi.' : 'Kabinka č. 3. Volno. Někdo tu nechal noviny z roku 2019. Ekonomická rubrika je vyluštěná.');
          } },
        { type: 'plant', x: 1460, y: 670, name: 'Kytka', look: 'Umělá kytka na záchodě. Jediná věc v budově, která tu chce být.' },
      ],
    },

    // dámské WC: umyvadla se zrcadly, zásobník na utěrky, koš a čtyři kabinky
    wc_z: {
      name: 'WC ženy · 1. patro',
      width: 1500,
      ambience: ['fluoro', 'drip'],
      wall: { color: '#f3e5ea', trim: '#b0607a', tiles: true },
      floor: { type: 'tiles', color: '#cdb8c0', color2: '#c3adb6' },
      objects: [
        { id: 'door_wcz_hall', type: 'door', x: 160, y: 300, name: 'Chodba', sign: 'CHODBA', to: 'hr_hall', verb: 'Jít', color: '#b0607a' },
        { type: 'sign', x: 400, y: 72, w: 230, text: 'JSI SKVĚLÁ!', color: '#b0607a', name: 'Cedule',
          look: '„JSI SKVĚLÁ!“ Motivační cedule od happiness manažerky. Pod tím menším písmem: „Výsledky hodnocení výkonu budou v pátek.“' },
        { type: 'washbasin', onItem: basinBarrel, x: 330, y: 300, soapColor: '#f8c3d4', name: 'Umyvadlo', verb: 'Umýt si ruce',
          onUse: washHands('wash_z1', [
            'Tady mýdlo je. Růžové, voní po malinách. Na pánských došlo v roce 2021. Diskriminace, nebo jen lepší facility management?',
            'U umyvadla někdo nechal řasenku, hřeben a vytištěný program dne. Porady jsou zvýrazněné červeně a přeškrtnuté.',
          ]) },
        { type: 'washbasin', onItem: basinBarrel, x: 470, y: 300, soapColor: '#c8e6c9', note: true, name: 'Umyvadlo', verb: 'Umýt si ruce',
          onUse: washHands('wash_z2', [
            'Na zrcadle žlutý lísteček: „Usměj se, jsi v Corpoře.“ Někdo pod to připsal: „Proč?“',
            'Koukáš do zrcadla. V dámském zrcadle vypadáš úplně stejně nevyspale jako v pánském. Aspoň že tak.',
          ]) },
        { type: 'towels', x: 600, y: 232, name: 'Zásobník na papírové utěrky', verb: 'Utrhnout utěrku', onUse: towelPull('towels_z') },
        { type: 'bin', x: 600, y: 392, name: 'Koš', look: 'Koš na papírové utěrky. Navrchu zmačkaný vytištěný e-mail od Dušana. Zmačkaný hodně pečlivě.' },
        { id: 'wcz_cab1', type: 'door', x: 760, y: 300, w: 96, h: 190, name: 'Kabinka č. 1', sign: 'KABINKA 1', color: '#a1887f', verb: 'Otevřít',
          onUse: (g) => g.say('Obsazeno. Zevnitř dva hlasy: „…a on prej, že to má on top of mind.“ Smích. Probírají Dušana.') },
        { id: 'wcz_cab2', type: 'door', x: 900, y: 300, w: 96, h: 190, name: 'Kabinka č. 2', sign: 'KABINKA 2', color: '#a1887f', verb: 'Otevřít',
          onUse: (g) => g.say('Kabinka č. 2. Volno. Na dveřích lísteček: „Kdo mi vzal jahodový jogurt z lednice, ať si to vyřeší se svým svědomím. A se mnou.“') },
        { id: 'wcz_cab3', type: 'door', x: 1040, y: 300, w: 96, h: 190, name: 'Kabinka č. 3', sign: 'KABINKA 3', color: '#a1887f', verb: 'Otevřít',
          onUse: (g) => g.say('Kabinka č. 3. Volno. Na zdi seznam „Kdo dluží za kafe“. Je na něm celé front office.') },
        { id: 'wcz_cab4', type: 'door', x: 1180, y: 300, w: 96, h: 190, name: 'Kabinka č. 4', sign: 'MIMO PROVOZ', color: '#a1887f', verb: 'Otevřít',
          onUse: (g) => g.say('Zamčeno. Cedulka „MIMO PROVOZ – nahlášeno údržbě 14×“. Pan Navrátil sem prý ze zásady nechodí.') },
        { type: 'plant', x: 1400, y: 670, name: 'Orchidej', look: 'Orchidej. Živá! Jako jedinou rostlinu v budově ji někdo zalévá. Cedulka: „Jitka – nesahat.“' },
      ],
    },

    hr: {
      name: 'Personální oddělení · 1. patro',
      width: 1280,
      ambience: ['fluoro', 'hvac'],
      flicker: true,
      wall: { color: '#e8dcc0', trim: '#c9b98f' },
      floor: { type: 'carpet', color: '#8a8d91', color2: '#7f8287' },
      objects: [
        { id: 'door_hr_hall', type: 'door', x: 150, y: 300, name: 'Chodba', sign: 'CHODBA', to: 'hr_hall', verb: 'Jít', color: '#8a7a5a', stop: onbBoxStop },
        { type: 'certificate', x: 330, y: 205, label: 'ISO 9001', name: 'Certifikát', look: 'ISO 9001. Vyhráno v roce 1998 za nejpečlivěji založený šanon.' },
        { type: 'certificate', x: 415, y: 222, label: 'DIPLOM', name: 'Diplom', look: '„Za 25 let věrnosti firmě – L. Zahořklá“. Pod tím někdo připsal tužkou: „a ještě nekončí“.' },
        { type: 'poster', x: 590, y: 228, lines: ['KVALITA', 'je naše priorita', '(1994)'], color: '#008080', accent: '#ff69b4', name: 'Plakát', look: 'Motivační plakát z roku 1994. Je starší než polovina zaměstnanců.' },
        { id: 'board', type: 'noticeboard', x: 850, y: 240, name: 'Nástěnka', verb: 'Číst', dialog: 'board' },
        { type: 'window', x: 1080, y: 235 },
        { type: 'chair', x: 560, y: 510, color: '#6d4c41', block: false },
        { id: 'ludmila_desk', type: 'desk', x: 560, y: 470, name: 'Stůl paní Zahořklé', verb: 'Prohledat', papers: true, mug: '#8a6f9e', screen: 'work',
          onUse: (g) => {
            if (g.npcRoom('ludmila') === 'hr') return g.say('Šuplík paní Zahořklé. Ludmila mě probodává pohledem. Radši ne.');
            if (!g.f('choco_taken')) { g.set('choco_taken'); g.give('chocolate'); g.toast('Získáno: Čokoláda z HR 🍫'); return g.say('V šuplíku je čokoláda a lísteček „Nesahat. Vím, kdo jsi.“ … Vzal jsem ji. Nebo zachránil?'); }
            g.say('V šuplíku zůstal jen lísteček. A výčitky.');
          } },
        { id: 'ludmila_pc', type: 'hotspot', x: 560, y: 471, name: 'Počítač paní Zahořklé', verb: 'Použít', pc: 'ludmila', stand: { x: 560, y: 525 } },
        { type: 'chair', x: 870, y: 520, block: false },
        { id: 'oldpc', type: 'desk', x: 870, y: 480, crt: true, screen: 'dos', name: 'Starý počítač', verb: 'Použít', dialog: 'oldpc' },
        { type: 'sparks', x: 870, y: 396, on: (g) => g.npcRoom('navratil') === 'hr' },
        // Navrátilova bedna: šroubovák jen se svolením (po cigaretě), pak kdykoli
        { id: 'toolbox', type: 'toolbox', x: 1060, y: 580, hidden: (g) => !repairing(g), screwdriver: (g) => !g.has('screwdriver') && !g.f('drawer_open'), name: 'Bedna s nářadím', verb: 'Prohrabat', onUse: (g) => {
          if (g.has('screwdriver')) return g.say('Kladivo, klíče, izolepa. Šroubovák už mám.');
          if (g.f('drawer_open')) return g.say('Kladivo, klíče, izolepa. Šuplík je vypáčený, víc nářadí nepotřebuju.');
          if (!g.f('tools_ok')) return g.npcRoom('navratil') === 'hr' ? g.say('Na to nehrabej!', 'navratil') : g.say('Do cizí bedny bez dovolení hrabat nebudu. Navrátil by to poznal podle prachu.');
          g.set('screwdriver_taken'); g.give('screwdriver');
          g.say('Sakra, páčidlo ani šperhák tady není. Tak vezmu aspoň šroubovák.');
        } },
        { type: 'desk', x: 330, y: 610, screen: 'off', name: 'Prázdný stůl', look: 'Třetí stůl. Prý tu sedí „nový kolega“ už od roku 2021. Ještě nenastoupil.' },
        { id: 'hrcoffee', type: 'coffee', x: 700, y: 372, name: 'Kávovar HR', verb: 'Použít', dialog: 'hrcoffee', display: 'POUZE PRO HR' },
        { type: 'cabinet', x: 1210, y: 340, name: 'Skříň s dokumenty', look: 'Šanony „Směrnice 1/1997“ až „Směrnice 412/2024“. Směrnice 87 ruší směrnici 86. Směrnice 88 ruší směrnici 87.' },
        { type: 'plant', x: 60, y: 660, name: 'Kytka', look: 'Kytka, která přežila tři reorganizace. Má víc odpracovaných let než ty.' },
        { type: 'bin', x: 680, y: 482 },
      ],
    },

    // ===================== 2. PATRO =====================
    // FRONT OFFICE – výtah ústí přímo sem. Zleva doprava:
    // tvůj stůl | výtah | tiskárna | stoly kolegů | automat na sladkosti | dveře do kuchyňky | prosklená kukaň vedoucího (vpravo)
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
        { type: 'whiteboard', x: 1500, y: 255, w: 260, name: 'Tabule', lines: ['Q4 STRATEGIE', 'KPI: ↑↑↑', 'Náklady: ↓', 'Mise: viz graf →'],
          pie: [{ v: 60, c: '#c0392b', l: 'Synergie' }, { v: 30, c: '#1f5fbf', l: 'Value' }, { v: 25, c: '#27ae60', l: 'Synergie' }], pieTitle: 'KAM MÍŘÍME', pieNote: 'Σ = 115 %',
          look: 'Koláčový graf „Kam míříme“. Synergie je v něm dvakrát a dohromady to dává 115 %. Prý je to ambice, ne chyba.' },
        { type: 'window', x: 1740, y: 235 },
        // kamera míří na fotbálek – obraz jde Dušanovi do kukaně
        { id: 'foos_cam', type: 'camera', x: 1965, y: 175, flip: true, name: 'Kamera', look: 'Kamera míří přímo na fotbálek. Obraz jde živě Dušanovi do kukaně, aby věděl, že tu v pracovní době nikdo nehraje. Kamera má lepší docházku než polovina oddělení.' },
        { id: 'door_kitchen', type: 'door', x: 2060, y: 300, name: 'Kuchyňka', sign: 'KUCHYŇKA', to: 'kitchen', verb: 'Jít', color: '#6f8fa8', glass: true },
        // automat na sladkosti (dřív na chodbě ke kuchyňce)
        { id: 'vending', type: 'vending', x: 1905, y: 392, stand: { x: 1900, y: 434 }, name: 'Automat na sladkosti', verb: 'Použít', dialog: 'vending' },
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
        // od hlavního questu 4 prázdný, dokud ho hráč nevymění („Obchodník s deštěm“)
        { type: 'cooler', x: 120, y: 350, name: 'Barel s vodou', empty: rainEmpty, onUse: (g) => {
          if (rainEmpty(g)) return g.say(g.has('barel_plny') ? 'Prázdný barel. Mám tu plný, stačí ho vyměnit.' : 'Barel je prázdný. Bublá v něm jen vzduch. Kelímky jsou, voda není.');
          if (g.has('water')) return g.say('Jeden kelímek stačí. Je tu i ekologická politika. Někde.');
          g.give('water'); g.say('Bublá to. Kelímek vody, prosím.');
        },
          onItem: (g, item) => {
            if (item === 'barel') { g.say('Prázdný barel místo prázdného barelu? To je synergie, ale vody z toho nebude.'); return 'keep'; }
            if (item !== 'barel_plny' || !rainDone(g)) return false;
            if (g.npcRoom('richard') === 'office') g.dialog('richard', 'richard', 'rain_done');
            else g.say('Cvak, bublá to. Barel vyměněn. Až se Richard vrátí, bude mít radost.');
            return 'keep';
          } },
        { id: 'plant1', type: 'plant', x: 70, y: 670, big: true, name: 'Firemní fíkus', wilted: (g) => !g.f('watered'), onUse: (g) => {
          if (g.f('watered')) return g.say('Fíkus Bohouš vypadá spokojeně. Aspoň někdo.');
          if (g.has('water')) { g.take('water'); g.set('watered'); g.setStat('stress', 0); g.toast('Fíkus zalit 🌱 Vztek je na nule.'); return g.say('Tak, Bohouši. Pij. Aspoň jeden z nás tu dneska dostal, co potřeboval.'); }
          g.say('Fíkus vypadá žíznivě. Barel s vodou je kousek odsud.');
        } },
        // tvůj stůl: počítač chce heslo, po zadání úkolu od ředitele dostane modrou smrt
        { type: 'chair', x: 400, y: 510, block: false },
        { id: 'mydesk', type: 'desk', x: 400, y: 470, name: 'Tvůj počítač', verb: 'Použít', papers: true, stand: { x: 400, y: 520 }, pc: 'player', pcIf: (g) => g.f('pc_fixed'), postit: bmNoteVisible,
          screen: (g) => (!g.f('pc_fixed') ? 'bsod' : g.f('report_written') ? 'report' : 'work'), dialog: 'pc' },
        // lísteček od vyděrače (024): den po krádeži Ludmilina jídla
        { id: 'bm_note_obj', type: 'hotspot', x: 426, y: 472, w: 34, h: 116, name: 'Papírek na monitoru', verb: 'Přečíst', hidden: (g) => !bmNoteVisible(g), stand: { x: 400, y: 520 }, onUse: readBmNote },
        { id: 'myphone', type: 'phone', x: 462, y: 471, name: 'Pevná linka', verb: 'Zvednout', dialog: 'phone', stand: { x: 470, y: 525 } },
        { type: 'bin', x: 520, y: 482, name: 'Koš', look: 'Koš plný papírových kelímků a zmačkaných motivačních e-mailů.' },
        { type: 'flipchart', x: 650, y: 372, name: 'Flipchart', lines: ['Q3 CÍLE:', '↑ synergie', '↑ engagement', '↓ náklady (na nás)'], chart: true,
          look: 'Flipchart z poslední porady. Graf ukazuje růst. Čeho, to nikdo neví.' },
        { type: 'chair', x: 2040, y: 520, color: '#c0563f', block: false },
        { type: 'desk', x: 2040, y: 480, name: 'Stůl Kreativky', verb: 'Počítač', pc: 'bara', screen: 'design', lamp: true, toy: true, mug: '#ff6f61',
          look: 'Na stole je 14 odstínů béžové na vzorníku. Prý se liší.' },
        { type: 'plant', x: 1080, y: 362, name: 'Kytka', look: 'Umělá kytka. Jediná věc v kanceláři, která neumře.' },
        { id: 'printer', type: 'printer', x: 1330, y: 382, name: 'Tiskárna',
          jam: (g) => g.f('print_sent') && !g.f('printer_fixed'),
          paperOut: (g) => (g.f('printer_fixed') && !g.f('report_taken')) || (g.f('manual_sent') && !g.f('manual_taken')),
          onUse: (g) => {
            if (g.f('print_sent') && !g.f('printer_fixed')) { g.mod('stress', 1); return g.say('Bliká: „ZASEKNUTÝ PAPÍR V ZÁSOBNÍKU C“. Tahle tiskárna má jen zásobníky A a B.'); }
            if (g.f('printer_fixed') && g.f('print_sent') && !g.f('report_taken')) { g.give('report'); g.set('report_taken'); g.toast('Získáno: Čtvrtletní report 📄'); return g.say('Report je ještě teplý. Voní tonerem a úspěchem.'); }
            if (g.f('manual_sent') && !g.f('manual_taken')) {
              g.set('manual_taken'); g.give('manual_cn'); g.toast('Získáno: Čínský manuál ke kravě 📑');
              return g.say('Z tiskárny vyjel manuál ke kravám. Pořád čínsky, jen teď na papíře. Kdo tu proboha umí čínsky? Vedení se v prezentacích chlubí „mezinárodním týmem“…');
            }
            g.say('Tiskárna. Tiskne jen tehdy, když se nedíváš.');
          } },
        { type: 'stool', x: 1340, y: 565, color: '#4a6fa5' }, { type: 'stool', x: 1460, y: 565, color: '#4a6fa5' },
        { type: 'table', x: 1400, y: 630, w: 240, name: 'Zasedací stolek', laptop: true, look: 'Stolek na „rychlé sync-upy“. Nejkratší proběhl za 2 hodiny.' },
        // stůl obchodníka Richarda Rejča (hraje pasiáns) a volný stůl
        { type: 'chair', x: 1620, y: 520, color: '#2c3e50', block: false },
        { type: 'desk', x: 1620, y: 480, screen: 'solitaire', papers: true, mug: '#2c3e50', name: 'Stůl Richarda',
          look: 'Pasiáns, stoh vizitek „Richard Rejčo – Senior Sales Rainmaker“ a prázdný kelímek od vody.' },
        { type: 'chair', x: 1840, y: 520, color: '#5d6d7e', block: false },
        { type: 'desk', x: 1840, y: 480, screen: 'off', mug: '#bdc3c7', name: 'Volný stůl', look: 'Stůl po kolegovi, který „odešel za novou výzvou“. Na hrnku je fixou napsáno „Konečně“.' },
        // stolní fotbálek – hrát se nesmí, hlídá ho kamera
        { id: 'foosball', type: 'foosball', x: 1760, y: 660, name: 'Stolní fotbálek', verb: 'Zahrát si', dialog: 'foosball' },
        // kolegové z front office (každý má stůl s počítačem)
        { type: 'chair', x: 920, y: 510, color: '#16a085', block: false },
        { type: 'desk', x: 920, y: 470, name: 'Stůl Franty', verb: 'Počítač', pc: 'franta', screen: 'work', mug: '#1abc9c', toy: true,
          look: 'Proteinový šejkr, gripper na předloktí a diář plný „schůzek s klienty“.' },
        { id: 'franta_drawer', type: 'hotspot', x: 980, y: 471, w: 50, h: 70, name: 'Šuplík Frantova stolu', verb: 'Prozkoumat',
          onUse: (g) => {
            if (g.f('drawer_open')) return g.say('Vypáčený šuplík. Zbyla v něm jen proteinová tyčinka z roku 2019.');
            g.set('drawer_seen');
            g.say(g.has('screwdriver') ? 'Zamčený šuplík s nálepkou „MOJE“. Šroubovák by na to mohl stačit.' : 'Zamčený šuplík s nálepkou „MOJE“. Třeba má někde napsaný heslo. Tohle bych mohl něčím vypáčit.');
          },
          onItem: (g, item) => {
            if (item !== 'screwdriver' || g.f('drawer_open')) return false;
            g.set('drawer_open'); g.give('arnold'); g.advance(5);
            g.say('Krk, krk… křup! Sakra, šroubovák se zlomil. Čínskej šunt. Ale šuplík povolil. Je v něm srolovaný plakát. Adolf… Schwarznegr?');
            return true;
          } },
        { type: 'bookshelf', x: 2210, y: 334, name: 'Knihovna', look: 'Knihy „Agilně za 5 minut“, „Kdo mi ukradl sýr“ a 40 šanonů nadepsaných „NEVYHAZOVAT“.' },
        { type: 'chair', x: 2420, y: 520, color: '#e84393', block: false },
        { type: 'desk', x: 2420, y: 480, name: 'Stůl Jitky', verb: 'Počítač', pc: 'jitka', screen: 'work', papers: true, mug: '#e84393' },
        { type: 'chair', x: 2720, y: 520, color: '#7f8c8d', block: false },
        { type: 'desk', x: 2720, y: 480, name: 'Stůl Radima', verb: 'Počítač', pc: 'radim', screen: 'report', papers: true, lamp: true },
        { type: 'chair', x: 760, y: 690, color: '#9b59b6', block: false },
        { type: 'desk', x: 760, y: 650, name: 'Stůl Šárky', verb: 'Počítač', pc: 'sarka', screen: 'work', papers: true, mug: '#9b59b6' },
        { type: 'chair', x: 1060, y: 690, color: '#d35400', block: false },
        { type: 'desk', x: 1060, y: 650, name: 'Stůl Zdeňka', verb: 'Počítač', pc: 'zdenek', screen: 'solitaire', mug: '#d35400' },
        { id: 'zdenek_drawer', type: 'hotspot', x: 1112, y: 651, w: 40, h: 64, name: 'Šuplík Zdeňkova stolu', verb: 'Otevřít',
          onUse: (g) => (g.npcRoom('zdenek') === 'office' ? g.say('Ruce pryč od mýho šuplíku, mladej.', 'zdenek') : g.dialog('zdenek_drawer')) },
        { type: 'plant', x: 3100, y: 365, big: true, name: 'Palma', look: 'Palma. Nejbližší dovolená, jakou letos uvidíš.' },
        { type: 'sofa', x: 2300, y: 660, name: 'Gauč', verb: 'Sednout si', onUse: (g) => {
          g.advance(15); g.mod('energy', 5);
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
        { type: 'chair', x: 700, y: 510, color: '#34495e', block: false },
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
        { id: 'door_k_office', type: 'door', x: 130, y: 300, name: 'Front office', sign: 'FRONT OFFICE', to: 'office', verb: 'Jít', color: '#6f8fa8', glass: true },
        { type: 'poster', x: 270, y: 215, w: 112, lines: ['UMYJ SI', 'svůj hrnek.', 'Kamera vidí.'], color: '#27ae60', accent: '#fff' },
        // sklad vody: zamčený, dokud hráč nepřislíbí Richardovi barel („Obchodník s deštěm“)
        { id: 'door_k_voda', type: 'door', x: 1150, y: 300, name: 'Sklad vody', sign: 'SKLAD VODY', to: 'sklad_vody', verb: 'Jít', color: '#4a7a9c',
          locked: (g) => (g.f('q_rain') ? false : 'Zamčeno. Cedulka: „SKLAD VODY – NEPOVOLANÝM VSTUP ZAKÁZÁN“. Zevnitř je slyšet: kap… kap…') },
        { id: 'dishwasher', type: 'dishwasher', x: 300, y: 360, name: 'Myčka', open: (g) => g.f('mug_found'), onUse: (g) => {
          if (!g.f('mug_found')) { g.set('mug_found'); g.give('mug'); g.toast('Získáno: Prázdný hrnek 🍵'); return g.say('Hrnek s nápisem „Nejlepší zaměstnanec“. Teď je můj.'); }
          if (!g.has('mug') && !g.has('coffee')) { g.give('mug'); g.toast('Získáno: Prázdný hrnek 🍵'); return g.say('Další hrnek „Nejlepší zaměstnanec“. Mají jich tu celou krabici. Nejlepších zaměstnanců je tu evidentně hodně.'); }
          g.say('Myčka je plná. Nikdo ji nikdy nevyndává. Je to firemní kultura.');
        } },
        { type: 'counter', x: 560, y: 360, w: 420, sink: true, microwave: true, kettle: true, name: 'Linka', look: 'Ve dřezu leží hrnky z minulého kvartálu. Některé už mají vlastní ekosystém.' },
        { id: 'coffee', type: 'coffee', x: 830, y: 360, name: 'Kávovar', verb: 'Použít', dialog: 'coffee',
          display: (g) => (g.has('mug') ? 'Vložte hrnek ✓' : 'Vyberte nápoj') },
        { type: 'fridge', x: 950, y: 360, name: 'Lednice', look: 'Lísteček na lednici: „KDO MI SNĚDL JOGURT?! Vím, kdo jsi. — B.“', onUse: (g) => {
          // Ludmilin oběd: krádež si hra zapamatuje (druhý den lísteček od vyděrače)
          if (g.f('boban_food_req') && !g.f('invoice_paid') && !bobanFood(g)) {
            if (g.npcRoom('ludmila') === 'kitchen') return g.say('Ludmila stojí přímo u lednice. Krást jí oběd před očima? To radši ne.');
            const again = g.f('food_taken');
            g.set('food_taken'); g.give('food'); g.mod('stress', 2); // krást Ludmile oběd je nervák
            if (!g.f('lud_food_day')) g.set('lud_food_day', g.day);
            return g.say(again ? 'Další krabička paní Zahořklé. Má jich tu na celý kvartál. Spočítaných.' : 'Krabička s řízkem. Na víčku fixou: „L. ZAHOŘKLÁ – NESAHAT. Řízky mám spočítané.“ …Ludmilin oběd. Pro dobrou věc.');
          }
          g.say('Lísteček na lednici: „KDO MI SNĚDL JOGURT?! Vím, kdo jsi. — B.“');
        } },
        { type: 'stool', x: 580, y: 540 }, { type: 'stool', x: 700, y: 540, color: '#81b29a' },
        { type: 'table', x: 640, y: 600, fruit: true, name: 'Stůl', look: 'Firemní ovoce. Banány zmizí v 8:05, jablka zůstanou do konce věků.' },
        { type: 'bin', x: 1030, y: 380 },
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
        { type: 'frame', x: 330, y: 220, name: 'Fotka', look: 'Ředitel s golfovou holí a podpisem „Já“.' },
        // prosklené dveře na heliport na střeše: ředitel tam nikoho nepustí
        { id: 'boss_glassdoor', type: 'glassdoor', x: 1000, y: 300, behind: 'heli', sign: 'HELIPORT', name: 'Prosklené dveře na heliport', verb: 'Otevřít',
          look: 'Za sklem je heliport a firemní vrtulník. Ředitel si ho leští pohledem.',
          onUse: (g) => (g.npcRoom('boss') === 'boss'
            ? g.say('Na heliport? Tam nesmí ani asistentka. Ani já, když fouká. Vraťte se k práci.', 'boss')
            : g.say('Zamčeno. Klíč od heliportu má jen ředitel. A ten ho nosí na krku vedle klíče od minibaru.')) },
        { type: 'bigdesk', x: 640, y: 500, name: 'Ředitelský stůl', verb: 'Počítač', pc: 'boss', plate: 'ING. VRÁNA', look: 'Stůl z mahagonu. Na něm jediný papír: „Strategie: ???“.' },
        { type: 'bookshelf', x: 1150, y: 334, color: '#5b3a24', name: 'Knihovna', look: 'Knihy jsou jen hřbety nalepené na desce. Jako celá firma.' },
        { type: 'plant', x: 1200, y: 660, big: true },
        { type: 'sofa', x: 1050, y: 655, w: 190, color: '#3b2a1f', name: 'Kožená pohovka', look: 'Kožená pohovka. Sem se sedá na „zpětnou vazbu“.' },
        { type: 'golfmat', x: 640, y: 600, w: 540, block: false, name: 'Minigolfová dráha', look: 'Umělý trávník přes perský koberec. Jamka má cedulku „Q3“. Míček ji míjí s kvartální pravidelností.' },
      ],
    },

    // ===================== 3. PATRO – VEDENÍ =====================
    // Předsíň ředitele: board (vlevo, palácové dveře) | výtah | stůl asistentky | kancelář ředitele | kávovar
    boss_ante: {
      name: 'Předsíň ředitele · 5. patro – vedení',
      width: 1580,
      ambience: ['lobby', 'hvac'],
      wall: { color: '#efe4ec', trim: '#cdb9c8' },
      floor: { type: 'carpet', color: '#6d7a8c', color2: '#677385' },
      objects: [
        // board: honosné dveře vlevo od výtahu, otevřou se v hlavním questu 4, až má hráč vytištěný čínský manuál
        { id: 'door_a_board', type: 'palacedoor', x: 200, y: 300, name: 'Board', sign: 'BOARD MEMBERS', to: 'board', verb: 'Jít',
          look: 'Dveře jak do maharádžova paláce. Mramor, zlato, kamenná mřížka a nahoře zlatá kopule. Na kanceláře v přízemí nezbyly peníze ani na kliky.',
          locked: (g) => (boardOpen(g) ? false : 'Zamčeno. Vyřezávané dveře jak z maharádžova paláce, mramor a zlato. Mosazná cedulka „BOARD MEMBERS – PRIVATE“. Zevnitř duní hudba a cinkají skleničky.') },
        lift('boss_ante', 470),
        { type: 'frame', x: 700, y: 215, name: 'Fotka', look: 'Ředitel Vrána podává ruku ministrovi. Ministr se tváří, že netuší, kdo to je.' },
        { type: 'values', x: 900, y: 255, title: 'NAŠE HODNOTY', words: ['SÍLA', 'DISCIPLÍNA', 'CÍLEVĚDOMOST', 'PROFIT'], name: 'Firemní hodnoty', look: '„Naše hodnoty: Síla. Disciplína. Cílevědomost. Profit.“ Někdo tužkou připsal pod to drobně: „Lidi?“ A někdo jiný to vygumoval.' },
        { type: 'calendar', x: 1090, y: 250, name: 'Kalendář', look: 'Ředitelův kalendář. Pondělí: golf. Úterý: golf (networking). Středa: porada o golfu.' },
        { id: 'door_a_boss', type: 'door', x: 1380, y: 300, name: 'Kancelář ředitele', sign: 'ING. VRÁNA', to: 'boss', verb: 'Jít', color: '#5b3a24',
          locked: (g) => (afterHours(g) ? 'Zamčeno. Na klice visí cedulka: „Pan ředitel je na strategickém jednání (golf). Po 16:45 se vedení nezastihne.“'
            : !g.f('onboarded') && g.npcRoom('vendula') === 'boss_ante' ? 'Asistentka si odkašle: „Bez vstupního dotazníku pro pana ředitele neexistujete.“' : false) },
        { type: 'chair', x: 900, y: 510, color: '#b03a6b', block: false },
        { id: 'vendula_desk', type: 'desk', x: 900, y: 470, name: 'Stůl asistentky', verb: 'Prohledat', papers: true, lamp: true, mug: '#ff8fb1', screen: 'work',
          onUse: (g) => {
            if (g.npcRoom('vendula') === 'boss_ante') { g.set('ven_watch'); return g.say('Asistentka mě sleduje přes brýle. Na její stůl se nesahá. Ani pohledem.'); }
            if (!g.f('key_found')) { g.set('key_found'); g.give('locker_key'); g.toast('Získáno: Klíček od skříňky 🔑'); return g.say('V šuplíku: lak na nehty, 14 propisek s logem a klíček s přívěskem „SKŘÍŇKA – V.“.'); }
            g.say('Zásobník na poštu. Všechno je nadepsané „URGENTNÍ“. Proto už nic urgentní není.');
          } },
        { id: 'vendula_pc', type: 'hotspot', x: 900, y: 471, name: 'Počítač asistentky', verb: 'Použít', pc: 'vendula', stand: { x: 900, y: 530 } },
        { type: 'shoes', x: 1035, y: 384, block: false, name: 'Boty a kabelky', look: 'Tři páry lodiček na jehlovém podpatku, kabelka a psaníčko na řetízku, vyrovnané vedle skříně. Tahle skříň má jednoznačnou majitelku.' },
        { id: 'vendula_locker', type: 'wardrobe', x: 1180, y: 360, name: 'Skříň asistentky', verb: 'Otevřít', label: 'V.',
          onUse: (g) => {
            if (g.npcRoom('vendula') === 'boss_ante') { g.set('ven_watch'); return g.say('Ani na to nemysli. Dívá se. Vždycky se dívá.'); }
            if (g.f('locker_robbed')) return g.say('Skříň je zase zamčená. Tvoje svědomí ne.');
            if (!g.has('locker_key')) return g.say('Zamčeno. Klíček bude někde blízko. Asistentky nosí klíče blízko.');
            if (!g.f('bra_offer')) return g.say('Mám klíček. Nemám důvod. Zatím.');
            g.take('locker_key'); g.give('bra'); g.set('locker_robbed'); g.set('bra_from', 'locker'); g.mod('stress', 2);
            g.toast('Získáno: Podprsenka 👙');
            g.say('Na ramínkách visí oblečky, které firemní dress code nezná, plyšový jednorožec a… ano. Cítíš se jako zločinec. Protože jsi.');
          } },
        { type: 'sofa', x: 630, y: 650, w: 210, color: '#a33a6b', name: 'Pohovka pro čekající', look: 'Sametová pohovka v barvě asistentčiny rtěnky. Na stolku vedle ní leží „Golf Revue“ z roku 2016. Jiné časopisy tu nikdy nebyly.' },
        { type: 'coffeeauto', x: 1490, y: 388, label: 'CAFÉ VEDENÍ', name: 'Kávovar vedení', look: 'Kávovar jen pro vedení. Asistentka ho obsluhuje s větší péčí než ředitelův kalendář. Na tlačítku „ESPRESSO“ je otisk rtěnky.' },
        { type: 'plant', x: 1520, y: 660, big: true, name: 'Kytka', look: 'Fíkus asistentky. Jediná zeleň v budově, která je zalévaná podle plánu. Vede si ho Vendula v Outlooku.' },
      ],
    },

    // ===================== 5. PATRO – BOARD =====================
    // Kancelář boardu (vlevo od výtahu v předsíni ředitele, dveře zpět jsou vpravo; otevře se v hlavním questu 4): vypadá jako pánský klub. Pódium s tyčí,
    // reflektory, bar s barmanem, kulečník, stolek s „cukrem“ a sněžné dělo (prázdné, hák na vedlejší úkol).
    // Členové boardu z místnosti nikdy neodcházejí (boardRoam), jen Sýkorová a Holub chodí v pátek na poradu.
    board: {
      name: 'Board · 5. patro – vedení',
      width: 2560,
      dim: 0.12,
      ambience: ['club', 'hvac'],
      // při pařbě sněží „cukr“ přes celou kancelář
      overlay: (c, t, g) => { if (snowOn(g)) Draw.snow(c, t, 2560, 720); },
      wall: { color: '#3a2a33', trim: '#1f161b', wainscot: '#2a1a14' },
      floor: { type: 'carpet', color: '#4a1f2b', color2: '#431c27' },
      objects: [
        { id: 'door_board_ante', type: 'door', x: 2400, y: 300, name: 'Předsíň', sign: 'PŘEDSÍŇ', to: 'boss_ante', verb: 'Jít', color: '#5b3a24' },
        { type: 'stagelights', x: 2040, y: 70, name: 'Reflektory', look: 'Reflektory svítí na pódium. Účet za elektřinu jde z rozpočtu „Wellbeing zaměstnanců“.' },
        { type: 'neon', x: 1740, y: 215, text: 'BOARD', color: '#ff4fd8', flicker: true, name: 'Neon', look: 'Neon „BOARD“. Svítí i v noci. Board ne.' },
        { type: 'bottleshelf', x: 1500, y: 262, name: 'Police s lahvemi', empty: hangover,
          look: (g) => (hangover(g) ? 'Police je skoro prázdná. Zbylo pár převrácených lahví a ta minerálka z roku 2019. Ani ve sněhu ji nikdo neotevřel.' : 'Whisky, koňak, šampaňské a jedna lahev minerálky. Ta je tu od roku 2019. Nikdo ji neotevřel.') },
        { type: 'window', x: 1080, y: 235, blinds: true },
        { type: 'poster', x: 820, y: 225, lines: ['EU DIVERSITY', 'COMPLIANCE', '✔ 2026'], color: '#1f3a5f', accent: '#f2c14e', name: 'Certifikát',
          look: 'Certifikát „EU Diversity Compliance 2026 ✔“. Všechny podmínky splnila jedna osoba. Board tomu říká efektivita.' },
        { type: 'window', x: 560, y: 235, blinds: true },
        { type: 'frame', x: 260, y: 220, name: 'Fotka', look: 'Společná fotka boardu z výroční zprávy. Vlasta stojí uprostřed. Na každé fotce stojí uprostřed.' },
        { type: 'stagepole', x: 2040, y: 470, name: 'Pódium s tyčí', look: 'Pódium s taneční tyčí. Oficiálně „prostor pro kreativní prezentace“. Na tyči visí štítek „Inventární číslo 0001 – majetek vedení“.' },
        { type: 'barcounter', x: 1500, y: 450, name: 'Bar', empty: hangover,
          look: (g) => (hangover(g) ? 'Bar je vypitý do dna. Na pultu leží prázdné lahve a kartička „Happy hour: 8:00–20:00“ je přeškrtnutá. Někdo připsal „24/7“.' : 'Bar. Na pultu kartička „Happy hour: 8:00–20:00“. Pro board.') },
        { type: 'coketable', x: 1940, y: 650, name: 'Skleněný stolek', look: 'Skleněný stolek s bílými čarami a srolovanou bankovkou. „Cukr k inovacím“, jak říká board. Kafe tu přitom nikdo nepije.' },
        { type: 'snowcannon', x: 1340, y: 670, name: 'Sněžné dělo', on: snowOn,
          look: (g) => {
            if (snowOn(g)) return 'Dělo chrlí „cukr“ po celé kanceláři. Board je ve sněhu blahem bez sebe.';
            if (g.f('snow_day')) return 'Sněžné dělo. Zase prázdné. Kancelář ne.';
            g.set('cannon_seen');
            return 'Sněžné dělo s cedulkou „TEAMBUILDING – ZIMNÍ EDICE“. Připojený pytel s bílým práškem (asi cukr) už došel. Je prázdný. Až na bílý prach na dně.';
          },
          onItem: (g, item) => {
            if (!BAGS.includes(item)) return false;
            if (g.f('snow_day')) { g.say('Jedna vánice stačila. Board se z ní bude vzpamatovávat do konce kvartálu.'); return 'keep'; }
            g.set('snow_day', g.day);
            g.say(item === 'pytel_sypani' ? '*nasypeš Rambovo sypání do zásobníku* Dělo zahučí, zakašle… a celou kancelář zasype bílá vánice.'
              : '*vysypeš pytel „cukru“ do zásobníku* Dělo zahučí a celou kancelář zasype bílá vánice.');
            g.toast('V boardu sněží ❄');
            return true;
          } },
        // ráno po pařbě: všude „cukr“, svršky a pomůcky
        { type: 'partymess', x: 760, y: 700, w: 640, h: 110, seed: 3, n: 20, hidden: (g) => !hangover(g) },
        { type: 'partymess', x: 1560, y: 710, w: 560, h: 120, seed: 11, n: 18, hidden: (g) => !hangover(g) },
        { type: 'partymess', x: 2180, y: 600, w: 300, h: 70, seed: 29, n: 9, hidden: (g) => !hangover(g) },
        { type: 'partymess', x: 1080, y: 560, w: 600, h: 40, seed: 41, n: 9, hidden: (g) => !hangover(g) },
        { type: 'pooltable', x: 1060, y: 650, name: 'Kulečník', look: 'Kulečník. Koule jsou pojmenované podle oddělení. Front office je ta bílá: do té se strká nejvíc.' },
        // stoly boardu (zadní řada) a stůl Vlasty (vlevo vzadu v rohu)
        { type: 'chair', x: 1210, y: 520, color: '#1d1d1d', block: false },
        { type: 'desk', x: 1210, y: 480, color: '#3b2418', screen: 'report', mug: '#d4af37', name: 'Stůl CFO', look: 'Stůl CFO. Excel s jedinou buňkou: „EBITDA ↑“. Vedle klávesnice bílý prášek. Cukr, samozřejmě.' },
        { type: 'chair', x: 950, y: 520, color: '#1d1d1d', block: false },
        { type: 'desk', x: 950, y: 480, color: '#3b2418', screen: 'design', lamp: true, name: 'Stůl CMO', look: 'Stůl CMO. Na monitoru prezentace „Brand 2030“. Slajd 1 z 1: logo.' },
        { type: 'chair', x: 690, y: 520, color: '#1d1d1d', block: false },
        { type: 'desk', x: 690, y: 480, color: '#3b2418', screen: 'code', monitors: 2, name: 'Stůl CTO', look: 'Stůl CTO. Dva monitory, na obou spořič obrazovky s logem blockchainu. Nikdo neví, kdy ho naposledy vypnul.' },
        { type: 'chair', x: 430, y: 520, color: '#1d1d1d', block: false },
        { type: 'desk', x: 430, y: 480, color: '#3b2418', screen: 'solitaire', papers: true, name: 'Stůl CSO', look: 'Stůl CSO. Pasiáns a smlouva s Kalous & syn. Na smlouvě jeho podpis. Na pasiánsu taky.' },
        { type: 'sidechair', x: 140, y: 616, color: '#e84393', block: false },
        // stůl Vlasty: po překladu manuálu si z něj hráč vezme dojicí zařízení (vakuovou pumpu)
        { type: 'desk', x: 260, y: 600, color: '#4a2e3a', monOffset: 45, lamp: true, name: 'Stůl Vlasty', verb: 'Prozkoumat',
          onUse: (g) => {
            if (g.f('manual_translated') && !g.f('pump_taken')) {
              g.set('pump_taken'); g.give('dojicka'); g.toast('Získáno: Dojicí zařízení');
              return g.say('Mezi dildy a bičíkem leží vakuová pumpa s hadičkou a přísavkou. Dojicí zařízení. Nebudu domýšlet, co Vlasta dojí normálně.');
            }
            g.say('Stůl Vlasty. Dilda, anální kolíky, bičík a stolní kalendář s fotkami trans modelek. Nejbarevnější stůl v celé firmě. A jediný, u kterého se někdo usmívá.');
          } },
        { type: 'kinkyset', x: 260, y: 601, flip: true },
        { type: 'plant', x: 50, y: 680, big: true, name: 'Palma', look: 'Palma v zlatém květináči. Zalévá se šampaňským. Prý jí to nevadí.' },
      ],
    },

    // ===================== 3. PATRO – ZASEDACÍ =====================
    // Chodba: místnost pohody (vlevo) | výtah | prosklená stěna meetingovky | skleněné dveře | hodiny | rozvrh porad
    meet_hall: {
      name: 'Chodba · 3. patro – zasedací',
      width: 1800,
      ambience: ['hvac'],
      wall: { color: '#e2e6ea', trim: '#c2c9d1' },
      floor: { type: 'carpet', color: '#6a7480', color2: '#636d79' },
      objects: [
        { id: 'door_m_pohoda', type: 'door', x: 190, y: 300, name: 'Místnost pohody', sign: 'POHODA ☺', to: 'pohoda', verb: 'Jít', color: '#d98bb0' },
        { type: 'plant', x: 330, y: 380, name: 'Kytka', look: 'Kytka u místnosti pohody. Usmívá se. Nemá na výběr.' },
        lift('meet_hall', 470),
        { id: 'glass', type: 'glasswall', x: 980, y: 300, shows: 'meeting', label: 'ZASEDACÍ MÍSTNOST', party: (g) => partyToday(g) && g.hour >= 8.9 && g.hour < 10.5,
          name: 'Prosklená stěna', verb: 'Dívat se', look: (g) => {
            const n = g.npcsIn('meeting').length;
            if (partyToday(g) && n) return 'Porada vyššího managementu. Finanční ředitelka tančí na stole, obchodní ředitel pije přímo z lahve a ředitel Vrána diriguje golfovou holí. Tomu se říká „strategická komunikace“.';
            if (n) return 'Za sklem probíhá porada. Všichni kývají. Nikdo neposlouchá. Na flipchartu roste křivka.';
            return 'Prázdná zasedačka. Na flipchartu zůstal graf, který roste. Videokonference pořád hlásí „Nelze se připojit“.';
          } },
        { id: 'door_m_room', type: 'door', x: 1420, y: 300, name: 'Zasedací místnost', sign: 'MEETING', to: 'meeting', verb: 'Jít', color: '#8fb3c9', glass: true,
          locked: (g) => (partyToday(g) && g.hour >= 8.5 && g.hour < 10.5 ? 'Zamčeno. Cedulka: „PORADA VYŠŠÍHO MANAGEMENTU – NERUŠIT, STRATEGIZUJEME“. Zevnitř duní hudba a někdo křičí „SYNERGIE!“.' : false) },
        { type: 'clock', x: 1560, y: 150, name: 'Hodiny', look: (g) => `${g.timeStr}. Hodiny na zasedacím patře jdou přesně. Jediné v budově. Kvůli poradám.` },
        { type: 'noticeboard', x: 1690, y: 245, name: 'Rozvrh porad', look: (g) => `Rozvrh: ÚT briefing · ST brainstorming · ČT retrospektiva · PÁ porada vyššího managementu (jen pro zvané). Vždy v 9:00. Dnes je ${g.dayName.toLowerCase()}.` },
        { type: 'bench', x: 760, y: 600, name: 'Lavička', look: 'Lavička pro ty, kdo přišli pozdě a bojí se vejít.' },
        { type: 'plant', x: 1750, y: 660, big: true },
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
        { type: 'videoconf', x: 880, y: 250, label: 'Nelze se připojit', failed: true, name: 'Videokonference', look: 'Videokonference s IT. Na obrazovce svítí „Nelze se připojit“. Svítí tam od března. Pod tím zamrzlý Radek Šváb uprostřed zívnutí.' },
        { type: 'flipchart', x: 1080, y: 372, name: 'Flipchart', lines: ['POKROK:', '↑ roste', '↑ pořád', '(čeho?)'], chart: true, look: 'Graf, který roste. Osa X: čas. Osa Y: nepopsaná. Všichni jsou s ním spokojení.' },
        { type: 'cooler', x: 1200, y: 350, name: 'Barel s vodou', empty: rainEmpty, onUse: (g) => {
          if (rainEmpty(g)) return g.say('Prázdný. Voda došla v celé budově. Porada pokračuje na sucho.');
          if (g.has('water')) return g.say('Kelímek už mám. Na poradě se voda nepije. Na poradě se voda drží.');
          g.give('water'); g.say('Bublá to. Jediný zvuk na poradě, který dává smysl.');
        } },
        { type: 'chair', x: 470, y: 470, color: '#3b4a5a' }, { type: 'chair', x: 640, y: 470, color: '#3b4a5a' }, { type: 'chair', x: 810, y: 470, color: '#3b4a5a' },
        { type: 'table', x: 640, y: 560, w: 460, laptop: true, name: 'Zasedací stůl', look: 'Stůl pro dvanáct lidí. Sedí tu čtyři a mluví jeden.' },
        { type: 'plant', x: 60, y: 660, big: true },
      ],
    },

    // Navrátilova dílna (údržba): z chodby před IT (suterén). Zavirovaný počítač, jehličková tiskárna, ponk, lednice s pivem, basy a harampádí.
    kumbal: {
      name: 'Údržba · Navrátilova dílna · suterén',
      width: 1600,
      flicker: true,
      dim: 0.16,
      ambience: ['hvac', 'drip', 'fridge'],
      wall: { color: '#9a958a', trim: '#6d6a62' },
      floor: { type: 'tiles', color: '#7a776f', color2: '#726f68' },
      // zleva: dveře | regál | stůl s počítačem a jehličkovou tiskárnou | regál | ponk s nářadím | lednice s pivem | regál se zářivkami; na zemi stůl, bedna, basy a harampádí
      objects: [
        { id: 'door_k_hall', type: 'door', x: 160, y: 300, name: 'Chodba', sign: 'CHODBA', to: 'it_hall', verb: 'Jít', color: '#6b6f76', open: true },
        { type: 'shelving', x: 300, y: 450, seed: 3, name: 'Regál s materiálem', look: 'Plechovky barvy, klubka kabelů a sklenice se šroubky, které nepasují k ničemu. Zářivky tu nejsou.' },
        { type: 'calendar', x: 460, y: 250, name: 'Kalendář', look: 'Kalendář s auty. A se slečnami na autech. Rok 2019. Nikdo ho nepřetočil, protože nikdo nechtěl.' },
        { type: 'sign', x: 640, y: 170, w: 260, text: 'ZÁKAZ KOUŘENÍ', color: '#c0392b', name: 'Cedule', look: '„ZÁKAZ KOUŘENÍ“. Pod cedulí je popelník. Plný.' },
        { type: 'cobweb', x: 1560, y: 108 },
        { id: 'kumbal_shelf', type: 'shelving', x: 1480, y: 450, seed: 5, label: 'ZÁŘIVKY', name: 'Regál s materiálem', verb: 'Prohledat', onUse: (g) => {
          if (g.f('q_deal') === 1 && g.f('bulb_task') && !g.f('bulb_ordered')) {
            g.set('bulb_shelf_checked');
            return g.say('Hadry, kladívko, 40 rolí izolepy na servery… Zářivky došly. Na prázdné krabici stojí fixou: „ZÁŘIVKY – OBJEDNAT (Navrátil)“.');
          }
          g.say('Hadry, kladívko, 40 rolí izolepy na servery a krabice nadepsaná „ZÁŘIVKY“. Prázdná.');
        } },
        { type: 'chair', x: 590, y: 510, color: '#555', block: false },
        { id: 'navratil_desk', type: 'desk', x: 660, y: 470, w: 300, crt: true, monOffset: -70, screen: 'dos', papers: true, mug: '#7a5236', name: 'Počítač údržby', verb: 'Počítač', pc: 'navratil' },
        // jehličková tiskárna stojí na stole vedle počítače (elev = výška desky)
        { id: 'dotprinter', type: 'dotprinter', x: 740, y: 471, elev: 57, h: 175, block: false, name: 'Jehličková tiskárna', verb: 'Použít', paper: (g) => g.f('invoice_printed') && !g.f('invoice_taken'),
          onUse: (g) => {
            if (g.f('invoice_printed') && !g.f('invoice_taken')) {
              g.set('invoice_taken'); g.give('invoice');
              return g.say('Z jehličkové tiskárny vyjela faktura. Ještě voní horkým plastem a rokem 1994. Super, objednávka pouze s platbou předem. Tak teď to ještě někdo musí zaplatit.');
            }
            g.say('Jehličková tiskárna. Rachotí jako kulomet, i když netiskne.');
          } },
        { type: 'shelving', x: 905, y: 450, seed: 8, name: 'Regál s nářadím', look: 'Kufry s nářadím, izolepa a krabice „DROBNÝ MATERIÁL“. Drobný materiál je tu hlavně prach.' },
        { type: 'workbench', x: 1110, y: 470, name: 'Ponk s nářadím', look: 'Ponk se svěrákem, rozebraným zdrojem a pájkou. Na děrované desce visí kladivo, klíče, pilka a kleště. Šroubovák chybí, zbyl po něm jen obrys fixou.' },
        { type: 'fridge', x: 1320, y: 470, beer: true, name: 'Lednice', look: 'Prosklená lednice narvaná pivem. Na dvířkách cedulka: „CHLAZENÍ ZÁŘIVEK“. Zářivky v ní nejsou ani jedna.',
          onUse: (g) => g.say('Sáhnout Navrátilovi na pivo? To bych v téhle budově dlouho nepřežil.') },
        { type: 'table', x: 380, y: 630, w: 220, name: 'Stůl', look: 'Stůl s rozebranými zdroji, svačinou a jedním šroubkem, který nikam nepatří.' },
        { type: 'junk', x: 760, y: 670, name: 'Rozbité počítače', look: 'Rozbité počítače „na díly“. Díly z nich nikdo nikdy nevzal. Ony z nich taky nikdy nic nevzaly.' },
        { type: 'toolbox', x: 990, y: 650, hidden: (g) => repairing(g), screwdriver: false, name: 'Bedna s nářadím', look: 'Navrátilova bedna s nářadím. Na víku fixou: „NESAHAT – NAVRÁTIL“. Radši nesahám.' },
        { type: 'crate', x: 1210, y: 650, w: 90, stack: 3, bottles: true, label: 'PIVO', name: 'Basy piva', look: 'Tři basy na sobě. Prázdné. Plné jsou v lednici, prázdné se tu skladují „pro případ zálohy“.' },
        { type: 'scrap', x: 1450, y: 660, name: 'Harampádí', look: 'Pneumatika, dopravní kužel, převrácená kancelářská židle, plechovky barvy a větrák z doby, kdy tu byla státní tiskárna. Všechno „se ještě může hodit“.' },
      ],
    },

    // ===================== 3. PATRO – MÍSTNOST POHODY =====================
    // Happiness manažerka: dvouhodinový pohovor plný motivačních citátů srazí stres
    pohoda: {
      name: 'Místnost pohody · 3. patro',
      width: 1280,
      ambience: ['hvac', 'lobby'],
      wall: { color: '#f6e3ec', trim: '#e3bfd0' },
      floor: { type: 'carpet', color: '#b9a3c9', color2: '#b29bc3' },
      objects: [
        { id: 'door_p_hall', type: 'door', x: 170, y: 300, name: 'Chodba', sign: 'CHODBA', to: 'meet_hall', verb: 'Jít', color: '#c9a0b8' },
        { type: 'poster', x: 400, y: 225, lines: ['KAŽDÝ DEN', 'je příležitost', '(povinná)'], color: '#e84393', name: 'Plakát', look: '„KAŽDÝ DEN JE PŘÍLEŽITOST.“ Menším písmem: „Příležitost není důvod k přesčasu. Přesčas je důvod k příležitosti.“' },
        { type: 'window', x: 640, y: 235 },
        { type: 'poster', x: 880, y: 225, lines: ['ÚSMĚV', 'je zdarma', '(prémie ne)'], color: '#00b894', name: 'Plakát', look: '„ÚSMĚV JE ZDARMA.“ Prémie ne. To už plakát neříká, ale myslí si to.' },
        { type: 'certificate', x: 1100, y: 215, label: 'HAPPINESS', name: 'Certifikát', look: 'Certifikát „Happiness Manager – Level 3“. Kurz trval víkend. Štěstí trvá déle. Prý.' },
        { type: 'plant', x: 310, y: 420, big: true, name: 'Kytka', look: 'Umělá kytka. „Živá by se tu stresovala,“ vysvětluje cedulka.' },
        { type: 'sofa', x: 560, y: 470, color: '#e8a0bf', name: 'Pohovka štěstí', look: 'Růžová pohovka. Kdo si na ni sedne, musí se usmívat. Stojí to v řádu místnosti.' },
        { type: 'chair', x: 900, y: 510, color: '#e84393', block: false },
        { type: 'desk', x: 900, y: 470, papers: true, mug: '#fd79a8', screen: 'work', name: 'Stůl happiness manažerky', look: 'Diář s nálepkami, aroma difuzér a kartičky s citáty. Jedna je vzhůru nohama: „Úspěch je jen neúspěch, který to nevzdal.“' },
        { type: 'cooler', x: 1190, y: 430, name: 'Voda s okurkou', look: 'Barel s vodou, ve které plave okurka. „Detox.“ Okurka tu plave od března.' },
        { type: 'plant', x: 60, y: 660, big: true },
      ],
    },

    // ===================== 4. PATRO – ÚČTÁRNA =====================
    // Účtárna: regály se šanony až do stropu, schůdky, děrnoštítkový počítač, papíry a účtenky všude po zemi,
    // čtyři stoly vpředu (účetní sedí u počítačů a hekticky pracují) a bankovní trezor s očním skenerem vpravo.
    ucetni: {
      name: 'Účtárna · 4. patro',
      width: 2000,
      ambience: ['hvac', 'keyboards'],
      wall: { color: '#e6dccb', trim: '#c4b597' },
      floor: { type: 'carpet', color: '#7d7466', color2: '#766d60' },
      objects: [
        lift('ucetni', 170),
        { type: 'poster', x: 298, y: 225, lines: ['PŘESNOST', 'na haléř', '(ručně)'], color: '#2c3e50', name: 'Plakát', look: '„PŘESNOST NA HALÉŘ“. Haléře se zrušily v roce 2008. Účtárna to ještě nezaregistrovala.' },
        { type: 'clock', x: 780, y: 150, name: 'Hodiny', look: 'Hodiny v účtárně. Každá ručička ukazuje jiný měsíc uzávěrky.' },
        { type: 'certificate', x: 1525, y: 215, label: 'BEZ CHYBY', name: 'Certifikát', look: '„Rok bez jediné chyby – 1997“. Od té doby se nic nekontrolovalo, aby se to nepokazilo.' },
        { id: 'vault_door', type: 'vault', x: 1730, y: 300, name: 'Trezor', verb: 'Otevřít',
          onUse: (g) => { g.set('vault_seen'); g.say('Bankovní trezor. Kolo se nepohne ani o milimetr. Otvírá se jen přes oční skener vedle.'); } },
        { id: 'vault_scanner', type: 'eyescanner', x: 1885, y: 262, name: 'Oční skener', verb: 'Podívat se do skeneru',
          onUse: (g) => { g.set('vault_seen'); g.say('*pípnutí* „SÍTNICE NEROZPOZNÁNA. Přístup mají jen oprávněné oči.“ Moje oči oprávněné nejsou. Ani trochu.'); } },
        { type: 'binders', x: 455, y: 392, label: 'FAKTURY 2003–2009', name: 'Regál se šanony', look: 'Šanony „Faktury přijaté 2003“ až „Faktury přijaté 2009 – nezaúčtované – NEOTVÍRAT“. Mezi nimi kalendář z roku 2011.' },
        { type: 'stepladder', x: 548, y: 430, name: 'Schůdky', look: 'Dřevěné schůdky k horním šanonům. Na nejvyšším schůdku cedulka: „NESTOUPAT – BOZP“. Jinak se k horním šanonům dostat nedá.' },
        { type: 'binders', x: 640, y: 392, label: 'FAKTURY – ???', name: 'Regál se šanony', look: 'Šanony popsané „???“, „??? II“ a „??? – OPRAVA“. Tohle je asi ta kreativní část účetnictví.' },
        { id: 'punchcard', type: 'punchcard', x: 935, y: 400, name: 'Počítač na děrné štítky', verb: 'Použít',
          onUse: (g) => g.say('Děrnoštítkový počítač z roku 1974. Účtárna na něm dodnes přepočítává mzdy. Jednou za kvartál. Trvá to kvartál. Když někdo upustí krabici štítků, mají všichni stejný plat.') },
        { type: 'binders', x: 1140, y: 392, label: 'ÚČTENKY', name: 'Regál se šanony', look: 'Šanony s účtenkami. Účtenky jsou vyblednuté do bíla. Účetní tvrdí, že to je kvůli světlu. Ve sklepě by to prý bylo stejné.' },
        { type: 'binders', x: 1310, y: 392, label: 'NEZAÚČTOVÁNO', name: 'Regál se šanony', look: 'Regál „NEZAÚČTOVÁNO“. Je ze všech nejplnější a pořád roste. Jako jediná věc ve firmě.' },
        { type: 'stepladder', x: 1405, y: 430 },
        { type: 'crate', x: 1525, y: 470, w: 90, stack: 2, label: 'ÚČTENKY 2019', name: 'Krabice s účtenkami', look: 'Krabice „ÚČTENKY 2019 – ZAÚČTOVAT DO 2020“. Zaúčtovat do 2020. Hm.' },
        // stoly vepředu: Marcela, Jiřina, Hana, Boban (účetní sedí zády k hráči u počítačů)
        { type: 'chair', x: 460, y: 580, color: '#7a5236', block: false },
        { type: 'desk', x: 460, y: 540, papers: true, mug: '#e84393', screen: 'report', name: 'Stůl účetní', look: 'Krabička od oběda. Treska. To vysvětluje leccos.' },
        { type: 'abacus', x: 420, y: 541 },
        { type: 'chair', x: 780, y: 580, color: '#7a5236', block: false },
        { type: 'desk', x: 780, y: 540, papers: true, mug: '#9b59b6', screen: 'report', name: 'Stůl účetní', look: 'Na monitoru tabulka. Na stole počítadlo, kterým se ta tabulka kontroluje.' },
        { type: 'abacus', x: 740, y: 541 },
        { type: 'chair', x: 1100, y: 580, color: '#7a5236', block: false },
        { type: 'desk', x: 1100, y: 540, papers: true, mug: '#c0392b', screen: 'report', name: 'Stůl účetní', look: 'Kalkulačka s páskou, počítadlo a tři razítka. Razítko „PROPLACENO“ je nejméně opotřebované.' },
        { type: 'abacus', x: 1060, y: 541 },
        { type: 'chair', x: 1420, y: 580, color: '#2c3e50', block: false },
        { type: 'desk', x: 1420, y: 540, w: 200, papers: true, screen: 'work', name: 'Bobanův stůl', look: 'Bobanův stůl. Jediný stůl v účtárně, na kterém se reálně něco děje.' },
        { type: 'paperstack', x: 1370, y: 541 },
        { id: 'boban_mug', type: 'hotspot', x: 1480, y: 541, w: 40, h: 120, name: 'Bobanův hrnek', look: 'Hrnek s čajem. Místo sáčku z něj visí šňůrka od tamponu. Boban ho občas zamíchá, vytáhne a zase ponoří.' },
        // všude papíry a účtenky
        { type: 'papers', x: 320, y: 660, n: 9, name: 'Papíry', look: 'Archy papírů a účtenky. Kdyby se to všechno sebralo, účtárna by musela přiznat, že něco chybí.' },
        { type: 'papers', x: 620, y: 692, n: 7 },
        { type: 'papers', x: 940, y: 640, n: 8, name: 'Účtenky', look: 'Účtenka z benzinky z roku 2014: „káva, 2× párek, nafta 0,3 l“. Někdo na ni napsal „SCHVÁLENO?“.' },
        { type: 'papers', x: 1260, y: 700, n: 9 },
        { type: 'papers', x: 1590, y: 650, n: 8, name: 'Papíry', look: 'Faktura od firmy, která podle razítka neexistuje. Proplacená třikrát.' },
        { type: 'papers', x: 1850, y: 690, n: 6 },
        { type: 'papers', x: 620, y: 600, n: 4 },
        { type: 'papers', x: 1260, y: 610, n: 5 },
        { type: 'plant', x: 1960, y: 660, big: true, name: 'Kytka', look: 'Kytka v účtárně. Zalévaná přesně podle rozpisu. Na mililitry. Jediná věc tady, která sedí.' },
      ],
    },

    // ===================== SUTERÉN (−1) =====================
    // Chodba před IT: výtah (vlevo) | úklid (zamčeno, klíč má Božena) | nápis | údržba | krabice se starým HW |
    // dveře IT se skenerem | vzduchotechnika s kolenem | kaktusy s kamerou (vpravo)
    it_hall: {
      name: 'Chodba před IT kanceláří · sklep',
      width: 1800,
      ambience: ['vent', 'robovac', 'fluoro'],
      flicker: true,
      dim: 0.22,
      wall: { color: '#8d9093', trim: '#5f6266' },
      floor: { type: 'tiles', color: '#6f7377', color2: '#676b6f' },
      objects: [
        lift('it_hall', 170),
        { type: 'cobweb', x: 60, y: 108, name: 'Pavučina', look: 'Pavučina přes půl rohu. Pavouk tu pracuje déle než většina IT. A víc.' },
        { type: 'bin', x: 300, y: 392, name: 'Koš', look: 'Plechovky od energiťáků a jedna od piva. Ta je asi z „krizového meetingu“.' },
        // úklidová komora: zamčená, dokud hráč nedostane klíč od Boženy (vybrat klíč v inventáři a použít na dveře)
        { id: 'door_h_uklid', type: 'door', x: 430, y: 300, name: 'Úklidová komora', sign: 'ÚKLID', to: 'uklid', verb: 'Jít', color: '#4a7a5a',
          locked: (g) => (g.f('uklid_open') ? false : g.has('uklid_key') ? 'Zamčeno. Klíč od paní Boženy by sem měl pasovat.' : 'Zamčeno. Na dveřích cedulka: „ÚKLID – klíče má paní Božena. A nedá je.“'),
          onItem: (g, item) => {
            if (item !== 'uklid_key') return false;
            if (g.f('uklid_open')) { g.say('Už je odemčeno.'); return 'keep'; }
            g.set('uklid_open'); g.sfx('door');
            g.say('Klíč zarachotí a zámek povolí. Klíč nechávám v zámku, Božena si ho vyzvedne. Ona si vyzvedne všechno.');
            return true;
          } },
        { type: 'scratch', x: 625, y: 262, text: 'Nechť tě Síla provází', name: 'Vyškrábaný nápis', look: 'Do omítky někdo vyškrábal „Nechť tě Síla provází“ a vedle světelný meč. Podle rukopisu Kája. Podle data 1999, fronta na premiéru.' },
        { type: 'camera', x: 625, y: 110, pir: true, name: 'Kamera s čidlem', look: 'Kamera a PIR čidlo. Čidlo pípne pokaždé, když se pohneš. A někdy i když ne.' },
        // dílna údržby: zamčená, dokud hráč v questu 3 nehledá zářivky (bulb_task)
        { id: 'door_h_kumbal', type: 'door', x: 820, y: 300, name: 'Údržba', sign: 'ÚDRŽBA', to: 'kumbal', verb: 'Jít', color: '#7f8790',
          open: (g) => !!g.f('bulb_task'), // odemčená dílna je otevřená dokořán
          // quest 3: Navrátil opravuje počítač na personálním (dokud IT nepotřebuje zářivku)
          note: (g) => (navratilAway(g) ? 'Jsem na|personálním|– Navrátil' : null),
          locked: (g) => (g.f('bulb_task') ? false
            : navratilAway(g) ? 'Zamčeno. Na dveřích visí papírek: „Jsem na personálním – Navrátil“.'
            : g.npcRoom('navratil') === 'kumbal' ? 'Zamčeno. Zevnitř je slyšet rádio a pájení. Cedulka: „ÚDRŽBA – nepovolaným vstup zakázán. Povolaným taky.“'
            : 'Zamčeno. Cedulka: „ÚDRŽBA – nepovolaným vstup zakázán. Povolaným taky.“') },
        { type: 'hwboxes', x: 1040, y: 412, name: 'Krabice se starým hardwarem', look: 'Dvě krabice: grafické karty z let 2014–2017, klubko kabelů, klávesnice bez Enteru a myš na kuličku. Fixou: „NEVYHAZOVAT – K.“. Kája tvrdí, že až se vrátí doba VGA, budou za to peníze.' },
        { type: 'poster', x: 1230, y: 230, lines: ['POZOR', 'Objekt střežen', 'vysavačem'], color: '#b71c1c', name: 'Cedule', look: '„POZOR – OBJEKT STŘEŽEN VYSAVAČEM“. Pod tím menším písmem: „Vysavač je ozbrojen. Mina je skutečná. (Není.)“' },
        { type: 'camera', x: 1290, y: 110, flip: true, name: 'Kamera', look: 'Kamera míří přímo na tebe. Druhá vykukuje z kaktusů. Třetí je u vzduchotechniky. Čtvrtou nevidíš, ale ona tebe ano.' },
        // po zapálení kartonu ve ventilaci (alternativní cesta do IT) jsou dveře ten den dokořán a valí se z nich dým
        { id: 'door_it', type: 'door', x: 1400, y: 300, name: 'IT oddělení', sign: 'IT · NEKLEPAT', to: 'it_office', verb: 'Jít', color: '#3b4a5a',
          open: itSmoking, smoke: itSmoking,
          locked: (g) => (itAway(g) ? 'Zamčeno. Na dveřích visí lísteček: „Jsme na teambuildingu.“ Paráda. Tak to si budu muset poradit sám.'
            : g.f('it_door_open') ? false : 'Zamčeno. Za dveřmi je slyšet smích a cvakání klávesnic. Cedulka: „NEKLEPAT. NAPIŠTE TICKET.“') },
        // lísteček na dveřích, dokud je IT na teambuildingu (zmizí, až hráč najde poptávku)
        { id: 'it_note', type: 'note', x: 1400, y: 205, lines: ['Jsme na', 'teambuildingu.'], hidden: (g) => !itAway(g), name: 'Lísteček na dveřích', verb: 'Přečíst',
          look: '„Jsme na teambuildingu.“ …Paráda. Tak to si budu muset poradit sám.' },
        // skener obličeje: fotku šéfa IT je potřeba vybrat v inventáři a použít na skener
        { id: 'scanner', type: 'scanner', x: 1515, y: 250, name: 'Skener obličeje', verb: 'Použít', dialog: 'scanner', open: (g) => g.f('it_door_open'),
          onItem: (g, item) => {
            if (item !== 'photo') return false;
            if (g.f('it_door_open')) { g.say('Dveře jsou otevřené. Radkovi už stačilo.'); return 'keep'; }
            g.set('scanner_tried'); g.set('it_door_open'); g.set('it_door_by', 'photo'); g.sfx('scanOk');
            g.toast('Dveře do IT odemčeny 🔓');
            g.say('SKENUJI… VÍTEJTE, RADKU. MÁTE 4 812 NEVYŘEŠENÝCH TICKETŮ. *cvak* Fotku si terminál nechal. Asi ji má rád.');
            return true;
          } },
        { type: 'ductelbow', x: 1610, y: 300, name: 'Vzduchotechnika', onUse: (g) => {
          g.say('Vzduchotechnika z IT. Hučí, fouká a voní pizzou. Šipka ukazuje kamsi ven.');
        } },
        { type: 'cacti', x: 1700, y: 410, name: 'Mexické kaktusy', look: 'Saguaro, opuncie a kulatý kaktus s červeným květem v truhlíku s mexickým vzorem. Mezi nimi vykukuje kamera. Kaktusy prý zalévá Vítek. Pivem.' },
        { type: 'cobweb', x: 1760, y: 108 },
        { id: 'robovac', type: 'robovac', x: 900, y: 570, range: 240, block: false, name: 'Robotický vysavač', look: 'Robotický vysavač s „minou“ z kartonu a izolepy. Nápis: „DÁLKOVĚ OVLÁDÁNO – IT“. Projel ti po botě. Bum.' },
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
        // vchod uprostřed: vlevo stoly Švába a Káji s vitrínou, vpravo bazalka, Mirek, serverovna a těžba
        { id: 'door_i_hall', type: 'door', x: 950, y: 300, name: 'Chodba', sign: 'CHODBA', to: 'it_hall', verb: 'Jít', color: '#3b4a5a' },
        { type: 'poster', x: 110, y: 225, lines: ['NEPTEJ SE', '(ale napiš', 'ticket)'], color: '#111111', name: 'Plakát', look: '„NEPTEJ SE (ale napiš ticket)“. Pod tím menším písmem: „(ticket nečteme)“.' },
        { type: 'whiteboard', x: 520, y: 255, w: 180, name: 'Tabule ze sprintu', lines: ['SPRINT 47', '- refaktor refaktoru', '- meeting o meetinzích', 'DEADLINE: VČERA'], look: 'Tabule, kterou sem snesli z front office. Na tabuli někdo dopsal: „Pomoc“. Pak to někdo jiný přeškrtl.' },
        { type: 'vent', x: 290, y: 200, name: 'Ventilační mřížka', look: 'Ventilace. Hučí jako startující letadlo a voní jako pizza z minulého týdne.' },
        // prosklená vitrína: síň slávy IT (podprsenka přibude po Kájově sázce)
        { id: 'vitrine', type: 'vitrine', x: 760, y: 300, trophy: (g) => g.f('bra_deal'), name: 'Vitrína trofejí IT', verb: 'Prohlédnout',
          look: (g) => (g.f('bra_deal')
            ? 'Síň slávy IT: kšiltovka s logem, sluchátka, trofej z fotbálku, vstupenka na vánoční večírek 2019, reklamní flashka, diplom „za účast na teambuildingu“, politá klávesnice, myš z roku 1998, poslední funkční toner. A na čestném místě nově podprsenka s cedulkou „V. 2026 (údajně)“. Kája ji každé ráno zdraví.'
            : 'Síň slávy IT: kšiltovka s logem, sluchátka, trofej z turnaje ve fotbálku, vstupenka na vánoční večírek 2019, reklamní flashka, diplom „za účast na teambuildingu“, klávesnice, do které ředitel vylil kafe, myš z roku 1998 a poslední funkční toner. Na spodní polici prázdné místo s cedulkou „REZERVOVÁNO – SÁZKA S ÚČTÁRNOU“.') },
        { type: 'clock', x: 1070, y: 150, name: 'Hodiny', look: 'Hodiny jdou o dvě hodiny pozadu. Nikomu tady to nevadí. Denní světlo tu stejně nikdo neviděl.' },
        { type: 'poster', x: 1330, y: 228, w: 112, lines: ['STAR WARS', 'May the uptime', 'be with you'], color: '#000000', accent: '#f2c14e', name: 'Plakát Star Wars', look: 'Plakát Star Wars s podpisem „Kája, 1999, fronta na premiéru“. Je to nejcennější věc v budově. Pojištěný je líp než servery.' },
        { type: 'sign', x: 1640, y: 150, w: 200, text: 'SERVEROVNA', color: '#2c3e50', name: 'Cedule', look: '„SERVEROVNA – VSTUP JEN PRO OPRÁVNĚNÉ“. Oprávnění jsou všichni, kdo mají žízeň.' },
        { type: 'chair', x: 330, y: 510, color: '#222', block: false },
        { type: 'desk', x: 330, y: 470, w: 250, monitors: 3, screen: ['code', 'code', 'work'], mug: '#333', papers: true, name: 'Stůl vedoucího IT', verb: 'Počítač', pc: 'ondra', look: 'Tři monitory. Na jednom běží kód, na druhém kód a na třetím stream o kódu. Pod stolem čtyři prázdné hrnky a jedna ponožka.' },
        { type: 'chair', x: 680, y: 510, color: '#7a1f1f', block: false },
        { type: 'desk', x: 680, y: 470, monitors: 2, screen: ['solitaire', 'code'], toy: true, papers: true, name: 'Stůl Káji', verb: 'Počítač', pc: 'kaja', look: 'Figurky z Pána prstenů, tři energiťáky a na tapetě fotka vitríny s trofejemi. Kája se na ni dívá častěji než do ticketů.' },
        { type: 'chair', x: 1330, y: 560, color: '#1f3a5f', block: false },
        { type: 'desk', x: 1330, y: 520, screen: 'code', mug: '#3ddc84', name: 'Stůl Mirka', verb: 'Počítač', pc: 'mirek', look: 'Monitor s chatem s AI. Poslední zpráva: „Napiš mi odpověď pro uživatele, ať to vypadá, že jsem se snažil.“' },
        { type: 'server', x: 1560, y: 380, name: 'Server', look: 'Server „PROD-02“. PROD-01 se ztratil při stěhování z front office. Tenhle je pro jistotu přilepený lepší izolepou.' },
        { type: 'server', x: 1640, y: 380, name: 'AI server', look: 'Cedulka „AI – NEVYPÍNAT. Dělá za nás 80 % práce. Zbylých 20 % taky.“' },
        { type: 'server', x: 1720, y: 380 },
        { type: 'crate', x: 1600, y: 480, w: 80, bottles: true, label: 'PIVO', name: 'Basa piva', look: 'Basa piva v serverovně. Na faktuře stojí „chlazení serverů“. Servery se chladí pivem, pivo se chladí servery. Uzavřený ekosystém.' },
        { type: 'crate', x: 1710, y: 480, w: 80, bottles: true, label: 'PIVO', name: 'Další basa piva', look: 'Druhá basa. Prázdná. Na boku fixou: „Incident 14. 2. – vyřešeno“.' },
        { type: 'miner', x: 1830, y: 380, name: 'Těžební rig', look: 'Dvacet grafických karet ve dvou řadách. Těží bitcoiny za firemní elektřinu. Na faktuře je to vedeno jako „vytápění suterénu“.' },
        { type: 'growbox', x: 1110, y: 380, lit: (g) => g.f('q_deal') !== 1 || g.f('bulb_fixed'), name: 'Skříň s fialovým světlem', look: 'Ze skříně prosvítá fialové světlo. Cedulka: „BAZALKA“. Bazalka takhle nevoní. Ani takhle neroste.' },
        { type: 'junk', x: 1720, y: 660, name: 'Stará technika', look: 'Hřbitov techniky: CRT monitory, klávesnice bez kláves a počítač s nálepkou „Stážista č. 7 – nevyhazovat“.' },
        { type: 'junk', x: 840, y: 700, block: false },
        { type: 'sofa', x: 160, y: 650, color: '#3a3f47', name: 'Gauč', look: 'Gauč s otiskem ajťáka, dvěma polštáři a jednou ponožkou. Druhá je pod stolem vedoucího IT. Tady se „monitoruje“.' },
        { id: 'pingpong', type: 'pingpong', x: 560, y: 640, name: 'Pingpongový stůl', verb: 'Zahrát si', onUse: (g) => {
          if (g.f('it_hostile')) return g.say('Kája přikryje pálky rukou: „Udavači nehrajou.“');
          if (g.f('pingpong_day') === g.day) return g.say('Jedna hra denně stačí. Mirek pořád trvá na tom, že ten poslední míček byl „mimo protokol“.');
          g.set('pingpong_day', g.day); g.advance(10); g.mod('energy', -3);
          g.say('Deset minut pingpongu s Mirkem. Prohraješ 11:3. Mirek se u každého bodu ptá AI, jestli platí.');
        } },
        { type: 'pizzabox', x: 330, y: 670, n: 4, name: 'Krabice od pizzy', look: 'Sedm krabic od pizzy. V jedné je pizza. Nikdo neví ve které a nikdo to nechce zjistit.' },
        { type: 'pizzabox', x: 1470, y: 650, n: 2 },
        { type: 'bin', x: 1200, y: 580, name: 'Koš', look: 'Koš přetéká plechovkami, kabely a jedním vyřešeným ticketem z roku 2017. Zarámovat.' },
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
        { type: 'bin', x: 1040, y: 470, name: 'Kbelík', look: 'Kbelík na vytírání. Mop si paní Božena nosí s sebou, kbelík tu nechává. Prý ho nikdo neukradne. Kbelík je jediná věc v budově, kterou nikdo nechce.' },
      ],
    },

    // ===================== ZA BUDOVOU =====================
    // Servisní ulička: z kuřárny (vlevo) k vyústění ventilační šachty ze sklepa (IT)
    ulicka: {
      name: 'Servisní ulička za budovou',
      width: 1920,
      ambience: ['outdoor', 'ventout'],
      outdoor: true,
      wall: { color: '#8e5338', trim: '#6d6d6d', bricks: true },
      floor: { type: 'tiles', color: '#7d8186', color2: '#767a7f' },
      objects: [
        { id: 'door_ul_kurarna', type: 'fencegate', x: 200, y: 300, name: 'Zpět do kuřárny', label: 'KUŘÁRNA', to: 'kurarna', verb: 'Jít' },
        { type: 'pipes', x: 470, y: 290, name: 'Trubky', look: 'Trubky vedou ze země do zdi a zase do země. Nikdo neví proč. Ani trubky.' },
        { type: 'sign', x: 900, y: 160, w: 240, text: 'VZDUCHOTECHNIKA', color: '#7f8c8d', name: 'Cedule', look: '„VZDUCHOTECHNIKA – NEZAKRÝVAT“. Pod tím někdo fixou nakreslil smajlíka. Smutného.' },
        { id: 'ventout', type: 'ventout', x: 700, y: 440, name: 'Vyústění ventilační šachty', verb: 'Prozkoumat', dialog: 'ventout', smoke: (g) => g.f('it_smoke'), card: (g) => g.f('cardboard_in') && !g.f('it_smoke'),
          // karton (a pak zapalovač) se používá z inventáře: vybrat předmět a kliknout na vyústění
          onItem: (g, item) => {
            if (item === 'cardboard') {
              if (g.f('cardboard_in')) return false;
              g.set('saw_ventout'); g.set('cardboard_in');
              g.say('Karton zapadl do rámu vyústění. Sedí tam, jako by tam vždycky patřil.');
              return true;
            }
            if (item === 'lighter') {
              if (!g.f('cardboard_in') || g.f('it_smoke')) { g.say(g.f('it_smoke') ? 'Už se z toho kouří dost.' : 'Zapálit holé vyústění? To by hořela jen lepicí páska.'); return 'keep'; }
              lightCardboard(g);
              g.say('Karton chytne. Ventilace funguje obráceně, jako všechno v téhle firmě, a kouř nasaje dovnitř. Zpod země se ozve siréna a výkřik: „Vyvětrat! Bod tři!“');
              return 'keep';
            }
            return false;
          } },
        { type: 'plant', x: 60, y: 660, name: 'Plevel', look: 'Plevel. Roste tu z kondenzátu z ventilace. Je to nejzdravější rostlina ve firmě.' },
        // plošina umývačů oken (vpravo od šachty): na střechu jen s osvědčením („Obchodník s deštěm“)
        { type: 'sign', x: 1250, y: 160, w: 280, text: 'POZOR – PRÁCE VE VÝŠKÁCH', color: '#e67e22', name: 'Cedule', look: '„POZOR – PRÁCE VE VÝŠKÁCH“. Poslední práce ve výškách tu proběhla předloni.' },
        { id: 'ul_gondola', type: 'gondola', x: 1560, y: 470, to: 'strecha', verb: 'Nastoupit', name: 'Plošina umývačů oken',
          locked: (g) => (g.f('gondola_ok') ? false
            : g.npcRoom('umyvac1') === 'ulicka' ? 'Sotva šlápnu na plošinu, ozve se: „Hej! Bez osvědčení ani krok!“'
            : 'Plošina je zamčená řetězem. Cedulka: „POUZE PRO PROŠKOLENÉ OSOBY“.') },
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
    // Zhruba třetina lidí chodí už v 7:00 (Dana, Ludmila, Navrátil, Božena), ostatní v 8:00.
    // V 17:00 odejdou tři čtvrtiny lidí. Déle zůstávají jen Dušan a Navrátil (18:00), Radim (18:30),
    // Sam a Božena (19:00) a vedoucí IT Šváb (20:00). Rozvrh skládá funkce workday() – viz nahoře.
    ludmila: {
      smoker: false, stinkRefuse: '*zacpe si nos formulářem* Vy táhnete jako kuřárna. Vraťte se, až vyvětráte. Zapíšu si to.',
      name: 'Ludmila Zahořklá', role: 'HR recruiter', dialog: 'ludmila',
      refuse: ['Pro vás tu nejsem. Formulář na stížnost je na nástěnce.', '*ostentativně si nasadí brýle a čte*'],
      look: { skin: '#efc3a4', hair: '#9b8a7a', hairStyle: 'bun', glasses: '#444', shirt: '#8a6f9e', skirt: '#4a4a5a', legs: '#3b3b45', shoes: '#3b2a1f' },
      speed: 110,
      // při drbech o Dušanovi odběhne na hodinu do kuchyňky
      schedule: windowed(workday({
        day: [{ at: 7, room: 'hr', x: 680, y: 470 }, { at: 12, room: 'kitchen', x: 780, y: 500 }, { at: 13, room: 'hr', x: 680, y: 470 }],
        meet: { x: 560, y: 440 },
      }), gossipWin({ room: 'kitchen', x: 760, y: 520 })),
    },
    // vedoucí IT Radek Šváb (dřív „ajťák Ondra“; id zůstává kvůli uloženým hrám). Vypadá jako na portrétu na recepci.
    ajtak: {
      smoker: false,
      name: 'Radek Šváb', role: 'Vedoucí IT', dialog: 'ajtak',
      onItem: itOnItem('ajtak'),
      look: { skin: '#f0c8a0', hair: '#3b2a1f', hairStyle: 'short', shirt: '#2d2d2d', pants: '#222', glasses: true, headphones: '#d63031', shoes: '#111' },
      // sedí ve sklepě, na oběd chodí v 11:59 (nejlepší místo u mikrovlnky), zůstává do noci (deploy);
      // v pátek 8:54–10:30 sedí na poradě vyššího managementu
      // během questu 3 je IT na teambuildingu, dokud hráč nenajde poptávku (itSched)
      schedule: itSched(workday({
        leave: 20,
        day: [{ at: 8, room: 'it_office', x: 490, y: 500 }, { at: 11.98, room: 'kitchen', x: 520, y: 560 }, { at: 12.75, room: 'it_office', x: 490, y: 500 }],
        party: { x: 800, y: 520 },
      })),
    },
    kaja: {
      smoker: true,
      name: 'Ajťák Kája', role: 'IT podpora, 2. linie', dialog: 'kaja',
      onItem: itOnItem('kaja'),
      look: { skin: '#f1c9a8', hair: '#1f1f1f', hairStyle: 'ponytail', beard: '#1f1f1f', shirt: '#4b2a6b', pants: '#2b2b35', glasses: '#111', shoes: '#222', belly: true },
      // místo teambuildingu se Kája (jen pro „legendu“ s pravou Vendulinou podprsenkou) potuluje mezi kantýnou a kuřárnou
      // dokud hráč shání opravu počítače (modrá smrt), zůstává Kája v IT přesčas do 20:00 jako Šváb
      schedule: itSched((g) => workday({ leave: pcRepair(g) ? 20 : 17, day: [{ at: 8, room: 'it_office', x: 820, y: 500 }] })(g), KAJA_ROAM),
    },
    mirek: {
      smoker: false,
      name: 'Ajťák Mirek', role: 'IT podpora, operátor AI', dialog: 'mirek',
      onItem: itOnItem('mirek'),
      look: { skin: '#e9bf9c', hair: '#c9a36b', hairStyle: 'spiky', shirt: '#1e824c', pants: '#3b4a6b', headphones: '#222', shoes: '#eeeeee' },
      facing: -1,
      schedule: itSched(workday({ day: [{ at: 8, room: 'it_office', x: 1470, y: 560 }] })),
    },
    sam: {
      smoker: true,
      name: 'Ajťák Sam', role: 'IT podpora, „infrastruktura“', dialog: 'sam',
      onItem: itOnItem('sam'),
      look: { skin: '#c99772', hair: '#111', hairStyle: 'short', shirt: '#f39c12', pants: '#222', cap: '#111', shoes: '#eee' },
      schedule: itSched(workday({ leave: 19, day: [{ at: 8, room: 'it_office', x: 1820, y: 480 }, { at: 15, room: 'kurarna', x: 760, y: 580, face: -1 }, { at: 15.25, room: 'it_office', x: 1820, y: 480 }] })),// těžební farma potřebuje dozor (a on cigaretu)
    },
    vitek: {
      smoker: false,
      name: 'Ajťák Vítek', role: 'IT podpora, „botanika“', dialog: 'vitek',
      onItem: itOnItem('vitek'),
      look: { skin: '#f0d0b0', hair: '#7a5a2a', hairStyle: 'long', beard: '#7a5a2a', shirt: '#3d7a3d', pants: '#5a4a3a', shoes: '#6b4a2a' },
      facing: -1,
      schedule: itSched(workday({ day: [{ at: 8, room: 'it_office', x: 1180, y: 480 }] })),
    },
    vendula: {
      smoker: false, stinkRefuse: '*nakrčí nos* Pan ředitel nesnáší kouř. A já taky. Vyvětrejte se a pak se uvidí.',
      name: 'Asistentka Vendula', role: 'Asistentka ředitele', dialog: 'vendula',
      refuse: ['Pan ředitel pro vás nemá čas. Já taky ne.'],
      // kancelářský outfit: bordó halenka s výstřihem, úzká sukně nad kolena, tmavé punčochy s podvazky, lodičky
      look: { skin: '#f3cfb6', hair: '#3b2418', hairStyle: 'long', glasses: '#8e2b5f', shirt: '#9e1f4f', neckline: true, belt: '#1a1a1a',
        skirt: '#1e1e26', skirtShort: true, legs: '#26232b', garters: '#141217', lips: '#c2185b', shoes: '#b0123a' },
      speed: 130,
      talkFrom: (n) => (n.sit ? { dx: 0, dy: 112 } : null), // u stolu se s ní mluví zepředu, jinak odkudkoli
      // sedí u počítače, mezi tím zalévá kytku, dělá kafe, upravuje se…; když jí někdo objedná květiny, jde si pro ně na recepci
      schedule: windowed(workday({ day: vendulaDay, party: { x: 500, y: 520 } }), flowersWin),
    },
    bozena: {
      smoker: true,
      name: 'Uklízečka Božena', role: 'Úklid', dialog: 'bozena',
      look: { skin: '#e2b08c', hair: '#b8b0a8', hairStyle: 'curly', shirt: '#e8e0d0', overalls: '#4a7a5a', pants: '#4a7a5a', belly: true, shoes: '#3b3b3b', mop: true },
      speed: 100,
      mop: true, // nosí mop a kde stojí, tam vytírá (při rozhovoru přestane)
      onItem: (g, item) => {
        if (item !== 'coffee') return false;
        if (!g.f('boz_coffee_req') || g.f('boz_key_given')) { g.say('*mávne rukou* Teď ne, zlatíčko. Vytírám.', 'bozena'); return 'keep'; }
        bozenaCoffee(g);
        g.say('No vidíš. Ty jediný. Tady máš klíč od úklidový komory. A hrnek si vem zpátky.', 'bozena');
        return 'keep';
      },
      // jakmile Kája chce podprsenku, je Božena celý den na chodbě před IT a vytírá (aby ji hráč vždycky našel)
      schedule: (g) => (g.f('bra_offer') && !g.f('pc_fixed') ? BOZ_QUEST(g) : BOZ_DAY(g)),
    },
    kreativka: {
      smoker: false, stinkRefuse: '*odvrátí se* Promiň, ten smrad mi rozbíjí paletu barev. Za půl hodiny.',
      name: 'Kreativka Bára', role: 'Grafická designérka', dialog: 'kreativka',
      refuse: ['*nasadí si sluchátka* Toxický lidi blokuju.'],
      look: { skin: '#f2c9a5', hair: '#b5306b', hairStyle: 'bun', shirt: '#f4b400', skirt: '#3c3c64', legs: '#2b2b3d', glasses: '#b5306b', shoes: '#7a2848' },
      schedule: workday({
        day: [
          { at: 8, room: 'office', x: 2040, y: 516, sit: 'back' },
          { at: 9, room: 'office', x: 720, y: 430 },
          { at: 10, room: 'office', x: 2040, y: 516, sit: 'back' },
          { at: 12, room: 'hr_hall', x: 492, y: 578, sit: 'side', face: 1, eat: true },
          { at: 13, room: 'office', x: 2040, y: 516, sit: 'back' },
          { at: 14.5, room: 'office', x: 2250, y: 560 },
          { at: 15.5, room: 'kitchen', x: 860, y: 450 },
          { at: 16, room: 'office', x: 2040, y: 516, sit: 'back' },
        ],
        meet: { x: 760, y: 440 },
      }),
    },
    // věčný kuřák: celou pracovní dobu stojí v kuřárně, nikdy nepracuje (a dá hráči zapalovač)
    kouril: {
      smoker: true,
      name: 'Ing. Kouřil', role: 'Manažer kontinuity provozu', dialog: 'kouril',
      look: { skin: '#d9a98a', hair: '#7a6a5a', hairStyle: 'receding', mustache: '#5e4e3e', shirt: '#dfe6ee', tie: '#7f8c8d', pants: '#4a4f57', belly: true, shoes: '#3b2a1f', cig: true },
      facing: 1,
      schedule: workday({ leave: 16.5, day: [{ at: 7.5, room: 'kurarna', x: 505, y: 480, face: 1 }] }),
    },
    dana: {
      smoker: false, stinkRefuse: '*odjede i se židlí* Fuj, ty smrdíš jak popelník. Vrať se, až vyvětráš. Já tu mám návštěvy.',
      name: 'Recepční Dana', role: 'Recepční', dialog: 'dana',
      refuse: ['*otočí se k monitoru* Vyřizuji hovor. Celý den.'],
      look: { skin: '#f5d0b5', hair: '#e0c068', hairStyle: 'long', shirt: '#7b4ea3', pants: '#2e2e3a', lanyard: '#e67e22', shoes: '#222' },
      facing: -1, talkFrom: { dx: 0, dy: 112 }, // mluví se s ní před pultem
      schedule: workday({ day: [{ at: 7, room: 'recepce', x: 1010, y: 418 }] }),
    },
    boss: {
      smoker: false,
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
      smoker: false,
      name: 'Dušan', role: 'Vedoucí front office', dialog: 'dusan',
      refuse: ['Teď ne. A popravdě – ani potom.', '*zvedne telefon, ve kterém nikdo není*'],
      look: { skin: '#f0c39a', hair: '#4a3220', hairStyle: 'quiff', shirt: '#1f2a36', jacket: '#f2f1ec', pants: '#2c3e50', tie: '#e74c3c', shoes: '#5b3a24' },
      talkFrom: { dx: 0, dy: 112 },
      // sedí v kukani, vede porady; na páteční poradu vedení zvaný není, ale postává u skla
      schedule: (g) => {
        if (partyToday(g)) return [{ at: 8, room: 'dusan', x: 700, y: 418 }, { at: 8.9, room: 'meet_hall', x: 1000, y: 420 }, { at: 10.5, room: 'dusan', x: 700, y: 418 }, { at: 18, room: 'home' }];
        return workday({ leave: 18, day: [{ at: 8, room: 'dusan', x: 700, y: 418 }], meet: { x: 300, y: 500 } })(g);
      },
    },
    franta: {
      smoker: false, stinkRefuse: '*zamává rukou před obličejem* Brácho, ty smrdíš jak popelník. Moje plíce jsou chrám. Vyvětrej.',
      name: 'Franta', role: 'Senior specialista front office', dialog: 'franta',
      refuse: ['Bez urážky, kámo, ale s lúzrama se nebavím.'],
      look: { skin: '#e0a878', hair: '#2b2b2b', hairStyle: 'spiky', shirt: '#1abc9c', pants: '#2c3e50', shoes: '#eeeeee' },
      // dvakrát denně má „schůzku s klientem“ (ve skutečnosti fitko naproti); v den sick day nepřijde vůbec.
      // Dokud běží zaškolení (hráč ještě nemá heslo), sedí u svého počítače a nikam neodchází.
      schedule: (g) => {
        if (g.f('franta_sick_day') === g.day) return [];
        if (g.f('q_onb') === 1 && !g.f('know_pass')) return [{ at: 8, room: 'office', x: 920, y: 506, sit: 'back' }, { at: 20, room: 'home' }];
        return frantaDay(g);
      },
    },
    jitka: {
      smoker: false, stinkRefuse: 'Ježiš, ty smrdíš! Jdi se vyvětrat, mně z toho bude zle.',
      name: 'Jitka', role: 'Specialistka front office', dialog: 'jitka',
      look: { skin: '#f5d0b5', hair: '#d9b25f', hairStyle: 'long', shirt: '#e84393', pants: '#2e2e3a', headphones: '#333', shoes: '#222' },
      schedule: windowed(workday({
        day: [{ at: 8, room: 'office', x: 2420, y: 516, sit: 'back' }, { at: 11.5, room: 'hr_hall', x: 1028, y: 578, sit: 'side', face: -1, eat: true }, { at: 12, room: 'office', x: 2420, y: 516, sit: 'back' }],
        meet: { x: 560, y: 640 },
      }), gossipWin({ room: 'kitchen', x: 900, y: 560 })),
    },
    radim: {
      smoker: false,
      name: 'Radim', role: 'Specialista front office', dialog: 'radim',
      look: { skin: '#eac4a0', hair: '#6b6b6b', hairStyle: 'receding', glasses: '#333', shirt: '#95a5a6', pants: '#34495e', tie: '#2c3e50', shoes: '#222' },
      schedule: workday({
        leave: 18.5, // uzávěrka za březen pořád nesedí o tři koruny
        day: [{ at: 8, room: 'office', x: 2720, y: 516, sit: 'back' }, { at: 12.5, room: 'hr_hall', x: 812, y: 578, sit: 'side', face: 1, eat: true }, { at: 13, room: 'office', x: 2720, y: 516, sit: 'back' }],
        meet: { x: 720, y: 640 },
      }),
    },
    sarka: {
      smoker: false, stinkRefuse: '*zacpe si nos* Zapisuju: smrdí. Až to vyprchá, můžeš přijít.',
      name: 'Šárka', role: 'Specialistka front office', dialog: 'sarka',
      look: { skin: '#f2c9a5', hair: '#7a3b1e', hairStyle: 'ponytail', shirt: '#9b59b6', skirt: '#3c3c64', legs: '#2b2b3d', shoes: '#5a2848' },
      schedule: windowed(workday({
        day: [{ at: 8, room: 'office', x: 760, y: 686, sit: 'back' }, { at: 13, room: 'hr_hall', x: 1452, y: 578, sit: 'side', face: 1, eat: true }, { at: 13.5, room: 'office', x: 760, y: 686, sit: 'back' }],
        meet: { x: 400, y: 620 },
      }), gossipWin({ room: 'kitchen', x: 1000, y: 640 })),
    },
    zdenek: {
      smoker: true,
      name: 'Zdeněk', role: 'Specialista front office', dialog: 'zdenek',
      refuse: ['Práskače tu nemáme rádi, mladej. Táhni.'],
      look: { skin: '#e2b08c', hair: '#555', hairStyle: 'bald', mustache: '#555', shirt: '#d35400', pants: '#3b3b45', belly: true, shoes: '#3b2a1f' },
      schedule: windowed(workday({
        day: [
          { at: 8, room: 'office', x: 1060, y: 686, sit: 'back' },
          { at: 10.5, room: 'kurarna', x: 860, y: 560, face: -1 }, { at: 10.75, room: 'office', x: 1060, y: 686, sit: 'back' }, // cigárko
          { at: 11, room: 'hr_hall', x: 1348, y: 578, sit: 'side', face: -1, eat: true }, { at: 11.5, room: 'office', x: 1060, y: 686, sit: 'back' },
          { at: 14.5, room: 'kurarna', x: 860, y: 560, face: -1 }, { at: 14.75, room: 'office', x: 1060, y: 686, sit: 'back' },
        ],
        meet: { x: 1000, y: 540 },
      }), gossipWin({ room: 'kitchen', x: 600, y: 640 })),
    },
    happy: {
      smoker: false, stinkRefuse: '*rozprašuje levandulový sprej* Tvoje aura je teď… nikotinová. Vrať se, až se pročistí.',
      name: 'Radka Šťastná', role: 'Happiness manažerka', dialog: 'happy',
      look: { skin: '#f6d2bc', hair: '#f1d38a', hairStyle: 'long', shirt: '#fd79a8', skirt: '#fbe3ee', legs: '#f2c9a5', shoes: '#e84393' },
      schedule: workday({ day: [{ at: 8.5, room: 'pohoda', x: 740, y: 560 }, { at: 12, room: 'hr_hall', x: 1132, y: 578, sit: 'side', face: 1, eat: true }, { at: 12.5, room: 'pohoda', x: 740, y: 560 }] }),
    },
    // ---------- 1. patro: kantýna ----------
    terka: {
      smoker: false,
      name: 'Baristka Terka', role: 'Kantýna', dialog: 'terka',
      look: { skin: '#f2c9a8', hair: '#b5402a', hairStyle: 'bun', shirt: '#ffffff', overalls: '#2f6f5e', pants: '#2e2e3a', shoes: '#eeeeee' },
      facing: 1, talkFrom: { dx: 0, dy: 95 }, // mluví se s ní před pultem
      refuse: ['Pro vás dneska nic nemáme. Ani zítra.', '*stáhne roletu do půlky*'],
      // kantýna jede v pracovní době, v přesčasu je zavřeno
      schedule: workday({ leave: OVERTIME_FROM, day: [{ at: 7.5, room: 'hr_hall', x: 900, y: 345, face: 1 }] }),
    },
    // ---------- údržbář Navrátil (údržba budovy i opravy počítačů) ----------
    navratil: {
      smoker: true,
      name: 'Údržbář Navrátil', role: 'Údržba budovy a opravy', dialog: 'navratil',
      look: { skin: '#e0a07a', hair: '#6b6b6b', hairStyle: 'receding', mustache: '#555', shirt: '#9aa3ad', overalls: '#5d6d7e', pants: '#5d6d7e', belly: true, shoes: '#3b2a1f' },
      speed: 110,
      // běžně: dílna v suterénu ↔ kuřárna, v poledne oběd; během quest 3 opravuje starý počítač na personálním
      schedule: (g) => (repairing(g)
        ? windowed(workday({ leave: 18, day: [{ at: 7, room: 'kumbal', x: NAV_SPOT.x, y: NAV_SPOT.y, face: 1 }, { at: 8, room: 'hr', x: 960, y: 520 }] }), smokeWin)(g)
        : NAV_DAY(g)),
    },
    boban: {
      smoker: false,
      name: 'Boban', role: 'Účetní (jediný muž v účtárně)', dialog: 'boban',
      look: { skin: '#e9bf9c', hair: '#3b2a1f', hairStyle: 'short', beard: '#3b2a1f', shirt: '#ffffff', pants: '#2c3e50', tie: '#8e44ad', glasses: '#333', belly: true, shoes: '#111' },
      hectic: true,
      schedule: workday({ day: [{ at: 8, room: 'ucetni', x: 1420, y: 576, sit: 'back' }] }),
      // jídlo za přednostní proplacení faktury
      onItem: (g, item) => {
        if (!BOBAN_FOOD.includes(item)) return false;
        if (g.f('invoice_paid')) { g.say('Dík, už mám plno. A faktura je proplacená.', 'boban'); return 'keep'; }
        if (!g.f('boban_food_req') || !g.has('invoice')) { g.say('Jídlo? Od tebe? To je podezřelý. Nejdřív mi řekni, co chceš.', 'boban'); return 'keep'; }
        g.dialog('boban', 'boban', BOBAN_NODE[item]);
        return 'keep';
      },
    },
    ucetni1: {
      smoker: true,
      name: 'Účetní Marcela', role: 'Účetní', dialog: 'ucetni',
      look: { skin: '#f3cfb6', hair: '#5a3b22', hairStyle: 'bun', glasses: '#333', shirt: '#ffffff', skirt: '#2c3e50', legs: '#2b2b33', shoes: '#111' },
      hectic: true,
      schedule: windowed(workday({ day: [{ at: 8, room: 'ucetni', x: 460, y: 576, sit: 'back' }, ...accSmoke({ x: 1000, y: 520, face: 1 }, { x: 460, y: 576, sit: 'back' })] }), accGossipWin('ucetni1')),
    },
    ucetni2: {
      smoker: true,
      name: 'Účetní Jiřina', role: 'Účetní', dialog: 'ucetni',
      look: { skin: '#efc3a4', hair: '#b5b5b5', hairStyle: 'curly', glasses: '#8e2b5f', shirt: '#ffffff', skirt: '#34495e', legs: '#2b2b33', shoes: '#7a1f3d' },
      hectic: true,
      schedule: windowed(workday({ day: [{ at: 8, room: 'ucetni', x: 780, y: 576, sit: 'back' }, ...accSmoke({ x: 1090, y: 545, face: -1 }, { x: 780, y: 576, sit: 'back' })] }), accGossipWin('ucetni2')),
    },
    ucetni3: {
      smoker: false,
      name: 'Účetní Hana', role: 'Účetní', dialog: 'ucetni',
      look: { skin: '#f5d0b5', hair: '#c9a36b', hairStyle: 'long', glasses: '#444', shirt: '#ffffff', skirt: '#1d1d22', legs: '#2b2b33', shoes: '#c0392b' },
      hectic: true,
      schedule: workday({ day: [{ at: 8, room: 'ucetni', x: 1100, y: 576, sit: 'back' }] }),
    },
    // ---------- vedlejší quest „Obchodník s deštěm“ ----------
    // ---------- BOARD (5. patro, z místnosti nevychází) ----------
    cmo: {
      smoker: false, stinkRefuse: '*odtáhne se* Ten pach nesedí s naším brandem. Odejděte.',
      name: 'Mgr. Pávová', role: 'CMO – marketingová ředitelka', dialog: 'boardie',
      look: { skin: '#f2d0b8', hair: '#a0402a', hairStyle: 'ponytail', shirt: '#ffffff', jacket: '#c0392b', skirt: '#2c3e50', legs: '#f2d0b8', shoes: '#111', lips: '#c0392b' },
      schedule: boardMode(boardRoam([{ x: 950, y: 516, sit: 'back' }, BOARD_BAR(1580), { x: 950, y: 516, sit: 'back' }, BOARD_POOL(1240, -1), { x: 950, y: 516, sit: 'back' }, BOARD_COKE(2020, '*šňup* Kreativita.')], 1), { x: 2280, y: 640, face: 1 }, 1),
      speed: raveSpeed, pose: ravePose,
      lookNow: hangLook({ skin: '#f2d0b8', hair: '#a0402a', hairStyle: 'ponytail', lips: '#c0392b' }, { undies: '#c0392b', bra: '#c0392b' }),
    },
    cto: {
      smoker: false, stinkRefuse: 'Teď ne. A vyvětrejte se, ten kouř mi zanáší chlazení serveru.',
      name: 'Ing. Bitner', role: 'CTO – technický ředitel', dialog: 'boardie',
      look: { skin: '#e8c1a0', hair: '#3b2a1f', hairStyle: 'receding', glasses: true, shirt: '#2d2d2d', jacket: '#1d1d1d', pants: '#1d1d1d', shoes: '#111' },
      schedule: boardMode(boardRoam([{ x: 690, y: 516, sit: 'back' }, { x: 690, y: 516, sit: 'back' }, BOARD_COKE(1900, '*šňup* Upgrade.'), { x: 690, y: 516, sit: 'back' }, BOARD_BAR(1420), BOARD_POOL(880, 1)], 3), { x: 880, y: 585, face: 1 }, 3),
      speed: raveSpeed, pose: ravePose,
      lookNow: hangLook({ skin: '#e8c1a0', hair: '#3b2a1f', hairStyle: 'receding', glasses: true }, { undies: '#ecf0f1', shoes: '#1d1d1d' }),
    },
    vlasta: {
      smoker: false, stinkRefuse: '*zamává si před nosem* Zlato, já mám rádo kouřovou, ale jen v očích. Jdi se vyvětrat a přijď.',
      name: 'Vlasta', role: 'Ředitelka pro diverzitu a inkluzi (board)', dialog: 'vlasta',
      look: { skin: '#7a4a32', hair: '#111111', hairStyle: 'long', lips: '#e84393', shirt: '#f8c3d4', jacket: '#6c3483', skirt: '#2c3e50', legs: '#7a4a32', shoes: '#111' },
      schedule: boardRoam([{ x: 140, y: 620, sit: 'side', face: 1 }, { x: 140, y: 620, sit: 'side', face: 1 }, { x: 140, y: 620, sit: 'side', face: 1 }, BOARD_BAR(1500)], 2),
      onItem: (g, item) => {
        if (item !== 'manual_cn') return false;
        g.dialog('vlasta', 'vlasta', g.f('manual_translated') ? 'manual_again' : g.f('snow_day') ? 'manual' : g.f('vlasta_deal') ? 'manual_wait' : 'manual_deal');
        return 'keep';
      },
    },
    barman: {
      smoker: false,
      name: 'Barman Ivo', role: 'Barman boardu', dialog: 'barman',
      look: { skin: '#e0b090', hair: '#1d1d1d', hairStyle: 'short', mustache: '#1d1d1d', shirt: '#ffffff', jacket: '#1d1d1d', tie: '#111111', pants: '#1d1d1d', shoes: '#111' },
      schedule: (g) => (hangover(g) ? [{ at: 0, room: 'board', x: 1560, y: 548, face: -1, sit: 'lie' }] : [{ at: 0, room: 'board', x: 1500, y: 396, face: -1 }]),
    },
    // ---------- SKLAD ----------
    rambo: {
      smoker: false, stinkRefuse: '*nafoukne hrudník* Brácho, kouř je pro slabochy. Vyvětrej se a dej si proteinovou tyčinku.',
      name: 'Rambo', role: 'Skladník', dialog: 'rambo',
      look: { skin: '#d9a07a', hair: '#2b1d14', hairStyle: 'long', headband: '#c0392b', shirt: '#4a5a3a', tank: true, pants: '#556b2f', shoes: '#2c2c2c' },
      schedule: workday({ leave: 16, day: [{ at: 7, room: 'sklad', x: 1580, y: 545, face: -1 }] }),
    },
    richard: {
      smoker: false, stinkRefuse: '*odsune se i se židlí* Kámo, s tímhle smradem bys neprodal ani vodu na poušti. Běž se vyvětrat.',
      name: 'Richard Rejčo', role: 'Obchodník front office', dialog: 'richard',
      look: { skin: '#e8c1a0', hair: '#8a6a4a', hairStyle: 'quiff', shirt: '#dfe6e9', jacket: '#34495e', tie: '#2980b9', pants: '#34495e', shoes: '#1a1a1a' },
      schedule: workday({ day: [{ at: 8, room: 'office', x: 1620, y: 516, sit: 'back' }], meet: { x: 860, y: 650 } }),
    },
    cesilko: {
      smoker: false, stinkRefuse: '*zakašle* Kouř a voda nejdou dohromady, mladý pane. Vyvětrejte se. Klidně tady u kohoutku. Kap.',
      name: 'Pan Česílko', role: 'Správce skladu vody', dialog: 'cesilko',
      look: { skin: '#cfdcb4', hair: '#3f7a3a', hairStyle: 'curly', cap: '#c0392b', shirt: '#e8e2c8', jacket: '#2e7d32', pants: '#3b4a3a', shoes: '#222', drip: true },
      // vodník ze skladu vody nikdy neodchází (ani domů)
      schedule: [{ at: 0, room: 'sklad_vody', x: 880, y: 540, face: -1 }],
    },
    umyvac1: {
      smoker: true,
      name: 'Láďa', role: 'Umývač oken', dialog: 'umyvaci',
      look: { skin: '#e0ac85', hair: '#5a4632', hairStyle: 'short', cap: '#f1c40f', mustache: '#5a4632', shirt: '#ecf0f1', overalls: '#2980b9', pants: '#2980b9', shoes: '#2c3e50', cig: true },
      schedule: workday({ day: [{ at: 8, room: 'ulicka', x: 1380, y: 600, face: 1 }] }),
      onItem: (g, item) => { if (item !== 'osvedceni' || g.f('gondola_ok')) return false; gondolaOk(g); g.dialog('umyvaci', 'umyvac1', 'cert_ok'); return 'keep'; },
    },
    umyvac2: {
      smoker: false, stinkRefuse: '*zamává rukou před nosem* Fuj. My tady dole aspoň dýcháme čerstvý výfuky. Běž se vyvětrat.',
      name: 'Jarda', role: 'Umývač oken', dialog: 'umyvaci',
      look: { skin: '#f0c8a0', hair: '#c9a66b', hairStyle: 'spiky', cap: '#f1c40f', shirt: '#ecf0f1', overalls: '#e67e22', pants: '#e67e22', shoes: '#2c3e50', belly: true },
      schedule: workday({ day: [{ at: 8, room: 'ulicka', x: 1760, y: 610, face: -1 }] }),
      onItem: (g, item) => { if (item !== 'osvedceni' || g.f('gondola_ok')) return false; gondolaOk(g); g.dialog('umyvaci', 'umyvac2', 'cert_ok'); return 'keep'; },
    },
    // ---------- SKLAD ----------
    emil: {
      smoker: true,
      name: 'Emil Bedna', role: 'Manažer skladu', dialog: 'emil',
      look: { skin: '#e0b090', hair: '#7a7a7a', hairStyle: 'receding', mustache: '#6a6a6a', shirt: '#e67e22', pants: '#34495e', shoes: '#222', belly: true, cig: true },
      // stojí za svým stolem u vrat a kouří; mluví se s ním zepředu stolu
      talkFrom: { dx: 0, dy: 100 },
      schedule: workday({ leave: 16, day: [{ at: 7, room: 'sklad', x: 470, y: 560, face: -1 }] }),
    },
    // ===================== MARKETING (6. patro) =====================
    // generace Z: chodí později, odchází dřív, na porady nechodí („async“)
    nela: {
      smoker: false, stinkRefuse: '*zacpe si nos* Ew. Tohle je fakt red flag. Dej si sprchu a pak přijď.',
      name: 'Nela', role: 'Social media manažerka', dialog: 'nela',
      look: { skin: '#f3cfb3', hair: '#f8a5c2', hairStyle: 'bun', shirt: '#a29bfe', pants: '#dfe6e9', shoes: '#ffffff' },
      schedule: workday({ leave: 16, day: [{ at: 9.5, room: 'marketing', x: 1070, y: 562, face: 1 }] }),
    },
    matyas: {
      smoker: false, stinkRefuse: '*odsune se* Bro. Cigára? To je tak 2010. Vyvětrej se.',
      name: 'Matyáš', role: 'Content creator', dialog: 'matyas',
      look: { skin: '#e9c2a0', hair: '#2d3436', hairStyle: 'quiff', mustache: '#2d3436', shirt: '#00b894', pants: '#636e72', shoes: '#fdcb6e' },
      schedule: workday({ leave: 15.5, day: [{ at: 10, room: 'marketing', x: 1500, y: 604, sit: 'side', face: -1 }] }),
    },
    stela: {
      smoker: false, stinkRefuse: '*nakrčí nos* Smrdíš jak boomer. Pepa by to nedal. Jdi se vyvětrat.',
      name: 'Stela', role: 'Brand manažerka', dialog: 'stela',
      look: { skin: '#f5d6c6', hair: '#81ecec', hairStyle: 'long', glasses: '#2d3436', shirt: '#2d3436', pants: '#6c5ce7', shoes: '#2d3436' },
      schedule: workday({ leave: 16.5, day: [{ at: 9, room: 'marketing', x: 600, y: 516, sit: 'back' }] }),
    },
    // board (vyšší management): sedí v kanceláři boardu a nevychází z ní; Sýkorová a Holub jen v pátek na poradu vyššího managementu
    sykorova: {
      smoker: false,
      name: 'Ing. Sýkorová', role: 'CFO – finanční ředitelka', dialog: 'boardie',
      look: { skin: '#f3cfb6', hair: '#c9a36b', hairStyle: 'bun', shirt: '#ffffff', jacket: '#2c3e50', skirt: '#2c3e50', legs: '#2b2b33', shoes: '#111' },
      schedule: boardMode(boardWithParty(boardRoam([{ x: 1210, y: 516, sit: 'back' }, { x: 1210, y: 516, sit: 'back' }, BOARD_BAR(1540), { x: 1210, y: 516, sit: 'back' }, BOARD_COKE(1960, '*šňup* Cash flow.'), BOARD_POOL(1220, -1)]), { x: 940, y: 480 }), { x: 1660, y: 702, face: 1 }, 5),
      speed: raveSpeed, pose: ravePose,
      lookNow: hangLook({ skin: '#f3cfb6', hair: '#c9a36b', hairStyle: 'bun' }, { undies: '#111111', bra: '#111111' }),
    },
    holub: {
      smoker: true,
      name: 'Mgr. Holub', role: 'CSO – obchodní ředitel', dialog: 'boardie',
      look: { skin: '#e0b090', hair: '#555', hairStyle: 'bald', shirt: '#ffffff', jacket: '#5b3a24', pants: '#3b2a1f', tie: '#c0392b', belly: true, shoes: '#111' },
      schedule: boardMode(boardWithParty(boardRoam([{ x: 430, y: 516, sit: 'back' }, BOARD_POOL(900, 1), { x: 430, y: 516, sit: 'back' }, BOARD_BAR(1460), { x: 430, y: 516, sit: 'back' }, BOARD_COKE(1860, '*šňup* Pipeline.')], 4), { x: 380, y: 520 }), { x: 640, y: 692, face: -1 }, 7),
      speed: raveSpeed, pose: ravePose,
      lookNow: hangLook({ skin: '#e0b090', hair: '#555', hairStyle: 'bald', belly: true }, { undies: '#e74c3c', tie: '#c0392b' }),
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
  /** Přílohy e-mailů (zpráva v poště má jen att: 'id'). */
  attachments: ATTACHMENTS,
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
            then: (g2) => { g2.set('onb_watched'); g2.advance(120); g2.set('q_onb', 2); mainQuestDone(g2); g2.toast('Zaškolení dokončeno ✔'); g2.dialog('dusan_call'); },
          }) },
        { icon: '📝', label: 'Report Q3', if: (g) => !!g.f('q_report'), dialog: ['pc', 'menu'] },
        { icon: '🃏', label: 'Solitaire', dialog: ['pc', 'solitaire'] },
        { icon: '👹', label: 'DOOM.exe', if: (g) => !!g.f('doom'), dialog: ['pc', 'doom'] },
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
    // Heslo „biceps“ zná hráč z plakátu Adolfa Schwarznegra ve Frantově šuplíku, nebo mu ho řekne Kája (canLogin).
    // Klik na poptávku spustí aktualizaci, která se zasekne na 99 % (screen 'update'); IT se vrátí a po výměně zářivky ji dorazí (inquiryRead).
    franta: {
      owner: 'franta', user: 'Franta', password: 'biceps', motto: 'čas jsou peníze', canLogin: frantaPwKnown,
      onLogin: (g) => { if (g.has('arnold')) g.take('arnold'); }, // plakát s heslem už hráč nepotřebuje
      screen: (g) => (g.f('inquiry_found') && !g.f('bulb_fixed') ? 'update' : null),
      onClose: (g, { stuck }) => {
        if (!stuck || g.f('upd_said') || g.f('q_deal') !== 1) return;
        g.set('upd_said'); setTimeout(() => g.say('Doufám, že se ajťáci už vrátili z teambuildingu.'), 300);
      },
      guard: 'Hele, hele. Do mýho kalendáře mi nikdo koukat nebude.',
      inbox: (g) => [
        ...(g.f('q_deal') ? [
          { ...POPTAVKA, time: 'včera 16:58', onRead: (g2) => inquiryRead(g2) },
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
    // Terminál ve skladu: heslo „bedna“ prozradí skladník Rambo. Na ploše je čínský manuál ke kravám (hlavní quest 4).
    sklad: {
      user: 'SKLAD – terminál', password: 'bedna', motto: 'co je na skladě, to je na skladě', canLogin: (g) => !!g.f('rambo_pw'),
      icons: [
        { icon: '📕', label: 'Manual_KRAVA_BD3000.pdf', pdf: (g) => ({
          title: 'Manual_KRAVA_BD3000.pdf', pages: MANUAL_PAGES, print: MANUAL_PRINT,
          // poznámka jen po prvním přečtení (vyhodnotí se až při zavření čtečky)
          note: g.f('manual_read') ? null : (g2) => ({ title: 'Manual_KRAVA_BD3000.pdf',
            text: 'Dvanáct stran čínštiny. Rozumím jen obrázku krávy. A ten je na obálce vzhůru nohama.\n\n' + (g2.f('manual_sent') ? 'Přeložit si to nedokážu. Ale aspoň už se to tiskne.' : 'Přeložit si to nedokážu. Ale vytisknout to jde.') }),
          onOpen: (g2) => { if (!g2.f('manual_read')) { g2.set('manual_read'); g2.toast('Manuál je čínsky. Na terminálu ho jde poslat na tisk.'); } },
        }) },
        { icon: '🖨️', label: 'Vytisknout manuál', if: (g) => !!g.f('manual_read') && !g.f('manual_sent'), alert: MANUAL_PRINT },
      ],
      inbox: [
        { from: 'Blostl Dynamics – podpora', subj: 'RE: Kráva odhání ostatní krávy', time: 'včera', body: 'Vážený zákazníku,\n\nváš požadavek jsme vyhodnotili. Kráva je v pořádku. Pokud není, přečtěte si manuál.\n\nPodpora Blostl Dynamics (automatická odpověď, lidskou podporu jsme zrobotizovali)' },
        { from: 'Emil Bedna', subj: 'Kdo zase kouřil u terminálu', time: 'pondělí', body: 'Já. Nemáte zač.\n\nE. B.' },
      ],
      files: [{ name: 'Inventura.xls', info: 'tabulka', body: 'Licence PREMIUM (CD v krabičce s hologramem) .... 1 012 ks\nLicence STANDARD ............................... 40 ks\nRotopedy „Firma v pohybu“ ..................... 380 ks\nStolní lampy pro neexistující pobočku ......... 300 ks' }],
      trash: [{ name: 'Krava_zivotopis.doc', info: 'smazáno', body: 'KRÁVA-2, Blostl Dynamics. Silné stránky: nosnost, vytrvalost. Slabé stránky: aktualizace.' }],
    },
    // Navrátilův počítač v dílně: heslo „lakatos67“ prozradí sám Navrátil. Plocha je strašně zavirovaná.
    navratil: {
      owner: 'navratil', user: 'Navrátil (údržba)', password: 'lakatos67', motto: 'když to nejde silou…', virus: true,
      guard: 'Hele! Na mý mašině mám rozdělanou práci. Ruce pryč.',
      icons: [
        { icon: '📦', label: 'Objednávky materiálu', alert: (g) => {
          if (g.f('bulb_ordered')) return { title: 'Objednávky materiálu', text: 'Objednávka č. 1: zářivka 120 cm (pěstební spektrum) – ODESLÁNO.\nFaktura se vytiskla na jehličkové tiskárně.' };
          if (!g.f('bulb_task')) return { title: 'Objednávky materiálu', text: 'Žádné rozpracované objednávky.\nPoslední objednávka: 200 rolí izolepy (2019).' };
          return {
            title: 'Objednávky materiálu',
            text: 'Nová objednávka:\n1× zářivka 120 cm (pěstební spektrum, „na bazalku“)\nDodavatel: ElektroPajzl s.r.o.\n\nObjednávka odeslána. Jehličková tiskárna vedle počítače se rozrachotila a tiskne fakturu.',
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
    ondra: {
      owner: 'ajtak', user: 'Radek Šváb (vedoucí IT)', password: 'deployVpatek23:59', motto: 'deploy v pátek',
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
            'Je to další byrokracie, ale bez toho vás nemůžu pustit do systému. Takže první otázka: Kde se vidíte za pět let?',
          ],
          choices: [
            { text: 'Chci vést tuhle společnost.', reply: '*ani nezvedne oči* To chtěl i pan ředitel Vrána. Pak dostal kancelář s golfem a přestal chtít cokoliv. Zapíšu „ambiciózní“. Tužkou, ať se to dá smazat.', next: 'smoking' },
            { text: 'Ve středním managementu.', reply: 'Střední management. Dost vysoko, aby vás nikdo nemohl nic naučit, a dost nízko, abyste za nic nemohl. Zapíšu „perspektivní“. Typické.', next: 'smoking' },
            { text: 'Na pozici, na kterou se teď hlásím.', reply: '*poprvé za celý rozhovor zvedne oči* Konečně realista. Za pět let tu budete sedět na stejné židli. Pokud vám ji do té doby nezreorganizují.', next: 'smoking' },
            { text: 'Na Bahamách s kokosovým koktejlem v ruce.', reply: '*píše* „Ba-ha-my.“ Pan ředitel tam byl loni na strategickém výjezdu. Vy budete mít Bahamy na tapetě monitoru. Ta je zdarma.', next: 'smoking' },
          ],
        },
        smoking: {
          text: 'Dobře, další otázka. Kouříte?',
          choices: [
            { text: 'Jsem nekuřák (zalhat)', reply: 'Dobře, aspoň nebudete smrdět kouřem a chodit každou chvíli na pauzu. To oceňuju.', next: 'teambuilding' },
            { text: 'Ano, kouřím.', reply: 'Hmm… No tak aspoň budete mít společnost u kuřáků za budovou. Ale nezneužívejte to s pauzami.', next: 'teambuilding' },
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
          do: (g) => {
            g.set('onboarded'); g.give('badge'); g.toast('Získáno: Zaměstnanecká karta 🪪');
            // první rozhovor s Ludmilou stojí nervy – jednou, bez ohledu na odpovědi
            if (!g.f('lud_stress')) { g.set('lud_stress'); g.mod('stress', 1); }
          },
          choices: [
            { text: 'A nemám dostat nějaký onboardingový balíček?', if: (g) => !g.f('onb_box_given'), next: 'onb_box' },
            { text: 'Děkuji za čas, paní Zahořklá.', reply: '*vzdychne si* Jo jo.', end: true },
          ],
        },
        // Ludmila na balíček zapomněla, chvíli to zamlouvá, pak ho vydá
        onb_box: {
          text: [
            '*ztuhne* Balíček. Ano. Onboardingový balíček. Ten je… momentálně ve fázi zpracování.',
            'Víte, onboarding není krabička. Onboarding je proces. Hlavní je, že se cítíte onboardovaně. To je ta skutečná hodnota.',
            '*pod vaším pohledem otevře šuplík, pak druhý, pak skříň* …No dobře. Tady. Byl objednaný na váš nástup příští týden. Vezměte si ho teď, ať mi tu nepřekáží.',
          ],
          do: giveOnbBox,
          choices: [{ text: 'Děkuji za čas, paní Zahořklá.', reply: '*vzdychne si* Jo jo. A neotvírejte ho tady. Drobí se z něj nadšení.', end: true }],
        },
        // hráč chce odejít bez balíčku: Ludmila ho zastaví u dveří
        onb_stop: {
          text: [
            '*zvedne hlavu od papírů* Moment! Kam to jdete?',
            'Onboardingový balíček. Nevyzvedl jste si ho. Bez balíčku nejste onboardovaný, jste jen… boardovaný.',
            '*otevře šuplík, pak druhý, pak skříň* Tady. Byl objednaný na váš nástup příští týden. Vezměte si ho, ať mi tu nepřekáží.',
          ],
          do: giveOnbBox,
          choices: [{ text: 'Děkuji, paní Zahořklá.', reply: '*vzdychne si* Jo jo. A neotvírejte ho tady. Drobí se z něj nadšení.', end: true }],
        },
        // drby o Dušanovi: Ludmila odejde na hodinu do kuchyňky (když se vrátí dřív, než hráč stihne cigaretu, jde to znovu)
        gossip_bait: {
          text: 'Cože? A co říkají?',
          choices: [{ text: 'No, to si radši poslechněte sama.', do: (g) => { g.set('gossip_day', g.day); g.set('gossip_from', g.hour); g.set('gossip_until', g.hour + 1); },
            reply: '*oči jí zasvítí* …Jdu si jen pro kafe. Na pět minut. Pane Navrátile, ať je to hotový, než se vrátím!', end: true }],
        },
        root: {
          hostile: (g) => (g.npcRoom('ludmila') === 'hr' && g.npcRoom('navratil') !== 'hr' ? '*ani nezvedne hlavu* Zase vy. Formulář na stížnost je na nástěnce. Na vás.' : null),
          friendly: (g) => (g.npcRoom('ludmila') === 'hr' && g.npcRoom('navratil') !== 'hr' ? '*skoro se usměje* Á, vy. Posaďte se. Teda… stůjte, ale příjemně.' : null),
          text: (g) => (g.npcRoom('ludmila') === 'kitchen' ? (g.f('gossip_day') === g.day && g.hour < g.f('gossip_until') ? '*šeptem* Pssst. Teď ne. Probíráme Dušana.' : 'Mám pauzu. Na obědě nejsem personální oddělení. Jsem jen žena s řízkem.')
            : g.npcRoom('navratil') === 'hr' ? '*nervózně přechází* Jestli to neopraví, tak neodejdou mzdy! Ty se totiž počítají v systému, který jede jenom v DOSu!'
            : '*vzdychne si* Zase vy? No super…'),
          choices: [
            { text: 'Paní Zahořklá, ta zmeškaná porada… nešlo by s tím něco udělat?', minRel: 5, if: (g) => (g.f('meet_missed') || 0) > 0 && !g.f('lud_forgave'), do: (g) => { g.set('lud_forgave'); g.add('meet_missed', -1); },
              reply: '*sundá brýle* …Jednu. Jednu vám škrtnu. A nikdo se to nedozví. Hlavně ne Dušan.' },
            { text: 'Nevíte, co se stalo s Dušanem? V kuchyňce na front office se o něm teď všichni baví.',
              if: (g) => g.f('q_deal') === 1 && !frantaPwKnown(g) && g.f('rep_smoke_asked') && !g.f('tools_ok') && g.npcRoom('ludmila') === 'hr' && g.npcRoom('navratil') === 'hr' && !gossipNow(g), next: 'gossip_bait' },
            { text: 'Potřebuju osvědčení o školení horolezeckého vybavení.', if: (g) => !!g.f('cert_asked') && !g.f('test_passed') && !g.f('gondola_ok'),
              reply: '*vytáhne šanon* Horolezecké vybavení… Na to je test. Na starém počítači támhle. Osm otázek. Když ho uděláte, vystavím vám osvědčení. Když ne, můžete to zkoušet, dokud vás to nepřestane bavit. Mě to nebaví už dvacet let.' },
            { text: 'Neporadila byste mi s tím testem?', minRel: 5, once: true, if: (g) => !!g.f('cert_asked') && !g.f('test_passed'),
              reply: '*rozhlédne se a ztiší hlas* Vždycky tu nejbyrokratičtější odpověď. Formulář, protokol, eskalace, směrnice. Zdravý rozum je v tom testu vždycky špatně. A u poslední otázky: okno není nikdy umyté. Je to proces.' },
            { text: 'Udělal jsem ten test na výšky.', if: (g) => !!g.f('test_passed') && !g.f('cert_given'), do: (g) => { g.set('cert_given'); g.give('osvedceni'); g.toast('Získáno: Osvědčení o školení 📜'); },
              reply: '*nevěřícně si přečte výsledek* Osm z osmi? To tu ještě nikdo… Gratuluju. *razítko, razítko, podpis* Tady je osvědčení. Neztraťte ho. Duplikát trvá šest týdnů.' },
            whereAccounting('Účtárna? Čtvrté patro. Odblokuju vám to na kartě. A pozdravujte Bobana. Chudák.'),
            { text: 'Franta mě měl zaškolit. Nezaškolil.', if: (g) => g.f('q_onb') === 1 && g.f('fr_refused') && !g.f('know_pass') && !g.f('hr_reported') && !g.f('snitched'), next: 'hr_escalate' },
            { text: 'Franta finguje schůzky s klienty. Chodí místo nich do fitka.', if: (g) => g.f('gossip_franta') && g.f('q_onb') === 1 && !g.f('snitched') && !g.f('know_pass'), next: 'hr_snitch' },
            about('O čem je vlastně moje práce?', 'O hodnotách. Síla, disciplína, cílevědomost, profit. Máte to v popisu pracovní pozice. Ten vám dodám, až bude schválený. Podán byl v roce 2021.'),
            { text: 'Nesu vám čokoládu.', if: (g) => g.has('chocolate'), next: 'choco', do: (g) => { g.take('chocolate'); g.relAdd('ludmila', 2); } },
            { text: 'Musím vám něco nahlásit. Týká se to IT.', if: (g) => g.f('bra_offer') && !g.f('pc_fixed') && !g.f('reported_it'), next: 'report' },
            { text: 'Můžu dostat jinou fotku na kartu?', once: true, reply: 'Ne. Typické.' },
            { text: 'Jak dlouho tady pracujete?', once: true, reply: 'Dvacet sedm let. Přežila jsem čtyři ředitele, tři fúze a jednu „digitální transformaci“. Ta byla nejhorší.' },
            { text: 'Proč tu blikají zářivky?', once: true, reply: 'Žádost o výměnu jsem podala v roce 2019. Formulář B-12. Čeká se na schválení formuláře B-11.' },
            { text: 'Kde je tu kuřárna?', once: true, reply: 'Za budovou. Zadními dveřmi z recepce. A nechoďte tam každou hodinu, já to vidím.' },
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
          do: (g) => { g.set('reported_it'); g.set('it_hostile'); ['ajtak', 'kaja', 'mirek', 'sam', 'vitek'].forEach((id) => g.relAdd(id, -2, true)); g.relAdd('ludmila', 1); g.set('pc_fixed'); g.take('ticket'); g.advance(10); g.toast('Počítač opraven na příkaz HR 💻 · IT tě teď nemá rádo'); },
        },
        choco: {
          text: [
            '*zarazí se* To je… moje čokoláda. Z mého šuplíku.',
            '*dlouhá pauza* …Ale nikdo mi za dvacet sedm let nic nevrátil. Děkuju. Zapíšu si to. Pozitivně.',
          ],
          do: (g) => g.toast('Ludmila tě má (skoro) ráda. 🍫'),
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
          ],
        },
        accept: {
          text: 'Výborně. A pamatujte – v reportu musí všechno růst. I to, co klesá.',
          // od téhle chvíle má hráčův počítač modrou smrt (pc_fixed = false)
          do: (g) => {
            g.set('q_report', 1); g.set('pc_fixed', false); g.set('report_due', g.hour < 13 ? g.day : 'next');
            if (!g.f('report_stress')) { g.set('report_stress'); g.mod('stress', 2); }
            g.toast(g.hour < 13 ? 'Nový úkol: čtvrtletní report do 17:00' : 'Nový úkol: čtvrtletní report do zítřejších 17:00');
          },
        },
        waiting: {
          text: (g) => (g.hour >= 15 ? '*pat* Tik tak. *pat* Tik tak.' : '*nezvedne oči od míčku* Report? Ne? Tak co tady děláte? Rušíte mi strategii.'),
          do: (g) => { if (g.hour >= 15) g.mod('stress', 1); },
          choices: [
            { text: 'Co přesně má v reportu být?', reply: 'Čísla. Grafy. Hlavně ať to vypadá, že rosteme.' },
            { text: 'Můj počítač pořád nefunguje.', if: (g) => g.f('pc_broken_seen') && !g.f('pc_fixed'), once: true, reply: '*zamíří, patuje, mine* Vidíte? Ani já nemám vždycky ideální podmínky. A taky si nestěžuju. Od toho máme IT. Někde dole.' },
            { text: 'Hrajete golf? Teď? V kanceláři?', once: true, reply: 'Strategický meeting. Každý pat je rozhodnutí. Každá jamka je kvartál. Tahle jamka je… letošní třetí kvartál.' },
            { text: 'Kdy máte vlastně volno vy?', once: true, reply: 'Já? Já mám golf. To je taky práce. Networking.' },
          ],
        },
        deliver: {
          text: 'To je report? Ukažte…',
          choices: [{ text: 'Předat report', next: 'delivered', do: (g) => { g.take('report'); g.set('q_report', 2); mainQuestDone(g); g.set('report_done_day', g.day); if (!g.f('report_late')) g.relAdd('boss', 1);  } }],
        },
        delivered: {
          text: (g) => (reportColors(g)
            ? `Hm. Modrá a oranžová! Grafy rostou a jsou přesně v korporátních barvách. ${g.name}, vy jste talent! Možná z vás jednou bude středně vyšší management.`
            : `Hm. Grafy rostou. Barvy jsou… skoro korporátní. Dobře, ${g.name}. Možná z vás jednou bude středně vyšší management.`),
          do: (g) => { g.toast(reportColors(g) ? 'Úkol splněn! Ředitel je nadšený ⭐⭐' : 'Úkol splněn! ⭐'); payReport(g); },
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
        ...IT_NODES,
        root: {
          text: (g) => (g.npcRoom('ajtak') === 'kitchen' ? '*mezi dvěma soustami* Jsem na obědě. Stav služby: nedostupná. Odhad obnovení: čtyřicet pět minut, plus mínus guláš.'
            : g.f('it_hostile') ? '*ani se neotočí* Á, eskalace z HR. Tvoje oprávnění jsme snížili na úroveň „host bez Wi-Fi“. Co chceš?'
            : g.f('pc_fixed') ? 'Zase ty? Tvůj incident je uzavřený. Znovuotevření se schvaluje ve třech kolech. Co zas?'
            : g.f('it_ready') ? '*sundá jedno sluchátko* No? V bodech, prosím.'
            : g.f('it_restart_order') ? (g.f('it_restart_done') ? '*ani se neotočí* Tak co? Proběhl restart dle postupu?' : '*ani se neotočí* Restartoval jsi? Ne? Pak je tvůj požadavek ve stavu „čeká na uživatele“. Navždy.')
            : g.f('it_smoke') ? '*kašle* Někdo nám zapálil ventilaci! Havarijní plán, bod tři: větrat a hledat viníka. *všimne si tě* Kdo jsi? To je fuk. Co chceš?'
            : '*sundá jedno sluchátko* Kdo tě sem pustil? Fyzický přístup do IT je incident priority jedna. …No nic. Co chceš?'),
          choices: [
            { text: 'Nemáš pro mě nějakou hru na odreagování?', minRel: 5, if: (g) => !g.f('doom') && inIT(g), do: (g) => { g.set('doom'); g.toast('Na tvém počítači přibyla hra DOOM 👹'); },
              reply: '*mrkne* Nasadím ti Dooma vzdáleně. V logu to bude jako kritická bezpečnostní záplata. Technicky tě to ochrání. Před prací.' },
            { text: 'Můj počítač má modrou obrazovku.', if: (g) => inIT(g) && !g.f('pc_fixed') && !g.f('it_laughed'), next: 'laugh1' },
            { text: 'Restartoval jsem to. Pořádně. Nepomohlo.', if: (g) => inIT(g) && g.f('it_restart_done') && !g.f('it_ready') && !g.f('pc_fixed'), next: 'terms' },
            { text: 'Vždyť jsem to restartoval už ráno!', if: (g) => inIT(g) && g.f('it_restart_order') && !g.f('it_restart_done') && !g.f('pc_fixed'), do: restartStress, reply: 'Ranní restart proběhl mimo servisní okno. Ten se nepočítá. Běž nahoru a restartuj to pořádně. Podle postupu.' },
            { text: 'Tak mi s tím pomoz. Prosím.', if: (g) => inIT(g) && g.f('it_ready') && !g.f('pc_fixed'), next: 'terms' },
            { text: 'Tady je ticket. A kafe.', if: (g) => inIT(g) && g.f('it_ready') && !g.f('pc_fixed') && g.has('ticket') && g.has('coffee'), next: 'fix' },
            { text: 'Kde vezmu kafe?', if: (g) => g.f('it_ready') && !g.f('pc_fixed') && !g.has('coffee'), reply: 'Kuchyňka ve druhém patře, dveře z front office. Hrnky jsou v myčce. Čisté. V rámci SLA.' },
            { text: 'Spravíš mi to teď? Když už jsi tady…', if: (g) => g.npcRoom('ajtak') === 'kitchen' && !g.f('pc_fixed'), reply: 'Na obědě nejsem IT. Jsem jen chlap s gulášem. Tickety přijímám za tři čtvrtě hodiny ve sklepě.' },
            { text: 'Tiskárna hlásí zásobník C.', if: (g) => g.f('print_sent') && !g.f('printer_fixed'), reply: 'Tiskárny nejsou IT. Tiskárny jsou facility management s prvky okultismu. Jdi za panem Navrátilem, údržbářem.' },
            about('Nevíš, co vlastně nahoře děláme?', 'Tickety. Všechno, co nahoře uděláte, nakonec skončí jako ticket. Formálně tedy vyrábíte tickety. My je pak archivujeme.'),
            ...IT_DEAL,
            { text: 'Proč sedíte ve sklepě?', once: true, reply: 'Okna jsou bezpečnostní riziko a denní světlo nemá SLA. A ve sklepě nás nenajde ředitel. Zatím to funguje.' },
            { text: 'Proč máte před dveřmi vysavač s minou?', once: true, reply: 'Fyzická vrstva zabezpečení. Mina je falešná. Vysavač bohužel ne, ten tě fakt přejede.' },
            { text: 'Ten šéf se úplně zbláznil…', once: true, reply: 'To není chyba, to je vlastnost. Zdokumentovaná. Opravovat se nebude.' },
          ],
        },
        laugh1: { text: '*otočí se ke klukům* Pánové, máme tu modrou obrazovku. Nahlášenou osobně. Ústně. Bez ticketu.', next: 'laugh2' },
        laugh2: { who: 'kaja', text: '*řehtá se* A zkoušel jsi to vypnout a zapnout? To je první úroveň podpory a dostáváš ji zadarmo.', next: 'laugh3' },
        laugh3: { who: 'mirek', text: 'Moment, zeptám se AI. …AI doporučuje eskalovat na AI. Uzavírám jako „vyřešeno“.', next: 'restart_order', do: (g) => g.set('it_laughed') },
        restart_order: {
          text: 'Tak hele, nováčku. Postup je jasný. Krok jedna: restart. Krok dva: restart. Ke kroku tři se zatím nikdo nedostal. Restartoval jsi?',
          choices: [
            { text: 'Ano. Desetkrát.', do: (g) => { g.set('it_restart_order'); restartStress(g); }, reply: 'Uživatelé vždycky restartovali. Podle logů nikdy. Běž nahoru, restartuj to pořádně a pak přijď.', end: true },
            { text: 'Ne…', do: (g) => { g.set('it_restart_order'); restartStress(g); }, reply: 'No vidíš. Devadesát procent naší práce je tahle věta. Běž nahoru, restartuj to a pak přijď. Nebo nechoď.', end: true },
          ],
        },
        terms: {
          do: (g) => g.set('it_ready'),
          text: (g) => [
            'Restartoval a nepomohlo. Hm. V naší znalostní bázi se to vede jako „očekávané chování“.',
            'Hele, nahoru nejezdíme. Výtah tam jezdí, my ne. Já jen v pátek na poradu vedení, a to se vede jako služební cesta. Nahoře je denní světlo a ředitel. Obojí je mimo rozsah naší podpory.',
            g.has('ticket')
              ? 'Ticket máš, to je začátek. Ale bez kafe se nic nenasazuje. Ani já, ani tvůj počítač. Dones kafe a spravím ti to vzdáleně.'
              : 'Já jsem vedoucí IT. Dělám eskalace a strategii. S takovýmhle se chodí na first level support, to jsou tady kluci. Zeptej se jich. *nasadí si sluchátko zpátky*',
          ],
          choices: [
            { text: 'Fakt nikdo nepůjde nahoru?', if: (g) => !g.f('bra_offer') && !g.f('it_hostile'), once: true, replyWho: 'kaja', reply: '*ztiší hlas* Já bych šel. Ale něco to stojí. Pojď pak za mnou.', do: (g) => g.set('kaja_hint') },
          ],
        },
        fix: {
          text: 'Konečně… *srk* Ticket 4711, priorita „někdy“. *ťuk ťuk ťuk* Vzdálená plocha, restart… Hotovo. Nainstaloval jsem ti aktualizace. Všech 147. Další restart si naplánuj až na důchod.',
          do: (g) => { g.take('coffee'); g.take('ticket'); g.set('pc_fixed'); g.advance(15); g.relAdd('ajtak', 1); g.toast('Počítač opraven 💻'); },
        },
      },
    },

    kaja: {
      start: 'root',
      nodes: {
        ...IT_NODES,
        root: {
          text: (g) => (itAway(g) && kajaLegend(g)
            ? (g.f('kaja_pw') ? '*šťouchne do tebe loktem* Legenda! Tak co, už jsi ve Frantově počítači?' : '*rozzáří se* Ty vole, já tomu pořád nemůžu uvěřit. Tys jí tu podprsenku fakt ukradl! Ty seš legenda.')
            : g.f('it_hostile') ? '*zaklapne notebook* Hele, udavač. Tady nic, tady nikdo.' : g.f('pc_fixed') ? '*hraje hru* Hm?' : '*nehne se od monitoru* Co je?'),
          choices: [
            // odměna za pravou Vendulinu podprsenku: jen Frantovo heslo, nic dalšího
            { text: 'Hele, když už tě tady mám… Potřeboval bych se dostat do Frantova počítače. Nezjistil bys mi jeho heslo?', if: (g) => itAway(g) && kajaLegend(g) && !frantaPwKnown(g), next: 'pw1' },
            { text: 'Jaký že to bylo Frantovo heslo?', if: (g) => g.f('kaja_pw') && g.f('q_deal') === 1 && !g.f('inquiry_found'), reply: 'Biceps. Jako ten sval, co mu chybí v hlavě.' },
            { text: 'Proč nejsi na teambuildingu?', if: (g) => itAway(g), once: true, reply: 'Paintball s vedením. Vedení má pušky, my vesty. Řekl jsem, že mám alergii na vedení. Mám i potvrzení. Od sebe.' },
            { text: 'Prý bys šel nahoru spravit počítač?', if: (g) => g.f('it_ready') && !g.f('pc_fixed') && !g.f('bra_offer') && !g.f('it_hostile'), next: 'offer' },
            { text: 'Tak ještě jednou. Co přesně chceš?', if: (g) => g.f('bra_offer') && !g.f('pc_fixed') && !g.has('bra'), reply: 'Podprsenku asistentky ředitele. Do vitríny. Je to sázka s klukama z účtárny. Dlouhá historie.' },
            { text: 'Dobře. Tu podprsenku ti seženu.', if: (g) => g.f('bra_offer') && !g.f('bra_accepted') && !g.f('pc_fixed') && !g.has('bra'),
              do: (g) => { g.set('bra_accepted'); g.toast('Úkol přijat: podprsenka asistentky pro Káju 👙'); }, reply: '*mrkne* Věděl jsem, že jsi náš člověk. Vitrína čeká.' },
            { text: 'Mám to.', if: (g) => g.has('bra') && !g.f('pc_fixed'), next: (g) => (fakeBra(g) ? 'deal_fake' : 'deal') },
            ...IT_DEAL,
            { text: 'Co je to za vitrínu?', if: (g) => g.npcRoom('kaja') === 'it_office', once: true, reply: 'Síň slávy IT. Kšiltovka z teambuildingu, trofej z fotbálku, vstupenka na večírek 2019, klávesnice, do které ředitel vylil kafe, myš z roku 1998, poslední funkční toner. A jedno místo rezervované. Na sázku.' },
          ],
        },
        offer: {
          text: ['*rozhlédne se a ztiší hlas* Jo, šel bych. Osobně. Nahoru. Po schodech.', 'Ale něco za něco. Přines mi podprsenku asistentky ředitele.'],
          do: (g) => { g.set('bra_offer'); g.toast('Kája chce… protislužbu. 🙈'); },
          choices: [
            { text: 'Dobře. Seženu ji.', if: (g) => !g.f('bra_accepted'), do: (g) => { g.set('bra_accepted'); g.toast('Úkol přijat: podprsenka asistentky pro Káju 👙'); },
              reply: '*mrkne* Věděl jsem, že jsi náš člověk. Vitrína čeká.', end: true },
            { text: 'Cože?!', once: true, reply: 'Do vitríny. Je to sázka. Neptej se.' },
            { text: 'To nemyslíš vážně.', once: true, reply: 'Myslím. A pospěš si, ve čtyři mi končí směna. Teda… jako by mi začínala.' },
            { text: 'Tohle nahlásím.', once: true, reply: '*pokrčí rameny* Klidně. Uvidíme, komu se pak bude restartovat počítač. Pořád dokola.' },
          ],
        },
        pw1: { text: 'Pro tebe? Počkej.', next: 'pw2' },
        pw2: { text: '*vytáhne mobil, chvíli do něj zuřivě ťuká, zamračí se, něco si zamumlá, ťukne ještě dvakrát a pak se na tebe spokojeně podívá*', next: 'pw3' },
        pw3: { text: 'Biceps. Má tam biceps.', do: (g) => { if (!g.f('kaja_pw')) { g.set('kaja_pw'); g.toast('Heslo do Frantova počítače: biceps'); } } },
        // falešná podprsenka ze ztrát a nálezů: hráč doufá, že to Kája zbaští
        deal_fake: {
          who: 'player',
          text: '*v duchu* Sakra, doufám, že mi to sežerou…',
          do: (g) => { const s = g.stat('stress'); if (s < 9) g.setStat('stress', Math.min(s + 5, 9)); },
          next: 'deal',
        },
        deal: {
          text: (g) => [
            g.f('bra_from') === 'locker'
              ? '*převezme ji s posvátnou úctou* Ty jo. Přímo z její skříňky? Jsi legenda. Tohle se nikdy nestalo.'
              : '*převezme ji s posvátnou úctou* Ty jo. To je ona? …Jo. To je ona. Určitě.',
            'Slovo ajťáka. Jedu nahoru. *odchází k výtahu a na dvacet minut mizí v denním světle*',
          ],
          do: (g) => {
            g.take('bra'); g.take('ticket'); g.set('pc_fixed'); g.set('bra_deal'); g.relAdd('kaja', 2); g.advance(20); 
            g.toast('Počítač opraven. Kája má novou trofej do vitríny 🏆');
          },
        },
      },
    },

    mirek: {
      start: 'root',
      nodes: {
        ...IT_NODES,
        root: {
          hostile: '*nezvedne oči* AI říká, že s tebou nemám ztrácet čas.',
          friendly: 'Ahoj! AI říká, že jsi v pohodě. A AI se nikdy nemýlí. Skoro.',
          text: 'Moment, zeptám se AI.',
          choices: [
            ...IT_DEAL,
            { text: 'Co tady vlastně děláš?', once: true, reply: 'Zadávám úkoly AI. AI je dělá. Pak AI kontroluje, jestli je udělala. Já kontroluju, jestli kontrolovala. Plný úvazek.' },
            { text: 'Může mi AI spravit počítač?', if: (g) => !g.f('pc_fixed'), reply: 'AI říká: „Zkuste to vypnout a zapnout.“ Vidíš? Už je skoro jako my.' },
            { text: 'Kdo je vlastně váš šéf?', once: true, reply: '*kývne hlavou ke stolu se třemi monitory* Radek Šváb. Vedoucí IT. Visí nahoře na recepci jako zaměstnanec měsíce, březen 2019. Skener ho zná líp než nás.' },
          ],
        },
      },
    },

    // ---------- asistentka ředitele a uklízečka ----------
    vendula: {
      start: 'root',
      nodes: {
        root: {
          hostile: (g) => (g.f('onboarded') && !['kitchen', 'recepce'].includes(g.npcRoom('vendula')) ? '*nezvedne oči* Pan ředitel nemá čas. Pro vás nikdy.' : null),
          friendly: (g) => (g.f('onboarded') && !['kitchen', 'recepce'].includes(g.npcRoom('vendula')) ? '*usměje se* Á, vy. Pan ředitel hraje. Ale pro vás bych ho skoro i vyrušila.' : null),
          text: (g) => (atLunch(g, 'vendula') ? 'Mám oběd. Přístup k panu řediteli se teď nefiltruje. Bohužel.'
            : g.npcRoom('vendula') === 'recepce' ? '*drží obří kytici* Někdo mi poslal květiny! Dvanáct let nic a teď růže. …To jste nebyl vy, že ne?'
            : !g.f('onboarded') ? 'Dobrý den. Máte domluvenou schůzku? Nemáte. Máte vůbec kartu? Nemáte. Personální je v prvním patře.'
            : 'Pan ředitel má strategický meeting. Hraje minigolf na koberci. Běžte dál, ale nic nerozbijte. A nešlapejte na jamku.'),
          choices: [
            { text: 'Co má pan ředitel na reportech nejradši?', minRel: 5, if: (g) => !g.f('insider'), do: (g) => { g.set('insider'); g.toast('Insider info: Vrána miluje modrou a oranžovou 🤫'); },
              reply: '*ztiší hlas* Modrou a oranžovou. Barvy svého golfového klubu. Report v těch barvách podepíše, i kdyby v něm byly samé ztráty.' },
            { text: 'Můžu jít za panem ředitelem?', reply: (g) => (g.f('onboarded') ? 'Dveře vpravo. Klepat nemusíte, stejně neodpoví.' : 'Bez vstupního dotazníku pro něj neexistujete. Pro mě taky ne.') },
            { text: 'Jak dlouho tady pracujete?', once: true, reply: 'Dost dlouho na to, abych věděla, kdo co bere z kuchyňky. A kdo co bere odjinud.' },
            { text: 'Máte ráda květiny?', once: true, reply: 'Kdo nemá? Za dvanáct let mi tu nikdo neposlal ani kaktus. Kurýr by stejně musel nechat kytku na recepci, sem nahoru nikoho cizího nepouštím.' },
            { text: 'Kdo ví…', if: (g) => g.npcRoom('vendula') === 'recepce', once: true, do: (g) => g.relAdd('vendula', 1), reply: '*zčervená* Kdo ví… No. Musím je dát do vody. A pak zpátky nahoru. Pan ředitel beze mě neví, kde má dveře.' },
            whereAccounting('Účtárna je ve čtvrtém. Odblokuji vám to. Pan ředitel tam stejně nikdy nejezdí, říká, že tam „smrdí realita“.'),
            { text: 'Kdy chodíte na oběd?', once: true, reply: 'Ve dvanáct. A skříňku mám zamčenou, kdyby vás to zajímalo. …Proč by vás to zajímalo?' },
            { text: 'Hezké… boty.', once: true, do: (g) => { g.relAdd('vendula', -1); }, reply: 'Tohle si zapíšu. A nebude to pozitivní.' },
            { text: 'Nepůjčila byste mi… podprsenku?', if: (g) => g.f('bra_offer') && !g.has('bra') && !g.f('pc_fixed'), next: 'outrage' },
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
          hostile: (g) => (g.npcRoom('bozena') === 'uklid' ? null : '*vytírá ti přímo pod nohama* Uhni. Jo, ty.'),
          friendly: (g) => (g.npcRoom('bozena') === 'uklid' ? null : '*opře se o mop* Á, ty. Jedinej, kdo po sobě uklidí hrnek. Co potřebuješ, zlatíčko?'),
          text: (g) => (g.npcRoom('bozena') === 'uklid' ? 'Tady se nepleteš. Tady se uklízí. Co chceš?' : '*vytírá* Nešlapej mi na mokrý. Já to uklidím, ty si dej pozor, kdo co bere.'),
          choices: [
            about('Nevíte, o čem tahle firma vlastně je?', 'O bordelu. Všechno je to o bordelu. Vy ho děláte, já ho uklízím. Zbytek jsou porady.'),
            { text: 'Hledám… podprsenku. Pro Káju.', if: (g) => g.f('bra_accepted') && !g.has('bra') && !g.f('pc_fixed') && !g.f('bra_lost_taken') && !g.f('boz_coffee_req'), next: 'lost_found' },
            { text: 'Nesu vám kafe.', if: (g) => g.f('boz_coffee_req') && !g.f('boz_key_given') && g.has('coffee'), next: 'coffee_thanks' },
            { text: 'Kde mám vzít to kafe?', if: (g) => g.f('boz_coffee_req') && !g.f('boz_key_given') && !g.has('coffee'), reply: 'V kuchyňce ve druhém patře, dveře z front office. Hrnky jsou v myčce. A nešlapej mi tu po mokrým, než se vrátíš.' },
            { text: 'Co je v té krabici ztrát a nálezů?', if: (g) => g.f('lost_seen'), once: true, reply: 'Všechno, co tu lidi ztratí. Klíče, nervy, podprsenky z vánočního večírku. Nesahat.' },
            { text: 'Jak dlouho tu uklízíte?', once: true, reply: 'Od doby, kdy tu byl ještě koberec. Koberec odešel. Já zůstala.' },
            { text: 'Proč je vlastně na chodbě před IT vysavač s minou?', if: (g) => !!g.f('it_hall_seen'), once: true, reply: 'To je ajťáků. Můj vysavač je normální. Jen mi ho vždycky ukradnou a nalepí na něj krabici.' },
          ],
        },
        lost_found: {
          text: [
            '*opře se o mop a dlouze se na tebe podívá* Pro Káju, co? Každej rok někdo přijde.',
            'Ve ztrátách a nálezech jedna je. V úklidový komoře, od vánočního večírku 2019. Čí je, nevím. Kája to stejně nepozná.',
            'Klíče vám půjčím, ale nejdřív mi doneste kafe. Od rána tady vytírám a všichni po mně akorát šlapou.',
          ],
          do: (g) => { g.set('boz_coffee_req'); g.toast('Úkol: přines Boženě kafe ☕'); },
        },
        coffee_thanks: {
          text: ['*vezme hrnek oběma rukama a zavře oči* No vidíš. Ty jediný.', '*vytáhne z kapsy zástěry velký klíč* Na. Od úklidový komory. Krabice je hned u dveří. A hrnek si vem zpátky, já mám svůj.'],
          do: (g) => { bozenaCoffee(g); },
        },
      },
    },

    // ---------- vedlejší quest „Obchodník s deštěm“ ----------
    richard: {
      start: 'root',
      nodes: {
        root: {
          hostile: '*nezvedne oči od pasiánsu* Teď ne. Prohrávám s počítačem. Zase.',
          friendly: '*zavře pasiáns* Á, můj člověk! Co potřebuješ? Pro tebe mám vždycky čas. Teda… pro tebe ho mám nejvíc.',
          text: '*nezvedne oči od pasiánsu* Moment… červená na černou… Co je?',
          choices: [
            about('O čem je vlastně tahle práce?', 'O obchodu. Obchodník prodá, co nemáme, zákazníkovi, který to nepotřebuje. A pak to nějak vyřeší sklad.'),
            { text: 'Co to hraješ?', once: true, reply: 'Pasiáns. Simulace trhu. Karty jsou zákazníci, já jsem obchodník. Zatím vedou karty.' },
            { text: 'Co vlastně prodáváš?', once: true, reply: 'Na vizitce mám „Senior Sales Rainmaker“. Obchodník s deštěm. Přináším kšefty jako déšť. Naposledy pršelo v roce 2019.' },
            { text: 'Vypadáš nějak vyprahle.', if: (g) => !!g.f('q_stock') && !g.f('q_rain'), next: 'rain' },
            { text: 'Kde že je ten sklad vody?', if: (g) => g.f('q_rain') === 1, reply: 'Za kuchyňkou. Ty dveře, co byly vždycky zamčený. Barely má na starosti pan Česílko. Je to… svérázný člověk. Hodně mokrý.' },
            { text: 'Nesu plný barel.', if: (g) => g.has('barel_plny'), do: (g) => rainDone(g), next: 'rain_done' },
            // hlavní quest 4: Dušan hráče poslal za Richardem, ať mu poradí cestu do skladu
            { text: 'Nevíš, kde je logistika?', if: (g) => !!g.f('sklad_ask_richard') && !!g.f('q_stock'), once: true,
              reply: '*zasměje se* Logistika? Tam mě Dušan posílá pokaždý, když něco prodám. Zadníma dveřma za recepcí do kuřárny a pak úplně vpravo k rampě. Dole kouří pan Bedna, manažer skladu. Obchodníky moc nemusí. Teda vůbec.' },
            { text: 'Jak ti chutná ta voda?', if: (g) => g.f('q_rain') === 4, once: true, reply: '*zamlaská* Má takovou… strukturu. A charakter. Odkud je? Vlastně to nechci vědět.' },
          ],
        },
        rain: {
          text: ['*olízne si rty* Došel barel s vodou. Od rána. Já jsem obchodník, já potřebuju mluvit. A na mluvení potřebuju vodu.',
            'Kdybys sehnal novej barel, byl bys můj člověk. Ale fakt můj. Mám i nějakou provizi stranou.'],
          choices: [
            { text: 'Seženu nový barel.', do: (g) => { g.set('q_rain', 1); g.toast('Nový vedlejší úkol: Obchodník s deštěm 💧'); },
              reply: '*rozzáří se* Skvělý! Barely má na starosti pan Česílko. Sklad vody je za kuchyňkou.', end: true },
            { text: 'Teď ne.', reply: 'Chápu. Taky nic nedělám hned. *vrátí se k pasiánsu*', end: true },
          ],
        },
        rain_done: {
          text: ['*natočí si kelímek a napije se* …Má to takovou… strukturu. A trochu to chutná po holubovi.',
            'Ale je to mokrý! Ty seš můj člověk. Tady máš tři stovky z mý provize. Nikomu to neříkej. Hlavně ne Dušanovi.'],
        },
      },
    },
    cesilko: {
      start: (g) => (g.f('q_rain') === 1 && !g.f('rain_barel') ? 'intro' : 'root'),
      nodes: {
        intro: {
          text: ['*poklepe na kohoutek* Kap. … Kap. Dobrý den, mladý pane. Česílko, správce skladu vody.', 'Barely, kohoutky, potrubí. To všechno je moje. A ty hrnečky taky.'],
          choices: [{ text: 'Došel barel s vodou na front office. Potřebuju nový.', next: 'nowater' }],
        },
        nowater: {
          text: ['Nový? Rád bych. Jenže od rána neteče voda. Vidíte? *kap* Takhle naplním barel do pátku. Příštího roku.',
            'Jediná voda v budově je teď na záchodech. Tam teče jinej okruh. Šedá voda z nádrže na střeše.',
            '*podá ti prázdný barel* Tady máte prázdnej. Napusťte ho nahoře z nádrže. Já si to zapíšu. Do vody.'],
          do: (g) => { if (!g.f('rain_barel')) { g.set('rain_barel'); g.give('barel'); g.set('q_rain', 2); g.toast('Získáno: Prázdný barel 🛢️'); } },
          choices: [
            ROOF_ASK,
            { text: 'Díky.', reply: 'Není zač. Kap.', end: true },
          ],
        },
        root: {
          text: (g) => (g.f('q_rain') === 4 ? '*kap* Prý jste přinesl vodu ze střechy. Šikovnej. Kdybyste někdy chtěl pracovat u vody, víte, kde mě najdete.' : '*kap* … *kap* Dobrý den, mladý pane.'),
          choices: [
            ROOF_ASK,
            { text: 'Teče už voda?', if: (g) => g.f('q_rain') === 2 || g.f('q_rain') === 3, reply: 'Kap. … Kap. Ne.' },
            { text: 'Proč máte ty hrnky dnem vzhůru?', once: true, reply: 'To jsou… hrnky z kuchyňky. Schnou. Pod každým je… nic. Nic tam není. Nedívejte se tam.' },
            { text: 'Myslel jsem, že ve firmě pijeme balenou vodu z hor. Že se sem dováží.', once: true,
              reply: '*zasměje se, až mu z šosu kápne* Z hor? Ale jo, z hor. Z Kohoutovických hor, mladý pane. *poklepe na kohoutek* Tady to pramení. Stáčím ji rovnou z kohoutku a na barel dám nálepku „Horský pramen“. Nikdo si zatím nestěžoval.' },
            { text: 'Vy jste vodník?', once: true, reply: 'Správce skladu vody. „Vodník“ je hanlivé označení. Na smlouvě mám „specialista pro kapalné procesy“. *z šosu mu kápne*' },
          ],
        },
      },
    },
    umyvaci: {
      start: 'root',
      nodes: {
        root: {
          text: '*opírá se o plošinu* Nazdar. Jestli jdeš kvůli oknům, tak dneska ne. Dneska plánujeme.',
          choices: [
            { text: 'Co tady děláte?', once: true, reply: 'Myjeme okna. Teda… teď zrovna ne. Teď máme strategickou pauzu.' },
            { text: 'Jak dlouho trvá umýt všechna okna?', once: true, next: 'win1' },
            { text: 'Můžete mě vzít nahoru na střechu?', if: (g) => g.f('q_rain') === 2 && !g.f('gondola_ok'), next: 'roof1' },
            { text: 'Mám osvědčení.', if: (g) => g.has('osvedceni') && !g.f('gondola_ok'), do: (g) => gondolaOk(g), next: 'cert_ok' },
          ],
        },
        win1: { who: 'umyvac1', text: 'Budova má tisíc dvě stě oken. Dřív jsme dávali tři denně. Pak jsme tempo postupně snižovali. Teď jedno. Optimalizace.', next: 'win2' },
        win2: { who: 'umyvac2', text: 'A budova je tak velká, že než umyjeme poslední okno, můžeme zase začít prvním. Perpetuum mobile.', next: 'win3' },
        win3: { who: 'umyvac1', text: 'Firma zjistila, že pronajímat si tuhle službu nemá smysl. Tak nás zaměstnala na plný úvazek. Teď máme jistotu. A stravenky.' },
        roof1: { who: 'umyvac1', text: 'Na střechu? Klidně. Ale nejdřív osvědčení o absolvování školení speciálního horolezeckého vybavení. Bez papíru ani metr.', next: 'roof2' },
        roof2: { who: 'umyvac2', text: 'Předpisy. My je nepsali. My je jenom dodržujeme. Když se zrovna díváme.', next: 'roof3' },
        roof3: { who: 'umyvac1', do: (g) => g.set('cert_asked'), text: 'Osvědčení dělá personální. Paní Zahořklá. Hodně štěstí.' },
        cert_ok: { who: 'umyvac1', text: '*prohlédne osvědčení proti světlu* Razítko, podpis, Zahořklá. Sedí. Tak nastupuj, horolezče. Ovládání je jednoduchý: nahoru, dolů a „sakra“.' },
      },
    },

    // ---------- BOARD ----------
    // členové boardu nemají čas (Sýkorová a Holub na páteční poradě mají starou hlášku)
    boardie: {
      start: (g) => (hangover(g) ? 'hangover' : snowOn(g) ? 'rave' : g.room === 'meeting' ? 'party' : 'root'),
      nodes: {
        // pařba (sněžné dělo) a ráno po ní
        rave: { text: () => ['*šňup* Teď ne! Sněží!', 'KPI?! Žádný KPI! *plazí se pryč*', '*olizuje koberec* Tohle je ten nejlepší kvartál!', '*běží kolem tebe* Disrupce!!!'][Math.floor(Math.random() * 4)] },
        hangover: { text: () => ['*chrápe v prádle na koberci* …KPI… zzz…', '*zamumlá ze spaní* Ještě jeden slajd… zzz', '*převalí se* Kdo mi vzal kalhoty… zzz', '*chrápe* …EBITDA… *chrápe*'][Math.floor(Math.random() * 4)] },
        root: {
          text: () => {
            const L = ['Teď ne. Sestavujeme KPIs.', 'Nemáme čas, sestavujeme KPIs. KPI na sestavování KPIs.', 'Teď ne. Jestli jdete kvůli diverzitě, ta sedí támhle. My sestavujeme KPIs.', '*nezvedne oči* KPIs. Sestavujeme. Vy ne.'];
            return L[Math.floor(Math.random() * L.length)];
          },
        },
        party: {
          text: 'Vy jste kdo? Vyšší management? Ne? Tak tohle jste neviděl.',
          choices: [{ text: 'Nic jsem neviděl.', reply: 'Výborně. Máte budoucnost.' }],
        },
      },
    },
    barman: {
      start: (g) => (hangover(g) ? 'hangover' : 'root'),
      nodes: {
        hangover: { text: '*leží u baru s utěrkou přes obličej* …vypitý… zavřeno… zzz' },
        root: {
          text: (g) => (snowOn(g) ? '*leští skleničku a uhýbá vločkám* Happy hour se protáhla. Do konce kvartálu.' : '*leští skleničku* Bar je jen pro board. Ty nejsi board. Ale dívat se můžeš.'),
          choices: [
            { text: 'Čím by se dala Vlasta pobavit?', if: (g) => !!g.f('vlasta_deal') && !g.f('snow_day'), do: (g) => g.set('cannon_tip'),
              reply: '*ztiší hlas* Vlasta? To má rádo sněžný dělo. Vlasta je „to“, jo, nesplet se. Jenže dělo je prázdný. Náplň by moh sehnat Kouřil z kuřárny. Ten sežene všechno. Kromě práce.' },
            { text: 'Co si tu dávají?', once: true, reply: 'Whisky, šampaňský a… cukr. Hodně cukru. Kafe nepije nikdo.' },
            { text: 'Co tu dělá ta taneční tyč?', once: true, reply: 'Teambuilding. Minulý kvartál na ní CFO předváděla, jak roste EBITDA. Rostla. Pak spadla. EBITDA taky.' },
          ],
        },
      },
    },
    vlasta: {
      start: 'root',
      nodes: {
        root: {
          text: (g) => (hangover(g) ? '*sedí u stolu a usmívá se od ucha k uchu* Ahoj, zlato. To byla pařba! Board je mimo provoz. Poprvé v historii nikdo nesestavuje KPI.'
            : snowOn(g) ? '*tleská a chytá vločky „cukru“* Tohle je vzrůšo! Konečně tu něco žije!'
            : (g.f('vlasta_talks') || 0) > 1 ? '*zvedne oči od kalendáře* Ty zase? Výborně. Konečně někdo, kdo nesestavuje KPI.'
            : '*houpe se na židli a nudí se* Ahoj. Ty nejsi z boardu, viď? To je vidět. Máš v očích ještě naději.'),
          do: (g) => g.add('vlasta_talks', 1),
          choices: [
            { text: 'Co tady vlastně děláte?', once: true, reply: 'Na vizitce mám „ředitelka pro diverzitu a inkluzi“. V praxi jsem splněná evropská směrnice. Asiatka, černá, trans a lesba. Čtyři kvóty v jedné osobě. Board je na mě hrdej. Ušetřili tři platy. A říkej mi „to“. Vlasta je to. Pátá kvóta zadarmo.' },
            { text: 'A k čemu jste v boardu?', once: true, reply: 'Abych bylo na fotce. Ve výroční zprávě stojím vždycky uprostřed. Hlasovat nesmím, abych prý „nezkreslilo výsledky“. Ale v prezentaci pro Brusel jsem na každém slajdu.' },
            { text: 'Odkud pocházíte?', once: true, reply: 'Z Ostravy. Ale máma je z Kantonu, takže v boardu všem říkám, že z Číny. V prezentacích to zní líp. „Mezinárodní tým“, to jsem já. Celej.' },
            { text: 'Jaké směrnice máte na starosti?', once: true, reply: 'Směrnice o inkluzivním oslovování: „Vážené kolegyně, vážení kolegové a vážení ostatní.“ Povinné školení „Diverzita za 15 minut“, které trvá čtyři hodiny. A kvóty na obrázky v PowerPointu: na každém slajdu jedna žena, jeden člověk jiné barvy a jedna kytka. Kytka je kvůli udržitelnosti.' },
            { text: 'Co to máte na stole?', once: true, reply: 'Kancelářské potřeby. Diverzita začíná u stolu. Bičík si jednou půjčila CFO „na motivaci týmu“, vrátila ho za týden a nikdo se neptal. A kalendář? Trans modelky z celýho světa. Taky diverzita. Prosinec je nejlepší.' },
            { text: 'Nudíte se?', once: true, reply: 'Strašně. Ostatní sestavují KPI. Já mám jedno KPI: být vidět. Splněno, když tu stojíš. Babička v Kantonu říkala: kdo nic nedělá, ať to aspoň dělá v hezkým saku.' },
          ],
        },
        // hlavní quest 4: překlad čínského manuálu ke kravám – něco za něco (vzrůšo = sněžné dělo)
        manual_deal: {
          text: ['*prolistuje manuál* Čínsky. Shenzhen. To přečtu, zlato, máma je z Kantonu.',
            'Ale nic není zadarmo. Něco za něco. *ukáže po kanceláři* Vidíš to? KPI, KPI, KPI. Je tu hrozná nuda. Zařiď mi nějaký vzrůšo a já ti to přeložím.'],
          do: (g) => { if (!g.f('vlasta_deal')) { g.set('vlasta_deal'); g.toast('Nový úkol: zařídit v boardu nějaké vzrůšo'); } },
        },
        manual_wait: { text: '*odstrčí manuál* Něco za něco, zlato. Pořád se tu nuda dá krájet. Nejdřív vzrůšo, pak čínština.' },
        manual_again: { text: '*mrkne do manuálu* Pořád stejný, zlato: když se kráva zasekne nebo zešílí, je nutné ji podojit. Pumpu máš na mém stole.' },
        manual: {
          text: [
            (g) => (hangover(g) ? '*pořád se usmívá* Po včerejšku ti přeložím cokoli, zlato. I daňový přiznání.' : '*celé zářící* Tohle je vzrůšo! Board se plazí po koberci! Slíbilo jsem to, tak dobře.'),
            '*vezme manuál a nasadí si brýle* Blostl Dynamics, made in Shenzhen. Máma by se smála. Tohle psal stroj, kterej se čínsky učil z jídelního lístku.',
            '*listuje* Dvanáct stran. Bezpečnost: na krávě nejezdit, nekrmit pravou trávou, nekouřit u ní… Záruka propadla… A tady, v tabulce poruch: „Pokud se kráva zasekne nebo zešílí, je nutné ji podojit.“',
            'Podojit. Robotickou krávu. *vrátí ti manuál* No, Shenzhen. Hodně štěstí, dojiči.',
            '*ukáže na svůj stůl* Na stole mám dojicí zařízení. Vakuová pumpa. Vezmi si ji. *mrkne* Mám jich víc.',
          ],
          do: (g) => { if (g.f('q_stock') === 2 && !g.f('manual_translated')) { g.set('manual_translated'); g.set('q_stock', 3); g.toast('Nový úkol: vzít si ze stolu Vlasty dojicí zařízení a podojit krávu 🐄'); } },
        },
      },
    },
    // ---------- SKLAD ----------
    rambo: {
      start: 'root',
      nodes: {
        root: {
          text: '*zvedne krabici jednou rukou a odloží ji* Čau. Neruš, mám sérii.',
          choices: [
            { text: 'Nevíš, co je s tou porouchanou krávou?', if: (g) => g.f('q_stock') >= 2 && !g.f('rambo_pw'), do: (g) => g.set('rambo_pw'),
              reply: 'Nevím, brácho. Já jen nosím, co krávy nedonesou. Ale na terminálu tady ve skladu je manuál ke kravám. Heslo je „bedna“. Jako šéf. *zasměje se*' },
            { text: 'Jaký že je heslo na terminál?', if: (g) => !!g.f('rambo_pw'), reply: 'Bedna. Jako šéf. Jako krabice. Jako já, když se mě někdo na něco ptá.' },
            { text: 'Kouřil říkal, že bys mohl mít nějaký… sypání do sněžného děla.', if: (g) => !!g.f('kouril_rambo') && !g.f('rambo_bag') && !g.f('snow_day'),
              do: (g) => { g.set('rambo_bag'); g.give('pytel_sypani'); g.toast('Získáno: Pytel sypání'); },
              reply: '*rozhlédne se po skladu a ztiší hlas* Máš kliku, brácho. Jedu na tajňačku dropshitting. Kupuju shit z Číny za pár šupů a prodávám ho s desetinásobnou marží. *vytáhne zpod regálu pytel* Sypání. Steroidy, kreatin, prášek do pečiva a něco, co v popisu zboží nebylo. Pro tebe zadarmo. Jako reklama.' },
            { text: 'Proč ti říkají Rambo?', once: true, reply: 'Robotizace vzala práci všem kromě mě. Přežil jsem. Jako Rambo. A čelenku nosím, aby mi pot nepadal do očí, když nosím, co krávy neunesou.' },
            { text: 'Kolik toho uneseš?', once: true, reply: 'Kráva unese dvacet kilo. Já unesu krávu. Zkoušeli jsme to. Šéf to podruhé nepovolil.' },
          ],
        },
        // po podojení porouchané krávy (minihra)
        milked: {
          text: ['*odloží krabici a zírá na krávu* Brácho… tys ji podojil? Naftou?',
            'Krávy zase jezdí. Díky, fakt. *poplácá tě po zádech, až ti zalehne v uších* Těch tisíc licencí vyskladníme. Do zítřka jsou u zákazníka.'],
        },
      },
    },

    // ---------- SKLAD (hlavní quest 4) ----------
    emil: {
      start: (g) => (g.f('q_stock') === 1 && !g.f('emil_met') ? (g.f('emil_who') ? 'problem' : 'intro') : 'root'),
      nodes: {
        intro: {
          text: '*típne cigáro o desku stolu a hned si zapálí další* Co chceš? Tady je sklad. Kanceláře jsou nahoře. Turisti taky.',
          choices: [{ text: 'Posílá mě Dušan. Potřebuje vědět, jestli můžete expedovat 1 000 licencí PREMIUM.', next: 'rant' }],
        },
        rant: {
          text: ['Tisíc?! *zakucká se kouřem*',
            'To jsou zase ti debilní obchodníci z front office. Domluví kšeft na zboží, který nemáme na skladě, a pak se diví. Myslej si, že sklad je kouzelnej klobouk. Sáhneš dovnitř a vytáhneš tisíc licencí.',
            '*změří si tě* A ty jsi odkud, že tě Dušan posílá?'],
          choices: [
            { text: 'Já? Já nejsem z front office. Taky mě ti obchodníci serou.', do: (g) => { g.set('emil_who', 'lie'); g.mod('stress', 3); g.relAdd('emil', 1); }, next: 'who_lie' },
            { text: 'Jsem z boardu. Přišel jsem se podívat, jak to tady funguje.', do: (g) => { g.set('emil_who', 'board'); g.mod('stress', 4); g.relAdd('emil', -1); }, next: 'who_board' },
            { text: 'Jsem z front office. Nový.', do: (g) => { g.set('emil_who', 'front'); g.relAdd('emil', -1); }, next: 'who_front' },
          ],
        },
        who_lie: {
          text: ['*rozzáří se* Konečně normální člověk! Víš, co mi minule prodali? Tři sta stolních lamp do pobočky, která neexistuje. Ještě teď je mám v regálu B2.',
            'Obchodníci. Celej den nadšení na poradách a pak neví, kde je sklad. *zasměje se, až se rozkašle*'],
          next: 'problem',
        },
        who_board: {
          text: ['*schová cigáro za záda* Z boardu. No jasně. *zakašle* Tak to vám řeknu, že tady všechno funguje. Skvěle. Přesně podle procesu.',
            '*kouř mu stoupá zpoza zad* …Skoro všechno.'],
          next: 'problem',
        },
        who_front: {
          text: 'No jasně. Další obchodník. Aspoň že to přiznáš. Tak poslouchej, obchodníku.',
          next: 'problem',
        },
        problem: {
          text: ['Tisíc licencí PREMIUM bych možná na skladě ještě vyškrábal. Někde vzadu. Pod BASIC.',
            'Jenže je tu jinej problém. Rozbila se mi jedna kráva. Robotická, od Blostl Dynamics. Něco v ní ruplo a teď odhání ostatní krávy. Kterou uvidí, tu vyžene.',
            'A krávy tady vozí všechno. Bez krav žádná expedice. Já nic nosit nebudu, mám ploténku.'],
          do: (g) => g.set('emil_met'),
          choices: [
            EMIL_CD,
            { text: 'Podívám se na to.', do: (g) => { if (g.f('q_stock') === 1) { g.set('q_stock', 2); g.toast('Nový úkol: podívat se na porouchanou krávu.'); } },
              reply: '*zapálí si další* Tak se podívej. Ale jestli tě ta kráva nakopne, tak jsem tě neviděl. Odpovědnost má Blostl Dynamics. Oni tvrděj, že my.', end: true },
          ],
        },
        root: {
          hostile: (g) => (g.f('emil_who') === 'board' ? '*schová cigáro za záda* Všechno funguje. Podle procesu. Ještě něco, pane z boardu?' : '*vyfoukne ti kouř do obličeje* No? Obchodníku.'),
          friendly: '*nabídne ti cigáro* Á, kolega. Teda normální člověk. Co je?',
          text: (g) => (g.npcRoom('emil') !== 'sklad' ? '*vyfoukne kouř* Teď ne. Jdu do skladu. Nebo ze skladu. Podle toho, kolik je hodin.'
            : g.f('q_stock') === 2 || g.f('q_stock') === 3 ? '*vyfoukne kouř* No? Kráva pořád řádí. Expedice stojí.'
            : g.f('q_stock') >= 4 ? '*vyfoukne kouř* Krávy jezdí, licence se balí. Tisíc kusů. Kdo by to do tebe řekl.' : '*vyfoukne kouř* No? Tady je sklad. Co potřebuješ?'),
          choices: [
            EMIL_CD,
            { text: 'Co se tý krávě vlastně stalo?', if: (g) => g.f('q_stock') === 2, once: true, reply: 'Kdo ví. Ráno přišla aktualizace z Blostl Dynamics. Od tý doby si myslí, že je býk.' },
            { text: 'Tady se smí kouřit?', once: true, reply: 'Krávám to nevadí. A kdo jinej by si tady stěžoval? Lidi tu nejsou. Teda kromě mě. A já si nestěžuju.' },
          ],
        },
      },
    },

    // ---------- MARKETING (6. patro) ----------
    nela: {
      start: 'root',
      nodes: {
        root: {
          hostile: '*ani nezvedne oči od mobilu* Hm. Tvoje energie je fakt red flag. Bye.',
          friendly: '*namíří na tebe mobil* Počkej, ty jsi takovej… corporate core. Můžu tě dát do story? Ne? Okay, co potřebuješ?',
          text: '*natáčí psa na mobil* Počkej, tohle je content. …Okay, co potřebuješ? Rychle, za dvě minuty mám story.',
          choices: [
            about('Nevíš, o čem je tady vlastně ta práce?', 'O vibes. My děláme vibes, front office z nich dělá KPI a vedení z KPI dělá další vibes. Cirkulární ekonomika.'),
            { text: 'Co tady vlastně děláte?', once: true, reply: 'Brand awareness. Corpora je teď na TikToku. Máme čtrnáct followerů. Jedenáct jsou boti a tři psi. Ale engagement je insane.' },
            { text: 'Proč je tu tolik psů?', once: true, reply: 'Dog friendly policy. Bez psů by sem nikdo z nás nenastoupil. Je to benefit. Já psa nemám, tak si ho půjčuju. Hlavně na story.' },
            { text: 'Proč sedíte až v šestém patře?', once: true, reply: 'Kvůli světlu. Ring light je fajn, ale golden hour ze šestýho patra je jinej level. A vedení je pod náma. Konečně jednou.' },
            { text: 'Ten šéf se úplně zbláznil…', once: true, reply: 'Valid. Ale neřeš to, nejsi v jeho reportingový lince. Já teda ani nevím, v čí jsem.' },
          ],
        },
      },
    },
    matyas: {
      start: 'root',
      nodes: {
        root: {
          hostile: '*nasadí si kapuci* Bro, ne. Dneska mám low social battery.',
          friendly: '*nastaví pěst* Yo, legenda je tady! Co je?',
          text: '*rozvalený na sedacím vaku s notebookem na břiše* Yo. Neříkej, že jdeš kvůli meetingu. Já meetingy nedělám. Já dělám async.',
          choices: [
            about('Nevíš, o čem je tady vlastně ta práce?', 'Storytelling. Každá firma potřebuje příběh. Náš příběh je, že máme příběh. Zbytek se ještě píše.'),
            { text: 'Čí jsou všichni ti psi?', once: true, reply: 'Corgi je můj, jmenuje se Pixel. Má víc followerů než celá firma. Buldoček je Pepa, ten je Stely. A zlatej retrívr je firemní, jmenuje se KPI. Nikdo neví, kdo ho krmí, ale pořád roste.' },
            { text: 'Kdo to tady po nich uklízí?', once: true, reply: 'Nikdo. Je to součást firemní kultury. Paní Božena sem nechodí, prej má ve smlouvě jen lidi.' },
            { text: 'Co znamená async?', once: true, reply: 'Že porady pouštím ze záznamu na dvojnásobnou rychlost. A stejně stačí poslední věta. Tam je vždycky „takže to uděláš ty“.' },
            { text: 'Ten šéf se úplně zbláznil…', once: true, reply: 'Real. Ale takoví jsou všichni boomer šéfové. Chce to nastavit boundaries.' },
          ],
        },
      },
    },
    stela: {
      start: 'root',
      nodes: {
        root: {
          hostile: '*nezvedne hlavu* Sorry, mám deep work. To je jako scrollování, ale pracovně. Bye.',
          friendly: '*usměje se* Hej, ahoj! Pepa tě má rád. To je pro mě dost silnej signál.',
          text: '*scrolluje na mobilu a na monitoru zároveň* Hm? Sorry, jsem v deep work. Co potřebuješ?',
          choices: [
            about('Nevíš, o čem je tady vlastně ta práce?', 'O hodnotách značky. Máme jich šest. Na žádnou si nevzpomenu, ale všechny je cítím.'),
            { text: 'Co je to tady za zápach?', once: true, reply: 'My tomu říkáme organický obsah.' },
            { text: 'Můžu si pohladit Pepu?', once: true, reply: 'Teď ne, má mental health day. Ale můžeš mu dát lajk. Má profil.' },
            { text: 'Jak dlouho tu pracuješ?', once: true, reply: 'Osm měsíců. Jsem tu nejdýl z celýho týmu. Dostala jsem za to sukulent. Umřel.' },
            { text: 'Ten šéf se úplně zbláznil…', once: true, reply: 'Red flag. Napiš to do anonymního průzkumu spokojenosti. Ten čte jen HR. A šéf. A jednou jsem ho viděla ležet v tiskárně.' },
          ],
        },
      },
    },

    kreativka: {
      start: 'root',
      nodes: {
        root: {
          hostile: (g) => (g.npcRoom('kreativka') !== 'kitchen' ? '*nesundá sluchátka* Hm. Jsem ve flow. Ruší mě tvoje aura.' : null),
          friendly: (g) => (g.npcRoom('kreativka') !== 'kitchen' ? '*sundá sluchátka* Ahoj! Zrovna jsem na tebe myslela. Teda na tvou barvu. Jsi totálně teal.' : null),
          text: (g) => (atLunch(g, 'kreativka') ? 'Mňam, quinoa s avokádem. Chceš ochutnat? Ne? Tvoje škoda.' : 'Ahoj. Co potřebuješ?'),
          choices: [
            about('Ty, o čem je vlastně naše práce?', 'O spokojenosti zákazníků. Myslím. Já jim dělám kruhy. Co s nimi dělá front office, to fakt nevím.'),
            { text: 'Na čem pracuješ?', once: true, reply: 'Na novém logu pro klienta. Je to kruh. Klient chce, aby byl víc kulatý.' },
            { text: 'Nevíš, kde mám hrnek?', if: (g) => g.f('it_ready') && !g.f('mug_found'), reply: 'Nový hrnek? V myčce v kuchyňce jich je spousta. Vezmi ten „Nejlepší zaměstnanec“, ten nikdo nechce.' },
            { text: 'Tiskárna nefunguje.', if: (g) => g.f('print_sent') && !g.f('printer_fixed'), reply: 'Na tu sahá jen pan Navrátil, údržbář. Poznáš ho podle cinkání klíčů. Dílnu má dole zamčenou, ale každou celou hodinu chodí kouřit za budovu.' },
            { text: 'Jaké jsou korporátní barvy?', if: (g) => g.f('q_report') === 1 && !g.f('report_written') && g.rel('kreativka') >= 3, once: true, reply: 'Oficiálně? „Dynamická modř a progresivní oranž“. Neoficiálně modrá a oranžová. Vrána nic jiného nepozná.', do: (g) => g.set('insider') },
            { text: 'Taky nekouříš?', once: true, reply: 'Ne, já jen vapuju mango. To se nepočítá. To je aromaterapie.' },
            { text: 'Zalil jsem fíkus.', if: (g) => g.f('watered') && !g.f('bara_plant'), do: (g) => { g.set('bara_plant'); g.relAdd('kreativka', 1); }, reply: 'Fakt? Ty jsi poklad! Fíkus Bohouš ti děkuje. Já taky.' },
            { text: 'Ten šéf se úplně zbláznil…', once: true, reply: 'Je to magor.' },
          ],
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
            { text: 'Je tu někde kafe?', once: true, reply: 'Kuchyňka je ve druhém patře, dveře z front office. Kávovar tam je. Hrnky… teoreticky.' },
            { text: 'Jak se tu pracuje?', once: true, reply: 'Dobře. Teda, já jsem tu teprve dvanáct let. Ještě se rozkoukávám.' },
          ],
        },
        package: { who: 'player', text: 'Fíha, to je rychlost.' },
        root: {
          hostile: 'Dobrý den, Corpora. *nezvedne oči* …Aha. To jste vy.',
          friendly: (g) => `Ahoj, ${g.name}! Pro tebe mám vždycky čas. Teda mezi hovory.`,
          text: (g) => `Dobrý den, ${g.company}, jak vám mohu… jo, to jsi ty. Ahoj.`,
          choices: [
            { text: 'Nemáte pro mě něco na povzbuzení?', minRel: 5, if: (g) => g.f('dana_espresso') !== g.day && !afterHours(g), do: (g) => { g.set('dana_espresso', g.day); g.mod('energy', 20); },
              reply: '*vytáhne zpod pultu kapsli* Espresso z recepčního kávovaru. Ten je jen pro VIP návštěvy. A pro tebe.' },
            about('Co se vlastně na front office dělá?', 'Front office? To jste vy vepředu. Děláte… to přední. Hlavně s úsměvem. Víc nevím, já jsem recepce.'),
            { text: 'Nemáte tu pro mě balíček?', if: (g) => g.f('invoice_paid') && !g.f('package_taken'), do: (g) => { g.set('package_taken'); g.give('package'); },
              reply: 'Zrovna přišel. Jedna zářivka. Na dodejce třikrát „URGENTNÍ“. To tu nikdo nikdy nenapsal ani jednou.', next: 'package' },
            whereAccounting('Účetní? Čtvrté patro. Odblokuju vám ho. A pokud tam bude smrdět treska, tak to není porucha, to je provoz.'),
            { text: 'Kde je personální?', if: (g) => !g.f('onboarded'), reply: 'První patro. Výtah. Paní Zahořklá. Hodně štěstí.' },
            { text: 'Kde najdu ředitele?', once: true, reply: (g) => (!g.f('ceo_access') ? 'Ředitele? V pátém. Ale tam vás karta nepustí, vedení je jen na pozvání. Váš šéf je Dušan, druhé patro.' : g.f('q_report') ? 'Nahoře v pátém. Vendula vám řekne víc. Nebo míň. Spíš míň.' : 'Páté patro, vedení. Výtahem až nahoru. Nejdřív ale musíte přes Vendulu. Hodně štěstí.') },
            { text: 'Kde sedí IT?', once: true, reply: 'Ve sklepě. Výtahem na mínus jedničku. Nikdo tam nejezdí dobrovolně. Stážista č. 7 tam jel pro toner v roce 2019.' },
            { text: 'Kde je tu kuřárna?', once: true, reply: 'Zadními dveřmi za recepcí. Za budovou, vedle kontejneru na strategie.' },
            { text: 'Kde je sklad?', if: (g) => !!g.f('q_stock'), once: true, reply: 'Sklad? Zadními dveřmi do kuřárny a pak úplně vpravo k rampě. Pozor na krávy. Nekoušou, ale padají.' },
            { text: 'Kdy je oběd?', once: true, reply: 'Ve dvanáct. Ajťák chodí v 11:59, aby měl nejlepší místo u mikrovlnky.' },
            { text: 'Funguje výtah?', once: true, reply: 'Funguje. Jen občas zastaví mezi patry, aby sis promyslel svá životní rozhodnutí.' },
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
            { text: 'Jít domů (ukončit den)', if: (g) => g.hour >= WORK_END || g.f('report_done_day') === g.day || g.f('deal_call_day') === g.day, next: 'leave' },
            { text: 'Jít domů hned teď', if: (g) => !(g.hour >= WORK_END || g.f('report_done_day') === g.day || g.f('deal_call_day') === g.day), reply: 'Ne. Šéf by tě viděl na kameře. Má kameru i ve vchodu. Hlavně ve vchodu.' },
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
            { text: 'Zkusit ho restartovat (10 min)', once: true, if: (g) => !(g.f('it_restart_order') && !g.f('it_restart_done')), do: (g) => { g.advance(10); g.mod('stress', 1); }, reply: 'Restart trvá deset minut a skončí stejnou modrou obrazovkou. Tohle chce IT.' },
            { text: 'Restartovat pořádně, jak chtěl Šváb (10 min)', if: (g) => g.f('it_restart_order') && !g.f('it_restart_done'), do: (g) => { g.advance(10); g.mod('stress', 1); g.set('it_restart_done'); }, reply: 'Vypneš. Počkáš. Zapneš. Počkáš. …Modrá obrazovka. Smajlík vypadá, že to čekal. Ty taky.' },
            { text: 'Hledat kontakt na IT', reply: 'Na rámečku monitoru je nalepený vybledlý lísteček: „IT HELPDESK – linka 4711“. Pod tím: „Nevolat po 16:00. Ani před.“' },
            { text: 'Kopnout do počítače', once: true, reply: 'Počítač se ani nehne. Smajlík se tváří ještě smutněji. Ulevilo se ti, jemu ne.' },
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
        doom: {
          text: 'DOOM. „Bezpečnostní aktualizace“ od Švába. Démoni z pekla mají nápadně povědomé obličeje.',
          choices: [{ text: 'Zahrát si (30 min)', do: (g) => { g.advance(30); g.mod('stress', -3); }, reply: 'Rozstřílel jsi tři Dušany, dvě Ludmily a jednu tiskárnu. Je ti líp. Mnohem líp.' }],
        },
        solitaire: {
          text: 'Solitaire. Karty jsou rozdané od minulého kvartálu. Někdo tu hru nechal v půlce. Asi tvůj předchůdce.',
          choices: [{ text: 'Zahrát si (30 min)', do: (g) => { g.advance(30); g.mod('stress', -2); }, reply: 'Vyhrál jsi. Nikdo to neviděl. Jako všechny tvé úspěchy.' }],
        },
        write: {
          text: (g) => [
            g.f('old_report')
              ? 'Otevřeš loňský report z archivu HR, změníš rok a tři čísla. Hotovo za dvacet minut. Ludmila by byla hrdá. Nebo by tě nahlásila.'
              : 'Zkopíruješ loňský report, změníš čísla, přidáš slova „synergie“, „agilní“ a „škálovatelný“. Hotovo.',
            g.f('insider') ? 'Grafy přebarvíš na modrou a oranžovou. Korporátně dokonalé.' : '',
          ],
          do: (g) => {
            g.advance((g.f('old_report') ? 20 : 60) + (g.f('it_hostile') ? 20 : 0)); g.mod('energy', -10); g.set('report_written'); g.set('report_colors', !!g.f('insider')); g.set('report_old', !!g.f('old_report')); g.toast('Report napsán. Teď ho vytisknout.');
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
          text: (g) => (floristPhase(g)
            ? 'Pevná linka. Béžová, s kroucenou šňůrou a štítkem „IT HELPDESK – linka 4711 · KVĚTINÁŘSTVÍ · PIZZERIE BIT & BYTE“.'
            : 'Pevná linka. Béžová, s kroucenou šňůrou a štítkem „IT HELPDESK – linka 4711 · PIZZERIE BIT & BYTE“.'),
          exitText: 'Položit sluchátko',
          choices: [
            // quest 3: cenová nabídka Ing. Kalousovi (číslo je v poptávce)
            { text: `Zavolat Ing. Kalousovi (${KALOUS_TEL})`, if: (g) => g.f('q_deal') === 2, reply: 'Tůůt… tůůt… cvak.', next: 'kalous' },
            { text: `Zavolat Ing. Kalousovi (${KALOUS_TEL})`, if: (g) => g.f('q_deal') === 3,
              reply: '„Dobrý den, dovolali jste se do společnosti Kalous & syn. Pan inženýr je na jednání. Vaši nabídku máme, ozveme se.“ *cvak*' },
            { text: 'Zavolat IT helpdesk (linka 4711)', if: (g) => !g.f('helpdesk_done'), do: hd, next: 'hd_root' },
            { text: 'Zavolat IT helpdesk znovu', if: (g) => g.f('helpdesk_done'), do: hd, reply: 'Automat tě pozná podle čísla: „Váš ticket 4711 je ve frontě na pozici 311. Gratulujeme k postupu.“ *cvak*' },
            // květinářství: jen v questu s pravou podprsenkou (počítač má modrou smrt, e-shop nejde)
            { text: 'Zavolat do květinářství Kytka do 60 minut', if: (g) => floristPhase(g) && !g.f('flowers_at'), next: 'flowers' },
            // pizza: do 16:00, jednou za tři odehrané dny, za hodinu na recepci
            { text: 'Zavolat do pizzerie Bit & Byte', if: (g) => g.f('pizza_wait') === g.day,
              reply: '„Bit & Byte. Vaše pizza už jede. Nebo už leží na recepci. My to nesledujeme, my pečeme.“ *cvak*' },
            { text: 'Zavolat do pizzerie Bit & Byte', if: (g) => g.f('pizza_wait') !== g.day && g.hour >= 16,
              reply: '„Bit & Byte. Po čtvrté nerozvážíme. Kurýr má po šichtě a trouba přesčasy nedělá. Výjimky jen pro suterén. Vy nejste suterén.“ *cvak*' },
            { text: 'Zavolat do pizzerie Bit & Byte', if: (g) => g.f('pizza_wait') !== g.day && g.hour < 16 && pizzaBlocked(g),
              reply: '„Bit & Byte. Na vaši adresu teď kurýr nemá čas. Jezdí hlavně do suterénu, sedm pizz denně. Zkuste to za pár dní.“ *cvak*' },
            { text: `Objednat si pizzu (Bit & Byte, ${kc(PRICE.pizza)})`, if: (g) => g.f('pizza_wait') !== g.day && g.hour < 16 && !pizzaBlocked(g) && !canPay(g, PRICE.pizza),
              reply: (g) => `„Bit & Byte. Quattro formaggi, ${PRICE.pizza} korun, platba předem kurýrovi. …Nemáte? Tak to si zavolejte, až budete mít. My pečeme, nepůjčujeme.“ *cvak*` },
            { text: `Objednat si pizzu (Bit & Byte, ${kc(PRICE.pizza)})`, if: (g) => g.f('pizza_wait') !== g.day && g.hour < 16 && !pizzaBlocked(g) && canPay(g, PRICE.pizza),
              do: (g) => { pay(g, PRICE.pizza); g.set('pizza_day', g.day); g.set('pizza_wait', g.day); g.set('pizza_at', g.hour + 1); g.toast('🍕 Pizza dorazí zhruba za hodinu na recepci.'); },
              reply: '„Pizzerie Bit & Byte. Na front office? No dobře, výjimečně. Jedna quattro formaggi, protože jinou dneska nemáme. Za hodinu na recepci. Kurýr nečeká, kurýr pokládá.“ *cvak*' },
          ],
        },
        ...flowerNodes('phone', 'idle'),
        ...HD_NODES,
        ...KALOUS_NODES,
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
            { text: 'Zahrát Hledání min (15 min)', do: (g) => { g.advance(15); g.mod('stress', -1); }, reply: 'Bouchl jsi na prvním políčku. Jako na první poradě.' },
            // vedlejší quest „Obchodník s deštěm“: test pro osvědčení na plošinu (lze opakovat)
            { text: 'Spustit „Test: Práce ve výškách (BOZP)“ (10 min)', if: (g) => !!g.f('cert_asked') && !g.f('test_passed'), do: (g) => { g.set('test_err', 0); g.advance(10); }, next: 'test1' },
          ],
        },
        ...heightTestNodes(),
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
            { text: 'Menu na tento týden', once: true, reply: '„Kantýna – výdej pro front office 12:00–12:30. Po: EXPANZE. Út: KONJUNKTURA. St: STAGNACE. Čt: RECESE. Pá: KRIZE.“ Pod tím propiskou: „V pondělí zase rosteme.“' },
          ],
        },
      },
    },

    hrcoffee: {
      who: 'narrator',
      start: (g) => (afterHours(g) ? 'off' : 'root'),
      nodes: {
        off: { text: "Kávovar HR je zamčený na řetízek. Cedulka: „Po 16:45 POUZE PRO NIKOHO.“", choices: [] },
        root: {
          text: 'Kávovar s laminovanou cedulkou „POUZE PRO HR“.',
          choices: [
            { text: 'Natočit si kávu (+energie)', if: (g) => g.f('hrcoffee_day') !== g.day,
              do: (g) => { g.set('hrcoffee_day', g.day); g.mod('energy', 25); g.advance(5); if (g.npcRoom('ludmila') === 'hr') g.mod('stress', 1); },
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
      start: (g) => (afterHours(g) ? 'off' : 'root'),
      nodes: {
        off: { text: "Automat je zhasnutý. Na skle visí lísteček: „Mimo provoz 16:45–8:00. Šetříme energii. Tu vaši ne.“", choices: [] },
        root: {
          text: 'Automat na sladkosti. Polovina políček je prázdná, druhá polovina je prošlá.',
          choices: [
            { text: `Koupit tyčinku (+energie, ${kc(PRICE.snack)})`, if: (g) => g.f('snack_day') !== g.day && canPay(g, PRICE.snack), do: (g) => { pay(g, PRICE.snack); g.set('snack_day', g.day); g.mod('energy', 15); }, reply: 'Tyčinka se zasekla. Po třech ranách vypadly dvě. Dobrý den.' },
            { text: `Koupit tyčinku (${kc(PRICE.snack)})`, if: (g) => g.f('snack_day') !== g.day && !canPay(g, PRICE.snack), reply: 'Automat bliká: „VLOŽTE MINCE“. Vkládáš naději. Automat ji nebere.' },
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
            { text: 'Zapálit karton', if: (g) => g.f('cardboard_in') && !g.f('it_smoke') && g.has('lighter'),
              do: lightCardboard,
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
            { text: 'Vzít podprsenku z vánočního večírku', if: (g) => g.f('bra_offer') && !g.has('bra') && !g.f('pc_fixed') && !g.f('bra_lost_taken'),
              do: (g) => { g.give('bra'); g.set('bra_lost_taken'); g.set('bra_from', 'lost'); g.toast('Získáno: Podprsenka 👙 (ze ztrát a nálezů)'); },
              reply: 'Vytáhneš ji dvěma prsty. Velikost neznámá, majitelka neznámá, rok 2019. Někde v budově se otřásla lidská důstojnost. Hlavně tvoje.' },
          ],
        },
      },
    },

    // věčný kuřák Kouřil: celou pracovní dobu v kuřárně, nikdy nepracuje; hráči dá zapalovač
    kouril: {
      start: (g) => (!g.has('lighter') && !g.f('lighter_given') ? 'lighter' : 'root'),
      nodes: {
        lighter: {
          text: [
            '*vyfoukne kroužek dýmu* Nový? Vítejte v kontinuitě provozu.',
            '*sáhne do saka a podá ti škrtací zapalovač* Na. Uvítací balíček od kuřárny. Mám jich celou krabičku. Firemní benefit, který jsem si schválil sám.',
          ],
          do: (g) => { g.set('lighter_given'); g.give('lighter'); g.toast('Získáno: Zapalovač'); },
          next: 'root',
        },
        cannon: {
          text: '*potáhne a přimhouří oči* Do sněžnýho děla v boardu? Takže „cukr“. *rozhlédne se* Tisícovka a pytel máte. Zítra. Kontinuita dodávek.',
          choices: [
            { text: 'Objednat pytel (1 000 Kč)', if: (g) => !g.f('kouril_order') && canPay(g, 1000), do: (g) => { pay(g, 1000); g.set('kouril_order', g.day); },
              reply: '*schová bankovky do saka* Zítra se stavte. A nikomu ani slovo. Já tu jen stojím.' },
            { text: 'Objednat pytel (1 000 Kč)', if: (g) => !g.f('kouril_order') && !canPay(g, 1000), reply: '*mrkne ti do peněženky* Na tisícovku nemáte. Kontinuita dodávek vyžaduje kontinuitu plateb.' },
            { text: 'Nemáte něco levnějšího?', once: true, do: (g) => g.set('kouril_rambo'),
              reply: '*rozkašle se smíchy* Levnějšího? Tohle je trh, ne odbory. *otře si slzu* Leda Rambo ze skladu by moh mít nějakej shit.' },
            { text: 'Rozmyslím si to.', reply: 'Rozmýšlejte. Já tu budu. Jako vždycky.' },
          ],
        },
        cannon_pick: {
          text: (g) => (g.day > g.f('kouril_order') ? '*sáhne pod lavičku a podá ti pytel* Jeden pytel „cukru“. Jak bylo domluveno. Neviděli jsme se.'
            : '*potáhne* Říkal jsem zítra. Zítra je zítra. Dneska je pořád dneska.'),
          do: (g) => { if (g.day > g.f('kouril_order')) { g.set('kouril_done'); g.give('pytel_cukr'); g.toast('Získáno: Pytel „cukru“'); } },
        },
        root: {
          hostile: '*otočí se k tobě zády a kouří dál směrem k budově*',
          do: kouVisit,
          text: (g) => (kouShotOffer(g) ? '*potáhne a prohlédne si tě* Vypadáte jak po třech poradách za sebou. *poklepe na náprsní kapsu* Kontinuita má i tekutou podobu. Dáte si?'
            : g.hour < 9 ? '*potáhne* Dobré ráno. První dnešní. Teda třetí. Co potřebujete?'
            : g.hour >= 15.5 ? '*potáhne* Už to balím. Ještě tři a jdu domů. Náročný den. Co potřebujete?'
            : '*potáhne* Kouřil. Manažer kontinuity provozu. Hlídám, aby tu vždycky někdo byl. Co potřebujete?'),
          choices: [
            { text: 'Dát si s ním panáka', if: kouShotOffer, do: (g) => { g.set('kou_shot_day', g.day); drinkShot(g, false, 'kouril'); },
              reply: '*vytáhne placatku a nalije do víčka* Na kontinuitu. *kopneš to do sebe* Pálí to jak výpověď. Ale vztek povolí.' },
            { text: 'Díky, v práci nepiju.', if: kouShotOffer, do: (g) => g.set('kou_shot_day', g.day), reply: 'Já taky ne. Já piju v kuřárně. To je jiný paragraf.' },
            about('Co se tu vlastně dělá?', 'Pauza. Celá budova je jen přestávka mezi dvěma cigaretami. Já jsem to jen pochopil dřív než ostatní.'),
            kouTopic(1, 'Vy tu jste pořád?', 'Od půl osmé do půl páté. Kontinuita. Kdyby tu nikdo nestál, kuřárna by zanikla a s ní polovina neformální komunikace podniku.'),
            kouTopic(2, 'A kdy pracujete?', '*dlouze potáhne* V roce 2009 jsem podal žádost o přidělení agendy. Odpověď zatím nepřišla. Do té doby čekám tady. Aktivně.'),
            kouTopic(3, 'Co na to vedení?', 'Pan ředitel mě v ročním hodnocení pochválil za stoprocentní docházku. Nikdy se nezeptal kam.'),
            kouTopic(4, 'Nevadí vám ten kouř?', 'Kouř je jediná věc v téhle firmě, která jde spolehlivě nahoru. Proto ho mám rád.'),
            kouTopic(5, 'Kolik jich denně vykouříte?', 'Neměřím. Co se měří, to se musí reportovat. A co se reportuje, to chce Dušan zlepšit.'),
            kouTopic(6, 'Co jste dělal, než jste začal… hlídat kontinuitu?', 'Napsal jsem strategii. Pětiletou. Vedení ji přijalo, zarámovalo a pověsilo do zasedačky. Obráceně. Visí tam dodnes. Prý to tak funguje líp.'),
            kouTopic(7, 'Nezkoušel jste někdy přestat?', 'Kouřit? Každý den. Vždycky mezi dvěma cigaretami.'),
            // témata podle postupu v questech (od druhého dne známosti)
            { text: 'Ředitel prý můj report přeposlal pod svým jménem.', once: true, key: false, if: (g) => kouStage(g) >= 2 && g.f('q_report') === 2,
              reply: 'Moje strategie je dodnes pod jménem jeho předchůdce. Strategie přežila oba. Váš report přežije vás. Tomu se říká kontinuita.' },
            { text: 'Neznáte náhodou firmu Kalous & syn?', once: true, key: false, if: (g) => kouStage(g) >= 2 && typeof g.f('q_deal') === 'number' && g.f('q_deal') >= 2,
              reply: 'Kalous? Kouřil jsem s jeho tátou. Ten byl tehdy ten syn. Rodinné firmy jsou jako kuřárna: pořád stejní lidi, jen víc kašlou.' },
            { text: 'Je mi nějak zle od těch cigaret.', key: false, if: (g) => overSmoked(g),
              reply: 'Prvních dvacet let je to nejhorší. Pak si tělo zvykne, že nemá na výběr. Sedněte si na lavičku a dýchejte. Pomalu. Ne tohle. Vzduch.' },
            { text: 'Nemáte ještě jeden zapalovač?', if: (g) => !g.has('lighter') && g.f('lighter_given'), reply: '*pokrčí rameny* Dal jsem vám celý zapalovač. Kontinuita má své meze.' },
            // hlavní quest 4: náplň do sněžného děla v boardu
            { text: 'Nesehnal byste náplň do sněžného děla v boardu?', next: 'cannon',
              if: (g) => !!g.f('vlasta_deal') && !!(g.f('cannon_seen') || g.f('cannon_tip')) && !g.f('kouril_order') && !g.f('snow_day') && !BAGS.some((b) => g.has(b)) },
            { text: 'Máte ten pytel?', if: (g) => !!g.f('kouril_order') && !g.f('kouril_done'), next: 'cannon_pick' },
            { text: 'Zapálíme si spolu? (10 min)', if: (g) => g.f('kouril_smoke_day') !== g.day, do: (g) => { g.set('kouril_smoke_day', g.day); smoke(g); },
              reply: '*podá ti cigaretu a chvíli mlčíte* …Vidíte? Deset minut a nic jste nepokazil. To je víc, než o sobě umí říct většina oddělení.' },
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
        : g.f('deal_dusan') === 'called' ? 'verdict' : g.f('q_deal') === 'called' ? 'deal' : g.f('q_deal') === 1 ? 'deal_busy' : 'root'),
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
          hostile: (g) => (g.f('q_onb') ? '*nezvedne oči od telefonu* Hm? Rychle. Mám tě v kalendáři pod „ztráta času“.' : null),
          friendly: (g) => (g.f('q_onb') ? 'Á, můj nejlepší člověk! Teda hned po mně. Co potřebuješ, šampione?' : null),
          text: (g) => (g.f('q_report') === 2 ? 'Report pro CEO odevzdán? Výborně. Skvělá práce. Moje.'
            : g.f('q_onb') === 2 ? 'Tak co ten report pro CEO? Hlavně ať tam je vidět moje vedení.'
            : 'No? Rychle, mám za minutu call.'),
          choices: [
            { text: 'Franta mě nezaškolil. Nemám ani heslo k…', if: (g) => g.f('q_onb') === 1 && g.f('fr_refused') && !g.f('know_pass') && !g.f('snitched'), next: 'phone' },
            { text: 'Franta ty schůzky s klienty finguje. Chodí místo nich do fitka.', if: (g) => g.f('gossip_franta') && g.f('q_onb') === 1 && !g.f('snitched') && !g.f('know_pass'), next: 'snitch' },
            about('O čem je vlastně naše práce?', 'Skvělá otázka! O value. O deliveringu. O tom být customer-centric. Vezmeme si to offline.'),
            { text: 'Kdy že jsou ty porady?', reply: 'Úterý briefing, středa brainstorming, čtvrtek retro. V devět, třetí patro. Kdo přijde pozdě, dostane zpětnou vazbu. Kdo nepřijde, dostane e-mail.' },
            { text: 'Co vlastně děláš ty?', once: true, reply: 'Já? Dávám zpětnou vazbu. Briefinguju. Menežuju. Bez toho by se to tu rozpadlo. Co přesně, to se nedá říct jednou větou. Ani dvěma.' },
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
            { text: 'Co tady vlastně děláme?', do: (g) => { g.mod('stress', 1); }, reply: 'Na takový blbý otázky fakt nemám čas. Běž dotahovat.', end: true },
            { text: 'Žádné otázky. Jdu na to.', reply: 'Skvělý. Proaktivita. To je přesně ten mindset. Běž.', end: true },
          ],
        },
        // druhý den po telefonátu s Kalousem: seřvání podle slevy a zadání nového questu (sklad a logistika)
        verdict: {
          text: (g) => DEAL_VERDICT[g.f('deal_discount')] || DEAL_VERDICT[0],
          do: (g) => g.mod('stress', 1),
          next: 'verdict2',
        },
        verdict2: {
          text: ['*nadechne se* No nic. Každopádně Kalous bere. Je to skoro tisíc licencí PREMIUM. Tisíc!',
            'Takový množství možná ani nemáme na skladě. Takže běž do skladu na logistiku a zajisti, ať to zákazník dostane. Celý. Včas. To je ownership.'],
          do: (g) => {
            if (g.f('q_deal') !== 3) return;
            g.set('q_deal', 4); g.set('deal_dusan', 'done'); g.set('q_stock', 1); mainQuestDone(g); payDeal(g);
            g.toast('Splněno: Velký obchodní případ ✔ Nový úkol: zajít do skladu na logistiku.');
          },
          choices: [
            { text: 'Kde vůbec je sklad?', once: true, do: (g) => g.set('sklad_ask_richard'),
              reply: 'Někde dole. Nebo vzadu. Zeptej se na recepci, já tam nikdy nebyl. Já menežuju. Zeptej se Richarda na frontu – toho jsem tam už několikrát poslal.' },
            { text: 'A ta výplata…?', if: (g) => g.f('deal_discount') >= 30, once: true, reply: 'Ta už je ve flow. Neřeš to. Řeš sklad.' },
            { text: 'Jdu na to.', reply: 'Skvělý. Proaktivita. Běž.', end: true },
          ],
        },
        // po zadání se k Dušanovi hráč už nedostane
        deal_busy: {
          do: (g) => { g.set('dusan_blinds_until', Math.max(g.f('dusan_blinds_until') || 0, g.hour + 1)); if (!g.f('deal_busy_stress')) { g.set('deal_busy_stress'); g.mod('stress', 1); } },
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
      // po rozhovoru, ve kterém se Franta zaškolení vyhne: stres +1 (jen jednou)
      onEnd: (g) => { if (g.f('q_onb') === 1 && (g.f('fr_asked') || 0) >= 1 && !g.f('fr_talk_stress')) { g.set('fr_talk_stress'); g.mod('stress', 1); } },
      nodes: {
        root: {
          hostile: (g) => (!g.f('snitched') && g.rel('franta') === 2 ? '*napne se* Co zas chceš? Nemám čas na lúzry.' : null),
          friendly: (g) => (!g.f('snitched') ? 'Čau, kámo! Dneska je leg day, takže dneska nemakám. Co je?' : null),
          text: (g) => (g.f('franta_told') ? 'Heslo máš, video máš. Tím jsi zaškolenej. Co ještě?'
            : g.f('snitched') ? '*založí ruce na prsou* Tak tys mě napráskal. Gratuluju. Co chceš?'
            : g.f('q_onb') === 1 ? '*kouká do telefonu* Jo, jo. Hned jsem u tebe. Za chvilku.'
            : 'Hm? Ty jsi ten novej? Hele, teď nemůžu, mám za chvíli klienta.'),
          choices: [
            { text: 'Prý mě chceš u juniorů?', if: (g) => g.f('faction_offer') === 'juniori' && !g.f('faction'), next: 'faction' },
            { text: 'Říkají ti tu Franto, nebo Františku?', once: true, reply: '*napne biceps* Franta jsem v občance. Tady mi všichni říkají Fandor. Fandor jako… Fandor. To se nevysvětluje, to se cítí.' },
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
        faction: {
          text: ['*nakloní se* Hele, kámo. Tady jsou dvě party. My, junioři – energie, gainy, budoucnost. A matadoři – Zdeněk a jeho pasiánsová mafie.', 'Pojď k nám. Půjdeš s náma do fitka. Teda na „schůzku s klientem“. A matadorům nic neříkej.'],
          choices: [
            { text: 'Jdu do toho. Jsem junior.', do: (g) => joinFaction(g, 'juniori'), reply: '*plácne si s tebou* Gainy, kámo! Gainy!', end: true },
            { text: 'Díky, ale zůstanu neutrální.', do: (g) => g.set('faction_offer', 'declined'), reply: 'Škoda, kámo. Neutrální = slabej. To je věda.', end: true },
          ],
        },
      },
    },

    // kolegové z front office: zaškolit nemůže nikdo, každý má svůj důvod
    jitka: {
      start: 'root',
      nodes: {
        root: {
          hostile: (g) => (g.rel('jitka') === 2 ? '*zakryje sluchátko* Hm? Mám hovor. S tebou ne.' : null),
          friendly: '*sundá sluchátka* Ahoj! Na lince stejně nikdo není. Co potřebuješ?',
          text: (g) => (g.rel('jitka') <= 1 ? '*sundá si sluchátko* S práskači se nebavím. Mám hovor.' : '*ukáže na sluchátka* Promiň, mám hovor. *nikdo na lince není*'),
          choices: [
            { text: 'Mohla bys mi ukázat, co mám dělat?', if: (g) => g.f('q_onb') === 1 && !g.f('know_pass'), do: onbAsk, reply: 'Ráda bych, ale mám hovor. A pak další hovor. A pak hovor o těch hovorech. Zkus Frantu.' },
            { text: 'Jakou slevu mám nabídnout Kalousovi?', if: (g) => g.f('q_deal') === 2, once: true, reply: 'Padesát procent. Zákazník musí odejít šťastnej. Šťastnej zákazník nevolá. A když nevolá, nemusím ho přepojovat.' },
            about('O čem je vlastně tahle práce?', 'O zákaznících. Hlavně jim nikdy nic neslibuj. A nic jim neříkej. A když zavolají, přepoj je.'),
            { text: 'S kým pořád mluvíš?', once: true, reply: 'Se zákazníky. Ptají se, co naše firma dělá. Přepojuju je na oddělení, které to ví. Zatím jsem ho nenašla.' },
          ],
        },
      },
    },
    radim: {
      start: 'root',
      nodes: {
        root: {
          hostile: (g) => (g.rel('radim') === 2 ? '*nezvedne oči* Ty mi tu ještě chyběl. Jako ty tři koruny.' : null),
          friendly: '*zvedne oči od tabulky* Á, ty. Pojď, třeba mi přineseš štěstí. A tři koruny.',
          text: (g) => (g.rel('radim') <= 1 ? '*nezvedne oči* Udavač. Běž, nebo mi přestane sedět další sloupec.' : '*nezvedne oči od tabulky* Teď ne. Nesedí mi to o tři koruny.'),
          choices: [
            { text: 'Mohl bys mě zaškolit? Franta nepřišel.', if: (g) => g.f('q_onb') === 1 && !g.f('know_pass'), do: onbAsk, reply: 'Teď opravdu ne. Dělám uzávěrku. Za březen. Až ji dodělám, rád ti všechno ukážu. Počítej tak s příštím březnem.' },
            { text: 'Jakou slevu mám nabídnout Kalousovi?', if: (g) => g.f('q_deal') === 2, once: true, reply: 'Deset procent. Ani o korunu víc. Počítal jsem to. Teda… nesedí mi to o tři koruny, ale deset procent určitě.' },
            about('Co tady vlastně děláme?', 'Čísla. Čísla musí sedět. S čím mají sedět, to nikdo neví, ale musí.'),
            { text: 'Tři koruny?', once: true, reply: 'Tři koruny. Od března. Dušan říká, ať to zaokrouhlím. Dušan nikdy nedělal uzávěrku.' },
          ],
        },
      },
    },
    sarka: {
      start: 'root',
      nodes: {
        root: {
          hostile: (g) => (g.rel('sarka') === 2 ? '*nejistě* Ahoj… Franta říkal, ať si na tebe dám pozor.' : null),
          friendly: 'Ahoj! Ty jediný se mnou mluvíš jako s kolegyní, a ne jako se zapisovatelkou.',
          text: (g) => (g.rel('sarka') <= 1 ? '*odvrátí se* Já… já se s tebou asi bavit nemám. Promiň.' : 'Ahoj! Ty jsi nový? Já taky. Teda… čtvrtým rokem.'),
          choices: [
            { text: 'Mohla bys mi ukázat, co a jak?', if: (g) => g.f('q_onb') === 1 && !g.f('know_pass'), do: onbAsk, reply: 'Já bych moc ráda, ale sama ještě nejsem zaškolená. Franta říkal, že za mnou dojde. To bylo před čtyřmi lety. Nechci ho uhánět.' },
            { text: 'Jakou slevu mám nabídnout Kalousovi?', if: (g) => g.f('q_deal') === 2, once: true, reply: 'Žádnou. Ceníková cena. A přihoď mu k tomu rotoped. Ve skladu jich prý je plno, z nějaký akce „Firma v pohybu“. Nikdo je nechce.' },
            about('Nevíš, o čem tahle práce vlastně je?', 'O profitu? Asi? Nebo o spokojenosti zákazníků. Na poradách se říká obojí. Já si to jen zapisuju.'),
            { text: 'Jak ses dostala do počítače?', if: (g) => g.f('q_onb') === 1 && !g.f('know_pass'), once: true, reply: 'To už si nepamatuju. Bylo to nějaké nářadí. Nebo zelenina? Promiň, je to čtyři roky.' },
          ],
        },
      },
    },
    zdenek: {
      start: 'root',
      nodes: {
        root: {
          hostile: (g) => (g.rel('zdenek') === 2 ? '*nezvedne oči* Mladej, já mám rozehranou partii.' : null),
          friendly: '*zavře pasiáns* Á, mladej! Pojď blíž, ať nás junioři neslyší.',
          text: (g) => (g.rel('zdenek') <= 1 ? '*zavře pasiáns* Práskače tu nemáme rádi, mladej.' : '*přepne okno s pasiánsem* Co potřebuješ, mladej?'),
          choices: [
            { text: 'Jakou slevu mám nabídnout Kalousovi?', if: (g) => g.f('q_deal') === 2, once: true, reply: 'Třicet. Třicet je takový… profesionální číslo. Nikdo se neurazí. Teda kromě Dušana. Ale ten se urazí vždycky.' },
            { text: 'Nenalil bys mi panáka?', minRel: 4, if: (g) => g.f('zd_shot_day') !== g.day, do: (g) => { g.set('zd_shot_day', g.day); drinkShot(g, true); },
              reply: '*vytáhne ze šuplíku slivovici a nalije pod stolem* Na zdraví, mladej. Pod stolem to nikdo nevidí. A Šárce ani muk.' },
            { text: 'Prý mě chceš u matadorů?', if: (g) => g.f('faction_offer') === 'matadori' && !g.f('faction'), next: 'faction' },
            { text: 'Nezaškolil byste mě?', if: (g) => g.f('q_onb') === 1 && !g.f('know_pass'), do: onbAsk, reply: 'Zaškolení není moje agenda. To má Franta. Já mám agendu… jinou. Momentálně srdcovou sedmu na pikovou osmu.' },
            about('O čem je vlastně tahle práce?', 'O procesech. Proces je takovej: něco nevíš, zeptáš se Franty. Franta neví, zeptá se Dušana. Dušan svolá poradu.'),
            { text: 'Jak dlouho tu jste?', once: true, reply: 'Dvaadvacet let. Popis pracovní pozice mi schvalujou od roku 2011. Tak dělám, co je potřeba. Zatím nebylo potřeba nic.' },
          ],
        },
        faction: {
          text: ['*ztiší hlas* Mladej, tady jsou dvě party. My, matadoři – co si tu ještě něco pamatujem. A junioři – Franta a jeho fanklub. Proteiny, moodboardy a „jsem tu taky nová“.', 'Přidej se k nám. Na poradách tě nenecháme vymáchat. Ale s juniorama se pak moc nebav.'],
          choices: [
            { text: 'Beru. Jsem matador.', do: (g) => joinFaction(g, 'matadori'), reply: '*podá ti ruku* Vítej mezi dospělejma. A hlavně nic nepodepisuj.', end: true },
            { text: 'Já se do vašich válek míchat nebudu.', do: (g) => g.set('faction_offer', 'declined'), reply: 'Jak chceš. Ale neutrální tu dlouho nikdo nevydržel.', end: true },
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
            ? `U kontejneru postávají paní Marcela a paní Jiřina z účtárny. Nevšimly si tě.${g.npcRoom('kouril') === 'kurarna' ? ' Pan Kouřil opodál dělá, že neposlouchá. Poslouchá.' : ''}`
            : 'U kávovaru stojí paní Marcela a paní Jiřina z účtárny. Nevšimly si tě.'),
          do: (g) => g.set('gossip_franta'),
          next: 'n1',
        },
        n1: { who: 'ucetni1', text: 'Slyšelas? Vrána zase poslal do centrály místo reportu fotku golfového hřiště.', next: 'n2' },
        n2: { who: 'ucetni2', text: 'A Dušan si nechal postavit tu skleněnou kukaň, aby bylo vidět, jak je zaneprázdněnej. Hraje tam pasiáns.', next: 'n3' },
        n3: { who: 'ucetni1', text: 'A Franta z front office! Ten má každej den dvě „schůzky s klientem“. Víš, kde ty klienty má? Ve fitku naproti. Viděla jsem ho tam s činkama.', next: 'n4' },
        n4: { who: 'ucetni2', text: 'Nepovídej! Tak proto tak zhubnul. A já myslela, že má tolik práce.', next: 'n5' },
        n5: {
          text: 'Všimly si tě. Rozhovor okamžitě přejde na počasí.',
          do: (g) => g.toast('Drb: Franta finguje schůzky s klienty a chodí místo nich do fitka 🤫'),
        },
      },
    },

    // stolní fotbálek na front office: hrát se nedá, hlídá ho kamera
    foosball: {
      who: 'narrator',
      start: 'n0',
      nodes: {
        n0: {
          text: ['Stolní fotbálek. Benefit z inzerátu „moderní kancelář s fotbálkem“.', 'Kamera nad ním posílá obraz živě Dušanovi do kukaně, aby měl jistotu, že tu v pracovní době nikdo nehraje. Pracovní doba je podle Dušana vždycky.', 'Míček je pro jistotu zamčený u něj v šuplíku. Benefit splněn.'],
          exitText: 'Radši nehrát',
        },
      },
    },

    // baristka Terka v kantýně: obědy pro front office 12:00–12:30, menu podle dne v týdnu
    terka: {
      start: 'root',
      // po obědě si hráč sedne ke stolu (prázdný talíř – už snědeno)
      onEnd: (g) => { if (g.f('lunch_seat')) { g.set('lunch_seat', false); g.seatPlayer(1028, 578, -1); } },
      nodes: {
        root: {
          text: (g) => (g.hour < 11 ? 'Dobrý den! Obědy vydáváme od jedenácti. Do té doby máme jen vůni obědů.'
            : g.hour < 12 ? 'Dobrý den. Front office má výdej od dvanácti do půl jedné. Rozpis směn dělala paní Zahořklá, já ho jen dodržuju.'
            : lunchOpen(g) ? (g.f('lunch_day') === g.day ? 'Vy už jste dneska měl. Druhý oběd by byl benefit a benefity se schvalují.' : `Dobrý den, co to bude? Dneska je ${lunchMenu(g).phase}.`)
            : g.hour < 14 ? 'Výdej pro front office skončil ve 12:30. Teď vydávám účtárně. Ta chodí, kdy se jí to zrovna sečte.'
            : 'Odpoledne už je jen to, co zbylo. Tomu tady říkáme menu překvapení.'),
          choices: [
            { text: 'Co je dneska k obědu?', reply: (g) => lunchMenu(g).today },
            ...[0, 1].map((i) => ({
              text: (g) => `Dám si ${lunchMenu(g).dishes[i][0]} (20 min, ${kc(PRICE.lunch)})`,
              if: (g) => lunchOpen(g) && g.f('lunch_day') !== g.day && canPay(g, PRICE.lunch),
              do: (g) => { pay(g, PRICE.lunch); eatLunch(g); },
              reply: (g) => `${lunchMenu(g).dishes[i][1]} Sedneš si s tácem ke stolu a v klidu to sníš.`,
              end: true,
            })),
            { text: (g) => `Dám si oběd (${kc(PRICE.lunch)})`, if: (g) => lunchOpen(g) && g.f('lunch_day') !== g.day && !canPay(g, PRICE.lunch),
              reply: (g) => `${PRICE.lunch} korun. *podívá se na tvoji peněženku* …Na dluh vařím jen vedení. Za budovou je bioodpad, ale to jsem neřekla.` },
            // quest 3: jídlo pro Bobana zdarma, i mimo výdej obědů
            { text: 'Nemáte něco k jídlu pro Bobana z účtárny? Má hlad.', if: (g) => g.f('boban_food_req') && !g.f('invoice_paid') && !bobanFood(g),
              do: (g) => { g.give('treska'); g.set('treska_taken'); g.toast('Získáno: Včerejší treska 🐟'); },
              reply: '*sáhne do lednice pod pultem* Zbyla včerejší treska. Úterní. Teda… nevím, kterého úterka. Vemte si ji, stejně bych ji vyhodila. Pro Bobana dobrý. On ji tam stejně cítí celej den.' },
            // cigarety: krabička po dvaceti (002)
            { text: (g) => `Krabičku cigaret, prosím (${CIG_PACK} ks, ${kc(PRICE.cigs)})`, if: (g) => !g.has('cigarettes') && canPay(g, PRICE.cigs),
              do: (g) => { pay(g, PRICE.cigs); g.give('cigarettes'); g.set('cigs', CIG_PACK); },
              reply: '*vytáhne krabičku zpod pultu, kde má i kečup na příděl* Dvacet kusů. Pan Kouřil si bere kartón. Denně.' },
            { text: (g) => `Krabičku cigaret, prosím (${kc(PRICE.cigs)})`, if: (g) => !g.has('cigarettes') && !canPay(g, PRICE.cigs),
              reply: (g) => `${PRICE.cigs} korun. Na dluh ne. Zdraví je drahé, ale nemoc taky.` },
            { text: 'Můžu si vzít oběd?', if: (g) => g.hour < 12 && g.f('lunch_day') !== g.day, reply: 'Front office má výdej od dvanácti do půl jedné. Dřív to nejde, to by se rozhodil celý rozpis. A s ním paní Zahořklá.' },
            { text: 'Nezbyl ještě nějaký oběd?', if: (g) => g.hour >= 12.5 && g.f('lunch_day') !== g.day, reply: 'Výdej pro front office je od dvanácti do půl jedné. Kdo nestihl, má zítra o to větší hlad. Říká se tomu motivace.' },
            { text: 'Proč je každý den jiné jídlo?', once: true, reply: 'Jedeme podle hospodářského cyklu. Pondělí expanze, úterý konjunktura, středa stagnace, čtvrtek recese a v pátek krize. V pondělí zase rosteme. Jako firma, jen u nás je to aspoň vidět na talíři.' },
            { text: 'Proč „baristka“, když vydáváte obědy?', once: true, reply: 'Na inzerátu to znělo líp. Kávovar nám vzali na personální. Takže jsem baristka bez kávovaru. Jako firma bez strategie.' },
            { text: 'Můžu nahlédnout do kuchyně?', once: true, reply: 'Ne. Co se děje v kuchyni, zůstane v kuchyni. Hygiena by byla zklamaná. Hlavně ta naše.' },
          ],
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
          do: (g) => { g.set('know_pass'); g.set('yelled'); g.relAdd('dusan', -2); g.mod('stress', 1); g.toast('Heslo k tvému počítači: lopata'); },
          choices: [
            { text: 'Ale já za tebou byl…', reply: 'Výmluvy! Zpětná vazba: méně výmluv, víc ownershipu. Běž.', end: true },
            { text: 'Ano, šéfe.', reply: 'Dušane. Jsme rodina. A teď běž, rodino.', end: true },
          ],
        },
      },
    },

    // happiness manažerka: dvouhodinový pohovor = velká úleva od stresu (jednou denně)
    happy: {
      start: 'root',
      nodes: {
        root: {
          text: (g) => (atLunch(g, 'happy') ? 'Oběd je taky příležitost! Příležitost k obědu. 😊'
            : g.stat('stress') >= 6 ? '*rozpřáhne ruce* Ó! Tvoje aura je úplně rudá. Pojď dál. Štěstí čeká.'
            : 'Ahoj! Já jsem Radka a jsem tu, abys byl šťastný. Povinně. 😊'),
          choices: [
            { text: 'Potřebuju si promluvit. Mám vztek. (2 hodiny)', if: (g) => g.npcRoom('happy') === 'pohoda' && g.f('happy_day') !== g.day, next: 'session' },
            { text: 'Můžu znovu na pohovor?', if: (g) => g.f('happy_day') === g.day, reply: 'Dneska už ne. Štěstí se musí dávkovat. Jinak hrozí předávkování pozitivitou.' },
            { text: 'Co přesně dělá happiness manažerka?', once: true, reply: 'Měřím štěstí zaměstnanců. Dotazníkem. Kdo ho nevyplní, je nešťastný, a to pak řešíme. Dotazníkem.' },
            { text: 'Kdo vás sem dosadil?', once: true, reply: 'Vyšší management. Po páteční poradě. Nikdo si nepamatuje, kdo to navrhl. Ani já. Ale jsem za to vděčná! 😊' },
          ],
        },
        session: {
          text: ['Posaď se na pohovku štěstí. Zavři oči. Dýchej.', '„Problém je jen příležitost v pracovním oděvu.“', '„Když ti život dá citróny, udělej z nich KPI.“', '„Nejsi unavený. Jsi v procesu růstu.“', '„Tým není já. Ale v týmu jsem já. Taky.“', '*Uplynuly dvě hodiny. Citáty se ti vpily do mozku jako aviváž do ručníku. Vztek je pryč. Spolu s několika vzpomínkami.*'],
          do: (g) => { g.set('happy_day', g.day); g.advance(120); g.mod('stress', -5); g.relAdd('happy', 1, true); },
          choices: [{ text: 'Děkuju. Asi.', reply: 'Nemáš zač! Pamatuj: štěstí je volba. Formulář k volbě je na personálním. 😊', end: true }],
        },
      },
    },

    // šuplík Zdeňkova stolu: slivovice „na porady“
    zdenek_drawer: {
      who: 'narrator',
      exitText: 'Zavřít šuplík',
      start: 'root',
      nodes: {
        root: {
          text: 'V šuplíku Zdeňkova stolu: lahev domácí slivovice s cedulkou „NA PORADY“, dvě štamprle a karty na pasiáns.',
          choices: [
            { text: 'Dát si panáka (velká úleva, ale někdo to může vidět)', do: (g) => drinkShot(g, false), reply: '*kopneš do sebe panáka* Pálí to jak výpověď. Ale vztek jde dolů.', end: true },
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
          hostile: (g) => (g.npcRoom('navratil') === 'kurarna' ? '*otočí se zády a kouří dál*' : '*ani se neotočí* Hm.'),
          friendly: (g) => (g.npcRoom('navratil') === 'kurarna' ? '*nabídne ti oheň* Á, kolega. Pojď, dáme si.' : 'Á, kolega. Pro tebe vždycky. Co je rozbitý?'),
          text: (g) => {
            const r = g.npcRoom('navratil');
            if (r === 'kurarna') return '*potáhne* Co je? Mám pauzu.';
            if (r === 'hr') return '*šťourá šroubovákem v rozebraném počítači, odletí jiskra* Au. No? Co je?';
            if (r === 'kumbal') return '*něco pájí u ponku, zasmrdí kalafuna* No? Co je rozbitý?';
            if (r === 'hr_hall') return '*mezi dvěma sousty* Jím. Údržba má pauzu, budova to snad vydrží. Co je?';
            return 'Co je? Spěchám. Někdo zase spláchnul do záchodu hrnek.';
          },
          choices: [
            about('Nevíte, co se tu vlastně dělá?', 'Já tu dělám údržbu. A počítače, protože to nikdo jinej nechtěl. Co děláte vy nahoře, to nevím. Ale svítíte u toho hodně.'),
            { text: 'Tiskárna hlásí zaseknutý papír v zásobníku C.', if: (g) => g.f('print_sent') && !g.f('printer_fixed'), next: 'printer' },
            { text: 'Zapálíme si? (10 min)', if: (g) => g.npcRoom('navratil') === 'kurarna' && !g.f('smoked_novak'), next: 'smoke' },
            { text: 'Vy tady kouříte?', if: (g) => g.npcRoom('navratil') === 'kurarna', once: true, reply: 'Ne, já tu větrám. A ty tu co děláš, když nekouříš? Jdi pracovat.' },
            { text: 'Kdo je ten pán, co tu pořád kouří?', if: (g) => g.npcRoom('navratil') === 'kurarna' && g.npcRoom('kouril') === 'kurarna', once: true, reply: '*ztiší hlas* Kouřil. Manažer kontinuity provozu. Je tu dýl než ten kontejner. Co dělá, neví nikdo. Ani on.' },
            { text: 'Co je tamhle za rohem?', if: (g) => g.npcRoom('navratil') === 'kurarna', once: true, reply: 'Servisní ulička. Končí tam ventilace ze sklepa, od ajťáků. Občas je odtamtud slyšet, jak se smějou. Nevím čemu. Asi nám.' },
            { text: 'Máte tu nějak moc piva.', if: (g) => g.npcRoom('navratil') === 'kumbal', once: true, reply: 'To není pivo, to je chladicí kapalina. Pro mě. Ty basy jsou „pro případ zálohy“. A ty krámy v rohu jsou náhradní díly. Na všechno. Jednou.' },
            { text: 'Co se tomu počítači stalo?', if: (g) => g.npcRoom('navratil') === 'hr', once: true, reply: 'Vím přesně, co tomu je. Je to rozbitý.' },
            { text: 'Neměl by se na to podívat někdo z IT?', if: (g) => g.npcRoom('navratil') === 'hr', once: true, reply: 'Tohle je ještě stará poctivá práce. Procesor 486, grafická karta GeForce 2 a zvukovka Sound Blaster. Tomuhle ti kluci dole už vůbec nerozumí.' },
            { text: 'Znáte ajťáky ze sklepa?', once: true, reply: 'Jednou jsem jim šel opravit topení. Ten jejich vysavač s minou mě honil až do výtahu. Od té doby si topí sami. Pizzou.' },
            { text: 'Proč máte u sebe tolik klíčů?', once: true, reply: 'Protože tady nikdo nic nezamyká. Tak to zamykám já.' },
            { text: 'Jak dlouho tu pracujete?', once: true, reply: 'Od doby, kdy to tu byla státní tiskárna. Tiskárny mě nenáviděj odjakživa. Já je taky.' },
            { text: 'Nepůjčil byste mi páčidlo?', if: (g) => g.f('q_deal') === 1 && !frantaPwKnown(g) && !g.f('tools_ok') && !g.f('drawer_open') && !g.has('screwdriver'), reply: 'Myslíš si, že jsem snad půjčovna nářadí?' },
            { text: 'Nepůjčil bys mi páčidlo?', if: (g) => g.f('q_deal') === 1 && g.f('tools_ok') && !g.f('drawer_open') && !g.has('screwdriver'),
              do: (g) => { g.set('screwdriver_taken'); g.give('screwdriver'); },
              reply: 'Říkal jsem, mrkni se mi do bedny. *podá ti šroubovák* Páčidlo nemám, tady máš šroubovák. Ale jmenuje se to Navrátil, jasný?' },
            // hráč ho vytáhne na cigaretu, až když u něj nestojí Ludmila (perky kuřák/nekuřák nehrají roli)
            { text: 'Nechcete jít radši na cigaretu?', if: (g) => g.f('q_deal') === 1 && !frantaPwKnown(g) && g.f('rep_scene') !== 'talk' && !g.f('tools_ok') && g.npcRoom('navratil') === 'hr' && (!g.f('rep_smoke_asked') || g.npcRoom('ludmila') === 'hr'),
              do: (g) => g.set('rep_smoke_asked'),
              reply: 'Rád bych, ale jestli teď půjdu a neopravím to, tak Ludmile praskne žilka.' },
            { text: 'Ludmila je pryč. Tak co, to cígo?', if: (g) => g.f('q_deal') === 1 && !frantaPwKnown(g) && g.f('rep_smoke_asked') && g.f('rep_scene') !== 'talk' && !g.f('tools_ok') && g.npcRoom('navratil') === 'hr' && g.npcRoom('ludmila') !== 'hr',
              do: (g) => {
                g.set('rep_scene', 1);
                g.set('smoke_day', g.day); g.set('smoke_from', g.hour); g.set('smoke_until', g.hour + 1.5);
                g.npcPlace('navratil', 'kurarna', 700, 480);
                g.goto('kurarna');
              } },
            // zářivky: heslo dá vždycky (i bez cigarety, i při špatném vztahu), jen jiným tónem
            { text: 'V kumbále už nejsou žádný zářivky.', if: (g) => g.f('bulb_shelf_checked') && !g.f('know_rep_pass'), do: (g) => { g.set('know_rep_pass'); g.toast('Heslo k Navrátilovu počítači: lakatos67'); },
              reply: (g) => (g.rel('navratil') <= 2
                ? '*ani se neotočí* Jestli došly, tak je objednej z mýho počítače. Heslo je lakatos67. A na nic jinýho tam nesahej.'
                : 'Jestli došly, tak je objednej z mýho počítače. Heslo je lakatos67. Stojí u mě v dílně v suterénu. A na nic jinýho tam neklikej.') },
            whereAccounting('Účtárna je ve čtvrtým. Odblokuju ti to na kartě, mám tu servisní kartičku. Ale nedýchej tam moc zhluboka.'),
          ],
        },
        printer: {
          text: 'Zásobník C? Ten neexistuje. Klasika. Musí se do ní kopnout z levé strany, na úrovni loga… *odchází, ozve se rána* …Hotovo. Tiskne.',
          do: (g) => { g.set('printer_fixed'); g.advance(15); g.toast('Tiskárna opravena 🖨️'); },
        },
        smoke: {
          text: [
            '*podá ti oheň* No vida, kolega. Konečně někdo normální z front office.',
            'Víš, co ti řeknu? Vrána reporty nečte. Kouká jen, jestli grafy rostou a jestli jsou v korporátních barvách. Modrá a oranžová. Nic víc.',
          ],
          do: (g) => { g.set('smoked_novak'); g.set('insider'); g.relAdd('navratil', 1); smoke(g); g.toast('Insider info: Vrána miluje modrou a oranžovou 🤫'); },
        },
      },
    },

    // cigareta s Navrátilem v kuřárně: útrpně dělnický rozhovor. Tón odpovědí dá vztah celkem −1 / 0 / +1;
    // každá varianta (i předčasný konec, i odchod tlačítkem) skončí trvalým svolením půjčit si nářadí.
    rep_smoke: {
      who: 'navratil',
      exitText: 'Típnout to a jít',
      start: 'n1',
      // odchod tlačítkem uprostřed povídání = netaktní konec; Navrátil to přesto dořekne (společné zakončení)
      onEnd: (g) => { if (g.f('rep_scene') === 'talk') { g.set('rep_early', 'rude'); g.dialog('rep_smoke', 'navratil', 'verdict'); } },
      nodes: {
        n1: {
          text: ['*zapálí si a dlouze vydechne* Ty jo. To je ono.', 'Víš, jak to je. Doma mi žena řekla, že buď ona, nebo garáž. Tak teď spím v garáži.'],
          do: (g) => { g.set('rep_scene', 'talk'); g.set('rep_score', 0); g.set('rep_early', false); g.set('smoke_until', g.hour + 1.5); smoke(g, 12); },
          choices: repChoices('n2', ['To je mi líto. A jak to doma zvládáte?', 'Hm. To zní náročně.', 'Tak to máte aspoň klid, ne?']),
        },
        n2: {
          text: ['V garáži je zima. Ale aspoň tam mám pivo. *odplivne si* Teda měl jsem. Pivo zase zdražilo.', 'Za mlada jsem za dvacku měl dvě piva a rohlík. Teď mám za dvacku jen ten rohlík. Včerejší.'],
          do: (g) => g.advance(12),
          choices: repChoices('n3', ['To je fakt hrůza. Všechno zdražuje.', 'No jo, ceny.', 'Tak pijte míň.']),
        },
        n3: {
          text: ['A do toho ten zánět na prdeli. Doktor říkal, ať nesedím. Tak stojím. Celý dny stojím. Vidíš, i teď stojím.', 'A když jdu domů, teda do garáže, tak tam taky stojím. Tam není kde sedět.'],
          do: (g) => { g.advance(12); g.mod('stress', 1); },
          choices: repChoices('n4', ['A pomáhá to aspoň? Držím palce.', 'Aha. Tak brzké uzdravení.', 'Tohle jsem fakt nemusel slyšet.']),
        },
        n4: {
          text: ['A nářadí? Dneska je všechno z Číny. Šroubovák vydrží dva šroubky. A mladý? Ti už neuměj vzít za práci. Kladivo držej jak mobil.', 'Já jsem se to učil od táty. Ten od svýho táty. A ten to neuměl, ale aspoň to dělal.'],
          do: (g) => g.advance(12),
          choices: repChoices('n5', ['To je pravda. Poctivý řemeslo dneska chybí.', 'Možná. Já se v nářadí moc nevyznám.', 'Hm. To říkají všichni dědci.']),
        },
        n5: {
          text: ['*zasní se* Za starejch časů tu byla státní tiskárna. Ráno pivo, v poledne pivo, a pak zase do práce. A všechno fungovalo.', 'Teď mám šest hesel a žádný pivo. *potáhne* Ten počítač na personálním mi zase vypadne. Pokaždý, když ho spravím, tak se rozbije. Jako všechno.'],
          do: (g) => g.advance(12),
          choices: repChoices('verdict', ['Vy to zvládnete. Bez vás by tu nic nejelo.', 'Tak to je mi líto.', 'Tak ho nespravujte. Ať si koupí nový.']),
        },
        verdict: {
          text: (g) => ({
            1: '*típne cigaretu a poprvé se usměje* Hele, kámo, s tebou je řeč. To se tady nestává.',
            0: '*típne cigaretu* No jo. Tak jo. Aspoň že jsi tu se mnou chvíli postál.',
            '-1': '*zamračí se* No jo, mladý. Nikoho nic nezajímá.',
          })[repResult(g)],
          next: 'outro1',
        },
        // společné zakončení všech variant
        outro1: { text: 'Hele, tys vlastně potřeboval nějaký nářadí, ne?', next: 'outro2' },
        outro2: { who: 'player', text: 'Jo, nemáte nějaký páčidlo?', next: 'outro3' },
        outro3: { text: 'Nevím, mrkni se mi do bedny. Půjč si, co potřebuješ. Ale jmenuje se to Navrátil.', do: (g) => repSmokeEnd(g) },
      },
    },

    // účetní: všechny dělají strašně důležitou práci
    // dokud hráč nebyl v účtárně (ucetni_seen), mají jen jednu volbu „Jak se máte?“
    ucetni: {
      start: 'root',
      nodes: {
        root: {
          hostile: (g) => (g.f('ucetni_seen') ? 'Nerušte. My tady děláme strašně důležitou práci. Na rozdíl od vás.' : null),
          friendly: (g) => (g.f('ucetni_seen') ? 'Á, vy jste ten milý od Bobana. Děláme strašně důležitou práci, ale na chviličku můžeme.' : null),
          text: (g) => (g.f('ucetni_seen') ? 'Prosím vás, my tady děláme strašně důležitou práci. S čímkoliv běžte za Bobanem.' : '*změří si tě pohledem přes brýle* Ano?'),
          choices: [
            { text: 'Jak se máte?', if: (g) => !g.f('ucetni_seen'), reply: 'Buzzy.' },
            { text: 'Co tady počítáte?', if: (g) => !!g.f('ucetni_seen'), once: true, reply: 'Všechno. Dvakrát. Jednou na počítadle, jednou na kalkulačce. A když to nesedí, tak potřetí. Na počítadle.' },
            { text: 'Proč máte dětská počítadla?', if: (g) => !!g.f('ucetni_seen'), once: true, reply: 'Kalkulačka se může splést. Počítadlo nikdy. Počítadlo je spolehlivé jako… počítadlo.' },
            { text: 'Co je to tady za smrad?', if: (g) => !!g.f('ucetni_seen'), once: true, reply: 'To je Marcelina treska. Úterý je rybí den. Každý den je rybí den.' },
            { text: 'Nesu fakturu k proplacení.', if: (g) => !!g.f('ucetni_seen') && g.has('invoice') && !g.f('invoice_paid'), reply: 'Teď ne. Dělám strašně důležitou práci. Faktury? Na to je Boban. Ten jediný tady dělá normální praktický věci.' },
          ],
        },
      },
    },

    boban: {
      start: 'root',
      nodes: {
        root: {
          hostile: (g) => (g.f('invoice_paid') ? null : '*nezvedne oči* Fronta je tam. Za 5 482 fakturama.'),
          friendly: (g) => (g.f('invoice_paid') ? null : 'Ahoj, kámo! Konečně někdo, kdo tu nesmrdí treskou.'),
          text: (g) => (g.f('invoice_paid') ? 'Proplaceno, odesláno, zaúčtováno. Další!' : 'Ahoj! Konečně chlap. Teda… ty jsi chlap? Promiň, už to tady nepoznám.'),
          choices: [
            { text: 'Jak se tady pracuje?', once: true, reply: 'Pátý rok jsem tu jediný chlap. Zvykl jsem si. Dokonce si všímám, že mi rostou prsa. A sladil se mi cyklus s Jiřinou.' },
            { text: 'Co to máte v tom hrnku?', once: true, reply: 'Čaj. Pytlíky došly, tak jsem si půjčil… *zamíchá, vytáhne tampon a zase ho ponoří* …to, co bylo v šuplíku. Louhuje to stejně.' },
            { text: 'Proč jste tu jediný chlap?', once: true, reply: 'Předchozí dva odešli. Jeden na mateřskou. Ten druhej taky. Nikdo neví proč.' },
            { text: 'Nesu fakturu k proplacení.', if: (g) => g.has('invoice') && !g.f('inv_queue'), do: (g) => { g.set('inv_queue'); g.mod('stress', 1); },
              reply: 'Jo, jasně, proplatím. Mám tady před tebou jenom dalších pět tisíc čtyři sta osmdesát dva faktur. *poklepe na hromadu*' },
            { text: 'A nešlo by to nějak přednostně?', if: (g) => g.has('invoice') && g.f('inv_queue') && !g.f('boban_food_req') && !g.f('invoice_paid'), do: (g) => g.set('boban_food_req'),
              reply: 'Šlo. Ale mám hlad. Chtěl jsem si jít zrovna pro něco k jídlu. Pokud mi ušetříš čas a něco mi přineseš, tak ti to proplatím přednostně.' },
            { text: 'Co bys chtěl k jídlu?', if: (g) => g.f('boban_food_req') && !bobanFood(g) && !g.f('invoice_paid'), once: true,
              reply: 'Cokoliv, co není celer. Holky tu jedí jen celer a rýžový chlebíčky. V kuchyňce na front office je lednice, tam se vždycky něco najde. Nebo zkus Terku v kantýně, ta vždycky něco schová.' },
            { text: 'Tady máš řízek.', if: (g) => g.f('boban_food_req') && g.has('invoice') && g.has('food') && !g.f('invoice_paid'), next: 'pay_food' },
            { text: 'Tady máš něco z kantýny.', if: (g) => g.f('boban_food_req') && g.has('invoice') && g.has('treska') && !g.f('invoice_paid'), next: 'fish' },
            { text: 'Tady máš pizzu.', if: (g) => g.f('boban_food_req') && g.has('invoice') && g.has('pizza') && !g.f('invoice_paid'), next: 'pay_pizza' },
            { text: 'Tady máš něco.', if: (g) => g.f('boban_food_req') && g.has('invoice') && g.has('neco') && !g.f('invoice_paid'), next: 'neco' },
          ],
        },
        // Ludmilin řízek: Bobanovi chutná
        pay_food: {
          do: (g) => bobanPays(g, 'food'),
          text: ['*otevře krabičku a zavoní* Řízek. Domácí. Na sádle. Tohle není z kantýny…', '*sní to dřív, než stihneš dopovědět větu* Kámo. Ty víš, jak na chlapa. *razítko, razítko, podpis, razítko* Máš to proplacený.'],
        },
        // pizza objednaná přes telefon: Bobanovi chutná (vztah +2) a hráčovi spadne vztek o 4
        pay_pizza: {
          do: (g) => { bobanPays(g, 'pizza'); g.mod('stress', -4); },
          text: ['*sní to dřív, než stihneš dopovědět větu*', '*razítko, razítko, podpis, razítko* Tak jo. Máš to proplacený.'],
        },
        // „něco“ z bioodpadu: Boban si to nechá, ale kamarádi nejsou (vztah −2, hráčovi vztek −4)
        neco: {
          text: '*zvedne to proti světlu* Co to je?',
          choices: [{ text: 'Něco.', next: 'neco2' }],
        },
        neco2: {
          text: 'Něco k jídlu, nebo jen něco?',
          choices: [{ text: 'Bylo to v kantýně. Teda… předtím.', next: 'neco3' }],
        },
        neco3: {
          text: '*přičichne* Je to knedlík? Nebo brambor? Nebo… bylo to někdy živý?',
          choices: [{ text: 'Hlavně že je to bio.', next: 'neco4' }],
        },
        neco4: {
          do: (g) => { bobanPays(g, 'neco', -2); g.mod('stress', -4); },
          text: ['*dlouhé ticho*', 'Nechám si to. Na horší časy. Ty jsou tady pořád. *razítko, razítko, podpis* Máš to proplacený. A teď jdi, než si to rozmyslím.'],
        },
        // včerejší treska od Terky: Boban je mírně naštvaný, ale proplatí (vztah: lež −1, pravda beze změny – návrh)
        fish: {
          text: '*rozbalí alobal a zarazí se* Co to je? Nějak mi to smrdí… teda voní po domově.',
          choices: [
            { text: 'To je kuře.', do: (g) => bobanPays(g, 'treska', -1),
              reply: '*ochutná a dlouze se na tebe podívá* Kuře. Jasně. Kuře, co plave. Pět let tu čichám tresku a ty mi tvrdíš, že je to kuře. *razítko, razítko* Máš to proplacený. Ale kamarádi nejsme.', end: true },
            { text: 'To je treska.', do: (g) => bobanPays(g, 'treska', 0),
              reply: '*povzdechne si* Treska. Pět let tady čichám tresku a ty mi doneseš tresku. Aspoň že nelžeš. *sní to, razítko, razítko* Proplaceno.', end: true },
          ],
        },
      },
    },

    // ---------- další ajťáci ----------
    sam: {
      start: 'root',
      nodes: {
        ...IT_NODES,
        root: {
          hostile: (g) => (g.f('it_hostile') ? null : '*zakryje graf* Na můj kurz nečum.'),
          friendly: (g) => (g.f('it_hostile') ? null : '*ukáže na graf* Pojď sem, ukážu ti, kam to poletí. Není to investiční rada. Nebo je.'),
          text: (g) => (g.f('it_hostile') ? '*otočí monitor* Udavačům kurz neříkám.' : '*kouká na graf* Roste. Roste! …Klesá. To je dobrý, to je korekce.'),
          choices: [
            ...IT_DEAL,
            { text: 'Co to tam hučí?', once: true, reply: 'Topení. Firemní. Shodou okolností produkuje bitcoiny. Elektřinu platí firma, teplo má sklep, zisk mám já. Synergie.' },
            { text: 'Ví o tom ředitel?', once: true, reply: 'Ředitel si myslí, že blockchain je řetěz na kolo. Nechme ho při tom.' },
            { text: 'Spravíš mi počítač?', if: (g) => !g.f('pc_fixed'), reply: 'Já dělám infrastrukturu. Tvůj počítač je periferie. Periferie si nechává šéf. Když se mu chce.' },
          ],
        },
      },
    },
    vitek: {
      start: 'root',
      nodes: {
        ...IT_NODES,
        root: {
          hostile: (g) => (g.f('it_hostile') ? null : '*zavře skříň* Tvoje energie mi tu kytky stresuje.'),
          friendly: (g) => (g.f('it_hostile') ? null : '*otevře skříň* Pojď, ukážu ti je. Tahle se jmenuje Dušan. Roste, i když nic nedělá.'),
          text: (g) => (g.f('it_hostile') ? '*zavře skříň* Tady nic neroste. Hlavně ne pro tebe.' : '*zalévá něco ve skříni* Ticho, prosím. Jsou citlivé na stres.'),
          choices: [
            ...IT_DEAL,
            { text: 'Co to pěstuješ?', once: true, reply: 'Bazalku. Je to napsané na cedulce. Fialové světlo potřebuje, protože je to… italská bazalka.' },
            { text: 'Voní to tu zvláštně.', once: true, reply: 'To je ventilace. A pizza. A bazalka. Hlavně bazalka. Neptej se.' },
            { text: 'Spravíš mi počítač?', if: (g) => !g.f('pc_fixed'), reply: 'Já jsem na zeleň. Kdyby ti zvadl monitor, tak přijď.' },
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
    // porady (019): každá otázka nabízí podlézání (Dušan ▲, ostatní ▼), šedou myš (Dušan ▼),
    // obvinění kolegy (obviněný na minimum, jeho nepřátelé ▲) a vtip (Dušan ▼▼, jeden kolega ▲)
    meeting: {
      start: 'briefing',
      nodes: {
        briefing: {
          text: (g) => (g.f('q_report') === 2
            ? `${g.name}! Ten report pro CEO, co jsme odevzdali. Shrň nám ho. Jednou větou. Bez čísel.`
            : `${g.name}! Jak to vypadá s tím reportem pro CEO, co jsem ti svěřil?`),
          choices: [
            { text: 'Všechno roste. Hlavně to, co klesá. Díky vašemu vedení, šéfe.', do: (g) => suckUp(g), reply: 'Vidíte? Tohle je člověk, který poslouchá! Berte si příklad. *ostatní protočí oči*', end: true },
            { text: 'Pracuje se na tom. Podle plánu.', do: greyMouse, reply: 'Podle plánu. Hm. Já chtěl slyšet „nad plán“. *zívne* Další bod.', end: true },
            { text: 'Byl bych dál, kdyby Bára dodala grafy včas.', do: (g) => accuse(g, 'kreativka'), replyWho: 'kreativka', reply: 'Cože?! Já jsem žádné grafy… Dobře. Dobře. To si zapamatuju. *Zdeněk se spokojeně uchechtne*', end: true },
            { text: 'Upřímně? Většinu dne jsem strávil na telefonu s automatem.', do: (g) => { g.relAdd('dusan', -2); g.relAdd('kreativka', 1); }, reply: '*ticho* …To si vezmeme offline. *Bára se dusí smíchy*', end: true },
          ],
        },
        // briefing v době, kdy hráč ještě není zaškolený
        briefing_onb: {
          text: (g) => `${g.name}! Náš nováček. Jak probíhá zaškolení? Franta hlásí, že výborně.`,
          choices: [
            { text: 'Výborně. Franta je skvělý mentor. A vy skvělý vedoucí.', do: (g) => { suckUp(g, 'franta'); g.relAdd('franta', 1, true); }, reply: 'To rád slyším! Vidíš, Franto? Já věděl, že delegovat je umění. *Šárka si odfrkne*', end: true },
            { text: 'Probíhá. Postupně.', do: greyMouse, reply: 'Postupně. Hm. „Agilně“ by bylo lepší slovo. Další.', end: true },
            { text: 'Franta mě nezaškolil vůbec.', if: (g) => !!g.f('fr_refused'), do: (g) => accuse(g, 'franta'), replyWho: 'franta', reply: 'Cože? Vždyť jsem řekl, že dojdu! Hned po schůzce s klientem. *Zdeněk se šklebí. Dušan: „Vezmeme si to offline.“*', end: true },
            { text: 'Zatím jsem viděl hlavně přihlašovací obrazovku.', do: (g) => { g.relAdd('dusan', -2); g.relAdd('sarka', 1); }, reply: 'Haha. Humor. Ten si necháme na teambuilding. *Šárka se směje do zápisníku*', end: true },
          ],
        },
        brainstorm: {
          text: 'A co náš nováček? Sem s nápadem! Hlavně ať je odvážný.',
          choices: [
            { text: 'Spojme synergii s inovací. Synovace. Inspiroval jste mě, šéfe.', do: (g) => suckUp(g), reply: 'SYNOVACE! Šárko, zaregistrujte ochrannou známku. Ihned. *Ludmila si něco zapíše. Tužkou, která nejde vygumovat.*', end: true },
            { text: 'Možná… víc lepicích papírků?', do: greyMouse, reply: 'Papírků. Ehm. Ano. Zapište to… nebo ne. Další.', end: true },
            { text: 'Nápad bych měl, ale paní Zahořklá mi nevydala formulář I-3.', do: (g) => accuse(g, 'ludmila'), replyWho: 'ludmila', reply: '*velmi dlouze se na tebe podívá* Zapíšu si to. Tužkou, která se nedá vygumovat. *Bára se pod stolem usmívá*', end: true },
            { text: 'Co kdybychom zkusili… pracovat?', do: (g) => { g.relAdd('dusan', -2); g.relAdd('ludmila', 1); }, reply: 'Haha. Hahaha. Ne. *Ludmila se skoro usměje*', end: true },
          ],
        },
        retro: {
          text: 'Nováčku, tys měl ten incident s počítačem. Co sis z toho odnesl?',
          choices: [
            { text: 'Že každá modrá obrazovka je příležitost k růstu. Jak říkáte vy, šéfe.', do: (g) => suckUp(g), reply: 'Learning experience! Přesně tak. Šárko, zapište to tučně. *Bára naznačí zvracení*', end: true },
            { text: 'Že je dobré věci restartovat.', do: greyMouse, reply: 'Restartovat. Hm. To ví i Šárčina myš. Další.', end: true },
            { text: 'Že Sam z IT místo opravování těží bitcoiny.', do: (g) => accuse(g, 'sam'), reply: 'Opravdu? To si prověřím. Šárko, napište do IT. Až se připojí videokonference. *Sam se to dozví. Navrátil už teď slaví.*', end: true },
            { text: 'Že helpdesk má víc pater než tahle budova.', do: (g) => { g.relAdd('dusan', -2); g.relAdd('kreativka', 1); }, reply: '*Bára se směje, Ludmila si odkašle* Humor na poradu nepatří. Zapište to.', end: true },
          ],
        },
      },
    },

    biobin: {
      who: 'narrator',
      start: 'root',
      nodes: {
        root: {
          text: 'Hnědá popelnice na bioodpad. Víko se nedovře. Uvnitř zbytky z kantýny: půlka knedlíku, okraj řízku a něco, co bývalo treskou. Zatím to skoro nesmrdí.',
          choices: [
            { text: 'Sníst zbytky z kantýny (zdarma, 10 min)', if: (g) => g.f('bio_day') !== g.day, do: eatBio,
              reply: '*rozhlédneš se, jestli tě nikdo nevidí* …Knedlík je studený, řízek gumový a treska je treska. Ale žaludek přestal kručet. Zatím.' },
            { text: 'Sníst ještě něco', if: (g) => g.f('bio_day') === g.day, reply: 'Ne. I zoufalství má své limity. Tvůj žaludek je našel před chvílí.' },
            { text: 'Vzít něco pro Bobana', if: (g) => g.f('boban_food_req') && !g.f('invoice_paid') && !bobanFood(g), do: (g) => { g.give('neco'); g.toast('Získáno: Něco 🥡'); },
              reply: 'Sáhneš dovnitř a vytáhneš… něco. Je to měkké a trochu teplé. Proč je to teplé? Zabalíš to do ubrousku a radši se na to nedíváš.' },
            { text: 'Přivonět', once: true, reply: 'Vůně kantýny po pracovní době. Celý hospodářský cyklus v jedné popelnici.' },
          ],
        },
      },
    },

    // opožděná nevolnost po bioodpadu: hráč doběhne na WC, ztratí čas
    nausea: {
      who: 'narrator',
      start: 'n1',
      exitText: 'Vypotácet se ven',
      nodes: {
        n1: {
          text: ['Žaludek se ti najednou obrátí naruby. Zbytky z popelnice si vzpomněly, odkud jsou.', 'Necháš všeho a utíkáš na záchod. Kabinka č. 2. Rychle.'],
          do: (g) => { g.set('nausea_go', false); g.set('nausea_at', false); g.set('nausea_seen'); },
          next: 'n2',
        },
        n2: {
          text: `Následujících ${NAUSEA_LOSS} minut nebudeme popisovat. Kabinka č. 2 už nikdy nebude jako dřív. Ty taky ne.`,
          do: (g) => { g.advance(NAUSEA_LOSS); },
          choices: [{ text: 'Vypotácet se ven', reply: '*opláchneš si obličej studenou vodou* V zrcadle na tebe kouká někdo, kdo jedl z popelnice. Aspoň že report vypadá hůř.', end: true }],
        },
      },
    },

    // vyděrač (024): jen úvod, identita a požadavky zatím otevřené
    blackmail: {
      who: 'narrator',
      start: 'b1',
      exitText: 'Vyběhnout z kabinky',
      nodes: {
        b1: { text: ['Zavřeš za sebou dveře kabinky č. 3. Ticho. Jen kape kohoutek.', 'Pak ve vedlejší kabince zašustí noviny.'], do: (g) => { g.set('bm_met', g.day); }, next: 'b2' },
        b2: { who: BM, text: ['Neotáčej se. Teda… ono tu stejně není kam.', 'Řízek. Lednice v kuchyňce. Krabička paní Zahořklé. Mám to vyfocené.'], next: 'b3' },
        b3: {
          who: BM,
          text: 'Stačí jedno slovo a Ludmila se to dozví. A ty víš, co Ludmila dělá s lidmi, o kterých se něco dozví. Zapíše si je.',
          choices: [
            { text: 'Kdo jste?', speak: true, once: true, replyWho: BM, reply: 'Na tom nezáleží. Záleží na tom, kdo jsi ty. Zloděj řízků.' },
            { text: 'To jsem nebyl já!', speak: true, once: true, replyWho: BM, reply: '*šustnutí novin* Fotka tvrdí něco jiného. Fotky nelžou. Na rozdíl od lidí v téhle budově.' },
            { text: 'Co po mně chcete?', speak: true, next: 'b4' },
          ],
        },
        b4: {
          who: BM,
          text: 'To se dozvíš. Až přijde čas. Do té doby… dobrou chuť.',
          next: 'b5',
        },
        b5: {
          text: 'Spláchnutí. Cvaknutí dveří. Kroky. Když vyběhneš z kabinky, na chodbě už nikdo není.',
          do: (g) => { if (!g.f('bm_toast')) { g.set('bm_toast'); g.toast('Vedlejší úkol: Vyděrač. Někdo ví o řízku. (Pokračování se připravuje.)'); } },
        },
      },
    },

    coffee: {
      who: 'narrator',
      start: (g) => (afterHours(g) ? 'off' : 'root'),
      nodes: {
        off: { text: "Kávovar je vypnutý. Na displeji svítí: „PROVOZ 8:00–16:45. PŘESČASY KOFEIN NEPOTŘEBUJÍ.“", choices: [] },
        root: {
          text: 'Kávovar bliká: VYBERTE NÁPOJ.',
          choices: [
            { text: `Espresso do hrnku s sebou (5 min, ${kc(PRICE.coffee)})`, if: (g) => g.has('mug') && canPay(g, PRICE.coffee),
              do: (g) => { pay(g, PRICE.coffee); g.take('mug'); g.give('coffee'); g.advance(5); g.toast('Získáno: Hrnek kafe ☕'); }, reply: 'Kávovar chroptí, syčí a nakonec vydá hrnek horkého kafe.' },
            // kafe pro quest se dá natočit i bez peněz (na kartu nákladového střediska, co visí u kávovaru)
            { text: 'Espresso do hrnku s sebou (na firemní kartu)', if: (g) => g.has('mug') && !canPay(g, PRICE.coffee) && questCoffee(g),
              do: (g) => { g.take('mug'); g.give('coffee'); g.advance(5); g.toast('Získáno: Hrnek kafe ☕'); },
              reply: 'Na drobné nemáš. U kávovaru ale na provázku visí karta s nápisem „NÁKLADOVÉ STŘEDISKO IT – JEN PRO TICKETY“. Pípne. Je to pro dobrou věc. Skoro.' },
            { text: `Vypít espresso hned (+energie, ${kc(PRICE.coffee)})`, if: (g) => g.has('mug') && canPay(g, PRICE.coffee),
              do: (g) => { pay(g, PRICE.coffee); g.advance(5); g.mod('energy', 30); },
              reply: 'Kofein ti proudí žilami. Vidíš zvuky. Hrnek ti zůstal.' },
            { text: `Kafe (${kc(PRICE.coffee)})`, if: (g) => g.has('mug') && !canPay(g, PRICE.coffee) && !questCoffee(g),
              reply: 'Kávovar bliká: „ZŮSTATEK NEDOSTATEČNÝ“. Asi myslí ten tvůj. Kafe dnes nebude. Ani vize.' },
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
    // poledne: připomínka, že kantýna vydává obědy (front office do 12:30)
    if (h >= 12 && h < 12.5 && g.f('met_dana') && !afterHours(g) && g.f('lunch_toast') !== g.day) {
      g.set('lunch_toast', g.day); g.toast('🍽️ Poledne. Kantýna v 1. patře vydává obědy, front office do 12:30.');
    }
    if (g.f('fired')) return;
    // 004: opožděná nevolnost po bioodpadu – přeruší chůzi i počítač, hráč doběhne na WC (porada a rozhovory počkají)
    if (g.f('nausea_go') && g.room === 'wc_m' && g.mode === 'play') return g.dialog('nausea');
    if (g.f('nausea_day') === g.day && g.f('nausea_at') && h >= g.f('nausea_at') && !g.f('nausea_go') && nauseaSafe(g)) {
      g.set('nausea_go'); g.forceRoom('wc_m');
      return;
    }
    // termín reportu: 17:00 v den zadání (při zadání po 13:00 až druhý den)
    const due = g.f('report_due');
    // drby: až Franta hráče odmítne zaškolit (fr_refused), uslyší je hráč při nejbližším vstupu do kuřárny nebo kuchyňky
    const gossipAt = g.f('onboarded') && (g.room === 'kurarna' || g.room === 'kitchen');
    if (gossipAt && !g.f('gossip_franta') && g.f('q_onb') === 1 && g.f('fr_refused') && !g.f('know_pass') && h < 18 && h >= 8) {
      // obě účetní se v místnosti skutečně objeví (a chvíli tam zůstanou, pak se vrátí do účtárny)
      const P = g.room === 'kurarna' ? [[990, 500, 1], [1090, 530, -1]] : [[790, 470, 1], [900, 480, -1]];
      ['ucetni1', 'ucetni2'].forEach((id, i) => g.npcPlace(id, g.room, P[i][0], P[i][1], P[i][2]));
      g.set('accg_day', g.day); g.set('accg_room', g.room); g.set('accg_from', h); g.set('accg_until', h + 0.3);
      return g.dialog('gossip');
    }
    if (g.f('q_onb') === 1 && !g.f('know_pass')) {
      // Franta slíbil, že přijde. Nepřijde.
      if (g.f('desk_seen') && !g.f('fr_wait') && g.room === 'office' && (g.day > g.f('onb_day') || h > g.f('onb_start') + 0.5)) {
        g.set('fr_wait'); g.mod('stress', 2); g.say('Půl hodiny. Franta nikde. Asi si pro to zaškolení budu muset dojít sám.');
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
    // den po telefonátu s Kalousem si Dušan hráče zavolá, jakmile přijde na front office
    if (g.f('deal_dusan') === 'pending' && g.room === 'office' && g.npcRoom('dusan') === 'dusan') {
      g.set('deal_dusan', 'called');
      g.say('Ke mně do kukaně! Okamžitě!', 'dusan');
      g.toast('Dušan si tě volá do kukaně.');
    }
    if (g.f('q_deal') === 'pending' && g.room === 'office' && g.npcRoom('dusan') === 'dusan') {
      g.set('q_deal', 'called');
      g.say('Nováčku! Ke mně do kukaně! Hned!', 'dusan');
      g.toast('Dušan si tě volá do kukaně.');
    }
    if (g.f('q_report') === 1 && !g.f('report_late') && typeof due === 'number' && (g.day > due || (g.day === due && h >= 17))) {
      g.set('report_late'); g.mod('stress', 2);
      g.toast('⏰ 17:00. Termín reportu vypršel. Ředitel si toho všimne, až dohraje jamku. (vztek ▲)');
    }
    if (g.f('flowers_at') && h >= g.f('flowers_at') && !g.f('flowers_toast')) {
      g.set('flowers_toast');
      g.toast('💐 Na recepci dorazil kurýr s květinami pro Vendulu. Předsíň ředitele je na půl hodiny bez dozoru.');
    }
    // konec pracovní doby a přesčas
    if (h >= WORK_END && g.f('home_toast_day') !== g.day) {
      g.set('home_toast_day', g.day); g.sfx('ding');
      g.toast('🏠 16:30 – čas jít domů! Hlavním vchodem na recepci můžeš odejít a ukončit den.');
    }
    if (h >= OVERTIME_FROM && g.f('overtime_day') !== g.day) {
      g.set('overtime_day', g.day);
      g.toast('⏰ PŘESČAS! Zůstat můžeš do 20:00, ale energie ubývá třikrát rychleji. Kávovary nejedou a kantýna má zavřeno.');
    }
    let drain = 100 / (2 * (WORK_END - 8) * 60); // plná energie vydrží dva standardní pracovní dny (8:00–16:30)
    if (afterHours(g)) drain *= 3; // přesčas
    g.mod('energy', -drain * m);

    // stres sám od sebe neroste – jen událostmi a dialogy. Na 10/10 se spustí rage mód (game.js).
    if (g.stat('stress') >= 8 && !g.f('stress_warned')) { g.set('stress_warned'); g.say('Ještě jedna blbost a vybouchnu. Fakt.'); }
    if (g.stat('stress') < 6 && g.f('stress_warned')) g.set('stress_warned', false);
    if (g.f('booze_smell_at') && h >= g.f('booze_smell_at')) boozeReported(g, null);

    if (g.stat('energy') < 15 && g.f('tired_day') !== g.day) {
      g.set('tired_day', g.day);
      g.say('Potřebuju kafe… Hned… Nebo aspoň tyčinku z automatu.');
    }
    if (g.stat('energy') <= 0) {
      g.advance(20); g.setStat('energy', 25);
      g.toast('😴 Mikrospánek. Ztratil jsi 20 minut.');
      g.say('Zzz… cože? Neusnul jsem. Jen jsem meditoval.');
    }
  },
  /** Rychlost chůze hráče (násobek) – unavený chodí pomaleji, překouřený se sotva plouží. */
  playerSpeed(g) {
    const m = g.stat('energy') < 15 ? 0.7 : g.stat('stress') >= 9 ? 1.15 : 1;
    return overSmoked(g) ? m * 0.45 : m;
  },
  /** Motání postavy (0 = rovně): překouřený hráč se kymácí. */
  playerSway(g) { return overSmoked(g) ? 1 : 0; },
  /** Peníze v HUD. */
  money: { icon: '💰', unit: 'Kč' },
  /** Dočasné stavy hráče v HUD (ikonka + popisek). */
  statuses(g) {
    const left = (k) => Math.max(1, Math.ceil((g.f(k) - g.hour) * 60));
    const out = [];
    if (stinky(g)) out.push({ icon: '🦨', title: `Smraďoch – táhne z tebe kouř ještě asi ${left('stink_until')} min. Někteří nekuřáci s tebou teď nebudou mluvit.` });
    if (overSmoked(g)) out.push({ icon: '😵‍💫', title: `Překouřený – motáš se a chodíš pomalu, ještě asi ${left('sick_smoke_until')} min.` });
    return out;
  },
  /** Smraďoch: nekuřák s citlivým nosem s hráčem nemluví (jen když hráč osloví on; skriptované rozhovory běží dál). */
  talkBlock(g, id) {
    if (!stinky(g) || !g.f('onboarded')) return null;
    const n = GAME_DATA.npcs[id];
    return n && !n.smoker && n.stinkRefuse ? n.stinkRefuse : null;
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
        else if (g.f('fr_refused')) out.push('Tip: Franta tě odbyl. U kávovaru nebo za budovou se o lidech dozvíš víc než od nich.');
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
            if (!g.has('ticket')) out.push('Tip: Šváb bez ticketu z helpdesku nic nedělá.');
            else if (!g.has('coffee')) out.push(g.has('mug') ? 'Tip: Šváb chce kafe. Kávovar je v kuchyňce.' : 'Tip: Šváb chce kafe. Hrnky jsou v myčce v kuchyňce.');
            if (g.f('bra_offer')) out.push('Bonus: Kája chce podprsenku asistentky. Nebo to nahlaš na HR.');
            if (floristPhase(g) && !g.has('bra')) {
              if (g.f('flowers_at')) out.push(`Bonus: květiny pro Vendulu dorazí na recepci v ${g.f('flowers_at')}:00. Předsíň bude chvíli bez dozoru.`);
              else if (g.f('ven_watch')) out.push('Tip: Vendula z předsíně jen tak neodejde. Počítač nejede, ale pevná linka na stole ano.');
            }
            if (g.f('boz_coffee_req') && !g.f('boz_key_given')) out.push('Bonus: Božena půjčí klíč od úklidové komory, když jí doneseš kafe.');
            else if (g.f('boz_key_given') && !g.f('bra_lost_taken') && !g.has('bra')) out.push('Bonus: klíč od úklidové komory máš. Ztráty a nálezy jsou za dveřmi.');
          }
        } else out.push('Napiš report na svém počítači.');
      } else if (!g.f('print_sent')) out.push('Pošli report na tiskárnu (z počítače).');
      else if (!g.f('printer_fixed')) out.push('Tiskárna se zasekla. Najdi údržbáře.');
      else if (!g.has('report')) out.push('Vyzvedni report z tiskárny.');
      else out.push('Odnes report řediteli.');
    } else if (g.f('q_deal') === 'pending') out.push('Dorazit na front office (2. patro).');
    else if (g.f('q_deal') === 'called') out.push('Dušan si tě volá do kukaně.');
    else if (g.f('q_deal') === 1) {
      if (!g.f('deal_checked') && !g.f('inquiry_found')) out.push('Zkontroluj na svém počítači e-mail. Dušan slíbil, že ti IT přepošle Frantovy maily.');
      if (!g.f('inquiry_found')) {
        // 1. fáze: přístup do Frantova počítače (heslo se v úkolech neprozrazuje)
        if (frantaPwKnown(g)) out.push('Přihlas se do Frantova počítače a najdi poptávku.');
        else if (!g.f('drawer_seen') && !g.f('rep_smoke_asked') && !g.f('screwdriver_taken')) out.push('Získej přístup do Frantova počítače.');
        else {
          out.push('Zjisti heslo do Frantova počítače.');
          if (g.has('screwdriver')) out.push('Vypáčí šroubovákem Frantův šuplík.');
          else if (g.f('tools_ok')) out.push('Navrátil ti dovolil půjčit si nářadí z bedny na personálním.');
          else if (g.f('drawer_seen')) out.push('Sežeň vhodné nářadí na Frantův šuplík.');
        }
      } else if (g.f('bulb_fixed')) out.push('Frantův počítač zase jede. Přečti si v jeho poště poptávku.');
      else if (g.has('package')) out.push('Doruč zářivku na IT (suterén).');
      else if (!g.f('bulb_task')) out.push('Frantův počítač zamrzl v aktualizaci. Zajdi na IT (suterén).');
      else {
        out.push('Sežeň novou zářivku pro IT.');
        if (g.f('invoice_paid')) out.push('Vyzvedni balíček se zářivkou na recepci.');
        else if (g.f('boban_food_req')) out.push('Boban chce za přednostní proplacení něco k jídlu.');
        else if (g.has('invoice')) out.push(g.f('floor_ucetni') ? 'Nech proplatit fakturu na účetním oddělení (4. patro).' : 'Nech proplatit fakturu na účetním oddělení. Zjisti, kde sedí a kdo tě tam pustí.');
        else if (g.f('invoice_printed') && !g.f('invoice_taken')) out.push('Vyzvedni fakturu z jehličkové tiskárny v Navrátilově dílně.');
        else if (g.f('know_rep_pass') && !g.f('bulb_ordered')) out.push('Objednej zářivku z Navrátilova počítače v jeho dílně (suterén, ÚDRŽBA). Heslo: lakatos67.');
        else if (g.f('bulb_shelf_checked')) out.push('Zářivky došly. Zeptej se údržbáře Navrátila (personální).');
      }
      if (g.has('arnold') && !g.f('login_franta')) out.push('Tip: plakát z Frantova šuplíku si můžeš prohlédnout v inventáři.');
    } else if (g.f('q_deal') === 2) out.push('Zavolej Ing. Kalousovi z pevné linky na svém stole a dej mu cenovou nabídku. Číslo je v poptávce.');
    else if (g.f('q_deal') === 3) {
      if (g.f('deal_dusan') === 'called') out.push('Dušan si tě volá do kukaně.');
      else if (g.f('deal_dusan') === 'pending') out.push('Dorazit na front office (2. patro).');
      else out.push(g.f('deal_call_day') === g.day ? 'Ing. Kalous dá vědět do zítra. Dneska už můžeš jít domů.' : 'Ing. Kalous dá vědět do zítra.');
    } else if (g.f('q_stock') === 1) out.push('Zajdi do skladu na logistiku a zjisti, jestli můžou expedovat 1 000 licencí PREMIUM.');
    else if (g.f('q_stock') === 2) {
      if (!g.f('cow_seen') && !g.f('rambo_pw')) out.push('Podívej se na porouchanou robotickou krávu ve skladu.');
      else if (!g.f('rambo_pw')) out.push('Zjisti ve skladu, co s porouchanou krávou.');
      else if (!g.f('manual_read')) out.push('Najdi na terminálu ve skladu manuál ke kravám. Heslo: bedna.');
      else if (!g.f('manual_sent')) out.push('Manuál je čínsky. Pošli si ho z terminálu na tisk.');
      else if (!g.f('manual_taken')) out.push('Vyzvedni vytištěný manuál z tiskárny na front office.');
      else if (!g.f('vlasta_deal')) out.push('Sežeň někoho, kdo umí čínsky, a nech si manuál přeložit.');
      else if (g.f('snow_day')) out.push('Board je ve sněhu. Teď ti Vlasta manuál přeloží.');
      else if (BAGS.some((b) => g.has(b))) out.push('Naplň sněžné dělo v boardu.');
      else if (g.f('kouril_order') && !g.f('kouril_done')) out.push(g.day > g.f('kouril_order') ? 'Vyzvedni si u Kouřila pytel „cukru“.' : 'Kouřil shání pytel „cukru“. Stav se u něj zítra.');
      else if (g.f('kouril_rambo')) out.push('Kouřil chce za pytel tisícovku. Levnější „shit“ by mohl mít Rambo ze skladu.');
      else if (g.f('cannon_tip')) out.push('Sežeň náplň do sněžného děla. Barman radil Kouřila z kuřárny.');
      else out.push('Vlasta manuál přeloží, ale chce něco za něco: zařiď v boardu nějaké vzrůšo.');
    } else if (g.f('q_stock') === 3) out.push(g.has('dojicka') ? 'Podoj porouchanou krávu ve skladu.' : 'Vezmi si ze stolu Vlasty dojicí zařízení.');
    else out.push(g.hour >= WORK_END ? 'Padla. Hlavním vchodem můžeš jít domů.' : g.day === 1 ? 'Hotovo! Hlavním vchodem můžeš jít domů.' : 'Přežij pracovní den. Odejít můžeš od 16:30.');
    // vedlejší quest „Obchodník s deštěm“
    const rq = g.f('q_rain');
    if (rq && rq < 4) out.push('Vedlejší: ' + (rq === 1 ? 'sežeň Richardovi nový barel s vodou. Sklad vody je za kuchyňkou.'
      : rq === 3 ? 'odnes barel s vodou na front office a vyměň ho.'
      : g.f('gondola_ok') ? 'vyjeď plošinou na střechu a napusť barel z nádrže.'
      : g.has('osvedceni') ? 'ukaž osvědčení umývačům oken v servisní uličce.'
      : g.f('test_passed') ? 'vyzvedni si osvědčení u paní Zahořklé.'
      : g.f('cert_asked') ? 'umývači oken tě vezmou na střechu, jen s osvědčením z personálního.'
      : 'napusť prázdný barel z nádrže na střeše. Jen jak se tam dostat?'));
    const mt = meetingToday(g);
    if (mt && g.f('meet_done') !== g.day && !g.f('meet_state')) out.unshift(`V 9:00 je ${MEET_NAMES[mt]} v zasedací místnosti (3. patro).`);
    if (!g.f('watered')) out.push('Bonus: fíkus na front office vypadá žíznivě.');
    if (g.f('bm_note_read') && !g.f('bm_met')) out.push('Bonus: někdo ví o řízku. V 11:00 na pánské WC (1. patro), kabinka č. 3.');
    else if (g.f('bm_met')) out.push('Bonus: vyděrač se ozve. (Pokračování se připravuje.)');
    if (!g.f('insider') && !g.f('gossip_franta') && q === 1) out.push('Bonus: za budovou se prý dozvíš drby.');
    if (q === 1 && !g.f('old_report') && !g.f('report_written')) out.push('Tip: starý počítač na personálním má archiv.');
    if (g.f('faction_offer') === 'matadori' && !g.f('faction')) out.push('Bonus: Zdeněk tě chce mezi matadory. Promluv si s ním.');
    if (g.f('faction_offer') === 'juniori' && !g.f('faction')) out.push('Bonus: Franta tě chce mezi juniory. Promluv si s ním.');
    if (g.rage) return ['RAGE MÓD! Seřvi kohokoliv – klikni na postavu. Věci kolem můžeš rozmlátit.'];
    if (afterHours(g)) out.unshift('PŘESČAS: energie ubývá třikrát rychleji. Domů můžeš hlavním vchodem kdykoliv, nejpozději ve 20:00.');
    if (g.stat('stress') >= 6) out.push('Tip: od vzteku uleví cigareta, panák, hra na počítači nebo happiness manažerka (3. patro). Na 10/10 přijde rage mód.');
    return out;
  },

  // ---------------------------------------------------------------
  //  UDÁLOSTI
  // ---------------------------------------------------------------
  /** Hráč vešel do místnosti – tady se eviduje příchod na poradu. */
  onEnterRoom(g, to, from) {
    // minigolf se v ředitelně hraje sám, i když tam Vrána není
    if (to === 'boss' && g.npcRoom('boss') !== 'boss') setTimeout(() => { if (g.room === 'boss') g.say('Ředitel Vrána puttuje, i když není zrovna v kanclu.'); }, 600);
    if (to === 'office' && bmNoteVisible(g) && !g.f('bm_note_said')) { g.set('bm_note_said'); setTimeout(() => g.say('Na monitoru mám nalepený nějaký papírek. Ten tam včera nebyl.'), 600); }
    // krabice ztrát a nálezů stojí hned u dveří úklidové komory
    if (to === 'uklid' && !g.f('lost_seen')) g.set('lost_seen');
    // chodba před IT (vysavač s minou) – Božena se na něj dá zeptat až potom
    if (to === 'it_hall' && !g.f('it_hall_seen')) g.set('it_hall_seen');
    if (to === 'marketing' && !g.f('mkt_seen')) { g.set('mkt_seen'); setTimeout(() => g.say('*nakrčí nos* Tady to voní jako psí útulek s wi-fi.'), 500); }
    if (to === 'sklad' && !g.f('sklad_seen')) { g.set('sklad_seen'); setTimeout(() => g.say('Sklad. Lidi skoro žádní. Jeden kouří a druhý zvedá krabice místo činek.'), 500); }
    if (to === 'board' && !g.f('board_seen')) { g.set('board_seen'); setTimeout(() => g.say('Tak tady sedí board. Taneční tyč, bar, kulečník… a na stolku cukr. Hodně cukru.'), 500); }
    else if (to === 'board' && hangover(g) && !g.f('hang_seen')) { g.set('hang_seen'); setTimeout(() => g.say('Board ráno po pařbě. Všude „cukr“, svršky a… pomůcky. Boarďáci spí v prádle na koberci. Bar je vypitý.'), 500); }
    if (to === 'sklad_vody' && !g.f('voda_seen')) { g.set('voda_seen'); setTimeout(() => g.say('Vlhko, ticho a kap… kap… Tady by se dal natáčet horor o instalatérovi.'), 500); }
    if (to === 'strecha' && !g.f('roof_seen')) { g.set('roof_seen'); setTimeout(() => g.say('*zamžourá do slunce* Výhled na celé město. A na holubí trus. Hlavně na holubí trus.'), 500); }
    if (to === 'wc_z' && !g.f('wcz_seen')) { g.set('wcz_seen'); setTimeout(() => g.say('Dámské záchody. Kdyby se někdo ptal, hledám paní Boženu.'), 500); }
    if (to === 'ucetni' && !g.f('ucetni_seen')) { g.set('ucetni_seen'); setTimeout(() => g.say('Sakra, tady snad někdo obědval tresku nebo co… To je smrad.'), 500); }
    if (!meetingToday(g) || g.f('meet_done') === g.day) return;
    const h = g.hour;
    if (to === 'meeting' && !g.f('meet_state')) {
      // jako první = v místnosti ještě nikdo nesedí (kolegové chodí v 8:54)
      if (h < 9) { g.set('meet_state', 'early'); g.set('meet_first', g.npcsIn('meeting').length ? false : g.day); }
      else if (h <= 9 + 10 / 60) g.set('meet_state', 'ontime');
      else if (h < 10) {
        g.set('meet_state', 'late'); g.relAdd('dusan', -1, true);
        g.toast('Na poradu jsi přišel pozdě. Šárka už píše.');
        setTimeout(() => g.say('Zapisuju: pozdní příchod. S vykřičníkem. Dvěma.', 'sarka'), 600);
      }
      // porada sama o sobě stresuje: +1 za příchod, při pozdním příchodu celkem +3 (za jednu poradu nejvýš jednou);
      // kdo přijde jako první, nedostane nic hned – v 9:00 se mu stres sníží o 2 (meetingTick)
      const st = g.f('meet_state');
      if (st && !(st === 'early' && g.f('meet_first') === g.day)) {
        const want = st === 'late' ? 3 : 1, had = g.f('meet_stress_day') === g.day ? g.f('meet_stress_n') || 0 : 0;
        if (want > had) { g.mod('stress', want - had); g.set('meet_stress_day', g.day); g.set('meet_stress_n', want); }
      }
    }
    // kdo přišel dřív, ale před začátkem zase odešel, ten tu nebyl
    if (from === 'meeting' && g.f('meet_state') === 'early' && h < 9) { g.set('meet_state', false); g.set('meet_first', false); }
  },
  onStart(g) {
    g.set('pc_fixed', true); // počítač funguje, dokud ředitel nezadá report – pak přijde modrá smrt
    g.toast(`Pondělí, 8:00. První den ve firmě ${g.company}.`);
    setTimeout(() => g.say('První den v nové práci. Měl bych se ohlásit na recepci.'), 900);
  },
  onNewDay(g) {
    if (g.f('pizza_wait') && g.f('pizza_wait') !== g.day) g.set('pizza_wait', false); // nevyzvednutá pizza přes noc zmizí
    // nevolnost z bioodpadu přes noc přejde
    g.set('nausea_at', false); g.set('nausea_go', false);
    // vyděrač: ráno po krádeži Ludmilina jídla je na monitoru lísteček (jen jednou)
    if (g.f('lud_food_day') && g.f('lud_food_day') < g.day && !g.f('bm_note_day')) g.set('bm_note_day', g.day);
    // quest 3 začíná ráno po dni, kdy hráč odevzdal report; Franta má ten den sick day
    if (g.f('q_report') === 2 && !g.f('q_deal') && g.f('report_done_day') < g.day) {
      g.set('q_deal', 'pending'); g.set('franta_sick_day', g.day);
      g.npcPlace('franta', 'home', 0, 0);
    }
    // Kalous slíbil, že se ozve do zítřka: ráno po telefonátu si hráče zavolá Dušan
    if (g.f('q_deal') === 3 && !g.f('deal_dusan') && g.f('deal_call_day') < g.day) g.set('deal_dusan', 'pending');
    // ráno po sněžné pařbě v boardu: kocovina (jen ten jeden den)
    if (g.f('snow_day') && g.f('snow_day') < g.day && !g.f('snow_hangover')) g.set('snow_hangover', g.day);
    // ráno je energie vždycky na polovině (5 dílků z 10), stres se nese dál; při načtení hry se nic nemění
    g.setStat('energy', g.statMax('energy') / 2);
    g.set('last_smoke', g.hour);
    ['flowers_at', 'flowers_toast', 'meet_state'].forEach((k) => g.set(k, false));
    if (g.f('report_due') === 'next') g.set('report_due', g.day);
    // nedokončené zaškolení se táhne do dalšího dne a leze na nervy (+5 na desetistupňové škále)
    if (g.f('q_onb') === 1) { g.mod('stress', 2); g.toast('Další den a pořád nejsi zaškolený. Vztek ▲'); }
    // den po dokončení hlavního questu začíná hráč v klidu (až po všech ranních změnách stresu)
    if (g.f('calm_next')) { g.set('calm_next', false); g.setStat('stress', 0); g.toast('Včera jsi dotáhl velký úkol. Spal jsi jako miminko. Vztek je na nule 😌'); }
    const mt = meetingToday(g);
    g.toast(`${g.dayName}, ${g.timeStr}. Nový den, stejné problémy.`);
    if (g.dow === 1) g.toast('Víkend utekl. Jako vždycky.');
    if (mt) g.toast(`Dnes v 9:00: ${MEET_NAMES[mt]} v zasedací místnosti (3. patro).`);
    if (partyToday(g)) g.toast('Dnes má poradu vyšší management. Tebe se netýká. Koukat přes sklo ale můžeš.');
  },
  onDayEnd(g) {
    const q = g.f('q_report');
    let text;
    if (g.f('fired')) {
      return {
        title: 'Vyhazov',
text: g.f('fired_reason') === 'meetings'
          ? 'Tři zmeškané porady. Paní Zahořklá si tě předvolala, podívala se přes brýle a řekla jen: „Zapíšu si to. Naposledy.“ Na poradě o tvém odchodu jsi mimochodem taky chyběl.'
          : (g.hour < 12 ? 'Tvůj první pracovní den skončil dřív než oběd.' : 'Tvůj první pracovní den skončil dřív než pracovní doba.') + ' Do vitríny v IT nepřibylo nic, do osobního spisu v HR přibyla jedna velmi dlouhá poznámka. Kája prý sázku prohrál.',
        stats: ['Report: ✘ chybí', 'Zaměstnanecká karta: odevzdána', 'Konec hry – zkus to znovu a slušněji (nebo aspoň šikovněji).'],
        final: true,
      };
    }
    if (q === 2) text = 'Report odevzdán. Ředitel je spokojený (respektive méně nespokojený než obvykle).';
    else if (q === 1) text = g.f('report_late') ? 'Report jsi nestihl. Zítra tě čeká „zpětná vazba“ na kožené pohovce.' : 'Report ještě nemáš. Termín běží. Ředitel taky – po koberci za míčkem.';
    else if (g.f('q_onb') === 2) text = 'Zaškolený jsi. Za ředitelem jsi ale ještě nezašel. Dušan to „má on top of mind“.';
    else if (g.f('q_onb') === 1) text = 'Den za tebou a pořád nevíš, co je tvoje práce. Franta tě zaškolí. Určitě. Hned po schůzce s klientem.';
    else if (g.f('onboarded')) text = 'Za svým vedoucím jsi ani nezašel. Odvážné. Velmi odvážné.';
    else text = 'Nevyplnil jsi ani vstupní dotazník. Oficiálně jsi tu dnes vůbec nebyl.';
    const perks = Object.entries(GAME_DATA.perks).filter(([id]) => g.perk(id)).map(([, p]) => `${p.icon} ${p.name}`).join(', ') || '—';
    return {
      title: `Konec dne ${g.day}`,
      text,
      stats: [
        g.f('q_onb') === 2 ? 'Zaškolení: ✔ hotovo' : 'Zaškolení: ✘ čeká na Frantu',
        q === 2 ? 'Report: ✔ odevzdán' : q === 1 ? 'Report: ✘ chybí' : 'Report: zatím nezadán', `Perky: ${perks}`,
        `Energie: ${Math.round(g.stat('energy'))} · Vztek: ${Math.round(g.stat('stress'))}/10 · Peníze: ${kc(g.money)}`,
        `Odchod z práce: ${g.timeStr}${g.hour >= 20 ? ' (ve 20:00 tě z budovy vyvedla ostraha)' : afterHours(g) ? ' – přesčas (neplacený, samozřejmě)' : ''}`,
        ...(g.f('meet_missed') ? [`Zmeškané porady: ${g.f('meet_missed')} (při třetí si tě předvolá HR)`] : []),
        ...(g.f('it_smoke') ? ['Incident: požární poplach ve sklepě (pachatel neznámý, zatím)'] : []),
        ...(g.f('infarcts') ? [`Infarkty: ${g.f('infarcts')}`] : []),
        ...(g.f('faction') ? [`Parta na front office: ${GAME_DATA.relations.groups[g.f('faction')].name}`] : []),
        ...(g.f('it_hostile') ? ['IT oddělení: tě nenávidí'] : g.f('bra_deal') ? ['IT oddělení: legenda (ve vitríně je nová trofej)'] : []),
      ],
    };
  },
};
