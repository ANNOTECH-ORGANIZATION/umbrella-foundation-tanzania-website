-- Admin accounts for /admin/ (docs/12-admin.md). Applied with:
--   pnpm admin:setup   (safe to run again: everything is "IF NOT EXISTS")

CREATE TABLE IF NOT EXISTS admins (
  id            INTEGER PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name          TEXT NOT NULL,
  password_hash TEXT NOT NULL,           -- pbkdf2-sha256$<iterations>$<salt>$<hash>
  must_change   INTEGER NOT NULL DEFAULT 1, -- 1 while the password is a one-time password
  failed_count  INTEGER NOT NULL DEFAULT 0,
  locked_until  INTEGER NOT NULL DEFAULT 0, -- unix ms
  created_at    INTEGER NOT NULL,
  created_by    TEXT NOT NULL
);

-- Only a SHA-256 of the session token is stored: a copy of this table cannot log anyone in.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash  TEXT PRIMARY KEY,
  admin_id    INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  created_at  INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_admin ON sessions(admin_id);

-- Failed logins per network address, to slow down guessing across many accounts.
CREATE TABLE IF NOT EXISTS login_failures (
  ip  TEXT NOT NULL,
  at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS login_failures_ip ON login_failures(ip, at);

-- Who did what, shown on the Admins page.
CREATE TABLE IF NOT EXISTS audit (
  id     INTEGER PRIMARY KEY,
  at     INTEGER NOT NULL,
  actor  TEXT NOT NULL,
  action TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT ''
);
