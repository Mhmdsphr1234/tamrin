# Contributing to Tamrin · مشارکت در «تمرین»

Thanks for helping! Bug reports, ideas, translations, new programs, docs and code are all welcome – in Persian or English.

از کمک شما ممنونیم! گزارش اشکال، پیشنهاد، ترجمه، برنامه‌ی تمرینی، مستندات و کد – به فارسی یا انگلیسی – همه خوش‌آمدند.

## Before you start

- **Bugs:** search [existing issues](https://github.com/Mhmdsphr1234/tamrin/issues) first, then open a
  [bug report](https://github.com/Mhmdsphr1234/tamrin/issues/new?template=bug_report.yml).
- **Features:** open a [feature request](https://github.com/Mhmdsphr1234/tamrin/issues/new?template=feature_request.yml) and describe the problem first.
- **Programs:** suggest one with the [program template](https://github.com/Mhmdsphr1234/tamrin/issues/new?template=program_request.yml), or add a
  file yourself following [docs/PROGRAMS.md](docs/PROGRAMS.md).
- **Security issues:** do **not** open an issue – see [SECURITY.md](SECURITY.md).

## Development setup

Requirements: Node.js 22.12+ and Git.

```bash
git clone https://github.com/<you>/tamrin.git && cd tamrin
npm install
npm run dev          # http://localhost:5173
npm test             # Vitest (library, programs, player, stats, backup, release plumbing)
npx tsc -b           # typecheck
npm run build        # production build (web)
npx playwright install chromium-headless-shell && node scripts/e2e.mjs   # end-to-end check of dist/
```

The exercise library is generated: edit the sources in `data/library/` (see [docs/LIBRARY.md](docs/LIBRARY.md)) and run
`python3 scripts/build_library.py`.

## Project principles

1. **Offline-first.** Every feature works with no network. Nothing requires an account or a server.
2. **No external requests.** No CDNs, remote fonts, analytics or trackers (the app is used in Iran, where many hosts are blocked).
3. **Persian first, bilingual always.** Every UI string and every exercise text exists in Persian and English; layouts work in RTL and LTR at 360 px.
4. **Honest programs.** Ready-made programs name their source; any value the source did not state is marked as suggested.
5. **Safety.** Exercise texts describe safe technique; no medical claims.

## Pull requests

1. Fork, branch from `main` (`fix/…`, `feat/…`, `program/…`, `docs/…`).
2. Keep PRs focused; add tests for logic changes (`tests/`).
3. `npx tsc -b`, `npm test` and `npm run build` must pass – CI runs them (plus the end-to-end check) on every PR.
4. Add a line under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md) (Persian and English). Release notes on GitHub are separate and Persian only – see [docs/RELEASING.md](docs/RELEASING.md).

By contributing you agree that your contributions are licensed under the [MIT License](LICENSE) and that you follow the
[Code of Conduct](CODE_OF_CONDUCT.md).
