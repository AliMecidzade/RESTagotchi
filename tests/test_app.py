from pathlib import Path

import pytest

from app import create_app, default_data_path, default_frontend_dir
from domain import MAX_PETS_PER_OWNER, Pet, PetStats
from repository import JsonPetRepository


def test_index_route(client):
    response = client.get("/")
    assert response.status_code == 200
    assert b"RESTagotchi API is ready!" in response.data


def test_api_index_route(client):
    response = client.get("/api")
    assert response.status_code == 200
    assert response.get_json()["status"] == "alive"


def test_health_route(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.get_json() == {"status": "ok"}


def test_default_data_path_fallback(monkeypatch):
    monkeypatch.delenv("RESTAGOTCHI_DATA", raising=False)
    assert default_data_path().name == "pets.json"
    assert isinstance(default_data_path(), Path)


def test_default_frontend_dir_env_and_fallback(monkeypatch, tmp_path):
    monkeypatch.delenv("FRONTEND_DIST", raising=False)
    assert default_frontend_dir().name == "static_frontend"
    monkeypatch.setenv("FRONTEND_DIST", str(tmp_path / "dist"))
    assert default_frontend_dir() == tmp_path / "dist"


def test_list_actions_returns_all_available_actions(client):
    response = client.get("/api/actions")
    assert response.status_code == 200
    actions = response.get_json()
    assert [a["name"] for a in actions] == ["eat", "play", "sleep", "wake", "pet"]
    eat_action = next(a for a in actions if a["name"] == "eat")
    assert "description" in eat_action


def test_create_pet_normalizes_name_and_sets_default_stats(client):
    response = client.post("/api/pets", json={"name": "   Clippy   Jr  "})
    assert response.status_code == 201
    data = response.get_json()
    assert data["name"] == "Clippy Jr"
    assert data["is_alive"] is True
    assert data["stats"] == {"happiness": 80.0, "saturation": 70.0, "energy": 80.0}


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"name": ""},
        {"name": "     "},
        {"name": "a" * 31},
        {"name": 12345},
        {"name": None},
    ],
)
def test_create_pet_rejects_invalid_names(client, payload):
    response = client.post("/api/pets", json=payload)
    assert response.status_code == 400
    assert "error" in response.get_json()


def test_create_pet_rejects_non_json_body(client):
    response = client.post("/api/pets", data="not a json", content_type="text/plain")
    assert response.status_code == 400
    assert "error" in response.get_json()


def test_rejects_oversized_payload_with_413(client):
    response = client.post("/api/pets", json={"name": "a" * (16 * 1024)})
    assert response.status_code == 413
    assert response.get_json() == {"error": "Payload too large"}


def test_security_headers_are_set(client):
    response = client.get("/api/health")
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["X-Frame-Options"] == "DENY"
    assert response.headers["Referrer-Policy"] == "no-referrer"
    assert "Permissions-Policy" in response.headers
    assert "Content-Security-Policy" in response.headers


def test_pet_response_does_not_leak_owner_id(create_pet):
    pet = create_pet("Clippy")
    assert "owner_id" not in pet


def test_rejects_oversized_filename(client, create_pet):
    pet = create_pet("Clippy")
    response = client.post(
        f"/api/pets/{pet['id']}/actions/eat",
        json={"file": "a" * 130 + ".txt"},
    )
    assert response.status_code == 400
    assert response.get_json()["error"] == "File name is too long"


def test_pet_limit_per_owner_returns_429(client):
    for index in range(MAX_PETS_PER_OWNER):
        created = client.post("/api/pets", json={"name": f"Pet {index}"})
        assert created.status_code == 201
    overflow = client.post("/api/pets", json={"name": "OneTooMany"})
    assert overflow.status_code == 429
    assert "Maximum" in overflow.get_json()["error"]


def test_rate_limit_returns_429(tmp_path, clock):
    limited = create_app(
        JsonPetRepository(tmp_path / "pets.json"),
        clock=clock,
        frontend_dir=tmp_path / "no-frontend",
        rate_limit=2,
    ).test_client()
    assert limited.get("/api/actions").status_code == 200
    assert limited.get("/api/actions").status_code == 200
    blocked = limited.get("/api/actions")
    assert blocked.status_code == 429
    assert blocked.get_json() == {"error": "Too many requests"}
    assert limited.get("/api/health").status_code == 200


def test_list_and_get_pets(client):
    assert client.get("/api/pets").get_json() == []

    first = client.post("/api/pets", json={"name": "First"}).get_json()
    client.post("/api/pets", json={"name": "Second"})

    all_pets = client.get("/api/pets").get_json()
    assert {p["name"] for p in all_pets} == {"First", "Second"}

    fetched = client.get(f"/api/pets/{first['id']}")
    assert fetched.status_code == 200
    assert fetched.get_json()["name"] == "First"


def test_get_unknown_pet_returns_404(client):
    response = client.get("/api/pets/non-existent-id")
    assert response.status_code == 404
    assert response.get_json()["error"] == "Pet not found"


def test_delete_pet_and_404(client, create_pet):
    pet = create_pet("Temporary")
    deleted = client.delete(f"/api/pets/{pet['id']}")
    assert deleted.status_code == 204
    assert deleted.data == b""
    assert client.get(f"/api/pets/{pet['id']}").status_code == 404
    assert client.delete(f"/api/pets/{pet['id']}").status_code == 404


def test_pet_action_increases_happiness(client, create_pet):
    pet = create_pet("Clippy")
    response = client.post(f"/api/pets/{pet['id']}/actions/pet")
    assert response.status_code == 200
    stats = response.get_json()["stats"]
    assert stats["happiness"] == 83.0
    assert stats["energy"] == 79.0


def test_play_action_supports_win_lose_and_rejects_invalid_result(make_client, clock):
    now = clock.now()
    winner = Pet("win", "Winner", PetStats(happiness=50, saturation=80, energy=80), now, now)
    loser = Pet("lose", "Loser", PetStats(happiness=50, saturation=80, energy=80), now, now)
    client = make_client(pets=[winner, loser])

    won = client.post("/api/pets/win/actions/play", json={"result": "win"})
    assert won.status_code == 200
    assert won.get_json()["stats"] == {"happiness": 80.0, "saturation": 70.0, "energy": 68.0}

    lost = client.post("/api/pets/lose/actions/play", json={"result": "lose"})
    assert lost.status_code == 200
    assert lost.get_json()["stats"] == {"happiness": 62.0, "saturation": 70.0, "energy": 68.0}

    for bad_result in ("draw", 123):
        bad = client.post("/api/pets/win/actions/play", json={"result": bad_result})
        assert bad.status_code == 400
        assert "error" in bad.get_json()


def test_action_is_case_insensitive(client):
    pet = client.post("/api/pets", json={"name": "Clippy"}).get_json()
    response = client.post(f"/api/pets/{pet['id']}/actions/  PLAY ")
    assert response.status_code == 200
    assert response.get_json()["stats"]["happiness"] == 100.0


def test_action_on_unknown_pet_returns_404(client):
    response = client.post("/api/pets/ghost/actions/sleep")
    assert response.status_code == 404


def test_unknown_action_on_alive_pet_returns_400(client):
    pet = client.post("/api/pets", json={"name": "Clippy"}).get_json()
    response = client.post(f"/api/pets/{pet['id']}/actions/dance")
    assert response.status_code == 400
    assert response.get_json()["error"] == "Unknown action"


def test_unknown_route_without_frontend_returns_404(client):
    response = client.get("/missing-asset.js")
    assert response.status_code == 404
    assert response.get_json()["error"] == "Not found"


def test_serves_frontend_index_and_assets_when_present(tmp_path, clock):
    dist = tmp_path / "dist"
    dist.mkdir()
    (dist / "index.html").write_text("<html><body>Clippy UI</body></html>", encoding="utf-8")
    (dist / "app.js").write_text("console.log('ok');", encoding="utf-8")

    client = create_app(
        JsonPetRepository(tmp_path / "pets.json"),
        clock=clock,
        frontend_dir=dist,
    ).test_client()

    index = client.get("/")
    assert index.status_code == 200
    assert b"Clippy UI" in index.data

    asset = client.get("/app.js")
    assert asset.status_code == 200
    assert b"console.log('ok');" in asset.data

    spa_fallback = client.get("/some/spa/route")
    assert spa_fallback.status_code == 200
    assert b"Clippy UI" in spa_fallback.data

    missing_api = client.get("/api/nonexistent")
    assert missing_api.status_code == 404
    assert missing_api.get_json()["error"] == "Not found"
