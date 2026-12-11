# Exercise library · کتابخانه‌ی حرکات

377 exercises – 361 for home and 16 for the gym – built from the public-domain [free-exercise-db](https://github.com/yuhonas/free-exercise-db)
(Unlicense) and extended for Tamrin.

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
| `data/library/frames.json` | hand-drawn stick-figure frames for the 6 exercises that have no photos upstream (burpees, jumping jacks, shadow boxing, kettlebell halo variants) |

`python3 scripts/build_library.py --images <path-to-free-exercise-db>/exercises` generates `src/data/library.json`,
`src/data/patterns.json` and the frames in `public/exercises/` (480 px WebP, quality 50, ≈6 MB for 754 frames). All outputs are
committed, so normal development and CI never need ImageMagick or the upstream repository.

## Animation

Each exercise has a start and an end photo. The app cross-fades them in a 2.6-second loop (`.anim` in `src/styles.css`),
which reads as a smooth movement and costs no video data.

## Variations

Inside each movement pattern, exercises get a difficulty rank (1–10; default from the level, hand-tuned for push-ups,
pull-ups, squats, lunges, core and jumps). *Easier* and *harder* list up to three moves of the same pattern with a lower/higher
rank, preferring the same muscles and equipment; stretches list *similar* moves. The player's **Swap** uses the same lists.

## Adding or fixing an exercise

1. Add the upstream entry to `source-exercises.json` (or a custom entry with your own frames in `frames.json`/`public/exercises`).
2. Add a line to one of the `data/library/fa/*.txt` files.
3. Run `python3 scripts/build_library.py` and `npm test` (checks completeness in both languages, frames on disk and variations).
