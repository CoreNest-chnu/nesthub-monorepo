// Unit tests of the HTTP wrapper with a stubbed handler (no AWS needed).
import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { createApp, matchRoute } from './server.mjs'

describe('container server', () => {
  const events = []
  const app = createApp({
    instanceId: 'test-1',
    handler: async (event) => {
      events.push(event)
      if (event.body === 'boom') throw new Error('boom')
      return {
        statusCode: 201,
        headers: { 'Content-Type': 'application/json' },
        body: '{"ok":true}',
      }
    },
  })
  let base
  before(async () => {
    await new Promise((resolve) => app.server.listen(0, resolve))
    base = `http://127.0.0.1:${app.server.address().port}`
  })
  after(() => app.shutdown())

  it('reports its instance id in /health, /whoami and the header', async () => {
    const health = await fetch(`${base}/health`)
    assert.equal(health.status, 200)
    assert.equal(health.headers.get('x-instance-id'), 'test-1')
    assert.equal((await health.json()).instance, 'test-1')
    assert.deepEqual(await (await fetch(`${base}/whoami`)).json(), {
      instance: 'test-1',
    })
  })

  it('passes requests to the Lambda handler as proxy events', async () => {
    const res = await fetch(`${base}/reviews?productId=p-1`, {
      method: 'POST',
      body: '{"a":1}',
    })
    assert.equal(res.status, 201)
    assert.deepEqual(await res.json(), { ok: true })
    const event = events.at(-1)
    assert.equal(event.resource, '/reviews')
    assert.equal(event.httpMethod, 'POST')
    assert.equal(event.body, '{"a":1}')
    assert.equal(event.queryStringParameters.productId, 'p-1')
  })

  it('answers 404, 400, 413 and 500 with the instance id', async () => {
    assert.equal((await fetch(`${base}/nope`)).status, 404)
    assert.equal((await fetch(`${base}/reviews/%E0%A4%A`)).status, 400)
    const big = await fetch(`${base}/reviews`, {
      method: 'POST',
      body: 'x'.repeat(70000),
    })
    assert.equal(big.status, 413)
    const failed = await fetch(`${base}/reviews`, {
      method: 'POST',
      body: 'boom',
    })
    assert.equal(failed.status, 500)
    assert.equal(failed.headers.get('x-instance-id'), 'test-1')
  })
})

describe('fault injection and metrics', () => {
  const recorded = []
  const app = createApp({
    instanceId: 'test-2',
    handler: async () => ({ statusCode: 200, headers: {}, body: '' }),
    metrics: { record: (m) => recorded.push(m) },
    chaosEnabled: true,
    random: () => 0.4,
  })
  let base
  before(async () => {
    await new Promise((resolve) => app.server.listen(0, resolve))
    base = `http://127.0.0.1:${app.server.address().port}`
  })
  after(() => app.shutdown())
  const chaos = (body) =>
    fetch(`${base}/admin/chaos`, { method: 'PUT', body: JSON.stringify(body) })

  it('injects errors and delays, but never into /health', async () => {
    assert.equal((await chaos({ failRate: 0.5, delayMs: 30 })).status, 200)
    const started = performance.now()
    assert.equal((await fetch(`${base}/whoami`)).status, 500)
    assert.ok(performance.now() - started >= 25)
    assert.equal((await fetch(`${base}/health`)).status, 200)
    await chaos({ failRate: 0.3 })
    assert.equal((await fetch(`${base}/whoami`)).status, 200)
  })

  it('measures only business requests', () => {
    assert.deepEqual(
      recorded.map((m) => m.status),
      [500, 200],
    )
    assert.ok(recorded[0].durationMs >= 25)
  })

  it('rejects invalid settings and is off by default', async () => {
    assert.equal((await chaos({ failRate: 2 })).status, 400)
    assert.equal((await chaos({ delayMs: -1 })).status, 400)
    const plain = createApp({
      instanceId: 'x',
      handler: async () => ({ statusCode: 200, headers: {}, body: '' }),
    })
    await new Promise((resolve) => plain.server.listen(0, resolve))
    const res = await fetch(
      `http://127.0.0.1:${plain.server.address().port}/admin/chaos`,
    )
    assert.equal(res.status, 404)
    await plain.shutdown()
  })
})

describe('matchRoute', () => {
  it('maps paths to API Gateway resources', () => {
    assert.equal(matchRoute('/reviews').resource, '/reviews')
    assert.deepEqual(matchRoute('/reviews/42'), {
      resource: '/reviews/{id}',
      pathParameters: { id: '42' },
    })
    assert.equal(matchRoute('/reviews/42/x'), null)
  })
})
