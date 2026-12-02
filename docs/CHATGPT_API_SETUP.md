# Training Center direct MCP connection

## Architettura
Un singolo Cloudflare Worker ospita OAuth 2.1, MCP e il livello query Garmin D1 read-only. Il Worker di sincronizzazione Garmin rimane separato e invariato. Il server espone sei strumenti: `get_overview`, `get_catalog`, `get_sync_status`, `list_activities`, `get_activity`, `query_dataset`.

## Endpoint e permessi
- MCP: `https://training-center-mcp-oauth.listaconcerti.workers.dev/mcp`
- OAuth authorize: `/authorize`
- OAuth token: `/oauth/token`
- Callback GitHub: `https://training-center-mcp-oauth.listaconcerti.workers.dev/callback`
- Scope dati: `mcp:read` soltanto.
- `offline_access` abilita il rinnovo OAuth e non amplia i permessi sui dati.
- GitHub OAuth richiede solo `read:user`, PKCE S256 e allowlist dell'ID numerico proprietario.

## Configurazione repository
- Wrangler: `wrangler.mcp-oauth.toml`
- D1 binding `DB` → `storico_garmin`
- KV binding `OAUTH_KV` → namespace `training-center-oauth-kv`
- L'ID KV è già nel file Wrangler: **non creare né configurare un secret `OAUTH_KV_ID`**.
- Il client ID GitHub è un placeholder sostituito dal workflow durante il deploy.
- Il client secret GitHub viene impostato nel Worker dal workflow.

## GitHub Environment
L'Environment deve chiamarsi esattamente `cloudflare-mcp-deploy` e contenere questi quattro secrets:
1. `CF_ACCOUNT_ID`
2. `CF_API_TOKEN`
3. `GH_OAUTH_CLIENT_ID`
4. `GH_OAUTH_CLIENT_SECRET`

I nomi `GH_OAUTH_CLIENT_ID` e `GH_OAUTH_CLIENT_SECRET` sono intenzionali: GitHub non accettava il prefisso `GITHUB` per i nomi scelti in precedenza. Il workflow li mappa rispettivamente nelle variabili runtime `GITHUB_OAUTH_CLIENT_ID` e `GITHUB_OAUTH_CLIENT_SECRET`. Non rinominare i secrets e non incollare i relativi valori in chat.

## Prerequisiti OAuth
1. Creare/identificare una GitHub OAuth App.
2. Impostare la callback esatta: `https://training-center-mcp-oauth.listaconcerti.workers.dev/callback`.
3. Usare lo scope minimo `read:user`.
4. Verificare che il token Cloudflare abbia i permessi necessari per deploy del Worker e gestione dei suoi secrets.

## Deploy e accettazione
Il workflow `Deploy single-worker read-only MCP OAuth` è manuale e protetto: input di conferma `DEPLOY`. Esegue i test, prepara il client ID, distribuisce il Worker, imposta il client secret e verifica health, discovery OAuth e rifiuto MCP senza autenticazione. Il deploy non è stato eseguito.

Per avviare `workflow_dispatch`, il workflow deve essere presente nel branch predefinito del repository. La PR di sviluppo deve quindi essere integrata nel branch predefinito prima di poter lanciare il workflow da GitHub Actions, salvo che venga usato un altro meccanismo autorizzato di dispatch.

Dopo il deploy, collegare il server MCP in ChatGPT da browser web con OAuth e completare il consenso. Il collaudo è valido soltanto quando il client scopre i sei strumenti e le chiamate read-only restituiscono dati reali D1. Health pubblico e discovery non dimostrano da soli l'accesso autenticato.

## Sicurezza
Nessun tool MCP per sync, export, scrittura, SQL arbitrario o amministrazione. Le query sono limitate e allowlisted. I test OAuth usano risposte GitHub simulate e non costituiscono un test live del provider.
