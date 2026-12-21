// After `next build`: nothing a browser can download (.next/static) may mention a server secret,
// neither by variable name nor by value. Run with the sentinel values set at build time (see web.yml).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(process.cwd(), ".next", "static");
const NAMES = [
  "TURNSTILE_SECRET_KEY", "BREVO_API_KEY", "BREVO_SMTP_KEY",
  "DATABASE_URL", "NEON_AUTH_COOKIE_SECRET", // C2, C3
  "CRON_SECRET", // B2
  "VAPID_PRIVATE_KEY", // NF3
];
// C4: the browser-side Vercel Blob client ships its own (empty in the browser) lookup of this name, so only its VALUE
// is checked here; tests/auth/boundary.test.ts keeps our own client code from naming it.
const VALUE_ONLY = ["BLOB_READ_WRITE_TOKEN"];
const VALUES = [...NAMES, ...VALUE_ONLY].map((n) => process.env[n]).filter((v) => v && v.length >= 12);

function* walk(dir) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (/\.(js|css|html|json|map|txt)$/.test(n)) yield p;
  }
}

let scanned = 0;
const hits = [];
for (const file of walk(ROOT)) {
  const text = readFileSync(file, "utf8");
  scanned += 1;
  for (const needle of [...NAMES, ...VALUES]) if (text.includes(needle)) hits.push(`${file}: contains ${NAMES.includes(needle) ? needle : "a secret value"}`);
}
if (scanned === 0) {
  console.error("check-bundle-secrets: no client files found; did `next build` run?");
  process.exit(2);
}
if (hits.length) {
  console.error(hits.join("\n"));
  process.exit(1);
}
console.log(`check-bundle-secrets: ${scanned} client files clean (${NAMES.length} names, ${VALUES.length} values checked)`);
