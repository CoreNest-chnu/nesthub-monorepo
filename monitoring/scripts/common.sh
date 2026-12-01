# Shared settings. Sourced by setup.sh and destroy.sh, not run.
# Every AWS CLI call goes to LocalStack, never to a real AWS account.
export AWS_ENDPOINT_URL="${LOCALSTACK_ENDPOINT:-http://localhost:4566}"
export AWS_DEFAULT_REGION=eu-central-1
export AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test # any value works
export AWS_PAGER=""

NAMESPACE=NestHub/Reviews
DIMENSIONS=Name=Service,Value=reviews-api
TOPIC=nesthub-alarms
QUEUE=nesthub-alarms
ALARMS=(nesthub-high-error-rate nesthub-high-latency)

if ! curl -sf "$AWS_ENDPOINT_URL/_localstack/health" >/dev/null; then
  echo "LocalStack is not reachable at $AWS_ENDPOINT_URL" >&2
  exit 1
fi
