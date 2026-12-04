/*
  Target Media — the customer's account in the browser.
  Shared by index.html, apply.html, dashboard.html and schedule.html.

  The personal access code (TM-XXXX-XXXX) is sent once, to sign in. The browser then keeps only a
  short-lived session token from Render in sessionStorage (this tab only, gone when it closes).
  The code itself is never stored. Render decides which application, payment and metrics a
  token may see; nothing the page sends can widen that.
*/
(() => {
  const API = "https://target-media.onrender.com";
  const SESSION_KEY = "tm_account_session";
  const TIMEOUT_MS = 90000; // Render can take up to a minute to wake up

  function token() {
    try { return sessionStorage.getItem(SESSION_KEY) || ""; } catch { return ""; }
  }
  function setToken(value) {
    try {
      if (value) sessionStorage.setItem(SESSION_KEY, value);
      else sessionStorage.removeItem(SESSION_KEY);
    } catch { /* storage blocked: the session lasts as long as the page */ }
  }

  function failure(code, status, data) {
    const error = new Error(code);
    error.code = code;
    error.status = status;
    error.data = data;
    return error;
  }

  async function request(path, { method = "GET", body, auth = true } = {}) {
    const headers = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const sessionToken = auth ? token() : "";
    if (sessionToken) headers.Authorization = "Bearer " + sessionToken;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    let response;
    try {
      response = await fetch(API + path, {
        method, headers, cache: "no-store", signal: controller.signal,
        body: body === undefined ? undefined : JSON.stringify(body)
      });
    } catch (error) {
      throw failure(error && error.name === "AbortError" ? "timeout" : "network", 0);
    } finally {
      clearTimeout(timer);
    }
    const data = await response.json().catch(() => null);
    if (!response.ok || !data || data.ok !== true) {
      const code = data && typeof data.error === "string" ? data.error : "unavailable";
      if (response.status === 401 && auth) setToken("");
      throw failure(code, response.status, data);
    }
    return { status: response.status, data };
  }

  // "tm abcd 2345", "TM-ABCD-2345 " and "tmabcd2345" all become "TM-ABCD-2345".
  function normalizeCode(value) {
    const compact = String(value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    return /^TM[A-Z0-9]{8}$/.test(compact) ? "TM-" + compact.slice(2, 6) + "-" + compact.slice(6) : "";
  }

  async function signIn(code) {
    const { data } = await request("/api/account/login", { method: "POST", body: { code }, auth: false });
    setToken(data.token);
    return data.account;
  }

  async function signOut() {
    setToken("");
    try { await request("/api/account/logout", { method: "POST", body: {}, auth: false }); } catch { /* nothing to undo */ }
  }

  async function account() {
    const { data } = await request("/api/account");
    return data.account;
  }

  const euro = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  function euroAmount(cents) {
    const value = Number(cents) / 100;
    return Number.isInteger(value) ? euro.format(value) : new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(value);
  }
  function price(payment) {
    return euroAmount(payment && payment.amountCents || 54000);
  }

  // "2027-03-04" → "Thursday 4 March 2027" (a calendar date: no time zone shifts).
  function longDate(dateString) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateString || ""))) return "";
    const [y, m, d] = dateString.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("en-GB", {
      weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC"
    });
  }

  const MESSAGES = {
    network: "We could not reach our server. Check your internet connection and try again.",
    timeout: "Our server did not answer in time. It may be waking up: please try again in a moment.",
    too_many_requests: "Too many attempts in a short time. Please wait a few minutes and try again.",
    invalid_code: "That access code was not found or is no longer active. Check the code and try again.",
    session_required: "Your session has ended. Please sign in again with your access code.",
    invalid_email: "Please enter a valid email address.",
    email_domain: "Email cannot be delivered to this address. Please check the part after the @.",
    email_change_limit: "This address has been changed too often. Please contact us and we will correct it for you.",
    email_change_closed: "The address can no longer be changed here after payment. Please contact us.",
    email_change_unavailable: "Changing the address is not available yet. Please contact us and we will correct it for you.",
    payments_not_configured: "Online payment is being set up. Please try again later or contact us.",
    payment_not_possible: "A payment is not possible for this account right now.",
    invalid_plan: "Please choose how you want to pay: monthly or upfront.",
    payment_provider_unavailable: "The payment service is not available right now. Please try again in a moment.",
    not_eligible: "Scheduling opens after your payment is confirmed.",
    slot_unavailable: "That time was just taken. Please choose another time.",
    already_booked: "Your installation is already booked.",
    invalid_slot: "That time cannot be booked. Please choose another time.",
    invalid_date: "That date cannot be booked. Please choose another date.",
    fallback: "Something went wrong on our side. Please try again in a moment."
  };
  function message(error) {
    const code = error && error.code;
    return MESSAGES[code] || MESSAGES.fallback;
  }

  window.TMAccount = { API, token, setToken, request, normalizeCode, signIn, signOut, account, price, euro: euroAmount, longDate, message };
})();
