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
//    g.say('text', 'npcId'?) – bublina nad hráčem (nebo nad NPC)
//    g.toast('text')        – oznámení v rohu
//    g.advance(minuty)      – posune herní čas
//    g.hour, g.day, g.dayName, g.room
//    g.npcRoom('id')        – ve které místnosti je NPC
//    g.endDay()             – ukončí den
//
//  Souřadnice: místnost je vysoká 720 px, zeď končí na floorTop (300).
//  Objekty mají (x, y) = střed spodní hrany – "kde stojí na zemi".
// =====================================================================

const GAME_DATA = {
  title: 'CORPORA',
  subtitle: 'Kancelářská adventura o přežití jednoho pracovního dne',
  start: { room: 'office', x: 400, y: 560 },
  dayStart: 8, // 8:00
  dayEnd: 17,  // 17:00

  player: {
    name: 'José Ernando',
    look: { skin: '#e8b98f', hair: '#2b1d14', hairStyle: 'short', shirt: '#ffffff', jacket: '#2f3e5c', pants: '#2a2f3a', tie: '#b8323a', shoes: '#1a1a1a' },
    speed: 230,
  },

  // ---------------------------------------------------------------
  //  PŘEDMĚTY v inventáři
  // ---------------------------------------------------------------
  items: {
    mug: { name: 'Prázdný hrnek', icon: '🍵', desc: 'Nápis „Nejlepší zaměstnanec“. Ironie.' },
    coffee: { name: 'Hrnek kafe', icon: '☕', desc: 'Horké, černé, firemní. Chutná jako porada.' },
    water: { name: 'Kelímek vody', icon: '🥛', desc: 'Voda z barelu. Údajně z pramene.' },
    report: { name: 'Čtvrtletní report', icon: '📄', desc: '27 stran grafů, které rostou. Hlavně ty grafy.' },
  },

  // ---------------------------------------------------------------
  //  MÍSTNOSTI
  //  Dveře = objekt typu 'door' / 'elevator' s vlastností `to`.
  // ---------------------------------------------------------------
  rooms: {
    office: {
      name: 'Open space',
      width: 2560,
      wall: { color: '#dfe3e8', trim: '#c7ced6' },
      floor: { type: 'carpet', color: '#5d6d7e', color2: '#566575' },
      objects: [
        // --- na zdi ---
        { type: 'window', x: 260, y: 235 },
        { type: 'poster', x: 520, y: 225, lines: ['SYNERGIE', 'Společně dosáhneme', 'více za méně'], color: '#1f3a5f', icon: 'mountain' },
        { type: 'window', x: 800, y: 235, blinds: true },
        { type: 'clock', x: 1010, y: 150, name: 'Hodiny', look: (g) => `Hodiny ukazují ${g.timeStr}. Ručičky se hýbou podezřele pomalu.` },
        { id: 'door_corridor', type: 'door', x: 1150, y: 300, name: 'Chodba / Recepce', sign: 'RECEPCE', to: 'corridor', verb: 'Jít' },
        { type: 'calendar', x: 1290, y: 250, name: 'Kalendář', look: (g) => `${g.dayName}. Do pátku zbývá ${Math.max(0, 5 - ((g.day - 1) % 7))} dní. Věčnost.` },
        { type: 'whiteboard', x: 1480, y: 255, name: 'Tabule', lines: ['SPRINT 47', '- refaktor refaktoru', '- meeting o meetinzích', 'DEADLINE: VČERA'], look: 'Na tabuli někdo dopsal: „Pomoc“. Pak to někdo jiný přeškrtl.' },
        { type: 'window', x: 1820, y: 235 },
        { type: 'poster', x: 2010, y: 225, lines: ['TEAMWORK', 'makes the', 'dream work'], color: '#8e2b2b' },
        { id: 'door_kitchen', type: 'door', x: 2380, y: 300, name: 'Kuchyňka', sign: 'KUCHYŇKA', to: 'kitchen', verb: 'Jít', color: '#6f8fa8', glass: true },

        // --- nábytek ---
        { type: 'cooler', x: 120, y: 350, name: 'Barel s vodou', onUse: (g) => {
          if (g.has('water')) return g.say('Jeden kelímek stačí. Je tu i ekologická politika. Někde.');
          g.give('water'); g.say('Bublá to. Kelímek vody, prosím.');
        } },
        { id: 'plant1', type: 'plant', x: 70, y: 670, big: true, name: 'Firemní fíkus', wilted: (g) => !g.f('watered'), onUse: (g) => {
          if (g.f('watered')) return g.say('Fíkus Bohouš vypadá spokojeně. Aspoň někdo.');
          if (g.has('water')) { g.take('water'); g.set('watered'); g.add('karma'); g.toast('Fíkus zalit. +1 karma 🌱'); return g.say('Tak, Bohouši. Pij.'); }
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
            if (g.f('print_sent') && !g.f('printer_fixed')) return g.say('Bliká: „ZASEKNUTÝ PAPÍR V ZÁSOBNÍKU C“. Tahle tiskárna má jen zásobníky A a B.');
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
        { type: 'sofa', x: 2250, y: 650, name: 'Gauč', look: 'Relax zóna. Kdo si sem sedne, toho šéf viděl.' },
      ],
    },

    kitchen: {
      name: 'Kuchyňka',
      width: 1280,
      wall: { color: '#f2ead8', trim: '#d9cdb3', tiles: true },
      floor: { type: 'tiles', color: '#d8d3c8', color2: '#c9c3b6' },
      objects: [
        { id: 'door_k_office', type: 'door', x: 130, y: 300, name: 'Open space', sign: 'OPEN SPACE', to: 'office', verb: 'Jít', color: '#6f8fa8', glass: true },
        { type: 'poster', x: 270, y: 215, w: 112, lines: ['UMYJ SI', 'svůj hrnek.', 'Karma vidí.'], color: '#27ae60', accent: '#fff' },
        { type: 'window', x: 1140, y: 235 },
        { id: 'dishwasher', type: 'dishwasher', x: 300, y: 360, name: 'Myčka', open: (g) => g.f('mug_found'), onUse: (g) => {
          if (!g.f('mug_found')) { g.set('mug_found'); g.give('mug'); g.toast('Získáno: Prázdný hrnek 🍵'); return g.say('Můj hrnek! Je… skoro čistý.'); }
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

    corridor: {
      name: 'Chodba / Recepce',
      width: 1600,
      wall: { color: '#e4e0ea', trim: '#c4bccf' },
      floor: { type: 'wood', color: '#a47b55', color2: '#93694a' },
      objects: [
        { id: 'door_c_office', type: 'door', x: 200, y: 300, name: 'Open space', sign: 'OPEN SPACE', to: 'office', verb: 'Jít', color: '#6f8fa8', glass: true },
        { type: 'poster', x: 430, y: 225, lines: ['VIZE 2030', 'Být lídrem', 'v něčem'], color: '#4a235a' },
        { id: 'elevator', type: 'elevator', x: 720, y: 300, name: 'Výtah', verb: 'Použít', dialog: 'elevator' },
        { type: 'frame', x: 1010, y: 215, name: 'Obraz', look: '„Zaměstnanec měsíce“ – už 37 měsíců po sobě ředitel Vrána.' },
        { type: 'clock', x: 1180, y: 150 },
        { id: 'door_boss', type: 'door', x: 1380, y: 300, name: 'Kancelář ředitele', sign: 'ŘEDITEL', to: 'boss', verb: 'Jít', color: '#5b3a24' },
        { type: 'plant', x: 560, y: 365, name: 'Kytka', look: 'Kytka s cedulkou „Zalévá jen Dana“.' },
        { type: 'reception', x: 1010, y: 485, name: 'Recepce', look: 'Recepce. Zvoneček je přilepený, aby nikdo nezvonil.' },
        { type: 'bench', x: 420, y: 620, name: 'Lavička', look: 'Lavička pro návštěvy. Naposledy tu někdo seděl v roce 2019.' },
        { type: 'plant', x: 1550, y: 660, big: true },
      ],
    },

    boss: {
      name: 'Kancelář ředitele',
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
  //  schedule: [{ at: hodina, room, x, y }] – v danou hodinu NPC odejde
  //  na nové místo (i do jiné místnosti, pokud tam vedou dveře).
  //  talkFrom: { dx, dy } – kam se hráč postaví, když s NPC mluví.
  // ---------------------------------------------------------------
  npcs: {
    ajtak: {
      name: 'Ajťák Ondra', dialog: 'ajtak',
      look: { skin: '#f0c8a0', hair: '#5a3b22', hairStyle: 'curly', beard: '#5a3b22', shirt: '#2d2d2d', pants: '#3b4a6b', glasses: true, headphones: '#d63031', shoes: '#eeeeee' },
      schedule: [
        { at: 8, room: 'office', x: 1720, y: 490 },
        { at: 11.98, room: 'kitchen', x: 520, y: 560 },
        { at: 12.75, room: 'office', x: 1720, y: 490 },
      ],
    },
    kreativka: {
      name: 'Kreativka Bára', dialog: 'kreativka',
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
      name: 'Údržbář Novák', dialog: 'udrzbar',
      look: { skin: '#d9a07a', hair: '#8a8a8a', hairStyle: 'bald', mustache: '#6b6b6b', shirt: '#c9c9c9', overalls: '#2f5d8a', pants: '#2f5d8a', cap: '#2f5d8a', shoes: '#3b2a1f' },
      speed: 120,
      schedule: [
        { at: 8, room: 'corridor', x: 860, y: 400 },
        { at: 10, room: 'kitchen', x: 420, y: 470 },
        { at: 11.5, room: 'office', x: 1220, y: 470 },
        { at: 13, room: 'corridor', x: 540, y: 560 },
        { at: 15, room: 'kitchen', x: 420, y: 470 },
      ],
    },
    dana: {
      name: 'Recepční Dana', dialog: 'dana',
      look: { skin: '#f5d0b5', hair: '#e0c068', hairStyle: 'long', shirt: '#7b4ea3', pants: '#2e2e3a', lanyard: '#e67e22', shoes: '#222' },
      room: 'corridor', x: 1010, y: 418, facing: -1, talkFrom: { dx: 0, dy: 112 }, // mluví se s ní před pultem
    },
    boss: {
      name: 'Ředitel Vrána', dialog: 'boss',
      look: { skin: '#eab896', hair: '#9a9a9a', hairStyle: 'receding', shirt: '#ffffff', jacket: '#1d1d22', pants: '#1d1d22', tie: '#d4af37', belly: true, shoes: '#000' },
      room: 'boss', x: 640, y: 428, talkFrom: { dx: 0, dy: 112 },
    },
  },

  // ---------------------------------------------------------------
  //  DIALOGY
  //  start: id uzlu (nebo funkce vracející id)
  //  who:   výchozí mluvčí ('npc' | 'player' | 'narrator')
  //  uzel:  { text, who?, do?(g), next?, choices: [...] }
  //  volba: { text, if?(g), once?, do?(g), reply?, next?, end? }
  //   - `reply` = odpověď a návrat k volbám aktuálního uzlu
  //   - `next`  = přechod na jiný uzel
  //  Volba „Ukončit rozhovor“ se přidává automaticky.
  // ---------------------------------------------------------------
  dialogs: {
    boss: {
      start: (g) => (!g.f('q_report') ? 'intro' : g.f('q_report') === 2 ? 'done' : g.has('report') ? 'deliver' : 'waiting'),
      nodes: {
        intro: {
          text: 'Á, pan Ernando. Konečně. Potřebuju na stole čtvrtletní report. Do pěti. Žádné výmluvy, žádné „počítač nefunguje“.',
          choices: [
            { text: 'Rozumím, šéfe.', next: 'accept' },
            { text: 'Můj počítač ale nefunguje…', reply: 'Co jsem právě říkal? Synergie, Ernando!' },
          ],
        },
        accept: {
          text: 'Výborně. A pamatujte – v reportu musí všechno růst. I to, co klesá.',
          do: (g) => { g.set('q_report', 1); g.toast('Nový úkol: Čtvrtletní report do 17:00'); },
        },
        waiting: {
          text: (g) => (g.hour >= 15 ? 'Tik tak, pane Ernando. Tik tak.' : 'Report? Ne? Tak co tady děláte?'),
          choices: [
            { text: 'Co přesně má v reportu být?', reply: 'Čísla. Grafy. Hlavně ať to vypadá, že rosteme.' },
            { text: 'Kdy máte vlastně volno vy?', once: true, reply: 'Já? Já mám golf. To je taky práce. Networking.' },
          ],
        },
        deliver: {
          text: 'To je report? Ukažte…',
          choices: [{ text: 'Předat report', next: 'delivered', do: (g) => { g.take('report'); g.set('q_report', 2); g.add('karma', 2); } }],
        },
        delivered: {
          text: 'Hm. Grafy rostou. Barvy jsou korporátní. Výborně, Ernando! Možná z vás jednou bude středně vyšší management.',
          do: (g) => g.toast('Úkol splněn! +2 karma ⭐'),
        },
        done: {
          text: 'Report jsem přeposlal do centrály. Pod svým jménem, samozřejmě.',
          choices: [{ text: 'Pod SVÝM jménem?', once: true, reply: 'Týmová práce, Ernando. Týmová práce.' }],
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
            { text: 'Kde vezmu kafe?', if: (g) => g.f('ajtak_asked') && !g.f('pc_fixed') && !g.has('coffee'), reply: 'Kávovar je v kuchyňce. Hrnky jsou v myčce. Čisté. Teoreticky.' },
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
      },
    },

    kreativka: {
      start: 'root',
      nodes: {
        root: {
          text: (g) => (g.npcRoom('kreativka') === 'kitchen' ? 'Mňam, quinoa s avokádem. Chceš ochutnat? Ne? Tvoje škoda.' : 'Ahoj. Co potřebuješ?'),
          choices: [
            { text: 'Na čem pracuješ?', once: true, reply: 'Na novém logu pro klienta. Je to kruh. Klient chce, aby byl víc kulatý.' },
            { text: 'Nevíš, kde mám hrnek?', if: (g) => g.f('ajtak_asked') && !g.f('mug_found'), reply: 'Ten s nápisem „Nejlepší zaměstnanec“? Ten skončil v myčce v kuchyňce. Před týdnem.' },
            { text: 'Tiskárna nefunguje.', if: (g) => g.f('print_sent') && !g.f('printer_fixed'), reply: 'Na tu sahá jen pan Novák, údržbář. Poznáš ho podle cinkání klíčů.' },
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
          text: 'Co je? Spěchám. Někdo zase spláchnul do záchodu hrnek.',
          choices: [
            { text: 'Tiskárna hlásí zaseknutý papír v zásobníku C.', if: (g) => g.f('print_sent') && !g.f('printer_fixed'), next: 'printer' },
            { text: 'Proč máte u sebe tolik klíčů?', once: true, reply: 'Protože tady nikdo nic nezamyká. Tak to zamykám já.' },
            { text: 'Jak dlouho tu pracujete?', once: true, reply: 'Od doby, kdy to tu byla státní tiskárna. Tiskárny mě nenáviděj odjakživa. Já je taky.' },
          ],
        },
        printer: {
          text: 'Zásobník C? Ten neexistuje. Klasika. Musí se do ní kopnout z levé strany, na úrovni loga… *odchází, ozve se rána* …Hotovo. Tiskne.',
          do: (g) => { g.set('printer_fixed'); g.advance(15); g.toast('Tiskárna opravena 🖨️'); },
        },
      },
    },

    dana: {
      start: 'root',
      nodes: {
        root: {
          text: 'Dobrý den, Corpora a.s., jak vám mohu… jo, to jsi ty. Ahoj.',
          choices: [
            { text: 'Je šéf u sebe?', reply: (g) => (g.f('q_report') ? 'Je. Má „strategický meeting“. Hraje minigolf na koberci.' : 'Je a ptal se po tobě. Tvářil se… manažersky.') },
            { text: 'Kdy je oběd?', once: true, reply: 'Ve dvanáct. Ajťák chodí v 11:59, aby měl nejlepší místo u mikrovlnky.' },
            { text: 'Funguje výtah?', once: true, reply: 'Funguje. Ale jezdí jen dolů. Nahoru se chodí po schodech, prý kvůli wellbeingu.' },
            { text: 'Nečum.', once: true, reply: 'Já nečumím. Já monitoruju vstupní prostory.' },
          ],
        },
      },
    },

    // ---------- dialogy s předměty ----------
    pc: {
      who: 'narrator',
      start: (g) => (g.f('pc_fixed') ? 'menu' : 'broken'),
      nodes: {
        broken: {
          text: 'Modrá obrazovka smrti. Zase. Pod smutným smajlíkem stojí: „Váš počítač narazil na problém a potřebuje kafe.“',
          do: (g) => g.set('pc_broken_seen'),
          choices: [{ text: 'Zkusit ho restartovat (10 min)', do: (g) => g.advance(10), reply: 'Restart trvá deset minut a skončí stejnou modrou obrazovkou. Asi to chce Ajťáka.' }],
        },
        menu: {
          text: (g) => (g.f('report_written') ? 'Report je hotový. Na ploše bliká ikona tiskárny.' : 'Počítač běží. Ve schránce máš 248 nepřečtených e-mailů.'),
          choices: [
            { text: 'Napsat čtvrtletní report (1 h)', if: (g) => g.f('q_report') === 1 && !g.f('report_written'), next: 'write' },
            { text: 'Napsat report… o čem vlastně?', if: (g) => !g.f('q_report'), reply: 'Nejdřív bys měl zjistit, co po tobě šéf chce. Sedí v kanceláři za recepcí.' },
            { text: 'Poslat report na tiskárnu', if: (g) => g.f('report_written') && !g.f('print_sent'), do: (g) => g.set('print_sent'), reply: 'Odesláno. Z tiskárny se ozval zvuk, který nevěstí nic dobrého.' },
            { text: 'Přečíst e-maily (15 min)', do: (g) => g.advance(15), reply: '„RE: RE: FW: Kdo si vzal můj jogurt“, „Povinné školení o efektivitě (4 h)“, „Teambuilding: paintball s vedením“.' },
            { text: 'Zahrát si solitaire (30 min)', do: (g) => g.advance(30), reply: 'Vyhrál jsi. Nikdo to neviděl. Jako všechny tvé úspěchy.' },
          ],
        },
        write: {
          text: 'Zkopíruješ loňský report, změníš čísla, přidáš slova „synergie“, „agilní“ a „škálovatelný“. Hotovo.',
          do: (g) => { g.advance(60); g.set('report_written'); g.toast('Report napsán. Teď ho vytisknout.'); },
          next: 'menu',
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
            { text: 'Espresso (5 min)', if: (g) => g.has('mug'), do: (g) => { g.take('mug'); g.give('coffee'); g.advance(5); g.toast('Získáno: Hrnek kafe ☕'); }, reply: 'Kávovar chroptí, syčí a nakonec vydá hrnek horkého kafe.' },
            { text: 'Cappuccino', if: (g) => g.has('mug'), reply: 'Mléko došlo. Kávovar nabízí „cappuccino bez mléka“. To je espresso.' },
            { text: 'Kafe bez hrnku', if: (g) => !g.has('mug') && !g.has('coffee'), reply: 'Kávovar chvíli přemýšlí a pak vylije kafe přímo do odkapávače. Gratuluju. Chce to hrnek.' },
            { text: 'Kopnout do kávovaru', once: true, reply: 'Kávovar ti oplatí pohled. Neprohrává poprvé.' },
          ],
        },
      },
    },

    elevator: {
      who: 'narrator',
      start: 'root',
      nodes: {
        root: {
          text: 'Výtah. Jezdí jen dolů. A dole je domov.',
          choices: [
            { text: 'Jet domů (ukončit den)', if: (g) => g.hour >= 16 || g.f('q_report') === 2, next: 'leave' },
            { text: 'Jet domů hned teď', if: (g) => g.hour < 16 && g.f('q_report') !== 2, reply: 'Ne. Šéf by tě viděl na kameře. Má kameru i ve výtahu. Hlavně ve výtahu.' },
          ],
        },
        leave: { text: 'Dveře výtahu se zavírají. Konec směny.', do: (g) => g.endDay() },
      },
    },
  },

  // ---------------------------------------------------------------
  //  ÚKOLY – co se zobrazuje v HUD (vrací pole textů)
  // ---------------------------------------------------------------
  objectives(g) {
    const out = [];
    const q = g.f('q_report');
    if (!q) out.push('Zajdi za ředitelem (Recepce → Ředitel).');
    else if (q === 1) {
      if (!g.f('report_written')) {
        if (!g.f('pc_fixed')) {
          if (!g.f('pc_broken_seen') && !g.f('ajtak_asked')) out.push('Napiš report na svém počítači.');
          else if (!g.f('ajtak_asked')) out.push('Počítač je rozbitý. Zeptej se Ajťáka.');
          else if (g.has('coffee')) out.push('Dones kafe Ajťákovi.');
          else if (g.has('mug')) out.push('Uvař kafe v kuchyňce.');
          else out.push('Sežeň hrnek na kafe.');
        } else out.push('Napiš report na svém počítači.');
      } else if (!g.f('print_sent')) out.push('Pošli report na tiskárnu (z počítače).');
      else if (!g.f('printer_fixed')) out.push('Tiskárna se zasekla. Najdi údržbáře.');
      else if (!g.has('report')) out.push('Vyzvedni report z tiskárny.');
      else out.push('Odnes report řediteli.');
    } else out.push('Hotovo! Můžeš jet výtahem domů.');
    if (!g.f('watered')) out.push('Bonus: fíkus vypadá žíznivě.');
    return out;
  },

  // ---------------------------------------------------------------
  //  UDÁLOSTI
  // ---------------------------------------------------------------
  onStart(g) {
    g.toast('Pondělí, 8:00. Corpora a.s.');
    setTimeout(() => g.say('Další krásný den v korporátu. Měl bych zajít za šéfem.'), 900);
  },
  onNewDay(g) {
    // Sem můžeš přidat obsah dalších dnů (nové úkoly, flagy, ...)
    g.toast(`${g.dayName}, den ${g.day}. Nový den, stejné problémy.`);
  },
  onDayEnd(g) {
    const q = g.f('q_report');
    const karma = g.f('karma') || 0;
    let text;
    if (q === 2) text = 'Report odevzdán. Ředitel je spokojený (respektive méně nespokojený než obvykle).';
    else if (q === 1) text = 'Report jsi nestihl. Zítra tě čeká „zpětná vazba“ na kožené pohovce.';
    else text = 'Za šéfem jsi ani nezašel. Odvážné. Velmi odvážné.';
    return { title: `Konec dne ${g.day}`, text, stats: [`Karma: ${karma}`, q === 2 ? 'Report: ✔ odevzdán' : 'Report: ✘ chybí'] };
  },
};
