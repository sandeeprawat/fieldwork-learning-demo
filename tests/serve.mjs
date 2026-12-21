import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname, resolve, sep } from 'node:path';

const root = fileURLToPath(new URL('../public/', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
createServer(async ({ url, method }, response) => {
  const { pathname } = new URL(url, 'http://127.0.0.1');
  const path = resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
  const type = types[extname(path)];
  if (!path.startsWith(root.endsWith(sep) ? root : `${root}${sep}`) || !type) {
    response.writeHead(404).end();
    return;
  }
  try {
    const body = await readFile(path);
    response.writeHead(200, {
      'Content-Type': `${type}; charset=utf-8`,
      'Content-Security-Policy': "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; connect-src 'none'",
    }).end(method === 'HEAD' ? undefined : body);
  } catch (error) {
    if (error.code === 'ENOENT') response.writeHead(404).end();
    else {
      console.error(error);
      response.writeHead(500).end();
    }
  }
}).listen(4173, '127.0.0.1', () => console.log('Fieldwork running at http://127.0.0.1:4173'));
