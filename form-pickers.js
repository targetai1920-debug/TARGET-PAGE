/*
  Target Media — form pickers for apply.html.
  · Phone: <input type="tel" data-phone-intl> gets a country picker (all countries, Netherlands by default),
    validates per country and submits E.164 in a hidden input that takes over the input's `name`.
  · City:  <input data-city-nl> becomes a searchable list of all Dutch places (BAG woonplaatsen);
    the value sent is the official place name.
  · Link:  <input data-url-field> (website / Instagram) accepts only real web links and sends them written out in full.
  · Email: <input data-email-field> accepts only well-formed addresses (name@domain.tld) and offers a one-click fix for
    likely typos in the domain ("gmial.com" → "gmail.com"). <input data-email-confirm="workEmail"> must repeat it.
    Whether the domain can receive mail is checked by the server (showServerError('noMail')).
  Depends on vendor/libphonenumber-max.js, nl-places.js and form-pickers-logic.js. No other dependencies.
*/
(function () {
  'use strict';
  var T = window.TMPickers;
  if (!T) return;

  var I18N = {
    nl: {
      phone: {
        triggerLabel: 'Landcode: {country} {prefix}. Wijzigen',
        dialog: 'Kies je land',
        search: 'Zoek een land of landcode…',
        searchLabel: 'Zoek een land of landcode',
        list: 'Landen',
        groupSuggested: 'Veelgebruikt',
        groupAll: 'Alle landen',
        noResults: 'Geen resultaten gevonden',
        noResultsHint: 'Probeer een andere landnaam of een landcode, zoals +31.',
        count: { one: '1 land', other: '{n} landen' },
        hintIdle: '{country} · bijv. {example}',
        recognized: 'Land herkend: {country} {prefix}',
        selected: '{country} {prefix} gekozen',
        errors: {
          required: 'Vul je telefoonnummer in.',
          chars: 'Gebruik alleen cijfers. Spaties, streepjes en haakjes mogen.',
          tooShort: 'Dit nummer is te kort voor {country} ({prefix}).',
          tooLong: 'Dit nummer is te lang voor {country} ({prefix}).',
          invalid: 'Dit is geen geldig telefoonnummer voor {country} ({prefix}). Controleer het nummer of kies een ander land.',
          blocked: 'Op dit nummer kunnen we je niet bereiken. Gebruik een mobiel of vast nummer.',
          server: 'We konden dit telefoonnummer niet controleren. Kijk het nummer na en probeer het opnieuw.'
        }
      },
      city: {
        list: 'Plaatsen in Nederland',
        toggle: 'Toon alle plaatsen',
        groupAll: 'Alle plaatsen in Nederland ({n})',
        groupResults: 'Plaatsen',
        noResults: 'Geen plaats gevonden',
        noResultsHint: 'Controleer de spelling of probeer een andere schrijfwijze, bijv. Den Haag.',
        more: 'Typ meer letters om de lijst te verkleinen ({n} plaatsen).',
        count: { one: '1 plaats', other: '{n} plaatsen' },
        aka: 'ook: {alias}',
        selected: '{name} gekozen',
        errors: { required: 'Vul je plaats in.', notFound: 'Kies je plaats uit de lijst.' }
      },
      url: {
        errors: {
          invalid: 'Vul een geldige link in, bijvoorbeeld https://www.jouwbedrijf.nl.',
          handle: 'Plak de volledige link naar je profiel, bijvoorbeeld https://instagram.com/jouwbedrijf.',
          server: 'We konden deze link niet controleren. Kijk hem na en probeer het opnieuw.'
        }
      },
      email: {
        errors: {
          required: 'Vul je e-mailadres in.',
          noAt: 'Een e-mailadres heeft een @, bijvoorbeeld naam@bedrijf.nl.',
          domain: 'Controleer het deel na de @, bijvoorbeeld naam@bedrijf.nl.',
          invalid: 'Vul een geldig e-mailadres in, bijvoorbeeld naam@bedrijf.nl.',
          server: 'We konden dit e-mailadres niet controleren. Kijk het na en probeer het opnieuw.',
          noMail: 'Op dit adres kan geen e-mail worden bezorgd. Controleer het deel na de @.'
        },
        suggest: ['Bedoelde je ', '?'],
        suggestUse: 'Gebruik {email}'
      },
      confirm: {
        errors: {
          required: 'Vul je e-mailadres nog een keer in.',
          mismatch: 'Dit is niet hetzelfde e-mailadres als hierboven. Controleer beide.'
        },
        match: 'De e-mailadressen komen overeen.'
      }
    },
    en: {
      phone: {
        triggerLabel: 'Country code: {country} {prefix}. Change',
        dialog: 'Choose your country',
        search: 'Search country or code…',
        searchLabel: 'Search country or code',
        list: 'Countries',
        groupSuggested: 'Suggested',
        groupAll: 'All countries',
        noResults: 'No results found',
        noResultsHint: 'Try another country name or a code such as +31.',
        count: { one: '1 country', other: '{n} countries' },
        hintIdle: '{country} · e.g. {example}',
        recognized: 'Country recognised: {country} {prefix}',
        selected: '{country} {prefix} selected',
        errors: {
          required: 'Please enter your phone number.',
          chars: 'Please use digits only. Spaces, dashes and brackets are fine.',
          tooShort: 'This number is too short for {country} ({prefix}).',
          tooLong: 'This number is too long for {country} ({prefix}).',
          invalid: 'This is not a valid phone number for {country} ({prefix}). Check the number or choose another country.',
          blocked: 'We cannot reach you on this number. Please use a mobile or landline number.',
          server: 'We could not verify this phone number. Please check it and try again.'
        }
      },
      city: {
        list: 'Towns in the Netherlands',
        toggle: 'Show all towns',
        groupAll: 'All towns in the Netherlands ({n})',
        groupResults: 'Towns',
        noResults: 'No town found',
        noResultsHint: 'Check the spelling or try another spelling, e.g. Den Haag.',
        more: 'Keep typing to narrow the list ({n} towns).',
        count: { one: '1 town', other: '{n} towns' },
        aka: 'also: {alias}',
        selected: '{name} selected',
        errors: { required: 'Please enter your town or city.', notFound: 'Please choose your town from the list.' }
      },
      url: {
        errors: {
          invalid: 'Please enter a valid link, for example https://www.yourbusiness.nl.',
          handle: 'Please paste the full link to your profile, for example https://instagram.com/yourbusiness.',
          server: 'We could not verify this link. Please check it and try again.'
        }
      },
      email: {
        errors: {
          required: 'Please enter your email address.',
          noAt: 'An email address needs an @, for example name@business.nl.',
          domain: 'Please check the part after the @, for example name@business.nl.',
          invalid: 'Please enter a valid email address, for example name@business.nl.',
          server: 'We could not verify this email address. Please check it and try again.',
          noMail: 'Email cannot be delivered to this address. Please check the part after the @.'
        },
        suggest: ['Did you mean ', '?'],
        suggestUse: 'Use {email}'
      },
      confirm: {
        errors: {
          required: 'Please type your email address again.',
          mismatch: 'This is not the same email address as above. Please check both.'
        },
        match: 'The email addresses match.'
      }
    }
  };
  var CITY_RESULT_LIMIT = 150;

  // ------------------------------------------------------------------ helpers
  function pickLang(el) {
    var explicit = (el.getAttribute('data-lang') || '').toLowerCase();
    if (I18N[explicit]) return explicit;
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < list.length; i++) {
      var base = String(list[i] || '').toLowerCase().split('-')[0];
      if (I18N[base]) return base;
    }
    var doc = (document.documentElement.lang || 'en').toLowerCase().split('-')[0];
    return I18N[doc] ? doc : 'en';
  }
  function browserRegion() {
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < list.length; i++) {
      var m = /-([a-z]{2})$/i.exec(String(list[i] || ''));
      if (m) return m[1].toUpperCase();
    }
    return null;
  }
  function fill(str, params) {
    return String(str).replace(/\{(\w+)\}/g, function (_, k) { return params && params[k] != null ? params[k] : ''; });
  }
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === 'class') n.className = attrs[k];
      else if (k === 'text') n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    (children || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  var svgCache = {};
  function svg(markup, cls) {
    var key = cls + markup, tpl = svgCache[key];
    if (!tpl) {
      tpl = svgCache[key] = document.createElement('span');
      tpl.className = cls; tpl.setAttribute('aria-hidden', 'true');
      tpl.innerHTML = markup;
    }
    return tpl.cloneNode(true);
  }
  var CHEVRON = '<svg viewBox="0 0 16 16" width="14" height="14" focusable="false"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var SEARCH = '<svg viewBox="0 0 20 20" width="16" height="16" focusable="false"><circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M13.2 13.2L17 17" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  var CHECK = '<svg viewBox="0 0 16 16" width="16" height="16" focusable="false"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  var supportsPopover = typeof HTMLElement !== 'undefined' && Object.prototype.hasOwnProperty.call(HTMLElement.prototype, 'popover');
  var reducedMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function isTouchOnly() { return !!(window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches); }

  // Windows does not draw flag emoji (it shows two letters); fall back to a small ISO code badge there.
  var flagEmoji = (function () {
    try {
      var c = document.createElement('canvas'); c.width = c.height = 24;
      var x = c.getContext('2d');
      x.font = '20px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      x.textBaseline = 'top';
      x.fillText('🇳🇱', 0, 0);
      var d = x.getImageData(0, 0, 24, 24).data;
      for (var i = 0; i < d.length; i += 4) {
        if (d[i + 3] > 100 && (Math.abs(d[i] - d[i + 1]) > 40 || Math.abs(d[i + 1] - d[i + 2]) > 40)) return true;
      }
      return false;
    } catch (e) { return false; }
  })();
  function flagNode(country) {
    return flagEmoji
      ? el('span', { class: 'tmpick-flag', 'aria-hidden': 'true', text: country.flag })
      : el('span', { class: 'tmpick-flag tmpick-flag--code', 'aria-hidden': 'true', text: country.iso });
  }

  function highlight(text, query) {
    var frag = document.createDocumentFragment();
    var q = T.normText(query);
    if (!q || /^[\d\s+()-]+$/.test(query)) { frag.appendChild(document.createTextNode(text)); return frag; }
    // map normalised positions back onto the original string (accents/punctuation are 1:1 or dropped)
    var map = [], norm = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i), c = /[\s\-./]/.test(ch) ? ' ' : T.normText(ch);
      for (var j = 0; j < c.length; j++) { norm += c.charAt(j); map.push(i); }
    }
    var at = norm.indexOf(q);
    if (at === -1) { q = q.split(' ')[0]; at = norm.indexOf(q); }
    if (at === -1 || !q) { frag.appendChild(document.createTextNode(text)); return frag; }
    var start = map[at], end = map[Math.min(at + q.length - 1, map.length - 1)] + 1;
    frag.appendChild(document.createTextNode(text.slice(0, start)));
    frag.appendChild(el('mark', { text: text.slice(start, end) }));
    frag.appendChild(document.createTextNode(text.slice(end)));
    return frag;
  }

  // An error that appears when the user leaves a field is announced politely, a moment later, so it does not
  // talk over the next field. After a failed submit the browser focuses the field and reads it via aria-describedby.
  function announceError(field, msg, show) {
    clearTimeout(field.announceTimer);
    if (show && msg !== field.announced && document.activeElement !== field.input) {
      field.announceTimer = setTimeout(function () { field.live.textContent = msg; }, 500);
    }
    field.announced = show ? msg : '';
  }

  // ------------------------------------------------------------------ shared popup + option list
  var openPopup = null;
  var uid = 0;

  /*
    Popup: a panel in the top layer (Popover API) or, without it, fixed on <body>. Positioned under the anchor,
    flips above when there is no room, keeps wheel/touch scrolling inside, closes on outside press.
    opts: { anchor, insiders: [elements], role, label, className, desktopHeight, onClose(reason) }
  */
  function Popup(opts) {
    var self = this;
    this.opts = opts;
    this.isOpen = false;
    this.panel = el('div', { class: 'tmpick-panel ' + (opts.className || ''), id: opts.id, tabindex: '-1' });
    if (opts.role) this.panel.setAttribute('role', opts.role);
    if (opts.label) this.panel.setAttribute('aria-label', opts.label);
    this.list = el('div', { class: 'tmpick-list', id: opts.id + '-list', role: 'listbox', 'aria-label': opts.listLabel, tabindex: '-1' });
    this.empty = el('div', { class: 'tmpick-empty', hidden: true });
    this.status = el('div', { class: 'tmpick-sr', role: 'status', 'aria-live': 'polite' });
    if (opts.head) this.panel.appendChild(opts.head);
    this.panel.appendChild(this.list);
    this.panel.appendChild(this.empty);
    this.panel.appendChild(this.status);
    if (supportsPopover) {
      this.panel.setAttribute('popover', 'manual');
      opts.anchor.parentNode.insertBefore(this.panel, opts.anchor.nextSibling);   // natural DOM / Tab order
    } else {
      this.panel.classList.add('tmpick-panel--fallback');
      this.panel.hidden = true;
      document.body.appendChild(this.panel);
    }

    this.rows = [];
    this.active = -1;
    this.cache = {};
    this.list.addEventListener('mousedown', function (e) { e.preventDefault(); });   // keep focus in the text field
    this.list.addEventListener('click', function (e) {
      var opt = e.target.closest('[role="option"]');
      if (opt && self.list.contains(opt) && opts.onPick) opts.onPick(Number(opt.getAttribute('data-index')));
    });
    this.list.addEventListener('mousemove', function (e) {
      var opt = e.target.closest('[role="option"]');
      if (opt) { var i = Number(opt.getAttribute('data-index')); if (i !== self.active) self.setActive(i, false); }
    });
    // wheel / trackpad: scroll the list, never the page behind it
    this.panel.addEventListener('wheel', function (e) {
      var list = self.list;
      var dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * list.clientHeight : e.deltaY;
      if (!list.contains(e.target)) { e.preventDefault(); list.scrollTop += dy; return; }
      var atTop = list.scrollTop <= 0, atBottom = Math.ceil(list.scrollTop + list.clientHeight) >= list.scrollHeight;
      if ((dy < 0 && atTop) || (dy > 0 && atBottom)) e.preventDefault();
    }, { passive: false });
    this.panel.addEventListener('touchmove', function (e) {
      if (!self.list.contains(e.target)) e.preventDefault();
    }, { passive: false });

    var isInside = function (e) {
      var path = e.composedPath ? e.composedPath() : [];
      var inside = [self.panel].concat(opts.insiders || []);
      for (var i = 0; i < inside.length; i++) {
        if (path.indexOf(inside[i]) !== -1 || inside[i].contains(e.target)) return true;
      }
      return false;
    };
    // Mouse: a press outside closes. Finger: only a tap outside closes; a swipe just scrolls the page.
    this.onDocPointer = function (e) {
      if (!self.isOpen || isInside(e)) return;
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        self.touchStart = { id: e.pointerId, x: e.clientX, y: e.clientY };
        return;
      }
      self.close('outside');
    };
    this.onDocPointerUp = function (e) {
      var start = self.touchStart;
      self.touchStart = null;
      if (!self.isOpen || !start || start.id !== e.pointerId || isInside(e)) return;
      if (Math.abs(e.clientX - start.x) < 10 && Math.abs(e.clientY - start.y) < 10) self.close('outside');
    };
    this.onDocPointerCancel = function () { self.touchStart = null; };   // the browser took the touch to scroll
    this.onReposition = function () {
      if (!self.isOpen || self.raf) return;
      self.raf = requestAnimationFrame(function () { self.raf = 0; self.position(); });
    };
    // The on-screen keyboard appearing (or a rotation) resizes the visible area: make room again.
    this.onViewportResize = function () {
      if (!self.isOpen) return;
      if (self.makeRoom()) return;
      self.onReposition();
    };
  }
  Popup.prototype.open = function () {
    if (this.isOpen) return;
    if (openPopup && openPopup !== this) openPopup.close('other');
    openPopup = this;
    this.isOpen = true;
    var p = this.panel;
    p.classList.remove('is-open');
    if (supportsPopover) { try { p.showPopover(); } catch (err) { /* already open */ } } else p.hidden = false;
    this.makeRoom();
    this.position();
    void p.offsetWidth;
    p.classList.add('is-open');
    document.addEventListener('pointerdown', this.onDocPointer, true);
    document.addEventListener('pointerup', this.onDocPointerUp, true);
    document.addEventListener('pointercancel', this.onDocPointerCancel, true);
    window.addEventListener('resize', this.onViewportResize);
    window.addEventListener('scroll', this.onReposition, true);
    if (window.visualViewport) {
      visualViewport.addEventListener('resize', this.onViewportResize);
      visualViewport.addEventListener('scroll', this.onReposition);
    }
  };
  Popup.prototype.close = function (reason) {
    if (!this.isOpen) return;
    var self = this, p = this.panel;
    this.isOpen = false;
    if (openPopup === this) openPopup = null;
    document.removeEventListener('pointerdown', this.onDocPointer, true);
    document.removeEventListener('pointerup', this.onDocPointerUp, true);
    document.removeEventListener('pointercancel', this.onDocPointerCancel, true);
    this.touchStart = null;
    window.removeEventListener('resize', this.onViewportResize);
    window.removeEventListener('scroll', this.onReposition, true);
    if (window.visualViewport) {
      visualViewport.removeEventListener('resize', this.onViewportResize);
      visualViewport.removeEventListener('scroll', this.onReposition);
    }
    p.classList.remove('is-open');
    var hide = function () {
      if (self.isOpen) return;
      if (supportsPopover) { try { p.hidePopover(); } catch (err) { /* already closed */ } } else p.hidden = true;
    };
    if (reducedMotion) hide(); else setTimeout(hide, 140);
    if (this.opts.onClose) this.opts.onClose(reason);
  };
  function visibleArea() {
    var vv = window.visualViewport;
    return {
      top: vv ? vv.offsetTop : 0, left: vv ? vv.offsetLeft : 0,
      height: vv ? vv.height : window.innerHeight, width: vv ? vv.width : document.documentElement.clientWidth
    };
  }
  /*
    Phones: the list always opens under its field. With the keyboard up there is little room left under the
    field, so scroll the page until the field (with its label) sits just under the top of what is visible.
    Returns true when it scrolled (the scroll event then repositions the panel).
  */
  Popup.prototype.makeRoom = function () {
    var v = visibleArea();
    if (v.width >= 640) return false;
    var anchor = this.opts.anchor, r = anchor.getBoundingClientRect();
    var need = Math.min(300, Math.max(200, Math.round(v.height * 0.5)));
    if (v.top + v.height - r.bottom - 14 >= need) return false;
    var field = anchor.closest ? anchor.closest('.field') : null;
    var top = field ? Math.min(field.getBoundingClientRect().top, r.top) : r.top;
    var cover = 0;   // a fixed bar at the top of the page that is visible right now
    var nav = document.querySelector('.nav-wrap');
    if (nav && getComputedStyle(nav).position === 'fixed') cover = Math.max(0, nav.getBoundingClientRect().bottom - v.top);
    var delta = Math.round(top - (v.top + cover + 10));
    if (delta < 8) return false;
    // Jump, don't glide: the page has scroll-behavior: smooth, and a gliding scroll would place the list
    // with the old geometry first (above the field) and be cut short when the keyboard opens.
    var root = document.documentElement, was = root.style.scrollBehavior, before = window.scrollY;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(window.scrollX, before + delta);
    root.style.scrollBehavior = was;
    return window.scrollY !== before;
  };
  Popup.prototype.position = function () {
    var p = this.panel, r = this.opts.anchor.getBoundingClientRect();
    var vv = window.visualViewport;
    var vTop = vv ? vv.offsetTop : 0, vLeft = vv ? vv.offsetLeft : 0;
    var vH = vv ? vv.height : window.innerHeight, vW = vv ? vv.width : document.documentElement.clientWidth;
    var margin = 8, gap = 6, small = vW < 640;
    var desired = small ? Math.round(Math.min(440, Math.max(260, vH * 0.6))) : (this.opts.desktopHeight || 360);
    var below = vTop + vH - r.bottom - gap - margin;
    var above = r.top - vTop - gap - margin;
    // Phones: under the field unless there is really no room (makeRoom() normally provides it).
    var up = small ? below < 150 && above > below : below < Math.min(desired, 260) && above > below;
    var maxH = Math.max(150, Math.min(desired, up ? above : below));
    var width = Math.min(Math.max(r.width, small ? 0 : (this.opts.minWidth || 320)), vW - margin * 2);
    var left = Math.min(Math.max(r.left, vLeft + margin), vLeft + vW - margin - width);
    p.style.width = width + 'px';
    p.style.maxHeight = maxH + 'px';
    p.style.left = left + 'px';
    p.setAttribute('data-side', up ? 'top' : 'bottom');
    var h = Math.min(p.offsetHeight || maxH, maxH);
    p.style.top = (up ? r.top - gap - h : r.bottom + gap) + 'px';
  };
  /*
    groups: [{ key, label, items: [{ name, sub, badge, flag, selected, data, aria }] }] or a function returning them.
    opts.cacheKey: keep the built rows and reuse them next time (the full lists are long: 245 countries, 2,502 towns);
    opts.isSelected(data, row): refreshes aria-selected on reused rows.
  */
  Popup.prototype.render = function (groups, query, controller, opts) {
    opts = opts || {};
    var list = this.list;
    this.controller = controller;
    if (this.active !== -1 && this.rows[this.active]) this.rows[this.active].el.classList.remove('is-active');
    this.active = -1;
    controller.removeAttribute('aria-activedescendant');
    var built = opts.cacheKey && this.cache[opts.cacheKey];
    if (!built) {
      built = this.build(typeof groups === 'function' ? groups() : groups, query);
      if (opts.cacheKey) this.cache[opts.cacheKey] = built;
    } else if (opts.isSelected) {
      built.rows.forEach(function (r) {
        var s = opts.isSelected(r.data, r) ? 'true' : 'false';
        if (r.el.getAttribute('aria-selected') !== s) r.el.setAttribute('aria-selected', s);
      });
    }
    list.textContent = '';
    built.nodes.forEach(function (n) { list.appendChild(n); });
    this.rows = built.rows;
    this.empty.hidden = this.rows.length !== 0;
    list.hidden = this.rows.length === 0;
    list.scrollTop = 0;
    if (this.isOpen) this.position();
  };
  Popup.prototype.build = function (groups, query) {
    var self = this, rows = [], nodes = [];
    groups.forEach(function (g) {
      if (!g.items.length) return;
      var gid = self.opts.id + '-g-' + g.key;
      var group = el('div', { class: 'tmpick-group', role: 'group', 'aria-labelledby': gid });
      group.appendChild(el('div', { class: 'tmpick-group-label', id: gid, role: 'presentation', text: g.label }));
      g.items.forEach(function (item) {
        var index = rows.length;
        var opt = el('div', {
          class: 'tmpick-opt', role: 'option', id: self.opts.id + '-o-' + index, 'data-index': String(index),
          'aria-selected': item.selected ? 'true' : 'false', 'aria-label': item.aria || null
        });
        if (item.flag) opt.appendChild(flagNode(item.flag));
        var name = el('span', { class: 'tmpick-opt-name' });
        name.appendChild(highlight(item.name, query || ''));
        var text = el('span', { class: 'tmpick-opt-text' }, [name]);
        if (item.sub) text.appendChild(el('span', { class: 'tmpick-opt-sub', text: item.sub }));
        opt.appendChild(text);
        if (item.badge) opt.appendChild(el('span', { class: 'tmpick-opt-code', text: item.badge }));
        opt.appendChild(svg(CHECK, 'tmpick-opt-check'));
        group.appendChild(opt);
        rows.push({ el: opt, data: item.data, group: g.key });
      });
      nodes.push(group);
    });
    if (groups.note) nodes.push(el('div', { class: 'tmpick-note', text: groups.note }));
    return { nodes: nodes, rows: rows };
  };
  Popup.prototype.setActive = function (i, scroll, align) {
    if (this.active !== -1 && this.rows[this.active]) this.rows[this.active].el.classList.remove('is-active');
    this.active = i;
    var row = this.rows[i], c = this.controller;
    if (!row) { if (c) c.removeAttribute('aria-activedescendant'); return; }
    row.el.classList.add('is-active');
    if (c) c.setAttribute('aria-activedescendant', row.el.id);
    if (scroll) {
      var list = this.list, top = row.el.offsetTop, h = row.el.offsetHeight;
      var label = row.el.parentNode.querySelector('.tmpick-group-label');
      var stickyH = label ? label.offsetHeight : 0;
      if (align === 'center') list.scrollTop = top - (list.clientHeight - h) / 2;
      else if (top - stickyH < list.scrollTop) list.scrollTop = top - stickyH - 4;
      else if (top + h > list.scrollTop + list.clientHeight) list.scrollTop = top + h - list.clientHeight + 4;
    }
  };
  Popup.prototype.selectedIndex = function () {
    var sel = this.list.querySelector('[aria-selected="true"]');
    return sel ? Number(sel.getAttribute('data-index')) : -1;
  };
  // Arrow keys, Page Up/Down, Home/End (with Ctrl inside a text box). Returns true when handled.
  Popup.prototype.navigate = function (e, inTextBox) {
    var n = this.rows.length, a = this.active;
    switch (e.key) {
      case 'ArrowDown': this.setActive(n ? Math.min(n - 1, a + 1) : -1, true); return true;
      case 'ArrowUp': this.setActive(n ? Math.max(0, a - 1) : -1, true); return true;
      case 'PageDown': this.setActive(n ? Math.min(n - 1, a + 8) : -1, true); return true;
      case 'PageUp': this.setActive(n ? Math.max(0, a - 8) : -1, true); return true;
      case 'Home': if (inTextBox && !e.ctrlKey) return false; this.setActive(n ? 0 : -1, true); return true;
      case 'End': if (inTextBox && !e.ctrlKey) return false; this.setActive(n ? n - 1 : -1, true); return true;
    }
    return false;
  };

  // ================================================================== phone field (country picker)
  function PhoneField(input) {
    this.input = input;
    this.id = 'tmphone' + (++uid);
    this.lang = pickLang(input);
    this.t = I18N[this.lang].phone;
    this.iso = (input.getAttribute('data-default-country') || 'NL').toUpperCase();
    this.touched = false;
    this.serverError = false;
    this.build();
    this.bind();
    this.setCountry(this.iso, { silent: true });
    if (input.value) this.applyFull(input.value, { silent: true });
    this.update();
  }

  PhoneField.prototype.build = function () {
    var t = this.t, input = this.input, id = this.id;
    var field = input.closest('.field') || input.parentNode;
    field.classList.add('tmphone-field');

    this.hidden = el('input', { type: 'hidden', name: input.getAttribute('name') || 'phone', class: 'tmphone-value' });
    input.removeAttribute('name');
    input.setAttribute('type', 'tel');
    input.setAttribute('inputmode', 'tel');
    input.setAttribute('autocomplete', 'tel');
    input.setAttribute('maxlength', '26');
    input.setAttribute('enterkeyhint', 'next');
    input.classList.add('tmphone-input');

    this.flagSlot = el('span', { class: 'tmphone-flag-slot' });
    this.codeLabel = el('span', { class: 'tmphone-trigger-code' });
    this.trigger = el('button', {
      type: 'button', class: 'tmphone-trigger', id: id + '-trigger',
      'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-controls': id + '-panel'
    }, [this.flagSlot, this.codeLabel, svg(CHEVRON, 'tmpick-chevron')]);

    this.control = el('div', { class: 'tmphone-control tmpick-control' });
    input.parentNode.insertBefore(this.control, input);
    this.control.appendChild(this.trigger);
    this.control.appendChild(input);
    this.control.parentNode.insertBefore(this.hidden, this.control.nextSibling);

    this.hint = el('p', { class: 'tmpick-hint', id: id + '-hint' });
    this.hidden.parentNode.insertBefore(this.hint, this.hidden.nextSibling);
    var describedBy = (input.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
    describedBy.push(this.hint.id);
    input.setAttribute('aria-describedby', describedBy.join(' '));
    this.live = el('span', { class: 'tmpick-sr', 'aria-live': 'polite' });
    this.hint.parentNode.insertBefore(this.live, this.hint.nextSibling);

    this.search = el('input', {
      type: 'text', class: 'tmpick-search-input', id: id + '-search', placeholder: t.search,
      'aria-label': t.searchLabel, role: 'combobox', 'aria-expanded': 'true', 'aria-controls': id + '-panel-list',
      'aria-autocomplete': 'list', autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off',
      spellcheck: 'false', enterkeyhint: 'search'
    });
    var head = el('div', { class: 'tmpick-head' }, [el('div', { class: 'tmpick-search' }, [svg(SEARCH, 'tmpick-search-icon'), this.search])]);
    var self = this;
    this.popup = new Popup({
      id: id + '-panel', anchor: this.control, insiders: [this.trigger], role: 'dialog', label: t.dialog,
      listLabel: t.list, head: head, className: 'tmphone-panel', minWidth: 340,
      onPick: function (i) { self.choose(i); },
      onClose: function () {
        self.trigger.setAttribute('aria-expanded', 'false');
        self.control.classList.remove('is-picking');
        self.search.removeAttribute('aria-activedescendant');
      }
    });
    this.popup.empty.appendChild(el('strong', { text: t.noResults }));
    this.popup.empty.appendChild(el('span', { text: t.noResultsHint }));
    this.panel = this.popup.panel;
  };

  PhoneField.prototype.bind = function () {
    var self = this, popup = this.popup;
    this.trigger.addEventListener('click', function () { popup.isOpen ? self.closePanel(self.trigger) : self.openPanel(); });
    this.trigger.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!popup.isOpen) self.openPanel(); }
    });
    this.search.addEventListener('input', function () { self.render(); });
    this.search.addEventListener('keydown', function (e) { self.onPanelKey(e, true); });
    this.panel.addEventListener('keydown', function (e) {
      if (e.target === self.search) return;
      self.onPanelKey(e, false);
    });
    this.panel.addEventListener('focusout', function (e) {
      var to = e.relatedTarget;
      if (popup.isOpen && to && !self.panel.contains(to) && to !== self.trigger) self.closePanel();
    });

    var input = this.input;
    input.addEventListener('paste', function (e) {
      var text = (e.clipboardData || window.clipboardData);
      text = text && text.getData ? text.getData('text') : '';
      if (!text) return;
      e.preventDefault();
      var v = input.value, s = input.selectionStart, en = input.selectionEnd;
      if (s == null) { s = v.length; en = v.length; }
      self.applyFull(v.slice(0, s) + text + v.slice(en));
      self.touched = true;
      self.update();
    });
    input.addEventListener('input', function (e) { self.onInput(e); });
    // native constraint validation (submit click, reportValidity) runs before the submit handler: show the inline error too
    input.addEventListener('invalid', function () { self.touched = true; self.forceRequired = true; self.update(); });
    input.addEventListener('blur', function () {
      if (input.value.trim()) self.touched = true;
      self.applyFull(input.value, { silent: true });
      self.update();
    });
  };

  PhoneField.prototype.openPanel = function () {
    this.search.value = '';
    this.render();
    this.trigger.setAttribute('aria-expanded', 'true');
    this.control.classList.add('is-picking');
    this.popup.open();
    var sel = this.popup.selectedIndex();
    this.popup.setActive(sel !== -1 ? sel : 0, true, 'center');
    if (isTouchOnly()) this.panel.focus({ preventScroll: true });     // no on-screen keyboard until the search box is tapped
    else this.search.focus({ preventScroll: true });
  };
  PhoneField.prototype.closePanel = function (focusTarget) {
    this.popup.close('user');
    if (focusTarget) focusTarget.focus({ preventScroll: true });
  };

  PhoneField.prototype.render = function () {
    var self = this, t = this.t, q = this.search.value;
    var results = T.searchCountries(q, this.lang);
    var item = function (c) {
      return { name: c.name, badge: '+' + c.code, flag: c, selected: c.iso === self.iso, data: c, aria: c.name + ', +' + c.code };
    };
    if (results === null) {
      var suggested = T.suggested(browserRegion());
      if (suggested.indexOf(this.iso) === -1) suggested.push(this.iso);
      // the selected country is marked once: in "Suggested" (which always contains it)
      this.popup.render(function () {
        var groups = [
          { key: 's', label: t.groupSuggested, items: suggested.map(function (iso) { return item(T.country(iso, self.lang)); }).filter(function (i) { return i.data; }) },
          { key: 'a', label: t.groupAll, items: T.countries(self.lang).map(item) }
        ];
        groups[1].items.forEach(function (i) { i.selected = false; });
        return groups;
      }, '', this.search, {
        cacheKey: 'all:' + suggested.join(','),
        isSelected: function (c, row) { return row.group === 's' && c.iso === self.iso; }
      });
      this.popup.status.textContent = '';
    } else {
      this.popup.render([{ key: 'r', label: t.groupAll, items: results.map(item) }], q, this.search);
      this.popup.status.textContent = results.length ? fill(results.length === 1 ? t.count.one : t.count.other, { n: results.length }) : t.noResults;
    }
    if (results !== null && this.popup.rows.length) this.popup.setActive(0, true);
  };

  PhoneField.prototype.onPanelKey = function (e, inSearch) {
    if (this.popup.navigate(e, inSearch)) { e.preventDefault(); return; }
    switch (e.key) {
      case 'Enter': e.preventDefault(); if (this.popup.active > -1) this.choose(this.popup.active); break;   // never submits the form
      case 'Escape': e.preventDefault(); e.stopPropagation(); this.closePanel(this.trigger); break;
      case 'Tab': e.preventDefault(); this.closePanel(e.shiftKey ? this.trigger : this.input); break;
    }
  };

  PhoneField.prototype.choose = function (i) {
    var row = this.popup.rows[i];
    if (!row) return;
    var digitsBefore = this.input.value;
    this.setCountry(row.data.iso, { announce: 'selected' });
    this.closePanel(this.input);
    if (digitsBefore) this.applyFull(digitsBefore, { silent: true });
    this.update();
  };

  PhoneField.prototype.setCountry = function (iso, opts) {
    opts = opts || {};
    var c = T.country(iso, this.lang);
    if (!c) return;
    this.iso = iso;
    this.country = c;
    this.flagSlot.textContent = '';
    this.flagSlot.appendChild(flagNode(c));
    this.codeLabel.textContent = '+' + c.code;
    this.trigger.setAttribute('aria-label', fill(this.t.triggerLabel, { country: c.name, prefix: '+' + c.code }));
    this.trigger.title = c.name + ' (+' + c.code + ')';
    var ex = T.example(iso);
    this.example = ex;
    this.input.setAttribute('placeholder', ex ? ex.remainder : '');
    if (opts.announce && !opts.silent) this.live.textContent = fill(this.t[opts.announce], { country: c.name, prefix: '+' + c.code });
  };

  PhoneField.prototype.setValue = function (v, caretEnd, caretDigits) {
    var input = this.input;
    if (input.value !== v) input.value = v;
    if (document.activeElement !== input) return;
    var pos = v.length;
    if (!caretEnd && caretDigits != null) {
      pos = 0;
      for (var seen = 0; pos < v.length && seen < caretDigits; pos++) if (/\d/.test(v.charAt(pos))) seen++;
    }
    try { input.setSelectionRange(pos, pos); } catch (err) { /* not focusable */ }
  };

  // Full interpretation (paste, autofill, blur, country change): may switch the country and reformat.
  PhoneField.prototype.applyFull = function (raw, opts) {
    opts = opts || {};
    var r = T.checkPhone(raw, this.iso);
    if (r.remainder) {
      if (r.iso !== this.iso) this.setCountry(r.iso, { announce: 'recognized', silent: opts.silent });
      this.setValue(r.remainder, true);
      return;
    }
    var lead = T.leadingCallingCode(raw);   // "+32 470 12" (incomplete): still take the country and drop the prefix
    if (lead) {
      if (T.callingCode(this.iso) !== lead.code) this.setCountry(lead.iso, { announce: 'recognized', silent: opts.silent });
      this.setValue(lead.rest ? T.formatPartial(this.iso, lead.rest) : '', true);
    }
  };

  // While typing: take over a +CC / 00CC prefix as soon as it is complete, group plain digits as you type.
  PhoneField.prototype.onInput = function (e) {
    var input = this.input, raw = input.value;
    var inserted = e && e.data != null ? String(e.data) : null;
    var bulk = !e || !e.inputType || e.inputType === 'insertReplacementText' || e.inputType === 'insertFromPaste' ||
      e.inputType === 'insertFromDrop' || (inserted && inserted.length > 1);
    this.serverError = false;
    if (bulk) { this.applyFull(raw); this.touched = this.touched || !!raw.trim(); this.update(); return; }
    var isDelete = /^delete/.test(e.inputType || '');
    var cleaned = raw.trim();

    if (/^\(?\s*(\+|00)/.test(cleaned)) {
      var lead = !isDelete && T.leadingCallingCode(raw);
      if (lead && lead.rest.length) {
        if (T.callingCode(this.iso) !== lead.code) this.setCountry(lead.iso, { announce: 'recognized' });
        this.setValue(T.formatPartial(this.iso, lead.rest), true);
      }
      this.update();
      return;
    }
    if (/^[0(]/.test(cleaned) || /[^\d\s]/.test(cleaned)) { this.update(); return; }   // national notation: read on blur

    var digits = raw.replace(/\D/g, ''), max = T.maxDigits(this.iso);
    if (digits.length > max) digits = digits.slice(0, max);
    var caret = input.selectionStart == null ? raw.length : input.selectionStart;
    var digitsBefore = raw.slice(0, caret).replace(/\D/g, '').length;
    var atEnd = caret >= raw.length;
    this.setValue(isDelete && !atEnd ? raw : T.formatPartial(this.iso, digits), atEnd, Math.min(digitsBefore, digits.length));
    this.update();
  };

  PhoneField.prototype.message = function (r) {
    var c = T.country(r.iso || this.iso, this.lang) || this.country;
    return fill(this.t.errors[r.error] || this.t.errors.invalid, { country: c.name, prefix: '+' + c.code });
  };

  // Refresh hidden value, hint, validity. Errors become visible once the field was left or submitted.
  PhoneField.prototype.update = function () {
    var r = T.checkPhone(this.input.value, this.iso), t = this.t;
    var hint = this.hint, input = this.input, field = this.control;
    this.hidden.value = r.valid ? r.e164 : '';
    var msg = r.valid ? '' : this.message(r);
    if (this.serverError) msg = t.errors.server;
    input.setCustomValidity(msg);
    var showError = !!msg && (this.touched || this.serverError) && !(r.error === 'required' && !this.forceRequired);
    field.classList.toggle('is-invalid', showError);
    field.classList.toggle('is-valid', r.valid && !this.serverError);
    input.setAttribute('aria-invalid', showError ? 'true' : 'false');
    hint.classList.toggle('is-error', showError);
    hint.classList.toggle('is-valid', r.valid && !this.serverError);
    announceError(this, msg, showError);
    var c = this.country;
    if (showError) hint.textContent = msg;
    else if (r.valid) hint.textContent = '✓ +' + c.code + ' ' + r.remainder + ' · ' + c.name;
    else hint.textContent = fill(t.hintIdle, { country: c.name, example: this.example ? this.example.international : '+' + c.code });
    return r;
  };

  PhoneField.prototype.validate = function (opts) {
    if (opts && opts.show) { this.touched = true; this.forceRequired = true; }
    this.applyFull(this.input.value, { silent: true });
    return this.update().valid;
  };
  PhoneField.prototype.showServerError = function () {
    this.serverError = true; this.touched = true;
    this.update();
    this.input.focus();
  };
  Object.defineProperty(PhoneField.prototype, 'value', { get: function () { return this.hidden.value; } });
  Object.defineProperty(PhoneField.prototype, 'countryCode', { get: function () { return this.iso; } });

  // ================================================================== city field (Dutch places)
  function CityField(input) {
    this.input = input;
    this.id = 'tmcity' + (++uid);
    this.lang = pickLang(input);
    this.t = I18N[this.lang].city;
    this.touched = false;
    this.selected = null;
    this.build();
    this.bind();
    if (input.value) this.commit({ silent: true });
    this.update();
    var self = this;
    var idle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 1500); };
    idle(function () { if (!self.popup.isOpen && !self.popup.cache.all) self.render(''); }, { timeout: 4000 });
  }

  CityField.prototype.build = function () {
    var t = this.t, input = this.input, id = this.id;
    var field = input.closest('.field') || input.parentNode;
    field.classList.add('tmcity-field');
    input.classList.add('tmcity-input');
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', id + '-panel-list');
    input.setAttribute('autocapitalize', 'words');
    input.setAttribute('spellcheck', 'false');
    input.setAttribute('maxlength', '80');

    this.toggle = el('button', {
      type: 'button', class: 'tmcity-toggle', tabindex: '-1', 'aria-label': t.toggle, title: t.toggle,
      'aria-controls': id + '-panel-list', 'aria-expanded': 'false'
    }, [svg(CHEVRON, 'tmpick-chevron')]);
    this.control = el('div', { class: 'tmcity-control tmpick-control' });
    input.parentNode.insertBefore(this.control, input);
    this.control.appendChild(input);
    this.control.appendChild(this.toggle);

    this.hint = el('p', { class: 'tmpick-hint tmcity-hint', id: id + '-hint', hidden: true });
    this.control.parentNode.insertBefore(this.hint, this.control.nextSibling);
    var describedBy = (input.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
    describedBy.push(this.hint.id);
    input.setAttribute('aria-describedby', describedBy.join(' '));
    this.live = el('span', { class: 'tmpick-sr', 'aria-live': 'polite' });
    this.hint.parentNode.insertBefore(this.live, this.hint.nextSibling);

    var self = this;
    this.popup = new Popup({
      id: id + '-panel', anchor: this.control, insiders: [this.control], listLabel: t.list,
      className: 'tmcity-panel', minWidth: 300, desktopHeight: 340,
      onPick: function (i) { self.choose(i); },
      onClose: function () {
        input.setAttribute('aria-expanded', 'false');
        self.toggle.setAttribute('aria-expanded', 'false');
        input.removeAttribute('aria-activedescendant');
        self.control.classList.remove('is-picking');
      }
    });
    this.popup.empty.appendChild(el('strong', { text: t.noResults }));
    this.popup.empty.appendChild(el('span', { text: t.noResultsHint }));
    this.panel = this.popup.panel;
  };

  CityField.prototype.bind = function () {
    var self = this, input = this.input, popup = this.popup;
    input.addEventListener('input', function (e) {
      self.selected = null;
      var bulk = !e.inputType || e.inputType === 'insertReplacementText';   // browser autofill
      if (bulk) { self.commit({ silent: true }); self.touched = true; self.update(); return; }
      self.openList();
      self.update();
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' && e.altKey) { e.preventDefault(); self.openList(); return; }
      if (!popup.isOpen) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); self.openList(true); }
        return;
      }
      if (popup.navigate(e, true)) { e.preventDefault(); return; }
      if (e.key === 'Enter') {
        if (popup.active > -1) { e.preventDefault(); self.choose(popup.active); }
      } else if (e.key === 'Escape') {
        e.preventDefault(); e.stopPropagation(); popup.close('escape');
      } else if (e.key === 'Tab') {
        popup.close('tab');
      }
    });
    input.addEventListener('click', function () { if (!popup.isOpen && !isTouchOnly()) self.openList(true); });
    this.toggle.addEventListener('mousedown', function (e) { e.preventDefault(); });
    this.toggle.addEventListener('click', function () {
      if (popup.isOpen) popup.close('toggle');
      else { self.openList(true); if (!isTouchOnly()) input.focus({ preventScroll: true }); }
    });
    input.addEventListener('blur', function () {
      setTimeout(function () {
        if (document.activeElement === input || self.panel.contains(document.activeElement)) return;
        popup.close('blur');
        if (input.value.trim()) self.touched = true;
        self.commit({ silent: true });
        self.update();
      }, 0);
    });
    input.addEventListener('invalid', function () { self.touched = true; self.forceRequired = true; self.update(); });
  };

  // showAll: list every place (focus/arrow/toggle); otherwise filter on what was typed
  CityField.prototype.openList = function (showAll) {
    var q = showAll && this.selected ? '' : this.input.value;
    this.render(q);
    this.input.setAttribute('aria-expanded', 'true');
    this.toggle.setAttribute('aria-expanded', 'true');
    this.control.classList.add('is-picking');
    this.popup.open();
    var sel = this.popup.selectedIndex();
    if (sel !== -1) this.popup.setActive(sel, true, 'center');
    else if (q && this.popup.rows.length) this.popup.setActive(0, true);
  };

  CityField.prototype.render = function (q) {
    var t = this.t, self = this, results = T.searchPlaces(q);
    var cur = this.selected;
    var item = function (p, alias) {
      var sub = p.municipality === p.name ? p.province : p.municipality + ', ' + p.province;
      if (alias) sub = fill(t.aka, { alias: alias }) + ' · ' + sub;
      return { name: p.name, sub: sub, data: p, selected: !!cur && cur === p, aria: p.name + ', ' + sub };
    };
    if (results === null) {
      this.popup.render(function () {
        var all = T.places();
        return [{ key: 'a', label: fill(t.groupAll, { n: all.length.toLocaleString(self.lang === 'nl' ? 'nl-NL' : 'en-GB') }), items: all.map(function (p) { return item(p); }) }];
      }, '', this.input, { cacheKey: 'all', isSelected: function (p) { return p === self.selected; } });
      this.popup.status.textContent = '';
    } else {
      var shown = results.slice(0, CITY_RESULT_LIMIT);
      var groups = [{ key: 'r', label: t.groupResults, items: shown.map(function (r) { return item(r.place, r.alias); }) }];
      if (results.length > CITY_RESULT_LIMIT) groups.note = fill(t.more, { n: results.length });
      this.popup.render(groups, q, this.input);
      this.popup.status.textContent = results.length ? fill(results.length === 1 ? t.count.one : t.count.other, { n: results.length }) : t.noResults;
    }
  };

  CityField.prototype.choose = function (i) {
    var row = this.popup.rows[i];
    if (!row) return;
    this.selected = row.data;
    this.input.value = row.data.name;
    this.popup.close('pick');
    this.touched = true;
    this.live.textContent = fill(this.t.selected, { name: row.data.name });
    if (document.activeElement !== this.input && !isTouchOnly()) this.input.focus({ preventScroll: true });
    this.update();
  };

  // Typed without picking: accept an exact name/other name, or the only place that matches; write the official name.
  CityField.prototype.commit = function () {
    var v = this.input.value.trim();
    if (!v) { this.selected = null; return; }
    if (this.selected && this.selected.name === v) return;
    var exact = T.matchPlace(v);
    var pick = exact.length ? exact[0] : null;
    if (!pick) {
      var res = T.searchPlaces(v);
      if (res && res.length === 1) pick = res[0].place;
    }
    if (pick) { this.selected = pick; this.input.value = pick.name; }
  };

  CityField.prototype.update = function () {
    var v = this.input.value.trim(), t = this.t;
    var error = !v ? 'required' : (this.selected && this.selected.name === v ? null : (T.matchPlace(v).length ? null : 'notFound'));
    var msg = error ? t.errors[error] : '';
    this.input.setCustomValidity(msg);
    var showError = !!msg && this.touched && !(error === 'required' && !this.forceRequired) && !this.popup.isOpen;
    this.control.classList.toggle('is-invalid', showError);
    this.input.setAttribute('aria-invalid', showError ? 'true' : 'false');
    this.hint.hidden = !showError;
    this.hint.textContent = showError ? msg : '';
    this.hint.classList.toggle('is-error', showError);
    announceError(this, msg, showError);
    return !error;
  };

  CityField.prototype.validate = function (opts) {
    if (opts && opts.show) { this.touched = true; this.forceRequired = true; }
    this.popup.close('validate');
    this.commit();
    return this.update();
  };
  Object.defineProperty(CityField.prototype, 'value', { get: function () { return this.input.value.trim(); } });
  Object.defineProperty(CityField.prototype, 'place', { get: function () { return this.selected; } });

  // ================================================================== checked text fields: website link, e-mail
  // <input data-url-field>: optional; when filled it must be a real web link, written out in full on leaving the field
  //   ("www.shop.nl" → "https://www.shop.nl"), which is the value that is sent.
  // <input data-email-field>: required; format check only (name@domain.tld), no mailbox verification.
  var TEXT_KINDS = {
    url: { check: function (v) { return T.checkUrl(v); }, out: 'url', attrs: { type: 'url', inputmode: 'url', autocomplete: 'url', maxlength: '300' } },
    email: { check: function (v) { return T.checkEmail(v); }, out: 'email', attrs: { type: 'email', inputmode: 'email', autocomplete: 'email', maxlength: '254' } }
  };
  function TextField(input, kind) {
    var k = TEXT_KINDS[kind];
    this.k = k;
    this.input = input;
    this.id = 'tm' + kind + (++uid);
    this.t = I18N[pickLang(input)][kind];
    this.touched = false;
    this.forceRequired = false;
    this.serverError = false;
    for (var a in k.attrs) input.setAttribute(a, k.attrs[a]);
    input.setAttribute('autocapitalize', 'none');
    input.setAttribute('spellcheck', 'false');
    input.classList.add('tmtext-input', 'tm' + kind + '-input');
    this.hint = el('p', { class: 'tmpick-hint tm' + kind + '-hint', id: this.id + '-hint', hidden: true });
    input.parentNode.insertBefore(this.hint, input.nextSibling);
    var describedBy = (input.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
    describedBy.push(this.hint.id);
    input.setAttribute('aria-describedby', describedBy.join(' '));
    this.live = el('span', { class: 'tmpick-sr', 'aria-live': 'polite' });
    this.hint.parentNode.insertBefore(this.live, this.hint.nextSibling);
    var self = this;
    if (kind === 'email') this.buildSuggestion();
    input.addEventListener('input', function () { self.serverError = false; self.serverKind = ''; self.hideSuggestion(); self.update(); });
    input.addEventListener('blur', function () {
      if (input.value.trim()) self.touched = true;
      self.commit();
      self.update();
      self.offerSuggestion();
    });
    // Enter submits the form, and the browser checks type=url/email before our submit handler runs: tidy the value first
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { self.commit(); self.update(); } });
    input.addEventListener('invalid', function () { self.touched = true; self.forceRequired = true; self.update(); });
    this.update();
  }
  // "Did you mean name@gmail.com?" under the field, with the corrected address as a button.
  TextField.prototype.buildSuggestion = function () {
    var self = this, t = this.t;
    this.suggestBtn = el('button', { type: 'button', class: 'tmemail-suggest-btn' });
    this.suggestion = el('p', { class: 'tmpick-hint tmemail-suggest', hidden: true }, [t.suggest[0], this.suggestBtn, t.suggest[1]]);
    this.hint.parentNode.insertBefore(this.suggestion, this.hint.nextSibling);
    this.suggestBtn.addEventListener('mousedown', function (e) { e.preventDefault(); });   // keep focus where it is
    this.suggestBtn.addEventListener('click', function () {
      var from = self.input.value, to = self.suggested;
      if (!to) return;
      self.input.value = to;
      self.hideSuggestion();
      self.serverError = false; self.serverKind = '';
      self.touched = true;
      self.update();
      self.input.dispatchEvent(new CustomEvent('tm-email-corrected', { detail: { from: from, to: to } }));
      self.input.focus({ preventScroll: true });
      self.live.textContent = self.input.value;
    });
  };
  TextField.prototype.offerSuggestion = function () {
    if (!this.suggestion) return;
    var s = T.suggestEmail(this.input.value);
    if (!s) { this.hideSuggestion(); return; }
    var local = s.email.slice(0, s.email.length - s.domain.length);
    this.suggested = s.email;
    this.suggestBtn.textContent = '';
    this.suggestBtn.appendChild(document.createTextNode(local));
    this.suggestBtn.appendChild(el('strong', { text: s.domain }));
    this.suggestBtn.setAttribute('aria-label', fill(this.t.suggestUse, { email: s.email }));
    this.suggestion.hidden = false;
    this.live.textContent = this.t.suggest[0] + s.email + this.t.suggest[1];
  };
  TextField.prototype.hideSuggestion = function () {
    if (!this.suggestion) return;
    this.suggestion.hidden = true;
    this.suggested = '';
  };
  TextField.prototype.commit = function () {
    var r = this.k.check(this.input.value);
    if (r.valid && this.input.value !== r[this.k.out]) this.input.value = r[this.k.out];
  };
  TextField.prototype.update = function () {
    var r = this.k.check(this.input.value);
    var msg = this.serverError ? (this.t.errors[this.serverKind] || this.t.errors.server) : (r.valid ? '' : this.t.errors[r.error] || this.t.errors.invalid);
    this.input.setCustomValidity(msg);
    // an empty required field is only flagged once the form was submitted, not when tabbing past it
    var showError = !!msg && (this.touched || this.serverError) && !(r.error === 'required' && !this.forceRequired && !this.serverError);
    this.input.classList.toggle('is-invalid', showError);
    this.input.setAttribute('aria-invalid', showError ? 'true' : 'false');
    this.hint.hidden = !showError;
    this.hint.textContent = showError ? msg : '';
    this.hint.classList.toggle('is-error', showError);
    announceError(this, msg, showError);
    return r.valid && !this.serverError;
  };
  TextField.prototype.validate = function (opts) {
    if (opts && opts.show) { this.touched = true; this.forceRequired = true; }
    this.commit();
    return this.update();
  };
  // kind: 'noMail' when the domain cannot receive email; otherwise the general message.
  TextField.prototype.showServerError = function (kind) {
    this.serverError = true; this.touched = true;
    this.serverKind = typeof kind === 'string' ? kind : '';
    this.update();
    this.offerSuggestion();
    this.input.focus();
  };
  Object.defineProperty(TextField.prototype, 'value', { get: function () { var r = this.k.check(this.input.value); return r.valid ? r[this.k.out] : ''; } });
  function textEnhancer(kind) {
    return {
      enhance: function (input) {
        if (!input) return null;
        var key = '_tm' + kind;
        if (!input[key]) input[key] = new TextField(input, kind);
        return input[key];
      }
    };
  }

  // ================================================================== "Confirm email"
  // <input data-email-confirm="workEmail">: the same address typed a second time (compared without case).
  function ConfirmField(input) {
    this.input = input;
    this.id = 'tmconfirm' + (++uid);
    this.t = I18N[pickLang(input)].confirm;
    this.main = document.getElementById(input.getAttribute('data-email-confirm'));
    this.touched = false;
    this.forceRequired = false;
    input.setAttribute('type', 'email');
    input.setAttribute('inputmode', 'email');
    input.setAttribute('maxlength', '254');
    input.setAttribute('autocapitalize', 'none');
    input.setAttribute('spellcheck', 'false');
    input.classList.add('tmtext-input', 'tmconfirm-input');
    this.hint = el('p', { class: 'tmpick-hint tmconfirm-hint', id: this.id + '-hint', hidden: true });
    input.parentNode.insertBefore(this.hint, input.nextSibling);
    var describedBy = (input.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
    describedBy.push(this.hint.id);
    input.setAttribute('aria-describedby', describedBy.join(' '));
    this.live = el('span', { class: 'tmpick-sr', 'aria-live': 'polite' });
    this.hint.parentNode.insertBefore(this.live, this.hint.nextSibling);
    var self = this;
    input.addEventListener('input', function () { self.update(); });
    input.addEventListener('blur', function () {
      if (input.value.trim()) { self.touched = true; input.value = input.value.trim(); }
      self.update();
    });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { self.touched = true; self.update(); } });
    input.addEventListener('invalid', function () { self.touched = true; self.forceRequired = true; self.update(); });
    if (this.main) {
      this.main.addEventListener('input', function () { if (self.touched) self.update(); });
      this.main.addEventListener('blur', function () { if (self.touched) self.update(); });
      // the typo fix under the first field also fixes this one when it held the same typo
      this.main.addEventListener('tm-email-corrected', function (e) {
        if (T.sameEmail(input.value, e.detail.from)) input.value = e.detail.to;
        if (self.touched) self.update();
      });
    }
    this.update();
  }
  ConfirmField.prototype.update = function () {
    var v = this.input.value.trim(), main = this.main ? this.main.value.trim() : '';
    var error = !v ? 'required' : (main && !T.sameEmail(v, main) ? 'mismatch' : '');
    var msg = error ? this.t.errors[error] : '';
    this.input.setCustomValidity(msg);
    var showError = !!msg && this.touched && !(error === 'required' && !this.forceRequired);
    var showMatch = !error && this.touched && !!main;
    this.input.classList.toggle('is-invalid', showError);
    this.input.setAttribute('aria-invalid', showError ? 'true' : 'false');
    this.hint.hidden = !(showError || showMatch);
    this.hint.textContent = showError ? msg : (showMatch ? this.t.match : '');
    this.hint.classList.toggle('is-error', showError);
    this.hint.classList.toggle('is-valid', showMatch);
    announceError(this, msg, showError);
    return !error;
  };
  ConfirmField.prototype.validate = function (opts) {
    if (opts && opts.show) { this.touched = true; this.forceRequired = true; }
    this.input.value = this.input.value.trim();
    return this.update();
  };
  ConfirmField.prototype.reset = function () {
    this.input.value = '';
    this.touched = false; this.forceRequired = false;
    this.update();
  };

  // ------------------------------------------------------------------ public API
  function enhancer(Ctor, key) {
    return {
      enhance: function (input) {
        if (!input) return null;
        if (input[key]) return input[key];
        var inst = new Ctor(input);
        input[key] = inst;
        return inst;
      }
    };
  }
  window.TMPhoneField = enhancer(PhoneField, '_tmphone');
  window.TMCityField = enhancer(CityField, '_tmcity');
  window.TMUrlField = textEnhancer('url');
  window.TMEmailField = textEnhancer('email');
  window.TMEmailConfirm = enhancer(ConfirmField, '_tmconfirm');
})();
