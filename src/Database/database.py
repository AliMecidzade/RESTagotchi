import os
import sqlite3
from pathlib import Path

DIRECTORY = Path(__file__).resolve().parent

DB_PATH = Path(
    os.getenv("DB_PATH", str(DIRECTORY / "tamagotchi.db"))
)


def get_connection() -> sqlite3.Connection:
    """Open a connection to the SQLite database."""
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def init_db() -> None:
    """Initialize the database using the SQL schema."""
    connection = get_connection()

    try:
        with open(DIRECTORY / "schema.sql", "r", encoding="utf-8") as file:
            schema = file.read()

        connection.executescript(schema)
        connection.commit()

    finally:
        connection.close()


def create_pet(name: str) -> int:
    """Create a new pet with default statistics and return its ID."""
    connection = get_connection()

    try:
        cursor = connection.cursor()
        cursor.execute(
            """
            INSERT INTO pets (name) VALUES (?)
            """,
            (name,)
        )

        connection.commit()
        pet_id = cursor.lastrowid
        return pet_id

    finally:
        connection.close()


def get_pet(pet_id: int) -> sqlite3.Row | None:
    """Return a pet by ID, or None if it does not exist."""
    connection = get_connection()

    try:
        cursor = connection.cursor()
        cursor.execute(
            """
            SELECT * FROM pets WHERE id = ?
            """,
            (pet_id,)
        )

        pet = cursor.fetchone()
        return pet

    finally:
        connection.close()


def update_pet(
    pet_id: int,
    hunger: int,
    happiness: int,
    energy: int
) -> bool:
    """Update pet statistics and timestamp.

    Return True if the pet was found, otherwise False.
    Raise sqlite3.IntegrityError if database constraints are violated.
    """
    connection = get_connection()

    try:
        cursor = connection.cursor()
        cursor.execute(
            """
            UPDATE pets
            SET hunger = ?,
                happiness = ?,
                energy = ?,
                last_updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
            """,
            (hunger, happiness, energy, pet_id)
        )

        connection.commit()
        return cursor.rowcount > 0

    finally:
        connection.close()


def delete_pet(pet_id: int) -> bool:
    """Delete a pet by ID and return whether it was deleted."""
    connection = get_connection()

    try:
        cursor = connection.cursor()
        cursor.execute(
            """
            DELETE FROM pets WHERE id = ?
            """,
            (pet_id,)
        )

        connection.commit()
        return cursor.rowcount > 0

    finally:
        connection.close()