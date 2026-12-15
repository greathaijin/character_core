"""Tests for character-core MCP server tools."""

import json
from pathlib import Path

import pytest

pytest.importorskip("mcp")

from charactor_core.mcp_server import (
    get_schema_and_specs,
    normalize_paw_config,
    validate_character,
)


def test_get_schema_and_specs() -> None:
    res = get_schema_and_specs()
    assert "character_core_v1_schema" in res
    assert "paw_config_spec" in res
    assert res["character_core_v1_schema"]["title"] == "Character Core v1"


def test_validate_character_accepts_production_falietta() -> None:
    core_path = (
        Path(__file__).parents[1] / "production" / "falietta" / "character_core.json"
    )
    core = json.loads(core_path.read_text("utf-8"))
    res = validate_character("falietta", core)
    assert res == {"valid": True, "errors": []}


def test_validate_character_rejects_invalid_id_and_schema() -> None:
    res = validate_character("Invalid_ID", {})
    assert res["valid"] is False
    assert len(res["errors"]) >= 2


def test_normalize_paw_config_merges_defaults() -> None:
    merged = normalize_paw_config(
        {
            "agent_config": {"model_name": "openai/gpt-6.3-astra"},
            "mcp_grants": [{"server_id": "github", "enabled": True}],
        }
    )
    assert merged["schema_version"] == 1
    assert merged["agent_config"]["model_provider"] == "openrouter"
    assert merged["agent_config"]["model_name"] == "openai/gpt-6.3-astra"
    assert merged["mcp_grants"] == [{"server_id": "github", "enabled": True}]
