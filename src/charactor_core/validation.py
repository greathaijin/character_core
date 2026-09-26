"""Validation that preserves Character Core as Raw JSON."""

from __future__ import annotations

import math
from typing import Any

from jsonschema import Draft202012Validator

from charactor_core.schema import get_character_core_schema


class CharacterCoreValidationError(ValueError):
    """A v1 validation failure with its JSON path."""

    def __init__(self, path: tuple[str | int, ...], message: str) -> None:
        self.path = path
        formatted = "$" + "".join(
            f"[{part}]" if isinstance(part, int) else f".{part}" for part in path
        )
        super().__init__(f"{formatted}: {message}")


def _assert_json_value(value: object, path: tuple[str | int, ...] = ()) -> None:
    if value is None or isinstance(value, (str, bool, int)):
        return
    if isinstance(value, float):
        if math.isfinite(value):
            return
        raise CharacterCoreValidationError(path, "non-finite numbers are not JSON")
    if isinstance(value, list):
        for index, item in enumerate(value):
            _assert_json_value(item, (*path, index))
        return
    if isinstance(value, dict):
        for key, item in value.items():
            if not isinstance(key, str):
                raise CharacterCoreValidationError(path, "JSON object keys must be strings")
            _assert_json_value(item, (*path, key))
        return
    raise CharacterCoreValidationError(path, "value is not JSON-compatible")


class _CharacterCoreV1Validator:
    def __init__(self) -> None:
        self._validator = Draft202012Validator(get_character_core_schema())

    def validate(self, raw: dict[str, Any]) -> None:
        errors = sorted(
            self._validator.iter_errors(raw),
            key=lambda error: (list(error.path), error.message),
        )
        if errors:
            error = errors[0]
            raise CharacterCoreValidationError(tuple(error.path), error.message)


_VALIDATOR = _CharacterCoreV1Validator()


def validate_character_core(raw: object) -> None:
    """Validate v1 JSON without converting, normalizing, or mutating it."""
    if not isinstance(raw, dict):
        raise CharacterCoreValidationError((), "character core must be a JSON object")
    _assert_json_value(raw)
    _VALIDATOR.validate(raw)
