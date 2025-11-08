import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'path'

export default defineConfig({
  plugins: [
    tailwindcss(),
    react()
  ],
  build: {
    outDir: 'dist/ui',
    rollupOptions: {
      input: {
        quiz: resolve(__dirname, 'ui/quiz.html')
      },
      output: {
        entryFileNames: 'quiz.js',
        chunkFileNames: '[name].js',
        assetFileNames: '[name].[ext]'
      }
    },
    sourcemap: true,
    minify: 'esbuild',
    target: 'es2022'
  },
  server: {
    port: 3001,
    cors: true
  },
  esbuild: {
    jsx: 'automatic',
    jsxImportSource: 'react',
    target: 'es2022'
  }
})
