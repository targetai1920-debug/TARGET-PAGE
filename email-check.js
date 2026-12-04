/*
  Target Media — e-mail address checks, shared by apply.html (form-pickers) and the account pages.
  No DOM and no dependencies; also runs in Node for tests. The Render server applies the same format rules.
*/
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TMEmailCheck = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // a public domain name: at least "name.tld", letters-only (or punycode) top-level domain, no IP addresses
  function validHost(host) {
    var labels = String(host).split('.');
    return labels.length >= 2 &&
      labels.every(function (l) { return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(l); }) &&
      /^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/.test(labels[labels.length - 1]);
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

  // "Did you mean …?": a likely typo in a common mail provider's domain ("gmial.com", "hotmail.con",
  // "gmailcom") or in .com/.nl. Returns { email, domain } with the corrected address, or null.
  // Only a suggestion: business domains that merely look alike are never changed without a click.
  var MAIL_DOMAINS = ['gmail.com', 'googlemail.com', 'hotmail.com', 'hotmail.nl', 'outlook.com', 'live.nl', 'live.com',
    'msn.com', 'icloud.com', 'me.com', 'mac.com', 'yahoo.com', 'ziggo.nl', 'kpnmail.nl', 'kpnplanet.nl', 'planet.nl',
    'xs4all.nl', 'home.nl', 'upcmail.nl', 'hetnet.nl', 'casema.nl', 'chello.nl', 'telfort.nl', 'tele2.nl', 'online.nl',
    'zeelandnet.nl', 'quicknet.nl', 'proton.me', 'protonmail.com', 'gmx.com', 'gmx.net', 'aol.com'];
  var ONLY_DOTCOM = { gmail: 1, googlemail: 1, icloud: 1, protonmail: 1 };   // providers without a .nl address
  var TLD_TYPOS = { con: 'com', cmo: 'com', ocm: 'com', comm: 'com', coom: 'com', cpm: 'com', xom: 'com', vom: 'com', cim: 'com', nll: 'nl' };
  // Optimal string alignment distance (a swap of two neighbouring letters counts as one edit).
  function editDistance(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) {
      for (j = 1; j <= b.length; j++) {
        var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1)) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }
  function suggestEmail(raw) {
    var s = String(raw == null ? '' : raw).trim();
    var parts = s.split('@');
    if (parts.length !== 2 || !parts[0] || /\s/.test(s)) return null;
    var typed = parts[1].toLowerCase().replace(/\.+$/, '');
    var domain = typed.replace(/,/g, '.');   // "gmail,com"
    if (MAIL_DOMAINS.indexOf(domain) !== -1) return domain === typed ? null : { email: parts[0] + '@' + domain, domain: domain };
    if (domain.length < 4) return null;
    var best = null, bestScore = 3;
    MAIL_DOMAINS.forEach(function (known) {
      var dist = editDistance(domain, known);
      var allowed = known.length >= 9 ? 2 : 1;
      if (dist <= allowed && dist < bestScore) { best = known; bestScore = dist; }
    });
    if (!best) {
      var dot = domain.lastIndexOf('.');
      var name = dot > 0 ? domain.slice(0, dot) : '', tld = dot > 0 ? domain.slice(dot + 1) : '';
      if (name && ONLY_DOTCOM[name] && tld !== 'com') best = name + '.com';
      else if (name && TLD_TYPOS[tld]) best = name + '.' + TLD_TYPOS[tld];
    }
    if (!best || best === typed) return null;
    return { email: parts[0] + '@' + best, domain: best };
  }
  // Two addresses are the same mailbox for our purposes: compared without spaces and case.
  function sameEmail(a, b) {
    var x = String(a == null ? '' : a).trim().toLowerCase(), y = String(b == null ? '' : b).trim().toLowerCase();
    return !!x && x === y;
  }

  return { validHost: validHost, checkEmail: checkEmail, suggestEmail: suggestEmail, sameEmail: sameEmail };
});
