# Move: remix

How a review note maps to a named move: [`../../magnifito-video/reference/moves.md`](../../magnifito-video/reference/moves.md).

## remix

"The music's too loud", "can't hear her", "needs a sound there", "the mix", "it sounds cheap". The
sound: voice, music, effects and the master. A "quieter" note about sound lands here too.

- **Assess.** Measure each source's integrated loudness ([`mix-levels.md`](mix-levels.md)). Find
  what fills space instead of marking moments: a bed at one level under everything, a whoosh on
  every entrance. With music, compare cuts and hits with the beat grid
  ([`beat-and-sound-sync.md`](beat-and-sound-sync.md)).
- **Decide.** What leads: the voice or the music. Everything else sits under it. Which few
  moments get a sound.
- **Change.** Voice first; duck music and effects under it with the numbers in
  [`mix-levels.md`](mix-levels.md). Remove layers before lowering levels. Keep a hit on the cut that
  matters and silence before the drop; drop sounds that only fill. Master to the floor's loudness and
  true peak ([`../../magnifito-deliver/reference/floor.md`](../../magnifito-deliver/reference/floor.md)).
- **Verify.** `mgvideo inspect <final>` and `mgvideo validate` for loudness, true peak and dead
  stops; the momentary-loudness check in `beat-and-sound-sync.md` section 5 for jumps. A person
  listens once on phone speakers and once on headphones. Never say it sounds good.
- **Goes wrong when** the voice is clear on headphones and buried on a phone speaker, the bed pumps
  as it ducks (slower release or lower bed), or a true peak goes over because the meter was read by
  eye.

Sources: Adapted from raea-skills (shinyobjectz/raea-skills, Apache-2.0)
`skills/raea/craft/verbs/remix.md`, method credited to Impeccable (pbakaus/impeccable, Apache-2.0).

## Explore a sound-led brief

Before polishing the mix, try a short passage three ways. Change what sound does for the audience. A beat can articulate a word, locate something beyond the edge of a shot, or carry a message. The edits require different kinds of evidence.

| Direction | Worked gallery example | How to build and check it |
|---|---|---|
| Percussion as lettering | **Pulp Kit**, `a19-agency-pulp-kit`. A drum break drives three cut-paper letterforms. The K buckles on the kick, the I twists on the snare, and the T lifts on a hat. | Put the instruments on separate lanes of one cue sheet. Drive each visual from the age of its latest strike. Check exported hat attacks in the high frequencies when a bass-drum tail overlaps them. Soloing the source will hide errors introduced during the video export. |
| Sound as location | **Soundings / Echo Atlas**, `a20-agency-echo-atlas`. A west-coast beacon sounds on the left. Its quieter return answers on the right, 570 milliseconds later. | Keep one delay value for the sound and its visible return. Compare left/right RMS inside the direct call and again inside the echo. The stronger channel should reverse. Play a mono fold-down and check that the pause and softer return still communicate distance. The gallery landscape is an imagined listening installation. |
| Duration as language | **Moth Radio**, `a21-agency-moth-radio`. A station ident transmits MOTH. The printed score gives a muted viewer the same four groups. | Choose a time unit and let the symbol sequence schedule the tone and picture together. Here a dot lasts 125 ms and a dash lasts 375 ms. Marks within a letter have a one-unit gap, and letters have a three-unit gap. Measure the encoded audio's starts **and ends**. A correct onset can still produce the wrong symbol if a tail fills the gap. |

For approval, play the complete delivery at normal speed and retain the isolated WAV when the client needs the sound for another placement. A grid or stereo meter verifies timing and placement. Listen on the intended speaker to judge whether the rhythm, distance or message reads.
