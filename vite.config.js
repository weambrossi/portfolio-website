import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Dev only: serve /api/chat and /api/voice through the same handler Vercel runs, so `npm run dev` works without
// the Vercel CLI. Keys come from .env.local (gitignored) and stay on the server.
function apiDevServer() {
  return {
    name: 'api-dev-server',
    configureServer(server) {
      Object.assign(process.env, loadEnv(server.config.mode, process.cwd(), ''))
      server.middlewares.use('/api/chat', async (req, res) => {
        const { default: handler } = await server.ssrLoadModule('/api/chat.js')
        await handler(req, res)
      })
      server.middlewares.use('/api/voice', async (req, res) => {
        const { default: handler } = await server.ssrLoadModule('/api/voice.js')
        await handler(req, res)
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), apiDevServer()],
})
