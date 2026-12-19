import pytest


def test_foods_restore_different_amounts_of_saturation(client):
    response = client.get("/api/foods")
    assert response.status_code == 200
    foods = response.get_json()
    restored = [food["saturation_restored"] for food in foods]
    assert len(foods) >= 8
    assert len(set(restored)) == len(restored)

    by_extension = {}
    for food in foods:
        for extension in food["extensions"]:
            by_extension[extension] = food["saturation_restored"]

    assert by_extension["txt"] < by_extension["docx"] < by_extension["xlsx"] < by_extension["zip"]
    assert by_extension["doc"] == by_extension["docx"]
    assert by_extension["png"] < by_extension["pdf"]


def test_feeding_a_file_uses_its_type(client, create_pet):
    pet = create_pet()
    client.post(f"/api/pets/{pet['id']}/actions/play")
    client.post(f"/api/pets/{pet['id']}/actions/play")

    text = client.post(
        f"/api/pets/{pet['id']}/actions/eat",
        json={"file": "notes.txt"},
    )
    assert text.status_code == 200
    text_body = text.get_json()
    assert text_body["meal"] == {
        "file": "notes.txt",
        "kind": "text",
        "label": "Text file",
        "saturation_restored": 10,
    }

    other = create_pet("Office")
    client.post(f"/api/pets/{other['id']}/actions/play")
    client.post(f"/api/pets/{other['id']}/actions/play")
    sheet = client.post(
        f"/api/pets/{other['id']}/actions/eat",
        json={"file": "budget.XLSX"},
    )
    assert sheet.status_code == 200
    sheet_body = sheet.get_json()
    assert sheet_body["meal"]["kind"] == "spreadsheet"
    assert sheet_body["meal"]["saturation_restored"] == 50
    assert sheet_body["stats"]["saturation"] > text_body["stats"]["saturation"]


def test_word_aliases_and_nested_names(client, create_pet):
    legacy = create_pet("Legacy")
    modern = create_pet("Modern")
    old = client.post(f"/api/pets/{legacy['id']}/actions/eat", json={"file": "letter.doc"})
    new = client.post(
        f"/api/pets/{modern['id']}/actions/eat",
        json={"file": "folder/letter.final.docx"},
    )
    assert old.status_code == 200
    assert new.status_code == 200
    assert old.get_json()["meal"]["saturation_restored"] == new.get_json()["meal"]["saturation_restored"]
    assert old.get_json()["stats"]["saturation"] == new.get_json()["stats"]["saturation"]


@pytest.mark.parametrize("payload", [{}, {"file": ""}, {"file": "   "}, {"file": "../../etc/passwd"}])
def test_invalid_or_missing_file_is_rejected(client, create_pet, payload):
    pet = create_pet()
    response = client.post(f"/api/pets/{pet['id']}/actions/eat", json=payload)
    assert response.status_code == 400
    assert "error" in response.get_json()
    assert client.get(f"/api/pets/{pet['id']}").get_json()["stats"]["saturation"] == pet["stats"]["saturation"]


def test_unknown_file_extension_is_rejected(client, create_pet):
    pet = create_pet()
    unknown = client.post(f"/api/pets/{pet['id']}/actions/eat", json={"file": "virus.bat"})
    assert unknown.status_code == 400
    assert "Unknown file type '.bat'" in unknown.get_json()["error"]
    assert client.get(f"/api/pets/{pet['id']}").get_json()["stats"]["saturation"] == pet["stats"]["saturation"]


def test_other_actions_still_work(client, create_pet):
    pet = create_pet()
    played = client.post(f"/api/pets/{pet['id']}/actions/play")
    assert played.status_code == 200
    assert "meal" not in played.get_json()
    assert played.get_json()["stats"]["happiness"] > pet["stats"]["happiness"]
