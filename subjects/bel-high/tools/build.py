"""Check the curriculum and the content of Български език (V–XII клас), then write the JSON the app loads.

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

LICENSE = "TeachMe, Български език (V–XII клас): data. CC BY-NC-SA 4.0 (see LICENSE-CONTENT)."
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


# --- grade VI ------------------------------------------------------------------------------------------------------
PRON_KINDS = {"dem", "interr", "rel", "neg", "indef", "general"}
PRON_GROUPS = {"person", "quality", "possess", "quantity", "place", "time", "manner", "cause"}
GENDERS = {"m", "f", "n", "pl"}
VOWEL = re.compile(r"^[^\[\]]*\[(.)\][^\[\]]*$")


def bare(w: str) -> str:
    return re.sub(r"^[„\"(]+|[.,!?;:“\")]+$", "", w)


def once(text: str, word: str) -> bool:
    """The word stands exactly once in the text as a token (punctuation around it ignored)."""
    return [bare(t) for t in text.split(" ")].count(word) == 1


def check_pronouns() -> list[str]:
    d, errs = read("pronouns.yaml"), []
    for w in d["words"]:
        if w.get("kind") not in PRON_KINDS or w.get("group") not in PRON_GROUPS or w.get("g", "m") not in GENDERS:
            errs.append(f"{w.get('id')}: bad kind, group or g")
    for x in d["sentences"]:
        if x.get("kind") not in PRON_KINDS or not once(x["text"], x["word"]):
            errs.append(f"{x['id']}: kind, or '{x['word']}' not once in the text")
    for f in d["forms"]:
        if f.get("kind") not in PRON_KINDS or f["text"].count("___") != 1 or f["right"] == f["wrong"] or not f.get("why"):
            errs.append(f"{f['id']}: needs a kind, one ___, two different forms and why")
    for k in PRON_KINDS:
        if sum(x["kind"] == k for x in d["sentences"]) < 5 or sum(x["kind"] == k for x in d["forms"]) < 3:
            errs.append(f"{k}: needs at least 5 sentences and 3 forms")
    return errs


def check_ya() -> list[str]:
    d, errs = read("ya.yaml"), []
    for x in d["pairs"]:
        a, b = VOWEL.match(x.get("ya", "")), VOWEL.match(x.get("e", ""))
        if not a or not b or a.group(1) != "я" or b.group(1) != "е" or x.get("why") not in ("next", "unstressed"):
            errs.append(f"{x.get('id')}: needs ya with [я], e with [е] and why next | unstressed")
    for x in d["exceptions"]:
        m = VOWEL.match(x.get("word", ""))
        if not m or m.group(1) != "я" or not x.get("base"):
            errs.append(f"{x.get('id')}: needs a word with [я] and its base")
    return errs


def check_verbs() -> list[str]:
    d, errs = read("verbs.yaml"), []
    four = lambda v: isinstance(v, str) or (isinstance(v, list) and len(v) == 4)  # noqa: E731
    for v in d["imperfective"] + d["perfective"]:
        if len(v.get("present", [])) != 6 or not four(v.get("past")):
            errs.append(f"{v.get('id')}: needs six present forms and past")
    for v in d["imperfective"]:
        if not str(v.get("pres_part", "")).endswith("щ") or not str(v.get("gerund", "")).endswith("йки"):
            errs.append(f"{v['id']}: pres_part must end in -щ and gerund in -йки")
    for v in d["perfective"]:
        if "pass" in v and not four(v["pass"]):
            errs.append(f"{v['id']}: bad pass")
    for c in d["contexts"]:
        if c.get("tense") not in ("perfect", "pluperfect", "future_past") or c["text"].count("___") != 1 or c["right"] in c.get("wrong", []) or len(c.get("wrong", [])) < 2:
            errs.append(f"{c.get('id')}: needs a tense, one ___ and two wrong forms")
    return errs


def check_wordclass() -> list[str]:
    d, errs = read("wordclass.yaml"), []
    for w in d["words"]:
        if w.get("kind") not in ("conj", "interj", "part"):
            errs.append(f"{w.get('id')}: bad kind")
    for x in d["sentences"]:
        for w, k in x.get("tags", {}).items():
            if k not in ("conj", "interj", "part") or not once(x["text"], w):
                errs.append(f"{x['id']}: tag {w} ({k}) must stand once in the text")
    for z in d["spelling"]:
        if not z.get("right") or not z.get("wrong") or z["right"] in z["wrong"] or not z.get("rule"):
            errs.append(f"{z.get('id')}: needs right, wrong and rule")
    return errs


def check_science() -> list[str]:
    d, errs = read("science.yaml"), []
    for p in d["passages"]:
        roles = [x["role"] for x in p["parts"]]
        if roles.count("thesis") != 1 or roles.count("conclusion") != 1 or "argument" not in roles or set(roles) - {"thesis", "argument", "conclusion"}:
            errs.append(f"{p['id']}: one thesis, arguments and one conclusion")
        for q in p.get("questions", []):
            if len(q.get("wrong", [])) != 3 or q["a"] in q["wrong"]:
                errs.append(f"{p['id']}: question needs three wrong answers")
        if len(p.get("statements", [])) < 2:
            errs.append(f"{p['id']}: needs statements")
    for f in d["fragments"]:
        if f.get("kind") not in ("description", "narration", "reasoning"):
            errs.append(f"{f.get('id')}: bad kind")
    for t in d["terms"]:
        if not all(once(t["text"], w) for w in t["terms"]):
            errs.append(f"{t['id']}: every term must stand once in the text")
    return errs


def check_hom() -> list[str]:
    return [f"{s['id']}: homogeneous part '{w}' must stand once in the text"
            for s in read("simple.yaml")["sentences"] for w in s.get("hom", []) if not once(s["text"], w)]


CHECKS = {"sentences.yaml": lambda: check_sentences("sentences.yaml"), "simple.yaml": lambda: check_sentences("simple.yaml") + check_hom(),
          "pronouns.yaml": check_pronouns, "ya.yaml": check_ya, "verbs.yaml": check_verbs, "wordclass.yaml": check_wordclass,
          "science.yaml": check_science}
EXTRA_CHECKS: dict = {}   # filled below by the checks of the other content files


# --- grade V ------------------------------------------------------------------------------------------------------
GROUP = re.compile(r"^[^\[\]]*\[([^\[\]]+)\][^\[\]]*$")


def check_g5_comm() -> list[str]:
    d, errs = read("g5_comm.yaml"), []
    for s in d["situations"]:
        if not all(s.get(k) for k in ("text", "goal", "subject", "who", "where")):
            errs.append(f"{s.get('id')}: needs text, goal, subject, who, where")
    for x in d["lines"]:
        if not isinstance(x.get("official"), bool):
            errs.append(f"{x.get('id')}: official must be true or false")
    for e in d["etiquette"]:
        if not e.get("right") or len(e.get("wrong", [])) < 2 or e["right"] in e["wrong"] or not isinstance(e.get("official"), bool):
            errs.append(f"{e.get('id')}: needs right, two wrong and official")
    for st in d["stress"]:
        words = [a["word"] for a in st["ask"]]
        if len(st["ask"]) < 2 or len(set(words)) != len(words) or not all(once(st["text"], w) for w in words):
            errs.append(f"{st.get('id')}: at least two questions, different words, each once in the text")
    return errs


def check_g5_text() -> list[str]:
    errs = []
    for t in read("g5_text.yaml")["texts"]:
        if len(t.get("paragraphs", [])) < 3 or len(t.get("wrong_titles", [])) < 2:
            errs.append(f"{t.get('id')}: needs three paragraphs and two wrong titles")
        for p in t["paragraphs"]:
            if not p.get("plan") or not p.get("keys") or not all(once(p["text"], k) for k in p["keys"]):
                errs.append(f"{t['id']}: every key word must stand once in its paragraph: {p.get('plan')}")
    return errs


def check_g5_lexis() -> list[str]:
    d, errs = read("g5_lexis.yaml"), []
    for x in d["gram"] + d["lex"]:
        if not x.get("right") or len(x.get("wrong", [])) < 2 or x["right"] in x["wrong"]:
            errs.append(f"{x.get('id')}: needs right and two different wrong")
    for w in d["poly"]:
        if len(w["senses"]) < 2 or not all(once(s["s"], s["form"]) for s in w["senses"]):
            errs.append(f"{w['id']}: at least two senses, each form once in its sentence")
    for f in d["figurative"]:
        if not once(f["text"], f["word"]) or not isinstance(f.get("direct"), bool):
            errs.append(f"{f['id']}: the word once in the text and direct true/false")
    for h in d["homonyms"]:
        if not (h.get("a", {}).get("s") and h.get("b", {}).get("s")) or h["a"]["m"] == h["b"]["m"]:
            errs.append(f"{h.get('id')}: two different meanings with sentences")
    for g in d["synonyms"]:
        if len(g.get("words", [])) < 2:
            errs.append(f"{g.get('id')}: at least two synonyms")
    return errs


def check_g5_morph() -> list[str]:
    d, errs = read("g5_morph.yaml"), []
    for w in d["words"]:
        if "".join([w["pre"], w["root"], w["suf"].replace("-", ""), w["end"]]) != w["word"]:
            errs.append(f"{w['id']}: the morphemes do not make the word {w['word']}")
    for f in d["families"]:
        if len(f.get("words", [])) < 3 or not f.get("odd") or not f.get("why"):
            errs.append(f"{f.get('id')}: three words, odd and why")
    for b in d["border"]:
        if not b.get("right") or not b.get("wrong") or b["right"] in b["wrong"] or not b.get("rule"):
            errs.append(f"{b.get('id')}: needs right, wrong and rule")
    for v in d["vowels"]:
        m = VOWEL.match(v.get("word", ""))
        if not m or m.group(1) == v.get("other") or not v.get("check"):
            errs.append(f"{v.get('id')}: needs a word with one [vowel], another letter and a check word")
    for c in d["clusters"]:
        if c.get("right") == c.get("wrong") or not c.get("check"):
            errs.append(f"{c.get('id')}: right, wrong and check")
    for m in d["moving"]:
        a, b = GROUP.match(m.get("a", "")), GROUP.match(m.get("b", ""))
        if not a or not b or {a.group(1), b.group(1)} != {"ръ", "ър"}:
            errs.append(f"{m.get('id')}: needs one form with [ръ] and one with [ър]")
    for x in d["dropping"]:
        w = x.get("with", "")
        if not w.endswith(("ък", "ър")) or x.get("without") != w[:-2] + w[-1] + "а":
            errs.append(f"{x.get('id')}: the form with ъ (-ък, -ър) and the form without it")
    return errs


G5_POS = {"noun", "adj", "num", "pron", "verb", "adv", "prep"}


def check_g5_words() -> list[str]:
    d, errs = read("g5_words.yaml"), []
    for w in d["words"]:
        if w.get("pos") not in G5_POS:
            errs.append(f"{w.get('id')}: bad pos")
    for s in d["sentences"]:
        for w, p in s["tags"].items():
            if p not in G5_POS or not once(s["text"], w):
                errs.append(f"{s['id']}: tag {w} ({p}) must stand once in the text")
    for q in d["prep_forms"]:
        if q["text"].count("___") != 1 or q["right"] == q["wrong"]:
            errs.append(f"{q.get('id')}: one ___ and two different forms")
    return errs


def check_g5_pron() -> list[str]:
    d, errs = read("g5_pron.yaml"), []
    kinds = {"personal", "refl", "poss", "refl_poss"}
    for s in d["sentences"]:
        if s.get("kind") not in kinds or not once(s["text"], s["word"]) or s.get("number") not in ("sg", "pl"):
            errs.append(f"{s['id']}: kind, number, or '{s['word']}' not once in the text")
    for f in d["forms"]:
        if f.get("kind") not in kinds or f["text"].count("___") != 1 or f["right"] == f["wrong"] or not f.get("why"):
            errs.append(f"{f['id']}: kind, one ___, two different forms and why")
    for k in kinds:
        if sum(s["kind"] == k for s in d["sentences"]) < 3 or sum(f["kind"] == k for f in d["forms"]) < 3:
            errs.append(f"{k}: needs at least 3 sentences and 3 forms")
    return errs


def check_g5_verbs() -> list[str]:
    d, errs = read("g5_verbs.yaml"), []
    for v in d["verbs"]:
        if v.get("conj") not in (1, 2, 3) or len(v.get("aor", [])) != 6 or len(v.get("imp", [])) != 6 or len(v.get("ap", [])) != 4 or len(v.get("ip", [])) != 4:
            errs.append(f"{v.get('id')}: conj 1–3, six aorist and imperfect forms, four forms of each participle")
        elif {1: "е", 2: "и", 3: "ая"}[v["conj"]].find(v["third"][-1]) < 0:
            errs.append(f"{v['id']}: the 3rd person {v['third']} does not fit conjugation {v['conj']}")
        elif not all(x.endswith("л") for x in (v["ap"][0], v["ip"][0])):
            errs.append(f"{v['id']}: the participles end in -л")
    for c in d["contexts"]:
        if c.get("tense") not in ("aor", "imp") or c["text"].count("___") != 1 or c["right"] == c["wrong"] or not c.get("why"):
            errs.append(f"{c.get('id')}: tense aor | imp, one ___, two different forms, why")
    return errs


G5_ROLES = {"subj", "pred", "obj", "adv", "attr"}


def check_g5_syntax() -> list[str]:
    d, errs = read("g5_syntax.yaml"), []
    for s in d["sentences"]:
        roles = set(s["tags"].values())
        if not {"subj", "pred"} <= roles or not roles <= G5_ROLES or not all(once(s["text"], w) for w in s["tags"]):
            errs.append(f"{s['id']}: needs a subject and a predicate, known roles, every tagged word once")
    for a in d["articles"]:
        if a["text"].count("___") != 1 or a["right"] == a["wrong"] or not isinstance(a.get("subj"), bool):
            errs.append(f"{a.get('id')}: one ___, two different forms and subj true/false")
    return errs


EXTRA_CHECKS.update({"g5_comm.yaml": check_g5_comm, "g5_text.yaml": check_g5_text, "g5_lexis.yaml": check_g5_lexis, "g5_morph.yaml": check_g5_morph,
                     "g5_words.yaml": check_g5_words, "g5_pron.yaml": check_g5_pron, "g5_verbs.yaml": check_g5_verbs, "g5_syntax.yaml": check_g5_syntax})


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
