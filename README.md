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
| Spustit rage mód (testování) | **R** (stres skočí na 10/10) |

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
    ├── data.js     # OBSAH HRY: místnosti, předměty, NPC, dialogy, úkoly, mapa vztahů
    ├── rage_data.js # OBSAH RAGE MÓDU: tirády pro každé NPC a rage akce pro typy předmětů
    └── game.js     # herní smyčka, postavy, přechody, dialogový systém, ukládání
```

## Jak přidávat obsah (`js/data.js`)

**Nová místnost**: přidej klíč do `rooms` s `name`, `width`, barvami `wall` / `floor` a polem `objects`. Dveře jsou objekt typu `door` s `to: 'idMistnosti'`. Hráč se v cílové místnosti objeví u dveří, které vedou zpět. Výtah přidáš helperem `lift('idMistnosti', x)`. Patra a jejich popisy na ovládacím panelu výtahu jsou v konstantě `FLOORS` na začátku `data.js` (nové patro = nový řádek v `FLOORS` a `lift(...)` v jeho místnosti). Volitelně můžeš nastavit `outdoor: true` (venkovní lokace s oblohou, cihlová zeď přes `wall.bricks`) nebo `flicker: true` (blikající zářivky) a `dim: 0.2` (šero, např. sklep). Dveře mohou mít `locked: (g) => 'důvod'`: dokud funkce vrací text, hráč ho řekne místo průchodu. Dveře bez `to` s `onUse` jsou jen na pohled (WC, kuchyně kantýny); `locked: true` jim zešedí cedulku.

**Předmět**: `{ type: 'plant', x, y, name: 'Kytka', look: 'Text' }`
- `x, y` = střed spodní hrany, tedy místo, kde objekt stojí na podlaze
- `look` = jednoduchý popis (bublina nad hráčem)
- `onUse: (g) => { ... }` = vlastní logika
- `dialog: 'id'` = otevře dialog
- `hidden: (g) => true` = objekt (zatím) ve hře není: nekreslí se a nedá se použít (např. bedna s nářadím na HR je vidět jen během opravy, `!repairing(g)`)
- `block: false` = objekt nepřekáží v chůzi (židle)
- typy najdeš v `Draw.PROPS` v `draw.js` (desk, chair, plant, printer, coffee, fridge, door, window, poster, …). Novější: `revolving` (otočné dveře hlavního vchodu), `foosball`, `hatch` (výdejní okénko, `closed` stáhne roletu), `counter` (výdejní pult, `closed`, `menu`), `sidechair` (židle z profilu, `flip`), `table` s `diners: true` (talíře před těmi, kdo u něj jedí, i před hráčem). Údržba a účtárna: `workbench` (ponk s nářadím), `fridge` s `beer: true` (prosklená lednice s pivem), `crate` se `stack: n` (basy na sobě), `scrap` (harampádí), `binders` (regál se šanony, `label`), `stepladder`, `punchcard` (děrnoštítkový počítač), `papers` (papíry a účtenky na zemi, `n` = počet; rekvizita s `under: true` se kreslí pod postavami a nic neblokuje), `vault` a `eyescanner` (nástěnné). Tabule (`whiteboard`) umí kromě `lines` i koláčový graf `pie: [{ v, c, l }]` s `pieTitle` a `pieNote`.
- monitory na stolech (`desk`) míří obrazovkou k divákovi, proto židle patří před stůl (`y` stolu + 40)

**Postava**: přidej ji do `npcs` s `look` (barvy a styl: vlasy, brýle, kravata, sluchátka, čepice…), `role` (pozice ve firmě, zobrazuje se v dialogu), `dialog` a buď s pevnou pozicí `room/x/y`, nebo s rozvrhem `schedule: [{ at: 12, room: 'kitchen', x, y }]`. Rozvrh může být i funkce `(g) => [...]`, která se mění podle flagů (např. asistentka si jde pro objednané květiny). `talkFrom` (odkud na postavu hráč mluví) může být i funkce `(npc) => { dx, dy } | null` (Vendula sedí, nebo pobíhá po předsíni). `mop: true` = postava s mopem, která kde stojí, tam vytírá a trochu se posouvá. Vzhled zná navíc `cig` (cigareta v ruce), `skirtShort`, `garters`, `neckline`, `belt`, `lips`. Podle rozvrhu NPC samo chodí, i mezi patry výtahem. Položka rozvrhu může mít `sit: 'back'` (sedí u počítače zády k divákovi, `y` = židle − 4), `sit: 'side'` (sedí z profilu u stolu, `face: 1 | -1` určí směr, `eat: true` = jí). Sedící postava zůstane sedět i při rozhovoru, každá chůze ji zvedne. `hectic: true` v definici postavy = u počítače (`sit: 'back'`) pracuje hekticky (rychlé psaní, cukání hlavou, létající papíry), viz účtárna. Hráče posadí `g.seatPlayer(x, y, face)` (dojde a sedne si, pohyb klávesami ho zvedne). V kantýně stůl se dvěma židlemi přidá helper `canteenTable(x, y, barva)`, místa k sezení jsou `x ± 108`, `y − 2`.

**Perk**: přidej ho do `perks` (`name`, `icon`, `desc`, volitelně `group`, protože perky se stejnou skupinou se vylučují). Hráč ho získá přes `g.addPerk('id')`, podmínky v dialozích píšeš jako `if: (g) => g.perk('id')`. Momentálně hra žádný perk nepřiděluje (vstupní dotazník je bez perků) a perky, které už v `perks` nejsou, se ze starých uložených her při načtení zahodí.

**Staty** (energie, stres): definice jsou v `stats` (`max` = maximum, výchozí 100; `segments: true` rozdělí ukazatel na dílky; `warnAt` / `warnBelow` rozbliká ukazatel), počáteční hodnoty v `startStats`, pravidla plynutí času v `onTick(g, minuty)` a vliv na rychlost chůze v `playerSpeed(g)`. Energie má rozsah 0–100 a ubývá rychlostí `100 / (2 × 8,5 × 60)` za minutu (dva pracovní dny), přes noc se nedoplňuje. **Stres má stupnici 0–10** (`max: 10`): přidávej ho jen událostem po celých bodech (`g.mod('stress', +1)`), na 10 se spustí rage mód. `g.statMax(id)` vrátí maximum. Vyskakující číslo u ukazatele se ukáže při změně aspoň o 2 % rozsahu (u stresu o každý bod).

**Dialog**: uzly s `text` (řetězec, funkce nebo pole řádků, které se vypíšou postupně), `choices` a `do`. Volba může mít `if` (podmínka), `once`, `reply` (odpověď a návrat k volbám) nebo `next` (přechod na jiný uzel). Volba „Ukončit rozhovor“ se přidává automaticky. `next` může být i funkce `(g) => 'uzel'`. Dialog může mít `onEnd(g)`, který se zavolá po zavření (Franta: +1 stres po prvním rozhovoru).
- **Tón podle vztahu:** uzel může mít `hostile` (použije se při vztahu ≤ 2) a `friendly` (≥ 4) místo `text`. Když je to funkce a vrátí `null`, použije se běžný `text` (hodí se pro speciální situace).
- **Volby podle vztahu:** `minRel: 5` (jen při důvěrném vztahu), `maxRel: 2` (jen při špatném).
- **Klíčové volby:** při vztahu 1 (nepřátelsky) postava nabídne jen klíčové volby, tedy ty s `next` nebo `do` (přepsat jde přes `key: true/false`). Když žádnou nemá a kořenový uzel nemá `next`, s hráčem nepromluví: řekne větu z `refuse` u NPC (pole), jinak z `refuseLines`, a zavolá se `onRefuse(g, id)`.

Ve scénách s víc postavami (uzel s `who: 'franta'` uprostřed Dušanova dialogu) se portrét vlevo i jméno přepnou na toho, kdo zrovna mluví. Hráč a vypravěč portrét nemění.
Ve všech funkcích máš k dispozici API `g`: flagy (`g.f`, `g.set`, `g.add`), inventář (`g.has`, `g.give`, `g.take`), perky (`g.perk`, `g.addPerk`), staty (`g.stat`, `g.mod`, `g.setStat`), čas (`g.hour`, `g.advance`), `g.goto`, `g.name` (jméno hráče), `g.company`, `g.say`, `g.toast` a `g.endDay`. Postavy se dají poslat jinam přes `g.npcPlace`, `g.npcResume` a `g.npcWalk(id, x, y)` (chůze po místnosti; `g.npcIdle(id)` řekne, jestli stojí).

**Inventář**: předmět v `items` má `name`, `icon` (nebo `svg` s vlastní ikonou), `desc` a volitelně `detail: 'klíč'`: pak se po kliknutí otevře přes celou obrazovku pohled z `Detail.views` v `apps.js` (např. plakát `arnold`). Předmět s `onClick: (g) => { ... }` se kliknutím v inventáři rovnou použije (onboardingový balíček se rozbalí, Lexaurin se spolkne). Kliknutí na jiný předmět ho vybere a hráč ho pak použije na věc nebo postavu. Věc ve scéně i postava (v `npcs`) může mít `onItem(g, idPředmětu)`: vrací `true` (povedlo se, předmět zmizí), `'keep'` (povedlo se, předmět zůstane), jinak hráč řekne, že to nejde. Lišta ukazuje 8 slotů (5 na mobilu na šířku, 4 na úzkém displeji) a zbytek se posouvá šipkami.

**Časová okna v rozvrhu**: `windowed(rozvrh, (g) => ({ from, to, place }))` dočasně pošle postavu jinam (Ludmila na drby do kuchyňky, opravář na cigaretu) a pak ji vrátí do běžného rozvrhu.

**Přístup kartou**: `floorAccess(g, room)` vrací `true`, nebo text s důvodem, proč výtah do patra nepustí (bez ohlášení na recepci nikam, bez karty jen do 1. patra, `hr_hall`, vedení až na pozvání). Dveře se zamykají přes `locked`.

**Začátek hry a quest Zaškolení**: stav drží flagy `q_onb` (1 běží, 2 hotovo), `know_pass`, `gossip_franta` a `snitched`. Dialogy jsou `dusan`, `franta`, `gossip`, `dusan_call` a `dusan_yell`. Uzel dialogu může mít `next` jako funkci a přes `g.npcPlace` / `g.npcResume` si může zavolat do místnosti další postavu. Ikona na ploše počítače může otevřít okno se zprávou (`alert: { title, text, then, close }`).

**Pracovní den a porady**: rozvrh postavy skládá `workday({ day, meet, party, leave })`. První položka `day` je příchod, `meet` je místo v zasedačce ve dny porad, `leave` odchod domů (výchozí 17:00, místnost `home` = mimo budovu). Texty porad jsou v `MEETINGS`, vyhodnocení v `meetingTick`, hráčovu pracovní dobu určují `startHour` (8), `workEnd` (16,5 = od kdy se dá jít domů), `overtimeFrom` (16,75 = začátek přesčasu) a `dayEnd` (20 = konec přesčasu). V obsahu se přesčas testuje přes `afterHours(g)`.

**Vztahy**: `g.rel('id')` vrací 1–5, `g.relAdd('id', +1)` vztah změní a ukáže oznámení (`g.relAdd(id, n, true)` bez oznámení, čtvrtý parametr `true` = bez šíření dál). `g.group('id')` vrátí partu postavy.
- **Mapa vztahů** je v `relations`: `groups` (`leader`, `members`, `rival`) a `links` (`[kdo, koho, váha]`). Změna u leadera se přenese na členy (× `leaderWeight`) a na soupeřící partu (× `rivalWeight`, výchozí −0,5). Zlomky se sčítají, dokud nedají celý stupeň. Přenesené změny se dál nešíří.
- Háček `onRelChange(g, id, před, po, přenesené)` slouží pro side questy z výrazně dobrého nebo špatného vztahu (teď nabídka party od Zdeňka a Franty).

**Počítače**: přidej záznam do `pcs` (majitel, heslo, pošta, soubory, koš, ikony) a objektu v místnosti dej `pc: 'id'`. Když má stůl i jinou funkci (šuplík), použij pro počítač zvláštní objekt typu `hotspot`. E-mail hráči pošleš přes `g.mail({ from, subj, body, att })`.
- `canLogin(g)`: správné heslo platí, jen když ho hráč ve hře opravdu zjistil (jinak běžná chybová hláška). Chybné heslo nikdy nezablokuje.
- `onRead(g)` u zprávy může vrátit `{ title, text }` a zobrazí se okno se zprávou.
- **Přílohy**: zpráva nese jen `att: 'id'` (v uložené hře nejsou funkce), chování je v `attachments[id]`: `name`, `blocked(g, pcId)` (zámek „v karanténě“), `blockedText`, `blockedMsg` a `open(g)`, které vrací okno `{ title, text }`.

**Quest 3 – Získat Frantův e-mail** (`q_deal`: `'pending'` → `'called'` → 1 → 2 → 3 → 4): jedna lineární posloupnost, popis je v hlavičce bloku v `data.js`. Klíčové pomocné funkce: `itAway` (IT na teambuildingu, dokud není `inquiry_found`; rozvrhy ajťáků balí `itSched`), `kajaLegend` / `kaja_pw` (Kájova zkratka k heslu), `frantaPwKnown` (podmínka přihlášení), `repSmokeEnd` (konec cigarety: vztah −1/0/+1 jednou, `tools_ok`), `inquiryFound`, `itBulbFix` (`att_released`) a `attachmentRead` (`att_read`, `q_deal` 2). `g.npcReset(id)` postaví postavu rovnou podle rozvrhu (když není v hráčově místnosti). Migrace starých savů: `deal_v2`.
- Pokračování: `q_deal` 2 = zavolat Kalousovi (`KALOUS_NODES` v dialogu `phone`), 3 = nabídka hotová (`deal_discount` 0/10/30/50, `deal_call_day`). Ráno dalšího dne `onNewDay` nastaví `deal_dusan: 'pending'`, příchod na front office ho přepne na `'called'` a dialog `dusan` začne uzlem `verdict` (texty v `DEAL_VERDICT`). Pak `q_deal` 4 a nový hlavní quest `q_stock` 1.
- Volba s `speak: true` se i v dialogu vypravěče (telefon) vypíše jako hráčova řeč, ne jako akce „▸“.

**Zvuk**: místnost si řekne o zvukové vrstvy přes `ambience: ['vent', 'robovac']`. Vrstvy jsou definované v `LAYERS` v `audio.js` (hvac, fluoro, vent, robovac, servers, keyboards, vending, fridge, outdoor, ventout, drip, putt, lobby). Efekt spustíš z obsahu přes `g.sfx('alarm')`, u volby dialogu přes `sfx: 'scanOk'` a u uzlu taky přes `sfx`. Dialog může mít `sound: { open, close, keys }` (telefon: zvednutí, zavěšení, tóny kláves).

**Rage mód** (`rage_data.js`): `rage.npcs[id]` má `lines` (tiráda hráče, bubliny jdou postupně) a `reply` (odpověď postavy). Pro NPC bez záznamu se použije `generic(npc)`. `rage.types[typ]` má `name`, `verb`, `lines` a `crack` (praskliny místo převrácení) pro každý typ předmětu. Konkrétní předmět může mít vlastní `rage: 'text'`. `seconds` je limit v reálných sekundách (15), `gameOverTitle` a `gameOverText` texty závěrečné animace (`Nuke` v `game.js`: výbuch budovy, konec hry, smazání uložené hry), `timeout` hráčova věta těsně před výbuchem. Háčky v `data.js`: `onRageStart(g)` a `rageEnd(g, id, rozbito)`, který vrací obrazovku infarktu. Rozbité věci se drží v `G.state.rage.broken` a po infarktu zmizí.

## Herní systémy

Převzato z Godot verze (`Corpora`) a z prototypu `Corpora_poc`, pak rozšířeno.

- pracovní doba 8:00–16:30 pro všechny, od 16:45 přesčas do 20:00 (energie 3× rychleji, kávovary a automat nejedou, kuchyňka zamčená), délka dne v nastavení, konec dne se shrnutím
- kamera sleduje hráče v širokých místnostech (front office má 3160 px)
- y-sorting postav a nábytku a zmenšování postav do hloubky
- pathfinding s obcházením nábytku
- NPC s denním rozvrhem (Kreativka se přesouvá každou hodinu jako v původní verzi). Mezi místnostmi chodí skutečně: ke dveřím, výtahem (`'~lift'` na 2,2 s) a do práce i domů hlavním vchodem na recepci. Mimo hráčovu místnost jdou pětkrát rychleji (`HIDDEN_SPEED`). Když se rozvrh během dne změní (quest), postava zareaguje hned (porovnává se obsah položky, ne jen pořadí).
- běh: dvojklik / dvojí ťuknutí do 380 ms rozběhne hráče (`D.run`: násobek rychlosti, cena energie za sekundu, minimální energie, hláška při únavě)
- počítač je smyšlený **Corpora OS 7**: hlavní panel se Start nabídkou (aplikace, Nastavení, Nápověda, Odhlásit, Vypnout a odejít), hodiny vpravo dole, Esc zavře nabídku a pak odejde; herní čas u počítače běží dál
- dialogové okno: konverzace vlevo, volby vpravo, portrét mluvčího
- inventář (předměty se používají na objekty i postavy, ikona může být i vlastní SVG v `svg`), úkoly, ukládání do `localStorage` (automaticky i ručně; starší uložené hry převede `migrate`)
- *z Corpora_poc:* zadání jména hráče, firma Corpora a.s., HR Ludmila Zahořklá se vstupním dotazníkem, perky Kuřák / Nekuřák (zatím se nepřidělují), postupné vypisování textu, vývojářská konzole a lokace podle dokumentace (personální oddělení s blikajícími zářivkami, kávovarem „jen pro HR“, nástěnkou, šuplíkem s čokoládou a starým počítačem s archivem; kuřárna za budovou)
- sedm podlaží propojených výtahem s ovládacím panelem: 5 vedení (předsíň s asistentkou, kancelář ředitele), 4 účtárna, 3 zasedací patro s prosklenou meetingovkou, 2 front office (kancelář s automatem, kukaň vedoucího, kuchyňka přímo z kanceláře), 1 chodba s kantýnou, WC a personálním oddělením, P přízemí (recepce se zdí zaměstnanců měsíce, kuřárna, servisní ulička), −1 suterén (chodba před IT, IT oddělení, zamčená úklidová komora, údržba – kumbál opraváře)
- inventář bez omezení se šipkami, používání předmětů na věci a postavy (`onItem`) a předměty s náhledem přes celou obrazovku
- IT quest podle původního nápadu: helpdesk s hlasovým automatem, IT ve sklepě se skenerem obličeje, dvě cesty dovnitř (fotka šéfa IT, nebo kouř z kartonu ve vyústění ventilační šachty) a několik způsobů opravy (ticket + kafe, Kájova „protislužba“, nahlášení na HR, nebo vyhazov)
- konec hry: `onDayEnd` může vrátit `final: true` (např. vyhazov), pak se nenabízí další den a uložená hra se smaže
- zvuk bez jediného souboru: všechno se syntetizuje přes Web Audio API (šum, oscilátory, filtry). Hlasitost a vypnutí zvuku jsou v nastavení. Zvuk se spustí po prvním kliknutí, dřív ho prohlížeč nepovolí.
- energie a stres (ukazatel stresu od 8 a energie od 20 % dolů plynule pulzuje): energie vydrží dva pracovní dny, stres roste jen událostmi a ubírá ho cigareta, panák, happiness manažerka a hry; stres na stupnici 0–10, na 10 rage mód (rudá obrazovka, hráč jako ďábel, rozbíjení věcí, seřvání postavy a infarkt)
- mapa vztahů s partami a opinion leadery, dialogové volby a tón podle vztahu
- alternativní cesty: např. pauza s údržbářem Navrátilem za budovou prozradí, co ředitel na reportech chce vidět (dřív jen pro kuřáky, teď pro každého)
- kantýna v 1. patře: baristka Terka za výdejním pultem, kolegové kolem poledne sedí u stolů a jedí, v přesčasu je zavřeno
- kolegové na front office sedí u počítačů zády k hráči
