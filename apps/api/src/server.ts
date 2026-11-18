import { createApp } from './app.js'

const port = Number(process.env.PORT ?? 3001)
const server = createApp().listen(port, () => {
  console.log(`API disponible en http://localhost:${port}`)
})

const shutdown = (): void => {
  server.close(() => {
    process.exit(0)
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
