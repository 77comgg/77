// Tiny Upstash/Vercel-KV REST client (no packages). Env: UPSTASH_REDIS_REST_URL/TOKEN or KV_REST_API_URL/TOKEN
const U = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL, T = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const cmd = async a => { const r = await fetch(U, { method: "POST", headers: { authorization: "Bearer " + T, "content-type": "application/json" }, body: JSON.stringify(a) }); const j = await r.json(); if (j.error) throw new Error(j.error); return j.result; };
module.exports = { on: !!(U && T), get: k => cmd(["GET", k]), set: (k, v) => cmd(["SET", k, v]) };
