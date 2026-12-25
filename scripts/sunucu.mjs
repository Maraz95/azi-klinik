// dist klasörünü Vercel'in cleanUrls davranışıyla sunar (yalnızca yerel test için).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
const tur = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };
export function sun(port = 0) {
  const kok = path.resolve('dist');
  const s = http.createServer((q, r) => {
    const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    const adaylar = [p === '/' ? '/index.html' : p, `${p}.html`].map((x) => path.join(kok, x));
    const f = adaylar.find((x) => x.startsWith(kok) && fs.existsSync(x) && fs.statSync(x).isFile());
    const dosya = f ?? path.join(kok, '404.html');
    const uz = path.extname(dosya);
    const metin = /html|css|js|svg|xml|txt/.test(uz);
    r.writeHead(f ? 200 : 404, { 'content-type': tur[uz] ?? 'application/octet-stream', ...(metin && { 'content-encoding': 'gzip' }), 'cache-control': 'max-age=31536000' });
    const b = fs.readFileSync(dosya);
    r.end(metin ? zlib.gzipSync(b) : b);
  });
  return new Promise((c) => s.listen(port, '127.0.0.1', () => c({ kapat: () => s.close(), adres: `http://127.0.0.1:${s.address().port}` })));
}
