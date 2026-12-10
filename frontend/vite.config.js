import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // During development, send /api calls to the FastAPI backend on port 8000.
    // 127.0.0.1, not "localhost": on Windows "localhost" can try IPv6 first and add ~2 s per call.
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
  build: {
    // ECharts (charts only, already trimmed to the parts we use) is ~570 kB before compression.
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      output: {
        codeSplitting: {
          // Libraries that rarely change get their own file, so browsers keep them cached
          // when only our code changes.
          groups: [
            {
              name: 'vendor',
              test: /node_modules[\\/](react|react-dom|react-router|scheduler|@tanstack)[\\/]/,
            },
          ],
        },
      },
    },
  },
  // Unit tests (Vitest) live next to the code; e2e/ holds Playwright browser tests instead.
  test: { exclude: ['e2e/**', 'node_modules/**', 'dist/**'] },
})
