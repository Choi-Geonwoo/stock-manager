import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

// https://vite.dev/config/
export default defineConfig(({ mode, command }) => {
  const { API_PROXY_TARGET } = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), 'API_PROXY_')
  return {
    define: command === 'serve' && API_PROXY_TARGET
      ? { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('/api') }
      : {},
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/api': {
          target: API_PROXY_TARGET || 'http://127.0.0.1:8000',
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  }
})
