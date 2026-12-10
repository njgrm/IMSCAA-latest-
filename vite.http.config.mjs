import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Plain-HTTP dev server for machines where the mkcert local CA is not trusted.
// The browser camera/QR scanner still needs HTTPS (or localhost), so use the
// normal `npm run dev` when the certificate is trusted.
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    proxy: {
      '/my-app-server': {
        target: 'http://localhost',
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq, req) => {
            const host = String(req.headers.host || 'localhost');
            proxyReq.setHeader('X-IMSCCA-Origin-Host', host);
            proxyReq.setHeader('X-IMSCCA-Origin-Proto', 'http');
            proxyReq.setHeader('X-IMSCCA-Original-Origin', `http://${host}`);
            const clientIp = req.socket?.remoteAddress || '';
            if (clientIp) proxyReq.setHeader('X-Forwarded-For', clientIp);
          });
        },
      },
      '/socket.io': {
        target: 'http://localhost:3001',
        ws: true,
        changeOrigin: true,
      },
    },
  },
});
