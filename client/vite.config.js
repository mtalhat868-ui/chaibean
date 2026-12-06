import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const keyPath = path.resolve(__dirname, '../certs/localhost-key.pem')
const certPath = path.resolve(__dirname, '../certs/localhost-cert.pem')
const hasLocalCerts = fs.existsSync(keyPath) && fs.existsSync(certPath)
const apiTarget = hasLocalCerts ? 'https://localhost:5000' : 'http://localhost:5000'

const siteUrl = (process.env.VITE_SITE_URL || 'https://chaibean-client.vercel.app').trim().replace(/\/+$/, '')

function seoPlugin() {
  return {
    name: 'chaibean-seo-meta',
    transformIndexHtml(html) {
      return html.replace(/content="\/og-image\.jpg"/g, `content="${siteUrl}/og-image.jpg"`)
    },
    generateBundle() {
      const routes = ['/', '/menu', '/booking', '/about', '/track', '/report']
      const today = new Date().toISOString().slice(0, 10)
      const sitemap = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...routes.map(
          (r) =>
            `  <url>\n    <loc>${siteUrl}${r}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${r === '/' ? '1.0' : '0.8'}</priority>\n  </url>`
        ),
        '</urlset>',
      ].join('\n')
      const robots = [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /admin/*',
        '',
        `Sitemap: ${siteUrl}/sitemap.xml`,
      ].join('\n')

      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap })
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), seoPlugin()],
  test: {
    environment: 'jsdom',
  },
  server: {
    ...(hasLocalCerts
      ? {
          https: {
            key: fs.readFileSync(keyPath),
            cert: fs.readFileSync(certPath),
          },
        }
      : {}),
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
        secure: false,
      },
      '/uploads': {
        target: apiTarget,
        changeOrigin: true,
        secure: false,
      },
    },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react-router-dom') || id.includes('react-dom') || id.includes('/react/')) {
              return 'vendor-react';
            }
            if (id.includes('motion')) {
              return 'vendor-motion';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
          }
        },
      },
    },
  },
})
