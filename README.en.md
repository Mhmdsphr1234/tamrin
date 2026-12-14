<div align="center">

<img src="public/favicon.svg" width="96" height="96" alt="Tamrin logo">

# Tamrin

**Your home gym in your pocket – offline, bilingual, free**

377 animated exercises, 6 ready-made programs, your own programs and voice cues.<br>
No account, no ads, no internet needed.

<a href="https://github.com/Mhmdsphr1234/tamrin/releases/latest/download/Tamrin.apk"><img src="https://img.shields.io/badge/Download%20for%20Android-Tamrin.apk-10b981?style=for-the-badge&logo=android&logoColor=white" alt="Download for Android"></a>
<a href="https://tamrin.lmnop.dpdns.org"><img src="https://img.shields.io/badge/Web%20version-tamrin.lmnop.dpdns.org-0b1114?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Web version"></a>

[![Latest release](https://img.shields.io/github/v/release/Mhmdsphr1234/tamrin?color=10b981)](https://github.com/Mhmdsphr1234/tamrin/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/Mhmdsphr1234/tamrin/total?color=0ea5a3)](https://github.com/Mhmdsphr1234/tamrin/releases)
[![CI](https://github.com/Mhmdsphr1234/tamrin/actions/workflows/ci.yml/badge.svg)](https://github.com/Mhmdsphr1234/tamrin/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/github/license/Mhmdsphr1234/tamrin?color=blue)](LICENSE)

[Download](#-download) · [Features](#-features) · [فارسی](README.md)

</div>

## ✨ Features

- 🏋️ **377 exercises** for home and gym, each with an animation, steps, common mistakes and easier/harder variations
- 📝 **Your own programs**: sets, reps or time, rest and training days – even custom moves with your own photos
- ✨ **6 ready-made programs** with their sources, from full-body bodyweight to 5-day home + gym splits
- ▶️ **Workout player** with timers, beeps, vibration and **voice cues** (Persian voice built in, offline)
- 🔥 **Automatic warm-up and cool-down**, matched to the muscles you train
- 📈 **Progress**: calendar, streaks, weekly and per-exercise charts
- 🗺️ Muscle map, search and filters, reminders, backup, light and dark themes, Persian (RTL) and English

<div align="center">
<table>
  <tr>
    <td><img src="docs/screenshots/en-light-home.webp" width="190" alt="Home: today's workout and streak"></td>
    <td><img src="docs/screenshots/en-light-exercise.webp" width="190" alt="Exercise page with animation and steps"></td>
    <td><img src="docs/screenshots/en-light-player.webp" width="190" alt="Workout player with rep counter"></td>
    <td><img src="docs/screenshots/en-light-progress.webp" width="190" alt="Training calendar"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/en-light-library.webp" width="190" alt="Exercise library with search and filters"></td>
    <td><img src="docs/screenshots/en-light-ready.webp" width="190" alt="My programs and Ready-made programs"></td>
    <td><img src="docs/screenshots/en-light-rest.webp" width="190" alt="Rest countdown"></td>
    <td><img src="docs/screenshots/en-light-charts.webp" width="190" alt="Progress charts"></td>
  </tr>
</table>
</div>

## ⬇️ Download

| | |
|---|---|
| 🤖 **Android 7+** | [**Tamrin.apk**](https://github.com/Mhmdsphr1234/tamrin/releases/latest/download/Tamrin.apk) – direct install, fully offline |
| 🌐 **Web** | [**tamrin.lmnop.dpdns.org**](https://tamrin.lmnop.dpdns.org) – no install, can be added to the home screen |

**Install:** download, open, and allow “install from this source” if asked. Updates install over the previous version and
keep your data (or use Settings → About → Check for updates).

<details>
<summary>Verify the APK</summary>

Signing certificate SHA-256:
`FE:1D:23:3E:3B:CA:BA:B0:D2:C9:74:65:EC:1A:CC:41:B7:09:90:4D:BE:76:09:F1:72:87:78:8E:33:7E:50:DE`
– every release also ships `SHA256SUMS.txt`.
</details>

## 📋 Ready-made programs

Kept apart from *My programs*; *Add to my programs* gives you an editable copy. Values the source did not state are marked
*suggested*. Adding a program: [docs/PROGRAMS.md](docs/PROGRAMS.md).

| Program | Type | Source |
|---|---|---|
| Full-body home bodyweight | home · beginner + advanced | [@mahmoud.akbari6464](https://www.instagram.com/reel/DgxfM7Ah7JB/) |
| Home or gym: abs, chest, back and legs | home + gym | @repziofit |
| Train every muscle with your bodyweight | home · 36 moves | @Glowupboys.ir |
| Build your body at home – 5 days | home · 5 days | probody.ir |
| 5-day home workout challenge | home · 5 days | @fit_iran |
| Dumbbell body build – 5-day fat loss | home · dumbbells | “Mr. Bodybuilder” |

## 🔒 Privacy

No account, server, trackers or ads; your data stays on your device. The only network request is the optional update check
against the public GitHub API, made when you tap it. See [SECURITY.md](SECURITY.md).

## 🛠️ Development

React · TypeScript · Vite · Tailwind · Dexie · Capacitor 8 · Workbox

```bash
npm install && npm run dev   # http://localhost:5173
npm test                     # tests
npm run android:apk          # APK (needs the Android SDK)
```

[Releasing](docs/RELEASING.md) · [Exercise library](docs/LIBRARY.md) · [Voice guide](docs/VOICE.md) · [Web deploy](docs/DEPLOY.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

## 🙏 Credits

- **Animations of 235 exercises:** [Open Exercises Dataset](https://github.com/laurentwu/open-exercises-dataset) by Laurent Wu, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); resized, widened to a 3:2 frame and re-encoded as WebP ([details](NOTICE.md))
- **Other exercise images and English texts:** [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain); Persian translations and tips: Hark
- **Persian voice:** generated with [Piper](https://github.com/OHF-Voice/piper1-gpl) (build tool only) and its “amir” voice ([fa_IR-amir-medium](https://huggingface.co/rhasspy/piper-voices/tree/main/fa/fa_IR/amir/medium)), trained on the [Datacula](https://datacula.com/tts-databases) dataset, [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
- **Fonts and icons:** [Vazirmatn](https://github.com/rastikerdar/vazirmatn), [Inter](https://rsms.me/inter/) (OFL) and [Lucide](https://lucide.dev) (ISC)

## 📄 License

[MIT](LICENSE); the Open Exercises Dataset animations keep their own license (CC BY 4.0) – see [NOTICE.md](NOTICE.md).

⚠️ Tamrin is not medical advice. If you have an illness, injury or pain, talk to a doctor before you start.
