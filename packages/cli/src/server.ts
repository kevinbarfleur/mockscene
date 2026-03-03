import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { handlePersistence } from './persistence.js';
import { createRelay, type Relay } from './relay.js';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject',
  '.webp': 'image/webp',
};

interface ServerResult {
  port: number;
  url: string;
  relay: Relay;
  close: () => void;
}

function startServer(port: number, staticDir: string, inkDir: string): Promise<ServerResult> {
  const relay = createRelay();

  const server = http.createServer((req, res) => {
    const url = req.url ?? '/';

    // API routes — persistence
    if (url.startsWith('/api/')) {
      const handled = handlePersistence(inkDir, req, res);
      if (handled) return;
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Not found' }));
      return;
    }

    // Static file serving
    serveStatic(staticDir, url, res);
  });

  // WebSocket upgrade on /ws
  server.on('upgrade', (req, socket, head) => {
    if (req.url === '/ws') {
      relay.handleUpgrade(req, socket, head);
    } else {
      socket.destroy();
    }
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, () => {
      const serverUrl = `http://localhost:${String(port)}`;
      console.error(`[mockscene] Server listening on ${serverUrl}`);
      resolve({
        port,
        url: serverUrl,
        relay,
        close() {
          relay.close();
          server.close();
        },
      });
    });
  });
}

function serveStatic(staticDir: string, url: string, res: http.ServerResponse): void {
  // Strip query string
  const cleanUrl = url.split('?')[0] ?? '/';

  // Resolve file path (SPA fallback)
  let filePath = path.join(staticDir, cleanUrl);

  // Security: prevent directory traversal
  if (!filePath.startsWith(staticDir)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  // If the path doesn't have an extension, try as-is first, then fallback to index.html (SPA)
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    const indexPath = path.join(filePath, 'index.html');
    if (fs.existsSync(indexPath)) {
      filePath = indexPath;
    } else {
      // SPA fallback
      filePath = path.join(staticDir, 'index.html');
    }
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';

  const stream = fs.createReadStream(filePath);
  res.writeHead(200, { 'Content-Type': contentType });
  stream.pipe(res);
  stream.on('error', () => {
    res.writeHead(500);
    res.end('Internal server error');
  });
}

export { startServer };
export type { ServerResult };
