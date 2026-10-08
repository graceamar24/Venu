import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Forward any request starting with /api to the Flask backend so the
    // browser never has to deal with CORS during development.
    proxy: {
      '/api': 'http://localhost:5001',
    },
  },
})
