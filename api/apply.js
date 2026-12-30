// POST /api/apply -> sends a streamer application to Discord as an embed. Needs env DISCORD_WEBHOOK_URL.
const kv = require("./_kv");
const hits = new Map();
const cut = (t, n) => { t = String(t || "").replace(/\r/g, "").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
const clean = t => cut(t, 1000).replace(/`/g, "'");
const KICK = /^https?:\/\/(www\.)?kick\.com\/([\w.-]{1,40})\/?$/i;
const SOC = {
  tiktok: ["🎵 TikTok", h => "https://www.tiktok.com/@" + h], x: ["🐦 X", h => "https://x.com/" + h],
  youtube: ["▶️ YouTube", h => "https://www.youtube.com/@" + h], instagram: ["📸 Instagram", h => "https://instagram.com/" + h], snapchat: ["👻 Snapchat", h => "https://snapchat.com/add/" + h]
};
function link(v, mk) {
  v = String(v || "").trim(); if (!v) return null;
  if (/^https?:\/\//i.test(v)) return /^[^\s()<>"]{4,200}$/.test(v) ? v : null;
  v = v.replace(/^@/, ""); return /^[\w.-]{1,40}$/.test(v) ? mk(v) : null;
}
module.exports = async (req, res) => {
  res.setHeader("content-type", "application/json; charset=utf-8");
  if (req.method !== "POST") return res.status(405).end('{"error":"POST only"}');
  const hook = process.env.DISCORD_WEBHOOK_URL;
  if (!hook) return res.status(500).end(JSON.stringify({ error: "الإرسال غير مفعّل بعد (DISCORD_WEBHOOK_URL)" }));
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "x", now = Date.now();
  const arr = (hits.get(ip) || []).filter(t => now - t < 600000); if (arr.length >= 3) return res.status(429).end(JSON.stringify({ error: "طلبات كثيرة، حاول بعد قليل" }));
  arr.push(now); hits.set(ip, arr);
  if (kv.on) { let c = {}; try { c = JSON.parse((await kv.get("77:config")) || "{}"); } catch (e) {} if (c.applyOpen === false) return res.status(403).end(JSON.stringify({ error: "التقديم مغلق حالياً" })); }
  let b = req.body; if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } } b = b || {};
  const m = KICK.exec(String(b.kick || "").trim());
  if (!m || !String(b.name || "").trim() || !String(b.discord || "").trim() || String(b.why || "").trim().length < 20 || String(b.give || "").trim().length < 20)
    return res.status(400).end(JSON.stringify({ error: "بيانات ناقصة أو رابط كيك غير صحيح" }));
  const origin = "https://" + (req.headers["x-forwarded-host"] || req.headers.host || "");
  const socials = Object.keys(SOC).map(k => { const u = link(b[k], SOC[k][1]); return u ? "[" + SOC[k][0] + "](" + u + ")" : null; }).filter(Boolean);
  const vw = String(b.viewers || "").replace(/[^\d]/g, "").slice(0, 7);
  const embed = {
    title: "📥  طلب انضمام بثاث جديد  •  New Streamer Application", url: "https://kick.com/" + m[2], color: 0xc4c8ce,
    author: { name: "77 COMMUNITY  •  APPLICATION" }, thumbnail: { url: origin + "/logo.png" },
    description: "**" + cut(b.name, 60).replace(/[*_~`>|]/g, "") + "** يرغب بالانضمام إلى مجتمع **77** كبثاث.\n━━━━━━━━━━━━━━━━━━━━",
    fields: [
      { name: "🟢  حساب كيك", value: "[kick.com/" + m[2] + "](https://kick.com/" + m[2] + ")", inline: true },
      { name: "💬  ديسكورد", value: "`" + cut(b.discord, 40).replace(/`/g, "'") + "`", inline: true },
      { name: "👥  متوسط المشاهدين", value: vw || "—", inline: true },
      { name: "❓  لماذا يريد الانضمام؟", value: clean(b.why) },
      { name: "🎁  ماذا سيقدّم للمجتمع؟", value: clean(b.give) },
      { name: "🗓️  جدول البث", value: clean(b.schedule) || "—" },
      { name: "🔗  حساباته", value: socials.join("  •  ") || "—" }
    ],
    footer: { text: "77 Community  •  Applications" }, timestamp: new Date().toISOString()
  };
  try {
    const r = await fetch(hook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: "77 Applications", content: "📥 **طلب جديد وصل!**", embeds: [embed], allowed_mentions: { parse: [] } }) });
    if (!r.ok) return res.status(502).end(JSON.stringify({ error: "تعذر الإرسال إلى الديسكورد" }));
    res.status(200).end('{"ok":true}');
  } catch (e) { res.status(502).end(JSON.stringify({ error: "تعذر الإرسال" })); }
};
