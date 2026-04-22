import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '../', '')

  return {
    plugins: [react()],
    server: {
      host: '0.0.0.0',
      port: 3000,
      proxy: {
        '/game': env.BACKEND_REST_URL,
        '/ws': {
          target: env.BACKEND_WS_URL,
          ws: true,
        },
      },
    },
  }
})
