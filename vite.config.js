import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const esp32Url = (env.VITE_ESP32_URL || '').replace(/\/$/, '')

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api': { target: 'http://127.0.0.1:3001', changeOrigin: true },
        ...(esp32Url ? { '/data': {
          target: esp32Url,
          changeOrigin: true
        } } : {})
      }
    },
    build: { chunkSizeWarningLimit: 2000 }
  }
})
