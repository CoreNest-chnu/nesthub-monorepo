// Settings and the AWS CLI wrapper shared by scenario.mjs and report.mjs.
import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ENDPOINT = process.env.LOCALSTACK_ENDPOINT ?? 'http://localhost:4566'
export const NAMESPACE = 'NestHub/Reviews'
export const SERVICE = 'reviews-api'
export const INSTANCES = ['app1', 'app2', 'app3']
export const INSTANCE_PORTS = [8091, 8092, 8093]
export const QUEUE_URL = `${ENDPOINT}/000000000000/nesthub-alarms`
export const RESULTS = fileURLToPath(new URL('../results', import.meta.url))

// Runs `aws ... --output json` against LocalStack and returns the parsed output.
export function aws(...args) {
  const env = {
    ...process.env,
    AWS_ENDPOINT_URL: ENDPOINT,
    AWS_DEFAULT_REGION: 'eu-central-1',
    AWS_ACCESS_KEY_ID: 'test',
    AWS_SECRET_ACCESS_KEY: 'test',
    AWS_PAGER: '',
  }
  return new Promise((resolve, reject) => {
    execFile(
      'aws',
      [...args, '--output', 'json'],
      { env, maxBuffer: 32 << 20 },
      (err, stdout, stderr) =>
        err
          ? reject(new Error(stderr || String(err)))
          : resolve(stdout ? JSON.parse(stdout) : null),
    )
  })
}
