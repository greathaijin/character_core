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

The package sample at examples/falietta/character_core.json reflects the latest Falietta Character Core JSON from Drive, including its defined emotional style.

## Development

    python -m pytest


## Production characters

Edit `production/<character_id>/character_core.json` and the optional
`dialogue_examples.jsonl` (one JSON object per line) in the character management UI
or a PR. The directory name is a permanent ID, matching
`[a-z0-9][a-z0-9_-]{0,60}` to leave space for the DM prefix. PAW uses
`identity.name.canonical` as the display name. Keep IDs stable to preserve DMs.
The initial Falietta definition was copied from the sample. Changes to
`examples/` never affect production. Neither directory is bundled in the wheel.

Set the repository Actions secret `PAW_DISPATCH_TOKEN` to a fine-grained token
scoped to `greathaijin/Personal_Agents_World` with Contents read and Actions write.
Protect release tags and the default branch. Publish a stable GitHub Release
(`vX.Y.Z`, marked latest) after merging. The production workflow tests the
release and dispatches PAW's release workflow on its latest stable tag.
PAW independently resolves the latest published Core and deploys the combined
image. Check PAW's Release run for the actual deployment result.
Drafts, prereleases and tag pushes alone do not dispatch. For initial rollout,
publish Core first. PAW v0.1.0 has no receiver, so the first compatible PAW
release imports the data itself. Rerun the dispatch job to retry.

## Character Management UI (GitHub Pages)

The static management UI lives in `web/` and deploys to GitHub Pages via
`.github/workflows/pages.yml`. It validates `character_core.json` against
`character-core.v1.schema.json` in the browser, edits `dialogue_examples.jsonl`,
manages PAW settings (`paw_config.json` and uploaded `avatar.*` images), and
creates pull requests via the GitHub REST / Git Data API using a user-provided
Fine-grained PAT (`Contents: Read and write`, `Pull requests: Read and write`).

### PAW Settings (`production/<character_id>/paw_config.json`)

PAW-specific settings are stored separately from `character_core.json` so the
Character Core v1 schema remains strict:

- `status`: `"active" | "draft" | "archived"`
- `avatar`: `{ "source": "none" | "repo" | "url", "path"?: "avatar.png", "url"?: "...", "accent_color": "#6366f1" }`
- `agent_config`: `agent_enabled`, `model_provider`, `model_name`, `filesystem_mode`, `terminal_mode`, `workspace_subdir`, `autonomy_level`, `system_prompt_extra`, `extra_toolsets`
- `mcp_grants`: list of `{ "server_id", "enabled", "allowed_tools", "trust_override" }`

## MCP Server (`character-core-mcp`)

External AI agents (Claude Desktop, Claude Code, Antigravity, etc.) can inspect
production characters, validate Character Core JSON, fetch latest models, and
create character PRs via the stdio MCP server:

```bash
python -m pip install -e '.[mcp]'
CHARACTER_CORE_GITHUB_TOKEN=github_pat_... character-core-mcp
```

Example MCP client config (`mcpServers`):

```json
{
  "character-core": {
    "command": "/path/to/.venv/bin/character-core-mcp",
    "env": {
      "CHARACTER_CORE_GITHUB_TOKEN": "github_pat_..."
    }
  }
}
```
