# Moves: typeset and extract

How a review note maps to a named move: [`../../magnifito-video/reference/moves.md`](../../magnifito-video/reference/moves.md).

## typeset

"I can't read it", "the font", "too small on my phone", "the title looks cheap", "too many fonts".
The type on screen: face, size, spacing and how long it stays.

- **Assess.** Read every line at the size it ships, for as long as it is on screen. Count the faces
  and weights in the render and name the job of each. Check the measure: lines too long to take in
  at a glance, one word alone on a line.
- **Decide.** Faces and weights come from `brand.json` `fonts`; a second face only when it has a job
  the first cannot do. Sizes come from the smallest screen it plays on; the minimum is the size floor
  in [`../../magnifito-deliver/reference/floor.md`](../../magnifito-deliver/reference/floor.md).
- **Change.** One face, two at most. Contrast from size and weight, not from more fonts. Break lines
  by sense, one idea per line, no orphan. Tighten tracking on large type, loosen it on small caps.
  Hold each line long enough to read twice (reading holds in
  [`../../magnifito-storyboard/reference/motion-timing.md`](../../magnifito-storyboard/reference/motion-timing.md)).
  For Bulgarian, keep a Cyrillic-capable face (`supports_cyrillic`).
- **Verify.** Stills of each line at phone size; read them aloud at speaking pace. The faces in the
  still are only the ones `brand.json` names (a fallback face means the font did not load). `mgvideo
  check <project> --quick` for size, contrast and reading time.
- **Goes wrong when** the render shows a fallback face, one word sits alone on the last line, or
  captions sit over a face or under a platform's buttons.

## extract

"Make the brand kit from this video", "match our last campaign". Read a brand profile out of
finished work the person supplies.

- **Assess.** Pull stills from the reference (`mgvideo thumbnail <file> -t <s>`) at moments with
  logo, headline, body text and background. Note the colours that repeat and what each is used for,
  the faces and weights, corner radius, and how things move (tempo, camera).
- **Decide.** Use work the person approved recently, not everything they have made. Only what
  repeats becomes a token; a one-off is an accident, not the brand. Ask the person for the real logo
  and font files with their licences: never take a logo from a frame grab or guess a font.
- **Change.** Write `brand.json`: colours by role (`primary`, `background`, `text_primary`,
  `accent`), fonts with rights evidence, `motion_preferences` (`tempo`, `camera_style`). Tell the
  person which values are guesses and get them confirmed.
- **Verify.** `mgvideo brand check <project>` passes; a styleframe of scene 1 reads as the same brand
  as the reference, side by side.
- **Goes wrong when** a colour sampled from footage (a skin tone, a lamp) became a brand colour, a
  font was matched by eye with no licence, or a guess was written down as fact.

## Recurring series

For a studio edition, choose the job and placement together. A feed poster can spend most of its time on a single print gesture. A design teardown needs a fixed reference point across the edit. A workshop screen needs an ending the facilitator can pause on. The gallery's **Pull an impression**, **A button with a job** and **Common ground** share Geist and the agency palette across those three placements.

For an alternate treatment, change one production decision and play both cuts together. The gallery's **The ink test** keeps the registration animation, scale and timing locked while removing hue from the second print. Inspect the offset edge midway through the pull and the final aligned impression before selecting the monochrome asset.

When the brief calls for another episode in an established series, pick one approved episode and
write a short series style brief in the project notes. Record the episode and timecodes that show
each decision.

| Decision | What to capture |
|---|---|
| Opening and ending | How the opening earns attention, when the topic becomes clear, and how the episode closes |
| Pacing | Typical shot length, where the edit speeds up, and which moments get a hold |
| Graphics | The roles of type, color, framing, and recurring transitions |
| Sound | The jobs of voice, music, and effects, including where the mix leaves space |

Carry confirmed fonts, colors and motion preferences into `brand.json`. Use the notes to plan
new beats, shots and sound cues for this episode's topic. Use approved assets and review the first
render alongside the reference at the intended delivery size. The subject, claims and footage
come from the new episode's brief and asset register.

### Example brief for a recurring product tip

Fictional reference episode, “Export overdue invoices.” The next episode covers saving a monthly
report view for teammates.

| Decision | What the reference does | How the next episode uses it |
|---|---|---|
| Opening and ending | At 00:00 the finished CSV is already on screen. At 00:13 the episode returns to it. | Open and close on the saved report view, with its name legible on both holds. |
| Pacing | From 00:02 to 00:12, each action gets about 3 seconds. The final result holds for 2 seconds. | Show filter, save and reopen. Hold on the reopened view for 2 seconds. |
| Graphics | At 00:05 one short label sits beside a tight crop of the active control, using the approved brand accent. | Apply the same type and accent to “Save view.” Frame the real control with enough context to find it again. |
| Sound | At 00:08 the music drops under the instruction. A click marks the action. | Duck the existing music bed under “Save this view.” Place the click on the actual save action. |

### Put an optical idea to work

**Register two images on a shared feature.** In *Eyes after dark* (`a16-agency-nightwatch`), a moth's two eyespots share the owl's pupil coordinates. Thirty vertical fins rotate in sequence and carry the viewer between the illustrations. To adapt this for an exhibition or a pack reveal, first draw both endpoints, overlay them at half opacity, and align two landmarks. Animate after the landmarks register. Check that the first and last views read independently at the intended viewing distance.

**Print in material coordinates.** In *Cut on the bias* (`a18-agency-biascut`), the stripe, selvedge and fine weave are painted onto one flat scarf. The same moving mesh carries all three. Each fringe starts on the scarf's moving hem, while the campaign title stays pinned to the screen. To adapt the shot for a textile launch, give the print and silhouette separate approval frames. Scrub three points in the fold and follow one stripe to the hem. A sliding stripe or a floating fringe breaks the material illusion.

Sources: Adapted from raea-skills (shinyobjectz/raea-skills, Apache-2.0)
`skills/raea/craft/verbs/typeset.md` and `skills/raea/craft/verbs/extract.md`, method credited to
Impeccable (pbakaus/impeccable, Apache-2.0).
The series brief draws on HyperFrames style sampling (Apache-2.0) at
`02c5a3376e89c93a0bb856cb1f649c6fdaba0ee4`.
