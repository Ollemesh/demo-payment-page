// Cloudflare Worker: tiny backend for the YooKassa demo page (test shop only).
//
// The page calls this worker without any credentials; the worker adds Basic auth
// from its own secrets and forwards the request to the YooKassa API.
// Only two operations are allowed:
//   POST /v3/payments          — create a payment
//   GET  /v3/payments/{id}     — read payment status
//
// Deploy: Cloudflare dashboard → Workers & Pages → Create → Hello World → paste this → Deploy.
// Then Settings → Variables and Secrets → add secrets:
//   YK_SHOP_ID     — shopId of the test shop
//   YK_SECRET_KEY  — secret key of the test shop (test_...)

const UPSTREAM = 'https://api.yookassa.ru';
const ALLOWED_ORIGINS = ['https://ollemesh.github.io', 'http://localhost:8080'];

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Idempotence-Key',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function isAllowed(method, path) {
  if (method === 'POST' && path === '/v3/payments') return true;
  if (method === 'GET' && /^\/v3\/payments\/[\w-]+$/.test(path)) return true;
  return false;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const cors = corsHeaders(origin);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const { pathname } = new URL(request.url);
    if (!isAllowed(request.method, pathname)) {
      return new Response(JSON.stringify({ description: 'not allowed by demo proxy' }), {
        status: 403, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }
    if (!env.YK_SHOP_ID || !env.YK_SECRET_KEY) {
      return new Response(JSON.stringify({ description: 'YK_SHOP_ID / YK_SECRET_KEY secrets are not set' }), {
        status: 500, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const headers = new Headers({ Authorization: 'Basic ' + btoa(`${env.YK_SHOP_ID}:${env.YK_SECRET_KEY}`) });
    if (request.method === 'POST') {
      headers.set('Content-Type', 'application/json');
      headers.set('Idempotence-Key', request.headers.get('Idempotence-Key') || crypto.randomUUID());
    }

    const upstream = await fetch(UPSTREAM + pathname, {
      method: request.method,
      headers,
      body: request.method === 'POST' ? await request.text() : undefined,
    });
    const res = new Response(upstream.body, upstream);
    for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
    return res;
  },
};
