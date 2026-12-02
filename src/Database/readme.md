# Database Module - RESTagotchi

SQLite storage for pets. This is the app's default storage.

## Files

| File | Role |
|---|---|
| `schema.sql` | Table layout and the rules the database enforces (types, ranges, death consistency). |
| `database.py` | `SqlitePetRepository`: saves and loads domain `Pet` objects using that table. |
| `tamagotchi.db` | The data itself. Created automatically on first use and ignored by Git. |

## How it fits

`SqlitePetRepository` implements the same `PetRepository` interface as
`JsonPetRepository` (see `src/repository.py`), so `PetService` and the game
rules in `domain.py` don't know which storage is in use.

The domain owns the rules: default stats, clamping, timestamps (from the
injected `Clock`), and death. The database only stores those values and
rejects impossible rows, for example a stat outside 0-100 or a dead pet
without a cause of death.

## Schema

| Column | Type | Notes |
|---|---|---|
| `id` | TEXT | uuid4 hex, primary key |
| `name` | TEXT | 1-30 characters |
| `happiness` | REAL | 0-100, 0 = bored to death |
| `saturation` | REAL | 0-100, 0 = starved to death (cause `hunger`) |
| `energy` | REAL | 0-100, 0 = exhausted to death (cause `fatigue`) |
| `created_at`, `updated_at` | TEXT | ISO-8601 with a UTC offset |
| `is_alive` | INTEGER | 1 or 0 |
| `cause_of_death` | TEXT | `hunger`, `fatigue`, `boredom`, or NULL |
| `died_at` | TEXT | ISO-8601 or NULL |

## Configuration

| Variable | Default | Meaning |
|---|---|---|
| `RESTAGOTCHI_STORAGE` | `sqlite` | `sqlite` or `json` |
| `DB_PATH` | `src/Database/tamagotchi.db` | Location of the SQLite file. Missing folders are created. |

Docker example with a persistent volume:

```text
docker run -p 5000:5000 -v restagotchi-data:/data -e DB_PATH=/data/tamagotchi.db ghcr.io/alimecidzade/restagotchi
```

## Usage

```python
from Database.database import SqlitePetRepository
from domain import Clock, Pet

repo = SqlitePetRepository("pets.db")
pet = Pet.create("Tama", Clock().now())
repo.save(pet)
loaded = repo.get(pet.id)
```

## Schema changes

`CREATE TABLE IF NOT EXISTS` never changes an existing table. If you open a
file created by an older schema, the repository raises `IncompatibleSchemaError`.
For now, delete the file. Once real data needs to be kept, add numbered
migrations (tracked with `PRAGMA user_version`).

## Tests

`tests/test_database.py` covers:
- the same storage tests run against both JSON and SQLite,
- the database rules (ranges, names, death consistency, primary key),
- all-or-nothing saves, an existing old-schema file, restarts,
- the full API running on SQLite.

```text
pytest tests/test_database.py -v
```
