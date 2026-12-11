# Ready-made programs

Each `*.json` file in this folder is one ready-made program that ships with the app ("Ready-made programs").
Frames for custom exercises go in `assets/<program-id>/`. The format is documented in [`docs/PROGRAMS.md`](../../docs/PROGRAMS.md)
and every file is validated by `npm test` (tests/programs.test.ts) – a release cannot ship a broken program.
