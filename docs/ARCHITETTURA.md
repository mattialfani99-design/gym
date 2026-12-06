# Architettura e invarianti

React 19 + TypeScript strict, Vite, Dexie/IndexedDB, Three.js e service worker Workbox. Non sono usati servizi AI, server applicativi obbligatori o abbonamenti. Il tema scuro usa verde energia, tipografia di sistema, safe area e cinque sezioni principali.

## Moduli

`src/app`: shell, contesto, primo accesso, blocco locale e gestione degli errori. `features`: Home, workout, nutrition, body, saiyan e settings. `domain`: formule pure e tipi. `database`: schema e scritture transazionali. `services`: sessioni, importazione PDF, alimenti, backup e PIN. `sync`: trasporto Supabase. `config`: esercizi, alimenti, formule e catalogo virtuale. `components`: controlli, grafici SVG e mappa muscolare.

## Modello locale

Schema Dexie versione 1, con quattro object store:

| Store | Contenuto |
|---|---|
| records | Entità logiche identificate da `kind`, indicizzate per tipo, data e aggiornamento |
| queue | Ultima operazione pendente per record, UUID operazione persistente, tentativi ed errore |
| photos | Blob JPEG fisici esclusivamente locali, data e vista |
| meta | Preferenze, stato onboarding, regole confermate, diagnostica sync e copia pre-ripristino |

Le entità non sono una tabella fisica ciascuna: sessione e serie sono aggregate nello stesso record, programma e giorni nella versione, ingredienti nella ricetta. `records` ospita profilo, versioni, cataloghi, assenze, sessioni, record personali, pasti, ricette, modelli, acqua, integratori, obiettivi, salute, misure, avatar, inventario, equipaggiamento, missioni/progressi e transazioni. Le tipologie non implementate della specifica non vengono create come tabelle vuote per suggerire copertura inesistente.

Le entità nuove usano UUID. Alcuni aggregati singleton e operazioni idempotenti usano chiavi logiche stabili (`profile`, `measurement:DATA`, `workout:SETTIMANA:SLOT`, `purchase:ASSET`), esplicitamente in deroga al requisito di UUID per ogni record. Ogni record contiene `createdAt`, `updatedAt`, `version`. Ogni scrittura atomica aggiorna record e coda. Le cancellazioni sono tombstone, non rimozioni fisiche. Le serie mantengono UUID propri.

## Invarianti

- Una sola sessione attiva; inizio serializzato in una transazione IndexedDB. La scheda è copiata nella sessione: modifiche temporanee non cambiano la versione del programma.
- Nessun aggiornamento locale tramite `put` di sessioni già concluse o annullate. Il ripristino è una procedura distinta e controllata tramite checksum/versione.
- Peso del singolo manubrio × ripetizioni × arti simultanei. Esercizi unilaterali: somma delle ripetizioni effettive dei due lati. Corpo libero: solo sovraccarico; nessuna stima del peso sollevato.
- Il volume allenante esclude il riscaldamento. Le serie con valori parziali contano solo quanto effettivamente registrato. Il totale non somma di nuovo i muscoli secondari.
- I campi vuoti sono `undefined`/`null`, non zero. Le somme nutrizionali segnalano incompletezza; le ricette propagano un nutriente mancante a `null` nel risultato per 100 g.
- Il timer persistito contiene `deadline`, `remaining`, `planned`, `startedAt`. Gli intervalli aggiornano la vista, non costituiscono la fonte del tempo. Il recupero si avvia manualmente. Il tempo effettivo mostrato è quello trascorso dal primo avvio, comprese le pause; non esiste ancora un registro per ogni recupero associato a una serie.
- Una pesata ufficiale per data tramite chiave unica. La media settimanale usa le sole pesate disponibili, senza riempire giorni assenti.
- La modifica di una ricetta presenta le registrazioni coinvolte e ricalcola atomicamente alimento derivato e pasti collegati. Le normali modifiche al catalogo non alterano gli snapshot dei pasti passati.

## Premi e calendario

Le settimane sono locali, lunedì–domenica, con aritmetica per date civili resistente ai cambi di ora legale. Il rollover è eseguito con app attiva, ogni minuto e alla riapertura; per settimane trascorse crea assenze idempotenti. Non si può eseguire JavaScript mentre iOS ha terminato l'app: la registrazione retroattiva avviene al ritorno.

Le sessioni completate oltre la settimana di origine sono conservate come tardive e non generano recupero o XP. Le sessioni libere sono incluse nelle statistiche ma non generano premi: scelta conservativa per non incentivare sessioni extra. I record sportivi si confrontano separatamente per esercizio/variante.

XP e Zeni hanno transazioni con identità stabile; un acquisto aggiorna inventario e spesa in una transazione. XP sportivi, missioni, diario e riposo rispettano cap configurabili. Zeni: parte intera degli XP sportivi accreditati divisa per cinque. La missione mensile conta sessioni programmate distinte e fissa il target al primo allenamento del mese in base al livello.

La penalità proposta è disattivata finché confermata. Dopo 14 giorni di inattività si applica soltanto nei giorni programmati, escludendo il riposo. Una sospensione dichiarata interrompe il periodo di inattività e ripristina la finestra di tolleranza. Le operazioni sono identificate per data, senza duplicazione alla riapertura. Il blocco delle trasformazioni sotto la soglia è anch'esso facoltativo e confermabile.

La simulazione considera cap, missioni, riposo e tre livelli di frequenza per 1, 2, 3, 5 e 10 anni convenzionali da 52 settimane. Le soglie 260–350 proposte richiedono decenni o più: non sono dichiarate bilanciate. I parametri sono in `config/game.ts`; l'interfaccia espone le ricompense e i limiti, mentre curva, soglie, moltiplicatori e prezzi si modificano nel file.

## 3D e prestazioni

Il renderer è caricato tramite import dinamico nelle schermate con avatar. Modello procedurale originale con gruppi separati per corpo, testa, capelli, occhi e accessori; corporatura parametrica. Nessun modello commerciale, immagine piatta o asset remoto. Rendering limitato a circa 25 fps, pixel ratio massimo 1,7, sospeso per tab nascosta o canvas fuori schermo. Risorse GPU rilasciate allo smontaggio. Rispetta `prefers-reduced-motion`.

La geometria è stilizzata e funzionale, non equivalente a un personaggio anime GLB di qualità professionale. GLB, morph target avanzati, completi con geometrie differenti e animazioni di trasformazione restano lavoro grafico specifico.

## Aggiornamenti e migrazioni

Service worker con aggiornamento su conferma e cache completa di JS/CSS/icone/worker PDF. Il nome database resta stabile; le cache dell'app non contengono il database e la loro sostituzione non cancella lo storico. Lo schema iniziale non richiede una migrazione precedente. Prima di introdurre `version(2)`, creare una migrazione Dexie transazionale e test con archivi reali; non è implementato un motore generale di rollback delle future migrazioni.

Il ripristino salva `preRestoreBackup` nei metadati prima dell'unione. Per recuperarlo tramite strumenti sviluppatore esportare il valore di questa voce, quindi usare la normale importazione. Non rimuovere l'intero database per recuperare un PIN.
