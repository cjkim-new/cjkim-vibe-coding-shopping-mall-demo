import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// vite.config.js 가 있는 폴더 = 프로젝트 루트 (.env 는 여기서만 읽힘)
const clientRoot = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  root: clientRoot,
  envDir: clientRoot,
  plugins: [react()],
  // 개발 시 /api → Express 서버로 프록시 (CORS 없이 호출)
  server: {
    // 5173 이 이미 쓰이면 Vite 가 5174 로 뜹니다. 주소창은 터미널에 나온 포트와 맞추세요.
    port: 5173,
    strictPort: false,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
})
