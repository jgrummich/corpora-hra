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
| Pauza / konec dialogu | **Esc** |

## Struktura

```
web/
├── index.html      # HTML kostra + UI vrstvy (HUD, dialog, menu)
├── style.css       # vzhled UI
└── js/
    ├── engine.js   # matematika, A* pathfinding na mřížce
    ├── draw.js     # procedurální grafika: katalog nábytku (PROPS) + kreslení postav
    ├── data.js     # OBSAH HRY: místnosti, předměty, NPC, dialogy, úkoly
    └── game.js     # herní smyčka, postavy, přechody, dialogový systém, ukládání
```

## Jak přidávat obsah (`js/data.js`)

**Nová místnost**: přidej klíč do `rooms` s `name`, `width`, barvami `wall` / `floor` a polem `objects`. Dveře jsou objekt typu `door` s `to: 'idMistnosti'`. Hráč se v cílové místnosti objeví u dveří, které vedou zpět.

**Předmět**: `{ type: 'plant', x, y, name: 'Kytka', look: 'Text' }`
- `x, y` = střed spodní hrany, tedy místo, kde objekt stojí na podlaze
- `look` = jednoduchý popis (bublina nad hráčem)
- `onUse: (g) => { ... }` = vlastní logika
- `dialog: 'id'` = otevře dialog
- typy najdeš v `Draw.PROPS` v `draw.js` (desk, chair, plant, printer, coffee, fridge, door, window, poster, …)

**Postava**: přidej ji do `npcs` s `look` (barvy a styl: vlasy, brýle, kravata, sluchátka, čepice…), `dialog` a buď s pevnou pozicí `room/x/y`, nebo s rozvrhem `schedule: [{ at: 12, room: 'kitchen', x, y }]`. Podle rozvrhu NPC samo chodí, i mezi místnostmi.

**Dialog**: uzly s `text`, `choices` a `do`. Volba může mít `if` (podmínka), `once`, `reply` (odpověď a návrat k volbám) nebo `next` (přechod na jiný uzel). Volba „Ukončit rozhovor“ se přidává automaticky.

Ve všech funkcích máš k dispozici API `g`: flagy (`g.f`, `g.set`, `g.add`), inventář (`g.has`, `g.give`, `g.take`), čas (`g.hour`, `g.advance`), `g.say`, `g.toast` a `g.endDay`.

## Herní systémy (převzato z Godot verze a rozšířeno)

- herní čas 8:00–17:00 (délka dne v nastavení) a konec dne se shrnutím
- kamera sleduje hráče v širokých místnostech (open space má 2560 px)
- y-sorting postav a nábytku a zmenšování postav do hloubky
- pathfinding s obcházením nábytku
- NPC s denním rozvrhem (Kreativka se přesouvá každou hodinu jako v původní verzi)
- dialogové okno: konverzace vlevo, volby vpravo, portrét mluvčího
- inventář, úkoly, karma, ukládání do `localStorage` (automaticky i ručně)
