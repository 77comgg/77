// Copies the static site to dist/ and fills in the real site URL (needed for Discord/WhatsApp preview images).
const fs = require("fs");
const origin = process.env.SITE_URL || ("https://" + (process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || "localhost"));
fs.rmSync("dist", { recursive: true, force: true }); fs.mkdirSync("dist");
for (const f of ["index.html", "admin.html"]) fs.writeFileSync("dist/" + f, fs.readFileSync(f, "utf8").split("__ORIGIN__").join(origin.replace(/\/$/, "")));
fs.copyFileSync("og.jpg", "dist/og.jpg"); fs.copyFileSync("logo.png", "dist/logo.png");
console.log("built for", origin);
