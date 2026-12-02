# Roadmap finale — collegamento ChatGPT a Garmin D1
Aggiornata: 2026-12-02

## Obiettivo e criterio di completamento
ChatGPT deve interrogare direttamente, in sola lettura, Cloudflare D1 `storico_garmin` tramite MCP remoto autenticato OAuth 2.1. Il progetto è concluso solo dopo una chiamata MCP autenticata che restituisce dati reali D1.

## Stato tecnico nel repository
- Worker dedicato: `training-center-mcp-oauth`; il Worker Garmin sync resta separato.
- D1 binding `DB` configurato per `storico_garmin`.
- KV `OAUTH_KV` configurato con il namespace `training-center-oauth-kv`; ID già versionato in `wrangler.mcp-oauth.toml`.
- Sei strumenti MCP read-only: `get_overview`, `get_catalog`, `get_sync_status`, `list_activities`, `get_activity`, `query_dataset`.
- Scope dati `mcp:read`; `offline_access` serve soltanto al rinnovo token.
- GitHub identity OAuth richiede `read:user`, PKCE S256 e allowlist dell'ID GitHub proprietario.
- Nessun tool di sync, export, SQL arbitrario, admin o scrittura.
- PR #16 aperta in bozza. Nessun deployment produzione e nessuna query D1 autenticata sono stati verificati.

## Fase 1 — Codice, sicurezza e CI
- [x] KV binding reale configurato nel file Wrangler.
- [x] Workflow di deploy aggiornato per usare i quattro GitHub Environment secrets corretti.
- [x] Secret `OAUTH_KV_ID` eliminato dal contratto: l'ID KV è già nel file Wrangler.
- [x] Guardrail CI aggiornato per controllare i nomi secret attuali, il binding KV, il binding D1 e il deploy manuale.
- [ ] Esecuzione CI del guardrail sulla revisione più recente: in attesa del run generato dall'ultimo commit.
- [ ] Verifica finale che tutti i run richiesti sulla head PR siano verdi.

I run precedenti hanno dimostrato che i fallimenti erano causati da un guardrail obsoleto che cercava `OAUTH_KV_ID`, `GITHUB_OAUTH_CLIENT_ID` e `GITHUB_OAUTH_CLIENT_SECRET`. Non dimostravano che i valori segreti salvati nell'Environment fossero errati.

## Fase 2 — OAuth App e segreti
- [x] Namespace KV esistente e associato al binding `OAUTH_KV`.
- [x] GitHub Environment `cloudflare-mcp-deploy` già mostrato configurato con i quattro nomi secret previsti.
- [ ] Verificare/creare la GitHub OAuth App con callback `https://training-center-mcp-oauth.listaconcerti.workers.dev/callback` e scope `read:user`.
- [ ] Verificare che il token Cloudflare consenta deploy Worker e gestione secrets.

**Nomi esatti dei quattro GitHub Environment secrets**:
- `CF_ACCOUNT_ID`
- `CF_API_TOKEN`
- `GH_OAUTH_CLIENT_ID`
- `GH_OAUTH_CLIENT_SECRET`

I due nomi `GH_...` sono intenzionali. Il workflow li mappa alle variabili runtime `GITHUB_OAUTH_CLIENT_ID` e `GITHUB_OAUTH_CLIENT_SECRET`. Non è richiesto `OAUTH_KV_ID`. Non incollare valori segreti in chat.

## Fase 3 — Deployment controllato
- [ ] Integrare la modifica nel branch predefinito: GitHub rende avviabile `workflow_dispatch` soltanto quando il workflow è presente nel branch predefinito.
- [ ] Avviare manualmente Actions → `Deploy single-worker read-only MCP OAuth`, input di conferma `DEPLOY`.
- [ ] Esaminare i log di ogni job; correggere eventuali errori di permessi Cloudflare, OAuth o configurazione.
- [ ] Verificare health, discovery OAuth e risposta 401 senza token.

Il workflow è protetto e manuale. Nessun deploy è stato avviato.

## Fase 4 — Collegamento ChatGPT
- [ ] Verificare che il piano e le impostazioni dell'account permettano server MCP personalizzati.
- [ ] Da browser web, aggiungere `https://training-center-mcp-oauth.listaconcerti.workers.dev/mcp`.
- [ ] Completare OAuth GitHub e consenso read-only.

La disponibilità MCP dipende dal piano e dalla UI dell'account. Il collegamento di un'app Training Center già visibile non equivale automaticamente a una sessione MCP autenticata.

## Fase 5 — Collaudo end-to-end
Dopo deploy e autorizzazione:
- [ ] Discovery dei sei tool.
- [ ] `get_overview`, `get_catalog`, `get_sync_status`.
- [ ] Lettura campione con `list_activities` e `get_activity`.
- [ ] Query storica limitata con `query_dataset`.
- [ ] Verifica rinnovo token, rifiuto accessi non autorizzati e assenza di tool di scrittura.
- [ ] Registrare timestamp, conteggi e risultati; chiudere PR e roadmap soltanto dopo esito positivo.

## Limiti operativi
Gli strumenti disponibili consentono lettura e scrittura del repository GitHub e ispezione dei run GitHub Actions. Non espongono Cloudflare, GitHub Environment Secrets, creazione GitHub OAuth App, dispatch di workflow manuali o runtime MCP remoto. Queste operazioni non possono essere simulate: le fasi 3–5 richiedono evidenza live.
