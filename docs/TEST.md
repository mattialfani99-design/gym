# Rapporto dei controlli eseguiti

## Aggiornamento del 7 dicembre 2026: correzione workflow GitHub Pages

La violazione strict mode del test PDF era dovuta alla combinazione di un selettore globale ambiguo e di un'attesa mancante: il click su “Salva nuova versione” non attende la conclusione della transazione IndexedDB. Durante quella finestra il dialog contiene ancora il nome dell'esercizio e le quattro opzioni dei cataloghi. Playwright può quindi rilevare cinque elementi prima che il dialog venga rimosso; una diversa velocità di esecuzione cambia la probabilità del fallimento. Non è stato riscontrato un difetto nel parser PDF o nel salvataggio del programma.

Il test ora attende esplicitamente la chiusura del dialog, che nell'app avviene soltanto dopo `await put(...)`, e cerca l'esercizio nella sola anteprima della scheda “Giorno A”, verificandone anche l'unicità. Dopo `page.reload()` controlla nuovamente esercizio e `3 × 10`, riapre il programma e verifica 3 serie, 10 ripetizioni e 90 secondi; infine avvia la sessione salvata e verifica le tre serie. Non sono stati aggiunti ritardi arbitrari, retry, skip o selezioni con `.first()` per aggirare l'ambiguità.

La prima suite completa ha inoltre riprodotto lo stesso difetto di sincronizzazione nel test alimentare: il nome dell'alimento era presente contemporaneamente nel dialog e nel diario. Anche quel controllo ora attende la chiusura del dialog e verifica l'alimento nella sola colazione salvata.

### Risultati realmente eseguiti dopo la correzione

| Ambiente / controllo | Esito |
|---|---|
| Windows, Node 20.19.5: `npm test` | 31/31 test unitari e integrazione superati |
| Windows: simulazione e build TypeScript/Vite | Riuscite |
| Windows, Chrome locale, build alla radice | 7/7 test E2E superati |
| Windows, Chromium Playwright, `CI=true`, build `/gym/` | 7/7 test E2E superati |
| Windows, Chromium, `/gym/`, test PDF ripetuto cinque volte | 5/5 superati, inclusa persistenza |
| Ubuntu 26.04 WSL, Node 22.23.5 / npm 10.9.9: installazione pulita `npm ci` | Riuscita, nessuna vulnerabilità segnalata |
| Ubuntu WSL, Node 22: unità/integrazione e simulazione | 31/31 test superati e simulazione riuscita |
| Ubuntu WSL, Node 22: build `/gym/` | Riuscita, nessun errore di import o maiuscole/minuscole |
| Ubuntu WSL, Node 22, Chromium Playwright, `/gym/` | 7/7 test E2E superati |
| Formattazione Prettier dei file TS modificati e `git diff --check` | Riusciti |

Chromium gestito da Playwright è la versione 159.0.8154.6 in entrambi i sistemi. Il primo tentativo browser WSL era bloccato dall'assenza di `libnspr4`, `libnss3` e ALSA, prima di eseguire le azioni dell'app. Le librerie ufficiali Ubuntu sono state scaricate ed estratte nella sola area di verifica isolata, senza installazioni globali; ripetendo la suite con il runtime completo, tutti i sette test sono passati. Il workflow conserva `playwright install --with-deps chromium`, che prepara queste dipendenze nel runner.

### Configurazione e percorso di pubblicazione

- `VITE_BASE_PATH` è ora impostata per l'intero job: per il repository `gym` vale `/gym/`, sia nella build sia nei test.
- Le navigazioni E2E usano `./` rispetto alla `baseURL`, anziché `/`, che ignorava il sottopercorso.
- Il test PWA verifica URL iniziale, URL del manifest, `start_url`, `scope`, URL del service worker e riapertura offline sul percorso configurato. Il test PDF verifica il caricamento reale del worker e il salvataggio su quello stesso percorso.
- Il server di test è nuovo per ogni esecuzione e usa `--strictPort`; una vecchia anteprima non può mascherare errori della build appena generata.
- Lingua `it-IT` e fuso `Europe/Rome` sono espliciti in entrambi gli ambienti browser.
- Il workflow compila una volta, esegue gli E2E su quella build e carica lo stesso `dist`; la ricompilazione successiva ai test è stata rimossa. Un fallimento dei test continua a bloccare la pubblicazione.

Nessun file in `src/`, nessuna funzionalità e nessuno stile sono stati modificati. Ubuntu WSL è un confronto Linux reale, ma non è il runner ospitato GitHub: il nuovo workflow remoto e la pubblicazione effettiva restano da verificare dopo il push di queste modifiche. I limiti funzionali della prima consegna, estranei a questa correzione, restano documentati in `COPERTURA.md`.

---

## Collaudo iniziale del 6 dicembre 2026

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
