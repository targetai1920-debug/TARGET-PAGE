# TARGET-PAGE

Public website for Target Media Analytics, published with GitHub Pages.

This repository contains only static front-end files (HTML, CSS, JS, images and
videos). The backend (Render server, approvals, dashboard API, payments) and all
secrets live in a separate private repository and in Render environment
variables. Never commit keys, tokens or passwords here.

## Phone field (apply.html)

The Monitor application form uses a Dutch phone picker (`phone-field.js`, `phone-field.css`)
with all 141 official geographic area codes plus 06 / 085 / 088 (and 084 / 087 / 091 via search).
The number is validated in the browser and sent to the backend in E.164 (`+31612345678`).

- `phone-nl-data.js` — area codes and places (ACM netnummers, Nummerplan, nl.wikipedia).
- `phone-nl.js` — parsing, validation, formatting and search (also works in Node).
- Tests: `node --test tests/phone-nl.test.cjs` (no dependencies).

Rollback: revert the commit that added these files; the previous form used a plain text input.
