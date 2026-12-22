import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // variables from ../.env (root of the project), needed when running without Docker
  const env = loadEnv(mode, '..', '')

  // Where /api requests go.
  // In Docker: API_URL from docker-compose.yml (http://api:<PORT>).
  // Without Docker: backend on this computer, it listens on PORT from .env
  const API_URL = process.env.API_URL || `http://localhost:${env.PORT || 8000}`

  return {
    plugins: [react()],
    server: {
      port: 5173,
      host: true,
      watch: {
        usePolling: true
      },
      proxy: {
        '/api': {
          target: API_URL,
          changeOrigin: true
        }
      }
    }
  }
})
