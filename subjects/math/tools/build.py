"""Check the math curriculum and data, then write the JSON the app loads (data/*.json).

    python subjects/math/tools/build.py           # release: only data the owner verified
    python subjects/math/tools/build.py --draft   # also unverified data; the app shows a "draft" badge

Stops with exit code 1 and writes nothing if a check fails.
"""
from __future__ import annotations

import argparse
import datetime
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parents[2] / "shared" / "tools")]
import curriculum  # noqa: E402  (shared/tools)

import yaml  # noqa: E402

ROOT = HERE.parent
CONTENT = ROOT / "content"
LICENSE = "TeachMe, Математика: data. CC BY-NC-SA 4.0 (see LICENSE-CONTENT)."

AREAS = {"Числа", "Геометрични фигури и тела", "Измерване", "Моделиране"}
# Grades V–VII name their areas differently (the expected results of the grade-VI programme).
AREAS_6 = {"Числа. Алгебра", "Фигури и тела", "Функции. Измерване", "Логически знания",
           "Елементи от вероятности и статистика", "Моделиране"}
PARAM_KEYS = {"max", "ops", "cross", "tens", "table", "factors", "digits", "steps", "kinds", "units", "coins",
              "shapes", "minutes", "parts", "measure",
              "min", "dens", "exps"}   # grade VI: negative numbers, denominators of fractions, biggest exponent
# The relations js/problems.js knows (keep in step with KINDS there; the JS tests check it the other way).
KINDS = {"join", "take", "compare_diff", "more", "less", "more_total", "less_total", "more_less_sum",
         "times_more", "times_less", "times_total", "groups", "share", "groups_plus",
         "more_indirect", "less_indirect", "more_indirect_total", "more_times",
         "price", "price_change", "perimeter_fence", "perimeter_square", "area_rect", "area_square", "area_side"}
NUMBERS = set("abdekmnpx")
PLACEHOLDER = re.compile(r"\{([^{}]+)\}")
MEASURE_UNITS = {"cm", "kg", "eur", "m", "m2"}


def read(name: str) -> dict:
    return yaml.safe_load((CONTENT / name).read_text(encoding="utf-8"))


def load_content() -> dict:
    return {"nouns": read("nouns.yaml")["nouns"], "names": read("names.yaml"), "problems": read("problems.yaml"),
            "units": read("units.yaml"), "money": read("money.yaml"), "mistakes": read("mistakes.yaml")}


def check_placeholders(t: dict, errs: list[str]) -> None:
    for field in ("text", "ask"):
        for ph in PLACEHOLDER.findall(t.get(field, "")):
            ok = (ph in NUMBERS or ph in ("N1", "N2", "N3", "both")
                  or re.fullmatch(r"[abdekmnpx] (item|cont)", ph)
                  or re.fullmatch(r"(item|cont):(sg|pl|kolko|one|One|each)", ph)
                  or re.fullmatch(r"N[123]:[^|{}]+\|[^|{}]+", ph))
            if not ok:
                errs.append(f"template {t['id']}: unknown placeholder {{{ph}}}")
    whole = t.get("text", "") + t.get("ask", "")
    if "item" in whole and not t.get("items"):
        errs.append(f"template {t['id']}: uses item but has no items tags")
    if "cont" in whole and not t.get("cont"):
        errs.append(f"template {t['id']}: uses cont but has no cont tags")


def check_content(c: dict, skills: dict) -> list[str]:
    errs: list[str] = []
    ids = set()
    for n in c["nouns"]:
        for k in ("id", "sg", "pl", "count", "gender", "tags"):
            if k not in n:
                errs.append(f"noun {n.get('id', '?')}: missing {k}")
        if n.get("id") in ids:
            errs.append(f"noun {n['id']}: duplicate id")
        ids.add(n.get("id"))
        if n.get("gender") not in ("m", "f", "n"):
            errs.append(f"noun {n.get('id')}: gender must be m, f or n")
        if (n.get("gender") != "m" or n.get("person")) and n.get("count") != n.get("pl"):
            errs.append(f"noun {n.get('id')}: only masculine non-person nouns have a count form different from the plural")
        if "max" in n and (not isinstance(n["max"], int) or n["max"] < 10):
            errs.append(f"noun {n.get('id')}: max must be an integer >= 10")
    tags = {t for n in c["nouns"] for t in n["tags"]}
    names = c["names"]["names"]
    if len({x["name"] for x in names}) != len(names):
        errs.append("names: duplicate name")
    for x in names:
        if x.get("g") not in ("m", "f"):
            errs.append(f"name {x.get('name')}: g must be m or f")
    if sum(x["g"] == "f" for x in names) < 3 or sum(x["g"] == "m" for x in names) < 3:
        errs.append("names: need at least 3 of each gender")
    tids = set()
    for t in c["problems"]["templates"]:
        if t["id"] in tids:
            errs.append(f"template {t['id']}: duplicate id")
        tids.add(t["id"])
        if t.get("kind") not in KINDS:
            errs.append(f"template {t['id']}: unknown kind {t.get('kind')}")
        for tag in t.get("items", []) + t.get("cont", []):
            if tag not in tags:
                errs.append(f"template {t['id']}: no noun has the tag {tag}")
        if t.get("unit") and t["unit"] not in MEASURE_UNITS:
            errs.append(f"template {t['id']}: unknown unit {t['unit']}")
        if "max" in t and (not isinstance(t["max"], int) or t["max"] < 5):
            errs.append(f"template {t['id']}: max must be an integer >= 5")
        if "minMax" in t and (not isinstance(t["minMax"], int) or t["minMax"] < 10):
            errs.append(f"template {t['id']}: minMax must be an integer >= 10")
        if "extra" in t and (not isinstance(t["extra"], list) or len(t["extra"]) != 2 or "{x}" not in (t.get("text", "") + t.get("ask", ""))):
            errs.append(f"template {t['id']}: extra must be [lo, hi] and text must use {{x}}")
        check_placeholders(t, errs)
    units = {u["id"] for u in c["units"]["units"]}
    for cv in c["units"]["conversions"]:
        if cv["big"] not in units or cv["small"] not in units:
            errs.append(f"conversion {cv}: unknown unit")
    mistakes = set(c["mistakes"]["mistakes"])
    templates = c["problems"]["templates"]
    for s in skills.values():
        areas = AREAS if s["grade"] <= 4 else AREAS_6
        if s.get("area") not in areas:
            errs.append(f"{s['id']}: area must be one of {sorted(areas)}")
        p = s.get("params", {})
        extra = set(p) - PARAM_KEYS
        if extra:
            errs.append(f"{s['id']}: unknown params {sorted(extra)}")
        for m in s.get("mistakes", []):
            if m not in mistakes:
                errs.append(f"{s['id']}: unknown mistake rule {m}")
        for u in p.get("units", []):
            if u not in units and u != "eur":
                errs.append(f"{s['id']}: unknown unit {u}")
        for k in p.get("kinds", []):
            if k not in KINDS:
                errs.append(f"{s['id']}: unknown problem kind {k}")
            fits = [t for t in templates if t["kind"] == k and template_fits(t, p)]
            if not fits:
                errs.append(f"{s['id']}: no template for kind {k}" + (f" with units {p['units']}" if p.get("units") else ""))
    return errs


def template_fits(t: dict, p: dict) -> bool:
    """Same rule as fits() in js/problems.js: a measure template needs its unit in the skill's units;
    a skill with `measure: true` takes only measure templates; `minMax` limits to higher-range skills, and a skill
    with numbers above 1000 takes only templates made for big numbers (minMax ≥ 10000)."""
    if t.get("minMax") and (p.get("max") or 0) < t["minMax"]:
        return False
    if (p.get("max") or 0) > 1000 and (t.get("minMax") or 0) < 10000:
        return False
    if t.get("unit"):
        return t["unit"] in p.get("units", [])
    return not p.get("measure")


def curriculum_json() -> dict:
    grades = curriculum.load(ROOT)
    skills = curriculum.skills(grades)
    return {
        "_license": LICENSE,
        "grades": [{"grade": g["grade"], "source": g["url"]} for g in grades],
        "skills": [{k: v for k, v in s.items() if k != "also"}
                   for s in sorted(skills.values(), key=lambda s: (s["grade"], s["order"]))],
        "topics": curriculum.topics(grades),
        "terms": list(curriculum.terms(grades).values()),
    }


def content_json(c: dict, draft: bool) -> dict:
    keep = (lambda e: True) if draft else (lambda e: e.get("verified") is True)
    block = lambda d: d if draft or d.get("verified") else None  # noqa: E731
    return {
        "_license": LICENSE,
        "meta": {"draft": draft, "built": datetime.date.today().isoformat()},
        "nouns": [n for n in c["nouns"] if keep(n)],
        "names": (block(c["names"]) or {"names": []})["names"],
        "templates": [t for t in c["problems"]["templates"] if draft or (c["problems"].get("verified") or t.get("verified"))],
        "units": block(c["units"]) or {"units": [], "conversions": [], "months": [], "weekdays": []},
        "money": block(c["money"]) or {},
        "mistakes": (block(c["mistakes"]) or {"mistakes": {}})["mistakes"],
    }


def check_all() -> list[str]:
    grades = curriculum.load(ROOT)
    return curriculum.check(ROOT, grades) + check_content(load_content(), curriculum.skills(grades))


def main(argv=None, out_dir: pathlib.Path | None = None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--draft", action="store_true", help="include unverified data")
    args = ap.parse_args(argv)
    problems = check_all()
    if problems:
        print("\n".join(problems))
        print(f"{len(problems)} problems; nothing written")
        return 1
    out_dir = out_dir or ROOT / "data"
    out_dir.mkdir(exist_ok=True)
    data = {"curriculum": curriculum_json(), "content": content_json(load_content(), args.draft)}
    for name, d in data.items():
        (out_dir / f"{name}.json").write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    c = data["content"]
    print(f"wrote {out_dir}: {len(data['curriculum']['skills'])} skills, {len(c['nouns'])} nouns, "
          f"{len(c['templates'])} templates, draft={c['meta']['draft']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
