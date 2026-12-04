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
    python -m pip install playwright
    python -m playwright install --with-deps chromium
    python tests/audio_browser_test.py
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
  apk)
    SDKMANAGER="$(command -v sdkmanager || find "$ANDROID_HOME/cmdline-tools" -type f -name sdkmanager -print -quit)"
    "$SDKMANAGER" --sdk_root="$ANDROID_HOME" 'build-tools;35.0.0'
    python tools/verify_signed_apk.py "$ANDROID_HOME/build-tools/35.0.0/apksigner" "$ANDROID_HOME/build-tools/35.0.0/aapt"
    python -m pip install -r requirements.txt httpx
    python tests/android_download_test.py
    trap 'docker compose -f compose.yaml down' EXIT
    docker compose -f compose.yaml up -d --build --wait
    python tests/android_download_test.py http://127.0.0.1:18080
    ;;
  balance)
    npm install --ignore-scripts --no-audit --no-fund
    for test in tests/rival_balance_test.mjs tests/mount_balance_test.mjs tests/nitro_balance_test.mjs tests/shared_loot_test.mjs; do node "$test"; done
    ;;
  performance)
    npm install --ignore-scripts --no-audit --no-fund
    node tests/performance_n_test.mjs
    node tests/jump_performance_test.mjs
    python -m pip install playwright
    python -m playwright install --with-deps chromium
    trap 'docker compose -f compose.yaml down' EXIT
    docker compose -f compose.yaml up -d --build --wait
    mkdir -p "$RF_UI_EVIDENCE"
    python tools/performance_benchmark.py http://127.0.0.1:18080 --suite smoke --output "$RF_UI_EVIDENCE/performance.json"
    ;;
  https)
    python -m pip install websockets==16.0 playwright
    python -m playwright install --with-deps chromium
    trap 'docker compose -f compose.yaml down' EXIT
    docker compose -f compose.yaml up -d --build --wait
    timeout 150s python -u tests/ci_https_test.py
    ;;
  docker)
    bash -n deploy.sh rollback.sh
    python -m py_compile tools/deploy.py
    python tests/deploy_cleanup_test.py
    python -m pip install websockets==16.0
    trap 'docker compose -f compose.yaml down' EXIT
    docker compose -f compose.yaml up -d --build --wait
    python tools/smoke.py http://127.0.0.1:18080 --rooms
    python tests/android_download_test.py http://127.0.0.1:18080
    export RF_COMPOSE_MODE=standard RF_STATE_DIR="$RUNNER_TEMP/road-fury-deploy"
    bash deploy.sh adopt
    docker image tag road-fury:latest road-fury:git-000000000000-20261204T000000Z-00000000
    docker image tag road-fury:latest rf-unrelated-ci:keep
    bash deploy.sh "$GITHUB_SHA"
    python tools/smoke.py http://127.0.0.1:18080 --rooms
    bash rollback.sh
    test "$(docker image ls road-fury --format '{{.Repository}}:{{.Tag}}')" = road-fury:latest
    docker image inspect rf-unrelated-ci:keep >/dev/null
    python tools/smoke.py http://127.0.0.1:18080 --rooms
    find "$RF_STATE_DIR/backups" -name '*.sqlite3' -type f | grep .
    python tests/deploy_slim_test.py
    ;;
  *) echo 'Unknown SMART group' >&2; exit 2 ;;
esac
