"""SQLite storage for pets.

SqlitePetRepository implements the same PetRepository interface as
JsonPetRepository, so the service and the game rules do not change when the
storage does. The table layout lives in schema.sql next to this file.
"""

from __future__ import annotations

import os
import sqlite3
import threading
from contextlib import closing
from pathlib import Path

from domain import Pet
from repository import PetRepository

DIRECTORY = Path(__file__).resolve().parent
SCHEMA_PATH = DIRECTORY / "schema.sql"

# Columns every database must have. Used to detect a file created by an older,
# incompatible schema (CREATE TABLE IF NOT EXISTS never alters an existing table).
REQUIRED_COLUMNS = frozenset(
    {
        "id",
        "owner_id",
        "name",
        "happiness",
        "saturation",
        "energy",
        "created_at",
        "updated_at",
        "is_alive",
        "cause_of_death",
        "died_at",
    }
)

SLEEP_COLUMNS = {
    "sleep_started_at": "TEXT",
    "sleep_ends_at": "TEXT",
    "sleep_initial_energy": "REAL",
    "sleep_initial_saturation": "REAL",
}

UPSERT_SQL = """
    INSERT INTO pets (
        id, owner_id, name, happiness, saturation, energy,
        created_at, updated_at, is_alive, cause_of_death, died_at,
        sleep_started_at, sleep_ends_at, sleep_initial_energy, sleep_initial_saturation
    )
    VALUES (
        :id, :owner_id, :name, :happiness, :saturation, :energy,
        :created_at, :updated_at, :is_alive, :cause_of_death, :died_at,
        :sleep_started_at, :sleep_ends_at, :sleep_initial_energy, :sleep_initial_saturation
    )
    ON CONFLICT(id) DO UPDATE SET
        owner_id       = excluded.owner_id,
        name           = excluded.name,
        happiness      = excluded.happiness,
        saturation     = excluded.saturation,
        energy         = excluded.energy,
        created_at     = excluded.created_at,
        updated_at     = excluded.updated_at,
        is_alive       = excluded.is_alive,
        cause_of_death = excluded.cause_of_death,
        died_at        = excluded.died_at,
        sleep_started_at = excluded.sleep_started_at,
        sleep_ends_at = excluded.sleep_ends_at,
        sleep_initial_energy = excluded.sleep_initial_energy,
        sleep_initial_saturation = excluded.sleep_initial_saturation
"""


class IncompatibleSchemaError(RuntimeError):
    """The database file was created by an older schema."""


def default_db_path() -> Path:
    """DB_PATH from the environment, read at call time, or a file next to this module."""

    override = os.environ.get("DB_PATH")
    if override:
        return Path(override)
    return DIRECTORY / "tamagotchi.db"


class SqlitePetRepository(PetRepository):
    """Stores each pet as one row in the pets table.

    A new connection is opened per operation; SQLite handles locking between
    threads and processes. The schema is created lazily on first use, so
    constructing the repository never touches the disk.
    """

    def __init__(self, path: Path | str) -> None:
        self.path = Path(path)
        self._schema_ready = False
        self._schema_lock = threading.Lock()

    # PetRepository interface

    def save(self, pet: Pet) -> None:
        self.save_many([pet])

    def save_many(self, pets: list[Pet]) -> None:
        if not pets:
            return
        rows = [pet_to_row(pet) for pet in pets]
        with closing(self._connect()) as connection, connection:
            # "with connection" is one transaction: all rows are saved or none.
            connection.executemany(UPSERT_SQL, rows)

    def get(self, pet_id: str) -> Pet | None:
        with closing(self._connect()) as connection:
            row = connection.execute(
                "SELECT * FROM pets WHERE id = ?",
                (str(pet_id),),
            ).fetchone()
        return row_to_pet(row) if row is not None else None

    def list_all(self, owner_id: str | None = None) -> list[Pet]:
        with closing(self._connect()) as connection:
            if owner_id is None:
                rows = connection.execute("SELECT * FROM pets").fetchall()
            else:
                rows = connection.execute(
                    "SELECT * FROM pets WHERE owner_id = ?",
                    (owner_id,),
                ).fetchall()
        pets = [row_to_pet(row) for row in rows]
        # Same order as JsonPetRepository: compare real datetimes, not strings.
        pets.sort(key=lambda pet: (pet.created_at, pet.id))
        return pets

    def delete(self, pet_id: str) -> bool:
        with closing(self._connect()) as connection, connection:
            cursor = connection.execute(
                "DELETE FROM pets WHERE id = ?",
                (str(pet_id),),
            )
        return cursor.rowcount > 0

    def ping(self) -> None:
        with closing(self._connect()) as connection:
            connection.execute("SELECT 1").fetchone()

    # Internals

    def _connect(self) -> sqlite3.Connection:
        self._ensure_schema()
        return self._open()

    def _open(self) -> sqlite3.Connection:
        connection = sqlite3.connect(self.path, timeout=10)
        connection.execute("PRAGMA journal_mode=WAL")
        connection.row_factory = sqlite3.Row
        return connection

    def _ensure_schema(self) -> None:
        if self._schema_ready:
            return
        with self._schema_lock:
            if self._schema_ready:
                return
            self.path.parent.mkdir(parents=True, exist_ok=True)
            with closing(self._open()) as connection:
                connection.execute("BEGIN IMMEDIATE")
                columns = {
                    row["name"]
                    for row in connection.execute("PRAGMA table_info(pets)")
                }
                if columns:
                    missing = REQUIRED_COLUMNS - columns
                    if missing:
                        raise IncompatibleSchemaError(
                            f"{self.path} was created by an older schema "
                            f"(missing columns: {', '.join(sorted(missing))}). "
                            "Delete the file or migrate it."
                        )
                    for name, kind in SLEEP_COLUMNS.items():
                        if name not in columns:
                            connection.execute(
                                f"ALTER TABLE pets ADD COLUMN {name} {kind}"
                            )
                connection.commit()
                connection.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))
            self._schema_ready = True


def pet_to_row(pet: Pet) -> dict:
    data = pet.to_dict()
    return {
        **{key: data[key] for key in SLEEP_COLUMNS},
        "id": data["id"],
        "owner_id": data["owner_id"],
        "name": data["name"],
        "happiness": data["stats"]["happiness"],
        "saturation": data["stats"]["saturation"],
        "energy": data["stats"]["energy"],
        "created_at": data["created_at"],
        "updated_at": data["updated_at"],
        "is_alive": 1 if data["is_alive"] else 0,
        "cause_of_death": data["cause_of_death"],
        "died_at": data["died_at"],
    }


def row_to_pet(row: sqlite3.Row) -> Pet:
    return Pet.from_dict(
        {
            **{key: row[key] for key in SLEEP_COLUMNS},
            "id": row["id"],
            "owner_id": row["owner_id"],
            "name": row["name"],
            "stats": {
                "happiness": row["happiness"],
                "saturation": row["saturation"],
                "energy": row["energy"],
            },
            "created_at": row["created_at"],
            "updated_at": row["updated_at"],
            "is_alive": bool(row["is_alive"]),
            "cause_of_death": row["cause_of_death"],
            "died_at": row["died_at"],
        }
    )
