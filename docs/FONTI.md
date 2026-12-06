# Fonti e licenze

Verifiche effettuate il 6 dicembre 2026.

| Risorsa | Uso e licenza |
|---|---|
| React, Vite, TypeScript, Dexie, Three.js | Librerie distribuite tramite npm, licenze incluse nei rispettivi pacchetti |
| Lucide React | Icone interfaccia ISC |
| PDF.js / pdfjs-dist | Estrazione locale dei PDF; Apache-2.0. Versione 5.5.207 fissata, compatibile con Node 20 e non interessata dall'advisory rilevato sulla serie 5.6 |
| Geometrie, icone PWA, mappa muscolare | Originali generate nel progetto, nessun asset estratto da videogiochi |
| Open Food Facts | Endpoint pubblico per codice a barre; database ODbL, attribuzione visibile. Nessuna immagine di prodotto redistribuita |
| USDA | Tre alimenti essenziali, fonte ufficiale SR28/SR Legacy, pubblico dominio / CC0; non valori di una dieta personale |

Il catalogo essenziale è volutamente ridotto ai dati verificati. Non è un database italiano completo. Non si sostituiscono valori sconosciuti con numeri stimati. L'utente può aggiungere alimenti, fonti, sinonimi, porzioni specifiche e micronutrienti. Nessuna conversione arbitraria tra crudo e cotto.

- [USDA FoodData Central: API e licenza CC0](https://fdc.nal.usda.gov/api-guide/).
- [USDA SR28, cereali e pasta](https://www.ars.usda.gov/ARSUserFiles/80400535/Data/SR/SR28/reports/sr28fg20.pdf): avena NDB 20038, pagina 183; riso bianco lungo cotto senza sale NDB 20445, pagina 334. Le voci crudo e cotto non sono intercambiabili.
- [Banana cruda FDC 173944](https://fdc.nal.usda.gov/food-details/173944/nutrients), SR Legacy pubblicato il 1 aprile 2019. Valori verificati anche nella [copia del report USDA](https://files.givewell.org/files/DWDA%202009/Interventions/Salt_Substitution/US_Department_of_Agriculture_FoodData_Central_Nutrition_information_for_raw_banana_accessed_December_18_2020.pdf).
- [Condizioni API Open Food Facts](https://support.openfoodfacts.org/help/en-gb/12-api-data-reuse/94-are-there-conditions-to-use-the-api), [documentazione API](https://openfoodfacts.github.io/openfoodfacts-server/api/), [licenza](https://world.openfoodfacts.org/terms-of-use). Sono previsti limiti di richiesta; l'app cerca soltanto al comando dell'utente e conserva il prodotto localmente.
- [Supabase: piano Free](https://supabase.com/pricing).

Il download completo USDA da questo ambiente non era disponibile: non viene incluso un archivio non verificato. CREA non è redistribuito. Per un catalogo più ampio serve un'importazione controllata che mantenga provenienza e licenza, evitando di mescolare automaticamente database ODbL con cataloghi proprietari.

I valori del catalogo essenziale sono storici e mostrano la fonte/release; la data di verifica non implica un aggiornamento analitico del nutriente. Il file `config/foods.ts` è la fonte revisionabile del piccolo catalogo. Non sono incluse porzioni convenzionali non documentate.
