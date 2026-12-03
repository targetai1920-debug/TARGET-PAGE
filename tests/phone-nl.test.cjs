// Unit tests for the Dutch phone logic used by apply.html.
// Run with:  node --test tests/phone-nl.test.cjs
// No dependencies. If libphonenumber-js happens to be installed, its metadata is used as an extra cross-check.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const NL = require('../phone-nl.js');
const DATA = require('../phone-nl-data.js');

test('all 141 geographic area codes (30 two-digit + 111 three-digit), prefix-free', () => {
  const codes = DATA.areas.map(a => a[0]);
  assert.equal(codes.length, 141);
  assert.equal(new Set(codes).size, 141);
  assert.equal(codes.filter(c => c.length === 2).length, 30);
  assert.equal(codes.filter(c => c.length === 3).length, 111);
  const all = codes.concat(NL.specialEntries.map(e => e.code));
  for (const a of all) for (const b of all) if (a !== b) assert.ok(!b.startsWith(a), `${a} is a prefix of ${b}`);
  for (const a of DATA.areas) assert.ok(a[4].split('|').length >= 1 && a[1], 'every code has places: ' + a[0]);
});

test('examples from the brief normalise to E.164', () => {
  const cases = {
    '06 12345678': '+31612345678',
    '020 1234567': '+31201234567',
    '+31 6 12345678': '+31612345678',
    '0031 6 12345678': '+31612345678',
    '010 1234567': '+31101234567',
    '085 1234567': '+31851234567',
    '088 1234567': '+31881234567'
  };
  for (const [input, e164] of Object.entries(cases)) assert.equal(NL.normalize(input, '6').e164, e164, input);
});

test('formats people actually type or paste', () => {
  const cases = [
    ['+31 (0)20 123 4567', '6', '+31201234567'],
    ['(+31) 20-123 45 67', '6', '+31201234567'],
    ['(010) 123-45 67', '6', '+31101234567'],
    ['0519 123456', '6', '+31519123456'],
    ['0111-123456', '6', '+31111123456'],
    ['31612345678', '6', '+31612345678'],
    ['612345678', '20', '+31612345678'],
    ['201234567', '6', '+31201234567'],
    ['316123456', '6', '+31316123456'],
    ['1234567', '20', '+31201234567'],
    ['12 34 56 78', '6', '+31612345678'],
    ['tel:+31612345678', '6', '+31612345678'],
    ['０６１２３４５６７８', '6', '+31612345678'],
    ['091 1234567', '6', '+31911234567']
  ];
  for (const [input, code, e164] of cases) {
    const r = NL.normalize(input, code);
    assert.equal(r.valid, true, `${input} → ${JSON.stringify(r)}`);
    assert.equal(r.e164, e164, input);
  }
});

test('invalid numbers are rejected with a specific reason', () => {
  const cases = [
    ['', 'required'], ['06-abc', 'chars'], ['+32 470 12 34 56', 'foreign'], ['0044 20 7946 0000', 'foreign'],
    ['0612345', 'tooShort'], ['06123456789', 'tooLong'], ['0661234567', 'mobileRange'], ['0671234567', 'mobileRange'],
    ['0140123456', 'prefix'], ['0800 1234', 'prefix'], ['0970 12345678', 'prefix'], ['=1+1', 'chars']
  ];
  for (const [input, error] of cases) {
    const r = NL.normalize(input, '6');
    assert.equal(r.valid, false, input);
    assert.equal(r.error, error, `${input} → ${r.error}`);
  }
});

test('E.164 output is always "+31" followed by exactly 9 digits', () => {
  for (const a of DATA.areas) {
    const code = a[0];
    const sub = '234567890'.slice(0, 9 - code.length);
    const r = NL.normalize('0' + code + sub, '6');
    assert.equal(r.valid, true, code);
    assert.match(r.e164, /^\+31\d{9}$/);
  }
});

test('search finds towns, codes and aliases', () => {
  const first = q => { const r = NL.search(q); return r && r[0] ? r[0].entry.code : null; };
  const cases = {
    Amsterdam: '20', amst: '20', '020': '20', '20': '20', '+31 20': '20', '0031 20': '20',
    Barendrecht: '180', 'den bosch': '73', "'s-Hertogenbosch": '73', grou: '566', Zierikzee: '111',
    '0111': '111', mobiel: '6', '088': '88', 'Den Haag': '70', Schiermonnikoog: '519'
  };
  for (const [q, code] of Object.entries(cases)) assert.equal(first(q), code, q);
  assert.equal(NL.search(''), null);
  assert.deepEqual(NL.search('zzzzqq'), []);
  const tienhoven = NL.search('Tienhoven').map(r => r.entry.code);
  assert.ok(tienhoven.length >= 2, 'places with two area codes are listed under both');
});

test('cross-check with libphonenumber metadata (skipped if not installed)', t => {
  let lib;
  try { lib = require('libphonenumber-js/max'); } catch (e) { t.skip('libphonenumber-js not installed'); return; }
  for (const a of DATA.areas) {
    const code = a[0];
    const n = '+31' + code + '234567890'.slice(0, 9 - code.length);
    assert.ok(lib.parsePhoneNumber(n).isValid(), 'libphonenumber rejects ' + n);
  }
  for (const n of ['+31612345678', '+31851234567', '+31881234567']) assert.ok(lib.parsePhoneNumber(n).isValid(), n);
});
