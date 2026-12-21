import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // DocChat gets its own port so it doesn't clash with other Vite apps (default 5173)
    port: 5180,
    strictPort: true,
    // Forward /api calls to the local backend, so one public link (tunnel) is enough to share the app
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5001',
        changeOrigin: true,
      },
    },
    // Allow tunnel hostnames (Cloudflare quick tunnels and ngrok)
    allowedHosts: ['.trycloudflare.com', '.ngrok-free.app', '.ngrok.io'],
  },
})
