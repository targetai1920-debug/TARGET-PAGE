// Unit tests for the phone country picker + Dutch town picker logic used by apply.html.
// Run with:  node --test tests/form-pickers.test.cjs   (no dependencies)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../form-pickers-logic.js');
const L = require('../vendor/libphonenumber-max.js');
const PLACES = require('../nl-places.js');

// ------------------------------------------------------------------ countries
test('all countries and territories, each with a calling code, flag and name in Dutch and English', () => {
  const nl = T.countries('nl'), en = T.countries('en');
  assert.equal(nl.length, 245);
  assert.equal(new Set(nl.map(c => c.iso)).size, 245);
  for (const c of nl) {
    assert.match(c.code, /^\d{1,3}$/, c.iso);
    assert.equal(c.code, L.getCountryCallingCode(c.iso));
    assert.ok(c.name && c.flag, c.iso);
  }
  assert.equal(T.country('NL', 'nl').name, 'Nederland');
  assert.equal(T.country('NL', 'en').name, 'Netherlands');
  assert.equal(T.country('DE', 'nl').name, 'Duitsland');
  assert.equal(en.find(c => c.iso === 'BE').name, 'Belgium');
  assert.deepEqual(T.suggested().slice(0, 3), ['NL', 'BE', 'DE']);
});

test('country search: names in both languages, everyday aliases, ISO codes and calling codes', () => {
  const first = (q, lang = 'nl') => { const r = T.searchCountries(q, lang); return r && r[0] ? r[0].iso : null; };
  const cases = [
    ['belg', 'BE'], ['België', 'BE'], ['belgium', 'BE', 'en'], ['duits', 'DE'], ['germany', 'DE', 'en'], ['holland', 'NL'],
    ['vk', 'GB'], ['uk', 'GB'], ['engeland', 'GB'], ['usa', 'US'], ['amerika', 'US'], ['dubai', 'AE'], ['curacao', 'CW'],
    ['Curaçao', 'CW'], ['suriname', 'SR'], ['marokko', 'MA'], ['turkije', 'TR'], ['spanje', 'ES'], ['spain', 'ES', 'en'],
    ['+31', 'NL'], ['0031', 'NL'], ['31', 'NL'], ['+32', 'BE'], ['+49', 'DE'], ['+1', 'US'], ['+44', 'GB'], ['+599', 'CW'], ['+597', 'SR'],
    ['NL', 'NL'], ['de', 'DE', 'en']
  ];
  for (const [q, iso, lang] of cases) assert.equal(first(q, lang), iso, `${q} → ${first(q, lang)}`);
  assert.equal(T.searchCountries('', 'nl'), null);
  assert.equal(T.searchCountries('   ', 'nl'), null);
  assert.deepEqual(T.searchCountries('zzzzqq', 'nl'), []);
  const plusOne = T.searchCountries('+1', 'en').map(c => c.iso);
  assert.ok(plusOne.includes('CA') && plusOne.includes('JM'), 'all +1 countries listed');
});

// ------------------------------------------------------------------ phone numbers
test('Dutch numbers in every common notation normalise to E.164', () => {
  const cases = {
    '06 12345678': '+31612345678', '0612345678': '+31612345678', '6 12345678': '+31612345678', '612345678': '+31612345678',
    '+31 6 12345678': '+31612345678', '+31612345678': '+31612345678', '0031 6 12345678': '+31612345678', '31612345678': '+31612345678',
    '020 1234567': '+31201234567', '010 123 45 67': '+31101234567', '0519 123456': '+31519123456', '0111-123456': '+31111123456',
    '085 1234567': '+31851234567', '088 0123456': '+31880123456', '+31 (0)20 123 4567': '+31201234567', '(010) 123-45 67': '+31101234567',
    'tel:+31612345678': '+31612345678', '０６１２３４５６７８': '+31612345678', '06‑1234 5678': '+31612345678'
  };
  for (const [input, e164] of Object.entries(cases)) {
    const r = T.checkPhone(input, 'NL');
    assert.equal(r.valid, true, `${input} → ${JSON.stringify(r)}`);
    assert.equal(r.e164, e164, input);
    assert.equal(r.iso, 'NL', input);
  }
  assert.equal(T.checkPhone('06 12345678', 'NL').remainder, '6 12345678');
});

test('foreign numbers: typed with their own country code, or nationally with that country selected', () => {
  const cases = [
    ['+32 470 12 34 56', 'NL', '+32470123456', 'BE'], ['0470 12 34 56', 'BE', '+32470123456', 'BE'],
    ['+49 30 123456', 'NL', '+4930123456', 'DE'], ['030 123456', 'DE', '+4930123456', 'DE'],
    ['+44 20 7946 0958', 'NL', '+442079460958', 'GB'], ['07400 123456', 'GB', '+447400123456', 'GB'],
    ['+1 416 555 0123', 'NL', '+14165550123', 'CA'], ['(201) 555-0123', 'US', '+12015550123', 'US'],
    ['+39 06 1234 5678', 'NL', '+390612345678', 'IT'], ['+33 6 12 34 56 78', 'NL', '+33612345678', 'FR'],
    ['+597 741 2345', 'NL', '+5977412345', 'SR'], ['+599 9 518 1234', 'NL', '+59995181234', 'CW'],
    ['+212 650 123456', 'NL', '+212650123456', 'MA'], ['+90 501 234 56 78', 'NL', '+905012345678', 'TR'],
    ['8 912 345 67 89', 'RU', '+79123456789', 'RU'], ['+86 131 2345 6789', 'NL', '+8613123456789', 'CN']
  ];
  for (const [input, picked, e164, iso] of cases) {
    const r = T.checkPhone(input, picked);
    assert.equal(r.valid, true, `${input} (${picked}) → ${JSON.stringify(r)}`);
    assert.equal(r.e164, e164, input);
    assert.equal(r.iso, iso, input);
  }
});

test('invalid numbers are rejected with a specific reason', () => {
  const cases = [
    ['', 'NL', 'required'], ['   ', 'NL', 'required'], ['06-abc', 'NL', 'chars'], ['=1+1', 'NL', 'chars'],
    ['06 1234', 'NL', 'tooShort'], ['+3', 'NL', 'tooShort'], ['0612345678901', 'NL', 'tooLong'],
    ['+999 1234567', 'NL', 'invalid'], ['0140 123456', 'NL', 'invalid'],
    ['0900 1234567', 'NL', 'blocked'], ['0661234567', 'NL', 'blocked'], ['0470 12', 'BE', 'tooShort']
  ];
  for (const [input, iso, error] of cases) {
    const r = T.checkPhone(input, iso);
    assert.equal(r.valid, false, input);
    assert.equal(r.error, error, `${input} → ${r.error}`);
  }
});

test('every country: its example number is accepted, both nationally and as E.164, and the backend accepts the result', () => {
  for (const c of T.countries('en')) {
    const ex = T.example(c.iso);
    if (!ex) continue;
    const r = T.checkPhone(ex.remainder, c.iso);
    assert.equal(r.valid, true, `${c.iso} ${ex.remainder} → ${JSON.stringify(r)}`);
    assert.equal(r.e164, ex.e164, c.iso);
    assert.equal(T.checkPhone(ex.e164, 'NL').e164, ex.e164, c.iso + ' as E.164');
    // same check the Render server makes (libphonenumber, default region NL)
    const server = L.parsePhoneNumberFromString(r.e164, 'NL');
    assert.ok(server && server.isValid() && server.number === r.e164, 'server rejects ' + r.e164);
  }
});

test('typing helpers: country code detection, live grouping and length limit', () => {
  assert.deepEqual(T.leadingCallingCode('+32 470'), { code: '32', iso: 'BE', rest: '470' });
  assert.deepEqual(T.leadingCallingCode('0049 30'), { code: '49', iso: 'DE', rest: '30' });
  assert.equal(T.leadingCallingCode('+3'), null);
  assert.equal(T.leadingCallingCode('0612'), null);
  assert.equal(T.formatPartial('NL', '612345678'), '6 12345678');
  assert.equal(T.formatPartial('BE', '470123456'), '470 12 34 56');
  assert.ok(T.maxDigits('NL') >= 10 && T.maxDigits('NL') <= 12);
  assert.equal(T.callingCode('NL'), '31');
  assert.deepEqual(T.example('NL'), { e164: '+31612345678', remainder: '6 12345678', international: '+31 6 12345678' });
});

// ------------------------------------------------------------------ Dutch places
test('all official Dutch places (CBS 86312NED / BAG, 1 January 2026)', () => {
  const all = T.places();
  assert.equal(all.length, 2502);
  assert.equal(new Set(all.map(p => p.municipality)).size, 342);
  assert.equal(new Set(all.map(p => p.province)).size, 12);
  assert.equal(new Set(all.map(p => p.name + '|' + p.municipality)).size, 2502, 'no duplicate entries');
  assert.match(PLACES.source, /86312NED/);
  for (const big of ['Amsterdam', 'Rotterdam', "'s-Gravenhage", 'Utrecht', 'Eindhoven', 'Groningen', 'Tilburg', 'Almere', 'Breda', 'Nijmegen', 'Maastricht', 'Leeuwarden', 'Zwolle', 'Middelburg', 'Lelystad', 'Assen', 'Arnhem', "'s-Hertogenbosch", 'Haarlem']) {
    assert.equal(T.matchPlace(big).length, 1, big);
  }
  for (const small of ['Schiermonnikoog', 'Grou', 'Barendrecht', 'Zierikzee', '1e Exloërmond', "'t Harde", 'St.-Annaparochie', 'Hengelo (Gld)']) {
    assert.ok(T.matchPlace(small).length >= 1, small);
  }
  const pr = T.matchPlace('Rotterdam')[0];
  assert.equal(pr.municipality, 'Rotterdam');
  assert.equal(pr.province, 'Zuid-Holland');
});

test('town search: official names, common names, no accents, partial words; value is always the official name', () => {
  const first = q => { const r = T.searchPlaces(q); return r && r[0] ? r[0].place.name : null; };
  const cases = [
    ['rotterdam', 'Rotterdam'], ['Rotterd', 'Rotterdam'], ['den haag', "'s-Gravenhage"], ['The Hague', "'s-Gravenhage"],
    ['den bosch', "'s-Hertogenbosch"], ['s-hertogenbosch', "'s-Hertogenbosch"], ['grou', 'Grou'], ['exloermond', '1e Exloërmond'],
    ['st annaparochie', 'St.-Annaparochie'], ['sint annaparochie', 'St.-Annaparochie'], ['schiermonnikoog', 'Schiermonnikoog'],
    ['amsterdam', 'Amsterdam'], ['t harde', "'t Harde"]
  ];
  for (const [q, name] of cases) assert.equal(first(q), name, `${q} → ${first(q)}`);
  assert.equal(T.searchPlaces(''), null);
  assert.deepEqual(T.searchPlaces('zzzzqq'), []);
  const hengelo = T.searchPlaces('hengelo').map(r => r.place.name + ' / ' + r.place.municipality);
  assert.ok(hengelo.length >= 2, 'places with the same name are listed with their municipality: ' + hengelo);
  assert.deepEqual(T.matchPlace('DEN HAAG').map(p => p.name), ["'s-Gravenhage"]);
  assert.deepEqual(T.matchPlace('nowhere'), []);
});

test('sorting follows Dutch conventions', () => {
  const names = T.places().map(p => p.name);
  assert.ok(names.indexOf("'s-Gravenhage") > names.indexOf('Goes') && names.indexOf("'s-Gravenhage") < names.indexOf('Groningen'), "'s-Gravenhage sorts under G");
  const nl = T.countries('nl').map(c => c.iso);
  assert.ok(nl.indexOf('BE') < nl.indexOf('DE'), 'België before Duitsland');
});

// ------------------------------------------------------------------ website / Instagram link
test('website / Instagram: only real web links, written out in full; empty is allowed (optional field)', () => {
  const ok = {
    '': '', '   ': '', 'www.Shop.nl': 'https://www.shop.nl', 'shop.nl': 'https://shop.nl', 'https://www.shop.nl/': 'https://www.shop.nl',
    'http://shop.nl': 'http://shop.nl', 'instagram.com/shop': 'https://instagram.com/shop', '//shop.nl': 'https://shop.nl',
    'https://www.instagram.com/shop/?hl=nl': 'https://www.instagram.com/shop/?hl=nl', 'HTTPS://Shop.NL/Menu': 'https://shop.nl/Menu',
    'facebook.com/shop.amsterdam': 'https://facebook.com/shop.amsterdam', 'shop.nl:8080/x': 'https://shop.nl:8080/x', 'www.shop.nl.': 'https://www.shop.nl'
  };
  for (const [input, url] of Object.entries(ok)) {
    const r = T.checkUrl(input);
    assert.equal(r.valid, true, `${input} → ${JSON.stringify(r)}`);
    assert.equal(r.url, url, input);
  }
  const bad = [['@shop', 'handle'], ['@shop.nl', 'handle'], ['shop', 'invalid'], ['shop .nl', 'invalid'], ['javascript:alert(1)', 'invalid'],
    ['mailto:a@b.nl', 'invalid'], ['a@b.nl', 'invalid'], ['ftp://shop.nl', 'invalid'], ['htps://shop.nl', 'invalid'],
    ['https://user:pw@shop.nl', 'invalid'], ['https://1.2.3.4', 'invalid'], ['https://-shop.nl', 'invalid'], ['https://shop', 'invalid'],
    ['Instagram: @shop', 'invalid'], ['x'.repeat(301) + '.nl', 'invalid']];
  for (const [input, error] of bad) {
    const r = T.checkUrl(input);
    assert.equal(r.valid, false, input);
    assert.equal(r.error, error, `${input} → ${r.error}`);
  }
});

// ------------------------------------------------------------------ e-mail address
test('e-mail: format only — something before the @ and a real domain after it', () => {
  const ok = {
    'naam@bedrijf.nl': 'naam@bedrijf.nl', ' Naam.Achternaam@Bedrijf.NL ': 'Naam.Achternaam@bedrijf.nl', 'info+test@sub.bedrijf.co.uk': 'info+test@sub.bedrijf.co.uk',
    'naam@gmail.com.': 'naam@gmail.com', '_x@y.nl': '_x@y.nl', 'o\'brien@shop.ie': 'o\'brien@shop.ie', 'a@b.nl': 'a@b.nl'
  };
  for (const [input, email] of Object.entries(ok)) {
    const r = T.checkEmail(input);
    assert.equal(r.valid, true, `${input} → ${JSON.stringify(r)}`);
    assert.equal(r.email, email, input);
  }
  const bad = [['', 'required'], ['   ', 'required'], ['naam', 'noAt'], ['naam.bedrijf.nl', 'noAt'], ['naam@', 'domain'], ['naam@gmail', 'domain'],
    ['naam@gmail.c', 'domain'], ['naam@gmail..com', 'domain'], ['naam@-x.nl', 'domain'], ['naam@1.2.3.4', 'domain'], ['naam@x.nl/abc', 'domain'],
    ['naam@x,nl', 'domain'], ['naam@localhost', 'domain'], ['@bedrijf.nl', 'invalid'], ['naam@@gmail.com', 'invalid'], ['naam @gmail.com', 'invalid'],
    ['.naam@x.nl', 'invalid'], ['na..am@x.nl', 'invalid'], ['naam.@x.nl', 'invalid'], ['naam,x@y.nl', 'invalid'], ['=x@y.nl', 'invalid'],
    ['=HYPERLINK("x")@y.nl', 'invalid'], ['+x@y.nl', 'invalid']];
  for (const [input, error] of bad) {
    const r = T.checkEmail(input);
    assert.equal(r.valid, false, input);
    assert.equal(r.error, error, `${input} → ${r.error}`);
  }
});
