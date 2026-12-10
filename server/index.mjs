import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const portIndex = args.indexOf('--port');
const port = portIndex >= 0 ? Number(args[portIndex + 1]) : 4174;
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('端口不正确');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const clientPath = resolve(project, 'dist/client');
const publicPath = resolve(project, 'public');

async function sendFile(res, file) {
  const bytes = await readFile(file);
  res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
  res.end(bytes);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  const path = decodeURIComponent(url.pathname);
  const candidates = path === '/' ? [join(clientPath, 'index.html')] : [join(clientPath, path), join(publicPath, path)];
  for (const file of candidates) {
    try {
      const info = await stat(file);
      if (!info.isFile()) continue;
      await sendFile(res, file);
      return;
    } catch { /* 试下一个位置 */ }
  }
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('没有这个文件');
});

server.on('error', error => { console.error('无法启动：' + error.message); process.exitCode = 1; });
server.listen(port, '127.0.0.1', () => {
  console.log('红白机乐园已打开：http://127.0.0.1:' + port);
});
let isClosing = false;
async function shutdown() { if (isClosing) return; isClosing = true; server.close(); server.closeIdleConnections(); }
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
