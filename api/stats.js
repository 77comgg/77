// GET /api/stats -> monthly analytics + streamer of the month (data is recorded by api/kick.js)
const kv = require("./_kv");
module.exports = async (req, res) => {
  res.setHeader("cache-control", "s-maxage=60, stale-while-revalidate=300"); res.setHeader("content-type", "application/json; charset=utf-8");
  const m = new Date().toISOString().slice(0, 7); let st = {}, cfg = {};
  if (kv.on) { try { st = JSON.parse((await kv.get("77:stats:" + m)) || "{}"); } catch (e) {} try { cfg = JSON.parse((await kv.get("77:config")) || "{}"); } catch (e) {} }
  const rows = Object.entries(st).map(([slug, o]) => ({ slug, hours: +(o.min / 60).toFixed(1), avg: o.n ? Math.round(o.vs / o.n) : 0, peak: o.pk, fg: Math.max(0, (o.f || 0) - (o.f0 || 0)), f: o.f || 0 }));
  const mx = k => Math.max(1, ...rows.map(r => r[k])), W = { hours: .3, avg: .3, peak: .15, fg: .25 };
  rows.forEach(r => r.score = Math.round(100 * Object.keys(W).reduce((s, k) => s + W[k] * r[k] / mx(k), 0)));
  rows.sort((a, b) => b.score - a.score);
  const pin = cfg.motm && cfg.motm !== "auto" ? cfg.motm : null;
  res.status(200).end(JSON.stringify({ month: m, rows, winner: pin || (rows[0] && rows[0].score > 0 ? rows[0].slug : null), pinned: !!pin, kv: kv.on }));
};
