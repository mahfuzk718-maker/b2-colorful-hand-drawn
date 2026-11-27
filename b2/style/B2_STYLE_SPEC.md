# B2 Colorful Hand-Drawn: Style Spec v0.1 (Phase 1, awaiting approval)

Machine-readable values live in [`b2-tokens.json`](b2-tokens.json). If this document and the tokens ever disagree, the tokens win.
B2 only. Never mix in B1 Minimal Line Art or B3 Retro TV.

**Identity in one line:** *a warm sketchbook page brought to life*. Ivory and beige paper, confident wobbly ink lines, crayon-like colour that slightly misses the outline, and a friendly stick figure living in colourful everyday places.

---

## 1. Colour palette

| Role | Name | Hex | Use |
|---|---|---|---|
| Paper | paper | `#F3E9D6` | Canvas everywhere. Never pure white. |
| Paper | ivory | `#FBF6EA` | Caption boxes, Pip's head, clock faces, clouds |
| Paper | shade / fiber | `#E6D8BD` / `#C9B48F` | Vignette, paper fibers |
| Ink | line | `#2B2622` | All outlines and caption text. Never pure black. |
| Ink | soft / faint | `#5A4F45` / `#8C7F70` | Secondary detail, steam, fold lines, labels |
| Accent | tomato | `#E4572E` | Warm hero colour: mugs, pots, highlights, underlines |
| Accent | mustard | `#F2B134` | Sun, lamp, ideas and lightbulbs, sparkles, tape |
| Accent | teal | `#2A9D8F` | Pip's scarf (signature), calm, positive |
| Accent | sky | `#7BBBDC` | Windows, sky, screens, water |
| Accent | leaf | `#7FB069` | Plants, nature, growth, "yes" |
| Accent | plum | `#8E6C8A` | Books, phones, a contrast note |
| Accent | blush | `#F2A6A0` | Cheeks, curtains, rugs, softness |
| Accent | wood | `#C18F62` | Furniture, sills, floors |
| Wash | wall / floor / skyLight / leafLight | `#F6DFB4` / `#E9C9A0` / `#CDE6F2` / `#CFE3BE` | Large watercolour-like areas with irregular edges |

**Rules**
- At most 4 accents per scene. One hero accent covers the largest filled area; up to 3 others support it.
- No gradients except watercolour washes. No neon. No pure `#000` or `#FFF`.
- Meaning stays consistent across a video: leaf = good or growth, tomato = warning or energy, mustard = idea, teal = Pip and calm.

## 2. Line weight and outline style
Sizes are pixels at a 1080 px short edge (scale proportionally).

| Element | Width | Jitter |
|---|---|---|
| Character (Pip) | 6.0 | 1.4 |
| Major props | 4.5 | 1.8 |
| Background, floor line | 3.5 | 2.4 |
| Annotations, arrows | 3.0 | low |
| Small details (book lines, clock ticks) | 2.75 | low |

- Round caps and joins. Lines are densified and wobbled perpendicular to the path, then smoothed. They should never look ruler-straight.
- **Double stroke:** a second, thinner pass (55% width, 55% opacity) drawn slightly off the main line. This gives the "drawn twice by hand" feel.
- **Circles overshoot** their start point by ~0.35 rad, so they never close perfectly.
- **Fill misregistration:** colour fills sit ~3–4 px off the outline and have a crayon grain with slightly ragged edges.

## 3. Paper texture
- Base `#F3E9D6`, plus low-frequency **mottle** (uneven tone) and high-frequency **grain** multiplied over everything, including the ink, as if it were printed on paper.
- Sparse **paper fibers**: tiny beige hairline curls, about 90 per megapixel.
- A soft warm **vignette** at the edges.
- Walls and floors are **washes** that stop short of the frame with torn, irregular edges. The bare paper border is part of the identity.
- The paper is static. Only the drawing on it moves.

## 4. Caption box
- Ivory `#FBF6EA` rounded box (radius 22), with a hand-drawn 3 px ink outline.
- A soft offset shadow (ink at 14% opacity, +7/+8 px) and an optional strip of mustard masking tape on the top-left corner.
- Text is ink `#2B2622`, sentence case, centred, with no full stop on short phrases.
- Max 2 lines and max 9 words per caption. On screen for 1.2–4.5 s, with a 140 ms fade. No karaoke highlighting, bouncing or emoji.
- Two lines are **balanced** (similar length), not greedy.

## 5. Caption fonts
| Use | Font | Why |
|---|---|---|
| Captions / subtitles | **Patrick Hand** (OFL) | Handwritten but very legible at small sizes; clear letterforms |
| Handwritten annotations, labels, titles | **Caveat** 500–700 (OFL) | Expressive marker-pen feel for "notes on the page" |

Both are bundled in `b2/assets/fonts/` with their licences. Never use Caveat for subtitles because it is too condensed to read quickly.

## 6. Layout rules
**16:9 (1920×1080)**
- Title-safe 5%, action-safe 3.5%. The floor line sits at about 80% of the height.
- Pip is 32–55% of frame height in wide or medium shots. The hero sits on a vertical third, not dead centre (except in close-ups).
- Caption: bottom-centre, 70 px from the bottom, max width 66%, about 42 characters per line, 54 px font.
- Keep the bottom 20% free of key action; only floor, wash or rug may sit there.

**9:16 (1080×1920)**
- Safe area: top 10%, bottom 20%, right 12% (platform buttons), left 5%.
- Vertical stack: setting (top third), then action (middle), then caption (lower middle). The floor line sits at about 62% of the height.
- Pip is 24–38% of frame height.
- Caption: centred at 71% of the height, max width 84%, about 26 characters per line, 60 px font.
- The bottom 20% holds only paper or wash, because platform UI covers it.

**Both formats:** compose each scene twice. Don't crop 16:9 into 9:16; re-stage the same elements, as the test stills show.

## 7. Character: "Pip"
| Part | Size (H = head diameter) |
|---|---|
| Head | 1.0 H circle, ivory fill, 6 px ink |
| Neck | 0.12 H |
| Torso | 1.45 H, one stroke with a slight organic bend |
| Upper arm / forearm | 0.78 H / 0.72 H |
| Thigh / shin | 0.86 H / 0.86 H |
| Total height | **about 4.4 H** |
| Hands | small open ivory circles, 0.16 H |
| Feet | ink-filled ovals pointing the way Pip faces |

**Signature (never changes):** a teal scarf (band plus hanging tail), a 3-curl hair tuft toward the back of the head, and blush cheeks.

**Construction:** single-stroke limbs, each with 2 segments, and every joint slightly bent (5–25°). Poses are defined by joint angles, so the rig can be animated later. The face is shifted about 0.2 R toward the direction Pip is looking, which suggests a ¾ view.

**Supporting cast (later phases):** same construction, but each gets one different signature accessory and colour (for example a mustard cap, a plum bag or tomato glasses). Never change Pip's scarf colour.

## 8. Facial expression style
- Eyes are solid ink dots (0.09 R radius) and can drift to show where Pip is looking. They become ^ ^ arcs when laughing and get bigger when surprised.
- Eyebrows do most of the acting: short curved strokes with a lift and a tilt.
- The mouth is a single stroke. The only filled mouth is "laughing", with tomato inside.
- There is no nose, and no outlined ears or teeth.
- Core set (see the style board): happy, curious, surprised, thinking, sad, determined, laughing.

## 9. Environment style
- Everyday, warm, lived-in places: home, kitchen, street, café, office, park, classroom, bus.
- Each setting is built from: wash wall + floor line + one large anchor (a window, door or shelf) + 2–4 props + one handwritten annotation at most.
- Leave generous empty paper around the anchor. B2 breathes; it is never cluttered.
- Background lines are thinner (3.5 px) than the character (6 px) so Pip always reads first.
- Prefer illustrated metaphors over literal diagrams: a lightbulb for an idea, a plant growing for progress, a clock for time pressure.
- Doodles are allowed in small numbers: sparkles, arrows, underlines, steam curls.

**Starter prop set** (drawn on the style board): mug, book stack, potted plant, desk lamp, phone, wall clock, lightbulb, window, side table, rug, picture frame.
**Next props to add:** laptop, coin and wallet, calendar, door, bicycle, tree, bench, speech bubble, heart, checklist, road sign.

## 10. Motion style guidance (design intent only, not built in Phase 1)
- 30 fps output, with line **"boil"** at 8 fps: outlines re-jitter between 3 cached variations, so still frames feel alive.
- Elements draw on in 400–900 ms (ease-out), and pops use a gentle overshoot.
- Camera: slow pushes and pans only (≤ 6% zoom per second, ≤ 4% pan per second), eased with sine curves.
- Idle: breathing (torso scale 1.0–1.015 over 3.2 s) and blinks every 2.5–5 s.
- Transitions: paper slide, ink wipe, 400 ms dissolve, match cut on a shape.
- **Forbidden:** whip pans, 3D rotation, glitch, chromatic aberration, lens flares, hard shake.
- Movement must be physically plausible: weight shifts before steps, and arms follow through.
