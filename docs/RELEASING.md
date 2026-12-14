# Releasing · انتشار نسخه

## قاعده‌ی یادداشت انتشار

متن هر انتشار در گیت‌هاب **فقط فارسی** است: چند خط کوتاه، هر ویژگی یا تغییر در **یک خط** (نیم تا یک‌ونیم سطر).
بدون انگلیسی، بدون تیتر، بدون توضیح طولانی. لینک دانلود را گردش‌کار خودش به انتهای متن اضافه می‌کند.

```md
- راهنمای صوتی فارسی با صدای خود برنامه؛ کاملاً آفلاین
- اعلام نام حرکت، ست، تکرار و استراحت؛ همراه با گرم و سرد کردن
- روشن کردن از «تنظیمات ← راهنمای صوتی»
```

## The rule (English, for contributors)

GitHub Release notes are **Persian only** – a few `- ` one-liners, one per feature or change, at most 120 characters each
(≈ 1–1.5 lines), 1–6 items, no headings, no English, no Latin letters at all (write names like «پایپر» in Persian or leave
them out; credits live in the app and in NOTICE.md). `CHANGELOG.md` keeps the longer Persian + English history and is not
copied into releases.

The rule is enforced by [`scripts/release-notes.mjs`](../scripts/release-notes.mjs): CI (`--check`), the tests and the
release workflow fail when notes are missing, too long or contain English.

## Steps

1. Add the version's section to `CHANGELOG.md` (Persian + English).
2. Write `release-notes/<version>.md` (e.g. `release-notes/1.5.0.md`) with the Persian one-liners.
3. Preview: `node scripts/release-notes.mjs 1.5.0` (body) and `node scripts/release-notes.mjs 1.5.0 --title` («تمرین ۱.۵.۰»).
4. Bump `version` in `package.json`, commit, push `main`, wait for CI.
5. Tag and push: `git tag v1.5.0 && git push origin v1.5.0`. The Release workflow builds and signs the APK, checks that it
   installs over the previous release, and publishes the release with the body from step 2 plus a Persian download line
   (after a `---`, where the in-app update dialog stops reading).
6. Deploy the web version ([DEPLOY.md](DEPLOY.md)).

To fix the notes of a published release, edit `release-notes/<version>.md` and update the release body with the output of
`node scripts/release-notes.mjs <version>` (GitHub UI or API); assets and tags stay as they are.
