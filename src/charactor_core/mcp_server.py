"""MCP server enabling AI agents to inspect, validate, and PR Character Core definitions."""

from __future__ import annotations

import base64
import json
import os
import re
from datetime import UTC, datetime
from typing import Any

import httpx
from mcp.server.fastmcp import FastMCP

from charactor_core.schema import CHARACTER_CORE_V1_SCHEMA
from charactor_core.validation import CharacterCoreValidationError, validate_character_core

CHARACTER_ID_RE = re.compile(r"^[a-z0-9][a-z0-9_-]{0,60}$")
DEFAULT_OWNER = os.getenv("CHARACTER_CORE_REPO_OWNER", "greathaijin")
DEFAULT_REPO = os.getenv("CHARACTER_CORE_REPO_NAME", "character_core")
GITHUB_API_BASE = "https://api.github.com"

FALLBACK_MODELS: dict[str, list[dict[str, str]]] = {
    "openrouter": [
        {"id": "anthropic/claude-opus-5.5", "name": "Claude Opus 5.5"},
        {"id": "anthropic/claude-fable-5.2", "name": "Claude Fable 5.2"},
        {"id": "anthropic/claude-opus-4.8", "name": "Claude Opus 4.8"},
        {"id": "anthropic/claude-sonnet-4.6", "name": "Claude Sonnet 4.6"},
        {"id": "openai/gpt-6.3-astra", "name": "GPT-6.3 Astra"},
        {"id": "openai/gpt-6.2-sol", "name": "GPT-6.2 Sol"},
        {"id": "openai/gpt-6.1-terra", "name": "GPT-6.1 Terra"},
        {"id": "openai/gpt-6-luna", "name": "GPT-6 Luna"},
        {"id": "google/gemini-4-carbon", "name": "Gemini 4 Carbon"},
        {"id": "google/gemini-4-neon", "name": "Gemini 4 Neon"},
        {"id": "google/gemini-4-argon", "name": "Gemini 4 Argon"},
        {"id": "google/gemini-3.8-flash", "name": "Gemini 3.8 Flash"},
        {"id": "deepseek/deepseek-flash", "name": "DeepSeek Flash"},
    ],
    "anthropic": [
        {"id": "claude-opus-5.5", "name": "Claude Opus 5.5"},
        {"id": "claude-fable-5.2", "name": "Claude Fable 5.2"},
        {"id": "claude-opus-4.8", "name": "Claude Opus 4.8"},
        {"id": "claude-sonnet-4.6", "name": "Claude Sonnet 4.6"},
    ],
    "openai": [
        {"id": "gpt-6.3-astra", "name": "GPT-6.3 Astra"},
        {"id": "gpt-6.2-sol", "name": "GPT-6.2 Sol"},
        {"id": "gpt-6.1-terra", "name": "GPT-6.1 Terra"},
        {"id": "gpt-6-luna", "name": "GPT-6 Luna"},
    ],
    "gemini": [
        {"id": "gemini-4-carbon", "name": "Gemini 4 Carbon"},
        {"id": "gemini-4-neon", "name": "Gemini 4 Neon"},
        {"id": "gemini-4-hydrogen", "name": "Gemini 4 Hydrogen"},
        {"id": "gemini-4-argon", "name": "Gemini 4 Argon"},
        {"id": "gemini-3.8-flash", "name": "Gemini 3.8 Flash"},
    ],
}

PAW_CONFIG_SPEC: dict[str, Any] = {
    "schema_version": 1,
    "status": "active | draft | archived",
    "avatar": {
        "source": "none | repo | url",
        "path": "optional relative filename e.g. avatar.png when source == repo",
        "url": "optional external URL when source == url",
        "accent_color": "#6366f1",
    },
    "agent_config": {
        "agent_enabled": True,
        "model_provider": "openrouter | anthropic | openai | gemini",
        "model_name": "e.g. anthropic/claude-sonnet-4.6",
        "filesystem_mode": "off | readonly | sandbox",
        "terminal_mode": "off | approve_all | sandbox_auto",
        "workspace_subdir": "",
        "autonomy_level": "quiet | normal | active",
        "system_prompt_extra": "",
        "extra_toolsets": ["web", "cron", "skills", "memory"],
    },
    "mcp_grants": [
        {
            "server_id": "github",
            "enabled": True,
            "allowed_tools": [],
            "trust_override": "null | full | untrusted",
        }
    ],
}

mcp = FastMCP("character-core")


def _github_token() -> str:
    return (
        os.getenv("CHARACTER_CORE_GITHUB_TOKEN")
        or os.getenv("GITHUB_TOKEN")
        or os.getenv("GH_TOKEN")
        or ""
    ).strip()


def _github_headers(token: str) -> dict[str, str]:
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def _parse_version_tuple(name: str) -> tuple[int, int, int] | None:
    m = re.search(r"v?(\d+)\.(\d+)\.(\d+)$", name)
    if not m:
        return None
    return (int(m.group(1)), int(m.group(2)), int(m.group(3)))


def resolve_default_base_branch(
    client: httpx.Client,
    owner: str,
    repo: str,
    token: str,
) -> str:
    headers = _github_headers(token)
    branches_res = client.get(
        f"{GITHUB_API_BASE}/repos/{owner}/{repo}/branches?per_page=100",
        headers=headers,
    )
    branches_res.raise_for_status()
    branches = [b["name"] for b in branches_res.json()]

    published_tags: set[str] = set()
    rel_res = client.get(
        f"{GITHUB_API_BASE}/repos/{owner}/{repo}/releases?per_page=50",
        headers=headers,
    )
    if rel_res.is_success:
        published_tags = {
            r["tag_name"] for r in rel_res.json() if not r.get("draft", False)
        }

    unreleased = []
    for name in branches:
        if name.startswith("release/v"):
            ver = name.removeprefix("release/")
            if ver not in published_tags:
                unreleased.append(name)
    unreleased.sort(key=lambda n: _parse_version_tuple(n) or (999, 999, 999))
    return unreleased[0] if unreleased else "main"


def validate_character_payload(
    character_id: str,
    core_json: dict[str, Any],
    dialogue_examples: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    errors: list[str] = []
    if not CHARACTER_ID_RE.fullmatch(character_id):
        errors.append(
            "character_id must match ^[a-z0-9][a-z0-9_-]{0,60}$"
        )
    try:
        validate_character_core(core_json)
    except CharacterCoreValidationError as exc:
        errors.append(str(exc))

    if dialogue_examples is not None:
        for idx, item in enumerate(dialogue_examples):
            if not isinstance(item, dict):
                errors.append(f"dialogue_examples[{idx}] must be a JSON object")

    return {"valid": len(errors) == 0, "errors": errors}


def normalize_paw_config(paw_config: dict[str, Any] | None) -> dict[str, Any]:
    base: dict[str, Any] = {
        "schema_version": 1,
        "status": "active",
        "avatar": {
            "source": "none",
            "accent_color": "#6366f1",
        },
        "agent_config": {
            "agent_enabled": True,
            "model_provider": "openrouter",
            "model_name": "anthropic/claude-sonnet-4.6",
            "filesystem_mode": "off",
            "terminal_mode": "off",
            "workspace_subdir": "",
            "autonomy_level": "normal",
            "system_prompt_extra": "",
            "extra_toolsets": [],
        },
        "mcp_grants": [],
    }
    if not paw_config:
        return base
    merged = dict(base)
    if "status" in paw_config:
        merged["status"] = paw_config["status"]
    if isinstance(paw_config.get("avatar"), dict):
        merged["avatar"] = {**base["avatar"], **paw_config["avatar"]}
    if isinstance(paw_config.get("agent_config"), dict):
        merged["agent_config"] = {
            **base["agent_config"],
            **paw_config["agent_config"],
        }
    if isinstance(paw_config.get("mcp_grants"), list):
        merged["mcp_grants"] = paw_config["mcp_grants"]
    return merged


@mcp.tool()
def get_schema_and_specs() -> dict[str, Any]:
    """Return Character Core v1 JSON Schema and paw_config.json specification."""
    return {
        "character_core_v1_schema": CHARACTER_CORE_V1_SCHEMA,
        "paw_config_spec": PAW_CONFIG_SPEC,
        "character_id_pattern": CHARACTER_ID_RE.pattern,
    }


@mcp.tool()
def list_available_models(provider: str = "openrouter", limit: int = 30) -> dict[str, Any]:
    """List latest LLM models for PAW agent_config (fetches live OpenRouter catalog when possible)."""
    if provider == "openrouter":
        try:
            with httpx.Client(timeout=15.0) as client:
                res = client.get("https://openrouter.ai/api/v1/models")
                res.raise_for_status()
                data = res.json().get("data", [])
                sorted_models = sorted(
                    [m for m in data if isinstance(m, dict) and m.get("id")],
                    key=lambda m: (-(m.get("created") or 0), m["id"]),
                )[:limit]
                return {
                    "source": "openrouter_live",
                    "provider": provider,
                    "models": [
                        {"id": m["id"], "name": m.get("name", m["id"])}
                        for m in sorted_models
                    ],
                }
        except Exception as exc:
            return {
                "source": "fallback",
                "provider": provider,
                "warning": str(exc),
                "models": FALLBACK_MODELS["openrouter"][:limit],
            }
    return {
        "source": "fallback",
        "provider": provider,
        "models": FALLBACK_MODELS.get(provider, [])[:limit],
    }


@mcp.tool()
def list_characters(
    ref: str = "",
    owner: str = DEFAULT_OWNER,
    repo: str = DEFAULT_REPO,
) -> dict[str, Any]:
    """List production character IDs in the Character Core GitHub repository."""
    token = _github_token()
    with httpx.Client(timeout=20.0) as client:
        target_ref = ref.strip() or resolve_default_base_branch(client, owner, repo, token)
        res = client.get(
            f"{GITHUB_API_BASE}/repos/{owner}/{repo}/contents/production",
            params={"ref": target_ref},
            headers=_github_headers(token),
        )
        res.raise_for_status()
        ids = sorted(
            item["name"]
            for item in res.json()
            if isinstance(item, dict) and item.get("type") == "dir"
        )
        return {"owner": owner, "repo": repo, "ref": target_ref, "character_ids": ids}


@mcp.tool()
def get_character(
    character_id: str,
    ref: str = "",
    owner: str = DEFAULT_OWNER,
    repo: str = DEFAULT_REPO,
) -> dict[str, Any]:
    """Fetch character_core.json, dialogue_examples.jsonl, and paw_config.json for a character."""
    token = _github_token()
    headers = _github_headers(token)
    with httpx.Client(timeout=20.0) as client:
        target_ref = ref.strip() or resolve_default_base_branch(client, owner, repo, token)

        def _read_text(path: str) -> str | None:
            r = client.get(
                f"{GITHUB_API_BASE}/repos/{owner}/{repo}/contents/{path}",
                params={"ref": target_ref},
                headers=headers,
            )
            if r.status_code == 404:
                return None
            r.raise_for_status()
            payload = r.json()
            if payload.get("encoding") == "base64" and payload.get("content"):
                return base64.b64decode(payload["content"]).decode("utf-8")
            return None

        base = f"production/{character_id}"
        core_raw = _read_text(f"{base}/character_core.json")
        if core_raw is None:
            raise ValueError(f"{base}/character_core.json not found on ref {target_ref}")
        examples_raw = _read_text(f"{base}/dialogue_examples.jsonl")
        paw_raw = _read_text(f"{base}/paw_config.json")

        examples = (
            [json.loads(line) for line in examples_raw.splitlines() if line.strip()]
            if examples_raw
            else []
        )
        paw = json.loads(paw_raw) if paw_raw else normalize_paw_config(None)
        return {
            "character_id": character_id,
            "ref": target_ref,
            "core_json": json.loads(core_raw),
            "dialogue_examples": examples,
            "paw_config": paw,
        }


@mcp.tool()
def validate_character(
    character_id: str,
    core_json: dict[str, Any],
    dialogue_examples: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Validate character_id, character_core.json (v1 schema), and dialogue_examples."""
    return validate_character_payload(character_id, core_json, dialogue_examples)


@mcp.tool()
def create_character_pr(
    character_id: str,
    core_json: dict[str, Any],
    pr_title: str,
    pr_body: str = "",
    base_branch: str = "",
    dialogue_examples: list[dict[str, Any]] | None = None,
    paw_config: dict[str, Any] | None = None,
    avatar_base64: str | None = None,
    avatar_filename: str = "avatar.png",
    owner: str = DEFAULT_OWNER,
    repo: str = DEFAULT_REPO,
) -> dict[str, Any]:
    """Validate a character bundle, commit it to a new branch, and open a GitHub Pull Request."""
    check = validate_character_payload(character_id, core_json, dialogue_examples)
    if not check["valid"]:
        raise ValueError("Validation failed: " + "; ".join(check["errors"]))

    token = _github_token()
    if not token:
        raise RuntimeError(
            "GitHub token missing. Set CHARACTER_CORE_GITHUB_TOKEN or GITHUB_TOKEN."
        )

    headers = _github_headers(token)
    normalized_paw = normalize_paw_config(paw_config)
    if avatar_base64:
        normalized_paw["avatar"]["source"] = "repo"
        normalized_paw["avatar"]["path"] = avatar_filename

    with httpx.Client(timeout=30.0) as client:
        target_base = base_branch.strip() or resolve_default_base_branch(
            client, owner, repo, token
        )

        ref_res = client.get(
            f"{GITHUB_API_BASE}/repos/{owner}/{repo}/git/ref/heads/{target_base}",
            headers=headers,
        )
        ref_res.raise_for_status()
        base_commit_sha = ref_res.json()["object"]["sha"]

        commit_res = client.get(
            f"{GITHUB_API_BASE}/repos/{owner}/{repo}/git/commits/{base_commit_sha}",
            headers=headers,
        )
        commit_res.raise_for_status()
        base_tree_sha = commit_res.json()["tree"]["sha"]

        dir_path = f"production/{character_id}"
        files: list[tuple[str, str, str]] = [
            (
                f"{dir_path}/character_core.json",
                json.dumps(core_json, ensure_ascii=False, indent=2) + "\n",
                "utf-8",
            ),
            (
                f"{dir_path}/paw_config.json",
                json.dumps(normalized_paw, ensure_ascii=False, indent=2) + "\n",
                "utf-8",
            ),
        ]
        if dialogue_examples:
            jsonl = "\n".join(json.dumps(ex, ensure_ascii=False) for ex in dialogue_examples) + "\n"
            files.append((f"{dir_path}/dialogue_examples.jsonl", jsonl, "utf-8"))
        if avatar_base64:
            files.append((f"{dir_path}/{avatar_filename}", avatar_base64, "base64"))

        tree_entries = []
        for path, content, encoding in files:
            blob_res = client.post(
                f"{GITHUB_API_BASE}/repos/{owner}/{repo}/git/blobs",
                headers=headers,
                json={"content": content, "encoding": encoding},
            )
            blob_res.raise_for_status()
            tree_entries.append(
                {
                    "path": path,
                    "mode": "100644",
                    "type": "blob",
                    "sha": blob_res.json()["sha"],
                }
            )

        tree_res = client.post(
            f"{GITHUB_API_BASE}/repos/{owner}/{repo}/git/trees",
            headers=headers,
            json={"base_tree": base_tree_sha, "tree": tree_entries},
        )
        tree_res.raise_for_status()

        new_commit_res = client.post(
            f"{GITHUB_API_BASE}/repos/{owner}/{repo}/git/commits",
            headers=headers,
            json={
                "message": pr_title,
                "tree": tree_res.json()["sha"],
                "parents": [base_commit_sha],
            },
        )
        new_commit_res.raise_for_status()

        stamp = datetime.now(UTC).strftime("%Y%m%d%H%M%S")
        branch_name = f"ai/char-{character_id}-{stamp}"
        create_ref_res = client.post(
            f"{GITHUB_API_BASE}/repos/{owner}/{repo}/git/refs",
            headers=headers,
            json={"ref": f"refs/heads/{branch_name}", "sha": new_commit_res.json()["sha"]},
        )
        create_ref_res.raise_for_status()

        pr_res = client.post(
            f"{GITHUB_API_BASE}/repos/{owner}/{repo}/pulls",
            headers=headers,
            json={
                "title": pr_title,
                "body": pr_body or f"Created/updated `{character_id}` via character-core MCP.",
                "head": branch_name,
                "base": target_base,
            },
        )
        pr_res.raise_for_status()
        pr_data = pr_res.json()
        return {
            "pr_number": pr_data["number"],
            "pr_url": pr_data["html_url"],
            "branch_name": branch_name,
            "base_branch": target_base,
        }


def main() -> None:
    mcp.run(transport="stdio")


if __name__ == "__main__":
    main()
