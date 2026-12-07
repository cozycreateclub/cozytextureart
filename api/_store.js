// Tiny key-value store for accounts: Upstash Redis over its REST API (no SDK). Vercel's Storage tab adds the
// environment variables when an Upstash Redis database is connected to the project: KV_REST_API_URL and
// KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN). Without them, on Vercel accounts are
// switched off; on the local dev server (no VERCEL env) a throwaway in-memory store stands in so the flow can be tested.

function conf() {
  const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/$/, '');
  const token = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  return url && token ? {url, token} : null;
}
const isLocal = () => !process.env.VERCEL;
const configured = () => !!conf() || isLocal();

// In-memory fallback for local testing only: values with an expiry time.
const mem = new Map();
function memCmd([cmd, key, ...a]) {
  const now = Date.now(), hit = mem.get(key);
  if (hit && hit.exp && hit.exp < now) mem.delete(key);
  const cur = mem.get(key);
  switch (cmd) {
    case 'GET': return cur ? cur.v : null;
    case 'SET': {
      const ex = a.indexOf('EX'), nx = a.includes('NX');
      if (nx && cur) return null;
      mem.set(key, {v: String(a[0]), exp: ex >= 0 ? now + Number(a[ex + 1]) * 1000 : 0});
      return 'OK';
    }
    case 'DEL': { const n = [key, ...a].filter(k => mem.delete(k)).length; return n; }
    case 'INCR': { const v = (cur ? Number(cur.v) : 0) + 1; mem.set(key, {v: String(v), exp: cur ? cur.exp : 0}); return v; }
    case 'EXPIRE': { if (cur) cur.exp = now + Number(a[0]) * 1000; return cur ? 1 : 0; }
    case 'TTL': return cur ? (cur.exp ? Math.ceil((cur.exp - now) / 1000) : -1) : -2;
    default: throw new Error('memory store: ' + cmd);
  }
}

async function cmd(...args) {
  const c = conf();
  if (!c) {
    if (isLocal()) return memCmd(args);
    throw Object.assign(new Error('Accounts are not set up yet'), {status: 503});
  }
  const r = await fetch(c.url, {method: 'POST', headers: {Authorization: 'Bearer ' + c.token, 'Content-Type': 'application/json'}, body: JSON.stringify(args)});
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error('store: ' + (j.error || r.status));
  return j.result;
}

const getJSON = async k => { const v = await cmd('GET', k); try { return v ? JSON.parse(v) : null; } catch (e) { return null; } };
const setJSON = (k, v, ttl) => ttl ? cmd('SET', k, JSON.stringify(v), 'EX', String(ttl)) : cmd('SET', k, JSON.stringify(v));

module.exports = {cmd, getJSON, setJSON, configured, isLocal};
