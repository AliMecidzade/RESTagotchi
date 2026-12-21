import os
import sys
from datetime import UTC, datetime, timedelta

import pytest

# add src/ to python path so tests can import app, domain, and repository directly
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../src")))

from app import create_app
from domain import Clock
from repository import JsonPetRepository


# fake clock that lets tests jump forward in time without real delays
class ManualClock(Clock):
    def __init__(self, start: datetime | None = None):
        self.current = start or datetime(2026, 11, 28, tzinfo=UTC)

    def now(self) -> datetime:
        return self.current

    def advance(self, **kwargs) -> None:
        self.current += timedelta(**kwargs)


# pytest fixtures below are automatically available in all test files without importing


@pytest.fixture
def clock():
    return ManualClock()


@pytest.fixture
def make_client(tmp_path, clock):
    # returns a helper that builds a fresh flask client with an isolated temp json file
    def _factory(pets=()):
        repository = JsonPetRepository(tmp_path / "pets.json")
        for pet in pets:
            repository.save(pet)
        return create_app(
            repository,
            clock=clock,
            frontend_dir=tmp_path / "no-frontend",
        ).test_client()

    return _factory


@pytest.fixture
def client(make_client):
    return make_client()


@pytest.fixture
def create_pet(client):
    # returns a helper to create a pet via POST /pets and check basic default fields
    def _create(name="Clippy"):
        response = client.post("/api/pets", json={"name": name})
        assert response.status_code == 201
        body = response.get_json()
        assert body["is_alive"] is True
        assert body["cause_of_death"] is None
        assert body["died_at"] is None
        return body

    return _create
