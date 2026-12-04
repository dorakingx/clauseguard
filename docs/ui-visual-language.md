# Visual language (state → picture table)

Written before the visual-first redesign (2026-12-04). Every state has exactly one shape, one colour role and one
word, used everywhere (home card, case page, history, dashboard). One icon = one meaning. Colour is never the only
signal: shape + colour + word. Icons are drawn for this app in `src/components/icons.tsx` (24 px grid, 2 px stroke).

## The guard (verdict) — the app's one answer

| State | Picture | Colour | Word |
|---|---|---|---|
| Trigger matched (current) | open padlock `gate-open` | teal | Matched |
| Held — trigger mismatch | closed padlock `gate-closed` | rose | Held |
| Needs review | dashed padlock with ? `gate-unknown` | amber | Review |
| Recorded (only expired) | the old verdict's padlock, greyed (keeps 45 % of its hue) + dashed shackle + clock badge | greyed hue | Recorded: … |
| Stale (strategy / rule / news changed) | clock `clock` (no padlock: the old verdict no longer counts) | grey | Stale |
| Not checked | hollow circle | grey | Not checked |

The padlock is the product's metaphor ("Guard the order"): only an **open** padlock lets an order through.

## Clause checks

Each clause has a kind pictogram (what it asks) and a status mark (what the check found).

| Kind | Pictogram | Short word |
|---|---|---|
| entity | building `entity` | Who |
| event stage | flag `stage` | Stage |
| time | calendar `time` | When |
| source | rosette `source` | Source |
| exception | prohibition sign `exception` | Exclusions |

| Status | Mark | Colour | Word |
|---|---|---|---|
| met | filled circle + check | teal | Met |
| not met | filled octagon + × | rose | Not met |
| can't tell | dashed circle + ? | amber | Can't tell |
| met only by inference | dashed circle + check | amber | Inferred |
| as recorded (any of the above, history) | same shape, grey, clock badge | grey | (same word) |

## Data and network modes (always visible, icon + 1–2 words)

| Mode | Icon | Word |
|---|---|---|
| Synthetic scenario | flask `flask` | Synthetic |
| Recorded decision | replay arrow + clock `replay` | Replay |
| Live AI run | broadcast `live` | Live AI |
| Deterministic fixture | rule sheet `rule` | Fixture |
| Chain | link `chain` | Local chain / Hedera testnet |
| Test assets | coins `coins` | Test assets |

## Numbers get a picture

| Number | Picture |
|---|---|
| Budget spent vs cap | ring (donut) with the cap as the full circle; reserved as a striped arc |
| Price vs owner's max | bullet bar with a max tick |
| Order life / decision validity | thin countdown bar |
| Clause results | five-cell strip (kind pictogram + status mark) |

## Text budget

- Phone (390 px) first screen: ≤ 40 visible words on case pages, ≤ 50 on home.
- Each status: 1–2 words beside its picture. Sentences only where a reason is required (held / review), one line.
- Everything else (clause wording, model reasons, hashes, chain metadata) behind a labelled tap.
- Never iconify: the limits sentence ("not proof the news is true"), amounts with units, quoted evidence.
