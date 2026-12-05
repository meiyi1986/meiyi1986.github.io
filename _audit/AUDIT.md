# EMLCO tutorial: audit of figures, visuals and demos

Page: `_pages/emlco-tutorial.md` (`/tutorials/emlco-tutorial/`), with `assets/js/emlco-tutorial.js` and the `.eml-*` / `.gpt-*` rules in `assets/css/main.scss`.

Scope: a visual and accessibility pass only. **Every fix proposed below leaves the algorithms, parameters, seeds, numbers and tutorial text unchanged.** Where a fix touches a caption, it only moves or restyles existing words.

Evidence: 66 screenshots in `_audit/before/` (13 static figure blocks `fig01–fig13` and 9 demos, each at 1440, 768 and 375 px, 2× pixel density), plus DOM and CSS checks in the local preview.

Effort: **S** = under an hour, CSS or markup only; **M** = a few hours, or touches the JS drawing code; **L** = a day or more.

---

## 1. Summary: the ten changes worth making first

| # | Change | Where | Effort |
|---|---|---|---|
| 1 | Wide diagrams are unreadable on phones (labels 3.8–4.5 px at 375 px). Make them horizontally scrollable at a fixed minimum width, or give them a stacked vertical variant below 600 px. | fig03, fig08, fig09, fig10 | M |
| 2 | Chart text inside demos falls to 4.9–7 px on phones because each SVG scales with its box. Set a minimum rendered width (scroll), or redraw charts at the container's pixel width so the text stays 11 px. | Demos 2–7, fig11–13 | M |
| 3 | One meaning per colour. Amber currently means "metaheuristic", "TSP-specific step", "learned utility", "LLM", "pheromone", "blind crossover", "shared hops", "next region" and "uniform selection". Fix a palette (section 3) and apply it everywhere. | all | M |
| 4 | One encoding for "method vs baseline". The baseline is purple in Demos 4 and 7, amber in Demos 6 and 9, grey dashed for nearest neighbour elsewhere. | Demos 3–9 | S |
| 5 | Same stage header everywhere. Demos 3, 4 and 7 use the pill tags "Stage 1 · Training" / "Stage 2 · Deployment" in framed cards; Demo 8 uses plain headings. | Demo 8 | S |
| 6 | Empty states that look like data. Before running, several charts show arbitrary axes (0.82–1.12 with ticks 0.97/0.9; 5.42–6.42; 0–1). Show a neutral placeholder ("Press Evolve to see the curve") instead of fake axes. | Demos 2, 3, 4, 5, 6, 7, 9 | S |
| 7 | Screen-reader announcements. The demos' status lines change silently (only the quiz has `aria-live`). Add `aria-live="polite"` to each demo's status line and result boxes. | all demos | S |
| 8 | Respect `prefers-reduced-motion`: Run/Play/Evolve animate step by step; with reduced motion, jump to the final frame (same computation, no animation). | all demos | S |
| 9 | Hover-only explanations (11 `title` attributes, e.g. the GP terminals) are not reachable by touch or keyboard. Show them as a visible key under the checkboxes, or as focusable tooltips. | Demos 3, 4 | S |
| 10 | One caption style. Diagrams use a centred Georgia caption plus a separate sans "note" line and an in-SVG title (three layers); charts use a sans caption. Use one sans caption, left-aligned under wide figures, and drop the duplicated note line where it repeats the caption. | fig01–03, fig08–10 | S |

---

## 2. Findings per figure and demo

### Static figures

| Item | Issues | Proposed fix | Effort |
|---|---|---|---|
| fig01 taxonomy (§1) | Metaheuristics in amber but constructive heuristics in teal, though the note says the tutorial covers both; at 375 px labels are 7–8 px. | Both "covered" boxes in the same accent; the rest neutral. Stack the two columns vertically below 600 px. | S |
| fig02 ML-for-CO roles | Unusually large gap before the caption; labels 7–8 px on phones. | Trim the SVG `viewBox` height; same responsive rule as fig01. | S |
| fig03 GP framework | "quality" label touches the dashed frame; 900-px-wide layout gives 4 px text on phones. | Nudge the label 6–8 px inside; scroll wrapper or vertical variant (item 1). | S / M |
| fig04 TSP map | City labels 8.3 px even at 1440 px. | Raise labels to 11 px and drop the ones that collide, or label only cities mentioned in the text. | S |
| fig05–07 worse/better tours | Teal vs coral is the only cue that is not text; under protanopia these two are close (ΔE ≈ 22). Inline code chips in captions wrap mid-token ("D −" / "AVG"). | Draw the worse tour dashed as well as coral; add `white-space: nowrap` to caption `code`. | S |
| fig08 GP flowchart | Step 2 in amber (TSP-specific) with no key saying so; 4 px text on phones. | Add a one-line key ("amber = the part that is specific to the TSP") or use the palette's "changed component" colour consistently; scroll wrapper. | S |
| fig09 GLS loop | Learned utility in amber — fine if amber is defined as "the learned part" (section 3). Phone legibility as above. | Keep, once the palette is fixed; scroll wrapper. | S |
| fig10 LLM loop | "prompt" label sits on its arrowhead; "scores…" crowds the bottom of the Reflection box; phone legibility. | Move both labels clear by 6–10 px; scroll wrapper. | S |
| fig11–13 charts | No y-axis label on fig13 (ratio is only in the caption); tick text 8.8–10 px at desktop and 5–6 px on phones; reference lines identified only by the legend. | Add a short y-axis title ("tour ÷ NN"); label reference lines directly at their right end; text sizes per section 3. | S |
| All diagrams | Arrowheads of several sizes, strokes 1–3.5 px; no `<title>`/`<desc>` (only `aria-label`); figures are not numbered, so the text cannot point to them. | One `<marker>` definition and the stroke scale in section 3. Numbering would change content, so it is listed only as an option for you to decide. | M |

### Demos

| Demo | Issues | Proposed fix | Effort |
|---|---|---|---|
| 1 · TSP basics | "Optimal tour" is the only filled button, so it reads as the main action although the main actions are outlined; controls split over two rows. | Filled style only for the one primary action per demo; keep controls on one wrapping row. | S |
| 2 · ACO | Pheromone and "best of the iteration" are both amber; "New instance" wraps away from Run; status "Press Run." is terse; pre-run chart range 5.42–6.42 with non-round ticks and a stub NN line. | Pheromone as a grey-to-ink ramp (edge width + opacity), best tour in the method colour; group buttons; placeholder chart (item 6). | S |
| 3 · GP heuristic | Very tall (2,659 px at desktop); placeholders show fake axes; terminal/function checkboxes are small (touch targets < 24 px); deployment maps are 112 px wide with 4.5 px labels on phones; Stage 2 tag in coral. | Collapse "How to use" by default after first visit (or into `<details>`); 24 px touch targets; maps stacked full-width on phones. | M |
| 4 · GP for GLS | The small convergence chart (third column) has smaller text than its neighbours; tree view is an empty grey box before running; 4,500 px tall on phones with 5 px chart text. | Same font size in all three charts; draw the classic utility C / (1 + P) as the initial tree so the box teaches something before Evolve; phone rules (items 1–2). | M |
| 5 · LLM operator | The four numbered panels show "…" before the first call, and without JS show nothing; panel 3 tinted amber (meaning "LLM", which clashes with amber elsewhere). | Initial text in the panels ("The prompt appears here after Next LLM call"); a `<noscript>` line per demo; LLM tint from the palette. | S |
| 6 · Operator selection | Adaptive vs uniform drawn teal vs amber (baseline encoding differs from Demos 4 and 7); operator lines teal/amber/coral re-use the method colours for a different variable; empty 0–1 axes before running. | Baseline in the standard baseline style; operators in a separate categorical set (section 3) with direct labels. | S |
| 7 · Heatmap | At 1440 px Stage 1 uses two of three columns, leaving a blank third; classic = purple here. Heatmap shading: check that the ramp is perceptually ordered and keep "darker = more likely". | Let the two figures share the row; standard baseline colour; sequential ramp from section 3. | S |
| 8 · Rebuild regions | Stage headings differ from Demos 3/4/7; big empty gap between Stage 2 buttons and maps before training; scatter lacks a y-axis title; amber = "next" and amber = "highlighted dots". | Pill stage tags; hide the Stage 2 grid until trained (keep a single placeholder line); y-axis title "actual (%)"; "next" in the palette's highlight colour. | S |
| 9 · LLM crossover | Blind crossover drawn in amber while amber on the map means "hops both parents share"; legend sits outside the map frame; at 1440 px the right column is capped at 380 px, leaving a wide empty margin; chart y range 0.8–2.6 before running. | Blind = baseline style; shared hops keep the highlight colour; legend inside the frame; widen the column cap to ~480 px. | S |
| All demos | No `aria-live` on status lines; no `prefers-reduced-motion`; no `<noscript>` fallback; focus styles exist (15 `:focus-visible` rules) but sliders' value `<output>`s are not tied to the slider with `aria-describedby`. | Items 7–8 in the summary; `aria-describedby` from each slider to its output. | S |

### Tables and page-level

| Item | Issue | Fix | Effort |
|---|---|---|---|
| Wide tables (`.gjs-scroll`) | Scroll horizontally on phones as intended, but the first column scrolls away. | `position: sticky; left: 0` on the first column. | S |
| Captions on phones | Captions render at ~20 px while chart text is 5 px, which inverts the hierarchy. | Caption 0.85rem on phones; chart text min 11 px (section 3). | S |
| Dark mode | No `prefers-color-scheme` rules; the site is light-only, so this is consistent and can stay. | None (note only). | — |
| Anchors | All `href="#…"` targets exist, including `#learning`; no broken links. | None. | — |
| Inputs | Every demo input and select has a label. | None. | — |

---

## 3. Proposed visual system

All values would live as CSS custom properties on `.page-card` (SVG elements pick them up through classes), replacing the scattered hex values in `main.scss` (`$mx-amber`, `$eml-classic`, `$eml-pen`, `#9aa5a8`, …).

### Colour, one meaning each

The current hues are kept where they already work, so the page keeps its look.

| Role | Token | Value | Contrast on white | Used for |
|---|---|---|---|---|
| Method (the learned / evolved / proposed thing) | `--eml-method` | `#11685f` teal | 6.6 | evolved heuristic, learned heatmap, adaptive selection, LLM crossover |
| Baseline (the thing it is compared with) | `--eml-base` | `#8e44ad` purple, **dashed** | 5.9 | classic utility, classic 1/dᵝ, uniform selection, blind crossover |
| Reference line | `--eml-ref` | `#6b777a` grey, dashed, thin | 4.6 | nearest neighbour (= 1), Pmax/Pmin |
| Highlight (what to look at now) | `--eml-hi` | `#c58a1f` amber, used as **fill or thick halo**, never thin text | 3.0 | next region, shared hops, penalised edges, the TSP-specific step |
| Worse / no gain | `--eml-bad` | `#a64f39` coral, **dashed or hollow markers** | 5.5 | worse tour, wasted rebuild |
| Neutral | `--eml-ink`, `--eml-muted`, `--eml-grid` | `#172126`, `#657175`, `#e6ecea` | 16 / 5.0 | text, axes, grid |
| Extra categories (only where a demo needs several unordered series, e.g. Demo 6 operators) | `--eml-cat-1…3` | `#39538c` indigo, `#c58a1f` amber, `#a64f39` coral | ≥ 3 | 2-opt / swap / relocate, always with direct labels |

Colour-vision check (simulated ΔE, normal / deuteranopia / protanopia / tritanopia):

* method vs baseline (teal vs purple): 86 / 37 / 51 / 53 — distinct, and the dash makes it redundant;
* method vs highlight (teal vs amber): 78 / 69 / 64 / 70;
* method vs worse (teal vs coral): 68 / 38 / **22** / 80 — too close for protanopes on its own, hence the required dash or hollow marker.

Rule: **no pair may rely on hue alone**; each role has a second cue (dash, marker shape, width or a direct label).

### Sequential ramp

For heatmaps, pheromone and penalty counts: a single-hue ramp from `#e6ecea` to `#0c423e` (teal), five steps, encoded in both opacity and stroke width, with a small "less … more" key. Penalised edges keep amber but follow the same width scale.

### Type scale (rendered size, not SVG units)

| Use | Size |
|---|---|
| Figure caption | 0.85rem (≈ 14 px), sans, muted, left-aligned |
| Diagram box labels | 14 px |
| Chart axis titles and direct labels | 12 px |
| Tick labels, legends | 11 px minimum at every width |
| Map city labels | 11 px, only where meaningful |

Charts should be drawn at their container's pixel width (or given a scroll wrapper) so these sizes hold on phones.

### Strokes and markers

* Grid 1 px; reference lines 1.25 px dashed `5 4`; data lines 2.5 px; highlighted tour or edge 3.5 px.
* Diagram connectors 1.5 px with one shared arrowhead `<marker>` (8 × 8, filled with the connector colour).
* City dots: 3.5 px radius, white fill, 1.5 px ink stroke; depot or start city as a square.

### Standard "method vs baseline" chart

Every comparison chart uses the same three elements in the same order: method (teal, solid, 2.5 px), baseline (purple, dashed, 2.5 px), reference (grey, dashed, 1.25 px, labelled at its right end, e.g. "NN = 1"). The y-axis title states the ratio ("tour ÷ NN tour", "lower is better" as a small arrow ↓). The legend lists them in that order.

---

## 4. Housekeeping

* Nothing has been changed in the page, JS or CSS during this audit; nothing is committed.
* `_audit/before/` holds the screenshots and `report.json`.
* `_audit/.chrome-profile/` is a headless-Chrome profile that the screenshot script left inside the repo. It should be deleted, or `_audit/` added to `.gitignore`; I have not deleted it.
* `assets/code/emlco-tutorial/__pycache__/` is still present from the earlier Python checks.
