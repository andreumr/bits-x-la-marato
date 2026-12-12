import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// /api/* va al backend (uvicorn al port 8000). Mentre no estigui llest, el frontend llegeix /mock/*.json.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:8000', rewrite: (p) => p.replace(/^\/api/, '') },
    },
  },
})
