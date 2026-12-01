#!/usr/bin/env bash
# Removes what setup.sh created. Metrics stay until LocalStack stops.
set -euo pipefail
source "$(dirname "$0")/common.sh"
aws cloudwatch delete-alarms --alarm-names "${ALARMS[@]}"
aws sns delete-topic --topic-arn "arn:aws:sns:$AWS_DEFAULT_REGION:000000000000:$TOPIC"
QUEUE_URL="$(aws sqs get-queue-url --queue-name "$QUEUE" --query QueueUrl --output text 2>/dev/null || true)"
[[ -z "$QUEUE_URL" ]] || aws sqs delete-queue --queue-url "$QUEUE_URL"
echo "deleted: alarms, topic, queue"
