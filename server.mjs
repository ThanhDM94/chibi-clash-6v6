import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attachWebSocketServer } from './src/server/wsServer.mjs';
import { PvpRoomManager } from './src/server/pvpRoomManager.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || '0.0.0.0';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

// Whitelist only safe client-facing paths when exposed to the public Internet
function isAllowedPublicPath(relPosix) {
  if (relPosix === 'index.html' || relPosix === 'styles.css' || relPosix === 'BACKLOG_UPDATES.md') return true;
  if (relPosix.startsWith('assets/')) return true;
  if (
    relPosix === 'src/main.js' ||
    relPosix.startsWith('src/data/') ||
    relPosix.startsWith('src/engine/') ||
    relPosix.startsWith('src/ui/')
  ) {
    return true;
  }
  return false;
}

const pvpManager = new PvpRoomManager();

const server = http.createServer((req, res) => {
  let rawPath = '/';
  try {
    rawPath = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch (_) {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  if (rawPath === '/api/pvp-stats' || rawPath === '/healthz') {
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    });
    res.end(JSON.stringify({ status: 'ok', version: '1.9.0', ...pvpManager.getStats() }));
    return;
  }

  const relTarget = rawPath === '/' ? 'index.html' : rawPath.replace(/^\/+/, '');
  const resolvedPath = path.resolve(__dirname, relTarget);
  const relNormalized = path.relative(__dirname, resolvedPath).split(path.sep).join('/');

  if (
    relNormalized.startsWith('..') ||
    !isAllowedPublicPath(relNormalized) ||
    !fs.existsSync(resolvedPath) ||
    fs.statSync(resolvedPath).isDirectory()
  ) {
    res.writeHead(404, { 'X-Content-Type-Options': 'nosniff' });
    res.end('Not Found');
    return;
  }

  const ext = path.extname(resolvedPath).toLowerCase();
  const isImage = ext === '.jpg' || ext === '.png' || ext === '.webp' || ext === '.svg';
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': isImage ? 'public, max-age=86400' : 'public, max-age=30',
  });
  fs.createReadStream(resolvedPath).pipe(res);
});

attachWebSocketServer(server, {
  path: '/ws',
  onMessage: (client, msg) => pvpManager.handleMessage(client, msg),
  onClose: client => pvpManager.handleDisconnect(client),
});

server.listen(PORT, HOST, () => {
  console.log(`Chibi Clash 6v6 Public Server listening on http://${HOST}:${PORT}`);
});
