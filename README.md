# Charactor Core

A reusable Python package that owns the versioned Character Core JSON Schema and validates stored character JSON without compiling or rewriting it.

## Runtime contract

Character Core v1 is supplied to the model as Raw JSON after schema validation. This package does not serialize it into prose, remove fields, or fill defaults. Mutable character state, relationship state, memories, and lore remain outside the Core.

The v1 schema requires identity, personality, and speech. Constraints is optional and must be omitted when a character has no absolute rules. Unknown properties are rejected.

## Install

    python -m pip install -e '.[dev]'

Falietta_agent local development currently uses an editable install from the sibling repository:

    python -m pip install -e ../character_core

A standalone distribution channel for Falietta_agent is not configured yet.

## API

    from charactor_core import (
        CHARACTER_CORE_V1_SCHEMA,
        CharacterCoreValidationError,
        validate_character_core,
    )

    validate_character_core(character_json)

Validation raises CharacterCoreValidationError with a JSON path. The input mapping is not modified.

The package sample at examples/falietta/character_core.json follows the Drive specification. Its personality.emotional_style entry is an explicit placeholder because the specification requires the field while its prose sample marks the character's emotional style as undecided. Replace the placeholder once that setting is settled.

## Development

    python -m pytest

