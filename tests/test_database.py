import os
import sqlite3
import sys
from contextlib import closing
from datetime import datetime, timedelta, timezone

import pytest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../src")))

from app import create_app, default_repository
from Database.database import IncompatibleSchemaError, SqlitePetRepository
from domain import Clock, Pet, PetStats
from repository import JsonPetRepository

NOW = datetime(2026, 11, 28, tzinfo=timezone.utc)


class ManualClock(Clock):
    def __init__(self):
        self.current = NOW

    def now(self):
        return self.current

    def advance(self, **kwargs):
        self.current += timedelta(**kwargs)


def make_repository(kind, tmp_path):
    if kind == "json":
        return JsonPetRepository(tmp_path / "pets.json")
    return SqlitePetRepository(tmp_path / "pets.db")


# ---------------------------------------------------------------------------
# Contract tests: every PetRepository must pass these, whatever the storage.
# ---------------------------------------------------------------------------


@pytest.fixture(params=["json", "sqlite"])
def repo(request, tmp_path):
    return make_repository(request.param, tmp_path)


def test_round_trip_keeps_every_field(repo):
    pet = Pet.create("Clippy", NOW)
    pet.stats = PetStats(happiness=12.345, saturation=67.891, energy=0.5)
    repo.save(pet)
    assert repo.get(pet.id).to_dict() == pet.to_dict()


def test_round_trip_keeps_death(repo):
    pet = Pet.create("Clippy", NOW)
    pet.die("boredom", NOW + timedelta(minutes=3))
    repo.save(pet)
    loaded = repo.get(pet.id)
    assert loaded.is_alive is False
    assert loaded.cause_of_death == "boredom"
    assert loaded.died_at == NOW + timedelta(minutes=3)
    assert loaded.to_dict() == pet.to_dict()


def test_loaded_datetimes_are_timezone_aware(repo):
    pet = Pet.create("Clippy", NOW)
    repo.save(pet)
    loaded = repo.get(pet.id)
    assert loaded.created_at.tzinfo is not None
    assert loaded.updated_at.tzinfo is not None


def test_missing_pet_returns_none(repo):
    assert repo.get("does-not-exist") is None


def test_saving_twice_updates_instead_of_duplicating(repo):
    pet = Pet.create("Clippy", NOW)
    repo.save(pet)
    pet.stats.saturation = 77.5
    pet.updated_at = NOW + timedelta(minutes=1)
    repo.save(pet)
    assert len(repo.list_all()) == 1
    loaded = repo.get(pet.id)
    assert loaded.stats.saturation == 77.5
    assert loaded.updated_at == NOW + timedelta(minutes=1)


def test_list_all_is_ordered_by_creation(repo):
    late = Pet.create("Late", NOW + timedelta(hours=1))
    early = Pet.create("Early", NOW)
    repo.save_many([late, early])
    assert [pet.name for pet in repo.list_all()] == ["Early", "Late"]


def test_save_many_with_nothing_is_a_no_op(repo):
    repo.save_many([])
    assert repo.list_all() == []


@pytest.mark.parametrize("kind", ["json", "sqlite"])
def test_data_survives_a_new_repository_instance(kind, tmp_path):
    first = make_repository(kind, tmp_path)
    pet = Pet.create("Clippy", NOW)
    first.save(pet)
    second = make_repository(kind, tmp_path)
    assert second.get(pet.id).to_dict() == pet.to_dict()


# ---------------------------------------------------------------------------
# SQLite-specific behaviour: schema, constraints, transactions.
# ---------------------------------------------------------------------------


@pytest.fixture
def sqlite_repo(tmp_path):
    return SqlitePetRepository(tmp_path / "pets.db")


def insert_raw(repo, **overrides):
    """Bypass the domain and write a row directly, to test the DB's own rules."""

    row = {
        "id": "raw",
        "name": "Raw",
        "happiness": 50,
        "saturation": 50,
        "energy": 50,
        "created_at": NOW.isoformat(),
        "updated_at": NOW.isoformat(),
        "is_alive": 1,
        "cause_of_death": None,
        "died_at": None,
    }
    row.update(overrides)
    repo.list_all()  # make sure the schema exists
    with closing(sqlite3.connect(repo.path)) as connection, connection:
        connection.execute(
            """
            INSERT INTO pets (id, name, happiness, saturation, energy, created_at,
                              updated_at, is_alive, cause_of_death, died_at)
            VALUES (:id, :name, :happiness, :saturation, :energy, :created_at,
                    :updated_at, :is_alive, :cause_of_death, :died_at)
            """,
            row,
        )


def test_constructing_does_not_touch_the_disk(tmp_path):
    path = tmp_path / "nested" / "pets.db"
    SqlitePetRepository(path)
    assert not path.exists()


def test_first_use_creates_parent_folders_and_table(tmp_path):
    path = tmp_path / "nested" / "dir" / "pets.db"
    SqlitePetRepository(path).list_all()
    assert path.exists()


def test_valid_raw_row_is_accepted(sqlite_repo):
    insert_raw(sqlite_repo)
    assert sqlite_repo.get("raw").name == "Raw"


@pytest.mark.parametrize(
    "overrides",
    [
        {"saturation": 150},
        {"happiness": -1},
        {"energy": 100.1},
        {"name": ""},
        {"name": "x" * 31},
        {"name": None},
        {"is_alive": 2},
        {"is_alive": 0},  # dead without a cause or time of death
        {"cause_of_death": "hunger"},  # alive but has a cause of death
        {"is_alive": 0, "cause_of_death": "old age", "died_at": NOW.isoformat()},
    ],
)
def test_database_rejects_impossible_rows(sqlite_repo, overrides):
    with pytest.raises(sqlite3.IntegrityError):
        insert_raw(sqlite_repo, **overrides)
    assert sqlite_repo.list_all() == []


def test_duplicate_id_is_rejected_by_primary_key(sqlite_repo):
    insert_raw(sqlite_repo)
    with pytest.raises(sqlite3.IntegrityError):
        insert_raw(sqlite_repo)


def test_save_many_is_all_or_nothing(sqlite_repo):
    good = Pet.create("Good", NOW)
    bad = Pet.create("Bad", NOW)
    bad.name = ""  # breaks the CHECK on name length
    with pytest.raises(sqlite3.IntegrityError):
        sqlite_repo.save_many([good, bad])
    assert sqlite_repo.get(good.id) is None


def test_delete(sqlite_repo):
    pet = Pet.create("Clippy", NOW)
    sqlite_repo.save(pet)
    assert sqlite_repo.delete(pet.id) is True
    assert sqlite_repo.get(pet.id) is None
    assert sqlite_repo.delete(pet.id) is False


def test_schema_setup_is_idempotent(tmp_path):
    path = tmp_path / "pets.db"
    pet = Pet.create("Clippy", NOW)
    SqlitePetRepository(path).save(pet)
    SqlitePetRepository(path).list_all()  # runs schema.sql again
    assert SqlitePetRepository(path).get(pet.id) is not None


def test_old_schema_file_gives_a_clear_error(tmp_path):
    path = tmp_path / "old.db"
    with closing(sqlite3.connect(path)) as connection, connection:
        connection.execute(
            "CREATE TABLE pets (id INTEGER PRIMARY KEY, name TEXT, hunger INTEGER,"
            " happiness INTEGER, energy INTEGER)"
        )
    with pytest.raises(IncompatibleSchemaError, match="saturation"):
        SqlitePetRepository(path).list_all()


# ---------------------------------------------------------------------------
# End to end: the real API running on SQLite.
# ---------------------------------------------------------------------------


def test_api_on_sqlite_survives_a_restart(tmp_path):
    clock = ManualClock()
    path = tmp_path / "pets.db"

    client = create_app(SqlitePetRepository(path), clock=clock).test_client()
    pet = client.post("/pets", json={"name": "Clippy"}).get_json()
    fed = client.post(f"/pets/{pet['id']}/actions/eat", json={"file": "notes.txt"})
    assert fed.status_code == 200
    assert fed.get_json()["stats"]["saturation"] == 80

    clock.advance(minutes=50)

    # A brand new app and repository on the same file, like a server restart.
    restarted = create_app(SqlitePetRepository(path), clock=clock).test_client()
    body = restarted.get(f"/pets/{pet['id']}").get_json()
    assert body["is_alive"] is False
    assert body["cause_of_death"] == "hunger"
    assert body["stats"]["saturation"] == 0

    listed = restarted.get("/pets").get_json()
    assert [p["id"] for p in listed] == [pet["id"]]
    assert restarted.post(f"/pets/{pet['id']}/actions/play").status_code == 409


def test_unknown_pet_is_404_on_sqlite(tmp_path):
    client = create_app(SqlitePetRepository(tmp_path / "pets.db"), clock=ManualClock()).test_client()
    assert client.get("/pets/nope").status_code == 404


# ---------------------------------------------------------------------------
# Storage selection from environment variables.
# ---------------------------------------------------------------------------


def test_sqlite_is_the_default_storage(tmp_path, monkeypatch):
    monkeypatch.delenv("RESTAGOTCHI_STORAGE", raising=False)
    monkeypatch.setenv("DB_PATH", str(tmp_path / "custom.db"))
    repository = default_repository()
    assert isinstance(repository, SqlitePetRepository)
    assert repository.path == tmp_path / "custom.db"


def test_json_storage_can_still_be_chosen(tmp_path, monkeypatch):
    monkeypatch.setenv("RESTAGOTCHI_STORAGE", "json")
    monkeypatch.setenv("RESTAGOTCHI_DATA", str(tmp_path / "pets.json"))
    assert isinstance(default_repository(), JsonPetRepository)


def test_unknown_storage_is_rejected(monkeypatch):
    monkeypatch.setenv("RESTAGOTCHI_STORAGE", "mongo")
    with pytest.raises(ValueError):
        default_repository()
