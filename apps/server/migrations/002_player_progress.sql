-- One saved progress snapshot per player (the @civic/shared ProgressSnapshot as JSONB),
-- plus achievements as rows so they can be queried and timestamped.

CREATE TABLE player_progress (
  user_id INTEGER PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
  data JSONB NOT NULL,
  -- Optimistic concurrency: a save must name the version it was based on.
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX player_progress_xp_idx ON player_progress (xp DESC);

CREATE TABLE player_achievements (
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  achievement_id TEXT NOT NULL,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, achievement_id)
);
