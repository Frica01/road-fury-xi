#!/usr/bin/env bash
set -euo pipefail
case "${1:-}" in
  logic)
    npm install --ignore-scripts --no-audit --no-fund
    npm test
    ;;
  audio)
    node tests/soundtrack_test.mjs
    node tests/mount_voice_test.mjs
    ;;
  pwa)
    python tools/release_check.py
    node tests/pwa_test.cjs
    ;;
  ui)
    python -m pip install playwright
    python -m playwright install --with-deps chromium
    python tests/playability_ui_test.py
    python tests/fullscreen_ui_test.py
    node tests/fast_start_test.mjs
    trap 'docker compose -f compose.yaml down' EXIT
    docker compose -f compose.yaml up -d --build --wait
    python tests/ci_ui_smoke.py http://127.0.0.1:18080
    ;;
  visual)
    python -m pip install playwright
    python -m playwright install --with-deps chromium
    trap 'docker compose -f compose.yaml down' EXIT
    docker compose -f compose.yaml up -d --build --wait
    python tests/release_browser_test.py http://127.0.0.1:18080
    ;;
  server)
    npm install --ignore-scripts --no-audit --no-fund
    for test in tests/online_*_test.cjs tests/online_circuit_test.mjs; do node "$test"; done
    python -m pip install -r requirements.txt httpx Pillow playwright
    python -m playwright install --with-deps chromium
    python tests/launch_test.py
    python tests/guest_save_test.py
    python tests/android_download_test.py
    for test in tests/online_race_rules_test.py tests/online_ai_test.py tests/online_combat_test.py tests/online_world_test.py tests/online_escape_test.py tests/online_reconnect_test.py tests/online_resilience_ui_test.py tests/online_escape_ui_test.py; do python "$test"; done
    ;;
  docker)
    bash -n deploy.sh rollback.sh
    python -m py_compile tools/deploy.py
    python -m pip install websockets==16.0
    trap 'docker compose -f compose.yaml down' EXIT
    docker compose -f compose.yaml up -d --build --wait
    python tools/smoke.py http://127.0.0.1:18080 --rooms
    python tests/android_download_test.py http://127.0.0.1:18080
    export RF_COMPOSE_MODE=standard RF_STATE_DIR="$RUNNER_TEMP/road-fury-deploy"
    bash deploy.sh adopt
    bash deploy.sh "$GITHUB_SHA"
    python tools/smoke.py http://127.0.0.1:18080 --rooms
    bash rollback.sh
    python tools/smoke.py http://127.0.0.1:18080 --rooms
    find "$RF_STATE_DIR/backups" -name '*.sqlite3' -type f | grep .
    ;;
  *) echo 'Unknown SMART group' >&2; exit 2 ;;
esac
