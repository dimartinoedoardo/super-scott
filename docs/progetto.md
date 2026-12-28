# Super Scott: progetto del gioco

Le voci segnate con (*) sono scelte proposte da Claude, non richieste da Edo: si possono cambiare.

## Idea
Platform 2D a scorrimento in stile Super Mario. Il protagonista è Scott, il cane di famiglia, riconoscibile dalle foto. Grafica cartoon da fumetto: contorni neri spessi, retini a puntini, scritte tipo "BAU!" e "SBAM!".

**Riuscito se:** Scott si riconosce subito, i sei livelli si finiscono dall'inizio alla fine, ogni colpo si può vedere arrivare e schivare.
**Da evitare:** morti che sembrano ingiuste, un cane generico al posto di Scott, violenza realistica (i nemici spariscono in una nuvoletta).
**Non previsto:** multigiocatore, versione telefono, editor di livelli.

## Modi di costruirlo
| Modo | Pro | Contro |
|---|---|---|
| **Un file HTML, disegni fatti dal codice (scelto)** | Una sola pagina: si apre dal sito o con doppio clic | Motore di gioco da scrivere a mano |
| Libreria Phaser | Fisica già pronta | Dipendenza esterna in più, poco utile qui |
| Godot o Unity | Editor visuale | Programma da installare, più pesante da modificare |

## Scott
- Testa nera, striscia bianca in fronte, muso brizzolato, occhi ambrati, orecchie nere piegate in avanti.
- Corpo bianco maculato di nero, chiazza nera sulla schiena, coda maculata, collarino rosso.
- 100 di vita, 5 vite, checkpoint a metà livello e un secondo davanti al boss (*). Cadere in un buco toglie 20 e riporta sul bordo (*). Dopo un colpo è invulnerabile per 1,8 secondi (*).
- Salta e fa lo sprint. La stamina dura 8 secondi e si ricarica camminando; da fermo si ricarica più piano (*).
- In acqua nuota libero in tutte le direzioni, con casco da sub e senza ossigeno.

## Comandi (*)
Tre modi, tutti attivi insieme: tastiera e mouse, sola tastiera, controller. La tabella completa sta nel [README](../README.md#comandi) e nel manuale del gioco.

## Power-up
| Oggetto | Effetto | Durata |
|---|---|---|
| Palla di vento | Sprint infinito | 12 s |
| Pallina da tennis infuocata | Spara palline di fuoco che rimbalzano | Fino al primo colpo subito |
| Osso-frisbee con faccia di cane e lingua fuori | Boomerang a portata corta, circa 4 volte la lunghezza di Scott (*) | Fino al primo colpo subito |
| Armatura con piccole ali | Permette di planare | Fino al primo colpo subito |
| Collare rosso | Velocità +25% | 15 s |
| Collare viola | Pulci: velocità -40% (*) | 20 s |
| Occhiali | Talpe nascoste evidenziate in rosso | 40 s |
| Torcia (solo sottoterra) | Acceca le talpe; saltandoci sopra restano sepolte 1 minuto | 5 s |
| Dado, con un cane che ride al posto del 3 | Rotola 2 secondi, poi dà un power-up casuale | Si conserva finché non lo usi (*) |
| Stella luminosa | Evoca il Vulcane | 15 s |

- **Vulcane:** vulcano con la faccia da cane (nessun tornado) che esce dalla terra, segue Scott alle spalle e lo protegge. Spara cuccioli in testa ai nemici e li elimina. Non colpisce i cani travestiti.
- **Vulcane contro boss e robot:** non li elimina da solo, ma finché è attivo ogni colpo di Scott vale doppio (*).
- **Probabilità:** il Vulcane esce dal dado il 7% delle volte (*); gli altri si dividono il resto in parti uguali. È più raro anche sulla mappa e tra i regali dei cani travestiti.
- Il dado può dare anche il collare viola: usarlo è un rischio.
- Il dado non dà oggetti inutili nella zona, per esempio le ali in acqua (*).
- Frisbee e pallina infuocata non si sommano: vale l'ultimo raccolto (*).

## Cibo
- **Crocchette:** cassa con paracadute lanciata da un aereo, +30 vita.
- **Cibo sparso, poco comune e casuale (*):** biscotto +10, würstel +20, pollo +40, bistecca +50.

## Nemici
| Nemico | Comportamento | Danno |
|---|---|---|
| Gatto normale | Graffia | 25 |
| Gatto col cappello | Lancia palle di pelo dalla bocca | 30 |
| Cane travestito da gatto | Non attacca, la coda scodinzola. Battuti tutti i gatti del livello si svela e regala un power-up, mai il collare viola (*) | 0 |
| Gatto robot, uno per livello | Lancia palle di fuoco alte. 3 colpi in testa, protetto 8 s dopo ogni colpo. Più veloce a ogni livello. Sta davanti all'arena del boss (*) | 15 |
| Talpa in superficie | Invisibile, scava e sbuca sotto i piedi. La terra trema poco prima (*) | 20 |
| Talpa sottoterra | Lancia pezzi di terra | 10 |
| Pesce | Lancia cozze, rallenta 2 s | 10 |
| Calamaro | Inchiostro schivabile che copre lo schermo 3 s (*) | 0 |
| Squalo | Se Scott è davanti lo schiva; in obliquo lo azzanna | 40 |

**Aspetto del robot:** arrugginito con erba e fiori in prateria, minatore con lampada sottoterra, palombaro con oblò in acqua. Nella seconda parte è più corazzato.

I nemici sepolti o usciti dalla visuale non spariscono: restano dove sono.

## Livelli e boss
| Livello | Zona | Boss | Come si batte | Colpi |
|---|---|---|---|---|
| 1 | Prateria | Gatto evocatore | Si salta sui gomitoli: tornano indietro e lo stordiscono | 3 |
| 2 | Sottoterra | Talpa gigante | Spunta da quattro buche: la terra trema un secondo prima | 5 |
| 3 | Acqua | Orca assassina | Carica lungo la corsia rossa, sbatte contro la roccia e resta stordita | 4 |
| 4 | Prateria difficile | Gatto al volante | Si colpisce al volo, mentre guida la macchinina | 5 |
| 5 | Sottoterra difficile | Talpa trivella | Si abbaglia con una torcia, presa sulle piattaforme | 5 |
| 6 | Acqua difficile | Orca dell'abisso | Le si fa mordere un sottomarino | 4 |

- **Dopo lo stordimento** Scott ha circa 5 secondi per saltargli in testa. Quattro colpi di pallina o frisbee stordiscono qualunque boss visibile.
- **A metà vita** il boss accelera e aggiunge una mossa: due gomitoli e un gatto, terra oltre alla roccia, doppia carica, fulmini lungo la strada, più lanci.
- **Aiuti:** vita piena all'ingresso, consiglio in alto, un po' di cibo a ogni colpo. Se Scott perde una vita, i colpi già dati restano. Chi non riesce a stordire i boss 1, 3, 5 e 6 ha comunque un'occasione dopo 30 secondi.
- **Danni:** gomitolo 20, fulmine 10, roccia 25, terra 10, carica 35, macchinina 30, trivella 35, morso 45, sottomarino 20.

## Difficoltà
I danni della prima versione rendevano il gioco quasi infattibile. Ora si misura con `npm run difficolta`: un giocatore simulato, con riflessi di 0,25 secondi e il 12% di sviste, perde in media meno di una vita nei primi livelli e circa 3 su 5 nell'ultimo.

## Altro (*)
- Ogni livello dura circa 3-4 minuti, boss compreso.
- Effetti sonori e musichette generati dal gioco.
- I livelli sbloccati restano salvati nel browser.
- A schermo: vita, stamina, vite, power-up attivi con tempo rimasto, gatti rimasti, vita del boss.

## Verifica prima della consegna
Ogni livello provato dall'inizio alla fine nel browser, con danni e durate confrontati con queste tabelle. Scott confrontato con le foto.

## Aggiornamento del 28 dicembre 2026: grafica, manuale, crediti

- **Stile**: fumetto maturo. Contorni a china di spessore variabile, tratteggio nelle ombre, retino da stampa, grana della carta. Ogni zona ha una sua gamma di colori; la seconda parte cambia luce (tramonto, grotta fredda, abisso).
- **Interfaccia**: griglia da 8 punti, carattere Jost incorporato, pannelli con angoli tagliati. La barra di robot e boss sta in basso, sul terreno, per non coprire i pericoli.
- **Manuale**: cinque pagine (comandi, come si vince, poteri e cibo, nemici, boss), dal titolo o dalla pausa. I numeri vengono da `sorgenti/config.js`, quindi restano sempre giusti.
- **Allenamento**: dieci prove giocabili, una alla volta. Le vite non finiscono.
- **Crediti**: personaggi in scena e, alla fine, "Designed by Edo" con il logo eedo. La proposta usata si cambia con `CFG.LOGO` in `sorgenti/config.js`: A, B, C o D.
- **Regole cambiate durante le prove**: l'oggetto che esce da un blocco scivola a terra (prima restava irraggiungibile); il terzo sottomarino non chiude mai il varco fra i primi due; `Giù` fa scendere dalle piattaforme.

- **Comandi**: tre modi, tutti attivi insieme. Tastiera e mouse (WASD, clic sinistro per mirare e sparare, clic destro per la torcia), sola tastiera (frecce, Z, X), controller. I suggerimenti a schermo mostrano i tasti che il giocatore sta usando: nei testi si scrive l'azione, per esempio `[SPARA]`, e `AZIONI` in `sorgenti/interfaccia.js` la traduce.
- **Tiro mirato**: la pallina va dritta per 0,7 secondi, poi cade. Il frisbee mantiene la sua portata corta in ogni direzione.

### Comandi per chi modifica il gioco

- `node costruisci.js`: rifà `dist/index.html`.
- `node prove/tutte.js`: prova regole, livelli e boss.
- `npm run prove:browser`: controlla testi e pannelli in tutte le schermate, poi prova tastiera, mouse, controller e menu in Chrome e Safari (serve Playwright).
