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

## free-exercise-db – exercise data and photos (public domain)

[free-exercise-db](https://github.com/yuhonas/free-exercise-db) by yuhonas, released into the public domain
([Unlicense](https://unlicense.org)): the English names and instructions of all exercises and the start/end photos of the
exercises without an animation (`public/exercises/*-0.webp`, `*-1.webp`, resized to 480 px and re-encoded as WebP).

## Fonts and icons

- [Vazirmatn](https://github.com/rastikerdar/vazirmatn) and [Inter](https://rsms.me/inter/) – SIL Open Font License 1.1.
- [Lucide](https://lucide.dev) icons – ISC License.
