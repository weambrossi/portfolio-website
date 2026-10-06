import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Serves api/chat.js during `npm run dev` the way Vercel does in production,
// so the chat works locally without the Vercel CLI. Reads the key from
// .env.local (gitignored); production uses Vercel's environment variables.
function localApi() {
  return {
    name: 'local-api',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '')
      for (const name of ['OPENROUTER_API_KEY', 'CHAT_MODEL']) {
        if (env[name] && !process.env[name]) process.env[name] = env[name]
      }
      server.middlewares.use('/api/chat', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          return res.end()
        }
        const chunks = []
        for await (const chunk of req) chunks.push(chunk)
        const { POST } = await server.ssrLoadModule('/api/chat.js')
        const response = await POST(
          new Request('http://localhost/api/chat', { method: 'POST', body: Buffer.concat(chunks) }),
        )
        res.statusCode = response.status
        res.setHeader('Content-Type', 'application/json')
        res.end(await response.text())
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localApi()],
})
