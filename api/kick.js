// GET /api/kick?s=a20z,xlooka  -> live status, followers, avatar, clips, past streams (+ ?debug=1 shows what failed)
const kv = require("./_kv");
const DEF = (process.env.KICK_CHANNELS || "a20z,xlooka,l7ih,iua11,i7vw3").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
const H = {
  "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
  accept: "application/json, text/plain, */*", referer: "https://kick.com/", "accept-language": "en-US,en;q=0.9"
};
const get = async (u, h = H) => { const r = await fetch(u, { headers: h }); if (!r.ok) { const e = new Error(String(r.status)); e.status = r.status; throw e; } return r.json(); };
const dur = ms => { const s = Math.floor((+ms || 0) / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? h + "h " + m + "m" : m + "m"; };

// Analytics sample (live minutes, viewers, peak, followers) -> stats of the month. Ping this endpoint every ~5 min for accurate numbers.
async function record(chs) {
  if (!kv.on) return;
  const key = "77:stats:" + new Date().toISOString().slice(0, 7), now = Date.now(); let st = {};
  try { st = JSON.parse((await kv.get(key)) || "{}"); } catch (e) {}
  chs.filter(c => c.f != null || c.live != null).forEach(c => {
    const o = st[c.slug] || (st[c.slug] = { min: 0, pk: 0, vs: 0, n: 0, f0: c.f || 0, f: c.f || 0, t: now });
    const dt = Math.min((now - (o.t || now)) / 60000, 10);
    if (c.live) { o.min += dt; o.vs += +c.viewers || 0; o.n++; o.pk = Math.max(o.pk, +c.viewers || 0); }
    if (c.f) { o.f = c.f; if (!o.f0) o.f0 = c.f; } o.t = now;
  });
  await kv.set(key, JSON.stringify(st));
}

let tok = null;
async function official(slugs, dbg) { // optional official API (env KICK_CLIENT_ID / KICK_CLIENT_SECRET): reliable live status from servers
  const id = process.env.KICK_CLIENT_ID, sec = process.env.KICK_CLIENT_SECRET;
  if (!id || !sec) return {};
  try {
    if (!tok || tok.exp < Date.now()) {
      const r = await fetch("https://id.kick.com/oauth/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: sec }) });
      const j = await r.json(); if (!j.access_token) throw new Error("token " + r.status); tok = { t: j.access_token, exp: Date.now() + (j.expires_in - 60) * 1000 };
    }
    const j = await get("https://api.kick.com/public/v1/channels?" + slugs.map(s => "slug=" + encodeURIComponent(s)).join("&"), { authorization: "Bearer " + tok.t, accept: "application/json" });
    const out = {};
    (j.data || []).forEach(c => out[String(c.slug).toLowerCase()] = { live: !!(c.stream && c.stream.is_live), viewers: c.stream && c.stream.viewer_count, title: c.stream_title, cat: c.category && c.category.name, thumb: c.stream && c.stream.thumbnail });
    return out;
  } catch (e) { if (dbg) dbg.official = String(e.message); return {}; }
}

async function channel(slug, dbg) {
  const o = { slug }, clips = [], videos = [], E = [];
  try {
    const c = await get("https://kick.com/api/v2/channels/" + encodeURIComponent(slug));
    o.f = c.followers_count ?? c.followersCount;
    o.a = (c.user && c.user.profile_pic) || c.profile_pic;
    const ls = c.livestream;
    o.live = !!(ls && (ls.is_live ?? true));
    if (ls) { o.viewers = ls.viewer_count; o.title = ls.session_title; o.cat = ls.categories && ls.categories[0] && ls.categories[0].name; o.thumb = ls.thumbnail && (ls.thumbnail.url || ls.thumbnail.src); }
    (c.previous_livestreams || []).slice(0, 4).forEach(v => videos.push({ ch: slug, t: v.session_title, th: v.thumbnail && (v.thumbnail.src || v.thumbnail.url), v: v.views, d: dur(v.duration), u: "https://kick.com/" + slug + "/videos/" + (v.video && v.video.uuid || v.uuid || ""), at: v.start_time || v.created_at }));
  } catch (e) { E.push("channel:" + (e.status || e.message)); }
  try {
    const j = await get("https://kick.com/api/v2/channels/" + encodeURIComponent(slug) + "/clips?sort=view&time=all");
    (j.clips || j.data || []).slice(0, 6).forEach(k => clips.push({ ch: slug, t: k.title, th: k.thumbnail_url || k.thumbnail, v: k.view_count ?? k.views, p: k.video_url || k.clip_url || "", u: "https://kick.com/" + slug + "/clips/" + k.id }));
  } catch (e) { E.push("clips:" + (e.status || e.message)); }
  if (dbg) o.err = E;
  return { o, clips, videos };
}

module.exports = async (req, res) => {
  const dbg = req.query.debug ? {} : null;
  res.setHeader("cache-control", dbg ? "no-store" : "s-maxage=30, stale-while-revalidate=120");
  res.setHeader("content-type", "application/json; charset=utf-8");
  let slugs = String(req.query.s || "").split(",").map(s => s.trim().toLowerCase()).filter(s => /^[\w.-]{1,40}$/.test(s)).slice(0, 12);
  if (!slugs.length) slugs = DEF;
  const [rs, off] = await Promise.all([Promise.all(slugs.map(s => channel(s, dbg))), official(slugs, dbg)]);
  const channels = rs.map(r => Object.assign({}, r.o, off[r.o.slug] || {}));
  const clips = rs.flatMap(r => r.clips).sort((a, b) => (b.v || 0) - (a.v || 0));
  const videos = rs.flatMap(r => r.videos).sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0));
  await record(channels).catch(() => {});
  res.status(200).end(JSON.stringify(Object.assign({ channels, clips, videos, updated: Date.now() }, dbg ? { debug: dbg, officialConfigured: !!process.env.KICK_CLIENT_ID } : {})));
};
