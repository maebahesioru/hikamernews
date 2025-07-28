import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import tsconfigPaths from 'vite-tsconfig-paths'
import traeSoloBadge from 'vite-plugin-trae-solo-badge'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), tsconfigPaths(), traeSoloBadge()],
  define: {
    global: 'globalThis',
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      buffer: 'buffer',
    },
  },
  base: '/hikamernews/', // GitHub Pagesのリポジトリ名に合わせて変更
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          router: ['react-router-dom'],
          markdown: ['react-markdown', 'remark-gfm'],
          search: ['fuse.js'],
        },
      },
    },
  },
})