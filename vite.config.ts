import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import tsconfigPaths from 'vite-tsconfig-paths'
import traeSoloBadge from 'vite-plugin-trae-solo-badge'
import { visualizer } from 'rollup-plugin-visualizer'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tsconfigPaths(),
    traeSoloBadge(),
    // バンドル分析ツール（開発時のみ）
    process.env.ANALYZE && visualizer({
      filename: 'dist/stats.html',
      open: true,
      gzipSize: true,
      brotliSize: true
    })
  ].filter(Boolean),
  define: {
    global: 'globalThis',
    // 本番環境で開発用コードを削除
    __DEV__: process.env.NODE_ENV === 'development'
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      buffer: 'buffer',
    },
  },
  // 開発サーバー最適化
  server: {
    // HTTP/2を有効化（本番環境での効果を開発で確認）
    https: false,
    // プリロード設定
    preTransformRequests: true,
    // ファイル監視最適化
    watch: {
      ignored: ['**/node_modules/**', '**/dist/**']
    }
  },
  // base: '/hikamernews/', // GitHub Pagesのリポジトリ名に合わせて変更
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    // 本番ビルド最適化
    minify: 'esbuild',
    // チャンクサイズ警告の閾値を調整
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        // より細かいチャンク分割
        manualChunks: {
          // ベンダーライブラリを分離
          'react-vendor': ['react', 'react-dom'],
          // ルーティング関連
          'router': ['react-router-dom'],
          // Markdown関連
          'markdown': ['react-markdown', 'remark-gfm'],
          // 検索機能
          'search': ['fuse.js']
        },
        // ファイル名にハッシュを追加してキャッシュ最適化
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
        // 重複するモジュールを共通チャンクに分離
        experimentalMinChunkSize: 1000
      },
      // Tree Shaking最適化
      treeshake: {
        moduleSideEffects: false,
        propertyReadSideEffects: false,
        tryCatchDeoptimization: false
      }
    },
    // 圧縮設定
    reportCompressedSize: true,
    // CSS最適化
    cssCodeSplit: true,
    cssMinify: true
  },
  // 依存関係の最適化
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      'react-markdown',
      'remark-gfm',
      'fuse.js'
    ],
    // 除外するパッケージ
    exclude: ['@vite/client', '@vite/env']
  }
})