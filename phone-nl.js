/*
  Target Media — Dutch phone number logic for the Monitor application form.
  Parsing, validation, E.164 normalisation, formatting and area-code search.
  No dependencies; works in the browser (window.TMPhoneNL) and in Node (require).

  Every Dutch number we accept has a 9-digit national significant number (NSN,
  the digits after +31):
    6[1-58]   + 7 digits   mobile (066 pagers / 067 data access are not callable)
    84 85 87 88 91 + 7     non-geographic (personal, location independent, business)
    geographic area code (2 or 3 digits, see phone-nl-data.js) + 7 or 6 digits
  The Dutch plan is prefix-free (no area code is the start of another), so a
  prefix can be recognised as soon as its last digit is typed.
*/
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./phone-nl-data.js'));
  else root.TMPhoneNL = factory(root.TMPhoneNLData);
})(typeof self !== 'undefined' ? self : this, function (DATA) {
  'use strict';

  var COUNTRY = '31';
  var NSN_LENGTH = 9;
  var SPECIAL = [
    { code: '6', kind: 'mobile' },
    { code: '85', kind: 'nongeo' },
    { code: '88', kind: 'business' },
    { code: '91', kind: 'nongeo' },
    { code: '84', kind: 'personal' },
    { code: '87', kind: 'personal' }
  ];
  // Search words for the special ranges, so "mobiel", "mobile" or "zakelijk" find them.
  var SPECIAL_TERMS = {
    mobile: ['Mobiel', 'Mobile', 'GSM', 'WhatsApp'],
    nongeo: ['Niet-geografisch', 'Non-geographic', 'VoIP', 'Zakelijk', 'Business'],
    business: ['Bedrijfsnummer', 'Business number', 'Zakelijk'],
    personal: ['Persoonlijk nummer', 'Personal number']
  };

  var collator = (typeof Intl !== 'undefined' && Intl.Collator) ? new Intl.Collator('nl', { sensitivity: 'base' }) : null;

  function stripMarks(s) {
    return s.normalize ? s.normalize('NFD').replace(/[̀-ͯ]/g, '') : s;
  }
  // Lower-case, accent-free, punctuation-free text for matching ("'s-Hertogenbosch" -> "s hertogenbosch").
  function normText(s) {
    var t = stripMarks(String(s || '')).toLowerCase()
      .replace(/[‘’'`´]/g, '')
      .replace(/[-./,()_]+/g, ' ')
      .replace(/\s+/g, ' ').trim();
    return t.replace(/(^| )st( |$)/g, '$1sint$2');
  }
  // Sort key that files "'s-Hertogenbosch" under H and "'t Harde" under H, like Dutch phone books.
  function sortKey(s) {
    return String(s).replace(/^(?:'s|'t|’s|’t)[\s-]+/i, '');
  }
  function compare(a, b) {
    var ka = sortKey(a), kb = sortKey(b);
    return collator ? collator.compare(ka, kb) : (ka < kb ? -1 : ka > kb ? 1 : 0);
  }

  // ---------------------------------------------------------------- index
  var entries = [];
  var byCode = {};
  SPECIAL.forEach(function (s) {
    var e = { code: s.code, kind: s.kind, special: true, title: null, places: [], mainCount: 0, terms: SPECIAL_TERMS[s.kind] };
    entries.push(e); byCode[s.code] = e;
  });
  var areaEntries = [];
  (DATA && DATA.areas || []).forEach(function (row) {
    var e = {
      code: row[0], kind: 'area', special: false, title: row[1], official: row[2],
      mainCount: row[3], places: row[4] ? row[4].split('|') : []
    };
    entries.push(e); areaEntries.push(e); byCode[e.code] = e;
  });
  areaEntries.sort(function (a, b) { return compare(a.title, b.title); });
  var aliases = (DATA && DATA.aliases) || {};
  var specialEntries = entries.filter(function (e) { return e.special; });

  // Searchable names per entry: [{name, norm, alias, place, rank}]
  entries.forEach(function (e) {
    var names = [];
    function add(name, place, alias, rank) {
      names.push({ name: name, norm: normText(name), compact: normText(name).replace(/ /g, ''), place: place, alias: alias, rank: rank });
      if (aliases[name] && !alias) aliases[name].split('|').forEach(function (al) { add(al, name, true, rank - 2); });
    }
    if (e.special) e.terms.forEach(function (t) { add(t, null, false, 6); });
    else {
      add(e.title, e.title, false, 6);
      e.places.forEach(function (p, i) { add(p, p, false, i < e.mainCount ? 3 : 0); });
      if (e.official && normText(e.official) !== normText(e.title)) add(e.official, e.title, true, 2);
    }
    e.names = names;
  });

  function subscriberLength(code) { return NSN_LENGTH - String(code).length; }
  function getEntry(code) { return byCode[code] || null; }

  // Recognise the prefix at the start of an NSN.
  //   {status:'match', code} | {status:'partial'} (could still become a prefix) | {status:'none'}
  function matchPrefix(nsn) {
    for (var len = 1; len <= 3 && len <= nsn.length; len++) {
      var c = nsn.slice(0, len);
      if (byCode[c]) return { status: 'match', code: c };
    }
    if (nsn.length < 3) {
      for (var k in byCode) {
        if (k.length > nsn.length && k.indexOf(nsn) === 0) return { status: 'partial' };
      }
    }
    return { status: 'none' };
  }

  function cleanInput(raw) {
    return String(raw == null ? '' : raw)
      .replace(/[０-９]/g, function (d) { return String.fromCharCode(d.charCodeAt(0) - 0xFF10 + 48); })
      .replace(/[＋➕]/g, '+')
      .replace(/[  -‍  　﻿]/g, ' ')
      .replace(/[‐-―−]/g, '-')
      .replace(/^\s*tel:/i, '')
      .trim();
  }

  /*
    Interpret what the user entered, given the prefix currently selected in the picker.
    Returns {
      empty, badChars, foreign, international, explicitPrefix (the input itself names the prefix),
      pending (an explicit prefix is still being typed), nsn, code, subscriber, prefixStatus
    }
  */
  function analyze(raw, selectedCode) {
    var s = cleanInput(raw);
    var r = { raw: s, empty: false, badChars: false, foreign: false, international: false, explicitPrefix: false,
      pending: false, nsn: null, code: null, subscriber: null, prefixStatus: null };
    if (!s) { r.empty = true; return r; }
    var plusAt = s.indexOf('+');
    if (/[^\d\s+\-./()]/.test(s) || (plusAt !== -1 && (/[^\s(]/.test(s.slice(0, plusAt)) || s.indexOf('+', plusAt + 1) !== -1))) {
      r.badChars = true; return r;
    }

    var intl = plusAt !== -1, digits;
    // "+31 (0)6 …" — the bracketed trunk zero is not dialled from abroad.
    if (intl || /^\(?\s*00/.test(s)) s = s.replace(/\(\s*0\s*\)/g, ' ');
    digits = s.replace(/\D/g, '');
    if (!intl && digits.slice(0, 2) === '00') { intl = true; digits = digits.slice(2); }

    var nsn;
    if (intl) {
      r.international = true; r.explicitPrefix = true;
      if (digits === '' || digits === '3') { r.pending = true; return r; }
      if (digits.slice(0, 2) !== COUNTRY) { r.foreign = true; return r; }
      nsn = digits.slice(2);
      if (nsn.charAt(0) === '0') nsn = nsn.slice(1); // "+31 06…": drop the national trunk zero
    } else if (digits.charAt(0) === '0') {
      r.explicitPrefix = true;
      nsn = digits.slice(1);
    } else if (digits.length === NSN_LENGTH + 2 && digits.slice(0, 2) === COUNTRY && matchPrefix(digits.slice(2)).status === 'match') {
      // "31612345678": country code typed without + or 00 (11 digits can never be a local number)
      r.international = true; r.explicitPrefix = true;
      nsn = digits.slice(2);
    } else if (digits.length === NSN_LENGTH && matchPrefix(digits).status === 'match') {
      // "612345678" / "201234567": full number including the prefix, without the leading 0
      r.explicitPrefix = true;
      nsn = digits;
    } else {
      nsn = String(selectedCode || '6') + digits;
    }

    r.nsn = nsn;
    var m = matchPrefix(nsn);
    r.prefixStatus = m.status;
    if (m.status === 'match') {
      r.code = m.code;
      r.subscriber = nsn.slice(m.code.length);
    } else if (m.status === 'partial' || nsn === '') {
      r.pending = true;
    }
    return r;
  }

  /*
    Validate an analysis. Returns {valid, e164, error, params}.
    error ∈ required | chars | foreign | prefix | mobileRange | tooShort | tooLong
  */
  function validate(a) {
    if (a.empty) return { valid: false, error: 'required' };
    if (a.badChars) return { valid: false, error: 'chars' };
    if (a.foreign) return { valid: false, error: 'foreign' };
    if (a.pending) return { valid: false, error: 'tooShort', params: { need: null } };
    if (!a.code) return { valid: false, error: 'prefix' };
    var need = subscriberLength(a.code);
    if (a.code === '6' && !/^[1-58]/.test(a.subscriber)) {
      if (a.subscriber.length) return { valid: false, error: 'mobileRange', params: { code: a.code } };
    }
    if (a.subscriber.length < need) return { valid: false, error: 'tooShort', params: { need: need, have: a.subscriber.length, code: a.code } };
    if (a.subscriber.length > need) return { valid: false, error: 'tooLong', params: { need: need, have: a.subscriber.length, code: a.code } };
    return { valid: true, e164: '+' + COUNTRY + a.code + a.subscriber, code: a.code, subscriber: a.subscriber };
  }

  // One call for callers that only need the end result (e.g. a server).
  function normalize(raw, selectedCode) {
    var a = analyze(raw, selectedCode);
    var v = validate(a);
    v.analysis = a;
    return v;
  }

  var GROUPS = { 8: [2, 2, 2, 2], 7: [3, 4], 6: [3, 3] };
  function formatSubscriber(code, digits) {
    digits = String(digits || '').replace(/\D/g, '');
    var need = subscriberLength(code);
    var groups = GROUPS[need];
    if (!groups || digits.length > need) return digits;
    var out = [], i = 0;
    for (var g = 0; g < groups.length && i < digits.length; g++) {
      out.push(digits.slice(i, i + groups[g])); i += groups[g];
    }
    return out.join(' ');
  }
  function formatInternational(code, subscriber) {
    return '+' + COUNTRY + ' ' + code + (subscriber ? ' ' + formatSubscriber(code, subscriber) : '');
  }
  function formatNational(code, subscriber) {
    return '0' + code + (subscriber ? ' ' + formatSubscriber(code, subscriber) : '');
  }
  function formatE164(e164) {
    var m = /^\+31(\d{9})$/.exec(String(e164 || ''));
    if (!m) return String(e164 || '');
    var p = matchPrefix(m[1]);
    return p.status === 'match' ? formatInternational(p.code, m[1].slice(p.code.length)) : e164;
  }

  /*
    Search the picker. Returns null for an empty query (show the full list),
    otherwise an array of {entry, name, place, alias, score} ordered best first.
      "Amsterdam", "amst", "den bosch", "grou"   -> places (each place individually)
      "020", "20", "+31 20", "0031 20", "31 20"  -> area codes
  */
  function search(query, limit) {
    var q = cleanInput(query);
    if (!q) return null;
    limit = limit || 150;
    var results = [];

    if (/\d/.test(q) && /^[\d\s+\-./()]+$/.test(q)) {
      var d = q.replace(/\D/g, '');
      var plus = /^\(?\s*\+/.test(q);
      var candidates = [];
      if (plus || d.slice(0, 2) === '00') {
        if (!plus) d = d.slice(2);
        if (d === '3' || d === '') candidates.push('');
        else if (d.slice(0, 2) === COUNTRY) candidates.push(d.slice(2).replace(/^0/, ''));
      } else if (d.charAt(0) === '0') {
        candidates.push(d.slice(1));
      } else {
        candidates.push(d);
        if (d.slice(0, 2) === COUNTRY && d.length > 2) candidates.push(d.slice(2).replace(/^0/, ''));
      }
      var seen = {};
      candidates.forEach(function (c) {
        entries.forEach(function (e) {
          if (seen[e.code]) return;
          // the typed digits may name the prefix (2 -> 20, 222 …) or run past it into the number (0201234 -> 20)
          var hit = c === '' || e.code.indexOf(c) === 0 || (c.length > e.code.length && c.indexOf(e.code) === 0);
          if (!hit) return;
          seen[e.code] = true;
          var exact = c === e.code || (c.length > e.code.length && c.indexOf(e.code) === 0);
          results.push({ entry: e, name: e.title, place: e.title, alias: false, score: exact ? 100 : 50 - e.code.length });
        });
      });
      results.sort(function (a, b) {
        return (b.score - a.score) || (a.entry.special === b.entry.special ? 0 : a.entry.special ? -1 : 1) ||
          (a.entry.code.length - b.entry.code.length) || (a.entry.code < b.entry.code ? -1 : 1);
      });
      return results.slice(0, limit);
    }

    var qn = normText(q);
    if (!qn) return [];
    var tokens = qn.split(' ');
    var qc = qn.replace(/ /g, '');
    entries.forEach(function (e) {
      var best = {};
      e.names.forEach(function (n) {
        var score = 0;
        if (n.norm === qn || n.compact === qc) score = 100;
        else if (n.norm.indexOf(qn) === 0 || n.compact.indexOf(qc) === 0) score = 80;
        else {
          var words = n.norm.split(' ');
          var all = tokens.every(function (t) { return words.some(function (w) { return w.indexOf(t) === 0; }); });
          if (all) score = 60;
          else if (qc.length >= 3 && n.compact.indexOf(qc) !== -1) score = 30;
        }
        if (!score) return;
        score += n.rank;
        var key = n.place || n.name;
        if (!best[key] || best[key].score < score) {
          best[key] = { entry: e, name: n.alias ? n.place || n.name : n.name, matched: n.name, place: n.place, alias: n.alias, score: score };
        }
      });
      for (var k in best) results.push(best[k]);
    });
    results.sort(function (a, b) { return (b.score - a.score) || compare(a.name || '', b.name || '') || (a.entry.code < b.entry.code ? -1 : 1); });
    return results.slice(0, limit);
  }

  return {
    COUNTRY: COUNTRY,
    NSN_LENGTH: NSN_LENGTH,
    specialEntries: specialEntries,
    areaEntries: areaEntries,
    getEntry: getEntry,
    subscriberLength: subscriberLength,
    matchPrefix: matchPrefix,
    analyze: analyze,
    validate: validate,
    normalize: normalize,
    formatSubscriber: formatSubscriber,
    formatInternational: formatInternational,
    formatNational: formatNational,
    formatE164: formatE164,
    search: search,
    normText: normText,
    compare: compare
  };
});
