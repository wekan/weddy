#!/usr/bin/env bash
# Run WeKan's browser and API tests against a Weddy binary - locally only.
#
#   bash tests/wekan/run.sh [weddy-binary] [playwright args...]
#
# Starts the binary with a fresh data directory, the database also on TCP for
# the tests' own seeding (WeKan's helpers/db.js), and runs Playwright with
# playwright.weddy.config.js. Node.js runs the tests only; Weddy has none.
#
# Tools: TOOLS (default: WeKan's .tools when Weddy is checked out in .tools/w/)
# gives node-*/bin, bin/go and ms-playwright; WEKAN_DIR (default: that WeKan)
# gives the translations a few WeKan specs read. LOG_DIR gets the logs.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
HERE="$ROOT/tests/wekan"
TOOLS="${TOOLS:-$(cd "$ROOT/../.." 2>/dev/null && pwd)}"
[ -d "$TOOLS/bin" ] || [ -d "$TOOLS/ms-playwright" ] || TOOLS=""
WEKAN_DIR="${WEKAN_DIR:-${TOOLS:+$(cd "$TOOLS/.." && pwd)}}"
for n in "$TOOLS"/node-v*/bin; do [ -x "$n/node" ] && PATH="$n:$PATH"; done
export PATH
command -v node >/dev/null || { echo "run.sh: Node.js is needed to run the tests (TOOLS/node-*/bin or PATH)" >&2; exit 1; }
export TMPDIR="${TMPDIR:-${TOOLS:+$TOOLS/tmp}}"; mkdir -p "${TMPDIR:-/tmp}"

BIN="${1:-}"; [ $# -eq 0 ] || shift
if [ -z "$BIN" ]; then
  BIN="$(ls -t "$ROOT"/out-local/weddy-*-"$(uname -s | tr A-Z a-z)"-* 2>/dev/null | grep -v '\.\(xz\|sha256\|log\)$' | head -n 1 || true)"
fi
[ -x "$BIN" ] || { echo "run.sh: no Weddy binary - build one with ./build.sh local" >&2; exit 1; }
LOG_DIR="${LOG_DIR:-$ROOT/log/$(date +%Y-%m-%d_%H-%M-%S)}"; mkdir -p "$LOG_DIR"

# Translations a few WeKan specs read, from WeKan itself (94 MB, not copied).
if [ -n "$WEKAN_DIR" ] && [ -d "$WEKAN_DIR/imports/i18n/data" ] && [ ! -e "$HERE/imports/i18n/data" ]; then
  ln -s "$WEKAN_DIR/imports/i18n/data" "$HERE/imports/i18n/data"
fi
if [ ! -d "$HERE/node_modules/@playwright/test" ]; then
  ( cd "$HERE" && npm ci --no-audit --no-fund --ignore-scripts )
fi

# The browser, once, beside the other tools: chromium unless the run asks for others.
if [ -n "${PLAYWRIGHT_BROWSERS_PATH:-}" ] || [ -n "$TOOLS" ]; then
  export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-$TOOLS/ms-playwright}"
fi
( cd "$HERE" && npx playwright install ${WEKAN_PLAYWRIGHT_ALL:+firefox webkit} chromium >/dev/null )

free_port() { node -e 'const s=require("net").createServer().listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})'; }
PORT="$(free_port)"; DBPORT="$(free_port)"
# WeKan's mail specs capture mail on one local port (helpers/smtpSink.js);
# Weddy sends there, as WeKan's test app does with MAIL_URL. Nothing is relayed.
# EMAIL_NOTIFICATION_TIMEOUT=100, as WeKan's build.sh: a notification is queued, then sent within a pass;
# and a plan cleanup a second, so WeKan's cleanup test - skipped by its own runs - runs here.
SMTPPORT="${WEKAN_TEST_SMTP_PORT:-$(free_port)}"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/weddy-wekan.XXXXXX")"
cat > "$WORK/Caddyfile" <<CADDY
{
	admin off
	persist_config off
	wekan {
		data $WORK/data
		database_listen 127.0.0.1:$DBPORT
	}
}
http://127.0.0.1:$PORT, http://localhost:$PORT {
	wekan
}
CADDY
# The recovery scan every 5 s, not WeKan's default 1 s: activity-notification-
# recovery's manual retry and cancellation lost the lease race against the
# scan in two of five full runs (TODO.md) - the right answer for that moment,
# not what the spec waits for. Its later steps take either path.
ROOT_URL="${ROOT_URL:-http://127.0.0.1:$PORT}" MAIL_URL="smtp://127.0.0.1:$SMTPPORT" EMAIL_NOTIFICATION_TIMEOUT=100 ACTIVITY_NOTIFICATION_PLAN_CLEANUP_INTERVAL_MS=1000 ACTIVITY_NOTIFICATION_RECOVERY_INTERVAL_MS=5000 "$BIN" run --config "$WORK/Caddyfile" --adapter caddyfile > "$LOG_DIR/weddy-server.log" 2>&1 &
PID=$!
cleanup() { kill "$PID" 2>/dev/null || true; wait "$PID" 2>/dev/null || true; rm -rf "$WORK"; }
trap cleanup EXIT
for _ in $(seq 1 100); do
  curl -fsS -o /dev/null "http://127.0.0.1:$PORT/sign-in" 2>/dev/null && break
  kill -0 "$PID" 2>/dev/null || { echo "run.sh: Weddy exited:" >&2; tail -n 20 "$LOG_DIR/weddy-server.log" >&2; exit 1; }
  sleep 0.2
done

# Run the Office cases automatically when the binary embeds the viewer.
if [ -z "${WEDDY_TEST_OFFICE:-}" ] &&
  curl -fs -o /dev/null "http://127.0.0.1:$PORT/static/office/officeAttachmentViewer.js"; then
  export WEDDY_TEST_OFFICE=1
fi

# Where WeKan's specs seed attachment files: Weddy's own files directory.
export WEKAN_PLAYWRIGHT_TARGET=weddy
export WEKAN_FILES_PATH="$WORK/data/files"
export WEKAN_BASE_URL="http://127.0.0.1:$PORT" WEKAN_MONGO_URL="mongodb://127.0.0.1:$DBPORT/wekan" WEKAN_TEST_SMTP_PORT="$SMTPPORT" WEKAN_TEST_ACTIVITY_PLAN_CLEANUP=1
export WEDDY_TEST_RESULTS="$LOG_DIR/test-results" WEDDY_TEST_REPORT="$LOG_DIR/playwright-report"
cd "$HERE"
set +e
npx playwright test -c playwright.weddy.config.js "$@" 2>&1 | tee "$LOG_DIR/weddy-wekan-playwright.log"
status=${PIPESTATUS[0]}
echo "===== WeKan tests against Weddy finished: exit $status (logs in $LOG_DIR) ====="
exit "$status"
