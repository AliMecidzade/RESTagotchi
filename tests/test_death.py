import json
from datetime import UTC, datetime, timedelta

import pytest

from app import create_app
from domain import Pet, PetStats
from repository import JsonPetRepository


def test_neglect_kills_by_hunger_and_then_time_stops(make_client, clock):
    now = clock.now()
    pet = Pet("hungry", "Hungry", PetStats(saturation=30), now, now)
    client = make_client([pet])

    clock.advance(minutes=35)
    still_alive = client.get(f"/api/pets/{pet.id}").get_json()
    assert still_alive["is_alive"] is True
    assert still_alive["stats"]["saturation"] == 0.8

    clock.advance(minutes=1)
    dead = client.get(f"/api/pets/{pet.id}").get_json()
    assert dead["is_alive"] is False
    assert dead["cause_of_death"] == "hunger"
    assert dead["stats"] == {"happiness": 44, "saturation": 0, "energy": 44}
    assert dead["died_at"] == dead["updated_at"]

    clock.advance(hours=5)
    later = client.get(f"/api/pets/{pet.id}").get_json()
    assert later["stats"] == dead["stats"]
    assert later["died_at"] == dead["died_at"]
    assert later["updated_at"] == dead["updated_at"]

    refused = client.post(f"/api/pets/{pet.id}/actions/play")
    assert refused.status_code == 409
    body = refused.get_json()
    assert body["error"] == "Pet is dead"
    assert body["cause_of_death"] == "hunger"
    assert body["pet"]["stats"] == dead["stats"]


def test_play_can_kill_from_exhaustion(make_client, clock):
    now = clock.now()
    pet = Pet("gamer", "Gamer", PetStats(happiness=50, saturation=100, energy=40), now, now)
    client = make_client(pets=[pet])

    for _ in range(3):
        response = client.post("/api/pets/gamer/actions/play")
        assert response.status_code == 200
        assert response.get_json()["is_alive"] is True

    killing = client.post("/api/pets/gamer/actions/play")
    assert killing.status_code == 200
    body = killing.get_json()
    assert body["is_alive"] is False
    assert body["cause_of_death"] == "fatigue"
    assert body["stats"]["energy"] == 0
    assert body["stats"]["saturation"] == 60

    assert client.post("/api/pets/gamer/actions/sleep").status_code == 409
    assert client.post("/api/pets/gamer/actions/unknown").status_code == 409


def test_sleeping_while_starving_kills(make_client, clock):
    now = clock.now()
    pet = Pet("sleepy", "Sleepy", PetStats(happiness=50, saturation=5, energy=60), now, now)
    client = make_client(pets=[pet])

    response = client.post("/api/pets/sleepy/actions/sleep")
    assert response.status_code == 200
    assert response.get_json()["is_sleeping"]
    clock.advance(minutes=30)
    body = client.get("/api/pets/sleepy").get_json()
    assert body["died_at"] == (now + timedelta(minutes=25)).isoformat()
    assert body["is_alive"] is False
    assert body["cause_of_death"] == "hunger"
    assert body["stats"]["saturation"] == 0
    assert body["stats"]["energy"] == pytest.approx(76.7)


def test_a_miserable_meal_kills_from_boredom(make_client, clock):
    now = clock.now()
    pet = Pet("sad", "Sad", PetStats(happiness=10, saturation=100, energy=100), now, now)
    client = make_client(pets=[pet])

    response = client.post("/api/pets/sad/actions/eat", json={"file": "setup.exe"})
    assert response.status_code == 200
    body = response.get_json()
    assert body["meal"]["kind"] == "program"
    assert body["is_alive"] is False
    assert body["cause_of_death"] == "boredom"
    assert body["stats"]["happiness"] == 0
    assert body["stats"]["energy"] == 84

    again = client.post("/api/pets/sad/actions/eat", json={"file": "notes.txt"})
    assert again.status_code == 409
    assert again.get_json()["pet"]["stats"]["happiness"] == 0


def test_the_stat_that_hits_first_is_the_cause(make_client, clock):
    now = clock.now()
    pet = Pet("tired", "Tired", PetStats(happiness=50, saturation=90, energy=2), now, now)
    client = make_client(pets=[pet])

    clock.advance(minutes=10)
    body = client.get("/api/pets/tired").get_json()
    assert body["cause_of_death"] == "fatigue"
    assert body["stats"] == {"happiness": 48, "saturation": 88.3, "energy": 0}
    assert body["died_at"] == (now + timedelta(minutes=2)).isoformat()


def test_boredom_from_being_left_alone(make_client, clock):
    now = clock.now()
    pet = Pet("lonely", "Lonely", PetStats(happiness=5, saturation=100, energy=100), now, now)
    client = make_client(pets=[pet])

    clock.advance(minutes=30)
    body = client.get("/api/pets/lonely").get_json()
    assert body["cause_of_death"] == "boredom"
    assert body["stats"] == {"happiness": 0, "saturation": 95.8, "energy": 95}
    assert body["died_at"] == (now + timedelta(minutes=5)).isoformat()


def test_time_can_kill_before_an_action_lands(make_client, clock):
    now = clock.now()
    pet = Pet("hungry", "Hungry", PetStats(happiness=80, saturation=1, energy=80), now, now)
    client = make_client(pets=[pet])

    clock.advance(seconds=72)
    refused = client.post("/api/pets/hungry/actions/play")
    assert refused.status_code == 409
    stats = refused.get_json()["pet"]["stats"]
    assert stats["saturation"] == 0
    assert stats["happiness"] == 78.8
    assert refused.get_json()["cause_of_death"] == "hunger"


def test_old_saves_without_life_fields_stay_alive(tmp_path, clock):
    now = datetime(2026, 11, 28, tzinfo=UTC)
    path = tmp_path / "pets.json"
    path.write_text(
        json.dumps(
            {
                "legacy": {
                    "id": "legacy",
                    "name": "Old",
                    "stats": {"happiness": 80, "saturation": 70, "energy": 80},
                    "created_at": now.isoformat(),
                    "updated_at": now.isoformat(),
                }
            }
        ),
        encoding="utf-8",
    )
    client = create_app(
        JsonPetRepository(path),
        clock=clock,
        frontend_dir=tmp_path / "no-frontend",
    ).test_client()
    body = client.get("/api/pets/legacy").get_json()
    assert body["is_alive"] is True
    assert body["cause_of_death"] is None
    assert body["died_at"] is None
    assert body["stats"]["saturation"] == 70
