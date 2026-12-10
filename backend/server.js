'use strict';

// Servidor HTTP: sirve el frontend y expone /api/targets y /api/compile.
const http = require('http'),
fs = require('fs'),
path = require('path');
const T = require('./config/targets'),
  { run } = require('./utils/run'),
  { compile } = require('./compilers');
const PORT = process.env.PORT || 3000,
  WEB = path.join(__dirname, '..', 'frontend');
let running = 0;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript'
};
const json = (res, c, o) => {
  res.writeHead(c, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(o));
};
http.createServer(async(req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }
  if (req.method === 'GET' && req.url === '/api/targets') {
    const r = await Promise.all(Object.entries(T).map(async([id, t]) => ({
      id,
      label: t.label,
      ok: await run(t.cc, ['--version']).then(() => true, () => false)
    })));
    return json(res, 200, r);
  }
  if (req.method === 'POST' && req.url === '/api/compile') {
    let b = '';
    req.on('data', c => {
      b += c;
      if (b.length > 1e5) req.destroy();
    });
    return req.on('end', async() => {
      if (running >= 4) return json(res, 429, { ok: false, error: 'Servidor ocupado, reintenta en un momento.' });
      running++;
      try {
        json(res, 200, await compile(JSON.parse(b || '{}')));
      } catch (e) {
        json(res, 400, { ok: false, error: 'Peticion invalida.' });
      } finally {
        running--;
      }
    });
  }
  const f = path.join(WEB, req.url === '/' ? 'index.html' : path.normalize(req.url.split('?')[0]).replace(/^(\.\.[\/\\])+/, ''));
  if (!f.startsWith(WEB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    res.writeHead(404);
    return res.end('No encontrado');
  }
  res.writeHead(200, {
    'Content-Type': MIME[path.extname(f)] || 'application/octet-stream',
    'Cache-Control': 'no-cache'
  });
  fs.createReadStream(f).pipe(res);
}).listen(PORT, () => console.log(`ASM Studio en http://localhost:${PORT}`));
