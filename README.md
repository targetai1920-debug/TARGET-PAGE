# TARGET-PAGE

Public website for Target Media Analytics, published with GitHub Pages.

This repository contains only static front-end files (HTML, CSS, JS, images and
videos). The backend (Render server, approvals, dashboard API, payments) and all
secrets live in a separate private repository and in Render environment
variables. Never commit keys, tokens or passwords here.

## Phone and city fields (apply.html)

The Monitor application form has two pickers (`form-pickers.js`, `form-pickers.css`):

- **Phone / WhatsApp**: a country picker with every country and territory (245, Netherlands by default,
  searchable by name, code or `+31`). The number is checked for the chosen country in the browser and
  sent to the backend in E.164 (`+31612345678`, `+32470123456`). The Render backend checks it again.
- **City**: a searchable list of all 2,502 official Dutch places (woonplaatsen). Common names work too
  (`Den Haag`, `Den Bosch`); the value sent is the official name (`'s-Gravenhage`, `'s-Hertogenbosch`).
- **Website or Instagram** (optional): only real web links are accepted (`www.shop.nl`,
  `instagram.com/shop`); the link is sent written out in full (`https://www.shop.nl`). `@handles`,
  e-mail addresses and plain text are refused, also by the backend.
- **Work email**: format check only (something before the `@`, a real domain after it, e.g.
  `naam@bedrijf.nl`); no verification e-mail is sent. Spaces are trimmed and the domain is sent in
  lower case. The backend applies the same rule.

Files:

- `form-pickers-logic.js` — validation, formatting and search, no DOM (also runs in Node).
- `vendor/libphonenumber-max.js` — libphonenumber-js 1.13.18 (MIT; phone metadata from Google
  libphonenumber, Apache 2.0). Licences next to it.
- `nl-places.js` — places, municipalities and provinces from CBS StatLine table 86312NED
  (BAG woonplaatsen on 1 January 2026), plus common alternative names.
- Tests: `node --test tests/form-pickers.test.cjs` (no dependencies).

Rollback: revert the commit that added these files.
