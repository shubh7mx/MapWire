/** A static server for this folder, so the ES modules and the icon font load in a browser:
 *  node serve.js  ->  http://localhost:8080 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ttf': 'font/ttf',
  '.pbf': 'application/x-protobuf',
  '.png': 'image/png',
};
const port = Number(process.argv[2] ?? 8080);

createServer(async (request, response) => {
  // path.normalize turns "/" into "\" on Windows, so a trailing slash is resolved before it.
  const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  if (pathname.startsWith('/fixtures/')) {
    // The captured base style in there has a stale tile URL; it is a test fixture, not a map.
    response.writeHead(404).end('not found');
    return;
  }
  const file = normalize(join(root, pathname.endsWith('/') ? pathname + 'index.html' : pathname));
  if (!file.startsWith(root)) {
    response.writeHead(403).end('forbidden');
    return;
  }
  try {
    const body = await readFile(file);
    response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
    response.end(body);
  } catch {
    response.writeHead(404).end('not found');
  }
}).listen(port, () => console.log('http://localhost:' + port));
