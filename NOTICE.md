# Third-party material · منابع دیگران

Tamrin's code is under the [MIT License](LICENSE). It bundles the following material from others, under their own terms.

کد «تمرین» با مجوز MIT است. این مواد از دیگران، با مجوز خودشان، داخل برنامه آمده‌اند.

## Open Exercises Dataset – exercise animations (CC BY 4.0)

> Open Exercises Dataset (https://github.com/laurentwu/open-exercises-dataset) by Laurent Wu, licensed under CC BY 4.0
> (https://creativecommons.org/licenses/by/4.0/)

- **Used for:** the animations of 235 of the 377 library exercises (since Tamrin 1.3.0), dataset version 0.2.0.
- **Files:** `public/exercises/oed/` (bundled in the Android app and served by the web version).
- **Changes made:** each animation was resized to 384×288, widened to a 3:2 frame (432×288) by repeating its outermost pixel
  columns, and re-encoded as WebP (quality 60) with the original timing; two still frames were extracted from each animation
  (the first frame and the frame that differs most from it) and saved as WebP. Nothing else was changed.
- **Mapping:** `data/library/oed-map.json` lists which library exercise uses which dataset animation, with a confidence note.
  Only the animations were used; Tamrin's texts do not come from this dataset.
- **Build:** `scripts/build_oed_media.py`.

- **کاربرد:** انیمیشن ۲۳۵ حرکت از ۳۷۷ حرکت کتابخانه (از نسخه‌ی ۱.۳.۰).
- **تغییرات:** کوچک‌شدن به ۳۸۴×۲۸۸، گسترش به قاب ۳:۲ با تکرار ستون‌های لبه، فشرده‌سازی دوباره به WebP، و برداشتن دو تصویر ثابت (شروع و پایان) از هر انیمیشن.

## Persian voice guide – Piper voice fa_IR-amir-medium (CC0)

> Persian voice clips generated with Piper (https://github.com/OHF-Voice/piper1-gpl) and the voice fa_IR-amir-medium
> (https://huggingface.co/rhasspy/piper-voices/tree/main/fa/fa_IR/amir/medium), trained on the Datacula Persian TTS dataset
> (https://datacula.com/tts-databases, CC0 1.0), fine-tuned from the Piper voice nl_BE-rdh-medium (CC0 recordings).

- **Used for:** the spoken Persian cues of the workout player (since Tamrin 1.4.0): move names, “get ready”, rest, next move,
  set x of y, reps and seconds, halfway, warm-up / cool-down, workout complete.
- **Files:** `public/voice/fa/` (821 Opus clips + `manifest.json`), bundled in the Android app and served by the web version.
- **How they were made:** generated offline by `scripts/build_voice_fa.py` (piper-tts 1.9.1, voice files pinned to
  rhasspy/piper-voices revision 8906ee3), then trimmed, loudness-normalized and encoded as Opus (mono, 24 kbit/s). Only the
  generated audio ships; neither Piper nor the voice model is part of the app. Piper itself is GPL-3.0 software
  (its predecessor rhasspy/piper is MIT); it is used only as a tool, and its license does not cover the audio it produces.
- **Licence of the voice:** the voice’s model card lists its dataset as CC0 and its base voice (rdh) is trained on CC0
  recordings, so nothing is required of us; we credit it anyway. Note from Piper’s own licensing notes: the dataset is labelled
  CC0 by Datacula, but it does not document that the speaker agreed to its release. Tamrin is free and non-commercial.
  The other Persian Piper voices were not used: `ganji`/`ganji_adabi` and `reza_ibrahim` descend from the lessac voice
  (research/non-commercial dataset terms), `gyro` and `magnoliasis` have no stated licence.

- **کاربرد:** جمله‌های صوتی فارسی هنگام پخش تمرین (از نسخه‌ی ۱.۴.۰).
- **ساخت:** به‌صورت آفلاین با Piper و صدای «امیر» (داده‌های Datacula با مجوز CC0)؛ فقط فایل‌های صوتی ساخته‌شده داخل برنامه‌اند.

## free-exercise-db – exercise data and photos (public domain)

[free-exercise-db](https://github.com/yuhonas/free-exercise-db) by yuhonas, released into the public domain
([Unlicense](https://unlicense.org)): the English names and instructions of all exercises and the start/end photos of the
exercises without an animation (`public/exercises/*-0.webp`, `*-1.webp`, resized to 480 px and re-encoded as WebP).

## Fonts and icons

- [Vazirmatn](https://github.com/rastikerdar/vazirmatn) and [Inter](https://rsms.me/inter/) – SIL Open Font License 1.1.
- [Lucide](https://lucide.dev) icons – ISC License.
