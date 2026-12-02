import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createStaticJsxI18nPlugin } from './scripts/i18n-static-jsx-plugin';

export default defineConfig({
  plugins: [createStaticJsxI18nPlugin(), react()],
  worker: { format: 'es' },
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: ['.style.dev'],
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: false,
      },
    },
  },
  preview: { host: '0.0.0.0', port: 3000 },
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 1600,
  },
});
