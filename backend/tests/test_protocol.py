import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RULE_TYPES = {"window", "anchor", "order", "needs_result", "day_relation", "condition"}


def load_protocols():
    return [json.loads(p.read_text(encoding="utf-8")) for p in (ROOT / "protocols").glob("*.json")]


def test_rule_types_are_known():
    for protocol in load_protocols():
        for rule in protocol["rules"]:
            assert rule["type"] in RULE_TYPES, (protocol["study_id"], rule)


def test_soa_references_exist():
    for protocol in load_protocols():
        visits = {v["id"] for v in protocol["visits"]}
        activities = {a["id"] for a in protocol["activities"]}
        for entry in protocol["soa"]:
            assert entry["visit"] in visits, entry
            assert entry["activity"] in activities, entry
