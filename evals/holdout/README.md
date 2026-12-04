# Holdout set — to be written by an independent QA author (not the builder)

Status: **not created** (by design). The builder must not write, read or tune on these cases.

When: after the method, model id and prompt versions are frozen at the end of Build
(see `docs/evaluation.md` and the prompt version in `web/src/lib/judge/prompts.ts`).

What to write (6 cases, synthetic unless real sources with permission are used):

| Group | Theme | Cases |
|---|---|---|
| C | Acquisition announced vs completed (signing, regulatory clearance, closing) | normal / mismatch / unknown |
| D | Deadline and time-zone boundaries (event near midnight in another zone, missing zone) | normal / mismatch / unknown |

Format: the same as `evals/cases/<split>/<id>/case.json` + `news.txt` (+ a rule text and a policy file per group),
and the label file in the same format as `evals/expected/<id>.json`. Commit the cases and labels **before** the
first QA model run. Expected labels must be agreed by the QA author without using the model under test.

Run: `npm run eval -- --split holdout --method both --trials 2` and report pass rate and pass^2 with task and
trial counts. Holdout results used to change the method are reported as fix confirmations afterwards.
