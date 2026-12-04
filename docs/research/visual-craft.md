# Visual craft: how world-class apps look world-class (research, 2026-12-04)

This note covers patterns only. No logos, brand illustrations, custom typefaces or other proprietary assets are copied. Every URL below was opened for this note. Where a page did not describe something, the note says so instead of guessing. Hex values and type sizes in sections A and B are **our own proposals**, not values taken from those brands. They were checked with the WCAG 2.x relative-luminance formula.

Target screen: one verdict (padlock guard), five clause checks with icons, and a capped order preview. History is shown greyed out.

## Sources and what each one teaches

| Product | Concrete techniques found | URL |
|---|---|---|
| Linear (2024 redesign) | Themes generated in **LCH** from three inputs, **base, accent and contrast**, replacing 98 variables per theme. A contrast input gives high-contrast themes. Elevation (background → panel → dialog → modal) comes from lightness rather than shadows. Blue accent use was limited. Inter Display for headings and Inter for body. | https://linear.app/now/how-we-redesigned-the-linear-ui |
| Linear (2026 refresh) | Warmer, less saturated greys. The sidebar is dimmed "a few notches" so the work area leads. Fewer, softer separators with rounded ends. Fewer and smaller icons, with the coloured icon backgrounds removed. | https://linear.app/now/behind-the-latest-design-refresh |
| Stripe (colour) | The palette is built in **CIELAB** so that every hue follows the same lightness curve. Any two colours **≥5 levels apart** pass small-text contrast, and **≥4 apart** pass icon and large-text contrast. Every colour passes on white and on the lightest tint of any hue. | https://stripe.com/blog/accessible-color-systems |
| Stripe (motion) | Animates only `transform` and `opacity`. Custom `cubic-bezier(.2,1,.2,1)`, with most motion **<500 ms**. 3D uses `perspective: 600px` with faces shaded toward a virtual light. A soft inset shadow `inset 1px -4px 6px rgba(145,161,181,.3)`. `prefers-reduced-motion` turns animation off. | https://stripe.com/blog/connect-front-end-experience |
| Stripe Apps tokens | Spacing scale 2/4/8/16/24/32/48 px. Semantic colour tokens (`success`, `critical`…) for text and icon fill. A neutral 1 px `keyline` border. | https://docs.stripe.com/stripe-apps/style |
| Vercel Geist | Each hue is a 10-step scale with fixed roles: 100–300 for backgrounds (default, hover, active), 400–600 for borders, 700–800 for high-contrast fills, 900–1000 for text and icons. Shadows use alpha so they leave no grey halo. Radii are **6 px** for small items, **12 px** for cards, menus and modals, and **16 px** for fullscreen. Headings come in steps of 72/64/56/48/40. Tabular figures for numbers, and mono only as a companion to text. | https://vercel.com/geist/colors · https://vercel.com/geist/materials · https://vercel.com/geist/typography · https://vercel.com/geist/introduction |
| Apple HIG | Type: body 17 pt, minimum 11 pt, Large Title 34/41, Title 1 28/34. "Avoid light font weights", and keep typefaces to a minimum. Colour: "avoid using the same color to mean different things", never colour alone, colour reserved for status and primary actions. Materials: glass belongs to the controls layer, not to content. Motion: brief and precise, cancelable, none on frequent interactions. | https://developer.apple.com/tutorials/data/design/human-interface-guidelines/typography.json · …/color.json · …/materials.json · …/motion.json |
| Apple Wallet (HIG) | Header fields show what stays visible when collapsed, then **one primary field**, then secondary and auxiliary fields, with the rest on the back. "Keep the pass front uncluttered." Expired passes are hidden automatically. No text inside images. | https://developer.apple.com/tutorials/data/design/human-interface-guidelines/wallet.json |
| Apple Design Awards 2025 / 2026 | Lumy: a "carefully curated color palette". Vocabulary: "charming, consistent illustrations", balanced type and iconography, haptics. Mela: steps "subtly dimmed and highlighted at the proper time". Ground News: colour used as information to "inspire trust". Tide Guide (2026): a palette that shifts with the sky. Guitar Wiz (2026): Differentiate Without Color. | https://developer.apple.com/design/awards/2025/ · https://developer.apple.com/design/awards/ |
| Wise (2023 rebrand) | A "fresh green palette" plus a "bold new font", applied across web, app and social. The page gives no specs. | https://newsroom.wise.com/en-UKI/223536-wise-unveils-new-look-as-it-reaches-16-million-customers-served-worldwide-and-continues-global-expansion/ |
| Monzo (2022 refresh) | One hero colour (hot coral) followed by navy and off-white, with secondaries rotated in for energy. A display face (Oldschool Grotesk) paired with a readable functional face. **"Exaggerated UI"**: charts and budget controls oversized and simplified for impact. | https://monzo.com/blog/weve-had-a-little-makeover |
| Robinhood (2024 / 2020) | 2024: black, white and neutrals with "purposeful pops" of one neon accent, a modular layout and "less is more". 2020: a warm, precise sans paired with an expressive serif. | https://robinhood.com/us/en/newsroom/a-new-visual-identity · https://robinhood.com/us/en/newsroom/a-visual-identity-that-better-reflects-our-vision/ |
| Duolingo | Vector shapes with the "fewest details" needed, strong silhouettes framed by negative space, round and bright forms. The tab redesign uses tiered header sizes, a "minimal number of styles", and **whitespace instead of boxes**. | https://blog.duolingo.com/shape-language-duolingos-art-style/ · https://blog.duolingo.com/core-tabs-redesign/ |
| Airbnb (2025) | In-house 3D icon set built over years, "more curved edges", "softer feel", "smooth animated interface with subtle intensities". | https://www.itsnicethat.com/articles/airbnb-app-redesign-140525 |
| Raycast | Outline icons with a **heavier stroke**, and one rule for stroke width and corner radii across the set. Larger leading icons for scanning. A larger search bar to set hierarchy. | https://www.raycast.com/blog/a-fresh-look-and-feel |
| Phantom (2023) | One anchor hue (purple) plus vibrant complements, a rounder custom face, and a "friendlier" mascot. The stated aim is "friendly, trustworthy, approachable". | https://phantom.com/learn/blog/introducing-phantom-s-new-brand-identity |
| Family wallet | Status shown as states (Transaction → Analyzing → Safe) with "seamless animations between states". Numbers animate. Plain-language activity labels. | https://family.co/ |
| Things 3 | Reviewers praise animations that "keep your place" and are "purposeful", plus a "clean, crisp piece of paper" feel. The page gives no specs. | https://culturedcode.com/things/ |

Opened but with no usable visual specs: arc.net (only per-profile colour with an intensity dial), rainbow.me (marketing copy only), linear.app/brand (asset rules only). Revolut was not studied: only unofficial third-party token sites turned up, so nothing about it is used here.

---

## A. Techniques ranked by impact for ClauseGuard

1. **One hero object, one answer.** The guard padlock is the only large graphic on the page. Draw it at **160–200 px on desktop and 120–144 px on phones**, centred above the verdict word. Everything else is smaller and quieter. This follows Wallet's "one primary field" and Monzo's "exaggerated UI".
2. **Verdict word as display type.** Set it at **40–48 px desktop / 32–36 px phone, semibold 600, tracking −0.02 em, line-height 1.1**. Put a one-line reason underneath at 17 px regular in the muted colour. Never use weights below 400 (HIG).
3. **Single brand hue plus four semantic hues at matched lightness.** Build the palette in OKLCH/LCH (Linear, Stripe). The brand hue goes only on links and the primary button. Pass, held, review and recorded each get exactly one hue, and no hue means two things (HIG).
4. **Level-distance contrast rule.** Define each hue as a short scale with fixed roles (Geist): **50 for soft fill, 200 for border, 600 for icon and text, 700 for solid fill**. Pick the steps so that text-on-soft is ≥4.5:1 and icon-on-surface is ≥3:1 (Stripe's "5 levels / 4 levels").
5. **Shape + colour + word for every state.** The padlock is open, closed, or dashed with "?". Clause marks are a check in a circle, × in an octagon, or ? in a dashed circle. This already exists in `ui-visual-language.md`; keep it (Apple Design Awards' Differentiate Without Color, HIG).
6. **Tabular, aligned numerals for money.** Use `font-variant-numeric: tabular-nums` on every amount, cap and price (Geist). Set the order cap at **28–32 px semibold** and labels at 13 px. Right-align columns of numbers.
7. **Wallet-style order card.** The header shows symbol and side. The primary field is "Max spend $X". Secondary fields are limit price and expiry. Clause IDs and hashes go behind a disclosure. The front of the card has no more than five data points.
8. **Cards: 12–16 px radius, 1 px hairline plus one soft shadow.** Use `0 1px 2px rgba(16,24,40,.06), 0 4px 12px rgba(16,24,40,.06)`, with alpha-only shadows so they leave no grey halo (Geist). Give the order card 16 px radius and chips 6–8 px. Use at most two elevations on a screen.
9. **Whitespace instead of boxes.** The five clause rows are rows, not five cards. Separate them with 12 px gaps and a hairline at 40 % opacity, or no line at all (Duolingo, Linear's softer separators). Only the verdict and the order get containers.
10. **Clause icon set with one stroke rule.** Use a **24 px grid, 1.75–2 px stroke, round caps and joins, 2 px corner radius**, outline style with no fills except the status mark. Render at 20 px in rows. Stroke and radius rules are shared across the set (Raycast).
11. **Dim the chrome.** Use the muted colour for navigation, mode chips and footers. Only the verdict, the clause marks and the order use full ink (Linear's dimmed sidebar, Mela's dim-then-highlight).
12. **Spacing on one scale.** Use 4/8/12/16/24/32/48 only (Stripe Apps). Hero padding is 32–48 px, card padding 16–24 px, and row gaps 12 px.
13. **A 2.5D hero with restrained depth.** The padlock gets a front face, a 4–6 px darker "side" extrusion, a single top-left highlight band, and a soft contact shadow (an ellipse at 12 % alpha, blur 16 px). Stripe fakes light this way. Airbnb went dimensional but "softer". Don't use photoreal metal.
14. **Resolve-once motion.** On a fresh check, run the clause rows in sequence, **60 ms stagger, 180 ms each**, and then the shackle opens or locks in **320–400 ms with `cubic-bezier(.2,1,.2,1)`** (Stripe). Animate only transform and opacity. Do not replay it on revisits (HIG: no motion on frequent interactions).
15. **State changes animate, statics don't.** Animate between in-flight states (checking → result), as Family does with Transaction → Analyzing → Safe. Terminal states stay still. A pulse dot is allowed only while in flight (Geist status dot, from earlier research).
16. **Number tweening for the order cap only.** Count the cap up in 400 ms when the order first appears (Family's animated numbers). Never tween historical values.
17. **Budget bar with a fixed axis.** Use an 8 px tall bar with 4 px radius and segments for used / this order / remaining. The axis is fixed at 0–cap, and labels sit outside the bar at 13 px tabular.
18. **Reduce Motion is a full alternative.** Under `prefers-reduced-motion`, show the end state immediately with a 120 ms opacity fade only (Stripe, HIG).
19. **Two typefaces, maximum.** Pair a UI sans with a mono for IDs and hashes. Skip the display serif (HIG: minimise typefaces). Personality comes from the hero object, not from type.
20. **Dark mode designed, not inverted.** Raise semantic hues to about 70–80 L, keep soft fills at about 20 L, and express elevation through lighter surfaces rather than shadows (Linear).
21. **Copy density on the first screen: ≤60 words.** Labels are nouns of one or two words, and reasons are one line (Wallet: "keep the front uncluttered").

## B. Suggested visual identity

**Concept:** "A calm instrument with one confident object." Neutral ink and paper, one deep-blue brand hue, four semantic hues, and a single 2.5D padlock.

### Palette (light / dark), with measured contrast

| Token | Light | Dark | Use | Contrast (light on #FFF / dark on #141B25) |
|---|---|---|---|---|
| bg | `#F6F7F9` | `#0C1118` | page | n/a |
| surface | `#FFFFFF` | `#141B25` | cards | n/a |
| ink | `#141B26` | `#E8EDF4` | primary text | 17.3 / 14.7 |
| muted | `#525D6E` | `#A2AEBE` | secondary text, chrome | 6.7 / 7.7 |
| hairline | `#DDE2E9` | `#2A3443` | decorative dividers only | 1.3 / 1.4 (not a meaning carrier) |
| field-border | `#7A8597` | `#6F7F96` | inputs (needs ≥3:1) | 3.7 / 4.3 |
| brand | `#1D3B8F` | `#9DB6FF` | links, primary button | 10.1 / 8.7. Button text: white on light (10.1), `#0C1118` on dark (9.5) |
| pass | `#0A6B5F` / soft `#E3F4F0` | `#5CD0C0` / soft `#10302B` | current matched verdict only | 6.4 (5.6 on soft) / 9.3 (7.6 on soft) |
| held | `#B42330` / `#FCE8E9` | `#FF8F98` / `#3B1A1F` | held, not met | 6.5 (5.5) / 7.9 (7.1) |
| review | `#8A5000` / `#FDF1DC` | `#F2B65A` / `#36270F` | can't tell, inferred | 6.5 (5.8) / 9.6 (8.0) |
| recorded | `#5D6878` / `#ECEFF3` | `#9AA6B6` / `#212A36` | all history, stale, expired | 5.7 (4.9) / 7.0 (5.9) |

These values stay close to the current `globals.css` tokens, so adopting them is a refinement, not a rewrite. All text pairs pass AA at 4.5:1, and all state icons clear 3:1. **Honesty rule:** a pass colour appears only on a *current* verdict. Any result that is old, stale or expired is drawn in `recorded` grey, keeps its original shape, and gets a clock badge, so the outcome is still legible but no longer looks like a live go signal.

### Type (Google Fonts)

- **Inter** for UI and body. Weights 400/500/600, with `tabular-nums` enabled on amounts. Use **Inter Tight** at 600 for the verdict word and page title (tracking −0.02 em). This is the same family split Linear uses (display cut for headings, text cut for body), built from open fonts.
- **JetBrains Mono** 400/500 at 13 px for clause IDs, hashes, transaction IDs and prices in tables.
- Scale: 13 / 15 / 17 / 20 / 28 / 40 (display on phones is 32). Line-height is 1.5 for copy and 1.15 for display.
- Alternative: Geist + Geist Mono (OFL, also on Google Fonts). Choose one pair, not both.

### Icon style

Use a 24 px grid, 1.75 px stroke at 20 px rendering (2 px at 24 px), round caps and joins, 2 px inner corner radius, outline only. Status marks are the one filled element: a 16 px solid shape with a white glyph. Each clause kind gets one pictogram and is always paired with a one-word label.

### Hero illustration concept

The padlock is drawn as a 2.5D vector at 3/4 front view. The body is a rounded rectangle (radius about 22 % of its width) with a 5 px darker extrusion on the right and bottom edges, a single 30 %-opacity highlight band near the top, and a soft elliptical floor shadow. A shield-shaped keyhole carries the state glyph (check, ×, ?). Colour comes from the state scale (700 on the face, 800 on the extrusion). In recorded state the whole object is greyscale and gets a clock badge at bottom-right. There are no gradients beyond the highlight band, no textures, and no metallic rendering.

### Motion list

| Event | What moves | Duration / easing |
|---|---|---|
| Check runs | Clause rows fade and rise 4 px, staggered | 180 ms each, 60 ms stagger, ease-out |
| Row resolves | Status mark scales 0.8 → 1 | 160 ms, `cubic-bezier(.2,1,.2,1)` |
| Verdict lands (fresh only) | Shackle rotates open or drops shut; floor shadow tightens | 360 ms, same curve |
| Order appears | Card fades and rises 8 px; cap counts up | 240 ms + 400 ms count |
| In flight (submitting) | Status dot pulses | 1.2 s loop, stops at terminal state |
| Revisit or history | No motion | 0 ms |
| Reduced motion | End state with opacity fade | 120 ms |

## C. Anti-patterns that make fintech look untrustworthy

1. **Green on anything that is not a current pass.** This includes history, stale results, and the brand colour itself if pass is green. It breaks "one colour = one meaning" (HIG).
2. **Rainbow palettes and many gradients.** Five-plus decorative hues, or gradient buttons and text, read as speculative-trading UI. Reputable systems lead with neutrals and one accent (Robinhood 2024, Linear, Monzo).
3. **Neon glows, dark glassmorphism everywhere, and glass on content.** Apple restricts glass to the controls layer.
4. **Light or thin weights for numbers.** Small, faint figures look evasive. Use ≥400 weight with tabular figures.
5. **Proportional, jittering numerals** in prices and caps, or numbers that animate on every render.
6. **Celebratory motion on a money decision**, such as confetti, bouncing, or long sequences the user has to wait through (HIG: cancelable, brief).
7. **Fake precision**, like scores to many decimals, or a "98 % confident" ring with no basis.
8. **Colour-only status**, such as red and green dots without a shape or word.
9. **Hidden caps.** Burying max spend, expiry or limit price below the fold, or behind a tap, while the button is visible.
10. **Over-boxed layouts**, with every row a shadowed card and three or more elevations, so nothing is primary.
11. **Mixed icon styles** (filled and outline, different strokes), emoji used as status, or icons without labels for abstract nouns.
12. **Stock 3D coins, rockets and charts going up.** These look like hype rather than verification.
13. **Low-contrast greys** below 4.5:1 for anything a person must read, including "recorded" text.
14. **Inconsistent radii and spacing**: off-scale values such as 7 px, 13 px or 22 px mixed on one screen.
15. **Copying a famous brand's look** (logo shapes, signature colour, mascot). Besides the legal risk, it reads as phishing in finance.
