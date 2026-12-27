// Kick chat collector for the 77 community. Needs Node 22+ (built-in WebSocket/fetch). Run: node collector.js
// Counts chat messages + gifted subs per user on your channels, serves GET /top. Run it on any always-on host (VPS, Railway, Render...).
const fs = require("fs"), http = require("http");
const SLUGS = (process.env.CHANNELS || "a20z,xlooka,l7ih,iua11,i7vw3").split(",").map(s => s.trim().toLowerCase());
const FIXED = Object.fromEntries((process.env.CHATROOMS || "").split(",").filter(Boolean).map(x => x.split(":"))); // optional slug:chatroomId
const FILE = process.env.DATA_FILE || "data.json";
const PUSHER = "wss://ws-us2.pusher.com/app/32cbd69e4b950bf97679?protocol=7&client=js&version=8.4.0&flash=false";
let db = { since: Date.now(), users: {} };
try { db = JSON.parse(fs.readFileSync(FILE, "utf8")); } catch (e) {}
const bump = (u, k, n = 1) => { if (!u) return; const o = db.users[u] || (db.users[u] = { m: 0, g: 0 }); o[k] += n; };
setInterval(() => fs.writeFile(FILE, JSON.stringify(db), () => {}), 30000);

async function chatroomId(slug) {
  if (FIXED[slug]) return FIXED[slug];
  const r = await fetch("https://kick.com/api/v2/channels/" + slug, { headers: { "user-agent": "Mozilla/5.0", accept: "application/json" } });
  const j = await r.json(); return j.chatroom && j.chatroom.id;
}
async function watch(slug) {
  let id; try { id = await chatroomId(slug); } catch (e) {}
  if (!id) { console.log(slug, "chatroom id not found (set CHATROOMS=slug:id), retry in 60s"); return setTimeout(() => watch(slug), 60000); }
  const ws = new WebSocket(PUSHER);
  ws.onopen = () => { ws.send(JSON.stringify({ event: "pusher:subscribe", data: { auth: "", channel: "chatrooms." + id + ".v2" } })); console.log("watching", slug, id); };
  ws.onmessage = ev => {
    let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (m.event === "pusher:ping") return ws.send(JSON.stringify({ event: "pusher:pong", data: {} }));
    let d; try { d = typeof m.data === "string" ? JSON.parse(m.data) : m.data; } catch (e) { return; }
    if (/ChatMessageEvent$/.test(m.event)) bump(d.sender && d.sender.username, "m");
    else if (/GiftedSubscriptionsEvent$/.test(m.event)) bump(d.gifter_username, "g", (d.gifted_usernames || []).length || 1);
  };
  ws.onclose = () => setTimeout(() => watch(slug), 5000);
  ws.onerror = () => {};
}
SLUGS.forEach(watch);
http.createServer((req, res) => {
  res.setHeader("access-control-allow-origin", "*"); res.setHeader("content-type", "application/json");
  const top = Object.entries(db.users).map(([u, o]) => ({ u, m: o.m, g: o.g })).sort((a, b) => (b.m + b.g * 20) - (a.m + a.g * 20)).slice(0, 20);
  res.end(JSON.stringify({ top, since: db.since }));
}).listen(process.env.PORT || 8787, () => console.log("collector up"));
