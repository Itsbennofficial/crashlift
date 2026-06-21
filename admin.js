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
  mProfitProtectionPeak: document.getElementById("m-profit-protection-peak"),
  mMargin: document.getElementById("m-margin"),
  mOpenStake: document.getElementById("m-open-stake"),
  mWallets: document.getElementById("m-wallets"),
  mReserveFloor: document.getElementById("m-reserve-floor"),
  mLiquidity: document.getElementById("m-liquidity"),
  mIntaSendCurrent: document.getElementById("m-intasend-current"),
  mIntaSendAvailable: document.getElementById("m-intasend-available"),
  mIntaSendWallet: document.getElementById("m-intasend-wallet"),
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
  growthGiftTarget: document.getElementById("growth-gift-target"),
  growthGiftPoints: document.getElementById("growth-gift-points"),
  growthGiftNote: document.getElementById("growth-gift-note"),
  growthGiftBtn: document.getElementById("growth-gift-btn"),
  growthGiftStatus: document.getElementById("growth-gift-status"),
  manualCreditTarget: document.getElementById("manual-credit-target"),
  manualCreditAmount: document.getElementById("manual-credit-amount"),
  manualCreditPassword: document.getElementById("manual-credit-password"),
  manualCreditNote: document.getElementById("manual-credit-note"),
  manualCreditBtn: document.getElementById("manual-credit-btn"),
  manualCreditStatus: document.getElementById("manual-credit-status"),
  promoterTarget: document.getElementById("promoter-target"),
  promoterCode: document.getElementById("promoter-code"),
  promoterEnableBtn: document.getElementById("promoter-enable-btn"),
  promoterDisableBtn: document.getElementById("promoter-disable-btn"),
  promoterStatus: document.getElementById("promoter-status"),
  promoterListSync: document.getElementById("promoter-list-sync"),
  promoterListStatus: document.getElementById("promoter-list-status"),
  promoterListBody: document.getElementById("promoter-list-body"),
  ownerTabWithdraw: document.getElementById("owner-tab-withdraw"),
  ownerTabWithdrawals: document.getElementById("owner-tab-withdrawals"),
  ownerTabSweeps: document.getElementById("owner-tab-sweeps"),
  ownerPanelWithdraw: document.getElementById("owner-panel-withdraw"),
  ownerPanelWithdrawals: document.getElementById("owner-panel-withdrawals"),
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
  withdrawQueueSync: document.getElementById("withdraw-queue-sync"),
  withdrawQueueFilter: document.getElementById("withdraw-queue-filter"),
  withdrawQueuePhone: document.getElementById("withdraw-queue-phone"),
  withdrawQueuePassword: document.getElementById("withdraw-queue-password"),
  withdrawQueueReason: document.getElementById("withdraw-queue-reason"),
  withdrawQueueMarkVisibleSent: document.getElementById("withdraw-queue-mark-visible-sent"),
  withdrawQueueMarkVisibleFailed: document.getElementById("withdraw-queue-mark-visible-failed"),
  withdrawQueueExportCsv: document.getElementById("withdraw-queue-export-csv"),
  withdrawQueueRefresh: document.getElementById("withdraw-queue-refresh"),
  withdrawQueueStatus: document.getElementById("withdraw-queue-status"),
  withdrawQueueTableBody: document.getElementById("withdraw-queue-table-body"),
  depositHistorySync: document.getElementById("deposit-history-sync"),
  depositHistoryFilter: document.getElementById("deposit-history-filter"),
  depositHistoryPhone: document.getElementById("deposit-history-phone"),
  depositHistoryPassword: document.getElementById("deposit-history-password"),
  depositHistoryReason: document.getElementById("deposit-history-reason"),
  depositHistoryRefresh: document.getElementById("deposit-history-refresh"),
  depositHistoryStatus: document.getElementById("deposit-history-status"),
  depositHistoryTableBody: document.getElementById("deposit-history-table-body"),
  reconciliationStatus: document.getElementById("reconciliation-status"),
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
  riskOwnerSweepPaused: document.getElementById("risk-owner-sweep-paused"),
  riskPromoterFirstRate: document.getElementById("risk-promoter-first-rate"),
  riskPromoterStandardRate: document.getElementById("risk-promoter-standard-rate"),
  riskPromoterTopRate: document.getElementById("risk-promoter-top-rate"),
  riskPromoterFirstMax: document.getElementById("risk-promoter-first-max"),
  riskPromoterClaimMin: document.getElementById("risk-promoter-claim-min"),
  riskPromoterAutoTier: document.getElementById("risk-promoter-auto-tier"),
  riskPromoterTopReferrals: document.getElementById("risk-promoter-top-referrals"),
  riskPromoterTopVolume: document.getElementById("risk-promoter-top-volume"),
  riskPromoterTopRewarded: document.getElementById("risk-promoter-top-rewarded"),
  riskPromoterHoldStandard: document.getElementById("risk-promoter-hold-standard"),
  riskPromoterHoldTop: document.getElementById("risk-promoter-hold-top"),
  riskPromoterTierReview: document.getElementById("risk-promoter-tier-review"),
  riskSave: document.getElementById("risk-save"),
  riskPause: document.getElementById("risk-pause"),
  riskUnpause: document.getElementById("risk-unpause"),
  riskMaintenanceNotice: document.getElementById("risk-maintenance-notice"),
  riskMaintenancePassword: document.getElementById("risk-maintenance-password"),
  riskMaintenanceEnable: document.getElementById("risk-maintenance-enable"),
  riskMaintenanceDisable: document.getElementById("risk-maintenance-disable"),
  riskMaintenanceStatus: document.getElementById("risk-maintenance-status"),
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
let withdrawQueuePollTick = 0;
let metricsPollTick = 0;
let lastMaintenanceNoticeValue = "";
let maintenanceNoticeDirty = false;
let feedbackPollTick = 0;
let bonusWalletPollTick = 0;
let notificationsPollTick = 0;
let kpiPollTick = 0;
let auditPollTick = 0;
let depositHistoryPollTick = 0;
let activeOwnerIncomeTab = "withdrawals";
let latestUpcomingPayload = null;
let latestUpcomingValues = [];
let latestRegisteredUsersRows = [];
let latestRegisteredUsersNowTs = Date.now();
let latestRegisteredUsersMaxEligibleDeposits = 10;
let latestOwnerIncomeBalance = 0;
let latestBonusVaultBalance = 0;
let latestVisibleWithdrawalQueueIds = [];
let registeredUsersSearchTouched = false;
let adminAuthenticated = false;
let opsState = {
  upstream: "warn",
  metrics: "warn",
  kpis: "warn",
  growth: "warn",
  users: "warn",
  sweeps: "warn",
  ownerIncome: "warn",
  deposits: "warn",
  bonusWallet: "warn",
  notifications: "warn",
  feedback: "warn",
  audit: "warn",
};
const OWNER_SWEEPS_HISTORY_LIMIT = 120;
const ADMIN_ONLINE_WINDOW_MS = 90_000;
const COMPACT_MODE_KEY = "adminCompactMode";
const ADMIN_BASE_PATH = (() => {
  const pathname = String(window.location.pathname || "/");
  const match = pathname.match(/^\/[^/]+/);
  return match ? match[0] : "";
})();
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

function adminScopedPath(url) {
  const raw = String(url || "");
  if (!raw.startsWith("/")) return raw;
  if (!ADMIN_BASE_PATH) return raw;
  return `${ADMIN_BASE_PATH}${raw}`;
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

function buildUserSelectorFromInput(raw) {
  const text = String(raw || "").trim();
  if (!text) return null;
  const byPhone = normalizePhone(text);
  if (byPhone) return { phone: byPhone };
  const digits = text.replace(/^#/g, "");
  const id = Number(digits);
  if (Number.isInteger(id) && id > 0) return { userId: id };
  return null;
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
  const res = await fetch(adminScopedPath(url), options);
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
  const intasendWallet = live?.intasendWallet || null;
  const round = live.currentRound;

  if (ui.mBankroll) ui.mBankroll.textContent = fmtMoney(house.bankrollDisplay ?? house.bankroll);
  if (ui.mProfit) ui.mProfit.textContent = fmtMoney(house.totalProfit);
  if (ui.mProfitProtectionPeak) ui.mProfitProtectionPeak.textContent = fmtMoney(house.profitProtectionPeak);
  if (ui.mMargin) ui.mMargin.textContent = fmtPct(house.realizedMarginPercent);
  if (ui.mOpenStake) ui.mOpenStake.textContent = fmtMoney(live.openStake);
  if (ui.mWallets) ui.mWallets.textContent = fmtMoney(live.totalUserBalances);
  if (ui.mReserveFloor) ui.mReserveFloor.textContent = fmtMoney(house.reserveFloorAmount);
  if (ui.mLiquidity) ui.mLiquidity.textContent = fmtMoney(house.freePayoutLiquidity);
  if (ui.mIntaSendCurrent) ui.mIntaSendCurrent.textContent = intasendWallet ? fmtMoney(intasendWallet.currentBalance) : "-";
  if (ui.mIntaSendAvailable) ui.mIntaSendAvailable.textContent = intasendWallet ? fmtMoney(intasendWallet.availableBalance) : "-";
  if (ui.mIntaSendWallet) {
    ui.mIntaSendWallet.textContent = intasendWallet
      ? `${intasendWallet.walletId || "-"} · ${intasendWallet.currency || "KES"} · ${intasendWallet.canDisburse ? "disburse on" : "disburse off"}`
      : "-";
  }
  if (ui.mUsers) ui.mUsers.textContent = Number(live.users || 0).toLocaleString();
  if (ui.mOpenBets) ui.mOpenBets.textContent = Number(live.openBets || 0).toLocaleString();
  if (ui.mTodayBets) ui.mTodayBets.textContent = Number(today.totalBets || 0).toLocaleString();
  if (ui.mTodayGgr) ui.mTodayGgr.textContent = fmtMoney(today.grossGamingRevenue);
  if (ui.mOwnerIncome) ui.mOwnerIncome.textContent = fmtMoney(house.ownerIncomeBalance);
  latestOwnerIncomeBalance = round2(house.ownerIncomeBalance);
  updateCombinedWithdrawBalances();
  if (ui.combinedWithdrawDestination) {
    ui.combinedWithdrawDestination.textContent = String(house.adminWithdrawLockedPhone || "-");
  }
  if (ui.mOwnerWithdrawn) ui.mOwnerWithdrawn.textContent = fmtMoney(house.ownerIncomeWithdrawn);
  if (ui.mBonusVault) ui.mBonusVault.textContent = fmtMoney(house.bonusVaultBalance);
  if (ui.mBonusVaultWithdrawn) ui.mBonusVaultWithdrawn.textContent = fmtMoney(house.bonusVaultWithdrawn);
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
    const sweepPaused = !!house.ownerSweepPaused;
    const maintenanceMode = !!house.maintenanceMode;
    const maintenanceNotice = String(house.maintenanceNotice || "").trim();
    const maintenanceText = maintenanceMode
      ? `<span class="bad">Maintenance mode is active.</span>`
      : '<span class="good">Maintenance mode is inactive.</span>';
    const bettingText = paused
      ? `<span class="bad">Betting paused${house.pauseManualOnly ? " (manual unlock required)" : ""}: ${house.pauseReason || "No reason set"}.</span>`
      : '<span class="good">Betting active.</span>';
    const sweepText = sweepPaused
      ? '<span class="warn"> Owner sweeps paused.</span>'
      : '<span class="good"> Owner sweeps active.</span>';
    ui.riskStatus.innerHTML = `${maintenanceText} ${bettingText}${sweepText}`;
    if (ui.riskMaintenanceStatus) {
      ui.riskMaintenanceStatus.innerHTML = maintenanceMode
        ? `<span class="bad">Live notice: ${maintenanceNotice || "Scheduled maintenance is active."}</span>`
        : '<span class="good">Maintenance mode is inactive.</span>';
    }
  }
  if (ui.riskMaintenanceNotice) {
    const nextMaintenanceNotice = String(house.maintenanceNotice || "");
    const currentMaintenanceNotice = String(ui.riskMaintenanceNotice.value || "");
    if (currentMaintenanceNotice === nextMaintenanceNotice) {
      lastMaintenanceNoticeValue = nextMaintenanceNotice;
      maintenanceNoticeDirty = false;
    }
    if (document.activeElement !== ui.riskMaintenanceNotice && !maintenanceNoticeDirty) {
      ui.riskMaintenanceNotice.value = nextMaintenanceNotice;
      lastMaintenanceNoticeValue = nextMaintenanceNotice;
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
  if (ui.riskOwnerSweepPaused && document.activeElement !== ui.riskOwnerSweepPaused) {
    ui.riskOwnerSweepPaused.checked = !!house.ownerSweepPaused;
  }
  if (ui.riskPromoterFirstRate && document.activeElement !== ui.riskPromoterFirstRate) {
    ui.riskPromoterFirstRate.value = Number(house.promoterFirstRewardRatePercent || 0).toFixed(2);
  }
  if (ui.riskPromoterStandardRate && document.activeElement !== ui.riskPromoterStandardRate) {
    ui.riskPromoterStandardRate.value = Number(house.promoterStandardRewardRatePercent || 0).toFixed(2);
  }
  if (ui.riskPromoterTopRate && document.activeElement !== ui.riskPromoterTopRate) {
    ui.riskPromoterTopRate.value = Number(house.promoterTopRewardRatePercent || 0).toFixed(2);
  }
  if (ui.riskPromoterFirstMax && document.activeElement !== ui.riskPromoterFirstMax) {
    ui.riskPromoterFirstMax.value = String(Math.round(Number(house.promoterFirstRewardMaxDeposits || 1)));
  }
  if (ui.riskPromoterClaimMin && document.activeElement !== ui.riskPromoterClaimMin) {
    ui.riskPromoterClaimMin.value = Number(house.promoterClaimMinAmount || 0).toFixed(2);
  }
  if (ui.riskPromoterAutoTier && document.activeElement !== ui.riskPromoterAutoTier) {
    ui.riskPromoterAutoTier.checked = !!house.promoterAutoTierEnabled;
  }
  if (ui.riskPromoterTopReferrals && document.activeElement !== ui.riskPromoterTopReferrals) {
    ui.riskPromoterTopReferrals.value = String(Math.round(Number(house.promoterTopTierMinReferrals30d || 1)));
  }
  if (ui.riskPromoterTopVolume && document.activeElement !== ui.riskPromoterTopVolume) {
    ui.riskPromoterTopVolume.value = String(Math.round(Number(house.promoterTopTierMinVolume30d || 0)));
  }
  if (ui.riskPromoterTopRewarded && document.activeElement !== ui.riskPromoterTopRewarded) {
    ui.riskPromoterTopRewarded.value = String(Math.round(Number(house.promoterTopTierMinRewardedDeposits30d || 1)));
  }
  if (ui.riskPromoterHoldStandard && document.activeElement !== ui.riskPromoterHoldStandard) {
    ui.riskPromoterHoldStandard.value = String(Math.round(Number(house.promoterHoldMinutesStandard || 0)));
  }
  if (ui.riskPromoterHoldTop && document.activeElement !== ui.riskPromoterHoldTop) {
    ui.riskPromoterHoldTop.value = String(Math.round(Number(house.promoterHoldMinutesTop || 0)));
  }
  if (ui.riskPromoterTierReview && document.activeElement !== ui.riskPromoterTierReview) {
    ui.riskPromoterTierReview.value = String(Math.round(Number(house.promoterTierReviewIntervalMinutes || 30)));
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

  if (ui.growthSync) {
    const promoterInfo = `Promoters ${fmtWhole(growth.promotersEnabled)} (Top ${fmtWhole(growth.promotersTopTier)}) · ` +
      `Claimable ${fmtMoney(growth.promoterRewardsClaimableAmount)} · Pool ${fmtMoney(growth.promoterCommissionPool)}`;
    ui.growthSync.textContent = `Updated ${nowText()} · ${promoterInfo}`;
  }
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
    const promoterEnabled = !!row?.promoterEnabled;
    const promoterCode = String(row?.promoterCode || "").trim();
    const promoCodeUsed = String(row?.promoCodeUsed || "").trim();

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
      `Active ${activeAmount} (${fmtWhole(activeCount)}) | ` +
      `Promoter ${promoterEnabled ? (promoterCode || "ON") : "OFF"} | ` +
      `Promo used ${promoCodeUsed || "-"}`;

    const seenCell = document.createElement("td");
    seenCell.textContent = isOnline ? "active now" : ageText(row?.lastSeenAt, latestRegisteredUsersNowTs);

    tr.append(idCell, phoneCell, statusCell, walletCell, referralCell, seenCell);
    ui.registeredUsersTableBody.appendChild(tr);
  });
}

function renderPromoterRoster(rows = []) {
  if (!ui.promoterListBody) return;
  const promoters = (Array.isArray(rows) ? rows : [])
    .filter((row) => !!row?.promoterEnabled)
    .sort((a, b) => Number(a?.id || 0) - Number(b?.id || 0));

  ui.promoterListBody.innerHTML = "";

  if (!promoters.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 8;
    td.className = "registered-users-empty";
    td.textContent = "No active promoters found.";
    tr.appendChild(td);
    ui.promoterListBody.appendChild(tr);
    if (ui.promoterListStatus) ui.promoterListStatus.textContent = "0 active promoters";
    if (ui.promoterListSync) ui.promoterListSync.textContent = `Updated ${nowText()}`;
    return;
  }

  promoters.forEach((row) => {
    const tr = document.createElement("tr");
    const tier = String(row?.promoterTier || "standard").trim() || "standard";
    const referralsCount = Math.max(0, Number(row?.referralsCount || 0));
    const qualifiedReferrals = Math.max(0, Number(row?.qualifiedReferrals || 0));
    const rewardedDeposits = Math.max(0, Number(row?.promoDepositRewardCount || 0));

    const appendCell = (value) => {
      const td = document.createElement("td");
      td.textContent = String(value);
      tr.appendChild(td);
      return td;
    };

    appendCell(`#${fmtWhole(row?.id)}`);
    appendCell(displayPhone(row?.phone || ""));
    appendCell(String(row?.promoterCode || "-"));
    appendCell(tier);
    appendCell(fmtWhole(referralsCount));
    appendCell(fmtWhole(qualifiedReferrals));
    appendCell(fmtWhole(rewardedDeposits));
    appendCell(dateTimeText(row?.promoterActivatedAt));

    ui.promoterListBody.appendChild(tr);
  });

  if (ui.promoterListStatus) {
    ui.promoterListStatus.textContent = `${fmtWhole(promoters.length)} active promoters visible • live with users refresh`;
  }
  if (ui.promoterListSync) ui.promoterListSync.textContent = `Updated ${nowText()}`;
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
  renderPromoterRoster(users);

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
  window.location.href = adminScopedPath(`/admin-users.html?${params.toString()}`);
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

function prepareGrowthGiftForUser(phone, suggestedPoints = 5) {
  const normalized = normalizePhone(phone);
  if (!normalized) return false;
  if (ui.growthGiftTarget) ui.growthGiftTarget.value = displayPhone(normalized);
  if (ui.growthGiftPoints && !Number.isFinite(Number(ui.growthGiftPoints.value || 0))) {
    ui.growthGiftPoints.value = String(Math.max(1, Math.floor(Number(suggestedPoints) || 5)));
  } else if (ui.growthGiftPoints && !String(ui.growthGiftPoints.value || "").trim()) {
    ui.growthGiftPoints.value = String(Math.max(1, Math.floor(Number(suggestedPoints) || 5)));
  }
  if (ui.growthGiftNote && !String(ui.growthGiftNote.value || "").trim()) {
    ui.growthGiftNote.value = "Thank you for sharing valuable feedback with our support team.";
  }
  const growthSection = document.getElementById("sec-growth");
  growthSection?.scrollIntoView({ behavior: "smooth", block: "start" });
  if (ui.growthGiftStatus) {
    ui.growthGiftStatus.innerHTML = `<span class="good">Prepared streak gift for ${displayPhone(normalized)}. Set points and send.</span>`;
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

      const attachmentUrl = String(row.attachmentUrl || row.screenshotUrl || "").trim();
      if (attachmentUrl) {
        const attachmentMime = String(row.attachmentMime || "").toLowerCase();
        const isVideo = attachmentMime.startsWith("video/");
        const attachment = document.createElement("a");
        attachment.className = "feedback-attachment";
        attachment.href = attachmentUrl;
        attachment.target = "_blank";
        attachment.rel = "noopener noreferrer";

        let thumb;
        if (isVideo) {
          thumb = document.createElement("video");
          thumb.className = "feedback-attachment-thumb";
          thumb.src = attachmentUrl;
          thumb.muted = true;
          thumb.playsInline = true;
          thumb.preload = "metadata";
          thumb.controls = true;
        } else {
          thumb = document.createElement("img");
          thumb.className = "feedback-attachment-thumb";
          thumb.src = attachmentUrl;
          thumb.alt = "Feedback attachment";
          thumb.loading = "lazy";
        }

        const label = document.createElement("span");
        label.textContent = isVideo ? "Open video" : "Open image";

        attachment.append(thumb, label);
        body.append(attachment);
      }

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

        const giftBtn = document.createElement("button");
        giftBtn.type = "button";
        giftBtn.className = "btn";
        giftBtn.dataset.feedbackGiftUserPhone = phoneNormalized;
        giftBtn.textContent = "Gift Streak";
        actions.append(openDeskBtn, messageBtn, giftBtn);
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
  activeOwnerIncomeTab = tab === "sweeps" ? "sweeps" : "withdrawals";
  const isWithdrawals = activeOwnerIncomeTab === "withdrawals";
  const isSweeps = activeOwnerIncomeTab === "sweeps";

  if (ui.ownerTabWithdrawals) ui.ownerTabWithdrawals.classList.toggle("active", isWithdrawals);
  if (ui.ownerTabSweeps) ui.ownerTabSweeps.classList.toggle("active", isSweeps);
  if (ui.ownerPanelWithdrawals) ui.ownerPanelWithdrawals.classList.toggle("active", isWithdrawals);
  if (ui.ownerPanelSweeps) ui.ownerPanelSweeps.classList.toggle("active", isSweeps);

  if (isSweeps) fetchOwnerIncomeHistory();
  if (isWithdrawals) fetchWithdrawQueue();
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
    const res = await adminFetch("/api/admin/users?limit=1000");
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

function renderWithdrawQueue(data) {
  const queue = Array.isArray(data?.queue) ? data.queue : [];
  const totalCount = Math.max(queue.length, Number(data?.totalCount || 0));
  latestVisibleWithdrawalQueueIds = queue
    .map((row) => Number(row?.id))
    .filter((id) => Number.isInteger(id) && id > 0);
  if (ui.withdrawQueueTableBody) ui.withdrawQueueTableBody.innerHTML = "";
  if (!queue.length) {
    if (ui.withdrawQueueTableBody) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 10;
      td.className = "registered-users-empty";
      td.textContent = "No withdrawals for this filter.";
      tr.appendChild(td);
      ui.withdrawQueueTableBody.appendChild(tr);
    }
    if (ui.withdrawQueueSync) ui.withdrawQueueSync.textContent = `Showing 0 of ${totalCount} • Updated ${nowText()}`;
    return;
  }

  queue.forEach((row) => {
    const tr = document.createElement("tr");
    const status = String(row.status || "queued");
    const feeTotal = Number(row.b2cFee || 0) + Number(row.providerFee || 0);
    const refOrReason = row.providerReference
      ? `Ref: ${row.providerReference}`
      : (row.failureReason ? `Reason: ${row.failureReason}` : "-");

    const idTd = document.createElement("td");
    idTd.textContent = `#${fmtWhole(row.id)}`;
    tr.appendChild(idTd);

    const phoneTd = document.createElement("td");
    phoneTd.textContent = displayPhone(row.payoutPhone || row.userPhone || "");
    tr.appendChild(phoneTd);

    const statusTd = document.createElement("td");
    statusTd.innerHTML = status === "sent"
      ? "<span class=\"good\">Sent</span>"
      : (status === "failed"
          ? "<span class=\"bad\">Failed</span>"
          : (status === "processing" ? "<span class=\"warn\">Processing</span>" : "Queued"));
    tr.appendChild(statusTd);

    const createdTd = document.createElement("td");
    createdTd.textContent = dateTimeText(row.createdAt);
    tr.appendChild(createdTd);

    const grossTd = document.createElement("td");
    grossTd.textContent = fmtMoney(Number(row.amount || 0));
    tr.appendChild(grossTd);

    const receiveTd = document.createElement("td");
    receiveTd.textContent = fmtMoney(Number(row.netAmount || 0));
    tr.appendChild(receiveTd);

    const taxTd = document.createElement("td");
    taxTd.textContent = fmtMoney(Number(row.tax || 0));
    tr.appendChild(taxTd);

    const transferTd = document.createElement("td");
    transferTd.textContent = fmtMoney(feeTotal);
    tr.appendChild(transferTd);

    const noteTd = document.createElement("td");
    noteTd.textContent = refOrReason;
    tr.appendChild(noteTd);

    const actionTd = document.createElement("td");
    if (status === "queued" || status === "processing") {
      const actions = document.createElement("div");
      actions.className = "feedback-actions";
      const sentBtn = document.createElement("button");
      sentBtn.type = "button";
      sentBtn.className = "btn btn-slim";
      sentBtn.textContent = "Sent";
      sentBtn.dataset.withdrawSent = String(row.id);

      const failedBtn = document.createElement("button");
      failedBtn.type = "button";
      failedBtn.className = "btn btn-slim";
      failedBtn.textContent = "Fail + Refund";
      failedBtn.dataset.withdrawFailed = String(row.id);
      actions.append(sentBtn, failedBtn);
      actionTd.appendChild(actions);
    } else {
      actionTd.textContent = "-";
    }
    tr.appendChild(actionTd);

    if (ui.withdrawQueueTableBody) ui.withdrawQueueTableBody.appendChild(tr);
  });
  if (ui.withdrawQueueSync) ui.withdrawQueueSync.textContent = `Showing ${queue.length} of ${totalCount} • Updated ${nowText()}`;
}

function renderDepositHistory(data) {
  const rows = Array.isArray(data?.deposits) ? data.deposits : [];
  const totalCount = Math.max(rows.length, Number(data?.totalCount || 0));
  if (ui.depositHistoryTableBody) ui.depositHistoryTableBody.innerHTML = "";
  if (!rows.length) {
    if (ui.depositHistoryTableBody) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 9;
      td.className = "registered-users-empty";
      td.textContent = "No deposits for this filter.";
      tr.appendChild(td);
      ui.depositHistoryTableBody.appendChild(tr);
    }
    if (ui.depositHistorySync) ui.depositHistorySync.textContent = `Showing 0 of ${totalCount} • Updated ${nowText()}`;
    return;
  }

  rows.forEach((row) => {
    const tr = document.createElement("tr");
    const status = String(row.status || "PENDING").toUpperCase();
    const statusHtml = status === "COMPLETED"
      ? "<span class=\"good\">Completed</span>"
      : (status === "FAILED" ? "<span class=\"bad\">Failed</span>" : "Pending");
    const providerText = String(row.paymentStatusDescription || "").trim() || "-";
    const merchantText = [row.merchantReference, row.orderTrackingId].filter(Boolean).join(" / ") || "-";

    const appendCell = (value, html = false) => {
      const td = document.createElement("td");
      if (html) td.innerHTML = value;
      else td.textContent = String(value);
      tr.appendChild(td);
      return td;
    };

    appendCell(`#${fmtWhole(row.id)}`);
    appendCell(displayPhone(row.phone || ""));
    appendCell(statusHtml, true);
    appendCell(dateTimeText(row.createdAt));
    appendCell(fmtMoney(Number(row.amount || 0)));
    appendCell(fmtMoney(Number(row.paidAmount || 0)));
    appendCell(providerText);
    appendCell(merchantText);

    const actionTd = appendCell("-");
    if (status === "PENDING") {
      actionTd.textContent = "";
      const actions = document.createElement("div");
      actions.className = "feedback-actions";

      const completeBtn = document.createElement("button");
      completeBtn.type = "button";
      completeBtn.className = "btn btn-slim";
      completeBtn.textContent = "Complete";
      completeBtn.dataset.depositComplete = String(row.id);

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "btn btn-slim";
      cancelBtn.textContent = "Cancel";
      cancelBtn.dataset.depositCancel = String(row.id);

      actions.append(completeBtn, cancelBtn);
      actionTd.appendChild(actions);
    }
    if (ui.depositHistoryTableBody) ui.depositHistoryTableBody.appendChild(tr);
  });

  if (ui.depositHistorySync) ui.depositHistorySync.textContent = `Showing ${rows.length} of ${totalCount} • Updated ${nowText()}`;
}

async function fetchWithdrawQueue() {
  try {
    const status = String(ui.withdrawQueueFilter?.value || "all");
    const phone = String(ui.withdrawQueuePhone?.value || "").trim();
    const qs = new URLSearchParams();
    if (status) qs.set("status", status);
    if (phone) qs.set("phone", phone);
    qs.set("limit", "all");
    const res = await adminFetch(`/api/admin/withdrawals?${qs.toString()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderWithdrawQueue(data);
    setOpsState("ownerIncome", "good");
  } catch (err) {
    if (isAdminAuthError(err)) {
      setOpsState("ownerIncome", "warn");
      return;
    }
    if (ui.withdrawQueueStatus) ui.withdrawQueueStatus.innerHTML = `<span class="bad">Queue error: ${err.message}</span>`;
    setOpsState("ownerIncome", "bad");
  } finally {
    refreshOpsHealth();
  }
}

async function fetchDepositHistory() {
  try {
    const status = String(ui.depositHistoryFilter?.value || "all");
    const phone = String(ui.depositHistoryPhone?.value || "").trim();
    const qs = new URLSearchParams();
    if (status) qs.set("status", status);
    if (phone) qs.set("phone", phone);
    qs.set("limit", "all");
    const res = await adminFetch(`/api/admin/deposits?${qs.toString()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderDepositHistory(data);
    setOpsState("deposits", "good");
  } catch (err) {
    if (isAdminAuthError(err)) {
      setOpsState("deposits", "warn");
      return;
    }
    if (ui.depositHistoryStatus) {
      ui.depositHistoryStatus.innerHTML = `<span class="bad">Deposit history error: ${err.message}</span>`;
    }
    setOpsState("deposits", "bad");
  } finally {
    refreshOpsHealth();
  }
}

async function markWithdrawalQueue(id, action) {
  const requestId = Number(id);
  if (!Number.isInteger(requestId) || requestId <= 0) return;
  const adminPassword = String(ui.withdrawQueuePassword?.value || "");
  if (!adminPassword) {
    if (ui.withdrawQueueStatus) ui.withdrawQueueStatus.innerHTML = "<span class=\"bad\">Enter admin password for queue actions.</span>";
    return;
  }
  const endpoint = action === "sent"
    ? `/api/admin/withdrawals/${requestId}/mark-sent`
    : `/api/admin/withdrawals/${requestId}/mark-failed`;
  const failReason = String(ui.withdrawQueueReason?.value || "").trim();
  if (action === "failed" && failReason.length < 4) {
    if (ui.withdrawQueueStatus) ui.withdrawQueueStatus.innerHTML = "<span class=\"bad\">Enter a clear reason (4+ chars) before marking failed+refund.</span>";
    return;
  }
  const payload = action === "sent"
    ? { adminPassword }
    : { adminPassword, reason: failReason };
  if (ui.withdrawQueueStatus) {
    ui.withdrawQueueStatus.textContent = action === "sent"
      ? `Marking #${requestId} as sent...`
      : `Marking #${requestId} as failed and refunding...`;
  }
  try {
    const res = await adminFetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data && typeof data.error === "string" ? data.error : `HTTP ${res.status}`;
      throw new Error(msg);
    }
    if (ui.withdrawQueueStatus) {
      ui.withdrawQueueStatus.innerHTML = `<span class="good">Withdrawal #${requestId} updated to ${action === "sent" ? "sent" : "failed"}.</span>`;
    }
    await fetchWithdrawQueue();
    await fetchMetrics();
  } catch (err) {
    if (isAdminAuthError(err)) return;
    if (ui.withdrawQueueStatus) ui.withdrawQueueStatus.innerHTML = `<span class="bad">Queue update failed: ${err.message}</span>`;
  }
}

async function bulkUpdateWithdrawalQueue(action) {
  const adminPassword = String(ui.withdrawQueuePassword?.value || "");
  if (!adminPassword) {
    if (ui.withdrawQueueStatus) ui.withdrawQueueStatus.innerHTML = "<span class=\"bad\">Enter admin password for bulk actions.</span>";
    return;
  }
  const ids = latestVisibleWithdrawalQueueIds.slice(0, 300);
  if (!ids.length) {
    if (ui.withdrawQueueStatus) ui.withdrawQueueStatus.innerHTML = "<span class=\"bad\">No visible rows to update.</span>";
    return;
  }
  const reason = String(ui.withdrawQueueReason?.value || "").trim();
  if (action === "failed" && reason.length < 4) {
    if (ui.withdrawQueueStatus) ui.withdrawQueueStatus.innerHTML = "<span class=\"bad\">Enter a clear reason (4+ chars) for failed+refund bulk action.</span>";
    return;
  }
  if (ui.withdrawQueueStatus) {
    ui.withdrawQueueStatus.textContent = action === "sent"
      ? `Marking ${ids.length} visible withdrawals as sent...`
      : `Marking ${ids.length} visible withdrawals as failed and refunding...`;
  }
  try {
    const res = await adminFetch("/api/admin/withdrawals/bulk-update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        adminPassword,
        action,
        ids,
        reason: action === "failed" ? reason : undefined,
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data && typeof data.error === "string" ? data.error : `HTTP ${res.status}`;
      throw new Error(msg);
    }
    if (ui.withdrawQueueStatus) {
      ui.withdrawQueueStatus.innerHTML = `<span class="good">Bulk ${action} complete. Updated ${fmtWhole(data?.updatedCount || 0)}, skipped ${fmtWhole(data?.skippedCount || 0)}.</span>`;
    }
    await fetchWithdrawQueue();
    await fetchMetrics();
    await fetchReconciliation();
  } catch (err) {
    if (isAdminAuthError(err)) return;
    if (ui.withdrawQueueStatus) ui.withdrawQueueStatus.innerHTML = `<span class="bad">Bulk update failed: ${err.message}</span>`;
  }
}

async function updateDepositHistory(id, action) {
  const depositId = Number(id);
  if (!Number.isInteger(depositId) || depositId <= 0) return;
  const adminPassword = String(ui.depositHistoryPassword?.value || "");
  if (!adminPassword) {
    if (ui.depositHistoryStatus) ui.depositHistoryStatus.innerHTML = "<span class=\"bad\">Enter admin password for deposit actions.</span>";
    return;
  }
  const reason = String(ui.depositHistoryReason?.value || "").trim();
  const endpoint = action === "complete"
    ? `/api/admin/deposits/${depositId}/complete`
    : `/api/admin/deposits/${depositId}/cancel`;
  if (ui.depositHistoryStatus) {
    ui.depositHistoryStatus.textContent = action === "complete"
      ? `Completing deposit #${depositId}...`
      : `Cancelling deposit #${depositId}...`;
  }
  try {
    const res = await adminFetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        action === "complete"
          ? { adminPassword, note: reason || undefined }
          : { adminPassword, reason: reason || undefined }
      ),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data && typeof data.error === "string" ? data.error : `HTTP ${res.status}`;
      throw new Error(msg);
    }
    if (ui.depositHistoryStatus) {
      ui.depositHistoryStatus.innerHTML = `<span class="good">Deposit #${depositId} updated to ${action === "complete" ? "completed" : "failed"}.</span>`;
    }
    await fetchDepositHistory();
    await fetchMetrics();
    await fetchRegisteredUsers();
    await fetchReconciliation();
  } catch (err) {
    if (isAdminAuthError(err)) return;
    if (ui.depositHistoryStatus) {
      ui.depositHistoryStatus.innerHTML = `<span class="bad">Deposit update failed: ${err.message}</span>`;
    }
  }
}

function exportWithdrawalQueueCsv() {
  const status = String(ui.withdrawQueueFilter?.value || "all");
  const phone = String(ui.withdrawQueuePhone?.value || "").trim();
  const qs = new URLSearchParams();
  if (status) qs.set("status", status);
  if (phone) qs.set("phone", phone);
  const href = `/api/admin/withdrawals/export.csv?${qs.toString()}`;
  window.open(href, "_blank", "noopener,noreferrer");
}

async function creditWalletFromAdmin() {
  const selectorRaw = String(ui.manualCreditTarget?.value || "").trim();
  const selector = buildUserSelectorFromInput(selectorRaw);
  const amount = Number(ui.manualCreditAmount?.value || 0);
  const adminPassword = String(ui.manualCreditPassword?.value || "");
  const note = String(ui.manualCreditNote?.value || "").trim();
  if (!selector) {
    if (ui.manualCreditStatus) {
      ui.manualCreditStatus.innerHTML = '<span class="bad">Enter a valid phone number or user ID.</span>';
    }
    return;
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    if (ui.manualCreditStatus) {
      ui.manualCreditStatus.innerHTML = '<span class="bad">Enter a credit amount greater than zero.</span>';
    }
    return;
  }
  if (!adminPassword) {
    if (ui.manualCreditStatus) {
      ui.manualCreditStatus.innerHTML = '<span class="bad">Enter admin password to approve wallet credit.</span>';
    }
    return;
  }
  if (ui.manualCreditBtn) ui.manualCreditBtn.disabled = true;
  if (ui.manualCreditStatus) ui.manualCreditStatus.textContent = "Applying wallet credit...";
  try {
    const res = await adminFetch("/api/admin/wallets/credit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: selector.userId,
        phone: selector.phone,
        amount,
        note: note || undefined,
        adminPassword,
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data && typeof data.error === "string" ? data.error : `HTTP ${res.status}`;
      throw new Error(msg);
    }
    const credit = data?.credit || {};
    if (ui.manualCreditStatus) {
      ui.manualCreditStatus.innerHTML = `<span class="good">Credited ${fmtMoney(credit.amount || amount)} to ${displayPhone(credit.phone || selector.phone || "") || `#${credit.id || "-"}`}. New balance ${fmtMoney(credit.balance || 0)}.</span>`;
    }
    if (ui.manualCreditAmount) ui.manualCreditAmount.value = "";
    if (ui.manualCreditPassword) ui.manualCreditPassword.value = "";
    if (ui.manualCreditNote) ui.manualCreditNote.value = "";
    await fetchMetrics();
    await fetchRegisteredUsers();
    await fetchAdminNotifications();
    await fetchReconciliation();
  } catch (err) {
    if (isAdminAuthError(err)) return;
    if (ui.manualCreditStatus) {
      ui.manualCreditStatus.innerHTML = `<span class="bad">Wallet credit failed: ${err.message}</span>`;
    }
  } finally {
    if (ui.manualCreditBtn) ui.manualCreditBtn.disabled = false;
  }
}

async function fetchReconciliation() {
  try {
    const res = await adminFetch("/api/admin/reconciliation");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const checks = data?.reconciliation?.checks || {};
    const queue = data?.reconciliation?.queue || {};
    const delta = Number(checks?.bankrollDeltaFromLatestHouseLedger || 0);
    const legacyDelta = Number(checks?.bankrollDeltaFromLedgerNet || 0);
    const healthy = !!checks?.healthy;
    if (ui.reconciliationStatus) {
      ui.reconciliationStatus.innerHTML = healthy
        ? `<span class="good">Reconciliation OK. Bankroll delta ${fmtMoney(delta)}. Queued withdrawals: ${fmtWhole(queue.queuedCount || 0)}.</span>`
        : `<span class="bad">Reconciliation mismatch. Delta ${fmtMoney(delta)}. Queued withdrawals: ${fmtWhole(queue.queuedCount || 0)}.</span>`;
      if (Math.abs(legacyDelta) > 0.05) {
        ui.reconciliationStatus.innerHTML += ` <span class="warn">Legacy net drift ${fmtMoney(legacyDelta)}.</span>`;
      }
    }
  } catch (err) {
    if (isAdminAuthError(err)) return;
    if (ui.reconciliationStatus) {
      ui.reconciliationStatus.innerHTML = `<span class="bad">Reconciliation error: ${err.message}</span>`;
    }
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
    const requestId = Number(wd.requestId || 0);
    const publicRef = String(wd.publicRef || "");
    if (ui.combinedWithdrawStatus) {
      ui.combinedWithdrawStatus.innerHTML = `<span class="good">Queued ${fmtMoney(net)} to ${dest}. Gross ${fmtMoney(gross)} | Tx cost ${fmtMoney(fee)} | source owner ${fmtMoney(ownerPart)} + bonus ${fmtMoney(bonusPart)} | request #${fmtWhole(requestId)}${publicRef ? ` (${publicRef})` : ""}.</span>`;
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

async function updateMaintenanceModeFromAdmin(enabled) {
  const adminPassword = String(ui.riskMaintenancePassword?.value || "");
  if (!adminPassword) {
    if (ui.riskMaintenanceStatus) {
      ui.riskMaintenanceStatus.innerHTML = '<span class="bad">Enter admin password to change maintenance mode.</span>';
    }
    return;
  }
  const notice = String(ui.riskMaintenanceNotice?.value || "").trim();
  if (ui.riskMaintenanceEnable) ui.riskMaintenanceEnable.disabled = true;
  if (ui.riskMaintenanceDisable) ui.riskMaintenanceDisable.disabled = true;
  if (ui.riskMaintenanceStatus) {
    ui.riskMaintenanceStatus.textContent = enabled
      ? "Activating maintenance mode..."
      : "Deactivating maintenance mode...";
  }
  try {
    const payload = {
      maintenanceMode: !!enabled,
      maintenanceNotice: notice || undefined,
      adminPassword,
    };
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
    const controls = data?.controls || {};
    if (ui.riskMaintenanceNotice) {
      const syncedNotice = String(controls.maintenanceNotice || notice || "");
      ui.riskMaintenanceNotice.value = syncedNotice;
      lastMaintenanceNoticeValue = syncedNotice;
      maintenanceNoticeDirty = false;
    }
    if (ui.riskMaintenancePassword) ui.riskMaintenancePassword.value = "";
    if (ui.riskMaintenanceStatus) {
      ui.riskMaintenanceStatus.innerHTML = controls.maintenanceMode
        ? `<span class="good">Maintenance active. Notice is live to users now.</span>`
        : '<span class="good">Maintenance deactivated. Users can resume normally.</span>';
    }
    await fetchMetrics();
  } catch (err) {
    if (isAdminAuthError(err)) return;
    if (ui.riskMaintenanceStatus) {
      ui.riskMaintenanceStatus.innerHTML = `<span class="bad">Maintenance update failed: ${err.message}</span>`;
    }
  } finally {
    if (ui.riskMaintenanceEnable) ui.riskMaintenanceEnable.disabled = false;
    if (ui.riskMaintenanceDisable) ui.riskMaintenanceDisable.disabled = false;
  }
}

async function giftStreakPointsFromAdmin() {
  const selectorRaw = String(ui.growthGiftTarget?.value || "").trim();
  const selector = buildUserSelectorFromInput(selectorRaw);
  const points = Math.floor(Number(ui.growthGiftPoints?.value || 0));
  const note = String(ui.growthGiftNote?.value || "").trim();
  if (!selector) {
    if (ui.growthGiftStatus) {
      ui.growthGiftStatus.innerHTML = '<span class="bad">Enter a valid phone number or user ID.</span>';
    }
    return;
  }
  if (!Number.isInteger(points) || points <= 0) {
    if (ui.growthGiftStatus) {
      ui.growthGiftStatus.innerHTML = '<span class="bad">Enter streak points greater than zero.</span>';
    }
    return;
  }
  if (ui.growthGiftBtn) ui.growthGiftBtn.disabled = true;
  if (ui.growthGiftStatus) ui.growthGiftStatus.textContent = "Sending streak reward...";
  try {
    const res = await adminFetch("/api/admin/users/gift-streak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: selector.userId,
        phone: selector.phone,
        points,
        note: note || undefined,
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data && typeof data.error === "string" ? data.error : `HTTP ${res.status}`;
      throw new Error(msg);
    }
    const gift = data?.gift || {};
    if (ui.growthGiftStatus) {
      ui.growthGiftStatus.innerHTML =
        `<span class="good">Awarded +${fmtWhole(gift.pointsAdded || points)} points to ${displayPhone(gift.phone || selector.phone || "") || `#${gift.id || "-"}`}.</span>`;
    }
    if (ui.growthGiftPoints) ui.growthGiftPoints.value = "";
    if (ui.growthGiftNote) ui.growthGiftNote.value = "";
    await fetchGrowthMetrics();
    await fetchRegisteredUsers();
    await fetchAdminNotifications();
  } catch (err) {
    if (isAdminAuthError(err)) return;
    if (ui.growthGiftStatus) {
      ui.growthGiftStatus.innerHTML = `<span class="bad">Could not gift streak points: ${err.message}</span>`;
    }
  } finally {
    if (ui.growthGiftBtn) ui.growthGiftBtn.disabled = false;
  }
}

async function updatePromoterStatusFromAdmin(enabled) {
  const selectorRaw = String(ui.promoterTarget?.value || "").trim();
  const selector = buildUserSelectorFromInput(selectorRaw);
  const promoCodeRaw = String(ui.promoterCode?.value || "").trim().toUpperCase();
  const promoCode = promoCodeRaw.replace(/[^A-Z0-9_-]/g, "").slice(0, 24);
  if (!selector) {
    if (ui.promoterStatus) {
      ui.promoterStatus.innerHTML = '<span class="bad">Enter a valid phone number or user ID.</span>';
    }
    return;
  }
  if (enabled && promoCode.length < 4) {
    if (ui.promoterStatus) {
      ui.promoterStatus.innerHTML = '<span class="bad">Promo code must be at least 4 characters.</span>';
    }
    return;
  }
  if (ui.promoterEnableBtn) ui.promoterEnableBtn.disabled = true;
  if (ui.promoterDisableBtn) ui.promoterDisableBtn.disabled = true;
  if (ui.promoterStatus) {
    ui.promoterStatus.textContent = enabled ? "Enabling promoter profile..." : "Disabling promoter profile...";
  }
  try {
    const res = await adminFetch("/api/admin/users/promoter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: selector.userId,
        phone: selector.phone,
        enabled: !!enabled,
        promoCode: enabled ? promoCode : undefined,
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data && typeof data.error === "string" ? data.error : `HTTP ${res.status}`;
      throw new Error(msg);
    }
    const out = data?.promoter || {};
    if (ui.promoterStatus) {
      ui.promoterStatus.innerHTML = enabled
        ? `<span class="good">Promoter enabled for ${displayPhone(out.phone || selector.phone || "") || `#${out.id || "-"}`} with code ${out.promoterCode || promoCode}.</span>`
        : `<span class="good">Promoter disabled for ${displayPhone(out.phone || selector.phone || "") || `#${out.id || "-"}`}.</span>`;
    }
    if (ui.promoterCode && enabled) ui.promoterCode.value = String(out.promoterCode || promoCode || "");
    await fetchRegisteredUsers();
    await fetchGrowthMetrics();
    await fetchAdminNotifications();
  } catch (err) {
    if (isAdminAuthError(err)) return;
    if (ui.promoterStatus) {
      ui.promoterStatus.innerHTML = `<span class="bad">Promoter update failed: ${err.message}</span>`;
    }
  } finally {
    if (ui.promoterEnableBtn) ui.promoterEnableBtn.disabled = false;
    if (ui.promoterDisableBtn) ui.promoterDisableBtn.disabled = false;
  }
}

function startPolling() {
  if (!adminAuthenticated) return;
  stopPolling();
  growthPollTick = 0;
  usersPollTick = 0;
  sweepsPollTick = 0;
  withdrawQueuePollTick = 0;
  metricsPollTick = 0;
  feedbackPollTick = 0;
  bonusWalletPollTick = 0;
  notificationsPollTick = 0;
  kpiPollTick = 0;
  auditPollTick = 0;
  depositHistoryPollTick = 0;
  fetchUpcoming();
  fetchMetrics();
  fetchKpis();
  fetchGrowthMetrics();
  fetchRegisteredUsers();
  fetchOwnerIncomeHistory();
  fetchWithdrawQueue();
  fetchDepositHistory();
  fetchReconciliation();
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
    withdrawQueuePollTick += 1;
    feedbackPollTick += 1;
    bonusWalletPollTick += 1;
    notificationsPollTick += 1;
    kpiPollTick += 1;
    auditPollTick += 1;
    depositHistoryPollTick += 1;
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
    if (withdrawQueuePollTick >= 4) {
      withdrawQueuePollTick = 0;
      fetchWithdrawQueue();
      fetchReconciliation();
    }
    if (depositHistoryPollTick >= 6) {
      depositHistoryPollTick = 0;
      fetchDepositHistory();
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
    const res = await fetch(adminScopedPath("/api/admin/auth/status"));
    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.authenticated) {
      adminAuthenticated = true;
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
    const res = await fetch(adminScopedPath("/api/admin/auth/login"), {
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
    await fetch(adminScopedPath("/api/admin/auth/logout"), { method: "POST" });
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
    fetchWithdrawQueue();
    fetchDepositHistory();
    fetchReconciliation();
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
    if (target.dataset.feedbackGiftUserPhone) {
      prepareGrowthGiftForUser(target.dataset.feedbackGiftUserPhone, 5);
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
      ownerSweepPaused: !!ui.riskOwnerSweepPaused?.checked,
      promoterFirstRewardRatePercent: Number(ui.riskPromoterFirstRate?.value),
      promoterStandardRewardRatePercent: Number(ui.riskPromoterStandardRate?.value),
      promoterTopRewardRatePercent: Number(ui.riskPromoterTopRate?.value),
      promoterFirstRewardMaxDeposits: Number(ui.riskPromoterFirstMax?.value),
      promoterClaimMinAmount: Number(ui.riskPromoterClaimMin?.value),
      promoterAutoTierEnabled: !!ui.riskPromoterAutoTier?.checked,
      promoterTopTierMinReferrals30d: Number(ui.riskPromoterTopReferrals?.value),
      promoterTopTierMinVolume30d: Number(ui.riskPromoterTopVolume?.value),
      promoterTopTierMinRewardedDeposits30d: Number(ui.riskPromoterTopRewarded?.value),
      promoterHoldMinutesStandard: Number(ui.riskPromoterHoldStandard?.value),
      promoterHoldMinutesTop: Number(ui.riskPromoterHoldTop?.value),
      promoterTierReviewIntervalMinutes: Number(ui.riskPromoterTierReview?.value),
    });
  });
}
if (ui.growthGiftBtn) {
  ui.growthGiftBtn.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    giftStreakPointsFromAdmin();
  });
}
if (ui.manualCreditBtn) {
  ui.manualCreditBtn.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    creditWalletFromAdmin();
  });
}
if (ui.promoterEnableBtn) {
  ui.promoterEnableBtn.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    updatePromoterStatusFromAdmin(true);
  });
}
if (ui.promoterDisableBtn) {
  ui.promoterDisableBtn.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    updatePromoterStatusFromAdmin(false);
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
if (ui.riskMaintenanceEnable) {
  ui.riskMaintenanceEnable.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    updateMaintenanceModeFromAdmin(true);
  });
}
if (ui.riskMaintenanceDisable) {
  ui.riskMaintenanceDisable.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    updateMaintenanceModeFromAdmin(false);
  });
}
if (ui.riskMaintenanceNotice) {
  ui.riskMaintenanceNotice.addEventListener("input", () => {
    maintenanceNoticeDirty = String(ui.riskMaintenanceNotice.value || "") !== lastMaintenanceNoticeValue;
  });
}
// Default both history views to all records so the latest archive is always visible.
if (ui.withdrawQueueFilter) ui.withdrawQueueFilter.value = "all";
if (ui.depositHistoryFilter) ui.depositHistoryFilter.value = "all";
if (ui.ownerTabWithdrawals) {
  ui.ownerTabWithdrawals.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    setOwnerIncomeTab("withdrawals");
  });
}
if (ui.ownerTabSweeps) {
  ui.ownerTabSweeps.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    setOwnerIncomeTab("sweeps");
  });
}
if (ui.withdrawQueueFilter) {
  ui.withdrawQueueFilter.addEventListener("change", () => {
    if (!adminAuthenticated) return;
    fetchWithdrawQueue();
  });
}
if (ui.depositHistoryFilter) {
  ui.depositHistoryFilter.addEventListener("change", () => {
    if (!adminAuthenticated) return;
    fetchDepositHistory();
  });
}
if (ui.withdrawQueuePhone) {
  ui.withdrawQueuePhone.addEventListener("input", () => {
    if (!adminAuthenticated) return;
    fetchWithdrawQueue();
  });
}
if (ui.depositHistoryPhone) {
  ui.depositHistoryPhone.addEventListener("input", () => {
    if (!adminAuthenticated) return;
    fetchDepositHistory();
  });
}
if (ui.withdrawQueueRefresh) {
  ui.withdrawQueueRefresh.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    fetchWithdrawQueue();
    fetchReconciliation();
  });
}
if (ui.depositHistoryRefresh) {
  ui.depositHistoryRefresh.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    fetchDepositHistory();
  });
}
if (ui.withdrawQueueExportCsv) {
  ui.withdrawQueueExportCsv.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    exportWithdrawalQueueCsv();
  });
}
if (ui.withdrawQueueMarkVisibleSent) {
  ui.withdrawQueueMarkVisibleSent.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    bulkUpdateWithdrawalQueue("sent");
  });
}
if (ui.withdrawQueueMarkVisibleFailed) {
  ui.withdrawQueueMarkVisibleFailed.addEventListener("click", () => {
    if (!adminAuthenticated) return;
    bulkUpdateWithdrawalQueue("failed");
  });
}
if (ui.withdrawQueueTableBody) {
  ui.withdrawQueueTableBody.addEventListener("click", (ev) => {
    if (!adminAuthenticated) return;
    const btn = ev.target instanceof HTMLElement ? ev.target.closest("button") : null;
    if (!btn) return;
    if (btn.dataset.withdrawSent) {
      markWithdrawalQueue(btn.dataset.withdrawSent, "sent");
      return;
    }
    if (btn.dataset.withdrawFailed) {
      markWithdrawalQueue(btn.dataset.withdrawFailed, "failed");
    }
  });
}
if (ui.depositHistoryTableBody) {
  ui.depositHistoryTableBody.addEventListener("click", (ev) => {
    if (!adminAuthenticated) return;
    const btn = ev.target instanceof HTMLElement ? ev.target.closest("button") : null;
    if (!btn) return;
    if (btn.dataset.depositComplete) {
      updateDepositHistory(btn.dataset.depositComplete, "complete");
      return;
    }
    if (btn.dataset.depositCancel) {
      updateDepositHistory(btn.dataset.depositCancel, "cancel");
    }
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
