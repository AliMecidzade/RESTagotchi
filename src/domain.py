"""RESTagotchi domain: pet, stats, actions, and the passage of time."""

from __future__ import annotations

import uuid
from abc import ABC
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

STAT_MIN = 0.0
STAT_MAX = 100.0
MAX_NAME_LENGTH = 30
MAX_FILENAME_LENGTH = 128
DEFAULT_OWNER_ID = "public"
MIN_OWNER_ID_LENGTH = 8
MAX_OWNER_ID_LENGTH = 64
MAX_PETS_PER_OWNER = 20
SATURATION_DEPLETION_MINUTES = 120
SLEEP_SATURATION_COST = 12
DEFAULT_SLEEP_SECONDS = 3600

# Saturation kills at 0, and that death is still hunger.
# Energy kills at 0, and that death is still fatigue.
# Happiness kills at 0: that is boredom.
CAUSE_HUNGER = "hunger"
CAUSE_FATIGUE = "fatigue"
CAUSE_BOREDOM = "boredom"


def clamp_stat(value: float) -> float:
    return max(STAT_MIN, min(STAT_MAX, float(value)))


@dataclass(frozen=True)
class Effect:
    """How far to shift each stat. A negative value lowers it."""

    happiness: float = 0.0
    saturation: float = 0.0
    energy: float = 0.0

    def scaled(self, factor: float) -> Effect:
        return Effect(
            happiness=self.happiness * factor,
            saturation=self.saturation * factor,
            energy=self.energy * factor,
        )

    def to_dict(self) -> dict:
        return {
            "happiness": self.happiness,
            "saturation": self.saturation,
            "energy": self.energy,
        }


@dataclass
class PetStats:
    """Pet stats, each in the range 0..100.

    happiness: 0 is bored to death, 100 is happy.
    saturation: 100 is full, 0 is starved to death (cause: hunger).
    energy: 100 is rested, 0 is exhausted to death (cause: fatigue).
    """

    happiness: float = 80.0
    saturation: float = 70.0
    energy: float = 80.0

    def __post_init__(self) -> None:
        self.happiness = clamp_stat(self.happiness)
        self.saturation = clamp_stat(self.saturation)
        self.energy = clamp_stat(self.energy)

    def apply(self, effect: Effect) -> None:
        self.happiness = clamp_stat(self.happiness + effect.happiness)
        self.saturation = clamp_stat(self.saturation + effect.saturation)
        self.energy = clamp_stat(self.energy + effect.energy)

    def to_dict(self) -> dict:
        return {
            "happiness": self.happiness,
            "saturation": self.saturation,
            "energy": self.energy,
        }

    @classmethod
    def from_dict(cls, data: dict) -> PetStats:
        return cls(
            happiness=float(data["happiness"]),
            saturation=float(data["saturation"]),
            energy=float(data["energy"]),
        )


def death_cause(stats: PetStats) -> str | None:
    """Which lethal extreme the stats have already reached, if any.

    Saturation is fatal at 0, reported as hunger.
    Energy is fatal at 0, reported as fatigue.
    Happiness is fatal at 0 (boredom).
    When several are lethal at once, hunger wins, then fatigue, then boredom.
    """

    if stats.saturation <= STAT_MIN:
        return CAUSE_HUNGER
    if stats.energy <= STAT_MIN:
        return CAUSE_FATIGUE
    if stats.happiness <= STAT_MIN:
        return CAUSE_BOREDOM
    return None


class TimeDecay:
    """How stats drift on their own while the pet is left alone.

    Full saturation lasts two hours of awake time.
    Time keeps passing while the server is off; the clock starts at updated_at.
    Drift stops at the moment a stat becomes fatal.
    """

    per_minute = Effect(
        happiness=-1.0, saturation=-STAT_MAX / SATURATION_DEPLETION_MINUTES, energy=-1.0
    )

    def apply(self, stats: PetStats, elapsed_seconds: float) -> None:
        if elapsed_seconds <= 0:
            return
        stats.apply(self.per_minute.scaled(elapsed_seconds / 60.0))

    def time_until_death(self, stats: PetStats) -> tuple[float, str] | None:
        """Seconds until this decay kills the pet, and the cause.

        None when the rates cannot push any stat into a lethal extreme.
        """

        candidates: list[tuple[float, int, str]] = []

        def consider(
            current: float,
            per_minute: float,
            lethal: float,
            cause: str,
            priority: int,
        ) -> None:
            already_there = (lethal == STAT_MAX and current >= STAT_MAX) or (
                lethal == STAT_MIN and current <= STAT_MIN
            )
            if already_there:
                candidates.append((0.0, priority, cause))
                return
            if per_minute == 0:
                return
            minutes = (lethal - current) / per_minute
            if minutes < 0:
                return
            candidates.append((minutes * 60.0, priority, cause))

        consider(stats.saturation, self.per_minute.saturation, STAT_MIN, CAUSE_HUNGER, 0)
        consider(stats.energy, self.per_minute.energy, STAT_MIN, CAUSE_FATIGUE, 1)
        consider(stats.happiness, self.per_minute.happiness, STAT_MIN, CAUSE_BOREDOM, 2)
        if not candidates:
            return None
        seconds, _, cause = min(candidates)
        return seconds, cause


@dataclass(frozen=True)
class Food:
    """A file Clippy can eat. The extension decides how much saturation it restores.

    saturation_restored is how far the saturation stat rises (100 is full, 0 is starving).
    """

    kind: str
    label: str
    extensions: tuple[str, ...]
    saturation_restored: float
    happiness: float = 0.0
    energy: float = 0.0

    def __post_init__(self) -> None:
        if self.saturation_restored < 0:
            raise ValueError("saturation_restored must be zero or positive")
        if not self.extensions:
            raise ValueError("food needs at least one extension")

    @property
    def effect(self) -> Effect:
        return Effect(
            happiness=self.happiness,
            saturation=self.saturation_restored,
            energy=self.energy,
        )

    def to_dict(self) -> dict:
        return {
            "kind": self.kind,
            "label": self.label,
            "extensions": list(self.extensions),
            "saturation_restored": self.saturation_restored,
            "effects": self.effect.to_dict(),
        }


# Light files barely help. Office documents are a real meal. An archive is a feast.
FOOD_CATALOG: tuple[Food, ...] = (
    Food("image", "Image", ("png", "jpg", "jpeg", "gif", "webp"), 8, happiness=6, energy=-1),
    Food("text", "Text file", ("txt",), 10, happiness=2, energy=-1),
    Food("markdown", "Markdown note", ("md",), 14, happiness=3, energy=-1),
    Food("program", "Program", ("exe",), 15, happiness=-12, energy=-16),
    Food("json", "JSON file", ("json",), 18, happiness=3, energy=-2),
    Food("csv", "CSV table", ("csv",), 20, happiness=3, energy=-2),
    Food("html", "Web page", ("html", "htm"), 22, happiness=4, energy=-2),
    Food("javascript", "JavaScript file", ("js",), 24, happiness=4, energy=-3),
    Food("python", "Python script", ("py",), 26, happiness=5, energy=-3),
    Food("presentation", "PowerPoint deck", ("ppt", "pptx"), 34, happiness=7, energy=-5),
    Food("word", "Word document", ("doc", "docx"), 40, happiness=6, energy=-6),
    Food("pdf", "PDF", ("pdf",), 44, happiness=5, energy=-7),
    Food("spreadsheet", "Excel workbook", ("xls", "xlsx"), 50, happiness=5, energy=-9),
    Food("archive", "Archive", ("zip", "rar", "7z"), 62, happiness=3, energy=-12),
)

FOOD_BY_EXTENSION: dict[str, Food] = {
    extension: food
    for food in FOOD_CATALOG
    for extension in food.extensions
}


def file_extension(filename: str) -> str:
    """Extension of a file name, or the bare type when no dot is present."""

    if not isinstance(filename, str):
        raise FoodError("File name must be a string")
    token = filename.strip().lower()
    if not token:
        raise FoodError("Choose a file to feed Clippy")
    if token.startswith(".") and token.count(".") == 1:
        token = token[1:]
    elif "." in token:
        token = token.rsplit(".", 1)[-1]
    if not token or not token.isascii() or not token.isalnum():
        raise FoodError("File needs an extension Clippy can eat")
    return token


def resolve_food(filename: str) -> Food:
    extension = file_extension(filename)
    food = FOOD_BY_EXTENSION.get(extension)
    if food is None:
        raise FoodError(f"Unknown file type '.{extension}'")
    return food


class Action(ABC):
    """An action performed on a pet."""

    name: str
    label: str
    effect: Effect

    def apply(self, stats: PetStats) -> None:
        stats.apply(self.effect)

    def to_dict(self) -> dict:
        return {
            "name": self.name,
            "label": self.label,
            "effects": self.effect.to_dict(),
        }


class EatAction(Action):
    """Feed Clippy a file. How much saturation it restores depends on the extension."""

    name = "eat"
    label = "Eat"
    effect = Effect()

    def __init__(self, food: Food | None = None, filename: str = "") -> None:
        self.food = food
        self.filename = filename
        if food is not None:
            self.effect = food.effect

    def apply(self, stats: PetStats) -> None:
        if self.food is None:
            raise FoodError("Choose a file to feed Clippy")
        super().apply(stats)

    def to_dict(self) -> dict:
        if self.food is None:
            return {
                "name": self.name,
                "label": self.label,
                "description": (
                    'Feed Clippy a file, for example {"file": "notes.docx"}. '
                    "Saturation restored depends on the extension. See GET /foods."
                ),
            }
        payload = super().to_dict()
        payload["file"] = self.filename
        payload["food"] = self.food.kind
        payload["saturation_restored"] = self.food.saturation_restored
        return payload

    def meal_dict(self) -> dict:
        if self.food is None:
            raise FoodError("Choose a file to feed Clippy")
        return {
            "file": self.filename,
            "kind": self.food.kind,
            "label": self.food.label,
            "saturation_restored": self.food.saturation_restored,
        }


def eat_file(filename: str | None) -> EatAction:
    if filename is None or (isinstance(filename, str) and not filename.strip()):
        raise FoodError("Choose a file to feed Clippy")
    if isinstance(filename, str) and len(filename.strip()) > MAX_FILENAME_LENGTH:
        raise FoodError("File name is too long")
    food = resolve_food(filename)
    display_name = filename.strip() if isinstance(filename, str) else filename
    return EatAction(food, display_name)


class PlayAction(Action):
    """Have fun: happiness rises, while saturation and energy fall."""

    name = "play"
    label = "Have fun"
    effect = Effect(happiness=25, saturation=-10, energy=-12)

    def __init__(self, result: str | None = None) -> None:
        if result == "win":
            self.effect = Effect(happiness=30, saturation=-10, energy=-12)
        elif result == "lose":
            self.effect = Effect(happiness=12, saturation=-10, energy=-12)


def play_action(result: str | None = None) -> PlayAction:
    if result is None:
        return PlayAction()
    if not isinstance(result, str):
        raise PlayResultError("Game result must be 'win' or 'lose'")
    token = result.strip().lower()
    if token in ("win", "lose"):
        return PlayAction(token)
    raise PlayResultError("Game result must be 'win' or 'lose'")


class SleepAction(Action):
    """Sleep: energy rises, and saturation falls a little while resting."""

    name = "sleep"
    label = "Sleep"
    effect = Effect()


class WakeAction(Action):
    name = "wake"
    label = "Wake up"
    effect = Effect()


class SleepStateError(RuntimeError):
    pass


class PetAction(Action):
    """Pet Clippy: a gentle interaction that boosts happiness."""

    name = "pet"
    label = "Pet"
    effect = Effect(happiness=3, saturation=0, energy=-1)


ACTIONS: dict[str, Action] = {
    EatAction.name: EatAction(),
    PlayAction.name: PlayAction(),
    SleepAction.name: SleepAction(),
    WakeAction.name: WakeAction(),
    PetAction.name: PetAction(),
}


class Clock:
    def now(self) -> datetime:
        return datetime.now(UTC)


@dataclass(frozen=True)
class SleepSession:
    started_at: datetime
    ends_at: datetime
    initial_energy: float
    initial_saturation: float


class Pet:
    def __init__(
        self,
        pet_id: str,
        name: str,
        stats: PetStats,
        created_at: datetime,
        updated_at: datetime,
        decay: TimeDecay | None = None,
        is_alive: bool = True,
        cause_of_death: str | None = None,
        died_at: datetime | None = None,
        sleep: SleepSession | None = None,
        owner_id: str = DEFAULT_OWNER_ID,
    ) -> None:
        self.sleep = sleep
        self.id = pet_id
        self.name = name
        self.stats = stats
        self.created_at = created_at
        self.updated_at = updated_at
        self.decay = decay or TimeDecay()
        self.is_alive = is_alive
        self.cause_of_death = cause_of_death
        self.died_at = died_at
        self.owner_id = normalize_owner_id(owner_id)

    @classmethod
    def create(cls, name: str, now: datetime, owner_id: str = DEFAULT_OWNER_ID) -> Pet:
        return cls(
            pet_id=uuid.uuid4().hex,
            name=normalize_name(name),
            stats=PetStats(),
            created_at=now,
            updated_at=now,
            owner_id=owner_id,
        )

    def _tick_sleep(self, now: datetime) -> None:
        sleep = self.sleep
        duration = sleep.ends_at - sleep.started_at
        # Stop at starvation even when the next request arrives hours later.
        hunger_fraction = sleep.initial_saturation / SLEEP_SATURATION_COST
        starves = (
            hunger_fraction <= 1
            and now >= sleep.started_at + duration * hunger_fraction
        )
        end = min(now, sleep.ends_at)
        progress = hunger_fraction if starves else (end - sleep.started_at) / duration
        self.stats.energy = (
            sleep.initial_energy + (STAT_MAX - sleep.initial_energy) * progress
        )
        self.stats.saturation = (
            sleep.initial_saturation - SLEEP_SATURATION_COST * progress
        )
        self.updated_at = end
        if starves:
            self.die(CAUSE_HUNGER, sleep.started_at + duration * hunger_fraction)
        elif end == sleep.ends_at:
            self.sleep = None

    def tick(self, now: datetime) -> None:
        if not self.is_alive:
            return
        if now < self.updated_at:
            return
        if self.sleep:
            self._tick_sleep(now)
            if self.sleep or not self.is_alive:
                return
        elapsed = (now - self.updated_at).total_seconds()
        until_death = self.decay.time_until_death(self.stats)
        if until_death is not None:
            seconds, cause = until_death
            if seconds <= elapsed:
                self.decay.apply(self.stats, seconds)
                self.die(cause, self.updated_at + timedelta(seconds=seconds))
                return
        if elapsed == 0:
            return
        self.decay.apply(self.stats, elapsed)
        self.updated_at = now
        cause = death_cause(self.stats)
        if cause is not None:
            self.die(cause, now)

    def perform(
        self, action: Action, now: datetime, sleep_seconds: int = DEFAULT_SLEEP_SECONDS
    ) -> None:
        self.tick(now)
        if not self.is_alive:
            raise PetDeadError(self)
        if isinstance(action, WakeAction):
            self.sleep = None  # Safe even if automatic wake just occurred.
        elif self.sleep:
            raise SleepStateError("Wake your pet first")
        elif isinstance(action, SleepAction):
            self.sleep = SleepSession(
                now,
                now + timedelta(seconds=sleep_seconds),
                self.stats.energy,
                self.stats.saturation,
            )
        else:
            action.apply(self.stats)
        self.updated_at = now
        cause = death_cause(self.stats)
        if cause is not None:
            self.die(cause, now)

    def die(self, cause: str, when: datetime) -> None:
        if not self.is_alive:
            return
        if cause == CAUSE_HUNGER:
            self.stats.saturation = STAT_MIN
        elif cause == CAUSE_FATIGUE:
            self.stats.energy = STAT_MIN
        elif cause == CAUSE_BOREDOM:
            self.stats.happiness = STAT_MIN
        self.sleep = None
        self.is_alive = False
        self.cause_of_death = cause
        self.died_at = when
        self.updated_at = when

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "sleep_started_at": self.sleep.started_at.isoformat()
            if self.sleep
            else None,
            "sleep_ends_at": self.sleep.ends_at.isoformat() if self.sleep else None,
            "sleep_initial_energy": self.sleep.initial_energy if self.sleep else None,
            "sleep_initial_saturation": self.sleep.initial_saturation
            if self.sleep
            else None,
            "owner_id": self.owner_id,
            "name": self.name,
            "stats": self.stats.to_dict(),
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
            "is_alive": self.is_alive,
            "cause_of_death": self.cause_of_death,
            "died_at": self.died_at.isoformat() if self.died_at is not None else None,
        }

    @classmethod
    def from_dict(cls, data: dict) -> Pet:
        died_at = data.get("died_at")
        sleep = None
        if data.get("sleep_started_at"):
            sleep = SleepSession(
                datetime.fromisoformat(data["sleep_started_at"]),
                datetime.fromisoformat(data["sleep_ends_at"]),
                data["sleep_initial_energy"],
                data["sleep_initial_saturation"],
            )
        return cls(
            sleep=sleep,
            pet_id=str(data["id"]),
            name=str(data["name"]),
            stats=PetStats.from_dict(data["stats"]),
            created_at=datetime.fromisoformat(data["created_at"]),
            updated_at=datetime.fromisoformat(data["updated_at"]),
            is_alive=bool(data.get("is_alive", True)),
            cause_of_death=data.get("cause_of_death"),
            died_at=datetime.fromisoformat(died_at) if died_at else None,
            owner_id=data.get("owner_id") or DEFAULT_OWNER_ID,
        )


def normalize_owner_id(owner_id: str | None) -> str:
    if owner_id is None:
        return DEFAULT_OWNER_ID
    if not isinstance(owner_id, str):
        raise InvalidOwnerIdError("Client ID must be a string")
    clean = owner_id.strip()
    if not clean:
        return DEFAULT_OWNER_ID
    if clean != DEFAULT_OWNER_ID and len(clean) < MIN_OWNER_ID_LENGTH:
        raise InvalidOwnerIdError("Client ID must be at least 8 characters")
    if len(clean) > MAX_OWNER_ID_LENGTH or not all(
        ch.isascii() and (ch.isalnum() or ch in "-_") for ch in clean
    ):
        raise InvalidOwnerIdError("Invalid client ID format")
    return clean


def normalize_name(name: str) -> str:
    if not isinstance(name, str):
        raise InvalidPetNameError("Pet name must be a string")
    clean = " ".join(name.split())
    if not clean:
        raise InvalidPetNameError("Pet name cannot be empty")
    if len(clean) > MAX_NAME_LENGTH:
        raise InvalidPetNameError("Pet name cannot be longer than 30 characters")
    return clean


def get_action(name: str) -> Action:
    action = ACTIONS.get(name)
    if action is None:
        raise UnknownActionError(name)
    return action


class InvalidPetNameError(ValueError):
    pass


class InvalidOwnerIdError(ValueError):
    pass


class PetLimitReachedError(RuntimeError):
    pass


class FoodError(ValueError):
    """The file cannot be fed to Clippy."""


class PlayResultError(ValueError):
    """The game result is invalid."""


class PetNotFoundError(LookupError):
    def __init__(self, pet_id: str) -> None:
        self.pet_id = pet_id
        super().__init__(pet_id)


class PetDeadError(RuntimeError):
    def __init__(self, pet: Pet) -> None:
        self.pet = pet
        super().__init__(pet.cause_of_death or "dead")


class UnknownActionError(ValueError):
    def __init__(self, action_name: str) -> None:
        self.action_name = action_name
        super().__init__(action_name)
