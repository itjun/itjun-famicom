import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

export const APP_ORIGIN = 'garden://app';
export function isAppUrl(value) {
  try { const url = new URL(value); return url.protocol === 'garden:' && url.host === 'app' && !url.username && !url.password; }
  catch { return false; }
}
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const csp = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; media-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-src 'none'";

// 全部资源都在本机，协议只负责把 dist/client 里的文件读出来。
export function createAppHandler({ clientPath }) {
  const root = resolve(clientPath);
  return async request => {
    if (!isAppUrl(request.url)) return new Response('Forbidden', { status: 403 });
    const url = new URL(request.url);
    try {
      if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405 });
      const path = decodeURIComponent(url.pathname);
      if (path.includes('\\') || path.includes('\0')) return new Response(null, { status: 403 });
      const file = resolve(root, '.' + (path === '/' ? '/index.html' : path));
      if (!file.startsWith(root + sep)) return new Response(null, { status: 403 });
      const bytes = await readFile(file);
      return new Response(request.method === 'HEAD' ? null : bytes, { headers: { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Content-Security-Policy': csp, 'X-Content-Type-Options': 'nosniff' } });
    } catch {
      return new Response('Not found', { status: 404 });
    }
  };
}
