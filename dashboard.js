(() => {
  const account = window.TMAccount;
  let activeData;
  let currentAccount = null;
  let selectedPeriod = "7d";
  let selectedTrend = "hourly";
  let selectedComparison = "daily";
  const DEMO_DATA = {
    periods: {
      "7d": {
        passers:18426, lookRate:34.7, stopRate:9.4, looked:6394, stopped:1732,
        deltaPassers:8.2, deltaLook:2.4, deltaStop:0.7, avgLookTime:2.8,
        bestWindow:"17:00–19:00", bestDay:"Friday", weakWindow:"10:00–11:00",
        demographics:{ age:[['18–24',16],['25–34',31],['35–44',24],['45–54',17],['55+',12]], gender:[['Women',53],['Men',44],['Unknown',3]] }
      },
      "30d": {
        passers:78960, lookRate:33.9, stopRate:9.0, looked:26768, stopped:7106,
        deltaPassers:6.1, deltaLook:1.8, deltaStop:0.4, avgLookTime:2.6,
        bestWindow:"17:00–19:00", bestDay:"Saturday", weakWindow:"09:00–10:00",
        demographics:{ age:[['18–24',15],['25–34',29],['35–44',25],['45–54',18],['55+',13]], gender:[['Women',52],['Men',45],['Unknown',3]] }
      },
      "quarter": {
        passers:218470, lookRate:32.8, stopRate:8.7, looked:71658, stopped:19007,
        deltaPassers:11.2, deltaLook:2.1, deltaStop:0.8, avgLookTime:2.7,
        bestWindow:"16:00–19:00", bestDay:"Friday", weakWindow:"10:00–11:00",
        demographics:{ age:[['18–24',14],['25–34',30],['35–44',24],['45–54',18],['55+',14]], gender:[['Women',51],['Men',46],['Unknown',3]] }
      }
    },
    trends: {
      hourly: { labels:["09","10","11","12","13","14","15","16","17","18","19","20"], values:[128,102,140,188,222,245,276,314,382,421,389,254], caption:"Average traffic by hour across the selected period.", peak:"Peak 18:00" },
      daily: { labels:["Mon","Tue","Wed","Thu","Fri","Sat","Sun"], values:[2410,2285,2512,2688,3184,2910,2437], caption:"Passer-by traffic by day for the latest sample week.", peak:"Peak Friday" },
      weekly: { labels:["W1","W2","W3","W4","W5","W6","W7","W8","W9","W10","W11","W12","W13"], values:[15720,16110,15940,16680,17010,16840,17290,17540,17320,18110,17920,18480,19310], caption:"Weekly traffic across the illustrative quarter.", peak:"Peak W13" }
    },
    comparisons: {
      daily: {
        lead:"Compare the current daily range against the previous equivalent period.",
        caption:"Example: latest 24 hours vs the 24 hours before that.",
        traffic:{current:88,previous:81,delta:"+6.4%"},
        look:{current:85,previous:79,delta:"+1.9pp"},
        stop:{current:76,previous:72,delta:"+0.5pp"}
      },
      weekly: {
        lead:"Compare the current weekly range against the previous equivalent period.",
        caption:"Example: latest 7 days vs the 7 days before that.",
        traffic:{current:91,previous:84,delta:"+8.2%"},
        look:{current:87,previous:81,delta:"+2.4pp"},
        stop:{current:78,previous:72,delta:"+0.7pp"}
      },
      monthly: {
        lead:"Compare the current monthly range against the previous equivalent period.",
        caption:"Example: latest 30 days vs the 30 days before that.",
        traffic:{current:93,previous:86,delta:"+9.1%"},
        look:{current:84,previous:79,delta:"+1.8pp"},
        stop:{current:77,previous:73,delta:"+0.4pp"}
      }
    }
  };
  // Shown while there are no measurements: dashes, never invented numbers.
  const EMPTY_PERIOD = {
    passers:null, lookRate:null, stopRate:null, looked:null, stopped:null,
    deltaPassers:null, deltaLook:null, deltaStop:null, avgLookTime:null,
    bestWindow:"—", bestDay:"—", weakWindow:"—", demographics:null
  };
  const emptyTrend = { labels:[], values:[], caption:"", peak:"" };
  const emptyComparison = days => ({
    lead:`Compare the latest ${days} day${days === 1 ? "" : "s"} with the preceding equivalent period.`,
    caption:"Available once there are measurements to compare.",
    traffic:{current:0,previous:0,delta:"—"}, look:{current:0,previous:0,delta:"—"}, stop:{current:0,previous:0,delta:"—"}
  });
  const EMPTY_DATA = {
    periods: { "7d":EMPTY_PERIOD, "30d":EMPTY_PERIOD, "quarter":EMPTY_PERIOD },
    trends: { hourly:emptyTrend, daily:emptyTrend, weekly:emptyTrend },
    comparisons: { daily:emptyComparison(1), weekly:emptyComparison(7), monthly:emptyComparison(30) }
  };
  activeData = EMPTY_DATA;

  const form = document.getElementById("dashboardLogin");
  const loginView = document.getElementById("loginView");
  const accountView = document.getElementById("accountView");
  const clientApp = document.getElementById("clientApp");
  const navLogout = document.getElementById("navLogout");
  const codeInput = document.getElementById("accessCode");
  const signInButton = document.getElementById("signInButton");
  const error = document.getElementById("loginError");
  const notice = document.getElementById("loginNotice");
  const fmtInt = new Intl.NumberFormat("en-GB");
  const animatedValues = new Map();
  const byId = id => document.getElementById(id);

  function formatValue(value, format) {
    if (format === "pct") return Number(value).toFixed(1) + "%";
    return fmtInt.format(Math.round(value));
  }

  function animateNumber(el, to, format) {
    if (to == null) { el.textContent = "—"; animatedValues.delete(el); return; }
    const start = animatedValues.get(el) ?? 0;
    const duration = 700;
    const startTime = performance.now();
    function tick(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = start + (to - start) * eased;
      el.textContent = formatValue(current, format);
      if (progress < 1) requestAnimationFrame(tick);
      else animatedValues.set(el, to);
    }
    requestAnimationFrame(tick);
  }

  function signed(value, suffix) {
    const n = Number(value);
    return (n >= 0 ? "+" : "") + n.toFixed(1) + suffix;
  }

  function ratioText(base, divisor) {
    if (!divisor) return "—";
    return "1 in " + (base / divisor).toFixed(1);
  }

  function renderStack(targetId, rows) {
    const container = byId(targetId);
    if (!rows || !rows.length) {
      container.textContent = "Not available for this location.";
      return;
    }
    const allowedLabels = new Set(["18–24", "25–34", "35–44", "45–54", "55+", "Women", "Men", "Unknown"]);
    rows = rows.filter(([label]) => allowedLabels.has(label)).map(([label, value]) => [label, Math.max(0, Math.min(100, Number(value) || 0))]);
    container.innerHTML = rows.map(([label, value]) => `
      <div class="stack-row">
        <label>${label}</label>
        <div class="bar"><i style="width:${value}%"></i></div>
        <strong>${value}%</strong>
      </div>`).join("");
  }

  function renderPeriod(key) {
    const d = activeData.periods[key];
    if (!d) return;

    animateNumber(byId("kpiPassers"), d.passers, "int");
    animateNumber(byId("kpiLookRate"), d.lookRate, "pct");
    animateNumber(byId("kpiStopRate"), d.stopRate, "pct");
    animateNumber(byId("sidePassers"), d.passers, "int");
    animateNumber(byId("sideStopped"), d.stopped, "int");
    animateNumber(byId("funnelPassersCount"), d.passers, "int");
    animateNumber(byId("funnelLookedCount"), d.looked, "int");
    animateNumber(byId("funnelStoppedCount"), d.stopped, "int");

    byId("deltaPassers").textContent = d.deltaPassers == null ? "—" : signed(d.deltaPassers, "%");
    byId("deltaLook").textContent = d.deltaLook == null ? "—" : signed(d.deltaLook, " pp");
    byId("deltaStop").textContent = d.deltaStop == null ? "—" : signed(d.deltaStop, " pp");

    byId("footerPassers").textContent = d.passers == null ? "—" :
      "Avg " + fmtInt.format(Math.round(d.passers / (key === "7d" ? 7 : key === "30d" ? 30 : activeData.periodDays || 91))) + " / day";
    byId("footerLook").textContent = ratioText(d.passers, d.looked) + " looked";
    byId("footerStop").textContent = ratioText(d.passers, d.stopped) + " stopped";
    byId("funnelLookPct").textContent = d.lookRate == null ? "—" : d.lookRate.toFixed(1) + "%";
    byId("funnelStopPct").textContent = d.stopRate == null ? "—" : d.stopRate.toFixed(1) + "%";
    byId("avgLookTime").textContent = d.avgLookTime == null ? "—" : d.avgLookTime.toFixed(1) + "s";
    byId("sideAvgLookTime").textContent = d.avgLookTime == null ? "—" : d.avgLookTime.toFixed(1) + "s";
    byId("attentionStoryHeadline").textContent = d.lookRate == null || d.stopRate == null ? "Rates unavailable without passer-by events." :
      "Out of every 100 passer-by events, around " + Math.round(d.lookRate) + " looked and " + Math.round(d.stopRate) + " stopped.";
    byId("bestWindow").textContent = d.bestWindow;
    byId("bestDay").textContent = d.bestDay;
    byId("weakWindow").textContent = d.weakWindow;

    renderStack("ageMix", d.demographics && d.demographics.age);
    renderStack("genderMix", d.demographics && d.demographics.gender);

    document.querySelectorAll("[data-period]").forEach(btn => btn.classList.toggle("active", btn.dataset.period === key));
  }

  function renderTrend(key) {
    const data = activeData.trends[key];
    if (!data) return;
    if (!data.values.length) {
      byId("chartLine").setAttribute("d", "");
      byId("chartArea").setAttribute("d", "");
      byId("chartDots").textContent = "";
      byId("chartLabels").textContent = "";
      byId("chartCaption").textContent = "No observed intervals for this trend.";
      byId("chartPeak").textContent = "No peak";
      return;
    }
    const width = 720, left = 28, right = 704, top = 28, bottom = 215;
    const min = Math.min(...data.values), max = Math.max(...data.values);
    const span = Math.max(1, max - min);
    const points = data.values.map((value, index) => {
      const x = left + (right - left) * (index / Math.max(1, data.values.length - 1));
      const y = bottom - ((value - min) / span) * (bottom - top);
      return { x, y, value, label: data.labels[index] };
    });
    const line = points.map((p, i) => (i ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1)).join(" ");
    byId("chartLine").setAttribute("d", line);
    byId("chartArea").setAttribute("d", line + " L " + right + " " + bottom + " L " + left + " " + bottom + " Z");
    byId("chartDots").innerHTML = points.map((p, i) => '<circle class="chart-dot" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="3" style="animation-delay:' + (0.07 + i * 0.025).toFixed(2) + 's"></circle>').join("");
    const labelEvery = data.labels.length > 9 ? 2 : 1;
    byId("chartLabels").innerHTML = points.map((p, i) => i % labelEvery === 0 ? '<text class="chart-axis" x="' + p.x.toFixed(1) + '" y="252" text-anchor="middle">' + p.label + '</text>' : "").join("");
    byId("chartCaption").textContent = data.caption;
    byId("chartPeak").textContent = data.peak;
    document.querySelectorAll("[data-trend]").forEach(btn => btn.classList.toggle("active", btn.dataset.trend === key));
  }

  function renderComparison(range) {
    const c = activeData.comparisons[range];
    if (!c) return;
    byId("compareLead").textContent = c.lead;
    byId("compareCaption").textContent = c.caption;
    byId("compareTrafficCurrent").style.width = c.traffic.current + "%";
    byId("compareTrafficPrevious").style.width = c.traffic.previous + "%";
    byId("compareTrafficDelta").textContent = c.traffic.delta;
    byId("compareLookCurrent").style.width = c.look.current + "%";
    byId("compareLookPrevious").style.width = c.look.previous + "%";
    byId("compareLookDelta").textContent = c.look.delta;
    byId("compareStopCurrent").style.width = c.stop.current + "%";
    byId("compareStopPrevious").style.width = c.stop.previous + "%";
    byId("compareStopDelta").textContent = c.stop.delta;
    document.querySelectorAll("[data-compare-range]").forEach(btn => btn.classList.toggle("active", btn.dataset.compareRange === range));
  }

  function pct(value) { return value == null ? "—" : Number(value).toFixed(1) + "%"; }
  function deltaPercent(current, previous) { return previous > 0 ? (current / previous - 1) * 100 : null; }
  function makeComparison(current, previous, rate) {
    const max = Math.max(current || 0, previous || 0, 0.1);
    const delta = previous == null || current == null ? "—" : rate ? signed(current - previous, "pp") :
      (previous > 0 ? signed((current / previous - 1) * 100, "%") : "—");
    return { current: Math.round(100 * (current || 0) / max), previous: Math.round(100 * (previous || 0) / max), delta };
  }
  function adaptResponse(raw, period) {
    const t = raw.totals, p = raw.previous;
    const trends = {};
    for (const key of ["hourly", "daily", "weekly"]) {
      const points = raw.trends[key] || [];
      const max = points.reduce((best, item) => item.value > (best?.value ?? -1) ? item : best, null);
      trends[key] = {
        labels: points.map(item => key === "daily" ? item.label.slice(5) : item.label),
        values: points.map(item => Number(item.value) || 0),
        caption: key === "hourly" ? "Average observed passer-by events per hour." : `Observed passer-by events by ${key === "daily" ? "day" : "week"}.`,
        peak: max ? `Peak ${key === "hourly" ? max.label + ":00" : max.label}` : "No peak"
      };
    }
    const comparisons = {};
    for (const [key, c] of Object.entries(raw.comparisons || {})) {
      comparisons[key] = {
        lead: `Compare the latest ${c.days} day${c.days === 1 ? "" : "s"} with the preceding equivalent period.`,
        caption: `Latest ${c.days} day${c.days === 1 ? "" : "s"} vs the preceding ${c.days} day${c.days === 1 ? "" : "s"}.`,
        traffic: makeComparison(c.current.passers, c.previous.passers, false),
        look: makeComparison(c.current.lookRate, c.previous.lookRate, true),
        stop: makeComparison(c.current.stopRate, c.previous.stopRate, true)
      };
    }
    const demo = raw.demographics?.enabled && raw.demographics?.hasData ? {
      age: raw.demographics.age.map(item => [item.label, Math.round(item.percent)]),
      gender: raw.demographics.gender.map(item => [item.label, Math.round(item.percent)])
    } : null;
    const d = {
      passers: t.passers, looked: t.looked, stopped: t.stopped,
      lookRate: t.lookRate, stopRate: t.stopRate, avgLookTime: t.avgLookTimeSeconds,
      deltaPassers: deltaPercent(t.passers, p.passers),
      deltaLook: t.lookRate != null && p.lookRate != null ? t.lookRate - p.lookRate : null,
      deltaStop: t.stopRate != null && p.stopRate != null ? t.stopRate - p.stopRate : null,
      bestWindow: raw.moments?.bestWindow || "—", bestDay: raw.moments?.bestDay || "—",
      weakWindow: raw.moments?.weakWindow || "—", demographics: demo
    };
    return {periods:{[period]:d},trends,comparisons,periodDays:raw.periodDays};
  }
  function renderQuarter(raw) {
    const q = raw ? raw.quarterly : null, t = q?.totals;
    byId("quarterPeriod").textContent = q ? `Quarter-to-date · ${q.from.slice(0, 10)} to ${q.to.slice(0, 10)}.` : "Quarter-to-date metrics unavailable.";
    byId("quarterTraffic").textContent = t?.intervalCount ? fmtInt.format(t.passers) : "—";
    byId("quarterLook").textContent = t?.intervalCount ? pct(t.lookRate) : "—";
    byId("quarterStop").textContent = t?.intervalCount ? pct(t.stopRate) : "—";
    byId("quarterLead").textContent = q?.intervalCount ?
      `Based on ${fmtInt.format(q.intervalCount)} observed intervals. Quarter-to-date, not a complete quarter or a causal performance claim.` :
      "No observed intervals for this quarter. No narrative conclusion is available.";
    byId("quarterTrafficDetail").textContent = "Passer-by events, not unique people across days.";
    byId("quarterLookDetail").textContent = "Looked events / passer-by events.";
    byId("quarterStopDetail").textContent = "Stopped events / passer-by events.";
  }
  function showOnly(view) {
    loginView.hidden = view !== loginView;
    accountView.hidden = view !== accountView;
    clientApp.hidden = view !== clientApp;
    navLogout.hidden = view === loginView || demoMode;
  }

  function setStatusChip(status, location, label, foot) {
    byId("dataStatus").textContent = status;
    byId("monitorLocation").textContent = location;
    byId("monitorViewLabel").textContent = label;
    byId("dataFoot").textContent = foot;
  }

  function renderAll(period) {
    selectedPeriod = period;
    renderPeriod(period);
    renderTrend(selectedTrend);
    renderComparison(selectedComparison);
  }

  function showEmpty(period, status, location) {
    activeData = EMPTY_DATA;
    setStatusChip(status, location, "Your location", "No measurements yet · your location only");
    byId("demographicStatus").textContent = "No data";
    byId("demographicNote").textContent = "Demographics are not shown for this location.";
    renderQuarter(null);
    renderAll(period);
  }

  async function loadPeriod(period) {
    if (demoMode) { renderAll(period); return; }
    byId("dataStatus").textContent = "Loading metrics…";
    let raw;
    try {
      raw = (await account.request("/api/dashboard/metrics?period=" + encodeURIComponent(period))).data.data;
    } catch (err) {
      if (err.status === 401) return showSignIn(account.message(err));
      if (err.status === 402) return refreshAccount();
      throw err;
    }
    const place = [raw.city || (currentAccount && currentAccount.city), raw.businessName || (currentAccount && currentAccount.business)].filter(Boolean).join(" · ");
    if (raw.dataStatus === "NOT_INSTALLED") {
      showEmpty(period, "Waiting for installation", (place ? place + " · " : "") + "Your metrics appear here once your Monitor is installed and measuring.");
      return;
    }
    if (raw.dataStatus === "EMPTY") {
      showEmpty(period, "No measurements yet", (place ? place + " · " : "") + "No measurements in this period yet.");
      return;
    }
    activeData = adaptResponse(raw, period);
    setStatusChip(
      raw.sample ? "SAMPLE/TEST · Sheet data" : "Observed aggregate data",
      `${place || "Your location"} · ${raw.observedDays || 0} observed days in selected period.`,
      raw.sample ? "Synthetic test view" : "Your location",
      raw.sample ? "Synthetic Sheet records · no customer data" : "Aggregate observations · your location only"
    );
    byId("demographicStatus").textContent = raw.demographics?.enabled ? (raw.demographics.hasData ? "Aggregated" : "No data") : "Disabled";
    byId("demographicNote").textContent = raw.demographics?.enabled ? "Optional broad buckets; only when aggregate data is supplied." :
      "Demographics are disabled for this location. No demographic estimates are shown.";
    renderQuarter(raw);
    renderAll(period);
  }

  /* ---------- the account: status, payment, plan ---------- */

  const STATUS_COPY = {
    pending: {
      pill: ["Under review", "status-pill--available"],
      title: ["We are reviewing your ", "application."],
      message: "We check every location before payment. You will receive an email as soon as we have made a decision, and this page shows it too."
    },
    approved: {
      pill: ["Approved", "status-pill--live"],
      title: ["Congratulations, your application is ", "approved."],
      message: "Next step: complete the payment. Once paid, you choose the date and time of your installation."
    },
    rejected: {
      pill: ["Not approved", "status-pill--roadmap"],
      title: ["We cannot offer Monitor at this location.", ""],
      message: "Thank you for your interest. After reviewing the location, we are unfortunately unable to offer Monitor there at this time. No payment has been requested or charged. If your situation changes, you are welcome to apply again."
    },
    active: {
      pill: ["Active", "status-pill--live"],
      title: ["Renew your ", "Monitor plan."],
      message: "Choose how to pay for the next 3 months. Your new period starts when the current one ends, so you lose no days."
    },
    expired: {
      pill: ["Period ended", "status-pill--roadmap"],
      title: ["Your Monitor period has ", "ended."],
      message: "Renew for another 3 months to keep your service and dashboard active."
    }
  };

  function stepsFor(a) {
    const paid = a.status === "active" || a.status === "expired";
    return {
      applied: true,
      approved: a.status === "approved" || paid,
      paid,
      installed: a.installation && a.installation.status === "Installed"
    };
  }

  // The two ways to pay, as Render reports them (older servers only report the one-payment price).
  function payOptions(payment) {
    const list = Array.isArray(payment && payment.options) ? payment.options : [];
    const upfront = list.find(o => o.id === "upfront") || { id: "upfront", amountCents: payment && payment.amountCents, payments: 1 };
    const monthly = list.find(o => o.id === "monthly") || null;
    return { monthly, upfront };
  }

  function selectedPlan() {
    const checked = document.querySelector('input[name="payPlan"]:checked');
    return checked && !byId("monthlyOption").hidden ? checked.value : "upfront";
  }

  function updatePayButton() {
    const { monthly, upfront } = payOptions(currentPayment);
    const renewal = currentAccount && currentAccount.status !== "approved";
    const button = byId("payButton");
    if (selectedPlan() === "monthly" && monthly) {
      button.textContent = (renewal ? "Renew monthly · " : "Pay first month · ") + account.euro(monthly.amountCents);
    } else {
      button.textContent = (renewal ? "Renew · " : "Pay ") + account.euro(upfront.amountCents) + (renewal ? " upfront" : " securely");
    }
  }

  let currentPayment = null;
  function renderPayOptions(payment) {
    currentPayment = payment;
    const { monthly, upfront } = payOptions(payment);
    byId("accountPrice").textContent = account.euro(upfront.amountCents);
    byId("monthlyOption").hidden = !monthly;
    const compare = byId("upfrontCompare");
    const saveBadge = byId("upfrontSave");
    if (monthly) {
      const months = monthly.payments || payment.months || 3;
      const total = monthly.totalCents || monthly.amountCents * months;
      const saving = total - upfront.amountCents;
      byId("monthlyPrice").textContent = account.euro(monthly.amountCents);
      byId("monthlyNote").textContent = `${months} monthly payments · ${account.euro(total)} total. Ends after the last payment.`;
      compare.hidden = !(saving > 0);
      compare.lastChild.textContent = account.euro(total);
      saveBadge.hidden = !(saving > 0);
      saveBadge.textContent = "Save " + Math.round(saving / total * 100) + "%";
      byId("upfrontNote").textContent = saving > 0 ? `One payment. Same service. Save ${account.euro(saving)}.` : "One payment for the whole period.";
    } else {
      compare.hidden = true;
      saveBadge.hidden = true;
      byId("upfrontNote").textContent = "One payment for the whole period.";
      document.querySelector('input[name="payPlan"][value="upfront"]').checked = true;
    }
    updatePayButton();
  }

  function showAccountView(a, statusText, warning) {
    const copy = STATUS_COPY[a.status] || STATUS_COPY.pending;
    byId("accountPill").className = "status-pill " + copy.pill[1];
    byId("accountPillText").textContent = copy.pill[0];
    const title = byId("accountTitle");
    title.textContent = copy.title[0];
    if (copy.title[1]) {
      const accent = document.createElement("span");
      accent.className = "gradient-text";
      accent.textContent = copy.title[1];
      title.append(accent);
    }
    let message = copy.message;
    if (a.status === "expired" && a.paidUntil) message = `Your 3-month period ended on ${account.longDate(a.paidUntil)}. ` + message;
    byId("accountMessage").textContent = message;
    const place = [a.business, a.city].filter(Boolean).join(" · ");
    byId("accountBusiness").textContent = place;
    byId("accountBusinessChip").hidden = !place;

    const done = stepsFor(a);
    const current = ["applied", "approved", "paid", "installed"].find(step => !done[step]);
    document.querySelectorAll("#accountSteps li").forEach(li => {
      const isDone = Boolean(done[li.dataset.step]);
      const isCurrent = li.dataset.step === current && a.status !== "rejected";
      li.classList.toggle("done", isDone);
      if (isCurrent) li.setAttribute("aria-current", "step");
      else li.removeAttribute("aria-current");
      li.querySelector("[data-state]").textContent = isDone ? " (done)" : "";
    });
    byId("accountSteps").hidden = a.status === "rejected";
    byId("accountNext").hidden = a.status !== "pending";

    const payment = a.payment || {};
    const canPay = payment.possible === true;
    byId("accountPay").hidden = !canPay;
    byId("accountFine").hidden = !canPay || !payment.available;
    byId("accountBack").hidden = a.status !== "active";
    if (canPay) {
      renderPayOptions(payment);
      byId("accountMonths").textContent = String(payment.months || 3);
      byId("accountPlan").textContent = a.status === "approved"
        ? "Standard installation and initial configuration included. Choose how you want to pay."
        : "Keeps your Monitor service and dashboard active for another " + (payment.months || 3) + " months.";
      byId("payButton").disabled = !payment.available;
      document.querySelectorAll('input[name="payPlan"]').forEach(input => { input.disabled = !payment.available; });
      if (!payment.available && !statusText) statusText = "Online payment is being set up. Please check back soon or contact us.";
    }
    renderEmailChange(a);
    const status = byId("accountStatus");
    status.textContent = statusText || "";
    status.classList.toggle("warning", Boolean(warning));
    showOnly(accountView);
  }

  // Until the payment: where our emails go ("sa•••@gmail.com"), with "Wrong address? Change it".
  let emailChange = null;
  function renderEmailChange(a) {
    const box = byId("accountEmail");
    if (!box) return;
    const show = Boolean(window.TMEmailChange) && a.canChangeEmail === true && Boolean(a.emailHint);
    box.hidden = !show;
    if (!show) return;
    if (emailChange) emailChange.setAddress(a.emailHint);
    else emailChange = window.TMEmailChange.mount(box, { lead: "Our emails go to", address: a.emailHint });
  }

  function renderPlanStrip(a, message, warning) {
    byId("planBusiness").textContent = [a.business, a.city].filter(Boolean).join(" · ") || "Your Monitor plan";
    byId("planPaidUntil").textContent = a.paidUntil ? "Paid until " + account.longDate(a.paidUntil) : "Active";
    const installation = a.installation || {};
    const scheduled = installation.scheduled && installation.date;
    byId("planInstallation").textContent = installation.status === "Installed" ? "Installed" :
      scheduled ? `Installation: ${account.longDate(installation.date)}${installation.time ? " at " + installation.time : ""}` :
      "Installation: not scheduled yet";
    byId("planSchedule").hidden = Boolean(scheduled) || installation.status === "Installed";
    const renew = byId("planRenew");
    renew.hidden = !(a.payment && a.payment.possible);
    renew.disabled = !(a.payment && a.payment.available);
    renew.textContent = "Renew Monitor";
    const line = byId("planMessage");
    line.textContent = message || (a.renewalOpen ? `Your period ends on ${account.longDate(a.paidUntil)}. Renew to keep your dashboard active.` : "");
    line.classList.toggle("warning", Boolean(warning));
  }

  async function showDashboard(a, message, warning) {
    renderPlanStrip(a, message, warning);
    showOnly(clientApp);
    document.querySelectorAll('.reveal').forEach((el, idx) => el.style.animationDelay = (idx * 0.08) + 's');
    window.scrollTo({ top: 0, behavior: "instant" });
    showEmpty(selectedPeriod, "Loading metrics…", "Loading your location…");
    try { await loadPeriod(selectedPeriod); } catch { byId("dataStatus").textContent = "Connection error · please try again"; }
  }

  function route(a, message, warning) {
    currentAccount = a;
    if (a.status === "active") return showDashboard(a, message, warning);
    showAccountView(a, message, warning);
    byId("accountTitle").focus({ preventScroll: true });
  }

  async function refreshAccount(message, warning) {
    try {
      route(await account.account(), message, warning);
    } catch (err) {
      if (err.status === 401) return showSignIn(account.message(err));
      if (currentAccount) {
        const target = clientApp.hidden ? byId("accountStatus") : byId("planMessage");
        target.textContent = account.message(err);
        target.classList.add("warning");
      } else {
        showSignIn(account.message(err));
      }
    }
  }

  function showSignIn(errorText, noticeText) {
    currentAccount = null;
    showOnly(loginView);
    error.textContent = errorText || "";
    error.hidden = !errorText;
    notice.textContent = noticeText || "";
    notice.hidden = !noticeText;
  }

  async function startCheckout(button) {
    const label = button.textContent;
    const radios = document.querySelectorAll('input[name="payPlan"]');
    radios.forEach(input => { input.disabled = true; });
    button.disabled = true;
    button.textContent = "Opening secure payment…";
    try {
      const { data } = await account.request("/api/account/checkout", { method: "POST", body: { plan: selectedPlan() } });
      if (!/^https:\/\/checkout\.stripe\.com\//.test(String(data.url || ""))) throw Object.assign(new Error("bad_url"), { code: "fallback" });
      location.assign(data.url);
    } catch (err) {
      button.disabled = false;
      button.textContent = label;
      radios.forEach(input => { input.disabled = false; });
      if (err.status === 401) return showSignIn(account.message(err));
      if (err.code === "payment_not_possible") return refreshAccount(account.message(err), true);
      const target = clientApp.hidden ? byId("accountStatus") : byId("planMessage");
      target.textContent = account.message(err);
      target.classList.add("warning");
    }
  }

  // Back from Stripe. Render checks the payment with Stripe; Stripe also tells Render directly.
  async function confirmCheckout(sessionId, attempt = 0) {
    showAccountView(currentAccount || { status: "approved", payment: {} }, "Confirming your payment…");
    byId("accountPay").hidden = true;
    byId("accountFine").hidden = true;
    byId("accountPillText").textContent = "Payment";
    byId("accountTitle").textContent = "Confirming your payment…";
    byId("accountMessage").textContent = "This takes a few seconds. Please keep this page open.";
    try {
      const { status, data } = await account.request("/api/account/checkout/confirm", { method: "POST", body: { sessionId } });
      if (status === 202 && attempt < 6) {
        setTimeout(() => confirmCheckout(sessionId, attempt + 1), 5000);
        return;
      }
      if (status === 202) return refreshAccount("Your payment is still being processed. Refresh this page in a minute.");
      route(data.account, "Payment received, thank you. A confirmation is on its way to your email.");
    } catch (err) {
      if (err.status === 401) return showSignIn("", "Payment received. Sign in with your access code to continue.");
      refreshAccount("We could not confirm the payment yet. If you paid, it will appear here shortly.", true);
    }
  }

  /* ---------- events ---------- */

  document.querySelectorAll("[data-period]").forEach(btn => btn.addEventListener("click", async () => {
    try { await loadPeriod(btn.dataset.period); } catch { byId("dataStatus").textContent = "Connection error · previous period remains visible"; }
  }));
  document.querySelectorAll("[data-trend]").forEach(btn => btn.addEventListener("click", () => { selectedTrend = btn.dataset.trend; renderTrend(selectedTrend); }));
  document.querySelectorAll("[data-compare-range]").forEach(btn => btn.addEventListener("click", () => { selectedComparison = btn.dataset.compareRange; renderComparison(selectedComparison); }));

  let signingIn = false;
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (signingIn) return;
    error.hidden = true;
    notice.hidden = true;
    const code = account.normalizeCode(codeInput.value);
    if (!code) {
      error.textContent = codeInput.value.trim() ? "Access codes look like TM-AB12-CD34. Check the code and try again." :
        "Enter the personal access code you received when you applied.";
      error.hidden = false;
      codeInput.focus();
      return;
    }
    signingIn = true;
    signInButton.disabled = true;
    signInButton.textContent = "Signing in…";
    const slow = setTimeout(() => { signInButton.textContent = "Still signing in…"; }, 8000);
    try {
      const a = await account.signIn(code);
      codeInput.value = "";
      route(a);
    } catch (err) {
      showSignIn(account.message(err));
      codeInput.focus();
    } finally {
      clearTimeout(slow);
      signingIn = false;
      signInButton.disabled = false;
      signInButton.textContent = "Sign in";
    }
  });

  const lostToggle = byId("lostCodeToggle");
  const lostForm = byId("lostCodeForm");
  function openLostCode() {
    lostForm.hidden = false;
    lostToggle.setAttribute("aria-expanded", "true");
    byId("lostEmail").focus();
  }
  lostToggle.addEventListener("click", () => {
    if (lostForm.hidden) openLostCode();
    else { lostForm.hidden = true; lostToggle.setAttribute("aria-expanded", "false"); }
  });
  lostForm.addEventListener("submit", async event => {
    event.preventDefault();
    const email = byId("lostEmail").value.trim();
    const status = byId("lostStatus");
    const button = byId("lostCodeButton");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      status.textContent = "Please enter the email address you applied with.";
      return;
    }
    button.disabled = true;
    status.textContent = "Sending…";
    try {
      await account.request("/api/account/resend-code", { method: "POST", body: { email }, auth: false });
      status.textContent = "If this address belongs to an application, we have emailed the access code to it. Check your inbox and spam folder.";
    } catch (err) {
      status.textContent = account.message(err);
    } finally {
      button.disabled = false;
    }
  });

  byId("payButton").addEventListener("click", event => startCheckout(event.currentTarget));
  byId("planRenew").addEventListener("click", () => {
    if (!currentAccount) return;
    showAccountView(currentAccount);
    window.scrollTo({ top: 0, behavior: "instant" });
    byId("accountTitle").focus({ preventScroll: true });
  });
  byId("accountBack").addEventListener("click", () => { if (currentAccount) route(currentAccount); });
  document.querySelectorAll('input[name="payPlan"]').forEach(input => input.addEventListener("change", updatePayButton));
  byId("accountRefresh").addEventListener("click", () => {
    byId("accountStatus").textContent = "Checking…";
    byId("accountStatus").classList.remove("warning");
    refreshAccount();
  });

  navLogout.addEventListener("click", async () => {
    await account.signOut();
    showSignIn();
    codeInput.focus();
  });

  /* ---------- start ---------- */

  const params = new URLSearchParams(location.search);
  const demoMode = params.has("demo");
  if (demoMode) {
    // A clearly labelled example for visitors; no account, no backend.
    activeData = DEMO_DATA;
    byId("planStrip").hidden = true;
    showOnly(clientApp);
    setStatusChip("Demo · illustrative data", "Example storefront · illustrative figures, not customer results.", "Demo", "Illustrative example · no customer data");
    byId("demographicStatus").textContent = "Illustrative";
    byId("demographicNote").textContent = "Illustrative buckets, not observed camera data.";
    renderQuarter(null);
    renderAll("7d");
    return;
  }

  const checkout = params.get("checkout");
  const sessionId = params.get("session_id") || "";
  if (checkout) history.replaceState(null, "", location.pathname + location.hash);

  if (!account) {
    showSignIn("Sign-in is not available right now. Please try again later.");
  } else if (account.token()) {
    if (checkout === "success" && /^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) confirmCheckout(sessionId);
    else {
      showOnly(accountView);
      refreshAccount(checkout === "cancelled" ? "Payment cancelled. Nothing was charged." : "");
    }
  } else {
    showSignIn("", checkout === "success" ? "Payment received. Sign in with your access code to continue." :
      checkout === "cancelled" ? "Payment cancelled. Nothing was charged." : "");
    if (location.hash === "#lost-code") openLostCode();
  }
})();
