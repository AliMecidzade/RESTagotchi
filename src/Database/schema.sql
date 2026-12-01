-- RESTagotchi storage schema.
--
-- The columns mirror the domain Pet (src/domain.py). The domain owns the game
-- rules: default stats, clamping, timestamps from the injected Clock, and death.
-- The database only stores those values and refuses anything impossible.

CREATE TABLE IF NOT EXISTS pets (
    id              TEXT PRIMARY KEY,                     -- uuid4 hex from Pet.create
    name            TEXT NOT NULL
        CHECK (length(name) BETWEEN 1 AND 30),

    -- 0 is bored to death, 100 is happy.
    happiness       REAL NOT NULL
        CHECK (happiness BETWEEN 0 AND 100),
    -- 0 is full, 100 is starved to death.
    hunger          REAL NOT NULL
        CHECK (hunger BETWEEN 0 AND 100),
    -- 0 is rested, 100 is exhausted to death.
    fatigue         REAL NOT NULL
        CHECK (fatigue BETWEEN 0 AND 100),

    -- ISO-8601 strings with a UTC offset, written by the application Clock.
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL,

    is_alive        INTEGER NOT NULL DEFAULT 1
        CHECK (is_alive IN (0, 1)),
    cause_of_death  TEXT
        CHECK (cause_of_death IN ('hunger', 'fatigue', 'boredom')),
    died_at         TEXT,

    -- A living pet has no death details; a dead pet has both.
    CHECK (
        (is_alive = 1 AND cause_of_death IS NULL AND died_at IS NULL)
        OR
        (is_alive = 0 AND cause_of_death IS NOT NULL AND died_at IS NOT NULL)
    )
);
