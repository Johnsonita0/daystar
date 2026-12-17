import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const pwaFiles = {
  '/manifest.webmanifest': {
    fileName: 'manifest.webmanifest',
    contentType: 'application/manifest+json; charset=utf-8',
  },
  '/manifest-admin.webmanifest': {
    fileName: 'manifest-admin.webmanifest',
    contentType: 'application/manifest+json; charset=utf-8',
  },
  '/manifest-worker.webmanifest': {
    fileName: 'manifest-worker.webmanifest',
    contentType: 'application/manifest+json; charset=utf-8',
  },
  '/manifest-member.webmanifest': {
    fileName: 'manifest-member.webmanifest',
    contentType: 'application/manifest+json; charset=utf-8',
  },
  '/manifest-carol.webmanifest': {
    fileName: 'manifest-carol.webmanifest',
    contentType: 'application/manifest+json; charset=utf-8',
  },
  '/manifest-christmas-member.webmanifest': {
    fileName: 'manifest-christmas-member.webmanifest',
    contentType: 'application/manifest+json; charset=utf-8',
  },
  '/manifest-christmas-worker.webmanifest': {
    fileName: 'manifest-christmas-worker.webmanifest',
    contentType: 'application/manifest+json; charset=utf-8',
  },
  '/manifest-christmas-admin.webmanifest': {
    fileName: 'manifest-christmas-admin.webmanifest',
    contentType: 'application/manifest+json; charset=utf-8',
  },
  '/manifest-christmas-carol.webmanifest': {
    fileName: 'manifest-christmas-carol.webmanifest',
    contentType: 'application/manifest+json; charset=utf-8',
  },
  '/service-worker.js': {
    fileName: 'service-worker.js',
    contentType: 'application/javascript; charset=utf-8',
  },
}

function pwaSourcePlugin() {
  return {
    name: 'daystar-pwa-source',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const asset = pwaFiles[new URL(request.url, 'http://localhost').pathname]
        if (!asset) return next()

        try {
          const source = await readFile(resolve(process.cwd(), 'src', 'pwa', asset.fileName))
          response.setHeader('content-type', asset.contentType)
          response.setHeader('cache-control', 'no-cache')
          response.end(source)
        } catch (error) {
          next(error)
        }
      })
    },
    async generateBundle() {
      for (const asset of Object.values(pwaFiles)) {
        this.emitFile({
          type: 'asset',
          fileName: asset.fileName,
          source: await readFile(resolve(process.cwd(), 'src', 'pwa', asset.fileName)),
        })
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), pwaSourcePlugin()],
  server: {
    port: 5174,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
    },
  },
})
