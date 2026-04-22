import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    proxy: {
      '/game': 'http://192.168.0.103:3001',
      '/ws': {
        target: 'ws://192.168.0.103:3002',
        ws: true,
      },
    },
  },
})
