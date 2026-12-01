import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const authSource = readFileSync("oauth/auth-server/src/index.ts", "utf8");
const authConfig = readFileSync("oauth/auth-server/wrangler.toml", "utf8");
const deployWorkflow = readFileSync(".github/workflows/deploy-mcp-oauth-workers.yml", "utf8");

test("OAuth consent route verifies Access assertion on GET and POST", () => {
  assert.match(authSource, /Cf-Access-Jwt-Assertion/);
  assert.match(authSource, /verifyAccessJwt\(assertion/);
  assert.match(authSource, /pendingSubject!==subject/);
  assert.match(authSource, /expirationTtl:600/);
  assert.match(authSource, /OAUTH_KV\.delete\(CONSENT_SUBJECT_PREFIX\+handle\)/);
  assert.match(authSource, /userId=subject/);
  assert.match(authSource, /scope:\["mcp:read"\]/);
});
test("Auth Worker config exposes required Access verifier placeholders", () => {
  assert.match(authConfig, /ACCESS_TEAM_DOMAIN = "REPLACE_WITH_ACCESS_TEAM_DOMAIN"/);
  assert.match(authConfig, /ACCESS_AUD = "REPLACE_WITH_ACCESS_AUD"/);
});
test("guarded OAuth deploy requires and replaces all Access configuration", () => {
  assert.match(deployWorkflow, /workflow_dispatch:/);
  assert.match(deployWorkflow, /inputs\.confirm == 'DEPLOY'/);
  assert.match(deployWorkflow, /environment: cloudflare-mcp-deploy/);
  assert.match(deployWorkflow, /ACCESS_TEAM_DOMAIN: \$\{\{ secrets\.ACCESS_TEAM_DOMAIN \}\}/);
  assert.match(deployWorkflow, /ACCESS_AUD: \$\{\{ secrets\.ACCESS_AUD \}\}/);
  assert.match(deployWorkflow, /REPLACE_WITH_ACCESS_TEAM_DOMAIN/);
  assert.match(deployWorkflow, /REPLACE_WITH_ACCESS_AUD/);
  assert.match(deployWorkflow, /REPLACE_WITH_KV_NAMESPACE_ID/);
  assert.doesNotMatch(deployWorkflow, /\n\s*push:/);
});
