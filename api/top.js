// GET /api/top -> chat leaderboard served by collector/collector.js (set COLLECTOR_URL in Vercel env)
module.exports = async (req, res) => {
  res.setHeader("cache-control", "s-maxage=30, stale-while-revalidate=120");
  const u = process.env.COLLECTOR_URL;
  if (!u) return res.status(200).json({ top: [] });
  try { const r = await fetch(u.replace(/\/$/, "") + "/top"); res.status(200).json(await r.json()); }
  catch (e) { res.status(200).json({ top: [] }); }
};
