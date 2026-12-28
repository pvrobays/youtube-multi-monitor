const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const { searchYouTube } = require('./youtube.cjs');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function serveStaticFile(distDir, reqPath, res) {
  const normalized = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(distDir, normalized === '/' ? 'index.html' : normalized);

  if (!filePath.startsWith(distDir)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      // SPA fallback to index.html
      filePath = path.join(distDir, 'index.html');
    }

    fs.readFile(filePath, (readErr, data) => {
      if (readErr) {
        res.writeHead(404);
        res.end('Not Found — run `npm run build` first');
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      });
      res.end(data);
    });
  });
}

function startAppServer({ distDir, port = 0, apiOnly = false }) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const parsed = new URL(req.url, 'http://localhost');

        if (parsed.pathname === '/api/health') {
          sendJson(res, 200, { ok: true });
          return;
        }

        if (parsed.pathname === '/api/search') {
          const query = parsed.searchParams.get('q') || '';
          const result = await searchYouTube(query);
          sendJson(res, 200, result);
          return;
        }

        if (apiOnly) {
          sendJson(res, 404, { error: 'Not found' });
          return;
        }

        serveStaticFile(distDir, parsed.pathname, res);
      } catch (err) {
        console.error('[server] Error handling request:', err);
        sendJson(res, 500, { error: 'Internal server error' });
      }
    });

    server.on('error', reject);
    server.listen(port, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        server,
        port: address.port,
        url: `http://localhost:${address.port}`,
      });
    });
  });
}

module.exports = { startAppServer };
