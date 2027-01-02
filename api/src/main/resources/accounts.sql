CREATE TABLE IF NOT EXISTS roam_account (
  id VARCHAR(36) PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,
  salt VARCHAR(32) NOT NULL,
  verifier VARCHAR(64) NOT NULL,
  iterations INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS roam_entry (
  owner_id VARCHAR(36) NOT NULL REFERENCES roam_account(id) ON DELETE CASCADE,
  entry_key VARCHAR(128) NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY(owner_id, entry_key)
);
