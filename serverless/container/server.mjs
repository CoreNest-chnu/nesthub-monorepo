// HTTP server around the Lambda handler of lab 8. It does what API Gateway did:
// turns an HTTP request into a proxy event and the handler's result back into
// an HTTP response, so the business code is the same file in both versions.
//
//   /reviews, /reviews/{id}   the reviews API (lambda/reviews/index.mjs)
//   GET /health               health check
//   GET /whoami               which instance answered
//   GET /work                 CPU-bound request (~10-20 ms), for load tests
//
// Every response carries X-Instance-Id.
import { pbkdf2 } from 'node:crypto'
import { createServer } from 'node:http'
import { promisify } from 'node:util'

const pbkdf2Async = promisify(pbkdf2)
const MAX_BODY = 64 * 1024

// Path -> API Gateway resource, as declared in scripts/deploy.sh.
export function matchRoute(pathname) {
  if (pathname === '/reviews')
    return { resource: '/reviews', pathParameters: null }
  const match = /^\/reviews\/([^/]+)$/.exec(pathname)
  return match
    ? {
        resource: '/reviews/{id}',
        pathParameters: { id: decodeURIComponent(match[1]) },
      }
    : null
}

async function readBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY)
      throw Object.assign(new Error('Body is too large'), { status: 413 })
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

export function createApp({ instanceId, handler }) {
  let draining = false

  const send = (res, status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(
      body === undefined
        ? ''
        : typeof body === 'string'
          ? body
          : JSON.stringify(body),
    )
  }

  async function route(req, res) {
    const url = new URL(req.url, 'http://localhost')

    if (req.method === 'GET' && url.pathname === '/health') {
      // No DynamoDB check: the table is shared, so a DB outage would mark every
      // instance as dead at once. 503 only while this instance shuts down.
      return draining
        ? send(res, 503, { status: 'draining', instance: instanceId })
        : send(res, 200, {
            status: 'ok',
            instance: instanceId,
            uptime_s: Math.round(process.uptime()),
          })
    }
    if (req.method === 'GET' && url.pathname === '/whoami') {
      return send(res, 200, { instance: instanceId })
    }
    if (req.method === 'GET' && url.pathname === '/work') {
      await pbkdf2Async('nesthub', 'salt', 20000, 32, 'sha256')
      return send(res, 200, { instance: instanceId, done: true })
    }

    const matched = matchRoute(url.pathname)
    if (!matched)
      return send(res, 404, {
        error: `${req.method} ${url.pathname} not found`,
      })

    const result = await handler({
      httpMethod: req.method,
      ...matched,
      queryStringParameters: Object.fromEntries(url.searchParams),
      body: await readBody(req),
    })
    res.writeHead(result.statusCode, result.headers)
    res.end(result.body)
  }

  const server = createServer((req, res) => {
    res.setHeader('X-Instance-Id', instanceId)
    route(req, res).catch((err) => {
      const status = err.status ?? (err instanceof URIError ? 400 : 500)
      if (status === 500)
        console.error(JSON.stringify({ level: 'error', msg: String(err) }))
      if (!res.headersSent)
        send(res, status, {
          error: status === 500 ? 'Internal server error' : err.message,
        })
    })
  })

  // Graceful shutdown: stop accepting connections, let running requests finish.
  const shutdown = () =>
    new Promise((resolve) => {
      draining = true
      server.close(resolve)
      server.closeIdleConnections()
    })

  return { server, shutdown }
}
