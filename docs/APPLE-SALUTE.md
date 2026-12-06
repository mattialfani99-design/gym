# Apple Salute e Comandi Rapidi

Una PWA Safari non può leggere direttamente HealthKit. L'app non si connette automaticamente a un Apple Watch e non genera dati dimostrativi.

Sono disponibili importazione JSON con conferma di provenienza e inserimento manuale separato. Gli importati non sono modificabili nell'interfaccia e vengono deduplicati per `externalId`.

## Formato

```json
[
  {
    "date": "2026-12-06",
    "externalId": "health-daily-2026-12-06-v1",
    "active": 420,
    "resting": 1700,
    "steps": 8000,
    "distance": 5.2,
    "heartRate": 72,
    "restingHeartRate": 58,
    "sleep": 7.5,
    "hrv": 45,
    "vo2max": 44
  }
]
```

Esempio esclusivamente di formato, non dati dell'utente. Omettere metriche assenti: non usare zero per significare “dato mancante”. Unità: kcal, passi, km, bpm, ore, ms, ml/kg/min. Una registrazione aggregata per giornata; l'app non aggrega automaticamente campioni grezzi né allenamenti HealthKit. Se sono presenti più importazioni per data, la selezione giornaliera richiede ancora una politica più articolata: evitare importazioni concorrenti o corrette con ID nuovi finché non gestite.

## Preparazione di un Comando Rapido

Su iPhone creare un comando personale che, con autorizzazione esplicita a Salute, cerchi i campioni della giornata per ogni tipo desiderato, calcoli i totali appropriati (somma per energia/passaggi/distanza; media o valore giornaliero documentato per frequenza/HRV), produca un dizionario per data e salvi una lista di dizionari come file JSON. Importare quel file da **Altro → Salute**.

Non viene fornito un collegamento `.shortcut` preconfigurato né un'automazione già installata. La scelta dei campioni, le unità, la deduplicazione tra sorgenti e le autorizzazioni devono essere verificate nel proprio dispositivo. L'automazione completamente trasparente richiede un bridge nativo o un endpoint privato aggiuntivo, non incluso.

Le calorie attive e a riposo importate vengono sommate una sola volta. Se manca il riposo, l'app può stimarlo tramite Mifflin-St Jeor quando tutti i dati personali necessari sono presenti; non applica nuovamente il fattore attività alle calorie attive.

Riferimento: [configurazione HealthKit Apple](https://developer.apple.com/documentation/healthkit/setting-up-healthkit).
