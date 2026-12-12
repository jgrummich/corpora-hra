'use strict';
// =====================================================================
//  RAGE MÓD – obsah (doplňuje GAME_DATA z data.js)
//  Stres na 10/10 → hráč má 15 sekund (reálného času) na to, aby seřval libovolné NPC.
//  Kdo to nestihne, vybuchne: budova Corpora zmizí pod atomovým hřibem a hra končí.
//  npcs:  předchystaná scénka pro každou postavu (hráč do ní nezasahuje,
//         běží v bublinách nad postavami). lines = hráčovy věty (poslední
//         useknutá infarktem), reply = reakce postavy.
//  types: co hráč udělá s věcí daného typu (o.rage na objektu má přednost).
//         crack: true = těžká věc, nepřevrhne se, jen popraská.
// =====================================================================
GAME_DATA.rage = {
  seconds: 15, // reálný čas na seřvání (odpočítává se jen při hraní, ne v pauze)
  gameOverTitle: 'KONEC HRY',
  gameOverText: 'Vybuchl jsi.',
  roar: ['AAAAAAAARGH!', 'TAK TOHLE UŽ STAČÍ!', 'JÁ VÁS VŠECHNY…! AAARGH!'],
  heart: ['*chytí se za srdce* …au… AU… AUUU…', '*zalapá po dechu a chytí se za hruď* …moje… srdce…'],
  timeout: ['*nafukuje se* …už… NEVYDRŽÍM… JÁ… VYBOUCHNU!!!'],
  again: ['Tohle už je rozmlácený. CHCI DALŠÍ!', 'Už to leží. Potřebuju něco celýho!', 'Na sračky. Další!'],
  fallback: ['*kopne do toho, až to odletí*', '*mlátí do toho pěstmi* TADY MÁTE SYNERGII!', '*rozdupe to*'],

  // ------------------------------------------------------------------
  //  Seřvání postav
  // ------------------------------------------------------------------
  npcs: {
    ludmila: {
      lines: ['Ty stará zakomplexovaná škeble!', 'Jseš mozkomor, kterej se živí drbama v týhle prohnilý firmě. A ty tvoje formuláře jsou k smíchu.', 'Myslíš si, že seš někdo, ale jseš úplný H O V …'],
      reply: '*přes brýle* …Zapíšu si to. Celé. I to H O V.',
    },
    dana: {
      lines: ['Ty usměvavá vrátnice z pekla! Celý dny jenom „Dobrý den, Corpora, přepojím“!', 'Tak si to přepoj do… Tvoje cedulky, tvoje kytky, tvůj kamerovej systém – všechno je to na nic!', 'Dvanáct let se tu „rozkoukáváš“, ty jedna recepční N U L …'],
      reply: '*zvedne telefon* Ochranka? Na recepci máme… incident.',
    },
    dusan: {
      lines: ['Ty delegující parazite! Všechno hodíš na ostatní a pak si to napíšeš do Leadership certifikátu!', 'Manažer roku? Nominace: Dušan, porota: Dušan! Jseš zpětná vazba, kterou nikdo nechtěl!', 'Ty jseš úplnej, totální, synergickej K R E T É …'],
      reply: '*zatáhne žaluzie* …Tohle si probereme na one-on-one.',
    },
    franta: {
      lines: ['Ty napumpovanej kecale! Tvoje „schůzky s klientem“ jsou bench press a protein!', 'Měl jsi mě zaškolit a místo toho jsi mě naučil, jak se ulejvat! Mozek ti zakrněl jak lýtka!', 'Jseš jen hromada svalů, steroidů a Ž V A S T …'],
      reply: '*napne biceps* Hele, klid, kámo. Dáme si proteinovej šejk?',
    },
    jitka: {
      lines: ['Ty falešná telefonistko! Celej den „mám hovor“ a na lince je jen oznamovací tón!', 'Tváříš se zaneprázdněně od roku 2009! Kdyby se lenost platila, jseš nejbohatší ženská v Corpoře!', 'Ty jedna ulítlá S L E P …'],
      reply: '*do prázdného sluchátka* Promiňte, ozvu se vám. Mám tu… blázna.',
    },
    radim: {
      lines: ['Ty uzávěrkovej robote! Tři koruny! Celej březen hledáš tři koruny!', 'Já ti je dám, ty tři koruny! Narvu ti je do kalkulačky, ty účetní mumie!', 'Jseš lidská tabulka plná chyb, ty #N/A, ty #D Ě L E N Í N U L …'],
      reply: '*píše* Tři koruny… a jeden nováček. Pořád to nesedí.',
    },
    sarka: {
      lines: ['Ty věčná nováčko! Čtvrtej rok jsi „taky nová“! Jseš jak zápis z porady – nikdo tě nečte!', 'Všechno si zapisuješ! S vykřičníkem! Dvěma! Tak si zapiš tohle!', 'Ty jedna zapisovací B A B …'],
      reply: '*píše* Zapisuju: nováček… zařval… vykřičník. Tři.',
    },
    zdenek: {
      lines: ['Ty dvaadvacetiletej dinosaure! Solitaire hraješ od roku 2011 a pořád jsi nevyhrál!', 'Popis tvý pozice schvalujou třináct let – a víš proč? Protože žádná pozice není!', 'Ty jeden přežitej matadorskej D Ě D …'],
      reply: '*nezvedne oči od pasiánsu* Za mých časů se řvalo líp, mladej.',
    },
    kreativka: {
      lines: ['Ty hipsterská pixlo! Celej den posouváš logo o dva pixely doleva a pak zase doprava!', 'Tvoje moodboardy, tvoje nálady, tvoje vegan latte – nikoho to nezajímá! Comic Sans je lepší než ty!', 'Jseš úplně zbytečně vycentrovaná K R A V …'],
      reply: '*chladně* To je tak… korporátní. Fuj.',
    },
    ajtak: {
      lines: ['Ty buřte z katakomb! Restartuj se! Restartuj si celej život!', 'Ticket sem, ticket tam, a stejně to nakonec spraví opravář z roku 1994! Jseš helpdesk bez help a bez desk!', 'Celý vaše IT je jedna velká B L B …'],
      reply: '*zbledne* …Založ si na to ticket.',
    },
    kaja: {
      lines: ['Ty slizkej trolle ze sklepa! Tvoje vitrína trofejí je nechutná a tvoje „protislužby“ taky!', 'Ještě jednou mi řekneš „kámo“ a…', 'a narvu ti tu klávesnici až do Ř I …'],
      reply: 'Hustý. Tohle si hodím na Discord.',
    },
    mirek: {
      lines: ['Ty chatbote v lidský kůži! Všechno za tebe píše AI, i tvoje omluvenky!', 'Zeptej se tý svý AI, jak se jmenuješ, protože ty sám to nevíš! Jseš jen prompt s pupkem!', 'Jseš úplně H A L U C I N …'],
      reply: '*píše do počítače* „Jak reagovat na agresivního kolegu…“',
    },
    sam: {
      lines: ['Ty kabelová kryso! Tvoje infrastruktura je izolepa a modlitba!', 'Servery hučí míň než ty! Jseš single point of failure celý týhle firmy!', 'Jseš lidská modrá obrazovka smrti, ty zaseklej P R O C E S …'],
      reply: '*sundá sluchátka* Cos říkal? Mám tu výpadek.',
    },
    vitek: {
      lines: ['Ty zahradníku z temnoty! Pěstuješ ve skříni „bazalku“ a myslíš si, že to nikdo nepozná?!', 'Ta tvoje lampa svítí víc než tvoje kariéra! Celý sklep smrdí jak festival!', 'Jseš úplně Z H U L E N …'],
      reply: '*klidně* Brácho… dýchej. Nádech. Výdech.',
    },
    vendula: {
      lines: ['Ty nafoukaná sekretářko s botama za tři platy! Myslíš si, že vedeš firmu, protože vedeš ředitelův kalendář!', 'Golf, golf, porada o golfu – a ty to pečlivě zapisuješ, jako by to mělo smysl!', 'Jseš úplně stejná jako ten tvůj šéf, jen v lodičkách, ty P I P …'],
      reply: '*zvedne sluchátko* Paní Zahořklá? Máme tu jednoho… na výpověď.',
    },
    boss: {
      lines: ['Ty golfovej šašku! Firma se rozpadá a ty pateuješ na koberci!', 'Kvartální report? Ty ho ani nečteš! Čteš jen výsledky golfu a jídelní lístek!', 'Jseš ředitel jen proto, že ti nikdo neřekl, že jseš úplnej Č U R …'],
      reply: '*mine jamku* …Vy jste kdo?',
    },
    bozena: {
      lines: ['Ty věčně mokrej mope! Všude cedulky „Pozor, mokrá podlaha“ a mokrá je jen tvoje mozkovna!', 'Ztráty a nálezy máš plný cizích podprsenek a tváříš se, že je to normální!', 'Ty jeden starej S M E T …'],
      reply: '*opře se o mop* Tak tohle vytírat nebudu, synku.',
    },
    kouril: {
      lines: ['Ty komíne v saku! Od roku 2009 stojíš u popelníku a říkáš tomu kontinuita provozu!', 'Jedinej výkon, kterej jsi tady kdy podal, je kroužek z dýmu! Ten ti mimochodem nejde!', 'Ty jeden vyhořelej N E D O P A L …'],
      reply: '*potáhne a vyfoukne ti kouř do obličeje* Zapsáno. Do kontinuity.',
    },
    navratil: {
      lines: ['Ty montérková mrtvolo! Každou celou hodinu na cígo a pak tvrdíš, že spravuješ budovu! Tiskárnu opravuješ kopnutím – to umím taky!', 'Tvoje garáž, tvoje pivo, tvoje prdel – nikoho to nezajímá! Máš lednici plnou piva a ani jednu zářivku!', 'Jseš rozbitější než ten počítač, ty starej D O S O V …'],
      reply: '*zapálí si* Hm. Přesně jako moje žena.',
    },
    boban: {
      lines: ['Ty čajovej úchyláku! Louhuješ tampon a říkáš tomu Earl Grey!', '5 482 faktur a ty si dáváš řízek! Jseš účetní černá díra!', 'Jseš úplně hormonálně P O M A T …'],
      reply: '*rozbrečí se* To je tím cyklem. Zrovna mám dny.',
    },
    ucetni1: {
      lines: ['Ty treskožroutko! Celá účtárna smrdí jak rybí trh, a to kvůli tobě!', 'Počítadlo! V jednadvacátým století počítadlo!', 'Ty jedna smradlavá R Y B …'],
      reply: '*posune kuličku na počítadle* Jedna stížnost. Zaúčtováno.',
    },
    ucetni2: {
      lines: ['Ty šedivá razítkovačko! Rok bez chyby 1997 – od tý doby jsi neudělala vůbec nic!', 'Kontroluješ kalkulačku počítadlem a počítadlo kalkulačkou!', 'Jseš úplně Z K O S T N A T …'],
      reply: '*bouchne razítkem* ZAMÍTNUTO.',
    },
    ucetni3: {
      lines: ['Ty červený lodičky! Celej den si lakuješ nehty nad fakturama!', 'Strašně důležitá práce? Jediná důležitá věc tady je, kdy je oběd!', 'Ty jedna nalakovaná N U L …'],
      reply: '*fouká na nehty* Promiň, neslyšela jsem. Schne mi lak.',
    },
    radek: {
      lines: ['Ty švábe! Vedoucí IT, kterej ani neví, kde jeho IT sedí!', 'Celej rok tancuješ na poradách na stole! Synergie? Já ti dám synergii!', 'Jseš úplnej obyčejnej Š V …'],
      reply: '*mávne lahví* Hej! Pozvěte ho na pátek, ten má energii!',
    },
    sykorova: {
      lines: ['Ty finanční ďáblice! Škrtáš nám kafe a sama tancuješ na stole se šampaňským!', 'Rozpočet! Rozpočet! Ty jsi ten rozpočet propila!', 'Ty jedna vypočítavá Ú S P O R …'],
      reply: '*přepočítá* Tenhle výstup vás bude stát prémie. Všechny.',
    },
    holub: {
      lines: ['Ty obchodní holube! Jediný, co prodáváš, jsou kecy na poradách!', 'Piješ z lahve a říkáš tomu networking!', 'Jseš úplně obyčejnej P O Š Ť Á K …'],
      reply: '*ťukne si lahví* Na zdraví. Tobě to bude chybět.',
    },
    happy: {
      lines: ['Ty sladká kobro! Ty motivační citáty si strč za klobouk!', 'Dvě hodiny jsem poslouchal, že „každý den je příležitost“! Ty jsi ta největší promarněná příležitost!', 'Jseš úplně šťastně B L B …'],
      reply: '*usmívá se dál* Vnímám tvůj hněv. Je to dar. 💖',
    },
    terka: {
      lines: ['Ty kantýnská inkvizitorko! Svíčková bez svíčkové?!', 'Tři týdny tu jím omáčku a ty mi tvrdíš, že je to menu překvapení!', 'Jseš úplně obyčejná N A B Ě R A Č …'],
      reply: '*naloží ti ještě jednu porci omáčky* Na uklidnění.',
    },
  },
  /** Postava bez vlastní scénky (pojistka pro nově přidané NPC). */
  generic: (n) => ({ lines: [`Ty! Jo, ty, ${n.name}! Celá tahle firma je jeden velkej cirkus a ty jsi v něm klaun!`, 'A víš co? Nikdo tě tu nemá rád! Nikdo!', 'Jseš úplnej K O …'], reply: '*zírá* …Co jsem vám udělal?' }),

  // ------------------------------------------------------------------
  //  Ničení věcí podle typu objektu
  // ------------------------------------------------------------------
  types: {
    reception: { name: 'Recepce', verb: 'Rozmlátit', crack: true, lines: ['*vezme z recepce monitor a mrští s ním o zem*', '*smete z pultu všechny prospekty a zvonek* CRRRRR!'] },
    desk: { name: 'Stůl', verb: 'Rozmlátit', lines: ['*popadne monitor a hodí ho na zem* Čau, Excele!', '*převrátí stůl* TADY MÁTE SVŮJ OPEN SPACE!', '*vyrve klávesnici a přerazí ji o hranu stolu*'] },
    bigdesk: { name: 'Stůl', verb: 'Rozmlátit', crack: true, lines: ['*smete z mahagonového stolu všechno na zem*', '*skočí na stůl a dupe* MANAGEMENT! MANAGEMENT!'] },
    chair: { name: 'Židle', verb: 'Hodit', lines: ['*mrští židlí přes půl místnosti*', '*rozkope židli na kolečka*'] },
    stool: { name: 'Stolička', verb: 'Kopnout', lines: ['*nakopne stoličku, až odletí*'] },
    plant: { name: 'Kytka', verb: 'Kopnout', lines: ['*kopne do květináče, hlína všude*', '*vyrve kytku i s kořeny* PHOTOSYNTÉZA SKONČILA!'] },
    poster: { name: 'Plakát', verb: 'Strhnout', lines: ['*strhne plakát a roztrhá ho na kusy*', '*přerazí rám přes koleno*'] },
    certificate: { name: 'Certifikát', verb: 'Strhnout', lines: ['*strhne certifikát ze zdi a dupe po něm* ISO NEISO!', '*rozbije rámeček o koleno*'] },
    portrait: { name: 'Portrét', verb: 'Strhnout', lines: ['*strhne portrét a prorazí ho hlavou*', '*domaluje portrétu fixou knír a rohy*'] },
    frame: { name: 'Obraz', verb: 'Strhnout', lines: ['*strhne obraz ze zdi*'] },
    values: { name: 'Firemní hodnoty', verb: 'Strhnout', lines: ['*strhne firemní hodnoty a přerazí je* SÍLA! DISCIPLÍNA! PROFIT! TADY MÁTE!'] },
    sign: { name: 'Cedule', verb: 'Strhnout', lines: ['*urve ceduli ze zdi*'] },
    noticeboard: { name: 'Nástěnka', verb: 'Strhnout', lines: ['*strhá z nástěnky všechny papíry a hodí je do vzduchu*'] },
    calendar: { name: 'Kalendář', verb: 'Strhnout', lines: ['*roztrhá kalendář* Žádný pondělky už nebudou!'] },
    clock: { name: 'Hodiny', verb: 'Strhnout', lines: ['*hodí hodiny o zem* Čas se zastavil. KONEČNĚ!'] },
    window: { name: 'Okno', verb: 'Praštit', crack: true, lines: ['*buší pěstmi do okna, až popraská*'] },
    whiteboard: { name: 'Tabule', verb: 'Strhnout', lines: ['*strhne tabuli* DEADLINE: NIKDY!'] },
    flipchart: { name: 'Flipchart', verb: 'Kopnout', lines: ['*nakopne flipchart* Ta křivka teď klesá!'] },
    glasswall: { name: 'Prosklená stěna', verb: 'Praštit', crack: true, lines: ['*praští hlavou do skla* …AU! A ještě jednou! *sklo praskne*'] },
    printer: { name: 'Tiskárna', verb: 'Rozmlátit', lines: ['*kope do tiskárny* TISKNI! TISKNIIII! …Vytiskla. Poprvé.', '*zvedne tiskárnu a pustí ji na zem*'] },
    dotprinter: { name: 'Tiskárna', verb: 'Rozmlátit', lines: ['*zvedne jehličkovou tiskárnu nad hlavu a mrští s ní o zem*'] },
    coffee: { name: 'Kávovar', verb: 'Rozmlátit', lines: ['*vyrve kávovar ze zásuvky a třískne s ním*', '*vytáhne zásobník na sedlinu a vysype ho na podlahu*'] },
    vending: { name: 'Automat', verb: 'Rozmlátit', crack: true, lines: ['*cloumá automatem, až vypadnou všechny tyčinky* DVĚ? VŠECHNY!'] },
    cooler: { name: 'Barel s vodou', verb: 'Převrhnout', lines: ['*převrhne barel s vodou* Hydratace pro všechny!'] },
    bin: { name: 'Koš', verb: 'Kopnout', lines: ['*nakopne koš, odpadky lítají vzduchem*'] },
    dumpster: { name: 'Kontejner', verb: 'Kopnout', crack: true, lines: ['*kope do kontejneru, až je v něm důlek*'] },
    ashtray: { name: 'Popelník', verb: 'Kopnout', lines: ['*nakopne popelník, nedopalky všude*'] },
    sofa: { name: 'Gauč', verb: 'Rozpárat', lines: ['*rozpáře gauč, polštáře lítají*'] },
    bench: { name: 'Lavička', verb: 'Převrhnout', lines: ['*převrhne lavičku*'] },
    table: { name: 'Stůl', verb: 'Převrhnout', lines: ['*převrátí stůl* DOST!'] },
    bookshelf: { name: 'Knihovna', verb: 'Převrhnout', crack: true, lines: ['*vyhází všechny šanony a knížky na zem*'] },
    cabinet: { name: 'Skříň', verb: 'Rozmlátit', crack: true, lines: ['*vyrve šuplíky a vysype šanony*'] },
    locker: { name: 'Skříňka', verb: 'Rozmlátit', crack: true, lines: ['*mlátí do skříňky, až má boule*'] },
    server: { name: 'Server', verb: 'Rozmlátit', crack: true, lines: ['*vytrhá ze serveru kabely* PROD JE DOWN! HAHAHA!'] },
    phone: { name: 'Telefon', verb: 'Hodit', lines: ['*vyrve telefon ze zdi a mrští s ním* Pro IT stiskněte DVA!'] },
    fridge: { name: 'Lednice', verb: 'Vyházet', crack: true, lines: ['*vyhází z lednice všechny krabičky* Nesahat? NESAHAT?!'] },
    dishwasher: { name: 'Myčka', verb: 'Rozmlátit', lines: ['*rozbíjí hrnky jeden po druhém* Nejlepší zaměstnanec! CRRR!'] },
    counter: { name: 'Linka', verb: 'Rozmlátit', crack: true, lines: ['*smete z linky všechno nádobí*'] },
    golfmat: { name: 'Minigolf', verb: 'Rozmlátit', crack: true, lines: ['*zlomí golfovou hůl přes koleno a hodí míček z okna*'] },
    projector: { name: 'Projektor', verb: 'Strhnout', lines: ['*urve projektor ze stropu*'] },
    videoconf: { name: 'Videokonference', verb: 'Rozmlátit', lines: ['*prorazí obrazovku* Připojeno! KONEČNĚ PŘIPOJENO!'] },
    shoes: { name: 'Boty', verb: 'Hodit', lines: ['*hází lodičky po místnosti*'] },
    abacus: { name: 'Počítadlo', verb: 'Rozmlátit', lines: ['*přerazí počítadlo, kuličky se kutálí po zemi*'] },
    paperstack: { name: 'Hromada faktur', verb: 'Rozházet', lines: ['*vyhodí 5 482 faktur do vzduchu* Účetní sníh!'] },
    toolbox: { name: 'Bedna s nářadím', verb: 'Kopnout', lines: ['*vysype bednu s nářadím*'] },
    pipes: { name: 'Trubky', verb: 'Kopnout', lines: ['*kope do trubek, celý sklep duní*'] },
    camera: { name: 'Kamera', verb: 'Strhnout', lines: ['*urve kameru* Tohle už nikdo neuvidí!'] },
    scanner: { name: 'Skener', verb: 'Rozmlátit', lines: ['*mlátí do skeneru* Rozpoznej TOHLE!'] },
    vent: { name: 'Mřížka', verb: 'Strhnout', lines: ['*vyrve větrací mřížku*'] },
    robovac: { name: 'Robotický vysavač', verb: 'Kopnout', lines: ['*nakopne robotický vysavač* LET!'] },
    crate: { name: 'Bedna', verb: 'Kopnout', lines: ['*rozkope bednu*'] },
    miner: { name: 'Těžební rig', verb: 'Rozmlátit', crack: true, lines: ['*vyrve grafické karty z rigu* Konec kryptoměny!'] },
    growbox: { name: 'Skříň s „bazalkou“', verb: 'Rozmlátit', crack: true, lines: ['*převrhne skříň s bazalkou* SKLIZEŇ!'] },
    junk: { name: 'Haraburdí', verb: 'Kopnout', lines: ['*rozkope hromadu harampádí*'] },
    pingpong: { name: 'Pingpongový stůl', verb: 'Rozmlátit', crack: true, lines: ['*zlomí pálku a přerazí síťku*'] },
    pizzabox: { name: 'Krabice od pizzy', verb: 'Rozdupat', lines: ['*rozdupe krabici od pizzy*'] },
    door: { name: 'Dveře', verb: 'Vykopnout', crack: true, lines: ['*kope do dveří, až v nich zůstane díra*'] },
    revolving: { name: 'Otočné dveře', verb: 'Roztočit', crack: true, lines: ['*roztočí otočné dveře tak, že jedno křídlo vyletí z osy*', '*točí karuselem, dokud ho nezačne zvedat do vzduchu*'] },
    ventout: { name: 'Vyústění šachty', verb: 'Kopnout', crack: true, lines: ['*kope do vyústění, celá vzduchotechnika zaduní*'] },
    hotspot: { name: 'Věc', verb: 'Rozmlátit', lines: ['*vyrve to i s pantama*', '*mlátí do toho pěstí*'] },
  },
};
