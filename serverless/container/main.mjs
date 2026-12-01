// Entry point of the container: starts the HTTP server on PORT.
import { hostname } from 'node:os'
import { handler } from '../lambda/reviews/index.mjs'
import { createApp } from './server.mjs'

const instanceId = process.env.INSTANCE_ID ?? hostname()
const port = Number(process.env.PORT ?? 3000)

const { server, shutdown } = createApp({ instanceId, handler })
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
    await shutdown()
    process.exit(0)
  })
}
