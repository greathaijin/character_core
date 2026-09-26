"""Versioned JSON Schema resources."""

from __future__ import annotations

import json
from copy import deepcopy
from importlib.resources import files
from typing import Any, cast

_SCHEMA_RESOURCE = "character-core.v1.schema.json"


def _load_v1_schema() -> dict[str, Any]:
    resource = files("charactor_core.schemas").joinpath(_SCHEMA_RESOURCE)
    return cast(dict[str, Any], json.loads(resource.read_text(encoding="utf-8")))


CHARACTER_CORE_V1_SCHEMA: dict[str, Any] = _load_v1_schema()


def get_character_core_schema(version: str = "v1") -> dict[str, Any]:
    """Return a fresh copy of the JSON Schema for a supported Core version."""
    if version != "v1":
        raise ValueError(f"unsupported Character Core schema version: {version}")
    return deepcopy(CHARACTER_CORE_V1_SCHEMA)
