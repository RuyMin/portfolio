// 내 PC에서 GitHub Pages처럼 열어 본다. 없는 주소에는 404.html을 준다.
import { readFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { BASE } from './paths.ts';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
};

function toFile(dist: string, url = '/') {
  try {
    const path = decodeURIComponent(new URL(url, 'http://localhost').pathname);
    const file = normalize(join(dist, path === BASE ? 'index.html' : path.slice(BASE.length)));
    return path.startsWith(BASE) && file.startsWith(dist + sep) ? file : undefined;
  } catch {
    return undefined;
  }
}

export function serve(dist: string, port = 0): Promise<{ server: Server; url: string }> {
  const server = createServer(async (request, response) => {
    const file = toFile(dist, request.url);
    const body = file && (await readFile(file).catch(() => undefined));
    response.writeHead(body ? 200 : 404, { 'content-type': TYPES[body ? extname(file) : '.html'] ?? 'application/octet-stream' });
    response.end(body ?? (await readFile(join(dist, '404.html'))));
  });
  return new Promise((done, fail) => {
    server.once('error', fail).listen(port, '127.0.0.1', () => {
      const { port: opened } = server.address() as { port: number };
      done({ server, url: `http://127.0.0.1:${opened}${BASE}` });
    });
  });
}
