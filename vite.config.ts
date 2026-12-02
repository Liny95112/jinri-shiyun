import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages 项目站点位于 /仓库名/，本地和其他根目录托管仍使用 /。
const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1]
const base = repoName && !repoName.endsWith('.github.io') ? `/${repoName}/` : '/'

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: '今日食运 · 吃喝决定器',
        short_name: '今日食运',
        description: '今天别纠结啦，我帮你选。',
        lang: 'zh-CN',
        theme_color: '#b86d53',
        background_color: '#fff3d9',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        icons: [
          { src: `${base}icon-192.png`, sizes: '192x192', type: 'image/png' },
          { src: `${base}icon-512.png`, sizes: '512x512', type: 'image/png' },
          { src: `${base}icon.svg`, sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico}', 'diet/**/*.mjs', 'diet/nutrition/*.json'],
        // Online visits should read the current Pages HTML before falling back offline.
        navigateFallback: null,
        directoryIndex: null,
        runtimeCaching: [{
          urlPattern: ({ request, url, sameOrigin }) => {
            const home = new URL('.', self.location.href).pathname
            return request.mode === 'navigate' && sameOrigin &&
              url.pathname === home
          },
          handler: 'NetworkOnly',
          options: {
            fetchOptions: { cache: 'reload' },
            precacheFallback: { fallbackURL: `${base}index.html` }
          }
        }, {
          urlPattern: ({ request, url, sameOrigin }) =>
            request.mode === 'navigate' && sameOrigin &&
            url.pathname === new URL('diet/', self.location.href).pathname,
          handler: 'NetworkOnly',
          options: {
            fetchOptions: { cache: 'reload' },
            precacheFallback: { fallbackURL: `${base}diet/index.html` }
          }
        }]
      }
    })
  ]
})


