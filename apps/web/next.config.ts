import type { NextConfig } from 'next';
import path from 'node:path';

import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

// Doğrudan next build çalıştırıldığında da scripts/lib.mjs ile aynı API portunu kullan.
const envFile = path.resolve(import.meta.dirname, '../../.env');
const local = existsSync(envFile) ? parseEnv(readFileSync(envFile, 'utf8')) : {};
const demo = process.env.NODE_ENV === 'development' && (process.env.BISORU_DEMO ?? local.BISORU_DEMO) === '1';
const port = demo ? '4002' : process.env.API_PORT || local.API_PORT || '4000';
if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) throw new Error('API_PORT geçersiz.');
const api = `http://127.0.0.1:${port}`;
// Sunucuda çizilen sayfalar API'yi buradan okur. Site adresi kök .env dosyasından gelir, yoksa derlemede localhost yazılırdı.
process.env.BISORU_API_URL = api;
if (local.WEB_ORIGIN) process.env.WEB_ORIGIN ||= local.WEB_ORIGIN;
export default {
  turbopack: { root: path.resolve(import.meta.dirname, '../..') },
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    optimizePackageImports: ['@phosphor-icons/react'],
    // Varsayılan 10 MB, PDF yüklemelerini yarıda keser. Canlıda /api trafiği doğrudan API'ye yönlendirilmelidir.
    proxyClientMaxBodySize: '105mb',
    proxyTimeout: 10 * 60_000,
  },
  env: { NEXT_PUBLIC_BISORU_DEMO: demo ? '1' : '0' },
  redirects: async () => demo ? ['/giris', '/kayit', '/sifremi-unuttum', '/sifre-yenile', '/dogrula'].map(source => ({
    source, destination: '/', permanent: false,
  })) : [],
  poweredByHeader: false,
  devIndicators: false,
  rewrites: async () => [{ source: '/api/:path*', destination: `${api}/api/:path*` }],
  headers: async () => [{
    source: '/((?!api/).*)',
    headers: [
      { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ],
  }],
} satisfies NextConfig;
