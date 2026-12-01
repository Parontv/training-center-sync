import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const authSource = readFileSync("oauth/auth-server/src/index.ts", "utf8");
const authConfig = readFileSync("oauth/auth-server/wrangler.toml", "utf8");
const deployWorkflow = readFileSync(".github/workflows/deploy-mcp-oauth-workers.yml", "utf8");

test("OAuth consent and upstream GitHub flow binds state and PKCE verifier", () => {
  assert.match(authSource, /beginConsent\(ar\)/);
  assert.match(authSource, /approveConsent\(request,handle/);
  assert.match(authSource, /beginUpstream\(approved\.request/);
  assert.match(authSource, /code_challenge_method","S256"/);
  assert.match(authSource, /finishUpstream/);
  assert.match(authSource, /code_verifier:data\.verifier/);
  assert.match(authSource, /completeAuthorization/);
  assert.match(authSource, /scope:\["mcp:read"\]/);
  assert.match(authSource, /api\.github\.com\/user/);
  assert.doesNotMatch(authSource, /Cf-Access-Jwt-Assertion|verifyAccessJwt/);
});
test("Auth Worker config exposes GitHub OAuth and KV placeholders", () => {
  assert.match(authConfig, /GITHUB_CLIENT_ID = "REPLACE_WITH_GITHUB_CLIENT_ID"/);
  assert.match(authConfig, /REPLACE_WITH_KV_NAMESPACE_ID/);
});
test("guarded OAuth deploy requires GitHub OAuth secrets and KV substitution", () => {
  assert.match(deployWorkflow, /workflow_dispatch:/);
  assert.match(deployWorkflow, /inputs\.confirm == 'DEPLOY'/);
  assert.match(deployWorkflow, /environment: cloudflare-mcp-deploy/);
  assert.match(deployWorkflow, /GITHUB_CLIENT_ID: \$\{\{ secrets\.GITHUB_CLIENT_ID \}\}/);
  assert.match(deployWorkflow, /GITHUB_CLIENT_SECRET: \$\{\{ secrets\.GITHUB_CLIENT_SECRET \}\}/);
  assert.match(deployWorkflow, /REPLACE_WITH_GITHUB_CLIENT_ID/);
  assert.match(deployWorkflow, /REPLACE_WITH_KV_NAMESPACE_ID/);
  assert.doesNotMatch(deployWorkflow, /ACCESS_TEAM_DOMAIN|ACCESS_AUD/);
  assert.doesNotMatch(deployWorkflow, /\n\s*push:/);
});
