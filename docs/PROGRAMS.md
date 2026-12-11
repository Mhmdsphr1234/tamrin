# Ready-made programs · برنامه‌های آماده

Ready-made programs ship **inside the app**: each one is a JSON file in [`src/programs/`](../src/programs/). Adding a
program is adding a file + a changelog line + a release. Nothing is downloaded at runtime, so programs work offline and
never break when a website is blocked.

برنامه‌های آماده داخل خود برنامه هستند: هر برنامه یک فایل JSON در پوشه‌ی `src/programs/` است. برای افزودن برنامه‌ی جدید
یک فایل اضافه می‌شود، یک خط در CHANGELOG نوشته می‌شود و نسخه‌ی جدید منتشر می‌شود. هر مقداری که منبع نگفته «پیشنهادی» علامت می‌خورد.

## Adding a program (checklist)

1. **Collect** the source (Instagram post/reel, video file, website, book…): the moves in order, and whatever the source
   *states* about sets, reps, time and rest. Note anything that is unclear.
2. **Map every move** to a library exercise id (search the app or `src/data/library.json`). If a move is not in the library,
   add it under `customExercises` with 1–2 frames (start and end position) in `src/programs/assets/<program-id>/`
   and its “good for / common mistakes / tips” texts (`about`).
3. **Write the file** `src/programs/<program-id>.json` (format below). Every value the source did **not** state goes into
   that item's `suggested` list – the app shows it with a “suggested” badge.
4. **Validate:** `npm test` (tests/programs.test.ts checks the schema, every exercise id, every frame file and that the
   file name equals the id). `npm run dev` → *Programs* to look at it.
5. **Changelog:** add a section for the new version in `CHANGELOG.md` (Persian + English), e.g.
   “New in Ready-made programs: *20-minute full body* (from @account)”.
6. **Release:** bump `version` in `package.json` (minor for new programs, e.g. 1.1.0), commit, tag `v1.1.0`, push the tag.
   CI builds and signs the APK and publishes the release; deploy the web version (docs/DEPLOY.md). Users get it with the
   in-app update check.

## File format (format 1)

A complete, validated example: [`docs/examples/program-example.json`](examples/program-example.json).

```jsonc
{
  "format": 1,                       // always 1 for now
  "id": "full-body-20",              // lowercase a-z 0-9 and "-", 3–61 chars; the file is <id>.json; never change it later
  "version": 1,                      // bump when you edit a published program
  "addedIn": "1.1.0",                // app version that first ships it (newest programs are listed first)
  "name":        { "fa": "…", "en": "…" },
  "style":       { "fa": "…", "en": "…" },  // e.g. HIIT, calisthenics, mobility, Pilates-style core
  "description": { "fa": "…", "en": "…" },
  "level": "beginner",               // beginner | intermediate | expert
  "equipment": [],                   // any of: dumbbell, kettlebell, band, pullupBar, bench (bodyweight/mat need nothing)
  "daysPerWeek": 3,                  // optional
  "durationMin": 20,                 // optional, shown as a badge
  "warmup": true,                    // automatic warm-up / cool-down in the player (users can change it after copying)
  "cooldown": true,
  "source": {
    "type": "instagram",             // instagram | youtube | tiktok | website | book | video-file | image | other
    "title": "…",                    // optional
    "author": "@account",            // optional
    "url": "https://…",              // optional, opened from the program page
    "retrievedAt": "2026-12-11",     // when Hark collected it
    "notes": { "fa": "…", "en": "…" } // optional: what was unclear, what was assumed
  },
  "workouts": [                      // one or more days (A/B/C…)
    {
      "id": "a",                     // unique inside the program
      "name": { "fa": "روز A", "en": "Day A" },
      "days": [0, 2, 4],             // suggested weekdays: 0 = Saturday … 6 = Friday (may be empty)
      "items": [
        {
          "exercise": "Pushups",     // a library id, or "custom:<id>" from customExercises
          "sets": 3,
          "reps": 10,                // give exactly one of reps or seconds
          "rest": 60,                // seconds between sets
          "restAfter": 90,           // optional: rest before the next exercise
          "note": { "fa": "…", "en": "…" },   // optional
          "suggested": ["sets", "rest"]       // values NOT stated by the source: any of sets, reps, seconds, rest
        }
      ]
    }
  ],
  "customExercises": [               // moves that are not in the library (optional)
    {
      "id": "hollow-hold",           // used as "custom:hollow-hold" in items
      "name":  { "fa": "…", "en": "…" },
      "steps": { "fa": ["…"], "en": ["…"] },
      "frames": ["hollow-hold-0.webp", "hollow-hold-1.webp"],  // files in src/programs/assets/<program-id>/, 0–2
      "primary": ["abdominals"],     // muscles: chest, shoulders, biceps, triceps, forearms, abdominals, lats, middle back,
      "secondary": [],               //   lower back, traps, neck, glutes, quadriceps, hamstrings, adductors, abductors, calves
      "equipment": [],
      "level": "beginner",
      "timed": true,                 // done for time by default
      "perSide": false,              // left and right
      "about": {                     // optional, shown as “What it is good for”, “Common mistakes”, “Tips”
        "fa": { "good": "…", "mistakes": ["…"], "tips": ["…"] },
        "en": { "good": "…", "mistakes": ["…"], "tips": ["…"] }
      },
      "easier": ["Crunches"],        // optional variations (library ids or "custom:<id>"), offered by “Swap” in the player
      "harder": ["custom:other-move"]
    }
  ]
}
```

Rules enforced by the schema (`src/lib/harkPrograms.ts`): unknown keys are rejected, texts need at least one language
(both are expected), a program needs at least one workout with at least one item, each item has reps **or** seconds,
and `suggested` may only name values that exist.

### Frames for custom moves

Two frames – start and end position – are cross-faded in a loop, like the library. Use WebP or SVG, 4:3 (~480×360),
light background, the whole body visible; the app shows frames cropped to 3:2, so keep the figure away from the top and
bottom edges. Photos: `cwebp -q 60 -resize 480 0 in.jpg -o hollow-hold-0.webp`. Only use images you may redistribute
(own photos/drawings, public domain or permissive licenses) – the repository is public, so do **not** use stills from the
source video.

Drawn frames: `scripts/draw_program_frames.py` draws stick figures in the same style as the library's drawn frames
(posed with fixed limb lengths, near limbs dark, far limbs light, a small top-view inset for hand positions) and writes
SVGs into `src/programs/assets/<program-id>/`. Add new poses there and run `python3 scripts/draw_program_frames.py`.

## How the app uses it

- The Programs screen has two tabs: **My programs** (the user's own, `#/programs`) and **Ready-made programs**
  (`#/programs/ready`), which lists every file (newest `addedIn` first) with style, level, duration and author.
- A ready-made program is **never** added to the user's programs automatically. The program page shows the description,
  the workouts, the source block (type, title, author, link, date, notes) and the legend for suggested values.
- **Start** runs it once without copying; **Add to my programs** copies it (toast, then the My programs tab), where it can
  be edited freely. If a copy exists already the page says so and offers *Add another copy*. Later versions of the file
  never overwrite a user's copy.

## Programs in the app

| id | Name | Added in | Source |
|---|---|---|---|
| `full-body-home-bodyweight` | تمام بدن در خانه با وزن بدن · Full-body home bodyweight | 1.1.0 | Instagram reel by @mahmoud.akbari6464 |
