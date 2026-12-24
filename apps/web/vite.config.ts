import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const WEB_PORT = 4000;
const API_ORIGIN = 'http://127.0.0.1:4001';

export default defineConfig({
  // The router plugin has to come before the React plugin.
  plugins: [tanstackRouter({ target: 'react', autoCodeSplitting: true }), react()],
  server: {
    host: '127.0.0.1',
    port: WEB_PORT,
    strictPort: true,
    proxy: { '/api': API_ORIGIN },
  },
  // `preview` takes host, strictPort and proxy from `server`.
  preview: { port: WEB_PORT },
});
