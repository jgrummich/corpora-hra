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
| **Kolegové** | Asi třetina lidí chodí už v 7:00 (Dana, Ludmila, Navrátil, Božena), ostatní v 8:00. V 17:00 odejdou tři čtvrtiny lidí. Déle zůstávají jen Dušan a Navrátil (do 18:00), Radim (18:30, uzávěrka mu pořád nesedí o tři koruny), Sam a Božena (19:00) a Ondra (20:00). Kdo ještě nepřišel nebo už odešel, v budově není. |
| **Porady** | V úterý, ve středu a ve čtvrtek v 9:00 v zasedací místnosti (viz Porady). Účast je hráčův každodenní úkol. |
| **Vztahy** | Tlačítko 👥 otevře „Evidenci mezilidských vztahů“: každá postava, se kterou hráč mluvil, má otáčkoměr na pětistupňové škále (nepřátelsky – chladně – neutrálně – přátelsky – důvěrně). Všichni začínají uprostřed. Vztah mění tón pozdravu (přátelský, nebo nepřátelský, jen pro atmosféru) a hlavně dostupné volby: při důvěrném vztahu přibudou volby navíc (Dana dá espresso z VIP kávovaru, Ludmila škrtne jednu zmeškanou poradu, Vendula prozradí, co má ředitel rád, Ondra nainstaluje Dooma; Zdeněk nalije panáka už při přátelském vztahu). Při nepřátelském vztahu postava nabídne jen volby důležité pro quest. Kdo pro hráče nemá nic důležitého, nepromluví vůbec („S tebou nemluvím.“). |
| **Mapa vztahů** | Na pozadí (v UI není vidět) je dané, kdo koho ovlivňuje. Lidé tvoří party s **opinion leaderem**: změna vztahu s leaderem se přenese na celou partu a opačně (polovičně) na soupeřící partu. Hráč dostane souhrnné oznámení „Doneslo se to dál“. Front office se dělí na **matadory** (leader Zdeněk, Jitka, Radim) a **juniory** (leader Franta, Šárka, Bára), kteří se nemusí. Další party: IT (Ondra; Kája, Mirek, Sam, Vítek), účtárna (Jiřina; Marcela, Hana, Boban) a vyšší management (Vrána; Radek, Sýkorová, Holub). Slabší vazby: ředitel ↔ asistentka, Ludmila ↔ Dana, Ludmila → happiness manažerka, Dušan → Franta, Navrátil ↔ Božena, Radek → Ondra. |
| **Počítače** | Každý počítač je předmět. Na cizí se nedá sáhnout, dokud je majitel v místnosti. Jinak se otevře monitor přes celou obrazovku (viz Počítače). |
| **Energie ⚡** | Hráč začíná na 100 %. Během pracovního dne neustále ubývá a plná energie normálně vystačí na **dva pracovní dny** (přes noc se nedoplňuje). V přesčasu ubývá třikrát rychleji. Doplní ji káva, tyčinka z automatu, cigareta, gauč (káva a tyčinka jen do 16:45) nebo oběd v kantýně (+35, jednou denně 12:00–12:30). Pod 15 % hráč chodí pomaleji, na nule usne („mikrospánek“, −20 minut). Pizza z Bit & Byte doplní energii na maximum. Na 20 % a méně (2 dílky z 10) ukazatel energie plynule pulzuje. |
| **Běh** | **Dvojklik** (nebo dvojí ťuknutí) na místo, kam postava jde, ji rozběhne: běží 1,8× rychleji a stojí to 0,3 energie za sekundu běhu. Běžet jde jen s energií aspoň 25 %, jinak hráč řekne, že na běhání nemá sílu, a jde krokem. Dvojklik nespouští druhou interakci. |
| **Stres 😬** | Desetistupňová škála **0–10** (ukazatel v HUD má deset dílků, maximum je 10). Hráč začíná na nule a stres sám od sebe neroste. Přidávají ho situace a dialogy: dokončení prvního rozhovoru s Ludmilou (+1, jednou), „Franta nepřišel“ (+2, jednou), marný rozhovor s Frantou o zaškolení (+1, jednou), první dotaz kolegy z front office, co má dělat (+1, jednou za všechny kolegy), každý příchod na poradu (+1, pozdní příchod celkem +3, jednou za poradu), zmeškaná porada (+1), Ondra hráče pošle znovu restartovat (+3, jednou), zapálení kartonu ve vyústění (+2, jednou), předání falešné podprsenky Kájovi (+5, ale nejvýš na 9/10, rage mód to nespustí), nestihnutý report do 17:00 první den (+2), otravné rozhovory (Dušan, Navrátil, fronta v účtárně, fronta na helpdesku), zaseknutá tiskárna a nezaškolený nováček každé ráno (+2). Ubírají ho: **cigareta** (−1), **panák** (−4, ale může na to někdo přijít), **dvouhodinový pohovor u happiness manažerky** (−5, jednou denně), **hry na počítači** (Hledání min −1, Solitaire −2, Doom −3) a **Lexaurin „Vydrž to“** z onboardingového balíčku (−3, jednou). Od 8 hráč varuje sám sebe a ukazatel stresu plynule pulzuje (pod 8 přestane), na **10 přijde rage mód**. |
| **Následky** | Rozhodnutí mají následky: kdo nahlásí ajťáky na HR, toho IT začne nenávidět (a „náhodou“ mu pustí povinné aktualizace). Kdo urazí asistentku ředitele, letí. |
| **Perky** | Vstupní dotazník je zatím nepřiděluje. V datech zůstávají jen perky kuřák a nekuřák, hra je ale nikomu nedá. |
| **Inventář** | Neomezený počet předmětů. Když se nevejdou do viditelných slotů, posouvá se lišta šipkami po stranách. Předmět se použije tak, že na něj hráč klikne (zvýrazní se) a pak klikne na věc nebo postavu ve scéně. Když se to povede, předmět zmizí, pokud quest neurčí jinak. Klik do prázdna nebo Esc výběr zruší. Některé předměty se kliknutím rovnou použijí: onboardingový balíček se rozbalí, Lexaurin se spolkne. Některé předměty (dopis, pohled, plakát) se po kliknutí otevřou přes celou obrazovku a zavírají se křížkem vpravo nahoře. Předměty se předávají i mezi postavami a některé po questu zmizí. |
| **NPC s rozvrhem** | Kolegové mají denní rutinu. Chodí na oběd, na cigaretu i mezi patry, takže je nenajdeš pořád na stejném místě. Mezi místnostmi chodí skutečně: ke dveřím, do další místnosti, k výtahu, chvíli jedou a vystoupí v cílovém patře. Do práce přicházejí a domů odcházejí hlavním vchodem na recepci. Platí to i v místnostech, kam se hráč zrovna nedívá (tam jdou rychleji), takže nikdo nezmizí mimo dveře. Po poradě tak všichni vyjdou dveřmi zasedačky na chodbu a jdou k výtahu. Kolegové z front office sedí u svých počítačů zády k hráči (mluví se s nimi vsedě) a kolem poledne obědvají v kantýně v 1. patře. |

### Alkohol
Ve Zdeňkově šuplíku je slivovice „NA PORADY“. Když je Zdeněk u stolu, k šuplíku hráče nepustí. Panák uleví od stresu nejvíc, ale:
- když jsou v místnosti lidé, je velká šance, že to někdo uvidí: vztah se svědkem klesne a jde to na HR,
- i když hráče nikdo neviděl, za půl hodiny to může někdo ucítit (s každým dalším panákem za den je to pravděpodobnější),
- odhalení přinese výtku od Ludmily („alkohol je na pracovišti povolen pouze vyššímu managementu, a to výhradně v pátek na poradě“).

Se Zdeňkem aspoň v přátelském vztahu se dá napít bezpečně: nalije pod stolem sám.

### Rage mód
Když stres dosáhne 10/10, obrazovka zrudne, hráčův avatar se změní ve **svalnatého ďábla, který vyfukuje páru**, a nahoře se objeví odpočet „😡 RAGE MÓD – 15 s na to, abys někoho seřval“. Je to **15 sekund reálného času** (v pauze se neodpočítává). Inventář ani dialogy nejdou, výtah a dveře ano.

- **Věci:** každý předmět ve hře má rage akci (monitor z recepce skončí na zemi, stůl se převrátí, obrazy visí nakřivo, okno praskne, tiskárna dostane co proto…). Rozbitá věc zůstane rozbitá, dokud rage mód trvá.
- **Postavy:** klik na kohokoliv spustí předpřipravenou scénku, do které hráč nezasahuje. Odehraje se bublinami přímo ve hře: hráč postavu seřve (každá má vlastní tirádu, třeba Ludmila: „Ty stará zakomplexovaná škeble! … Myslíš si, že seš někdo, ale jseš úplný H O V …“), chytí se za srdce a postava ještě stihne odpovědět.
- **Konec:** scénka končí zatměním. Hráč prodělal **infarkt** a další den se objeví na recepci se stresem na nule. Všechno rozbité je zase v původním stavu. Seřvaná postava má s hráčem zcela nepřátelský vztah (a když je to opinion leader, odnese to celá jeho parta, zatímco soupeři se zaradují).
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

Budova má sedm podlaží propojených **výtahem**. Po kliknutí na výtah se objeví jeho **ovládací panel**: tlačítka pater (5, 4, 3, 2, 1, P, −1) a u každého popis, co na patře je. Z reproduktoru hraje panflétna verze „Eye of the Tiger“. Tlačítko „Zmáčknout všechno“ výtah urazí.

**Mapa přechodů**

```
5. PATRO   Předsíň ředitele (výtah) ── Kancelář ředitele                      VEDENÍ
4. PATRO   Účtárna (výtah)                                                    ÚČTÁRNA
3. PATRO   Místnost pohody ── Chodba (výtah) ══ sklo ══ Zasedací místnost      PORADY
2. PATRO   Front office (výtah) ── Kukaň vedoucího                             FRONT OFFICE
                └── Kuchyňka (dveře přímo z front office)
1. PATRO   Chodba s kantýnou (výtah) ── Personální oddělení                    HR A KANTÝNA
PŘÍZEMÍ    Recepce (výtah) ── zadní dveře ── Kuřárna ── branka „za budovu“ ── Servisní ulička
−1 SUTERÉN Chodba před IT (výtah) ── IT oddělení, Úklid (zamčeno), Údržba
                ├── Úklidová komora
                └── Údržba (Navrátilova dílna)
```

Ventilační šachta vede z IT oddělení v suterénu ven do servisní uličky za budovou.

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
- *Popelník:* cigareta sníží stres a doplní trochu energie. Kouřit může každý, jen potřebuje zapalovač. Bez něj hráč jen vzdychne: „Cígo by bodlo. Jenže nemám čím zapálit.“
- *Ing. Kouřil*, „manažer kontinuity provozu“, tu stojí celou pracovní dobu (7:30–16:30) a kouří. Nikdy nepracuje (žádost o přidělení agendy podal v roce 2009). Při prvním rozhovoru dá hráči škrtací zapalovač („Uvítací balíček od kuřárny.“).
- *Údržbář Navrátil* sem chodí ze své dílny v suterénu kouřit **každou celou hodinu** (8–17, kromě poledne). Cesta trvá asi deset minut, v kuřárně stojí zhruba od h:10 do h:24. Zdeněk si chodí zapálit v 10:30 a 14:30, ajťák Sam v 15:00, takže se v kuřárně lidé střídají.
- *Lavička* (meditace s výhledem na kontejner) a *plevel*, který „roste z popela“.
- *Kontejner na papír* „plný loňských strategií“. Karton od tiskárny, která se nikdy nevybalila, v něm hráč najde, až když prozkoumá vyústění ventilační šachty v uličce.
- *Branka v drátěném plotu* s kartonovou cedulkou „ZA BUDOVU“ vede do servisní uličky. Při průchodu zarachotí pletivo.

**Servisní ulička za budovou**
Úzký prostor mezi zdí a technikou. Vlhko, kondenzát a trubky, které vedou „ze země do zdi a zase do země“.
- *Vyústění ventilační šachty:* kovový rám přelepený páskou, kudy ven vychází vzduch z IT. Je odtud slyšet smích ajťáků a cítit pizza. Není to kanál, ale konec vzduchotechniky.
- *Cedule „VZDUCHOTECHNIKA – NEZAKRÝVAT“* se smutným smajlíkem.
- Hra hráče k žádnému „řešení“ nenavádí. Na co hráč přijde, to si vymyslel sám.

### 1. patro – chodba, kantýna a personální oddělení (HR)

**Chodba 1. patra**
Výtah ústí na společnou chodbu. Hned vedle výtahu jsou dveře **PERSONÁLNÍ**.
- *Kantýna:* velké výdejní okénko s nápisem KANTÝNA, před ním nerezový pult s gastronádobami a sklem proti kýchání. Za pultem stojí **baristka Terka** (7:30–16:45). V přesčasu je stažená roleta „ZAVŘENO“.
- *Oběd:* front office má výdej **od 12:00 do 12:30** (rozpis dělala paní Zahořklá). Hráč si oběd objedná u Terky v dialogu nebo kliknutím na pult („Objednat oběd“). Jednou denně, stojí 20 minut a přidá 35 energie; potom si hráč sedne s tácem ke stolu. Ve 12:00 to připomene upozornění. Před dvanáctou i po půl jedné Terka odmítne.
- *Menu podle hospodářského cyklu:* každý den v týdnu je jiné a po týdnu se opakuje. Cedulka na pultu ukazuje fázi dne: **Po EXPANZE** (svíčková se šesti knedlíky / vepřo knedlo zelo XXL), **Út KONJUNKTURA** (řízek přes celý talíř / kuřecí steak s hranolkami), **St STAGNACE** (guláš / rizoto z téhož hrnce), **Čt RECESE** (polévka s půlkou knedlíku / těstoviny s kečupem na příděl), **Pá KRIZE** („Synergie“ ze zbytků celého týdne / chleba se sádlem).
- *Dveře do kuchyně* vpravo od okénka jsou zamčené („Kuchyně – vstup pouze pro personál. Personál taky radši ne.“).
- *Stoly se židlemi:* kolem poledne sem chodí kolegové na oběd (Zdeněk v 11:00, Jitka v 11:30, Bára, Vendula, happiness manažerka a údržbář Navrátil ve 12:00, Radim ve 12:30, Šárka ve 13:00). Sednou si ke stolu a jedí. Ludmila a Ondra dál obědvají v kuchyňce na front office.
- *WC ženy* a *WC muži*: zatím jen dveře s hláškou, interiéry nejsou navržené.
- Plakát „OBĚD je investice do výkonu“ a hodiny, které jdou o pět minut napřed.

**Personální oddělení (HR)**
Vchází se z chodby. Béžové stěny, šedý koberec a **blikající zářivky**. Kancelář jako z devadesátých let.
- *Stůl paní Zahořklé:* v šuplíku je schovaná čokoláda. Dá se vzít jen v době oběda, když Ludmila není v místnosti.
- *Starý počítač* (Windows 98): v archivu je loňský report, který zkrátí psaní na 20 minut. Dá se tu i přečíst zápis z porady 2003 nebo zahrát Hledání min.
- *Kávovar „POUZE PRO HR“:* lepší káva než v kuchyňce. Když se díváš, Ludmila si hlasitě odkašle.
- *Nástěnka:* oznámení o povinném teambuildingu, hledaná sešívačka a týdenní menu („zdravá středa“).
- *Bedna s nářadím* se tu objeví až s údržbářem Navrátilem (quest 3, oprava počítače). Dřív tu není.
- *Certifikát ISO 9001* z roku 1998, plakát „KVALITA je naše priorita (1994)“ a prázdný stůl pro kolegu, který nenastoupil od roku 2021.

### 2. patro – front office

**Front office**
Výtah ústí přímo sem. Široká kancelář plná lidí (posouvá se kamera) a hráčovo pracoviště. Zleva doprava: fíkus a barel s vodou, hráčův stůl, stoly Šárky, Franty a Zdeňka, výtah, tiskárna, tabule, volné stoly s fotbálkem, okno, stůl Báry, automat na sladkosti, dveře do kuchyňky, gauč, stoly Jitky a Radima a úplně vpravo **prosklená kukaň vedoucího** se žaluziemi a dveřmi.
- *Tvůj počítač:* chce heslo, které hráč nezná. Výchozí heslo nováčků je „lopata“. Po prvním přihlášení už heslo nechce. Na ploše je soubor **onboarding.mp4**. Poté, co ředitel zadá report, dostane počítač modrou smrt („Kontaktujte IT. IT nekontaktujte.“).
- *Pevná linka* na stole vedle monitoru: samostatný předmět, kterého si hráč musí všimnout. Volat jde na IT helpdesk (linka 4711) a do pizzerie Bit & Byte. Květinářství je zatím schované (bude se hodit v jiném questu); květiny pro Vendulu jdou objednat přes e-shop na počítači.
- *Pizza:* do 16:00 si ji hráč může objednat pro sebe. Za hodinu leží na pultu recepce, odkud si ji vezme do inventáře. Kliknutím ji sní a energie je na maximu. Nevyzvednutá pizza přes noc zmizí. Objednat jde nejvýš jednou za tři odehrané dny (jinak „kurýr na vaši adresu nemá čas“), po 16:00 pizzerie nerozváží.
- *Automat na sladkosti* (vedle dveří do kuchyňky): tyčinka se zasekne, po třech ranách vypadnou dvě. Když automatem zatřeseš, vypadne lísteček „Vidím tě. — Údržba“.
- *Kukaň vedoucího:* přes sklo je vidět Dušan, jak se tváří zaneprázdněně. Když ho hráč otravuje, zatáhne na hodinu žaluzie.
- *Stoly kolegů:* Franta (proteinový šejkr a diář plný „schůzek s klienty“) sedí hned vedle hráče, dál Šárka, Zdeněk, Bára, Jitka a Radim. Kolegové sedí u počítačů zády k hráči. Každý stůl má počítač s vlastním heslem. Židle všude stojí před stolem, u obrazovky.
- *Tiskárna:* bliká, zasekává se a „tiskne jen tehdy, když se nedíváš“.
- *Flipchart* s Q3 cíli a *tabule* s koláčovým grafem „Kam míříme“ (Synergie, Value a ještě jednou Synergie, dohromady 115 %).
- Dva *volné stoly*: hot desk, který nejde zarezervovat, protože aplikace nefunguje, a stůl po kolegovi, který „odešel za novou výzvou“.
- *Stolní fotbálek* („BENEFIT“) a nad ním *kamera*: obraz jde živě Dušanovi do kukaně, aby měl jistotu, že v pracovní době nikdo nehraje. Míček má zamčený v šuplíku. Hrát se nedá.
- *Barel s vodou* a *firemní fíkus Bohouš*, který žíznivě vadne.
- *Gauč:* krátký odpočinek, „nikdo si nevšiml. Doufáš.“

**Kukaň vedoucího front office**
Dušanova prosklená kancelář. Diplom „Manažer roku“ (nominace: Dušan, porota: Dušan), tabule „FEEDBACK: 1. dávat, 2. dávat víc, 3. viz bod 1“, plakát „DELEGUJ – kdo deleguje, nechybuje“, pohovka na „growth session“ a telefon, který zvoní vždycky přesně ve chvíli, kdy po Dušanovi někdo něco chce.

**Kuchyňka** (dveře „KUCHYŇKA“ přímo z front office)
- *Myčka* s hrnky „Nejlepší zaměstnanec“ (když hráč nemá hrnek ani kafe, vezme si další), *kávovar* (espresso s sebou nebo na místě, „cappuccino bez mléka“), *lednice* s výhrůžným lístečkem, *mikrovlnka* a firemní ovoce.

### 3. patro – zasedací

**Chodba**
Zleva: růžové dveře **POHODA ☺** s kytkou, výtah, **prosklená stěna** a skleněné dveře do zasedací místnosti, hodiny a nástěnka s rozvrhem porad. Přes sklo je vidět, kdo je uvnitř a co tam dělá. Je tu lavička „pro ty, kdo přišli pozdě a bojí se vejít“.

**Místnost pohody**
Pastelová místnost happiness manažerky: růžová „pohovka štěstí“ („kdo si na ni sedne, musí se usmívat, stojí to v řádu místnosti“), plakáty „KAŽDÝ DEN je příležitost (povinná)“ a „ÚSMĚV je zdarma (prémie ne)“, umělá kytka („živá by se tu stresovala“) a barel s vodou, ve které plave okurka od března. Dvouhodinový pohovor plný motivačních citátů („Když ti život dá citróny, udělej z nich KPI.“) srazí stres o polovinu, jednou denně.

**Zasedací místnost**
Stůl pro dvanáct lidí („sedí tu čtyři a mluví jeden“), flipchart s grafem, který roste, projektor se slajdem podle typu porady, barel s vodou a **videokonference** s IT, na které od března svítí „Nelze se připojit“.

### 4. patro – účtárna
Karta sem hráče nepustí, dokud mu patro neodblokuje někdo, kdo ví, kde účetní sedí (recepční Dana, údržbář Navrátil, Ludmila nebo Vendula). Po vstupu: „Sakra, tady snad někdo obědval tresku nebo co… to je smrad.“
- Oddělení, které má v účtech naprostý bordel. Celou zadní stěnu zabírají **regály se šanony** („FAKTURY 2003–2009“, „FAKTURY – ???“, „ÚČTENKY“ a nejplnější „NEZAÚČTOVÁNO“), k horním šanonům vedou **dřevěné schůdky** s cedulkou „NESTOUPAT – BOZP“. Mezi regály rachotí **děrnoštítkový počítač** „MZDY · 1974“ (točí se pásky, blikají kontrolky, čtečka polyká štítky), na kterém se jednou za kvartál přepočítávají mzdy. U zdi krabice „ÚČTENKY 2019 – ZAÚČTOVAT DO 2020“, certifikát „Rok bez jediné chyby – 1997“ a plakát „PŘESNOST NA HALÉŘ“.
- **Po celé podlaze se válejí archy papírů a účtenky** (účtenka z benzinky z roku 2014 s otázkou „SCHVÁLENO?“, faktura od neexistující firmy proplacená třikrát).
- Tři účetní (Marcela, Jiřina, Hana) v sukních, bílých košilích, lodičkách a s brýlemi **sedí u počítačů zády k hráči a hekticky pracují**: zběsile buší do klávesnic, cukají hlavou a nad nimi létají papíry. Na stolech dětská počítadla a kalkulačky s páskou. „Děláme strašně důležitou práci, běžte za Bobanem.“
- Vpravo ve zdi je velký **bankovní trezor** (kulaté ocelové dveře s kolem) a vedle něj **oční skener** „IRIS ID“. Trezor povede do samostatné místnosti, zatím je ale zamčený: kolo se nepohne a skener hlásí „SÍTNICE NEROZPOZNÁNA“. Místnost za trezorem ani vedlejší úkol na otevření zatím nejsou hotové.
- **Boban** (taky sedí u počítače a pracuje), jediný muž v kolektivu, pátým rokem. Rostou mu prsa a sladil se mu cyklus s Jiřinou. Na stole hromada 5 482 faktur a hrnek čaje, ze kterého místo sáčku visí šňůrka od tamponu.

### 5. patro – vedení společnosti

**Předsíň ředitele**
Výtah ústí rovnou do předsíně. Vlevo je výtah, uprostřed stůl asistentky Venduly, dřevěná šatní skříň a vpravo dveře do ředitelny („ING. VRÁNA“) s kávovarem vedení. V přesčasu (od 16:45) jsou dveře do ředitelny zamčené („Po 16:45 se vedení nezastihne.“).
- *Stůl asistentky:* v šuplíku je klíček od její skříně. Prohledat se dá jen, když Vendula není v předsíni.
- *Skříň asistentky:* dřevěná dvoukřídlá, vlevo od ní stojí lodičky, kabelka a psaníčko. Uvnitř visí oblečky, které firemní dress code nezná, plyšový jednorožec a… to, co chce Kája (pravá podprsenka).
- *Pohovka pro čekající* s časopisy „Golf Revue“ z roku 2016, zarámované **firemní hodnoty** „SÍLA · DISCIPLÍNA · CÍLEVĚDOMOST · PROFIT“ (někdo připsal tužkou „Lidi?“ a někdo jiný to vygumoval) a ředitelův kalendář (golf, golf, porada o golfu).

**Kancelář ředitele**
Ředitel tu opravdu hraje **minigolf na koberci**: přes perský koberec je natažená umělá dráha s jamkou „Q3“ a on s holí v ruce pateuje, míček kvartálně míjí jamku. Míček se po dráze kutálí, i když tu ředitel zrovna není; hráč pak poznamená: „Ředitel Vrána puttuje, i když není zrovna v kanclu.“ Kolem mahagonový stůl, kožená pohovka na „zpětnou vazbu“, knihovna, ve které jsou „jen hřbety nalepené na desce“, a fotka ředitele s golfovou holí.

### −1 Suterén – IT

**Chodba před IT kanceláří**
Šero, beton, pavučiny v rozích a blikající zářivky. Zleva doprava: výtah, koš u zdi, dveře **ÚKLID** (zamčené, klíč má Božena), vyškrábaný nápis „Nechť tě Síla provází“ se světelným mečem, dveře **ÚDRŽBA**, krabice se starými grafickými kartami a kabely („NEVYHAZOVAT – K.“), cedule „POZOR – OBJEKT STŘEŽEN VYSAVAČEM“, **dveře do IT** („NEKLEPAT. NAPIŠTE TICKET.“) se skenerem, hranaté potrubí vzduchotechniky, které vede ze stropu kolenem do zdi, a truhlík s mexickými kaktusy.
- *Obličejový skener:* hráčův obličej nepozná („Zaměstnanec? Nepravděpodobné.“), kartu nebere („od roku 2015“), ředitelský výraz odmítne („Ředitel do sklepa nesmí“). Fotku šéfa IT ale pustí: hráč ji vybere v inventáři a použije na skener.
- *Kamery* (jedna s PIR čidlem, další vykukuje z kaktusů), *robotický vysavač* s „minou“ z kartonu, který jezdí sem a tam, a hučící *vzduchotechnika*.

**IT oddělení**
Kancelář bez oken a pořádný bordel. Pracuje tu pět ajťáků, většinu práce za ně dělá AI. Dveře z chodby vedou doprostřed místnosti: vlevo je gauč, Ondrův a Kájův stůl, tabule ze sprintu, vitrína a pingpong; hned vpravo od dveří skříň s bazalkou (u ní Vítek), dál Mirkův stůl, serverovna a v rohu těžební rig se Samem.
- *Těžební rig:* dvacet grafických karet těží bitcoiny za firemní elektřinu („vytápění suterénu“).
- *Skříň s fialovým světlem* a cedulkou „BAZALKA“. Bazalka takhle nevoní.
- *Hřbitov staré techniky:* CRT monitory a počítač s nálepkou „Stážista č. 7 – nevyhazovat“.
- Monitory, sedm krabic od pizzy (v jedné je pizza, nikdo neví ve které) a koš přetékající plechovkami a kabely.
- Ponožka na gauči a druhá pod Ondrovým stolem.
- *Pingpongový stůl:* síťka je z ethernetového kabelu. Jedna hra s Mirkem za den (Mirek se u každého bodu ptá AI).
- *Plakát Star Wars* s podpisem „Kája, 1999, fronta na premiéru“, „pojištěný líp než servery“, a plakát „NEPTEJ SE (ale napiš ticket)“.
- *Tabule ze sprintu* přestěhovaná z front office („SPRINT 47 – refaktor refaktoru – meeting o meetinzích – DEADLINE: VČERA“).
- *Serverovna* v rohu: servery „PROD-02“ a „AI – NEVYPÍNAT“ a mezi nimi **basy piva** („chlazení serverů“ na faktuře).
- *Vitrína trofejí IT* („Síň slávy IT“): kšiltovka s logem, sluchátka, trofej z turnaje ve fotbálku, vstupenka na vánoční večírek 2019, reklamní flashka, diplom „za účast na teambuildingu“, klávesnice, do které ředitel vylil kafe, myš z roku 1998, poslední funkční toner a místo „REZERVOVÁNO – SÁZKA S ÚČTÁRNOU“. Po Kájově obchodu v něm visí podprsenka s cedulkou „V. 2026 (údajně)“.

**Údržba – Navrátilova dílna** (dveře „ÚDRŽBA“ z chodby před IT)
Regály s izolepou a prázdnou krabicí „ZÁŘIVKY“, kalendář s auty a slečnami z roku 2019, cedule „ZÁKAZ KOUŘENÍ“ s plným popelníkem pod ní. Na stole Navrátilův počítač (heslo „lakatos67“), který je beznadějně zavirovaný: vyskakují chybová hlášení a po liště se procházejí tanečnice. Vedle rachotí jehličková tiskárna.
- *Ponk s nářadím:* svěrák, rozebraný zdroj a pájka, nad ním děrovaná deska s kladivem, klíči, pilkou a kleštěmi. Šroubovák chybí, zbyl po něm jen obrys fixou.
- *Prosklená lednice narvaná pivem* s cedulkou „CHLAZENÍ ZÁŘIVEK“ (zářivky v ní nejsou) a vedle tři prázdné **basy piva** na sobě „pro případ zálohy“.
- *Harampádí:* paleta, pneumatiky se starým větrákem, dopravní kužel, převrácená kancelářská židle, krabice „VÁNOCE 2009“ s prasklým monitorem, plechovky barvy. Všechno „se ještě může hodit“. K tomu stůl, rozbité počítače „na díly“ a bedna s nářadím „NESAHAT – NAVRÁTIL“.

**Úklidová komora**
Regály s čisticími prostředky, kbelík a krabice **ztráty a nálezy** s věcmi z vánočního večírku 2019. Je zamčená; klíč půjčí uklízečka Božena (za kafe). Odemyká se tak, že hráč klíč vybere v inventáři a použije na dveře.

---

## Postavy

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
Má hráče zaškolit, ale nemá z toho nic, tak to neudělá („Čas jsou peníze, kámo.“). Dvakrát denně má „schůzku s klientem“, ve skutečnosti chodí do fitka naproti, proto bývá mezi desátou a půl dvanáctou a mezi druhou a půl čtvrtou pryč. Na lichotku o postavě roztaje.

### Kolegové z front office: Jitka, Radim, Šárka, Zdeněk
Nikdo z nich hráče nezaškolí, každý má svůj důvod. Jitka „má hovor“ (na lince nikdo není). Radim dělá uzávěrku za březen, která mu nesedí o tři koruny. Šárka je tu „taky nová“, čtvrtým rokem, a pořád čeká, až ji Franta zaškolí. Zdeňkovi schvalují popis pracovní pozice od roku 2011, takže zaškolení „není jeho agenda“.

### Ředitel Vrána
Šéf se svou vlastní logikou. Mluví v buzzwordech („Synergie!“), chce, aby v reportu „všechno rostlo, i to, co klesá“, hraje golf („to je taky networking“), v kanceláři minigolf („Každý pat je rozhodnutí. Každá jamka je kvartál.“) a cizí práci si přivlastňuje. Na stížnost na nefunkční počítač (nabízí se, až když ji hráč opravdu zažil) odpoví „Co jsem právě říkal? Synergie!“. Reporty nečte, kouká jen na barvy grafů.

### Ajťák Ondra – IT podpora
Sluchátka, tři monitory, cedulka „NEPTEJ SE“. Sedí ve sklepě („Nepotřebujem okna. Svět je v monitoru.“). Nahoru nechodí, ale vzdáleně to spraví. Bez ticketu nic nedělá a bez kafe nefunguje, „ani on, ani tvůj počítač“. Na oběd chodí v 11:59, aby měl nejlepší místo u mikrovlnky („Na obědě nejsem IT. Jsem jen chlap s gulášem.“).

### Ajťák Kája – IT podpora, 2. linie
Culík, brýle a vitrína trofejí IT (rozlitá klávesnice, myš z roku 1998, trofej z fotbálku…). Jako jediný je ochotný jít nahoru osobně, ale jen za protislužbu: **podprsenku asistentky ředitele** („Do vitríny. Je to sázka. Neptej se.“). Kdo ho nahlásí, pro toho bude navždy „udavač“.

### Ajťák Mirek – operátor AI
Všechno přeposílá AI („AI říká, ať se zeptáš AI.“). Má plný úvazek, protože „kontroluje, jestli AI kontrolovala“. Nevědomky prozradí, že skener zná šéfa IT líp než ajťáky.

### Asistentka Vendula – asistentka ředitele
Strážkyně předsíně v 5. patře. Je přísná, sebevědomá a „ví, kdo co bere z kuchyňky“. Nosí bordó halenku s výstřihem, úzkou sukni nad kolena a tmavé punčochy s podvazky, které vykukují zpod lemu. Většinu hodiny sedí u počítače, mezitím zalévá kytku, dělá si kafe, upravuje se u skříně nebo rovná polštáře na pohovce. Bez karty nikoho nepustí. Na oběd chodí ve dvanáct a ráda zdůrazňuje, že skříň má zamčenou. Za dvanáct let jí nikdo neposlal ani kaktus. Když jí někdo objedná květiny, jde si pro ně na půl hodiny na recepci a předsíň zůstane bez dozoru. Kdo ji osobně požádá o podprsenku, toho do deseti minut vyhodí Ludmila.

### Uklízečka Božena – úklid
Starší, robustní a nic ji nepřekvapí („Od doby, kdy tu byl ještě koberec. Koberec odešel. Já zůstala.“). Nosí mop a kde stojí, tam vytírá (při rozhovoru přestane). Obchází budovu (komora, kuchyňka, recepce, sklep, front office) a hlídá ztráty a nálezy. Když se jí hráč přizná, pro koho to je, řekne mu, že jedna podprsenka je ve ztrátách a nálezech v úklidové komoře, a klíč mu půjčí za kafe: „Klíče vám půjčím, ale nejdřív mi doneste kafe. Od rána tady vytírám a všichni po mně akorát šlapou.“ Dokud běží Kájova sázka, je celý den na chodbě před IT.

### Údržbář Navrátil – údržba budovy a opravy
Montérky, knír, pupek. Starý harcovník, který „pracuje tu od dob státní tiskárny“ a tiskárny nesnáší. Má plno klíčů, „protože nikdo nic nezamyká“. Opravuje budovu i počítače („Vím přesně, co tomu je – je to rozbitý.“) a na počítač z personálního nedá dopustit („procesor 486, GeForce 2 a SoundBlaster – tomuhle ti kluci dole nerozumí“). Tiskárnu opraví kopnutím „z levé strany, na úrovni loga“.
- *Rutina:* od 7:00 v dílně v suterénu, každou celou hodinu na cígo do kuřárny (tam pouští drby, třeba o tom, co ředitel na reportech chce vidět), v poledne oběd v kantýně, v 18:00 zamyká budovu. Během questu 3 opravuje starý počítač na personálním.
- Kouří, ale jen když se nedívá Ludmila. Na cigaretě si postěžuje a podle toho, jak hráč reaguje, se vztah posune o −1 až +1. Pak hráči vždycky půjčí nářadí z bedny.

### Boban a účetní Marcela, Jiřina a Hana
Účtárna ve 4. patře. Účetní „dělají strašně důležitou práci“ a všechno posílají za Bobanem. Boban je pátým rokem jediný muž v kolektivu a za jídlo udělá cokoliv, třeba i přednostní proplacení faktury.

### Ajťák Sam a ajťák Vítek
Sam dělá „infrastrukturu“, tedy těží bitcoiny („Elektřinu platí firma, teplo má sklep, zisk mám já. Synergie.“). Vítek dělá „botaniku“ ve skříni s fialovým světlem („Jsou citlivé na stres.“). Počítač hráči nespraví ani jeden.

### Vyšší management: Radek Šváb, Ing. Sýkorová, Mgr. Holub
Vedoucí IT, finanční ředitelka a obchodní ředitel. V budově jsou jen v pátek od devíti na „poradě vyššího managementu“. Jinak je Radek jen portrét na recepci a hlas v telefonu, když volá Ludmila.

### Radka Šťastná – happiness manažerka
Pastelová, neustále usměvavá a povinně pozitivní. Měří štěstí zaměstnanců dotazníkem („kdo ho nevyplní, je nešťastný, a to pak řešíme – dotazníkem“). Nikdo si nepamatuje, kdo ji na páteční poradě vyššího managementu navrhl. Sedí v místnosti pohody ve 3. patře (8:30–17:00, ve 12:00 obědvá v kantýně).

### Baristka Terka – kantýna
Stojí za výdejním pultem kantýny v 1. patře (7:30–16:45). Je „baristka“, i když kávovar jim vzali na personální („Jako firma bez strategie.“). Front office vydává obědy 12:00–12:30. Menu jede podle hospodářského cyklu: v pondělí expanze, v pátek krize („V pondělí zase rosteme.“).

### Kreativka Bára – grafická designérka
Kreativní, veselá a vapuje mango („to je aromaterapie“). Dělá logo, které je kruh, a klient chce, aby byl „víc kulatý“. Prozradí korporátní barvy („dynamická modř a progresivní oranž“). Má ráda fíkus Bohouše.

### Ing. Kouřil – manažer kontinuity provozu
Věčný kuřák v kuřárně. Stojí tam celou pracovní dobu, kouří a vyfukuje kroužky. Nikdy nepracuje: „V roce 2009 jsem podal žádost o přidělení agendy. Odpověď zatím nepřišla.“ Ředitel ho chválí za stoprocentní docházku („Nikdy se nezeptal kam.“). Hráči dá zapalovač a dá si s ním cigaretu (jednou denně, stres −1).

---

## Questy

### Začátek: recepce, HR, front office

1. **Ohlas se na recepci.** Dokud to hráč neudělá, nikam ho nepustí: výtah má mrtvá tlačítka a u zadních dveří na něj Dana zavolá. Dana zjistí, že nováček nemá kartičku, a odblokuje mu výtah jen do 1. patra.
2. **Vstupní pohovor u Ludmily** (1. patro, dveře PERSONÁLNÍ hned vedle výtahu). Vstupní dotazník a zaměstnanecká karta. Dokončení rozhovoru stojí nervy (stres +1). Na konci si hráč může říct o **onboardingový balíček**: Ludmila na něj zapomněla, chvíli to zamlouvá („Onboarding není krabička. Onboarding je proces.“) a pak ho vydá. V inventáři se balíček kliknutím rozbalí na hrnek „Vítej“, Lexaurin „Vydrž to“ (kliknutím sníží stres) a propisku. Karta pustí výtahem jen do některých pater: vedení v 5. patře je „pouze na pozvání“. Ludmila pošle hráče za vedoucím na front office.
3. **Seznam se s Dušanem** (2. patro, kukaň vpravo). Dušan hráče falešně srdečně přivítá, vysvětlí, kdy jsou porady, zavolá si Frantu a přikáže mu nováčka zaškolit. Franta řekne: „Běž si sednout na svoje místo, já za tebou dojdu.“

### Quest „Zaškolení“

Hráč si sedne k počítači, ten chce heslo a Franta nepřijde. Co se dá zkusit:
- **Franta** odpovídá vyhýbavě („Prostě děláš front office. To se poddá.“). Když hráč naléhá, řekne to narovinu: nic z toho nemá a jen mu to sežere čas.
- **Kolegové** mají výmluvy (viz postavy).
- **Dušan:** jakmile hráč začne vysvětlovat, zazvoní mu telefon, vyhodí ho zpátky na front a zatáhne žaluzie.
- **HR:** Ludmila se rozčílí na celý front office, „eskaluje to“ a napíše Dušanovi e-mail. Nestane se nic, jen se o stupeň zhorší vztah s Dušanem.
- **Kdokoli v budově:** dokud quest běží, dá se každého zeptat, o čem ta práce vlastně je. Odpovědi jsou vyhýbavé: o hodnotách, o spokojenosti zákazníků, o profitu, „o bordelu“ (Božena), „o ticketech“ (Ondra).

**Drby.** Po vstupním dotazníku je hráč vyslechne při prvním vstupu do kuchyňky nebo do kuřárny: paní Marcela a paní Jiřina z účtárny tam skutečně stojí (v dialogu se přepíná portrét podle toho, kdo mluví), proberou ředitele, Dušana a hlavně to, že **Franta schůzky s klienty finguje a chodí místo nich do fitka**. S tím se dá naložit čtyřmi způsoby:
- **Napráskat to na HR:** „Já to věděla! No jasný, přece by nezhubnul jen tak.“ Vztah s Ludmilou vyletí na maximum, se všemi na front office včetně Franty spadne na minimum. Franta pak hráče zaškolí, protože musí.
- **Napráskat to Dušanovi:** vztah s Frantou spadne na minimum, s Dušanem se o stupeň zlepší („To je ownership.“). Franta pak hráče zaškolí.
- **Zalichotit Frantovi** („Ty jsi teda vymakanej.“): vztah s Frantou se o stupeň zlepší a Franta všechno prozradí sám.
- **Říct mu, že o fitku víš:** Franta se lekne a prozradí totéž, ale vztah s ním spadne na minimum.

Ve všech případech se hráč dozví, že IT dává nováčkům výchozí heslo **„lopata“** a že na ploše je onboardingové video. Přihlásí se (od té chvíle už počítač heslo nechce) a spustí **onboarding.mp4**: „Školení o BOZP a požární bezpečnosti trvalo 2 hodiny.“ Herní čas se o dvě hodiny posune a quest končí.

**Když to hráč nestihne:** quest pokračuje další den, jen se každé ráno zvedne stres. Čtvrtý den ráno si hráče zavolá Dušan, seřve ho, že nic nedělá a proč dávno něco neřekl (vztah −2), a heslo mu řekne sám.

### Quest „Report“

Hned po zaškolení zazvoní hráči na stole telefon. Volá Dušan: ředitel Vrána potřebuje report, Dušan na to „nemá kapacitu“, takže to má hráč vyřešit za něj. Tím se hráči odemkne 5. patro.

1. **Zajdi za ředitelem** (5. patro). Zadá čtvrtletní report do 17:00 (při zadání po 13:00 do druhého dne).
2. **Vrať se k počítači.** Najednou je na něm modrá smrt.
3. **Rozchoď počítač** – IT řetězec (viz níže).
4. **Napiš report** (1 h, s archivem z HR jen 20 min, s nepřátelským IT o 20 min víc).
5. **Vytiskni ho.** Tiskárna se zasekne v „zásobníku C“, takže je potřeba najít údržbáře Navrátila.
6. **Vyzvedni report** („ještě teplý, voní tonerem a úspěchem“).
7. **Odevzdej ho řediteli.** Hotovo, a můžeš jít domů hlavním vchodem.

### IT řetězec: modrá smrt
1. **Modrá obrazovka.** Restart nepomůže a počítač na IT nezavolá. Hráč si musí všimnout **pevné linky** na stole.
2. **Hlasový automat** („Centrum digitální podpory“) je obří strom zdvořile absurdních voleb. Každé zmáčknutí stojí minutu a trochu stresu, z každé úrovně se dá vrátit hvězdičkou do hlavní nabídky a operátor (0) je „vyhrazen členům vedení“. Ukázky větví:
   - *hardware:* přítomné × nereagující × „jen v evidenci majetku“ zařízení. „Zařízení je přítomno, zapnuto, a přesto voláte.“ Popis zvuku („ticho, které je slyšet“ → HR). Upřesnění odstínu modré (královská, ocelová, dynamická korporátní = „to je brand“, se smutným smajlíkem).
   - *software:* e-maily („pro snížení počtu e-mailů zašlete e-mail“), platforma Corpora Synergy (sdílení na roadmapě 2027), operační systém („systém, který nic nehlásí, je zdravý systém“).
   - *přístupy:* obnova hesla vyžaduje heslo, nezaložený účet je „nezablokovatelný“, hlasové ověření pozná hráče jako „Sešívačku z HR“.
   - *jiný požadavek:* velmi urgentní požadavky jen s číslem ticketu, který přidělí operátor.
   K operátorovi vede jediná cesta: modrá obrazovka se smutným smajlíkem → „trvám na řešení“ → průzkum spokojenosti → eskalace dopadu → kritický dopad s potvrzením směrnice 412/2024. Pak automat hlásí „Vyčerpali jste všechny možnosti samoobsluhy. Jsme na vás hrdí.“ a nabídne už jen dvě možnosti: **9 – operátor**, nebo **zavěsit**. Fronta trvá 25 minut (+stres). Pak automat vytáčí pracovníka podpory, ale **nikdo to nezvedne** („Pravděpodobná příčina: pracovní vytížení.“ V pozadí cinká pingpongový míček.). Požadavek se aspoň automaticky zaeviduje jako **ticket č. 4711** a automat dodá, že osobní návštěvy IT přijímá v suterénu. „Nepřijímá.“
3. **Dostat se do IT.** Dveře jsou zamčené a skener hráče nepozná. Dvě cesty:
   - **Fotka šéfa IT:** po prvním kliknutí na skener si vzpomenout na portrét Radka na zdi slávy v recepci, vzít fotku a přiložit ji ke skeneru („Vítejte, Radku. Máte 4 812 nevyřešených ticketů.“).
   - **Kouř ve ventilaci:** po prozkoumání vyústění šachty v uličce vytáhnout karton z kontejneru v kuřárně, vybrat ho v inventáři a použít na vyústění šachty, pak na něj stejně použít zapalovač (dá ho Ing. Kouřil v kuřárně). Ventilace „funguje obráceně, jako všechno v téhle firmě“, a kouř nasaje do sklepa. Ajťáci otevřou dveře a větrají (stres +2). Na tohle řešení musí hráč přijít sám, hra ho k němu nenavádí.
4. **V IT se ti vysmějí** (Ondra, Kája, Mirek a AI, suchým korporátně-ajťáckým humorem) a pošlou tě **restartovat počítač** (stres +3, jednou). Že už jsi to zkoušel, ti nevěří („Uživatelé vždycky restartovali. Podle logů nikdy.“). Restart samozřejmě nepomůže. Na modré obrazovce jde „obyčejný“ restart zkusit jen jednou; kontakt na IT (linka 4711) se dá najít kdykoli.
5. **Podruhé v IT.** Nahoru pořád nikdo nejde. Řešení:
   - **Poctivě:** ticket + kafe (hrnek z myčky → kávovar) → Ondra to spraví vzdáleně.
   - **Kájův obchod:** donést mu podprsenku asistentky ředitele. Pak jde nahoru osobně a podprsenka skončí ve vitríně. Ajťáci věří, že je Vendulina, ať je odkudkoli. Zdroje:
     - *skříň asistentky (pravá):* když Vendula není v předsíni (oběd 12–13, nebo půlhodina u květin na recepci, které jí hráč objedná z e-shopu na zvolenou hodinu), vzít klíček ze šuplíku a skříň vybrat (stres +2);
     - *ztráty a nálezy (falešná):* Božena řekne, že jedna je v úklidové komoře, a za kafe půjčí klíč (hrnek z myčky → kávovar → kafe Boženě, dialogem nebo z inventáře; hrnek vrátí). Komoru hráč odemkne klíčem z inventáře a podprsenku si vezme z krabice sám. Při předání Kájovi si pomyslí „Sakra, doufám, že mi to sežerou…“ (stres +5, ale nejvýš na 9/10).
   - **Nahlásit to na HR:** Ludmila zavolá šéfovi IT a počítač je hned spravený. IT tě ale nenávidí: oslovuje tě „udavači“ a při psaní reportu ti pustí povinné aktualizace (+20 min).
   - **Požádat asistentku osobně:** urazí se, zavolá Ludmilu a ta tě **vyhodí**. Konec hry.

### Quest „Velký obchodní případ“: Získat Frantův e-mail

Začíná ráno po dni, kdy hráč odevzdal report. Franta má ten den sick day („vylil se jak kytka“) a v budově není. Jakmile hráč dorazí na front office, Dušan si ho zavolá do kukaně: Franta má otevřený největší případ kvartálu, Kalous & syn, a hráč ho má dotáhnout. Všechny informace jsou ve Frantově e-mailu a Dušan slíbí, že zavolá na IT, ať mu je přepošlou („zkusím nezapomenout“). Otázka „Co tady vlastně děláme?“ stojí karmu −1 („Na takový blbý otázky fakt nemám čas.“).

V hráčově poště nic není: Dušan na IT zapomněl a teď nemá čas (zvoní mu telefon, zatahuje žaluzie). Na personálním mezitím **údržbář Navrátil** (montérky, knír, pupek) opravuje starý počítač, z něhož létají jiskry. Ludmila za ním nervózně přechází: „Jestli to neopraví, tak neodejdou mzdy, ty se totiž počítají v systému, který jede jenom v DOSu.“

Quest **„Získat Frantův e-mail“** je jedna lineární posloupnost (žádné alternativní cesty). Hráč musí projít Frantovým počítačem i účtárnou.

1. **IT je zavřené.** Na dveřích IT visí lísteček „Jsme na teambuildingu.“ (hráč: „Paráda. Tak to si budu muset poradit sám.“). IT se vrátí až ve chvíli, kdy hráč najde poptávku ve Frantově počítači. Návštěva sklepa je nepovinná.
2. **Přístup do Frantova počítače.** Heslo „biceps“ zná hráč až z plakátu, nebo od Káji (viz níž). Do té doby přihlášení nejde ani se správným heslem a chybné heslo hráče nikdy nezablokuje. Šuplík Frantova stolu je zamčený („Třeba má někde napsaný heslo. Tohle bych mohl něčím vypáčit.“).
3. **Nářadí.** Navrátilova bedna na personálním je bez svolení tabu („Na to nehrabej!“) a na prosbu o páčidlo Navrátil odsekne „Myslíš si, že jsem snad půjčovna nářadí?“. Na cigaretu nepůjde, dokud za ním stojí Ludmila („…tak Ludmile praskne žilka“). Pozvání funguje stejně pro kuřáka i nekuřáka.
4. **Odlákání Ludmily.** „Nevíte, co se stalo s Dušanem? V kuchyňce na front office se o něm teď všichni baví.“ – „Cože? A co říkají?“ – „No, to si radši poslechněte sama.“ Ludmila odejde na hodinu do kuchyňky (s ní i kolegové z front office, nad hlavami se střídají drby). Když se vrátí dřív, než hráč Navrátila vytáhne, jde to zopakovat.
5. **Cigareta v kuřárně.** Útrpně dělnický rozhovor o pěti tématech: žena a garáž, drahé pivo, zánět na prdeli, špatné nářadí a mladí, staré časy. U každého tématu volí hráč tón (empatie / zdvořile / netaktně) nebo rozhovor ukončí dřív (zdvořile, nebo hrubě; tlačítko „Típnout to a jít“ se počítá jako hrubý konec). Vztah s Navrátilem se změní jen jednou za celou scénu, o −1, 0 nebo +1. Každá varianta končí stejně: „Hele, tys vlastně potřeboval nějaký nářadí, ne?“ – „Jo, nemáte nějaký páčidlo?“ – „Nevím, mrkni se mi do bedny. Půjč si, co potřebuješ. Ale jmenuje se to Navrátil.“ Od té doby má hráč k bedně trvalé svolení. Krádež šroubováku ani časové okno už ve hře nejsou.
6. **Šuplík a plakát.** V bedně: „Sakra, páčidlo ani šperhák tady není. Tak vezmu aspoň šroubovák.“ Šroubovák použitý na šuplík zmizí, šuplík zůstane otevřený a v něm je plakát Arnolda. V inventáři se otevře přes celou obrazovku se zakroužkovaným bicepsem a slovem „Heslo“.
7. **Frantův počítač.** V koši fotky z posilovny, v poště pošťuchování o mrtvém tahu a poptávka Ing. Kalouse „Poptávka služeb Corpora pro celou síť našich poboček“: PREMIUM balíček pro celou síť poboček, individuální cenová nabídka, konkurence Pocora a prosba sdělit nabídku telefonicky na číslo 731 555 019. Množství v těle e-mailu není. Příloha **Specifikace_PREMIUM.xlsx** je vidět, ale „Zablokováno firemním bezpečnostním systémem“. Po přečtení se poptávka jednou přepošle do hráčovy pošty (příloha dál blokovaná), hráč si pomyslí „PREMIUM balíček pro celou síť poboček? Tak to by mohl být slušnej kšeft. Jenže bez tý přílohy nevím, co všechno chtějí.“ a IT se vrátí z teambuildingu (lísteček zmizí).
8. **IT a zářivka.** „Jo, to bude v karanténě. To ti můžeme vytáhnout, ale teď řešíme kritickej bezpečnostní incident.“ – „Co se stalo?“ – „Praskla nám zářivka.“ – „A to je bezpečnostní incident?“ – *ukáže na lampu* „No samozřejmě. Kytky nerostou.“ Když hráč nabídne pomoc: „Sežeň nám novou a tu přílohu ti hned vytáhneme. Ale musíš spěchat.“ (časový limit není).
9. **Objednávka.** Regály v Navrátilově dílně jsou prázdné. Navrátil („V kumbále už nejsou žádný zářivky.“) dá heslo vždycky, jen jiným tónem podle vztahu: „Jestli došly, tak je objednej z mýho počítače. Heslo je lakatos67.“ Objednávka na zavirovaném počítači vytiskne na jehličkové tiskárně jednu fakturu („Tak a teď to ještě někdo musí zaplatit.“).
10. **Účtárna.** Na „Kde jsou účetní?“ odpoví Dana, Navrátil, Ludmila nebo Vendula a natrvalo odemknou 4. patro. Při první návštěvě: „Sakra, tady snad někdo obědval tresku nebo co… To je smrad.“ Účetní posílají s fakturou za Bobanem.
11. **Boban.** „Jo, jasně, proplatím. Mám tady před tebou jenom dalších pět tisíc čtyři sta osmdesát dva faktur.“ – „A nešlo by to nějak přednostně?“ – „Šlo. Ale mám hlad.“ Jídlo je vždycky v lednici v kuchyňce (krabička „VENDULA – NESAHAT“, když dojde, je tam další), poslouží i pizza. Dialogem nebo z inventáře: „Tak jo. Máš to proplacený.“ Jídlo i faktura zmizí.
12. **Recepce.** Balíček se zářivkou se hned objeví na pultu („Fíha, to je rychlost.“), vzít ho jde i přes Danu. Před proplacením tam není a dvakrát ho vzít nejde.
13. **Výměna.** Se zářivkou (dialogem nebo z inventáře) lampa v IT znovu svítí: „Výborně. Bezpečnostní incident vyřešen.“ Zářivka zmizí a IT pošle e-mail „Uvolněná příloha – poptávka PREMIUM“. Na Frantově počítači zůstává příloha v karanténě.
14. **Konec.** Když hráč otevře přílohu ve své poště, uvidí řádek „Pterodaktyl … 1 000 ks“. Quest se tím splní a začne **„Zjistit cenu Pterodaktylu“**.

**Cenová nabídka po telefonu.** Na pevné lince na hráčově stole přibude „Zavolat Ing. Kalousovi (731 555 019)“. Kalous se ptá, co mu Corpora nabídne, Pocora už nabídku poslala. Hráč nabídne ceníkové ceny (0 %), nebo slevu 10 %, 30 % či 50 % (případně hovor odloží: „Zavolám vám zpátky.“). Ať nabídne cokoliv, Kalous poděkuje a dá vědět do zítra. Ten den se už nic nestane, další hovor skončí na záznamníku.

**Druhý den u Dušana.** Jakmile hráč ráno přijde na front office a Dušan sedí v kukani, zavolá si ho („Nováčku! Ke mně do kukaně! Okamžitě!“, stres +1):
- **0 % a 10 %:** seřve ho, že zákazník chtěl jít ke konkurenci, ale on jako správný manager to zachránil (za ceníkové ceny přece nikomu neprodáváme; deset procent je „sleva jak na včerejší rohlíky“);
- **30 % a 50 %:** hráč se snad zbláznil a rozdíl mu Dušan strhne z výplaty (zatím jen hláška, peníze ve hře nejsou).
Pak vždycky: Kalous bere, je to skoro tisíc kusů balíčků PREMIUM služeb a takové množství možná ani není na skladě. Hráč má zajít do **skladu na logistiku** a zajistit, ať to zákazník dostane. Tím quest končí a začíná nový hlavní quest (sklad a logistika). Jeho obsah ani místnost skladu zatím ve hře nejsou.

**Kájova zkratka (odměna za pravou podprsenku).** Kdo v questu s počítačem donesl Kájovi opravdu Vendulinu podprsenku ze skříně (ne tu falešnou ze ztrát a nálezů), potká Káju během teambuildingu střídavě v kantýně a v kuřárně (po půlhodinách, 8–17). „Ty vole, já tomu pořád nemůžu uvěřit. Tys jí tu podprsenku fakt ukradl! Ty seš legenda.“ Na prosbu o Frantovo heslo: „Pro tebe? Počkej.“, chvíle IT magie v mobilu a „Biceps. Má tam biceps.“ Heslo připomene, kolikrát hráč chce. Zkratka přeskočí jen nářadí a plakát. Přílohu dál blokuje IT, celá cesta přes zářivku a účtárnu zůstává.

**Starší uložené hry:** dokončená stará cigareta (kamarád i uražený Navrátil) se převede na trvalé svolení k bedně. Rozpracovaná cesta přes IT zůstane, jen je napřed potřeba najít poptávku ve Frantově počítači (ajťáci jsou do té doby na teambuildingu). Quest dokončený postaru zůstává dokončený.

### Porady (od druhého dne)
- **Kdy:** úterý briefing, středa brainstorming, čtvrtek retrospektiva. Vždy 9:00–10:00 v zasedací místnosti ve 3. patře. Vede je Dušan, zapisuje Šárka, chodí celý front office, Ludmila a Bára; IT je „připojeno“ videokonferencí.
- **Příchod:** porada sama stresuje: každý příchod +1 stres, pozdní příchod celkem +3 (za jednu poradu jen jednou). Kdo je v místnosti před devátou, dostane pochvalu (lepší vztah s Dušanem). Do 9:10 je to v pořádku. Později se Dušan urazí a Šárka si to zapíše „s vykřičníkem, dvěma“.
- **Neúčast:** na počítač přijde od Dušana e-mail se „zpětnou vazbou“. Při druhé neúčasti píše Ludmila. Při třetí si hráče předvolá HR a dostane **výpověď**.
- **Průběh:** nespouští se dialog, repliky se objevují nad hlavami. Porady jsou o ničem: „Minulý týden jsme udělali velký krok vpřed. Kterým směrem, ukáže až další kvartál.“ – „Inovace inovace. To je inovace na druhou.“ – „Co budeme dělat jinak? Nic. Ale budeme tomu říkat agilně.“
- **Dotaz na hráče:** zhruba v půlce se Dušan obrátí na hráče (jak probíhá zaškolení, stav reportu, nápad, poučení z incidentu). Hráč může udělat dojem (lepší vztah s Dušanem), zlehčit to (Dušan se urazí, kolegové se zasmějí), nebo to hodit na někoho jiného (Báru, Ludmilu, IT) a udělat si nepřítele.
- **Pátek:** porada vyššího managementu. Hráč dovnitř nesmí, dveře jsou zamčené („NERUŠIT, STRATEGIZUJEME“). Přes sklo je vidět, jak se tančí na stole a pije z lahve.

### Počítače
- **Cizí počítač** jde otevřít jen tehdy, když majitel není v místnosti. Jinak se ozve („Sáhni na tu klávesnici a přejmenuju ti účet na Sešívačka.“).
- Otevře se **monitor přes celou obrazovku**: přihlašovací obrazovka s heslem. Každý počítač má jiné heslo; jak je zjistit, určí až jednotlivé questy (pro testování jsou vypsaná ve vývojářské konzoli F2).
- **Hráčův počítač** chce při prvním přihlášení heslo „lopata“, potom už ne. Na ploše má navíc onboarding.mp4, Report Q3 (psaní a tisk, až po zadání reportu), Solitaire a květinářství.
- Systém je smyšlený **Corpora OS 7 „Synergie“** (oranžovo-grafitový, s logem firmy). Herní čas u počítače běží dál a hodiny se dnem jsou vpravo dole. Tlačítko **Start** otevře nabídku: hlavička s uživatelem, aplikace z plochy, Nastavení („vyžaduje schválení IT“), Nápověda (linka 4711), Odhlásit (kde to jde) a **Vypnout a odejít**. Esc zavře nejdřív nabídku, pak odejde od počítače.
- Po přihlášení je vidět **plocha**: Outlook, Dokumenty a Koš. Outlook má doručenou a odeslanou poštu a tlačítko „Napsat e-mail“, kde je většinou jen volba „Nechci nyní psát žádný e-mail“.
- Obsah počítačů zatím dokresluje postavy: Ludmila si každý rok posílá kytici sama sobě a v koši má koncept výpovědi z roku 1999, ředitel má soubor Strategie.doc s jediným slovem „???“, Mirek nechává AI odpovídat na všechno „zkuste to vypnout a zapnout“.

### Perky
Vstupní dotazník zatím žádné perky nedává. Na otázku „Kde se vidíte za pět let?“ i na kouření Ludmila jen po svém zareaguje a všechny odpovědi vedou stejnou cestou. Obsah, který dřív patřil jen kuřákům, má každý: pauza s Navrátilem za budovou (prozradí, že šéf chce **modré a oranžové grafy**, a ředitel je pak z reportu nadšený), pozvání Navrátila na cigaretu a otázky na kuřárnu. Na cigaretu stačí zapalovač od Ing. Kouřila z kuřárny. Kreativčina hláška „vapuju mango“ je taky pro všechny.

### Vedlejší úkoly a drobnosti
- **Fíkus Bohouš:** natočit vodu z barelu a zalít ho (stres −1). Když se pochlubíš Kreativce, zlepší se vztah.
- **Ludmilina čokoláda:** během oběda ji ukradni ze šuplíku a vrať jí ji (lepší vztah s Ludmilou a dojemná chvíle).
- **Archiv na starém PC:** loňský report jako zkratka.
- **Korporátní barvy:** zjistit je od Kreativky nebo od Navrátila (na cígu v kuřárně) a zaujmout šéfa.
- **Péče o sebe:** energie z kávy, HR kávovaru (jednou denně), tyčinky z automatu, pizzy a gauče. Stres uleví cigareta, panák, happiness manažerka, hry na počítači a Lexaurin z onboardingového balíčku.
- **Matadoři, nebo junioři:** když je hráč s opinion leaderem (Zdeněk, nebo Franta) aspoň přátelsky, leader ho začne přetahovat do své party. Přidání se zlepší vztah s partou a zhorší se soupeři. Odmítnout jde taky („neutrální tu dlouho nikdo nevydržel“).

### Konec dne
Po odchodu hlavním vchodem (od 16:30) nebo ve 20:00, kdy končí přesčas, se ukáže shrnutí: zaškolení, jestli je report odevzdaný, energie a stres (0–10). K tomu případné incidenty („požární poplach ve sklepě, pachatel neznámý, zatím“) a vztah s IT („tě nenávidí“, nebo „legenda, ve vitríně je nová trofej“). Hodnocení se liší podle toho, jak daleko hráč došel. Pokud nevyplnil ani dotazník, „oficiálně tu dnes vůbec nebyl“.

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
- V jednom rozhovoru může mluvit víc postav. Když se ajťáci smějí, ozve se postupně Ondra, Kája i Mirek. Telefonát s helpdeskem vede hlasový automat a operátor.

### Styl
Krátké věty, rychlé pointy a hodně kontrastu mezi formálním a lidským tónem. Každá postava má poznatelný hlas:

> **Ludmila:** *vzdychne si* No super, další, který neví, na co se ho ptám…

> **Ředitel Vrána:** A pamatujte – v reportu musí všechno růst. I to, co klesá.

> **Ajťák:** Bez kafe nefunguju. Ani já, ani tvůj počítač.

> **Údržbář Navrátil:** Zásobník C? Ten neexistuje. Klasika.

> **Dana:** Já nic neviděla. Monitoruju vstupní prostory, ne zdi.

> **Kreativka:** Je to kruh. Klient chce, aby byl víc kulatý.

> **Ajťák Ondra:** Hele. Nahoru nechodíme. Nahoře je denní světlo a ředitel. Obojí nám škodí.

> **Hlasový automat:** Modrá je barva důvěry, stability a klidu. Byla vybrána po čtyřech workshopech a jednom teambuildingu. Smajlík je smutný, aby uživatel nebyl na svůj smutek sám.

> **Asistentka Vendula:** Pan ředitel má strategický meeting. Hraje minigolf na koberci. A nešlapejte na jamku.

> **Asistentka Vendula:** Dost dlouho na to, abych věděla, kdo co bere z kuchyňky. A kdo co bere odjinud.

> **Uklízečka Božena:** Všechno, co tu lidi ztratí. Klíče, nervy, podprsenky z vánočního večírku. Nesahat.

### Vstupní dotazník (Ludmila)
Úvodní rozhovor hry. Ludmila si nejdřív musí „udělat čas“ na povinný dotazník. Odpovědi průchod hrou nemění, dokončení rozhovoru ale stojí bod stresu.
1. **Kde se vidíte za pět let?** „Chci vést tuhle společnost.“, „Ve středním managementu.“, „Na pozici, na kterou se teď hlásím.“, nebo „Na Bahamách s kokosovým koktejlem v ruce.“ Na každou odpověď má Ludmila vlastní jízlivou reakci.
2. **Kouříte?** „Jsem nekuřák (zalhat)“: „aspoň nebudete smrdět kouřem“. „Ano, kouřím.“: „aspoň budete mít společnost za budovou“. Odpověď nic dalšího nemění.
3. **Jak se stavíte k teambuildingům?** Každá odpověď skončí stejně byrokraticky („Zapíšu si ‚podezřelé‘.“).
4. Na konci se dá říct o **onboardingový balíček** (viz Začátek).

---

*Obsah hry je v souboru `web/js/data.js`. Technický popis a návod, jak přidávat obsah, najdeš v `web/README.md`.*
