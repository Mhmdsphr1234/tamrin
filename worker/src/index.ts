// Cloudflare Worker "tamrin": serves the Tamrin web app. There is no backend – all data stays in the browser.
//   https://tamrin.lmnop.dpdns.org/              -> the PWA (dist/, with service worker: installable, works offline)
//   https://tamrin.lmnop.dpdns.org/exercises/*   -> exercise animations and frames, served by the image shard Workers (service bindings)
//   https://tamrin.lmnop.dpdns.org/voice/*       -> Persian voice clips + manifest, served by the same shard Workers
import { SITE } from './site.gen';
import { IMAGE_SHARD } from './images.gen';
import { SITE_HEADERS } from './headers';

interface Fetcher {
  fetch(req: Request): Promise<Response>;
}
// one service binding per image shard (IMG0 … IMG9, see wrangler.jsonc and SHARDS in build-site.mjs)
type Env = Record<string, Fetcher>;

const decoded = new Map<string, Uint8Array>();
function body(path: string): string | Uint8Array {
  const f = SITE[path];
  if (f.s !== undefined) return f.s;
  let u = decoded.get(path);
  if (!u) {
    const bin = atob(f.b!);
    u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) u[i] = bin.charCodeAt(i);
    decoded.set(path, u);
  }
  return u;
}

const plain = { ...SITE_HEADERS, 'content-type': 'text/plain; charset=utf-8' };

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { ...plain, allow: 'GET, HEAD' } });
    const url = new URL(req.url);
    let path: string;
    try {
      path = decodeURIComponent(url.pathname);
    } catch {
      return new Response('Bad request', { status: 400, headers: plain });
    }

    if (path.startsWith('/exercises/') || path.startsWith('/voice/')) {
      const shard = IMAGE_SHARD[path];
      if (shard === undefined) return new Response('Not found', { status: 404, headers: plain });
      const upstream = await env[`IMG${shard}`].fetch(new Request(new URL(path, 'https://img.internal').toString(), { method: req.method, headers: req.headers }));
      const headers = new Headers(upstream.headers);
      for (const [k, v] of Object.entries(SITE_HEADERS)) headers.set(k, v);
      return new Response(upstream.body, { status: upstream.status, headers });
    }

    if (path.endsWith('/')) path += 'index.html';
    if (!SITE[path]) {
      // SPA fallback for page navigations; real 404 for missing files
      if (/\.[a-z0-9]+$/i.test(path)) return new Response('Not found', { status: 404, headers: plain });
      path = '/index.html';
    }
    const f = SITE[path];
    const immutable = path.startsWith('/assets/');
    const headers: Record<string, string> = {
      ...SITE_HEADERS,
      'content-type': f.t,
      etag: f.e,
      'cache-control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache'
    };
    if (req.headers.get('if-none-match') === f.e) return new Response(null, { status: 304, headers });
    return new Response(req.method === 'HEAD' ? null : body(path), { headers });
  }
};
