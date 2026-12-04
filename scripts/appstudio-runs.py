#!/usr/bin/env python3
"""Write the App Studio dashboard's "agent runs" (ui.runs in appstudio/state.json) from the committed
replay records in records/decisions/. Each card shows input → per-clause checks → result, labelled
honestly as a recorded replay. Stdlib only; run from anywhere:  python3 scripts/appstudio-runs.py
"""
import datetime as dt
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATE = os.path.join(ROOT, "appstudio", "state.json")
CASES = ["dev-A-normal", "dev-A-mismatch", "dev-A-unknown"]  # one per verdict, same strategy
REPO_URL = "https://github.com/dorakingx/clauseguard/blob/main/"

VERDICT = {"pass": {"en": "Trigger matched", "ja": "トリガー一致"}, "hold": {"en": "Held — trigger mismatch", "ja": "保留（トリガー不一致）"},
           "review": {"en": "Needs review", "ja": "要確認"}}
CLAUSE = {"satisfied": {"en": "met", "ja": "満たす"}, "not_satisfied": {"en": "not met", "ja": "満たさない"}, "unknown": {"en": "can't tell", "ja": "判断できない"}}
STATUS = {"satisfied": "ok", "not_satisfied": "bad", "unknown": "unk"}
DATE_ONLY = re.compile(r"^(?:[A-Z][a-z]+day,? )?(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}$")


def load(p):
    with open(os.path.join(ROOT, p), encoding="utf-8") as fh:
        return json.load(fh) if p.endswith(".json") else fh.read()


def headline(text):
    lines = [l.strip() for l in text.split("\n") if l.strip()][:5]
    return next((l for l in lines if " — " not in l and not DATE_ONLY.match(l) and len(l.split()) >= 3), lines[0] if lines else "")


def clip(s, n=150):
    return s if len(s) <= n else s[: n - 1].rstrip() + "…"


def run_for(case_id):
    rec_file = next(f for f in sorted(os.listdir(os.path.join(ROOT, "records", "decisions"))) if f.startswith(case_id + "-"))
    rec = load(f"records/decisions/{rec_file}")
    d = rec["decision"]
    case = load(next(f"evals/cases/{s}/{case_id}/case.json" for s in ("development", "selection") if os.path.exists(os.path.join(ROOT, f"evals/cases/{s}/{case_id}/case.json"))))
    pol = load(case["policy"])
    kinds = {c["id"]: c["kind"] for c in pol["clauses"]}
    news = load(case["news"]["file"])
    no_date = not case["news"].get("published_at")
    steps = []
    for c in d["clauses"]:
        inferred = no_date and c["status"] == "satisfied" and kinds.get(c["clause_id"]) == "time"
        word = {"en": "met only by inference (no publication date)", "ja": "推測のみで満たす（公開日なし）"} if inferred else CLAUSE[c["status"]]
        kind = kinds.get(c["clause_id"], "").replace("_", " ")
        steps.append({
            "label": {"en": f'{c["clause_id"]} {kind}: {word["en"]}', "ja": f'{c["clause_id"]} {kind}：{word["ja"]}'},
            "status": "unk" if inferred else STATUS[c["status"]],
            "detail": f'“{clip(c["quote"])}”' if c.get("quote") else (c.get("missing") or c.get("reason") or ""),
        })
    verified = all(c.get("quote_span") for c in d["clauses"] if c.get("quote"))
    steps.append({"label": {"en": "Every quote found in the saved text (checked by code)" if verified else "A quote was NOT found in the saved text",
                            "ja": "引用はすべて保存本文で確認（コードで照合）" if verified else "保存本文に見つからない引用あり"},
                  "status": "ok" if verified else "bad"})
    steps.append({"label": {"en": "Order: none — this is a recorded decision that has expired" if d["verdict"] == "pass" else "Order: none — only a current match can order",
                            "ja": "注文：なし（期限切れの記録のため）" if d["verdict"] == "pass" else "注文：なし（現在の一致のみ注文可能）"},
                  "status": "skip"})
    return {
        "title": {"en": headline(news), "ja": headline(news)},
        "mode": "replay",
        "date": d["evaluated_at"].replace("Z", "+00:00").replace(".000", ""),
        "input": {"en": f'News from {case["news"]["publisher"]} · strategy “{pol["title"]}” (synthetic scenario)',
                  "ja": f'{case["news"]["publisher"]} のニュース ・ 戦略「{pol["title"]}」（合成シナリオ）'},
        "steps": steps,
        "output": {"en": f'**{VERDICT[d["verdict"]]["en"]}** — {d["summary"]} (Live AI {d.get("model")}, recorded)',
                   "ja": f'**{VERDICT[d["verdict"]]["ja"]}** — {d["summary"]}（Live AI {d.get("model")} の記録）'},
        "link": REPO_URL + f"records/decisions/{rec_file}",
        "link_label": "record",
    }


def main():
    with open(STATE, encoding="utf-8") as fh:
        s = json.load(fh)
    ui = s.setdefault("ui", {})
    ui["runs"] = [run_for(c) for c in CASES]
    s["updated"] = dt.datetime.now().astimezone().isoformat(timespec="seconds")
    with open(STATE, "w", encoding="utf-8") as fh:
        fh.write(json.dumps(s, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({"ok": True, "runs": len(ui["runs"])}))


if __name__ == "__main__":
    main()
