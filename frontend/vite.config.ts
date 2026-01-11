import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  preview: { allowedHosts: true },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8510',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
  },
})
