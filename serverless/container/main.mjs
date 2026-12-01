// Entry point of the container: starts the HTTP server on PORT.
import { hostname } from 'node:os'
import {
  CloudWatchClient,
  PutMetricDataCommand,
} from '@aws-sdk/client-cloudwatch'
import { handler } from '../lambda/reviews/index.mjs'
import { createMetrics } from './metrics.mjs'
import { createApp } from './server.mjs'

const instanceId = process.env.INSTANCE_ID ?? hostname()
const port = Number(process.env.PORT ?? 3000)

// Metrics are published only when METRICS_NAMESPACE is set (lab 10).
const namespace = process.env.METRICS_NAMESPACE
const cloudwatch = namespace && new CloudWatchClient({})
const metrics =
  namespace &&
  createMetrics({
    namespace,
    service: process.env.SERVICE_NAME ?? 'reviews-api',
    instanceId,
    send: (input) => cloudwatch.send(new PutMetricDataCommand(input)),
  })
// Flushes do not overlap: the next one is scheduled after the previous ended.
let flushTimer
const scheduleFlush = () => {
  flushTimer = setTimeout(async () => {
    await metrics.flush()
    scheduleFlush()
  }, 2000)
}
if (metrics) scheduleFlush()

const { server, shutdown } = createApp({
  instanceId,
  handler,
  metrics,
  chaosEnabled: process.env.CHAOS_ENABLED === '1',
})
server.listen(port, () => {
  console.log(
    JSON.stringify({
      level: 'info',
      msg: 'listening',
      instance: instanceId,
      port,
    }),
  )
})

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, async () => {
    console.log(
      JSON.stringify({
        level: 'info',
        msg: 'shutting down',
        instance: instanceId,
        signal,
      }),
    )
    clearTimeout(flushTimer)
    await shutdown()
    await metrics?.flush({ all: true })
    process.exit(0)
  })
}
