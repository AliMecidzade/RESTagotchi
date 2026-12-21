-- RESTagotchi storage schema.
--
-- The columns mirror the domain Pet (src/domain.py). The domain owns the game
-- rules: default stats, clamping, timestamps from the injected Clock, and death.
-- The database only stores those values and refuses anything impossible.

CREATE TABLE IF NOT EXISTS pets (
    id              TEXT PRIMARY KEY,                     -- uuid4 hex from Pet.create
    owner_id        TEXT NOT NULL DEFAULT 'public'
        CHECK (length(owner_id) BETWEEN 1 AND 64),
    name            TEXT NOT NULL
        CHECK (length(name) BETWEEN 1 AND 30),

    -- 0 is bored to death, 100 is happy.
    happiness       REAL NOT NULL
        CHECK (happiness BETWEEN 0 AND 100),
    -- 100 is full, 0 is starved to death (cause: hunger).
    saturation      REAL NOT NULL
        CHECK (saturation BETWEEN 0 AND 100),
    -- 100 is full of energy, 0 is exhausted to death (cause: fatigue).
    energy          REAL NOT NULL
        CHECK (energy BETWEEN 0 AND 100),

    -- ISO-8601 strings with a UTC offset, written by the application Clock.
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL,

    is_alive        INTEGER NOT NULL DEFAULT 1
        CHECK (is_alive IN (0, 1)),
    cause_of_death  TEXT
        CHECK (cause_of_death IN ('hunger', 'fatigue', 'boredom')),
    died_at         TEXT,
    sleep_started_at TEXT,
    sleep_ends_at TEXT,
    sleep_initial_energy REAL,
    sleep_initial_saturation REAL,


    -- A living pet has no death details; a dead pet has both.
    CHECK (
        (is_alive = 1 AND cause_of_death IS NULL AND died_at IS NULL)
        OR
        (is_alive = 0 AND cause_of_death IS NOT NULL AND died_at IS NOT NULL)
    )
);

CREATE INDEX IF NOT EXISTS idx_pets_owner_id ON pets(owner_id);
