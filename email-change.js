/*
  Target Media — "Wrong email address? Change it." Shared by apply.html (right after applying) and dashboard.html.
  Until the payment the customer can correct the address their emails go to. Render then emails a new access
  code to the new address and the old code stops working (the mistyped address may belong to someone else).
  Also explains where to look when our email does not arrive (spam folder).
  Needs email-check.js and account-client.js.

  TMEmailChange.mount(container, {
    lead: 'We emailed your code to',      // text before the address
    address: 'name@business.nl',          // shown as is (the full address the person just typed, or a masked hint)
    signIn: async () => {},               // optional: make sure there is a session first (apply.html: sign in with the code)
    showCode: true,                       // show the new access code inside the component after a change
    onChanged: (result) => {}             // { email, approvalCode, account }
  })
*/
(() => {
  const E = window.TMEmailCheck;
  const A = window.TMAccount;
  if (!E || !A) return;

  const TEXT = {
    open: "Wrong address? Change it",
    tip: "No email from us? Look in your spam or junk folder. Marking our email as “Not spam” makes the next ones arrive in your inbox.",
    label: "Correct email address",
    confirmLabel: "Confirm email address",
    placeholder: "name@business.nl",
    confirmPlaceholder: "Type it again",
    note: "For your security we email a new access code to the new address. The code you have now then stops working.",
    save: "Save and resend",
    saving: "Saving…",
    cancel: "Cancel",
    suggest: ["Did you mean ", "?"],
    suggestUse: "Use ",
    saved: "Saved. We emailed a new access code to {email}. Your old code no longer works.",
    same: "That is already the address we have. Nothing has changed.",
    newCode: "Your new access code",
    copy: "Copy",
    copied: "Copied",
    errors: {
      required: "Please enter your email address.",
      noAt: "An email address needs an @, for example name@business.nl.",
      domain: "Please check the part after the @, for example name@business.nl.",
      invalid: "Please enter a valid email address, for example name@business.nl.",
      confirm: "Please type the email address again.",
      mismatch: "This is not the same email address as above. Please check both.",
      noMail: "Email cannot be delivered to this address. Please check the part after the @."
    },
    server: {
      email_change_limit: "This address has been changed too often. Please contact us and we will correct it for you.",
      email_change_closed: "The address can no longer be changed here after payment. Please contact us.",
      email_change_unavailable: "Changing the address is not available yet. Please contact us and we will correct it for you."
    }
  };

  let uid = 0;
  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs || {})) {
      if (value == null || value === false) continue;
      if (key === "class") node.className = value;
      else if (key === "text") node.textContent = value;
      else node.setAttribute(key, value === true ? "" : value);
    }
    for (const child of children || []) if (child) node.append(child);
    return node;
  }
  const MAIL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>';

  function field(id, label, placeholder) {
    const input = el("input", {
      id, type: "email", inputmode: "email", autocomplete: "email", autocapitalize: "none", spellcheck: "false",
      maxlength: "254", placeholder, required: true, "aria-describedby": id + "-hint"
    });
    const hint = el("p", { class: "tmpick-hint", id: id + "-hint", hidden: true });
    const wrap = el("div", { class: "field" }, [el("label", { for: id, text: label }), input, hint]);
    return { wrap, input, hint };
  }
  function showError(f, message) {
    f.input.classList.toggle("is-invalid", !!message);
    f.input.setAttribute("aria-invalid", message ? "true" : "false");
    f.hint.hidden = !message;
    f.hint.textContent = message || "";
    f.hint.classList.toggle("is-error", !!message);
  }

  function mount(container, options = {}) {
    if (!container) return null;
    const n = ++uid;
    const formId = "emailChangeForm" + n;

    const address = el("strong", { class: "email-change-address", text: options.address || "" });
    const openBtn = el("button", { type: "button", class: "email-change-open", "aria-expanded": "false", "aria-controls": formId, text: TEXT.open });
    const icon = el("span", { class: "email-change-icon" });
    icon.innerHTML = MAIL_ICON;
    const line = el("p", { class: "email-change-line" }, [
      icon, el("span", {}, [(options.lead || "We email you at") + " ", address, ". "]), openBtn
    ]);
    const tip = el("p", { class: "email-change-tip", text: TEXT.tip });

    const email = field("emailChangeNew" + n, TEXT.label, TEXT.placeholder);
    const confirm = field("emailChangeConfirm" + n, TEXT.confirmLabel, TEXT.confirmPlaceholder);
    const suggestBtn = el("button", { type: "button", class: "tmemail-suggest-btn" });
    const suggestion = el("p", { class: "tmpick-hint tmemail-suggest", hidden: true }, [TEXT.suggest[0], suggestBtn, TEXT.suggest[1]]);
    email.wrap.append(suggestion);
    const saveBtn = el("button", { type: "submit", class: "btn btn-primary", text: TEXT.save });
    const cancelBtn = el("button", { type: "button", class: "btn btn-ghost", text: TEXT.cancel });
    const status = el("p", { class: "email-change-status", role: "status", "aria-live": "polite" });
    const form = el("form", { class: "email-change-form", id: formId, hidden: true, novalidate: true }, [
      el("div", { class: "email-change-fields" }, [email.wrap, confirm.wrap]),
      el("p", { class: "email-change-note", text: TEXT.note }),
      el("div", { class: "email-change-actions" }, [saveBtn, cancelBtn])
    ]);
    const codeBox = el("div", { class: "email-change-code", hidden: true });
    const box = el("div", { class: "email-change" }, [line, tip, form, status, codeBox]);
    container.replaceChildren(box);

    let suggested = "";
    let busy = false;
    let touched = false;

    function offerSuggestion() {
      const s = E.suggestEmail(email.input.value);
      suggested = s ? s.email : "";
      suggestion.hidden = !s;
      if (!s) return;
      suggestBtn.replaceChildren(s.email.slice(0, s.email.length - s.domain.length), el("strong", { text: s.domain }));
      suggestBtn.setAttribute("aria-label", TEXT.suggestUse + s.email);
    }
    // Errors appear once the person has left a field or tried to save, never while typing the first time.
    function check(show) {
      const r = E.checkEmail(email.input.value);
      const emailError = r.valid ? "" : TEXT.errors[r.error] || TEXT.errors.invalid;
      const confirmValue = confirm.input.value.trim();
      const confirmError = !confirmValue ? TEXT.errors.confirm : (r.valid && !E.sameEmail(confirmValue, r.email) ? TEXT.errors.mismatch : "");
      if (show || touched) {
        showError(email, emailError);
        showError(confirm, confirmValue || show ? confirmError : "");
      }
      return { r, emailError, confirmError };
    }

    function setOpen(open) {
      form.hidden = !open;
      openBtn.setAttribute("aria-expanded", String(open));
      if (open) {
        status.textContent = "";
        status.classList.remove("warning", "good");
        email.input.focus();
      } else {
        form.reset();
        touched = false;
        suggestion.hidden = true;
        showError(email, "");
        showError(confirm, "");
        openBtn.focus();
      }
    }

    openBtn.addEventListener("click", () => setOpen(form.hidden));
    cancelBtn.addEventListener("click", () => setOpen(false));
    email.input.addEventListener("input", () => { suggestion.hidden = true; if (touched) check(false); });
    confirm.input.addEventListener("input", () => { if (touched) check(false); });
    email.input.addEventListener("blur", () => {
      const r = E.checkEmail(email.input.value);
      if (r.valid && email.input.value !== r.email) email.input.value = r.email;
      if (email.input.value.trim()) touched = true;
      check(false);
      offerSuggestion();
    });
    confirm.input.addEventListener("blur", () => { if (confirm.input.value.trim()) touched = true; check(false); });
    suggestBtn.addEventListener("mousedown", (event) => event.preventDefault());
    suggestBtn.addEventListener("click", () => {
      if (!suggested) return;
      const from = email.input.value;
      email.input.value = suggested;
      if (E.sameEmail(confirm.input.value, from)) confirm.input.value = suggested;
      suggestion.hidden = true;
      check(false);
      email.input.focus();
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (busy) return;
      touched = true;
      const { r, emailError, confirmError } = check(true);
      if (emailError) { email.input.focus(); return; }
      if (confirmError) { confirm.input.focus(); return; }

      busy = true;
      saveBtn.disabled = true;
      saveBtn.textContent = TEXT.saving;
      status.textContent = "";
      status.classList.remove("warning", "good");
      try {
        if (options.signIn) await options.signIn();
        const { data } = await A.request("/api/account/email", { method: "POST", body: { email: r.email } });
        if (!data.changed) {
          status.textContent = TEXT.same;
          status.classList.add("good");
          return;
        }
        address.textContent = r.email;
        setOpen(false);
        status.textContent = TEXT.saved.replace("{email}", r.email);
        status.classList.add("good");
        if (options.showCode !== false && /^TM-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(data.approvalCode || "")) showCode(data.approvalCode);
        if (options.onChanged) options.onChanged({ email: r.email, approvalCode: data.approvalCode || "", account: data.account || null });
      } catch (error) {
        const code = error && error.code;
        if (code === "email_domain") { showError(email, TEXT.errors.noMail); email.input.focus(); offerSuggestion(); }
        else if (code === "invalid_email") { showError(email, TEXT.errors.invalid); email.input.focus(); }
        else {
          status.textContent = TEXT.server[code] || A.message(error);
          status.classList.add("warning");
        }
      } finally {
        busy = false;
        saveBtn.disabled = false;
        saveBtn.textContent = TEXT.save;
      }
    });

    function showCode(code) {
      const value = el("strong", { class: "email-change-code-value", text: code });
      const copyBtn = el("button", { type: "button", class: "btn btn-ghost", text: TEXT.copy });
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(code);
          copyBtn.textContent = TEXT.copied;
          setTimeout(() => { copyBtn.textContent = TEXT.copy; }, 2000);
        } catch {
          const range = document.createRange();
          range.selectNodeContents(value);
          getSelection().removeAllRanges();
          getSelection().addRange(range);
        }
      });
      codeBox.replaceChildren(el("span", { class: "email-change-code-label", text: TEXT.newCode }), value, copyBtn);
      codeBox.hidden = false;
    }

    return {
      setAddress(text) { address.textContent = text || ""; },
      element: box
    };
  }

  window.TMEmailChange = { mount };
})();
