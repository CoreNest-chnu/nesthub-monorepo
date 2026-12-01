#!/usr/bin/env bash
# The experiments of lab 9. Run all of them or one:
#   ./balancing/scripts/experiment.sh [distribution|failure|hang|alldown|compare]
# Expects the system to be up:
#   docker compose -f balancing/compose.yaml up -d --build --wait
set -euo pipefail
cd "$(dirname "$0")/.."

LB=http://localhost:8088
ONE=http://localhost:8091 # app1 directly, without the load balancer
dc() { docker compose -f compose.yaml "$@" >/dev/null 2>&1; }
load() { node scripts/load.mjs "$@"; }
title() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
note() { printf '\033[1;33m--- %s\033[0m\n' "$*"; }
# Whatever happens, leave all three instances running.
restore() { dc unpause app1 app2 app3 || true; dc up -d --wait || true; }
trap restore EXIT

distribution() {
  title "Distribution: 300 requests through the balancer"
  load --url $LB --requests 300
}

# Constant traffic for 26 s; app2 is killed at 6 s and started at 14 s.
failure() {
  title "Failure and recovery of app2 (60 req/s through the balancer)"
  load --url $LB --seconds 26 --rps 60 --timeline &
  local pid=$!
  sleep 6; note "docker compose kill app2"; dc kill app2
  sleep 8; note "docker compose start app2"; dc start app2
  wait $pid

  title "The same without the balancer: clients use app1 directly, app1 is killed"
  load --url $ONE --seconds 14 --rps 60 --timeline &
  pid=$!
  sleep 4; note "docker compose kill app1"; dc kill app1
  sleep 4; note "docker compose start app1"; dc start app1
  wait $pid
}

# A frozen process still accepts connections but never answers.
hang() {
  title "Hung instance: app3 is paused for 10 s (60 req/s)"
  load --url $LB --seconds 22 --rps 60 --timeline &
  local pid=$!
  sleep 4; note "docker compose pause app3"; dc pause app3
  sleep 10; note "docker compose unpause app3"; dc unpause app3
  wait $pid
}

alldown() {
  title "All instances stopped"
  dc stop app1 app2 app3
  curl -s -o /dev/null -w 'GET /health through the balancer: HTTP %{http_code}\n' $LB/health
  dc up -d --wait
  curl -s -w '  HTTP %{http_code}\n' $LB/health
}

compare() {
  title "Throughput of CPU-bound GET /work, 30 parallel clients, 3 runs"
  printf '%-4s %-24s %10s %10s %10s %8s\n' run target 'ok/s' 'p50 ms' 'p95 ms' failed
  for run in 1 2 3; do
    for target in "$ONE|1 instance, no balancer" "$LB|3 instances + nginx"; do
      load --url "${target%%|*}" --path /work --seconds 8 --concurrency 30 --json |
        jq -r --arg run "$run" --arg name "${target##*|}" '[$run, $name, .rps, .p50_ms, .p95_ms, .failed] | @tsv' |
        awk -F'\t' '{printf "%-4s %-24s %10s %10s %10s %8s\n", $1, $2, $3, $4, $5, $6}'
    done
  done
}

if [[ $# -gt 0 ]]; then
  case "$1" in
    distribution | failure | hang | alldown | compare) "$1" ;;
    *) echo "usage: $0 [distribution|failure|hang|alldown|compare]" >&2; exit 2 ;;
  esac
else
  distribution; failure; hang; alldown; compare
fi
