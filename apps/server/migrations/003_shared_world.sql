-- The shared neighbourhood: changes every player sees.

-- Trees planted in the park beds (spot ids from @civic/shared TREE_SPOTS).
CREATE TABLE world_trees (
  world_id   TEXT        NOT NULL DEFAULT 'thiru-nagar',
  spot_id    TEXT        NOT NULL,
  planted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Signed-in players who helped (guests are not recorded).
  planted_by INTEGER[]   NOT NULL DEFAULT '{}',
  PRIMARY KEY (world_id, spot_id)
);

-- Community challenges (definitions live in @civic/shared; rows hold progress).
CREATE TABLE community_challenges (
  id           TEXT        PRIMARY KEY,
  goal         INTEGER     NOT NULL CHECK (goal > 0),
  progress     INTEGER     NOT NULL DEFAULT 0 CHECK (progress >= 0),
  completed_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Each signed-in player's contributions, capped per challenge by the server.
CREATE TABLE challenge_contributions (
  challenge_id TEXT        NOT NULL REFERENCES community_challenges (id) ON DELETE CASCADE,
  user_id      INTEGER     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  amount       INTEGER     NOT NULL DEFAULT 0 CHECK (amount >= 0),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (challenge_id, user_id)
);
