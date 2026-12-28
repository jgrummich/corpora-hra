# CORPORA – podstata hry

> Kancelářská point & click adventura o přežití v korporátu – ve firmě **Corpora a.s.**

## O co jde

Hráč je **nováček na front office** a právě nastupuje do korporátu Corpora a.s. Možná o týden dřív, než měl. Nikdo mu neřekne, co je jeho práce: šéf deleguje, kolega, který ho má zaškolit, nemá čas, a počítač chce heslo, které nikdo nezná. První den začíná v 8:00, report má termín v 17:00 a čas běží pořád dál. Po prvním dni hra pokračuje dalšími pracovními dny (víkendy se přeskakují) s poradami a běžným provozem firmy. Hráč chodí po budově, mluví s kolegy, používá předměty a snaží se dotáhnout jediný úkol: **odevzdat řediteli čtvrtletní report**.

Hlavní úkol je jednoduchý, ale korporátní realita mu staví do cesty jednu absurdní překážku za druhou. Počítač ukáže modrou smrt, helpdesk je hlasový automat z pekla a IT sedí ve sklepě za dveřmi s obličejovým skenerem a vysavačem s „minou“. Ajťáci se hráči vysmějí, nahoru nejdou a jeden z nich chce za opravu podprsenku asistentky ředitele. Pak se ještě zasekne tiskárna v zásobníku, který neexistuje. Každou překážku řeší kolega, který má zase svou vlastní podmínku. Většina překážek má víc řešení: poctivé, vychytralé, nebo nemorální. A jedno řešení vede rovnou k vyhazovu.

Na začátku si hráč zadá jméno a u Ludmily vyplní vstupní dotazník. Odpovědi průchod hrou nemění (perky se zatím nepřidělují), Ludmila na každou jen po svém zareaguje.

### Herní principy

| Systém | Popis |
|---|---|
| **Čas** | Akce stojí minuty (restart PC 10 min, solitaire 30 min, report 1 h). Čas běží i ve chvíli, kdy hráč sedí u počítače (hodiny jsou vpravo dole na liště systému). Pracovní doba je pro všechny stejná: **8:00–16:30**. V 16:30 hráče hra upozorní, že je čas jít domů, a hlavním vchodem může odejít (tím den končí). Kdo neodejde do 16:45, má **PŘESČAS** (hodiny v HUD zčervenají): zůstat může až do 20:00 a odejít kdykoliv, ale energie ubývá třikrát rychleji, kávovary a automat nejedou a kantýna v 1. patře má zavřeno. Ve 20:00 hráče z budovy vyvede ostraha a den skončí. |
| **Kolegové** | Asi třetina lidí chodí už v 7:00 (Dana, Ludmila, Navrátil, Božena), ostatní v 8:00. V 17:00 odejdou tři čtvrtiny lidí. Déle zůstávají jen Dušan a Navrátil (do 18:00), Radim (18:30, uzávěrka mu pořád nesedí o tři koruny), Sam a Božena (19:00) a vedoucí IT Šváb (20:00). Kdo ještě nepřišel nebo už odešel, v budově není. |
| **Porady** | V úterý, ve středu a ve čtvrtek v 9:00 v zasedací místnosti (viz Porady). Účast je hráčův každodenní úkol. Odpovědi na poradě jsou sociální strategie (podlézání, šedá myš, obvinění kolegy, vtip). |
| **Vztahy** | Tlačítko 👥 otevře „Evidenci mezilidských vztahů“: každá postava, se kterou hráč mluvil, má otáčkoměr na pětistupňové škále (nepřátelsky – chladně – neutrálně – přátelsky – důvěrně). Všichni začínají uprostřed. Vztah mění tón pozdravu (přátelský, nebo nepřátelský, jen pro atmosféru) a hlavně dostupné volby: při důvěrném vztahu přibudou volby navíc (Dana dá espresso z VIP kávovaru, Ludmila škrtne jednu zmeškanou poradu, Vendula prozradí, co má ředitel rád, Šváb nainstaluje Dooma; Zdeněk nalije panáka už při přátelském vztahu). Při nepřátelském vztahu postava nabídne jen volby důležité pro quest. Kdo pro hráče nemá nic důležitého, nepromluví vůbec („S tebou nemluvím.“). |
| **Mapa vztahů** | Na pozadí (v UI není vidět) je dané, kdo koho ovlivňuje. Lidé tvoří party s **opinion leaderem**: změna vztahu s leaderem se přenese na celou partu a opačně (polovičně) na soupeřící partu. Hráč dostane souhrnné oznámení „Doneslo se to dál“. Front office se dělí na **matadory** (leader Zdeněk, Jitka, Radim) a **juniory** (leader Franta, Šárka, Bára), kteří se nemusí. Další party: IT (vedoucí IT Šváb; Kája, Mirek, Sam, Vítek), účtárna (Jiřina; Marcela, Hana, Boban) a vyšší management (Vrána; Šváb, Sýkorová, Holub). Slabší vazby: ředitel ↔ asistentka, Ludmila ↔ Dana, Ludmila → happiness manažerka, Dušan → Franta, Navrátil ↔ Božena. Šváb je zároveň leader IT a člen vyššího managementu. |
| **Počítače** | Každý počítač je předmět. Na cizí se nedá sáhnout, dokud je majitel v místnosti. Jinak se otevře monitor přes celou obrazovku (viz Počítače). |
| **Energie ⚡** | Hráč začíná na 100 %. Během pracovního dne neustále ubývá a **každý další den začíná na 50 %** (jen při přechodu na nový den, ne při načtení hry). V přesčasu ubývá třikrát rychleji. Doplní ji káva, tyčinka z automatu, gauč (káva a tyčinka jen do 16:45), oběd v kantýně (+35, jednou denně 12:00–12:30) nebo zbytky z bioodpadu za budovou (+12, zdarma, ale s následky). Cigareta energii nepřidává. Pod 15 % hráč chodí pomaleji, na nule usne („mikrospánek“, −20 minut). Pizza z Bit & Byte doplní energii na maximum. Na 20 % a méně (2 dílky z 10) ukazatel energie plynule pulzuje. |
| **Běh** | **Dvojklik** (nebo dvojí ťuknutí) na místo, kam postava jde, ji rozběhne: běží 1,8× rychleji a stojí to 0,3 energie za sekundu běhu. Běžet jde jen s energií aspoň 25 %, jinak hráč řekne, že na běhání nemá sílu, a jde krokem. Dvojklik nespouští druhou interakci. |
| **Vztek 😬** | Desetistupňová škála **0–10** (ukazatel v HUD má deset dílků, maximum je 10). Hráč začíná na nule a vztek sám od sebe neroste. Přidávají ho situace a dialogy: dokončení prvního rozhovoru s Ludmilou (+1, jednou), „Franta nepřišel“ (+2, jednou), marný rozhovor s Frantou o zaškolení (+1, jednou), první dotaz kolegy z front office, co má dělat (+1, jednou za všechny kolegy), zadání reportu ředitelem (+2, jednou), každý příchod na poradu (+1, pozdní příchod celkem +3, jednou za poradu; kdo přijde jako úplně první, má místo toho −2), zmeškaná porada (+1), Šváb hráče pošle znovu restartovat (+3, jednou), zapálení kartonu ve vyústění (+2, jednou), předání falešné podprsenky Kájovi (+5, ale nejvýš na 9/10, rage mód to nespustí), nestihnutý report do 17:00 první den (+2), otravné rozhovory (Dušan, Navrátil, fronta v účtárně, fronta na helpdesku), zaseknutá tiskárna a nezaškolený nováček každé ráno (+2). Ubírají ho: **zalití fíkusu** (vztek na nulu, jednou), **cigareta** (−1), **panák** (−4, ale může na to někdo přijít), **dvouhodinový pohovor u happiness manažerky** (−5, jednou denně), **hry na počítači** (Hledání min −1, Solitaire −2, Doom −3) a **Lexaurin „Vydrž to“** z onboardingového balíčku (−3, jednou). **Den po dokončení hlavního questu** (zaškolení, report, velký obchodní případ) začíná hráč s vztekem na nule („Spal jsi jako miminko.“). Od 8 hráč varuje sám sebe a ukazatel vzteku plynule pulzuje (pod 8 přestane), na **10 přijde rage mód**. |
| **Následky** | Rozhodnutí mají následky: kdo nahlásí ajťáky na HR, toho IT začne nenávidět (a „náhodou“ mu pustí povinné aktualizace). Kdo urazí asistentku ředitele, letí. |
| **Perky** | Vstupní dotazník je zatím nepřiděluje. V datech zůstávají jen perky kuřák a nekuřák, hra je ale nikomu nedá. |
| **Peníze 💰** | Hráč má peněženku, zůstatek je v HUD vedle hodin. Nová hra začíná s **300 Kč** (návrh). Platí se oběd v kantýně (95 Kč), tyčinka z automatu (25 Kč), kafe v kuchyňce (20 Kč), pizza (180 Kč) a krabička cigaret (140 Kč); HR kávovar je zdarma (všechny ceny jsou návrh). Kdo nemá na zaplacení, tomu prodavač po svém odmítne a nic se neodečte. Věci nutné pro quest peníze nepotřebují (kafe pro Švába a Boženu jde na „firemní kartu“ u kávovaru, jídlo pro Bobana je zadarmo). Jednorázové odměny: report (základ 500 Kč, +300 za korporátní barvy, +200 za loňská data) a výsledek obchodu s Kalousem (provize, nebo srážka z výplaty). Zůstatek se ukládá; starší uložené hry dostanou 300 Kč a zpětně odměnu za už odevzdaný report. Shrnutí dne ukazuje peníze. |
| **Kouření a Smraďoch** | Cigarety prodává Terka v kantýně (krabička po 20 kusech). Kouřit jde jen v kuřárně za budovou se zapalovačem: předmětem z inventáře, popelníkem, nebo společně s Kouřilem či Navrátilem. Cigareta sníží vztek o 1 a energii nepřidává. Po každé cigaretě je hráč 30 herních minut **Smraďoch 🦨**: nekuřáci, kteří mají na to hlášku (Ludmila, Dana, Vendula, Franta, Jitka, Šárka, happiness manažerka, Bára), se s ním odmítnou bavit, kuřákům to nevadí. Skriptované rozhovory to neblokuje. Kdo vykouří víc než 5 cigaret za den nebo víc než 2 za hodinu, je 90 minut **Překouřený 😵‍💫**: chodí na 45 % rychlosti a motá se (délka i rychlost jsou návrh). Oba stavy jsou vidět vedle hodin. Kdo je kuřák, je interní vlastnost postavy, v UI se neukazuje (viz Postavy). |
| **Inventář** | Neomezený počet předmětů. Když se nevejdou do viditelných slotů, posouvá se lišta šipkami po stranách. Předmět se použije tak, že na něj hráč klikne (zvýrazní se) a pak klikne na věc nebo postavu ve scéně. Když se to povede, předmět zmizí, pokud quest neurčí jinak. Klik do prázdna nebo Esc výběr zruší. Některé předměty se kliknutím rovnou použijí: onboardingový balíček se rozbalí, Lexaurin se spolkne. Některé předměty (dopis, pohled, plakát) se po kliknutí otevřou přes celou obrazovku a zavírají se křížkem vpravo nahoře. Předměty se předávají i mezi postavami a některé po questu zmizí. |
| **NPC s rozvrhem** | Kolegové mají denní rutinu. Chodí na oběd, na cigaretu i mezi patry, takže je nenajdeš pořád na stejném místě. Mezi místnostmi chodí skutečně: ke dveřím, do další místnosti, k výtahu, chvíli jedou a vystoupí v cílovém patře. Do práce přicházejí a domů odcházejí hlavním vchodem na recepci. Platí to i v místnostech, kam se hráč zrovna nedívá (tam jdou rychleji), takže nikdo nezmizí mimo dveře. Po poradě tak všichni vyjdou dveřmi zasedačky na chodbu a jdou k výtahu. Kolegové z front office sedí u svých počítačů zády k hráči (mluví se s nimi vsedě) a kolem poledne obědvají v kantýně v 1. patře. |

### Alkohol
Ve Zdeňkově šuplíku je slivovice „NA PORADY“. Když je Zdeněk u stolu, k šuplíku hráče nepustí. Panák uleví od vzteku nejvíc, ale:
- když jsou v místnosti lidé, je velká šance, že to někdo uvidí: vztah se svědkem klesne a jde to na HR,
- i když hráče nikdo neviděl, za půl hodiny to může někdo ucítit (s každým dalším panákem za den je to pravděpodobnější),
- odhalení přinese výtku od Ludmily („alkohol je na pracovišti povolen pouze vyššímu managementu, a to výhradně v pátek na poradě“).

Se Zdeňkem aspoň v přátelském vztahu se dá napít bezpečně: nalije pod stolem sám.

**Panák od Kouřila** (návrh podmínek): od druhého dne známosti, při vztahu aspoň neutrálním, vzteku 5 a víc a jen když v kuřárně nikdo jiný není, nabídne Kouřil z placatky („Kontinuita má i tekutou podobu.“). Jednou denně. Účinek je stejný jako u ostatních panáků; Kouřil sám to nikdy neprozradí, ucítit to ale může kdokoli jiný.

### Rage mód
Když vztek dosáhne 10/10, obrazovka zrudne, hráčův avatar se změní ve **svalnatého ďábla, který vyfukuje páru**, a nahoře se objeví odpočet „😡 RAGE MÓD – 15 s na to, abys někoho seřval“. Je to **15 sekund reálného času** (v pauze se neodpočítává). Inventář ani dialogy nejdou, výtah a dveře ano.

- **Věci:** každý předmět ve hře má rage akci (monitor z recepce skončí na zemi, stůl se převrátí, obrazy visí nakřivo, okno praskne, tiskárna dostane co proto…). Rozbitá věc zůstane rozbitá, dokud rage mód trvá.
- **Postavy:** klik na kohokoliv spustí předpřipravenou scénku, do které hráč nezasahuje. Odehraje se bublinami přímo ve hře: hráč postavu seřve (každá má vlastní tirádu, třeba Ludmila: „Ty stará zakomplexovaná škeble! … Myslíš si, že seš někdo, ale jseš úplný H O V …“), chytí se za srdce a postava ještě stihne odpovědět.
- **Konec:** scénka končí zatměním. Hráč prodělal **infarkt** a další den se objeví na recepci se vztekem na nule. Všechno rozbité je zase v původním stavu. Seřvaná postava má s hráčem zcela nepřátelský vztah (a když je to opinion leader, odnese to celá jeho parta, zatímco soupeři se zaradují).
- **Když hráč za 15 sekund nikoho neseřve, vybuchne.** Krátká závěrečná animace ukáže budovu Corpora zvenku: okna zrudnou, ozve se řev a budova zmizí pod atomovým hřibem. Pak naskočí „KONEC HRY – Vybuchl jsi.“ Hra končí, uložená hra se smaže a zbývá jen návrat do hlavního menu.
- Na testování jde rage mód spustit klávesou **R**.

### Zvuk
Hra nemá žádné zvukové soubory, všechno se generuje v prohlížeči. Každá místnost má vlastní kulisu:
- **recepce a předsíň ředitele:** lobby hudba (líná bossa nova z „podhledových reproduktorů“, elektrické piano, basa, metličky, vibrafon). Hraje i ve výtahu, když je otevřený ovládací panel.
- **chodba před IT:** hučící ventilace s rachotícím plechem a **robotický vysavač**, jehož motor se ozývá vlevo nebo vpravo podle toho, kde zrovna jede, a bouchne, když se otočí. K tomu brum zářivek.
- **IT oddělení:** ventilátory serverů, pískání a cvakání disků.
- **kancelář ředitele:** ťuknutí holí, kutálení míčku po umělé trávě a občas cinknutí v jamce, přesně podle toho, co se děje na obrazovce.
- **další místnosti:** venku vítr, provoz a ptáci; v uličce fukar z šachty; v úklidové komoře kapající trubky s ozvěnou; na front office kolegové ťukající do klávesnic; na HR praskající zářivky; v kuchyňce lednice; na chodbě automat.
- **efekty:** dveře, gong výtahu, telefon (oznamovací tón, vytáčení, tóny kláves při každé volbě v automatu, čekací znělka, zavěšení a obsazovací tón), skener (pípnutí ano/ne), požární poplach po zapálení kartonu a zvuk při získání předmětu.

---

## Humor

Humor stojí na **satiře korporátního života**. Všechno je přehnané jen o kousek, takže je to pořád uvěřitelné.

- **Korporátní newspeak:** synergie, engagement, „rychlý sync-up“ (trval 2 hodiny), „strategický meeting“ (minigolf na koberci), „VIZE 2030: Být lídrem v něčem“.
- **Absurdní byrokracie:** formulář B-12 čeká na schválení formuláře B-11. Směrnice 87 ruší směrnici 86 a směrnici 87 ruší směrnice 88. Pracovní inzerát hledá „senior junior specialistu s 10 lety praxe do 25 let“.
- **Ironie a sarkasmus:** hrnek s nápisem „Nejlepší zaměstnanec“, ředitel je zaměstnancem měsíce už 37 měsíců po sobě a report přepošle centrále pod svým jménem („Týmová práce“).
- **Věci, které nefungují:** tiskárna hlásí zaseknutý papír v zásobníku C, i když má jen A a B. Na modré obrazovce stojí „Kontaktujte IT. IT nekontaktujte.“ Výtah občas zastaví mezi patry, „aby sis promyslel svá životní rozhodnutí“, a výtah nabízí tlačítko „Zmáčknout všechno“, kterým se dá urazit.
- **IT jako uzavřená sekta:** helpdesk s nekonečným, zdvořile bezcitným stromem voleb („Zařízení je přítomno, zapnuto, a přesto voláte. To je statisticky neobvyklá kombinace.“), ticket, který „nic nevyřeší, ale bez něj se nic nevyřeší“, ajťáci, kteří nechodí nahoru, protože „tam je denní světlo a ředitel“, a Mirek, který za všechno nechá odpovídat AI („AI říká, ať se zeptáš AI.“).
- **Absurdní zabezpečení:** obličejový skener, který pustí fotku šéfa IT, ale ne ředitele („Ředitel do sklepa nesmí, směrnice 112“), kamera vykukující z mexických kaktusů a robotický vysavač s „minou“ z kartonu a izolepy.
- **Suché pointy a callbacky:** opakované „Ten šéf se úplně zbláznil…“ / „Je to magor.“ (z původní Godot verze). Ludmilino „*vzdychne si*“ a „Typické.“
- **Drobné detaily v prostředí:** lísteček „KDO MI SNĚDL JOGURT?!“, kytka, kterou „zalévá jen Dana“, kamera, která hlídá, aby nikdo nehrál fotbálek, kolega na home office „od roku 2020“, firemní banány, které zmizí v 8:05.
- **Hráč jako cynický pozorovatel:** jeho bubliny glosují svět („Vyhrál jsi. Nikdo to neviděl. Jako všechny tvé úspěchy.“).

Tón je **laskavě jízlivý**: nikdo není zlý, všichni jsou jen semletí systémem. I nejzahořklejší postava (Ludmila) má chvíli, kdy roztaje.

---

## Scény (lokace)

Budova má osm podlaží propojených **výtahem**. Po kliknutí na výtah se objeví jeho **ovládací panel**: tlačítka pater (6, 5, 4, 3, 2, 1, P, −1) a u každého popis, co na patře je. Z reproduktoru hraje panflétna verze „Eye of the Tiger“. Tlačítko „Zmáčknout všechno“ výtah urazí.

**Mapa přechodů**

```
STŘECHA    Heliport s nádrží ── plošina umývačů oken (dolů do servisní uličky); prosklené dveře do ředitelny (zamčeno)
6. PATRO   Marketing (výtah), dog friendly open space                         MARKETING
5. PATRO   Board ── Předsíň ředitele (výtah) ── Kancelář ředitele ── (sklo) heliport    VEDENÍ
           (palácové dveře BOARD MEMBERS vlevo od výtahu, otevřou se v hlavním questu 4)
4. PATRO   Účtárna (výtah)                                                    ÚČTÁRNA
3. PATRO   Místnost pohody ── Chodba (výtah) ══ sklo ══ Zasedací místnost      PORADY
2. PATRO   Front office (výtah) ── Kukaň vedoucího                             FRONT OFFICE
                └── Kuchyňka (dveře přímo z front office) ── Sklad vody
1. PATRO   Chodba s kantýnou (výtah) ── Personální oddělení, WC muži, WC ženy  HR A KANTÝNA
PŘÍZEMÍ    Recepce (výtah) ── zadní dveře ── Kuřárna ── branka „za budovu“ ── Servisní ulička ── plošina na střechu
                                                   └── rampa ── Sklad a logistika
−1 SUTERÉN Chodba před IT (výtah) ── IT oddělení, Úklid (zamčeno), Údržba (zamčeno)
                ├── Úklidová komora
                └── Údržba (Navrátilova dílna)
```

Ventilační šachta vede z IT oddělení v suterénu ven do servisní uličky za budovou.

> **Testování:** zadní dveře recepce do kuřárny jsou zatím odemčené hned od začátku hry (normálně je hlídá Dana, viz quest „Zaškolení“). Marketing (6. patro) je zamčený a zpřístupní se později. Sklad se otevře s hlavním questem 4.

### Přízemí

**Recepce**
Vstupní hala s recepčním pultem a logem Corpora a.s. Tady hra začíná.
- *Hlavní vchod:* skleněné otočné dveře s cedulí „VEN Z BUDOVY“. Odchod domů, kterým končí den. Před 16:30 nejde (pokud hráč ten den neodevzdal report): „Šéf má kameru i ve vchodu.“
- *Zeď slávy „ZAMĚSTNANEC MĚSÍCE“:* šest portrétů:
  - **Ing. Vrána** – posledních 37 měsíců v řadě, nominoval se sám;
  - **Radek Šváb (IT)** – březen 2019, neusmívá se, „asi to má v popisu práce“;
  - **Ludmila Zahořklá** – březen 1998, „jediný měsíc, kdy byl ředitel na dovolené“;
  - **Kávovar** – červenec 2022, nejvíc odpracovaných hodin, pak se porouchal a dostal výtku;
  - **Fíkus Bohouš** – srpen 2021, schváleno jednomyslně (jedním hlasem);
  - **Stážista č. 7** – září 2019, v říjnu sešel do sklepa pro toner a od té doby ho nikdo neviděl.
- Fotku Radka si hráč vezme, jakmile u IT klikne na skener obličeje (pak ji na skener použije z inventáře). Do té doby portrét jen popíše. Dana u toho „nic neviděla, monitoruje vstupní prostory, ne zdi“.
- Plakát „VIZE 2030 – Být lídrem v něčem“ (v čem, to od roku 2019 řeší pracovní skupina, zatím schválila font), lavička pro návštěvy (naposledy se na ní sedělo v roce 2019) a *zadní dveře* za budovu.

**Za budovou (kuřárna)**
Venkovní plocha s cihlovou zdí, oblohou a cedulí „KUŘÁCKÁ ZÓNA“ („Dva metry čtvereční svobody“).
- *Popelník* („Zapálit si“): cigareta z vlastní krabičky sníží vztek o 1 (energii nepřidává). Potřeba je zapalovač a cigarety od Terky. Bez nich hráč jen vzdychne („Cígo by bodlo. Jenže nemám co kouřit. Krabičky prodává Terka v kantýně.“). Mimo kuřárnu se kouřit nedá.
- *Ing. Kouřil*, „manažer kontinuity provozu“, tu stojí celou pracovní dobu (7:30–16:30) a kouří. Nikdy nepracuje (žádost o přidělení agendy podal v roce 2009). Při prvním rozhovoru dá hráči škrtací zapalovač („Uvítací balíček od kuřárny.“).
- *Údržbář Navrátil* sem chodí ze své dílny v suterénu kouřit **každou celou hodinu** (8–17, kromě poledne). Cesta trvá asi deset minut, v kuřárně stojí zhruba od h:10 do h:24. Zdeněk si chodí zapálit v 10:30 a 14:30, účetní Marcela a Jiřina v 10:00 a 14:00 (na čtvrt hodiny), ajťák Sam v 15:00 a uklízečka Božena v 15:30, takže se v kuřárně lidé střídají.
- *Kontejnery na tříděný odpad:* **PAPÍR** (zelený), **PLAST** (žlutý) a **BIO** (hnědý). V bioodpadu jsou zbytky z kantýny: „Sníst zbytky z kantýny“ je zadarmo, trvá 10 minut a přidá 12 energie (jednou denně). Asi za dvě a půl hodiny ale přijde nevolnost: hráč nechá všeho (zavře se i počítač), utíká na pánské WC v 1. patře a 30 minut se „nebude popisovat“ (časy a energie jsou návrh). Na poradě nebo uprostřed rozhovoru nevolnost počká. Stav questů se nemění. Terka na bioodpad nenápadně upozorní, když hráč nemá na oběd. V questu 3 jde z bioodpadu pro Bobana vzít „něco“.
- *Lavička* (meditace s výhledem na kontejner) a *plevel*, který „roste z popela“.
- *Kontejner na papír* je „plný loňských strategií“. Karton od tiskárny, která se nikdy nevybalila, v něm hráč najde, až když prozkoumá vyústění ventilační šachty v uličce.
- *Branka v drátěném plotu* s kartonovou cedulkou „ZA BUDOVU“ vede do servisní uličky. Při průchodu zarachotí pletivo.
- *Rampa do skladu* (vpravo, rolovací vrata s cedulí „SKLAD · LOGISTIKA“) vede do skladu a logistiky (viz níž). Do začátku hlavního questu 4 jsou vrata stažená a zamčená na visací zámek („SKLAD – NEPOVOLANÝM VSTUP ZAKÁZÁN. Krávy nekrmit.“). Dana na recepci na otázku „Kde je sklad?“ (jen během hlavního questu 4) odpoví: „Zadními dveřmi do kuřárny a pak úplně vpravo k rampě. Pozor na krávy. Nekoušou, ale padají.“

**Sklad a logistika** (rampa z kuřárny, otevře se s hlavním questem 4)
Automatizovaný sklad: šedé zdi, betonová podlaha, žlutá bezpečnostní čára a z lidí jen manažer skladu („Sklad. Lidi žádní. Teda… jeden. A ten kouří.“). Lidskou obsluhu zrušila optimalizace, zůstal jen pan Bedna. A cedule.
- *Skladník Rambo* (svaly, čelenka, tílko) a *terminál skladu* (heslo „bedna“) s čínským manuálem ke kravám (viz hlavní quest 4).
- *Stůl manažera skladu* hned u vrat: výdejky, dodací listy, popelník z víčka od barelu a monitor s kamerami (na jedné kráva honí krávu). Za stolem stojí a kouří **Emil Bedna** (7:00–16:00, viz hlavní quest 4).
- *Robotické krávy* (KRÁVA-1 až 3 od Blostl Dynamics, s kravími skvrnami). Teď je **KRÁVA-2** porouchaná: bliká rudě, jiskří, běhá sem a tam a vrhá se po ostatních. **KRÁVA-1** a **KRÁVA-3** se krčí u regálů a couvají, kdykoli se přiblíží. Po opravě (pokračování questu 4) se vrátí normální provoz: krávy nosí balíky a přešlapují, KRÁVA-1 občas vrazí do bočního regálu C1 (regál se otřese) a KRÁVA-2 občas zakopne, překulí se na záda a zase se zvedne. Popisky krav se mění podle toho, co zrovna dělají.
- *Regály* A1 (krabice PREMIUM), A2, B1, B2 a boční C1, *nabíjecí stanice* („nabíjejí se šest hodin, pracují čtyřicet minut“), palety s krabicemi PREMIUM a EXPRES.
- Cedule „SKLAD A LOGISTIKA“, počítadlo „DNÍ BEZ PÁDU KRÁVY: 0“ a plakát z porady o robotizaci: „Investice do budoucnosti (místo 13. platu).“
- Zvuk: servomotory, cupitání kovových nohou a občas rána.

**Servisní ulička za budovou**
Úzký prostor mezi zdí a technikou. Vlhko, kondenzát a trubky, které vedou „ze země do zdi a zase do země“.
- *Vyústění ventilační šachty:* kovový rám přelepený páskou, kudy ven vychází vzduch z IT. Je odtud slyšet smích ajťáků a cítit pizza. Není to kanál, ale konec vzduchotechniky.
- *Cedule „VZDUCHOTECHNIKA – NEZAKRÝVAT“* se smutným smajlíkem.
- Hra hráče k žádnému „řešení“ nenavádí. Na co hráč přijde, to si vymyslel sám.
- Vpravo za šachtou ulička pokračuje k **plošině umývačů oken** na lanech (cedule „POZOR – PRÁCE VE VÝŠKÁCH“). U ní se celý den flákají umývači **Láďa a Jarda**. Na střechu pustí jen s osvědčením (viz vedlejší quest „Obchodník s deštěm“).

### 1. patro – chodba, kantýna a personální oddělení (HR)

**Chodba 1. patra**
Výtah ústí na společnou chodbu. Hned vedle výtahu jsou dveře **PERSONÁLNÍ**.
- *Kantýna:* velké výdejní okénko s nápisem KANTÝNA, před ním nerezový pult s gastronádobami a sklem proti kýchání. Za pultem stojí **baristka Terka** (7:30–16:45). V přesčasu je stažená roleta „ZAVŘENO“.
- *Oběd:* front office má výdej **od 12:00 do 12:30** (rozpis dělala paní Zahořklá). Hráč si oběd objedná u Terky v dialogu nebo kliknutím na pult („Objednat oběd“). Jednou denně, stojí 95 Kč a 20 minut a přidá 35 energie; potom si hráč sedne s tácem ke stolu. Ve 12:00 to připomene upozornění. Před dvanáctou i po půl jedné Terka odmítne.
- *Menu podle hospodářského cyklu:* každý den v týdnu je jiné a po týdnu se opakuje. Cedulka na pultu ukazuje fázi dne: **Po EXPANZE** (svíčková se šesti knedlíky / vepřo knedlo zelo XXL), **Út KONJUNKTURA** (řízek přes celý talíř / kuřecí steak s hranolkami), **St STAGNACE** (guláš / rizoto z téhož hrnce), **Čt RECESE** (polévka s půlkou knedlíku / těstoviny s kečupem na příděl), **Pá KRIZE** („Synergie“ ze zbytků celého týdne / chleba se sádlem).
- *Dveře do kuchyně* vpravo od okénka jsou zamčené („Kuchyně – vstup pouze pro personál. Personál taky radši ne.“).
- *Stoly se židlemi:* kolem poledne sem chodí kolegové na oběd (Zdeněk v 11:00, Jitka v 11:30, Bára, Vendula, happiness manažerka a údržbář Navrátil ve 12:00, Radim ve 12:30, Šárka ve 13:00). Sednou si ke stolu a jedí. Ludmila a vedoucí IT Šváb dál obědvají v kuchyňce na front office.
- *Cigarety:* Terka prodává krabičku po 20 kusech za 140 Kč („Pan Kouřil si bere kartón. Denně.“).
- *WC muži* a *WC ženy* vedou do samostatných místností (viz níž).
- Plakát „OBĚD je investice do výkonu“ a hodiny, které jdou o pět minut napřed.

**WC muži** (dveře z chodby 1. patra)
Bílé kachličky a cedule „UMÝVEJTE SI RUCE“ (pod tím fixou „A svědomí.“).
- *Dvě umyvadla se zrcadly* („Umýt si ruce“): teče jen studená, mýdlo došlo v roce 2021, a zrcadlo ti nevěří sebevědomý výraz na poradu.
- *Zásobník na papírové utěrky* („Utrhnout utěrku“): pokaždé jinak špatně – nic, půlka, nebo pět najednou. Pod ním *koš*, který proto přetéká.
- *Tři pisoáry*: s muškou na terčíku („pro zvýšení přesnosti“, KPI zatím nesplněno), prostřední (nejčistší místo v budově, protože se podle nepsaných pravidel nepoužívá) a jeden *mimo provoz* („Založ si ticket.“).
- *Kytka* (umělá). Tři kabinky: v **č. 1** má někdo pořád call („…ne, nejsem na mute, mluv dál.“), **č. 2** je kabinka, kam hráče dožene nevolnost z bioodpadu, a v **č. 3** se schází vyděrač (viz Vedlejší úkoly). Sem hra hráče přesune, když ho chytne nevolnost.

**WC ženy** (dveře z chodby 1. patra)
Růžové kachličky a motivační cedule „JSI SKVĚLÁ!“ od happiness manažerky (menším písmem: „Výsledky hodnocení výkonu budou v pátek.“). Při prvním vstupu: „Dámské záchody. Kdyby se někdo ptal, hledám paní Boženu.“
- *Dvě umyvadla se zrcadly*: tady mýdlo je (malinové), u jednoho někdo nechal řasenku a program dne s přeškrtnutými poradami, na druhém zrcadle lísteček „Usměj se, jsi v Corpoře.“ – „Proč?“.
- *Zásobník na papírové utěrky* (stejně zlomyslný jako na pánských) a *koš* se zmačkaným vytištěným e-mailem od Dušana.
- *Čtyři kabinky:* v **č. 1** se probírá Dušan („…a on prej, že to má on top of mind.“), na **č. 2** je lísteček o ukradeném jahodovém jogurtu, v **č. 3** seznam „Kdo dluží za kafe“ (celé front office) a **č. 4** je mimo provoz („nahlášeno údržbě 14×“).
- *Orchidej:* jediná živá rostlina v budově, kterou někdo zalévá („Jitka – nesahat.“).

**Personální oddělení (HR)**
Vchází se z chodby. Béžové stěny, šedý koberec a **blikající zářivky**. Kancelář jako z devadesátých let.
- *Dveře na chodbu:* kdo je zaškolený, ale nikdy si nevyzvedl onboardingový balíček, toho Ludmila u dveří zastaví a balíček mu vydá („Bez balíčku nejste onboardovaný, jste jen… boardovaný.“). Jen jednou, druhý balíček nedostane.
- *Stůl paní Zahořklé:* v šuplíku je schovaná čokoláda. Dá se vzít jen v době oběda, když Ludmila není v místnosti.
- *Starý počítač* (Windows 98): v archivu je loňský report, který zkrátí psaní na 20 minut. Dá se tu i přečíst zápis z porady 2003 nebo zahrát Hledání min. Ve vedlejším questu „Obchodník s deštěm“ se na něm dělá test „Práce ve výškách (BOZP)“.
- *Kávovar „POUZE PRO HR“:* lepší káva než v kuchyňce. Když se díváš, Ludmila si hlasitě odkašle.
- *Nástěnka:* oznámení o povinném teambuildingu, hledaná sešívačka a týdenní menu („zdravá středa“).
- *Bedna s nářadím* se tu objeví až s údržbářem Navrátilem (quest 3, oprava počítače). Dřív tu není.
- *Certifikát ISO 9001* z roku 1998, plakát „KVALITA je naše priorita (1994)“ a prázdný stůl pro kolegu, který nenastoupil od roku 2021.

### 2. patro – front office

**Front office**
Výtah ústí přímo sem. Široká kancelář plná lidí (posouvá se kamera) a hráčovo pracoviště. Zleva doprava: fíkus a barel s vodou, hráčův stůl, stoly Šárky, Franty a Zdeňka, výtah, tiskárna, tabule, stůl Richarda Rejča a volný stůl s fotbálkem, okno, stůl Báry, automat na sladkosti, dveře do kuchyňky, gauč, stoly Jitky a Radima a úplně vpravo **prosklená kukaň vedoucího** se žaluziemi a dveřmi.
- *Tvůj počítač:* chce heslo, které hráč nezná. Výchozí heslo nováčků je „lopata“. Po prvním přihlášení už heslo nechce. Na ploše je soubor **onboarding.mp4**. Poté, co ředitel zadá report, dostane počítač modrou smrt („Kontaktujte IT. IT nekontaktujte.“).
- *Pevná linka* na stole vedle monitoru: samostatný předmět, kterého si hráč musí všimnout. Volat jde na IT helpdesk (linka 4711) a do pizzerie Bit & Byte. Volba **„Zavolat do květinářství Kytka do 60 minut“** se objeví jen ve správné fázi questu s modrou smrtí (po přijetí Kájovy sázky, dokud není počítač spravený a skříň vybraná).
- *Pizza:* do 16:00 si ji hráč může objednat pro sebe (180 Kč, platí se předem; bez peněz pizzerie zavěsí). Za hodinu leží na pultu recepce, odkud si ji vezme do inventáře. Kliknutím ji sní a energie je na maximu. Nevyzvednutá pizza přes noc zmizí. Objednat jde nejvýš jednou za tři odehrané dny (jinak „kurýr na vaši adresu nemá čas“), po 16:00 pizzerie nerozváží.
- *Automat na sladkosti* (vedle dveří do kuchyňky): tyčinka za 25 Kč se zasekne, po třech ranách vypadnou dvě. Když automatem zatřeseš, vypadne lísteček „Vidím tě. — Údržba“.
- *Kukaň vedoucího:* přes sklo je vidět Dušan, jak se tváří zaneprázdněně. Když ho hráč otravuje, zatáhne na hodinu žaluzie.
- *Stoly kolegů:* Franta (proteinový šejkr a diář plný „schůzek s klienty“) sedí hned vedle hráče, dál Šárka, Zdeněk, Bára, Jitka a Radim. Kolegové sedí u počítačů zády k hráči. Každý stůl má počítač s vlastním heslem. Židle všude stojí před stolem, u obrazovky.
- *Tiskárna:* bliká, zasekává se a „tiskne jen tehdy, když se nedíváš“.
- *Flipchart* s Q3 cíli a *tabule* s koláčovým grafem „Kam míříme“ (Synergie, Value a ještě jednou Synergie, dohromady 115 %).
- *Stůl Richarda Rejča* (obchodník, hraje pasiáns, vizitky „Senior Sales Rainmaker“) a *volný stůl* po kolegovi, který „odešel za novou výzvou“.
- *Stolní fotbálek* („BENEFIT“) a nad ním *kamera*: obraz jde živě Dušanovi do kukaně, aby měl jistotu, že v pracovní době nikdo nehraje. Míček má zamčený v šuplíku. Hrát se nedá.
- *Barel s vodou* a *firemní fíkus Bohouš*, který žíznivě vadne. Zalitý fíkus srazí vztek na nulu (jednou). Od začátku hlavního questu 4 je barel prázdný, dokud ho hráč nevymění (vedlejší quest „Obchodník s deštěm“).
- *Gauč:* krátký odpočinek, „nikdo si nevšiml. Doufáš.“

**Kukaň vedoucího front office**
Dušanova prosklená kancelář. Diplom „Manažer roku“ (nominace: Dušan, porota: Dušan), tabule „FEEDBACK: 1. dávat, 2. dávat víc, 3. viz bod 1“, plakát „DELEGUJ – kdo deleguje, nechybuje“, pohovka na „growth session“ a telefon, který zvoní vždycky přesně ve chvíli, kdy po Dušanovi někdo něco chce.

**Kuchyňka** (dveře „KUCHYŇKA“ přímo z front office)
- *Myčka* s hrnky „Nejlepší zaměstnanec“ (když hráč nemá hrnek ani kafe, vezme si další), *kávovar* (espresso s sebou nebo na místě za 20 Kč, „cappuccino bez mléka“; kafe pro quest jde i bez peněz na firemní kartu IT, která visí u kávovaru na provázku), *lednice* s výhrůžným lístečkem, *mikrovlnka* a firemní ovoce.
- *Lednice* je i místo, kde má Ludmila oběd: krabička „L. ZAHOŘKLÁ – NESAHAT. Řízky mám spočítané.“ Vzít se dá jen v questu s Bobanem a jen když Ludmila není v kuchyňce. Krádež si hra pamatuje.

**Sklad vody** (dveře „SKLAD VODY“ z kuchyňky, odemknou se s vedlejším questem „Obchodník s deštěm“)
Vlhko, ticho a kap… kap… Stoh prázdných barelů, kohoutek, ze kterého voda od rána jen kape, plakát „PIJTE VODU – 8 sklenic denně (z barelu na FO)“ a polička s hrnky otočenými dnem vzhůru (jeden se občas zachvěje; „Pod každým je… nic. Nedívejte se tam.“). Správce **pan Česílko** (vodník) tu stojí u kohoutku a z šosu mu kape.

### 3. patro – zasedací

**Chodba**
Zleva: růžové dveře **POHODA ☺** s kytkou, výtah, **prosklená stěna** a skleněné dveře do zasedací místnosti, hodiny a nástěnka s rozvrhem porad. Přes sklo je vidět, kdo je uvnitř a co tam dělá. Je tu lavička „pro ty, kdo přišli pozdě a bojí se vejít“.

**Místnost pohody**
Pastelová místnost happiness manažerky: růžová „pohovka štěstí“ („kdo si na ni sedne, musí se usmívat, stojí to v řádu místnosti“), plakáty „KAŽDÝ DEN je příležitost (povinná)“ a „ÚSMĚV je zdarma (prémie ne)“, umělá kytka („živá by se tu stresovala“) a barel s vodou, ve které plave okurka od března. Dvouhodinový pohovor plný motivačních citátů („Když ti život dá citróny, udělej z nich KPI.“) srazí vztek o polovinu, jednou denně.

**Zasedací místnost**
Stůl pro dvanáct lidí („sedí tu čtyři a mluví jeden“), flipchart s grafem, který roste, projektor se slajdem podle typu porady, barel s vodou (od hlavního questu 4 prázdný jako ten na front office) a **videokonference** s IT, na které od března svítí „Nelze se připojit“. Kdo sem v den porady přijde jako úplně první (ještě než dorazí kdokoli z kolegů), má v devět vztek −2 místo +1.

### 4. patro – účtárna
Karta sem hráče nepustí, dokud mu patro neodblokuje někdo, kdo ví, kde účetní sedí (recepční Dana, údržbář Navrátil, Ludmila nebo Vendula). Po vstupu: „Sakra, tady snad někdo obědval tresku nebo co… to je smrad.“
- Oddělení, které má v účtech naprostý bordel. Celou zadní stěnu zabírají **regály se šanony** („FAKTURY 2003–2009“, „FAKTURY – ???“, „ÚČTENKY“ a nejplnější „NEZAÚČTOVÁNO“), k horním šanonům vedou **dřevěné schůdky** s cedulkou „NESTOUPAT – BOZP“. Mezi regály rachotí **děrnoštítkový počítač** „MZDY · 1974“ (točí se pásky, blikají kontrolky, čtečka polyká štítky), na kterém se jednou za kvartál přepočítávají mzdy. U zdi krabice „ÚČTENKY 2019 – ZAÚČTOVAT DO 2020“, certifikát „Rok bez jediné chyby – 1997“ a plakát „PŘESNOST NA HALÉŘ“.
- **Po celé podlaze se válejí archy papírů a účtenky** (účtenka z benzinky z roku 2014 s otázkou „SCHVÁLENO?“, faktura od neexistující firmy proplacená třikrát).
- Tři účetní (Marcela, Jiřina, Hana) v sukních, bílých košilích, lodičkách a s brýlemi **sedí u počítačů zády k hráči a hekticky pracují**: zběsile buší do klávesnic, cukají hlavou a nad nimi létají papíry. Na stolech dětská počítadla a kalkulačky s páskou. „Děláme strašně důležitou práci, běžte za Bobanem.“
- Vpravo ve zdi je velký **bankovní trezor** (kulaté ocelové dveře s kolem) a vedle něj **oční skener** „IRIS ID“. Trezor povede do samostatné místnosti, zatím je ale zamčený: kolo se nepohne a skener hlásí „SÍTNICE NEROZPOZNÁNA“. Místnost za trezorem ani vedlejší úkol na otevření zatím nejsou hotové.
- **Boban** (taky sedí u počítače a pracuje), jediný muž v kolektivu, pátým rokem. Rostou mu prsa a sladil se mu cyklus s Jiřinou. Na stole hromada 5 482 faktur a hrnek čaje, ze kterého místo sáčku visí šňůrka od tamponu.

### 5. patro – vedení společnosti

**Předsíň ředitele**
Výtah ústí rovnou do předsíně. Úplně vlevo jsou dveře do boardu, vedle nich výtah, uprostřed stůl asistentky Venduly, dřevěná šatní skříň a vpravo dveře do ředitelny („ING. VRÁNA“) s kávovarem vedení. V přesčasu (od 16:45) jsou dveře do ředitelny zamčené („Po 16:45 se vedení nezastihne.“).
- *Stůl asistentky:* v šuplíku je klíček od její skříně. Prohledat se dá jen, když Vendula není v předsíni.
- *Skříň asistentky:* dřevěná dvoukřídlá, vlevo od ní stojí lodičky, kabelka a psaníčko. Uvnitř visí oblečky, které firemní dress code nezná, plyšový jednorožec a… to, co chce Kája (pravá podprsenka).
- *Pohovka pro čekající* s časopisy „Golf Revue“ z roku 2016, zarámované **firemní hodnoty** „SÍLA · DISCIPLÍNA · CÍLEVĚDOMOST · PROFIT“ (někdo připsal tužkou „Lidi?“ a někdo jiný to vygumoval) a ředitelův kalendář (golf, golf, porada o golfu).

- *Dveře BOARD MEMBERS* vlevo od výtahu, honosné jako vchod do maharádžova paláce: mramorový portál se zlatým lomeným obloukem s cípy, kamenná mřížka, přes kterou bliká barevné světlo z večírku, dvoukřídlé dveře s lotosy a mosaznými cvočky, nahoře zlatá kopule, po stranách lucerny a před dveřmi červený koberec. Zamčené („Zevnitř duní hudba a cinkají skleničky.“), dokud hráč v hlavním questu 4 nevyzvedne z tiskárny čínský manuál.

**Board** (vlevo od výtahu v předsíni ředitele; dveře zpátky do předsíně jsou na pravém konci místnosti)
Kancelář vedení vypadá jako pánský klub. Při prvním vstupu: „Tak tady sedí board. Taneční tyč, bar, kulečník… a na stolku cukr. Hodně cukru.“ Tlumené světlo, z repráků duní basy.
- *Pódium s taneční tyčí* („prostor pro kreativní prezentace“, inventární číslo 0001) a *reflektory*, jejichž barevné kužely se pomalu kývají.
- *Bar* s policí lahví a **barmanem Ivem** („Bar je jen pro board. Ty nejsi board. Ale dívat se můžeš.“), *kulečník*, neon „BOARD“, certifikát „EU Diversity Compliance 2026 ✔“ („Všechny podmínky splnila jedna osoba. Board tomu říká efektivita.“).
- *Skleněný stolek* s bílými čarami a srolovanou bankovkou („Cukr k inovacím.“). Členové boardu k němu chodí a „šňupají“.
- *Sněžné dělo* se zásobníkem „CUKR“. Připojený pytel s bílým práškem („asi cukr“) už došel. V hlavním questu 4 ho hráč naplní (pytel „cukru“ od Kouřila nebo pytel sypání od Ramba) a v celé kanceláři začne sněžit (viz hlavní quest 4).
- *Pařba:* ten den sněží „cukr“ přes celou kancelář a dělo chrlí vánici. Členové boardu běhají po kanceláři, chvílemi se plazí po zemi, šňupají a pokřikují („SNĚŽÍ! BONUSY!“, „KPI!!!“, „Disrupce!“).
- *Ráno po pařbě* (jen ten jeden den): všude „cukr“, svršky, dilda, anální kolíky, vakuové pumpy, strapony a prázdné lahve. Bar i police s lahvemi jsou vypité. Boarďáci spí ve spodním prádle na koberci (Holub s kravatou na holém krku), barman spí u baru s utěrkou přes obličej. Jediná, kdo se baví, je velmi spokojená Vlasta („To byla pařba!“).
- *Stoly* CFO, CMO, CTO a CSO (zadní řada) a *stůl Vlasty* v levém rohu (Vlasta sedí bokem, zleva): dilda, anální kolíky, bičík a stolní kalendář s fotkami trans modelek. Po překladu manuálu si z něj hráč vezme dojicí zařízení (vakuovou pumpu).
- Členové boardu z kanceláře nikdy neodcházejí (Sýkorová a Holub jen v pátek na poradu vyššího managementu). Po půlhodinách se přesouvají mezi svým stolem, barem, kulečníkem a stolkem.

**Kancelář ředitele**
Vpravo jsou **prosklené dveře na heliport** (přes sklo je vidět vrtulník). Ředitel tam nikoho nepustí („Na heliport? Tam nesmí ani asistentka. Ani já, když fouká.“).
Ředitel tu opravdu hraje **minigolf na koberci**: přes perský koberec je natažená umělá dráha s jamkou „Q3“ a on s holí v ruce pateuje, míček kvartálně míjí jamku. Míček se po dráze kutálí, i když tu ředitel zrovna není; hráč pak poznamená: „Ředitel Vrána puttuje, i když není zrovna v kanclu.“ Kolem mahagonový stůl, kožená pohovka na „zpětnou vazbu“, knihovna, ve které jsou „jen hřbety nalepené na desce“, a fotka ředitele s golfovou holí.

### 6. patro – marketing

**Zatím nepřístupné:** čtečka ve výtahu hráče do 6. patra nepustí („MARKETING – JEN PRO KREATIVNÍ TÝM“. Tvoje karta je na to moc korporátní.). Kdy a jak se marketing zpřístupní, zatím není rozhodnuté (otevřený bod).

**Marketing** (dog friendly)
Světlý open space generace Z s dřevěnou podlahou. Firma musí být dog friendly, jinak by do marketingu prý nikoho nenabrala, takže po patře pobíhají psi a všude je chaos, smrad a hovínka. Při prvním vstupu: „*nakrčí nos* Tady to voní jako psí útulek s wi-fi.“
- *Neon „GOOD VIBES ONLY“* (stál víc než roční rozpočet na mýdlo na záchodech), *tabule* s kampaní #CorporaCore (cíl: virál, rozpočet: 0 Kč, deadline: včera), plakát „BRAND je pocit. KPI taky.“ a cedule „DOG FRIENDLY ZONE“.
- *Stůl marketingu* se čtyřiceti sedmi stejnými verzemi loga, *ring light* s mobilem, dva *sedací vaky*, *pelíšek* s miskou s logem Corpory a monstera.
- *Psí hovínka:* tři na podlaze, prozkoumat se dá jedno – „Korporátní shit.“
- *Psi:* corgi **Pixel** (Matyášův, pobíhá po celém patře; je tu, jen když je tu Matyáš), francouzský buldoček **Pepa** (Stelin, pomalu se šourá; jen když je tu Stela) a zlatý retrívr **KPI** (firemní pes, sedí u pelíšku a upřeně kouká – „Vypadá, že něco chce.“). Psi se dají kliknout i za běhu, popisky se střídají.
- Zvuk: kromě klávesnic občas štěkne pes (jednou nebo dvakrát po sobě).
- **Otevřený bod:** vedlejší úkol „pes něco chce“ (zjistit co a splnit mu to) zatím není. KPI je pro něj připravený háček.

### Střecha

**Střecha** (heliport; nahoru jen plošinou umývačů oken)
Nad městem: obloha, panorama, nízká atika. Uprostřed **heliport** s firemním vrtulníkem CORPORA („Ředitel s ním letos letěl dvakrát na golf. Pokaždé do vedlejší ulice.“), vpravo velká **nádrž na šedou vodu** („NEPITNÁ“) se žebříkem a kohoutem, všude **holubi** a holubí trus („Výhled na celé město. A na holubí trus. Hlavně na holubí trus.“). Prosklené dveře do ředitelny jsou zamčené, dolů se jezdí plošinou. Zvuk: vítr a vrkání holubů.

### −1 Suterén – IT

**Chodba před IT kanceláří**
Šero, beton, pavučiny v rozích a blikající zářivky. Zleva doprava: výtah, koš u zdi, dveře **ÚKLID** (zamčené, klíč má Božena), vyškrábaný nápis „Nechť tě Síla provází“ se světelným mečem, dveře **ÚDRŽBA** (zamčené, viz níž), krabice se starými grafickými kartami a kabely („NEVYHAZOVAT – K.“), cedule „POZOR – OBJEKT STŘEŽEN VYSAVAČEM“, **dveře do IT** („NEKLEPAT. NAPIŠTE TICKET.“) se skenerem, hranaté potrubí vzduchotechniky, které vede ze stropu kolenem do zdi, a truhlík s mexickými kaktusy.
- *Obličejový skener:* hráčův obličej nepozná („Zaměstnanec? Nepravděpodobné.“), kartu nebere („od roku 2015“), ředitelský výraz odmítne („Ředitel do sklepa nesmí“). Fotku šéfa IT ale pustí: hráč ji vybere v inventáři a použije na skener.
- *Kamery* (jedna s PIR čidlem, další vykukuje z kaktusů), *robotický vysavač* s „minou“ z kartonu, který jezdí sem a tam, a hučící *vzduchotechnika*.
- Po zapálení kartonu ve vyústění šachty jsou **dveře do IT po celý ten den otevřené** a valí se z nich kouř.

**IT oddělení**
Kancelář bez oken a pořádný bordel. Sedí tu vedoucí IT Radek Šváb a čtyři ajťáci, většinu práce za ně dělá AI. Dveře z chodby vedou doprostřed místnosti: vlevo je gauč, Švábův a Kájův stůl, tabule ze sprintu, vitrína a pingpong; hned vpravo od dveří skříň s bazalkou (u ní Vítek), dál Mirkův stůl, serverovna a v rohu těžební rig se Samem.
- *Těžební rig:* dvacet grafických karet těží bitcoiny za firemní elektřinu („vytápění suterénu“).
- *Skříň s fialovým světlem* a cedulkou „BAZALKA“. Bazalka takhle nevoní.
- *Hřbitov staré techniky:* CRT monitory a počítač s nálepkou „Stážista č. 7 – nevyhazovat“.
- Monitory, sedm krabic od pizzy (v jedné je pizza, nikdo neví ve které) a koš přetékající plechovkami a kabely.
- Ponožka na gauči a druhá pod stolem vedoucího IT.
- *Pingpongový stůl:* síťka je z ethernetového kabelu. Jedna hra s Mirkem za den (Mirek se u každého bodu ptá AI).
- *Plakát Star Wars* s podpisem „Kája, 1999, fronta na premiéru“, „pojištěný líp než servery“, a plakát „NEPTEJ SE (ale napiš ticket)“.
- *Tabule ze sprintu* přestěhovaná z front office („SPRINT 47 – refaktor refaktoru – meeting o meetinzích – DEADLINE: VČERA“).
- *Serverovna* v rohu: servery „PROD-02“ a „AI – NEVYPÍNAT“ a mezi nimi **basy piva** („chlazení serverů“ na faktuře).
- *Vitrína trofejí IT* („Síň slávy IT“): kšiltovka s logem, sluchátka, trofej z turnaje ve fotbálku, vstupenka na vánoční večírek 2019, reklamní flashka, diplom „za účast na teambuildingu“, klávesnice, do které ředitel vylil kafe, myš z roku 1998, poslední funkční toner a místo „REZERVOVÁNO – SÁZKA S ÚČTÁRNOU“. Po Kájově obchodu v něm visí podprsenka s cedulkou „V. 2026 (údajně)“.

**Údržba – Navrátilova dílna** (dveře „ÚDRŽBA“ z chodby před IT)
Normálně zamčeno („ÚDRŽBA – nepovolaným vstup zakázán. Povolaným taky.“). V questu 3, dokud Navrátil opravuje počítač na personálním (od zadání questu do chvíle, kdy IT požádá o zářivku), visí na dveřích papírek „Jsem na personálním – Navrátil“ a po kliknutí: „Zamčeno. Na dveřích visí papírek: ‚Jsem na personálním – Navrátil‘.“ Odemkne se až v questu 3, když IT potřebuje zářivku. Pak jsou dveře otevřené dokořán. Dřív se dá Navrátil potkat jen v kuřárně (každou celou hodinu) nebo na obědě v kantýně.
Tři kovové dílenské regály (plechovky barvy, klubka kabelů, kufry s nářadím, izolepa, sklenice se šroubky); na tom vpravo prázdná krabice „ZÁŘIVKY“. Kalendář s auty a slečnami z roku 2019, cedule „ZÁKAZ KOUŘENÍ“ s plným popelníkem pod ní. Na stole Navrátilův počítač (heslo „lakatos67“), který je beznadějně zavirovaný: vyskakují chybová hlášení a po liště se procházejí tanečnice. Hned vedle na stole rachotí jehličková tiskárna.
- *Ponk s nářadím:* svěrák, rozebraný zdroj a pájka, nad ním děrovaná deska s kladivem, klíči, pilkou a kleštěmi. Šroubovák chybí, zbyl po něm jen obrys fixou.
- *Prosklená lednice narvaná pivem* s cedulkou „CHLAZENÍ ZÁŘIVEK“ (zářivky v ní nejsou) a vedle tři prázdné **basy piva** na sobě „pro případ zálohy“.
- *Harampádí:* paleta, pneumatiky se starým větrákem, dopravní kužel, převrácená kancelářská židle, krabice „VÁNOCE 2009“ s prasklým monitorem, plechovky barvy. Všechno „se ještě může hodit“. K tomu stůl, rozbité počítače „na díly“ a bedna s nářadím „NESAHAT – NAVRÁTIL“.

**Úklidová komora**
Regály s čisticími prostředky, kbelík a krabice **ztráty a nálezy** s věcmi z vánočního večírku 2019. Je zamčená; klíč půjčí uklízečka Božena (za kafe). Ptát se Boženy na krabici jde až poté, co ji hráč v komoře viděl. Ke klíči to potřeba není. Odemyká se tak, že hráč klíč vybere v inventáři a použije na dveře.

---

## Postavy

**Kuřáci** (interní vlastnost, v UI se nezobrazuje; ovlivňuje Smraďocha a pauzy na cigaretu): Ing. Kouřil, údržbář Navrátil, Zdeněk, ajťák Sam, ajťák Kája, uklízečka Božena, účetní Marcela a Jiřina a Mgr. Holub. Všichni ostatní jsou nekuřáci. Na Smraďocha si s vlastní hláškou stěžují Ludmila, Dana, Vendula, Franta, Jitka, Šárka, happiness manažerka a Bára.

### Hráč
**Nováček na front office**, jméno si hráč zadá sám (výchozí *José Ernando*). Je to obyčejný člověk v neobyčejně absurdní firmě a své okolí komentuje s ironickým nadhledem.

### Ludmila Zahořklá – HR recruiter
Kolem padesáti, unavená, byrokratická a sarkastická. Ve firmě je 27 let a „přežila čtyři ředitele, tři fúze a jednu digitální transformaci“. Vede vstupní dotazník.
- *Fráze:* „*vzdychne si*“, „No super…“, „Typické.“, „Zapíšu si to.“
- *Rutina:* 8–12 HR, 12–13 oběd v kuchyňce („Na obědě nejsem personální oddělení. Jsem jen žena s řízkem.“), od 13 zase HR.
- *Skrytá stránka:* když jí vrátíš ukradenou čokoládu, poprvé za 27 let roztaje.

### Recepční Dana
Milá, trochu ironická a „monitoruje vstupní prostory“. Na recepci je 12 let a „ještě se rozkoukává“. Nováčka pošle na personální a později dává rady (kde je ředitel, kuchyňka, kuřárna).

### Dušan – vedoucí front office
Hráčův přímý nadřízený. Nosí bílé sako a vyčesanou patku, aby si ho nikdo nespletl s nováčkem. Arogantní, sebejistý a vůbec netuší, co firma dělá, ale považuje se za skvělého manažera. „Dává zpětnou vazbu, briefinguje a menežuje.“ Mluví falešně familiérně („Jsme jedna velká rodina. Rodina, která dodává value.“) a všechno deleguje („Deleguju, tedy jsem.“). Vede porady. Když po něm někdo něco chce, zazvoní mu telefon a zatáhne žaluzie. Na páteční poradu vedení zvaný není, ale postává u skla a tváří se, že čeká na vhodný moment.

### Franta – senior specialista front office
Má hráče zaškolit, ale nemá z toho nic, tak to neudělá („Čas jsou peníze, kámo.“). Dvakrát denně má „schůzku s klientem“, ve skutečnosti chodí do fitka naproti, proto bývá mezi desátou a půl dvanáctou a mezi druhou a půl čtvrtou pryč. Na lichotku o postavě roztaje (volba se nabídne, až když hráč o fitku ví). Všichni mu tu říkají **Fandor** („To se nevysvětluje, to se cítí.“), jméno se ale nemění.

### Kolegové z front office: Jitka, Radim, Šárka, Zdeněk
Nikdo z nich hráče nezaškolí, každý má svůj důvod. Jitka „má hovor“ (na lince nikdo není). Radim dělá uzávěrku za březen, která mu nesedí o tři koruny. Šárka je tu „taky nová“, čtvrtým rokem, a pořád čeká, až ji Franta zaškolí. Zdeňkovi schvalují popis pracovní pozice od roku 2011, takže zaškolení „není jeho agenda“.

### Ředitel Vrána
Šéf se svou vlastní logikou. Mluví v buzzwordech („Synergie!“), chce, aby v reportu „všechno rostlo, i to, co klesá“, hraje golf („to je taky networking“), v kanceláři minigolf („Každý pat je rozhodnutí. Každá jamka je kvartál.“) a cizí práci si přivlastňuje. Na stížnost na nefunkční počítač (nabízí se, až když ji hráč opravdu zažil) odpoví „Co jsem právě říkal? Synergie!“. Reporty nečte, kouká jen na barvy grafů.

### Radek Šváb – vedoucí IT
Šéf IT a zároveň člen vyššího managementu (dřív to byl „ajťák Ondra“, postavy jsou sloučené). Vypadá jako na portrétu zaměstnance měsíce na recepci: krátké tmavé vlasy, brýle, tmavá košile, a k tomu sluchátka. Tři monitory, cedulka „NEPTEJ SE“. Sedí ve sklepě („Nepotřebujem okna. Svět je v monitoru.“), nahoru jezdí jen v pátek na poradu vyššího managementu (8:54–10:30, „služební cesta“). Dělá „eskalace a strategii“: bez ticketu hráče pošle za klukama na first level support, s ticketem chce ještě kafe, „ani on, ani tvůj počítač“ bez něj nefunguje, a pak to spraví vzdáleně. Na oběd chodí v 11:59, aby měl nejlepší místo u mikrovlnky („Na obědě nejsem IT. Jsem jen chlap s gulášem.“).

### Ajťák Kája – IT podpora, 2. linie
Culík, brýle a vitrína trofejí IT (rozlitá klávesnice, myš z roku 1998, trofej z fotbálku…). Jako jediný je ochotný jít nahoru osobně, ale jen za protislužbu: **podprsenku asistentky ředitele** („Do vitríny. Je to sázka. Neptej se.“). Sázku musí hráč výslovně přijmout („Dobře. Seženu ji.“). Kdo ho nahlásí, pro toho bude navždy „udavač“. Během první opravy počítače zůstávají Kája i vedoucí IT Šváb v IT až do 20:00.

### Ajťák Mirek – operátor AI
Všechno přeposílá AI („AI říká, ať se zeptáš AI.“). Má plný úvazek, protože „kontroluje, jestli AI kontrolovala“. Nevědomky prozradí, že skener zná šéfa IT líp než ajťáky.

### Asistentka Vendula – asistentka ředitele
Strážkyně předsíně v 5. patře. Je přísná, sebevědomá a „ví, kdo co bere z kuchyňky“. Nosí bordó halenku s výstřihem, úzkou sukni nad kolena a tmavé punčochy s podvazky, které vykukují zpod lemu. Většinu hodiny sedí u počítače, mezitím zalévá kytku, dělá si kafe, upravuje se u skříně nebo rovná polštáře na pohovce. Bez karty nikoho nepustí. Na oběd chodí ve dvanáct a ráda zdůrazňuje, že skříň má zamčenou. Za dvanáct let jí nikdo neposlal ani kaktus. Když jí někdo objedná květiny, jde si pro ně na půl hodiny na recepci a předsíň zůstane bez dozoru. Kdo ji osobně požádá o podprsenku, toho do deseti minut vyhodí Ludmila.

### Uklízečka Božena – úklid
Starší, robustní a nic ji nepřekvapí („Od doby, kdy tu byl ještě koberec. Koberec odešel. Já zůstala.“). Nosí mop a kde stojí, tam vytírá (při rozhovoru přestane). Obchází budovu (komora, kuchyňka, recepce, sklep, front office) a hlídá ztráty a nálezy. Když se jí hráč přizná, pro koho to je, řekne mu, že jedna podprsenka je ve ztrátách a nálezech v úklidové komoře, a klíč mu půjčí za kafe: „Klíče vám půjčím, ale nejdřív mi doneste kafe. Od rána tady vytírám a všichni po mně akorát šlapou.“ Dokud běží Kájova sázka, je celý den na chodbě před IT. Volba „Hledám… podprsenku“ se nabídne, až když hráč Kájovu sázku přijme.

### Údržbář Navrátil – údržba budovy a opravy
Montérky, knír, pupek. Starý harcovník, který „pracuje tu od dob státní tiskárny“ a tiskárny nesnáší. Má plno klíčů, „protože nikdo nic nezamyká“. Opravuje budovu i počítače („Vím přesně, co tomu je – je to rozbitý.“) a na počítač z personálního nedá dopustit („procesor 486, GeForce 2 a SoundBlaster – tomuhle ti kluci dole nerozumí“). Tiskárnu opraví kopnutím „z levé strany, na úrovni loga“.
- *Rutina:* od 7:00 v dílně v suterénu, každou celou hodinu na cígo do kuřárny (tam pouští drby, třeba o tom, co ředitel na reportech chce vidět), v poledne oběd v kantýně, v 18:00 zamyká budovu. Během questu 3 opravuje starý počítač na personálním.
- Kouří, ale jen když se nedívá Ludmila. Na cigaretě si postěžuje a podle toho, jak hráč reaguje, se vztah posune o −1 až +1. Pak hráči vždycky půjčí nářadí z bedny.

### Boban a účetní Marcela, Jiřina a Hana
Účtárna ve 4. patře. Účetní „dělají strašně důležitou práci“ a všechno posílají za Bobanem. Dokud hráč nebyl v účtárně, mají jen jednu volbu „Jak se máte?“ s odpovědí „Buzzy.“ (třeba když je potká v kuchyňce nebo v kuřárně). Boban je pátým rokem jediný muž v kolektivu a za jídlo udělá cokoliv, třeba i přednostní proplacení faktury. Ludmilin domácí řízek mu chutná nejvíc, na tresku je háklivý.

### Ajťák Sam a ajťák Vítek
Sam dělá „infrastrukturu“, tedy těží bitcoiny („Elektřinu platí firma, teplo má sklep, zisk mám já. Synergie.“). Vítek dělá „botaniku“ ve skříni s fialovým světlem („Jsou citlivé na stres.“). Počítač hráči nespraví ani jeden.

### Board: Ing. Sýkorová (CFO), Mgr. Holub (CSO), Mgr. Pávová (CMO), Ing. Bitner (CTO) a Vlasta
Sedí v kanceláři boardu v 5. patře a nevycházejí z ní. Sýkorová a Holub chodí jen v pátek od devíti na „poradu vyššího managementu“, kam chodí i vedoucí IT Radek Šváb (jinak sedí v IT ve sklepě). S hráčem se nebaví („Teď ne. Sestavujeme KPIs.“, „Jestli jdete kvůli diverzitě, ta sedí támhle.“).

### Vlasta – ředitelka pro diverzitu a inkluzi
Asiatka, černá, trans a lesba, „čtyři kvóty v jedné osobě“. O sobě mluví ve středním rodě („Vlasta je to. Pátá kvóta zadarmo.“, „Slíbilo jsem to.“), barman hráče upozorní, ať se nesplete. Firma Vlastu prezentuje jako splnění evropských nařízení o genderové a etnické vyváženosti. Hlasovat nesmí („abych nezkreslilo výsledky“), ale ve výroční zprávě stojí vždycky uprostřed. Nudí se, a tak se jako jediná z boardu s hráčem baví: o své pozici, o absurdních směrnicích (inkluzivní oslovování, školení „Diverzita za 15 minut“, které trvá čtyři hodiny, kvóty na obrázky v PowerPointu) a o svém původu (z Ostravy, máma z Kantonu; v boardu říká, že z Číny, „v prezentacích to zní líp“). Čínský manuál ke kravám přeloží, ale až za „vzrůšo“ (sněžné dělo), a půjčí hráči dojicí zařízení.

### Skladník Rambo
Jediný skladník, kterého robotizace nepropustila („Přežil jsem. Jako Rambo.“). Svaly, dlouhé vlasy, rudá čelenka a tílko. Ví heslo na terminál skladu. Na tajňačku provozuje „dropshitting“: kupuje shit z Číny a prodává ho s desetinásobnou marží. Hráči dá zadarmo pytel sypání do sněžného děla.

### Barman Ivo
Stojí za barem v boardu a leští skleničky. Board pije whisky, šampaňské a „cukr“. Poradí hráči, že Vlasta má rádo sněžné dělo a že náplň sežene Kouřil. Ráno po pařbě spí u vypitého baru.

### Radka Šťastná – happiness manažerka
Pastelová, neustále usměvavá a povinně pozitivní. Měří štěstí zaměstnanců dotazníkem („kdo ho nevyplní, je nešťastný, a to pak řešíme – dotazníkem“). Nikdo si nepamatuje, kdo ji na páteční poradě vyššího managementu navrhl. Sedí v místnosti pohody ve 3. patře (8:30–17:00, ve 12:00 obědvá v kantýně).

### Baristka Terka – kantýna
Stojí za výdejním pultem kantýny v 1. patře (7:30–16:45). Je „baristka“, i když kávovar jim vzali na personální („Jako firma bez strategie.“). Front office vydává obědy 12:00–12:30. Menu jede podle hospodářského cyklu: v pondělí expanze, v pátek krize („V pondělí zase rosteme.“). Prodává cigarety (140 Kč za krabičku). Pro Bobana dá zadarmo včerejší tresku, i mimo výdej obědů.

### Kreativka Bára – grafická designérka
Kreativní, veselá a vapuje mango („to je aromaterapie“). Dělá logo, které je kruh, a klient chce, aby byl „víc kulatý“. Prozradí korporátní barvy („dynamická modř a progresivní oranž“). Má ráda fíkus Bohouše.

### Ing. Kouřil – manažer kontinuity provozu
Věčný kuřák v kuřárně. Stojí tam celou pracovní dobu, kouří a vyfukuje kroužky. Nikdy nepracuje: „V roce 2009 jsem podal žádost o přidělení agendy. Odpověď zatím nepřišla.“ Ředitel ho chválí za stoprocentní docházku („Nikdy se nezeptal kam.“). Hráči dá zapalovač a dá si s ním cigaretu (vztek −1). Témata rozhovoru se odemykají postupně: každý herní den, kdy s ním hráč mluví, přibude jedno další, a jen když hráč vyslechl to předchozí (pořadí: Vy tu jste pořád? → A kdy pracujete? → Co na to vedení? → Nevadí vám ten kouř? → Kolik jich denně vykouříte? → Co jste dělal, než jste začal hlídat kontinuitu? → Nezkoušel jste někdy přestat?). Od druhého dne přibudou témata podle postupu (report pod ředitelovým jménem, Kalous & syn) a překouřenému hráči poradí. Zapalovač a společná cigareta jsou dostupné vždycky. Občas nabídne panáka (viz Alkohol). V hlavním questu 4 sežene za 1 000 Kč pytel „cukru“ do sněžného děla (vyzvednout až další den); levnější alternativu nemá („Tohle je trh, ne odbory.“) a pošle hráče za Rambem.

### Emil Bedna – manažer skladu
Stojí za stolem hned u vrat skladu (7:00–16:00) a pořád kouří (krávám to prý nevadí). Nesnáší obchodníky z front office, kteří prodávají zboží, které není na skladě. Na „lidi z boardu“ hraje, že všechno funguje podle procesu. Kuřák. Viz hlavní quest 4.

### Richard Rejčo – obchodník front office
Sedí u stolu uprostřed front office a hraje pasiáns („Simulace trhu. Karty jsou zákazníci, já jsem obchodník. Zatím vedou karty.“). Na vizitkách „Senior Sales Rainmaker“, tedy obchodník s deštěm („Naposledy pršelo v roce 2019.“). Patří k matadorům (Zdeňkova parta), chodí na porady. Nekuřák. Dává vedlejší quest „Obchodník s deštěm“.

### Pan Česílko – správce skladu vody
Vodník: zelená pleť i vlasy, červená čepice, zelený kabát, z šosu mu pořád kape a pod ním je loužička. Oficiálně „specialista pro kapalné procesy“ („Vodník je hanlivé označení.“). Hrnky na poličce jsou prý „jen hrnky z kuchyňky“. Ze skladu vody nikdy neodchází, je tam ve dne v noci. Prozradí, že „balená voda z hor“ je ve skutečnosti voda z Kohoutovických hor, tedy z kohoutku, a na barel jen nalepí „Horský pramen“.

### Umývači oken Láďa a Jarda
V montérkách a žlutých helmách se flákají u plošiny v servisní uličce. Budova má tisíc dvě stě oken, tempo postupně snížili ze tří oken denně na jedno a než umyjí poslední, mohou začít zase prvním. Firma zjistila, že pronajímat si je nemá smysl, tak je zaměstnala na plný úvazek. Láďa kouří.

### Marketing: Nela, Matyáš a Stela
Generace Z v 6. patře. Chodí později, odcházejí dřív a na porady nechodí („async“). Nejsou v žádné partě. Kouř nesnesou („Bro. Cigára? To je tak 2010.“).
- **Nela** – social media manažerka (9:30–16:00), stojí u ring lightu a natáčí psy na story. Corpora má na TikToku čtrnáct followerů: jedenáct botů a tři psi. Psa nemá, půjčuje si ho.
- **Matyáš** – content creator (10:00–15:30), rozvalený na sedacím vaku. Pixel je jeho. Porady pouští ze záznamu na dvojnásobnou rychlost: „A stejně stačí poslední věta. Tam je vždycky ‚takže to uděláš ty‘.“ Úklid po psech? „Paní Božena sem nechodí, prej má ve smlouvě jen lidi.“
- **Stela** – brand manažerka (9:00–16:30), sedí u stolu v „deep work“. Pepa je její a má zrovna mental health day. Zápach v patře je podle ní „organický obsah“. Je tu nejdéle z týmu (osm měsíců), dostala za to sukulent. Umřel.

---

## Questy

### Začátek: recepce, HR, front office

1. **Ohlas se na recepci.** Dokud to hráč neudělá, nikam ho nepustí: výtah má mrtvá tlačítka a u zadních dveří na něj Dana zavolá (zadní dveře jsou teď kvůli testování skladu odemčené hned od začátku). Dana zjistí, že nováček nemá kartičku, a odblokuje mu výtah jen do 1. patra.
2. **Vstupní pohovor u Ludmily** (1. patro, dveře PERSONÁLNÍ hned vedle výtahu). Vstupní dotazník a zaměstnanecká karta. Dokončení rozhovoru stojí nervy (vztek +1). Na konci si hráč může říct o **onboardingový balíček**: Ludmila na něj zapomněla, chvíli to zamlouvá („Onboarding není krabička. Onboarding je proces.“) a pak ho vydá. V inventáři se balíček kliknutím rozbalí na hrnek „Vítej“, Lexaurin „Vydrž to“ (kliknutím sníží vztek) a propisku. Karta pustí výtahem jen do některých pater: vedení v 5. patře je „pouze na pozvání“. Ludmila pošle hráče za vedoucím na front office.
3. **Seznam se s Dušanem** (2. patro, kukaň vpravo). Dušan hráče falešně srdečně přivítá, vysvětlí, kdy jsou porady, zavolá si Frantu a přikáže mu nováčka zaškolit. Franta řekne: „Běž si sednout na svoje místo, já za tebou dojdu.“

### Quest „Zaškolení“

Hráč si sedne k počítači, ten chce heslo a Franta nepřijde. Co se dá zkusit:
- **Franta** odpovídá vyhýbavě („Prostě děláš front office. To se poddá.“). Když hráč naléhá, řekne to narovinu: nic z toho nemá a jen mu to sežere čas.
- **Kolegové** mají výmluvy (viz postavy).
- **Dušan:** stěžovat si mu jde až poté, co Franta zaškolení na rovinu odmítl. Jakmile hráč začne vysvětlovat, zazvoní mu telefon, vyhodí ho zpátky na front a zatáhne žaluzie.
- **HR** (až poté, co Franta zaškolení na rovinu odmítl): Ludmila se rozčílí na celý front office, „eskaluje to“ a napíše Dušanovi e-mail. Nestane se nic, jen se o stupeň zhorší vztah s Dušanem.
- **Kdokoli v budově:** dokud quest běží, dá se každého zeptat, o čem ta práce vlastně je. Odpovědi jsou vyhýbavé: o hodnotách, o spokojenosti zákazníků, o profitu, „o bordelu“ (Božena), „o ticketech“ (Šváb).

**Drby.** Až poté, co hráče Franta odbyde (hráč zjistí, že ho Franta nezaškolí), je vyslechne při vstupu do kuchyňky nebo do kuřárny (8–18 h). Do té doby tam nikdo nedrbe; po odmítnutí se v úkolech objeví tip, že u kávovaru nebo za budovou se hráč o lidech dozví víc: paní Marcela a paní Jiřina z účtárny tam skutečně stojí (v dialogu se přepíná portrét podle toho, kdo mluví), proberou ředitele, Dušana a hlavně to, že **Franta schůzky s klienty finguje a chodí místo nich do fitka**. S tím se dá naložit čtyřmi způsoby:
- **Napráskat to na HR:** „Já to věděla! No jasný, přece by nezhubnul jen tak.“ Vztah s Ludmilou vyletí na maximum, se všemi na front office včetně Franty spadne na minimum. Franta pak hráče zaškolí, protože musí.
- **Napráskat to Dušanovi:** vztah s Frantou spadne na minimum, s Dušanem se o stupeň zlepší („To je ownership.“). Franta pak hráče zaškolí.
- **Zalichotit Frantovi** („Ty jsi teda vymakanej.“): vztah s Frantou se o stupeň zlepší a Franta všechno prozradí sám.
- **Říct mu, že o fitku víš:** Franta se lekne a prozradí totéž, ale vztah s ním spadne na minimum.

Ve všech případech se hráč dozví, že IT dává nováčkům výchozí heslo **„lopata“** a že na ploše je onboardingové video. Přihlásí se (od té chvíle už počítač heslo nechce) a spustí **onboarding.mp4**: „Školení o BOZP a požární bezpečnosti trvalo 2 hodiny.“ Herní čas se o dvě hodiny posune a quest končí.

**Když to hráč nestihne:** quest pokračuje další den, jen se každé ráno zvedne vztek. Čtvrtý den ráno si hráče zavolá Dušan, seřve ho, že nic nedělá a proč dávno něco neřekl (vztah −2), a heslo mu řekne sám.

### Quest „Report“

Hned po zaškolení zazvoní hráči na stole telefon. Volá Dušan: ředitel Vrána potřebuje report, Dušan na to „nemá kapacitu“, takže to má hráč vyřešit za něj. Tím se hráči odemkne 5. patro.

1. **Zajdi za ředitelem** (5. patro). Zadá čtvrtletní report do 17:00 (při zadání po 13:00 do druhého dne).
2. **Vrať se k počítači.** Najednou je na něm modrá smrt.
3. **Rozchoď počítač** – IT řetězec (viz níže).
4. **Napiš report** (1 h, s archivem z HR jen 20 min, s nepřátelským IT o 20 min víc).
5. **Vytiskni ho.** Tiskárna se zasekne v „zásobníku C“, takže je potřeba najít údržbáře Navrátila.
6. **Vyzvedni report** („ještě teplý, voní tonerem a úspěchem“).
7. **Odevzdej ho řediteli.** Hotovo, a můžeš jít domů hlavním vchodem. Odměna se vyplatí jednou (návrh): základ 500 Kč, +300 Kč za korporátní barvy, +200 Kč za loňská data. O bonusech rozhoduje stav reportu v okamžiku psaní.

### IT řetězec: modrá smrt
1. **Modrá obrazovka.** Restart nepomůže a počítač na IT nezavolá. Hráč si musí všimnout **pevné linky** na stole.
2. **Hlasový automat** („Centrum digitální podpory“) je obří strom zdvořile absurdních voleb. Každé zmáčknutí stojí minutu a trochu vzteku, z každé úrovně se dá vrátit hvězdičkou do hlavní nabídky a operátor (0) je „vyhrazen členům vedení“. Ukázky větví:
   - *hardware:* přítomné × nereagující × „jen v evidenci majetku“ zařízení. „Zařízení je přítomno, zapnuto, a přesto voláte.“ Popis zvuku („ticho, které je slyšet“ → HR). Upřesnění odstínu modré (královská, ocelová, dynamická korporátní = „to je brand“, se smutným smajlíkem).
   - *software:* e-maily („pro snížení počtu e-mailů zašlete e-mail“), platforma Corpora Synergy (sdílení na roadmapě 2027), operační systém („systém, který nic nehlásí, je zdravý systém“).
   - *přístupy:* obnova hesla vyžaduje heslo, nezaložený účet je „nezablokovatelný“, hlasové ověření pozná hráče jako „Sešívačku z HR“.
   - *jiný požadavek:* velmi urgentní požadavky jen s číslem ticketu, který přidělí operátor.
   K operátorovi vede jediná cesta: modrá obrazovka se smutným smajlíkem → „trvám na řešení“ → průzkum spokojenosti → eskalace dopadu → kritický dopad s potvrzením směrnice 412/2024. Pak automat hlásí „Vyčerpali jste všechny možnosti samoobsluhy. Jsme na vás hrdí.“ a nabídne už jen dvě možnosti: **9 – operátor**, nebo **zavěsit**. Fronta trvá 25 minut (+vztek). Pak automat vytáčí pracovníka podpory, ale **nikdo to nezvedne** („Pravděpodobná příčina: pracovní vytížení.“ V pozadí cinká pingpongový míček.). Požadavek se aspoň automaticky zaeviduje jako **ticket č. 4711** a automat dodá, že osobní návštěvy IT přijímá v suterénu. „Nepřijímá.“
3. **Dostat se do IT.** Dveře jsou zamčené a skener hráče nepozná. Dvě cesty:
   - **Fotka šéfa IT:** po prvním kliknutí na skener si vzpomenout na portrét Radka na zdi slávy v recepci, vzít fotku a přiložit ji ke skeneru („Vítejte, Radku. Máte 4 812 nevyřešených ticketů.“).
   - **Kouř ve ventilaci:** po prozkoumání vyústění šachty v uličce vytáhnout karton z kontejneru v kuřárně, vybrat ho v inventáři a použít na vyústění šachty, pak na něj stejně použít zapalovač (dá ho Ing. Kouřil v kuřárně). Ventilace „funguje obráceně, jako všechno v téhle firmě“, a kouř nasaje do sklepa. Ajťáci otevřou dveře a větrají (vztek +2). Na tohle řešení musí hráč přijít sám, hra ho k němu nenavádí.
4. **V IT se ti vysmějí** (vedoucí IT Šváb, Kája, Mirek a AI, suchým korporátně-ajťáckým humorem) a pošlou tě **restartovat počítač** (vztek +3, jednou). Že už jsi to zkoušel, ti nevěří („Uživatelé vždycky restartovali. Podle logů nikdy.“). Restart samozřejmě nepomůže. Na modré obrazovce jde „obyčejný“ restart zkusit jen jednou; kontakt na IT (linka 4711) se dá najít kdykoli.
5. **Podruhé v IT.** Nahoru pořád nikdo nejde. Řešení:
   - **Poctivě:** ticket + kafe (hrnek z myčky → kávovar) → Šváb to spraví vzdáleně.
   - **Kájův obchod:** donést mu podprsenku asistentky ředitele. Pak jde nahoru osobně a podprsenka skončí ve vitríně. Ajťáci věří, že je Vendulina, ať je odkudkoli. Zdroje:
     - *skříň asistentky (pravá):* když Vendula není v předsíni (oběd 12–13, nebo půlhodina u květin na recepci), vzít klíček ze šuplíku a skříň vybrat (vztek +2). Květiny objedná hráč **pevnou linkou** na svém stole (květinářství Kytka, zvolená hodina doručení). V úkolech se tip na linku objeví, až když hráč zjistí, že Vendula z předsíně jen tak neodejde; po objednávce je tam čas doručení;
     - *ztráty a nálezy (falešná):* Božena řekne, že jedna je v úklidové komoře, a za kafe půjčí klíč (hrnek z myčky → kávovar → kafe Boženě, dialogem nebo z inventáře; hrnek vrátí). Komoru hráč odemkne klíčem z inventáře a podprsenku si vezme z krabice sám. Při předání Kájovi si pomyslí „Sakra, doufám, že mi to sežerou…“ (vztek +5, ale nejvýš na 9/10).
   - **Nahlásit to na HR:** Ludmila zavolá šéfovi IT a počítač je hned spravený. IT tě ale nenávidí: oslovuje tě „udavači“ a při psaní reportu ti pustí povinné aktualizace (+20 min).
   - **Požádat asistentku osobně:** urazí se, zavolá Ludmilu a ta tě **vyhodí**. Konec hry.

### Quest „Velký obchodní případ“: Získat Frantův e-mail

Začíná ráno po dni, kdy hráč odevzdal report. Franta má ten den sick day („vylil se jak kytka“) a v budově není. Jakmile hráč dorazí na front office, Dušan si ho zavolá do kukaně: Franta má otevřený největší případ kvartálu, Kalous & syn, a hráč ho má dotáhnout. Všechny informace jsou ve Frantově e-mailu a Dušan slíbí, že zavolá na IT, ať mu je přepošlou („zkusím nezapomenout“). Otázka „Co tady vlastně děláme?“ zvedne vztek o 1 („Na takový blbý otázky fakt nemám čas.“).

V hráčově poště nic není: Dušan na IT zapomněl a teď nemá čas (zvoní mu telefon, zatahuje žaluzie). Na personálním mezitím **údržbář Navrátil** (montérky, knír, pupek) opravuje starý počítač, z něhož létají jiskry. Ludmila za ním nervózně přechází: „Jestli to neopraví, tak neodejdou mzdy, ty se totiž počítají v systému, který jede jenom v DOSu.“

Quest **„Získat Frantův e-mail“** je jedna lineární posloupnost (žádné alternativní cesty). Hráč musí projít Frantovým počítačem i účtárnou.

1. **IT je zavřené.** Na dveřích IT visí lísteček „Jsme na teambuildingu.“ (hráč: „Paráda. Tak to si budu muset poradit sám.“). IT se vrátí až ve chvíli, kdy hráč ve Frantově počítači klikne na poptávku. Návštěva sklepa je do té doby zbytečná.
2. **Přístup do Frantova počítače.** Heslo „biceps“ zná hráč až z plakátu, nebo od Káji (viz níž). Do té doby přihlášení nejde ani se správným heslem a chybné heslo hráče nikdy nezablokuje. Šuplík Frantova stolu je zamčený („Třeba má někde napsaný heslo. Tohle bych mohl něčím vypáčit.“).
3. **Nářadí.** Na dveřích dílny v suterénu visí papírek „Jsem na personálním – Navrátil“. Navrátilova bedna na personálním je bez svolení tabu („Na to nehrabej!“) a na prosbu o páčidlo Navrátil odsekne „Myslíš si, že jsem snad půjčovna nářadí?“. Na cigaretu nepůjde, dokud za ním stojí Ludmila („…tak Ludmile praskne žilka“). Pozvání funguje stejně pro kuřáka i nekuřáka.
4. **Odlákání Ludmily.** „Nevíte, co se stalo s Dušanem? V kuchyňce na front office se o něm teď všichni baví.“ – „Cože? A co říkají?“ – „No, to si radši poslechněte sama.“ Ludmila odejde na hodinu do kuchyňky (s ní i kolegové z front office, nad hlavami se střídají drby). Když se vrátí dřív, než hráč Navrátila vytáhne, jde to zopakovat.
5. **Cigareta v kuřárně.** Útrpně dělnický rozhovor o pěti tématech: žena a garáž, drahé pivo, zánět na prdeli, špatné nářadí a mladí, staré časy. U každého tématu volí hráč tón (empatie / zdvořile / netaktně) nebo rozhovor ukončí dřív (zdvořile, nebo hrubě; tlačítko „Típnout to a jít“ se počítá jako hrubý konec). Vztah s Navrátilem se změní jen jednou za celou scénu, o −1, 0 nebo +1. Každá varianta končí stejně: „Hele, tys vlastně potřeboval nějaký nářadí, ne?“ – „Jo, nemáte nějaký páčidlo?“ – „Nevím, mrkni se mi do bedny. Půjč si, co potřebuješ. Ale jmenuje se to Navrátil.“ Od té doby má hráč k bedně trvalé svolení.
6. **Šuplík a plakát.** V bedně: „Sakra, páčidlo ani šperhák tady není. Tak vezmu aspoň šroubovák.“ Šroubovák se o šuplík zlomí („Krk, krk… křup! Sakra, šroubovák se zlomil. Čínskej šunt. Ale šuplík povolil.“), šuplík zůstane otevřený a v něm je plakát Adolfa Schwarznegra. V inventáři se otevře přes celou obrazovku jako obrázek plakátu (`img/plakat_arnold.jpg`): kulturista s nápisem „ADOLF SCHWARZNEGR“ a červenou fixou zakroužkovaným bicepsem s poznámkou „(biceps)“. Jakmile se hráč do Frantova počítače přihlásí, plakát z inventáře zmizí.
7. **Frantův počítač a aktualizace.** V koši fotky z posilovny, v poště pošťuchování s Dušanem o mrtvém tahu a poptávka Ing. Kalouse „Poptávka služeb Corpora pro celou síť našich poboček“. Když na ni hráč klikne, počítač se místo e-mailu přepne do instalace aktualizací („Pracujeme na aktualizacích… Nevypínejte počítač. Aktualizace 1 ze 147.“). Průběh nabíhá asi 2 minuty reálného času až na 99 % a tam se zasekne („Aktualizaci se nedaří dokončit. Vracíme změny zpět.“). Když hráč od zaseknutého počítače odejde, pomyslí si: „Doufám, že se ajťáci už vrátili z teambuildingu.“ Ajťáci jsou od kliknutí zpátky (lísteček zmizí).
8. **IT a zářivka.** „Frantovi se na počítači zasekla aktualizace. Spravíte to?“ – „Aktualizace na 99 %? Klasika. To ti vzdáleně dorazíme, ale teď řešíme kritickej bezpečnostní incident.“ – „Co se stalo?“ – „Praskla nám zářivka.“ – „A to je bezpečnostní incident?“ – *ukáže na lampu* „No samozřejmě. Kytky nerostou.“ Když hráč nabídne pomoc: „Sežeň nám novou a ten počítač ti hned rozchodíme. Ale musíš spěchat.“ (časový limit není).
9. **Objednávka.** Dveře do Navrátilovy dílny jsou teď otevřené dokořán a regály v ní prázdné (zbyla krabice „ZÁŘIVKY“). Navrátil („V kumbále už nejsou žádný zářivky.“) dá heslo vždycky, jen jiným tónem podle vztahu: „Jestli došly, tak je objednej z mýho počítače. Heslo je lakatos67.“ Objednávka na zavirovaném počítači vytiskne na jehličkové tiskárně na stole vedle počítače jednu fakturu („…Super, objednávka pouze s platbou předem. Tak teď to ještě někdo musí zaplatit.“).
10. **Účtárna.** Na „Kde jsou účetní?“ odpoví Dana, Navrátil, Ludmila nebo Vendula a natrvalo odemknou 4. patro. Při první návštěvě: „Sakra, tady snad někdo obědval tresku nebo co… To je smrad.“ Účetní posílají s fakturou za Bobanem.
11. **Boban.** „Jo, jasně, proplatím. Mám tady před tebou jenom dalších pět tisíc čtyři sta osmdesát dva faktur.“ – „A nešlo by to nějak přednostně?“ – „Šlo. Ale mám hlad. Chtěl jsem si jít zrovna pro něco k jídlu. Pokud mi ušetříš čas a něco mi přineseš, tak ti to proplatím přednostně.“ Jídlo nestojí peníze a donést se dá jednou:
    - **Ludmilin řízek** z lednice v kuchyňce („L. ZAHOŘKLÁ – NESAHAT. Řízky mám spočítané.“), jen když Ludmila není v kuchyňce. Krádež stojí nervy (vztek +2). Bobanovi chutná („Řízek. Domácí. Na sádle.“), vztah +2. Druhý den se ozve vyděrač (vedlejší úkol).
    - **Včerejší treska** od Terky z kantýny (kdykoli je u pultu, zadarmo: „Vemte si ji, stejně bych ji vyhodila.“). Boban: „Co to je? Nějak mi to smrdí… teda voní po domově.“ Hráč zalže „To je kuře.“ (vztah −1), nebo řekne pravdu „To je treska.“ (vztah beze změny).
    - **Pizza** objednaná přes telefon: Bobanovi chutná (vztah +2) a hráčovi spadne vztek o 4.
    - **„Něco“ z bioodpadu** za budovou (volba „Vzít něco pro Bobana“, jen když Boban chce jídlo): „Co to je?“ – „Něco.“ – „Něco k jídlu, nebo jen něco?“ – „Bylo to v kantýně. Teda… předtím.“ – „Je to knedlík? Nebo brambor? Nebo… bylo to někdy živý?“ – „Hlavně že je to bio.“ Boban si to nechá „na horší časy“, vztah −2, hráčovi vztek −4.
    - **Otevřený bod:** co se stane, když hráč zkusí Bobanovi dát jiné jídlo nebo pití (zatím obecná hláška „To k ničemu nepovede.“). Poznámka v návrhu je nedopsaná.
    Jídlo i faktura zmizí.
12. **Recepce.** Balíček se zářivkou se hned objeví na pultu („Fíha, to je rychlost.“), vzít ho jde i přes Danu. Před proplacením tam není a dvakrát ho vzít nejde.
13. **Výměna.** Se zářivkou (dialogem nebo z inventáře) lampa v IT znovu svítí: „Výborně. Bezpečnostní incident vyřešen. Frantovu mašinu jsme vzdáleně dokopali, aktualizace doběhla. Můžeš tam.“ Zářivka zmizí.
14. **Konec.** Ve Frantově počítači si hráč konečně přečte poptávku: Kalous chce licence PREMIUM pro celou síť poboček a individuální cenovou nabídku, poptává i u konkurence Pocora, a.s., a nabídku chce slyšet po telefonu (731 555 019). Množství v e-mailu není. Quest se tím splní a začne **„Zavolat Kalouse“**.

**Zavolat Kalouse.** Na pevné lince na hráčově stole přibude „Zavolat Ing. Kalousovi (731 555 019)“. Kalous potřebuje 1 000 licencí PREMIUM a ptá se, co mu Corpora nabídne, Pocora už nabídku poslala. Hráč nabídne ceníkové ceny a k tomu rotoped zdarma, nebo slevu 10 %, 30 % či 50 % (případně hovor odloží: „Zavolám vám zpátky.“). Kolegové z front office na otázku „Jakou slevu mám nabídnout Kalousovi?“ poradí každý něco jiného: Jitka padesát procent, Radim deset, Šárka ceníkovou cenu s rotopedem, Zdeněk třicet. Ať hráč nabídne cokoliv, Kalous poděkuje a dá vědět do zítra. Ten den se už nic nestane a hráč může jít domů hned (i před 16:30), další hovor skončí na záznamníku.

**Druhý den u Dušana.** Jakmile hráč ráno přijde na front office a Dušan sedí v kukani, zavolá si ho („Ke mně do kukaně! Okamžitě!“, vztek +1):
- **0 % a 10 %:** seřve ho, že zákazník chtěl jít ke konkurenci, ale on jako správný manager to zachránil (za ceníkové ceny přece nikomu neprodáváme, a ještě rotoped; deset procent je „sleva jak na včerejší rohlíky“);
- **30 % a 50 %:** hráč se snad zbláznil a rozdíl mu Dušan strhne z výplaty.

Peníze (jednou, návrh): 0 % → provize +300 Kč, 10 % → +300 Kč, 30 % → srážka −300 Kč, 50 % → −600 Kč (zůstatek nejde pod nulu).
Pak vždycky: Kalous bere, je to skoro tisíc licencí PREMIUM a takové množství možná ani není na skladě. Hráč má zajít do **skladu na logistiku** a zajistit, ať to zákazník dostane. Tím quest končí a začíná hlavní quest 4. Další ráno začne hráč se vztekem na nule.

**Kájova zkratka (odměna za pravou podprsenku).** Kdo v questu s počítačem donesl Kájovi opravdu Vendulinu podprsenku ze skříně (ne tu falešnou ze ztrát a nálezů), potká Káju během teambuildingu střídavě v kantýně a v kuřárně (po půlhodinách, 8–17). „Ty vole, já tomu pořád nemůžu uvěřit. Tys jí tu podprsenku fakt ukradl! Ty seš legenda.“ Na prosbu o Frantovo heslo: „Pro tebe? Počkej.“, chvíle IT magie v mobilu a „Biceps. Má tam biceps.“ Heslo připomene, kolikrát hráč chce. Zkratka přeskočí jen nářadí a plakát. Aktualizace, zářivka a účtárna zůstávají.

**Starší uložené hry:** dokončená stará cigareta (kamarád i uražený Navrátil) se převede na trvalé svolení k bedně. Kdo už poptávku našel postaru, má ve Frantově počítači zaseknutou aktualizaci (bez odpočtu, rovnou 99 %). Přeposlaná příloha ve vlastní poště jde dál otevřít a quest ukončí stejně jako přečtená poptávka. Quest dokončený postaru zůstává dokončený.

### Hlavní quest 4: Skladník

Vrata rampy v kuřárně jsou do té doby stažená a zamčená na visací zámek („SKLAD – NEPOVOLANÝM VSTUP ZAKÁZÁN. Krávy nekrmit.“). Otevřou se, jakmile Dušan pošle hráče do skladu. Dušan sám neví, kde sklad je („Zeptej se na recepci, já tam nikdy nebyl. Já menežuju. Zeptej se Richarda na frontu – toho jsem tam už několikrát poslal.“). Od té chvíle má Richard Rejčo volbu „Nevíš, kde je logistika?“: „*zasměje se* Logistika? Tam mě Dušan posílá pokaždý, když něco prodám. Zadníma dveřma za recepcí do kuřárny a pak úplně vpravo k rampě. Dole kouří pan Bedna, manažer skladu. Obchodníky moc nemusí. Teda vůbec.“ Dana poradí: zadními dveřmi do kuřárny a úplně vpravo k rampě.

Hned u vrat stojí za stolem **Emil Bedna**, manažer skladu, a kouří. Hráč mu vyřídí, že ho posílá Dušan zjistit, jestli můžou expedovat 1 000 licencí PREMIUM. Emil nadává na „debilní obchodníky z front office“, kteří domluví kšeft na zboží, které není na skladě, a zeptá se, odkud hráč je:
- **„Já nejsem z front office. Taky mě ti obchodníci serou.“** Zalže a zanadávají si spolu: vztek +3, vztah s Emilem +1.
- **„Jsem z boardu.“** Emil schová cigáro za záda a všechno „funguje podle procesu“: vztek +4, vztah −1.
- **„Jsem z front office. Nový.“** „No jasně. Další obchodník.“: vztah −1.

Na otázku „Co jsou vlastně ty licence PREMIUM? Myslel jsem, že jsou digitální.“ Emil ukáže na regál: jsou na CD, v krabičce s hologramem. Výsledek je pokaždé stejný: tisíc licencí by možná vyškrábal, ale rozbila se mu jedna robotická kráva od **Blostl Dynamics** a odhání ostatní krávy. Krávy vozí všechno, takže expedice stojí. Hráč nabídne „Podívám se na to.“

Ve skladu je to vidět: porouchaná **KRÁVA-2** bliká rudě, sypou se z ní jiskry, běhá sem a tam a na koncích dupe a vrhá se po ostatních. **KRÁVA-1** a **KRÁVA-3** se krčí u regálů, třesou se a couvají, kdykoli se přiblíží. Normální provoz (nošení balíků, nárazy do regálu, pády) se vrátí, až bude kráva opravená.

**Porouchaná kráva.** Když ji hráč prozkoumá: „KRÁVA-2 od Blostl Dynamics. Evidentně pošahaná kráva. Bliká rudě, dupe a vrhá se po ostatních kravách.“

**Skladník Rambo.** Svalnatý skladník s dlouhými vlasy, rudou čelenkou a v tílku (7:00–16:00 ve skladu). Na otázku „Nevíš, co je s tou porouchanou krávou?“: „Nevím, brácho. Já jen nosím, co krávy nedonesou. Ale na terminálu tady ve skladu je manuál ke kravám. Heslo je ‚bedna‘. Jako šéf.“ Dál vtipkuje o robotizaci („Kráva unese dvacet kilo. Já unesu krávu.“).

**Terminál a čínský manuál.** Terminál ve skladu (heslo „bedna“, přihlásit se jde až po Rambově radě) má na ploše *Manual_KRAVA_BD3000.pdf*. Otevře se ve čtečce PDF: dvanáct stran čínštiny s obálkou (kráva je na ní omylem vzhůru nohama), obsahem, bezpečnostními pokyny („Nekrmte krávu pravou trávou“, „Nekuřte u ní“), nákresem krávy s očíslovanými díly, technickými parametry, zapojením (první aktualizace „se zasekne na 99 %, to je normální“), obsluhou, kontrolkami, tabulkou poruch, údržbou, záručními podmínkami s razítkem „保修已过期“ (záruka propadla) a kontakty. Podstatná věta je v tabulce poruch: „如果奶牛卡住或者发疯，必须给它挤奶。“ (Pokud se kráva zasekne nebo zešílí, je nutné ji podojit.) Hráč čínsky neumí: po prvním zavření čtečky „Dvanáct stran čínštiny. Rozumím jen obrázku krávy. A ten je na obálce vzhůru nohama.“ Manuál pošle na jedinou tiskárnu v síti (front office) tlačítko Tisk ve čtečce nebo ikona „Vytisknout manuál“, která po přečtení přibude na ploše. V poště terminálu je automatická odpověď podpory Blostl Dynamics („Kráva je v pořádku. Pokud není, přečtěte si manuál.“), v dokumentech inventura (1 012 licencí PREMIUM na CD, 380 rotopedů „Firma v pohybu“).

**Tiskárna.** Na front office si hráč z tiskárny vyzvedne *Čínský manuál ke kravě* (dvanáct potištěných listů se sponkou, v inventáři jako svazek papírů): „Pořád čínsky, jen teď na papíře. Kdo tu proboha umí čínsky? Vedení se v prezentacích chlubí ‚mezinárodním týmem‘…“ Tím se otevřou dveře **BOARD MEMBERS** v předsíni ředitele.

**Board a Vlasta.** V kanceláři boardu se s hráčem nikdo nebaví („Teď ne. Sestavujeme KPIs.“), jen znuděná **Vlasta**. Když na ni hráč použije manuál, přeloží ho, ale něco za něco: „Je tu hrozná nuda. Zařiď mi nějaký vzrůšo a já ti to přeložím.“ Do té doby manuál odstrčí („Nejdřív vzrůšo, pak čínština.“).

**Sněžné dělo.** Když ho hráč prozkoumá, zjistí, že připojený pytel s bílým práškem (asi cukr) došel. Barman na otázku „Čím by se dala Vlasta pobavit?“ poradí: „Vlasta? To má rádo sněžný dělo. Vlasta je ‚to‘, jo, nesplet se. Náplň by moh sehnat Kouřil z kuřárny.“

**Náplň.** Hráč se zeptá Kouřila na náplň do sněžného děla (volba je dostupná, když Vlasta chce vzrůšo a hráč dělo viděl nebo slyšel radu barmana). Dvě cesty:
- *Kouřil:* pytel „cukru“ za 1 000 Kč, vyzvednout až další den („Zítra je zítra. Dneska je pořád dneska.“).
- *Levněji:* na otázku „Nemáte něco levnějšího?“ se Kouřil vysměje a pošle hráče za Rambem. Rambo provozuje na tajňačku dropshitting a dá hráči zadarmo **pytel sypání** (steroidy, kreatin, prášek do pečiva „a něco, co v popisu zboží nebylo“).

**Pařba.** Pytel použitý na sněžné dělo: v celé kanceláři boardu začne sněžit. Boarďáci běhají po kanceláři, plazí se po zemi a šňupají. Vlasta je nadšené a manuál teď přeloží (hráč na Vlastu použije manuál): „Pokud se kráva zasekne nebo zešílí, je nutné ji podojit.“ – „Na stole mám dojicí zařízení. Vakuová pumpa. Vezmi si ji. Mám jich víc.“ Hráč si ze stolu Vlasty vezme **dojicí zařízení**. Ráno po pařbě je board vzhůru nohama (viz Board).

**Dojení (minihra).** Dojicí zařízení použité na porouchanou krávu spustí minihru: kráva z boku, ze břicha vyjíždějí a zajíždějí čtyři elektronická vemena. Klik na vysunuté vemeno přisaje pumpu. Klikání na pumpu (nebo tlačítko „Pumpovat“, mezerník) zvedá tlak, který sám klesá. Ručička tlakoměru musí 5 sekund držet v zeleném pásmu (mimo zelenou postup pomalu klesá). Když tlak klesne moc, přísavka odpadne; při přetlaku vemeno zajede a chvíli nevyjede. Vydojit se musí všechna čtyři vemena. Kráva dojí naftu do kanystru. Esc nebo křížek dojení přeruší (zkusit se dá znovu).

**Konec questu.** Po vydojení se kráva uklidní a ve skladu je zase normální provoz. Rambo poděkuje: „Těch tisíc licencí vyskladníme. Do zítřka jsou u zákazníka.“ Další den začíná hráč se vztekem na nule. **Otevřený bod:** co následuje po questu 4 (hráč nemá další hlavní úkol).

### Vedlejší quest „Obchodník s deštěm“

Nabízí ho **Richard Rejčo** z front office, ale až od začátku hlavního questu 4. Od té doby je barel s vodou na front office prázdný („Bublá v něm jen vzduch. Kelímky jsou, voda není.“). Richard: „Došel barel s vodou. Od rána. Já jsem obchodník, já potřebuju mluvit. A na mluvení potřebuju vodu.“ Hráč může přislíbit nový barel („Seženu nový barel.“), nebo to odložit („Teď ne.“).

1. **Sklad vody.** Přislíbením se odemknou dveře „SKLAD VODY“ v kuchyňce. Uvnitř tankuje **pan Česílko** (vodník) užitkovou vodu z kohoutku, jenže od rána teče jen po kapkách. Jediná voda v budově je teď na záchodech: tam teče jiný okruh, šedá voda z nádrže na střeše. Česílko dá hráči prázdný barel („Napusťte ho nahoře z nádrže. Já si to zapíšu. Do vody.“). Na otázku, jak na střechu, zmíní jen heliport u ředitele („Já jsem vodník, ne horolezec. Teda… správce.“). Z umyvadel na WC by se barel plnil „do roku 2031“.
2. **Heliport přes ředitelnu nejde.** V kanceláři ředitele jsou prosklené dveře na heliport (je přes ně vidět vrtulník). Vrána: „Na heliport? Tam nesmí ani asistentka. Ani já, když fouká.“
3. **Umývači oken.** V servisní uličce vpravo od ventilační šachty stojí plošina umývačů oken a flákají se u ní **Láďa a Jarda**. Na prosbu o cestu na střechu: „Klidně. Ale nejdřív osvědčení o absolvování školení speciálního horolezeckého vybavení. Bez papíru ani metr.“ Osvědčení dělá personální.
4. **Test na starém počítači.** Ludmila na hráčovu prosbu o osvědčení pošle k testu na starém počítači s Windows 98 („Osm otázek. Když ho uděláte, vystavím vám osvědčení.“). Test je v počítači dostupný, až když hráče k osvědčení poslali umývači. Má 8 absurdních otázek o bezpečnosti práce ve výškách (holub na hlavě, upuštěná stěrka, ředitel za oknem…). Správná je vždycky ta nejbyrokratičtější odpověď a u poslední otázky „Nikdy. Umývání oken je proces, ne výsledek.“ Jedna chyba stačí na neúspěch („Neprospěl jste. Test můžete opakovat. Kolikrát chcete. Nikdo to nekontroluje.“), pokus trvá 10 minut a opakovat jde neomezeně. Při vztahu 5 Ludmila poradí: „Vždycky tu nejbyrokratičtější odpověď… Zdravý rozum je v tom testu vždycky špatně.“
5. **Osvědčení.** Po úspěšném testu Ludmila pogratuluje („Osm z osmi? To tu ještě nikdo…“) a vydá osvědčení. Když ho hráč použije na umývače oken (nebo jim řekne „Mám osvědčení.“), pustí ho na plošinu („Ovládání je jednoduchý: nahoru, dolů a „sakra“.“).
6. **Střecha.** Plošina vyveze hráče na střechu: heliport s firemním vrtulníkem, velká nádrž „ŠEDÁ VODA – NEPITNÁ“ a všude holubi a jejich trus. U nádrže hráč napustí barel („Trochu bublá a trochu voní holubem. Ale teče!“, 10 min). Dolů se jede zase plošinou. Prosklené dveře do ředitelny jsou ze střechy zamčené.
7. **Výměna.** Plný barel hráč vymění u barelu na front office (z inventáře, nebo Richardovi řekne „Nesu plný barel.“). Richard se napije („Má to takovou… strukturu. A trochu to chutná po holubovi. Ale je to mokrý!“) a odmění se: **vztah 5**, **+300 Kč**, **vztek na nulu** a **plná energie**. Barel zase bublá.

Úkoly se v seznamu zobrazují s předponou „Vedlejší:“.

### Porady (od druhého dne)
- **Kdy:** úterý briefing, středa brainstorming, čtvrtek retrospektiva. Od 8:45 visí v hláškách upozornění „V 9:00 začíná porada…“, které v 9:00 zmizí. Vždy 9:00–10:00 v zasedací místnosti ve 3. patře. Vede je Dušan, zapisuje Šárka, chodí celý front office, Ludmila a Bára; IT je „připojeno“ videokonferencí.
- **Příchod:** porada sama vytáčí: příchod včas +1 vztek, pozdní příchod celkem +3 (za jednu poradu jen jednou). Kdo přijde **úplně první** (v zasedačce ještě nikdo není), má místo toho v devět vztek −2 (jednou za poradu); kdo mezitím před devátou odejde, o to přijde. Kdo je v místnosti před devátou, dostane pochvalu (lepší vztah s Dušanem). Do 9:10 je to v pořádku. Později se Dušan urazí a Šárka si to zapíše „s vykřičníkem, dvěma“.
- **Neúčast:** na počítač přijde od Dušana e-mail se „zpětnou vazbou“. Při druhé neúčasti píše Ludmila. Při třetí si hráče předvolá HR a dostane **výpověď**.
- **Průběh:** nespouští se dialog, repliky se objevují nad hlavami. Porady jsou o ničem: „Minulý týden jsme udělali velký krok vpřed. Kterým směrem, ukáže až další kvartál.“ – „Inovace inovace. To je inovace na druhou.“ – „Co budeme dělat jinak? Nic. Ale budeme tomu říkat agilně.“
- **Dotaz na hráče:** zhruba v půlce se Dušan obrátí na hráče (jak probíhá zaškolení, stav reportu, nápad, poučení z incidentu). Každá otázka nabízí čtyři sociální strategie, žádná není univerzálně nejlepší:
  - **podlézání** manažerovi: Dušan ▲, všichni ostatní přítomní ▼ (při otázce na zaškolení se netýká Franty, ten si polepší);
  - **šedá myš:** nenápadná odpověď, Dušan ▼, ostatním je to jedno;
  - **obvinění kolegy** (briefing Bára, zaškolení Franta – jen po jeho odmítnutí, brainstorming Ludmila, retrospektiva Sam): obviněný spadne na nejhorší vztah, jeho nepřátelé ▲. Nepřátelé se berou z interní mapy vztahů: soupeřící parta (matadoři ↔ junioři) a výslovní nepřátelé (Ludmila: Bára a Navrátil; Sam: Navrátil);
  - **vtip:** Dušan ▼▼, jeden kolega ▲.
  Efekt se počítá jednou za poradu.
- **Pátek:** porada vyššího managementu. Hráč dovnitř nesmí, dveře jsou zamčené („NERUŠIT, STRATEGIZUJEME“). Přes sklo je vidět, jak se tančí na stole a pije z lahve.

### Počítače
- **Cizí počítač** jde otevřít jen tehdy, když majitel není v místnosti. Jinak se ozve („Sáhni na tu klávesnici a přejmenuju ti účet na Sešívačka.“).
- Otevře se **monitor přes celou obrazovku**: přihlašovací obrazovka s heslem. Každý počítač má jiné heslo; jak je zjistit, určí až jednotlivé questy (pro testování jsou vypsaná ve vývojářské konzoli F2).
- **Hráčův počítač** chce při prvním přihlášení heslo „lopata“, potom už ne. Na ploše má navíc onboarding.mp4, Report Q3 (psaní a tisk, až po zadání reportu) a Solitaire. Květiny se objednávají jen pevnou linkou.
- Systém je smyšlený **Corpora OS 7 „Synergie“** (oranžovo-grafitový, s logem firmy). Herní čas u počítače běží dál a hodiny se dnem jsou vpravo dole. Tlačítko **Start** otevře nabídku: hlavička s uživatelem, aplikace z plochy, Nastavení („vyžaduje schválení IT“), Nápověda (linka 4711), Odhlásit (kde to jde) a **Vypnout a odejít**. Esc zavře nejdřív nabídku, pak odejde od počítače.
- Po přihlášení je vidět **plocha**: Outlook, Dokumenty a Koš. Outlook má doručenou a odeslanou poštu a tlačítko „Napsat e-mail“, kde je většinou jen volba „Nechci nyní psát žádný e-mail“.
- Obsah počítačů zatím dokresluje postavy: Ludmila si každý rok posílá kytici sama sobě a v koši má koncept výpovědi z roku 1999, ředitel má soubor Strategie.doc s jediným slovem „???“, Mirek nechává AI odpovídat na všechno „zkuste to vypnout a zapnout“.

### Perky
Vstupní dotazník zatím žádné perky nedává. Na otázku „Kde se vidíte za pět let?“ i na kouření Ludmila jen po svém zareaguje a všechny odpovědi vedou stejnou cestou. Obsah, který dřív patřil jen kuřákům, má každý: pauza s Navrátilem za budovou (prozradí, že šéf chce **modré a oranžové grafy**, a ředitel je pak z reportu nadšený), pozvání Navrátila na cigaretu a otázky na kuřárnu. Na cigaretu stačí zapalovač od Ing. Kouřila z kuřárny. Kreativčina hláška „vapuju mango“ je taky pro všechny.

### Vedlejší úkoly a drobnosti
- **Fíkus Bohouš:** natočit vodu z barelu a zalít ho (vztek na nulu, jednou). Když se pochlubíš Kreativce, zlepší se vztah.
- **Ludmilina čokoláda:** během oběda ji ukradni ze šuplíku a vrať jí ji (lepší vztah s Ludmilou a dojemná chvíle).
- **Archiv na starém PC:** loňský report jako zkratka.
- **Korporátní barvy:** zjistit je od Kreativky nebo od Navrátila (na cígu v kuřárně) a zaujmout šéfa.
- **Péče o sebe:** energie z kávy, HR kávovaru (jednou denně), tyčinky z automatu, pizzy, gauče a (riskantně) z bioodpadu. Od vzteku uleví cigareta, panák, happiness manažerka, hry na počítači a Lexaurin z onboardingového balíčku.
- **Vyděrač (zatím jen úvod):** kdo pro Bobana ukradl Ludmilin řízek, najde druhý den na monitoru žlutý lísteček: „Vím, že jsi ukradl jídlo Ludmile. Dojdi v jedenáct hodin na záchody pánský do kabinky tři.“ (lísteček jde vzít do inventáře). V kabince č. 3 na pánském WC v 1. patře (každý den 11:00–11:30, dokud tam hráč nedojde; od 10:30 se dá počkat) promluví hlas z vedlejší kabinky: má to vyfocené a pohrozí, že to řekne Ludmile. Co chce, „se dozvíš, až přijde čas“. Pak odejde. Totožnost, požadavky ani pokračování zatím nejsou určené. Hlavní quest to neblokuje, uloží se to a podruhé se to nestane. Kdo použil jen tresku nebo pizzu, lísteček nedostane.
- **Budoucí nápad (neimplementováno):** sbírky na narozeniny kolegů.
- **Matadoři, nebo junioři:** když je hráč s opinion leaderem (Zdeněk, nebo Franta) aspoň přátelsky, leader ho začne přetahovat do své party. Přidání se zlepší vztah s partou a zhorší se soupeři. Odmítnout jde taky („neutrální tu dlouho nikdo nevydržel“).

### Konec dne
Po odchodu hlavním vchodem (od 16:30) nebo ve 20:00, kdy končí přesčas, se ukáže shrnutí: zaškolení, jestli je report odevzdaný, energie, vztek (0–10) a peníze. K tomu případné incidenty („požární poplach ve sklepě, pachatel neznámý, zatím“) a vztah s IT („tě nenávidí“, nebo „legenda, ve vitríně je nová trofej“). Hodnocení se liší podle toho, jak daleko hráč došel. Pokud nevyplnil ani dotazník, „oficiálně tu dnes vůbec nebyl“.

Kdo odešel v přesčasu, má u času odchodu poznámku „přesčas (neplacený, samozřejmě)“. Kdo první den nestihne report do 17:00, přijde o karmu, ale odevzdat ho může i později.

**Vyhazov** (za žádost o podprsenku nebo za tři zmeškané porady) a **výbuch** v rage módu jsou konce, po kterých nenásleduje další den. Vyhazov: „Tvůj první pracovní den skončil dřív než oběd.“ Uložená hra se smaže.

**Infarkt** po rage módu ukončí den místo běžného shrnutí: koho hráč seřval, kolik věcí rozmlátil, kolik infarktů už má za sebou. Další den pokračuje normálně.

---

## Dialogy

### Jak fungují
- Okno dialogu je ve spodní části obrazovky: vlevo portrét se jménem a pozicí, uprostřed historie rozhovoru, vpravo očíslované volby.
- Repliky NPC se **postupně vypisují** a dají se přeskočit.
- Volby se mění podle stavu hry: předměty v inventáři, splněné kroky, vztah s postavou, denní doba a místo, kde postava zrovna je (Ajťák mluví jinak v kuchyňce než u stolu).
- Některé volby jsou **jednorázové**: vtipná otázka se dá položit jen jednou.
- Předměty mají vlastní „dialogy“ s vypravěčem (kávovar, nástěnka, počítač, pevná linka, skener, vyústění šachty). Výtah má místo dialogu vlastní ovládací panel s tlačítky pater, kde hráč vybírá akce.
- V jednom rozhovoru může mluvit víc postav. Když se ajťáci smějí, ozve se postupně Šváb, Kája i Mirek. Telefonát s helpdeskem vede hlasový automat a operátor.

### Styl
Krátké věty, rychlé pointy a hodně kontrastu mezi formálním a lidským tónem. Každá postava má poznatelný hlas:

> **Ludmila:** *vzdychne si* No super, další, který neví, na co se ho ptám…

> **Ředitel Vrána:** A pamatujte – v reportu musí všechno růst. I to, co klesá.

> **Ajťák:** Bez kafe nefunguju. Ani já, ani tvůj počítač.

> **Údržbář Navrátil:** Zásobník C? Ten neexistuje. Klasika.

> **Dana:** Já nic neviděla. Monitoruju vstupní prostory, ne zdi.

> **Kreativka:** Je to kruh. Klient chce, aby byl víc kulatý.

> **Radek Šváb (vedoucí IT):** Hele. Nahoru nechodíme. Nahoře je denní světlo a ředitel. Obojí nám škodí.

> **Hlasový automat:** Modrá je barva důvěry, stability a klidu. Byla vybrána po čtyřech workshopech a jednom teambuildingu. Smajlík je smutný, aby uživatel nebyl na svůj smutek sám.

> **Asistentka Vendula:** Pan ředitel má strategický meeting. Hraje minigolf na koberci. A nešlapejte na jamku.

> **Asistentka Vendula:** Dost dlouho na to, abych věděla, kdo co bere z kuchyňky. A kdo co bere odjinud.

> **Uklízečka Božena:** Všechno, co tu lidi ztratí. Klíče, nervy, podprsenky z vánočního večírku. Nesahat.

### Vstupní dotazník (Ludmila)
Úvodní rozhovor hry. Ludmila si nejdřív musí „udělat čas“ na povinný dotazník. Odpovědi průchod hrou nemění, dokončení rozhovoru ale stojí bod vzteku.
1. **Kde se vidíte za pět let?** „Chci vést tuhle společnost.“, „Ve středním managementu.“, „Na pozici, na kterou se teď hlásím.“, nebo „Na Bahamách s kokosovým koktejlem v ruce.“ Na každou odpověď má Ludmila vlastní jízlivou reakci.
2. **Kouříte?** „Jsem nekuřák (zalhat)“: „aspoň nebudete smrdět kouřem“. „Ano, kouřím.“: „aspoň budete mít společnost za budovou“. Odpověď nic dalšího nemění.
3. **Jak se stavíte k teambuildingům?** Každá odpověď skončí stejně byrokraticky („Zapíšu si ‚podezřelé‘.“).
4. Na konci se dá říct o **onboardingový balíček** (viz Začátek).

---

*Obsah hry je v souboru `web/js/data.js`. Technický popis a návod, jak přidávat obsah, najdeš v `web/README.md`.*
