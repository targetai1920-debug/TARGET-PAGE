/*
  Target Media — phone field with a Dutch area-code picker (apply.html).
  Enhances <input type="tel" data-phone-nl>: adds a +31 prefix picker with search,
  validates and normalises the number, and submits it as E.164 in a hidden input
  that takes over the original input's `name`.
  Depends on phone-nl-data.js + phone-nl.js. No other dependencies.
*/
(function () {
  'use strict';
  var NL = window.TMPhoneNL;
  if (!NL) return;

  var I18N = {
    nl: {
      triggerLabel: 'Landnummer en netnummer: {value}. Wijzigen',
      dialog: 'Kies je netnummer',
      search: 'Zoek op plaats of netnummer…',
      searchLabel: 'Zoek op plaats of netnummer',
      list: 'Netnummers',
      groupSpecial: 'Mobiele en zakelijke nummers',
      groupAreas: 'Plaatsen en netnummers',
      groupResults: 'Zoekresultaten',
      noResults: 'Geen resultaten gevonden',
      noResultsHint: 'Probeer een andere plaatsnaam of een netnummer, zoals 020.',
      count: { one: '1 resultaat', other: '{n} resultaten' },
      kind: { mobile: 'Mobiel', nongeo: 'Niet-geografisch', business: 'Bedrijfsnummer', personal: 'Persoonlijk nummer' },
      kindSub: { mobile: '06-nummers', nongeo: '0{code}-nummers', business: '0{code}-nummers', personal: '0{code}-nummers' },
      areaWord: 'netnummer',
      sameArea: 'netnummer 0{code} · {title} e.o.',
      aka: 'ook: {alias}',
      hintIdle: '{n} cijfers na {prefix}',
      recognized: 'Netnummer {prefix} herkend: {name}',
      selected: '{prefix} gekozen: {name}',
      errors: {
        required: 'Vul je telefoonnummer in.',
        chars: 'Gebruik alleen cijfers. Spaties, streepjes en haakjes mogen.',
        foreign: 'Vul een Nederlands telefoonnummer in (beginnend met 06, 0 + netnummer of +31).',
        prefix: 'Dit is geen bestaand Nederlands netnummer. Kies je netnummer uit de lijst.',
        mobileRange: 'Dit is geen geldig mobiel nummer. Mobiele nummers beginnen met 06-1 t/m 06-5 of 06-8.',
        tooShort: 'Dit nummer is te kort. Na {prefix} horen {need} cijfers, je hebt er nu {have}.',
        tooShortPlain: 'Dit nummer is nog niet compleet.',
        tooLong: 'Dit nummer is te lang. Na {prefix} horen precies {need} cijfers, je hebt er nu {have}.',
        server: 'We konden dit telefoonnummer niet controleren. Kijk het nummer na en probeer het opnieuw.'
      }
    },
    en: {
      triggerLabel: 'Country and area code: {value}. Change',
      dialog: 'Choose your area code',
      search: 'Search by town or area code…',
      searchLabel: 'Search by town or area code',
      list: 'Area codes',
      groupSpecial: 'Mobile and business numbers',
      groupAreas: 'Towns and area codes',
      groupResults: 'Search results',
      noResults: 'No results found',
      noResultsHint: 'Try another town or an area code such as 020.',
      count: { one: '1 result', other: '{n} results' },
      kind: { mobile: 'Mobile', nongeo: 'Non-geographic', business: 'Business number', personal: 'Personal number' },
      kindSub: { mobile: '06 numbers', nongeo: '0{code} numbers', business: '0{code} numbers', personal: '0{code} numbers' },
      areaWord: 'area code',
      sameArea: 'area code 0{code} · {title} area',
      aka: 'also: {alias}',
      hintIdle: '{n} digits after {prefix}',
      recognized: 'Area code {prefix} recognised: {name}',
      selected: '{prefix} selected: {name}',
      errors: {
        required: 'Please enter your phone number.',
        chars: 'Please use digits only. Spaces, dashes and brackets are fine.',
        foreign: 'Please enter a Dutch phone number (starting with 06, 0 + area code or +31).',
        prefix: 'This is not a Dutch area code. Please choose your area code from the list.',
        mobileRange: 'This is not a valid mobile number. Dutch mobile numbers start with 06-1 to 06-5 or 06-8.',
        tooShort: 'This number is too short: {need} digits go after {prefix}, you have {have}.',
        tooShortPlain: 'This number is not complete yet.',
        tooLong: 'This number is too long: exactly {need} digits go after {prefix}, you have {have}.',
        server: 'We could not verify this phone number. Please check it and try again.'
      }
    }
  };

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
  function svg(markup, cls) {
    var w = document.createElement('span');
    w.className = cls; w.setAttribute('aria-hidden', 'true');
    w.innerHTML = markup;
    return w;
  }
  var FLAG = '<svg viewBox="0 0 9 6" width="20" height="14" focusable="false"><rect width="9" height="2" fill="#AE1C28"/><rect y="2" width="9" height="2" fill="#fff"/><rect y="4" width="9" height="2" fill="#21468B"/></svg>';
  var CHEVRON = '<svg viewBox="0 0 16 16" width="14" height="14" focusable="false"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var SEARCH = '<svg viewBox="0 0 20 20" width="16" height="16" focusable="false"><circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M13.2 13.2L17 17" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  var CHECK = '<svg viewBox="0 0 16 16" width="16" height="16" focusable="false"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  var supportsPopover = typeof HTMLElement !== 'undefined' && Object.prototype.hasOwnProperty.call(HTMLElement.prototype, 'popover');
  var reducedMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function isTouchOnly() { return !!(window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches); }

  var DEFAULT_SPECIAL = ['6', '85', '88'];
  var uid = 0;
  var instances = [];

  function PhoneField(input) {
    this.input = input;
    this.id = 'tmphone' + (++uid);
    this.lang = pickLang(input);
    this.t = I18N[this.lang];
    this.code = '6';
    this.place = null;
    this.open = false;
    this.rows = [];
    this.active = -1;
    this.touched = false;
    this.serverError = false;
    this.sub = false;      // true once the input holds only the part after a known prefix (which may start with 0)
    this.build();
    this.bind();
    this.applySelection('6', null, { silent: true });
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
    input.setAttribute('maxlength', '24');
    input.setAttribute('enterkeyhint', 'next');
    input.classList.add('tmphone-input');

    this.codeLabel = el('span', { class: 'tmphone-trigger-code', id: id + '-code' });
    this.trigger = el('button', {
      type: 'button', class: 'tmphone-trigger', id: id + '-trigger',
      'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-controls': id + '-panel'
    }, [svg(FLAG, 'tmphone-flag'), this.codeLabel, svg(CHEVRON, 'tmphone-chevron')]);

    this.control = el('div', { class: 'tmphone-control' });
    input.parentNode.insertBefore(this.control, input);
    this.control.appendChild(this.trigger);
    this.control.appendChild(input);
    this.control.parentNode.insertBefore(this.hidden, this.control.nextSibling);

    this.hint = el('p', { class: 'tmphone-hint', id: id + '-hint' });
    this.hidden.parentNode.insertBefore(this.hint, this.hidden.nextSibling);
    var describedBy = (input.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
    describedBy.push(this.hint.id);
    input.setAttribute('aria-describedby', describedBy.join(' '));
    this.live = el('span', { class: 'tmphone-sr', 'aria-live': 'polite' });
    this.hint.parentNode.insertBefore(this.live, this.hint.nextSibling);

    // ----- picker panel
    this.search = el('input', {
      type: 'text', class: 'tmphone-search-input', id: id + '-search', placeholder: t.search,
      'aria-label': t.searchLabel, role: 'combobox', 'aria-expanded': 'true', 'aria-controls': id + '-list',
      'aria-autocomplete': 'list', autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off',
      spellcheck: 'false', enterkeyhint: 'search'
    });
    var searchWrap = el('div', { class: 'tmphone-search' }, [svg(SEARCH, 'tmphone-search-icon'), this.search]);
    this.list = el('div', { class: 'tmphone-list', id: id + '-list', role: 'listbox', 'aria-label': t.list, tabindex: '-1' });
    this.empty = el('div', { class: 'tmphone-empty', hidden: true }, [
      el('strong', { text: t.noResults }), el('span', { text: t.noResultsHint })
    ]);
    this.status = el('div', { class: 'tmphone-sr', role: 'status', 'aria-live': 'polite' });
    this.panel = el('div', {
      class: 'tmphone-panel', id: id + '-panel', role: 'dialog', 'aria-label': t.dialog, tabindex: '-1'
    }, [el('div', { class: 'tmphone-head' }, [searchWrap]), this.list, this.empty, this.status]);

    if (supportsPopover) {
      this.panel.setAttribute('popover', 'manual');
      // stays in DOM order right after the control so Tab order and form ownership are natural
      this.control.parentNode.insertBefore(this.panel, this.control.nextSibling);
    } else {
      this.panel.classList.add('tmphone-panel--fallback');
      this.panel.hidden = true;
      document.body.appendChild(this.panel);
    }
  };

  PhoneField.prototype.bind = function () {
    var self = this;
    this.trigger.addEventListener('click', function () { self.open ? self.close(true) : self.openPanel(); });
    this.trigger.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!self.open) self.openPanel(); }
    });

    this.search.addEventListener('input', function () { self.render(); });
    this.search.addEventListener('keydown', function (e) { self.onSearchKey(e); });
    this.panel.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); self.close(true); }
      else if (e.target === self.panel || e.target === self.list) self.onSearchKey(e);
    });

    // option interaction: keep focus where it is (search box) and pick on click/tap
    this.list.addEventListener('mousedown', function (e) { e.preventDefault(); });
    this.list.addEventListener('click', function (e) {
      var opt = e.target.closest('[role="option"]');
      if (opt && self.list.contains(opt)) self.choose(Number(opt.getAttribute('data-index')));
    });
    this.list.addEventListener('mousemove', function (e) {
      var opt = e.target.closest('[role="option"]');
      if (opt) { var i = Number(opt.getAttribute('data-index')); if (i !== self.active) self.setActive(i, false); }
    });

    // keep wheel / trackpad scrolling inside the picker; never scroll the page behind it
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

    this.onDocPointer = function (e) {
      if (!self.open) return;
      var path = e.composedPath ? e.composedPath() : [];
      if (path.indexOf(self.panel) !== -1 || path.indexOf(self.trigger) !== -1) return;
      if (self.panel.contains(e.target) || self.trigger.contains(e.target)) return;
      self.close(false);
    };
    this.panel.addEventListener('focusout', function (e) {
      var to = e.relatedTarget;
      if (self.open && to && !self.panel.contains(to) && to !== self.trigger) self.close(false);
    });
    this.onReposition = function () {
      if (!self.open || self.raf) return;
      self.raf = requestAnimationFrame(function () { self.raf = 0; self.position(); });
    };

    // ----- the number itself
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
    input.addEventListener('invalid', function () {
      self.touched = true; self.forceRequired = true;
      self.update();
    });
    input.addEventListener('blur', function () {
      if (input.value.trim()) self.touched = true;
      self.applyFull(input.value, { silent: true, keepPending: false });
      self.update();
    });
  };

  // ---------------------------------------------------------------- picker
  PhoneField.prototype.openPanel = function () {
    if (this.open) return;
    instances.forEach(function (o) { if (o !== this && o.open) o.close(false); }, this);
    this.open = true;
    this.search.value = '';
    this.render();
    this.trigger.setAttribute('aria-expanded', 'true');
    this.control.classList.add('is-picking');
    var p = this.panel;
    p.classList.remove('is-open');
    if (supportsPopover) { try { p.showPopover(); } catch (err) { /* already open */ } } else p.hidden = false;
    this.position();
    var sel = this.list.querySelector('[aria-selected="true"]');
    this.setActive(sel ? Number(sel.getAttribute('data-index')) : this.firstOption(), true, 'center');
    void p.offsetWidth;
    p.classList.add('is-open');
    if (isTouchOnly()) p.focus({ preventScroll: true });     // no on-screen keyboard until the search box is tapped
    else this.search.focus({ preventScroll: true });
    document.addEventListener('pointerdown', this.onDocPointer, true);
    window.addEventListener('resize', this.onReposition);
    window.addEventListener('scroll', this.onReposition, true);
    if (window.visualViewport) {
      visualViewport.addEventListener('resize', this.onReposition);
      visualViewport.addEventListener('scroll', this.onReposition);
    }
  };

  PhoneField.prototype.close = function (returnFocus, focusTarget) {
    if (!this.open) return;
    var self = this, p = this.panel;
    this.open = false;
    this.trigger.setAttribute('aria-expanded', 'false');
    this.search.removeAttribute('aria-activedescendant');
    this.control.classList.remove('is-picking');
    document.removeEventListener('pointerdown', this.onDocPointer, true);
    window.removeEventListener('resize', this.onReposition);
    window.removeEventListener('scroll', this.onReposition, true);
    if (window.visualViewport) {
      visualViewport.removeEventListener('resize', this.onReposition);
      visualViewport.removeEventListener('scroll', this.onReposition);
    }
    p.classList.remove('is-open');
    var hide = function () {
      if (self.open) return;
      if (supportsPopover) { try { p.hidePopover(); } catch (err) { /* already closed */ } } else p.hidden = true;
    };
    if (reducedMotion) hide(); else setTimeout(hide, 140);
    if (focusTarget) focusTarget.focus({ preventScroll: true });
    else if (returnFocus) this.trigger.focus({ preventScroll: true });
  };

  PhoneField.prototype.position = function () {
    var p = this.panel, r = this.control.getBoundingClientRect();
    var vv = window.visualViewport;
    var vTop = vv ? vv.offsetTop : 0, vLeft = vv ? vv.offsetLeft : 0;
    var vH = vv ? vv.height : window.innerHeight, vW = vv ? vv.width : document.documentElement.clientWidth;
    var margin = 8, gap = 6;
    var small = vW < 640;
    var desired = small ? Math.round(Math.min(440, Math.max(260, vH * 0.6))) : 360;  // desktop: ~300px of list
    var below = vTop + vH - r.bottom - gap - margin;
    var above = r.top - vTop - gap - margin;
    var up = below < Math.min(desired, 260) && above > below;
    var maxH = Math.max(150, Math.min(desired, up ? above : below));
    var width = Math.min(Math.max(r.width, small ? 0 : 340), vW - margin * 2);
    var left = Math.min(Math.max(r.left, vLeft + margin), vLeft + vW - margin - width);
    p.style.width = width + 'px';
    p.style.maxHeight = maxH + 'px';
    p.style.left = left + 'px';
    p.setAttribute('data-side', up ? 'top' : 'bottom');
    var h = Math.min(p.offsetHeight || maxH, maxH);
    p.style.top = (up ? r.top - gap - h : r.bottom + gap) + 'px';
  };

  PhoneField.prototype.firstOption = function () { return this.rows.length ? 0 : -1; };

  PhoneField.prototype.render = function () {
    var self = this, t = this.t, q = this.search.value;
    var results = NL.search(q);
    var list = this.list;
    list.textContent = '';
    this.rows = [];
    this.active = -1;
    this.search.removeAttribute('aria-activedescendant');

    var addGroup = function (label, items, key) {
      if (!items.length) return;
      var gid = self.id + '-g-' + key;
      var group = el('div', { class: 'tmphone-group', role: 'group', 'aria-labelledby': gid });
      group.appendChild(el('div', { class: 'tmphone-group-label', id: gid, role: 'presentation', text: label }));
      items.forEach(function (item) { group.appendChild(self.option(item, q)); });
      list.appendChild(group);
    };

    if (results === null) {
      // full list shows 06 / 085 / 088; 084, 087 and 091 are found by search or recognised while typing
      var shown = NL.specialEntries.filter(function (e) { return DEFAULT_SPECIAL.indexOf(e.code) !== -1 || e.code === self.code; });
      addGroup(t.groupSpecial, shown.map(function (e) { return { entry: e, name: null, place: null }; }), 's');
      var areaItems = NL.areaEntries.map(function (e) { return { entry: e, name: e.title, place: e.title }; });
      var cur = NL.getEntry(this.code);
      if (cur && !cur.special && this.place && this.place !== cur.title) {
        // a place that shares its code (Krimpen aan den IJssel → 0180) gets its own, selected row in the full list
        areaItems.push({ entry: cur, name: this.place, place: this.place });
        areaItems.sort(function (x, y) { return NL.compare(x.name, y.name); });
      }
      addGroup(t.groupAreas, areaItems, 'a');
      this.status.textContent = '';
    } else {
      var specials = results.filter(function (r) { return r.entry.special; });
      var areas = results.filter(function (r) { return !r.entry.special; });
      addGroup(t.groupSpecial, specials, 's');
      addGroup(t.groupAreas, areas, 'a');
      var n = results.length;
      this.status.textContent = n ? fill(n === 1 ? t.count.one : t.count.other, { n: n }) : t.noResults;
    }
    this.empty.hidden = this.rows.length !== 0;
    list.hidden = this.rows.length === 0;
    list.scrollTop = 0;
    if (results !== null && this.rows.length) this.setActive(0, true);
    else if (results === null) {
      var sel = list.querySelector('[aria-selected="true"]');
      if (sel) this.setActive(Number(sel.getAttribute('data-index')), true, 'center');
    }
    if (this.open) this.position();
  };

  function highlight(text, query) {
    var frag = document.createDocumentFragment();
    var q = NL.normText(query);
    if (!q || /\d/.test(query)) { frag.appendChild(document.createTextNode(text)); return frag; }
    // map normalised positions back onto the original string (accents/punctuation are 1:1 or dropped)
    var map = [], norm = '';
    for (var i = 0; i < text.length; i++) {
      var c = NL.normText(text.charAt(i));
      if (text.charAt(i) === ' ' || text.charAt(i) === '-') c = ' ';
      for (var j = 0; j < c.length; j++) { norm += c.charAt(j); map.push(i); }
    }
    var at = norm.indexOf(q);
    if (at === -1) { var first = q.split(' ')[0]; at = norm.indexOf(first); q = first; }
    if (at === -1 || !q) { frag.appendChild(document.createTextNode(text)); return frag; }
    var start = map[at], end = map[Math.min(at + q.length - 1, map.length - 1)] + 1;
    frag.appendChild(document.createTextNode(text.slice(0, start)));
    frag.appendChild(el('mark', { text: text.slice(start, end) }));
    frag.appendChild(document.createTextNode(text.slice(end)));
    return frag;
  }

  PhoneField.prototype.option = function (item, query) {
    var t = this.t, e = item.entry, index = this.rows.length;
    var nameText, subText, aria;
    if (e.special) {
      nameText = t.kind[e.kind];
      subText = fill(t.kindSub[e.kind], { code: e.code });
      aria = nameText + ', 0' + e.code + ', +31 ' + e.code;
    } else {
      nameText = item.name || e.title;
      if (nameText === e.title) {
        subText = '0' + e.code + (e.places.length ? ' · ' + e.places.slice(0, Math.max(e.mainCount, 4)).join(' · ') : '');
      } else {
        subText = fill(t.sameArea, { code: e.code, title: e.title });
      }
      if (item.alias && item.matched && item.matched !== nameText) subText = fill(t.aka, { alias: item.matched }) + ' · ' + subText;
      aria = nameText + ', ' + t.areaWord + ' 0' + e.code + ', +31 ' + e.code;
    }
    // The exact place that was picked, or the area's main row when the prefix came from typing/pasting.
    var rowPlace = e.special ? null : (item.place || e.title);
    var selected = e.code === this.code && (e.special || rowPlace === (this.place || e.title));
    var opt = el('div', {
      class: 'tmphone-opt', role: 'option', id: this.id + '-o-' + index, 'data-index': String(index),
      'aria-selected': selected ? 'true' : 'false', 'aria-label': aria
    });
    var name = el('span', { class: 'tmphone-opt-name' });
    name.appendChild(e.special ? document.createTextNode(nameText) : highlight(nameText, query || ''));
    opt.appendChild(el('span', { class: 'tmphone-opt-text' }, [name, el('span', { class: 'tmphone-opt-sub', text: subText })]));
    opt.appendChild(el('span', { class: 'tmphone-opt-code', text: '+31 ' + e.code }));
    opt.appendChild(svg(CHECK, 'tmphone-opt-check'));
    this.rows.push({ el: opt, entry: e, place: e.special ? null : (item.place || e.title), name: nameText });
    return opt;
  };

  PhoneField.prototype.setActive = function (i, scroll, align) {
    if (this.active !== -1 && this.rows[this.active]) this.rows[this.active].el.classList.remove('is-active');
    this.active = i;
    var row = this.rows[i];
    if (!row) { this.search.removeAttribute('aria-activedescendant'); return; }
    row.el.classList.add('is-active');
    this.search.setAttribute('aria-activedescendant', row.el.id);
    if (scroll) {
      var list = this.list, top = row.el.offsetTop, h = row.el.offsetHeight;
      var groupLabel = row.el.parentNode.querySelector('.tmphone-group-label');
      var stickyH = groupLabel ? groupLabel.offsetHeight : 0;
      if (align === 'center') list.scrollTop = top - (list.clientHeight - h) / 2;
      else if (top - stickyH < list.scrollTop) list.scrollTop = top - stickyH - 4;
      else if (top + h > list.scrollTop + list.clientHeight) list.scrollTop = top + h - list.clientHeight + 4;
    }
  };

  PhoneField.prototype.onSearchKey = function (e) {
    var n = this.rows.length;
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); if (n) this.setActive(Math.min(n - 1, this.active + 1), true); break;
      case 'ArrowUp': e.preventDefault(); if (n) this.setActive(Math.max(0, this.active - 1), true); break;
      case 'PageDown': e.preventDefault(); if (n) this.setActive(Math.min(n - 1, this.active + 8), true); break;
      case 'PageUp': e.preventDefault(); if (n) this.setActive(Math.max(0, this.active - 8), true); break;
      case 'Home': if (e.target !== this.search || e.ctrlKey) { e.preventDefault(); if (n) this.setActive(0, true); } break;
      case 'End': if (e.target !== this.search || e.ctrlKey) { e.preventDefault(); if (n) this.setActive(n - 1, true); } break;
      case 'Enter': e.preventDefault(); if (this.active > -1) this.choose(this.active); break;   // never submits the form
      case 'Escape': e.preventDefault(); e.stopPropagation(); this.close(true); break;
      case 'Tab':
        e.preventDefault();
        this.close(false, e.shiftKey ? this.trigger : this.input);
        break;
    }
  };

  PhoneField.prototype.choose = function (i) {
    var row = this.rows[i];
    if (!row) return;
    this.applySelection(row.entry.code, row.place, { announce: 'selected' });
    this.close(false, this.input);
    this.applyFull(this.input.value, { silent: true, keepPending: true });
    this.sub = true;
    this.update();
  };

  // ---------------------------------------------------------------- number logic
  PhoneField.prototype.applySelection = function (code, place, opts) {
    opts = opts || {};
    var changedCode = code !== this.code;
    this.code = code;
    if (place) this.place = place;
    else if (changedCode || !this.place) this.place = null;
    var e = NL.getEntry(code);
    var prefix = '+31 ' + code;
    this.codeLabel.textContent = prefix;
    var name = e.special ? this.t.kind[e.kind] : (this.place || e.title);
    this.trigger.setAttribute('aria-label', fill(this.t.triggerLabel, { value: prefix + ', ' + name }));
    this.trigger.title = name + ' (' + prefix + ')';
    var need = NL.subscriberLength(code);
    this.input.setAttribute('placeholder', NL.formatSubscriber(code, need === 8 ? '12345678' : need === 7 ? '1234567' : '123456'));
    if (opts.announce && !opts.silent) this.live.textContent = fill(this.t[opts.announce], { prefix: '0' + code, name: name });
  };

  // Full interpretation (paste, autofill, blur, picker change): may switch the prefix and reformat.
  PhoneField.prototype.applyFull = function (raw, opts) {
    opts = opts || {};
    var a = this.interpret(raw);
    if (a.code && (a.explicitPrefix || a.code === this.code) && !a.badChars) {
      if (a.code !== this.code) this.applySelection(a.code, null, { announce: 'recognized', silent: opts.silent });
      this.setValue(NL.formatSubscriber(a.code, a.subscriber), true);
      this.sub = true;
    } else if (!a.empty) {
      this.setValue(a.raw, true);
    } else {
      this.setValue('', true);
      this.sub = false;
    }
  };

  // Once the prefix is known (recognised or picked), the input holds the part after it, and that part may itself
  // start with 0 (e.g. 088 0123456). A leading 0 is then read as the trunk prefix only if that is the one valid reading
  // ("06 12345678" typed after picking 088), or once the digits are too many for the subscriber part. The same goes
  // for 00: "000 0000" after 085 is a subscriber number, "0031 6 12345678" is the international prefix.
  PhoneField.prototype.interpret = function (raw) {
    var a = NL.analyze(raw, this.code);
    if (!this.sub || a.empty || a.badChars || a.raw.indexOf('+') !== -1) return a;
    var digits = a.raw.replace(/\D/g, '');
    if (digits.charAt(0) !== '0') return a;
    var s = { raw: a.raw, empty: false, badChars: false, foreign: false, international: false, explicitPrefix: false,
      pending: false, nsn: this.code + digits, code: this.code, subscriber: digits, prefixStatus: 'match' };
    var subValid = NL.validate(s).valid;
    if (NL.validate(a).valid && !subValid) return a;
    return subValid || digits.length <= NL.subscriberLength(this.code) ? s : a;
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

  // While typing: recognise a prefix the moment it is complete, otherwise just group the digits.
  PhoneField.prototype.onInput = function (e) {
    var input = this.input, raw = input.value;
    var inserted = e && e.data != null ? String(e.data) : null;
    var bulk = !e || !e.inputType || e.inputType === 'insertReplacementText' || e.inputType === 'insertFromPaste' ||
      e.inputType === 'insertFromDrop' || (inserted && inserted.length > 1);
    this.serverError = false;
    if (bulk) { this.applyFull(raw); this.touched = this.touched || !!raw.trim(); this.update(); return; }

    var cleaned = raw.trim();
    var a = this.interpret(raw);
    var isDelete = e && /^delete/.test(e.inputType || '');
    if (raw === '') this.sub = false;   // cleared by the person: a new leading 0 is the trunk prefix again
    if (a.badChars || a.foreign || a.empty) { this.update(); return; }

    // "316…" typed digit by digit is either 0316 (Zevenaar) or the country code 31 + 6…: decide at 11 digits or on blur
    var plainDigits = raw.replace(/\D/g, '');
    var maybeCountry = !/^[+0(]/.test(cleaned) && plainDigits.slice(0, 2) === '31' && plainDigits.length < NL.NSN_LENGTH + 2 && !a.international;
    if (a.explicitPrefix && !isDelete && !maybeCountry) {
      if (a.code) {
        if (a.code !== this.code) this.applySelection(a.code, null, { announce: 'recognized' });
        this.setValue(NL.formatSubscriber(a.code, a.subscriber), true);
        this.sub = true;
      }
      this.update();               // still typing the prefix ("+3", "00", "01"…): leave it as typed
      return;
    }
    if (/^[+0(]/.test(cleaned)) { this.update(); return; }

    var digits = raw.replace(/\D/g, '');
    var limit = digits.slice(0, 2) === '31' ? NL.NSN_LENGTH + 2 : NL.NSN_LENGTH;
    if (digits.length > limit) digits = digits.slice(0, limit);           // adaptive hard stop for plain digits
    var caret = input.selectionStart == null ? raw.length : input.selectionStart;
    var digitsBefore = raw.slice(0, caret).replace(/\D/g, '').length;
    var atEnd = caret >= raw.length;
    this.setValue(NL.formatSubscriber(this.code, digits), atEnd, Math.min(digitsBefore, digits.length));
    this.sub = true;
    this.update();
  };

  PhoneField.prototype.result = function () {
    var a = this.interpret(this.input.value), v = NL.validate(a);
    v.analysis = a;
    return v;
  };

  PhoneField.prototype.message = function (v) {
    var t = this.t, p = v.params || {};
    var prefix = '+31 ' + (p.code || this.code);
    if (v.error === 'tooShort' && !p.need) return t.errors.tooShortPlain;
    return fill(t.errors[v.error] || t.errors.server, { prefix: prefix, need: p.need, have: p.have });
  };

  // Refresh hidden value, hint, validity. Errors become visible once the field was left or submitted.
  PhoneField.prototype.update = function () {
    var v = this.result(), t = this.t;
    var hint = this.hint, input = this.input, field = this.control;
    this.hidden.value = v.valid ? v.e164 : '';
    var msg = v.valid ? '' : this.message(v);
    if (this.serverError) msg = t.errors.server;
    input.setCustomValidity(msg);
    var showError = !!msg && (this.touched || this.serverError) && !(v.error === 'required' && !this.forceRequired);
    field.classList.toggle('is-invalid', showError);
    field.classList.toggle('is-valid', v.valid && !this.serverError);
    input.setAttribute('aria-invalid', showError ? 'true' : 'false');
    hint.classList.toggle('is-error', showError);
    hint.classList.toggle('is-valid', v.valid && !this.serverError);
    if (showError) hint.textContent = msg;
    else if (v.valid) hint.textContent = '✓ ' + NL.formatE164(v.e164);
    else hint.textContent = fill(t.hintIdle, { n: NL.subscriberLength(this.code), prefix: '+31 ' + this.code });
    return v;
  };

  // ---------------------------------------------------------------- public API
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

  window.TMPhoneField = {
    enhance: function (input) {
      if (!input) return null;
      if (input._tmphone) return input._tmphone;
      var inst = new PhoneField(input);
      input._tmphone = inst;
      instances.push(inst);
      return inst;
    }
  };
})();
