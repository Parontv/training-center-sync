import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, createSign } from "node:crypto";
import { verifyAccessJwt } from "../oauth/auth-server/src/access-jwt.js";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "access-test-key", use: "sig", alg: "RS256" };
const issuer = "https://team.example.cloudflareaccess.com";
const audience = "access-audience-test";
function encode(value) { return Buffer.from(JSON.stringify(value)).toString("base64url"); }
function token(claimOverrides = {}, signingKey = privateKey) {
  const header = encode({ alg: "RS256", kid: jwk.kid, typ: "JWT" });
  const now = Math.floor(Date.now() / 1000);
  const claims = { iss: issuer, aud: [audience], sub: "user-123", iat: now, nbf: now - 5, exp: now + 300, ...claimOverrides };
  const payload = encode(claims);
  const signingInput = header + "." + payload;
  const signature = createSign("RSA-SHA256").update(signingInput).end().sign(signingKey).toString("base64url");
  return signingInput + "." + signature;
}
function fetcher() { return async () => new Response(JSON.stringify({ keys: [jwk] }), { headers: { "content-type": "application/json" } }); }
function uniqueIssuer() { return issuer + "/" + Math.random().toString(36).slice(2); }

test("accepts a correctly signed Access assertion and returns the verified subject", async () => {
  const subject = await verifyAccessJwt(token(), { issuer, audience, fetcher: fetcher() });
  assert.equal(subject, "user-123");
});
test("rejects wrong issuer, audience, expired and not-yet-valid assertions", async () => {
  await assert.rejects(verifyAccessJwt(token({ iss: "https://wrong.example" }), { issuer, audience, fetcher: fetcher() }), /Invalid Access claims/);
  await assert.rejects(verifyAccessJwt(token({ aud: ["wrong-audience"] }), { issuer, audience, fetcher: fetcher() }), /Invalid Access audience/);
  await assert.rejects(verifyAccessJwt(token({ exp: Math.floor(Date.now() / 1000) - 120 }), { issuer, audience, fetcher: fetcher() }), /Expired Access JWT/);
  await assert.rejects(verifyAccessJwt(token({ nbf: Math.floor(Date.now() / 1000) + 120 }), { issuer, audience, fetcher: fetcher() }), /not yet valid/);
});
test("rejects an invalid RSA signature", async () => {
  const other = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey;
  await assert.rejects(verifyAccessJwt(token({}, other), { issuer, audience, fetcher: fetcher() }), /Invalid Access JWT signature/);
});
test("rejects malformed tokens and missing configuration", async () => {
  await assert.rejects(verifyAccessJwt("bad", { issuer, audience, fetcher: fetcher() }), /Malformed Access JWT/);
  await assert.rejects(verifyAccessJwt(token(), { issuer, audience: "", fetcher: fetcher() }), /missing/);
});
test("fetches issuer JWKS and validates signature", async () => {
  const testIssuer = uniqueIssuer();
  let called = false;
  const fetcher = async (url) => {
    called = true;
    assert.equal(url, testIssuer + "/cdn-cgi/access/certs");
    return new Response(JSON.stringify({ keys: [jwk] }), { headers: { "content-type": "application/json" } });
  };
  const subject = await verifyAccessJwt(token({ iss: testIssuer }), { issuer: testIssuer, audience, fetcher });
  assert.equal(subject, "user-123");
  assert.equal(called, true);
});
