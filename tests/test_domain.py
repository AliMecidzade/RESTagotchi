from datetime import UTC, datetime, timedelta

import pytest

from domain import (
    Clock,
    EatAction,
    Effect,
    Food,
    FoodError,
    InvalidPetNameError,
    Pet,
    PetStats,
    TimeDecay,
    clamp_stat,
    file_extension,
    normalize_name,
)


def test_clamp_stat_enforces_0_to_100_bounds():
    assert clamp_stat(-25.5) == 0.0
    assert clamp_stat(140.0) == 100.0
    assert clamp_stat(42.5) == 42.5


def test_pet_stats_never_exceed_100_or_drop_below_0():
    stats = PetStats(happiness=90, saturation=95, energy=10)
    stats.apply(Effect(happiness=50, saturation=50, energy=-50))
    assert stats.happiness == 100.0
    assert stats.saturation == 100.0
    assert stats.energy == 0.0


@pytest.mark.parametrize(
    "filename,expected",
    [
        ("report.PDF", "pdf"),
        (".gitignore", "gitignore"),
        ("archive.tar.gz", "gz"),
        ("txt", "txt"),
    ],
)
def test_file_extension_parses_valid_names(filename, expected):
    assert file_extension(filename) == expected


@pytest.mark.parametrize("bad_input", ["", "   ", "file.", "file.файл", "file.tx$t", "file.12 3", 123])
def test_file_extension_rejects_invalid_names(bad_input):
    with pytest.raises(FoodError):
        file_extension(bad_input)


def test_normalize_name_trims_and_collapses_whitespace():
    assert normalize_name("   Clippy   the   Great  ") == "Clippy the Great"


@pytest.mark.parametrize("bad_name", ["", "   ", "x" * 31, None, 42])
def test_normalize_name_rejects_invalid_values(bad_name):
    with pytest.raises(InvalidPetNameError):
        normalize_name(bad_name)


def test_time_decay_calculates_exact_seconds_until_death():
    decay = TimeDecay()
    stats = PetStats(happiness=80, saturation=10, energy=80)
    seconds, cause = decay.time_until_death(stats)
    assert cause == "hunger"
    assert seconds == 300.0


def test_eat_action_serializes_to_dict():
    food = Food("text", "Text file", ("txt",), 10, happiness=3, energy=-1)
    action = EatAction(food, "notes.txt")
    assert action.to_dict() == {
        "name": "eat",
        "label": "Eat",
        "file": "notes.txt",
        "food": "text",
        "saturation_restored": 10,
        "effects": {"happiness": 3, "saturation": 10, "energy": -1},
    }


def test_tick_ignores_negative_time_shift():
    now = datetime(2026, 12, 3, 12, 0, tzinfo=UTC)
    pet = Pet.create("Clippy", now)
    pet.tick(now - timedelta(minutes=5))
    assert pet.is_alive is True


def test_die_keeps_original_cause_of_death():
    now = datetime(2026, 12, 3, 12, 0, tzinfo=UTC)
    pet = Pet.create("Clippy", now)
    pet.die("hunger", now)
    pet.die("boredom", now + timedelta(minutes=1))
    assert pet.cause_of_death == "hunger"


def test_time_decay_apply_ignores_non_positive_elapsed():
    decay = TimeDecay()
    stats = PetStats(happiness=80, saturation=70, energy=80)
    decay.apply(stats, 0)
    decay.apply(stats, -10)
    assert stats.to_dict() == {"happiness": 80.0, "saturation": 70.0, "energy": 80.0}


def test_time_decay_reports_immediate_death_when_stat_is_zero():
    decay = TimeDecay()
    stats = PetStats(happiness=80, saturation=0, energy=80)
    assert decay.time_until_death(stats) == (0.0, "hunger")


def test_time_decay_returns_none_when_rates_are_zero():
    class ZeroDecay(TimeDecay):
        per_minute = Effect(happiness=0.0, saturation=0.0, energy=0.0)

    decay = ZeroDecay()
    stats = PetStats(happiness=80, saturation=70, energy=80)
    assert decay.time_until_death(stats) is None


def test_time_decay_ignores_positive_rates_that_cannot_kill():
    class HealingDecay(TimeDecay):
        per_minute = Effect(happiness=1.0, saturation=1.0, energy=1.0)

    decay = HealingDecay()
    stats = PetStats(happiness=80, saturation=70, energy=80)
    assert decay.time_until_death(stats) is None


def test_food_validation_rejects_negative_saturation_or_empty_extensions():
    with pytest.raises(ValueError, match="zero or positive"):
        Food("bad", "Bad", ("txt",), -5)
    with pytest.raises(ValueError, match="at least one extension"):
        Food("bad", "Bad", (), 5)


def test_eat_action_without_food_raises_food_error():
    action = EatAction()
    with pytest.raises(FoodError):
        action.apply(PetStats())
    with pytest.raises(FoodError):
        action.meal_dict()


def test_clock_returns_utc_aware_datetime():
    now = Clock().now()
    assert now.tzinfo is UTC

