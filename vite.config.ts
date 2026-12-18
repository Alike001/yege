import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Runs the Vercel functions in /api during `pnpm dev`, so local and live behave the same.
function localApi(): Plugin {
  return {
    name: 'local-api',
    configureServer(server) {
      server.middlewares.use('/api', async (req, res, next) => {
        const url = new URL(req.originalUrl || '/', 'http://localhost')
        const name = url.pathname.replace('/api/', '')
        if (!/^(pool|ai|topics|race)$/.test(name)) return next()
        const chunks: Buffer[] = []
        for await (const c of req) chunks.push(c as Buffer)
        const mod = await server.ssrLoadModule(`/api/${name}.ts`)
        const handler = mod[req.method || 'GET']
        if (!handler) {
          res.statusCode = 405
          return res.end()
        }
        const body = req.method === 'POST' ? Buffer.concat(chunks).toString() : undefined
        const r: Response = await handler(new Request(url, { method: req.method, body }))
        res.statusCode = r.status
        r.headers.forEach((v, k) => res.setHeader(k, v))
        res.end(Buffer.from(await r.arrayBuffer()))
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  // Keys live outside the repo (../.env) and are only ever read by the server side.
  const env = { ...loadEnv(mode, '..', ''), ...loadEnv(mode, '.', '') }
  for (const k of ['ALOC_API_KEY', 'GEMINI_API_KEY']) if (env[k]) process.env[k] ??= env[k]
  return {
    plugins: [
      react(),
      localApi(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: 'Yege: raise your JAMB score',
          short_name: 'Yege',
          description: 'See where you are losing JAMB marks and win them back, 15 minutes a day.',
          theme_color: '#fbb80f',
          background_color: '#fbb80f',
          display: 'standalone',
          start_url: '/',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,woff2,m4a}'],
          navigateFallbackDenylist: [/^\/api/],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/res\.cloudinary\.com\/aloc-ng\//,
              handler: 'CacheFirst',
              options: { cacheName: 'diagrams', expiration: { maxEntries: 200 }, cacheableResponse: { statuses: [0, 200] } },
            },
          ],
        },
      }),
    ],
  }
})
