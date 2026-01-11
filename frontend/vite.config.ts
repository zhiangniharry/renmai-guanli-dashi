import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  preview: {
    allowedHosts: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8515',
        changeOrigin: true,
        // Keep /api prefix as backend expects it
        rewrite: (path) => path,
      },
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8515',
        changeOrigin: true,
        rewrite: (path) => path,
      },
    },
  },
  build: {
    outDir: 'dist',
  },
})
