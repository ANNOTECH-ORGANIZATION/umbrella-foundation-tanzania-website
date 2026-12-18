-- Website content edited in /admin/ (docs/12-admin.md). Safe to run again.
-- `data` is what the admin last saved; `published` is what the website shows (NULL = not on
-- the website). Publish copies data to published and rebuilds the site.
CREATE TABLE IF NOT EXISTS content (
  id           TEXT PRIMARY KEY,
  type         TEXT NOT NULL,
  data         TEXT NOT NULL,
  published    TEXT,
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL,
  updated_by   TEXT NOT NULL,
  published_at INTEGER,
  published_by TEXT
);
CREATE INDEX IF NOT EXISTS content_type ON content(type);
