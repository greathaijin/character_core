"""Character Core schema and validation package."""

from charactor_core.schema import CHARACTER_CORE_V1_SCHEMA, get_character_core_schema
from charactor_core.validation import (
    CharacterCoreValidationError,
    validate_character_core,
)

__all__ = [
    "CHARACTER_CORE_V1_SCHEMA",
    "CharacterCoreValidationError",
    "get_character_core_schema",
    "validate_character_core",
]

