import sqlite3
from contextlib import closing

import pytest

from app import create_app
from Database.database import SqlitePetRepository
from domain import PetStats, TimeDecay


def test_full_saturation_lasts_two_hours():
    stats = PetStats(saturation=100)
    TimeDecay().apply(stats, 119 * 60)
    assert stats.saturation == pytest.approx(100 / 120)
    TimeDecay().apply(stats, 60)
    assert stats.saturation == pytest.approx(0)


def test_early_wake(client, clock, create_pet):
    url = f"/api/pets/{create_pet()['id']}"
    start = client.post(url + "/actions/sleep").get_json()
    assert start["sleep_remaining_seconds"] == 3600
    assert start["stats"]["energy"] == 80
    clock.advance(minutes=15)
    for action in ("sleep", "play", "eat", "pet"):
        response = client.post(url + "/actions/" + action, json={"file": "a.txt"})
        assert response.status_code == 409
    for _ in range(2):
        assert client.get(url).get_json()["stats"]["energy"] == 85
    clock.advance(minutes=15)
    awake = client.post(url + "/actions/wake").get_json()
    assert not awake["is_sleeping"]
    assert awake["stats"] == {"energy": 90, "saturation": 64, "happiness": 80}
    clock.advance(minutes=1)
    assert client.get(url).get_json()["stats"]["energy"] == 89


@pytest.mark.parametrize("extra_minutes", [0, 10])
def test_sleep_across_restarts(tmp_path, clock, monkeypatch, extra_minutes):
    path = tmp_path / "pets.db"

    def restart():
        return create_app(SqlitePetRepository(path), clock=clock).test_client()

    client = restart()
    pet = client.post("/api/pets", json={"name": "Clippy"}).get_json()
    url = f"/api/pets/{pet['id']}"
    client.post(url + "/actions/sleep")
    clock.advance(minutes=30)
    monkeypatch.setenv("RESTAGOTCHI_SLEEP_DURATION_SECONDS", "30")
    mid = restart().get("/api/pets").get_json()[0]
    assert mid["sleep_remaining_seconds"] == 1800
    assert mid["stats"]["energy"] == 90
    clock.advance(minutes=30 + extra_minutes)
    client = restart()
    awake = client.get(url).get_json()
    assert not awake["is_sleeping"]
    assert awake["stats"]["energy"] == 100 - extra_minutes
    assert awake["stats"]["happiness"] == 80 - extra_minutes
    assert awake["stats"]["saturation"] == round(58 - extra_minutes * 100 / 120, 1)
    assert (
        client.post(url + "/actions/sleep").get_json()["sleep_remaining_seconds"] == 30
    )


def test_migrate_existing_pet(tmp_path, clock):
    path = tmp_path / "legacy.db"
    now = clock.now().isoformat()
    with closing(sqlite3.connect(path)) as db:
        db.execute("""CREATE TABLE pets (
            id TEXT PRIMARY KEY, owner_id TEXT, name TEXT, happiness REAL,
            saturation REAL, energy REAL, created_at TEXT, updated_at TEXT,
            is_alive INTEGER, cause_of_death TEXT, died_at TEXT)""")
        db.execute(
            """INSERT INTO pets VALUES
            ('old', 'public', 'Clippy', 40, 50, 60, ?, ?, 1, NULL, NULL)""",
            (now, now),
        )
        db.commit()
    for _ in range(2):
        pet = SqlitePetRepository(path).get("old")
        assert pet.name == "Clippy"
        assert pet.stats == PetStats(happiness=40, saturation=50, energy=60)
        assert pet.sleep is None
