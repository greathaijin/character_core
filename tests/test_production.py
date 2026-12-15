"""Check the actual characters shipped to PAW, independently of the samples."""

import json
import re
from pathlib import Path

from charactor_core import validate_character_core


def test_production_characters() -> None:
    root = Path(__file__).parents[1] / "production"
    characters = [p for p in root.iterdir() if p.is_dir()]
    assert characters
    for folder in characters:
        assert re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,60}", folder.name)
        core = json.loads((folder / "character_core.json").read_text("utf-8"))
        validate_character_core(core)
        name = core["identity"]["name"]["canonical"]
        assert name.strip() and len(name) <= 100
        examples = folder / "dialogue_examples.jsonl"
        if examples.exists():
            for line in examples.read_text("utf-8").splitlines():
                if line.strip():
                    assert isinstance(json.loads(line), dict)
