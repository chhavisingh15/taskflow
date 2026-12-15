import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

const chart = resolveChart()

function resolveChart() {
  try {
    import.meta.resolve('recharts')
    return 'WeeklyChart'
  } catch {
    return 'OfflineChart'
  }
}

export default defineConfig({
  server: {proxy: {'/api': 'http://127.0.0.1:8000'}},
  preview: {proxy: {'/api': 'http://127.0.0.1:8000'}},
  plugins: [react(), tailwind()],
  resolve: { alias: { '@chart': fileURLToPath(new URL(`./src/components/${chart}.jsx`, import.meta.url)) } }
})
