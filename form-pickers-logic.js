/*
  Target Media — logic for the form pickers on apply.html (no DOM; also runs in Node for tests).
  - Countries + phone numbers: libphonenumber-js (vendor/libphonenumber-max.js, MIT; metadata from Google libphonenumber).
  - Dutch places: nl-places.js (CBS 86312NED, BAG woonplaatsen on 1 January 2026).
*/
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./vendor/libphonenumber-max.js'), require('./nl-places.js'));
  } else {
    root.TMPickers = factory(root.libphonenumber, root.TMPlacesNL);
  }
})(typeof self !== 'undefined' ? self : this, function (L, PLACES) {
  'use strict';

  // ------------------------------------------------------------------ text helpers
  var collators = {};
  function collator(lang) {
    lang = lang || 'nl';
    if (!(lang in collators)) {
      try { collators[lang] = new Intl.Collator(lang, { sensitivity: 'base', numeric: true }); } catch (e) { collators[lang] = null; }
    }
    return collators[lang];
  }
  // lower case, no accents/apostrophes/punctuation, "St." = "Sint": "'s-Hertogenbosch" → "s hertogenbosch"
  function normText(s) {
    return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/[’'`´]/g, '').replace(/[^a-z0-9]+/g, ' ').replace(/\bst\b/g, 'sint').trim();
  }
  // Dutch sorting ignores the article: 's-Gravenhage sorts under G, 't Harde under H
  function sortKey(s) { return String(s).replace(/^(?:'s|'t)[\s-]+/i, ''); }
  function compare(a, b, lang) {
    var c = collator(lang), ka = sortKey(a), kb = sortKey(b);
    return c ? c.compare(ka, kb) : (ka < kb ? -1 : ka > kb ? 1 : 0);
  }
  // Score how well a name matches a query (higher is better, 0 = no match).
  function scoreText(key, q, tokens) {
    if (!key || !q) return 0;
    if (key === q) return 100;
    if (key.indexOf(q) === 0) return 80;
    var words = key.split(' ');
    if (tokens.every(function (t) { return words.some(function (w) { return w.indexOf(t) === 0; }); })) return 60;
    if (key.indexOf(q) !== -1) return 30;
    return 0;
  }

  // ------------------------------------------------------------------ countries
  var EXAMPLES = {};
  'AC40123;AD312345;AE501234567;AF701234567;AG2684641234;AI2642351234;AL672123456;AM77123456;AO923123456;AR91123456789;AS6847331234;AT664123456;AU412345678;AW5601234;AX412345678;AZ401234567;BA61123456;BB2462501234;BD1812345678;BE450001234;BF70123456;BG43012345;BH36001234;BI79561234;BJ0195123456;BL690001234;BM4413701234;BN7123456;BO71234567;BQ3181234;BR11961234567;BS2423591234;BT17123456;BW71123456;BY294911911;BZ6221234;CA5062345678;CC412345678;CD991234567;CF70012345;CG061234567;CH781234567;CI0123456789;CK71234;CL221234567;CM671234567;CN13123456789;CO3211234567;CR83123456;CU51234567;CV9911234;CW95181234;CX412345678;CY96123456;CZ601123456;DE15123456789;DJ77831001;DK34412345;DM7672251234;DO8092345678;DZ551234567;EC991234567;EE51234567;EG1001234567;EH650123456;ER7123456;ES612345678;ET911234567;FI412345678;FJ7012345;FK51234;FM3501234;FO211234;FR612345678;GA06031234;GB7400123456;GD4734031234;GE555123456;GF694201234;GG7781123456;GH231234567;GI57123456;GL221234;GM3012345;GN601123456;GP690001234;GQ222123456;GR6912345678;GT51234567;GU6713001234;GW955012345;GY6091234;HK51234567;HN91234567;HR921234567;HT34101234;HU201234567;ID812345678;IE850123456;IL502345678;IM7924123456;IN8123456789;IO3801234;IQ7912345678;IR9123456789;IS6111234;IT3123456789;JE7797712345;JM8762101234;JO790123456;JP9012345678;KE712123456;KG700123456;KH91234567;KI72001234;KM3212345;KN8697652917;KP1921234567;KR1020000000;KW50012345;KY3453231234;KZ7710009998;LA2023123456;LB71123456;LC7582845678;LI660234567;LK712345678;LR770123456;LS50123456;LT61234567;LU628123456;LV21234567;LY912345678;MA650123456;MC612345678;MD62112345;ME60123456;MF690001234;MG321234567;MH2351234;MK72345678;ML65012345;MM92123456;MN88123456;MO66123456;MP6702345678;MQ696201234;MR22123456;MS6644923456;MT96961234;MU52512345;MV7712345;MW991234567;MX2221234567;MY123456789;MZ821234567;NA811234567;NC751234;NE93123456;NF381234;NG8021234567;NI81234567;NL612345678;NO40612345;NP9841234567;NR5551234;NU8884012;NZ211234567;OM92123456;PA61234567;PE912345678;PF87123456;PG70123456;PH9051234567;PK3012345678;PL512345678;PM551234;PR7872345678;PS599123456;PT912345678;PW6201234;PY961456789;QA33123456;RE692123456;RO712034567;RS601234567;RU9123456789;RW720123456;SA512345678;SB7421234;SC2510123;SD911231234;SE701234567;SG81234567;SH51234;SI31234567;SJ41234567;SK912123456;SL25123456;SM66661212;SN701234567;SO71123456;SR7412345;SS977123456;ST9812345;SV70123456;SX7215205678;SY944567890;SZ76123456;TA8999;TC6492311234;TD63012345;TG90112345;TH812345678;TJ917123456;TK7290;TL77212345;TM66123456;TN20123456;TO7715123;TR5012345678;TT8682911234;TV901234;TW912345678;TZ621234567;UA501234567;UG712345678;US2015550123;UY94231234;UZ912345678;VA3123456789;VC7844301234;VE4121234567;VG2843001234;VI3406421234;VN912345678;VU5912345;WF821234;WS7212345;XK43201234;YE712345678;YT639012345;ZA711234567;ZM955123456;ZW712345678'.split(';').forEach(function (s) { EXAMPLES[s.slice(0, 2)] = s.slice(2); });
  var SUGGESTED = ['NL', 'BE', 'DE'];
  // Everyday names and abbreviations people search for (Dutch and English)
  var COUNTRY_ALIASES = {
    NL: 'holland', GB: 'uk|vk|engeland|england|groot brittannie|great britain|schotland|scotland|wales',
    US: 'usa|vs|amerika|america|verenigde staten', AE: 'uae|vae|emiraten|dubai|abu dhabi', DE: 'duitsland',
    CW: 'curacao', SX: 'sint maarten', BQ: 'bonaire|sint eustatius|saba', KR: 'zuid korea|south korea', CZ: 'tsjechie|czech',
    CH: 'zwitserland|switzerland', TR: 'turkije|turkey|turkiye', RU: 'rusland|russia', CN: 'china'
  };
  var BLOCKED_TYPES = { PAGER: 1, PREMIUM_RATE: 1, VOICEMAIL: 1 };   // not a way to reach the applicant

  function flag(iso) {
    return String.fromCodePoint(0x1F1E6 + iso.charCodeAt(0) - 65, 0x1F1E6 + iso.charCodeAt(1) - 65);
  }
  function regionNames(lang) {
    try { return new Intl.DisplayNames([lang], { type: 'region' }); } catch (e) { return null; }
  }
  var countryCache = {};
  // All countries/territories libphonenumber knows (245), named in the page language, alphabetical.
  function countries(lang) {
    lang = lang || 'en';
    if (countryCache[lang]) return countryCache[lang];
    var dn = regionNames(lang), dnNl = regionNames('nl'), dnEn = regionNames('en');
    var nameOf = function (d, iso) { var n = d && d.of(iso); return n && n !== iso ? n : null; };
    var list = L.getCountries().map(function (iso) {
      var name = nameOf(dn, iso) || nameOf(dnEn, iso) || iso;
      var alt = [nameOf(dnNl, iso), nameOf(dnEn, iso)].filter(function (n) { return n && n !== name; });
      return {
        iso: iso, code: L.getCountryCallingCode(iso), name: name, flag: flag(iso),
        keys: [normText(name)].concat(alt.map(normText), (COUNTRY_ALIASES[iso] || '').split('|').filter(Boolean)),
        isoKey: iso.toLowerCase()
      };
    });
    list.sort(function (a, b) { return compare(a.name, b.name, lang); });
    countryCache[lang] = list;
    return list;
  }
  function country(iso, lang) {
    var list = countries(lang);
    for (var i = 0; i < list.length; i++) if (list[i].iso === iso) return list[i];
    return null;
  }
  // Main country for a calling code (+1 → US, +44 → GB, +7 → RU).
  function mainCountry(callingCode) {
    var m = new L.Metadata();
    var list = m.getCountryCodesForCallingCode ? m.getCountryCodesForCallingCode(String(callingCode)) : null;
    return list && list.length ? list[0] : null;
  }
  function suggested(extraIso) {
    var out = SUGGESTED.slice();
    if (extraIso && out.indexOf(extraIso) === -1 && L.isSupportedCountry(extraIso)) out.push(extraIso);
    return out;
  }
  // Search by name (page language, Dutch or English), ISO code or calling code (31, +31, 0031). null = no query.
  function searchCountries(query, lang) {
    var raw = String(query || '').trim();
    if (!raw) return null;
    var list = countries(lang);
    var digits = raw.replace(/[\s()-]/g, '');
    var m = /^(?:\+|00)?(\d{1,4})$/.exec(digits);
    if (m) {
      var cc = m[1];
      return list.filter(function (c) { return c.code.indexOf(cc) === 0; })
        .map(function (c) { return { country: c, score: c.code === cc ? 100 - (c.iso === mainCountry(cc) ? 0 : 1) : 50 }; })
        .sort(function (a, b) { return b.score - a.score || a.country.code.length - b.country.code.length || compare(a.country.name, b.country.name, lang); })
        .map(function (r) { return r.country; });
    }
    var q = normText(raw), tokens = q.split(' ');
    var out = [];
    list.forEach(function (c) {
      var best = 0;
      c.keys.forEach(function (k, i) { best = Math.max(best, scoreText(k, q, tokens) - (i ? 5 : 0)); });
      if (q.length === 2 && c.isoKey === q) best = Math.max(best, 90);
      if (best) out.push({ country: c, score: best });
    });
    out.sort(function (a, b) { return b.score - a.score || compare(a.country.name, b.country.name, lang); });
    return out.map(function (r) { return r.country; });
  }

  // ------------------------------------------------------------------ phone numbers
  function cleanPhone(raw) {
    return String(raw == null ? '' : raw)
      .replace(/[０-９]/g, function (d) { return String.fromCharCode(d.charCodeAt(0) - 0xFEE0); })   // full-width digits
      .replace(/[  -​  　]/g, ' ').replace(/[‐-―−]/g, '-')
      .replace(/^\s*tel:/i, '').trim();
  }
  function hasBadChars(s) {
    var plus = s.indexOf('+');
    return /[^\d\s+\-./()]/.test(s) || (plus !== -1 && (/[^\s(]/.test(s.slice(0, plus)) || s.indexOf('+', plus + 1) !== -1));
  }
  function isInternational(s) { return /^\(?\s*(\+|00)/.test(s); }
  function asInternational(s) { return '+' + s.replace(/\(\s*0\s*\)/g, ' ').replace(/^\D*(?:\+|00)/, '').replace(/\D/g, ''); }
  function parse(text, iso) {
    try { return L.parsePhoneNumberFromString(text, iso) || null; } catch (e) { return null; }
  }
  function lengthError(text, iso) {
    try { return L.validatePhoneNumberLength(text, iso) || null; } catch (e) { return null; }
  }
  // Part after the calling code, grouped as written internationally: +31 6 12345678 → "6 12345678".
  function remainder(phone) {
    var intl = phone.formatInternational(), prefix = '+' + phone.countryCallingCode;
    return intl.indexOf(prefix) === 0 ? intl.slice(prefix.length).trim() : phone.nationalNumber;
  }
  function formatPartial(iso, digits) {
    var cc = L.getCountryCallingCode(iso), prefix = '+' + cc;
    var out = new L.AsYouType(iso).input(prefix + digits);
    return out.indexOf(prefix) === 0 ? out.slice(prefix.length).trim() : digits;
  }
  // Usual lengths of fixed and mobile numbers (after the country code), for "too short / too long" messages
  function usualLengths(iso) {
    var m = new L.Metadata(); m.selectNumberingPlan(iso);
    var out = [];
    ['FIXED_LINE', 'MOBILE'].forEach(function (t) {
      var type = m.numberingPlan.type && m.numberingPlan.type(t);
      var lens = type && type.possibleLengths && type.possibleLengths();
      (lens || []).forEach(function (n) { if (out.indexOf(n) === -1) out.push(n); });
    });
    return out.length ? out : (m.numberingPlan.possibleLengths() || []);
  }
  function maxDigits(iso) {
    var m = new L.Metadata(); m.selectNumberingPlan(iso);
    var lens = m.numberingPlan.possibleLengths() || [15];
    var np = m.numberingPlan.nationalPrefix ? (m.numberingPlan.nationalPrefix() || '') : '';
    return Math.max.apply(null, lens) + np.length;
  }
  function example(iso) {
    var n = EXAMPLES[iso], p = n && parse(n, iso);
    return p ? { e164: p.number, remainder: remainder(p), international: p.formatInternational() } : null;
  }

  /*
    Read what the person typed for the selected country. Accepts
    +CC…, 00CC…, the part after the country code (6 12345678) and national notation with trunk prefix (06 12345678).
    Returns { valid, e164, iso, remainder, error, international } where error ∈ required|chars|tooShort|tooLong|invalid|blocked.
  */
  function checkPhone(raw, iso) {
    var s = cleanPhone(raw);
    if (!s) return { valid: false, error: 'required', iso: iso };
    if (hasBadChars(s)) return { valid: false, error: 'chars', iso: iso };
    var cc = L.getCountryCallingCode(iso), digits = s.replace(/\D/g, '');
    var intl = isInternational(s);
    var candidates = intl ? [asInternational(s)] : ['+' + cc + digits, s];
    var phone = null;
    for (var i = 0; i < candidates.length && !phone; i++) {
      var p = parse(candidates[i], intl || i === 0 ? undefined : iso);
      if (p && p.isValid()) phone = p;
    }
    if (!phone) {
      if (intl && !leadingCallingCode(s)) return { valid: false, error: digits.length < 4 ? 'tooShort' : 'invalid', iso: iso, international: true };
      var target = intl ? candidates[0] : s, len = lengthError(target, intl ? undefined : iso);
      var p0 = parse(target, intl ? undefined : iso);
      var detected = (p0 && (p0.country || (intl ? mainCountry(p0.countryCallingCode) : null))) || iso;
      var nsn = p0 ? p0.nationalNumber.length : digits.length, usual = usualLengths(detected);
      var err = len === 'TOO_SHORT' || nsn < Math.min.apply(null, usual) ? 'tooShort'
        : len === 'TOO_LONG' || nsn > Math.max.apply(null, usual) ? 'tooLong' : 'invalid';
      return { valid: false, error: err, iso: detected, international: intl };
    }
    var type = phone.getType();
    var res = { valid: true, e164: phone.number, iso: phone.country || iso, remainder: remainder(phone), type: type, international: intl };
    if (type && BLOCKED_TYPES[type]) { res.valid = false; res.error = 'blocked'; }
    return res;
  }
  // Calling code typed so far, once it is complete ("+44 79…" → {code:'44', iso:'GB', rest:'79…'}).
  function leadingCallingCode(raw) {
    var s = cleanPhone(raw);
    if (!isInternational(s)) return null;
    var digits = asInternational(s).slice(1);
    for (var n = 1; n <= 3 && n <= digits.length; n++) {
      var cc = digits.slice(0, n), main = mainCountry(cc);
      if (main) return { code: cc, iso: main, rest: digits.slice(n) };
    }
    return null;
  }

  // ------------------------------------------------------------------ website / Instagram link
  // Optional field. Only real web links: "www.Shop.nl" → "https://www.shop.nl", "instagram.com/shop" →
  // "https://instagram.com/shop". "@shop", plain words, e-mail addresses and other schemes are refused.
  // The Render server applies the same rules.
  var URL_MAX = 300;
  // a public domain name: at least "name.tld", letters-only (or punycode) top-level domain, no IP addresses
  function validHost(host) {
    var labels = String(host).split('.');
    return labels.length >= 2 &&
      labels.every(function (l) { return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(l); }) &&
      /^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/.test(labels[labels.length - 1]);
  }
  function checkUrl(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (!s) return { valid: true, url: '' };
    if (/^@[\w.]+$/.test(s)) return { valid: false, error: 'handle' };
    if (/\s/.test(s) || s.length > URL_MAX) return { valid: false, error: 'invalid' };
    if (/^\/\//.test(s)) s = 'https:' + s;
    else if (!/^[a-z][a-z0-9+.-]*:/i.test(s) || /^[^:/]+:\d/.test(s)) s = 'https://' + s;
    var u;
    try { u = new URL(s); } catch (e) { return { valid: false, error: 'invalid' }; }
    if ((u.protocol !== 'https:' && u.protocol !== 'http:') || u.username || u.password) return { valid: false, error: 'invalid' };
    var host = u.hostname.toLowerCase().replace(/\.$/, '');
    if (!validHost(host)) return { valid: false, error: 'invalid' };
    var rest = u.pathname === '/' && !u.search && !u.hash ? '' : u.pathname + u.search + u.hash;
    return { valid: true, url: u.protocol + '//' + host + (u.port ? ':' + u.port : '') + rest };
  }

  // ------------------------------------------------------------------ e-mail address
  // Format only, no mailbox check: something before the @ and a real domain after it ("naam@bedrijf.nl").
  // The domain is written in lower case. The name must start with a letter, digit or _ (never "=", which
  // Google Sheets would read as a formula). The Render server applies the same rules.
  function checkEmail(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (!s) return { valid: false, error: 'required' };
    var parts = s.split('@');
    if (parts.length === 1) return { valid: false, error: 'noAt' };
    if (parts.length > 2 || /\s/.test(s) || s.length > 254) return { valid: false, error: 'invalid' };
    var local = parts[0], domain = parts[1].toLowerCase().replace(/\.$/, '');
    if (!local || local.length > 64 || !/^[a-z0-9_][a-z0-9!#$%&'*+\/=?^_`{|}~-]*(?:\.[a-z0-9!#$%&'*+\/=?^_`{|}~-]+)*$/i.test(local)) return { valid: false, error: 'invalid' };
    if (!domain || /[\/?#:\[\]\\%]/.test(domain)) return { valid: false, error: 'domain' };
    var host;
    try { host = new URL('http://' + domain).hostname; } catch (e) { host = ''; }
    if (!validHost(host)) return { valid: false, error: 'domain' };
    return { valid: true, email: local + '@' + domain };
  }

  // ------------------------------------------------------------------ Dutch places
  var placeList = null;
  function places() {
    if (placeList) return placeList;
    var provinces = PLACES.provinces;
    var munis = PLACES.municipalities.split(';').map(function (s) {
      var p = s.split('|'); return { name: p[0], province: provinces[Number(p[1])] };
    });
    var counts = {};
    placeList = PLACES.places.split(';').map(function (s) {
      var p = s.split('|'), m = munis[Number(p[1])];
      counts[p[0]] = (counts[p[0]] || 0) + 1;
      var aliases = PLACES.aliases[p[0]] ? PLACES.aliases[p[0]].split('|') : [];
      return { name: p[0], municipality: m.name, province: m.province, key: normText(p[0]), aliases: aliases, aliasKeys: aliases.map(normText), muniKey: normText(m.name) };
    });
    placeList.forEach(function (p, i) { p.shared = counts[p.name] > 1; });
    placeList.sort(function (a, b) { return compare(a.name, b.name, 'nl') || compare(a.municipality, b.municipality, 'nl'); });
    placeList.forEach(function (p, i) { p.index = i; });
    return placeList;
  }
  // Search places by name, other names (Den Haag, Snits) and municipality. null = no query.
  function searchPlaces(query) {
    var q = normText(query);
    if (!q) return null;
    var tokens = q.split(' '), out = [];
    places().forEach(function (p) {
      var score = scoreText(p.key, q, tokens), alias = null;
      p.aliasKeys.forEach(function (k, i) { var s = scoreText(k, q, tokens) - 4; if (s > score) { score = s; alias = p.aliases[i]; } });
      if (!score) { var ms = scoreText(p.muniKey, q, tokens); if (ms >= 60) score = 15; }
      if (score) out.push({ place: p, score: score, alias: alias });
    });
    out.sort(function (a, b) { return b.score - a.score || a.place.index - b.place.index; });
    return out;
  }
  // Exact match of typed text on an official name or other name → the places (several when the name is shared).
  function matchPlace(text) {
    var q = normText(text);
    if (!q) return [];
    return places().filter(function (p) { return p.key === q || p.aliasKeys.indexOf(q) !== -1; });
  }

  return {
    normText: normText, compare: compare,
    countries: countries, country: country, searchCountries: searchCountries, suggested: suggested, mainCountry: mainCountry,
    checkPhone: checkPhone, leadingCallingCode: leadingCallingCode, formatPartial: formatPartial, maxDigits: maxDigits,
    example: example, callingCode: function (iso) { return L.getCountryCallingCode(iso); },
    places: places, searchPlaces: searchPlaces, matchPlace: matchPlace,
    placesSource: PLACES.source, checkUrl: checkUrl, checkEmail: checkEmail
  };
});
