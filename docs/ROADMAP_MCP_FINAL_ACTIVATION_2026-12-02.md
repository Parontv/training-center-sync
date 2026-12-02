# Roadmap finale — collegamento ChatGPT a Garmin D1
Aggiornata: 2026-12-02

## Obiettivo e criterio di completamento
ChatGPT deve interrogare direttamente, in sola lettura, Cloudflare D1 `storico_garmin` tramite MCP remoto autenticato OAuth 2.1. Il progetto è concluso solo dopo una chiamata MCP autenticata che restituisce dati reali D1. Documentazione, CI e health pubblico non bastano.

## Stato tecnico verificato nel repository
- Worker unico: `training-center-mcp-oauth`; il Worker Garmin sync resta separato.
- D1 binding `DB` punta a `storico_garmin`.
- KV `OAUTH_KV` già configurato con il namespace `training-center-oauth-kv`; ID già versionato in `wrangler.mcp-oauth.toml`.
- Sei strumenti MCP read-only: `get_overview`, `get_catalog`, `get_sync_status`, `list_activities`, `get_activity`, `query_dataset`.
- Scope dati `mcp:read`; `offline_access` serve soltanto al rinnovo token.
- GitHub identity OAuth richiede solo `read:user`, PKCE S256 e allowlist dell'ID GitHub proprietario.
- Nessun tool di sync, export, SQL arbitrario, admin o scrittura.
- PR #16 è aperta in bozza. Nessun deployment produzione e nessuna query D1 autenticata sono stati verificati in questa sessione.

## Fase 1 — Codice, sicurezza e CI
- [x] Audit di Worker OAuth, MCP, analytics, D1 e Wrangler.
- [x] KV binding reale configurato nel file Wrangler.
- [x] Corretto il workflow di deploy: rimosso il secret duplicato `OAUTH_KV_ID`; il binding è già nel file versionato.
- [x] Aggiornato il filtro CI per includere il workflow di deploy.
- [x] Test presenti per PKCE, consenso, allowlist GitHub, callback, scope refresh, health e routing MCP.
- [x] CI GitHub Actions verificata sul commit head PR `dff6c9341fe230239daf0b42b1763301b9981f08` tramite il run PR merge-ref del 2026-12-02: `OAuth Workers validation` PASS e `Deployment workflow validation` PASS.
- [x] Job `validate`: installazione dipendenze, `node --test`, Wrangler types e dry-run di entrambi i Worker completati con successo.
- [x] Job `guardrails`: controlli del workflow di deploy manuale completati con successo.
- [x] Nessuna regressione CI rilevata nei run verificati.

**Stato fase 1: COMPLETATA per codice e CI.** I run sono associati alla PR #16 e riportano come head SHA `dff6c9341fe230239daf0b42b1763301b9981f08`; il commit di merge-ref testato da GitHub è `67f285b48f83871cc8946d32ff826944fb80ebe9`. Questo non equivale a un deployment o a un test live D1.

## Fase 2 — OAuth App e segreti
- [x] Namespace KV esistente e associato al binding `OAUTH_KV`.
- [ ] Creare/identificare una GitHub OAuth App.
- [ ] Callback esatta: `https://training-center-mcp-oauth.listaconcerti.workers.dev/callback`.
- [ ] Scope GitHub minimo: `read:user`.
- [ ] Inserire nel GitHub Environment `cloudflare-mcp-deploy` i secrets `CF_ACCOUNT_ID`, `CF_API_TOKEN`, `GITHUB_OAUTH_CLIENT_ID`, `GITHUB_OAUTH_CLIENT_SECRET`.
- [x] Non è richiesto `OAUTH_KV_ID` come secret: il KV ID è già nel file Wrangler.
- [ ] Verificare che il token Cloudflare abbia i permessi minimi necessari per deploy Worker e gestione secret.

Questa fase richiede accesso ai pannelli GitHub/Cloudflare e valori segreti non disponibili agli strumenti di questa sessione. Non incollare segreti in chat.

## Fase 3 — Deployment controllato
- [ ] Avviare manualmente Actions → `Deploy single-worker read-only MCP OAuth`, input di conferma `DEPLOY`.
- [ ] Il workflow esegue test, deploy, set del secret OAuth e controlli health/discovery/401.
- [ ] Esaminare tutti i job e correggere eventuali errori.

Il workflow è protetto e manuale. Non è stato avviato né eseguito alcun deploy.

## Fase 4 — Collegamento ChatGPT
- [ ] Da browser web, aggiungere il server MCP `https://training-center-mcp-oauth.listaconcerti.workers.dev/mcp`.
- [ ] Completare OAuth GitHub e consenso read-only.
- [ ] Verificare che il piano e le impostazioni dell'account permettano server MCP personalizzati.

La disponibilità MCP dipende dal piano e dalla UI dell'account. Non assumere che il collegamento dell'app Training Center già visibile equivalga a una sessione MCP autenticata.

## Fase 5 — Collaudo end-to-end
Dopo deploy e autorizzazione:
- [ ] Discovery dei sei tool.
- [ ] `get_overview`, `get_catalog`, `get_sync_status`.
- [ ] Lettura campione con `list_activities` e `get_activity`.
- [ ] Query storica limitata con `query_dataset`.
- [ ] Verifica rinnovo token, rifiuto accessi non autorizzati e assenza di tool di scrittura.
- [ ] Registrare timestamp, conteggi e risultati; chiudere PR e roadmap solo dopo esito positivo.

## Limiti operativi attuali
Gli strumenti disponibili consentono lettura e scrittura del repository GitHub e ispezione di run esistenti. Non espongono Cloudflare, GitHub Environment Secrets, creazione GitHub OAuth App, dispatch di workflow manuali o runtime MCP remoto. La CI PR è stata verificata direttamente tramite la raccolta dei run e dei job GitHub Actions. Pertanto le fasi 2–5 non possono essere completate in modo autentico da questa sessione. Non verranno simulate né dichiarate concluse senza evidenza.
