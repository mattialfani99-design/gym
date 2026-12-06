# Cloud privato Supabase

Il codice implementa un trasporto reale e migrazioni SQL, ma non è stato collegato a un progetto Supabase reale durante lo sviluppo. I test del protocollo usano un trasporto controllato: non verificano il servizio ospitato o l'effettiva applicazione delle RLS.

## Configurazione

1. Creare un progetto Supabase personale nel piano Free.
2. In Authentication disabilitare le nuove registrazioni pubbliche. Creare il proprio utente da dashboard con email e password.
3. Eseguire `supabase/migrations/001_private_sync.sql` nel SQL editor. La migrazione va applicata una volta su database nuovo.
4. Inserire l'UUID del proprio utente in `gym_owner` con la query commentata nella migrazione. Non committare l'UUID personale nel repository.
5. Impostare URL progetto e chiave publishable/anon in `.env.local`, oppure nelle Variables del workflow.
6. Compilare e accedere da **Altro → Cloud** con il solo account privato.
7. Eseguire una sincronizzazione di prova e controllare che le foto non siano presenti in `gym_records`.

Il piano Free ufficiale verificato il 6 dicembre 2026 include 500 MB di database; i progetti inattivi possono essere sospesi dopo una settimana. Controllare [prezzi e quote ufficiali](https://supabase.com/pricing). Non è richiesta la sottoscrizione a piani a pagamento.

## Protocollo

1. Ogni modifica salva record e coda in una transazione locale.
2. Con app visibile e rete attiva, verifica utente autenticato.
3. Invia la coda alla RPC `apply_gym_batch`, atomica e serializzata per proprietario tramite advisory lock.
4. La RPC deduplica gli UUID delle operazioni, applica gli snapshot locali e incrementa monotonamente le versioni remote.
5. Solo dopo l'ACK vengono tolte dalla coda le versioni effettivamente inviate. Una nuova modifica locale durante l'invio resta pendente.
6. Riceve lo snapshot remoto con paginazione da 1.000 record; salta i record ancora pendenti in locale e recepisce versioni superiori, inclusi tombstone.
7. Aggiorna diagnostica e dimensione stimata del payload. Retry automatico ogni 30 secondi e al ritorno della rete/visibilità.

Il conteggio cloud esclude spazio di indici, tabella deduplicazione, autenticazione e metadati. Per le quote reali usare la dashboard.

## Conflitti economici

Il saldo locale non può diventare negativo tramite il negozio. La sincronizzazione invia inventario e spese nello stesso batch; un saldo remoto complessivo negativo provoca rollback dell'intero batch e lascia intatta la coda locale. Questo evita spendere valuta nel cloud senza ricevere l'oggetto.

Due dispositivi che acquistano offline oggetti diversi utilizzando lo stesso saldo possono generare un conflitto da risolvere. La versione corrente **non offre una procedura automatica di riconciliazione di quel conflitto**: conserva entrambi gli stati e segnala l'errore. Usare un solo dispositivo scrittore per acquisti; fare backup prima di interventi manuali. Non è promessa la correttezza contabile multi-dispositivo completa finché non viene collaudata su un progetto reale e dotata di gestione dei conflitti.

I ledger hanno chiavi evento deterministiche per impedire duplicati, ma non sono un sistema antifrode: l'utente controlla il proprio browser e il proprio progetto cloud. Il database remoto rifiuta fotografie locali e l'accesso a proprietari diversi. Le sessioni possono essere revocate globalmente dall'app. La revoca non cancella l'archivio locale.

## Collaudo richiesto sul proprio account

- Utente anonimo e secondo utente: nessuna lettura/scrittura.
- Account ammesso: inserimento, aggiornamento, tombstone e ripristino su browser nuovo.
- Perdita di rete prima/dopo ACK, retry, modifica durante invio.
- Più di 1.000 record e controllo del conteggio.
- Acquisto duplicato e acquisti concorrenti da due dispositivi.
- Revoca sessioni, scadenza autenticazione, sospensione del progetto gratuito e quota esaurita.

Finché questi controlli esterni non vengono eseguiti, la sincronizzazione è una funzione da configurare e validare, non una connessione già certificata.
