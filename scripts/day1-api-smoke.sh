#!/usr/bin/env bash
# OpenPath Day 1 API smoke test
# Runs real HTTP requests against a running backend and checks status codes + JSON.
# Usage: ./scripts/day1-api-smoke.sh
# Requires: curl, jq, and the local .env file (for demo staff credentials).

set -u

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
if [ -f "$ROOT_DIR/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT_DIR/.env"
  set +a
fi

BASE_URL="${BASE_URL:-http://localhost:8080}"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

PASS_COUNT=0
FAIL_COUNT=0
RESULTS=""

# request METHOD PATH TOKEN JSON_BODY OUTPUT_FILE -> prints HTTP status code
request() {
  local method="$1"
  local path="$2"
  local token="$3"
  local body="$4"
  local output_file="$5"

  local args=(-sS -o "$output_file" -w "%{http_code}" -X "$method" "$BASE_URL$path" -H "Content-Type: application/json")
  if [ -n "$token" ]; then
    args+=(-H "Authorization: Bearer $token")
  fi
  if [ -n "$body" ]; then
    args+=(-d "$body")
  fi
  curl "${args[@]}"
}

check() {
  local name="$1"
  local actual="$2"
  local expected="$3"
  if [ "$actual" = "$expected" ]; then
    PASS_COUNT=$((PASS_COUNT + 1))
    RESULTS="${RESULTS}PASS | ${name} | expected ${expected}, got ${actual}\n"
  else
    FAIL_COUNT=$((FAIL_COUNT + 1))
    RESULTS="${RESULTS}FAIL | ${name} | expected ${expected}, got ${actual}\n"
  fi
}

STAMP="$(date +%s)"
LEARNER_EMAIL="smoke.${STAMP}.learner@openpath.local"
LEARNER_PASSWORD="SmokePass123"

# ---------- Health ----------
STATUS="$(request GET /api/health "" "" "$TMP_DIR/health.json")"
check "GET /api/health returns 200" "$STATUS" "200"
check "Health reports API UP" "$(jq -r '.status' "$TMP_DIR/health.json")" "UP"
check "Health reports database UP" "$(jq -r '.database' "$TMP_DIR/health.json")" "UP"

# ---------- Registration (Learner) ----------
REGISTER_BODY="$(jq -n --arg name "Smoke Learner" --arg email "$LEARNER_EMAIL" --arg password "$LEARNER_PASSWORD" \
  '{name: $name, email: $email, password: $password, preferredLanguage: "Telugu", role: "LEARNER"}')"
STATUS="$(request POST /api/auth/register "" "$REGISTER_BODY" "$TMP_DIR/register.json")"
check "POST /api/auth/register creates LEARNER account (201)" "$STATUS" "201"
check "Learner registration stores LEARNER role" "$(jq -r '.user.role' "$TMP_DIR/register.json")" "LEARNER"
check "Learner registration returns auto-login JWT" "$([ -n "$(jq -r '.token // empty' "$TMP_DIR/register.json")" ] && echo yes || echo no)" "yes"
check "Registration response hides password hash" "$(jq -r 'has("passwordHash") or (.user | has("passwordHash"))' "$TMP_DIR/register.json")" "false"
check "Preferred language is stored" "$(jq -r '.user.preferredLanguage' "$TMP_DIR/register.json")" "Telugu"

STATUS="$(request POST /api/auth/register "" "$REGISTER_BODY" "$TMP_DIR/dup.json")"
check "Duplicate email registration returns 409" "$STATUS" "409"
check "Duplicate email has clear message" "$(jq -r '.error' "$TMP_DIR/dup.json")" "Email already registered"

STATUS="$(request POST /api/auth/register "" '{"name":"","email":"bad-email","password":"short"}' "$TMP_DIR/invalid.json")"
check "Invalid registration payload returns 400" "$STATUS" "400"
check "Validation returns field errors" "$(jq -r '.fieldErrors | keys | length' "$TMP_DIR/invalid.json")" "3"

# ---------- Registration (Reviewer invitation-code security) ----------
REVIEWER_SMOKE_EMAIL="smoke.${STAMP}.reviewer@openpath.local"
REVIEWER_SMOKE_PW="SmokeReviewer123"

STATUS="$(request POST /api/auth/register "" "$(jq -n --arg email "$REVIEWER_SMOKE_EMAIL" --arg password "$REVIEWER_SMOKE_PW" \
  '{name: "Uninvited Reviewer", email: $email, password: $password, role: "REVIEWER"}')" "$TMP_DIR/rev-no-code.json")"
check "Reviewer signup without invitation code is rejected (422)" "$STATUS" "422"

STATUS="$(request POST /api/auth/register "" "$(jq -n --arg email "$REVIEWER_SMOKE_EMAIL" --arg password "$REVIEWER_SMOKE_PW" \
  '{name: "Bad Code Reviewer", email: $email, password: $password, role: "REVIEWER", invitationCode: "invalid-code-0000"}')" "$TMP_DIR/rev-bad-code.json")"
check "Reviewer signup with invalid invitation code is rejected (422)" "$STATUS" "422"

if INVITE_OUT="$("$ROOT_DIR/scripts/issue-reviewer-invite.sh" 1 2>/dev/null)"; then
  INVITE_CODE="$(printf '%s\n' "$INVITE_OUT" | sed -n 's/^Invitation code (shown once): //p' | tail -n 1)"
else
  INVITE_CODE=""
fi
check "Single-use Reviewer invitation code generated" "$([ -n "$INVITE_CODE" ] && echo yes || echo no)" "yes"

STATUS="$(request POST /api/auth/register "" "$(jq -n --arg email "$REVIEWER_SMOKE_EMAIL" --arg password "$REVIEWER_SMOKE_PW" --arg code "$INVITE_CODE" \
  '{name: "Smoke Reviewer", email: $email, password: $password, preferredLanguage: "English", role: "REVIEWER", invitationCode: $code}')" "$TMP_DIR/rev-ok.json")"
check "Reviewer signup with valid invitation code succeeds (201)" "$STATUS" "201"
check "Reviewer signup assigns REVIEWER role" "$(jq -r '.user.role' "$TMP_DIR/rev-ok.json")" "REVIEWER"

STATUS="$(request POST /api/auth/login "" "$(jq -n --arg email "$REVIEWER_SMOKE_EMAIL" --arg password "$REVIEWER_SMOKE_PW" '{email: $email, password: $password}')" "$TMP_DIR/rev-smoke-login.json")"
check "Invited Reviewer login returns 200" "$STATUS" "200"
REV_SMOKE_TOKEN="$(jq -r '.token // empty' "$TMP_DIR/rev-smoke-login.json")"
STATUS="$(request GET /api/test/reviewer "$REV_SMOKE_TOKEN" "" "$TMP_DIR/rev-smoke-own.json")"
check "Invited Reviewer accesses /test/reviewer (200)" "$STATUS" "200"
STATUS="$(request GET /api/test/learner "$REV_SMOKE_TOKEN" "" "$TMP_DIR/rev-smoke-learner.json")"
check "Invited Reviewer is denied /test/learner (403)" "$STATUS" "403"

STATUS="$(request POST /api/auth/register "" "$(jq -n --arg email "reuse.${STAMP}@openpath.local" --arg password "$REVIEWER_SMOKE_PW" --arg code "$INVITE_CODE" \
  '{name: "Reuse Attempt", email: $email, password: $password, role: "REVIEWER", invitationCode: $code}')" "$TMP_DIR/rev-reuse.json")"
check "Reusing single-use invitation code is rejected (422)" "$STATUS" "422"

# ---------- Login ----------
STATUS="$(request POST /api/auth/login "" "$(jq -n --arg email "$LEARNER_EMAIL" '{email: $email, password: "WrongPassword123"}')" "$TMP_DIR/wrong-login.json")"
check "Login with wrong password returns 401" "$STATUS" "401"
check "Wrong password message is generic" "$(jq -r '.message' "$TMP_DIR/wrong-login.json")" "Invalid email or password."

STATUS="$(request POST /api/auth/login "" "$(jq -n --arg email "$LEARNER_EMAIL" --arg password "$LEARNER_PASSWORD" '{email: $email, password: $password}')" "$TMP_DIR/login.json")"
check "Login with correct credentials returns 200" "$STATUS" "200"
LEARNER_TOKEN="$(jq -r '.token // empty' "$TMP_DIR/login.json")"
check "Login returns a JWT" "$([ -n "$LEARNER_TOKEN" ] && echo yes || echo no)" "yes"
check "JWT has three parts" "$(awk -F. '{print NF}' <<< "$LEARNER_TOKEN")" "3"
check "Login response role is LEARNER" "$(jq -r '.user.role' "$TMP_DIR/login.json")" "LEARNER"

# ---------- JWT authentication ----------
STATUS="$(request GET /api/auth/me "" "" "$TMP_DIR/me-no-token.json")"
check "GET /api/auth/me without token returns 401" "$STATUS" "401"

STATUS="$(request GET /api/auth/me "$LEARNER_TOKEN" "" "$TMP_DIR/me.json")"
check "GET /api/auth/me with JWT returns 200" "$STATUS" "200"
check "GET /api/auth/me returns correct email" "$(jq -r '.email' "$TMP_DIR/me.json")" "$LEARNER_EMAIL"

STATUS="$(request GET /api/auth/me "invalid.token.value" "" "$TMP_DIR/me-bad-token.json")"
check "GET /api/auth/me with invalid token returns 401" "$STATUS" "401"

# ---------- Role-based authorization: LEARNER ----------
STATUS="$(request GET /api/test/learner "$LEARNER_TOKEN" "" "$TMP_DIR/learner-own.json")"
check "LEARNER can access learner endpoint" "$STATUS" "200"
STATUS="$(request GET /api/test/contributor "$LEARNER_TOKEN" "" "$TMP_DIR/learner-contributor.json")"
check "LEARNER is denied contributor endpoint (403)" "$STATUS" "403"
STATUS="$(request GET /api/test/reviewer "$LEARNER_TOKEN" "" "$TMP_DIR/learner-reviewer.json")"
check "LEARNER is denied reviewer endpoint (403)" "$STATUS" "403"
STATUS="$(request GET /api/test/authenticated "$LEARNER_TOKEN" "" "$TMP_DIR/learner-authenticated.json")"
check "LEARNER can access authenticated endpoint" "$STATUS" "200"

# ---------- Role-based authorization: CONTRIBUTOR ----------
if [ -n "${DEMO_CONTRIBUTOR_EMAIL:-}" ] && [ -n "${DEMO_CONTRIBUTOR_PASSWORD:-}" ]; then
  STATUS="$(request POST /api/auth/login "" "$(jq -n --arg email "$DEMO_CONTRIBUTOR_EMAIL" --arg password "$DEMO_CONTRIBUTOR_PASSWORD" '{email: $email, password: $password}')" "$TMP_DIR/contributor-login.json")"
  check "Demo CONTRIBUTOR login returns 200" "$STATUS" "200"
  CONTRIBUTOR_TOKEN="$(jq -r '.token // empty' "$TMP_DIR/contributor-login.json")"
  STATUS="$(request GET /api/test/contributor "$CONTRIBUTOR_TOKEN" "" "$TMP_DIR/contributor-own.json")"
  check "CONTRIBUTOR can access contributor endpoint" "$STATUS" "200"
  STATUS="$(request GET /api/test/learner "$CONTRIBUTOR_TOKEN" "" "$TMP_DIR/contributor-learner.json")"
  check "CONTRIBUTOR is denied learner endpoint (403)" "$STATUS" "403"
  STATUS="$(request GET /api/test/reviewer "$CONTRIBUTOR_TOKEN" "" "$TMP_DIR/contributor-reviewer.json")"
  check "CONTRIBUTOR is denied reviewer endpoint (403)" "$STATUS" "403"
else
  check "Demo CONTRIBUTOR credentials are configured in .env" "missing" "present"
fi

# ---------- Role-based authorization: REVIEWER ----------
if [ -n "${DEMO_REVIEWER_EMAIL:-}" ] && [ -n "${DEMO_REVIEWER_PASSWORD:-}" ]; then
  STATUS="$(request POST /api/auth/login "" "$(jq -n --arg email "$DEMO_REVIEWER_EMAIL" --arg password "$DEMO_REVIEWER_PASSWORD" '{email: $email, password: $password}')" "$TMP_DIR/reviewer-login.json")"
  check "Demo REVIEWER login returns 200" "$STATUS" "200"
  REVIEWER_TOKEN="$(jq -r '.token // empty' "$TMP_DIR/reviewer-login.json")"
  STATUS="$(request GET /api/test/reviewer "$REVIEWER_TOKEN" "" "$TMP_DIR/reviewer-own.json")"
  check "REVIEWER can access reviewer endpoint" "$STATUS" "200"
  STATUS="$(request GET /api/test/learner "$REVIEWER_TOKEN" "" "$TMP_DIR/reviewer-learner.json")"
  check "REVIEWER is denied learner endpoint (403)" "$STATUS" "403"
  STATUS="$(request GET /api/test/contributor "$REVIEWER_TOKEN" "" "$TMP_DIR/reviewer-contributor.json")"
  check "REVIEWER is denied contributor endpoint (403)" "$STATUS" "403"
else
  check "Demo REVIEWER credentials are configured in .env" "missing" "present"
fi

# ---------- Multi-Role RBAC (Activate & Switch) ----------
STATUS="$(request POST /api/auth/roles/activate "$LEARNER_TOKEN" '{"role":"CONTRIBUTOR"}' "$TMP_DIR/activate-contrib.json")"
check "Learner activates CONTRIBUTOR role (200)" "$STATUS" "200"
check "Activated user now owns 2 roles" "$(jq -r '.user.roles | length' "$TMP_DIR/activate-contrib.json")" "2"

STATUS="$(request POST /api/auth/roles/switch "$LEARNER_TOKEN" '{"role":"REVIEWER"}' "$TMP_DIR/switch-unauth.json")"
check "Switching to unactivated REVIEWER role returns 403" "$STATUS" "403"

STATUS="$(request POST /api/auth/roles/switch "$LEARNER_TOKEN" '{"role":"CONTRIBUTOR"}' "$TMP_DIR/switch-contrib.json")"
check "Switching to activated CONTRIBUTOR role returns 200" "$STATUS" "200"
SWITCHED_CONTRIB_TOKEN="$(jq -r '.token // empty' "$TMP_DIR/switch-contrib.json")"
STATUS="$(request GET /api/test/contributor "$SWITCHED_CONTRIB_TOKEN" "" "$TMP_DIR/switched-contrib-check.json")"
check "Switched CONTRIBUTOR token accesses contributor endpoint (200)" "$STATUS" "200"
STATUS="$(request GET /api/test/learner "$SWITCHED_CONTRIB_TOKEN" "" "$TMP_DIR/switched-learner-denied.json")"
check "Switched CONTRIBUTOR token is denied learner endpoint (403)" "$STATUS" "403"

# ---------- OpenAPI / Swagger ----------
STATUS="$(request GET /v3/api-docs "" "" "$TMP_DIR/openapi.json")"
check "OpenAPI JSON is available" "$STATUS" "200"
check "OpenAPI lists register endpoint" "$(jq -r '.paths | has("/api/auth/register")' "$TMP_DIR/openapi.json")" "true"
check "OpenAPI lists role switch endpoint" "$(jq -r '.paths | has("/api/auth/roles/switch")' "$TMP_DIR/openapi.json")" "true"

# ---------- Summary ----------
printf "%b" "$RESULTS"
echo "----------------------------------------"
echo "Passed: $PASS_COUNT   Failed: $FAIL_COUNT"
echo "Test learner account: $LEARNER_EMAIL (password stored only in this run, not printed)"
if [ "$FAIL_COUNT" -gt 0 ]; then
  exit 1
fi
