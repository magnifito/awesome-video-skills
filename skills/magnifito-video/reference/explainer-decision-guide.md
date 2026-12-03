# Explainer Scenario & Text Decision Guide

Use this guide when a producer brings a scenario, script, article excerpt, or raw text and asks what kind of video to make, how long it should run, which engine and recipes fit, and how to assemble it.

Do not default to a 6-second clip or jump straight into rendering. Diagnose the text first, then present a **Production Decision Card** (Section 6) so the producer can confirm or adjust the direction before production starts.

---

## 1. Size the Text & Pick the Scenario Archetype

Count the spoken or on-screen words first:
- **Narrated pace:** plan ~2.3 words per second (calm explainer) to ~2.7 words per second (energetic pitch), leaving 0.4–0.8 s breath pauses between acts.
- **Silent / text-only pace:** plan 3–4 words per second of reading time, with a minimum hold of 1.5–2.0 s per card (see [`../../magnifito-storyboard/reference/motion-timing.md`](../../magnifito-storyboard/reference/motion-timing.md)).

| Input text / goal | Archetype | Target duration | Mode | Primary skill(s) |
| :--- | :--- | :--- | :--- | :--- |
| 1 sharp claim, teaser, or visual metaphor (≤ 20 words) | **Single-Beat Vignette / Ident** | 6–10 s | `pitch` or `story` | `magnifito-promo` |
| 1 product offer, launch headline + 2–3 proof points (20–45 words) | **Launch Promo** | 12–18 s | `pitch` | `magnifito-promo` + `magnifito-storyboard` |
| How a mechanism, process, or concept works (50–100 words, 3–5 steps) | **Multi-Act Process Explainer** | 25–45 s | `explain` | `magnifito-storyboard` + `magnifito-promo` + `magnifito-audio` |
| Software problem → guided UI workflow → outcome (60–110 words) | **Story-Led Product Walkthrough** | 30–50 s | `explain` then `pitch` | `magnifito-product-demo` + `magnifito-audio` |
| Comparing two approaches, plans, or before/after states (45–90 words) | **Contrast / Comparison Explainer** | 20–40 s | `explain` | `magnifito-storyboard` + `magnifito-promo` |
| Founder/expert talking-head explanation + visual callouts (70–150 words) | **Narrated Essay + Speech-Timed B-Roll** | 30–60 s | `explain` or `story` | `magnifito-edit` + `magnifito-broll` + `magnifito-audio` |
| Client journey from problem to delivered result (75–130 words) | **Mini Case Study** | 35–55 s | `story` then `pitch` | `magnifito-storyboard` + `magnifito-promo` + `magnifito-audio` |
| Same scenario needed in 9:16, 16:9, 1:1 or Bulgarian + English | **Add Variants Pass** | Same as master | Inherit | `magnifito-variants` (after master is approved) |

If a script runs past **60 seconds** (~150+ words), recommend splitting it into chapters or a 45 s hero cut plus 15 s social cutdowns rather than stretching one scene plan.

---

## 2. Choose the Engine & Composition Path

Pick the renderer from what the visuals need to do, not from habit:

| Need in the scenario | Recommended engine / path | Why | Trade-off to flag |
| :--- | :--- | :--- | :--- |
| Visual allegory, physical metaphor, continuous camera/world, illustrated editorial essay | Bespoke `clip.html` Canvas/SVG rendered via `renderClip` (see `a25-agency-afterimage`, `a26-agency-baseline`) | Shows the metaphor directly instead of forcing text into slide cards; full sub-frame motion blur and custom physics-driven audio | Custom HTML/Canvas authoring; longer single-clip render time |
| Fluid kinetic typography, animated bars/charts, morphing cards, logo lockups, smooth motion blur | `motion` (`styles/recipes/motion-*.json`) | Sub-frame Chrome capture with real motion and spring easing | Requires Chrome; scenes must use `motion-*` recipes |
| High-density structured cards, product/retail grids, Cyrillic-heavy layouts, fast deterministic iteration | `hyperframes` (`styles/recipes/*.json`) | Fast SVG-to-FFmpeg pipeline, full recipe catalog, instant `mgvideo check --quick` | Card-based motion rather than continuous camera choreography |
| Real software screens, cursor flows, UI highlights | `magnifito-product-demo` (`saas-interface-tour` + captured UI) | Grounds every feature claim in real interface state | Needs real verified screenshots or screen captures |
| Live speaker / interview footage with floating callouts and lower thirds | `magnifito-edit` + `magnifito-broll` | Preserves dual-timeline alignment and places overlays outside the face zone | Needs raw footage + transcript (`mgvideo transcribe`) |
| 30–60 s multi-act explainer mixing narration, diagrams, charts, and end card | **Hybrid multi-act:** `motion` or `hyperframes` scenes + `mgvideo sfx` + narration + captions | Combines visual variety across acts with full `mgvideo validate` QA | Plan scene boundaries from narration transcript first |

---

## 3. Choose Audio & Timing Authority

Longer scenarios (20–60 s) lose attention quickly without an audio arc. Pick one timing master before writing `scene-plan.json`:

1. **Speech-led (`timing_authority: "speech"`) — recommended for 25–60 s explainers:**
   - Record or synthesize narration first (respecting `media_budget_usd` — local voice or client recording when budget is `$0.00`).
   - Run `mgvideo transcribe` to get word-level timestamps.
   - Lock act boundaries, B-roll callouts, and open captions to spoken phrases and breath pauses.
   - Layer a quiet music bed (15–20 LU under voice, ducked on speech) plus subtle `mgvideo sfx` hits on act transitions.
2. **Music/beat-led (`timing_authority: "music"`) — recommended for 12–30 s promos and visual reels:**
   - Pick the tempo and cut on musical events (builds, downbeats, drops) rather than every bar line.
   - Run `mgvideo sfx` with cue timestamps so visual reveals and sound hits land on the same frame.
3. **Silent / muted-first (`timing_authority: "manual"` or `"template"`) — recommended for gallery loops, trade-show displays, and muted social feeds:**
   - Every scene must read cleanly with sound off; keep on-screen copy concise (≤ 12–15 words per card) and hold long enough to read comfortably.

---

## 4. Map Each Line of Text to a Beat & Visual Recipe

Break the producer's text into beats (one idea per beat, 3–7 s each) and assign a visual recipe that **adds information** instead of merely repeating the voiceover:

| Text / narrative role | Purpose in scenario | `hyperframes` recipe(s) | `motion` recipe(s) | `copy_text` convention |
| :--- | :--- | :--- | :--- | :--- |
| **Opening hook / question** | Stop the viewer and frame the tension | `cinematic-title`, `kinetic-typography` | `motion-kinetic-type` | Short punchy line (≤ 12 words) |
| **Problem / stakes / context** | Show what is broken or slow today | `kinetic-typography`, `newsletter-promo` | `motion-kinetic-type`, `motion-card-morph` | `Headline \| pain point \| pain point` |
| **Step-by-step mechanism** | Explain 3–4 stages or how it works | `isometric-feature-grid`, `product-reveal` | `motion-card-morph` | `Headline \| step 1 \| step 2 \| step 3` |
| **Software / workflow demo** | Show an action producing a real state | `saas-interface-tour` | `motion-card-morph` | `Action \| visible result` |
| **Numbers, metrics, proof** | Anchor a verified claim from `claims.json` | `milestone-reveal`, `broll-stat-callout` | `motion-bars-chart` | `Title \| Label: value \| …` (must cite `claims_refs`) |
| **Before/after or comparison** | Contrast two methods, tiers, or states | `model-comparison` | `motion-bars-chart`, `motion-card-morph` | `Title \| Option A \| Option B` |
| **Commercial offer / pricing** | Present cleared offer and terms | `retail-card` | `motion-card-morph` | Verified price/offer from `claims.json` |
| **Speaker / authority quote** | Attribute a voice or narrator on screen | `interview-speaker-card`, `broll-lower-third` | `motion-kinetic-type` | `Name \| Role` |
| **Resolution / brand end card** | Close the loop and give next action | `brand-title` | `motion-logo-reveal` | Tagline + logo in `asset_refs` (place last) |

**Pacing rule for 25–60 s scenarios:** Never repeat the exact same visual recipe or beat duration three times in a row. Alternate rhythm (e.g., kinetic hook 4 s → card-morph setup 6 s → chart/UI proof 6 s → tight kinetic turn 3.5 s → product/outcome reveal 6 s → calm logo hold 4 s).

---

## 5. Multi-Act Blueprint for Longer Explainers (25–60 s)

When the producer wants a scenario rather than a 6 s clip, structure the storyboard into **4–5 acts**:

1. **Act 1 — Hook & Question (10–15% of runtime, ~4–6 s):** Pose the concrete problem or curiosity gap. Name what the viewer will understand by the end.
2. **Act 2 — Context / Starting State (15–20%, ~6–9 s):** Show the "before" state, constraint, or raw material.
3. **Act 3 — Mechanism / Process (35–45%, ~12–22 s):** 2–4 linked beats showing how the idea or product works. Each beat answers "why does the next beat follow?".
4. **Act 4 — Proof / Payoff (15–20%, ~6–9 s):** Measurable result, before/after contrast, or finished artifact backed by `claims.json`.
5. **Act 5 — Resolution & Next Step (10–15%, ~4–6 s):** Answer the opening question, hold the brand lockup, and let the audio bed fade out cleanly (1.0–1.4 s fade).

Check every multi-act plan against three failure modes before rendering:
- **Slideshow feel:** varies shot recipes, text density, and scene lengths instead of uniform 4 s cards.
- **Narration repeats screen:** on-screen text shows the keyword, diagram, or metric while voiceover explains the "why".
- **Unverified facts:** every number, price, or comparison is registered in `claims.json` before `mgvideo render`.

---

## 6. Production Decision Card (Required Output Format)

When a producer shares a scenario or text and asks what to use, reply with this compact decision card before generating project files:

```markdown
### Recommended Production Plan
- **Archetype & Mode:** <e.g., Multi-Act Process Explainer (explain)>
- **Target Duration & Format:** <e.g., 38 s · 16:9 (1920×1080) + optional 9:16 variant>
- **Engine & Owner Skills:** <e.g., motion (`magnifito-storyboard` → `magnifito-promo` → `magnifito-audio` → `magnifito-deliver`)>
- **Audio & Timing Master:** <e.g., `speech` — narrated VO + `mgvideo transcribe` + ducked bed + `mgvideo sfx` act hits>
- **Claims / Assets Needed First:** <list any facts needing `claims.json` or screenshots/logos/fonts needed>

### Act-by-Act Shot & Recipe Map
| Act / Time | User text / spoken beat | Visual job (what changes on screen) | Recipe | Audio / SFX |
| :--- | :--- | :--- | :--- | :--- |
| Act 1 (0–5 s) | … | … | `motion-kinetic-type` | VO + opening hit |
| Act 2 (5–13 s) | … | … | `motion-card-morph` | VO + subtle bed |
| … | … | … | … | … |

### Contrasting Alternative
- **Option B (<shorter/different feel>):** <1–2 sentences on an alternate engine, duration, or muted-first cut if they want a different direction>

### Proposed `mgvideo` Pipeline
1. `mgvideo init <project> --workflow <workflow> --duration <seconds>`
2. Populate `brand.json`, `claims.json`, `assets.json`, and `scene-plan.json` (or `mgvideo plan <project>`)
3. `mgvideo check <project> --quick`
4. `mgvideo render <project> --format <ratio>`
5. (If narrated / SFX) `mgvideo transcribe` / `mgvideo sfx`
6. `mgvideo validate latest --project <project>`
```

Ask the producer to confirm the primary plan or pick Option B, then proceed to `mgvideo init` and `scene-plan.json`.
