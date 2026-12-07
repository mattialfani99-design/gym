# Mattia Gym 4.0

PWA personale in italiano per quattro allenamenti settimanali, diario alimentare, progressi fisici e progressione Saiyan. Progetto nuovo, senza codice delle versioni precedenti. I dati personali iniziali sono vuoti.

**Stato:** applicazione funzionante con persistenza reale, non un mockup. La specifica completa non è ancora interamente coperta: leggere [copertura e limiti](docs/COPERTURA.md) prima di considerarla una release finale. Cloud e GitHub Pages richiedono la configurazione del proprio account. Nessuna pubblicazione è stata eseguita da questa cartella.

## Avvio

Node 20.19+ oppure Node 22 LTS, npm 10+.

```sh
npm ci
npm run dev
```

Aprire l'indirizzo locale stampato da Vite. La modalità sviluppo non installa il service worker; per verificare la PWA:

```sh
npm run build
npm run preview
```

Aprire `http://127.0.0.1:4173`. Il primo caricamento online memorizza anche le schermate secondarie, il motore 3D e il worker PDF. Il manifest richiede HTTPS o localhost. Il caricamento completo della cache è segnalato nell'app.

Al primo accesso si creano il personaggio e quattro giorni distinti. Gli esercizi si aggiungono da **Allenamento → Modifica programma**. Nessuna scheda di allenamento o dieta personale viene inventata. Il catalogo esercizi è una libreria di movimenti, non un programma raccomandato.

## Funzioni disponibili

- IndexedDB con Dexie: salvataggio progressivo, sessione ripristinabile, valori mancanti distinti da zero.
- Programmi versionati con decorrenza, storico immutabile delle sessioni concluse, assenze e recuperi entro la settimana, allenamenti liberi.
- Serie, carichi, lati separati, RPE/RIR, tipi di serie, annullamento, timer assoluto, statistiche e mappa muscolare schematica.
- Catalogo alimentare personale, tre alimenti USDA essenziali verificati, prodotti Open Food Facts via codice digitato, pasti multipli, modelli, ricette e ricalcolo storico confermato.
- Acqua, integratori, obiettivi distinti allenamento/riposo, grafici energetici, nutrienti incompleti segnalati.
- Misure e pesata unica per data, media settimanale, obiettivi e foto compresse esclusivamente locali, confronto affiancato.
- Personaggio Three.js realmente 3D con cinque capigliature iniziali, rotazione, personalizzazione, trasformazioni, inventario, negozio, XP e Zeni atomici, missioni e registro.
- Backup JSON con checksum SHA-256, ripristino con copia preventiva locale, CSV e stampa tramite “Salva come PDF”.
- Temi, schede Home riordinabili/nascondibili, PIN locale facoltativo, ricerca e diagnostica sync.

## Comandi di verifica

```sh
npm test
npm run simulate
npm run build
npm run test:e2e
npm audit
```

I test browser locali usano Google Chrome installato. In CI Playwright usa Chromium. Vedere [rapporto dei test](docs/TEST.md) per risultati eseguiti e limiti, compreso il mancato collaudo su iPhone fisico.

Per riprodurre in PowerShell il percorso e il browser della pubblicazione su GitHub Pages:

```powershell
npx playwright install chromium
$env:CI = "true"
$env:VITE_BASE_PATH = "/gym/"
npm run build
npm run test:e2e
Remove-Item Env:CI
Remove-Item Env:VITE_BASE_PATH
```

Il percorso deve essere lo stesso nella build e nei test. Il server di test usa la porta 4173 in modo esclusivo: chiudere eventuali anteprime già avviate su quella porta. I test avviano un server nuovo per evitare di verificare accidentalmente una build precedente.

## GitHub Pages

1. Creare un repository e caricare i sorgenti, `package-lock.json`, `public`, `supabase`, `docs` e `.github`. Escludere `node_modules`, `.env`, backup e dati personali.
2. Impostare il branch principale `main`.
3. In **Settings → Pages → Build and deployment**, selezionare **GitHub Actions**.
4. Il workflow `pages.yml` installa con `npm ci`, esegue test e simulazione, compila con il sottopercorso del repository, verifica quella stessa build con i test browser e pubblica `dist` senza ricompilarla dopo il collaudo.
5. Se il repository è `gym`, il percorso è `/gym/`. Per una compilazione manuale impostare `VITE_BASE_PATH=/gym/`; per un dominio alla radice usare `/`.

La navigazione usa hash (`/#Home`, `/#Allenamento`), senza necessità di riscritture server. Gli asset sono relativi al percorso configurato. La build locale predefinita usa `./`.

## Installazione su iPhone

Aprire il sito HTTPS in Safari, attendere il caricamento iniziale, poi **Condividi → Aggiungi alla schermata Home → Aggiungi**. Aprire l'icona e verificare una riapertura in modalità aereo dopo avere ricevuto “App pronta per l'utilizzo offline”. Aggiornare iOS/Safari per le funzionalità browser moderne.

Il timer si ricostruisce dopo blocco dello schermo usando una scadenza assoluta. Audio, vibrazione e Wake Lock dipendono dal sistema e dalle autorizzazioni; non sono garantiti a schermo bloccato. Non sono presenti notifiche push o promemoria esterni.

## Cloud opzionale

L'app funziona senza cloud. Per collegarlo vedere [configurazione Supabase](docs/CLOUD.md). Copiare `.env.example` in `.env.local` e inserire esclusivamente URL e chiave publishable/anon. Il client non deve mai contenere `service_role`, password o chiavi amministrative.

Per GitHub Actions usare le repository **Variables** `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. Sono parametri frontend visibili agli utenti: la sicurezza dipende da RLS, proprietario autorizzato e autenticazione, non dalla segretezza della chiave anon.

Il piano gratuito verificato prevede 500 MB di database e sospensione dopo una settimana di inattività. Quote e condizioni possono cambiare: controllare la [pagina ufficiale Supabase](https://supabase.com/pricing). Il contatore nell'app misura solo il payload sincronizzato, non tutta la dimensione del database.

## Conservazione dei dati

Esportare periodicamente il backup da **Altro → Dati e backup**. Foto fisiche, PIN, credenziali cloud e copie preventive interne sono esclusi dal backup normale. Le foto non sono inviate al cloud. Cancellare i dati del browser o perdere il dispositivo può eliminarle definitivamente.

Il PIN blocca soltanto l'interfaccia, non cifra IndexedDB. I backup JSON non sono cifrati. Il service worker conserva i file dell'app, non le credenziali né le fotografie.

Fonti, licenze e limiti: [architettura](docs/ARCHITETTURA.md), [fonti](docs/FONTI.md), [Apple Salute](docs/APPLE-SALUTE.md), [copertura](docs/COPERTURA.md).
