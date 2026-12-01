const jwksCache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;
const CLOCK_SKEW_SECONDS = 30;

function decodeBase64Url(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
function decodeJsonPart(value) {
  return JSON.parse(new TextDecoder().decode(decodeBase64Url(value)));
}
async function loadJwks(issuer, fetcher, force = false) {
  const cached = jwksCache.get(issuer);
  if (!force && cached && cached.expiresAt > Date.now()) return cached.keys;
  const response = await fetcher(issuer.replace(/\/$/, "") + "/cdn-cgi/access/certs");
  if (!response.ok) throw new Error("Access JWKS unavailable");
  const body = await response.json();
  if (!Array.isArray(body.keys) || !body.keys.length) throw new Error("Access JWKS invalid");
  jwksCache.set(issuer, { keys: body.keys, expiresAt: Date.now() + CACHE_TTL_MS });
  return body.keys;
}
async function verifySignature(tokenParts, jwk) {
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  return crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, decodeBase64Url(tokenParts[2]), new TextEncoder().encode(tokenParts[0] + "." + tokenParts[1]));
}

/** Verify a Cloudflare Access assertion. Returns its verified subject or throws. */
export async function verifyAccessJwt(token, { issuer, audience, fetcher = globalThis.fetch }) {
  if (typeof token !== "string" || !issuer || !audience || typeof fetcher !== "function") throw new Error("Access configuration/token missing");
  const parts = token.split(".");
  if (parts.length !== 3 || parts.some((part) => !part)) throw new Error("Malformed Access JWT");
  const header = decodeJsonPart(parts[0]);
  const claims = decodeJsonPart(parts[1]);
  if (header.alg !== "RS256" || typeof header.kid !== "string") throw new Error("Unsupported Access JWT");
  const normalizedIssuer = issuer.replace(/\/$/, "");
  const now = Math.floor(Date.now() / 1000);
  if (claims.iss !== normalizedIssuer || typeof claims.sub !== "string" || !claims.sub.trim()) throw new Error("Invalid Access claims");
  if (!Array.isArray(claims.aud) && typeof claims.aud !== "string") throw new Error("Invalid Access audience");
  if (!(Array.isArray(claims.aud) ? claims.aud : [claims.aud]).includes(audience)) throw new Error("Invalid Access audience");
  if (!Number.isFinite(claims.exp) || claims.exp <= now - CLOCK_SKEW_SECONDS) throw new Error("Expired Access JWT");
  if (claims.nbf !== undefined && (!Number.isFinite(claims.nbf) || claims.nbf > now + CLOCK_SKEW_SECONDS)) throw new Error("Access JWT not yet valid");
  if (claims.iat !== undefined && (!Number.isFinite(claims.iat) || claims.iat > now + CLOCK_SKEW_SECONDS)) throw new Error("Access JWT issued in the future");
  let keys = await loadJwks(normalizedIssuer, fetcher);
  let jwk = keys.find((key) => key.kid === header.kid && key.kty === "RSA" && key.use !== "enc");
  if (!jwk) {
    keys = await loadJwks(normalizedIssuer, fetcher, true);
    jwk = keys.find((key) => key.kid === header.kid && key.kty === "RSA" && key.use !== "enc");
  }
  if (!jwk || !(await verifySignature(parts, jwk))) throw new Error("Invalid Access JWT signature");
  return claims.sub;
}
