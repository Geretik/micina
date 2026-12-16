// Local server for play and for the tests: static files from public/ and the functions
// from api/, called the way Vercel calls them. Vercel itself serves both in production.
const http = require('http');
const fs = require('fs');
const path = require('path');

// Without a database the leaderboard keeps its rows in memory.
if (!process.env.DATABASE_URL && !process.env.POSTGRES_URL) process.env.LEADERBOARD_MEMORY = '1';

const root = path.resolve(__dirname, '..', 'public');
const api = path.resolve(__dirname, '..', 'api');
const port = Number(process.env.PORT) || 8765;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

function readBody(req) {
  return new Promise(resolve => {
    let text = '';
    req.on('data', chunk => (text += chunk));
    req.on('end', () => {
      try {
        resolve(text ? JSON.parse(text) : undefined);
      } catch {
        resolve(undefined);
      }
    });
  });
}

async function callFunction(name, url, req, res) {
  if (!/^[a-z]+$/.test(name) || !fs.existsSync(path.join(api, name + '.js'))) {
    res.writeHead(404).end('Not found');
    return;
  }
  req.query = Object.fromEntries(url.searchParams);
  req.body = await readBody(req);
  res.status = code => {
    res.statusCode = code;
    return res;
  };
  res.json = data => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(data));
  };
  await require(path.join(api, name + '.js'))(req, res);
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const name = decodeURIComponent(url.pathname);
  if (name.startsWith('/api/')) {
    callFunction(name.slice(5), url, req, res).catch(err => {
      console.error(err);
      res.writeHead(500).end();
    });
    return;
  }
  const file = path.join(root, name === '/' ? 'index.html' : name);
  if (!file.startsWith(root + path.sep)) {
    res.writeHead(403).end();
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404).end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
