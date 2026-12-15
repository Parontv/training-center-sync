# Collegamento Excel Master a Cloudflare D1

## Stato e prerequisiti

Il Worker `training-center-sync` contiene già l'endpoint read-only `GET /excel-export`. L'endpoint usa il secret dedicato `EXCEL_READ_TOKEN`, non il token generale `SYNC_BEARER_TOKEN`.

Dataset supportati:
- `garmin_records`
- `activities`
- `activity_details`
- `daily_records`

La risposta è paginata (massimo 500 righe per pagina) e include `nextOffset`. La funzione Power Query in `excel/TrainingCenter_D1.pq` segue tutte le pagine.

## Configurazione una tantum lato Cloudflare

Nel Worker `training-center-sync`, verificare/creare il secret `EXCEL_READ_TOKEN` con un valore casuale lungo e dedicato. Non riutilizzare `SYNC_BEARER_TOKEN`. Il codice attuale restituisce HTTP 401 se il secret manca o il bearer token non coincide.

## Configurazione una tantum in Excel Desktop

1. Aprire il Master e scegliere Dati → Recupera dati → Da altre origini → Query vuota.
2. Aprire Editor avanzato e importare il contenuto di `excel/TrainingCenter_D1.pq` come funzione chiamata `fxD1Export`.
3. Creare due parametri Power Query di tipo Testo:
   - `pBaseUrl`: `https://training-center-sync.listaconcerti.workers.dev` (verificare il dominio effettivo del Worker prima del primo refresh).
   - `pExcelReadToken`: il valore del secret dedicato. Non inserirlo in repository o in file condivisi.
4. Creare quattro query vuote e usare le espressioni indicate in fondo al file .pq, assegnando i nomi indicati.
5. Caricare le query in fogli di staging separati. Dopo aver verificato schema e conteggi, sostituire i dati statici corrispondenti nel Master. Non sovrascrivere i fogli derivati (SONNO, HRV, PESO, VO2_MAX) finché non sono state ricostruite le trasformazioni da `garmin_records.raw_json`.
6. Impostare Proprietà connessione → Aggiorna all'apertura. L'aggiornamento a intervalli funziona solo mentre Excel è aperto.

## Sicurezza e limiti

- Il secret dedicato deve essere configurato in Cloudflare prima che le query funzionino.
- Non usare `SYNC_BEARER_TOKEN` nel workbook: abilita anche altre funzioni del Worker.
- L'endpoint restituisce payload grezzi JSON per molti dataset; non tutte le tabelle derivate del Master sono direttamente esposte come colonne normalizzate.
- Excel locale non si aggiorna a PC spento. Per un aggiornamento cloud continuo serve un servizio separato (es. Power Automate/Office Scripts con file su OneDrive/SharePoint).
- Questo pacchetto prepara la connessione Power Query, ma non dichiara il workbook già collegato: il refresh va testato con il secret e il dominio effettivi.
