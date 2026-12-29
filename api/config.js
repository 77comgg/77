// GET /api/config -> site settings saved from /admin.html ; POST (x-admin-key = ADMIN_PASSWORD) saves them.
const kv = require("./_kv"), crypto = require("crypto");
const eq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const authed = req => !!process.env.ADMIN_PASSWORD && eq(req.headers["x-admin-key"] || "", process.env.ADMIN_PASSWORD);
module.exports = async (req, res) => {
  res.setHeader("content-type", "application/json; charset=utf-8");
  if (req.method === "POST" || req.query.auth) {
    if (!authed(req)) return res.status(401).end(JSON.stringify({ error: "unauthorized (is ADMIN_PASSWORD set?)" }));
    if (req.query.auth) return res.status(200).end('{"ok":true}');
    if (!kv.on) return res.status(500).end(JSON.stringify({ error: "storage not configured. Add Upstash Redis in Vercel > Storage, connect it to this project, then REDEPLOY. Variables seen: " + (kv.seen.join(", ") || "none") }));
    let b = req.body; if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { return res.status(400).end('{"error":"bad json"}'); } }
    const s = JSON.stringify(b || {}); if (s.length > 200000) return res.status(413).end('{"error":"too large"}');
    await kv.set("77:config", s); return res.status(200).end('{"ok":true}');
  }
  res.setHeader("cache-control", "s-maxage=10, stale-while-revalidate=60");
  let c = {}; if (kv.on) { try { c = JSON.parse((await kv.get("77:config")) || "{}"); } catch (e) {} }
  res.status(200).end(JSON.stringify(c));
};
