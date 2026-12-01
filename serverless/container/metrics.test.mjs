import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createMetrics } from './metrics.mjs'

function setup({ send } = {}) {
  const sent = []
  const clock = { now: 1_000_000 }
  const metrics = createMetrics({
    namespace: 'Test',
    service: 'svc',
    instanceId: 'i1',
    now: () => clock.now,
    send: send ?? (async (input) => sent.push(input)),
  })
  const find = (name, dim) =>
    sent
      .flatMap((s) => s.MetricData)
      .filter(
        (d) =>
          d.MetricName === name &&
          d.Dimensions.length === 1 &&
          d.Dimensions[0].Name === dim,
      )
  return { metrics, sent, clock, find }
}

describe('metrics', () => {
  it('publishes requests, errors and latency for the service and the instance', async () => {
    const { metrics, clock, find, sent } = setup()
    metrics.record({ status: 200, durationMs: 12.3 })
    metrics.record({ status: 200, durationMs: 12.4 })
    metrics.record({ status: 404, durationMs: 1.23 })
    metrics.record({ status: 500, durationMs: 640 })
    clock.now += 5000
    await metrics.flush()

    assert.equal(sent.length, 1)
    for (const dim of ['Service', 'Instance']) {
      assert.deepEqual(find('Requests', dim)[0].Counts, [4])
      // 404 is not an error of the service.
      const errors = find('Errors', dim)[0]
      assert.deepEqual(
        [errors.Values, errors.Counts],
        [
          [0, 1],
          [3, 1],
        ],
      )
      const latency = find('Latency', dim)[0]
      assert.deepEqual(
        [latency.Values, latency.Counts],
        [
          [12, 1.2, 640],
          [2, 1, 1],
        ],
      )
      assert.equal(latency.Timestamp.getTime() % 5000, 0)
    }
  })

  it('keeps the current window until it ends, and flushes it on shutdown', async () => {
    const { metrics, sent } = setup()
    metrics.record({ status: 200, durationMs: 1 })
    await metrics.flush()
    assert.equal(sent.length, 0)
    await metrics.flush({ all: true })
    assert.equal(sent.length, 1)
    await metrics.flush({ all: true })
    assert.equal(sent.length, 1)
  })

  it('retries a window when PutMetricData fails', async () => {
    let fail = true
    const sent = []
    const { metrics, clock } = setup({
      send: async (input) => {
        if (fail) throw new Error('down')
        sent.push(input)
      },
    })
    metrics.record({ status: 200, durationMs: 1 })
    clock.now += 5000
    await metrics.flush()
    fail = false
    await metrics.flush()
    assert.equal(sent.length, 1)
  })

  it('splits more than 150 distinct latencies into several datums', async () => {
    const { metrics, clock, find } = setup()
    for (let i = 0; i < 400; i++)
      metrics.record({ status: 200, durationMs: 100 + i * 10 })
    clock.now += 5000
    await metrics.flush()
    const latency = find('Latency', 'Service')
    assert.deepEqual(
      latency.map((d) => d.Values.length),
      [150, 150, 100],
    )
  })
})
