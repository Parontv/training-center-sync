#!/usr/bin/env bash
# Read-only live smoke test for Training Center Analytics API.
# Usage: API_BASE=https://your-worker.workers.dev CHATGPT_READ_TOKEN=... bash scripts/api-smoke-test.sh
set -euo pipefail

: "${API_BASE:?Set API_BASE to the deployed Worker URL}"
: "${CHATGPT_READ_TOKEN:?Set CHATGPT_READ_TOKEN (do not paste it into chat)}"
API_BASE="${API_BASE%/}"

pass() { printf 'PASS  %s\n' "$1"; }
fail() { printf 'FAIL  %s (HTTP %s)\n' "$1" "$2"; exit 1; }
check_get() {
  local path="$1" expected="$2" label="$3"
  local status
  status=$(curl --silent --show-error --output /dev/null --write-out '%{http_code}' \
    --header "Authorization: Bearer ${CHATGPT_READ_TOKEN}" \
    "${API_BASE}${path}")
  [[ "$status" == "$expected" ]] && pass "$label" || fail "$label" "$status"
}
check_get "/health" "200" "Worker health"
check_get "/api/v1/catalog" "200" "Authenticated catalog"
check_get "/api/v1/overview" "200" "D1 table overview"
check_get "/api/v1/sync-status" "200" "Latest sync status"
check_get "/api/v1/activities?limit=5" "200" "Activity listing"
check_get "/api/v1/datasets/sleep?from=2026-11-01&to=2026-11-30&limit=5" "200" "Sleep dataset query (bounded)"

status=$(curl --silent --show-error --output /dev/null --write-out '%{http_code}' \
  --header 'Authorization: Bearer invalid-smoke-test-token' "${API_BASE}/api/v1/catalog")
[[ "$status" == "401" ]] && pass "Invalid token rejected" || fail "Invalid token rejected" "$status"

status=$(curl --silent --show-error --output /dev/null --write-out '%{http_code}' \
  --request POST --header "Authorization: Bearer ${CHATGPT_READ_TOKEN}" \
  "${API_BASE}/api/v1/catalog")
[[ "$status" == "405" ]] && pass "Write method rejected" || fail "Write method rejected" "$status"

printf '\nAll read-only smoke tests passed. No database writes were attempted.\n'
