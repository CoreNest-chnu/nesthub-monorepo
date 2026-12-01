// Collects request metrics in memory and publishes them to CloudWatch with
// PutMetricData every few seconds (one call per request would be slow and, in
// real AWS, expensive). Metrics:
//
//   Requests  Count          1 per request; Sum = number of requests
//   Errors    Count          1 for a 5xx response, else 0; Sum = number of
//                            errors, Average = share of errors (0..1)
//   Latency   Milliseconds   duration of the request
//
// Each is published twice: with {Service} for the whole service and with
// {Instance} for this instance. CloudWatch does not add up custom metrics over
// dimensions, so the total has to be a metric of its own. The two sets do not
// overlap on purpose: LocalStack answers a query for {Service} also with the
// data of {Service, Instance} (AWS matches exactly) and would count it twice.

const WINDOW_MS = 5000
// PutMetricData limit: distinct values in one datum.
const MAX_VALUES = 150
// Windows kept while CloudWatch is unreachable (10 min); older ones are dropped.
const MAX_WINDOWS = 120

// Coarser steps for longer requests keep the number of distinct values small.
const roundLatency = (ms) =>
  ms < 10
    ? Math.round(ms * 10) / 10
    : ms < 100
      ? Math.round(ms)
      : Math.round(ms / 10) * 10

export function createMetrics({
  namespace,
  service,
  instanceId,
  send,
  now = Date.now,
}) {
  // Window start -> counters. A request belongs to the window in which it
  // finished, whenever the window is published.
  const windows = new Map()

  function record({ status, durationMs }) {
    const start = Math.floor(now() / WINDOW_MS) * WINDOW_MS
    let w = windows.get(start)
    if (!w) {
      w = { requests: 0, errors: 0, latency: new Map() }
      windows.set(start, w)
    }
    w.requests++
    if (status >= 500) w.errors++
    const value = roundLatency(durationMs)
    w.latency.set(value, (w.latency.get(value) ?? 0) + 1)
  }

  function toMetricData(start, w) {
    const data = []
    const distribution = [...w.latency]
    const errors = [
      [0, w.requests - w.errors],
      [1, w.errors],
    ].filter(([, count]) => count > 0)
    const add = (MetricName, Unit, pairs, Dimensions) =>
      data.push({
        MetricName,
        Unit,
        Dimensions,
        Timestamp: new Date(start),
        // High resolution: the metric can be read and alarmed on in 10 s periods.
        StorageResolution: 1,
        Values: pairs.map(([value]) => value),
        Counts: pairs.map(([, count]) => count),
      })

    for (const dims of [
      [{ Name: 'Service', Value: service }],
      [{ Name: 'Instance', Value: instanceId }],
    ]) {
      add('Requests', 'Count', [[1, w.requests]], dims)
      add('Errors', 'Count', errors, dims)
      for (let i = 0; i < distribution.length; i += MAX_VALUES) {
        add(
          'Latency',
          'Milliseconds',
          distribution.slice(i, i + MAX_VALUES),
          dims,
        )
      }
    }
    return data
  }

  // Publishes the finished windows, or all of them on shutdown.
  async function flush({ all = false } = {}) {
    const current = Math.floor(now() / WINDOW_MS) * WINDOW_MS
    const ready = [...windows].filter(([start]) => all || start < current)
    for (const [start, w] of ready) {
      windows.delete(start)
      try {
        await send({ Namespace: namespace, MetricData: toMetricData(start, w) })
      } catch (err) {
        // Keep it for the next flush: metrics must not break the application.
        windows.set(start, w)
        console.error(
          JSON.stringify({
            level: 'warn',
            msg: 'PutMetricData failed',
            error: String(err),
          }),
        )
        break
      }
    }
    while (windows.size > MAX_WINDOWS)
      windows.delete(Math.min(...windows.keys()))
  }

  return { record, flush }
}
