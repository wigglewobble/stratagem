import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    proxy: { '^/(games|strategies|simulate|tournament|docs|openapi.json)$': 'http://127.0.0.1:8000' },
  },
})
