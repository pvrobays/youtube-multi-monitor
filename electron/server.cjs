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

function sendJson(res, statusCode, payload, headOnly = false) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(headOnly ? undefined : body);
}

function serveStaticFile(distDir, reqPath, res, headOnly = false) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(reqPath);
  } catch {
    res.writeHead(400);
    res.end(headOnly ? undefined : 'Bad Request');
    return;
  }

  const resolvedDist = path.resolve(distDir);
  const relativePath =
    decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
  let filePath = path.resolve(resolvedDist, relativePath);

  if (
    filePath !== resolvedDist &&
    !filePath.startsWith(resolvedDist + path.sep)
  ) {
    res.writeHead(403);
    res.end(headOnly ? undefined : 'Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      // SPA fallback to index.html
      filePath = path.join(resolvedDist, 'index.html');
    }

    fs.readFile(filePath, (readErr, data) => {
      if (readErr) {
        res.writeHead(404);
        res.end(headOnly ? undefined : 'Not Found — run `npm run build` first');
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      });
      res.end(headOnly ? undefined : data);
    });
  });
}

function startAppServer({ distDir, port = 0, apiOnly = false }) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          res.writeHead(405, { Allow: 'GET, HEAD' });
          res.end('Method Not Allowed');
          return;
        }
        const headOnly = req.method === 'HEAD';
        const parsed = new URL(req.url, 'http://localhost');

        if (parsed.pathname === '/api/health') {
          sendJson(res, 200, { ok: true }, headOnly);
          return;
        }

        if (parsed.pathname === '/api/search') {
          const query = parsed.searchParams.get('q') || '';
          const result = await searchYouTube(query);
          sendJson(res, 200, result, headOnly);
          return;
        }

        if (apiOnly) {
          sendJson(res, 404, { error: 'Not found' }, headOnly);
          return;
        }

        serveStaticFile(distDir, parsed.pathname, res, headOnly);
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
