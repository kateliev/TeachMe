"""Check the methods list and the problem bank of Състезателна математика, then write the JSON the app loads.

    python subjects/math-contest/tools/build.py           # release: only problems the owner verified
    python subjects/math-contest/tools/build.py --draft   # also unverified problems; the app shows a "draft" badge

This section is NOT tied to the МОН programme. Its "curriculum" is our own list of solving methods
(programme/grade-*.yaml): there are no quotes and no pages to check, so it does not use shared/tools/curriculum.py.
The JSON has the same form as the other subjects' (skills, topics), so the shared app shell can show it.
Stops with exit code 1 and writes nothing on a problem.
"""
from __future__ import annotations

import argparse
import datetime
import json
import pathlib
import re
import sys

import yaml

LICENSE = "TeachMe, Състезателна математика: data. CC BY-NC-SA 4.0 (see LICENSE-CONTENT)."
ROOT = pathlib.Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
PROGRAMME = ROOT / "programme"
LEVELS = ("easy", "hard")
SKILL_RE = re.compile(r"^g(\d+)\.([a-z]+)\.(easy|hard)$")
TOPIC_RE = re.compile(r"^g(\d+)\.t\d+$")
TOPIC_KEYS = {"id", "method", "title_bg", "text_bg", "lesson"}
SKILL_KEYS = {"id", "title_bg", "topic", "order", "requires"}
PROBLEM_KEYS = {"id", "skill", "text", "answer", "options", "unit", "hint", "solution", "figure", "verified"}
FIGURES = {"fan": {"parts", "layers"}, "points": {"n"}, "grid": {"cols", "rows"}, "streets": {"cols", "rows"},
           "cube": {"a", "b", "c"}, "stairs": {"n"}}
# words that point to where a problem came from: the owner wants no trace of that in the data
SOURCE_WORDS = re.compile(r"кенгуру|олимпиад|състезание\s+[„\"«]|\b(19|20)\d\d\b|задача\s+№|kangaroo", re.I)


def read(path: pathlib.Path):
    return yaml.safe_load(path.read_text(encoding="utf-8"))


def load_programme() -> list[dict]:
    return sorted((read(f) | {"_file": f.name} for f in PROGRAMME.glob("grade-*.yaml")), key=lambda d: d["grade"])


def check_programme(grades: list[dict]) -> list[str]:
    errs: list[str] = []
    ids: dict[str, dict] = {}
    for g in grades:
        gr = g["grade"]
        topics = g.get("topics", [])
        tids = [t.get("id") for t in topics]
        methods = set()
        for t in topics:
            tid = t.get("id", "?")
            m = TOPIC_RE.match(str(tid))
            if not m or int(m.group(1)) != gr:
                errs.append(f"topic {tid}: id must look like g{gr}.t<n>")
            if set(t) - TOPIC_KEYS:
                errs.append(f"topic {tid}: unknown keys {sorted(set(t) - TOPIC_KEYS)}")
            for k in TOPIC_KEYS:
                if not t.get(k):
                    errs.append(f"topic {tid}: missing {k}")
            if t.get("method") in methods:
                errs.append(f"topic {tid}: method {t.get('method')} used twice")
            methods.add(t.get("method"))
            if t.get("lesson") and not (ROOT / t["lesson"]).exists():
                errs.append(f"topic {tid}: lesson file {t['lesson']} is missing")
        method_of = {t.get("id"): t.get("method") for t in topics}
        orders = set()
        last = 0
        for s in sorted(g.get("skills", []), key=lambda x: x.get("order", 0)):
            sid = s.get("id", "?")
            m = SKILL_RE.match(str(sid))
            if sid in ids:
                errs.append(f"{sid}: duplicate id")
            ids[sid] = {**s, "grade": gr}
            if not m or int(m.group(1)) != gr:
                errs.append(f"{sid}: id must look like g{gr}.<method>.<easy|hard>")
            elif method_of.get(s.get("topic")) != m.group(2):
                errs.append(f"{sid}: its method is not the method of topic {s.get('topic')}")
            if set(s) - SKILL_KEYS:
                errs.append(f"{sid}: unknown keys {sorted(set(s) - SKILL_KEYS)}")
            for k in ("title_bg", "topic", "order"):
                if k not in s:
                    errs.append(f"{sid}: missing {k}")
            if s.get("order") in orders:
                errs.append(f"{sid}: order {s.get('order')} used twice")
            orders.add(s.get("order"))
            if s.get("topic") in tids:
                k = tids.index(s["topic"])
                if k < last:
                    errs.append(f"{sid}: topic {s['topic']} comes after a skill of a later topic")
                last = max(last, k)
            else:
                errs.append(f"{sid}: unknown topic {s.get('topic')}")
        for t in topics:
            mine = [s for s in g.get("skills", []) if s.get("topic") == t.get("id")]
            if sorted(SKILL_RE.match(s["id"]).group(3) for s in mine if SKILL_RE.match(s.get("id", ""))) != sorted(LEVELS):
                errs.append(f"topic {t.get('id')}: needs exactly one easy and one hard level")
    for sid, s in ids.items():
        for r in s.get("requires", []):
            if r not in ids:
                errs.append(f"{sid}: requires unknown skill {r}")
            elif ids[r]["grade"] > s["grade"] or (ids[r]["grade"] == s["grade"] and ids[r]["order"] >= s["order"]):
                errs.append(f"{sid}: requires a later skill {r}")
    return errs


def check_problems(skill_ids: set[str]) -> list[str]:
    errs: list[str] = []
    seen = set()
    doc = read(CONTENT / "problems.yaml")
    for p in doc.get("problems", []):
        pid = p.get("id", "?")
        if pid in seen:
            errs.append(f"{pid}: duplicate id")
        seen.add(pid)
        if set(p) - PROBLEM_KEYS:
            errs.append(f"{pid}: unknown keys {sorted(set(p) - PROBLEM_KEYS)}")
        for k in ("skill", "text", "answer", "hint", "solution"):
            if p.get(k) in (None, ""):
                errs.append(f"{pid}: missing {k}")
        if "verified" not in p:
            errs.append(f"{pid}: no verified flag")
        if p.get("skill") not in skill_ids:
            errs.append(f"{pid}: unknown skill {p.get('skill')}")
        opts = p.get("options")
        if opts is not None:
            so = [str(o) for o in opts]
            if len(so) < 2 or len(set(so)) != len(so):
                errs.append(f"{pid}: options must be 2 or more and different")
            if str(p.get("answer")) not in so:
                errs.append(f"{pid}: the answer is not one of the options")
        elif not re.fullmatch(r"\d+", str(p.get("answer"))):
            errs.append(f"{pid}: without options the answer must be a whole number (typed on the pad)")
        sol = str(p.get("solution", "")).strip().splitlines()
        if not sol or not sol[-1].startswith("Отговор:"):
            errs.append(f"{pid}: the last line of the solution must be „Отговор: …“")
        elif str(p.get("answer")) not in sol[-1]:
            errs.append(f"{pid}: the last line of the solution does not name the answer {p.get('answer')}")
        f = p.get("figure")
        if f is not None:
            if f.get("type") not in FIGURES:
                errs.append(f"{pid}: unknown figure type {f.get('type')}")
            elif set(f) - {"type"} - FIGURES[f["type"]]:
                errs.append(f"{pid}: figure {f['type']} takes only {sorted(FIGURES[f['type']])}")
            elif not all(isinstance(v, int) and 1 <= v <= 8 for k, v in f.items() if k != "type"):
                errs.append(f"{pid}: figure numbers must be whole numbers from 1 to 8")
        for k in ("text", "hint", "solution"):
            if SOURCE_WORDS.search(str(p.get(k, ""))):
                errs.append(f"{pid}: {k} names a contest, a year or a problem number (keep no trace of sources)")
    return errs


def check_all() -> list[str]:
    grades = load_programme()
    errs = check_programme(grades)
    skill_ids = {s["id"] for g in grades for s in g.get("skills", [])}
    return errs + check_problems(skill_ids)


def curriculum_json() -> dict:
    grades = load_programme()
    skills = [{"id": s["id"], "grade": g["grade"], "order": s["order"], "requires": s.get("requires", []), "terms": [],
               "topic": s["topic"], "title_bg": s["title_bg"]} for g in grades for s in g["skills"]]
    topics = [{"id": t["id"], "grade": g["grade"], "method": t["method"], "title_bg": t["title_bg"], "text_bg": t["text_bg"],
               "lesson": t["lesson"]} for g in grades for t in g["topics"]]
    # no "grades" with a source: this section has no official programme to link to
    return {"_license": LICENSE, "official": False, "grades": [],
            "skills": sorted(skills, key=lambda s: (s["grade"], s["order"])), "topics": topics, "terms": []}


def content_json(draft: bool) -> dict:
    doc = read(CONTENT / "problems.yaml")
    keep = [p for p in doc.get("problems", []) if draft or p.get("verified") is True]
    return {"_license": LICENSE, "meta": {"draft": draft, "built": datetime.date.today().isoformat()},
            "problems": {"problems": keep}}


def main(argv=None, out_dir: pathlib.Path | None = None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--draft", action="store_true", help="include unverified problems")
    args = ap.parse_args(argv)
    problems = check_all()
    if problems:
        print("\n".join(problems))
        print(f"{len(problems)} problems; nothing written")
        return 1
    out_dir = out_dir or ROOT / "data"
    out_dir.mkdir(exist_ok=True)
    for name, data in (("curriculum", curriculum_json()), ("content", content_json(args.draft))):
        (out_dir / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"wrote {out_dir}, draft={args.draft}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
