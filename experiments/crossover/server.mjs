// Isolated preview. Heroes requests use the existing dev server unchanged.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const root = fs.realpathSync(fileURLToPath(new URL('./public/', import.meta.url)));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.wasm': 'application/wasm',
  '.json': 'application/json',
};
const upstream = new URL(process.env.HEROES_ORIGIN || 'http://127.0.0.1:8765');
if (upstream.protocol !== 'http:' || upstream.username || upstream.password) {
  throw Error('Preview upstream must use HTTP without credentials');
}

async function serveFile(req, res, pathname) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  let filename;
  try {
    const requested = decodeURIComponent(pathname.slice('/crossover/'.length)) || 'index.html';
    const candidate = path.resolve(root, requested);
    const inside = file => file.startsWith(root + path.sep);
    if (!inside(candidate)) {
      res.writeHead(404).end();
      return;
    }
    filename = await fs.promises.realpath(candidate);
    if (!inside(filename) || !(await fs.promises.stat(filename)).isFile()) {
      res.writeHead(404).end();
      return;
    }
  } catch (error) {
    res.writeHead(error instanceof URIError ? 400 : 404).end();
    return;
  }

  res.setHeader('Content-Type', types[path.extname(filename)] || 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'HEAD') res.end();
  else await pipeline(fs.createReadStream(filename), res);
}

function proxyHeroes(req, res, url) {
  // The existing dev server does not resolve the hashed data-loader filename.
  const enginePath = url.pathname.replace(/^\/vcmiclient\.data\.[a-f0-9]{16}\.js$/, '/vcmiclient.data.js');
  const proxy = http.request(upstream, {
    path: (enginePath === '/game.html' ? '/' : enginePath) + url.search,
    method: req.method,
    headers: { ...req.headers, host: upstream.host },
  }, response => {
    res.writeHead(response.statusCode, response.headers);
    response.pipe(res);
  });
  proxy.on('error', () => {
    if (!res.headersSent) res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Heroes indisponible. Lancer npm start dans heroes-goonk, puis réessayer.');
  });
  req.on('aborted', () => proxy.destroy());
  res.on('close', () => proxy.destroy());
  req.pipe(proxy);
}

http.createServer((req, res) => {
  const local = 'http://localhost';
  let url;
  try {
    url = new URL(req.url, local);
    if (!req.url.startsWith('/') || url.origin !== local) throw new Error('Invalid request path');
  } catch {
    res.writeHead(400).end();
    return;
  }

  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (url.pathname === '/crossover') {
    res.writeHead(302, { Location: '/crossover/' }).end();
  } else if (url.pathname.startsWith('/crossover/')) {
    void serveFile(req, res, url.pathname).catch(() => res.destroy());
  } else {
    proxyHeroes(req, res, url);
  }
}).listen(Number(process.env.PORT || 8774), '127.0.0.1', () => {
  console.log('Crossover: http://127.0.0.1:' + (process.env.PORT || 8774) + '/crossover/');
});
