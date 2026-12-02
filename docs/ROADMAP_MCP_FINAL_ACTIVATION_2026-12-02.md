# Roadmap finale — collegamento ChatGPT a Garmin D1
Data aggiornamento: 2026-12-02

## Obiettivo
Consentire a ChatGPT di interrogare direttamente, in sola lettura, il database Cloudflare D1 `storico_garmin` tramite un server MCP remoto autenticato con OAuth 2.1. Il Worker di sincronizzazione Garmin resta separato e invariato.

## Stato del codice
- PR #16: aperta e in bozza; branch `feat/mcp-connectivity-completion`.
- Architettura: un solo Worker `training-center-mcp-oauth`, con OAuthProvider e MCP.
- D1 binding: `storico_garmin`; namespace KV esistente `training-center-oauth-kv` associato al binding `OAUTH_KV` nel commit `4190a2f`.
- Sei strumenti read-only: `get_overview`, `get_catalog`, `get_sync_status`, `list_activities`, `get_activity`, `query_dataset`.
- Nessun endpoint MCP per sync, export, SQL arbitrario, admin o scrittura.
- Scope risorsa: `mcp:read`.
- Il 2 dicembre è stato integrato il supporto `offline_access` per il rinnovo OAuth: PR #18 merged nella branch di PR #16. Sono stati aggiunti test per il rinnovo e per `get_overview`/`get_sync_status` (commit `04608b3`). Il binding KV reale è stato aggiunto in `wrangler.mcp-oauth.toml` (commit `4190a2f`). Al momento non risultano workflow CI associati a quest'ultimo commit.
- Ultimo checkpoint CI precedente alla modifica refresh: 59/59 test, Wrangler types e dry-run dei due Worker PASS; deployment guardrails PASS.
- Nessun deployment produzione e nessuna query D1 autenticata sono stati verificati.

## Roadmap per completare

### Fase 1 — Validazione finale codice e CI
Responsabile: assistente, per quanto consentito dagli strumenti.
- [x] Verificare codice OAuth, MCP, analytics e configurazione D1.
- [x] Aggiungere `offline_access` al catalogo OAuth e preservarlo nel consenso, mantenendo `mcp:read` come unico permesso sui dati.
- [x] Aggiungere test di regressione e aggiornare la guida.
- [x] Aggiunti test specifici per l'instradamento MCP di `get_overview` e `get_sync_status` (commit `04608b308dcbcd49dc5a13576c75d83998b59dd5`).
- [ ] Eseguire CI aggiornata sul commit con il fix refresh-token e i due nuovi test.
- [ ] Verificare eventuali errori e correggerli prima del deployment.

Limite operativo: la connessione GitHub disponibile consente lettura repository, commit e gestione PR, ma non espone l'azione per avviare workflow_dispatch né la lettura/modifica dei Secrets. Le scritture effettuate dal connettore non hanno prodotto un nuovo run CI sul commit più recente. L'assistente non può quindi attestare il nuovo risultato CI senza una nuova esecuzione GitHub Actions.

### Fase 2 — Prerequisiti Cloudflare e GitHub OAuth
Responsabile: proprietario degli account, perché richiede accesso ai rispettivi pannelli e credenziali.
- [ ] Creare una GitHub OAuth App.
- [ ] Impostare la callback esatta: `https://training-center-mcp-oauth.listaconcerti.workers.dev/callback`.
- [ ] Richiedere soltanto lo scope GitHub `read:user`.
- [x] Verificata l'esistenza del namespace Cloudflare KV `training-center-oauth-kv` e inserito il relativo ID in `wrangler.mcp-oauth.toml` (commit `4190a2f`).
- [ ] Configurare il GitHub Environment `cloudflare-mcp-deploy` nel repository con questi Secrets: `CF_ACCOUNT_ID`, `CF_API_TOKEN`, `OAUTH_KV_ID`, `GITHUB_OAUTH_CLIENT_ID`, `GITHUB_OAUTH_CLIENT_SECRET`.
- [ ] Il token Cloudflare deve avere permessi sufficienti per deploy Worker e accesso alle risorse necessarie; non inserirlo mai in chat, commit o file versionati.
- [ ] Verificare che il GitHub Environment includa `OAUTH_KV_ID` con lo stesso ID già configurato nel file Wrangler.

Nota: non è richiesto Cloudflare Access. La soluzione scelta usa OAuthProvider direttamente nel Worker.

### Fase 3 — Deployment controllato
Responsabile: proprietario avvia il workflow; workflow esegue i passaggi automatizzati.
- [ ] In GitHub aprire Actions → `Deploy single-worker read-only MCP OAuth`.
- [ ] Selezionare Run workflow e inserire esattamente `DEPLOY`.
- [ ] Il workflow controlla i Secrets, esegue `node --test`, prepara la configurazione con KV ID e GitHub OAuth client ID, esegue `wrangler deploy`, imposta il secret GitHub OAuth e verifica health, discovery OAuth e rifiuto delle richieste MCP non autenticate.
- [ ] Se un passaggio fallisce, fermarsi sul log e correggere prima di riprovare.

Il workflow è manuale e protetto intenzionalmente: non effettua deploy automatici a ogni commit.

### Fase 4 — Collegamento ChatGPT
Responsabile: proprietario per l'autorizzazione interattiva; assistente per la verifica tecnica successiva.
- [ ] Aprire ChatGPT da browser web, non dall'app Android.
- [ ] Verificare che il piano e le impostazioni account consentano l'aggiunta di server MCP personalizzati.
- [ ] Registrare il server: `https://training-center-mcp-oauth.listaconcerti.workers.dev/mcp`.
- [ ] Selezionare OAuth e completare il login GitHub con l'account autorizzato.
- [ ] Completare il consenso read-only.

Compatibilità account: la guida OpenAI attuale indica MCP personalizzato read/fetch per Pro e supporto completo per Business/Enterprise/Edu; Go non è elencato come piano supportato. Poiché questo server espone soltanto strumenti read-only, Pro è sufficiente secondo la matrice pubblicata. L'aggiunta del server è web-only, non disponibile nell'app mobile. Verificare la disponibilità effettiva nell'account prima di cambiare piano.

### Fase 5 — Collaudo end-to-end e chiusura
Responsabile: assistente dopo che il server è deployato e autorizzato.
- [ ] Verificare che ChatGPT scopra tutti e sei gli strumenti.
- [ ] Eseguire `get_overview` e confrontare i conteggi con il database.
- [ ] Eseguire `get_catalog` e `get_sync_status`.
- [ ] Leggere un campione di attività con `list_activities` e `get_activity`.
- [ ] Eseguire una query storica limitata con `query_dataset`.
- [ ] Verificare che token scaduti si rinnovino e che gli accessi non autorizzati ricevano 401/403.
- [ ] Verificare che non siano esposti strumenti di scrittura.
- [ ] Salvare data, ora, conteggi e risultati del collaudo; aggiornare PR #16 e chiudere la roadmap.

## Cosa può fare l'assistente e cosa no
L'assistente può leggere e modificare il repository GitHub, creare branch/commit/PR e verificare i risultati GitHub Actions esistenti. Ha già integrato il fix per il rinnovo OAuth nella branch di sviluppo.

Gli strumenti disponibili in questa sessione non includono un connettore Cloudflare né operazioni GitHub per creare OAuth Apps, leggere/scrivere GitHub Environment Secrets o avviare manualmente workflow_dispatch. Il namespace KV è già stato creato dall'utente e il suo ID è stato associato nel repository; restano le credenziali OAuth, i Secrets, il deployment e il login ChatGPT. Non chiedere mai all'utente di incollare segreti in chat.

## Criterio di completamento
Il progetto è concluso solo quando una chiamata MCP autenticata effettuata da ChatGPT restituisce dati reali letti da D1 `storico_garmin`. CI verde, dry-run, health pubblico e documentazione non sono da soli prova di collegamento completato.
