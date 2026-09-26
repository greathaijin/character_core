from __future__ import annotations

import json
from copy import deepcopy
from pathlib import Path

import pytest
from jsonschema import Draft202012Validator

from charactor_core import (
    CHARACTER_CORE_V1_SCHEMA,
    CharacterCoreValidationError,
    get_character_core_schema,
    validate_character_core,
)


def sample() -> dict[str, object]:
    return json.loads(
        (Path(__file__).parents[1] / "examples/falietta/character_core.json")
        .read_text(encoding="utf-8")
    )


def test_bundled_schema_is_valid_draft_2020_12() -> None:
    Draft202012Validator.check_schema(CHARACTER_CORE_V1_SCHEMA)


def test_specification_sample_validates() -> None:
    validate_character_core(sample())


def test_constraints_are_optional_but_must_contain_a_rule() -> None:
    core = sample()
    validate_character_core(core)
    core["constraints"] = {"rules": []}
    with pytest.raises(CharacterCoreValidationError):
        validate_character_core(core)


def test_rejects_legacy_agent_example_shape() -> None:
    with pytest.raises(CharacterCoreValidationError):
        validate_character_core(
            {
                "name": "試験用キャラクター",
                "personality": "親切で、短くわかりやすく話す。",
                "speaking_style": "やわらかな日本語で返答する。",
                "background": "SDK の動作確認に使う仮のキャラクター。",
            }
        )


def test_rejects_missing_required_field_and_extra_properties() -> None:
    core = sample()
    del core["speech"]
    with pytest.raises(CharacterCoreValidationError, match=r"\$"):
        validate_character_core(core)

    core = sample()
    core["unexpected"] = True
    with pytest.raises(CharacterCoreValidationError):
        validate_character_core(core)


def test_raw_json_is_not_mutated() -> None:
    core = sample()
    original = deepcopy(core)
    validate_character_core(core)
    assert core == original


def test_schema_accessor_returns_independent_copy() -> None:
    first = get_character_core_schema()
    first["properties"].clear()
    assert get_character_core_schema()["properties"]
    with pytest.raises(ValueError, match="unsupported"):
        get_character_core_schema("v2")


def test_rejects_non_json_python_values() -> None:
    core = sample()
    core["unexpected"] = float("nan")
    with pytest.raises(CharacterCoreValidationError, match="non-finite"):
        validate_character_core(core)
