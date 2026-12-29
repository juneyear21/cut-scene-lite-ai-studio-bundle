"""The language of a video, from its reel.json. This pack makes Hindi videos."""
import json
from pathlib import Path


def reel_lang(reel):
    f = Path(reel) / "reel.json"
    return (json.loads(f.read_text()).get("lang") or None) if f.exists() else None


def english(lang):
    return not lang or lang.lower().split("-")[0] == "en"
