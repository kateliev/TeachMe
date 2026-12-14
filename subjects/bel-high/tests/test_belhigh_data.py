"""Tests for the grade-VIII curriculum, the content and the build.   Run: pytest subjects/bel-high/tests"""
import importlib.util
import json
import pathlib
import sys

TOOLS = pathlib.Path(__file__).resolve().parent.parent / "tools"
sys.path[:0] = [str(TOOLS.parents[2] / "shared" / "tools")]

import curriculum  # noqa: E402

# other subjects have a tools/build.py too: load this one under its own name
_spec = importlib.util.spec_from_file_location("belhigh_build", TOOLS / "build.py")
build = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(build)

SUBJECT = TOOLS.parent


def test_curriculum_has_no_problems():
    assert curriculum.check(SUBJECT) == []


def test_content_has_no_problems():
    assert build.check_content() == []


def test_every_comma_rule_is_used_and_every_used_rule_exists():
    rules = {r["id"] for r in build.read("punctuation.yaml")["rules"]}
    used = {g["rule"] for f in ("sentences.yaml", "simple.yaml") for s in build.read(f)["sentences"] for g in s["gaps"]}
    assert used <= rules
    assert rules - used == set(), f"rules without a sentence: {rules - used}"


def test_every_kind_of_clause_has_sentences():
    sents = build.read("sentences.yaml")["sentences"]
    subs = [x for s in sents for x in s.get("sub", [])]
    for t in build.SUBS:
        assert sum(x["type"] == t for x in subs) >= 10, t
    for a in build.ADV:
        assert sum(x.get("adv") == a for x in subs) >= 3, a
    for k in build.KINDS:
        assert sum(s["kind"] == k for s in sents) >= 15, k


def test_nothing_is_verified_by_the_agent():
    for f in build.CONTENT.glob("*.yaml"):
        doc = build.read(f.name)
        assert doc.get("verified") in (None, False), f.name
        for v in doc.values():
            if isinstance(v, list):
                assert all(not (isinstance(e, dict) and e.get("verified") is True) for e in v), f.name


def test_release_build_keeps_only_verified(tmp_path):
    assert build.main([], out_dir=tmp_path) == 0
    data = json.loads((tmp_path / "content.json").read_text(encoding="utf-8"))
    assert data["sentences"]["sentences"] == [] and data["meta"]["draft"] is False
