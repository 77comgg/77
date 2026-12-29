// Tiny Upstash/Vercel-KV REST client (no packages). Finds the env vars whatever prefix Vercel gave them
// (KV_REST_API_URL, UPSTASH_REDIS_REST_URL, STORAGE_KV_REST_API_URL, ...).
const env = process.env, keys = Object.keys(env);
const pick = re => { const k = keys.find(x => re.test(x) && env[x]); return k ? env[k] : ""; };
const U = pick(/(^|_)(KV_REST_API_URL|UPSTASH_REDIS_REST_URL)$/), T = pick(/(^|_)(KV_REST_API_TOKEN|UPSTASH_REDIS_REST_TOKEN)$/);
const cmd = async a => { const r = await fetch(U, { method: "POST", headers: { authorization: "Bearer " + T, "content-type": "application/json" }, body: JSON.stringify(a) }); const j = await r.json(); if (j.error) throw new Error(j.error); return j.result; };
module.exports = { on: !!(U && T), get: k => cmd(["GET", k]), set: (k, v) => cmd(["SET", k, v]), seen: keys.filter(k => /REDIS|KV_|UPSTASH|STORAGE/i.test(k)) };
