import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const BUILD_VERSION = new Date().toISOString()

function versionJsonPlugin() {
  return {
    name: 'version-json-plugin',
    buildStart() {
      const publicDir = path.resolve(process.cwd(), 'public')
      fs.mkdirSync(publicDir, { recursive: true })
      fs.writeFileSync(
        path.join(publicDir, 'version.json'),
        JSON.stringify({ version: BUILD_VERSION }, null, 2)
      )
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), versionJsonPlugin()],
  define: {
    __APP_VERSION__: JSON.stringify(BUILD_VERSION),
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
})
