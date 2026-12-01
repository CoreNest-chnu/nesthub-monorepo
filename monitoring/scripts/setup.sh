#!/usr/bin/env bash
# Creates the CloudWatch alarms and the channel for their notifications:
#   alarm -> SNS topic -> SQS queue (in real AWS also e-mail, Slack, ...).
# Safe to run again.
set -euo pipefail
source "$(dirname "$0")/common.sh"

TOPIC_ARN="$(aws sns create-topic --name "$TOPIC" --query TopicArn --output text)"
QUEUE_URL="$(aws sqs create-queue --queue-name "$QUEUE" --query QueueUrl --output text)"
QUEUE_ARN="$(aws sqs get-queue-attributes --queue-url "$QUEUE_URL" \
  --attribute-names QueueArn --query Attributes.QueueArn --output text)"
aws sns subscribe --topic-arn "$TOPIC_ARN" --protocol sqs --notification-endpoint "$QUEUE_ARN" >/dev/null
echo "notifications: $TOPIC_ARN -> $QUEUE_ARN"

# alarm <name> <metric> <threshold> <description>
# ALARM when the average is above the threshold in 2 periods of 10 s in a row.
# No traffic is not a problem, so missing data does not breach.
alarm() {
  aws cloudwatch put-metric-alarm --alarm-name "$1" --alarm-description "$4" \
    --namespace "$NAMESPACE" --metric-name "$2" --dimensions "$DIMENSIONS" \
    --statistic Average --period 10 --evaluation-periods 2 --datapoints-to-alarm 2 \
    --threshold "$3" --comparison-operator GreaterThanThreshold \
    --treat-missing-data notBreaching \
    --alarm-actions "$TOPIC_ARN" --ok-actions "$TOPIC_ARN"
  echo "alarm: $1 (average $2 > $3)"
}

# Errors is 1 for a 5xx and 0 otherwise, so its average is the error rate. It
# replaces metric math (100 * errors / requests): LocalStack accepts an alarm on
# an expression, but never evaluates it.
alarm nesthub-high-error-rate Errors 0.05 "More than 5% of the requests fail with 5xx"
alarm nesthub-high-latency Latency 300 "The average response takes more than 300 ms"
