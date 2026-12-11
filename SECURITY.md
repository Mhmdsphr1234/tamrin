# Security Policy · سیاست امنیتی

## Supported versions · نسخه‌های پشتیبانی‌شده

| Version | Supported |
|---|---|
| 1.0.x (latest) | ✅ security fixes |

Security fixes are released as a new patch version. The web app at <https://tamrin.lmnop.dpdns.org> always runs the latest version.

## Reporting a vulnerability · گزارش آسیب‌پذیری

**Please do not open a public issue for security problems.** Use GitHub's private reporting:
**[Report a vulnerability](https://github.com/Mhmdsphr1234/tamrin/security/advisories/new)** (repository → *Security* → *Report a vulnerability*).
Include what is affected (Android app, web app, release pipeline), the version, steps to reproduce and the impact.

You can expect an acknowledgement within **3 days**, an assessment within **14 days** and a coordinated fix with a
GitHub Security Advisory crediting you (unless you prefer to stay anonymous).

لطفاً مشکلات امنیتی را عمومی گزارش نکنید؛ از دکمه‌ی
**[Report a vulnerability](https://github.com/Mhmdsphr1234/tamrin/security/advisories/new)** در تب *Security* استفاده کنید.
معمولاً ظرف ۳ روز پاسخ داده می‌شود.

## Security model (summary) · مدل امنیتی

- **No server, no account.** Programs, history, custom exercises and settings live only on the device (IndexedDB). The app
  never sends them anywhere. Backups are plain JSON files that you save and keep yourself.
- **One optional network call:** "Check for updates" asks the public GitHub API for the latest release – only when you tap
  it (or once a day if you turn that on). Nothing about you is sent.
- **Strict Content-Security-Policy** in the app and on the web server (scripts only from the app itself, no inline scripts,
  no eval, no frames); the Android app does not allow cleartext traffic.
- **Signed releases.** Android APKs are signed with one long-lived key (certificate SHA-256
  `FE:1D:23:3E:3B:CA:BA:B0:D2:C9:74:65:EC:1A:CC:41:B7:09:90:4D:BE:76:09:F1:72:87:78:8E:33:7E:50:DE`). The keystore exists in
  the repository only encrypted and is decrypted in CI with repository secrets. Every release checks that the APK carries this
  certificate and that its version code is higher than the previous release, so updates always install over the app.
  `SHA256SUMS.txt` is attached to every release.
- **Supply chain.** GitHub Actions are pinned to commit SHAs, CodeQL and Dependabot run weekly, `npm audit` fails CI on
  high/critical advisories in shipped dependencies.
