77 COMMUNITY - deploy
SITE (Vercel): upload this folder / run `npx vercel`. api/kick.js = live Kick data + clips, api/top.js = chat leaderboard proxy.
 Env (optional): KICK_CHANNELS, KICK_CLIENT_ID, KICK_CLIENT_SECRET, COLLECTOR_URL
CHAT LEADERBOARD: run collector/collector.js on any always-on host (Node 22+): `node collector.js`. It counts chat messages + gifted subs from when it starts.
 Put its public URL in Vercel env COLLECTOR_URL (e.g. https://my-collector.up.railway.app). Check /api/top.
Edit streamers, donation links, members: "EDIT HERE" block in index.html.
