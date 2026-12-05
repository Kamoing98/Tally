#!/usr/bin/env bash
# Post-deploy check of the real API: ./scripts/smoke.sh https://your-api.example.com
# Creates a throwaway user and one action. Needs curl.
set -euo pipefail
API="${1:?Usage: smoke.sh <api-base-url>}"
API="${API%/}"
EMAIL="smoke+$(date +%s)@example.com"

echo "1. health";            curl -fsS "$API/health"; echo
echo "2. register"
RES=$(curl -fsS -X POST "$API/auth/register" -H 'Content-Type: application/json' \
  -d "{\"name\":\"Smoke Test\",\"email\":\"$EMAIL\",\"password\":\"Password123!\"}")
TOKEN=$(echo "$RES" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')
[ -n "$TOKEN" ] || { echo "No token in response: $RES"; exit 1; }
AUTH="Authorization: Bearer $TOKEN"

echo "3. me";                curl -fsS "$API/auth/me" -H "$AUTH"; echo
echo "4. create action"
curl -fsS -X POST "$API/actions" -H "$AUTH" -H 'Content-Type: application/json' \
  -d "{\"title\":\"Smoke test ride\",\"category\":\"TRANSPORT\",\"impactScore\":1.5,\"date\":\"$(date -u +%F)\"}"; echo
echo "5. list actions";      curl -fsS "$API/actions" -H "$AUTH"; echo
echo "6. resources (needs seed data)"; curl -fsS "$API/resources" -H "$AUTH" | head -c 300; echo
echo "7. community stats";   curl -fsS "$API/stats/summary?scope=community" -H "$AUTH" | head -c 300; echo
echo "OK: API is working end to end"
