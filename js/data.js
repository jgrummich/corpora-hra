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

const GAME_DATA = {
  title: 'CORPORA',
  subtitle: 'Kancelářská adventura o přežití prvního pracovního dne',
  company: 'Fokin a.s.',
  start: { room: 'recepce', x: 260, y: 470 },
  dayStart: 8, // 8:00
  dayEnd: 17,  // 17:00

  player: {
    name: 'José Ernando', // výchozí jméno – hráč si ho zadá při nové hře
    role: 'Junior marketér',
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
      wall: { color: '#e4e0ea', trim: '#c4bccf' },
      floor: { type: 'wood', color: '#a47b55', color2: '#93694a' },
      objects: [
        { id: 'main_door', type: 'door', x: 170, y: 300, name: 'Hlavní vchod', sign: 'VCHOD', color: '#5d7b8c', glass: true, verb: 'Použít', dialog: 'exit' },
        { type: 'poster', x: 400, y: 225, lines: ['VIZE 2030', 'Být lídrem', 'v něčem'], color: '#4a235a' },
        { id: 'elevator_p', type: 'elevator', x: 700, y: 300, name: 'Výtah', verb: 'Použít', dialog: 'elevator', links: ['hr', 'corridor'], floorText: '▲ P ▼' },
        { type: 'frame', x: 1000, y: 215, name: 'Obraz', look: '„Zaměstnanec měsíce“ – už 37 měsíců po sobě ředitel Vrána.' },
        { type: 'clock', x: 1180, y: 150 },
        { id: 'door_kurarna', type: 'door', x: 1420, y: 300, name: 'Zadní dveře (kuřárna)', sign: 'ZA BUDOVU', to: 'kurarna', verb: 'Jít', color: '#7f8790' },
        { type: 'plant', x: 540, y: 365, name: 'Kytka', look: 'Kytka s cedulkou „Zalévá jen Dana“.' },
        { type: 'reception', x: 1010, y: 485, logo: 'FOKIN a.s.', name: 'Recepce', look: 'Recepce. Zvoneček je přilepený, aby nikdo nezvonil.' },
        { type: 'bench', x: 400, y: 620, name: 'Lavička', look: 'Lavička pro návštěvy. Naposledy tu někdo seděl v roce 2019.' },
        { type: 'plant', x: 1550, y: 660, big: true },
      ],
    },

    kurarna: {
      name: 'Za budovou · kuřárna',
      width: 1280,
      outdoor: true,
      wall: { color: '#9c5a3c', trim: '#6d6d6d', bricks: true },
      floor: { type: 'tiles', color: '#8d9196', color2: '#858a8f' },
      objects: [
        { id: 'door_k_recepce', type: 'door', x: 200, y: 300, name: 'Zpět do budovy', sign: 'FOKIN a.s.', to: 'recepce', verb: 'Jít', color: '#7f8790' },
        { type: 'sign', x: 640, y: 175, w: 210, text: 'KUŘÁCKÁ ZÓNA', name: 'Cedule', look: 'Kuřácká zóna. Dva metry čtvereční svobody.' },
        { type: 'window', x: 980, y: 235, blinds: true },
        { id: 'ashtray', type: 'ashtray', x: 560, y: 420, name: 'Popelník', verb: 'Použít', stand: { x: 612, y: 436 }, onUse: (g) => {
          if (g.perk('kurak')) {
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
        { type: 'dumpster', x: 1110, y: 410, name: 'Kontejner', label: 'PAPÍR', look: 'Kontejner na papír. Plný loňských strategií a jedné letošní.' },
        { type: 'bin', x: 320, y: 470 },
        { type: 'plant', x: 1220, y: 660, name: 'Plevel', look: 'Jediná zeleň za budovou. Roste z popela. Respekt.' },
      ],
    },

    // ===================== 1. PATRO =====================
    hr: {
      name: 'Personální oddělení · 1. patro',
      width: 1280,
      flicker: true,
      wall: { color: '#e8dcc0', trim: '#c9b98f' },
      floor: { type: 'carpet', color: '#8a8d91', color2: '#7f8287' },
      objects: [
        { id: 'elevator_1', type: 'elevator', x: 150, y: 300, name: 'Výtah', verb: 'Použít', dialog: 'elevator', links: ['recepce', 'corridor'], floorText: '▲ 1 ▼' },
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
        { type: 'chair', x: 870, y: 428 },
        { id: 'oldpc', type: 'desk', x: 870, y: 480, crt: true, screen: 'dos', name: 'Starý počítač', verb: 'Použít', dialog: 'oldpc' },
        { type: 'desk', x: 330, y: 610, screen: 'off', name: 'Prázdný stůl', look: 'Třetí stůl. Prý tu sedí „nový kolega“ už od roku 2021. Ještě nenastoupil.' },
        { id: 'hrcoffee', type: 'coffee', x: 700, y: 372, name: 'Kávovar HR', verb: 'Použít', dialog: 'hrcoffee', display: 'POUZE PRO HR' },
        { type: 'cabinet', x: 1210, y: 340, name: 'Skříň s dokumenty', look: 'Šanony „Směrnice 1/1997“ až „Směrnice 412/2024“. Směrnice 87 ruší směrnici 86. Směrnice 88 ruší směrnici 87.' },
        { type: 'plant', x: 60, y: 660, name: 'Kytka', look: 'Kytka, která přežila tři reorganizace. Má víc odpracovaných let než ty.' },
        { type: 'bin', x: 680, y: 482 },
      ],
    },

    // ===================== 2. PATRO =====================
    corridor: {
      name: 'Chodba · 2. patro',
      width: 1600,
      wall: { color: '#e4e0ea', trim: '#c4bccf' },
      floor: { type: 'wood', color: '#a47b55', color2: '#93694a' },
      objects: [
        { id: 'door_c_office', type: 'door', x: 200, y: 300, name: 'Marketing – open space', sign: 'MARKETING', to: 'office', verb: 'Jít', color: '#6f8fa8', glass: true },
        { type: 'poster', x: 430, y: 225, lines: ['TEAMWORK', 'makes the', 'dream work'], color: '#8e2b2b' },
        { id: 'elevator_2', type: 'elevator', x: 720, y: 300, name: 'Výtah', verb: 'Použít', dialog: 'elevator', links: ['recepce', 'hr'], floorText: '▲ 2 ▼' },
        { type: 'clock', x: 1180, y: 150 },
        { id: 'door_boss', type: 'door', x: 1380, y: 300, name: 'Kancelář ředitele', sign: 'ŘEDITEL', to: 'boss', verb: 'Jít', color: '#5b3a24' },
        { type: 'plant', x: 560, y: 365, name: 'Kytka', look: 'Kytka s cedulkou „Zalévá jen Dana“. Dana je v přízemí. Kytka to ví.' },
        { id: 'vending', type: 'vending', x: 1010, y: 390, name: 'Automat na sladkosti', verb: 'Použít', dialog: 'vending' },
        { type: 'bench', x: 420, y: 620, name: 'Lavička', look: 'Lavička před ředitelnou. Tady se čeká na „zpětnou vazbu“.' },
        { type: 'plant', x: 1550, y: 660, big: true },
      ],
    },

    office: {
      name: 'Marketing – open space · 2. patro',
      width: 2560,
      wall: { color: '#dfe3e8', trim: '#c7ced6' },
      floor: { type: 'carpet', color: '#5d6d7e', color2: '#566575' },
      objects: [
        // --- na zdi ---
        { type: 'window', x: 260, y: 235 },
        { type: 'poster', x: 520, y: 225, lines: ['SYNERGIE', 'Společně dosáhneme', 'více za méně'], color: '#1f3a5f', icon: 'mountain' },
        { type: 'window', x: 800, y: 235, blinds: true },
        { type: 'clock', x: 1010, y: 150, name: 'Hodiny', look: (g) => `Hodiny ukazují ${g.timeStr}. Ručičky se hýbou podezřele pomalu.` },
        { id: 'door_corridor', type: 'door', x: 1150, y: 300, name: 'Chodba', sign: 'CHODBA', to: 'corridor', verb: 'Jít' },
        { type: 'calendar', x: 1290, y: 250, name: 'Kalendář', look: (g) => `${g.dayName}. Do pátku zbývá ${Math.max(0, 5 - ((g.day - 1) % 7))} dní. Věčnost.` },
        { type: 'whiteboard', x: 1480, y: 255, name: 'Tabule', lines: ['SPRINT 47', '- refaktor refaktoru', '- meeting o meetinzích', 'DEADLINE: VČERA'], look: 'Na tabuli někdo dopsal: „Pomoc“. Pak to někdo jiný přeškrtl.' },
        { type: 'window', x: 1820, y: 235 },
        { type: 'poster', x: 2010, y: 225, lines: ['VÍCE ZA MÉNĚ', 'Méně za', 'ještě méně'], color: '#2c3e50' },
        { id: 'door_kitchen', type: 'door', x: 2380, y: 300, name: 'Kuchyňka', sign: 'KUCHYŇKA', to: 'kitchen', verb: 'Jít', color: '#6f8fa8', glass: true },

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
        { type: 'chair', x: 400, y: 416 },
        { id: 'mydesk', type: 'desk', x: 400, y: 470, name: 'Tvůj počítač', verb: 'Použít', papers: true, stand: { x: 400, y: 520 },
          screen: (g) => (!g.f('pc_fixed') ? 'bsod' : g.f('report_written') ? 'report' : 'work'), dialog: 'pc' },
        { type: 'bin', x: 520, y: 482, name: 'Koš', look: 'Koš plný papírových kelímků a zmačkaných motivačních e-mailů.' },
        { type: 'flipchart', x: 650, y: 372, name: 'Flipchart', lines: ['Q3 CÍLE:', '↑ synergie', '↑ engagement', '↓ náklady (na nás)'], chart: true,
          look: 'Flipchart z poslední porady. Graf ukazuje růst. Čeho, to nikdo neví.' },
        { type: 'chair', x: 920, y: 416, color: '#c0563f' },
        { type: 'desk', x: 920, y: 470, name: 'Stůl Kreativky', screen: 'design', lamp: true, toy: true, mug: '#ff6f61',
          look: 'Na stole je 14 odstínů béžové na vzorníku. Prý se liší.' },
        { type: 'plant', x: 1080, y: 362, name: 'Kytka', look: 'Umělá kytka. Jediná věc v kanceláři, která neumře.' },
        { id: 'printer', type: 'printer', x: 1300, y: 382, name: 'Tiskárna',
          jam: (g) => g.f('print_sent') && !g.f('printer_fixed'),
          paperOut: (g) => g.f('printer_fixed') && !g.f('report_taken'),
          onUse: (g) => {
            if (g.f('print_sent') && !g.f('printer_fixed')) { g.mod('stress', 5); return g.say('Bliká: „ZASEKNUTÝ PAPÍR V ZÁSOBNÍKU C“. Tahle tiskárna má jen zásobníky A a B.'); }
            if (g.f('printer_fixed') && g.f('print_sent') && !g.f('report_taken')) { g.give('report'); g.set('report_taken'); g.toast('Získáno: Čtvrtletní report 📄'); return g.say('Report je ještě teplý. Voní tonerem a úspěchem.'); }
            g.say('Tiskárna. Tiskne jen tehdy, když se nedíváš.');
          } },
        { type: 'stool', x: 1310, y: 565, color: '#4a6fa5' }, { type: 'stool', x: 1430, y: 565, color: '#4a6fa5' },
        { type: 'table', x: 1370, y: 630, w: 240, name: 'Zasedací stolek', laptop: true, look: 'Stolek na „rychlé sync-upy“. Nejkratší proběhl za 2 hodiny.' },
        { type: 'chair', x: 1560, y: 428 },
        { type: 'desk', x: 1560, y: 480, w: 250, monitors: 3, name: 'Stůl Ajťáka', screen: ['code', 'code', 'work'], mug: '#333',
          look: 'Tři monitory, mechanická klávesnice a cedulka „NEPTEJ SE“.' },
        { type: 'server', x: 1800, y: 380, name: 'Server', look: 'Server „PROD-01“. Je přilepený izolepou. Neodlepovat.' },
        { type: 'chair', x: 2040, y: 428, color: '#555c66' },
        { type: 'desk', x: 2040, y: 480, name: 'Prázdný stůl', screen: 'off', look: 'Stůl kolegy, který je od roku 2020 na home office. Prý se brzy vrátí.' },
        { type: 'bookshelf', x: 2200, y: 334, name: 'Knihovna', look: 'Knihy „Agilně za 5 minut“, „Kdo mi ukradl sýr“ a 40 šanonů nadepsaných „NEVYHAZOVAT“.' },
        { type: 'plant', x: 2500, y: 365, big: true, name: 'Palma', look: 'Palma. Nejbližší dovolená, jakou letos uvidíš.' },
        { type: 'sofa', x: 2250, y: 650, name: 'Gauč', verb: 'Sednout si', onUse: (g) => {
          g.advance(15); g.mod('stress', -15); g.mod('energy', 5);
          g.say('Na čtvrt hodiny zavřeš oči. Nikdo si nevšiml. Doufáš.');
        } },
      ],
    },

    kitchen: {
      name: 'Kuchyňka · 2. patro',
      width: 1280,
      wall: { color: '#f2ead8', trim: '#d9cdb3', tiles: true },
      floor: { type: 'tiles', color: '#d8d3c8', color2: '#c9c3b6' },
      objects: [
        { id: 'door_k_office', type: 'door', x: 130, y: 300, name: 'Open space', sign: 'MARKETING', to: 'office', verb: 'Jít', color: '#6f8fa8', glass: true },
        { type: 'poster', x: 270, y: 215, w: 112, lines: ['UMYJ SI', 'svůj hrnek.', 'Karma vidí.'], color: '#27ae60', accent: '#fff' },
        { type: 'window', x: 1140, y: 235 },
        { id: 'dishwasher', type: 'dishwasher', x: 300, y: 360, name: 'Myčka', open: (g) => g.f('mug_found'), onUse: (g) => {
          if (!g.f('mug_found')) { g.set('mug_found'); g.give('mug'); g.toast('Získáno: Prázdný hrnek 🍵'); return g.say('Hrnek s nápisem „Nejlepší zaměstnanec“. Teď je můj.'); }
          g.say('Myčka je plná. Nikdo ji nikdy nevyndává. Je to firemní kultura.');
        } },
        { type: 'counter', x: 560, y: 360, w: 420, sink: true, microwave: true, kettle: true, name: 'Linka', look: 'Ve dřezu leží hrnky z minulého kvartálu. Některé už mají vlastní ekosystém.' },
        { id: 'coffee', type: 'coffee', x: 830, y: 360, name: 'Kávovar', verb: 'Použít', dialog: 'coffee',
          display: (g) => (g.has('mug') ? 'Vložte hrnek ✓' : 'Vyberte nápoj') },
        { type: 'fridge', x: 950, y: 360, name: 'Lednice', look: 'Lísteček na lednici: „KDO MI SNĚDL JOGURT?! Vím, kdo jsi. — B.“' },
        { type: 'stool', x: 580, y: 540 }, { type: 'stool', x: 700, y: 540, color: '#81b29a' },
        { type: 'table', x: 640, y: 600, fruit: true, name: 'Stůl', look: 'Firemní ovoce. Banány zmizí v 8:05, jablka zůstanou do konce věků.' },
        { type: 'bin', x: 1050, y: 380 },
        { type: 'plant', x: 1220, y: 660, name: 'Bylinky', look: 'Bazalka. Někdo ji zalévá kafem. Vypadá energicky.' },
      ],
    },

    boss: {
      name: 'Kancelář ředitele · 2. patro',
      width: 1280,
      wall: { color: '#e8dcc8', trim: '#c9b48f', wainscot: '#7a5236' },
      floor: { type: 'carpet', color: '#7b2d2d', color2: '#722828' },
      objects: [
        { id: 'door_b_corridor', type: 'door', x: 160, y: 300, name: 'Chodba', sign: 'CHODBA', to: 'corridor', verb: 'Jít', color: '#5b3a24' },
        { type: 'window', x: 520, y: 235, blinds: true },
        { type: 'window', x: 790, y: 235, blinds: true },
        { type: 'frame', x: 1030, y: 220, name: 'Fotka', look: 'Ředitel s golfovou holí a podpisem „Já“.' },
        { type: 'bigdesk', x: 640, y: 500, name: 'Ředitelský stůl', plate: 'ING. VRÁNA', look: 'Stůl z mahagonu. Na něm jediný papír: „Strategie: ???“.' },
        { type: 'bookshelf', x: 1150, y: 334, color: '#5b3a24', name: 'Knihovna', look: 'Knihy jsou jen hřbety nalepené na desce. Jako celá firma.' },
        { type: 'plant', x: 1200, y: 660, big: true },
        { type: 'sofa', x: 300, y: 650, w: 190, color: '#3b2a1f', name: 'Kožená pohovka', look: 'Kožená pohovka. Sem se sedá na „zpětnou vazbu“.' },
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
    ludmila: {
      name: 'Ludmila Zahořklá', role: 'HR recruiter', dialog: 'ludmila',
      look: { skin: '#efc3a4', hair: '#9b8a7a', hairStyle: 'bun', glasses: '#444', shirt: '#8a6f9e', skirt: '#4a4a5a', legs: '#3b3b45', shoes: '#3b2a1f' },
      speed: 110,
      schedule: [
        { at: 8, room: 'hr', x: 680, y: 470 },
        { at: 12, room: 'kitchen', x: 780, y: 500 },
        { at: 13, room: 'hr', x: 680, y: 470 },
      ],
    },
    ajtak: {
      name: 'Ajťák Ondra', role: 'IT podpora', dialog: 'ajtak',
      look: { skin: '#f0c8a0', hair: '#5a3b22', hairStyle: 'curly', beard: '#5a3b22', shirt: '#2d2d2d', pants: '#3b4a6b', glasses: true, headphones: '#d63031', shoes: '#eeeeee' },
      schedule: [
        { at: 8, room: 'office', x: 1720, y: 490 },
        { at: 11.98, room: 'kitchen', x: 520, y: 560 },
        { at: 12.75, room: 'office', x: 1720, y: 490 },
      ],
    },
    kreativka: {
      name: 'Kreativka Bára', role: 'Grafická designérka', dialog: 'kreativka',
      look: { skin: '#f2c9a5', hair: '#b5306b', hairStyle: 'bun', shirt: '#f4b400', skirt: '#3c3c64', legs: '#2b2b3d', glasses: '#b5306b', shoes: '#7a2848' },
      schedule: [
        { at: 8, room: 'office', x: 1030, y: 480 },
        { at: 9, room: 'office', x: 720, y: 430 },
        { at: 10, room: 'office', x: 1030, y: 480 },
        { at: 12, room: 'kitchen', x: 660, y: 520 },
        { at: 13, room: 'office', x: 1030, y: 480 },
        { at: 14.5, room: 'office', x: 2250, y: 560 },
        { at: 15.5, room: 'kitchen', x: 860, y: 450 },
        { at: 16, room: 'office', x: 1030, y: 480 },
      ],
    },
    udrzbar: {
      name: 'Údržbář Novák', role: 'Správa budovy', dialog: 'udrzbar',
      look: { skin: '#d9a07a', hair: '#8a8a8a', hairStyle: 'bald', mustache: '#6b6b6b', shirt: '#c9c9c9', overalls: '#2f5d8a', pants: '#2f5d8a', cap: '#2f5d8a', shoes: '#3b2a1f' },
      speed: 120,
      schedule: [
        { at: 8, room: 'corridor', x: 860, y: 400 },
        { at: 9, room: 'kurarna', x: 640, y: 470 },
        { at: 9.75, room: 'corridor', x: 540, y: 560 },
        { at: 10.25, room: 'kitchen', x: 420, y: 470 },
        { at: 11.5, room: 'office', x: 1220, y: 470 },
        { at: 13, room: 'corridor', x: 540, y: 560 },
        { at: 14, room: 'kurarna', x: 640, y: 470 },
        { at: 14.6, room: 'corridor', x: 860, y: 400 },
        { at: 15, room: 'kitchen', x: 420, y: 470 },
      ],
    },
    dana: {
      name: 'Recepční Dana', role: 'Recepční', dialog: 'dana',
      look: { skin: '#f5d0b5', hair: '#e0c068', hairStyle: 'long', shirt: '#7b4ea3', pants: '#2e2e3a', lanyard: '#e67e22', shoes: '#222' },
      room: 'recepce', x: 1010, y: 418, facing: -1, talkFrom: { dx: 0, dy: 112 }, // mluví se s ní před pultem
    },
    boss: {
      name: 'Ředitel Vrána', role: 'Ředitel', dialog: 'boss',
      look: { skin: '#eab896', hair: '#9a9a9a', hairStyle: 'receding', shirt: '#ffffff', jacket: '#1d1d22', pants: '#1d1d22', tie: '#d4af37', belly: true, shoes: '#000' },
      room: 'boss', x: 640, y: 428, talkFrom: { dx: 0, dy: 112 },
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
            `*vzdychne si* No tak… ${g.name}, že jo? Takže vy jste ten nový junior marketér.`,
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
            { text: 'Ano, kouřím', do: (g) => g.addPerk('kurak'), reply: 'Hmm… No tak aspoň budete mít společnost u kuřáků za budovou. Ale nezneužívejte to s pauzami.', next: 'teambuilding' },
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
            'Tady je vaše zaměstnanecká karta. A teď jděte za svým vedoucím – ředitel Vrána, druhé patro. A snažte se nedělat problémy, mám už tak dost práce.',
          ],
          do: (g) => { g.set('onboarded'); g.give('badge'); g.toast('Získáno: Zaměstnanecká karta 🪪'); },
          choices: [{ text: 'Děkuji za čas, paní Zahořklá.', reply: '*vzdychne si* Jo jo.', end: true }],
        },
        root: {
          text: (g) => (g.npcRoom('ludmila') === 'kitchen' ? 'Mám pauzu. Na obědě nejsem personální oddělení. Jsem jen žena s řízkem.' : '*vzdychne si* Zase vy? No super…'),
          choices: [
            { text: 'Nesu vám čokoládu.', if: (g) => g.has('chocolate'), next: 'choco', do: (g) => { g.take('chocolate'); g.add('karma', 2); g.mod('stress', -5); } },
            { text: 'Můžu dostat jinou fotku na kartu?', once: true, reply: 'Ne. Typické.' },
            { text: 'Jak dlouho tady pracujete?', once: true, reply: 'Dvacet sedm let. Přežila jsem čtyři ředitele, tři fúze a jednu „digitální transformaci“. Ta byla nejhorší.' },
            { text: 'Proč tu blikají zářivky?', once: true, reply: 'Žádost o výměnu jsem podala v roce 2019. Formulář B-12. Čeká se na schválení formuláře B-11.' },
            { text: 'Kde je tu kuřárna?', if: (g) => g.perk('kurak'), once: true, reply: 'Za budovou. Zadními dveřmi z recepce. A nechoďte tam každou hodinu, já to vidím.' },
            { text: 'Ten šéf se úplně zbláznil…', once: true, reply: '*skoro se usměje* To si nezapíšu.' },
          ],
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
          text: (g) => `Á, ${g.name}. Nový junior marketér. Výborně – noví lidi mají svěží pohled. Potřebuju na stole čtvrtletní report. Do pěti. Žádné výmluvy, žádné „počítač nefunguje“.`,
          choices: [
            { text: 'Rozumím, šéfe.', next: 'accept' },
            { text: 'Můj počítač ale nefunguje…', reply: (g) => `Co jsem právě říkal? Synergie, ${g.name}!` },
            { text: 'Je to můj první den…', once: true, reply: 'Tak to máte jedinečnou příležitost udělat první dojem. Do pěti.' },
            { text: 'Jsem tu už od sedmi.', if: (g) => g.perk('ranni') && g.hour < 10, once: true, do: (g) => g.add('karma'), reply: 'Od sedmi? To se mi líbí. Já jsem tu od devíti, ale moje vize je tu od šesti.' },
            { text: 'Nejlíp pracuju večer.', if: (g) => g.perk('sova'), once: true, do: (g) => g.mod('stress', 5), reply: 'Večer? Výborně. Pak můžete zůstat přesčas. Neplaceně, samozřejmě – to je investice do kariéry.' },
          ],
        },
        accept: {
          text: 'Výborně. A pamatujte – v reportu musí všechno růst. I to, co klesá.',
          do: (g) => { g.set('q_report', 1); g.mod('stress', 10); g.toast('Nový úkol: Čtvrtletní report do 17:00'); },
        },
        waiting: {
          text: (g) => (g.hour >= 15 ? 'Tik tak. Tik tak.' : 'Report? Ne? Tak co tady děláte?'),
          do: (g) => { if (g.hour >= 15) g.mod('stress', 5); },
          choices: [
            { text: 'Co přesně má v reportu být?', reply: 'Čísla. Grafy. Hlavně ať to vypadá, že rosteme.' },
            { text: 'Kdy máte vlastně volno vy?', once: true, reply: 'Já? Já mám golf. To je taky práce. Networking.' },
          ],
        },
        deliver: {
          text: 'To je report? Ukažte…',
          choices: [{ text: 'Předat report', next: 'delivered', do: (g) => { g.take('report'); g.set('q_report', 2); g.add('karma', g.f('insider') ? 3 : 2); g.mod('stress', -25); } }],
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

    ajtak: {
      start: 'root',
      nodes: {
        root: {
          text: (g) => (g.npcRoom('ajtak') === 'kitchen' ? 'Nevidíš, že obědvám? Moje mikrovlnka, můj čas.' : g.f('pc_fixed') ? 'Zase ty? Co zas nefunguje?' : 'Hm? *sundá si jedno sluchátko*'),
          choices: [
            { text: 'Můj počítač má modrou obrazovku.', if: (g) => !g.f('pc_fixed') && !g.f('ajtak_asked'), next: 'coffee_req' },
            { text: 'Nesu ti kafe.', if: (g) => g.has('coffee') && !g.f('pc_fixed'), next: 'fix' },
            { text: 'Taky jsi byl vzhůru do tří do rána?', if: (g) => g.perk('sova') && g.f('ajtak_asked') && !g.f('pc_fixed'), next: 'owl_fix' },
            { text: 'Kde vezmu kafe?', if: (g) => g.f('ajtak_asked') && !g.f('pc_fixed') && !g.has('coffee'), reply: 'Kávovar je v kuchyňce za open spacem. Hrnky jsou v myčce. Čisté. Teoreticky.' },
            { text: 'Tiskárna hlásí zásobník C.', if: (g) => g.f('print_sent') && !g.f('printer_fixed'), reply: 'Tiskárny? To není IT, to je okultismus. Za tím jdi za panem Novákem, údržbářem.' },
            { text: 'Ten šéf se úplně zbláznil…', once: true, reply: 'Je to magor.' },
            { text: 'Nečum.', once: true, reply: 'Nečumim, kámo.' },
          ],
        },
        coffee_req: {
          text: 'Bez kafe nefunguju. Ani já, ani tvůj počítač. Přines mi kafe a podívám se na to.',
          do: (g) => g.set('ajtak_asked'),
        },
        fix: {
          text: 'Konečně… *srk* Tak. Zkoušel jsi to vypnout a zapnout? …*ťuk ťuk ťuk* Hotovo. Nainstaloval jsem ti aktualizace. Všech 147.',
          do: (g) => { g.take('coffee'); g.set('pc_fixed'); g.advance(15); g.toast('Počítač opraven 💻'); },
        },
        owl_fix: {
          text: ['*poprvé se na tebe pořádně podívá* Do čtyř. Deploy v pátek večer.', 'Ty jo. Jeden z nás. Dobře, spravím ti to i bez kafe. Sovy drží spolu. …*ťuk ťuk* Hotovo.'],
          do: (g) => { g.set('pc_fixed'); g.add('karma'); g.advance(15); g.toast('Počítač opraven – sovy drží spolu 🦉'); },
        },
      },
    },

    kreativka: {
      start: 'root',
      nodes: {
        root: {
          text: (g) => (g.npcRoom('kreativka') === 'kitchen' ? 'Mňam, quinoa s avokádem. Chceš ochutnat? Ne? Tvoje škoda.' : 'Ahoj. Co potřebuješ?'),
          choices: [
            { text: 'Na čem pracuješ?', once: true, reply: 'Na novém logu pro klienta. Je to kruh. Klient chce, aby byl víc kulatý.' },
            { text: 'Nevíš, kde mám hrnek?', if: (g) => g.f('ajtak_asked') && !g.f('mug_found'), reply: 'Nový hrnek? V myčce v kuchyňce jich je spousta. Vezmi ten „Nejlepší zaměstnanec“, ten nikdo nechce.' },
            { text: 'Tiskárna nefunguje.', if: (g) => g.f('print_sent') && !g.f('printer_fixed'), reply: 'Na tu sahá jen pan Novák, údržbář. Poznáš ho podle cinkání klíčů. A podle kouře, chodí kouřit za budovu.' },
            { text: 'Jaké jsou korporátní barvy?', if: (g) => g.f('q_report') === 1 && !g.f('report_written'), once: true, reply: 'Oficiálně? „Dynamická modř a progresivní oranž“. Neoficiálně modrá a oranžová. Vrána nic jiného nepozná.', do: (g) => g.set('insider') },
            { text: 'Taky nekouříš?', if: (g) => g.perk('nekurak'), once: true, reply: 'Ne, já jen vapuju mango. To se nepočítá. To je aromaterapie.' },
            { text: 'Zalil jsem fíkus.', if: (g) => g.f('watered') && !g.f('bara_plant'), do: (g) => { g.set('bara_plant'); g.add('karma'); }, reply: 'Fakt? Ty jsi poklad! Fíkus Bohouš ti děkuje. Já taky.' },
            { text: 'Ten šéf se úplně zbláznil…', once: true, reply: 'Je to magor.' },
            { text: 'Nečum.', once: true, reply: 'Nečumim, kámo.' },
          ],
        },
      },
    },

    udrzbar: {
      start: 'root',
      nodes: {
        root: {
          text: (g) => (g.npcRoom('udrzbar') === 'kurarna' ? '*potáhne* Co je? Mám pauzu.' : 'Co je? Spěchám. Někdo zase spláchnul do záchodu hrnek.'),
          choices: [
            { text: 'Tiskárna hlásí zaseknutý papír v zásobníku C.', if: (g) => g.f('print_sent') && !g.f('printer_fixed'), next: 'printer' },
            { text: 'Zapálíme si? (10 min)', if: (g) => g.perk('kurak') && g.npcRoom('udrzbar') === 'kurarna' && !g.f('smoked_novak'), next: 'smoke' },
            { text: 'Vy tady kouříte?', if: (g) => !g.perk('kurak') && g.npcRoom('udrzbar') === 'kurarna', once: true, reply: 'Ne, já tu větrám. A ty tu co děláš, když nekouříš? Jdi pracovat.' },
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
            '*podá ti zapalovač* No vida, kolega. Konečně někdo normální z marketingu.',
            'Víš, co ti řeknu? Vrána reporty nečte. Kouká jen, jestli grafy rostou a jestli jsou v korporátních barvách. Modrá a oranžová. Nic víc.',
          ],
          do: (g) => { g.set('smoked_novak'); g.set('insider'); g.set('last_smoke', g.hour); g.advance(10); g.mod('stress', -25); g.mod('energy', 5); g.toast('Insider info: Vrána miluje modrou a oranžovou 🤫'); },
        },
      },
    },

    dana: {
      start: (g) => (g.f('met_dana') ? 'root' : 'first'),
      nodes: {
        first: {
          text: (g) => [
            `Dobrý den, ${g.company}, jak vám mohu… Aha! Vy budete ten nový. ${g.name}, že?`,
            'Paní Zahořklá z personálního vás čeká. Teda nečeká, ale musíte za ní. Výtahem do prvního patra.',
          ],
          do: (g) => { g.set('met_dana'); g.toast('Nový úkol: vstupní dotazník na personálním'); },
          choices: [
            { text: 'Je tu někde kafe?', once: true, reply: 'Kuchyňka je ve druhém patře, za marketingem. Kávovar tam je. Hrnky… teoreticky.' },
            { text: 'Jak se tu pracuje?', once: true, reply: 'Dobře. Teda, já jsem tu teprve dvanáct let. Ještě se rozkoukávám.' },
          ],
        },
        root: {
          text: (g) => (g.perk('ranni') && g.hour < 10 ? 'Dobré ráno! Vy jste taky ranní? Konečně někdo, kdo nechodí v 9:58.' : `Dobrý den, ${g.company}, jak vám mohu… jo, to jsi ty. Ahoj.`),
          choices: [
            { text: 'Kde je personální?', if: (g) => !g.f('onboarded'), reply: 'První patro. Výtah. Paní Zahořklá. Hodně štěstí.' },
            { text: 'Kde najdu ředitele?', reply: (g) => (g.f('q_report') ? 'Je u sebe. Má „strategický meeting“. Hraje minigolf na koberci.' : 'Druhé patro, na konci chodby. Klepat nemusíte, stejně neodpoví.') },
            { text: 'Kde je tu kuřárna?', if: (g) => g.perk('kurak'), once: true, reply: 'Zadními dveřmi za recepcí. Za budovou, vedle kontejneru na strategie.' },
            { text: 'Kdy je oběd?', once: true, reply: 'Ve dvanáct. Ajťák chodí v 11:59, aby měl nejlepší místo u mikrovlnky.' },
            { text: 'Funguje výtah?', once: true, reply: 'Funguje. Jen občas zastaví mezi patry, aby sis promyslel svá životní rozhodnutí.' },
            { text: 'Nečum.', once: true, reply: 'Já nečumím. Já monitoruju vstupní prostory.' },
          ],
        },
      },
    },

    // ---------- dialogy s předměty ----------
    elevator: {
      who: 'narrator',
      start: 'root',
      nodes: {
        root: {
          text: 'Výtah. Z reproduktoru hraje panflétna verze „Eye of the Tiger“.',
          choices: [
            { text: 'Přízemí – Recepce', if: (g) => g.room !== 'recepce', do: (g) => g.goto('recepce') },
            { text: '1. patro – Personální oddělení', if: (g) => g.room !== 'hr', do: (g) => g.goto('hr') },
            { text: '2. patro – Marketing a vedení', if: (g) => g.room !== 'corridor', do: (g) => g.goto('corridor') },
            { text: 'Zmáčknout všechna tlačítka', once: true, reply: 'Výtah se urazí a pět vteřin nic nedělá. Pak to přejde. Jako šéfovi.' },
          ],
        },
      },
    },

    exit: {
      who: 'narrator',
      start: 'root',
      nodes: {
        root: {
          text: 'Hlavní vchod. Venku je svět, kde nikdo neříká „pojďme si to sesynchronizovat“.',
          choices: [
            { text: 'Jít domů (ukončit den)', if: (g) => g.hour >= 16 || g.f('q_report') === 2, next: 'leave' },
            { text: 'Jít domů hned teď', if: (g) => g.hour < 16 && g.f('q_report') !== 2, reply: 'Ne. Šéf by tě viděl na kameře. Má kameru i ve vchodu. Hlavně ve vchodu.' },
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
          text: 'Modrá obrazovka smrti. Zase. Pod smutným smajlíkem stojí: „Váš počítač narazil na problém a potřebuje kafe.“',
          do: (g) => g.set('pc_broken_seen'),
          choices: [{ text: 'Zkusit ho restartovat (10 min)', do: (g) => { g.advance(10); g.mod('stress', 5); }, reply: 'Restart trvá deset minut a skončí stejnou modrou obrazovkou. Asi to chce Ajťáka.' }],
        },
        menu: {
          text: (g) => (g.f('report_written') ? 'Report je hotový. Na ploše bliká ikona tiskárny.' : 'Počítač běží. Ve schránce máš 248 nepřečtených e-mailů. První den.'),
          choices: [
            { text: (g) => (g.f('old_report') ? 'Napsat report podle loňského (20 min)' : 'Napsat čtvrtletní report (1 h)'), if: (g) => g.f('q_report') === 1 && !g.f('report_written'), next: 'write' },
            { text: 'Napsat report… o čem vlastně?', if: (g) => !g.f('q_report'), reply: 'Nejdřív bys měl zjistit, co po tobě šéf chce. Sedí na konci chodby.' },
            { text: 'Poslat report na tiskárnu', if: (g) => g.f('report_written') && !g.f('print_sent'), do: (g) => g.set('print_sent'), reply: 'Odesláno. Z tiskárny se ozval zvuk, který nevěstí nic dobrého.' },
            { text: 'Přečíst e-maily (15 min)', do: (g) => { g.advance(15); g.mod('stress', 3); }, reply: '„RE: RE: FW: Kdo si vzal můj jogurt“, „Povinné školení o efektivitě (4 h)“, „Teambuilding: paintball s vedením“.' },
            { text: 'Zahrát si solitaire (30 min)', do: (g) => { g.advance(30); g.mod('stress', -10); }, reply: 'Vyhrál jsi. Nikdo to neviděl. Jako všechny tvé úspěchy.' },
          ],
        },
        write: {
          text: (g) => [
            g.f('old_report')
              ? 'Otevřeš loňský report z archivu HR, změníš rok a tři čísla. Hotovo za dvacet minut. Ludmila by byla hrdá. Nebo by tě nahlásila.'
              : 'Zkopíruješ loňský report, změníš čísla, přidáš slova „synergie“, „agilní“ a „škálovatelný“. Hotovo.',
            g.f('insider') ? 'Grafy přebarvíš na modrou a oranžovou. Korporátně dokonalé.' : '',
          ],
          do: (g) => { g.advance(g.f('old_report') ? 20 : 60); g.mod('energy', -10); g.set('report_written'); g.toast('Report napsán. Teď ho vytisknout.'); },
          next: 'menu',
        },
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
    if (!g.f('met_dana')) out.push('Ohlas se na recepci.');
    else if (!g.f('onboarded')) out.push('Vyplň vstupní dotazník u paní Zahořklé (výtahem do 1. patra).');
    else if (!q) out.push('Ohlas se u ředitele (2. patro, konec chodby).');
    else if (q === 1) {
      if (!g.f('report_written')) {
        if (!g.f('pc_fixed')) {
          if (!g.f('pc_broken_seen') && !g.f('ajtak_asked')) out.push('Napiš report na svém počítači (Marketing, 2. patro).');
          else if (!g.f('ajtak_asked')) out.push('Počítač je rozbitý. Zeptej se Ajťáka.');
          else if (g.has('coffee')) out.push('Dones kafe Ajťákovi.');
          else if (g.has('mug')) out.push('Uvař kafe v kuchyňce.');
          else out.push('Sežeň hrnek na kafe.');
        } else out.push('Napiš report na svém počítači.');
      } else if (!g.f('print_sent')) out.push('Pošli report na tiskárnu (z počítače).');
      else if (!g.f('printer_fixed')) out.push('Tiskárna se zasekla. Najdi údržbáře.');
      else if (!g.has('report')) out.push('Vyzvedni report z tiskárny.');
      else out.push('Odnes report řediteli.');
    } else out.push('Hotovo! Hlavním vchodem můžeš jít domů.');
    if (!g.f('watered')) out.push('Bonus: fíkus v open spacu vypadá žíznivě.');
    if (g.perk('kurak') && !g.f('insider') && q === 1) out.push('Bonus: za budovou se prý dozvíš drby.');
    if (q === 1 && !g.f('old_report') && !g.f('report_written')) out.push('Tip: starý počítač na personálním má archiv.');
    return out;
  },

  // ---------------------------------------------------------------
  //  UDÁLOSTI
  // ---------------------------------------------------------------
  onStart(g) {
    g.toast(`Pondělí, 8:00. První den ve firmě ${g.company}.`);
    setTimeout(() => g.say('První den v nové práci. Měl bych se ohlásit na recepci.'), 900);
  },
  onNewDay(g) {
    // Sem můžeš přidat obsah dalších dnů (nové úkoly, flagy, ...)
    g.setStat('energy', g.perk('ranni') ? 85 : g.perk('sova') ? 65 : 75);
    g.setStat('stress', 20);
    g.set('last_smoke', 8);
    g.toast(`${g.dayName}, den ${g.day}. Nový den, stejné problémy.`);
  },
  onDayEnd(g) {
    const q = g.f('q_report');
    const karma = g.f('karma') || 0;
    let text;
    if (q === 2) text = 'Report odevzdán. Ředitel je spokojený (respektive méně nespokojený než obvykle).';
    else if (q === 1) text = 'Report jsi nestihl. Zítra tě čeká „zpětná vazba“ na kožené pohovce.';
    else if (g.f('onboarded')) text = 'Za šéfem jsi ani nezašel. Odvážné. Velmi odvážné.';
    else text = 'Nevyplnil jsi ani vstupní dotazník. Oficiálně jsi tu dnes vůbec nebyl.';
    const perks = Object.entries(GAME_DATA.perks).filter(([id]) => g.perk(id)).map(([, p]) => `${p.icon} ${p.name}`).join(', ') || '—';
    return {
      title: `Konec dne ${g.day}`,
      text,
      stats: [`Karma: ${karma}`, q === 2 ? 'Report: ✔ odevzdán' : 'Report: ✘ chybí', `Perky: ${perks}`, `Energie: ${Math.round(g.stat('energy'))} · Stres: ${Math.round(g.stat('stress'))}`],
    };
  },
};
