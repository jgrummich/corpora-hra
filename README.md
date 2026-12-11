# Corpora – webová verze

Kancelářská point & click adventura v čistém HTML5 + JavaScriptu. Nepotřebuje Godot, žádný build ani grafické assety: všechno (místnosti, nábytek, postavy) se kreslí kódem do `<canvas>`.

## Spuštění

Stačí otevřít `web/index.html` v prohlížeči (dvojklikem). Nepoužívají se ES moduly, takže hra funguje i z `file://`.

Pokud chceš lokální server (třeba kvůli testování na mobilu v síti):

```bash
npx http-server web -p 8080
```

## Ovládání

| Akce | Ovládání |
|---|---|
| Chůze | klik myší na podlahu / WASD / šipky |
| Interakce (mluvit, použít, jít) | klik na postavu, předmět nebo dveře / **E** u nejbližší věci |
| Volba v dialogu | klik / klávesy **1–9** |
| Přeskočit vypisování textu | mezerník / Enter / klik do textu |
| Použití předmětu | klik na předmět v inventáři (zvýrazní se), pak klik na věc nebo postavu; klik do prázdna nebo **Esc** výběr zruší |
| Pauza / konec dialogu | **Esc** |
| Vývojářská konzole | **F2** (perky, staty, flagy, teleport, posun času) |

### Na mobilu

Hra se hraje na šířku. Telefon na výšku ukáže výzvu k otočení a hra mezitím stojí.

| Akce | Dotyk |
|---|---|
| Chůze | klepnutí na podlahu |
| Interakce | klepnutí na postavu, předmět nebo dveře (prst se trefí i kousek vedle) |
| Akce s nejbližší věcí | žluté tlačítko vpravo dole (místo klávesy E) |
| Použití předmětu | klepnutí na předmět v inventáři (zvýrazní se), pak na věc nebo postavu |
| Všechny úkoly | klepnutí na úkol vlevo nahoře |
| Pauza, uložení, nastavení | ☰ vpravo nahoře |

V menu je tlačítko **Celá obrazovka** (Android a další prohlížeče, které to umí; zároveň zamkne orientaci na šířku). Na iPhonu stačí hru přidat na plochu (Sdílet → Přidat na plochu), pak se spouští přes celou obrazovku jako aplikace (`manifest.json`, `icon.svg`).

**Jak je to udělané:** herní plátno (1280×720) se zmenšuje celé, jako dřív. Ovládací prvky (HUD, dialog, menu, výtah, počítač) jsou ve zvláštní vrstvě `#ui`, která má vlastní měřítko a nikdy nejde pod `UI_MIN_SCALE` (0,85), takže písmo zůstává čitelné. Vrstva vynechává výřezy displeje (notch). Když je místa málo, dostane třídu `compact` (kompaktní rozložení: dialog přes půl obrazovky bez portrétu, sbalené úkoly, dvousloupcový výtah a nastavení), na nejmenších telefonech navíc `narrow`. Texty na plátně (bubliny, jmenovky) se zvětšují podle `G.textScale`.

## Struktura

```
web/
├── index.html      # HTML kostra: plátno + vrstva ovládání (HUD, dialog, menu), výzva k otočení
├── manifest.json   # spuštění z plochy telefonu přes celou obrazovku, na šířku
├── icon.svg        # ikona aplikace
├── style.css       # vzhled UI
└── js/
    ├── engine.js   # matematika, A* pathfinding na mřížce
    ├── draw.js     # procedurální grafika: katalog nábytku (PROPS) + kreslení postav
    ├── audio.js    # procedurální zvuk (Web Audio): ambience místností, lobby hudba, efekty
    ├── apps.js     # okna nad hrou: vztahy s NPC (otáčkoměry) a monitor počítače (login, plocha, Outlook)
    ├── data.js     # OBSAH HRY: místnosti, předměty, NPC, dialogy, úkoly
    └── game.js     # herní smyčka, postavy, přechody, dialogový systém, ukládání
```

## Jak přidávat obsah (`js/data.js`)

**Nová místnost**: přidej klíč do `rooms` s `name`, `width`, barvami `wall` / `floor` a polem `objects`. Dveře jsou objekt typu `door` s `to: 'idMistnosti'`. Hráč se v cílové místnosti objeví u dveří, které vedou zpět. Výtah přidáš helperem `lift('idMistnosti', x)`. Patra a jejich popisy na ovládacím panelu výtahu jsou v konstantě `FLOORS` na začátku `data.js` (nové patro = nový řádek v `FLOORS` a `lift(...)` v jeho místnosti). Volitelně můžeš nastavit `outdoor: true` (venkovní lokace s oblohou, cihlová zeď přes `wall.bricks`) nebo `flicker: true` (blikající zářivky) a `dim: 0.2` (šero, např. sklep). Dveře mohou mít `locked: (g) => 'důvod'`: dokud funkce vrací text, hráč ho řekne místo průchodu.

**Předmět**: `{ type: 'plant', x, y, name: 'Kytka', look: 'Text' }`
- `x, y` = střed spodní hrany, tedy místo, kde objekt stojí na podlaze
- `look` = jednoduchý popis (bublina nad hráčem)
- `onUse: (g) => { ... }` = vlastní logika
- `dialog: 'id'` = otevře dialog
- typy najdeš v `Draw.PROPS` v `draw.js` (desk, chair, plant, printer, coffee, fridge, door, window, poster, …)

**Postava**: přidej ji do `npcs` s `look` (barvy a styl: vlasy, brýle, kravata, sluchátka, čepice…), `role` (pozice ve firmě, zobrazuje se v dialogu), `dialog` a buď s pevnou pozicí `room/x/y`, nebo s rozvrhem `schedule: [{ at: 12, room: 'kitchen', x, y }]`. Rozvrh může být i funkce `(g) => [...]`, která se mění podle flagů (např. asistentka si jde pro objednané květiny). Podle rozvrhu NPC samo chodí, i mezi patry výtahem.

**Perk**: přidej ho do `perks` (`name`, `icon`, `desc`, volitelně `group`, protože perky se stejnou skupinou se vylučují). Hráč ho získá přes `g.addPerk('id')`, podmínky v dialozích píšeš jako `if: (g) => g.perk('id')`.

**Staty** (energie, stres): definice jsou v `stats`, pravidla plynutí času v `onTick(g, minuty)` a vliv na rychlost chůze v `playerSpeed(g)`.

**Dialog**: uzly s `text` (řetězec, funkce nebo pole řádků, které se vypíšou postupně), `choices` a `do`. Volba může mít `if` (podmínka), `once`, `reply` (odpověď a návrat k volbám) nebo `next` (přechod na jiný uzel). Volba „Ukončit rozhovor“ se přidává automaticky.

Ve všech funkcích máš k dispozici API `g`: flagy (`g.f`, `g.set`, `g.add`), inventář (`g.has`, `g.give`, `g.take`), perky (`g.perk`, `g.addPerk`), staty (`g.stat`, `g.mod`, `g.setStat`), čas (`g.hour`, `g.advance`), `g.goto`, `g.name` (jméno hráče), `g.company`, `g.say`, `g.toast` a `g.endDay`. Postavy se dají poslat jinam přes `g.npcPlace`, `g.npcResume` a `g.npcWalk(id, x, y)` (chůze po místnosti; `g.npcIdle(id)` řekne, jestli stojí).

**Inventář**: předmět v `items` má `name`, `icon`, `desc` a volitelně `detail: 'klíč'`: pak se po kliknutí otevře přes celou obrazovku pohled z `Detail.views` v `apps.js` (např. plakát `arnold`). Kliknutí na jiný předmět ho vybere a hráč ho pak použije na věc nebo postavu. Věc ve scéně i postava (v `npcs`) může mít `onItem(g, idPředmětu)`: vrací `true` (povedlo se, předmět zmizí), `'keep'` (povedlo se, předmět zůstane), jinak hráč řekne, že to nejde. Lišta ukazuje 8 slotů (5 na mobilu na šířku, 4 na úzkém displeji) a zbytek se posouvá šipkami.

**Časová okna v rozvrhu**: `windowed(rozvrh, (g) => ({ from, to, place }))` dočasně pošle postavu jinam (Ludmila na drby do kuchyňky, opravář na cigaretu) a pak ji vrátí do běžného rozvrhu.

**Přístup kartou**: `floorAccess(g, room)` vrací `true`, nebo text s důvodem, proč výtah do patra nepustí (bez ohlášení na recepci nikam, bez karty jen na personální, vedení až na pozvání). Dveře se zamykají přes `locked`.

**Začátek hry a quest Zaškolení**: stav drží flagy `q_onb` (1 běží, 2 hotovo), `know_pass`, `gossip_franta` a `snitched`. Dialogy jsou `dusan`, `franta`, `gossip`, `dusan_call` a `dusan_yell`. Uzel dialogu může mít `next` jako funkci a přes `g.npcPlace` / `g.npcResume` si může zavolat do místnosti další postavu. Ikona na ploše počítače může otevřít okno se zprávou (`alert: { title, text, then, close }`).

**Pracovní den a porady**: rozvrh postavy skládá `workday({ day, meet, party, leave })`. První položka `day` je příchod, `meet` je místo v zasedačce ve dny porad, `leave` odchod domů (místnost `home` = mimo budovu). Texty porad jsou v `MEETINGS`, vyhodnocení v `meetingTick`, hráčovu pracovní dobu určují `startHour` a `dayEnd`.

**Vztahy**: `g.rel('id')` vrací 1–5, `g.relAdd('id', +1)` vztah změní a ukáže oznámení.

**Počítače**: přidej záznam do `pcs` (majitel, heslo, pošta, soubory, koš, ikony) a objektu v místnosti dej `pc: 'id'`. Když má stůl i jinou funkci (šuplík), použij pro počítač zvláštní objekt typu `hotspot`. E-mail hráči pošleš přes `g.mail({ from, subj, body })`.

**Zvuk**: místnost si řekne o zvukové vrstvy přes `ambience: ['vent', 'robovac']`. Vrstvy jsou definované v `LAYERS` v `audio.js` (hvac, fluoro, vent, robovac, servers, keyboards, vending, fridge, outdoor, ventout, drip, putt, lobby). Efekt spustíš z obsahu přes `g.sfx('alarm')`, u volby dialogu přes `sfx: 'scanOk'` a u uzlu taky přes `sfx`. Dialog může mít `sound: { open, close, keys }` (telefon: zvednutí, zavěšení, tóny kláves).

## Herní systémy

Převzato z Godot verze (`Corpora`) a z prototypu `Corpora_poc`, pak rozšířeno.

- herní čas 8:00–17:00 (délka dne v nastavení) a konec dne se shrnutím
- kamera sleduje hráče v širokých místnostech (front office má 3160 px)
- y-sorting postav a nábytku a zmenšování postav do hloubky
- pathfinding s obcházením nábytku
- NPC s denním rozvrhem (Kreativka se přesouvá každou hodinu jako v původní verzi)
- dialogové okno: konverzace vlevo, volby vpravo, portrét mluvčího
- inventář, úkoly, karma, ukládání do `localStorage` (automaticky i ručně)
- *z Corpora_poc:* zadání jména hráče, firma Corpora a.s., HR Ludmila Zahořklá se vstupním dotazníkem, perky Ranní ptáče / Sova a Kuřák / Nekuřák, postupné vypisování textu, vývojářská konzole a lokace podle dokumentace (personální oddělení s blikajícími zářivkami, kávovarem „jen pro HR“, nástěnkou, šuplíkem s čokoládou a starým počítačem s archivem; kuřárna za budovou)
- sedm podlaží propojených výtahem s ovládacím panelem: 5 vedení (předsíň s asistentkou, kancelář ředitele), 4 účtárna, 3 zasedací patro s prosklenou meetingovkou, 2 front office (kancelář, kukaň vedoucího, chodba ke kuchyňce), 1 personální, P přízemí (recepce se zdí zaměstnanců měsíce, kuřárna, servisní ulička), −1 suterén (chodba před IT, IT oddělení, úklidová komora, kumbál opraváře)
- inventář bez omezení se šipkami, používání předmětů na věci a postavy (`onItem`) a předměty s náhledem přes celou obrazovku
- IT quest podle původního nápadu: helpdesk s hlasovým automatem, IT ve sklepě se skenerem obličeje, dvě cesty dovnitř (fotka šéfa IT, nebo kouř z kartonu ve vyústění ventilační šachty) a několik způsobů opravy (ticket + kafe, Kájova „protislužba“, nahlášení na HR, nebo vyhazov)
- konec hry: `onDayEnd` může vrátit `final: true` (např. vyhazov), pak se nenabízí další den a uložená hra se smaže
- zvuk bez jediného souboru: všechno se syntetizuje přes Web Audio API (šum, oscilátory, filtry). Hlasitost a vypnutí zvuku jsou v nastavení. Zvuk se spustí po prvním kliknutí, dřív ho prohlížeč nepovolí.
- energie a stres: káva, tyčinky z automatu a pauzy pomáhají, únava zpomaluje chůzi, perky mění tempo dne
- perky odemykají alternativní cesty, např. Sova přesvědčí Ajťáka bez kafe a Kuřák se za budovou dozví, co ředitel na reportech chce vidět
