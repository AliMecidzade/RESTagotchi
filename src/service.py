"""Use cases: create a pet, read it with elapsed time applied, and perform an action."""

from __future__ import annotations

import os
import threading

from domain import (
    ACTIONS,
    DEFAULT_OWNER_ID,
    DEFAULT_SLEEP_SECONDS,
    FOOD_CATALOG,
    MAX_PETS_PER_OWNER,
    Clock,
    EatAction,
    Pet,
    PetDeadError,
    PetLimitReachedError,
    PetNotFoundError,
    PlayAction,
    eat_file,
    get_action,
    play_action,
)
from repository import PetRepository


class PetService:
    def __init__(self, repository: PetRepository, clock: Clock | None = None) -> None:
        self.sleep_seconds = int(
            os.getenv("RESTAGOTCHI_SLEEP_DURATION_SECONDS", DEFAULT_SLEEP_SECONDS)
        )
        if self.sleep_seconds <= 0:
            raise ValueError("Invalid RESTAGOTCHI_SLEEP_DURATION_SECONDS")
        self.repository = repository
        self.clock = clock or Clock()
        self._lock = threading.Lock()

    def create_pet(self, name: str, owner_id: str = DEFAULT_OWNER_ID) -> Pet:
        with self._lock:
            if len(self.repository.list_all(owner_id=owner_id)) >= MAX_PETS_PER_OWNER:
                raise PetLimitReachedError(
                    f"Maximum of {MAX_PETS_PER_OWNER} pets reached for this workspace"
                )
            pet = Pet.create(name, self.clock.now(), owner_id=owner_id)
            self.repository.save(pet)
            return pet

    def get_pet(self, pet_id: str, owner_id: str = DEFAULT_OWNER_ID) -> Pet:
        with self._lock:
            pet = self._require(pet_id, owner_id)
            pet.tick(self.clock.now())
            self.repository.save(pet)
            return pet

    def list_pets(self, owner_id: str = DEFAULT_OWNER_ID) -> list[Pet]:
        with self._lock:
            now = self.clock.now()
            pets = self.repository.list_all(owner_id=owner_id)
            for pet in pets:
                pet.tick(now)
            self.repository.save_many(pets)
            return pets

    def perform_action(
        self,
        pet_id: str,
        action_name: str,
        filename: str | None = None,
        result: str | None = None,
        owner_id: str = DEFAULT_OWNER_ID,
    ) -> tuple[Pet, dict | None]:
        with self._lock:
            pet = self._require(pet_id, owner_id)
            if not pet.is_alive:
                raise PetDeadError(pet)
            meal = None
            if action_name == EatAction.name:
                action = eat_file(filename)
                meal = action.meal_dict()
            elif action_name == PlayAction.name:
                action = play_action(result)
            else:
                action = get_action(action_name)
            try:
                pet.perform(action, self.clock.now(), self.sleep_seconds)
            except PetDeadError:
                self.repository.save(pet)
                raise
            self.repository.save(pet)
            return pet, meal

    def list_actions(self) -> list[dict]:
        return [action.to_dict() for action in ACTIONS.values()]

    def list_foods(self) -> list[dict]:
        return [food.to_dict() for food in FOOD_CATALOG]

    def delete_pet(self, pet_id: str, owner_id: str = DEFAULT_OWNER_ID) -> None:
        with self._lock:
            self._require(pet_id, owner_id)
            self.repository.delete(pet_id)

    def health_check(self) -> None:
        self.repository.ping()

    def _require(self, pet_id: str, owner_id: str = DEFAULT_OWNER_ID) -> Pet:
        pet = self.repository.get(pet_id)
        if pet is None or pet.owner_id != owner_id:
            raise PetNotFoundError(pet_id)
        return pet
