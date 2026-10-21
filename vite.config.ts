import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import mkcert from 'vite-plugin-mkcert'
import { networkInterfaces } from 'node:os'
import { isIP } from 'node:net'
import type { ClientRequest, IncomingMessage } from 'node:http'

// The QR scanner needs navigator.mediaDevices/getUserMedia, which browsers only
// expose in a secure context, and the app is opened from a phone on the LAN. So
// the dev server serves HTTPS using a locally trusted certificate that covers the
// current LAN address. mkcert keeps it valid and regenerates when the address
// changes. Every other device (e.g. a phone) still has to trust the mkcert root
// CA once, because it has its own trust store.
function devHosts() {
  const hosts = new Set(['localhost', '127.0.0.1', '::1'])
  for (const addresses of Object.values(networkInterfaces())) {
    for (const address of addresses ?? []) {
      if (address.family === 'IPv4' && !address.internal) hosts.add(address.address)
    }
  }
  return [...hosts]
}

// Derive these from the connection itself, never from client-supplied forwarding
// headers, which any caller could otherwise spoof.
function setOriginHeaders(proxyReq: ClientRequest, req: IncomingMessage) {
  const host = String(req.headers.host || 'localhost')
  // `encrypted` is only present on TLS sockets, so it is read defensively.
  const isSecure = Boolean((req.socket as { encrypted?: boolean } | undefined)?.encrypted)
  const proto = isSecure || host.includes('devtunnels.ms') ? 'https' : 'http'
  proxyReq.setHeader('X-IMSCCA-Origin-Host', host)
  proxyReq.setHeader('X-IMSCCA-Origin-Proto', proto)
  proxyReq.setHeader('X-IMSCCA-Original-Origin', `${proto}://${host}`)
}

// Tailscale Serve/Funnel and dev tunnels reach Vite from a local relay that sets
// X-Forwarded-For to the real client, so only a loopback peer's header is used;
// otherwise every relayed visitor would share one address for login throttling.
function clientAddress(req: IncomingMessage) {
  const peer = req.socket?.remoteAddress || ''
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(peer)) return peer
  const relayed = String(req.headers['x-forwarded-for'] || '').split(',').pop()?.trim() || ''
  return isIP(relayed) ? relayed : peer
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), mkcert({ hosts: devHosts() })],
  server: {
    // Bind to every interface so the LAN address reaches the dev server.
    host: true,
    port: 5173,
    strictPort: true,
    // Tailscale Serve/Funnel forwards the *.ts.net name as the Host header.
    allowedHosts: ['.ts.net'],
    // Funnel exposes the dev server publicly, so keep server-side sources, the
    // database dumps and logs out of what Vite will serve (defaults included).
    fs: {
      deny: [
        '.env', '.env.*', '*.{crt,pem}', '**/.git/**',
        '**/*.php', '**/*.sql', '**/*.zip', '**/*.log',
        '**/db_imscca/**', '**/.tmp/**', '**/tests/**', '**/scripts/**',
      ],
    },
    // Dev Tunnels can reject Vite's HMR upgrade. Application Socket.IO remains proxied below.
    hmr: mode === 'tunnel' ? false : undefined,
    proxy: {
      '/my-app-server': {
        target: 'http://localhost',
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq, req) => {
            setOriginHeaders(proxyReq, req)
            // Overwritten (never appended) so the PHP side can trust the value.
            const clientIp = clientAddress(req)
            if (clientIp) proxyReq.setHeader('X-Forwarded-For', clientIp)
          })
        },
      },
      '/socket.io': {
        target: 'http://localhost:3001',
        ws: true,
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq, req) => setOriginHeaders(proxyReq, req))
          proxy.on('proxyReqWs', (proxyReq, req) => setOriginHeaders(proxyReq, req))
        },
      },
    },
  },
}))
