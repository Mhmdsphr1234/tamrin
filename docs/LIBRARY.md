# Exercise library · کتابخانه‌ی حرکات

377 exercises – 361 for home and 16 for the gym – built from the public-domain [free-exercise-db](https://github.com/yuhonas/free-exercise-db)
(Unlicense) and extended for Tamrin. Since 1.3.0, 235 of them are animated with the
[Open Exercises Dataset](https://github.com/laurentwu/open-exercises-dataset) (CC BY 4.0, see [Animation](#animation)).

## What was selected

Every exercise that can be done at home with bodyweight or common home equipment: **dumbbells, kettlebell, resistance band,
pull-up bar, bench/chair, mat** (plus a towel, belt or broomstick for some stretches). Machines, cables, barbells, plates,
sleds, rings and partner stretches were left out of the home set. Categories: strength, stretching/mobility, plyometrics/cardio.

Since 1.2.0 the library also has **16 gym moves** used by the ready-made programs (barbell bench press, squat, row, curl and
Romanian deadlift; cable crunch, crossover, pushdown, lat pulldown, seated row and wood chop; leg press, leg extension, lying
leg curl, ab-crunch machine; ab wheel). They carry the equipment tag **`gym`** (“Gym (machine, cable, barbell)”), so the
equipment filter shows or hides them and “Only what I can do” leaves them out unless the profile says the user has a gym.
A home move never offers a gym move as an easier/harder/similar variation. Four home moves were added at the same time:
incline dumbbell press, bent-over reverse fly, farmer’s walk and parallel-bar dips (bars or two sturdy chairs).

## Sources in this repository

| File | What it is |
|---|---|
| `data/library/source-exercises.json` | the selected entries of free-exercise-db (English names and instructions, muscles, level, category) |
| `data/library/fa/*.txt` | per exercise: Persian name, movement pattern and step-by-step Persian instructions (`id|name|pattern|step~step~…`) |
| `data/library/patterns.json` | per movement pattern (push-up, squat, hinge, plank, stretch…): what it is good for, 3 common mistakes, 3 tips – Persian and English |
| `data/library/overrides.json` | equipment (pull-up bar, bench/chair, towel/belt), timed and per-side flags, difficulty ranks for easier/harder variations, missing English steps |
| `data/library/frames.json` | hand-drawn stick-figure frames for the 6 exercises that have no photos upstream (burpees, jumping jacks, shadow boxing, kettlebell halo variants; 4 of them are animated since 1.3.0) |
| `data/library/oed-map.json` | library id → Open Exercises Dataset id for the 235 animated moves, each with a confidence note (`high`/`medium`), plus the reason each of the other 142 moves was left unmatched |

`python3 scripts/build_library.py --images <path-to-free-exercise-db>/exercises` generates `src/data/library.json`,
`src/data/patterns.json` and the frames in `public/exercises/` (480 px WebP, quality 50) of the moves without an animation.
`python3 scripts/build_oed_media.py [--media <path-to-open-exercises-dataset>/media]` makes the animations in
`public/exercises/oed/` (it downloads the dataset's WebP files when `--media` is not given). All outputs are committed, so normal
development and CI never need ImageMagick, Pillow or the upstream repositories.

## Animation

**235 moves play a real animation** from the [Open Exercises Dataset](https://github.com/laurentwu/open-exercises-dataset)
(1157 exercises, dataset version 0.2.0). Credit, as the license asks:

> Open Exercises Dataset (https://github.com/laurentwu/open-exercises-dataset) by Laurent Wu, licensed under CC BY 4.0
> (https://creativecommons.org/licenses/by/4.0/)

**Changes made:** each animation was resized to 384×288, widened to the app's 3:2 frame (432×288) by repeating its outermost
pixel columns, and re-encoded as WebP (quality 60, original timing, ≈55 KB); two still frames were extracted from each – the
first frame and the frame that differs most from it (≈10 KB each). The credit is shown in *Settings → About* and on each
animated exercise's page; see also [NOTICE.md](../NOTICE.md).

**Matching:** only confident matches – the same movement with the same equipment and variation – checked against the
dataset's names, aliases, equipment, muscles and steps, and for borderline cases by looking at frames of the animation.
Examples left out on purpose: *3/4 Sit-Up* (the dataset only has the full sit-up), *One-Arm Dumbbell Row* (knee and hand on a
bench; the dataset's row is standing), *Alternate Hammer Curl* (the dataset's standing hammer curl is two-armed),
*Standing Biceps Stretch* (the dataset's version uses a wall), *Cat Stretch* (the dataset's cat-cow also arches). Reasons for every
unmatched move are in `oed-map.json`. Hand-drawn moves of the ready-made programs (`src/programs/assets/`) are unchanged.

**In the app:** an animated move shows the looping animation (thumbnails use its first still). While the player is paused it
shows the first still; with *reduce motion* turned on in the system it slowly cross-fades the two stills instead; if the
animation cannot be loaded it falls back to the same cross-fade.

**The other 142 moves** keep their start and end photos, cross-faded in a 2.6-second loop (`.anim` in `src/styles.css`),
which reads as a smooth movement and costs no video data.

## Variations

Inside each movement pattern, exercises get a difficulty rank (1–10; default from the level, hand-tuned for push-ups,
pull-ups, squats, lunges, core and jumps). *Easier* and *harder* list up to three moves of the same pattern with a lower/higher
rank, preferring the same muscles and equipment; stretches list *similar* moves. The player's **Swap** uses the same lists.

## Adding or fixing an exercise

1. Add the upstream entry to `source-exercises.json` (or a custom entry with your own frames in `frames.json`/`public/exercises`).
2. Add a line to one of the `data/library/fa/*.txt` files.
3. If the Open Exercises Dataset has the same move, add it to `matched` in `oed-map.json` and run `python3 scripts/build_oed_media.py`.
4. Run `python3 scripts/build_library.py` and `npm test` (checks completeness in both languages, frames and animations on disk and variations).
