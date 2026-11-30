import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)));
const port = 8127;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ttf': 'font/ttf',
  '.pbf': 'application/x-protobuf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (file !== root && !file.startsWith(root + sep)) {
      response.writeHead(403).end('forbidden');
      return;
    }
    const body = await readFile(file);
    response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
    response.end(body);
  } catch {
    response.writeHead(404).end('not found');
  }
});

await new Promise((done) => server.listen(port, '127.0.0.1', done));
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
let tileLoaded = false;

page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text());
});
page.on('response', (response) => {
  if (response.url().includes('.pbf') && response.status() === 200) tileLoaded = true;
});

try {
  await page.goto('http://127.0.0.1:' + port + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#map canvas', { timeout: 30000 });
  await page.waitForTimeout(2500);

  const result = await page.evaluate(() => {
    const canvas = document.querySelector('#map canvas');
    return {
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      attribution: document.querySelectorAll('.maplibregl-ctrl-attrib').length,
    };
  });
  if (result.canvasWidth === 0 || result.canvasHeight === 0) throw new Error('Map canvas has no size');
  if (result.attribution === 0) throw new Error('Map attribution control is missing');
  if (!tileLoaded) throw new Error('No successful vector tile request was observed');
  if (errors.length) throw new Error('Browser console errors: ' + errors.join(' | '));
  console.log('Browser smoke passed:', result);
} finally {
  await browser.close();
  await new Promise((done) => server.close(done));
}
