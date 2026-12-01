#!/usr/bin/env node
// Sends HTTP requests and shows how they were distributed between instances
// (X-Instance-Id header), the statuses and the latency. No dependencies.
//
//   node balancing/scripts/load.mjs [--url URL] [--path /whoami]
//        [--requests 300 | --seconds 10] [--concurrency 10] [--rps 50]
import { parseArgs } from 'node:util'

const { values: o } = parseArgs({
  options: {
    url: { type: 'string', default: 'http://localhost:8088' },
    path: { type: 'string', default: '/whoami' },
    requests: { type: 'string', default: '300' },
    seconds: { type: 'string' },
    concurrency: { type: 'string', default: '10' },
    // Total request rate; without it every worker sends as fast as it can.
    rps: { type: 'string' },
    timeout: { type: 'string', default: '10000' },
    // Print one line per second, to see instances leave and return.
    timeline: { type: 'boolean', default: false },
    json: { type: 'boolean', default: false },
  },
})

const target = o.url + o.path
const concurrency = Number(o.concurrency)
const limit = o.seconds ? Number.POSITIVE_INFINITY : Number(o.requests)
const pause = o.rps ? (1000 * concurrency) / Number(o.rps) : 0
const started = performance.now()
const deadline = o.seconds
  ? started + Number(o.seconds) * 1000
  : Number.POSITIVE_INFINITY

const byInstance = {}
const byStatus = {}
const latencies = []
const perSecond = []
let sent = 0
const add = (map, key) => {
  map[key] = (map[key] ?? 0) + 1
}

async function request() {
  const t0 = performance.now()
  let instance = '-'
  let status
  try {
    const res = await fetch(target, {
      signal: AbortSignal.timeout(Number(o.timeout)),
    })
    await res.arrayBuffer()
    status = String(res.status)
    instance = res.headers.get('x-instance-id') ?? '(nginx)'
  } catch (err) {
    status =
      err.name === 'TimeoutError' ? 'timeout' : (err.cause?.code ?? err.name)
  }
  const t1 = performance.now()
  add(byStatus, status)
  if (status.startsWith('2')) {
    latencies.push(t1 - t0)
    add(byInstance, instance)
  }
  const second = Math.floor((t1 - started) / 1000)
  perSecond[second] ??= { ok: {}, failed: 0 }
  if (status.startsWith('2')) add(perSecond[second].ok, instance)
  else perSecond[second].failed++
}

async function worker() {
  while (sent < limit && performance.now() < deadline) {
    sent++
    const t0 = performance.now()
    await request()
    const rest = pause - (performance.now() - t0)
    if (rest > 0) await new Promise((r) => setTimeout(r, rest))
  }
}

const sorted = (map) =>
  Object.entries(map).sort(([a], [b]) => a.localeCompare(b))
const line = (map) =>
  sorted(map)
    .map(([k, v]) => `${k}=${String(v).padEnd(4)}`)
    .join(' ')
let printed = 0
const timer =
  o.timeline &&
  setInterval(() => {
    const now = Math.floor((performance.now() - started) / 1000)
    for (; printed < now; printed++) {
      const s = perSecond[printed] ?? { ok: {}, failed: 0 }
      console.log(
        `${String(printed + 1).padStart(3)}s  ${line(s.ok)} failed=${s.failed}`,
      )
    }
  }, 250)

await Promise.all(Array.from({ length: concurrency }, worker))
clearInterval(timer)

const total = (performance.now() - started) / 1000
const ok = latencies.length
latencies.sort((a, b) => a - b)
const pct = (p) =>
  ok ? latencies[Math.min(ok - 1, Math.floor(ok * p))].toFixed(1) : '-'
const result = {
  target,
  sent,
  ok,
  failed: sent - ok,
  seconds: Number(total.toFixed(2)),
  rps: Number((ok / total).toFixed(1)),
  p50_ms: pct(0.5),
  p95_ms: pct(0.95),
  instances: byInstance,
  statuses: byStatus,
}

if (o.json) console.log(JSON.stringify(result))
else {
  console.log(`\n${target}  concurrency=${concurrency}`)
  console.log(
    `sent ${sent}, ok ${ok}, failed ${sent - ok}, ${result.seconds} s, ${result.rps} ok/s`,
  )
  console.log(`latency p50 ${result.p50_ms} ms, p95 ${result.p95_ms} ms`)
  console.log(`statuses: ${line(byStatus)}`)
  for (const [name, n] of sorted(byInstance)) {
    const share = (100 * n) / ok
    console.log(
      `  ${name.padEnd(8)} ${String(n).padStart(6)}  ${share.toFixed(1).padStart(5)}%  ${'#'.repeat(Math.round(share / 2))}`,
    )
  }
}
