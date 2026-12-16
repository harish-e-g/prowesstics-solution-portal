/* ProSight segmentation proxy (Cloudflare Worker).
   The portal posts {image: <base64 jpeg>, prompts: [..]} here. The worker forwards it to the
   segmentation service and returns the masks. The service address (SEG_UPSTREAM) and key (SEG_KEY)
   are Worker secrets: they are never in the portal page, this repository or the browser. */
const ALLOWED_ORIGINS = [
  'https://harish-e-g.github.io',
  'http://localhost:8765'
];
const MAX_BODY = 6 * 1024 * 1024; // 6 MB keyframe limit
const MAX_PROMPTS = 8;

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}
function reply(status, obj, origin) {
  return new Response(JSON.stringify(obj), {
    status, headers: Object.assign({ 'Content-Type': 'application/json' }, origin ? cors(origin) : {})
  });
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const okOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : '';
    if (req.method === 'OPTIONS') return okOrigin ? new Response(null, { status: 204, headers: cors(okOrigin) }) : new Response(null, { status: 403 });
    if (new URL(req.url).pathname !== '/segment') return reply(404, { error: 'not found' }, okOrigin);
    if (req.method !== 'POST') return reply(405, { error: 'POST only' }, okOrigin);
    if (!okOrigin) return reply(403, { error: 'origin not allowed' });
    if (!env.SEG_UPSTREAM || !env.SEG_KEY) return reply(503, { error: 'proxy not configured' }, okOrigin);

    const len = Number(req.headers.get('Content-Length') || 0);
    if (len > MAX_BODY) return reply(413, { error: 'image too large' }, okOrigin);
    let body;
    try { body = await req.json(); } catch (e) { return reply(400, { error: 'bad json' }, okOrigin); }
    const image = typeof body.image === 'string' ? body.image : '';
    const prompts = Array.isArray(body.prompts) ? body.prompts.filter(p => typeof p === 'string' && p.trim()).slice(0, MAX_PROMPTS).map(p => p.trim().slice(0, 60)) : [];
    if (!image || image.length > MAX_BODY || !prompts.length) return reply(400, { error: 'image and prompts required' }, okOrigin);

    let up;
    try {
      up = await fetch(env.SEG_UPSTREAM, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + env.SEG_KEY },
        body: JSON.stringify({ inputs: { image: { type: 'base64', value: image }, prompts } })
      });
    } catch (e) { return reply(502, { error: 'segmentation service unreachable' }, okOrigin); }
    if (up.status === 429) return reply(429, { error: 'busy, try again shortly' }, okOrigin);
    if (!up.ok) return reply(502, { error: 'segmentation service error', status: up.status }, okOrigin);
    const data = await up.text();
    return new Response(data, { status: 200, headers: Object.assign({ 'Content-Type': 'application/json' }, cors(okOrigin)) });
  }
};
