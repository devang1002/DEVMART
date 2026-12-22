import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'copy-dist-to-build',
      closeBundle() {
        try {
          const distDir = path.resolve(__dirname, 'dist')
          const buildDir = path.resolve(__dirname, 'build')
          if (fs.existsSync(distDir)) {
            fs.cpSync(distDir, buildDir, { recursive: true })
          }
        } catch (err) {
          console.warn('[vite] Failed to mirror dist to build directory:', err)
        }
      }
    }
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5005',
        changeOrigin: true,
        secure: false,
      },
      '/uploads': {
        target: 'http://localhost:5005',
        changeOrigin: true,
        secure: false,
      }
    }
  }
})
