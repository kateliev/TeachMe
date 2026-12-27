"""Tests for the methods list, the problem bank and the build.   Run: pytest subjects/math-contest/tests"""
import importlib.util
import json
import pathlib
import re

TOOLS = pathlib.Path(__file__).resolve().parent.parent / "tools"
# other subjects have a tools/build.py too: load this one under its own name
_spec = importlib.util.spec_from_file_location("contest_build", TOOLS / "build.py")
build = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(build)

PROBLEMS = build.read(build.CONTENT / "problems.yaml")["problems"]


def test_programme_and_problems_have_no_problems():
    assert build.check_all() == []


def test_not_tied_to_the_official_programme():
    cur = build.curriculum_json()
    assert cur["official"] is False and cur["grades"] == []
    text = (build.PROGRAMME / "grade-3.yaml").read_text(encoding="utf-8")
    assert "НЕ Е УЧЕБНА ПРОГРАМА НА МОН" in text
    assert all("quote" not in s and "page" not in s for s in cur["skills"])


def test_every_method_has_bank_problems():
    methods = {t["method"] for t in build.curriculum_json()["topics"]}
    have = {p["skill"].split(".")[1] for p in PROBLEMS}
    assert methods == have


def test_no_trace_of_sources():
    for f in [build.CONTENT / "problems.yaml", *build.ROOT.glob("lessons/*.md")]:
        text = f.read_text(encoding="utf-8")
        assert not build.SOURCE_WORDS.search(text), f.name


def test_choice_answers_in_a_contest_style():
    for p in PROBLEMS:
        if "options" in p and all(isinstance(o, int) for o in p["options"]):
            assert p["options"] == sorted(p["options"]), f"{p['id']}: number options in order"


def test_nothing_is_verified_by_the_agent():
    assert all(p.get("verified") is not True for p in PROBLEMS)


def test_release_build_keeps_only_verified(tmp_path):
    assert build.main([], out_dir=tmp_path) == 0
    data = json.loads((tmp_path / "content.json").read_text(encoding="utf-8"))
    assert data["problems"]["problems"] == [] and data["meta"]["draft"] is False


def test_a_few_bank_answers_by_brute_force():
    by = {p["id"]: p for p in PROBLEMS}
    assert int(by["list-3"]["answer"]) == sum("7" in str(x) for x in range(10, 100))
    assert int(by["list-2"]["answer"]) == sum(set(str(x)) <= {"2", "5"} for x in range(100, 1000))
    assert int(by["digits-1"]["answer"]) == len(range(10, 100))
    assert int(by["digits-3"]["answer"]) == next(x for x in range(1, 10000) if sum(map(int, str(x))) == 20)
    diff = [x for x in range(100, 1000) if len(set(str(x))) == 3]
    assert int(by["digits-4"]["answer"]) == max(diff) - min(diff)
    assert [x for x in range(10, 100) if sum(map(int, str(x))) == 10 and int(str(x)[::-1]) - x == 36] == [int(by["digits-2"]["answer"])]
    assert int(by["count-2"]["answer"]) == sum((3 - k) ** 2 for k in range(3))
    assert int(by["assume-4"]["answer"]) == next(r for r in range(13) if 5 * r - 2 * (12 - r) == 46)
    assert int(by["time-2"]["answer"]) == next(x for x in range(1, 50) if 63 + x == 4 * (9 + x))
    days = ["понеделник", "вторник", "сряда", "четвъртък", "петък", "събота", "неделя"]
    assert by["time-3"]["answer"] == days[(31 + 28) % 7]
    assert int(by["pattern-3"]["answer"]) == [c for k in range(1, 8) for c in "б" * k + "ч" * k][:25].count("б")
    # the line of four children
    import itertools
    sols = [p for p in itertools.permutations(["Дара", "Мира", "Калин", "Тони"])
            if p[0] == "Дара" and p.index("Мира") not in (0, 3) and p.index("Калин") == p.index("Мира") + 1 and p.index("Тони") != 3]
    assert len(sols) == 1 and sols[0].index("Тони") == 1
