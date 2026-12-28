# Super Scott

Un cane. Sei livelli. Troppi gatti.

Gioco di piattaforme a fumetti che si gioca nel browser, senza installare niente. Il protagonista è Scott, disegnato dalle sue foto.

**[Gioca adesso](https://dimartinoedoardo.github.io/super-scott/)**

![Schermata del titolo](docs/immagini/titolo.jpg)

| | |
|---|---|
| ![La prateria](docs/immagini/prateria.jpg) | ![La talpa gigante](docs/immagini/sottoterra.jpg) |
| ![L'orca assassina](docs/immagini/mare.jpg) | ![Il gatto evocatore in macchinina](docs/immagini/prateria-selvaggia.jpg) |

## Comandi

| Azione | Tastiera | Mouse | Controller |
|---|---|---|---|
| Muoversi | `A` `D` o frecce | | Levetta o croce |
| Saltare | `Spazio`, `W`, `Z` o freccia su | | A |
| Sprint | `Shift` | | LT, LB o RB |
| Sparare | `X` | Clic sinistro, mira col cursore | X o RT |
| Torcia | `Q` o `F` | Clic destro | B |
| Dado | `E` | | Y |
| Scendere dalle piattaforme | `S` o freccia giù | | Giù |
| Pausa | `Esc` o `P` | | Start |
| Tutto schermo, senza barra del browser | `T`, oppure la voce nel menu e nella pausa | | |
| Audio | `M` | | |

Questi sono i tasti di partenza: si cambiano tutti, mouse (anche i pulsanti laterali) e controller compresi, dalla voce **Tasti** del menu o della pausa. In acqua si nuota in tutte le direzioni. Dal titolo si aprono il manuale e un allenamento di dieci prove. I livelli sbloccati restano salvati nel browser che stai usando.

Serve un computer con tastiera o controller: non ci sono comandi per lo schermo del telefono.

## Lavorare sul gioco

Serve solo [Node.js](https://nodejs.org) 20 o successivo. Il gioco non usa librerie.

```bash
npm run build
```

Crea `dist/index.html`, la pagina completa: si apre anche con un doppio clic.

```bash
npm test
```

Prova regole, livelli e boss. Un giocatore simulato, con riflessi umani e qualche svista, finisce tutti e sei i livelli.

```bash
npm run difficolta
```

Misura vite perse, colpi presi e durata dei boss: utile dopo aver cambiato i numeri in `config.js`.

```bash
npm install && npx playwright install chromium webkit && npm run prove:browser
```

Prova menu, comandi e spaziature in Chrome e Safari.

| Cartella | Contenuto |
|---|---|
| `sorgenti/config.js` | Vita, danni, durate: qui si regola la difficoltà |
| `sorgenti/livelli.js` | Forma dei livelli e prove dell'allenamento |
| `sorgenti/mondo.js` | Regole e nemici |
| `sorgenti/boss.js` | I sei boss, ognuno col suo modo di essere battuto |
| `sorgenti/disegni.js`, `personaggi.js`, `sfondi.js`, `scena.js` | Disegni, tutti fatti dal codice |
| `sorgenti/tasti.js` | Tasti di partenza e regole per cambiarli |
| `sorgenti/interfaccia.js`, `gioco.js` | Menu, manuale, comandi e ciclo di gioco |
| `sorgenti/audio.js` | Musica ed effetti |
| `prove/` | Prove automatiche |
| `docs/progetto.md` | Progetto del gioco, con tutte le scelte |

## Pubblicazione

Ogni modifica a `main` fa partire le prove. Se passano, il sito si aggiorna da solo.

## Crediti

Designed by Edo.

Carattere [Jost*](https://github.com/indestructible-type/Jost), licenza [SIL Open Font 1.1](sorgenti/font/OFL.txt).
