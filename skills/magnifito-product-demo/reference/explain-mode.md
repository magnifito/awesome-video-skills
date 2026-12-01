# Explain mode

Walkthroughs, tutorials, feature demos. The piece works when the viewer could repeat one loop
themselves afterwards: open it, do the thing, see the result. Delivery numbers are in
[`../../magnifito-deliver/reference/floor.md`](../../magnifito-deliver/reference/floor.md).

## Rules

| Rule | What it means |
|---|---|
| One project through one loop | Pick a real project and follow it from the first step to the result. Each scene moves that project forward. A tour of features is the opposite. |
| Plan first | Write who it is for and the one thing they can do afterwards (`brief.json` `audience`, `objective`). Then a scene plan with one row per scene: on screen, narration, payoff. The person approves it before the full render. |
| 25 to 45 words per scene | One step per scene. More words means two scenes. |
| Say only what is on screen | Every name the voice says is visible and readable as it is said; every thing the viewer has to find gets named. |
| Timed from the transcript | Camera moves and cursor arrive from the measured word times (`mgvideo transcribe`), never by eye. The camera reaches the next control just before it is used. |
| A real cursor | It moves to the control, clicks, and the screen answers. No drawn outlines, boxes or spotlights standing in for it. |
| Real screens, framed | Real product, real size, cropped until the text that matters reads at the size it ships (the 120 to 150 % zoom in `../SKILL.md`). Never draw a fake screen. |
| Honest time | Cut waits and loading; show results at real speed. Never show a speed the product does not have. |
| A payoff | The last scene shows what the loop made, held at least 1.5 s. |

## Decisions to question

- **The loop.** Choose the task a newcomer does most often, not the most impressive feature: a
  viewer cannot repeat that on day one.
- **The project.** Real names, ideally the person's own data. An empty demo workspace teaches
  nothing. Placeholder data is synthetic and marked in `assets.json`.
- **Voice or burned-in words.** Voice for a walkthrough people choose to watch; burned-in
  captions when it plays muted in a feed. Often both.

## The rut

Feature lists read aloud. A cursor wandering over a full-size recording. Device mock-ups
floating on a gradient. Narration that describes what the viewer already sees instead of why it
matters.

## How it fails

| Symptom | Why | Fix |
|---|---|---|
| Viewers lose the thread halfway | A scene relies on a later step, or one scene holds two steps | Reorder, or split the scene in two (recut) |
| The voice names something nobody can find | The name is not on screen when said, or too small to read | Zoom to it as it is said, or change the line (clarify) |
| It plays like a feature tour | Scenes do not move one project forward | Rebuild around one loop and one project |
| The cursor arrives after the voice | Cues were timed by eye | Time camera and cursor from the transcript |
| It ends on a logo | The payoff is missing | End on the finished thing the loop made |

## Check

- Hold each step until its result lands, then move on.
- Narration: calm and quick. Faster usually reads better, as long as every word stays clear.
- Watch it as a newcomer. Where do they lose the thread?
- Review each beat in the current cut. Record the scene ID or timecode, what visibly changed, and
  one verdict.
  - **Keep** when the action and result are clear and advance the walkthrough.
  - **Clarify** when the step belongs in the loop but the action, result or reason is hard to see.
    Name the cue to fix, such as the click, the before state or the hold on the result.
  - **Cut** when a beat repeats information or the next step makes sense without it.
  Watch revised beats with their neighbors to check that the action and result still connect.
- If two polish passes leave the same scene weak, review three stills at delivery size: the
  setup, the action and the payoff. Ask a fresh reviewer to identify the focal point and
  explain the state change from those frames. Fix framing, hierarchy or legibility before
  adjusting motion again. Use [blind review](../../magnifito-deliver/reference/blind-review.md)
  to compare the revised cut.

### Example review of a CSV export walkthrough

In this fictional demo, the viewer learns to export only the overdue invoices.

| Time in rough cut | What the viewer sees | Verdict and edit |
|---|---|---|
| 00:03 | The cursor selects Overdue. The list shrinks from 28 invoices to 6, with the filter still visible. | **Keep.** The viewer can see which invoices will be exported. |
| 00:07 | The cursor clicks Export, then the cut jumps away before the download appears. | **Clarify.** Hold until the filename appears, then show the CSV with six invoice rows. |
| 00:11 | A title card repeats “Your export is ready” after the CSV has opened. | **Cut.** End on the CSV and give the viewer time to see that it matches the filtered list. |

Sources: Adapted from raea-skills (shinyobjectz/raea-skills, Apache-2.0)
`skills/raea/craft/modes/explain.md`, method credited to Impeccable (pbakaus/impeccable, Apache-2.0).
The per-beat review and still-frame critique adapt Noam Dorr's SaaS Product Demo Video (MIT)
at `c93c00ff44a65eea25ac1bb773a4565c68893ff9`.
