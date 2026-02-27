const ui = {
  adminAuthOverlay: document.getElementById("admin-auth-overlay"),
  adminAuthForm: document.getElementById("admin-auth-form"),
  adminAuthStatus: document.getElementById("admin-auth-status"),
  adminAuthUsername: document.getElementById("admin-auth-username"),
  adminAuthPassword: document.getElementById("admin-auth-password"),
  adminAuthPasswordToggle: document.getElementById("admin-auth-password-toggle"),
  adminAuthSubmit: document.getElementById("admin-auth-submit"),
  nextCrash: document.getElementById("next-crash"),
  nextRound: document.getElementById("next-round"),
  lastUpdate: document.getElementById("last-update"),
  status: document.getElementById("admin-status"),
  count: document.getElementById("count"),
  refresh: document.getElementById("refresh"),
  list: document.getElementById("next-list"),
  metricsSync: document.getElementById("metrics-sync"),
  mBankroll: document.getElementById("m-bankroll"),
  mProfit: document.getElementById("m-profit"),
  mMargin: document.getElementById("m-margin"),
  mOpenStake: document.getElementById("m-open-stake"),
  mWallets: document.getElementById("m-wallets"),
  mReserveFloor: document.getElementById("m-reserve-floor"),
  mLiquidity: document.getElementById("m-liquidity"),
  mRound: document.getElementById("m-round"),
  mUsers: document.getElementById("m-users"),
  mOpenBets: document.getElementById("m-open-bets"),
  mTodayBets: document.getElementById("m-today-bets"),
  mTodayGgr: document.getElementById("m-today-ggr"),
  mOwnerIncome: document.getElementById("m-owner-income"),
  mOwnerWithdrawn: document.getElementById("m-owner-withdrawn"),
  mOwnerNextSweep: document.getElementById("m-owner-next-sweep"),
  mBonusVault: document.getElementById("m-bonus-vault"),
  mBonusVaultWithdrawn: document.getElementById("m-bonus-vault-withdrawn"),
  kpiSync: document.getElementById("kpi-sync"),
  kpiSignups24h: document.getElementById("kpi-signups-24h"),
  kpiDepositConversion: document.getElementById("kpi-deposit-conversion"),
  kpiActiveUsers24h: document.getElementById("kpi-active-users-24h"),
  kpiBetActivation: document.getElementById("kpi-bet-activation"),
  kpiOpenFeedback: document.getElementById("kpi-open-feedback"),
  growthSync: document.getElementById("growth-sync"),
  gUsers: document.getElementById("g-users"),
  gGrowthUsers: document.getElementById("g-growth-users"),
  gReferredUsers: document.getElementById("g-referred-users"),
  gQualifiedUsers: document.getElementById("g-qualified-users"),
  gClaimsToday: document.getElementById("g-claims-today"),
  gFirstBetToday: document.getElementById("g-first-bet-today"),
  gFirstDepositToday: document.getElementById("g-first-deposit-today"),
  gPointsOutstanding: document.getElementById("g-points-outstanding"),
  gLifetimePoints: document.getElementById("g-lifetime-points"),
  gRefBonusIssuedAmount: document.getElementById("g-ref-bonus-issued-amount"),
  gRefBonusIssuedCount: document.getElementById("g-ref-bonus-issued-count"),
  gRefBonusActiveAmount: document.getElementById("g-ref-bonus-active-amount"),
  gRefBonusActiveCount: document.getElementById("g-ref-bonus-active-count"),
  growthLeaders: document.getElementById("growth-leaders"),
  registeredUsersSync: document.getElementById("registered-users-sync"),
  registeredUsersOnline: document.getElementById("registered-users-online"),
  registeredUsersSearch: document.getElementById("registered-users-search"),
  registeredUsersFilter: document.getElementById("registered-users-filter"),
  registeredUsersTableBody: document.getElementById("registered-users-table-body"),
  ownerTabWithdraw: document.getElementById("owner-tab-withdraw"),
  ownerTabSweeps: document.getElementById("owner-tab-sweeps"),
  ownerPanelWithdraw: document.getElementById("owner-panel-withdraw"),
  ownerPanelSweeps: document.getElementById("owner-panel-sweeps"),
  combinedWithdrawBalance: document.getElementById("combined-withdraw-balance"),
  combinedWithdrawDestination: document.getElementById("combined-withdraw-destination"),
  combinedWithdrawPassword: document.getElementById("combined-withdraw-password"),
  combinedWithdrawAmount: document.getElementById("combined-withdraw-amount"),
  combinedWithdrawBtn: document.getElementById("combined-withdraw-btn"),
  combinedWithdrawStatus: document.getElementById("combined-withdraw-status"),
  ownerWithdrawBalance: document.getElementById("owner-withdraw-balance"),
  ownerSweepsSync: document.getElementById("owner-sweeps-sync"),
  ownerSweepsList: document.getElementById("owner-sweeps-list"),
  bonusWalletSync: document.getElementById("bonus-wallet-sync"),
  bonusWalletBalance: document.getElementById("bonus-wallet-balance"),
  bonusWalletBalanceInline: document.getElementById("bonus-wallet-balance-inline"),
  bonusWalletRefresh: document.getElementById("bonus-wallet-refresh"),
  bonusWalletStatus: document.getElementById("bonus-wallet-status"),
  bonusWalletHistory: document.getElementById("bonus-wallet-history"),
  adminNotifSync: document.getElementById("admin-notifications-sync"),
  adminNotifScope: document.getElementById("admin-notif-scope"),
  adminNotifTargetPhone: document.getElementById("admin-notif-target-phone"),
  adminNotifPassword: document.getElementById("admin-notif-password"),
  adminNotifTitle: document.getElementById("admin-notif-title"),
  adminNotifMessage: document.getElementById("admin-notif-message"),
  adminNotifSendBtn: document.getElementById("admin-notif-send-btn"),
  adminNotifRefreshBtn: document.getElementById("admin-notif-refresh-btn"),
  adminNotifStatus: document.getElementById("admin-notif-status"),
  adminNotifList: document.getElementById("admin-notif-list"),
  feedbackSync: document.getElementById("feedback-sync"),
  feedbackFilter: document.getElementById("feedback-filter"),
  feedbackRefresh: document.getElementById("feedback-refresh"),
  feedbackList: document.getElementById("feedback-list"),
  auditSync: document.getElementById("audit-sync"),
  auditActionFilter: document.getElementById("audit-action-filter"),
  auditRefresh: document.getElementById("audit-refresh"),
  auditList: document.getElementById("audit-list"),
  riskMarginFloor: document.getElementById("risk-margin-floor"),
  riskLiquidityFloor: document.getElementById("risk-liquidity-floor"),
  riskDailyLossCap: document.getElementById("risk-daily-loss-cap"),
  riskSave: document.getElementById("risk-save"),
  riskPause: document.getElementById("risk-pause"),
  riskUnpause: document.getElementById("risk-unpause"),
  riskStatus: document.getElementById("risk-status"),
  metricSearch: document.getElementById("metric-search"),
  metricFilterCount: document.getElementById("metric-filter-count"),
  sequenceSearch: document.getElementById("sequence-search"),
  opsHealth: document.getElementById("ops-health"),
  compactToggle: document.getElementById("compact-toggle"),
  adminLogoutBtn: document.getElementById("admin-logout-btn"),
};

let pollTimer = null;
let growthPollTick = 0;
let usersPollTick = 0;
let sweepsPollTick = 0;
let metricsPollTick = 0;
let feedbackPollTick = 0;
let bonusWalletPollTick = 0;
let notificationsPollTick = 0;
let kpiPollTick = 0;
let auditPollTick = 0;
let activeOwnerIncomeTab = "withdraw";
let latestUpcomingPayload = null;
let latestUpcomingValues = [];
let latestRegisteredUsersRows = [];
let latestRegisteredUsersNowTs = Date.now();
let latestRegisteredUsersMaxEligibleDeposits = 10;
let latestOwnerIncomeBalance = 0;
let latestBonusVaultBalance = 0;
let registeredUsersSearchTouched = false;
let adminAuthenticated = false;
let opsState = {
  upstream: "warn",
  metrics: "warn",
  kpis: "warn",
  growth: "warn",
  users: "warn",
  sweeps: "warn",
  bonusWallet: "warn",
  notifications: "warn",
  feedback: "warn",
  audit: "warn",
};
const OWNER_SWEEPS_HISTORY_LIMIT = 120;
const ADMIN_ONLINE_WINDOW_MS = 90_000;
const COMPACT_MODE_KEY = "adminCompactMode";
const prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const FAST_POLL_MS = 1500;
const HIDDEN_POLL_MS = 5000;
const fmtKES = new Intl.NumberFormat("en-KE", {
  style: "currency",
  currency: "KES",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function fmtMult(v) {
  return `${Number(v).toFixed(2)}x`;
}

function fmtMoney(v) {
  const n = Number(v);
  return fmtKES.format(Number.isFinite(n) ? n : 0);
}

function fmtPct(v) {
  const n = Number(v);
  return `${Number.isFinite(n) ? n.toFixed(2) : "0.00"}%`;
}

function fmtWhole(v) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n).toLocaleString("en-KE") : "0";
}

function round2(v) {
  const n = Number(v);
  return Number.isFinite(n) ? Number(n.toFixed(2)) : 0;
}

function isOnlineFlag(value) {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value > 0;
  if (typeof value === "string") {
    const v = value.trim().toLowerCase();
    return v === "1" || v === "true" || v === "yes" || v === "online";
  }
  return false;
}

function isUserOnlineRow(row, nowTs = Date.now()) {
  if (isOnlineFlag(row?.online)) return true;
  const lastSeenAt = Number(row?.lastSeenAt || 0);
  if (Number.isFinite(lastSeenAt) && lastSeenAt > 0) {
    return (Number(nowTs) - lastSeenAt) <= ADMIN_ONLINE_WINDOW_MS;
  }
  return false;
}

function nowText() {
  return new Date().toLocaleTimeString();
}

function normalizePhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  return "";
}

function displayPhone(raw) {
  const n = normalizePhone(raw);
  if (!n) return String(raw || "").trim();
  return `0${n.slice(3)}`;
}

function timeText(ts) {
  const t = Number(ts);
  if (!Number.isFinite(t) || t <= 0) return "-";
  return new Date(t).toLocaleTimeString();
}

function dateTimeText(ts) {
  const t = Number(ts);
  if (!Number.isFinite(t) || t <= 0) return "-";
  return new Date(t).toLocaleString();
}

function ageText(ts, nowTs = Date.now()) {
  const t = Number(ts);
  if (!Number.isFinite(t) || t <= 0) return "-";
  const sec = Math.max(0, Math.round((Number(nowTs) - t) / 1000));
  if (sec < 60) return `${sec}s ago`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = (min / 60).toFixed(1);
  return `${hr}h ago`;
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function updateCombinedWithdrawBalances() {
  const owner = round2(Math.max(0, Number(latestOwnerIncomeBalance) || 0));
  const bonus = round2(Math.max(0, Number(latestBonusVaultBalance) || 0));
  const combined = round2(owner + bonus);
  if (ui.ownerWithdrawBalance) ui.ownerWithdrawBalance.textContent = fmtMoney(owner);
  if (ui.bonusWalletBalanceInline) ui.bonusWalletBalanceInline.textContent = fmtMoney(bonus);
  if (ui.combinedWithdrawBalance) ui.combinedWithdrawBalance.textContent = fmtMoney(combined);
}

function isAdminAuthError(err) {
  return !!(err && err.code === "ADMIN_AUTH_REQUIRED");
}

function setAdminPasswordVisibility(visible) {
  if (!ui.adminAuthPassword) return;
  const show = !!visible;
  ui.adminAuthPassword.type = show ? "text" : "password";
  if (ui.adminAuthPasswordToggle) {
    ui.adminAuthPasswordToggle.textContent = show ? "Hide" : "Show";
    ui.adminAuthPasswordToggle.setAttribute("aria-pressed", show ? "true" : "false");
  }
}

function setAdminAuthPrompt(required, message = "") {
  const showPrompt = !!required;
  document.body.classList.toggle("admin-auth-required", showPrompt);
  if (ui.adminAuthOverlay) {
    ui.adminAuthOverlay.setAttribute("aria-hidden", showPrompt ? "false" : "true");
  }
  if (ui.adminAuthStatus && message) {
    ui.adminAuthStatus.textContent = message;
    ui.adminAuthStatus.classList.remove("good", "bad");
    ui.adminAuthStatus.classList.add(showPrompt ? "bad" : "good");
  }
  if (ui.adminLogoutBtn) {
    ui.adminLogoutBtn.disabled = !adminAuthenticated;
  }
  if (showPrompt) {
    setAdminPasswordVisibility(false);
    if (ui.adminAuthPassword) ui.adminAuthPassword.value = "";
    if (ui.adminAuthSubmit) ui.adminAuthSubmit.disabled = false;
    requestAnimationFrame(() => {
      if (ui.adminAuthUsername) ui.adminAuthUsername.focus();
    });
  }
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

function handleAdminUnauthorized(message = "Admin session expired. Sign in again.") {
  adminAuthenticated = false;
  stopPolling();
  setAdminAuthPrompt(true, message);
}

async function adminFetch(url, options = {}) {
  const res = await fetch(url, options);
  if (res.status === 401) {
    handleAdminUnauthorized("Admin authentication required.");
    const err = new Error("Admin authentication required");
    err.code = "ADMIN_AUTH_REQUIRED";
    throw err;
  }
  return res;
}

function setOpsState(key, status) {
  if (!Object.prototype.hasOwnProperty.call(opsState, key)) return;
  if (!["good", "warn", "bad"].includes(status)) return;
  opsState[key] = status;
}

function refreshOpsHealth() {
  if (!ui.opsHealth) return;
  const statuses = Object.values(opsState);
  if (statuses.includes("bad")) {
    ui.opsHealth.className = "health-pill bad";
    ui.opsHealth.textContent = "Attention Needed";
    return;
  }
  if (statuses.every((status) => status === "good")) {
    ui.opsHealth.className = "health-pill good";
    ui.opsHealth.textContent = "All Systems Healthy";
    return;
  }
  ui.opsHealth.className = "health-pill warn";
  ui.opsHealth.textContent = "Sync In Progress";
}

function applyMetricFilter() {
  const cards = document.querySelectorAll(".metric-card");
  const query = String(ui.metricSearch?.value || "").trim().toLowerCase();
  let visibleCount = 0;
  cards.forEach((card) => {
    const haystack = card.textContent ? card.textContent.toLowerCase() : "";
    const show = !query || haystack.includes(query);
    card.classList.toggle("hidden", !show);
    if (show) visibleCount += 1;
  });
  if (ui.metricFilterCount) {
    ui.metricFilterCount.textContent = query
      ? `Showing ${visibleCount} matching cards.`
      : "Showing all metric cards.";
  }
}

function resetRegisteredUsersSearchField(forceUntouched = false) {
  if (!ui.registeredUsersSearch) return;
  if (forceUntouched) registeredUsersSearchTouched = false;
  ui.registeredUsersSearch.value = "";
}

function renderUpcomingList(values, payload) {
  if (!ui.list) return;
  ui.list.innerHTML = "";
  if (!values.length) {
    const li = document.createElement("li");
    const msg = document.createElement("span");
    msg.textContent = "No sequence rows match the active filter.";
    li.append(msg);
    ui.list.appendChild(li);
    return;
  }

  values.forEach((item, idx) => {
    const li = document.createElement("li");
    if (idx === 0) li.classList.add("first");

    const nonce = document.createElement("span");
    nonce.className = "pill-id";
    nonce.textContent = `#${item.nonce}`;

    const cap = Number.isFinite(Number(item.sequenceCap)) ? Number(item.sequenceCap) : Number(item.crashPoint);
    const actual = Number.isFinite(Number(item.actualCrashPoint)) ? Number(item.actualCrashPoint) : Number(item.crashPoint);

    const value = document.createElement("strong");
    value.textContent = `${fmtMult(actual)} (cap ${fmtMult(cap)})`;

    const seq = document.createElement("span");
    const phaseLabel = item.phase === "current" ? "Current" : "Upcoming";
    const sequenceLen = Number.isFinite(Number(payload?.fixedSequenceLength)) ? Number(payload.fixedSequenceLength) : "-";
    seq.textContent = `${phaseLabel} | sequence slot: ${item.sequenceIndex}/${sequenceLen}`;

    li.append(nonce, value, seq);
    ui.list.appendChild(li);
  });
}

function applySequenceFilter() {
  const query = String(ui.sequenceSearch?.value || "").trim().toLowerCase();
  if (!latestUpcomingValues.length) {
    renderUpcomingList([], latestUpcomingPayload);
    return;
  }
  if (!query) {
    renderUpcomingList(latestUpcomingValues, latestUpcomingPayload);
    return;
  }
  const filtered = latestUpcomingValues.filter((item) => {
    const nonce = String(item?.nonce || "");
    const cap = Number.isFinite(Number(item?.sequenceCap)) ? Number(item.sequenceCap) : Number(item?.crashPoint);
    const actual = Number.isFinite(Number(item?.actualCrashPoint)) ? Number(item.actualCrashPoint) : Number(item?.crashPoint);
    const phase = String(item?.phase || "");
    return (
      nonce.includes(query) ||
      fmtMult(actual).toLowerCase().includes(query) ||
      fmtMult(cap).toLowerCase().includes(query) ||
      phase.toLowerCase().includes(query)
    );
  });
  renderUpcomingList(filtered, latestUpcomingPayload);
}

function applyCompactMode(enabled) {
  document.body.classList.toggle("compact", !!enabled);
  if (ui.compactToggle) {
    ui.compactToggle.textContent = enabled ? "Comfort Mode" : "Compact Mode";
  }
}

function initUiEnhancements() {
  if (ui.metricSearch) {
    ui.metricSearch.addEventListener("input", applyMetricFilter);
  }
  if (ui.sequenceSearch) {
    ui.sequenceSearch.addEventListener("input", applySequenceFilter);
  }
  if (ui.compactToggle) {
    let initialCompact = false;
    try {
      initialCompact = localStorage.getItem(COMPACT_MODE_KEY) === "1";
    } catch {
      initialCompact = false;
    }
    applyCompactMode(initialCompact);
    ui.compactToggle.addEventListener("click", () => {
      const enabled = !document.body.classList.contains("compact");
      applyCompactMode(enabled);
      try {
        localStorage.setItem(COMPACT_MODE_KEY, enabled ? "1" : "0");
      } catch {
        // Ignore preference persistence failures.
      }
    });
  }
  document.querySelectorAll("[data-scroll-target]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-scroll-target");
      const target = id ? document.getElementById(id) : null;
      if (target) {
        target.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
      }
    });
  });
  document.querySelectorAll("[data-scroll-top]").forEach((btn) => {
    btn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    });
  });
  applyMetricFilter();
  refreshOpsHealth();
}

function renderValues(payload) {
  const values = Array.isArray(payload.values) ? payload.values : [];
  latestUpcomingPayload = payload;
  latestUpcomingValues = values;
  const first = values[0];

  if (first) {
    const cap = Number.isFinite(Number(first.sequenceCap)) ? Number(first.sequenceCap) : Number(first.crashPoint);
    const actual = Number.isFinite(Number(first.actualCrashPoint)) ? Number(first.actualCrashPoint) : Number(first.crashPoint);
    ui.nextCrash.textContent = fmtMult(actual);
    if (first.phase === "current") {
      ui.nextRound.textContent = `Current round #${first.roundId} | nonce ${first.nonce} | actual ${fmtMult(actual)} | cap ${fmtMult(cap)} | sequence #${first.sequenceIndex}`;
    } else {
      ui.nextRound.textContent = `Next round nonce ${first.nonce} | cap ${fmtMult(cap)} | sequence #${first.sequenceIndex}`;
    }
  } else {
    ui.nextCrash.textContent = "-";
    ui.nextRound.textContent = "No upcoming values returned.";
  }

  applySequenceFilter();

  ui.lastUpdate.textContent = `Last update: ${nowText()}`;
}

function renderMetrics(payload) {
  const house = payload?.house || {};
  const live = payload?.live || {};
  const today = payload?.today || {};
  const round = live.currentRound;

  if (ui.mBankroll) ui.mBankroll.textContent = fmtMoney(house.bankroll);
  if (ui.mProfit) ui.mProfit.textContent = fmtMoney(house.totalProfit);
  if (ui.mMargin) ui.mMargin.textContent = fmtPct(house.realizedMarginPercent);
  if (ui.mOpenStake) ui.mOpenStake.textContent = fmtMoney(live.openStake);
  if (ui.mWallets) ui.mWallets.textContent = fmtMoney(live.totalUserBalances);
  if (ui.mReserveFloor) ui.mReserveFloor.textContent = fmtMoney(house.reserveFloorAmount);
  if (ui.mLiquidity) ui.mLiquidity.textContent = fmtMoney(house.freePayoutLiquidity);
  if (ui.mUsers) ui.mUsers.textContent = Number(live.users || 0).toLocaleString();
  if (ui.mOpenBets) ui.mOpenBets.textContent = Number(live.openBets || 0).toLocaleString();
  if (ui.mTodayBets) ui.mTodayBets.textContent = Number(today.totalBets || 0).toLocaleString();
  if (ui.mTodayGgr) ui.mTodayGgr.textContent = fmtMoney(today.grossGamingRevenue);
  if (ui.mOwnerIncome) ui.mOwnerIncome.textContent = fmtMoney(house.ownerIncomeBalance);
  latestOwnerIncomeBalance = round2(house.ownerIncomeBalance);
  updateCombinedWithdrawBalances();
  if (ui.combinedWithdrawDestination) {
    ui.combinedWithdrawDestination.textContent = String(house.adminWithdrawLockedPhone || "0701577917");
  }
  if (ui.mOwnerWithdrawn) ui.mOwnerWithdrawn.textContent = fmtMoney(house.ownerIncomeWithdrawn);
  if (ui.mOwnerNextSweep) {
    const rate = Number(house.ownerSweepRatePercent || 0);
    ui.mOwnerNextSweep.textContent = `${timeText(house.ownerNextSweepAt)} (${rate.toFixed(2)}%)`;
  }

  if (ui.mRound) {
    if (round && Number.isInteger(round.nonce)) {
      const cap = Number.isFinite(Number(round.sequenceCap)) ? Number(round.sequenceCap) : Number(round.crashPoint);
      const actual = Number.isFinite(Number(round.actualCrashPoint)) ? Number(round.actualCrashPoint) : Number(round.crashPoint);
      ui.mRound.textContent = `#${round.nonce} · ${round.status} · actual ${fmtMult(actual)} · cap ${fmtMult(cap)}`;
    } else {
      ui.mRound.textContent = "-";
    }
  }

  if (ui.metricsSync) {
    ui.metricsSync.textContent = `Updated ${nowText()}`;
  }

  if (ui.riskStatus) {
    const paused = !!house.bettingPaused;
    if (paused) {
      ui.riskStatus.innerHTML = `<span class="bad">Betting paused${house.pauseManualOnly ? " (manual unlock required)" : ""}: ${house.pauseReason || "No reason set"}.</span>`;
    } else {
      ui.riskStatus.innerHTML = '<span class="good">Betting active.</span>';
    }
  }
  if (ui.riskMarginFloor && document.activeElement !== ui.riskMarginFloor) {
    ui.riskMarginFloor.value = Number(house.marginFloorPercent || 0).toFixed(2);
  }
  if (ui.riskLiquidityFloor && document.activeElement !== ui.riskLiquidityFloor) {
    ui.riskLiquidityFloor.value = String(Math.round(Number(house.liquidityFloorAmount || 0)));
  }
  if (ui.riskDailyLossCap && document.activeElement !== ui.riskDailyLossCap) {
    ui.riskDailyLossCap.value = String(Math.round(Number(house.dailyMaxLossCap || 0)));
  }
  applyMetricFilter();
}

function renderKpis(payload) {
  const kpis = payload?.kpis || {};
  if (ui.kpiSignups24h) ui.kpiSignups24h.textContent = fmtWhole(kpis.signups24h);
  if (ui.kpiDepositConversion) ui.kpiDepositConversion.textContent = fmtPct(kpis.depositConversionRate);
  if (ui.kpiActiveUsers24h) ui.kpiActiveUsers24h.textContent = fmtWhole(kpis.activeUsers24h);
  if (ui.kpiBetActivation) ui.kpiBetActivation.textContent = fmtPct(kpis.betActivationRate);
  if (ui.kpiOpenFeedback) ui.kpiOpenFeedback.textContent = fmtWhole(kpis.openFeedbackCount);
  if (ui.kpiSync) ui.kpiSync.textContent = `Updated ${nowText()}`;
  applyMetricFilter();
}

function compactAuditDetails(details) {
  if (details === null || details === undefined) return "-";
  if (typeof details === "string") {
    return details.length > 110 ? `${details.slice(0, 110)}...` : details;
  }
  try {
    const text = JSON.stringify(details);
    return text.length > 110 ? `${text.slice(0, 110)}...` : text;
  } catch {
    return String(details);
  }
}

function renderAuditTrail(payload) {
  if (!ui.auditList) return;
  const rows = Array.isArray(payload?.rows) ? payload.rows : [];
  ui.auditList.innerHTML = "";
  if (!rows.length) {
    const li = document.createElement("li");
    const msg = document.createElement("span");
    msg.textContent = "No audit entries in this view.";
    li.append(msg);
    ui.auditList.appendChild(li);
  } else {
    rows.forEach((row) => {
      const li = document.createElement("li");

      const id = document.createElement("span");
      id.className = "pill-id";
      id.textContent = `#${Number(row.id) || 0}`;

      const action = document.createElement("strong");
      action.textContent = String(row.action || "event");

      const body = document.createElement("span");
      const target = row.targetType ? `${row.targetType}:${row.targetId || "-"}` : "-";
      body.textContent =
        `${String(row.actor || "admin")} | ${target} | ${compactAuditDetails(row.details)} | ${dateTimeText(row.createdAt)}`;

      li.append(id, action, body);
      ui.auditList.appendChild(li);
    });
  }
  if (ui.auditSync) ui.auditSync.textContent = `Updated ${nowText()}`;
}

function renderGrowthMetrics(payload) {
  const growth = payload?.growth || {};

  if (ui.gUsers) ui.gUsers.textContent = fmtWhole(growth.users);
  if (ui.gGrowthUsers) ui.gGrowthUsers.textContent = fmtWhole(growth.growthUsers);
  if (ui.gReferredUsers) ui.gReferredUsers.textContent = fmtWhole(growth.referredUsers);
  if (ui.gQualifiedUsers) ui.gQualifiedUsers.textContent = fmtWhole(growth.qualifiedUsers);
  if (ui.gClaimsToday) ui.gClaimsToday.textContent = fmtWhole(growth.claimsToday);
  if (ui.gFirstBetToday) ui.gFirstBetToday.textContent = fmtWhole(growth.firstBetAwardsToday);
  if (ui.gFirstDepositToday) ui.gFirstDepositToday.textContent = fmtWhole(growth.firstDepositAwardsToday);
  if (ui.gPointsOutstanding) ui.gPointsOutstanding.textContent = fmtWhole(growth.pointsOutstanding);
  if (ui.gLifetimePoints) ui.gLifetimePoints.textContent = fmtWhole(growth.lifetimePoints);
  if (ui.gRefBonusIssuedAmount) ui.gRefBonusIssuedAmount.textContent = fmtMoney(growth.referralDepositBonusIssuedAmount);
  if (ui.gRefBonusIssuedCount) ui.gRefBonusIssuedCount.textContent = fmtWhole(growth.referralDepositBonusIssuedCount);
  if (ui.gRefBonusActiveAmount) ui.gRefBonusActiveAmount.textContent = fmtMoney(growth.referralDepositBonusActiveAmount);
  if (ui.gRefBonusActiveCount) ui.gRefBonusActiveCount.textContent = fmtWhole(growth.referralDepositBonusActiveCount);

  if (ui.growthLeaders) {
    ui.growthLeaders.innerHTML = "";
    const leaders = Array.isArray(growth.leaders) ? growth.leaders : [];
    if (!leaders.length) {
      const li = document.createElement("li");
      const msg = document.createElement("span");
      msg.textContent = "No growth leaderboard data yet.";
      li.append(msg);
      ui.growthLeaders.appendChild(li);
    } else {
      leaders.slice(0, 8).forEach((row) => {
        const li = document.createElement("li");
        const rank = document.createElement("span");
        rank.className = "pill-id";
        rank.textContent = `#${Math.max(1, Number(row?.rank) || 0)}`;

        const user = document.createElement("span");
        user.textContent = String(row?.user || "User");

        const points = document.createElement("strong");
        points.textContent = `${fmtWhole(row?.lifetimePoints)} pts`;

        li.append(rank, user, points);
        ui.growthLeaders.appendChild(li);
      });
    }
  }

  if (ui.growthSync) ui.growthSync.textContent = `Updated ${nowText()}`;
  applyMetricFilter();
}

function doesRegisteredUserMatchQuery(row, query) {
  const q = String(query || "").trim().toLowerCase().replace(/^#/, "");
  if (!q) return true;
  const id = String(row?.id || "");
  const phone = String(row?.phone || "").toLowerCase();
  const referralCode = String(row?.referralCode || "").toLowerCase();
  return id.includes(q) || phone.includes(q) || referralCode.includes(q);
}

function renderRegisteredUsersTableRows(rows = []) {
  if (!ui.registeredUsersTableBody) return;
  ui.registeredUsersTableBody.innerHTML = "";

  if (!rows.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 6;
    td.className = "registered-users-empty";
    td.textContent = "No users found for this filter.";
    tr.appendChild(td);
    ui.registeredUsersTableBody.appendChild(tr);
    return;
  }

  rows.forEach((row) => {
    const tr = document.createElement("tr");
    const isOnline = isUserOnlineRow(row, latestRegisteredUsersNowTs);
    const cashBalance = Number(row?.balance || 0);
    const bonusBalance = Number(row?.bonusBalance || 0);
    const totalWallet = cashBalance + bonusBalance;
    const referralsCount = Math.max(0, Number(row?.referralsCount || 0));
    const qualified = Math.max(0, Number(row?.qualifiedReferrals || 0));
    const used = Math.max(0, Number(row?.referralBonusEligibleUsed || 0));
    const activeAmount = fmtMoney(Number(row?.referralBonusActiveAmount || 0));
    const activeCount = Math.max(0, Number(row?.referralBonusActiveCount || 0));

    const idCell = document.createElement("td");
    idCell.textContent = `#${fmtWhole(row?.id)}`;

    const phoneCell = document.createElement("td");
    phoneCell.textContent = String(row?.phone || "-");

    const statusCell = document.createElement("td");
    statusCell.className = isOnline ? "registered-status-online" : "registered-status-offline";
    statusCell.textContent = isOnline ? "Online" : "Offline";

    const walletCell = document.createElement("td");
    walletCell.textContent = `${fmtMoney(totalWallet)} (cash ${fmtMoney(cashBalance)}, bonus ${fmtMoney(bonusBalance)})`;

    const referralCell = document.createElement("td");
    referralCell.textContent =
      `Ref ${fmtWhole(referralsCount)} | Qualified ${fmtWhole(qualified)} | ` +
      `Eligible used ${fmtWhole(used)}/${fmtWhole(latestRegisteredUsersMaxEligibleDeposits)} | ` +
      `Active ${activeAmount} (${fmtWhole(activeCount)})`;

    const seenCell = document.createElement("td");
    seenCell.textContent = isOnline ? "active now" : ageText(row?.lastSeenAt, latestRegisteredUsersNowTs);

    tr.append(idCell, phoneCell, statusCell, walletCell, referralCell, seenCell);
    ui.registeredUsersTableBody.appendChild(tr);
  });
}

function applyRegisteredUsersFilter() {
  const queryRaw = String(ui.registeredUsersSearch?.value || "").trim();
  const query = registeredUsersSearchTouched ? queryRaw : "";
  const filter = String(ui.registeredUsersFilter?.value || "all");
  const rows = Array.isArray(latestRegisteredUsersRows) ? latestRegisteredUsersRows : [];

  let filtered = rows.filter((row) => {
    const isOnline = isUserOnlineRow(row, latestRegisteredUsersNowTs);
    if (filter === "online" && !isOnline) return false;
    if (filter === "offline" && isOnline) return false;
    return doesRegisteredUserMatchQuery(row, query);
  });

  // Fallback: keep table usable even if online-window heuristics disagree with row flags.
  if (!filtered.length && !query && rows.length) {
    if (filter === "online") {
      filtered = rows.filter((row) => isOnlineFlag(row?.online));
    } else if (filter === "offline") {
      filtered = rows.filter((row) => !isOnlineFlag(row?.online));
    } else {
      filtered = rows.slice();
    }
  }

  if (!filtered.length && !query && filter === "all" && rows.length) {
    renderRegisteredUsersTableRows(rows);
    return;
  }

  renderRegisteredUsersTableRows(filtered);
}

function renderRegisteredUsers(payload) {
  const users = Array.isArray(payload?.users) ? payload.users : [];
  const summary = payload?.summary || {};
  latestRegisteredUsersRows = users;
  latestRegisteredUsersNowTs = Number(payload?.serverTime) || Date.now();
  latestRegisteredUsersMaxEligibleDeposits = Math.max(1, Number(summary?.maxEligibleDeposits || 10));

  // Prevent browser autofill values (like admin username) from silently filtering rows.
  if (ui.registeredUsersSearch && !registeredUsersSearchTouched && ui.registeredUsersSearch.value) {
    ui.registeredUsersSearch.value = "";
  }

  if (ui.registeredUsersOnline) {
    const onlineInRows = users.reduce((acc, row) => acc + (isUserOnlineRow(row, latestRegisteredUsersNowTs) ? 1 : 0), 0);
    const totalUsers = Number.isFinite(Number(summary?.totalUsers)) ? Number(summary.totalUsers) : users.length;
    ui.registeredUsersOnline.textContent = `${fmtWhole(onlineInRows)} / ${fmtWhole(totalUsers)}`;
  }

  applyRegisteredUsersFilter();

  if (ui.registeredUsersSync) ui.registeredUsersSync.textContent = `Updated ${nowText()}`;
}

function renderOwnerIncomeHistory(payload) {
  if (!ui.ownerSweepsList) return;
  const rows = Array.isArray(payload?.history) ? payload.history : [];
  ui.ownerSweepsList.innerHTML = "";

  if (!rows.length) {
    const li = document.createElement("li");
    const msg = document.createElement("span");
    msg.textContent = "No sweeps yet.";
    li.append(msg);
    ui.ownerSweepsList.appendChild(li);
  } else {
    rows.forEach((row) => {
      const li = document.createElement("li");

      const id = document.createElement("span");
      id.className = "pill-id";
      id.textContent = `#${Number(row.id) || 0}`;

      const amount = document.createElement("strong");
      const isDebit = String(row.direction || "").toLowerCase() === "debit";
      amount.textContent = `${isDebit ? "-" : "+"}${fmtMoney(row.amount)}`;
      amount.className = isDebit ? "bad" : "good";

      const note = document.createElement("span");
      note.textContent = `${row.note || "Sweep"} | ${dateTimeText(row.createdAt)}`;

      const balance = document.createElement("span");
      balance.className = "owner-sweep-balance";
      balance.textContent = `Vault: ${fmtMoney(row.balanceAfter)}`;

      li.append(id, amount, note, balance);
      ui.ownerSweepsList.appendChild(li);
    });
  }

  if (ui.ownerSweepsSync) {
    ui.ownerSweepsSync.textContent = `Updated ${nowText()}`;
  }
}

function renderBonusWallet(payload) {
  const vault = payload?.vault || {};
  latestBonusVaultBalance = round2(vault.balance);
  if (ui.mBonusVault) ui.mBonusVault.textContent = fmtMoney(vault.balance);
  if (ui.mBonusVaultWithdrawn) ui.mBonusVaultWithdrawn.textContent = fmtMoney(vault.withdrawn);
  if (ui.bonusWalletBalance) ui.bonusWalletBalance.textContent = fmtMoney(vault.balance);
  updateCombinedWithdrawBalances();

  if (ui.bonusWalletHistory) {
    const rows = Array.isArray(payload?.history) ? payload.history : [];
    ui.bonusWalletHistory.innerHTML = "";
    if (!rows.length) {
      const li = document.createElement("li");
      const msg = document.createElement("span");
      msg.textContent = "No bonus wallet movements yet.";
      li.append(msg);
      ui.bonusWalletHistory.appendChild(li);
    } else {
      rows.forEach((row) => {
        const li = document.createElement("li");
        const id = document.createElement("span");
        id.className = "pill-id";
        id.textContent = `#${Number(row.id) || 0}`;

        const amount = document.createElement("strong");
        const isDebit = String(row.direction || "").toLowerCase() === "debit";
        amount.textContent = `${isDebit ? "-" : "+"}${fmtMoney(row.amount)}`;
        amount.className = isDebit ? "bad" : "good";

        const note = document.createElement("span");
        note.textContent = `${row.note || "Bonus wallet"} | ${dateTimeText(row.createdAt)}`;

        const balance = document.createElement("span");
        balance.className = "owner-sweep-balance";
        balance.textContent = `Balance: ${fmtMoney(row.balanceAfter)}`;

        li.append(id, amount, note, balance);
        ui.bonusWalletHistory.appendChild(li);
      });
    }
  }

  if (ui.bonusWalletSync) ui.bonusWalletSync.textContent = `Updated ${nowText()}`;
}

function renderAdminNotifications(payload) {
  if (!ui.adminNotifList) return;
  const rows = Array.isArray(payload?.notifications) ? payload.notifications : [];
  ui.adminNotifList.innerHTML = "";
  if (!rows.length) {
    const li = document.createElement("li");
    const msg = document.createElement("span");
    msg.textContent = "No notifications sent yet.";
    li.append(msg);
    ui.adminNotifList.appendChild(li);
  } else {
    rows.forEach((row) => {
      const li = document.createElement("li");

      const id = document.createElement("span");
      id.className = "pill-id";
      id.textContent = `#${Number(row.id) || 0}`;

      const scope = document.createElement("strong");
      const isAll = String(row.scope || "all") === "all";
      scope.className = isAll ? "good" : "";
      scope.textContent = isAll ? "all users" : row.targetPhone ? row.targetPhone : "specific user";

      const body = document.createElement("span");
      const title = String(row.title || "Notification");
      const text = String(row.message || "");
      const compactText = text.length > 90 ? `${text.slice(0, 90)}...` : text;
      body.textContent = `${title} | ${compactText} | ${dateTimeText(row.createdAt)}`;

      li.append(id, scope, body);
      ui.adminNotifList.appendChild(li);
    });
  }

  if (ui.adminNotifSync) ui.adminNotifSync.textContent = `Updated ${nowText()}`;
}

function updateNotificationFormMode() {
  const scope = String(ui.adminNotifScope?.value || "all");
  const isAll = scope !== "user";
  if (ui.adminNotifTargetPhone) {
    ui.adminNotifTargetPhone.disabled = isAll;
    ui.adminNotifTargetPhone.placeholder = isAll ? "Target not required for all users" : "Target phone (e.g. 07XXXXXXXX)";
  }
  if (ui.adminNotifPassword) {
    ui.adminNotifPassword.disabled = !isAll;
    ui.adminNotifPassword.placeholder = isAll
      ? "Re-enter admin password (required for all users)"
      : "Password not required for single-user send";
  }
}

function openBanDeskForUser(phone, userId = null) {
  const normalized = normalizePhone(phone);
  if (!normalized) return;
  const params = new URLSearchParams();
  params.set("phone", normalized);
  if (Number.isInteger(Number(userId)) && Number(userId) > 0) {
    params.set("userId", String(Number(userId)));
  }
  window.location.href = `/admin-users.html?${params.toString()}`;
}

function prepareSingleUserNotification(phone) {
  const normalized = normalizePhone(phone);
  if (!normalized) return false;
  if (ui.adminNotifScope) ui.adminNotifScope.value = "user";
  updateNotificationFormMode();
  if (ui.adminNotifTargetPhone) ui.adminNotifTargetPhone.value = displayPhone(normalized);
  if (ui.adminNotifTitle && !String(ui.adminNotifTitle.value || "").trim()) {
    ui.adminNotifTitle.value = "Support Update";
  }
  if (ui.adminNotifMessage) ui.adminNotifMessage.focus();
  const notificationsSection = document.getElementById("sec-notifications");
  notificationsSection?.scrollIntoView({ behavior: "smooth", block: "start" });
  if (ui.adminNotifStatus) {
    ui.adminNotifStatus.innerHTML = `<span class="good">Prepared message composer for ${displayPhone(normalized)}.</span>`;
  }
  return true;
}

function renderFeedbackInbox(payload) {
  if (!ui.feedbackList) return;
  const rows = Array.isArray(payload?.feedback) ? payload.feedback : [];
  ui.feedbackList.innerHTML = "";

  if (!rows.length) {
    const li = document.createElement("li");
    const msg = document.createElement("span");
    msg.textContent = "No customer messages in this filter.";
    li.append(msg);
    ui.feedbackList.appendChild(li);
  } else {
    rows.forEach((row) => {
      const li = document.createElement("li");

      const id = document.createElement("span");
      id.className = "pill-id";
      id.textContent = `#${Number(row.id) || 0}`;

      const status = document.createElement("strong");
      const isResolved = String(row.status || "open") === "resolved";
      status.className = isResolved ? "good" : "";
      status.textContent = isResolved ? "reviewed" : "new";

      const phonePill = document.createElement("span");
      phonePill.className = "pill-id";
      const phoneNormalized = normalizePhone(row.phone || "");
      phonePill.textContent = phoneNormalized ? displayPhone(phoneNormalized) : "no-phone";

      const body = document.createElement("div");
      const msg = document.createElement("div");
      msg.className = "feedback-message";
      msg.textContent = String(row.message || "");
      const meta = document.createElement("div");
      meta.className = "feedback-meta";
      const phone = phoneNormalized ? ` | ${displayPhone(phoneNormalized)}` : "";
      const note = row.adminNote ? ` | note: ${row.adminNote}` : "";
      meta.textContent = `${String(row.category || "general")} | ${dateTimeText(row.createdAt)}${phone}${note}`;
      body.append(msg, meta);

      const actions = document.createElement("div");
      actions.className = "feedback-actions";
      if (phoneNormalized) {
        const openDeskBtn = document.createElement("button");
        openDeskBtn.type = "button";
        openDeskBtn.className = "btn";
        openDeskBtn.dataset.feedbackOpenUserPhone = phoneNormalized;
        openDeskBtn.dataset.feedbackOpenUserId = row.userId ? String(row.userId) : "";
        openDeskBtn.textContent = "Open Ban Desk";

        const messageBtn = document.createElement("button");
        messageBtn.type = "button";
        messageBtn.className = "btn";
        messageBtn.dataset.feedbackMessageUserPhone = phoneNormalized;
        messageBtn.textContent = "Message User";
        actions.append(openDeskBtn, messageBtn);
      }
      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "btn";
      toggleBtn.dataset.feedbackId = String(row.id);
      toggleBtn.dataset.feedbackStatus = isResolved ? "open" : "resolved";
      toggleBtn.textContent = isResolved ? "Mark as New" : "Mark as Reviewed";
      actions.append(toggleBtn);

      li.append(id, status, phonePill, body, actions);
      ui.feedbackList.appendChild(li);
    });
  }

  if (ui.feedbackSync) ui.feedbackSync.textContent = `Updated ${nowText()}`;
}

function setOwnerIncomeTab(tab) {
  activeOwnerIncomeTab = tab === "sweeps" ? "sweeps" : "withdraw";
  const isSweeps = activeOwnerIncomeTab === "sweeps";

  if (ui.ownerTabWithdraw) ui.ownerTabWithdraw.classList.toggle("active", !isSweeps);
  if (ui.ownerTabSweeps) ui.ownerTabSweeps.classList.toggle("active", isSweeps);
  if (ui.ownerPanelWithdraw) ui.ownerPanelWithdraw.classList.toggle("active", !isSweeps);
  if (ui.ownerPanelSweeps) ui.ownerPanelSweeps.classList.toggle("active", isSweeps);

  if (isSweeps) fetchOwnerIncomeHistory();
}

async function fetchUpcoming() {
  const requested = clamp(Math.floor(Number(ui.count.value) || 20), 1, 100);
  ui.count.value = String(requested);

  try {
    const res = await adminFetch(`/api/admin/next-crashes?count=${requested}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderValues(data);
    ui.status.innerHTML = '<span class="good">Live sync active.</span>';
    setOpsState("upstream", "good");
  } catch (err) {
    if (isAdminAuthError(err)) {
      setOpsState("upstream", "warn");
      return;
    }
    ui.status.innerHTML = `<span class="bad">Failed to fetch upcoming crashes (${err.message}).</span>`;
    setOpsState("upstream", "bad");
  } finally {
    refreshOpsHealth();
  }
}

async function fetchMetrics() {
  try {
    const res = await adminFetch("/api/admin/metrics");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderMetrics(data);
    setOpsState("metrics", "good");
  } catch (err) {
    if (isAdminAuthError(err)) {
      setOpsState("metrics", "warn");
      return;
    }
    if (ui.metricsSync) {
      ui.metricsSync.textContent = `Metrics error (${err.message})`;
    }
    setOpsState("metrics", "bad");
  } finally {
    refreshOpsHealth();
  }
}

async function fetchKpis() {
  try {
    const res = await adminFetch("/api/admin/kpis");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderKpis(data);
    setOpsState("kpis", "good");
  } catch (err) {
    if (isAdminAuthError(err)) {
      setOpsState("kpis", "warn");
      return;
    }
    if (ui.kpiSync) ui.kpiSync.textContent = `KPI error (${err.message})`;
    setOpsState("kpis", "bad");
  } finally {
    refreshOpsHealth();
  }
}

async function fetchGrowthMetrics() {
  try {
    const res = await adminFetch("/api/admin/growth-metrics");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderGrowthMetrics(data);
    setOpsState("growth", "good");
  } catch (err) {
    if (isAdminAuthError(err)) {
      setOpsState("growth", "warn");
      return;
    }
    if (ui.growthSync) {
      ui.growthSync.textContent = `Growth metrics error (${err.message})`;
    }
    setOpsState("growth", "bad");
  } finally {
    refreshOpsHealth();
  }
}

async function fetchRegisteredUsers() {
  try {
    const res = await adminFetch("/api/admin/users?limit=220");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderRegisteredUsers(data);
    setOpsState("users", "good");
  } catch (err) {
    if (isAdminAuthError(err)) {
      setOpsState("users", "warn");
      return;
    }
    if (ui.registeredUsersSync) {
      ui.registeredUsersSync.textContent = `Users error (${err.message})`;
    }
    setOpsState("users", "bad");
  } finally {
    refreshOpsHealth();
  }
}

async function fetchOwnerIncomeHistory() {
  try {
    const res = await adminFetch(`/api/admin/income/history?direction=credit&limit=${OWNER_SWEEPS_HISTORY_LIMIT}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderOwnerIncomeHistory(data);
    setOpsState("sweeps", "good");
  } catch (err) {
    if (isAdminAuthError(err)) {
      setOpsState("sweeps", "warn");
      return;
    }
    if (ui.ownerSweepsSync) {
      ui.ownerSweepsSync.textContent = `Sweep history error (${err.message})`;
    }
    setOpsState("sweeps", "bad");
  } finally {
    refreshOpsHealth();
  }
}

async function fetchBonusWallet() {
  try {
    const res = await adminFetch("/api/admin/bonus-wallet?limit=120");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderBonusWallet(data);
    setOpsState("bonusWallet", "good");
  } catch (err) {
    if (isAdminAuthError(err)) {
      setOpsState("bonusWallet", "warn");
      return;
    }
    if (ui.bonusWalletSync) {
      ui.bonusWalletSync.textContent = `Bonus wallet error (${err.message})`;
    }
    setOpsState("bonusWallet", "bad");
  } finally {
    refreshOpsHealth();
  }
}

async function withdrawCombinedWallet() {
  const amount = Number(ui.combinedWithdrawAmount?.value);
  const adminPassword = String(ui.combinedWithdrawPassword?.value || "");
  const payload = {};
  if (Number.isFinite(amount) && amount > 0) payload.amount = amount;
  if (adminPassword) payload.adminPassword = adminPassword;

  if (!adminPassword) {
    if (ui.combinedWithdrawStatus) {
      ui.combinedWithdrawStatus.innerHTML = '<span class="bad">Re-enter admin password to authorize this withdrawal.</span>';
    }
    return;
  }

  if (ui.combinedWithdrawBtn) ui.combinedWithdrawBtn.disabled = true;
  if (ui.combinedWithdrawStatus) ui.combinedWithdrawStatus.textContent = "Processing combined wallet withdrawal...";
  try {
    const res = await adminFetch("/api/admin/wallets/withdraw", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data && typeof data.error === "string" ? data.error : `HTTP ${res.status}`;
      throw new Error(msg);
    }
    const wd = data?.withdrawal || {};
    const gross = Number(wd.amount || 0);
    const fee = Number(wd.b2cFee || 0);
    const net = Number(wd.netAmount || 0);
    const dest = String(wd.phone || "");
    const ownerPart = Number(wd.ownerPortion || 0);
    const bonusPart = Number(wd.bonusPortion || 0);
    if (ui.combinedWithdrawStatus) {
      ui.combinedWithdrawStatus.innerHTML = `<span class="good">Sent ${fmtMoney(net)} to ${dest}. Gross ${fmtMoney(gross)} | Tx cost ${fmtMoney(fee)} | source owner ${fmtMoney(ownerPart)} + bonus ${fmtMoney(bonusPart)}.</span>`;
    }
    if (ui.combinedWithdrawAmount) ui.combinedWithdrawAmount.value = "";
    if (ui.combinedWithdrawPassword) ui.combinedWithdrawPassword.value = "";
    if (ui.bonusWalletStatus) {
      ui.bonusWalletStatus.innerHTML = `<span class="good">Last combined payout charged ${fmtMoney(fee)} transaction cost.</span>`;
    }
    await fetchMetrics();
    await fetchBonusWallet();
    if (activeOwnerIncomeTab === "sweeps") fetchOwnerIncomeHistory();
  } catch (err) {
    if (isAdminAuthError(err)) return;
    if (ui.combinedWithdrawStatus) ui.combinedWithdrawStatus.innerHTML = `<span class="bad">Combined withdrawal failed: ${err.message}</span>`;
  } finally {
    if (ui.combinedWithdrawPassword) ui.combinedWithdrawPassword.value = "";
    if (ui.combinedWithdrawBtn) ui.combinedWithdrawBtn.disabled = false;
  }
}

async function fetchAdminNotifications() {
  try {
    const res = await adminFetch("/api/admin/notifications?limit=180");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderAdminNotifications(data);
    setOpsState("notifications", "good");
  } catch (err) {
    if (isAdminAuthError(err)) {
      setOpsState("notifications", "warn");
      return;
    }
    if (ui.adminNotifSync) {
      ui.adminNotifSync.textContent = `Notifications error (${err.message})`;
    }
    setOpsState("notifications", "bad");
  } finally {
    refreshOpsHealth();
  }
}

async function sendAdminNotification() {
  const scope = String(ui.adminNotifScope?.value || "all");
  const title = String(ui.adminNotifTitle?.value || "").trim();
  const message = String(ui.adminNotifMessage?.value || "").trim();
  const targetPhone = String(ui.adminNotifTargetPhone?.value || "").trim();
  const adminPassword = String(ui.adminNotifPassword?.value || "");

  if (!title || !message) {
    if (ui.adminNotifStatus) ui.adminNotifStatus.innerHTML = '<span class="bad">Title and message are required.</span>';
    return;
  }

  if (scope === "user" && !targetPhone) {
    if (ui.adminNotifStatus) ui.adminNotifStatus.innerHTML = '<span class="bad">Target phone is required for specific-account notifications.</span>';
    return;
  }

  if (scope === "all" && !adminPassword) {
    if (ui.adminNotifStatus) ui.adminNotifStatus.innerHTML = '<span class="bad">Re-enter admin password before sending to all users.</span>';
    return;
  }

  if (ui.adminNotifSendBtn) ui.adminNotifSendBtn.disabled = true;
  if (ui.adminNotifStatus) ui.adminNotifStatus.textContent = "Sending notification...";
  try {
    const res = await adminFetch("/api/admin/notifications/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scope,
        title,
        message,
        targetPhone: scope === "user" ? targetPhone : undefined,
        adminPassword: scope === "all" ? adminPassword : undefined,
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data && typeof data.error === "string" ? data.error : `HTTP ${res.status}`;
      throw new Error(msg);
    }
    if (ui.adminNotifStatus) ui.adminNotifStatus.innerHTML = '<span class="good">Notification sent successfully.</span>';
    if (ui.adminNotifTitle) ui.adminNotifTitle.value = "";
    if (ui.adminNotifMessage) ui.adminNotifMessage.value = "";
    if (scope === "user" && ui.adminNotifTargetPhone) ui.adminNotifTargetPhone.value = "";
    if (scope === "all" && ui.adminNotifPassword) ui.adminNotifPassword.value = "";
    await fetchAdminNotifications();
  } catch (err) {
    if (isAdminAuthError(err)) return;
    if (ui.adminNotifStatus) ui.adminNotifStatus.innerHTML = `<span class="bad">Send failed: ${err.message}</span>`;
  } finally {
    if (ui.adminNotifSendBtn) ui.adminNotifSendBtn.disabled = false;
  }
}

async function fetchFeedbackInbox() {
  const selectedFilter = String(ui.feedbackFilter?.value || "new");
  const status = selectedFilter === "reviewed"
    ? "resolved"
    : selectedFilter === "all"
      ? "all"
      : "open";
  try {
    const res = await adminFetch(`/api/admin/feedback?status=${encodeURIComponent(status)}&limit=300`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderFeedbackInbox(data);
    setOpsState("feedback", "good");
  } catch (err) {
    if (isAdminAuthError(err)) {
      setOpsState("feedback", "warn");
      return;
    }
    if (ui.feedbackSync) {
      ui.feedbackSync.textContent = `Feedback error (${err.message})`;
    }
    setOpsState("feedback", "bad");
  } finally {
    refreshOpsHealth();
  }
}

async function fetchAuditTrail() {
  const actionFilter = String(ui.auditActionFilter?.value || "").trim();
  const query = actionFilter ? `?limit=220&action=${encodeURIComponent(actionFilter)}` : "?limit=220";
  try {
    const res = await adminFetch(`/api/admin/audit${query}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderAuditTrail(data);
    setOpsState("audit", "good");
  } catch (err) {
    if (isAdminAuthError(err)) {
      setOpsState("audit", "warn");
      return;
    }
    if (ui.auditSync) ui.auditSync.textContent = `Audit error (${err.message})`;
    setOpsState("audit", "bad");
  } finally {
    refreshOpsHealth();
  }
}

async function updateFeedbackStatus(id, status) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) return;
  const nextStatus = status === "resolved" ? "resolved" : "open";
  try {
    const res = await adminFetch("/api/admin/feedback/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: numericId, status: nextStatus }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data && typeof data.error === "string" ? data.error : `HTTP ${res.status}`;
      throw new Error(msg);
    }
    await fetchFeedbackInbox();
  } catch (err) {
    if (isAdminAuthError(err)) return;
    if (ui.feedbackSync) {
      ui.feedbackSync.textContent = `Feedback update failed (${err.message})`;
    }
  }
}

async function updateRiskControls(payload) {
  try {
    const res = await adminFetch("/api/admin/risk-controls", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data && typeof data.error === "string" ? data.error : `HTTP ${res.status}`;
      throw new Error(msg);
    }
    await fetchMetrics();
  } catch (err) {
    if (isAdminAuthError(err)) return;
    if (ui.riskStatus) {
      ui.riskStatus.innerHTML = `<span class="bad">Risk update failed: ${err.message}</span>`;
    }
  }
}

function startPolling() {
  if (!adminAuthenticated) return;
  stopPolling();
  growthPollTick = 0;
  usersPollTick = 0;
  sweepsPollTick = 0;
  metricsPollTick = 0;
  feedbackPollTick = 0;
  bonusWalletPollTick = 0;
  notificationsPollTick = 0;
  kpiPollTick = 0;
  auditPollTick = 0;
  fetchUpcoming();
  fetchMetrics();
  fetchKpis();
  fetchGrowthMetrics();
  fetchRegisteredUsers();
  fetchOwnerIncomeHistory();
  fetchBonusWallet();
  fetchAdminNotifications();
  fetchFeedbackInbox();
  fetchAuditTrail();
  const pollMs = document.hidden ? HIDDEN_POLL_MS : FAST_POLL_MS;
  pollTimer = setInterval(() => {
    fetchUpcoming();
    metricsPollTick += 1;
    growthPollTick += 1;
    usersPollTick += 1;
    sweepsPollTick += 1;
    feedbackPollTick += 1;
    bonusWalletPollTick += 1;
    notificationsPollTick += 1;
    kpiPollTick += 1;
    auditPollTick += 1;
    if (metricsPollTick >= 2) {
      metricsPollTick = 0;
      fetchMetrics();
    }
    if (growthPollTick >= 8) {
      growthPollTick = 0;
      fetchGrowthMetrics();
    }
    if (usersPollTick >= 4) {
      usersPollTick = 0;
      fetchRegisteredUsers();
    }
    if (sweepsPollTick >= 16) {
      sweepsPollTick = 0;
      fetchOwnerIncomeHistory();
    }
    if (feedbackPollTick >= 4) {
      feedbackPollTick = 0;
      fetchFeedbackInbox();
    }
    if (kpiPollTick >= 6) {
      kpiPollTick = 0;
      fetchKpis();
    }
    if (bonusWalletPollTick >= 4) {
      bonusWalletPollTick = 0;
      fetchBonusWallet();
    }
    if (notificationsPollTick >= 6) {
      notificationsPollTick = 0;
      fetchAdminNotifications();
    }
    if (auditPollTick >= 8) {
      auditPollTick = 0;
      fetchAuditTrail();
    }
  }, pollMs);
}

async function checkAdminAuthStatus() {
  resetRegisteredUsersSearchField(true);
  try {
    const res = await fetch("/api/admin/auth/status");
    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.authenticated) {
      adminAuthenticated = true;
      if (ui.adminAuthUsername && !ui.adminAuthUsername.value) {
        ui.adminAuthUsername.value = String(data.username || "admin");
      }
      setAdminAuthPrompt(false, "Admin session active.");
      startPolling();
      return true;
    }
  } catch {
    // Fall through to locked state below.
  }
  adminAuthenticated = false;
  setAdminAuthPrompt(true, "Enter admin username and password to unlock this portal.");
  return false;
}

async function submitAdminLogin(ev) {
  ev.preventDefault();
  const username = String(ui.adminAuthUsername?.value || "").trim();
  const password = String(ui.adminAuthPassword?.value || "");
  if (!username || !password) {
    if (ui.adminAuthStatus) {
      ui.adminAuthStatus.textContent = "Username and password are required.";
      ui.adminAuthStatus.classList.add("bad");
      ui.adminAuthStatus.classList.remove("good");
    }
    return;
  }

  if (ui.adminAuthSubmit) ui.adminAuthSubmit.disabled = true;
  if (ui.adminAuthStatus) {
    ui.adminAuthStatus.textContent = "Checking credentials...";
    ui.adminAuthStatus.classList.remove("bad");
    ui.adminAuthStatus.classList.add("good");
  }

  try {
    const res = await fetch("/api/admin/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data && typeof data.error === "string" ? data.error : `HTTP ${res.status}`;
      throw new Error(msg);
    }
    adminAuthenticated = true;
    setAdminPasswordVisibility(false);
    if (ui.adminAuthPassword) ui.adminAuthPassword.value = "";
    setAdminAuthPrompt(false, "Admin session active.");
    startPolling();
  } catch (err) {
    adminAuthenticated = false;
    setAdminAuthPrompt(true, err.message || "Admin login failed.");
  } finally {
    if (ui.adminAuthSubmit) ui.adminAuthSubmit.disabled = false;
  }
}

async function logoutAdmin() {
  try {
    await fetch("/api/admin/auth/logout", { method: "POST" });
  } catch {
    // Ignore logout transport errors and clear local access state.
  }
  adminAuthenticated = false;
  stopPolling();
  setAdminAuthPrompt(true, "Signed out. Enter admin credentials to continue.");
}

if (ui.refresh) {
  ui.refresh.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    fetchUpcoming();
    fetchMetrics();
    fetchKpis();
    fetchGrowthMetrics();
    fetchOwnerIncomeHistory();
    fetchBonusWallet();
    fetchAdminNotifications();
    fetchFeedbackInbox();
    fetchAuditTrail();
  });
}
if (ui.count) {
  ui.count.addEventListener("change", () => {
    if (!adminAuthenticated) return;
    fetchUpcoming();
  });
}
if (ui.feedbackRefresh) {
  ui.feedbackRefresh.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    fetchFeedbackInbox();
  });
}
if (ui.registeredUsersSearch) {
  ui.registeredUsersSearch.addEventListener("input", () => {
    registeredUsersSearchTouched = true;
    applyRegisteredUsersFilter();
  });
}
if (ui.registeredUsersFilter) {
  ui.registeredUsersFilter.addEventListener("change", () => {
    applyRegisteredUsersFilter();
  });
}
if (ui.feedbackFilter) {
  ui.feedbackFilter.addEventListener("change", () => {
    if (!adminAuthenticated) return;
    fetchFeedbackInbox();
  });
}
if (ui.auditRefresh) {
  ui.auditRefresh.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    fetchAuditTrail();
  });
}
if (ui.auditActionFilter) {
  ui.auditActionFilter.addEventListener("change", () => {
    if (!adminAuthenticated) return;
    fetchAuditTrail();
  });
}
if (ui.feedbackList) {
  ui.feedbackList.addEventListener("click", (ev) => {
    if (!adminAuthenticated) return;
    const target = ev.target instanceof HTMLElement ? ev.target.closest("button") : null;
    if (!target) return;
    if (target.dataset.feedbackOpenUserPhone) {
      openBanDeskForUser(target.dataset.feedbackOpenUserPhone, target.dataset.feedbackOpenUserId || null);
      return;
    }
    if (target.dataset.feedbackMessageUserPhone) {
      prepareSingleUserNotification(target.dataset.feedbackMessageUserPhone);
      return;
    }
    if (target.dataset.feedbackId) {
      updateFeedbackStatus(target.dataset.feedbackId, target.dataset.feedbackStatus);
    }
  });
}
if (ui.riskSave) {
  ui.riskSave.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    updateRiskControls({
      marginFloorPercent: Number(ui.riskMarginFloor?.value),
      liquidityFloorAmount: Number(ui.riskLiquidityFloor?.value),
      dailyMaxLossCap: Number(ui.riskDailyLossCap?.value),
    });
  });
}
if (ui.riskPause) {
  ui.riskPause.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    updateRiskControls({
      action: "pause",
      reason: "Manually paused from admin console",
    });
  });
}
if (ui.riskUnpause) {
  ui.riskUnpause.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    updateRiskControls({
      action: "unpause",
      overrideHours: 24,
    });
  });
}
if (ui.combinedWithdrawBtn) {
  ui.combinedWithdrawBtn.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    withdrawCombinedWallet();
  });
}
if (ui.ownerTabWithdraw) {
  ui.ownerTabWithdraw.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    setOwnerIncomeTab("withdraw");
  });
}
if (ui.ownerTabSweeps) {
  ui.ownerTabSweeps.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    setOwnerIncomeTab("sweeps");
  });
}
if (ui.bonusWalletRefresh) {
  ui.bonusWalletRefresh.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    fetchBonusWallet();
  });
}
if (ui.adminNotifScope) {
  ui.adminNotifScope.addEventListener("change", () => {
    updateNotificationFormMode();
  });
}
if (ui.adminNotifSendBtn) {
  ui.adminNotifSendBtn.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    sendAdminNotification();
  });
}
if (ui.adminNotifRefreshBtn) {
  ui.adminNotifRefreshBtn.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    fetchAdminNotifications();
  });
}
if (ui.adminAuthPasswordToggle) {
  ui.adminAuthPasswordToggle.addEventListener("click", () => {
    setAdminPasswordVisibility(ui.adminAuthPassword?.type !== "text");
  });
}
if (ui.adminAuthForm) {
  ui.adminAuthForm.addEventListener("submit", submitAdminLogin);
}
if (ui.adminLogoutBtn) {
  ui.adminLogoutBtn.addEventListener("click", () => {
    logoutAdmin();
  });
}

initUiEnhancements();
updateNotificationFormMode();
setAdminPasswordVisibility(false);
resetRegisteredUsersSearchField(true);
requestAnimationFrame(() => resetRegisteredUsersSearchField(true));
setTimeout(() => resetRegisteredUsersSearchField(true), 120);
setAdminAuthPrompt(true, "Checking admin session...");
checkAdminAuthStatus();
document.addEventListener("visibilitychange", () => {
  if (adminAuthenticated) startPolling();
});
window.addEventListener("pageshow", () => {
  resetRegisteredUsersSearchField(true);
  if (adminAuthenticated) applyRegisteredUsersFilter();
});

if (!prefersReducedMotion && window.VANTA?.NET) {
  try {
    window.VANTA.NET({
      el: "#bg-vanta",
      color: 0x2dd1ff,
      backgroundColor: 0x4050d,
      points: 8,
      maxDistance: 20,
      spacing: 17,
      mouseControls: false,
      touchControls: false,
      gyroControls: false,
    });
  } catch {
    // Ignore visual-only failures.
  }
}

if (!prefersReducedMotion && window.tsParticles) {
  window.tsParticles
    .load("bg-particles", {
      fpsLimit: 60,
      particles: {
        number: { value: 30 },
        color: { value: ["#3bd4ff", "#7dfcd1"] },
        opacity: { value: { min: 0.08, max: 0.35 } },
        size: { value: { min: 1, max: 3 } },
        move: { enable: true, speed: 0.35 },
      },
      interactivity: {
        events: {
          onHover: { enable: false },
          onClick: { enable: false },
          resize: true,
        },
      },
    })
    .catch(() => {
      // Ignore visual-only failures.
    });
}
