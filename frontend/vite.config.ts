import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { rewriteSetCookieForLocalhost } from '@empoweredvote/ev-ui/dev'

// https://vite.dev/config/
// Local dev reads the LIVE public API by default, so a fresh clone with no
// .env shows the real communities and stances. The app calls same-origin
// `/api` (src/lib/apiFetch.ts) and this proxy forwards it to production —
// the accounts engine, which serves this API under /fc (see FROZEN.md), so
// the path is rewritten /api -> /fc/api. Signed out, it reaches only what any
// visitor reaches. Running the engine locally? Set
// VITE_API_PROXY_TARGET=http://localhost:3000. Dev only.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/api': {
          target: env.VITE_API_PROXY_TARGET || 'https://accounts-api.empowered.vote',
          changeOrigin: true,
          secure: true,
          rewrite: (path) => path.replace(/^\/api/, '/fc/api'),
        },
        // The Compass's public API (src/lib/apiFetch.ts, COMPASS_PREFIX): same engine, /api.
        '/compass-api': {
          target: env.VITE_API_PROXY_TARGET || 'https://accounts-api.empowered.vote',
          changeOrigin: true,
          secure: true,
          rewrite: (path) => path.replace(/^\/compass-api/, '/api'),
        },
        // The accounts API's /api (sign-in, session, account): src/lib/session.ts.
        // `/api` is taken by this app's own API above, hence the prefix. Its
        // sign-in cookie is set for `.empowered.vote`, which a browser will not
        // store for localhost, so it is rewritten here (ev-ui, security audit
        // F6-04): the local sign-in page (/dev-sign-in) and the cookie session
        // check then work with no setup. Dev only.
        '/accounts-api': {
          target: env.VITE_API_PROXY_TARGET || 'https://accounts-api.empowered.vote',
          changeOrigin: true,
          secure: true,
          rewrite: (path) => path.replace(/^\/accounts-api/, '/api'),
          configure: (proxy) => {
            // A browser POST carries an Origin the live API does not know; drop it
            // so the API treats the call as same-origin (as ev-ui's liveApiProxy does).
            proxy.on('proxyReq', (proxyReq) => proxyReq.removeHeader('origin'))
            proxy.on('proxyRes', (proxyRes) => {
              const cookies = proxyRes.headers['set-cookie']
              if (cookies) proxyRes.headers['set-cookie'] = rewriteSetCookieForLocalhost(cookies)
            })
          },
        },
      },
    },
  }
})
