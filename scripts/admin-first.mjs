/**
 * Creates an admin account with a one-time password (for the very first admin; after that,
 * admins add each other on the Admins page).
 *
 *   pnpm admin:first you@example.org "Your Name"           prints SQL to paste in the D1 console
 *   pnpm admin:first you@example.org "Your Name" --local    adds it to the local test database
 *
 * The one-time password is printed once, here. It must be changed at the first login.
 */
import { execFileSync } from "node:child_process";
import { writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hashPassword, oneTimePassword } from "../functions/_lib/password.ts";

const [email, name] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const local = process.argv.includes("--local");
if (!email || !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email) || !name) {
  console.error('Usage: pnpm admin:first you@example.org "Your Name" [--local]');
  process.exit(1);
}

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const otp = oneTimePassword();
const sql =
  `INSERT INTO admins (email, name, password_hash, must_change, created_at, created_by) VALUES ` +
  `(${q(email.toLowerCase())}, ${q(name)}, ${q(await hashPassword(otp))}, 1, ${Date.now()}, 'setup');`;

if (local) {
  const dir = mkdtempSync(join(tmpdir(), "admin-"));
  const file = join(dir, "first-admin.sql");
  writeFileSync(file, sql);
  try {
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
        file,
      ],
      {
        stdio: "ignore",
        env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
        shell: process.platform === "win32",
      },
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  console.log(`Added ${email} to the local test database.`);
} else {
  console.log("Paste this into Cloudflare → D1 → umbrella-admin → Console, and run it:\n");
  console.log(sql + "\n");
}
console.log(`One-time password for ${email}: ${otp}`);
console.log("It is shown only now. Log in at /admin/ and choose your own password.");
