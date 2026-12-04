// Unit tests for email-check.js: "Did you mean …?" suggestions and address comparison.
// Run with:  node --test tests/*.test.cjs   (no dependencies)
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../email-check.js');
const T = require('../form-pickers-logic.js');

test('typos in common mail domains get a one-click suggestion', () => {
  const cases = {
    'sam@gmial.com': 'sam@gmail.com', 'sam@gamil.com': 'sam@gmail.com', 'sam@gmai.com': 'sam@gmail.com',
    'sam@gmail.con': 'sam@gmail.com', 'sam@gmail.co': 'sam@gmail.com', 'sam@gmailcom': 'sam@gmail.com',
    'sam@gmail,com': 'sam@gmail.com', 'sam@gmail.nl': 'sam@gmail.com', ' Sam.de.Vries@GMIAL.COM ': 'Sam.de.Vries@gmail.com',
    'sam@hotmial.com': 'sam@hotmail.com', 'sam@hotmal.nl': 'sam@hotmail.nl', 'sam@outlok.com': 'sam@outlook.com',
    'sam@icloud.co': 'sam@icloud.com', 'sam@zigo.nl': 'sam@ziggo.nl', 'sam@ziggo.nk': 'sam@ziggo.nl',
    'sam@kpnmail.n': 'sam@kpnmail.nl', 'sam@yahooo.com': 'sam@yahoo.com',
    'info@bakkerij.con': 'info@bakkerij.com', 'info@bakkerij.nll': 'info@bakkerij.nl'
  };
  for (const [typed, expected] of Object.entries(cases)) {
    const s = E.suggestEmail(typed);
    assert.ok(s, typed);
    assert.equal(s.email, expected, typed);
    assert.equal(s.domain, expected.split('@')[1], typed);
  }
});

test('correct and unknown business addresses get no suggestion', () => {
  for (const typed of ['sam@gmail.com', 'Sam@GMAIL.COM', 'sam@hotmail.nl', 'sam@live.nl', 'sam@home.nl', 'info@bakkerij.nl',
    'info@target.nl', 'sam@gmx.de', 'sam@me.nl', '', 'sam', '@gmial.com', 'a b@gmial.com', 'sam@x@gmial.com', 'sam@ab.nl']) {
    assert.equal(E.suggestEmail(typed), null, typed);
  }
});

test('the same address: compared without surrounding spaces and case', () => {
  assert.equal(E.sameEmail(' Sam@Gmail.com', 'sam@gmail.com '), true);
  assert.equal(E.sameEmail('sam@gmail.com', 'sam@gmial.com'), false);
  assert.equal(E.sameEmail('', ''), false);
  assert.equal(E.sameEmail(null, undefined), false);
});

test('the form pickers use the same checks', () => {
  assert.equal(T.checkEmail, E.checkEmail);
  assert.equal(T.suggestEmail, E.suggestEmail);
  assert.equal(T.sameEmail, E.sameEmail);
  assert.deepEqual(T.checkUrl('www.Shop.nl'), { valid: true, url: 'https://www.shop.nl' });
});
