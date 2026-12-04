# Visual-first communication: evidence-based rules

Research date: 2026-12-04. Goal: replace text with icons, illustrations, shapes and small charts
without losing comprehension or accessibility. Every URL below was opened and read for this note,
except where marked *(not opened)*. Numbers marked **heuristic** are project budgets derived from
the sources, not figures any source states.

## Key evidence in one paragraph

Few icons are universal. NN/g names only home, print and search (magnifier), and recommends a
visible label on every icon ([NN/g Icon Usability](https://www.nngroup.com/articles/icon-usability/);
[NN/g video](https://www.nngroup.com/videos/icon-text-labels/)). GOV.UK removed its content-type icons
after testing showed they were "mainly decorative" and users clicked them expecting an action
([GDS blog](https://gds.blog.gov.uk/2013/06/18/retiring-our-icons/)). In NN/g's reading study 79 % of users
scanned and only 16 % read word by word. Cutting text by about half made the page 58 % more usable
([NN/g](https://www.nngroup.com/articles/how-users-read-on-the-web/)). For numbers, length and 2-D
position are read most accurately. Area, angle and colour are not
([NN/g dashboards](https://www.nngroup.com/articles/dashboards-preattentive/)). So pictures should carry
**status, direction, comparison and magnitude**, and words should carry **names and abstract nouns**.

## A. Rules

| # | Rule | Why | Source |
|---|------|-----|--------|
| 1 | Use an icon on its own only for the near-universal set: search, home, close (×), add (+), back/forward chevrons, and the check/warning/error status glyphs. Label everything else. | Most icons have no standard meaning. An obscure icon is a wasted feature. | https://www.nngroup.com/articles/icon-usability/ |
| 2 | Never use an icon for an abstract noun (e.g. "clause", "evidence", "audit", "policy"). Show the word, and add an icon only if it helps people scan. | If an icon takes more than 5 s to think of, it will not communicate. Abstract concepts fail this test. | https://www.nngroup.com/articles/icon-usability/ |
| 3 | Keep the label visible. Do not hide it behind hover or a tooltip. | Hover adds interaction cost and does not exist on touch screens. | https://www.nngroup.com/articles/icon-usability/ |
| 4 | Every meaningful icon gets an accessible name that says what it does. A decorative icon gets `alt=""` or `aria-hidden`. | Required by 1.1.1. A functional image needs alt text that describes the action. | https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html ; https://www.w3.org/WAI/tutorials/images/decision-tree/ |
| 5 | If a visible label sits next to an icon, hide the icon from assistive tech so the label is not read twice. | An image that repeats nearby real text is decorative. | https://www.w3.org/WAI/tutorials/images/decision-tree/ |
| 6 | Status = **shape or symbol + colour + word**. Never colour alone. | Carbon requires at least three of symbol, shape, colour and type. WCAG 1.4.1 forbids colour-only meaning. | https://carbondesignsystem.com/patterns/status-indicator-pattern/ ; https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html |
| 7 | Keep status words to 1–2 words, in past tense or as a state ("Verified", "Expired", "Not checked"). | Polaris badge content rule. Badge text truncates and does not wrap. | https://shopify.dev/docs/api/app-home/polaris-web-components/feedback-and-status-indicators/badge |
| 8 | Give each status the same tone, glyph and colour on every screen. | Polaris says to apply the same tone to the same status everywhere. Carbon assigns fixed colour meanings. | same as 7 ; Carbon (6) |
| 9 | One icon = one meaning, and one meaning = one icon, across the whole product. | Atlassian: reuse existing icons so one metaphor is not drawn two ways. Home Office research found that inconsistent icons raised cognitive load, and one user asked for a legend. | https://atlassian.design/foundations/iconography ; https://hodigital.blog.gov.uk/2017/08/18/good-icons-should-be-invisible/ |
| 10 | Use one icon set with one stroke weight, one corner style and one perspective. Match the icon's weight to the text beside it. | HIG: icons need a consistent size, level of detail, stroke and perspective. M3: do not mix weights or styles. | https://developer.apple.com/design/human-interface-guidelines/icons ; https://m3.material.io/styles/icons/designing-icons |
| 11 | Use outlined icons by default and filled icons for the selected or active state. Do not use fill to mean anything else. | Fluent uses regular icons for wayfinding and filled icons for selection. M3 uses the fill axis for state transitions. | https://fluent2.microsoft.design/iconography ; https://m3.material.io/styles/icons/applying-icons |
| 12 | Keep icons simple, front-facing, without 3-D tilt, and with no text inside unless it is essential. | Fine detail is unreadable at small sizes. | https://m3.material.io/styles/icons/designing-icons ; https://developer.apple.com/design/human-interface-guidelines/icons |
| 13 | Make icons at least 20 px. An icon below 20 px that is complex or drives a key action needs a text label. | M3 sizes run from 20 dp to 48 dp and require labels below 20 dp. Carbon pairs 20 px icons with 16 pt type. | https://m3.material.io/styles/icons/applying-icons ; Carbon (6) |
| 14 | Make every icon-only control a target of at least 24×24 CSS px. Aim for 44 pt (Apple) or 48 dp (M3) on primary actions. | WCAG 2.5.8 sets 24 px as the AA minimum. 2.5.5 sets 44 px. | https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html ; https://m3.material.io/styles/icons/applying-icons |
| 15 | Give meaningful icons, status shapes, chart lines, bars and slices at least 3:1 contrast against what is next to them. | WCAG 1.4.11. It does not apply when the same values also appear as text labels. | https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html |
| 16 | Use length or position to show a number (bar, bullet chart, progress bar). Use colour only to reinforce it. | People estimate length and position most accurately. Colour does not convey order or size. | https://www.nngroup.com/articles/dashboards-preattentive/ |
| 17 | Use a bullet chart (value, target and 2–5 qualitative bands in shades of one hue) instead of a gauge or dial. | Gauges take up space and show little. Few designed the bullet graph to replace them. | https://www.nngroup.com/articles/dashboards-preattentive/ ; https://en.wikipedia.org/wiki/Bullet_graph |
| 18 | Use a ring or donut only for a single proportion of a fixed whole (e.g. 7 of 9 checks), with the number printed. Do not use one to compare categories. Fix the axis at 0–100 %. | NN/g advises against pie and donut charts for comparisons. HIG uses fixed ranges when the minimum and maximum carry meaning. | NN/g (16) ; https://developer.apple.com/design/human-interface-guidelines/charts |
| 19 | Use a word-sized sparkline next to the number for a trend. Leave out frames and ticks, and add a reference band if there is a normal range. | Tufte: "max[data], min[design]". A sparkline goes wherever a word or number can. | https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/ |
| 20 | Every chart needs a title that states its point, an accessible summary of the actual values, and the data in a table or text for anything complex. | Complex images need a short and a long text alternative. HIG says to describe what the data means, not how it looks, and to avoid subjective words. | https://www.w3.org/WAI/tutorials/images/complex/ ; HIG charts (18) |
| 21 | Show the value next to the mark (direct labels) rather than in a colour legend. | Direct labels satisfy 1.4.1 and make 1.4.11 contrast not applicable to the slices. | 1.4.1 (6) ; 1.4.11 (15) |
| 22 | Use an illustration only in empty, success, error and first-run states. Use one spot illustration per state and never decoration. | Atlassian: an illustration should work with the message, not replace it, and too many add cognitive load. GOV.UK found decorative icons confused users. | https://atlassian.design/foundations/illustrations ; GDS (key evidence) |
| 23 | Every empty state has an illustration, one line saying why it is empty, and one direct action. | NN/g: communicate status, give a learning cue and offer a direct pathway. | https://www.nngroup.com/articles/empty-state-interface-design/ |
| 24 | Keep onboarding short, skippable and interactive. Show tips next to the control they explain. | HIG: teach by letting people interact, prefer contextual tips, and avoid making people memorise. | https://developer.apple.com/design/human-interface-guidelines/onboarding |
| 25 | Use no more than two levels of progressive disclosure. Each reveal control names what it opens ("Show 4 clauses"). | NN/g: more than two levels usually has low usability, and the label must set expectations. | https://www.nngroup.com/articles/progressive-disclosure/ |
| 26 | Put the verdict top-left and start each heading with its key words. Keep sentences under 25 words. | The F-pattern concentrates attention on the first lines and first words. GOV.UK: comprehension is above 90 % at 14 words and below 10 % at 43. | https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/ ; https://insidegovuk.blog.gov.uk/2014/08/04/sentence-length-why-25-words-is-our-limit/ |
| 27 | Use at most 3 type sizes and at most 2 large elements per screen. Run a blur test: the verdict and the key number should still dominate. | NN/g visual-hierarchy guidance. | https://www.nngroup.com/articles/visual-hierarchy-ux-definition/ |
| 28 | Respect `prefers-reduced-motion`. Use no auto-moving content longer than 5 s, and swap slides and zooms for fades. Never signal a change with animation alone. | WCAG 2.2.2 and 2.3.3. HIG Reduce Motion. HIG charts say changes must be highlighted in other ways too. | https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html ; https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html ; https://developer.apple.com/design/human-interface-guidelines/accessibility |
| 29 | Test new icons out of context for recognition ("what does this mean?") and in context for time-to-locate. Re-test after launch. | NN/g icon testing. Home Office: test icons repeatedly over the product's life. | https://www.nngroup.com/articles/icon-testing/ ; Home Office (9) |

Supporting lab evidence: Wiedenbeck (1999, *Behaviour & IT* 18(2)) found that labelled icons
performed like labels alone and better than icons alone *(not opened; seen only as an abstract in
search results, and the full text returned 403)*.

## B. Measurable checklist (screenshots at 390×844 plus DOM)

Each check is measured on the first viewport (above the fold) unless it says otherwise. "DOM" means
the check needs the accessibility tree rather than pixels alone.

| ID | Check | Pass threshold | Method |
|----|-------|----------------|--------|
| V1 | Visible words in the first viewport | ≤ 60 words (**heuristic**), not counting the OS status bar | OCR or `innerText` of the visible region, then a word count |
| V2 | Longest visible sentence | ≤ 25 words | split on `.`, `!`, `?` |
| V3 | Every status indicator has a glyph or shape, a colour **and** a 1–2-word label | 100 % | look for `[data-status]` or badge components; critic confirms on the screenshot |
| V4 | No glyph appears with two different labels or meanings | 0 conflicts | map each icon name to its set of labels across all screens; every set must have size 1 |
| V5 | No meaning appears with two different glyphs | 0 conflicts | invert the map from V4 |
| V6 | Icons come from one set with one stroke width | 1 set | check SVG `stroke-width` or the font family |
| V7 | Rendered icon size | ≥ 20 px. Below 20 px it must have an adjacent text label | bounding box of `svg` or `[role=img]` |
| V8 | Icon-only control target size | ≥ 24×24 CSS px, or the 24 px spacing circle (primary actions ≥ 44) | bounding box of `button` or `a` with no text node (DOM) |
| V9 | Non-text contrast of meaningful icons, status shapes and chart marks | ≥ 3:1 against the adjacent colour | sample the pixels of the mark and its neighbour |
| V10 | Icon-only controls have an accessible name | 100 % | `aria-label`, `title` or `alt` present (DOM) |
| V11 | Decorative or label-duplicating icons are hidden from assistive tech | 100 % | `aria-hidden="true"` or `alt=""` (DOM) |
| V12 | Each key number (score, count, percentage, date-to-deadline) has at least one visual encoding | ≥ 1 per key number | bar, bullet, ring, sparkline or progress element next to it |
| V13 | No gauges or dials. No pie or donut chart compares categories | 0 | critic |
| V14 | Each chart has a point-stating title, direct value labels and a text or table alternative | 100 % | DOM plus critic |
| V15 | No information is coded by colour alone | 0 violations | run the screenshot through a greyscale filter, and the critic re-reads every status |
| V16 | Empty, error and success states each have an illustration, one sentence and one action | 100 % of states | render each state |
| V17 | Illustrations appear only in the states named in V16 | 0 decorative illustrations elsewhere | critic |
| V18 | Disclosure depth | ≤ 2 levels, and every toggle label names its content | DOM |
| V19 | Reduced motion is honoured | no transform or translate animation under `prefers-reduced-motion: reduce`, and no auto motion longer than 5 s | E2E with emulated media |
| V20 | Blur test | verdict and key number are the top 2 salient blobs at 8 px Gaussian blur | critic, or a saliency model |

## C. Rubric addition for the UI quality loop

Proposed **Q10 Visual-first communication** (scored 1–5 by critics who see screenshots only, in the
same format as Q1–Q9 in `ui-quality-loop.md`). Checks V1–V20 feed the score. Any accessibility
failure (V8–V11, V15) caps Q10 at 2.

| Score | Anchor |
|-------|--------|
| 1 | Mostly text. Numbers appear only as digits, and statuses only as words or colour. Icons are decorative or ambiguous. Unlabelled icon-only controls exist, or meaning depends on colour alone. |
| 2 | Some icons and charts, but the visuals repeat the text instead of replacing it. More than 100 visible words on the first screen. An icon has two meanings, a gauge or pie chart is used for comparison, or an accessibility check fails. |
| 3 | Statuses use glyph + colour + word. At least half of the key numbers have a visual encoding. The first screen has 61–100 words. One icon set is used, with some inconsistency in stroke or fill. Empty states are present but text-only. |
| 4 | Every status and key number has a correct visual encoding (bar, bullet, ring for one proportion, or sparkline). The first screen has ≤ 60 words. One icon has one meaning, and every icon is labelled. Empty, error and success states have a spot illustration and an action. Disclosure is ≤ 2 levels. All V-checks pass. |
| 5 | Same as 4, plus a first-time viewer can state the verdict and the top risk within 5 s from the blur test or a glance. Charts have point-stating titles and text alternatives. Motion is purposeful and reduced-motion safe. Icons have passed an out-of-context recognition test with real users. Scores of 5 require that test and cannot come from AI critics alone. |

Suggested critic prompt line: *"List every icon and what you think it means without reading its
label. List every number and say whether it has a visual encoding. Count the words in the first
viewport."* A recognition rate below 80 % on any unlabelled icon makes it fail rule 1. The 80 % figure
is a **heuristic**.

## Gaps

- No source gives a numeric word budget for a first screen. V1 (≤ 60) is a project heuristic that
  should be calibrated against the current screens.
- Material 3 has no current empty-state or data-visualisation page that could be fetched. The Material
  guidance here comes from the M3 icon pages only.
- Polaris illustration guidance and the Carbon chart-type pages were not reached.
