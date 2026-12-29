77 COMMUNITY - deploy on Vercel
1) Upload this folder to GitHub (or `npx vercel`). vercel.json runs build.js, which fills in your real URL for Discord/WhatsApp previews (og.jpg).
2) Storage (needed for admin + stats): in Vercel -> Storage add "Upstash Redis" (free). It adds KV_REST_API_URL / KV_REST_API_TOKEN automatically.
3) Env vars: DISCORD_WEBHOOK_URL (Discord channel webhook for streamer applications - keep it secret, never put it in the HTML), ADMIN_PASSWORD (required for /admin.html), optional SITE_URL (custom domain, e.g. https://77.example.com), KICK_CLIENT_ID/SECRET, COLLECTOR_URL.
4) /admin.html : streamers, members/roles, events (show/hide), discord link, streamer-of-the-month pin, stats viewer.
5) Analytics for "streamer of the month": every call to /api/kick records a sample. For accurate numbers, ping https://YOURSITE/api/kick every 5 minutes with a free service (cron-job.org / UptimeRobot).
6) Chat leaderboard: run collector/collector.js on an always-on host (Node 22+) and set COLLECTOR_URL.
7) Share preview: edit og.jpg if you want a different image (1200x630).

TROUBLESHOOTING
- Admin says "storage not configured": Vercel > Storage > create/connect Upstash Redis to THIS project, then Redeploy. Any variable prefix works now.
- A streamer shows offline while live: open https://YOURSITE/api/kick?debug=1 . "channel:403" means Kick blocks server requests -> create a Kick developer app (kick.com > Settings > Developer) and set KICK_CLIENT_ID + KICK_CLIENT_SECRET in Vercel, then Redeploy. "channel:404" means the Kick slug is wrong.
