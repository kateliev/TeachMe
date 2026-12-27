"""Tests for the math curriculum, the hand-made data and the build.   Run: pytest subjects/math/tests"""
import importlib.util
import json
import pathlib
import sys

TOOLS = pathlib.Path(__file__).resolve().parent.parent / "tools"
sys.path[:0] = [str(TOOLS.parents[2] / "shared" / "tools")]

import curriculum  # noqa: E402

# BEL has a tools/build.py too: load this one under its own name, so both test folders can run together.
_spec = importlib.util.spec_from_file_location("math_build", TOOLS / "build.py")
build = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(build)

SUBJECT = TOOLS.parent
GRADES = curriculum.load(SUBJECT)
SKILLS = curriculum.skills(GRADES)
CONTENT = build.load_content()


def test_curriculum_has_no_problems():
    assert curriculum.check(SUBJECT, GRADES) == []


def test_content_has_no_problems():
    assert build.check_content(CONTENT, SKILLS) == []


def test_grades_and_every_area():
    assert [g["grade"] for g in GRADES] == [1, 2, 3, 4, 5, 6]
    for g in (1, 2, 3, 4):
        areas = {s["area"] for s in SKILLS.values() if s["grade"] == g}
        assert areas == build.AREAS, g
    for g in (5, 6):
        assert {s["area"] for s in SKILLS.values() if s["grade"] == g} == build.AREAS_6, g


def test_every_skill_has_quote_page_terms_and_params_where_numbers_matter():
    for s in SKILLS.values():
        assert s["quote"] and s["page"] >= 1 and s["terms"], s["id"]
        if s["area"] == "Числа" or s["area"] == "Моделиране":
            assert "params" in s, s["id"]


def test_with_and_without_crossing_are_separate_skills():
    pairs = [("g1.num.addsub_20", "g1.num.addsub_20_cross"), ("g2.num.addsub_100", "g2.num.addsub_100_cross"),
             ("g3.num.addsub_1000", "g3.num.addsub_1000_cross")]
    for a, b in pairs:
        assert SKILLS[a]["params"]["cross"] is False and SKILLS[b]["params"]["cross"] is True


def test_fact_skills():
    facts = sorted(s["id"] for s in SKILLS.values() if s.get("facts"))
    assert facts == ["g1.num.addsub_10", "g1.num.addsub_20", "g1.num.addsub_20_cross", "g1.num.addsub_5", "g2.num.mul_table"]


def test_noun_forms():
    for n in CONTENT["nouns"]:
        assert n["sg"] and n["pl"] and n["count"], n["id"]
        if n["gender"] == "m" and not n.get("person"):
            assert n["count"] != n["pl"], f"{n['id']}: masculine nouns have a count form (5 молива)"


def test_nothing_is_marked_verified_by_the_agent():
    for n in CONTENT["nouns"]:
        assert n.get("verified") is False, n["id"]
    for key in ("names", "problems", "units", "money", "mistakes"):
        assert CONTENT[key].get("verified") is False, key


def test_time_units_are_not_same_unit_operations():
    for u in CONTENT["units"]["units"]:
        if u["quantity"] in ("time", "calendar", "year"):
            assert u.get("same_unit_ops") is False, u["id"]


def test_money_is_euro():
    assert CONTENT["money"]["currency"] == "EUR"
    assert {i["value"] for i in CONTENT["money"]["items"]} >= {1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000}


def test_unknown_placeholder_is_caught():
    errs = []
    build.check_placeholders({"id": "x", "text": "{a item} {q}", "ask": "", "items": ["fruit"]}, errs)
    assert errs and "{q}" in errs[0]


def test_build_release_and_draft(tmp_path):
    assert build.main([], out_dir=tmp_path) == 0
    rel = json.loads((tmp_path / "content.json").read_text(encoding="utf-8"))
    assert rel["meta"]["draft"] is False and rel["nouns"] == [] and rel["templates"] == []
    assert build.main(["--draft"], out_dir=tmp_path) == 0
    dr = json.loads((tmp_path / "content.json").read_text(encoding="utf-8"))
    assert dr["meta"]["draft"] is True and len(dr["nouns"]) == len(CONTENT["nouns"])
    cur = json.loads((tmp_path / "curriculum.json").read_text(encoding="utf-8"))
    assert len(cur["skills"]) == len(SKILLS)
