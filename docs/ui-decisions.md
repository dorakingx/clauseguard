# ClauseGuard — locked UI decisions

From iteration 69 on, the UI loop changes method (see `ui-iterations.md`, "Loop paused after round 68"). These
decisions are **locked**: a critic's later request that contradicts one is recorded but not applied, unless a
measured failure (contrast, target, overflow, honesty) forces it. Each line cites the rounds that settled it.

## Vocabulary
1. Padlocks are verdicts only (open + ✓ Trigger matched, shut + ✕ Held, ? Needs review, outline + dash Not checked).
   Spec names on every surface. (r54–r55)
2. The "now" answer is **never drawn as empty padlocks, sockets, rings, squares, segments or a tick bar**: every such
   drawing was read as a loader, form field, spinner or verdict (r52 ring, r54 squares, r56 rings, r58 squares,
   r59 padlock sockets, r60–r64 segments / bar). The answer is the numeral.
3. History is marked by the clock badge, greyed body, "Recorded:" and "Expired <window>"; recorded marks stay
   ≥ 3 : 1 after any lightening (r66 regression).
4. "Not checked" is never placed inside a "Recorded" group (r66–r68).

## Layout and gate
5. Three type sizes per screen; phone first screen ≤ 60 words; no collisions, overflow or clipped marks.
6. Data-mode line is one quiet line, labels never shortened (r53, r58).
7. Evidence = tint + dotted underline (≥ 3 : 1) on every surface (r57–r61).
8. Home rows: quoted headlines, "Recorded: <verdict>" kicker, lower-ink bars (r57, r62).

9. Desktop home answer card is sized to its content; the bar key sits in the "◷ Recorded <date>" lane. Both critics
   flipped this four times (r81 full → r82 narrow → r84 content → r86 full band → r87 content → r88 full): settled. (r81–r88)
10. Bar cells are one per clause, in clause order, with a met/total count on home rows. (r85–r87)

## Method from iteration 69
- Big changes are judged **comparatively**: 2–3 variants side by side, each critic picks one; the winner ships.
- Absolute rounds are run only on the shipped version, for the record.
- Fix only what is measured, or what both critics name *and* does not contradict a lock.

## Contested (recorded, not applied)
- "Clauses as recorded <date>" heading on case pages: removed in iteration 64 at both critics' request (duplicate of
  the hero kicker), requested back by both in rounds 68–69. History is already marked in the hero kicker, the
  greyed chips and "Reason recorded then". Kept removed unless a real-user test shows the clause list misread.
