#!/usr/bin/env node
// Runs the load scenario (about 8 min) and saves what happened to
// monitoring/results/run.json: the phases, what the client saw, the changes of
// the alarms and the notifications. The metrics stay in CloudWatch; report.mjs
// reads them.
import { execFile } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { setTimeout as sleep } from 'node:timers/promises'
import { aws, INSTANCE_PORTS, QUEUE_URL, RESULTS } from './lib.mjs'

const LOAD = new URL('../../balancing/scripts/load.mjs', import.meta.url)
  .pathname
const PRODUCT = 'demo'

// Every phase starts on a 10 s boundary, so it consists of whole CloudWatch
// periods. `load` = arguments of load.mjs; the load ends 2 s before the phase.
const NORMAL = ['--rps', '20', '--concurrency', '20']
const PHASES = [
  { id: 'normal', title: 'Normal', seconds: 60, load: NORMAL },
  {
    id: 'high',
    title: 'High load',
    seconds: 60,
    load: ['--rps', '200', '--concurrency', '60'],
  },
  {
    id: 'overload',
    title: 'Overload',
    seconds: 60,
    load: ['--concurrency', '400'],
  },
  { id: 'recovery1', title: 'Recovery', seconds: 60, load: NORMAL },
  {
    id: 'errors',
    title: 'Errors 30%',
    seconds: 60,
    load: NORMAL,
    chaos: { failRate: 0.3 },
  },
  { id: 'recovery2', title: 'Recovery', seconds: 60, load: NORMAL },
  {
    id: 'delays',
    title: 'Delay 600 ms',
    seconds: 60,
    load: NORMAL,
    chaos: { delayMs: 600 },
  },
  { id: 'recovery3', title: 'Recovery', seconds: 60, load: NORMAL },
]

const log = (text) =>
  console.log(`${new Date().toLocaleTimeString('uk-UA')}  ${text}`)
const nextBoundary = () => Math.ceil(Date.now() / 10000) * 10000

async function setChaos(settings) {
  await Promise.all(
    INSTANCE_PORTS.map(async (port) => {
      const res = await fetch(`http://localhost:${port}/admin/chaos`, {
        method: 'PUT',
        body: JSON.stringify(settings ?? {}),
      })
      if (!res.ok) throw new Error(`chaos on :${port}: HTTP ${res.status}`)
    }),
  )
}

function runLoad(args) {
  return new Promise((resolve, reject) => {
    execFile(
      process.execPath,
      [LOAD, '--path', `/reviews?productId=${PRODUCT}`, '--json', ...args],
      (err, stdout) => (err ? reject(err) : resolve(JSON.parse(stdout))),
    )
  })
}

async function receiveNotifications() {
  const messages = []
  for (;;) {
    const out = await aws(
      'sqs',
      'receive-message',
      '--queue-url',
      QUEUE_URL,
      '--max-number-of-messages',
      '10',
    )
    if (!out?.Messages?.length) return messages
    for (const m of out.Messages) {
      messages.push(JSON.parse(JSON.parse(m.Body).Message))
      await aws(
        'sqs',
        'delete-message',
        '--queue-url',
        QUEUE_URL,
        '--receipt-handle',
        m.ReceiptHandle,
      )
    }
  }
}

// Alarm states are polled, and only changes are stored.
const alarmChanges = []
let watching = true
async function watchAlarms() {
  const known = {}
  while (watching) {
    const { MetricAlarms } = await aws('cloudwatch', 'describe-alarms')
    for (const { AlarmName, StateValue } of MetricAlarms) {
      if (known[AlarmName] === StateValue) continue
      if (known[AlarmName])
        log(`    ${AlarmName}: ${known[AlarmName]} -> ${StateValue}`)
      alarmChanges.push({
        at: Date.now(),
        alarm: AlarmName,
        from: known[AlarmName] ?? null,
        to: StateValue,
      })
      known[AlarmName] = StateValue
    }
    await sleep(1000)
  }
}

await setChaos({})
await fetch('http://localhost:8088/reviews', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ productId: PRODUCT, author: 'Olena', rating: 5 }),
})
await receiveNotifications() // drop the old ones
// Let the windows of earlier requests pass, so they are not in the first phase.
await sleep(Math.max(0, nextBoundary() - Date.now()))
const watcher = watchAlarms()

const phases = []
try {
  for (const phase of PHASES) {
    const start = nextBoundary()
    const end = start + phase.seconds * 1000
    await setChaos(phase.chaos)
    await sleep(Math.max(0, start - Date.now()))
    log(
      `${phase.title}: load ${phase.load.join(' ')}${phase.chaos ? ` chaos ${JSON.stringify(phase.chaos)}` : ''}`,
    )
    const client = await runLoad([
      '--seconds',
      String(phase.seconds - 2),
      ...phase.load,
    ])
    log(
      `    client: ${client.sent} requests, ${client.failed} failed, ${client.rps} ok/s, p50 ${client.p50_ms} ms`,
    )
    phases.push({ ...phase, start, end, client })
    // The load stops before the end of the phase; this hits the boundary itself.
    await sleep(Math.max(0, end - 500 - Date.now()))
  }
  await sleep(12000) // the last windows are published and evaluated
} finally {
  watching = false
  await watcher
  await setChaos({})
}

const notifications = await receiveNotifications()
await mkdir(RESULTS, { recursive: true })
await writeFile(
  `${RESULTS}/run.json`,
  `${JSON.stringify({ phases, alarmChanges, notifications }, null, 2)}\n`,
)
log(
  `${notifications.length} notifications received from SQS; saved ${RESULTS}/run.json`,
)
