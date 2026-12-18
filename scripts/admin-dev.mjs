/**
 * pnpm admin:dev — runs the website with the admin page locally (Windows, macOS, Linux):
 * applies migrations/*.sql to the local test database, then starts the local Cloudflare
 * runtime at http://localhost:8788/admin/. Run `pnpm build` first.
 */
import { execFileSync, spawn } from "node:child_process";
import { readdirSync, existsSync } from "node:fs";

if (!existsSync("dist/index.html")) {
  console.error("Run `pnpm build` first.");
  process.exit(1);
}
const env = { ...process.env, WRANGLER_SEND_METRICS: "false", WRANGLER_HIDE_BANNER: "true" };
const shell = process.platform === "win32";
for (const m of readdirSync("migrations")
  .filter((f) => f.endsWith(".sql"))
  .sort()) {
  execFileSync(
    "pnpm",
    [
      "exec",
      "wrangler",
      "d1",
      "execute",
      "umbrella-admin",
      "-c",
      "wrangler.dev.toml",
      "--local",
      "--file",
      `migrations/${m}`,
    ],
    {
      stdio: "ignore",
      env,
      shell,
    },
  );
  console.log(`Applied ${m}`);
}
console.log(
  'Admin page: http://localhost:8788/admin/  (first time: pnpm admin:first you@example.org "Your Name" --local)',
);
// The local content endpoint answers this token. To build the site from the local admin:
//   CONTENT_TOKEN=local-dev-content-token-0123456789 CONTENT_API_URL=http://localhost:8788/api/content pnpm build
const LOCAL_TOKEN = "local-dev-content-token-0123456789";
spawn(
  "pnpm",
  [
    "exec",
    "wrangler",
    "pages",
    "dev",
    "dist",
    "--d1",
    "DB=local-dev",
    "--r2",
    "MEDIA=local-media",
    "--binding",
    `CONTENT_TOKEN=${LOCAL_TOKEN}`,
    "--port",
    "8788",
  ],
  {
    stdio: "inherit",
    env,
    shell,
  },
).on("exit", (code) => process.exit(code ?? 0));
