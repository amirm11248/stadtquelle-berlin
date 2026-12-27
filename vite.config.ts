import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  base: './',
  server: { fs: { deny: ['**/.runs/**', '**/.cache/**', '**/Final Plan/**', '**/.venv/**', '**/.env*', '**/.git/**'] } },
})
