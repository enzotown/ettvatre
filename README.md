# Rött ljus

Rött ljus is a learning app for children on [Skolappar](https://www.skolappar.org).

## Play it

**https://ettvatre.skolappar.org/** – free, no account, works on a tablet, a phone and a computer.
In the catalogue: https://www.skolappar.org/app/ettvatre

> Håll fingret på skärmen och smyg framåt medan rösten räknar – släpp och stå stilla när den säger »Rött ljus!«. Den klassiska frysleken som tränar impulshämning och lyssnande.

## About Skolappar

[Skolappar](https://www.skolappar.org) (formerly skolappar.com) is a free catalogue of learning apps for
children, made by parents who build apps for their own children with their AI agents. The apps are open
source: free to play, free to share and free to build on.

## Build your own

Connect your AI agent (Claude, ChatGPT, Hermes, Cursor …) to **`https://www.skolappar.org/mcp`**. It gets the
build guide, ready-made starters, Kotten the mascot and the checks, and it submits the finished app for review.

Publish the app wherever you like:

- **[Shipholm](https://shipholm.com)** is made for it – your agent publishes in one step, a push to `main` is
  the deploy, it runs in Europe and small apps are free. It also gives the app recorded Swedish voices,
  pictures in Skolappar's style and AI of its own.
- **Vercel, Netlify** or any other web host works just as well – Skolappar only needs a public https address.

## About this app

Frysleken som alla barn kan: **håll fingret på skärmen och smyg framåt, och
släpp när rösten säger "Rött ljus!"** Kotten står vid blomman med ryggen vänd och
snurrar runt på signalen — den som rör sig då studsar bara tillbaka ett steg.
Inget går förlorat, målet är kvar, och lyssnandet är själva uppgiften.

Live: https://ettvatre.shipholm.dev

## Vad som finns i mappen

| Fil | Vad den är |
| --- | --- |
| `index.html` | hela skalet (canvas, manifest, service worker, röstscripten) |
| `app.js` | spelet: bana, figurer, ramsan, ritning, inmatning, testkrok `window.__rt` |
| `kotten.js` | figuren Kotten (KOTTEN.draw / KOTTEN.drawAtFeet), kopierad från `spel/gummisnodd/` |
| `sma-ljud.js` | tyst pet när ett tryck inte låter något annat |
| `ljud/roster.txt` | meningarna appen säger (15 rader) |
| `ljud/ettvatre-NN.mp3` | röstfilerna från Shipholms `speak` (röst `omni`, fart 0,9) |
| `ljud/lines.js` | `window.__ROST = { mening: id }` |
| `ljud/rosten.js` | uppspelningen (pool, upplåsning vid första tryck, abort-omförsök) |
| `larare.html` | lärarsida: målgrupp, vad som tränas, Lgr22, lekens ursprung |
| `sw.js` | offline-cache efter första besöket |
| `manifest.webmanifest` | "Lägg till på hemskärmen" |

## Mekaniken

**Fingret är benen.** Så länge fingret är nere och det är grönt ljus ökar
`p` (0–1 längs en kvadratisk bézier från startlinjen till blomman) med
`FART = 0,135` per sekund. Ramsan börjar 0,6 s efter att barnet börjat gå:
2–4 ord ur "ett, två, tre" med 0,72–1,27 s mellan orden (ibland en extra paus på
0,55 s), och sedan **"Rött ljus!"**. I samma stund snurrar Kotten 180° på 0,55 s
och "tittar" i 0,45 s; håller fingret fortfarande nere då är man tagen
(`p -= 1/12`, ett vänligt "Oj! Jag såg dig röra på dig!"), annars frystes man
snyggt och får beröm. Efter 1,0–1,5 s: "Grönt ljus!" och det är fritt fram igen.

Fyra stjärnor sitter vid `p = 0,28 · 0,52 · 0,76 · 1,0`; den fjärde är blomman
och ger fest med konfetti. Tagna barn studsar tillbaka **ett steg av tolv** — det
syns tydligt men gör aldrig spelet omöjligt, och det finns ingen klocka.

## Fällor vi gick i (och lagade)

- Partiklarna ritades i `uppdatera()` och suddades av nästa bildruta — fysik och
  ritning är nu två funktioner (`partiklarFysik` / `partiklarRita`).
- Kottens baksida: `KOTTEN.ops` byts tillfälligt mot en kopia utan ansiktsdelar
  (ögon-ellipserna på `cy = 71`, kinderna på `cy = 86`, mulen `#e6bb85`, munnen
  `#d9657a`) och **samma array-ordning läggs tillbaka** efter ritningen, så
  fjällen och vinkarmen inte hamnar i fel ordning.
- Testkroken `__rt.auto()` trycker på grönt och släpper i första bildrutan av
  signalen; `__rt.snabb(6)` sexdubblar farten så en hel runda kan köras på ~20 s.

## Testkrok

```js
__rt.state()      // { fas, p, stjarnor, haller, klocka, hint, tid, text, fel }
__rt.press()      // tryck mitt på skärmen
__rt.release()
__rt.auto()       // ett steg av en bot: tryck på grönt, släpp på rött
__rt.snabb(6)     // sexdubbla gångfarten (bara för test)
__rt.layout()     // { W, H, L, igen }
```

Kör lokalt:

```sh
cd spel/ettvatre && python3 -m http.server 8099
```

## License

MIT – free to use, share and change. See [LICENSE](LICENSE).
