"""Check the curriculum and the content of Български език (гимназия), then write the JSON the app loads.

    python subjects/bel-high/tools/build.py           # release: only entries the owner verified
    python subjects/bel-high/tools/build.py --draft   # also unverified entries; the app shows a "draft" badge

Comma data: every gap of a sentence must agree with its rule (comma before `at` exactly when the rule wants one),
and every comma of the sentence must be explained by a gap. Stops with exit code 1 and writes nothing on a problem.
"""
from __future__ import annotations

import argparse
import datetime
import json
import pathlib
import re
import sys

import yaml

HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parents[2] / "shared" / "tools")]
import curriculum  # noqa: E402  (shared/tools)

LICENSE = "TeachMe, Български език (гимназия): data. CC BY-NC-SA 4.0 (see LICENSE-CONTENT)."
ROOT = pathlib.Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
KINDS = {"compound", "complex", "mixed"}
SUBS = {"relative", "object", "subject", "adverbial"}
ADV = {"time", "place", "manner", "cause", "purpose", "condition", "concession", "consequence", "quantity"}


def read(name: str) -> dict:
    return yaml.safe_load((CONTENT / name).read_text(encoding="utf-8"))


PARTS = {"address", "interjection", "homogeneous", "repeated", "isolated", "parenthetical", "introductory"}


def check_sentences(name: str = "sentences.yaml") -> list[str]:
    rules = {r["id"]: r for r in read("punctuation.yaml")["rules"]}
    errs, ids = [], set()
    simple = name == "simple.yaml"
    for s in read(name)["sentences"]:
        sid, text = s.get("id"), s.get("text", "")
        if sid in ids:
            errs.append(f"{sid}: duplicate id")
        ids.add(sid)
        if simple and s.get("part") not in PARTS:
            errs.append(f"{sid}: bad part")
        if not simple and s.get("kind") not in KINDS:
            errs.append(f"{sid}: bad kind")
        if not s.get("gaps"):
            errs.append(f"{sid}: no gaps")
        for c in s.get("sub", []):
            if c.get("type") not in SUBS or (c["type"] == "adverbial") != (c.get("adv") in ADV):
                errs.append(f"{sid}: bad clause {c}")
            if c.get("text") and c["text"] not in text:
                errs.append(f"{sid}: clause text not in sentence: {c['text']}")
        explained = set()
        for g in s.get("gaps", []):
            r = rules.get(g.get("rule"))
            if not r:
                errs.append(f"{sid}: unknown rule {g.get('rule')}")
                continue
            hits = [m.start() for m in re.finditer(r"(?<=[ ,])" + re.escape(g["at"]) + r"(?![а-яА-Я])", text)]
            if len(hits) != 1:
                errs.append(f"{sid}: '{g['at']}' found {len(hits)} times")
                continue
            has = text[:hits[0]].endswith(", ")
            if has != r["comma"]:
                errs.append(f"{sid}: before '{g['at']}' the text {'has' if has else 'has no'} comma, rule {r['id']} says otherwise")
            if has:
                explained.add(hits[0] - 2)
        for m in re.finditer(",", text):
            if m.start() not in explained:
                errs.append(f"{sid}: comma at {m.start()} is not explained by a gap")
    return errs


CHECKS = {"sentences.yaml": lambda: check_sentences("sentences.yaml"), "simple.yaml": lambda: check_sentences("simple.yaml")}
EXTRA_CHECKS: dict = {}   # filled below by the checks of the other content files


def check_content() -> list[str]:
    errs = []
    for f, fn in {**CHECKS, **EXTRA_CHECKS}.items():
        if (CONTENT / f).exists():
            errs += [f"{f}: {e}" for e in fn()]
    for f in sorted(CONTENT.glob("*.yaml")):
        doc = read(f.name)
        for k, v in doc.items():
            if isinstance(v, list):
                for e in v:
                    if isinstance(e, dict) and "id" in e and "verified" not in e and "verified" not in doc:
                        errs.append(f"{f.name}: {e['id']}: no verified flag")
    return errs


def curriculum_json() -> dict:
    grades = curriculum.load(ROOT)
    skills = curriculum.skills(grades)
    return {
        "_license": LICENSE,
        "grades": [{"grade": g["grade"], "source": g["url"]} for g in grades],
        "skills": [{k: v for k, v in s.items() if k not in ("also", "content")}
                   for s in sorted(skills.values(), key=lambda s: (s["grade"], s["order"]))],
        "topics": curriculum.topics(grades),
        "terms": list(curriculum.terms(grades).values()),
    }


def keep(entry, draft: bool, file_verified: bool) -> bool:
    return draft or entry.get("verified", file_verified) is True


def content_json(draft: bool) -> dict:
    out = {"_license": LICENSE, "meta": {"draft": draft, "built": datetime.date.today().isoformat()}}
    for f in sorted(CONTENT.glob("*.yaml")):
        doc = read(f.name)
        fv = doc.get("verified") is True
        part = {}
        for k, v in doc.items():
            if k == "verified":
                continue
            part[k] = [e for e in v if not isinstance(e, dict) or keep(e, draft, fv)] if isinstance(v, list) else v
        out[f.stem] = part
    return out


def main(argv=None, out_dir: pathlib.Path | None = None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--draft", action="store_true", help="include unverified entries")
    args = ap.parse_args(argv)
    problems = curriculum.check(ROOT) + check_content()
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
