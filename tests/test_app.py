from pathlib import Path

import pytest

from app import default_data_path


def test_index_route(client):
    response = client.get("/")
    assert response.status_code == 200
    assert b"RESTagotchi API is ready!" in response.data


def test_status_stub_route(client):
    response = client.get("/status")
    assert response.status_code == 200
    assert response.get_json()["is_alive"] is True


def test_pet_route(client):
    response = client.get("/pet/Ali")
    assert response.status_code == 200
    assert b"Pet Ali is doing great!" in response.data


def test_default_data_path_fallback(monkeypatch):
    monkeypatch.delenv("RESTAGOTCHI_DATA", raising=False)
    assert default_data_path().name == "pets.json"
    assert isinstance(default_data_path(), Path)


def test_list_actions_returns_all_available_actions(client):
    response = client.get("/actions")
    assert response.status_code == 200
    actions = response.get_json()
    assert [a["name"] for a in actions] == ["eat", "play", "sleep"]
    eat_action = next(a for a in actions if a["name"] == "eat")
    assert "description" in eat_action


def test_create_pet_normalizes_name_and_sets_default_stats(client):
    response = client.post("/pets", json={"name": "   Clippy   Jr  "})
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
    response = client.post("/pets", json=payload)
    assert response.status_code == 400
    assert "error" in response.get_json()


def test_create_pet_rejects_non_json_body(client):
    response = client.post("/pets", data="not a json", content_type="text/plain")
    assert response.status_code == 400
    assert "error" in response.get_json()


def test_list_and_get_pets(client):
    assert client.get("/pets").get_json() == []

    first = client.post("/pets", json={"name": "First"}).get_json()
    client.post("/pets", json={"name": "Second"})

    all_pets = client.get("/pets").get_json()
    assert {p["name"] for p in all_pets} == {"First", "Second"}

    fetched = client.get(f"/pets/{first['id']}")
    assert fetched.status_code == 200
    assert fetched.get_json()["name"] == "First"


def test_get_unknown_pet_returns_404(client):
    response = client.get("/pets/non-existent-id")
    assert response.status_code == 404
    assert response.get_json()["error"] == "Pet not found"


def test_action_is_case_insensitive(client):
    pet = client.post("/pets", json={"name": "Clippy"}).get_json()
    response = client.post(f"/pets/{pet['id']}/actions/  PLAY ")
    assert response.status_code == 200
    assert response.get_json()["stats"]["happiness"] == 100.0


def test_action_on_unknown_pet_returns_404(client):
    response = client.post("/pets/ghost/actions/sleep")
    assert response.status_code == 404


def test_unknown_action_on_alive_pet_returns_400(client):
    pet = client.post("/pets", json={"name": "Clippy"}).get_json()
    response = client.post(f"/pets/{pet['id']}/actions/dance")
    assert response.status_code == 400
    assert response.get_json()["error"] == "Unknown action"
