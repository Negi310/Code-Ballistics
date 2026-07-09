import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: 'http://100.80.180.68',
        changeOrigin: true,
      },
      '/health': {
        target: 'http://100.80.180.68',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://100.80.180.68',
        changeOrigin: true,
        ws: true,
      },
    },
  },
})
