# Aesthetic impact at first sight: evidence-based rules

Research date: 2026-12-04. Goal: make a screen look world-class in the first few seconds while keeping
it usable, honest and accessible. Every URL below was opened and read for this note. Apple HIG pages
were read through their published JSON data feed, and the human-facing URL is cited. Numbers marked
**heuristic** are project budgets drawn from the sources. No source states them as figures.

## Key evidence in one paragraph

People judge visual appeal almost at once. Lindgaard et al. found that ratings after a 50 ms glimpse
closely matched ratings after a longer look (*Behaviour & Information Technology* 25(2):115–126, 2006,
[Crossref record](https://api.crossref.org/works/10.1080%2F01449290500330448); [Nature news report](https://www.nature.com/news/2006/060109/full/news060109-13.html)).
Tuch et al. (2012) showed that visual complexity affects appeal at 17 ms and prototypicality (how typical
a design looks for its category) by 50 ms. Sites with **low complexity and high prototypicality** were
rated most appealing ([Google Research pub](https://research.google/pubs/the-role-of-visual-complexity-and-prototypicality-regarding-first-impression-of-websites-working-towards-understanding-aesthetic-judgments/);
[Google Research blog](https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/)).
Reinecke & Gajos collected 2.4 M ratings from about 40 k people (CHI 2014). Appeal follows an inverted U
for both complexity and colourfulness. It peaks at about 4.2/10 for complexity and 6.1/9 for colourfulness.
Too much complexity hurts more than too little, and complexity matters more than colour
([paper PDF](https://www.eecs.harvard.edu/~kgajos/papers/2014/reinecke14visual.pdf)).
Those first impressions stick. In Kurosu & Kashimura's ATM study (26 layouts, 252 people), aesthetics
tracked *perceived* ease of use more closely than *actual* ease of use
([NN/g](https://www.nngroup.com/articles/aesthetic-usability-effect/); [Laws of UX](https://lawsofux.com/aesthetic-usability-effect/)).
Tractinsky replicated the effect in Israel. In his 2000 study, aesthetics still shaped usability ratings
*after* use, and actual usability did not
([Tractinsky research page](https://www.ise.bgu.ac.il/faculty/noam/research/aesthetics.html)).
The flip side is that beauty can **hide** usability problems in testing (NN/g, above). Polish must
therefore come on top of usability and honesty, never instead of them.

## A. Rules for "impressive at first sight"

Each rule is testable on a screenshot or in the build.

| # | Rule (testable) | Why | Source |
|---|---|---|---|
| 1 | **One dominant focal element per screen.** In a blur/squint test, exactly one blob of emphasis stands out. | The most prominent element shapes credibility the most. Equally prominent calls to action make people stop and deliberate. Too many standout items cancel each other out. | https://www.nngroup.com/articles/first-impressions-human-automaticity/ ; https://lawsofux.com/von-restorff-effect/ |
| 2 | **At most 3 type sizes per screen, at most 2 "large" elements, and exactly 1 display size.** | NN/g: "Three sizes provide enough variety" for a clear hierarchy without clutter. | https://www.nngroup.com/articles/visual-hierarchy-ux-definition/ |
| 3 | **Set levels apart with weight and colour, not just size. Quiet the secondary text instead of shouting the primary.** | Refactoring UI says to "de-emphasize to emphasize". HIG says to adjust weight, size and colour to show hierarchy. | https://www.refactoringui.com/ ; https://developer.apple.com/design/human-interface-guidelines/typography |
| 4 | **Body text at the platform default (iOS 17 pt), never below the minimum (iOS 11 pt). No Ultralight, Thin or Light weights for text.** | HIG gives a default and minimum size for each platform and warns that light weights are hard to read. | https://developer.apple.com/design/human-interface-guidelines/typography |
| 5 | **At most 2 typefaces (ideally 1 family).** | More than two fonts adds to a "rainbow effect" of chaos. HIG says mixing typefaces hides the hierarchy and looks "poorly designed". | https://www.nngroup.com/articles/first-impressions-human-automaticity/ ; https://developer.apple.com/design/human-interface-guidelines/typography |
| 6 | **Limited palette: neutrals + 1 brand/accent colour + semantic status colours (at most about 4 main hues).** Moderately colourful, not monochrome and not a rainbow. | NN/g sets the limit at about four colours. Reinecke finds appeal peaks at a moderate colourfulness. | https://www.nngroup.com/articles/visual-hierarchy-ux-definition/ ; https://www.eecs.harvard.edu/~kgajos/papers/2014/reinecke14visual.pdf |
| 7 | **One colour, one meaning.** The accent marks only interactive or primary items and is never used on static text. | HIG says to avoid using "the same color to mean different things". | https://developer.apple.com/design/human-interface-guidelines/color |
| 8 | **Text contrast of at least 4.5:1 in light *and* dark mode, plus an increased-contrast variant.** | HIG uses WCAG AA 4.5:1 and asks for light, dark and increased-contrast versions of custom colours. | https://developer.apple.com/design/human-interface-guidelines/accessibility ; https://developer.apple.com/design/human-interface-guidelines/color |
| 9 | **Low visual complexity: few text groups, few images and few separate blocks above the fold.** Aim near the middle, not for emptiness. | Complexity is read first (17 ms) and is the strongest predictor of appeal. High complexity hurts more than low. | https://research.google/pubs/the-role-of-visual-complexity-and-prototypicality-regarding-first-impression-of-websites-working-towards-understanding-aesthetic-judgments/ ; https://www.eecs.harvard.edu/~kgajos/papers/2014/reinecke14visual.pdf |
| 10 | **A prototypical layout for the category.** A risk/finance tool should look like a trustworthy finance tool. Use familiar patterns, and keep novelty to one signature element. | Low prototypicality makes even a simple site look uglier. People expect your product to work like the ones they already use. In Google's tests a novel playlist layout lost usability, and for banking Google says to stick to established patterns. | https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/ ; https://lawsofux.com/jakobs-law/ ; https://design.google/library/expressive-material-design-google-research |
| 11 | **Use a spacing scale and nothing else.** **Heuristic:** 4/8/12/16/24/32/48 px. Start with too much white space. | Refactoring UI: "Establish a spacing and sizing system", "Start with too much white space". | https://www.refactoringui.com/ |
| 12 | **Space between groups is clearly larger than space inside a group.** **Heuristic:** at least 2×. | Proximity: things that sit close together look related. Wider gaps between groups make a long form feel like several short ones. | https://www.nngroup.com/articles/form-design-white-space/ ; https://ixdf.org/literature/topics/gestalt-principles |
| 13 | **Align to a small number of shared edges. Use indentation only to show that something is subordinate.** | HIG: alignment "makes an app look neat and organized", and people read indented items as subordinate. Grids and symmetry make a screen feel orderly. | https://developer.apple.com/design/human-interface-guidelines/layout ; https://ixdf.org/literature/topics/gestalt-principles ; https://www.smashingmagazine.com/2009/07/lessons-from-swiss-style-graphic-design/ |
| 14 | **Group with space first, then with a background tint, and use borders last. Use containers sparingly.** | Too many borders make a design busy. NN/g says to use containers sparingly. | https://www.refactoringui.com/ ; https://www.nngroup.com/articles/visual-hierarchy-ux-definition/ |
| 15 | **Show depth with subtle elevation from one consistent light source. Floating controls sit on a separate layer above the content.** | Refactoring UI: emulate a light source and use shadows to show elevation. HIG uses a separate functional layer for controls and navigation. | https://www.refactoringui.com/ ; https://developer.apple.com/design/human-interface-guidelines/materials |
| 16 | **Glass and blur only on the controls layer, and sparingly.** Never put glass on content. Use the regular (frosted) variant behind text. Add about a 35% dim layer over bright media. | HIG: "Don't use Liquid Glass in the content layer". Overuse pulls attention away from the content. | https://developer.apple.com/design/human-interface-guidelines/materials |
| 17 | **Strong signifiers: buttons look like buttons and links look like links.** Go ultra-flat only when density is low, the layout is conventional and contrast is high. | Weak signifiers cost 22% more time and 25% more fixations in an eye-tracking study with 71 people. | https://www.nngroup.com/articles/flat-ui-less-attention-cause-uncertainty/ |
| 18 | **The primary action is large, high-contrast and easy to reach. Touch targets are at least 44×44 pt.** | Fitts's law. In M3 Expressive testing, a larger, more prominent Send button was found up to 4× faster, and users 45+ matched younger users. | https://lawsofux.com/fittss-law/ ; https://developer.apple.com/design/human-interface-guidelines/accessibility ; https://design.google/library/expressive-material-design-google-research |
| 19 | **Put the most important content at the top leading edge. Disclose the rest progressively.** | People read top-to-bottom and leading-to-trailing. Too many choices slow decisions. | https://developer.apple.com/design/human-interface-guidelines/layout ; https://lawsofux.com/hicks-law/ |
| 20 | **Chunk lists and facts into small groups, without arbitrary limits.** | Chunking helps people process content. The "7±2" limit should not be used to justify arbitrary design limits. | https://lawsofux.com/millers-law/ |
| 21 | **Motion is purposeful and short: about 100 ms for toggles, 200–300 ms for larger changes, never more than about 400–500 ms. Exits are faster than entrances.** | "It is far more common for animations to be too long than too short." HIG: brief and precise, and avoid animating frequent interactions. | https://www.nngroup.com/articles/animation-duration/ ; https://developer.apple.com/design/human-interface-guidelines/motion |
| 22 | **Safe for reduced motion:** honour `prefers-reduced-motion`, and never make motion the only signal. Make animations cancellable. | WCAG 2.3.3 covers vestibular disorders. HIG: "Make motion optional" and reduce zooming, scaling and peripheral motion. | https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html ; https://developer.apple.com/design/human-interface-guidelines/motion |
| 23 | **Visible feedback within 400 ms.** For longer waits, show a skeleton or progress indicator. | The Doherty threshold. How fast a wait *feels* matters as much as how fast it is. | https://lawsofux.com/doherty-threshold/ |
| 24 | **Data graphics: maximise data-ink. Label directly instead of using a legend. No 3D, gradients or ornamental gridlines.** | Tufte's data-ink ratio and chartjunk. Direct labels also remove the need to rely on colour. | https://data.europa.eu/apps/data-visualisation-guide/chart-junk-and-data-ink-origins ; https://www.nngroup.com/articles/clutter-charts/ |
| 25 | **Design the peak and the end.** The result screen and the completion moment get the most polish. | People remember an experience mostly by its peak and its end. | https://lawsofux.com/peak-end-rule/ |
| 26 | **Status is never shown by colour alone.** Pair colour with a shape or icon and a word. | Von Restorff caveat: people with colour-vision deficiency miss colour-only contrast. | https://lawsofux.com/von-restorff-effect/ ; https://developer.apple.com/design/human-interface-guidelines/color |
| 27 | **Craft has zero defects:** no typos, clipped text, misalignment, mixed corner radii or icon styles. Design the empty states too. | Stanford Web Credibility guideline 10 ("Avoid errors of all types"). Rams: good design is thorough down to the last detail. Refactoring UI: don't overlook empty states. | https://credibility.stanford.edu/guidelines/index.html ; https://www.vitsoe.com/us/about/good-design ; https://www.refactoringui.com/ |
| 28 | **Honest polish: as little design as possible, and no visual overclaiming.** No fake precision, fake progress or decorative "AI" sparkle. | Rams principles 6 and 10. Because beauty raises *perceived* usability, overclaiming misleads. | https://www.vitsoe.com/us/about/good-design ; https://www.nngroup.com/articles/aesthetic-usability-effect/ |

## B. What lowers trust or looks amateur (anti-patterns)

1. **Rainbow effect.** More than about 4 hues or more than 2 fonts on one screen reads as chaos ([NN/g first impressions](https://www.nngroup.com/articles/first-impressions-human-automaticity/)).
2. **No focal point.** Several CTAs or cards with equal weight. The blur test shows a flat field ([NN/g first impressions](https://www.nngroup.com/articles/first-impressions-human-automaticity/); [NN/g hierarchy](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/)).
3. **Low-contrast, tiny or thin text.** NN/g notes it can make a site seem to be hiding something. HIG warns against light weights ([NN/g](https://www.nngroup.com/articles/first-impressions-human-automaticity/); [HIG Typography](https://developer.apple.com/design/human-interface-guidelines/typography)).
4. **Grey text on coloured backgrounds**, and borders around everything ([Refactoring UI](https://www.refactoringui.com/)).
5. **Ghost buttons, or links styled as plain text, on dense screens** ([NN/g flat UI](https://www.nngroup.com/articles/flat-ui-less-attention-cause-uncertainty/)).
6. **Novelty layouts in a trust category.** The playlist example and the email actions with labels removed both lost usability ([Google Design](https://design.google/library/expressive-material-design-google-research)).
7. **Glass on glass, or glass in the content layer** ([HIG Materials](https://developer.apple.com/design/human-interface-guidelines/materials)).
8. **Gratuitous, looping or slow animation** (over 500 ms), or animation that blocks input ([NN/g](https://www.nngroup.com/articles/animation-duration/); [HIG Motion](https://developer.apple.com/design/human-interface-guidelines/motion)).
9. **Chartjunk.** 3D, gradients, textures, heavy gridlines, or a legend where direct labels would fit ([NN/g](https://www.nngroup.com/articles/clutter-charts/)).
10. **Sloppy execution.** Typos, broken links, misalignment, inconsistent icon sets ([NN/g trustworthy design](https://www.nngroup.com/articles/trustworthy-design/); [Stanford](https://credibility.stanford.edu/guidelines/index.html)).
11. **Promotional clutter and pop-ups**, or sponsored content that is not clearly separated ([Stanford](https://credibility.stanford.edu/guidelines/index.html)).
12. **Hidden costs or gates before any value is shown.** Also generic stock imagery and praise that only the site itself gives ([NN/g trustworthy design](https://www.nngroup.com/articles/trustworthy-design/)).
13. **The same colour used for different meanings**, or colour as the only status signal ([HIG Color](https://developer.apple.com/design/human-interface-guidelines/color)).
14. **Trendy styling that will date the product.** Rams: good design avoids trends so it does not look dated ([Vitsoe](https://www.vitsoe.com/us/about/good-design)).
15. **Polish used to cover weak function.** Users may praise the colours while failing the task ([NN/g aesthetic-usability](https://www.nngroup.com/articles/aesthetic-usability-effect/)). Delays added on purpose to "seem thorough" ([Laws of UX, Doherty](https://lawsofux.com/doherty-threshold/)) are out of bounds for an honest product.

## C. Proposed rubric criterion: Q11 Aesthetic impact (first 5 seconds)

**Definition.** How strong, coherent and trustworthy the screen looks in the first 5 seconds, judged from
a screenshot at the target size (phone 390 px and desktop), in light and dark mode. Q11 scores *impact*.
Usability, honesty and accessibility have their own criteria, but they act as **caps** here (see below).

| Score | Anchor |
|---|---|
| **5 — World-class** | In a 1 s glance, a viewer can name the product category and the one thing the screen is telling them. The blur test shows exactly **one** dominant mass and at most 3 secondary masses. At most 3 type sizes and 1 family. Neutrals + 1 accent + semantic colours. A visible spacing rhythm and shared edges. Clearly typical of its category, with **one** distinctive signature (hero visual, shape or colour moment). Depth and motion have a purpose. No craft defects. You would screenshot it to show someone. |
| **4 — Polished** | The focal point is clear and the screen is tidy and credible. One or two minor issues, such as one extra type size, a slightly crowded group, or one inconsistent radius or icon. Correct but somewhat generic: no signature moment. |
| **3 — Competent / template-like** | There is a focal element, but 1–2 others compete with it. Spacing is uneven in places. 4 type sizes, a second accent colour, or too many borders or cards. Looks like a default kit. Nothing is wrong, and nothing is memorable. |
| **2 — Busy or confusing** | No single focal point when blurred. A rainbow palette or more than 2 fonts. Cramped or ragged alignment. Weak signifiers. Visible defects (clipping, misalignment, typos). Or a layout so novel that the category is unclear. |
| **1 — Amateur / untrustworthy** | Cluttered, clashing colours, unreadable contrast, broken layout, placeholder or lorem text, promotional noise. Or polish used to mislead. |

**Hard caps (apply after scoring):**
- Any text below 4.5:1 contrast, status shown only by colour, body text below the platform minimum, or touch targets below 44 pt: **max 3**.
- Any decoration that overclaims (fake progress, false certainty, a "verified" look for unverified data): **max 2**, and flag it under the honesty criterion.
- Light or dark mode visibly broken: **max 3**.

### Critic procedure (screenshots only, about 2 minutes per screen)

1. **1-second glance.** View the screenshot once at reduced size. **Heuristic:** about 25% scale, standing in for the 50 ms–500 ms exposures. Write down (a) the category, (b) the focal element, (c) the one message. If any of these is missing, the score is at most 3.
2. **Squint/blur test.** Apply a Gaussian blur (**heuristic:** radius about 2% of the image width) or downsample to about 48 px wide. Count the masses of emphasis. Check that the dominant mass is the intended focal element ([NN/g hierarchy](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/)).
3. **Count audit.** Count type sizes, families, non-neutral hues, left edges (alignment axes), bordered containers, and tappable elements above the fold. Compare the counts with rules 2, 5, 6, 13, 14 and 19.
4. **Prototypicality check.** Would a first-time user put this in the right category without the logo? Is there exactly one signature element, not five ([Tuch et al.](https://research.google/pubs/the-role-of-visual-complexity-and-prototypicality-regarding-first-impression-of-websites-working-towards-understanding-aesthetic-judgments/))?
5. **Craft sweep at 100%.** Look for clipping, typos, inconsistent radii, shadows or icon styles, off-scale spacing, light weights and low contrast. Check the dark-mode screenshot too.
6. **Share test.** "Which crop of this screen would I post to show the product off?" If there is no good crop, the score is at most 4. If the best crop is not the core result or value, revisit rule 25.
7. **Apply the caps, then report:** score, focal element as perceived, the three fixes with the most impact (each tied to a rule number above), and any cap triggered.

## Source notes

- The Lindgaard paper was read via its Crossref metadata and Nature's news report. The publisher page refused automated access.
- Reinecke & Gajos 2014 was read in full from the authors' PDF. The CHI 2013 complexity/colourfulness model is referenced there and was not opened separately.
- Kurosu & Kashimura (CHI 1995) is cited via NN/g, Laws of UX and Tractinsky's research page. The original was not opened.
- Material 3 Expressive figures (46 studies, 18 k+ participants, up to 4× faster spotting) come from Google Design's own write-up and are vendor-reported.
