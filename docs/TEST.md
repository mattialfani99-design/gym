# Rapporto dei controlli eseguiti

Data: 6 dicembre 2026. Ambiente: Windows, Node 20.19.5, npm 10.8.2, Chrome installato controllato da Playwright. Viewport mobile iPhone 13 Pro Max (428 × 926 CSS px), più viewport desktop 1440 × 1000. **Chrome con viewport iPhone non è Safari né un iPhone fisico.**

## Risultati

| Controllo | Esito osservato |
|---|---|
| `npm ci` | Riuscito dal lockfile, 393 pacchetti installati |
| `npm test` | 31 test superati, 5 file, nessun fallimento |
| `npm run build` | TypeScript strict e build Vite riusciti; manifest e service worker generati |
| `npm run test:e2e` | 7 scenari superati in Chrome, nessun fallimento |
| `npm run simulate` | Eseguita simulazione deterministica per 3 frequenze e 5 orizzonti temporali |
| `npm audit` / audit durante `npm ci` | Nessuna vulnerabilità segnalata nelle dipendenze risolte al momento del controllo |
| Ispezione visiva | Screenshot Home desktop e mobile esaminati; nessun overflow nei percorsi browser verificati |

Il report indica soltanto controlli realmente eseguiti. Le prime esecuzioni hanno rilevato errori di configurazione/codifica e due test browser falliti; sono stati corretti e la suite completa è stata rieseguita con esito positivo. La versione PDF.js inizialmente provata è stata sostituita con una versione non interessata dall'advisory rilevato, poi l'importazione PDF reale è stata ricollaudata.

## Unità e integrazione

- Settimane lunedì–domenica a cavallo d'anno e aritmetica attraverso il cambio ora legale.
- Curva crescente, confini esatti dei livelli e progressione oltre il livello 350.
- Nutrienti mancanti distinti da zero, diario vuoto senza calorie inventate, ricette riferite al peso finale e propagazione dei mancanti.
- Mifflin-St Jeor e assenza di doppio conteggio delle calorie attive/riposo.
- Timer assoluto dopo blocco, scadenza e pausa.
- Volume manubri per arto, ripetizioni e carichi diversi tra lati, riscaldamento separato, peso mancante.
- Record/coda atomici, coalescenza delle modifiche e tombstone.
- Ripristino sessione e timer; conclusione immutabile e premio deduplicato; allenamento libero senza valuta extra.
- Cap XP e acquisti atomici con rifiuto di duplicati/saldo insufficiente.
- Missione mensile con target fissato e ricompensa una sola volta.
- Ricalcolo dei pasti collegati a una ricetta.
- Backup verificato SHA-256, rifiuto di corruzione, ripristino e esclusione delle fotografie.
- Rollover idempotente, assenze senza XP e recupero limitato alla settimana.
- Penalità idempotenti, sospensione e riposo esclusi.
- Parsing assistito delle righe di programma e ricerca tollerante a un errore.
- PIN con salt indipendenti, verifica corretta/errata e rifiuto di formato non valido.
- Protocollo sync con trasporto controllato: UUID invariato durante retry, coda conservata su errore, modifica durante invio mantenuta locale, tombstone anche con versione inferiore e autenticazione obbligatoria. **Non è un test del cloud ospitato o delle RLS SQL.**

## Scenari end-to-end

1. Attivazione PIN, codice errato/corretto e riapertura protetta.
2. Primo accesso, nome personaggio, programma manuale, peso/ripetizioni/serie, timer, ricarica e recupero dei valori, conclusione e onboarding non ripetuto. Controllo errori runtime nel flusso.
3. Alimento personale con nutrienti mancanti, inserimento nel pasto, incompletezza visibile, creazione ricetta e persistenza dopo ricarica.
4. Canvas 3D visibile, controllo service worker, ricarica con rete disabilitata e canvas 3D offline, assenza di overflow orizzontale.
5. PDF reale generato come fixture, estrazione con worker locale, revisione di serie/ripetizioni e salvataggio della scheda.
6. Misurazione fisica, caricamento/compressione di un'immagine di test, persistenza locale dopo ricarica, download del backup, verifica e importazione.
7. Home desktop e navigazione in tutte le sezioni, controllo overflow.

Le immagini e i nomi delle fixture sono dati di test in contesti browser temporanei, non dati personali precompilati nell'app. I risultati e gli screenshot stanno in `test-results/`, esclusa dal repository e dall'archivio sorgente.

## Simulazione della progressione

Con i parametri iniziali, il modello regolare arriva circa al livello 19 dopo un anno convenzionale, 25 dopo due, 38 dopo cinque e 52 dopo dieci. Il modello moderato arriva rispettivamente a circa 15, 21, 32 e 43. Sono inclusi cap, missioni e riposo; esclusi record, acquisti e penalità (disattivate di default).

Questa simulazione evidenzia un limite del bilanciamento proposto: le trasformazioni ai livelli 260–350 richiedono tempi eccessivi rispetto all'uso pluriennale ordinario. La configurazione è stata conservata come proposta, senza dichiararla definitiva o approvata. Il comando riproduce i risultati e consente di valutare modifiche al file `config/game.ts`.

## Controlli ancora necessari

- Installazione reale su Home iPhone, Safari/iOS, audio/vibrazione/Wake Lock, blocco schermo e consumo batteria.
- Connessione Open Food Facts dal dispositivo finale, accuratezza del singolo prodotto e gestione dei limiti del servizio.
- Progetto Supabase reale, esecuzione SQL, isolamento RLS tra utenti, revoca, quota, rete instabile, due dispositivi e conflitti economici.
- Pubblicazione effettiva GitHub Pages e verifica sul sottopercorso remoto; il workflow è fornito ma non eseguito su un account GitHub in questa sessione.
- Notifiche/promemoria esterni, non implementati.
- Aggiornamento reale tra due release PWA installate, archivi di più anni, quota browser esaurita e migrazioni successive allo schema 1.
- Qualità artistica del futuro modello anime GLB, accessibilità con VoiceOver e controlli manuali approfonditi del contrasto in ogni combinazione di colore personalizzato.

Questi controlli **non sono dichiarati superati**. La matrice `COPERTURA.md` elenca anche le funzionalità ancora incomplete.
