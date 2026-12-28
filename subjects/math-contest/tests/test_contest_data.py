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
    for f in build.PROGRAMME.glob("grade-*.yaml"):
        assert "НЕ Е УЧЕБНА ПРОГРАМА НА МОН" in f.read_text(encoding="utf-8"), f.name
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


def test_a_few_grade_4_bank_answers_by_brute_force():
    import itertools
    by = {p["id"]: p for p in PROBLEMS}
    # Иво: half to his sister, then a third of the rest, 20 left
    assert int(by["g4-parts-3"]["answer"]) == next(x for x in range(2, 1000, 2) if (x // 2) % 3 == 0 and x // 2 - x // 6 == 20)
    assert int(by["g4-parts-5"]["answer"]) == next(x for x in range(12, 1000, 12) if x // 3 - x // 4 == 10)
    # the dog runs as long as the children walk
    assert int(by["g4-move-4"]["answer"]) == 150 * next(t for t in range(1, 100) if (60 + 40) * t == 1500)
    assert int(by["g4-sums-3"]["answer"]) == sum(10 + 2 * i for i in range(15))
    assert int(by["g4-sums-5"]["answer"]) == len(range(7, 100, 4))
    assert int(by["g4-period-4"]["answer"]) == [c for _ in range(10) for c in "ччссс"][:48].count("с")
    assert int(by["g4-period-5"]["answer"]) == int("".join(map(str, range(1, 40)))[49])
    assert by["g4-period-1"]["answer"] == ("МАТЕМАТИКА" * 10)[99]
    assert int(by["g4-period-3"]["answer"]) == 3 ** 30 % 10
    # three clubs: count the children region by region from a list
    kids = [{"ш"}] * 5 + [{"м"}] * 2 + [{"р"}] * 5 + [{"ш", "м"}] * 2 + [{"ш", "р"}] * 1 + [{"м", "р"}] * 3 + [{"ш", "м", "р"}] * 2
    assert [sum(c in k for k in kids) for c in "шмр"] == [10, 9, 11]
    assert [sum({a, b} <= k for k in kids) for a, b in ("шм", "шр", "мр")] == [4, 3, 5]
    assert int(by["g4-venn-3"]["answer"]) == len(kids)
    # letter sums: exactly one solution
    sols = []
    for a, b, c in itertools.permutations(range(10), 3):
        if a and b and c and 11 * (a + b + c) == 100 * a + 10 * b + c:
            sols.append(100 * a + 10 * b + c)
    assert sols == [int(by["g4-rebus-3"]["answer"])]
    assert {a + b for a in range(1, 10) for b in range(1, 10) if 10 * a + b + 10 * b + a == 165} == {int(by["g4-rebus-2"]["answer"])}
    stars = [(x, y) for x in range(10) for y in range(10) for z in range(1, 10) if 300 + 10 * x + 8 + 50 + y == 100 * z + 25]
    assert len(stars) == 1
    # painted boxes
    def painted(a, b, c):
        n = [0] * 4
        for x, y, z in itertools.product(range(a), range(b), range(c)):
            n[(x in (0, a - 1)) + (y in (0, b - 1)) + (z in (0, c - 1))] += 1
        return n
    assert int(by["g4-cubes-2"]["answer"]) == painted(3, 3, 3)[0]
    assert int(by["g4-cubes-3"]["answer"]) == painted(5, 5, 5)[1]
    assert int(by["g4-cubes-4"]["answer"]) == painted(2, 3, 4)[2]
    # knights and liars: try every case
    ok = [t for t in itertools.product([True, False], repeat=3)
          if t[0] == all(not x for x in t) and t[1] == (sum(t) == 1)]
    assert len(ok) == 1 and sum(ok[0]) == int(by["g4-truth-3"]["answer"])
    who = [c for c in "АБВ" if [c != "А", c == "А", c != "В"].count(True) == 1]
    assert who == ["В"] and by["g4-truth-1"]["answer"] == "Вики"
    assert int(by["g4-boxes-4"]["answer"]) == -(-26 // 7)
