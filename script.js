const STORAGE_KEY = "crashlift_gamble_v1";
const AUTH_STORAGE_KEY = "crashlift_login_v1";
const AUTH_USERS_STORAGE_KEY = "crashlift_users_v1";
const AUDIO_UNLOCK_EVENTS = ["pointerdown", "keydown", "touchstart"];
const GROWTH_RATE = 0.085;
const TAKEOFF_X_RATE = 0.33;
const PLANE_SPRITE_SCALE = 0.64;
const VISUAL_SPEED_BOOST_MAX = 0.52;
const MIN_DEPOSIT_KES = 50;
const MIN_WITHDRAW_KES = 50;
const WITHDRAW_TAX_RATE = 0.07;
const MAX_BET_PER_SLOT = 20000;
const CASHOUT_ENABLED = true;
const MIN_ONLINE_PLAYERS = 180;
const MAX_ONLINE_PLAYERS = 461;
const PULSE_ONLINE_MIN = 8;
const PULSE_ONLINE_SOFT_MAX = 38;
const PULSE_ONLINE_REAL_OVERRIDE = 39;
const ROUND_SYNC_RUNNING_MS = 320;
const ROUND_SYNC_WAITING_MS = 900;
const ROUND_SYNC_RUNNING_LOW_POWER_MS = 520;
const ROUND_SYNC_WAITING_LOW_POWER_MS = 1400;
const GROWTH_PROFILE_SYNC_MS = 20000;
const UI_UPDATE_INTERVAL_MS = 90;
const MAX_CRASH_HISTORY_ITEMS = 200;
const CRASH_HISTORY_PREVIEW_COUNT = 30;
const CRASH_HISTORY_MODAL_PAGE_SIZE = 40;
const APP_UPDATE_CHECK_MS = 120000;
const VISUAL_CURVE_WINDOW_SEC = 18;
const VISUAL_CURVE_Y_MAX_MULT = 10;
const VISUAL_CURVE_X_TICKS = 6;
const VISUAL_CURVE_Y_SCALE = [1, 1.5, 2, 3, 5, 8, 10, 15, 20, 30, 50, 80, 100, 150, 200];
let visualGraphYCap = VISUAL_CURVE_Y_MAX_MULT;

const isNativeAppRuntime = (() => {
  try {
    if (!window.Capacitor) return false;
    if (typeof window.Capacitor.isNativePlatform === "function") {
      return window.Capacitor.isNativePlatform();
    }
    if (typeof window.Capacitor.getPlatform === "function") {
      return window.Capacitor.getPlatform() !== "web";
    }
    return false;
  } catch {
    return false;
  }
})();

const state = {
  round: 1,
  status: "waiting",
  waitingMs: 8000,
  betFinalizeMs: 350,
  finalizeUntilAt: 0,
  roundReady: false,
  roundStartAt: 0,
  elapsed: 0,
  lastTs: 0,
  multiplier: 1,
  crashAt: 1,
  capTarget: null,
  capLockedRoundId: null,
  capNonce: null,
  crashStartedAt: 0,
  crashDurationMs: 2200,
  planeAngle: 0,
  planeDrawX: NaN,
  planeDrawY: NaN,
  planeVelX: 0,
  planeVelY: 0,
  planeTrail: [],
  crashParticles: [],
  tickerValues: [],
  points: [],
  history: [],
  crashHistoryVisibleCount: CRASH_HISTORY_MODAL_PAGE_SIZE,
  accountActivity: [],
  accountActivityFilter: "all",
  gameMode: "demo",
  demoBalance: 100000,
  realBalance: 0,
  bonusBalance: 0,
  bonusRolloverRemaining: 0,
  balance: 100000,
  currentUser: "Guest",
  musicMuted: false,
  notifications: [],
  notificationsUnread: 0,
  lastBalanceRendered: null,
  depositProcessing: false,
  accountRestriction: {
    active: false,
    code: "",
    message: "",
    account: null,
  },
  supportRequests: [],
  counterDisplay: {
    online: 0,
    inRound: 0,
    pool: 0,
    payout: 0,
    initialized: false,
  },
  houseEdgePercent: 1,
  serverHash: "-",
  clientSeed: "-",
  prevReveal: "-",
  previousRound: null,
  bettingPaused: false,
  pauseReason: "",
  syncFailureCount: 0,
  serverRoundStatus: "waiting",
  syncedRunElapsedSec: 0,
  fake: {
    onlinePlayers: 0,
    roundPlayers: 0,
    roundPlayersStart: 0,
    roundPlayersTarget: 0,
    poolTotalStart: 0,
    poolTotalTarget: 0,
    nextOnlineShiftAt: 0,
    lastOnlineUpdateAt: 0,
    poolTotal: 0,
    payoutLive: 0,
    settledCashPlayers: 0,
    settledLossPlayers: 0,
    queue: [],
  },
  sharedPulse: {
    online: 0,
    inRound: 0,
    pool: 0,
    payout: 0,
    cashRatio: 0,
    cashedOut: 0,
    lastCrash: 0,
    exitGroups: [],
    roundId: 0,
    status: "waiting",
  },
  growth: null,
  bets: [
    {
      amount: 20,
      placed: false,
      autoBet: false,
      autoEnabled: false,
      autoAt: 2,
      remaining: 0,
      cashedOut: false,
      payout: 0,
      serverBetId: null,
      pendingNext: null,
    },
    {
      amount: 20,
      placed: false,
      autoBet: false,
      autoEnabled: false,
      autoAt: 2,
      remaining: 0,
      cashedOut: false,
      payout: 0,
      serverBetId: null,
      pendingNext: null,
    },
  ],
};

const gfx = {
  loaded: false,
  planeBlue: null,
  planeRed: null,
  speedTrail: null,
  stars: [],
  fireFrames: [],
  ambience: [],
};

const fmtKES = new Intl.NumberFormat("en-KE", {
  style: "currency",
  currency: "KES",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const ui = {
  loginPortal: document.getElementById("login-portal"),
  loginForm: document.getElementById("login-form"),
  loginTitle: document.getElementById("login-title"),
  loginModeTitle: document.getElementById("login-mode-title"),
  loginCopy: document.getElementById("login-copy"),
  loginPhone: document.getElementById("login-phone"),
  loginPasswordWrap: document.getElementById("login-password-wrap"),
  loginPassword: document.getElementById("login-password"),
  loginPasswordToggle: document.getElementById("login-password-toggle"),
  loginConfirmPasswordWrap: document.getElementById("login-confirm-password-wrap"),
  loginConfirmPassword: document.getElementById("login-confirm-password"),
  loginConfirmPasswordToggle: document.getElementById("login-confirm-password-toggle"),
  loginReferralCode: document.getElementById("login-referral-code"),
  loginBtn: document.getElementById("login-btn"),
  authModeToggle: document.getElementById("auth-mode-toggle"),
  continueGuestBtn: document.getElementById("continue-guest-btn"),
  loginStatus: document.getElementById("login-status"),
  withdrawModal: document.getElementById("withdraw-modal"),
  withdrawModalTitle: document.getElementById("withdraw-modal-title"),
  withdrawModalMessage: document.getElementById("withdraw-modal-message"),
  withdrawModalActions: document.getElementById("withdraw-modal-actions"),
  withdrawModalCancel: document.getElementById("withdraw-modal-cancel"),
  withdrawModalConfirm: document.getElementById("withdraw-modal-confirm"),
  withdrawModalClose: document.getElementById("withdraw-modal-close"),
  logoutBtn: document.getElementById("logout-btn"),
  accountsToggle: document.getElementById("accounts-toggle"),
  accountsPanel: document.getElementById("accounts-panel"),
  accountsOverlay: document.getElementById("accounts-overlay"),
  accountsBackBtn: document.getElementById("accounts-back-btn"),
  notificationsToggle: document.getElementById("notifications-toggle"),
  notificationsPanel: document.getElementById("notifications-panel"),
  notificationsOverlay: document.getElementById("notifications-overlay"),
  notificationsBackBtn: document.getElementById("notifications-back-btn"),
  notificationsRefreshBtn: document.getElementById("notifications-refresh-btn"),
  notificationsRefreshLabel: document.getElementById("notifications-refresh-label"),
  notificationsMarkAllBtn: document.getElementById("notifications-mark-all-btn"),
  notificationsStatus: document.getElementById("notifications-status"),
  notificationsList: document.getElementById("notifications-list"),
  notificationsUnread: document.getElementById("notifications-unread"),
  accountsBonusDot: document.getElementById("accounts-bonus-dot"),
  accountUser: document.getElementById("account-user"),
  openLoginBtn: document.getElementById("open-login-btn"),
  accountBalance: document.getElementById("account-balance"),
  accountBonusBalance: document.getElementById("account-bonus-balance"),
  accountWithdrawAmount: document.getElementById("account-withdraw-amount"),
  accountWithdrawBtn: document.getElementById("account-withdraw-btn"),
  accountWithdrawStatus: document.getElementById("account-withdraw-status"),
  accountActivityFilters: Array.from(document.querySelectorAll("[data-activity-filter]")),
  accountActivityList: document.getElementById("account-activity-list"),
  growthPoints: document.getElementById("growth-points"),
  growthStreak: document.getElementById("growth-streak"),
  growthReferralCode: document.getElementById("growth-referral-code"),
  growthReferralLink: document.getElementById("growth-referral-link"),
  growthReferrals: document.getElementById("growth-referrals"),
  growthCopyCodeBtn: document.getElementById("growth-copy-code-btn"),
  growthCopyLinkBtn: document.getElementById("growth-copy-link-btn"),
  growthShareBtn: document.getElementById("growth-share-btn"),
  growthShareWhatsappBtn: document.getElementById("growth-share-whatsapp-btn"),
  growthShareTelegramBtn: document.getElementById("growth-share-telegram-btn"),
  growthShareXBtn: document.getElementById("growth-share-x-btn"),
  growthApplyCode: document.getElementById("growth-apply-code"),
  growthApplyBtn: document.getElementById("growth-apply-btn"),
  growthClaimBtn: document.getElementById("growth-claim-btn"),
  growthRedeemPoints: document.getElementById("growth-redeem-points"),
  growthRedeemBtn: document.getElementById("growth-redeem-btn"),
  growthRedeemHint: document.getElementById("growth-redeem-hint"),
  growthBonusPending: document.getElementById("growth-bonus-pending"),
  growthBonusRollover: document.getElementById("growth-bonus-rollover"),
  growthBonusClaimBtn: document.getElementById("growth-bonus-claim-btn"),
  growthBonusStatus: document.getElementById("growth-bonus-status"),
  growthBonusHistory: document.getElementById("growth-bonus-history"),
  growthStatus: document.getElementById("growth-status"),
  growthMissionClaim: document.getElementById("growth-mission-claim"),
  growthMissionBet: document.getElementById("growth-mission-bet"),
  growthMissionDeposit: document.getElementById("growth-mission-deposit"),
  growthBoard: document.getElementById("growth-board"),
  round: document.getElementById("round"),
  statusPill: document.getElementById("status-pill"),
  waitTimer: document.getElementById("wait-timer"),
  modeDemoBtn: document.getElementById("mode-demo-btn"),
  modeRealBtn: document.getElementById("mode-real-btn"),
  centerWait: document.getElementById("center-wait"),
  multiplier: document.getElementById("multiplier"),
  message: document.getElementById("message"),
  strategyTarget: document.getElementById("strategy-target"),
  strategyAdjustment: document.getElementById("strategy-adjustment"),
  riskPauseBanner: document.getElementById("risk-pause-banner"),
  accountRestrictionBanner: document.getElementById("account-restriction-banner"),
  accountRestrictionMessage: document.getElementById("account-restriction-message"),
  accountRestrictionMeta: document.getElementById("account-restriction-meta"),
  accountRestrictionReportBtn: document.getElementById("account-restriction-report-btn"),
  ticker: document.getElementById("multiplier-ticker"),
  depositAmount: document.getElementById("deposit-amount"),
  depositBtn: document.getElementById("deposit-btn"),
  depositStatus: document.getElementById("deposit-status"),
  withdrawAmount: document.getElementById("withdraw-amount"),
  withdrawBtn: document.getElementById("withdraw-btn"),
  withdrawStatus: document.getElementById("withdraw-status"),
  historyText: document.getElementById("history-text"),
  balance: document.getElementById("balance"),
  walletRealBalance: document.getElementById("wallet-real-balance"),
  walletBonusBalance: document.getElementById("wallet-bonus-balance"),
  houseEdge: document.getElementById("house-edge"),
  houseEdgeLabel: document.getElementById("house-edge-label"),
  serverHash: document.getElementById("server-hash"),
  clientSeed: document.getElementById("client-seed"),
  prevReveal: document.getElementById("prev-reveal"),
  verifyBtn: document.getElementById("verify-btn"),
  verifyResult: document.getElementById("verify-result"),
  onlineCount: document.getElementById("online-count"),
  playersLiveText: document.getElementById("players-live-text"),
  roundCount: document.getElementById("round-count"),
  roundCountShadow: document.getElementById("round-count-shadow"),
  poolTotal: document.getElementById("pool-total"),
  payoutTotal: document.getElementById("payout-total"),
  cashoutRatio: document.getElementById("cashout-ratio"),
  playerFeed: document.getElementById("player-feed"),
  feedbackType: document.getElementById("feedback-type"),
  feedbackContact: document.getElementById("feedback-contact"),
  feedbackMessage: document.getElementById("feedback-message"),
  feedbackSendBtn: document.getElementById("feedback-send-btn"),
  installAppCta: document.querySelector(".install-app-cta"),
  installAppBtn: document.getElementById("install-app-btn"),
  downloadApkLink: document.getElementById("download-apk-link"),
  installAppStatus: document.getElementById("install-app-status"),
  feedbackStatus: document.getElementById("feedback-status"),
  feedbackRefreshBtn: document.getElementById("feedback-refresh-btn"),
  feedbackClearBtn: document.getElementById("feedback-clear-btn"),
  feedbackRequests: document.getElementById("feedback-requests"),
  crashList: document.getElementById("crash-list"),
  appBootSplash: document.getElementById("app-boot-splash"),
  appBootStatus: document.getElementById("app-boot-status"),
  offlineBanner: document.getElementById("offline-banner"),
  mobileBalanceToggle: document.getElementById("mobile-balance-toggle"),
  mobileWithdrawToggle: document.getElementById("mobile-withdraw-toggle"),
  mobileBalanceOverlay: document.getElementById("mobile-balance-overlay"),
  musicToggle: document.getElementById("music-toggle"),
  musicToggleLabel: document.getElementById("music-toggle-label"),
  cashoutPopup: document.getElementById("cashout-popup"),
  cashoutPopupAmount: document.getElementById("cashout-popup-amount"),
  cashoutPopupMeta: document.getElementById("cashout-popup-meta"),
  referralClaimModal: document.getElementById("referral-claim-modal"),
  referralClaimKicker: document.getElementById("referral-claim-kicker"),
  referralClaimTitle: document.getElementById("referral-claim-title"),
  referralClaimMessage: document.getElementById("referral-claim-message"),
  referralClaimCount: document.getElementById("referral-claim-count"),
  referralClaimAmount: document.getElementById("referral-claim-amount"),
  referralClaimRollover: document.getElementById("referral-claim-rollover"),
  referralClaimCancel: document.getElementById("referral-claim-cancel"),
  referralClaimConfirm: document.getElementById("referral-claim-confirm"),
  crashHistoryModal: document.getElementById("crash-history-modal"),
  crashHistoryList: document.getElementById("crash-history-list"),
  crashHistorySummary: document.getElementById("crash-history-summary"),
  crashHistoryCloseBtn: document.getElementById("crash-history-close-btn"),
  crashHistoryLoadMoreBtn: document.getElementById("crash-history-load-more-btn"),
  crashHistoryLatestBtn: document.getElementById("crash-history-latest-btn"),
  openCrashHistoryBtn: document.getElementById("open-crash-history-btn"),
  appUpdateModal: document.getElementById("app-update-modal"),
  appUpdateTitle: document.getElementById("app-update-title"),
  appUpdateVersion: document.getElementById("app-update-version"),
  appUpdateSize: document.getElementById("app-update-size"),
  appUpdateNotes: document.getElementById("app-update-notes"),
  appUpdateStatus: document.getElementById("app-update-status"),
  appUpdateLater: document.getElementById("app-update-later"),
  appUpdateNow: document.getElementById("app-update-now"),
  slots: [0, 1].map((slot) => ({
    amountInput: document.getElementById(`bet-amount-${slot}`),
    autoBet: document.getElementById(`auto-bet-${slot}`),
    autoEnabled: document.getElementById(`auto-enabled-${slot}`),
    autoAt: document.getElementById(`auto-at-${slot}`),
    betBtn: document.getElementById(`bet-btn-${slot}`),
    status: document.getElementById(`bet-status-${slot}`),
    card: document.querySelector(`.bet-card[data-slot="${slot}"]`),
  })),
};

const canvas = document.getElementById("flight-canvas");
const ctx = canvas.getContext("2d");
let rafId = null;
let introPlayed = false;
let gameStarted = false;
let authMode = "login";
let withdrawModalTimer = null;
let withdrawConfirmResolver = null;
let cashoutPopupTimer = null;
let riskSyncTimer = null;
let roundSyncBusy = false;
let growthProfileSyncBusy = false;
let nextGrowthProfileSyncAt = 0;
let lastUiUpdateAt = 0;
let deferredInstallPrompt = null;
let serviceWorkerReady = false;
let appUpdateCheckTimer = null;
let appUpdateInfo = null;
let appUpdateDownloading = false;
let appUpdateDownloadedBlobUrl = "";
let nativeAppLifecycleBound = false;
let browserVisibilityLifecycleBound = false;
let lastPulseFeedSignature = "";
let pulseFeedFreezeOnWaiting = false;
let pulseFeedFrozenRoundId = 0;
const pulseRoundLocks = new Map();
const prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const prefersReducedData = !!(navigator.connection && navigator.connection.saveData);
const effectiveNetwork = String(navigator.connection?.effectiveType || "").toLowerCase();
const slowNetwork = effectiveNetwork === "slow-2g" || effectiveNetwork === "2g";
const lowPowerDevice = (() => {
  const mem = Number(navigator.deviceMemory || 0);
  const cores = Number(navigator.hardwareConcurrency || 0);
  return prefersReducedData
    || (Number.isFinite(mem) && mem > 0 && mem <= 4)
    || (Number.isFinite(cores) && cores > 0 && cores <= 4);
})();
const lowPowerProfile = prefersReducedMotion || lowPowerDevice;
const richVisualsEnabled = !lowPowerProfile && !slowNetwork && !isMobileViewport();
document.body.classList.toggle("low-power-mode", lowPowerProfile);
document.body.classList.toggle("lite-visual-mode", !richVisualsEnabled);
document.body.classList.toggle("native-app", isNativeAppRuntime);
const audio = {
  unlocked: false,
  pendingUnlockBind: false,
  music: null,
  rhythm: null,
  sfx: {},
};
const vendorScriptLoads = new Map();

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function normalizeAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lockDisplayedCapForRound(roundId, capValue) {
  const rid = Number(roundId);
  const cap = Number(capValue);
  if (!Number.isInteger(rid) || rid <= 0) return;
  if (!Number.isFinite(cap) || cap < 1) return;
  if (state.capLockedRoundId !== rid || !Number.isFinite(Number(state.capTarget)) || Number(state.capTarget) < 1) {
    state.capLockedRoundId = rid;
    state.capTarget = cap;
  }
}

function fmtMoney(v) {
  return fmtKES.format(v);
}

function fmtMult(v) {
  return `${v.toFixed(2)}x`;
}

function fmtWhole(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return "0";
  return Math.round(n).toLocaleString("en-KE");
}

function fmtBytes(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return "--";
  const mb = n / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(2)} MB`;
  const kb = n / 1024;
  return `${kb.toFixed(1)} KB`;
}

function round2(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Number(n.toFixed(2));
}

function loadScriptOnce(src) {
  const url = String(src || "");
  if (!url) return Promise.resolve(false);
  if (vendorScriptLoads.has(url)) return vendorScriptLoads.get(url);
  const task = new Promise((resolve) => {
    const tag = document.createElement("script");
    tag.src = url;
    tag.async = true;
    tag.defer = true;
    tag.onload = () => resolve(true);
    tag.onerror = () => resolve(false);
    document.head.appendChild(tag);
  });
  vendorScriptLoads.set(url, task);
  return task;
}

async function preloadRichVisualLibraries() {
  if (!richVisualsEnabled) return;
  await Promise.all([
    loadScriptOnce("vendor/three.min.js"),
    loadScriptOnce("vendor/vanta.net.min.js"),
    loadScriptOnce("vendor/tsparticles.bundle.min.js"),
    loadScriptOnce("vendor/gsap.min.js"),
  ]);
}

function getReferralCodeFromUrl() {
  try {
    const url = new URL(window.location.href);
    const raw = String(url.searchParams.get("ref") || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    return raw.length >= 6 ? raw : "";
  } catch {
    return "";
  }
}

function buildReferralLink(code) {
  const clean = String(code || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!clean || clean.length < 6) return "";
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?ref=${encodeURIComponent(clean)}`;
}

function referralShareText(code, link) {
  const safeCode = String(code || "").trim().toUpperCase();
  const safeLink = String(link || "").trim();
  if (!safeCode || !safeLink) return "";
  return `Join CrashLift with my referral code ${safeCode} and start playing: ${safeLink}`;
}

async function writeClipboardText(text) {
  const value = String(text || "");
  if (!value) return false;
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Continue to fallback below.
    }
  }
  try {
    const input = document.createElement("textarea");
    input.value = value;
    input.setAttribute("readonly", "readonly");
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.appendChild(input);
    input.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(input);
    return !!copied;
  } catch {
    return false;
  }
}

function getReferralSharePayload() {
  const code = String(state?.growth?.referralCode || "").trim().toUpperCase();
  const link = buildReferralLink(code);
  const text = referralShareText(code, link);
  if (!code || !link || !text) return null;
  return { code, link, text };
}

function openShareWindow(url) {
  if (!url) return;
  window.open(url, "_blank", "noopener,noreferrer,width=720,height=640");
}

async function handleCopyReferralCode() {
  const payload = getReferralSharePayload();
  if (!payload) {
    setGrowthStatus("Referral code not ready yet.", "#ffb3b3");
    return;
  }
  const ok = await writeClipboardText(payload.code);
  setGrowthStatus(ok ? "Referral code copied." : "Could not copy code. Copy manually.", ok ? "#8df4ba" : "#ffb3b3");
}

async function handleCopyReferralLink() {
  const payload = getReferralSharePayload();
  if (!payload) {
    setGrowthStatus("Referral link not ready yet.", "#ffb3b3");
    return;
  }
  const ok = await writeClipboardText(payload.link);
  setGrowthStatus(ok ? "Referral link copied." : "Could not copy link. Copy manually.", ok ? "#8df4ba" : "#ffb3b3");
}

async function handleShareReferralNative() {
  const payload = getReferralSharePayload();
  if (!payload) {
    setGrowthStatus("Referral link not ready yet.", "#ffb3b3");
    return;
  }
  if (navigator.share) {
    try {
      await navigator.share({
        title: "CrashLift Referral",
        text: payload.text,
        url: payload.link,
      });
      setGrowthStatus("Referral link shared.", "#8df4ba");
      return;
    } catch {
      // Fall back to clipboard when share sheet is dismissed/unavailable.
    }
  }
  const ok = await writeClipboardText(payload.link);
  setGrowthStatus(ok ? "Share not available. Link copied instead." : "Share not available. Copy link manually.", ok ? "#8df4ba" : "#ffb3b3");
}

function handleShareReferralPlatform(platform) {
  const payload = getReferralSharePayload();
  if (!payload) {
    setGrowthStatus("Referral link not ready yet.", "#ffb3b3");
    return;
  }
  const encodedText = encodeURIComponent(payload.text);
  const encodedLink = encodeURIComponent(payload.link);
  if (platform === "whatsapp") {
    openShareWindow(`https://wa.me/?text=${encodedText}`);
    return;
  }
  if (platform === "telegram") {
    openShareWindow(`https://t.me/share/url?url=${encodedLink}&text=${encodeURIComponent(`Use my CrashLift referral code ${payload.code}`)}`);
    return;
  }
  if (platform === "x") {
    openShareWindow(`https://x.com/intent/post?text=${encodedText}`);
  }
}

async function apiJson(path, options = {}) {
  const method = String(options.method || "GET").toUpperCase();
  const retries = Math.max(0, Number(options.retries ?? (method === "GET" ? 1 : 0)) || 0);
  const retryDelayMs = Math.max(80, Number(options.retryDelayMs) || 180);
  const timeoutMs = Math.max(2500, Number(options.timeoutMs) || 12000);
  const retryStatuses = new Set(
    Array.isArray(options.retryOnStatuses) && options.retryOnStatuses.length
      ? options.retryOnStatuses.map((v) => Number(v))
      : [429, 502, 503, 504]
  );

  let lastErr = null;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    let timeoutId = null;
    try {
      const controller = new AbortController();
      timeoutId = setTimeout(() => controller.abort(new Error("timeout")), timeoutMs);
      const response = await fetch(path, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(options.headers || {}),
        },
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        credentials: "same-origin",
        signal: controller.signal,
      });
      if (timeoutId) clearTimeout(timeoutId);

      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (!response.ok) {
        const retriable = retryStatuses.has(Number(response.status));
        if (retriable && attempt < retries) {
          await new Promise((resolve) => setTimeout(resolve, retryDelayMs * (attempt + 1)));
          continue;
        }
        const message = data && typeof data.error === "string" ? data.error : `HTTP ${response.status}`;
        const err = new Error(message);
        err.status = response.status;
        err.payload = data;
        maybeCaptureAccountRestriction(err);
        throw err;
      }
      return data;
    } catch (err) {
      if (timeoutId) clearTimeout(timeoutId);
      const aborted = String(err?.name || "").toLowerCase() === "aborterror";
      if (aborted && !err.status) {
        const timeoutErr = new Error("Request timed out. Check connection and try again.");
        timeoutErr.status = 0;
        lastErr = timeoutErr;
      } else if (!err.status && !navigator.onLine) {
        const offlineErr = new Error("You appear offline. Reconnect and retry.");
        offlineErr.status = 0;
        lastErr = offlineErr;
      } else if (!err.status && err.message) {
        const networkErr = new Error(`Network error: ${err.message}`);
        networkErr.status = 0;
        lastErr = networkErr;
      } else {
        lastErr = err;
      }
      if (attempt >= retries) break;
      const status = Number(lastErr?.status || 0);
      const retriable = !status || retryStatuses.has(status);
      if (!retriable) throw lastErr;
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs * (attempt + 1)));
    }
  }
  throw lastErr || new Error("Request failed");
}

function applyMusicUi() {
  if (!ui.musicToggle) return;
  const isOn = !state.musicMuted;
  if (ui.musicToggleLabel) {
    ui.musicToggleLabel.textContent = `Sound ${isOn ? "On" : "Off"}`;
  } else {
    ui.musicToggle.textContent = `Music: ${isOn ? "On" : "Off"}`;
  }
  ui.musicToggle.setAttribute("aria-pressed", String(!isOn));
}

function startAudioLoops() {
  if (!audio.unlocked || state.musicMuted) return;
  if (audio.music) {
    audio.music.play().catch(() => {
      // Browser may still block autoplay until a stronger gesture.
    });
  }
  if (audio.rhythm) {
    audio.rhythm.play().catch(() => {
      // Browser may still block autoplay until a stronger gesture.
    });
  }
}

function stopAudioLoops() {
  if (audio.music) audio.music.pause();
  if (audio.rhythm) audio.rhythm.pause();
}

function unlockAudio() {
  audio.unlocked = true;
  startAudioLoops();
}

function bindAudioUnlock() {
  if (audio.pendingUnlockBind) return;
  audio.pendingUnlockBind = true;
  const onceUnlock = () => {
    AUDIO_UNLOCK_EVENTS.forEach((evt) => window.removeEventListener(evt, onceUnlock));
    unlockAudio();
  };
  AUDIO_UNLOCK_EVENTS.forEach((evt) => window.addEventListener(evt, onceUnlock, { once: true, passive: true }));
}

function initAudio() {
  if (audio.music) return;

  audio.music = new Audio("assets/audio/music-loop.mp3");
  audio.music.loop = true;
  audio.music.volume = 0.28;
  audio.music.preload = lowPowerProfile ? "metadata" : "auto";
  audio.music.addEventListener("ended", () => {
    if (!state.musicMuted) audio.music.play().catch(() => {});
  });

  audio.rhythm = new Audio("assets/audio/rhythm-loop.mp3");
  audio.rhythm.loop = true;
  audio.rhythm.volume = 0.08;
  audio.rhythm.preload = lowPowerProfile ? "metadata" : "auto";
  audio.rhythm.addEventListener("ended", () => {
    if (!state.musicMuted) audio.rhythm.play().catch(() => {});
  });

  audio.sfx.bet = new Audio("assets/audio/sfx-bet.mp3");
  audio.sfx.bet.preload = lowPowerProfile ? "none" : "auto";
  audio.sfx.bet.volume = 0.26;
  audio.sfx.cashout = new Audio("assets/audio/sfx-cashout.mp3");
  audio.sfx.cashout.preload = lowPowerProfile ? "none" : "auto";
  audio.sfx.cashout.volume = 0.22;
  audio.sfx.crash = new Audio("assets/audio/sfx-crash.mp3");
  audio.sfx.crash.preload = lowPowerProfile ? "none" : "auto";
  audio.sfx.crash.volume = 0.35;
  audio.sfx.start = new Audio("assets/audio/sfx-bet.mp3");
  audio.sfx.start.preload = lowPowerProfile ? "none" : "auto";
  audio.sfx.start.volume = 0.2;

  bindAudioUnlock();
  applyMusicUi();
}

function playSfx(name) {
  if (!audio.unlocked) return;
  const sound = audio.sfx[name];
  if (!sound) return;
  sound.currentTime = 0;
  sound.play().catch(() => {
    // Ignore transient audio failures.
  });
}

function toggleMusicMute() {
  state.musicMuted = !state.musicMuted;
  applyMusicUi();
  saveState();

  if (!audio.music) return;
  if (state.musicMuted) {
    stopAudioLoops();
    return;
  }
  if (!audio.unlocked) {
    unlockAudio();
    bindAudioUnlock();
  }
  startAudioLoops();
}

function handleAudioAppVisibility(active) {
  const isActive = !!active;
  if (!isActive) {
    stopAudioLoops();
    return;
  }
  if (!state.musicMuted) startAudioLoops();
}

async function bindNativeAppLifecycle() {
  if (nativeAppLifecycleBound) return;
  if (!isNativeAppRuntime || !window.Capacitor?.Plugins?.App) return;
  nativeAppLifecycleBound = true;
  const appPlugin = window.Capacitor.Plugins.App;
  try {
    await appPlugin.addListener("appStateChange", ({ isActive }) => {
      handleAudioAppVisibility(!!isActive);
    });
    await appPlugin.addListener("pause", () => {
      handleAudioAppVisibility(false);
    });
    await appPlugin.addListener("resume", () => {
      handleAudioAppVisibility(true);
      checkForNativeAppUpdate({ silent: true }).catch(() => {});
    });
  } catch {
    // Ignore optional native lifecycle listener failures.
    nativeAppLifecycleBound = false;
  }
}

function bindBrowserVisibilityAudioLifecycle() {
  if (browserVisibilityLifecycleBound) return;
  browserVisibilityLifecycleBound = true;
  document.addEventListener("visibilitychange", () => {
    handleAudioAppVisibility(!document.hidden);
  });
  window.addEventListener("pagehide", () => {
    handleAudioAppVisibility(false);
  });
  window.addEventListener("pageshow", () => {
    handleAudioAppVisibility(!document.hidden);
  });
}

async function unregisterPwaServiceWorkers() {
  if (!("serviceWorker" in navigator)) return false;
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(regs.map((reg) => reg.unregister()));
    return regs.length > 0;
  } catch {
    return false;
  }
}

function sanitizeBetAmount(value) {
  if (!Number.isFinite(value)) return NaN;
  return clamp(Math.round(value), 1, MAX_BET_PER_SLOT);
}

function setLoginStatus(text, color = "#9cb0cf") {
  if (!ui.loginStatus) return;
  ui.loginStatus.textContent = text;
  ui.loginStatus.style.color = color;
}

function isAuthenticated() {
  return document.body.classList.contains("authenticated");
}

function isAccountRestricted() {
  return !!state.accountRestriction?.active;
}

function isBannedRestrictionPayload(payload) {
  const code = String(payload?.code || "").trim().toUpperCase();
  const accountState = String(payload?.account?.state || "").trim().toLowerCase();
  return code === "ACCOUNT_TEMP_BAN"
    || code === "ACCOUNT_PERM_BAN"
    || accountState === "temp_ban"
    || accountState === "perm_ban";
}

function isBannedAccountRestriction() {
  if (!isAccountRestricted()) return false;
  return isBannedRestrictionPayload(state.accountRestriction);
}

function maybeCaptureAccountRestriction(err) {
  const payload = err?.payload;
  if (!payload || typeof payload !== "object") return false;
  const code = String(payload.code || "").trim();
  const hasAccount = payload.account && typeof payload.account === "object";
  if (!hasAccount && !code.startsWith("ACCOUNT_")) return false;
  setAccountRestriction({
    code: code || "ACCOUNT_RESTRICTED",
    message: String(payload.error || "Account access is currently restricted.").trim(),
    account: hasAccount ? payload.account : null,
  });
  return true;
}

function clearAccountRestriction() {
  state.accountRestriction = {
    active: false,
    code: "",
    message: "",
    account: null,
  };
  document.body.classList.remove("account-restricted");
  document.body.classList.remove("account-banned");
}

function setAccountRestriction(blocked) {
  const code = String(blocked?.code || "ACCOUNT_RESTRICTED").trim();
  const message = String(blocked?.message || "Account access is currently restricted.").trim();
  const account = blocked?.account && typeof blocked.account === "object" ? blocked.account : null;
  const active = !!code || !!message;
  state.accountRestriction = {
    active,
    code: code || "ACCOUNT_RESTRICTED",
    message: message || "Account access is currently restricted.",
    account,
  };
  const banned = isBannedRestrictionPayload({ code, account });
  document.body.classList.toggle("account-restricted", active);
  document.body.classList.toggle("account-banned", active && banned);
  if (active && state.gameMode === "real") {
    state.gameMode = "demo";
    state.balance = state.demoBalance;
  }
  refreshModeUi();
  updateRiskPauseBanner();
}

function requireAccountActive(actionLabel) {
  if (!isAccountRestricted()) return true;
  const msg = String(state.accountRestriction?.message || "").trim()
    || "Account is restricted. You can only report an issue for now.";
  const action = actionLabel ? `${actionLabel} is unavailable.` : "This action is unavailable.";
  ui.message.innerHTML = `<span class="bad">${action} ${msg}</span>`;
  if (ui.feedbackStatus) {
    ui.feedbackStatus.textContent = "Account restricted. Use this support form and our team will review your request.";
    ui.feedbackStatus.style.color = "#ffd38f";
  }
  if (ui.feedbackMessage) {
    ui.feedbackMessage.focus();
  }
  return false;
}

function syncActiveWallet() {
  if (state.gameMode === "real") {
    state.realBalance = Number(state.balance.toFixed(2));
  } else {
    state.demoBalance = Number(state.balance.toFixed(2));
  }
}

function refreshModeUi() {
  const isReal = state.gameMode === "real";
  const restricted = isAccountRestricted();
  document.body.classList.toggle("mode-real", isReal);
  if (ui.modeDemoBtn) ui.modeDemoBtn.classList.toggle("active", !isReal);
  if (ui.modeRealBtn) ui.modeRealBtn.classList.toggle("active", isReal);
  const canUseDeposit = !restricted && (!isReal || (isReal && isAuthenticated()));
  const canUseWithdraw = !restricted && isReal && isAuthenticated();
  if (ui.depositBtn) ui.depositBtn.disabled = !canUseDeposit || state.depositProcessing;
  if (ui.depositAmount) ui.depositAmount.disabled = !canUseDeposit || state.depositProcessing;
  if (ui.withdrawBtn) ui.withdrawBtn.disabled = !canUseWithdraw;
  if (ui.withdrawAmount) ui.withdrawAmount.disabled = !canUseWithdraw;
  if (ui.accountWithdrawBtn) ui.accountWithdrawBtn.disabled = !canUseWithdraw;
  if (ui.accountWithdrawAmount) ui.accountWithdrawAmount.disabled = !canUseWithdraw;
  if (ui.notificationsToggle) ui.notificationsToggle.disabled = restricted;
  if (ui.notificationsMarkAllBtn) ui.notificationsMarkAllBtn.disabled = restricted || state.notificationsUnread <= 0;
  if (ui.modeRealBtn) ui.modeRealBtn.disabled = restricted;
  if (ui.feedbackSendBtn) ui.feedbackSendBtn.disabled = false;
  if (ui.feedbackType) ui.feedbackType.disabled = false;
  if (ui.feedbackContact) ui.feedbackContact.disabled = false;
  if (ui.feedbackMessage) ui.feedbackMessage.disabled = false;
  if (ui.feedbackRefreshBtn) ui.feedbackRefreshBtn.disabled = !isAuthenticated();
  if (ui.feedbackClearBtn) ui.feedbackClearBtn.disabled = !isAuthenticated();

  if (restricted) {
    if (ui.growthClaimBtn) ui.growthClaimBtn.disabled = true;
    if (ui.growthRedeemBtn) ui.growthRedeemBtn.disabled = true;
    if (ui.growthRedeemPoints) ui.growthRedeemPoints.disabled = true;
    if (ui.growthBonusClaimBtn) ui.growthBonusClaimBtn.disabled = true;
    if (ui.growthCopyCodeBtn) ui.growthCopyCodeBtn.disabled = true;
    if (ui.growthCopyLinkBtn) ui.growthCopyLinkBtn.disabled = true;
    if (ui.growthShareBtn) ui.growthShareBtn.disabled = true;
    if (ui.growthShareWhatsappBtn) ui.growthShareWhatsappBtn.disabled = true;
    if (ui.growthShareTelegramBtn) ui.growthShareTelegramBtn.disabled = true;
    if (ui.growthShareXBtn) ui.growthShareXBtn.disabled = true;
    if (ui.growthApplyBtn) ui.growthApplyBtn.disabled = true;
    if (ui.growthApplyCode) ui.growthApplyCode.disabled = true;
    const note = String(state.accountRestriction?.message || "").trim()
      || "Account is under review. You can only report an issue for now.";
    setDepositStatus(note, "#ffd38f");
    setWithdrawStatus(note, "#ffd38f");
    setAccountWithdrawStatus(note, "#ffd38f");
    if (ui.notificationsRefreshLabel) {
      ui.notificationsRefreshLabel.textContent = "Locked";
    }
    return;
  }
  if (ui.notificationsRefreshLabel && ui.notificationsRefreshLabel.textContent === "Locked") {
    ui.notificationsRefreshLabel.textContent = "Refresh";
  }
  if (ui.growthClaimBtn) ui.growthClaimBtn.disabled = !isAuthenticated();
  if (ui.growthRedeemBtn) ui.growthRedeemBtn.disabled = !isAuthenticated();
  if (ui.growthRedeemPoints) ui.growthRedeemPoints.disabled = !isAuthenticated();
  if (ui.growthCopyCodeBtn) ui.growthCopyCodeBtn.disabled = !isAuthenticated();
  if (ui.growthCopyLinkBtn) ui.growthCopyLinkBtn.disabled = !isAuthenticated();
  if (ui.growthShareBtn) ui.growthShareBtn.disabled = !isAuthenticated();
  if (ui.growthShareWhatsappBtn) ui.growthShareWhatsappBtn.disabled = !isAuthenticated();
  if (ui.growthShareTelegramBtn) ui.growthShareTelegramBtn.disabled = !isAuthenticated();
  if (ui.growthShareXBtn) ui.growthShareXBtn.disabled = !isAuthenticated();
  if (ui.growthApplyBtn) ui.growthApplyBtn.disabled = !isAuthenticated();
  if (ui.growthApplyCode) ui.growthApplyCode.disabled = !isAuthenticated();
  if (!canUseWithdraw) {
    if (isReal) setDepositStatus(`Minimum deposit is KES ${MIN_DEPOSIT_KES}.`);
    else setDepositStatus("Demo wallet top-up (virtual funds).");
    setWithdrawStatus("Switch to Real mode and login to withdraw.");
    setAccountWithdrawStatus("Switch to Real mode and login to withdraw.");
  } else {
    setDepositStatus(`Minimum deposit is KES ${MIN_DEPOSIT_KES}.`);
    setWithdrawStatus(`Minimum withdrawal is KES ${MIN_WITHDRAW_KES}. Sent to your registered number.`);
    setAccountWithdrawStatus(`Minimum withdrawal is KES ${MIN_WITHDRAW_KES}. Sent to your registered number.`);
  }
}

function setGameMode(mode, opts = {}) {
  const nextMode = mode === "real" ? "real" : "demo";
  if (state.depositProcessing) {
    if (!opts.silent) setDepositStatus("Wait for the current deposit request to finish.", "#ffb3b3");
    return false;
  }
  if (nextMode === "real" && isAccountRestricted()) {
    state.gameMode = "demo";
    state.balance = state.demoBalance;
    refreshModeUi();
    if (!opts.silent) {
      setLoginStatus(
        String(state.accountRestriction?.message || "Account is restricted. Use support to request review."),
        "#ffd38f"
      );
    }
    updateUi();
    return false;
  }
  if (nextMode === "real" && !isAuthenticated()) {
    state.gameMode = "demo";
    state.balance = state.demoBalance;
    refreshModeUi();
    if (!opts.silent) {
      setLoginStatus("Login is required to use Real wallet.", "#ffb3b3");
      document.body.classList.add("login-open");
    }
    updateUi();
    return false;
  }

  syncActiveWallet();
  state.gameMode = nextMode;
  state.balance = nextMode === "real" ? state.realBalance : state.demoBalance;
  refreshModeUi();
  saveState();
  updateUi();
  return true;
}

function updateInstallCta(message = "", tone = "#93a7c5") {
  if (!ui.installAppStatus) return;
  if (message) ui.installAppStatus.textContent = message;
  ui.installAppStatus.style.color = tone;
}

function refreshInstallButtonState() {
  if (isNativeAppRuntime) {
    if (ui.installAppCta) ui.installAppCta.hidden = true;
    return;
  }
  if (!ui.installAppStatus) return;
  const standalone = window.matchMedia?.("(display-mode: standalone)")?.matches || window.navigator.standalone === true;
  if (standalone) {
    updateInstallCta("You are using the app mode.", "#8df4ba");
    return;
  }
  if (!ui.installAppStatus?.textContent?.trim()) {
    updateInstallCta("Download APK for smoother performance and faster repeat visits.");
  }
}

async function refreshApkDownloadLink() {
  if (isNativeAppRuntime) {
    if (ui.downloadApkLink) ui.downloadApkLink.hidden = true;
    return;
  }
  if (!ui.downloadApkLink) return;
  try {
    const res = await fetch("/downloads/crashlift-latest.apk", { method: "HEAD", cache: "no-store" });
    const available = res.ok;
    ui.downloadApkLink.hidden = !available;
  } catch {
    ui.downloadApkLink.hidden = true;
  }
}

async function fetchGlobalCrashHistory(limit = CRASH_HISTORY_PREVIEW_COUNT) {
  try {
    const data = await apiJson(`/api/round/history?limit=${Math.max(1, Math.min(60, Number(limit) || 30))}`, {
      retries: 1,
      retryDelayMs: 150,
    });
    const rows = Array.isArray(data?.history) ? data.history : [];
    const values = rows
      .map((v) => Number(v))
      .filter((v) => Number.isFinite(v) && v >= 1 && v <= 250)
      .map((v) => Number(v.toFixed(2)))
      .slice(0, MAX_CRASH_HISTORY_ITEMS);
    if (!values.length) return false;
    state.history = values;
    renderCrashHistory();
    renderTicker();
    return true;
  } catch {
    return false;
  }
}

async function registerPwaServiceWorker() {
  if (isNativeAppRuntime) {
    await unregisterPwaServiceWorkers();
    serviceWorkerReady = false;
    return false;
  }
  if (!("serviceWorker" in navigator)) return false;
  try {
    await navigator.serviceWorker.register("/service-worker.js", { scope: "/" });
    serviceWorkerReady = true;
    return true;
  } catch {
    serviceWorkerReady = false;
    return false;
  }
}

async function handleInstallAppClick() {
  if (isNativeAppRuntime) return;
  if (deferredInstallPrompt) {
    try {
      deferredInstallPrompt.prompt();
      const outcome = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      refreshInstallButtonState();
      if (outcome?.outcome === "accepted") {
        updateInstallCta("Install accepted. Opening app experience shortly.", "#8df4ba");
      } else {
        updateInstallCta("Install dismissed. You can try again anytime.", "#ffd6a3");
      }
      return;
    } catch {
      deferredInstallPrompt = null;
      refreshInstallButtonState();
    }
  }

  const ua = String(navigator.userAgent || "").toLowerCase();
  const android = ua.includes("android");
  if (android) {
    updateInstallCta("Open browser menu and tap 'Install app' / 'Add to Home screen'.", "#9ad9ff");
  } else {
    updateInstallCta("Android app install is available on Android Chrome/Edge.", "#ffd6a3");
  }
}

function setAppUpdateModalOpen(open) {
  const next = !!open;
  document.body.classList.toggle("app-update-open", next);
  document.body.classList.toggle("force-update-required", next && !!appUpdateInfo?.forceUpdate);
  if (ui.appUpdateModal) {
    ui.appUpdateModal.setAttribute("aria-hidden", next ? "false" : "true");
  }
}

function setBootStatus(text) {
  if (!ui.appBootStatus) return;
  ui.appBootStatus.textContent = String(text || "Loading...");
}

function setBootSplashVisible(show) {
  const open = !!show;
  document.body.classList.toggle("boot-open", open);
  if (ui.appBootSplash) {
    ui.appBootSplash.hidden = !open;
  }
}

function updateConnectivityState() {
  const offline = navigator.onLine === false;
  document.body.classList.toggle("is-offline", offline);
  if (ui.offlineBanner) {
    ui.offlineBanner.hidden = !offline;
  }
  if (isNativeAppRuntime && ui.appBootStatus && ui.appBootSplash && !ui.appBootSplash.hidden && offline) {
    setBootStatus("You are offline. Connect to the internet...");
  }
}

function compareVersionName(current, next) {
  const a = String(current || "").split(".").map((v) => Number(v) || 0);
  const b = String(next || "").split(".").map((v) => Number(v) || 0);
  const size = Math.max(a.length, b.length);
  for (let i = 0; i < size; i += 1) {
    const av = a[i] || 0;
    const bv = b[i] || 0;
    if (bv > av) return 1;
    if (bv < av) return -1;
  }
  return 0;
}

async function getNativeAppBuildInfo() {
  if (!isNativeAppRuntime || !window.Capacitor?.Plugins?.App) return null;
  try {
    const info = await window.Capacitor.Plugins.App.getInfo();
    return {
      versionName: String(info?.version || "").trim(),
      versionCode: Number(info?.build || 0),
    };
  } catch {
    return null;
  }
}

function renderAppUpdateModal(updateMeta, currentBuild) {
  if (!ui.appUpdateModal || !updateMeta) return;
  const forced = !!updateMeta.forceUpdate;
  if (ui.appUpdateTitle) {
    ui.appUpdateTitle.textContent = forced
      ? `CrashLift ${updateMeta.versionName || "update"} is required`
      : `CrashLift ${updateMeta.versionName || "update"} is ready`;
  }
  if (ui.appUpdateVersion) {
    const currentName = String(currentBuild?.versionName || "--");
    const currentCode = Number(currentBuild?.versionCode || 0);
    const latestCode = Number(updateMeta.versionCode || 0);
    ui.appUpdateVersion.textContent = `Current ${currentName} (${currentCode || "-"}) -> New ${updateMeta.versionName || "-"} (${latestCode || "-"})`;
  }
  if (ui.appUpdateSize) {
    ui.appUpdateSize.textContent = `Download size: ${fmtBytes(updateMeta.apkSizeBytes)}`;
  }
  if (ui.appUpdateNotes) {
    ui.appUpdateNotes.textContent = String(updateMeta.notes || "Bug fixes, stability upgrades, and UI polish.");
  }
  if (ui.appUpdateStatus) {
    ui.appUpdateStatus.textContent = forced
      ? "This update is required to continue. Install now."
      : "Install now for the latest fixes and smoother real-time sync.";
    ui.appUpdateStatus.style.color = forced ? "#ffd6a3" : "#9ad9ff";
  }
  if (ui.appUpdateLater) {
    ui.appUpdateLater.hidden = forced;
    ui.appUpdateLater.disabled = forced;
  }
  setAppUpdateModalOpen(true);
}

async function checkForNativeAppUpdate(opts = {}) {
  if (!isNativeAppRuntime) return false;
  const silent = opts.silent !== false;
  try {
    const currentBuild = await getNativeAppBuildInfo();
    const meta = await apiJson("/downloads/app-update.json", {
      retries: 1,
      retryDelayMs: 250,
      timeoutMs: 9000,
    });
    if (!meta || typeof meta !== "object") return false;
    const latestCode = Number(meta.versionCode || 0);
    const currentCode = Number(currentBuild?.versionCode || 0);
    const latestName = String(meta.versionName || "").trim();
    const currentName = String(currentBuild?.versionName || "").trim();
    const minRequiredCode = Number(meta.minRequiredVersionCode || 0);
    const newerByCode = Number.isFinite(latestCode) && latestCode > currentCode;
    const newerByName = compareVersionName(currentName, latestName) > 0;
    const blockedByMinRequired = Number.isFinite(minRequiredCode) && minRequiredCode > currentCode;
    if (!newerByCode && !newerByName && !blockedByMinRequired) return false;

    appUpdateInfo = {
      versionCode: latestCode,
      versionName: latestName,
      apkUrl: String(meta.apkUrl || "/downloads/crashlift-latest.apk"),
      apkSizeBytes: Number(meta.apkSizeBytes || 0),
      notes: String(meta.notes || ""),
      releasedAt: Number(meta.releasedAt || 0),
      forceUpdate: !!meta.forceUpdate,
      minRequiredVersionCode: minRequiredCode,
    };
    renderAppUpdateModal(appUpdateInfo, currentBuild);
    return true;
  } catch (err) {
    if (!silent && ui.appUpdateStatus) {
      ui.appUpdateStatus.textContent = `Update check failed: ${err.message || "network error"}`;
      ui.appUpdateStatus.style.color = "#ffb3b3";
    }
    return false;
  }
}

function scheduleNativeAppUpdateChecks() {
  if (!isNativeAppRuntime) return;
  if (appUpdateCheckTimer) clearInterval(appUpdateCheckTimer);
  appUpdateCheckTimer = setInterval(() => {
    checkForNativeAppUpdate({ silent: true }).catch(() => {});
  }, APP_UPDATE_CHECK_MS);
}

async function installNativeAppUpdateNow() {
  if (!appUpdateInfo?.apkUrl || appUpdateDownloading) return;
  appUpdateDownloading = true;
  const href = new URL(appUpdateInfo.apkUrl, window.location.origin).toString();
  if (ui.appUpdateNow) ui.appUpdateNow.disabled = true;
  if (ui.appUpdateStatus) {
    ui.appUpdateStatus.textContent = "Starting update download...";
    ui.appUpdateStatus.style.color = "#8df4ba";
  }
  try {
    const res = await fetch(href, { cache: "no-store" });
    if (!res.ok) throw new Error(`Download failed (${res.status})`);
    const total = Math.max(0, Number(res.headers.get("content-length")) || Number(appUpdateInfo.apkSizeBytes) || 0);
    if (!res.body || typeof res.body.getReader !== "function") {
      const blob = await res.blob();
      if (appUpdateDownloadedBlobUrl) URL.revokeObjectURL(appUpdateDownloadedBlobUrl);
      appUpdateDownloadedBlobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = appUpdateDownloadedBlobUrl;
      a.download = "crashlift-update.apk";
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (ui.appUpdateStatus) {
        ui.appUpdateStatus.textContent = "Download complete. Open the APK from your Downloads folder to install.";
      }
      return;
    }
    const reader = res.body.getReader();
    const chunks = [];
    let received = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        received += value.length;
        if (ui.appUpdateStatus) {
          const percent = total > 0 ? Math.min(100, Math.round((received / total) * 100)) : null;
          ui.appUpdateStatus.textContent = percent === null
            ? `Downloading update... ${fmtBytes(received)}`
            : `Downloading update... ${percent}% (${fmtBytes(received)} / ${fmtBytes(total)})`;
        }
      }
    }
    const blob = new Blob(chunks, { type: "application/vnd.android.package-archive" });
    if (appUpdateDownloadedBlobUrl) URL.revokeObjectURL(appUpdateDownloadedBlobUrl);
    appUpdateDownloadedBlobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = appUpdateDownloadedBlobUrl;
    a.download = "crashlift-update.apk";
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (ui.appUpdateStatus) {
      ui.appUpdateStatus.textContent = "Download complete. Open the APK from your Downloads folder to install.";
      ui.appUpdateStatus.style.color = "#8df4ba";
    }
  } catch (err) {
    if (ui.appUpdateStatus) {
      ui.appUpdateStatus.textContent = `${err?.message || "Download failed"}. Opening direct download link...`;
      ui.appUpdateStatus.style.color = "#ffcc8a";
    }
    window.location.assign(href);
  } finally {
    appUpdateDownloading = false;
    if (ui.appUpdateNow) ui.appUpdateNow.disabled = false;
  }
}

function getSavedLogin() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const phone = typeof parsed.phone === "string"
      ? parsed.phone.trim()
      : typeof parsed.username === "string"
        ? parsed.username.trim()
        : "";
    return normalizeMpesaPhone(phone);
  } catch {
    return null;
  }
}

function saveLogin(phone) {
  const payload = { phone, at: Date.now() };
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(payload));
  state.currentUser = phone;
}

function clearSavedLogin() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  state.currentUser = "Guest";
}

function normalizePhoneKey(phone) {
  const normalized = normalizeMpesaPhone(phone);
  return normalized ? normalized.toLowerCase() : "";
}

function loadAccounts() {
  try {
    const raw = localStorage.getItem(AUTH_USERS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed;
  } catch {
    return {};
  }
}

function saveAccounts(accounts) {
  localStorage.setItem(AUTH_USERS_STORAGE_KEY, JSON.stringify(accounts));
}

function hydrateAccountStateForUser(phone) {
  const key = normalizePhoneKey(phone);
  if (!key) return false;
  const accounts = loadAccounts();
  const account = accounts[key];
  if (!account || typeof account !== "object") return false;

  if (Array.isArray(account.accountActivity)) {
    state.accountActivity = account.accountActivity
      .filter((x) => x && (x.type === "deposit" || x.type === "withdraw") && typeof x.amount === "number" && typeof x.at === "number")
      .slice(0, 60);
  } else {
    state.accountActivity = [];
  }

  return true;
}

function persistCurrentUserAccount() {
  if (!isAuthenticated()) return;
  const key = normalizePhoneKey(state.currentUser);
  if (!key) return;
  const accounts = loadAccounts();
  const account = accounts[key];
  if (!account || typeof account !== "object") return;

  account.accountActivity = Array.isArray(state.accountActivity) ? state.accountActivity.slice(0, 60) : [];
  accounts[key] = account;
  saveAccounts(accounts);
}

function setPasswordVisibility(inputEl, toggleEl, visible, labelText = "password") {
  if (!inputEl) return;
  const show = !!visible;
  inputEl.type = show ? "text" : "password";
  if (toggleEl) {
    toggleEl.textContent = show ? "Hide" : "Show";
    toggleEl.setAttribute("aria-pressed", show ? "true" : "false");
    toggleEl.setAttribute("aria-label", `${show ? "Hide" : "Show"} ${labelText}`);
  }
}

function resetAuthPasswordVisibility() {
  setPasswordVisibility(ui.loginPassword, ui.loginPasswordToggle, false, "password");
  setPasswordVisibility(ui.loginConfirmPassword, ui.loginConfirmPasswordToggle, false, "confirm password");
}

function togglePasswordVisibility(inputEl, toggleEl, labelText = "password") {
  if (!inputEl) return;
  const nextVisible = inputEl.type !== "text";
  setPasswordVisibility(inputEl, toggleEl, nextVisible, labelText);
}

function setAuthMode(mode) {
  authMode = mode === "create" ? "create" : "login";
  const creating = authMode === "create";
  document.body.classList.toggle("auth-create-mode", creating);
  if (ui.loginModeTitle) ui.loginModeTitle.textContent = creating ? "Create Account" : "Welcome Back";
  if (ui.loginCopy) ui.loginCopy.textContent = creating
    ? "Create an account using your valid phone number."
    : "Sign in with your phone number and password.";
  if (ui.loginBtn) ui.loginBtn.textContent = creating ? "Create Account" : "Login";
  if (ui.authModeToggle) ui.authModeToggle.textContent = creating ? "Back to login" : "Create account";
  if (ui.loginConfirmPassword) ui.loginConfirmPassword.value = "";
  if (ui.loginReferralCode && !creating) ui.loginReferralCode.value = "";
  if (ui.loginReferralCode && creating && !ui.loginReferralCode.value) {
    const inviteCode = getReferralCodeFromUrl();
    if (inviteCode) ui.loginReferralCode.value = inviteCode;
  }
  resetAuthPasswordVisibility();
}

async function applyAuthMeSession(me, opts = {}) {
  if (!me || !me.authenticated || !me.user) return false;
  state.currentUser = me.user.phone;
  if (Number.isFinite(Number(me.wallet?.balance))) {
    state.realBalance = Number(me.wallet.balance);
  }
  if (Number.isFinite(Number(me.wallet?.bonusBalance))) {
    state.bonusBalance = Number(me.wallet.bonusBalance);
  }
  if (Number.isFinite(Number(me.wallet?.bonusRolloverRemaining))) {
    state.bonusRolloverRemaining = Number(me.wallet.bonusRolloverRemaining);
  }
  if (me.growth && typeof me.growth === "object") {
    state.growth = {
      ...state.growth,
      ...me.growth,
    };
  }

  setAuthState(true);
  const blockedMessage = String(me?.blocked?.message || "").trim();
  if (blockedMessage) {
    setAccountRestriction(me.blocked);
    setLoginStatus(blockedMessage, "#ffd38f");
    setGameMode("demo", { silent: true });
  } else {
    clearAccountRestriction();
    const greeting = String(opts.greeting || "").trim();
    setLoginStatus(greeting || `Welcome, ${state.currentUser}.`, "#8df4ba");
    if (state.gameMode !== "real") setGameMode("real", { silent: true });
  }

  startGameIfNeeded();
  await fetchMySupportRequests({ silent: true });
  if (!isAccountRestricted()) {
    await loadWalletActivity();
    await fetchGrowthProfile();
    await fetchNotifications({ silent: true });
    const streakReminder = buildStreakReminder(state.growth);
    setLoginStatus(`${String(opts.greeting || `Welcome, ${state.currentUser}.`).trim()} ${streakReminder}`, "#8df4ba");
    setGrowthStatus(streakReminder, "#9ad9ff");
  }
  updateUi();
  saveState();
  return true;
}

function logoutUser() {
  apiJson("/api/auth/logout", { method: "POST" }).catch(() => {});
  setReferralClaimModalOpen(false);
  syncActiveWallet();
  persistCurrentUserAccount();
  clearSavedLogin();
  clearAccountRestriction();
  setAuthState(false);
  setAuthMode("login");
  state.accountActivity = [];
  state.growth = null;
  state.bonusBalance = 0;
  state.bonusRolloverRemaining = 0;
  setAccountActivityFilter("all");
  renderGrowthProfile();
  setMobileBalanceOpen(false);
  if (ui.loginPassword) ui.loginPassword.value = "";
  if (ui.loginConfirmPassword) ui.loginConfirmPassword.value = "";
  resetAuthPasswordVisibility();
  setGameMode("demo", { silent: true });
  setLoginStatus("Logged out. You can continue in Demo or login again.", "#9ad9ff");
}

function setAuthState(isAuthed) {
  document.body.classList.toggle("authenticated", isAuthed);
  if (isAuthed) document.body.classList.remove("login-open");
  if (!isAuthed) {
    clearAccountRestriction();
    setReferralClaimModalOpen(false);
    document.body.classList.remove("accounts-open");
    document.body.classList.remove("notifications-open");
    if (state.gameMode === "real") {
      state.gameMode = "demo";
      state.balance = state.demoBalance;
    }
    state.growth = null;
    state.bonusBalance = 0;
    state.bonusRolloverRemaining = 0;
    state.notifications = [];
    state.notificationsUnread = 0;
    state.supportRequests = [];
  }
  if (ui.accountsToggle) ui.accountsToggle.setAttribute("aria-expanded", "false");
  if (ui.notificationsToggle) ui.notificationsToggle.setAttribute("aria-expanded", "false");
  refreshModeUi();
  renderGrowthProfile();
  renderNotificationsMenu();
  renderMySupportRequests();
}

function setAccountsOpen(open) {
  const nextOpen = !!open;
  if (nextOpen) {
    document.body.classList.remove("mobile-balance-open");
    document.body.classList.remove("notifications-open");
  }
  document.body.classList.toggle("accounts-open", nextOpen);
  if (ui.accountsToggle) {
    ui.accountsToggle.setAttribute("aria-expanded", String(nextOpen));
    ui.accountsToggle.setAttribute("aria-label", nextOpen ? "Close account panel" : "Open account panel");
  }
}

function setNotificationsOpen(open) {
  const nextOpen = !!open;
  if (nextOpen) {
    document.body.classList.remove("accounts-open", "mobile-balance-open");
  }
  document.body.classList.toggle("notifications-open", nextOpen);
  if (ui.notificationsToggle) {
    ui.notificationsToggle.setAttribute("aria-expanded", String(nextOpen));
  }
}

function renderNotificationsMenu() {
  const unread = Math.max(0, Number(state.notificationsUnread) || 0);
  if (ui.notificationsUnread) {
    ui.notificationsUnread.hidden = unread <= 0;
    ui.notificationsUnread.textContent = unread > 99 ? "99+" : String(unread);
  }
  if (ui.notificationsMarkAllBtn) {
    ui.notificationsMarkAllBtn.disabled = unread <= 0;
  }
  if (ui.notificationsStatus) {
    ui.notificationsStatus.textContent = unread > 0
      ? `${fmtWhole(unread)} unread notification${unread === 1 ? "" : "s"}.`
      : "All notifications are read.";
    ui.notificationsStatus.style.color = "";
  }
  if (!ui.notificationsList) return;
  ui.notificationsList.innerHTML = "";
  const rows = Array.isArray(state.notifications) ? state.notifications : [];
  if (!rows.length) {
    const empty = document.createElement("p");
    empty.className = "activity-item";
    empty.textContent = "No notifications yet.";
    ui.notificationsList.appendChild(empty);
  } else {
    rows.slice(0, 50).forEach((row) => {
      const wrap = document.createElement("div");
      wrap.className = `activity-item ${row.read ? "activity-deposit" : "activity-withdraw"}`;
      wrap.dataset.notificationId = String(row.id);

      const text = document.createElement("p");
      text.className = "notification-item-text";
      text.textContent = `${formatActivityTime(row.createdAt)} · ${row.title}: ${row.message}${row.read ? "" : " (new)"}`;

      const action = document.createElement("button");
      action.type = "button";
      action.className = "btn ghost notification-item-action";
      action.dataset.notificationAction = "mark-read";
      action.dataset.notificationId = String(row.id);
      action.textContent = row.read ? "Read" : "Mark Read";
      action.disabled = !!row.read;

      wrap.append(text, action);
      ui.notificationsList.appendChild(wrap);
    });
  }
  const hasBonusClaim = Math.max(0, Number(state.bonusBalance || 0)) > 0
    || Math.max(0, Number(state?.growth?.referralDepositBonus?.activeCount || 0)) > 0;
  if (ui.accountsBonusDot) ui.accountsBonusDot.hidden = !hasBonusClaim;
}

function getClaimableReferralBonusSnapshot() {
  const activeCount = Math.max(0, Number(state?.growth?.referralDepositBonus?.activeCount || 0));
  const activeAmount = Math.max(0, Number(state?.growth?.referralDepositBonus?.activeAmount || 0));
  const wagerMultiplier = Math.max(1, Number(state?.growth?.policy?.bonusWallet?.wagerMultiplier || 1));
  const rolloverAdd = round2(activeAmount * wagerMultiplier);
  return {
    activeCount,
    activeAmount,
    wagerMultiplier,
    rolloverAdd,
  };
}

function setReferralClaimModalOpen(open) {
  const nextOpen = !!open;
  document.body.classList.toggle("referral-claim-open", nextOpen);
  if (ui.referralClaimModal) ui.referralClaimModal.setAttribute("aria-hidden", nextOpen ? "false" : "true");
}

function renderReferralClaimModal(mode = "confirm", detail = null) {
  if (!ui.referralClaimModal) return;
  const snapshot = getClaimableReferralBonusSnapshot();
  const count = Math.max(0, Number(detail?.count ?? snapshot.activeCount));
  const amount = Math.max(0, Number(detail?.amount ?? snapshot.activeAmount));
  const rollover = Math.max(0, Number(detail?.rollover ?? round2(amount * snapshot.wagerMultiplier)));
  if (ui.referralClaimCount) ui.referralClaimCount.textContent = fmtWhole(count);
  if (ui.referralClaimAmount) ui.referralClaimAmount.textContent = fmtMoney(amount);
  if (ui.referralClaimRollover) ui.referralClaimRollover.textContent = fmtMoney(rollover);

  if (mode === "success") {
    if (ui.referralClaimKicker) ui.referralClaimKicker.textContent = "Claim Complete";
    if (ui.referralClaimTitle) ui.referralClaimTitle.textContent = "Bonus moved to Bonus Wallet";
    if (ui.referralClaimMessage) {
      ui.referralClaimMessage.textContent = "Use Bonus Wallet for bets. Profit unlocks after rollover completion.";
      ui.referralClaimMessage.style.color = "#8df4ba";
    }
    if (ui.referralClaimCancel) {
      ui.referralClaimCancel.disabled = false;
      ui.referralClaimCancel.textContent = "Close";
    }
    if (ui.referralClaimConfirm) {
      ui.referralClaimConfirm.hidden = true;
      ui.referralClaimConfirm.disabled = false;
    }
    return;
  }

  if (mode === "processing") {
    if (ui.referralClaimKicker) ui.referralClaimKicker.textContent = "Referral Bonus Claim";
    if (ui.referralClaimTitle) ui.referralClaimTitle.textContent = "Processing claim...";
    if (ui.referralClaimMessage) {
      ui.referralClaimMessage.textContent = "Please wait while we credit your Bonus Wallet.";
      ui.referralClaimMessage.style.color = "#9ad9ff";
    }
    if (ui.referralClaimCancel) ui.referralClaimCancel.disabled = true;
    if (ui.referralClaimConfirm) {
      ui.referralClaimConfirm.hidden = false;
      ui.referralClaimConfirm.disabled = true;
      ui.referralClaimConfirm.textContent = "Processing...";
    }
    return;
  }

  if (ui.referralClaimKicker) ui.referralClaimKicker.textContent = "Referral Bonus Claim";
  if (ui.referralClaimTitle) ui.referralClaimTitle.textContent = "Claim bonus to Bonus Wallet";
  if (ui.referralClaimMessage) {
    ui.referralClaimMessage.textContent = `You are claiming ${fmtMoney(amount)} from ${fmtWhole(count)} referral entr${count === 1 ? "y" : "ies"}.`;
    ui.referralClaimMessage.style.color = "#c5d8f3";
  }
  if (ui.referralClaimCancel) {
    ui.referralClaimCancel.disabled = false;
    ui.referralClaimCancel.textContent = "Cancel";
  }
  if (ui.referralClaimConfirm) {
    ui.referralClaimConfirm.hidden = false;
    ui.referralClaimConfirm.disabled = count <= 0 || amount <= 0;
    ui.referralClaimConfirm.textContent = "Confirm Claim";
  }
}

async function fetchNotifications(opts = {}) {
  if (!isAuthenticated()) return;
  const silent = opts.silent !== false;
  if (isAccountRestricted()) {
    state.notifications = [];
    state.notificationsUnread = 0;
    renderNotificationsMenu();
    if (!silent && ui.notificationsList) {
      ui.notificationsList.innerHTML = "<p class=\"activity-item\">Notifications are unavailable while your account is under review.</p>";
    }
    return false;
  }
  let ok = true;
  try {
    const data = await apiJson("/api/notifications?limit=60", { retries: 2, retryDelayMs: 180 });
    state.notifications = Array.isArray(data?.notifications) ? data.notifications : [];
    state.notificationsUnread = Math.max(0, Number(data?.unreadCount || 0));
    renderNotificationsMenu();
  } catch (err) {
    ok = false;
    if (!silent && ui.notificationsList) {
      ui.notificationsList.innerHTML = `<p class=\"activity-item\">Notifications sync failed: ${err.message || "error"}</p>`;
    }
  }
  return ok;
}

async function markNotificationRead(id) {
  if (isAccountRestricted()) return;
  const notificationId = Number(id);
  if (!Number.isInteger(notificationId) || notificationId <= 0) return;
  const hit = state.notifications.find((n) => Number(n.id) === notificationId);
  if (hit && hit.read) return;
  try {
    await apiJson("/api/notifications/read", {
      method: "POST",
      body: { id: notificationId },
    });
    state.notifications = state.notifications.map((n) => (Number(n.id) === notificationId ? { ...n, read: true } : n));
    state.notificationsUnread = Math.max(0, state.notifications.filter((n) => !n.read).length);
    renderNotificationsMenu();
  } catch {
    // Keep local state untouched on transient failure.
  }
}

async function markAllNotificationsRead() {
  if (isAccountRestricted()) return;
  if (!isAuthenticated()) return;
  const unread = state.notifications.filter((n) => !n.read);
  if (!unread.length) {
    renderNotificationsMenu();
    return;
  }
  if (ui.notificationsMarkAllBtn) ui.notificationsMarkAllBtn.disabled = true;
  if (ui.notificationsStatus) {
    ui.notificationsStatus.textContent = "Marking all as read...";
    ui.notificationsStatus.style.color = "#9ad9ff";
  }
  try {
    await apiJson("/api/notifications/read-all", {
      method: "POST",
      body: {},
    });
    state.notifications = state.notifications.map((n) => ({ ...n, read: true }));
    state.notificationsUnread = 0;
    renderNotificationsMenu();
  } catch (err) {
    if (ui.notificationsStatus) {
      ui.notificationsStatus.textContent = `Could not mark all read: ${err.message || "error"}`;
      ui.notificationsStatus.style.color = "#ffb3b3";
    }
  } finally {
    if (ui.notificationsMarkAllBtn) {
      ui.notificationsMarkAllBtn.disabled = state.notificationsUnread <= 0;
    }
  }
}

function closeWithdrawModal(opts = {}) {
  document.body.classList.remove("withdraw-modal-open", "withdraw-modal-loading", "withdraw-modal-result", "withdraw-modal-confirm");
  if (ui.withdrawModal) ui.withdrawModal.setAttribute("aria-hidden", "true");
  if (withdrawModalTimer) {
    clearTimeout(withdrawModalTimer);
    withdrawModalTimer = null;
  }
  if (typeof withdrawConfirmResolver === "function") {
    const resolve = withdrawConfirmResolver;
    withdrawConfirmResolver = null;
    resolve(opts.confirmed === true);
  }
}

function setWithdrawModalView(mode, opts = {}) {
  if (!ui.withdrawModal || !ui.withdrawModalTitle || !ui.withdrawModalMessage) return;
  const { title, message, closeLabel, confirmLabel } = opts;
  document.body.classList.add("withdraw-modal-open");
  document.body.classList.toggle("withdraw-modal-loading", mode === "loading");
  document.body.classList.toggle("withdraw-modal-result", mode === "result");
  document.body.classList.toggle("withdraw-modal-confirm", mode === "confirm");
  ui.withdrawModal.setAttribute("aria-hidden", "false");
  ui.withdrawModalTitle.textContent = title || "Withdrawal";
  ui.withdrawModalMessage.textContent = message || "";
  if (ui.withdrawModalClose) {
    ui.withdrawModalClose.hidden = mode !== "result";
    ui.withdrawModalClose.textContent = closeLabel || "OK";
  }
  if (ui.withdrawModalActions) {
    ui.withdrawModalActions.hidden = mode !== "confirm";
  }
  if (ui.withdrawModalConfirm) {
    ui.withdrawModalConfirm.textContent = confirmLabel || "Confirm Withdrawal";
    ui.withdrawModalConfirm.disabled = false;
  }
  if (ui.withdrawModalCancel) {
    ui.withdrawModalCancel.disabled = false;
  }
}

function showWithdrawModalLoading() {
  setWithdrawModalView("loading", {
    title: "Processing Withdrawal",
    message: "Please wait as we process your request...",
  });
}

function showWithdrawModalResult(message) {
  setWithdrawModalView("result", {
    title: "Withdrawal Submitted",
    message,
    closeLabel: "OK",
  });
}

function promptWithdrawConfirmation(details) {
  const payout = Number(details?.payout || 0);
  const tax = Number(details?.tax || 0);
  const netPayout = Number(details?.netPayout || 0);
  const phone = String(details?.phone || "");
  return new Promise((resolve) => {
    if (!ui.withdrawModal || !ui.withdrawModalTitle || !ui.withdrawModalMessage) {
      resolve(true);
      return;
    }
    closeWithdrawModal({ confirmed: false });
    withdrawConfirmResolver = resolve;
    setWithdrawModalView("confirm", {
      title: "Confirm Withdrawal",
      message:
        `Withdraw ${fmtMoney(payout)}?\n` +
        `Service fee (7%): ${fmtMoney(tax)}\n` +
        `You will receive: ${fmtMoney(netPayout)}\n` +
        `Destination: ${phone}`,
      confirmLabel: "Confirm Withdrawal",
    });
  });
}

function startGameIfNeeded() {
  if (gameStarted) return;
  gameStarted = true;
  loadState();
  if (isAuthenticated() && state.currentUser && state.currentUser !== "Guest") {
    hydrateAccountStateForUser(state.currentUser);
  } else {
    state.accountActivity = [];
  }
  initAudio();
  bindNativeAppLifecycle().catch(() => {});
  bindBrowserVisibilityAudioLifecycle();
  state.balance = state.gameMode === "real" ? state.realBalance : state.demoBalance;
  syncBetControlsFromState();
  setMobileBalanceOpen(false);
  refreshMobileControls();
  setDepositProcessing(false);
  refreshModeUi();
  setAccountActivityFilter(state.accountActivityFilter || "all");
  renderGrowthProfile();
  seedTickerValues();
  renderTicker();
  renderCrashHistory();
  fetchGlobalCrashHistory(CRASH_HISTORY_PREVIEW_COUNT).catch(() => {});
  resizeCanvas();
  updateUi();
  preloadGraphics();
  preloadRichVisualLibraries()
    .then(() => {
      initVantaBackground();
      initParticlesBackground();
      playIntroMotion();
    })
    .catch(() => {});
  startWaiting();
  if (riskSyncTimer) clearTimeout(riskSyncTimer);
  scheduleRoundSync(120);
  if (isAuthenticated()) {
    fetchGrowthProfile().catch(() => {});
    fetchNotifications({ silent: true }).catch(() => {});
  }
  if (isNativeAppRuntime) {
    checkForNativeAppUpdate({ silent: true }).catch(() => {});
    scheduleNativeAppUpdateChecks();
  }
  rafId = requestAnimationFrame(tick);
}

function scheduleRoundSync(delayMs = 300) {
  const delay = Math.max(150, Number(delayMs) || ROUND_SYNC_WAITING_MS);
  if (riskSyncTimer) clearTimeout(riskSyncTimer);
  riskSyncTimer = setTimeout(async () => {
    await syncRiskPauseState();
    const nextDelay = state.serverRoundStatus === "running"
      ? (lowPowerProfile ? ROUND_SYNC_RUNNING_LOW_POWER_MS : ROUND_SYNC_RUNNING_MS)
      : (lowPowerProfile ? ROUND_SYNC_WAITING_LOW_POWER_MS : ROUND_SYNC_WAITING_MS);
    scheduleRoundSync(nextDelay);
  }, delay);
}

async function enterWaitingFromServer(waitDeltaMs) {
  setStatus("waiting", "Waiting");
  state.roundReady = true;
  state.multiplier = 1;
  state.elapsed = 0;
  state.points = [{ x: 0, y: 1 }];
  state.roundStartAt = performance.now() + Math.max(120, waitDeltaMs);
  state.finalizeUntilAt = 0;
  state.crashStartedAt = 0;
  state.planeAngle = -0.1;
  state.planeDrawX = NaN;
  state.planeDrawY = NaN;
  state.planeVelX = 0;
  state.planeVelY = 0;
  state.planeTrail = [];
  state.crashParticles = [];
  state.fake.roundPlayers = 0;
  state.fake.poolTotal = 0;
  state.fake.poolTotalStart = 0;
  state.fake.poolTotalTarget = 0;
  state.counterDisplay.inRound = 0;
  state.counterDisplay.pool = 0;
  state.counterDisplay.payout = 0;

  state.bets.forEach((bet, slot) => {
    bet.placed = false;
    bet.cashedOut = false;
    bet.remaining = 0;
    bet.payout = 0;
    bet.serverBetId = null;
    bet.autoBet = ui.slots[slot].autoBet.checked;
    bet.autoEnabled = CASHOUT_ENABLED && ui.slots[slot].autoEnabled.checked;
    bet.autoAt = Number(ui.slots[slot].autoAt.value) || bet.autoAt;
    updateBetStatus(slot, "Idle");
  });

  resetFakeRound();
  const pendingResult = await acceptPendingBetsForCurrentRound();
  tryAutoBetSlots();
  if (pendingResult.accepted > 0) {
    ui.message.innerHTML = `<span class="good">${pendingResult.accepted} pending bet(s) accepted for this round.</span>`;
  } else if (pendingResult.rejected > 0) {
    ui.message.innerHTML = '<span class="bad">Some pending bets were rejected due to low balance.</span>';
  } else {
    ui.message.textContent = "Place bets before round starts.";
  }
}

async function syncRiskPauseState() {
  if (roundSyncBusy) return;
  roundSyncBusy = true;
  try {
    const data = await apiJson("/api/game/state", { retries: 2, retryDelayMs: 160 });
    state.syncFailureCount = 0;
    if (ui.playersLiveText) {
      ui.playersLiveText.textContent = "Sync: active";
      ui.playersLiveText.style.color = "";
    }
    const paused = !!data?.risk?.bettingPaused;
    const reason = typeof data?.risk?.pauseReason === "string" ? data.risk.pauseReason : "";
    state.bettingPaused = paused;
    state.pauseReason = reason;
    if (Number.isFinite(Number(data?.betFinalizeMs)) && Number(data.betFinalizeMs) >= 0) {
      state.betFinalizeMs = Number(data.betFinalizeMs);
    }
    if (data?.wallet && typeof data.wallet === "object") {
      const walletBalance = Number(data.wallet.balance);
      if (Number.isFinite(walletBalance)) {
        state.realBalance = walletBalance;
        if (state.gameMode === "real") state.balance = walletBalance;
      }
      const bonusBalance = Number(data.wallet.bonusBalance);
      if (Number.isFinite(bonusBalance)) state.bonusBalance = bonusBalance;
      const bonusRollover = Number(data.wallet.bonusRolloverRemaining);
      if (Number.isFinite(bonusRollover)) state.bonusRolloverRemaining = bonusRollover;
    }

    const round = data?.round;
    if (round && Number.isInteger(round.id)) {
      state.round = round.id;
      state.crashAt = Number(round.crashPoint) || state.crashAt;
      if (Number.isInteger(round.nonce)) state.capNonce = Number(round.nonce);
      lockDisplayedCapForRound(round.id, round.crashCap);
      state.serverRoundStatus = typeof round.status === "string" ? round.status : state.serverRoundStatus;
      state.sharedPulse = {
        ...state.sharedPulse,
        ...computeSharedPulse(round, data.serverTime),
      };

      if (state.serverRoundStatus === "waiting" && Number.isFinite(Number(round.waitStartsAt)) && Number.isFinite(Number(data.serverTime))) {
        const waitDelta = Number(round.waitStartsAt) - Number(data.serverTime);
        if (state.status !== "waiting") {
          await enterWaitingFromServer(waitDelta);
        } else {
          const localRemaining = (state.roundStartAt - performance.now()) / 1000;
          const serverRemaining = waitDelta / 1000;
          if (!Number.isFinite(localRemaining) || Math.abs(localRemaining - serverRemaining) > 0.35) {
            state.roundStartAt = performance.now() + Math.max(120, waitDelta);
          }
        }
      } else if (state.serverRoundStatus === "running" && Number.isFinite(Number(round.runStartsAt)) && Number.isFinite(Number(data.serverTime))) {
        const crashAtMs = Number(round.crashAt);
        const serverTimeMs = Number(data.serverTime);
        if (Number.isFinite(crashAtMs) && Number.isFinite(serverTimeMs) && serverTimeMs >= crashAtMs) {
          if (state.status !== "crashed") {
            state.multiplier = Math.min(state.multiplier, state.crashAt);
            crashRound({ scheduleNext: false });
          }
          updateRiskPauseBanner();
          return;
        }

        const elapsedSec = Math.max(0, (Number(data.serverTime) - Number(round.runStartsAt)) / 1000);
        const maxRunSec = Math.max(0, Math.log(Math.max(state.crashAt, 1.01)) / GROWTH_RATE - 0.05);
        state.syncedRunElapsedSec = Math.min(elapsedSec, maxRunSec);
        if (state.status !== "running") {
          startRunning();
        } else if (Math.abs(state.elapsed - state.syncedRunElapsedSec) > 0.35) {
          state.elapsed = state.syncedRunElapsedSec;
          state.multiplier = Math.exp(GROWTH_RATE * state.elapsed);
        }
      } else if (state.serverRoundStatus === "crashed") {
        if (state.status !== "crashed") {
          crashRound({ scheduleNext: false });
        }
      }
    }

    updateRiskPauseBanner();
    if (
      isAuthenticated()
      && !growthProfileSyncBusy
      && Date.now() >= nextGrowthProfileSyncAt
    ) {
      growthProfileSyncBusy = true;
      nextGrowthProfileSyncAt = Date.now() + GROWTH_PROFILE_SYNC_MS;
      const tasks = [fetchMySupportRequests({ silent: true }).catch(() => {})];
      if (!isAccountRestricted()) {
        tasks.push(fetchGrowthProfile({ silent: true }).catch(() => {}));
        tasks.push(fetchNotifications({ silent: true }).catch(() => {}));
      }
      Promise.allSettled(tasks).finally(() => {
        growthProfileSyncBusy = false;
      });
    }
  } catch (err) {
    state.syncFailureCount += 1;
    if (ui.playersLiveText && state.syncFailureCount >= 2) {
      ui.playersLiveText.textContent = "Sync delayed: reconnecting...";
      ui.playersLiveText.style.color = "#ffd6a3";
    }
    if (state.syncFailureCount >= 4) {
      ui.message.innerHTML = `<span class="bad">Live sync unstable. Reconnecting... (${err?.message || "network"})</span>`;
    }
  } finally {
    roundSyncBusy = false;
  }
}

function isMobileViewport() {
  return window.matchMedia("(max-width: 980px)").matches;
}

function refreshMobileControls() {
  const balanceOpen = document.body.classList.contains("mobile-balance-open");

  if (ui.mobileBalanceToggle) {
    ui.mobileBalanceToggle.setAttribute("aria-expanded", String(balanceOpen));
    ui.mobileBalanceToggle.textContent = balanceOpen ? "Close" : "Top Up";
    ui.mobileBalanceToggle.setAttribute(
      "aria-label",
      balanceOpen ? "Close deposit and withdrawal actions" : "Open deposit and withdrawal actions"
    );
  }
  if (ui.mobileWithdrawToggle) {
    ui.mobileWithdrawToggle.disabled = balanceOpen;
  }
}

function setMobileBalanceOpen(open) {
  const nextOpen = isMobileViewport() ? !!open : false;
  document.body.classList.toggle("mobile-balance-open", nextOpen);
  refreshMobileControls();
}

function openMobileBalanceFor(action = "deposit") {
  setMobileBalanceOpen(true);
  const focusEl = action === "withdraw" ? ui.withdrawAmount : ui.depositAmount;
  if (focusEl) {
    setTimeout(() => {
      focusEl.focus();
      focusEl.select?.();
    }, 20);
  }
}

function tickerClass(v) {
  if (v < 2) return "tick-low";
  if (v < 10) return "tick-mid";
  return "tick-high";
}

function randomTickerValue() {
  const r = Math.random();
  if (r < 0.7) return Number((1 + Math.random() * 1.8).toFixed(2));
  if (r < 0.95) return Number((2.8 + Math.random() * 10).toFixed(2));
  return Number((12 + Math.random() * 120).toFixed(2));
}

function seedTickerValues() {
  const values = [];
  const history = state.history.slice(0, 8);
  for (let i = 0; i < 26; i += 1) {
    values.push(history[i % Math.max(1, history.length)] || randomTickerValue());
  }
  state.tickerValues = values;
}

function renderTicker() {
  if (!ui.ticker) return;
  if (!state.tickerValues.length) seedTickerValues();
  const base = state.tickerValues.slice(0, 26);
  ui.ticker.innerHTML = base
    .map((v) => `<span class="tick-chip ${tickerClass(v)}">${fmtMult(v)}</span>`)
    .join("");
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomPulseId() {
  return `P${randInt(1000, 9999)}`;
}

function maxInRoundForOnline(onlinePlayers) {
  const online = Math.max(0, Math.floor(Number(onlinePlayers) || 0));
  return Math.max(0, Math.floor(online * 0.75));
}

function minInRoundForOnline(onlinePlayers) {
  const online = Math.max(0, Math.floor(Number(onlinePlayers) || 0));
  return Math.max(0, Math.ceil(online * 0.45));
}

function deterministicPulseId(roundId, idx) {
  const a = (Number(roundId) || 1) * 1103515245 + (idx + 1) * 12345;
  const id = 1000 + (Math.abs(a) % 9000);
  return `P${id}`;
}

function deterministicUnit(roundId, idx, salt = 0) {
  const x = Math.sin((Number(roundId) || 1) * 1299721 + idx * 7919 + salt * 2971) * 10000;
  return x - Math.floor(x);
}

function getPulseRoundLock(roundId) {
  const id = Math.max(1, Number(roundId) || 1);
  let lock = pulseRoundLocks.get(id);
  if (!lock) {
    lock = { runningRealWager: null };
    pulseRoundLocks.set(id, lock);
    if (pulseRoundLocks.size > 64) {
      const firstKey = pulseRoundLocks.keys().next().value;
      pulseRoundLocks.delete(firstKey);
    }
  }
  return lock;
}

function simulateSharedPulse(round, serverTimeMs, online, fakeOnline = online) {
  const roundId = Math.max(1, Number(round?.id) || state.round || 1);
  const status = String(round?.status || "waiting");
  const serverMs = Number(serverTimeMs) || Date.now();
  const waitStartsAt = Number(round?.waitStartsAt) || serverMs + state.waitingMs;
  const runStartsAt = Number(round?.runStartsAt) || serverMs;
  const crashAtMs = Number(round?.crashAt) || serverMs + 4000;
  const liveMult = Math.max(1, Number(round?.multiplier) || 1);
  const crashPoint = Math.max(1.01, Number(round?.crashPoint) || state.crashAt || 1.01);

  const totalOnline = Math.max(0, Math.floor(Number(online) || 0));
  const fakeOnlineCount = clamp(Math.floor(Number(fakeOnline) || 0), 0, totalOnline);
  const fakeRoundCap = maxInRoundForOnline(fakeOnlineCount);
  if (fakeOnlineCount <= 0 || fakeRoundCap <= 0) {
    return { entrants: 0, inRound: 0, cashed: 0, pool: 0, payout: 0, avgStake: 0 };
  }
  const targetFill = 0.62 + deterministicUnit(roundId, 1, 11) * 0.28;
  const fakeEntrantsTotal = Math.max(1, Math.min(fakeRoundCap, Math.round(fakeRoundCap * targetFill)));
  const fakeAvgStake = 115 + Math.round(deterministicUnit(roundId, 2, 23) * 95);

  if (status === "waiting") {
    const waitRemaining = Math.max(0, waitStartsAt - serverMs);
    const progress = clamp(1 - waitRemaining / Math.max(1000, state.waitingMs), 0, 1);
    const inRound = Math.min(fakeRoundCap, Math.round(fakeEntrantsTotal * Math.pow(progress, 1.42)));
    const pool = round2(inRound * fakeAvgStake);
    return { entrants: inRound, inRound, cashed: 0, pool, payout: 0, avgStake: fakeAvgStake };
  }

  if (status === "running") {
    const runElapsed = Math.max(0, (serverMs - runStartsAt) / 1000);
    const runTotal = Math.max(0.1, (crashAtMs - runStartsAt) / 1000);
    const runProgress = clamp(runElapsed / runTotal, 0, 0.995);
    const multPressure = clamp((liveMult - 1) / Math.max(0.25, crashPoint - 1), 0, 1);
    const exitProgress = Math.pow(runProgress, 1.58) * (0.28 + multPressure * 0.72);
    const cashed = Math.round(fakeEntrantsTotal * exitProgress * (0.78 + deterministicUnit(roundId, 3, 7) * 0.18));
    const inRound = Math.max(0, Math.min(fakeRoundCap, fakeEntrantsTotal - cashed));
    const groups = buildExitGroups(roundId, cashed, Math.max(1.2, liveMult));
    const payout = round2(groups.reduce((sum, g) => sum + g.ids.length * fakeAvgStake * g.multiplier, 0));
    const pool = round2(fakeEntrantsTotal * fakeAvgStake);
    return { entrants: fakeEntrantsTotal, inRound, cashed, pool, payout, avgStake: fakeAvgStake };
  }

  const cashed = Math.round(fakeEntrantsTotal * (0.58 + deterministicUnit(roundId, 4, 5) * 0.22));
  const inRound = 0;
  const groups = buildExitGroups(roundId, cashed, Math.max(1.2, crashPoint));
  const payout = round2(groups.reduce((sum, g) => sum + g.ids.length * fakeAvgStake * g.multiplier, 0));
  const pool = round2(fakeEntrantsTotal * fakeAvgStake);
  return { entrants: fakeEntrantsTotal, inRound, cashed, pool, payout, avgStake: fakeAvgStake };
}

function buildExitGroups(roundId, cashedOut, maxMultiplier) {
  const count = Math.max(0, Math.floor(Number(cashedOut) || 0));
  if (!count) return [];
  const groups = new Map();
  const maxMult = Math.max(1.2, Number(maxMultiplier) || 1.2);
  const spread = Math.max(0.05, maxMult - 1.15);

  for (let i = 0; i < count; i += 1) {
    const id = deterministicPulseId(roundId, i);
    const u = deterministicUnit(roundId, i, 101);
    const bucketRaw = 1.15 + spread * Math.pow(u, 1.45);
    const bucket = (Math.round(bucketRaw * 10) / 10).toFixed(1);
    if (!groups.has(bucket)) groups.set(bucket, []);
    groups.get(bucket).push(id);
  }

  return Array.from(groups.entries())
    .map(([multiplier, ids]) => ({ multiplier: Number(multiplier), ids }))
    .sort((a, b) => a.multiplier - b.multiplier);
}

function deterministicPulseStake(roundId, id) {
  const rawId = String(id || "").replace(/\D/g, "");
  const idNum = Number(rawId) || 0;
  const r = deterministicUnit(roundId, idNum || 1, 211);
  if (r < 0.62) return 30 + Math.floor(r * 190);
  if (r < 0.9) return 150 + Math.floor((r - 0.62) * 1200);
  return 520 + Math.floor((r - 0.9) * 6800);
}

function normalizeExitPayouts(entries, targetPayout) {
  const targetCents = Math.max(0, Math.round(Number(targetPayout || 0) * 100));
  if (!Array.isArray(entries) || !entries.length) return [];

  const baseCents = entries.map((entry) => Math.max(0, Math.round(Number(entry.payout || 0) * 100)));
  const baseTotal = baseCents.reduce((sum, v) => sum + v, 0);
  let cents = new Array(entries.length).fill(0);

  if (baseTotal <= 0) {
    const even = Math.floor(targetCents / entries.length);
    cents = cents.map(() => even);
    let remainder = targetCents - even * entries.length;
    for (let i = entries.length - 1; i >= 0 && remainder > 0; i -= 1, remainder -= 1) {
      cents[i] += 1;
    }
  } else {
    const scaled = baseCents.map((v) => (v * targetCents) / baseTotal);
    cents = scaled.map((v) => Math.floor(v));
    let remainder = targetCents - cents.reduce((sum, v) => sum + v, 0);
    const order = scaled
      .map((v, i) => ({ i, frac: v - Math.floor(v) }))
      .sort((a, b) => b.frac - a.frac);
    for (let k = 0; k < order.length && remainder > 0; k += 1, remainder -= 1) {
      cents[order[k].i] += 1;
    }
  }

  return entries.map((entry, i) => ({
    ...entry,
    payout: cents[i] / 100,
  }));
}

function computeSharedPulse(round, serverTimeMs) {
  const roundId = Math.max(1, Number(round?.id) || state.round || 1);
  const status = String(round?.status || "waiting");
  const serverMs = Number(serverTimeMs) || Date.now();
  const crashPoint = Math.max(1.01, Number(round?.crashPoint) || state.crashAt || 1.01);
  const liveMult = Math.max(1, Number(round?.multiplier) || 1);
  const totalWagered = Math.max(0, Number(round?.totalWagered) || 0);
  const settledPayout = Math.max(0, Number(round?.settledPayout) || 0);
  const realOnline = Math.max(0, Math.floor(Number(round?.realOnlineUsers) || 0));
  const baseOnline = 16 + ((roundId * 17) % 8);
  const wobble = Math.round(Math.sin(serverMs / 4500 + roundId * 0.23) * 2);
  const syntheticOnline = clamp(baseOnline + wobble, PULSE_ONLINE_MIN, PULSE_ONLINE_SOFT_MAX);
  const online = clamp(Math.max(realOnline, syntheticOnline), PULSE_ONLINE_MIN, PULSE_ONLINE_SOFT_MAX);
  const fakeOnline = realOnline >= PULSE_ONLINE_REAL_OVERRIDE ? 0 : Math.max(0, online - realOnline);

  const lock = getPulseRoundLock(roundId);
  if ((status === "running" || status === "crashed") && lock.runningRealWager === null) {
    lock.runningRealWager = totalWagered;
  }
  const lockedRealWager = (status === "running" || status === "crashed")
    ? Math.max(0, Number(lock.runningRealWager ?? totalWagered))
    : totalWagered;

  const sim = simulateSharedPulse(round, serverTimeMs, online, fakeOnline);
  const realAvgStake = 175;
  const realAvgPayoutPerCash = Math.max(190, realAvgStake * (1.2 + Math.min(2.5, (liveMult - 1) * 0.52)));
  const realEntrantsRaw = Math.max(0, Math.round(lockedRealWager / realAvgStake));
  const realEntrantsCap = realOnline > 0 ? Math.max(realOnline * 2, 1) : 0;
  const realEntrants = realEntrantsCap > 0 ? Math.min(realEntrantsRaw, realEntrantsCap) : realEntrantsRaw;
  const realCashed = Math.max(0, Math.min(realEntrants, Math.round(settledPayout / realAvgPayoutPerCash)));
  const realInRound = Math.max(0, realEntrants - realCashed);

  const entrantsRaw = Math.max(sim.entrants + realEntrants, sim.inRound + realInRound + sim.cashed + realCashed);
  const entrants = Math.max(0, Math.min(online, entrantsRaw));
  const cashedOut = Math.max(0, Math.min(entrants, sim.cashed + realCashed));
  const inRoundUnclamped = Math.max(0, sim.inRound + realInRound);
  const inRoundMin = minInRoundForOnline(online);
  const inRoundMax = maxInRoundForOnline(online);
  const inRound = clamp(inRoundUnclamped, inRoundMin, inRoundMax);
  const settledLoss = Math.max(0, entrants - cashedOut - inRound);
  const denominator = cashedOut + settledLoss + inRound;
  const cashRatio = status === "waiting" || denominator <= 0 ? 0 : (cashedOut / denominator) * 100;
  const pool = round2(sim.pool + lockedRealWager);
  const payout = round2(sim.payout + settledPayout);
  const lastCrash = status === "crashed" ? crashPoint : Math.max(0, Number(state.history?.[0]) || 0);
  const exitGroups = buildExitGroups(roundId, cashedOut, status === "crashed" ? crashPoint : Math.max(1.2, liveMult));

  return {
    online,
    inRound,
    pool,
    payout,
    cashRatio: clamp(cashRatio, 0, 100),
    cashedOut,
    lastCrash,
    exitGroups,
    roundId,
    status,
  };
}

function renderSharedPulseFeed() {
  if (!ui.playerFeed) return;
  const pulse = state.sharedPulse;
  const groups = Array.isArray(pulse.exitGroups) ? pulse.exitGroups : [];
  const roundId = Math.max(1, Number(pulse.roundId) || 1);

  if (pulse.status === "crashed") {
    pulseFeedFreezeOnWaiting = true;
    pulseFeedFrozenRoundId = roundId;
  } else if (pulse.status === "running" && roundId > pulseFeedFrozenRoundId) {
    pulseFeedFreezeOnWaiting = false;
  }
  if (pulse.status === "waiting" && pulseFeedFreezeOnWaiting) {
    return;
  }

  const signature = `${pulse.roundId}|${pulse.status}|${pulse.cashedOut}|${round2(pulse.lastCrash || 0)}|${groups
    .map((g) => `${g.multiplier}:${g.ids.join(",")}`)
    .join(";")}`;
  if (signature === lastPulseFeedSignature) return;
  lastPulseFeedSignature = signature;

  const flat = [];
  groups.forEach((group) => {
    const m = Number(group.multiplier);
    const ids = Array.isArray(group.ids) ? group.ids : [];
    ids.forEach((id) => {
      const stake = deterministicPulseStake(roundId, id);
      const payout = round2(stake * m);
      flat.push({ id: String(id), mult: m, payout });
    });
  });

  const deduped = [];
  const seen = new Set();
  for (let i = flat.length - 1; i >= 0; i -= 1) {
    const key = flat[i].id;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(flat[i]);
  }
  deduped.reverse();
  const shown = normalizeExitPayouts(deduped, Number(pulse.payout) || 0);
  const totalCashed = Math.max(0, Math.floor(Number(pulse.cashedOut) || shown.length));
  const avgExit = shown.length
    ? shown.reduce((sum, item) => sum + item.mult, 0) / shown.length
    : 0;
  const pressure = avgExit >= 3.5 ? "late-hold wave" : avgExit >= 2 ? "balanced exits" : "early-safe exits";
  const crashSnapshot = pulse.status === "crashed" || (pulse.status === "waiting" && pulseFeedFreezeOnWaiting);
  const rows = [];
  if (crashSnapshot) {
    rows.push(`<p class="feed-item good">Total cashed out: ${totalCashed}</p>`);
    rows.push(`<p class="feed-item good">Pulse note: ${pressure}</p>`);
  }
  shown.forEach((item) => {
    rows.push(`<p class="feed-item good">${item.id} exited ${item.mult.toFixed(2)} · ${fmtMoney(item.payout)}</p>`);
  });
  ui.playerFeed.innerHTML = rows.join("");
}

function sampleRealisticWager() {
  const r = Math.random();
  if (r < 0.58) return randInt(20, 120);
  if (r < 0.86) return randInt(121, 380);
  if (r < 0.97) return randInt(381, 950);
  return randInt(951, 3000);
}

function sampleCashoutTargetMult() {
  const r = Math.random();
  let target;
  // Heavier mid-range behavior: fewer ultra-early exits, more 2x-5x decisions.
  if (r < 0.14) target = 1.35 + Math.random() * 0.55;
  else if (r < 0.48) target = 1.9 + Math.random() * 1.05;
  else if (r < 0.79) target = 2.95 + Math.random() * 1.55;
  else if (r < 0.95) target = 4.5 + Math.random() * 3.4;
  else target = 7.9 + Math.random() * 6.8;

  // On stronger rounds, some players hold slightly longer.
  const roundConfidence = clamp((state.crashAt - 2.2) / 9, 0, 1);
  if (Math.random() < 0.58) {
    target *= 1 + roundConfidence * (0.12 + Math.random() * 0.2);
  }

  return Number(clamp(target, 1.25, 18).toFixed(2));
}

function randomClientSeed() {
  const arr = new Uint8Array(8);
  crypto.getRandomValues(arr);
  return Array.from(arr).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

function initAmbienceSprites() {
  if (!canvas.clientWidth || !canvas.clientHeight || gfx.ambience.length) return;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const count = lowPowerProfile ? 14 : 40;
  for (let i = 0; i < count; i += 1) {
    gfx.ambience.push({
      x: Math.random() * w,
      y: Math.random() * h * 0.88,
      size: 0.45 + Math.random() * 1.1,
      drift: 2 + Math.random() * 8,
      twinkle: 0.3 + Math.random() * 0.9,
      star: randInt(0, 2),
      phase: Math.random() * Math.PI * 2,
    });
  }
}

async function preloadGraphics() {
  try {
    const basePromises = [
      loadImage("assets/graphics/plane-blue.png"),
      loadImage("assets/graphics/plane-red.png"),
    ];
    const richPromises = lowPowerProfile
      ? []
      : [
          loadImage("assets/graphics/speed.png"),
          loadImage("assets/graphics/star1.png"),
          loadImage("assets/graphics/star2.png"),
          loadImage("assets/graphics/star3.png"),
          ...Array.from({ length: 8 }, (_, i) =>
            loadImage(`assets/graphics/fireframes/fire${String(i).padStart(2, "0")}.png`)
          ),
        ];
    const loaded = await Promise.all([...basePromises, ...richPromises]);
    const [planeBlue, planeRed] = loaded;
    const speedTrail = lowPowerProfile ? null : loaded[2];
    const star1 = lowPowerProfile ? null : loaded[3];
    const star2 = lowPowerProfile ? null : loaded[4];
    const star3 = lowPowerProfile ? null : loaded[5];
    const fireFrames = lowPowerProfile ? [] : loaded.slice(6);

    gfx.planeBlue = planeBlue;
    gfx.planeRed = planeRed;
    gfx.speedTrail = speedTrail;
    gfx.stars = [star1, star2, star3];
    gfx.fireFrames = fireFrames;
    gfx.loaded = true;
  } catch {
    // Keep vector fallback if any asset fails.
    gfx.loaded = false;
  }
}

async function initParticlesBackground() {
  if (!richVisualsEnabled) return;
  if (!window.tsParticles || !document.getElementById("bg-particles")) return;
  try {
    await window.tsParticles.load({
      id: "bg-particles",
      options: {
        fpsLimit: 60,
        background: { color: { value: "transparent" } },
        particles: {
          number: { value: lowPowerDevice ? 30 : 90, density: { enable: true, width: 1400, height: 800 } },
          color: { value: ["#3bd4ff", "#31e49d", "#a46bff"] },
          opacity: { value: { min: 0.1, max: lowPowerDevice ? 0.22 : 0.45 } },
          size: { value: { min: 1, max: lowPowerDevice ? 2.2 : 3.2 } },
          move: { enable: true, speed: lowPowerDevice ? 0.45 : 0.8, outModes: { default: "out" } },
          links: { enable: !lowPowerDevice, distance: 125, opacity: 0.14, color: "#7bcfff", width: 1 },
        },
        interactivity: {
          events: {
            onHover: { enable: !lowPowerDevice, mode: "grab" },
            resize: { enable: true },
          },
          modes: { grab: { distance: 140, links: { opacity: 0.33 } } },
        },
        detectRetina: true,
      },
    });
  } catch {
    // Ignore background particle init errors.
  }
}

function initVantaBackground() {
  if (!richVisualsEnabled) return;
  if (!window.VANTA || !window.VANTA.NET || !window.THREE) return;
  const target = document.getElementById("bg-vanta");
  if (!target) return;
  try {
    window.VANTA.NET({
      el: target,
      THREE: window.THREE,
      mouseControls: true,
      touchControls: true,
      gyroControls: false,
      minHeight: 200,
      minWidth: 200,
      scale: 1,
      scaleMobile: 1,
      color: 0x3bd4ff,
      backgroundColor: 0x4050c,
      points: 12,
      maxDistance: 21,
      spacing: 19,
      showDots: false,
    });
  } catch {
    // Ignore Vanta startup errors.
  }
}

function playIntroMotion() {
  if (!richVisualsEnabled) return;
  if (introPlayed || !window.gsap) return;
  introPlayed = true;
  const gsap = window.gsap;

  gsap.from(".top-bar", {
    y: -24,
    opacity: 0,
    duration: 0.65,
    ease: "power3.out",
  });

  gsap.from(".game-panel", {
    x: -20,
    opacity: 0,
    duration: 0.7,
    ease: "power3.out",
    delay: 0.08,
  });

  gsap.from(".side-panel .card", {
    x: 20,
    opacity: 0,
    duration: 0.55,
    stagger: 0.06,
    ease: "power2.out",
    delay: 0.16,
  });

  gsap.from(".multiplier", {
    scale: 0.86,
    opacity: 0.5,
    duration: 0.7,
    ease: "back.out(1.7)",
    delay: 0.2,
  });
}

function animateCrashImpact() {
  if (lowPowerProfile) return;
  if (!window.gsap) return;
  const gsap = window.gsap;
  gsap.fromTo(
    ".multiplier",
    { scale: 1.12, textShadow: "0 0 22px rgba(255,95,109,0.95)" },
    { scale: 1, textShadow: "0 10px 28px rgba(255,95,109,0.45)", duration: 0.42, ease: "power2.out" }
  );
  gsap.fromTo(
    ".game-panel",
    { x: 0, y: 0, rotateZ: 0 },
    {
      keyframes: [
        { x: -7, y: 3, rotateZ: -0.35, duration: 0.05 },
        { x: 8, y: -2, rotateZ: 0.35, duration: 0.05 },
        { x: -5, y: 2, rotateZ: -0.22, duration: 0.05 },
        { x: 4, y: -1, rotateZ: 0.15, duration: 0.05 },
        { x: 0, y: 0, rotateZ: 0, duration: 0.1 },
      ],
      ease: "sine.inOut",
      overwrite: true,
    }
  );
  gsap.fromTo(
    ".game-panel",
    { boxShadow: "0 0 0 rgba(255,95,109,0)" },
    { boxShadow: "0 0 44px rgba(255,95,109,0.56)", duration: 0.22, yoyo: true, repeat: 1, ease: "sine.out" }
  );
}

function setStatus(type, text) {
  ui.statusPill.className = `pill ${type}`;
  ui.statusPill.textContent = text;
  state.status = type;
}

function updateRiskPauseBanner() {
  if (ui.riskPauseBanner) {
    if (!state.bettingPaused) {
      ui.riskPauseBanner.hidden = true;
      ui.riskPauseBanner.textContent = "Betting paused for safety.";
    } else {
      ui.riskPauseBanner.hidden = false;
      ui.riskPauseBanner.textContent = state.pauseReason
        ? `Betting paused: ${state.pauseReason}`
        : "Betting paused for safety.";
    }
  }
  if (!ui.accountRestrictionBanner) return;
  const banned = isBannedAccountRestriction();
  ui.accountRestrictionBanner.hidden = !banned;
  ui.accountRestrictionBanner.style.display = banned ? "grid" : "none";
  if (!banned) return;

  const message = "Account access is restricted.";
  if (ui.accountRestrictionMessage) {
    ui.accountRestrictionMessage.textContent = message;
  }
  if (ui.accountRestrictionMeta) {
    ui.accountRestrictionMeta.textContent = "You can still report an issue while the team reviews your account.";
  }
}

function showCashoutPopup(payout, at, slot) {
  if (!ui.cashoutPopup || !ui.cashoutPopupAmount || !ui.cashoutPopupMeta) return;
  ui.cashoutPopupAmount.textContent = `+ ${fmtMoney(payout)}`;
  ui.cashoutPopupMeta.textContent = `Bet ${slot === 0 ? "A" : "B"} cashed at ${fmtMult(at)}`;
  ui.cashoutPopup.setAttribute("aria-hidden", "false");
  document.body.classList.remove("cashout-popup-open");
  void ui.cashoutPopup.offsetWidth;
  document.body.classList.add("cashout-popup-open");
  if (cashoutPopupTimer) clearTimeout(cashoutPopupTimer);
  cashoutPopupTimer = setTimeout(() => {
    document.body.classList.remove("cashout-popup-open");
    ui.cashoutPopup.setAttribute("aria-hidden", "true");
    cashoutPopupTimer = null;
  }, 1750);
}

function pushFeed(text, tone = "neutral") {
  const p = document.createElement("p");
  p.className = "feed-item";
  if (tone === "good") p.innerHTML = `<span class=\"good\">${text}</span>`;
  else if (tone === "bad") p.innerHTML = `<span class=\"bad\">${text}</span>`;
  else p.textContent = text;
  ui.playerFeed.prepend(p);
  while (ui.playerFeed.children.length > 120) ui.playerFeed.removeChild(ui.playerFeed.lastChild);
}

function updateBetStatus(slot, text, color = "#93a7c5") {
  ui.slots[slot].status.textContent = text;
  ui.slots[slot].status.style.color = color;
}

function animateBalanceChange(previous, next) {
  if (!window.gsap || previous === null || previous === next) return;
  const up = next > previous;
  window.gsap.fromTo(
    "#balance",
    { scale: up ? 1.05 : 0.98, color: up ? "#8dffb5" : "#ffb5ba" },
    { scale: 1, color: "#f4f8ff", duration: 0.45, ease: "power2.out" }
  );
}

function animateBetCard(slot, tone = "neutral") {
  const card = ui.slots[slot]?.card;
  if (!card || !window.gsap) return;
  const glow = tone === "good"
    ? "0 0 0 1px rgba(90,242,148,0.55) inset, 0 0 24px rgba(90,242,148,0.25)"
    : tone === "bad"
      ? "0 0 0 1px rgba(255,111,122,0.55) inset, 0 0 24px rgba(255,111,122,0.22)"
      : "0 0 0 1px rgba(90,188,255,0.5) inset, 0 0 20px rgba(90,188,255,0.2)";
  window.gsap.fromTo(
    card,
    { y: -2, boxShadow: glow },
    { y: 0, boxShadow: "0 10px 30px rgba(0,0,0,0.25)", duration: 0.34, ease: "power2.out" }
  );
}

function setDepositStatus(text, color = "#93a7c5") {
  if (!ui.depositStatus) return;
  ui.depositStatus.textContent = text;
  ui.depositStatus.style.color = color;
}

function setDepositProcessing(active) {
  state.depositProcessing = active;
  if (ui.depositBtn) {
    ui.depositBtn.disabled = active;
    ui.depositBtn.textContent = active ? "Processing..." : "Deposit";
  }
  if (ui.depositAmount) ui.depositAmount.disabled = active;
}

function setWithdrawStatus(text, color = "#93a7c5") {
  if (!ui.withdrawStatus) return;
  ui.withdrawStatus.textContent = text;
  ui.withdrawStatus.style.color = color;
}

function setAccountWithdrawStatus(text, color = "#93a7c5") {
  if (!ui.accountWithdrawStatus) return;
  ui.accountWithdrawStatus.textContent = text;
  ui.accountWithdrawStatus.style.color = color;
}

function formatActivityTime(ts) {
  const d = new Date(ts);
  return d.toLocaleString("en-KE", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function setAccountActivityFilter(nextFilter) {
  const filter = ["all", "deposit", "withdraw"].includes(nextFilter) ? nextFilter : "all";
  state.accountActivityFilter = filter;
  if (ui.accountActivityFilters?.length) {
    ui.accountActivityFilters.forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-activity-filter") === filter);
    });
  }
  renderAccountActivity();
}

function renderAccountActivity() {
  if (!ui.accountActivityList) return;
  ui.accountActivityList.innerHTML = "";
  const filter = state.accountActivityFilter || "all";
  const rows = state.accountActivity
    .filter((item) => filter === "all" || item.type === filter)
    .slice(0, 20);

  if (!rows.length) {
    const empty = document.createElement("p");
    empty.className = "activity-item";
    empty.textContent = filter === "all"
      ? "No deposit or withdrawal activity yet."
      : filter === "deposit"
        ? "No deposits yet."
        : "No withdrawals yet.";
    ui.accountActivityList.appendChild(empty);
    return;
  }

  rows.forEach((item) => {
    const p = document.createElement("p");
    p.className = `activity-item ${item.type === "deposit" ? "activity-deposit" : "activity-withdraw"}`;
    p.textContent = `${formatActivityTime(item.at)} · ${item.type === "deposit" ? "Deposit" : "Withdraw"} ${fmtMoney(item.amount)}${item.note ? ` (${item.note})` : ""}`;
    ui.accountActivityList.appendChild(p);
  });
}

function addAccountActivity(type, amount, note = "") {
  state.accountActivity.unshift({
    type,
    amount: Number(amount),
    note,
    at: Date.now(),
  });
  state.accountActivity = state.accountActivity.slice(0, 60);
  renderAccountActivity();
}

async function loadWalletActivity() {
  if (!isAuthenticated()) return;
  try {
    const data = await apiJson("/api/wallet/activity?limit=60");
    if (!Array.isArray(data?.activity)) return;
    state.accountActivity = data.activity
      .filter((row) => row && (row.type === "deposit" || row.type === "withdraw"))
      .map((row) => ({
        type: row.type,
        amount: Number(row.amount) || 0,
        note: typeof row.note === "string" ? row.note : "",
        at: Number(row.at) || Date.now(),
      }))
      .slice(0, 60);
    renderAccountActivity();
    saveState();
  } catch {
    // Keep local cache if activity fetch fails.
  }
}

function setGrowthStatus(text, color = "#93a7c5") {
  if (!ui.growthStatus) return;
  ui.growthStatus.textContent = text;
  ui.growthStatus.style.color = color;
}

function setGrowthBonusStatus(text, color = "#93a7c5") {
  if (!ui.growthBonusStatus) return;
  ui.growthBonusStatus.textContent = text;
  ui.growthBonusStatus.style.color = color;
}

function buildStreakReminder(growth) {
  if (!growth || typeof growth !== "object") {
    return "Keep your daily streak active: claim reward and place at least one smart round today.";
  }
  const streak = Math.max(0, Number(growth.streakDays || 0));
  const canClaim = !!growth?.missions?.dailyClaim?.available;
  if (canClaim) {
    return `Streak ${fmtWhole(streak)} days. Claim your daily reward now to keep it growing.`;
  }
  return `Streak ${fmtWhole(streak)} days active. Place a round today to keep momentum.`;
}

function renderGrowthBonusHistory(history) {
  if (!ui.growthBonusHistory) return;
  ui.growthBonusHistory.innerHTML = "";
  if (!Array.isArray(history) || !history.length) {
    const empty = document.createElement("p");
    empty.className = "activity-item";
    empty.textContent = "No referral deposit bonus history yet.";
    ui.growthBonusHistory.appendChild(empty);
    return;
  }
  history.slice(0, 20).forEach((row) => {
    const p = document.createElement("p");
    const isActive = String(row?.status || "") === "active";
    const isClaimed = String(row?.status || "") === "claimed";
    p.className = `activity-item ${isActive ? "activity-deposit" : "activity-withdraw"}`;
    const refUser = String(row?.referredUser || "Referred user");
    const bonus = fmtMoney(Number(row?.bonusAmount || 0));
    const deposit = fmtMoney(Number(row?.depositAmount || 0));
    const expires = row?.expiresAt ? formatActivityTime(row.expiresAt) : "-";
    const claimed = row?.claimedAt ? formatActivityTime(row.claimedAt) : "-";
    const statusText = isActive ? `active, exp ${expires}` : isClaimed ? `claimed ${claimed}` : "expired";
    p.textContent = `${formatActivityTime(row?.createdAt)} · ${refUser} deposited ${deposit} -> bonus ${bonus} (${statusText})`;
    ui.growthBonusHistory.appendChild(p);
  });
}

function renderGrowthBoard(leaderboard) {
  if (!ui.growthBoard) return;
  ui.growthBoard.innerHTML = "";
  if (!Array.isArray(leaderboard) || !leaderboard.length) {
    const empty = document.createElement("p");
    empty.className = "tiny";
    empty.textContent = "Leaderboard updates as players earn points.";
    ui.growthBoard.appendChild(empty);
    return;
  }

  leaderboard.slice(0, 8).forEach((row) => {
    const line = document.createElement("div");
    line.className = "growth-board-row";
    if (row && row.me) line.classList.add("me");

    const rank = document.createElement("span");
    rank.className = "growth-board-rank";
    rank.textContent = `#${Math.max(1, Number(row?.rank) || 0)}`;

    const user = document.createElement("span");
    user.className = "growth-board-user";
    user.textContent = String(row?.user || "Player");

    const points = document.createElement("strong");
    points.className = "growth-board-points";
    points.textContent = `${fmtWhole(row?.lifetimePoints)} pts`;

    line.append(rank, user, points);
    ui.growthBoard.appendChild(line);
  });
}

function renderGrowthProfile() {
  if (!ui.growthPoints) return;

  if (!isAuthenticated()) {
    if (ui.growthPoints) ui.growthPoints.textContent = "0";
    if (ui.growthStreak) ui.growthStreak.textContent = "0";
    if (ui.growthReferralCode) ui.growthReferralCode.textContent = "-";
    if (ui.growthReferralLink) ui.growthReferralLink.textContent = "-";
    if (ui.growthReferrals) ui.growthReferrals.textContent = "0";
    if (ui.growthCopyCodeBtn) ui.growthCopyCodeBtn.disabled = true;
    if (ui.growthCopyLinkBtn) ui.growthCopyLinkBtn.disabled = true;
    if (ui.growthShareBtn) ui.growthShareBtn.disabled = true;
    if (ui.growthShareWhatsappBtn) ui.growthShareWhatsappBtn.disabled = true;
    if (ui.growthShareTelegramBtn) ui.growthShareTelegramBtn.disabled = true;
    if (ui.growthShareXBtn) ui.growthShareXBtn.disabled = true;
    if (ui.growthApplyCode) {
      ui.growthApplyCode.value = "";
      ui.growthApplyCode.disabled = true;
      ui.growthApplyCode.placeholder = "Login to enter referral code";
    }
    if (ui.growthApplyBtn) ui.growthApplyBtn.disabled = true;
    if (ui.growthClaimBtn) {
      ui.growthClaimBtn.disabled = true;
      ui.growthClaimBtn.textContent = "Claim Daily Reward";
    }
    if (ui.growthRedeemPoints) {
      ui.growthRedeemPoints.value = "";
      ui.growthRedeemPoints.disabled = true;
      ui.growthRedeemPoints.placeholder = "Login to redeem";
    }
    if (ui.growthRedeemBtn) ui.growthRedeemBtn.disabled = true;
    if (ui.growthRedeemHint) {
      ui.growthRedeemHint.textContent = "Redeem 5 points = KES 1. Invite a friend: when they make their first valid deposit, you get 12 points and they get 8 points.";
    }
    if (ui.growthBonusPending) ui.growthBonusPending.textContent = fmtMoney(0);
    if (ui.growthBonusRollover) ui.growthBonusRollover.textContent = fmtMoney(0);
    if (ui.growthBonusClaimBtn) {
      ui.growthBonusClaimBtn.disabled = true;
      ui.growthBonusClaimBtn.textContent = "Claim Referral Bonus";
    }
    renderGrowthBonusHistory([]);
    setGrowthBonusStatus("Referral bonus entries are claimable and credited to Bonus Wallet (bet only).");
    if (ui.accountsBonusDot) ui.accountsBonusDot.hidden = true;
    if (ui.growthMissionClaim) ui.growthMissionClaim.textContent = "Daily claim: pending";
    if (ui.growthMissionBet) ui.growthMissionBet.textContent = "First bet today: pending";
    if (ui.growthMissionDeposit) ui.growthMissionDeposit.textContent = "First deposit today: pending";
    renderGrowthBoard([]);
    setGrowthStatus("Login to activate growth rewards.");
    return;
  }

  const growth = state.growth;
  if (!growth || typeof growth !== "object") {
    if (ui.growthApplyCode) {
      ui.growthApplyCode.disabled = false;
      ui.growthApplyCode.placeholder = "Enter referral code";
    }
    if (ui.growthApplyBtn) ui.growthApplyBtn.disabled = false;
    if (ui.growthClaimBtn) {
      ui.growthClaimBtn.disabled = true;
      ui.growthClaimBtn.textContent = "Claim Daily Reward";
    }
    if (ui.growthRedeemPoints) {
      ui.growthRedeemPoints.disabled = true;
      ui.growthRedeemPoints.placeholder = "Syncing growth profile...";
    }
    if (ui.growthRedeemBtn) ui.growthRedeemBtn.disabled = true;
    if (ui.growthBonusPending) ui.growthBonusPending.textContent = fmtMoney(0);
    if (ui.growthBonusRollover) ui.growthBonusRollover.textContent = fmtMoney(0);
    if (ui.growthBonusClaimBtn) {
      ui.growthBonusClaimBtn.disabled = true;
      ui.growthBonusClaimBtn.textContent = "Claim Referral Bonus";
    }
    renderGrowthBonusHistory([]);
    setGrowthBonusStatus("Syncing bonus wallet...", "#9ad9ff");
    if (ui.accountsBonusDot) ui.accountsBonusDot.hidden = true;
    if (ui.growthMissionClaim) ui.growthMissionClaim.textContent = "Daily claim: pending";
    if (ui.growthMissionBet) ui.growthMissionBet.textContent = "First bet today: pending";
    if (ui.growthMissionDeposit) ui.growthMissionDeposit.textContent = "First deposit today: pending";
    renderGrowthBoard([]);
    setGrowthStatus("Syncing growth profile...", "#9ad9ff");
    return;
  }

  const points = Number(growth.pointsBalance || 0);
  const streak = Number(growth.streakDays || 0);
  const myCode = String(growth.referralCode || "");
  const myLink = buildReferralLink(myCode);
  const referredByCode = String(growth.referredByCode || "");
  const referrals = Number(growth.totalReferrals ?? growth.totalReferredUsers ?? 0);
  const claimAvailable = !!growth?.missions?.dailyClaim?.available;
  const firstBetDone = !!growth?.missions?.firstBetTodayDone;
  const firstDepositDone = !!growth?.missions?.firstDepositTodayDone;
  const pointsPerKes = Math.max(1, Number(growth?.policy?.redeem?.pointsPerKes) || 5);
  const minRedeemPoints = Math.max(pointsPerKes, Number(growth?.policy?.redeem?.minPoints) || pointsPerKes * 10);
  const referrerQualifiedPts = Math.max(0, Number(growth?.policy?.referralQualified?.referrerPoints) || 0);
  const refereeQualifiedPts = Math.max(0, Number(growth?.policy?.referralQualified?.refereePoints) || 0);
  const referralDepositRate = Math.max(0, Number(growth?.policy?.referralDepositBonus?.ratePercent) || 10);
  const referralDepositMax = Math.max(1, Number(growth?.policy?.referralDepositBonus?.maxEligibleDeposits) || 10);
  const referralDepositStreakPts = Math.max(0, Number(growth?.policy?.referralDepositBonus?.streakPointsPerEligibleDeposit) || 5);
  const bonusExpiryDays = Math.max(1, Number(growth?.policy?.referralDepositBonus?.bonusExpiryDays) || 30);
  const bonusBalance = Math.max(0, Number(growth?.bonusWallet?.balance) || state.bonusBalance || 0);
  const bonusRolloverRemaining = Math.max(0, Number(growth?.bonusWallet?.rolloverRemaining) || state.bonusRolloverRemaining || 0);
  const bonusHistoryCount = Math.max(0, Number(growth?.referralDepositBonus?.activeCount) || 0);

  if (ui.growthPoints) ui.growthPoints.textContent = fmtWhole(points);
  if (ui.growthStreak) ui.growthStreak.textContent = fmtWhole(streak);
  if (ui.growthReferralCode) ui.growthReferralCode.textContent = myCode || "-";
  if (ui.growthReferralLink) ui.growthReferralLink.textContent = myLink || "-";
  if (ui.growthReferrals) ui.growthReferrals.textContent = fmtWhole(referrals);
  if (ui.growthCopyCodeBtn) ui.growthCopyCodeBtn.disabled = !myCode;
  if (ui.growthCopyLinkBtn) ui.growthCopyLinkBtn.disabled = !myLink;
  if (ui.growthShareBtn) ui.growthShareBtn.disabled = !myLink;
  if (ui.growthShareWhatsappBtn) ui.growthShareWhatsappBtn.disabled = !myLink;
  if (ui.growthShareTelegramBtn) ui.growthShareTelegramBtn.disabled = !myLink;
  if (ui.growthShareXBtn) ui.growthShareXBtn.disabled = !myLink;

  const canApplyReferral = !referredByCode;
  if (ui.growthApplyCode) {
    ui.growthApplyCode.disabled = !canApplyReferral;
    ui.growthApplyCode.placeholder = canApplyReferral
      ? "Enter referral code"
      : `Referral locked (${referredByCode})`;
    if (canApplyReferral && !ui.growthApplyCode.value) {
      const inviteCode = getReferralCodeFromUrl();
      if (inviteCode && inviteCode !== myCode) ui.growthApplyCode.value = inviteCode;
    }
  }
  if (ui.growthApplyBtn) ui.growthApplyBtn.disabled = !canApplyReferral;

  if (ui.growthClaimBtn) {
    ui.growthClaimBtn.disabled = !claimAvailable;
    ui.growthClaimBtn.textContent = claimAvailable ? "Claim Daily Reward" : "Daily Claimed";
  }
  if (ui.growthRedeemPoints) {
    ui.growthRedeemPoints.disabled = false;
    ui.growthRedeemPoints.placeholder = `Min ${fmtWhole(minRedeemPoints)} pts`;
    if (!ui.growthRedeemPoints.value) ui.growthRedeemPoints.value = String(minRedeemPoints);
  }
  if (ui.growthRedeemBtn) ui.growthRedeemBtn.disabled = points < minRedeemPoints;
  if (ui.growthRedeemHint) {
    ui.growthRedeemHint.textContent =
      `Redeem ${fmtWhole(pointsPerKes)} points = KES 1. Invite a friend: when they make their first valid deposit, you get ${fmtWhole(referrerQualifiedPts)} points and they get ${fmtWhole(refereeQualifiedPts)} points.`;
  }
  if (ui.growthBonusPending) ui.growthBonusPending.textContent = fmtMoney(bonusBalance);
  if (ui.growthBonusRollover) ui.growthBonusRollover.textContent = fmtMoney(bonusRolloverRemaining);
  if (ui.growthBonusClaimBtn) {
    ui.growthBonusClaimBtn.disabled = bonusHistoryCount <= 0;
    ui.growthBonusClaimBtn.textContent = bonusHistoryCount > 0
      ? `Claim Referral Bonus (${fmtWhole(bonusHistoryCount)})`
      : "Claim Referral Bonus";
  }
  renderGrowthBonusHistory(growth?.referralDepositBonus?.history);
  if (bonusBalance > 0) {
    setGrowthBonusStatus(
      `Bonus wallet active: ${fmtMoney(bonusBalance)}. Rollover left ${fmtMoney(bonusRolloverRemaining)} before profit unlock.`,
      "#8df4ba"
    );
  } else {
    setGrowthBonusStatus(
      `Claimable bonus rule: earn ${referralDepositRate.toFixed(2)}% of first ${fmtWhole(referralDepositMax)} deposits per referral (+${fmtWhole(referralDepositStreakPts)} points each). Bonus expires in ${fmtWhole(bonusExpiryDays)} days.`,
      "#93a7c5"
    );
  }
  if (ui.accountsBonusDot) ui.accountsBonusDot.hidden = bonusBalance <= 0 && bonusHistoryCount <= 0;

  if (ui.growthMissionClaim) ui.growthMissionClaim.textContent = `Daily claim: ${claimAvailable ? "pending" : "done"}`;
  if (ui.growthMissionBet) ui.growthMissionBet.textContent = `First bet today: ${firstBetDone ? "done" : "pending"}`;
  if (ui.growthMissionDeposit) ui.growthMissionDeposit.textContent = `First deposit today: ${firstDepositDone ? "done" : "pending"}`;
  renderGrowthBoard(growth.leaderboard);

  if (claimAvailable) {
    setGrowthStatus("Daily reward available. Claim now.", "#9ad9ff");
  } else if (referredByCode) {
    setGrowthStatus(`Referral linked with ${referredByCode}. Claimable bonus entries: ${fmtWhole(bonusHistoryCount)}.`, "#8df4ba");
  } else {
    setGrowthStatus("Referral code can only be applied once.");
  }
}

function applyGrowthProfile(profile, statusText = "", statusColor = "#8df4ba") {
  if (profile && typeof profile === "object") {
    state.growth = profile;
    if (Number.isFinite(Number(profile?.bonusWallet?.balance))) {
      state.bonusBalance = Number(profile.bonusWallet.balance);
    }
    if (Number.isFinite(Number(profile?.bonusWallet?.rolloverRemaining))) {
      state.bonusRolloverRemaining = Number(profile.bonusWallet.rolloverRemaining);
    }
  }
  renderGrowthProfile();
  if (statusText) setGrowthStatus(statusText, statusColor);
}

async function fetchGrowthProfile(opts = {}) {
  const silent = opts.silent !== false;
  if (!isAuthenticated()) {
    state.growth = null;
    renderGrowthProfile();
    return null;
  }
  if (isAccountRestricted()) {
    if (!silent) setGrowthStatus("Growth rewards are unavailable while your account is under review.", "#ffd38f");
    return null;
  }

  try {
    const data = await apiJson("/api/growth/profile", { retries: 2, retryDelayMs: 200 });
    if (data?.growth && typeof data.growth === "object") {
      state.growth = data.growth;
      if (Number.isFinite(Number(data.growth?.bonusWallet?.balance))) {
        state.bonusBalance = Number(data.growth.bonusWallet.balance);
      }
      if (Number.isFinite(Number(data.growth?.bonusWallet?.rolloverRemaining))) {
        state.bonusRolloverRemaining = Number(data.growth.bonusWallet.rolloverRemaining);
      }
      renderGrowthProfile();
      return data.growth;
    }
  } catch (err) {
    if (!silent) setGrowthStatus(err.message || "Growth sync failed.", "#ffb3b3");
  }

  return null;
}

async function claimDailyReward() {
  if (!requireAccountActive("Daily reward")) {
    setGrowthStatus("Account restricted. You can only report an issue right now.", "#ffd38f");
    return;
  }
  if (!isAuthenticated()) {
    setGrowthStatus("Login to claim rewards.", "#ffb3b3");
    return;
  }
  if (ui.growthClaimBtn) ui.growthClaimBtn.disabled = true;
  setGrowthStatus("Claiming daily reward...", "#9ad9ff");
  try {
    const data = await apiJson("/api/growth/claim-daily", {
      method: "POST",
      body: {},
    });
    const growth = data?.claim?.growth || data?.growth || null;
    const pointsAwarded = Number(data?.claim?.pointsAwarded || 0);
    if (growth && typeof growth === "object") {
      applyGrowthProfile(growth, `Daily reward claimed: +${fmtWhole(pointsAwarded)} points.`, "#8df4ba");
    } else {
      setGrowthStatus("Daily reward claimed.", "#8df4ba");
      await fetchGrowthProfile();
    }
  } catch (err) {
    renderGrowthProfile();
    setGrowthStatus(err.message || "Daily claim failed.", "#ffb3b3");
  }
}

async function applyReferralCode() {
  if (!requireAccountActive("Referral actions")) {
    setGrowthStatus("Account restricted. Referral actions are paused for this account.", "#ffd38f");
    return;
  }
  if (!isAuthenticated()) {
    setGrowthStatus("Login to apply a referral code.", "#ffb3b3");
    return;
  }

  const code = String(ui.growthApplyCode?.value || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length < 6) {
    setGrowthStatus("Enter a valid referral code.", "#ffb3b3");
    return;
  }

  if (ui.growthApplyBtn) ui.growthApplyBtn.disabled = true;
  setGrowthStatus("Applying referral code...", "#9ad9ff");
  try {
    const data = await apiJson("/api/growth/apply-referral", {
      method: "POST",
      body: { code },
    });
    if (data?.growth && typeof data.growth === "object") {
      state.growth = data.growth;
      renderGrowthProfile();
    } else {
      await fetchGrowthProfile();
    }
    if (ui.growthApplyCode) ui.growthApplyCode.value = "";
    setGrowthStatus(`Referral code ${code} applied.`, "#8df4ba");
  } catch (err) {
    renderGrowthProfile();
    setGrowthStatus(err.message || "Referral apply failed.", "#ffb3b3");
  }
}

async function redeemGrowthPoints() {
  if (!requireAccountActive("Points redeem")) {
    setGrowthStatus("Account restricted. You can only report an issue right now.", "#ffd38f");
    return;
  }
  if (!isAuthenticated()) {
    setGrowthStatus("Login to redeem points.", "#ffb3b3");
    return;
  }
  const points = Math.floor(Number(ui.growthRedeemPoints?.value || 0));
  if (!Number.isFinite(points) || points <= 0) {
    setGrowthStatus("Enter points to redeem.", "#ffb3b3");
    return;
  }
  if (ui.growthRedeemBtn) ui.growthRedeemBtn.disabled = true;
  setGrowthStatus("Redeeming points...", "#9ad9ff");
  try {
    const data = await apiJson("/api/growth/redeem-points", {
      method: "POST",
      body: { points },
    });
    const credited = Number(data?.redeem?.creditedAmount || 0);
    const pointsUsed = Number(data?.redeem?.pointsUsed || 0);
    const newBalance = Number(data?.wallet?.balance);
    if (Number.isFinite(newBalance)) {
      state.realBalance = newBalance;
      if (state.gameMode === "real") state.balance = newBalance;
    }
    const newBonusBalance = Number(data?.wallet?.bonusBalance);
    if (Number.isFinite(newBonusBalance)) state.bonusBalance = newBonusBalance;
    const newBonusRollover = Number(data?.wallet?.bonusRolloverRemaining);
    if (Number.isFinite(newBonusRollover)) state.bonusRolloverRemaining = newBonusRollover;
    const growth = data?.redeem?.growth || data?.growth || null;
    if (growth && typeof growth === "object") {
      state.growth = growth;
    } else {
      await fetchGrowthProfile({ silent: true });
    }
    renderGrowthProfile();
    updateUi();
    saveState();
    setGrowthStatus(`Redeemed ${fmtWhole(pointsUsed)} points for ${fmtMoney(credited)}.`, "#8df4ba");
  } catch (err) {
    renderGrowthProfile();
    setGrowthStatus(err.message || "Redeem failed.", "#ffb3b3");
  } finally {
    if (ui.growthRedeemBtn) ui.growthRedeemBtn.disabled = false;
  }
}

async function claimReferralWithdrawBonus() {
  if (!requireAccountActive("Bonus claim")) {
    setGrowthBonusStatus("Account restricted. You can only report an issue right now.", "#ffd38f");
    return null;
  }
  if (!isAuthenticated()) {
    setGrowthBonusStatus("Login to claim referral bonuses.", "#ffb3b3");
    return null;
  }
  const previousRollover = Math.max(0, Number(state.bonusRolloverRemaining || 0));
  if (ui.growthBonusClaimBtn) ui.growthBonusClaimBtn.disabled = true;
  setGrowthBonusStatus("Claiming referral bonus...", "#9ad9ff");
  try {
    const data = await apiJson("/api/growth/referral-withdraw-bonus/claim", {
      method: "POST",
      body: {},
    });
    const amount = Number(data?.claim?.amount || 0);
    const claimCount = Number(data?.claim?.count || 0);
    const newBonusBalance = Number(data?.wallet?.bonusBalance);
    if (Number.isFinite(newBonusBalance)) state.bonusBalance = newBonusBalance;
    const newBonusRollover = Number(data?.wallet?.bonusRolloverRemaining);
    if (Number.isFinite(newBonusRollover)) state.bonusRolloverRemaining = newBonusRollover;
    const growth = data?.claim?.growth || data?.growth || null;
    if (growth && typeof growth === "object") {
      state.growth = growth;
    } else {
      await fetchGrowthProfile({ silent: true });
    }
    renderGrowthProfile();
    updateUi();
    saveState();
    setGrowthBonusStatus(
      `Claimed ${fmtMoney(amount)} from ${fmtWhole(claimCount)} referral bonus entr${claimCount === 1 ? "y" : "ies"}.`,
      "#8df4ba"
    );
    const rolloverAfter = Number.isFinite(newBonusRollover) ? Math.max(0, newBonusRollover) : previousRollover;
    return {
      ok: true,
      amount,
      count: claimCount,
      rolloverAdded: round2(Math.max(0, rolloverAfter - previousRollover)),
    };
  } catch (err) {
    renderGrowthProfile();
    setGrowthBonusStatus(err.message || "Referral bonus claim failed.", "#ffb3b3");
    throw err;
  } finally {
    if (ui.growthBonusClaimBtn) ui.growthBonusClaimBtn.disabled = false;
  }
}

function openReferralClaimModal() {
  const snapshot = getClaimableReferralBonusSnapshot();
  if (snapshot.activeCount <= 0 || snapshot.activeAmount <= 0) {
    setGrowthBonusStatus("No referral bonus available to claim yet.", "#ffb3b3");
    return;
  }
  renderReferralClaimModal("confirm");
  setReferralClaimModalOpen(true);
}

function closeReferralClaimModal() {
  setReferralClaimModalOpen(false);
}

async function confirmReferralClaimFromModal() {
  const snapshot = getClaimableReferralBonusSnapshot();
  if (snapshot.activeCount <= 0 || snapshot.activeAmount <= 0) {
    setGrowthBonusStatus("No referral bonus available to claim yet.", "#ffb3b3");
    closeReferralClaimModal();
    return;
  }
  renderReferralClaimModal("processing");
  try {
    const result = await claimReferralWithdrawBonus();
    renderReferralClaimModal("success", {
      count: result?.count || snapshot.activeCount,
      amount: result?.amount || snapshot.activeAmount,
      rollover: result?.rolloverAdded || snapshot.rolloverAdd,
    });
  } catch {
    closeReferralClaimModal();
  }
}

function normalizeMpesaPhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  return null;
}

function promptDepositForShortfall(amountNeeded) {
  const minTopUp = Math.max(MIN_DEPOSIT_KES, Math.ceil(amountNeeded));
  if (ui.depositAmount) ui.depositAmount.value = String(minTopUp);
  if (ui.depositAmount) ui.depositAmount.focus();
  setDepositStatus(`Insufficient balance. Deposit at least ${fmtMoney(minTopUp)}.`, "#ffb3b3");
}

async function handleDeposit() {
  if (!requireAccountActive("Deposits")) return;
  if (state.depositProcessing) return;
  if (state.gameMode === "real" && !isAuthenticated()) {
    setDepositStatus("Switch to Real mode and login to deposit.", "#ffb3b3");
    return;
  }

  const raw = String(ui.depositAmount?.value ?? "").trim();
  const amount = Number(raw);
  if (!raw || !Number.isFinite(amount) || amount < MIN_DEPOSIT_KES) {
    setDepositStatus(`Minimum deposit is KES ${MIN_DEPOSIT_KES}.`, "#ffb3b3");
    return;
  }

  const rounded = Math.round(amount);
  if (rounded < MIN_DEPOSIT_KES) {
    setDepositStatus(`Minimum deposit is KES ${MIN_DEPOSIT_KES}.`, "#ffb3b3");
    return;
  }

  if (state.gameMode === "real") {
    try {
      setDepositProcessing(true);
      setDepositStatus(`Processing deposit of ${fmtMoney(rounded)}...`, "#9ad9ff");
      const result = await apiJson("/api/wallet/deposit", {
        method: "POST",
        body: { amount: rounded },
      });
      const newBalance = Number(result?.wallet?.balance);
      if (Number.isFinite(newBalance)) {
        state.realBalance = newBalance;
        if (state.gameMode === "real") state.balance = newBalance;
      }
      const newBonusBalance = Number(result?.wallet?.bonusBalance);
      if (Number.isFinite(newBonusBalance)) state.bonusBalance = newBonusBalance;
      const newBonusRollover = Number(result?.wallet?.bonusRolloverRemaining);
      if (Number.isFinite(newBonusRollover)) state.bonusRolloverRemaining = newBonusRollover;
      await loadWalletActivity();
      if (result?.wallet?.growth && typeof result.wallet.growth === "object") {
        state.growth = result.wallet.growth;
        renderGrowthProfile();
      }
      const referralBonus = result?.wallet?.referralQualifiedAwarded
        ? " Referral bonus unlocked: both inviter and invited user earned points."
        : "";
      setDepositStatus(`Deposit confirmed: ${fmtMoney(rounded)} added.${referralBonus}`, "#8df4ba");
      setTimeout(() => setDepositStatus(`Minimum deposit is KES ${MIN_DEPOSIT_KES}.`), 3200);
      if (ui.depositAmount) ui.depositAmount.value = String(MIN_DEPOSIT_KES);
      setDepositProcessing(false);
      saveState();
      updateUi();
      return;
    } catch (err) {
      setDepositProcessing(false);
      setDepositStatus(err.message || "Deposit failed.", "#ffb3b3");
      setTimeout(() => setDepositStatus(`Minimum deposit is KES ${MIN_DEPOSIT_KES}.`), 3200);
      return;
    }
  }

  const depositMode = state.gameMode;
  setDepositProcessing(true);
  setDepositStatus(`Processing deposit of ${fmtMoney(rounded)}...`, "#9ad9ff");
  setTimeout(() => {
    if (depositMode === "real") {
      state.realBalance = Number((state.realBalance + rounded).toFixed(2));
      if (state.gameMode === "real") state.balance = state.realBalance;
    } else {
      state.demoBalance = Number((state.demoBalance + rounded).toFixed(2));
      if (state.gameMode === "demo") state.balance = state.demoBalance;
    }

    const note = depositMode === "real" ? "wallet top-up" : "demo top-up";
    setDepositStatus(`${depositMode === "real" ? "Deposit" : "Demo top-up"} confirmed: ${fmtMoney(rounded)} added.`, "#8df4ba");
    setTimeout(() => setDepositStatus(`Minimum deposit is KES ${MIN_DEPOSIT_KES}.`), 3200);
    addAccountActivity("deposit", rounded, note);
    if (ui.depositAmount) ui.depositAmount.value = String(MIN_DEPOSIT_KES);
    setDepositProcessing(false);
    saveState();
    updateUi();
  }, 850);
}

async function processWithdraw(amountRaw, setStatus) {
  if (!requireAccountActive("Withdrawals")) return false;
  if (state.gameMode !== "real" || !isAuthenticated()) {
    setStatus("Switch to Real mode and login to withdraw.", "#ffb3b3");
    return false;
  }

  const amount = Number(amountRaw);
  const normalizedPhone = normalizeMpesaPhone(state.currentUser);

  if (!Number.isFinite(amount) || amount < MIN_WITHDRAW_KES) {
    setStatus(`Minimum withdrawal is KES ${MIN_WITHDRAW_KES}.`, "#ffb3b3");
    return false;
  }

  if (!normalizedPhone) {
    setStatus("Enter a valid M-Pesa number (07... or 2547...).", "#ffb3b3");
    return false;
  }

  const payout = Number(amount.toFixed(2));
  const tax = Number((payout * WITHDRAW_TAX_RATE).toFixed(2));
  const netPayout = Number((payout - tax).toFixed(2));
  const confirmed = await promptWithdrawConfirmation({
    payout,
    tax,
    netPayout,
    phone: normalizedPhone,
  });
  if (!confirmed) {
    setStatus("Withdrawal canceled.", "#9ad9ff");
    setTimeout(() => {
      setWithdrawStatus(`Minimum withdrawal is KES ${MIN_WITHDRAW_KES}. Sent to your registered number.`);
      setAccountWithdrawStatus(`Minimum withdrawal is KES ${MIN_WITHDRAW_KES}. Sent to your registered number.`);
    }, 1800);
    return false;
  }

  try {
    const result = await apiJson("/api/wallet/withdraw", {
      method: "POST",
      body: {
        amount: payout,
      },
    });
    const payoutPhone = normalizeMpesaPhone(result?.withdrawal?.phone) || normalizedPhone;

    const newBalance = Number(result?.wallet?.balance);
    if (Number.isFinite(newBalance)) {
      state.realBalance = newBalance;
      if (state.gameMode === "real") state.balance = newBalance;
    }
    const newBonusBalance = Number(result?.wallet?.bonusBalance);
    if (Number.isFinite(newBonusBalance)) state.bonusBalance = newBonusBalance;
    const newBonusRollover = Number(result?.wallet?.bonusRolloverRemaining);
    if (Number.isFinite(newBonusRollover)) state.bonusRolloverRemaining = newBonusRollover;

    await loadWalletActivity();
    setStatus(
      `Withdrawal requested ${fmtMoney(payout)} to ${payoutPhone}. Service fee ${fmtMoney(tax)} (7.0%) deducted; amount to receive ${fmtMoney(netPayout)}.`,
      "#8df4ba"
    );
    setTimeout(() => {
      setWithdrawStatus(`Minimum withdrawal is KES ${MIN_WITHDRAW_KES}. Sent to your registered number.`);
      setAccountWithdrawStatus(`Minimum withdrawal is KES ${MIN_WITHDRAW_KES}. Sent to your registered number.`);
    }, 3400);
    showWithdrawModalLoading();
    if (withdrawModalTimer) clearTimeout(withdrawModalTimer);
    withdrawModalTimer = setTimeout(() => {
      const msg = `${fmtMoney(netPayout)} to ${payoutPhone} has been submitted after ${fmtMoney(tax)} service fee deduction.`;
      showWithdrawModalResult(msg);
      withdrawModalTimer = null;
    }, 950);
    saveState();
    updateUi();
    return true;
  } catch (err) {
    const message = err.message || "Withdrawal failed.";
    setStatus(message, "#ffb3b3");
    setTimeout(() => {
      setWithdrawStatus(`Minimum withdrawal is KES ${MIN_WITHDRAW_KES}. Sent to your registered number.`);
      setAccountWithdrawStatus(`Minimum withdrawal is KES ${MIN_WITHDRAW_KES}. Sent to your registered number.`);
    }, 3400);
    if (/insufficient/i.test(message)) {
      promptDepositForShortfall(payout);
    }
    return false;
  }
}

async function handleWithdrawMpesa() {
  const mirrorStatus = (text, color) => {
    setWithdrawStatus(text, color);
    setAccountWithdrawStatus(text, color);
  };
  const success = await processWithdraw(ui.withdrawAmount?.value, mirrorStatus);
  if (!success) return;
}

async function handleAccountPanelWithdraw() {
  const mirrorStatus = (text, color) => {
    setAccountWithdrawStatus(text, color);
    setWithdrawStatus(text, color);
  };
  const success = await processWithdraw(ui.accountWithdrawAmount?.value, mirrorStatus);
  if (!success) return;
}

async function handleFeedbackSubmit() {
  if (!ui.feedbackMessage || !ui.feedbackType) return;
  const message = String(ui.feedbackMessage.value || "").trim();
  const categoryRaw = String(ui.feedbackType.value || "general").trim().toLowerCase();
  const contactRaw = String(ui.feedbackContact?.value || "").trim();
  const allowedCategories = new Set(["general", "bug", "deposit", "withdraw", "gameplay"]);
  const category = allowedCategories.has(categoryRaw) ? categoryRaw : "general";

  if (message.length < 8) {
    if (ui.feedbackStatus) ui.feedbackStatus.textContent = "Please enter at least 8 characters.";
    return;
  }
  if (message.length > 700) {
    if (ui.feedbackStatus) ui.feedbackStatus.textContent = "Feedback is too long. Keep it under 700 characters.";
    return;
  }

  let contactPhone = null;
  if (contactRaw) {
    contactPhone = normalizeMpesaPhone(contactRaw);
    if (!contactPhone) {
      if (ui.feedbackStatus) ui.feedbackStatus.textContent = "Optional phone must be valid (07... or 2547...).";
      return;
    }
  }

  if (ui.feedbackSendBtn) ui.feedbackSendBtn.disabled = true;
  if (ui.feedbackStatus) ui.feedbackStatus.textContent = "Sending feedback...";
  try {
    await apiJson("/api/feedback", {
      method: "POST",
      body: {
        category,
        message,
        contactPhone: contactPhone || undefined,
        page: window.location.pathname,
      },
    });
    if (ui.feedbackMessage) ui.feedbackMessage.value = "";
    if (ui.feedbackContact) ui.feedbackContact.value = "";
    if (ui.feedbackType) ui.feedbackType.value = "general";
    if (ui.feedbackStatus) ui.feedbackStatus.textContent = "Message sent. Support will review it.";
    await fetchMySupportRequests({ silent: true });
  } catch (err) {
    if (ui.feedbackStatus) ui.feedbackStatus.textContent = err?.message || "Failed to send feedback.";
  } finally {
    if (ui.feedbackSendBtn) ui.feedbackSendBtn.disabled = false;
  }
}

function renderMySupportRequests() {
  if (!ui.feedbackRequests) return;
  ui.feedbackRequests.innerHTML = "";
  const rows = Array.isArray(state.supportRequests) ? state.supportRequests : [];
  if (ui.feedbackClearBtn) ui.feedbackClearBtn.disabled = !isAuthenticated() || rows.length === 0;

  if (!isAuthenticated()) {
    const empty = document.createElement("p");
    empty.className = "activity-item";
    empty.textContent = "Login to track your support requests.";
    ui.feedbackRequests.appendChild(empty);
    return;
  }

  if (!rows.length) {
    const empty = document.createElement("p");
    empty.className = "activity-item";
    empty.textContent = "No requests yet. Send a message above to reach support.";
    ui.feedbackRequests.appendChild(empty);
    return;
  }

  rows.slice(0, 40).forEach((row) => {
    const wrap = document.createElement("div");
    wrap.className = "activity-item support-request-item";

    const top = document.createElement("div");
    top.className = "support-request-top";

    const status = document.createElement("span");
    const isResolved = String(row?.status || "open") === "resolved";
    status.className = `support-request-status ${isResolved ? "is-resolved" : "is-open"}`;
    status.textContent = isResolved ? "reviewed" : "new";

    const time = document.createElement("span");
    time.className = "tiny";
    time.textContent = formatActivityTime(row?.createdAt || Date.now());

    top.append(status, time);

    const message = document.createElement("div");
    message.className = "support-request-text";
    message.textContent = String(row?.message || "");

    wrap.append(top, message);

    const adminNote = String(row?.adminNote || "").trim();
    if (adminNote) {
      const note = document.createElement("div");
      note.className = "support-request-note";
      note.textContent = `Team update: ${adminNote}`;
      wrap.append(note);
    }

    ui.feedbackRequests.appendChild(wrap);
  });
}

async function fetchMySupportRequests(opts = {}) {
  const silent = opts.silent !== false;
  if (!isAuthenticated()) {
    state.supportRequests = [];
    renderMySupportRequests();
    return null;
  }
  try {
    const data = await apiJson("/api/feedback/mine?limit=80", { retries: 1, retryDelayMs: 220 });
    state.supportRequests = Array.isArray(data?.feedback) ? data.feedback : [];
    renderMySupportRequests();
    return state.supportRequests;
  } catch (err) {
    if (!silent && ui.feedbackStatus) {
      ui.feedbackStatus.textContent = err?.message || "Support sync failed.";
    }
    return null;
  }
}

async function clearMySupportRequests() {
  if (!isAuthenticated()) {
    if (ui.feedbackStatus) ui.feedbackStatus.textContent = "Login required to clear support history.";
    return;
  }
  if (ui.feedbackClearBtn) ui.feedbackClearBtn.disabled = true;
  if (ui.feedbackStatus) ui.feedbackStatus.textContent = "Deleting support history...";
  try {
    const result = await apiJson("/api/feedback/mine/clear", { method: "POST" });
    state.supportRequests = [];
    renderMySupportRequests();
    if (ui.feedbackStatus) {
      const removed = Math.max(0, Number(result?.removed) || 0);
      ui.feedbackStatus.textContent = removed
        ? `Deleted ${fmtWhole(removed)} support request(s).`
        : "Support history already empty.";
    }
  } catch (err) {
    if (ui.feedbackStatus) ui.feedbackStatus.textContent = err?.message || "Could not clear support history.";
  } finally {
    if (ui.feedbackClearBtn) ui.feedbackClearBtn.disabled = false;
  }
}

function easeValue(current, target, dt, speed = 9) {
  return current + (target - current) * (1 - Math.exp(-speed * dt));
}

function readBetForm(slot) {
  const rawAmount = Number(ui.slots[slot].amountInput.value);
  const amount = sanitizeBetAmount(rawAmount);
  if (Number.isFinite(amount)) ui.slots[slot].amountInput.value = String(amount);
  const autoBet = ui.slots[slot].autoBet.checked;
  const autoEnabled = CASHOUT_ENABLED && ui.slots[slot].autoEnabled.checked;
  const autoAt = Number(ui.slots[slot].autoAt.value);
  return { amount, rawAmount, autoBet, autoEnabled, autoAt };
}

function queueBetForNextRound(slot, opts = {}) {
  if (!requireAccountActive("Bet placement")) return false;
  const silent = opts.silent === true;
  const source = opts.source || "manual";
  const bet = state.bets[slot];
  if (state.bettingPaused) {
    if (!silent) {
      const reason = state.pauseReason || "Betting is paused for safety.";
      ui.message.innerHTML = `<span class="bad">${reason}</span>`;
    }
    updateRiskPauseBanner();
    return false;
  }
  if (bet.pendingNext) {
    if (!silent) ui.message.innerHTML = '<span class="bad">A pending next-round bet already exists for this slot.</span>';
    return false;
  }

  const form = opts.betData || readBetForm(slot);
  const amount = sanitizeBetAmount(Number(form.amount));
  const rawAmount = Number(form.rawAmount ?? form.amount);
  const autoBet = Boolean(form.autoBet);
  const autoEnabled = CASHOUT_ENABLED && Boolean(form.autoEnabled);
  const autoAt = Number(form.autoAt);
  if (!Number.isFinite(amount) || amount <= 0) {
    if (!silent) ui.message.innerHTML = '<span class="bad">Invalid amount.</span>';
    return false;
  }
  if (rawAmount > MAX_BET_PER_SLOT) {
    if (!silent) ui.message.innerHTML = `<span class="bad">Maximum bet per slot is ${fmtMoney(MAX_BET_PER_SLOT)}.</span>`;
    return false;
  }

  if (autoEnabled && (!Number.isFinite(autoAt) || autoAt < 1.01)) {
    if (!silent) ui.message.innerHTML = '<span class="bad">Auto cashout must be >= 1.01x.</span>';
    return false;
  }

  bet.pendingNext = {
    amount,
    autoBet,
    autoEnabled,
    autoAt,
    source,
  };

  updateBetStatus(
    slot,
    `Pending ${fmtMoney(amount)} for next round${autoEnabled ? ` / cash@${fmtMult(autoAt)}` : ""}`,
    "#ffc95a"
  );
  animateBetCard(slot, "neutral");
  if (!silent) ui.message.textContent = `Bet ${slot === 0 ? "A" : "B"} queued. It will be accepted after crash.`;

  saveState();
  updateUi();
  return true;
}

function updateActionButton(slot) {
  const bet = state.bets[slot];
  const btn = ui.slots[slot].betBtn;
  if (!btn) return;
  if (isAccountRestricted()) {
    btn.className = "btn ghost";
    btn.textContent = "Account Restricted";
    btn.disabled = true;
    return;
  }

  if (state.status === "running" && bet.placed && !bet.cashedOut && bet.remaining <= 0) {
    bet.placed = false;
    bet.serverBetId = null;
  }

  if (bet.pendingNext) {
    if (state.status === "running") {
      btn.className = "btn ghost";
      btn.textContent = "Cancel Pending";
      btn.disabled = false;
      return;
    }
    btn.className = "btn ghost";
    btn.textContent = "Pending Next";
    btn.disabled = true;
    return;
  }

  if (!bet.placed) {
    if (state.bettingPaused) {
      btn.className = "btn ghost";
      btn.textContent = "Betting Paused";
      btn.disabled = true;
      return;
    }
    btn.className = "btn primary";
    btn.textContent = state.status === "running"
      ? `Queue Bet ${slot === 0 ? "A" : "B"}`
      : `Place Bet ${slot === 0 ? "A" : "B"}`;
    btn.disabled = !["waiting", "running"].includes(state.status);
    return;
  }

  if (state.status === "waiting" && !bet.cashedOut) {
    btn.className = "btn ghost";
    btn.textContent = "Cancel Bet";
    btn.disabled = false;
    return;
  }

  if (state.status === "running" && !bet.cashedOut && bet.remaining > 0) {
    const livePayout = bet.remaining * state.multiplier;
    btn.className = "btn accent";
    btn.textContent = `Cash Out ${fmtMoney(livePayout)}`;
    btn.disabled = false;
    return;
  }

  if (bet.cashedOut) {
    btn.className = "btn ghost";
    btn.textContent = `Cashed ${fmtMoney(bet.payout)}`;
    btn.disabled = true;
    return;
  }

  btn.className = "btn ghost";
  btn.textContent = "Round Ended";
  btn.disabled = true;
}

function saveState() {
  syncActiveWallet();
  persistCurrentUserAccount();
  const payload = {
    balance: state.balance,
    gameMode: state.gameMode,
    demoBalance: state.demoBalance,
    realBalance: state.realBalance,
    history: state.history,
    accountActivity: state.accountActivity,
    accountActivityFilter: state.accountActivityFilter,
    musicMuted: state.musicMuted,
    houseEdgePercent: state.houseEdgePercent,
    betPrefs: state.bets.map((b) => ({
      amount: b.amount,
      autoBet: b.autoBet,
      autoEnabled: b.autoEnabled,
      autoAt: b.autoAt,
    })),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    if (typeof s.demoBalance === "number") state.demoBalance = Math.max(1000, s.demoBalance);
    if (typeof s.balance === "number") {
      const fallback = Math.max(1000, s.balance);
      if (typeof s.demoBalance !== "number") state.demoBalance = fallback;
    }
    if (typeof s.gameMode === "string" && (s.gameMode === "demo" || s.gameMode === "real")) {
      state.gameMode = s.gameMode;
    }
    if (Array.isArray(s.history)) {
      state.history = s.history
        .filter((x) => typeof x === "number" && Number.isFinite(x))
        .map((x) => Number(x.toFixed(2)))
        .filter((x) => x >= 1 && x <= 250)
        .slice(0, MAX_CRASH_HISTORY_ITEMS);
    }
    if (Array.isArray(s.accountActivity)) {
      state.accountActivity = s.accountActivity
        .filter((x) => x && (x.type === "deposit" || x.type === "withdraw") && typeof x.amount === "number" && typeof x.at === "number")
        .slice(0, 60);
    }
    if (typeof s.accountActivityFilter === "string") {
      state.accountActivityFilter = ["all", "deposit", "withdraw"].includes(s.accountActivityFilter)
        ? s.accountActivityFilter
        : "all";
    }
    if (typeof s.musicMuted === "boolean") state.musicMuted = s.musicMuted;
    if (typeof s.houseEdgePercent === "number") state.houseEdgePercent = clamp(s.houseEdgePercent, 0, 20);
    if (Array.isArray(s.betPrefs)) {
      s.betPrefs.slice(0, state.bets.length).forEach((pref, i) => {
        if (!pref || typeof pref !== "object") return;
        if (typeof pref.amount === "number" && pref.amount > 0) state.bets[i].amount = sanitizeBetAmount(pref.amount);
        if (typeof pref.autoBet === "boolean") state.bets[i].autoBet = pref.autoBet;
        if (typeof pref.autoEnabled === "boolean") state.bets[i].autoEnabled = pref.autoEnabled;
        if (typeof pref.autoAt === "number" && pref.autoAt >= 1.01) state.bets[i].autoAt = pref.autoAt;
      });
    }
  } catch {
    // ignore bad local data
  }
}

function setCrashHistoryModalOpen(open) {
  const isOpen = !!open;
  document.body.classList.toggle("crash-history-open", isOpen);
  if (ui.crashHistoryModal) {
    ui.crashHistoryModal.setAttribute("aria-hidden", isOpen ? "false" : "true");
  }
  if (isOpen) {
    state.crashHistoryVisibleCount = Math.max(
      CRASH_HISTORY_MODAL_PAGE_SIZE,
      Number(state.crashHistoryVisibleCount || CRASH_HISTORY_MODAL_PAGE_SIZE)
    );
    renderCrashHistoryModal();
  }
}

function renderCrashHistoryModal() {
  if (!ui.crashHistoryList || !ui.crashHistorySummary || !ui.crashHistoryLoadMoreBtn) return;
  const total = state.history.length;
  const visibleCount = Math.max(
    CRASH_HISTORY_MODAL_PAGE_SIZE,
    Math.min(total, Number(state.crashHistoryVisibleCount || CRASH_HISTORY_MODAL_PAGE_SIZE))
  );
  const visibleRows = state.history.slice(0, visibleCount);

  ui.crashHistoryList.innerHTML = "";
  if (!visibleRows.length) {
    const empty = document.createElement("p");
    empty.className = "tiny";
    empty.textContent = "No crash rounds recorded yet.";
    ui.crashHistoryList.appendChild(empty);
    ui.crashHistorySummary.textContent = "No rounds recorded yet.";
    ui.crashHistoryLoadMoreBtn.disabled = true;
    return;
  }

  visibleRows.forEach((value, idx) => {
    const row = document.createElement("div");
    row.className = "crash-history-item";
    if (value < 2) row.classList.add("low");
    else if (value < 10) row.classList.add("mid");
    else row.classList.add("high");

    const slot = document.createElement("span");
    slot.className = "slot";
    slot.textContent = `Latest #${idx + 1}`;

    const mult = document.createElement("strong");
    mult.textContent = fmtMult(value);

    row.append(slot, mult);
    ui.crashHistoryList.appendChild(row);
  });

  ui.crashHistorySummary.textContent = `Showing ${fmtWhole(visibleRows.length)} of ${fmtWhole(total)} recorded crashes.`;
  ui.crashHistoryLoadMoreBtn.disabled = visibleRows.length >= total;
}

function openCrashHistoryModal() {
  setCrashHistoryModalOpen(true);
}

function closeCrashHistoryModal() {
  setCrashHistoryModalOpen(false);
}

function loadMoreCrashHistory() {
  const total = state.history.length;
  state.crashHistoryVisibleCount = Math.min(
    total,
    Number(state.crashHistoryVisibleCount || CRASH_HISTORY_MODAL_PAGE_SIZE) + CRASH_HISTORY_MODAL_PAGE_SIZE
  );
  renderCrashHistoryModal();
}

function renderCrashHistory(highlightLatest = false) {
  if (ui.crashList) {
    ui.crashList.innerHTML = "";
    state.history.slice(0, CRASH_HISTORY_PREVIEW_COUNT).forEach((v, idx) => {
      const chip = document.createElement("span");
      chip.className = "chip";
      if (v < 2) chip.classList.add("low");
      else if (v < 10) chip.classList.add("mid");
      else chip.classList.add("high");
      if (highlightLatest && idx === 0) chip.classList.add("chip-new");
      chip.textContent = fmtMult(v);
      ui.crashList.appendChild(chip);
    });
  }

  if (ui.historyText) {
    const preview = state.history.slice(0, CRASH_HISTORY_PREVIEW_COUNT);
    ui.historyText.textContent = preview.length
      ? `Recent: ${preview.map((m) => fmtMult(m)).join("  ")}`
      : "Recent: none";
  }
  if (ui.openCrashHistoryBtn) {
    ui.openCrashHistoryBtn.textContent = `History (${fmtWhole(state.history.length)})`;
  }
  if (document.body.classList.contains("crash-history-open")) {
    renderCrashHistoryModal();
  }
}

function addCrashHistory(v) {
  state.history.unshift(v);
  state.history = state.history.slice(0, MAX_CRASH_HISTORY_ITEMS);
  state.tickerValues.unshift(v);
  state.tickerValues = state.tickerValues.slice(0, 26);
  renderCrashHistory(true);
  renderTicker();
}

function resetFakeRound() {
  state.fake.queue = [];
  state.fake.payoutLive = 0;
  state.fake.settledCashPlayers = 0;
  state.fake.settledLossPlayers = 0;

  const previousOnline = state.fake.onlinePlayers || randInt(220, MAX_ONLINE_PLAYERS);
  const onlinePlayers = clamp(previousOnline + randInt(-10, 14), MIN_ONLINE_PLAYERS, MAX_ONLINE_PLAYERS);
  const roundCap = Math.max(120, maxInRoundForOnline(onlinePlayers));
  const roundFloor = Math.max(120, Math.floor(onlinePlayers * 0.42));
  const roundPlayersTarget = randInt(roundFloor, Math.max(roundFloor, roundCap));
  const roundPlayersStart = randInt(
    Math.max(40, Math.floor(roundPlayersTarget * 0.56)),
    Math.max(52, Math.floor(roundPlayersTarget * 0.76))
  );

  state.fake.onlinePlayers = onlinePlayers;
  state.fake.roundPlayersStart = roundPlayersStart;
  state.fake.roundPlayersTarget = roundPlayersTarget;
  state.fake.roundPlayers = roundPlayersStart;
  state.fake.nextOnlineShiftAt = performance.now() + randInt(450, 1250);
  state.fake.lastOnlineUpdateAt = performance.now();

  const sample = clamp(roundPlayersTarget, 180, 520);
  const crashTime = Math.log(Math.max(state.crashAt, 1.01)) / GROWTH_RATE;
  let pool = 0;

  for (let i = 0; i < sample; i += 1) {
    const wager = sampleRealisticWager();
    pool += wager;

    const autoAt = sampleCashoutTargetMult();
    const name = randomPulseId();

    if (autoAt < state.crashAt) {
      state.fake.queue.push({
        atSec: Math.log(autoAt) / GROWTH_RATE,
        kind: "cash",
        name,
        payout: wager * autoAt,
        wager,
        m: autoAt,
      });
    } else {
      state.fake.queue.push({
        atSec: crashTime + Math.random() * 0.3,
        kind: "loss",
        name,
        payout: 0,
        wager,
        m: 0,
      });
    }
  }

  const scale = roundPlayersTarget / sample;
  const poolTotalTarget = Number((pool * scale).toFixed(2));
  const startRatio = roundPlayersTarget > 0 ? roundPlayersStart / roundPlayersTarget : 0;
  const poolTotalStart = Number((poolTotalTarget * clamp(startRatio * 0.94, 0.18, 0.86)).toFixed(2));
  state.fake.poolTotalTarget = poolTotalTarget;
  state.fake.poolTotalStart = poolTotalStart;
  state.fake.poolTotal = poolTotalStart;
  state.fake.queue.forEach((e) => {
    e.wager *= scale;
    e.payout *= scale;
    e.players = scale;
  });
  state.fake.queue.sort((a, b) => a.atSec - b.atSec);

}

function updateLiveOnlinePopulation(ts) {
  if (!state.fake.nextOnlineShiftAt) {
    state.fake.nextOnlineShiftAt = ts + randInt(450, 1250);
    state.fake.lastOnlineUpdateAt = ts;
    return;
  }
  if (ts < state.fake.nextOnlineShiftAt) return;

  let delta = 0;
  if (state.status === "waiting") delta = randInt(-2, 8);
  else if (state.status === "running") delta = randInt(-6, 5);
  else delta = randInt(-10, 3);

  let nextOnline = clamp(state.fake.onlinePlayers + delta, MIN_ONLINE_PLAYERS, MAX_ONLINE_PLAYERS);
  const minOnlineForRound = Math.ceil((state.fake.roundPlayers || 0) / 0.75);
  nextOnline = Math.max(nextOnline, minOnlineForRound);
  state.fake.onlinePlayers = clamp(nextOnline, MIN_ONLINE_PLAYERS, MAX_ONLINE_PLAYERS);

  const maxRoundByOnline = maxInRoundForOnline(state.fake.onlinePlayers);
  state.fake.roundPlayersTarget = Math.min(state.fake.roundPlayersTarget, maxRoundByOnline);
  state.fake.roundPlayers = Math.min(state.fake.roundPlayers, maxRoundByOnline);

  state.fake.nextOnlineShiftAt = ts + randInt(480, 1400);
  state.fake.lastOnlineUpdateAt = ts;
}

function updateWaitingPlayerRamp(ts) {
  if (state.status !== "waiting") return;
  const start = state.fake.roundPlayersStart || state.fake.roundPlayers || 0;
  const maxRoundByOnline = maxInRoundForOnline(state.fake.onlinePlayers);
  const target = clamp(
    Math.max(start, state.fake.roundPlayersTarget || state.fake.roundPlayers || start),
    start,
    Math.max(start, maxRoundByOnline)
  );
  state.fake.roundPlayersTarget = target;
  if (target <= start || state.waitingMs <= 0) return;

  const progress = clamp(1 - (state.roundStartAt - ts) / state.waitingMs, 0, 1);
  const ramp = Math.pow(progress, 1.65);
  const next = Math.round(start + (target - start) * ramp);
  state.fake.roundPlayers = Math.max(state.fake.roundPlayers, Math.min(target, next));

  const poolTarget = Math.max(0, state.fake.poolTotalTarget || state.fake.poolTotal || 0);
  const poolStart = clamp(state.fake.poolTotalStart || 0, 0, poolTarget);
  const poolRamp = Math.pow(progress, 1.22);
  const poolNext = poolStart + (poolTarget - poolStart) * poolRamp;
  state.fake.poolTotal = Math.max(state.fake.poolTotal, Number(poolNext.toFixed(2)));
}

function flushFakeFeed(limit = 20) {
  let n = 0;
  while (state.fake.queue.length && state.fake.queue[0].atSec <= state.elapsed && n < limit) {
    const e = state.fake.queue.shift();
    const playersSettled = Math.max(0.2, Number(e.players) || 1);
    n += 1;
    state.fake.roundPlayers = Math.max(0, state.fake.roundPlayers - playersSettled);
    if (e.kind === "cash") {
      state.fake.payoutLive += e.payout;
      state.fake.settledCashPlayers += playersSettled;
      pushFeed(`${e.name} exited ${fmtMult(e.m)} -> ${fmtMoney(e.payout)}`, "good");
    } else {
      state.fake.settledLossPlayers += playersSettled;
      pushFeed(`${e.name} lost ${fmtMoney(e.wager)}`, "bad");
    }
  }
}

function updateStrategyStrip() {
  if (!ui.strategyAdjustment || !ui.strategyTarget) return;
  const cap = Number(state.capTarget);
  ui.strategyTarget.textContent = Number.isFinite(cap) && cap >= 1 ? fmtMult(cap) : "--";
  if (state.status === "waiting") {
    ui.strategyAdjustment.textContent = "Cap is set. Final crash can still happen below this value.";
    ui.strategyAdjustment.style.color = "#a9c5e8";
    return;
  }
  if (state.status === "running") {
    ui.strategyAdjustment.textContent = "Cap shown, but live risk controls can still tighten crash lower.";
    ui.strategyAdjustment.style.color = "#ffd6a3";
    return;
  }
  ui.strategyAdjustment.textContent = "Round closed. Next cap will show before takeoff.";
  ui.strategyAdjustment.style.color = "#93b9dd";
}

function updateUi(dt = 1 / 60) {
  updateRiskPauseBanner();
  ui.round.textContent = `Round #${state.round}`;
  ui.multiplier.textContent = fmtMult(state.multiplier);
  updateStrategyStrip();
  if (state.status === "crashed") {
    ui.multiplier.style.color = "#ff5f6d";
    ui.multiplier.style.textShadow = "0 10px 28px rgba(255, 95, 109, 0.45)";
  } else {
    ui.multiplier.style.color = "#f4f8ff";
    ui.multiplier.style.textShadow = "0 10px 28px rgba(0, 0, 0, 0.4)";
  }

  ui.balance.textContent = fmtMoney(state.balance);
  if (ui.walletRealBalance) ui.walletRealBalance.textContent = fmtMoney(state.realBalance);
  if (ui.walletBonusBalance) ui.walletBonusBalance.textContent = fmtMoney(state.bonusBalance);
  if (ui.accountBalance) ui.accountBalance.textContent = fmtMoney(state.balance);
  if (ui.accountBonusBalance) ui.accountBonusBalance.textContent = fmtMoney(state.bonusBalance);
  if (ui.accountUser) {
    ui.accountUser.textContent = isAuthenticated() ? (state.currentUser || "-") : "Guest";
  }
  animateBalanceChange(state.lastBalanceRendered, state.balance);
  state.lastBalanceRendered = state.balance;
  ui.houseEdge.value = state.houseEdgePercent.toFixed(1);
  ui.houseEdgeLabel.textContent = `${state.houseEdgePercent.toFixed(1)}%`;
  ui.serverHash.textContent = state.serverHash;
  ui.clientSeed.textContent = state.clientSeed;
  ui.prevReveal.textContent = state.prevReveal;

  const pulseOnlineTarget = Math.max(0, Number(state.sharedPulse.online) || 0);
  const pulseInRoundTarget = Math.min(
    Math.max(0, state.sharedPulse.inRound || 0),
    maxInRoundForOnline(pulseOnlineTarget)
  );
  const pulsePoolTarget = Math.max(0, Number(state.sharedPulse.pool) || 0);
  const pulsePayoutTarget = Math.max(0, Number(state.sharedPulse.payout) || 0);

  if (!state.counterDisplay.initialized) {
    state.counterDisplay.online = pulseOnlineTarget;
    state.counterDisplay.inRound = pulseInRoundTarget;
    state.counterDisplay.pool = pulsePoolTarget;
    state.counterDisplay.payout = pulsePayoutTarget;
    state.counterDisplay.initialized = true;
  }

  state.counterDisplay.online = easeValue(state.counterDisplay.online, pulseOnlineTarget, dt, 8.5);
  state.counterDisplay.inRound = easeValue(state.counterDisplay.inRound, pulseInRoundTarget, dt, 9.2);
  state.counterDisplay.pool = pulsePoolTarget;
  state.counterDisplay.payout = pulsePayoutTarget;
  const displayCap = maxInRoundForOnline(state.counterDisplay.online);
  state.counterDisplay.inRound = Math.min(state.counterDisplay.inRound, displayCap);

  ui.onlineCount.textContent = Math.round(state.counterDisplay.online).toLocaleString();
  ui.roundCount.textContent = Math.round(state.counterDisplay.inRound).toLocaleString();
  if (ui.roundCountShadow) ui.roundCountShadow.textContent = Math.round(state.counterDisplay.inRound).toLocaleString();
  if (ui.playersLiveText && state.syncFailureCount === 0) {
    ui.playersLiveText.textContent = "Sync: active";
    ui.playersLiveText.style.color = "";
  }
  ui.poolTotal.textContent = fmtMoney(state.counterDisplay.pool);
  ui.payoutTotal.textContent = fmtMoney(state.counterDisplay.payout);
  if (ui.cashoutRatio) {
    const shownRatio = state.status === "waiting" ? 0 : Number(state.sharedPulse.cashRatio) || 0;
    ui.cashoutRatio.textContent = `${clamp(shownRatio, 0, 100).toFixed(2)}%`;
  }
  renderSharedPulseFeed();

  state.bets.forEach((_, slot) => updateActionButton(slot));
}

function syncBetControlsFromState() {
  state.bets.forEach((bet, slot) => {
    const slotUi = ui.slots[slot];
    slotUi.amountInput.value = String(sanitizeBetAmount(bet.amount));
    slotUi.autoBet.checked = !!bet.autoBet;
    slotUi.autoEnabled.checked = CASHOUT_ENABLED ? !!bet.autoEnabled : false;
    slotUi.autoEnabled.disabled = !CASHOUT_ENABLED;
    slotUi.autoAt.value = Number.isFinite(bet.autoAt) ? Number(bet.autoAt).toFixed(2) : "2.00";
    slotUi.autoAt.disabled = !CASHOUT_ENABLED || !slotUi.autoEnabled.checked;
  });
}

function resizeCanvas() {
  const ratioCap = lowPowerProfile ? 1 : (isMobileViewport() ? 1.15 : 1.75);
  const ratio = Math.min(window.devicePixelRatio || 1, ratioCap);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.imageSmoothingEnabled = true;
  gfx.ambience = [];
  initAmbienceSprites();
}

function drawRunway(w, h, pad) {
  const y = h - pad;
  const runwayGradient = ctx.createLinearGradient(0, y - 42, 0, y + 6);
  runwayGradient.addColorStop(0, "rgba(20, 27, 42, 0.96)");
  runwayGradient.addColorStop(1, "rgba(7, 12, 22, 0.98)");
  ctx.fillStyle = runwayGradient;
  ctx.fillRect(0, y - 42, w, 52);

  ctx.strokeStyle = "rgba(170, 190, 220, 0.72)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, y - 18);
  ctx.lineTo(w - pad, y - 18);
  ctx.stroke();

  const stripeW = 28;
  ctx.fillStyle = "rgba(232, 243, 255, 0.45)";
  for (let x = pad + 20; x < w - pad - stripeW; x += stripeW * 1.8) {
    ctx.fillRect(x, y - 8, stripeW, 3);
  }

  for (let x = pad + 8; x <= w - pad; x += 24) {
    const hue = 180 + Math.sin((x + state.elapsed * 90) / 50) * 18;
    ctx.fillStyle = `hsla(${hue}, 92%, 72%, 0.5)`;
    ctx.beginPath();
    ctx.arc(x, y - 24, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCrashTrail(sx, sy, x, y, p) {
  for (let i = 0; i < 8; i += 1) {
    const t = i / 8;
    const cx = x - (x - sx) * t - Math.sin((p + t) * 9) * 3;
    const cy = y - (y - sy) * t + 8 * t;
    const r = Math.max(1.1, 5 - t * 3);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = t < 0.5 ? "rgba(255,188,92,0.55)" : "rgba(120,120,120,0.35)";
    ctx.fill();
  }
}

function pushPlaneTrail(x, y, angle) {
  state.planeTrail.push({ x, y, angle, life: 1 });
  if (state.planeTrail.length > 14) state.planeTrail.shift();
}

function fadePlaneTrail(dt) {
  const decay = 3.4 * dt;
  state.planeTrail.forEach((p) => {
    p.life -= decay;
  });
  state.planeTrail = state.planeTrail.filter((p) => p.life > 0);
}

function drawPlaneMotionBlur() {
  if (!state.planeTrail.length) return;
  if (gfx.loaded && gfx.planeRed) {
    const sprite = gfx.planeRed;
    const drawW = sprite.width * PLANE_SPRITE_SCALE;
    const drawH = sprite.height * PLANE_SPRITE_SCALE;
    for (let i = 0; i < state.planeTrail.length; i += 1) {
      const p = state.planeTrail[i];
      const baseAlpha = (i + 1) / state.planeTrail.length;
      const alpha = baseAlpha * p.life * 0.2;
      if (alpha <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle + Math.PI / 2);
      ctx.drawImage(sprite, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    }
    return;
  }

  for (let i = 0; i < state.planeTrail.length; i += 1) {
    const p = state.planeTrail[i];
    const alpha = ((i + 1) / state.planeTrail.length) * p.life * 0.25;
    if (alpha <= 0.01) continue;
    ctx.beginPath();
    ctx.fillStyle = `rgba(126,205,255,${alpha})`;
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function spawnCrashParticles(x, y) {
  const burst = [];
  const burstCount = lowPowerProfile ? 20 : 58;
  for (let i = 0; i < burstCount; i += 1) {
    const speed = 70 + Math.random() * 230;
    const theta = -Math.PI * 0.9 + Math.random() * Math.PI * 1.4;
    burst.push({
      x,
      y,
      vx: Math.cos(theta) * speed,
      vy: Math.sin(theta) * speed,
      life: 1,
      size: 1.4 + Math.random() * 3.2,
      gravity: 180 + Math.random() * 140,
      decay: 0.85 + Math.random() * 0.9,
      color: Math.random() < 0.52 ? "255,98,88" : Math.random() < 0.7 ? "255,196,95" : "157,223,255",
    });
  }
  state.crashParticles = burst;
}

function drawCrashParticles(dt) {
  if (!state.crashParticles.length) return;
  for (let i = state.crashParticles.length - 1; i >= 0; i -= 1) {
    const p = state.crashParticles[i];
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= p.decay * dt;
    if (p.life <= 0) {
      state.crashParticles.splice(i, 1);
      continue;
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${p.color},${Math.max(0, Math.min(1, p.life))})`;
    ctx.fill();
  }
}

function drawPlane(x, y, angle, damaged = false) {
  if (gfx.loaded && gfx.planeBlue && gfx.planeRed) {
    const sprite = gfx.planeRed;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);

    const drawW = sprite.width * PLANE_SPRITE_SCALE;
    const drawH = sprite.height * PLANE_SPRITE_SCALE;

    if (!damaged && gfx.speedTrail) {
      const trailW = gfx.speedTrail.width * 1.75;
      const trailH = gfx.speedTrail.height * 0.92;
      ctx.globalAlpha = 0.42;
      ctx.drawImage(gfx.speedTrail, -trailW / 2, drawH * 0.05, trailW, trailH);
      ctx.globalAlpha = 1;
    }

    ctx.shadowBlur = damaged ? 20 : 16;
    ctx.shadowColor = damaged ? "rgba(255,95,109,0.58)" : "rgba(59,212,255,0.55)";
    ctx.drawImage(sprite, -drawW / 2, -drawH / 2, drawW, drawH);

    if (damaged && gfx.fireFrames.length) {
      const frameIndex = Math.min(
        gfx.fireFrames.length - 1,
        Math.floor(((performance.now() - state.crashStartedAt) / 70) % gfx.fireFrames.length)
      );
      const flame = gfx.fireFrames[frameIndex];
      const flameW = flame.width * 1.6;
      const flameH = flame.height * 1.6;
      ctx.globalAlpha = 0.92;
      ctx.drawImage(flame, -flameW / 2, drawH * 0.18, flameW, flameH);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = damaged ? "#ff887c" : "#d9efff";
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(-6, -9);
  ctx.lineTo(-18, -6);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-18, 6);
  ctx.lineTo(-6, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawAmbientStars(w, h, dt) {
  if (lowPowerProfile) return;
  if (!gfx.loaded || !gfx.stars.length) return;
  initAmbienceSprites();
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (const star of gfx.ambience) {
    const img = gfx.stars[star.star];
    star.phase += dt * star.twinkle * 1.5;
    star.y += dt * star.drift;
    if (star.y > h - 40) {
      star.y = randInt(0, 20);
      star.x = randInt(0, Math.max(1, w - 1));
    }
    const pulse = 0.35 + (Math.sin(star.phase) + 1) * 0.24;
    ctx.globalAlpha = pulse;
    const s = star.size;
    ctx.drawImage(img, star.x, star.y, img.width * s, img.height * s);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function buildSmoothCurvePath(points) {
  const path = new Path2D();
  if (!Array.isArray(points) || !points.length) return path;
  path.moveTo(points[0].x, points[0].y);
  if (points.length === 1) return path;
  const tension = 0.9;
  const k = tension / 6;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) * k;
    const cp1y = p1.y + (p2.y - p0.y) * k;
    const cp2x = p2.x - (p3.x - p1.x) * k;
    const cp2y = p2.y - (p3.y - p1.y) * k;
    path.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
  }
  return path;
}

function resolveVisualYAxisCap(multiplier) {
  const m = Math.max(1, Number(multiplier) || 1);
  const target = Math.max(VISUAL_CURVE_Y_MAX_MULT, m * 1.65);
  const cap = VISUAL_CURVE_Y_SCALE.find((v) => v >= target) || VISUAL_CURVE_Y_SCALE[VISUAL_CURVE_Y_SCALE.length - 1];
  return Math.max(VISUAL_CURVE_Y_MAX_MULT, cap);
}

function resolveVisualYTicks(yCap) {
  const cap = Math.max(2, Number(yCap) || VISUAL_CURVE_Y_MAX_MULT);
  const ticks = VISUAL_CURVE_Y_SCALE.filter((v) => v <= cap);
  if (!ticks.length || ticks[ticks.length - 1] !== cap) ticks.push(cap);
  const keep = [];
  const maxLabels = 7;
  for (let i = 0; i < ticks.length; i += 1) {
    if (i === 0 || i === ticks.length - 1) {
      keep.push(ticks[i]);
      continue;
    }
    const ratio = i / (ticks.length - 1);
    if (Math.round(ratio * (maxLabels - 1)) === keep.length - 1) continue;
    if (keep.length < maxLabels - 1) keep.push(ticks[i]);
  }
  const uniq = Array.from(new Set(keep)).sort((a, b) => a - b);
  if (!uniq.includes(cap)) uniq.push(cap);
  return uniq.sort((a, b) => a - b);
}

function sampleMultiplierAtSec(series, sec) {
  const t = Math.max(0, Number(sec) || 0);
  if (!Array.isArray(series) || !series.length) return 1;
  if (series.length === 1) return Math.max(1, Number(series[0]?.y) || 1);
  if (t <= Number(series[0]?.x || 0)) return Math.max(1, Number(series[0]?.y) || 1);
  const last = series[series.length - 1];
  if (t >= Number(last?.x || 0)) return Math.max(1, Number(last?.y) || 1);
  for (let i = 1; i < series.length; i += 1) {
    const a = series[i - 1];
    const b = series[i];
    const ax = Number(a?.x || 0);
    const bx = Number(b?.x || 0);
    if (bx <= ax) continue;
    if (t > bx) continue;
    const ay = Math.max(1, Number(a?.y) || 1);
    const by = Math.max(1, Number(b?.y) || 1);
    const ratio = clamp((t - ax) / (bx - ax), 0, 1);
    return ay + (by - ay) * ratio;
  }
  return Math.max(1, Number(last?.y) || 1);
}

function drawStrategyGraphPanel(w, h) {
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 32;
  const plotW = Math.max(1, w - padL - padR);
  const plotH = Math.max(1, h - padT - padB);
  const plotX0 = padL;
  const plotX1 = w - padR;
  const plotY0 = padT;
  const plotY1 = h - padB;

  ctx.clearRect(0, 0, w, h);

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "rgba(8, 28, 47, 1)");
  bg.addColorStop(1, "rgba(5, 18, 33, 1)");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const spot = ctx.createRadialGradient(w * 0.78, h * 0.22, 10, w * 0.78, h * 0.22, Math.max(w, h) * 0.9);
  spot.addColorStop(0, "rgba(62, 210, 230, 0.16)");
  spot.addColorStop(1, "rgba(62, 210, 230, 0)");
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, h);

  const elapsed = Math.max(0, Number(state.elapsed) || 0);
  const windowSec = Math.max(8, Number(VISUAL_CURVE_WINDOW_SEC) || 18);
  const targetYCap = resolveVisualYAxisCap(state.multiplier);
  const yCapEase = state.status === "running" ? 0.14 : 0.22;
  visualGraphYCap += (targetYCap - visualGraphYCap) * yCapEase;
  if (state.status !== "running") {
    visualGraphYCap = Math.max(VISUAL_CURVE_Y_MAX_MULT, visualGraphYCap * 0.992);
  }
  const yCap = Math.max(VISUAL_CURVE_Y_MAX_MULT, round2(visualGraphYCap));
  const xTickCount = Math.max(4, Number(VISUAL_CURVE_X_TICKS) || 6);
  const runPoints = Array.isArray(state.points) ? state.points : [];
  const startSec = Math.max(0, elapsed - windowSec);
  const mapY = (mult) => {
    const yNorm = clamp(Math.log(Math.max(1, mult)) / Math.log(yCap), 0, 1);
    return plotY1 - yNorm * plotH * 0.86;
  };
  const series = runPoints.length
    ? runPoints
    : [{ x: 0, y: 1 }, { x: elapsed, y: Math.max(1, Number(state.multiplier) || 1) }];
  const curveEndSec = state.status === "waiting" ? startSec : Math.max(startSec, elapsed);
  const visibleRatio = clamp((curveEndSec - startSec) / windowSec, 0, 1);
  const sampleCountBase = lowPowerProfile ? 72 : 132;
  const sampleCount = Math.max(2, Math.round(sampleCountBase * Math.max(0.08, visibleRatio)));
  const points = [];
  for (let i = 0; i <= sampleCount; i += 1) {
    const ratio = i / sampleCount;
    const sec = startSec + ratio * (curveEndSec - startSec);
    const xNorm = clamp((sec - startSec) / windowSec, 0, 1);
    const sampledMult = state.status === "waiting" ? 1 : sampleMultiplierAtSec(series, sec);
    points.push({
      x: plotX0 + xNorm * plotW,
      y: mapY(sampledMult),
    });
  }
  if (points.length === 2 && Math.abs(points[0].x - points[1].x) < 0.6) {
    points[1].x = Math.min(plotX1, points[0].x + 1.5);
  }

  ctx.strokeStyle = "rgba(102, 161, 205, 0.12)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= xTickCount * 2; i += 1) {
    const x = plotX0 + (plotW / (xTickCount * 2)) * i;
    ctx.beginPath();
    ctx.moveTo(x, plotY0);
    ctx.lineTo(x, plotY1);
    ctx.stroke();
  }

  const yTicks = resolveVisualYTicks(yCap);

  yTicks.forEach((tick) => {
    const y = mapY(tick);
    const major = Math.abs(tick - Math.round(tick)) < 0.001 || tick === 1 || tick === yCap;
    ctx.strokeStyle = major ? "rgba(113, 178, 226, 0.24)" : "rgba(102, 161, 205, 0.16)";
    ctx.lineWidth = major ? 1.2 : 1;
    ctx.beginPath();
    ctx.moveTo(plotX0, y);
    ctx.lineTo(plotX1, y);
    ctx.stroke();

    ctx.fillStyle = "rgba(167, 205, 233, 0.82)";
    ctx.font = "10px 'Space Grotesk', sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(`${tick.toFixed(tick % 1 === 0 ? 0 : 1)}x`, plotX0 - 8, y);
  });

  ctx.strokeStyle = "rgba(158, 207, 239, 0.52)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(plotX0, plotY1);
  ctx.lineTo(plotX1, plotY1);
  ctx.moveTo(plotX0, plotY1);
  ctx.lineTo(plotX0, plotY0);
  ctx.stroke();

  for (let i = 0; i <= xTickCount; i += 1) {
    const x = plotX0 + (plotW / xTickCount) * i;
    const secAgo = Math.round((windowSec / xTickCount) * (xTickCount - i));
    ctx.fillStyle = "rgba(157, 196, 226, 0.84)";
    ctx.font = "10px 'Space Grotesk', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const label = i === xTickCount ? "Now" : `-${secAgo}s`;
    ctx.fillText(label, x, plotY1 + 7);
  }

  const smoothCurve = buildSmoothCurvePath(points);
  const last = points[points.length - 1];
  const fillCeilingY = plotY0 + plotH * 0.38;
  const areaPoints = points.map((p) => ({ x: p.x, y: Math.max(p.y, fillCeilingY) }));
  const smoothAreaCurve = buildSmoothCurvePath(areaPoints);
  const areaLast = areaPoints[areaPoints.length - 1] || { x: plotX0, y: plotY1 };
  const area = new Path2D(smoothAreaCurve);
  area.lineTo(areaLast.x, plotY1);
  area.lineTo(plotX0, plotY1);
  area.closePath();

  ctx.save();
  ctx.beginPath();
  ctx.rect(plotX0, plotY0, plotW, plotH);
  ctx.clip();

  const areaGrad = ctx.createLinearGradient(0, plotY0, 0, plotY1);
  areaGrad.addColorStop(0, "rgba(46, 224, 228, 0.18)");
  areaGrad.addColorStop(1, "rgba(20, 94, 137, 0.02)");
  ctx.fillStyle = areaGrad;
  ctx.fill(area);

  ctx.strokeStyle = "rgba(47, 173, 221, 0.46)";
  ctx.lineWidth = 6;
  ctx.shadowColor = "rgba(42, 201, 241, 0.22)";
  ctx.shadowBlur = 14;
  ctx.stroke(smoothCurve);
  ctx.strokeStyle = "rgba(86, 243, 255, 0.96)";
  ctx.lineWidth = 2.6;
  ctx.shadowBlur = 0;
  ctx.stroke(smoothCurve);
  ctx.shadowBlur = 0;

  const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.0058);
  ctx.strokeStyle = `rgba(112, 241, 255, ${0.35 + pulse * 0.45})`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(last.x, last.y, 7 + pulse * 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(158, 248, 255, 0.98)";
  ctx.beginPath();
  ctx.arc(last.x, last.y, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFlight(dt = 1 / 60) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  drawStrategyGraphPanel(w, h);
  return;
  const pad = 20;
  const launchX = 14;
  const maxXPos = w * 0.9;
  const baselineY = h - 2;
  const originX = 0;
  const originY = h;

  ctx.clearRect(0, 0, w, h);

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "rgb(3,12,22)");
  sky.addColorStop(0.42, "rgb(2,9,18)");
  sky.addColorStop(1, "rgb(2,4,9)");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  if (!lowPowerProfile) {
    drawAmbientStars(w, h, Math.max(0.001, dt) * 0.45);
  }

  const rays = lowPowerProfile ? 8 : 18;
  const span = Math.PI * 0.84;
  const startA = -Math.PI * 0.98;
  const rayLen = Math.max(w, h) * 1.8;
  for (let i = 0; i < rays; i += 1) {
    const a0 = startA + (i / rays) * span;
    const a1 = startA + ((i + 1) / rays) * span;
    const x0 = originX + Math.cos(a0) * rayLen;
    const y0 = originY + Math.sin(a0) * rayLen;
    const x1 = originX + Math.cos(a1) * rayLen;
    const y1 = originY + Math.sin(a1) * rayLen;
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.closePath();
    const alpha = i % 2 === 0 ? 0.09 : 0.02;
    ctx.fillStyle = `rgba(103, 164, 219, ${alpha})`;
    ctx.fill();
  }

  if (!lowPowerProfile) {
    const glow = ctx.createRadialGradient(w * 0.43, h * 0.48, 40, w * 0.43, h * 0.5, w * 0.72);
    glow.addColorStop(0, "rgba(85,194,255,0.32)");
    glow.addColorStop(0.6, "rgba(22,92,138,0.14)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  }

  if (state.points.length < 2) {
    state.planeDrawX = launchX + 8;
    state.planeDrawY = baselineY - 2;
    state.planeVelX = 0;
    state.planeVelY = 0;
    state.planeTrail = [];
    drawPlane(state.planeDrawX, state.planeDrawY, -0.18, false);
    return;
  }

  const graphW = Math.max(1, maxXPos - launchX);
  const graphH = h * 0.76;

  const plotted = state.points.map((p) => {
    // Visual-only speed boost: as multiplier rises, the curve advances faster across X.
    const pointBoost = 1 + clamp((Math.max(1, p.y) - 1) / 8, 0, VISUAL_SPEED_BOOST_MAX);
    const eased = 1 - Math.exp(-TAKEOFF_X_RATE * p.x * pointBoost);
    const xNorm = clamp(eased, 0, 1);
    const yNorm = Math.pow(xNorm, 1.08);
    return {
      x: launchX + xNorm * graphW,
      y: baselineY - yNorm * graphH,
    };
  });

  const curvePath = new Path2D();
  curvePath.moveTo(launchX, baselineY);
  if (plotted.length > 1) {
    curvePath.lineTo(plotted[0].x, plotted[0].y);
    for (let i = 0; i < plotted.length - 1; i += 1) {
      const current = plotted[i];
      const next = plotted[i + 1];
      const midX = (current.x + next.x) / 2;
      const midY = (current.y + next.y) / 2;
      curvePath.quadraticCurveTo(current.x, current.y, midX, midY);
    }
    const lastPoint = plotted[plotted.length - 1];
    curvePath.lineTo(lastPoint.x, lastPoint.y);
  }

  const lastPoint = plotted[plotted.length - 1];
  const lx = lastPoint.x;
  const ly = lastPoint.y;
  const fillPath = new Path2D(curvePath);
  fillPath.lineTo(lastPoint.x, baselineY);
  fillPath.closePath();

  const under = ctx.createLinearGradient(0, baselineY, 0, h * 0.28);
  under.addColorStop(0, "rgba(110,0,20,0.9)");
  under.addColorStop(1, "rgba(210,18,64,0.35)");
  ctx.fillStyle = under;
  ctx.fill(fillPath);

  // Creative flight ribbon: layered neon rail with moving energy pulse.
  const phase = performance.now() * 0.0022;
  const speedFactor = clamp((state.multiplier - 1) / 6, 0, 1);
  const primary = ctx.createLinearGradient(launchX, baselineY, lx, ly);
  primary.addColorStop(0, "rgba(255,56,96,0.55)");
  primary.addColorStop(0.42, "rgba(255,90,130,0.78)");
  primary.addColorStop(1, "rgba(255,214,140,0.98)");

  ctx.strokeStyle = primary;
  ctx.lineWidth = 3.7 + speedFactor * 1.4;
  ctx.shadowColor = "rgba(255, 73, 131, 0.58)";
  ctx.shadowBlur = 14 + speedFactor * 9;
  ctx.stroke(curvePath);

  if (!lowPowerProfile) {
    ctx.globalCompositeOperation = "screen";
    const shimmer = ctx.createLinearGradient(launchX, baselineY, lx, ly);
    shimmer.addColorStop(0, "rgba(255,255,255,0)");
    shimmer.addColorStop(clamp((Math.sin(phase) + 1) * 0.5, 0.04, 0.96), "rgba(255,255,255,0.9)");
    shimmer.addColorStop(1, "rgba(255,255,255,0)");
    ctx.strokeStyle = shimmer;
    ctx.lineWidth = 1.45 + speedFactor * 0.9;
    ctx.shadowBlur = 0;
    ctx.stroke(curvePath);

    const sparkCount = 3 + Math.round(speedFactor * 3);
    for (let i = 0; i < sparkCount; i += 1) {
      const a = phase * 2.2 + i * ((Math.PI * 2) / sparkCount);
      const r = 4 + i * 1.8 + speedFactor * 3.5;
      const sx = lx + Math.cos(a) * r;
      const sy = ly + Math.sin(a) * (r * 0.65);
      ctx.fillStyle = `rgba(255, ${190 + i * 12}, ${120 + i * 8}, ${0.24 + speedFactor * 0.36})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.2 + speedFactor * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.globalCompositeOperation = "source-over";
  ctx.shadowBlur = 0;

  const lookback = Math.max(0, plotted.length - 6);
  const anchor = plotted[lookback];
  const ax = anchor.x;
  const ay = anchor.y;

  const targetAngle = Math.atan2(ly - ay, lx - ax);
  const rawDiff = normalizeAngle(targetAngle - state.planeAngle);
  const cappedDiff = clamp(rawDiff, -0.12, 0.12);
  state.planeAngle = normalizeAngle(state.planeAngle + cappedDiff);

  if (!Number.isFinite(state.planeDrawX) || !Number.isFinite(state.planeDrawY)) {
    state.planeDrawX = lx;
    state.planeDrawY = ly;
    state.planeVelX = 0;
    state.planeVelY = 0;
  }
  const prevX = state.planeDrawX;
  const prevY = state.planeDrawY;
  const followSpeed = state.status === "running"
    ? 12 + clamp((state.multiplier - 1) * 2.2, 0, 6.5)
    : 8;
  const follow = 1 - Math.exp(-followSpeed * dt);
  state.planeDrawX += (lx - state.planeDrawX) * follow;
  state.planeDrawY += (ly - state.planeDrawY) * follow;
  state.planeVelX = (state.planeDrawX - prevX) / Math.max(dt, 0.001);
  state.planeVelY = (state.planeDrawY - prevY) / Math.max(dt, 0.001);

  if (!lowPowerProfile) {
    if (state.status !== "crashed") pushPlaneTrail(state.planeDrawX, state.planeDrawY, state.planeAngle);
    fadePlaneTrail(dt);
  }

  if (state.status === "crashed" && state.crashStartedAt) {
    const p = clamp((performance.now() - state.crashStartedAt) / state.crashDurationMs, 0, 1);
    const fxX = state.planeDrawX + 110 * p;
    const fxY = state.planeDrawY + 165 * p * p;
    drawCrashParticles(dt);
    drawCrashTrail(state.planeDrawX, state.planeDrawY, fxX, fxY, p);
    drawPlane(fxX, fxY, state.planeAngle + p * 1.2, true);
  } else {
    if (!lowPowerProfile) drawPlaneMotionBlur();
    drawPlane(state.planeDrawX, state.planeDrawY, state.planeAngle, false);
  }
}

async function fetchRound() {
  const data = await apiJson("/api/round/start", {
    method: "POST",
    body: {
      clientSeed: randomClientSeed(),
      nonce: state.round,
      houseEdgePercent: state.houseEdgePercent,
    },
  });
  state.crashAt = data.crashPoint;
  lockDisplayedCapForRound(data.roundId, data.crashCap);
  const capNonce = Number(data.nonce);
  if (Number.isInteger(capNonce) && capNonce > 0) state.capNonce = capNonce;
  state.serverHash = data.serverSeedHash;
  state.clientSeed = data.clientSeed;
  state.houseEdgePercent = data.houseEdgePercent;
  state.previousRound = data.previousRound || null;
  state.bettingPaused = !!data.bettingPaused;
  state.pauseReason = typeof data.pauseReason === "string" ? data.pauseReason : "";
  state.serverRoundStatus = typeof data.roundStatus === "string" ? data.roundStatus : "waiting";
  if (Number.isFinite(Number(data.betFinalizeMs)) && Number(data.betFinalizeMs) >= 0) {
    state.betFinalizeMs = Number(data.betFinalizeMs);
  }
  state.syncedRunElapsedSec = 0;
  if (Number.isInteger(data.roundId) && data.roundId > 0) state.round = data.roundId;
  if (state.serverRoundStatus === "waiting" && Number.isFinite(data.waitStartsAt) && Number.isFinite(data.serverTime)) {
    const waitDelta = data.waitStartsAt - data.serverTime;
    state.roundStartAt = performance.now() + Math.max(250, waitDelta);
  } else if (state.serverRoundStatus === "running" && Number.isFinite(data.runStartsAt) && Number.isFinite(data.serverTime)) {
    const elapsedSec = Math.max(0, (data.serverTime - data.runStartsAt) / 1000);
    const maxRunSec = Math.max(0, Math.log(Math.max(state.crashAt, 1.01)) / GROWTH_RATE - 0.05);
    state.syncedRunElapsedSec = Math.min(elapsedSec, maxRunSec);
  }
  if (state.previousRound) {
    state.prevReveal = `${state.previousRound.serverSeed.slice(0, 16)}... (r${state.previousRound.roundId})`;
  }
  updateRiskPauseBanner();
}

async function verifyPreviousRound() {
  if (!state.previousRound) {
    ui.verifyResult.textContent = "No revealed previous round yet.";
    return;
  }

  const payload = {
    serverSeed: state.previousRound.serverSeed,
    serverSeedHash: state.previousRound.serverSeedHash,
    clientSeed: state.previousRound.clientSeed,
    nonce: state.previousRound.nonce,
    crashPoint: state.previousRound.crashPoint,
    houseEdgePercent: state.previousRound.houseEdgePercent,
  };

  try {
    const response = await fetch("/api/round/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error("verify failed");

    const result = await response.json();
    if (result.hashMatches && result.crashWithinCap) {
      ui.verifyResult.innerHTML = '<span class="good">Verified.</span>';
    } else {
      ui.verifyResult.innerHTML = '<span class="bad">Verification mismatch.</span>';
    }
  } catch {
    ui.verifyResult.innerHTML = '<span class="bad">Verification request failed.</span>';
  }
}

async function placeBet(slot, opts = {}) {
  const silent = opts.silent === true;
  const source = opts.source || "manual";
  if (isAccountRestricted()) {
    if (!silent) requireAccountActive("Bet placement");
    return false;
  }

  const bet = state.bets[slot];
  if (state.bettingPaused) {
    if (!silent) {
      const reason = state.pauseReason || "Betting is paused for safety.";
      ui.message.innerHTML = `<span class="bad">${reason}</span>`;
    }
    updateRiskPauseBanner();
    return false;
  }
  if (bet.pendingNext) {
    if (!silent) ui.message.innerHTML = '<span class="bad">A pending next-round bet already exists for this slot.</span>';
    return false;
  }

  const form = opts.betData || readBetForm(slot);
  const amount = sanitizeBetAmount(Number(form.amount));
  const rawAmount = Number(form.rawAmount ?? form.amount);
  const autoBet = Boolean(form.autoBet);
  const autoEnabled = CASHOUT_ENABLED && Boolean(form.autoEnabled);
  const autoAt = Number(form.autoAt);

  if (state.status === "running") {
    if (bet.placed && !bet.cashedOut && bet.remaining > 0) {
      if (!silent) ui.message.innerHTML = '<span class="bad">This slot has a live bet already.</span>';
      return false;
    }
    return queueBetForNextRound(slot, {
      ...opts,
      source,
      betData: { amount, rawAmount, autoBet, autoEnabled, autoAt },
    });
  }

  if (state.status !== "waiting") {
    if (!silent) ui.message.innerHTML = '<span class="bad">You can only place or queue bets while waiting or running.</span>';
    return false;
  }

  if (bet.placed) {
    if (!silent) ui.message.innerHTML = '<span class="bad">Bet already placed for this slot.</span>';
    return false;
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    if (!silent) ui.message.innerHTML = '<span class="bad">Invalid amount.</span>';
    return false;
  }
  if (rawAmount > MAX_BET_PER_SLOT) {
    if (!silent) ui.message.innerHTML = `<span class="bad">Maximum bet per slot is ${fmtMoney(MAX_BET_PER_SLOT)}.</span>`;
    return false;
  }

  if (amount > state.balance) {
    if (!silent) {
      const shortfall = amount - state.balance;
      ui.message.innerHTML = '<span class="bad">Insufficient balance. Please add money to continue.</span>';
      promptDepositForShortfall(shortfall);
    }
    return false;
  }

  if (autoEnabled && (!Number.isFinite(autoAt) || autoAt < 1.01)) {
    if (!silent) ui.message.innerHTML = '<span class="bad">Auto cashout must be >= 1.01x.</span>';
    return false;
  }

  if (state.gameMode === "real") {
    try {
      const result = await apiJson("/api/game/bet", {
        method: "POST",
        body: {
          amount,
          autoCashout: autoEnabled ? autoAt : null,
        },
      });

      const walletBalance = Number(result?.bet?.walletBalance);
      if (Number.isFinite(walletBalance)) {
        state.realBalance = walletBalance;
        state.balance = walletBalance;
      }
      const bonusBalance = Number(result?.bet?.bonusBalance);
      if (Number.isFinite(bonusBalance)) state.bonusBalance = bonusBalance;
      const bonusRollover = Number(result?.bet?.bonusRolloverRemaining);
      if (Number.isFinite(bonusRollover)) state.bonusRolloverRemaining = bonusRollover;
      const serverBetId = Number(result?.bet?.betId);
      bet.serverBetId = Number.isInteger(serverBetId) ? serverBetId : null;
      if (result?.bet?.growth && typeof result.bet.growth === "object") {
        state.growth = result.bet.growth;
        renderGrowthProfile();
      }
    } catch (err) {
      if (err?.status === 423) {
        state.bettingPaused = true;
        state.pauseReason = err.message || "Betting is paused for safety.";
        updateRiskPauseBanner();
      }
      if (!silent) ui.message.innerHTML = `<span class=\"bad\">${err.message || "Bet rejected by server."}</span>`;
      return false;
    }
  } else {
    bet.serverBetId = null;
    state.balance -= amount;
  }

  bet.amount = amount;
  bet.autoBet = autoBet;
  bet.remaining = amount;
  bet.placed = true;
  bet.autoEnabled = autoEnabled;
  bet.autoAt = autoAt;
  bet.cashedOut = false;
  bet.payout = 0;
  const mode = source === "auto" ? "Auto placed" : "Placed";
  updateBetStatus(
    slot,
    `${mode} ${fmtMoney(amount)}${autoEnabled ? ` / cash@${fmtMult(autoAt)}` : ""}${autoBet ? " / auto-bet on" : ""}`,
    "#31e49d"
  );
  animateBetCard(slot, "neutral");
  if (!silent) {
    ui.message.textContent = `${source === "auto" ? "Auto bet" : "Bet"} ${slot === 0 ? "A" : "B"} accepted.`;
  }
  playSfx("bet");

  saveState();
  updateUi();
  return true;
}

function cancelPendingNextBet(slot) {
  if (isAccountRestricted()) return false;
  const bet = state.bets[slot];
  if (state.status !== "running" || !bet.pendingNext) return false;
  bet.pendingNext = null;
  bet.serverBetId = null;
  updateBetStatus(slot, "Pending bet cancelled", "#ffc95a");
  animateBetCard(slot, "neutral");
  ui.message.textContent = `Pending bet ${slot === 0 ? "A" : "B"} cancelled before crash.`;
  saveState();
  updateUi();
  return true;
}

async function cancelWaitingBet(slot) {
  if (isAccountRestricted()) return false;
  const bet = state.bets[slot];
  if (state.status !== "waiting" || !bet.placed || bet.cashedOut || bet.remaining <= 0) return false;

  const refund = Number(bet.remaining.toFixed(2));
  if (state.gameMode === "real") {
    if (!Number.isInteger(bet.serverBetId)) {
      updateBetStatus(slot, "Cancel failed (missing server bet id)", "#ffb3b3");
      return false;
    }
    try {
      const result = await apiJson("/api/game/cancel-bet", {
        method: "POST",
        body: {
          betId: bet.serverBetId,
        },
      });
      const walletBalance = Number(result?.cancel?.balance);
      if (Number.isFinite(walletBalance)) {
        state.realBalance = walletBalance;
        state.balance = walletBalance;
      }
      const bonusBalance = Number(result?.cancel?.bonusBalance);
      if (Number.isFinite(bonusBalance)) state.bonusBalance = bonusBalance;
      const bonusRollover = Number(result?.cancel?.bonusRolloverRemaining);
      if (Number.isFinite(bonusRollover)) state.bonusRolloverRemaining = bonusRollover;
    } catch (err) {
      updateBetStatus(slot, `Cancel failed: ${err.message}`, "#ffb3b3");
      return false;
    }
  } else {
    state.balance = Number((state.balance + refund).toFixed(2));
  }

  bet.placed = false;
  bet.remaining = 0;
  bet.cashedOut = false;
  bet.payout = 0;
  bet.serverBetId = null;

  updateBetStatus(slot, `Cancelled ${fmtMoney(refund)}`, "#ffc95a");
  animateBetCard(slot, "neutral");
  ui.message.textContent = `Bet ${slot === 0 ? "A" : "B"} cancelled before round start.`;
  saveState();
  updateUi();
  return true;
}

function tryAutoBetSlots() {
  if (isAccountRestricted()) return;
  if (state.status !== "waiting") return;
  state.bets.forEach((bet, slot) => {
    if (!ui.slots[slot].autoBet.checked || bet.placed || bet.pendingNext) return;
    placeBet(slot, { silent: true, source: "auto" }).then((success) => {
      if (!success) {
        updateBetStatus(slot, "Auto-bet armed (insufficient balance)", "#ffb27a");
      }
    });
  });
}

async function acceptPendingBetsForCurrentRound() {
  if (isAccountRestricted()) {
    state.bets.forEach((bet, slot) => {
      if (!bet.pendingNext) return;
      bet.pendingNext = null;
      updateBetStatus(slot, "Pending bet cleared (account restricted)", "#ffd38f");
    });
    return { accepted: 0, rejected: 0 };
  }
  let accepted = 0;
  let rejected = 0;

  for (let slot = 0; slot < state.bets.length; slot += 1) {
    const bet = state.bets[slot];
    if (!bet.pendingNext) continue;
    const pending = bet.pendingNext;
    bet.pendingNext = null;

    if (pending.amount > state.balance) {
      rejected += 1;
      const shortfall = pending.amount - state.balance;
      updateBetStatus(slot, "Pending rejected (insufficient balance)", "#ffb27a");
      promptDepositForShortfall(shortfall);
      continue;
    }

    const placed = await placeBet(slot, {
      silent: true,
      source: pending.source || "manual",
      betData: pending,
    });
    if (placed) accepted += 1;
    else rejected += 1;
  }

  return { accepted, rejected };
}

async function cashOut(slot, at, kind = "manual") {
  if (isAccountRestricted()) return;
  if (!CASHOUT_ENABLED) return;
  const bet = state.bets[slot];
  if (!bet.placed || bet.cashedOut || state.status !== "running") return;

  let payout = Number((bet.remaining * at).toFixed(2));
  if (state.gameMode === "real") {
    if (!Number.isInteger(bet.serverBetId)) return;
    try {
      const result = await apiJson("/api/game/cashout", {
        method: "POST",
        body: {
          betId: bet.serverBetId,
        },
      });
      if (Number.isFinite(Number(result?.cashout?.payout))) payout = Number(result.cashout.payout);
      const walletBalance = Number(result?.cashout?.balance);
      if (Number.isFinite(walletBalance)) {
        state.realBalance = walletBalance;
        state.balance = walletBalance;
      } else {
        state.balance += payout;
      }
      const bonusBalance = Number(result?.cashout?.bonusBalance);
      if (Number.isFinite(bonusBalance)) state.bonusBalance = bonusBalance;
    } catch (err) {
      const raw = String(err?.message || "").toLowerCase();
      let userMessage = "Cashout not completed. Please try in the next round.";
      if (raw.includes("already settled")) {
        userMessage = "This bet was already finalized. No extra cashout is needed.";
      } else if (raw.includes("round already crashed") || raw.includes("round not running")) {
        userMessage = "Too late to cash out. The round has already ended.";
      } else if (raw.includes("temporarily unavailable") || raw.includes("liquidity")) {
        userMessage = "Cashout is temporarily unavailable. Try again shortly.";
      } else if (raw.includes("not found")) {
        userMessage = "We could not find this bet. Please place a new bet next round.";
      }
      updateBetStatus(slot, userMessage, "#ffb3b3");
      ui.message.innerHTML = `<span class="bad">${userMessage}</span>`;
      return;
    }
  } else {
    state.balance += payout;
  }

  bet.remaining = 0;
  bet.cashedOut = true;
  bet.payout = payout;
  bet.serverBetId = null;

  updateBetStatus(slot, `${kind === "auto" ? "Auto" : "Manual"} @ ${fmtMult(at)} => ${fmtMoney(payout)}`, "#31e49d");
  animateBetCard(slot, "good");
  ui.message.innerHTML = `<span class="good">Bet ${slot === 0 ? "A" : "B"} cashed out ${fmtMoney(payout)}.</span>`;
  playSfx("cashout");
  showCashoutPopup(payout, at, slot);

  saveState();
  updateUi();
}


async function startWaiting() {
  setStatus("waiting", "Waiting");
  state.roundReady = false;
  state.multiplier = 1;
  state.elapsed = 0;
  state.points = [{ x: 0, y: 1 }];
  state.roundStartAt = performance.now() + state.waitingMs;
  state.finalizeUntilAt = 0;
  state.crashStartedAt = 0;
  state.planeAngle = -0.1;
  state.planeDrawX = NaN;
  state.planeDrawY = NaN;
  state.planeVelX = 0;
  state.planeVelY = 0;
  state.planeTrail = [];
  state.crashParticles = [];
  state.fake.roundPlayers = 0;
  state.fake.poolTotal = 0;
  state.fake.poolTotalStart = 0;
  state.fake.poolTotalTarget = 0;
  state.counterDisplay.inRound = 0;
  state.counterDisplay.pool = 0;
  state.counterDisplay.payout = 0;

  state.bets.forEach((bet, slot) => {
    bet.placed = false;
    bet.cashedOut = false;
    bet.remaining = 0;
    bet.payout = 0;
    bet.serverBetId = null;
    bet.autoBet = ui.slots[slot].autoBet.checked;
    bet.autoEnabled = CASHOUT_ENABLED && ui.slots[slot].autoEnabled.checked;
    bet.autoAt = Number(ui.slots[slot].autoAt.value) || bet.autoAt;
    updateBetStatus(slot, "Idle");
  });

  try {
    await fetchRound();
    state.roundReady = true;
    if (state.serverRoundStatus === "running") {
      ui.message.textContent = "Rejoined live round.";
      startRunning();
      return;
    }
    if (state.serverRoundStatus === "crashed") {
      state.roundReady = false;
      state.roundStartAt = performance.now() + 700;
      ui.message.textContent = "Syncing next round...";
      updateUi();
      saveState();
      return;
    }

    resetFakeRound();
    const pendingResult = await acceptPendingBetsForCurrentRound();
    tryAutoBetSlots();
    if (pendingResult.accepted > 0) {
      ui.message.innerHTML = `<span class="good">${pendingResult.accepted} pending bet(s) accepted for this round.</span>`;
    } else if (pendingResult.rejected > 0) {
      ui.message.innerHTML = '<span class="bad">Some pending bets were rejected due to low balance.</span>';
    } else {
      ui.message.textContent = "Place bets before round starts.";
    }
  } catch {
    state.roundReady = false;
    ui.message.innerHTML = '<span class="bad">Failed to init round. Start server first.</span>';
  }

  updateUi();
  saveState();
}

function startRunning() {
  setStatus("running", "Running");
  state.finalizeUntilAt = 0;
  state.elapsed = Number.isFinite(state.syncedRunElapsedSec) ? Math.max(0, state.syncedRunElapsedSec) : 0;
  state.multiplier = Math.exp(GROWTH_RATE * state.elapsed);
  state.points = [{ x: 0, y: 1 }, { x: state.elapsed, y: state.multiplier }];
  state.syncedRunElapsedSec = 0;
  const runTarget = Math.max(state.fake.roundPlayers, state.fake.roundPlayersTarget || state.fake.roundPlayers);
  state.fake.roundPlayers = Math.min(runTarget, maxInRoundForOnline(state.fake.onlinePlayers));
  state.fake.poolTotal = Math.max(state.fake.poolTotal, state.fake.poolTotalTarget || state.fake.poolTotal);
  state.planeDrawX = NaN;
  state.planeDrawY = NaN;
  state.planeVelX = 0;
  state.planeVelY = 0;
  state.planeTrail = [];
  ui.waitTimer.textContent = "In flight";
  playSfx("start");
  pushFeed(`${Math.round(state.sharedPulse.inRound || 0)} players in this round. Pool ${fmtMoney(state.sharedPulse.pool || 0)}.`);

  let active = 0;
  state.bets.forEach((bet, slot) => {
    const isActive = bet.placed && !bet.cashedOut;
    if (isActive) {
      active += 1;
      updateBetStatus(slot, `Live ${bet.autoEnabled ? `auto@${fmtMult(bet.autoAt)}` : "manual"}`);
    } else {
      updateBetStatus(slot, "No bet");
    }
  });

  ui.message.textContent = active ? "Round live. Cash out before crash." : "No active local bets.";
}

function crashRound(opts = {}) {
  const scheduleNext = opts.scheduleNext !== false;
  setStatus("crashed", "Crashed");
  state.crashStartedAt = performance.now();
  state.multiplier = state.crashAt;
  ui.waitTimer.textContent = "Resetting...";
  if (Number.isFinite(state.planeDrawX) && Number.isFinite(state.planeDrawY)) {
    spawnCrashParticles(state.planeDrawX, state.planeDrawY);
  }

  let lost = 0;
  state.bets.forEach((bet, slot) => {
    if (bet.placed && !bet.cashedOut && bet.remaining > 0) {
      lost += 1;
      updateBetStatus(slot, `Lost ${fmtMoney(bet.remaining)}`, "#ff5f6d");
      animateBetCard(slot, "bad");
      bet.remaining = 0;
      bet.serverBetId = null;
    }
  });

  if (lost) ui.message.innerHTML = `<span class="bad">Crash at ${fmtMult(state.crashAt)}. ${lost} open bet(s) lost.</span>`;
  else ui.message.textContent = `Crash at ${fmtMult(state.crashAt)}.`;
  animateCrashImpact();
  playSfx("crash");

  addCrashHistory(state.crashAt);
  flushFakeFeed(200);
  pushFeed(
    `Round ${state.round} crashed ${fmtMult(state.crashAt)} | payout ${fmtMoney(state.sharedPulse.payout || 0)} / pool ${fmtMoney(state.sharedPulse.pool || 0)}`
  );

  saveState();
  updateUi();

  if (scheduleNext) {
    setTimeout(() => {
      startWaiting();
    }, 2200);
  }
}

function tick(ts) {
  if (!state.lastTs) state.lastTs = ts;
  const frameDeltaMs = ts - state.lastTs;
  const targetFrameMs = lowPowerProfile ? 1000 / 20 : (isMobileViewport() ? 1000 / 30 : 1000 / 60);
  if (frameDeltaMs < targetFrameMs * 0.84) {
    rafId = requestAnimationFrame(tick);
    return;
  }
  const dt = Math.min(0.05, frameDeltaMs / 1000);
  state.lastTs = ts;
  updateLiveOnlinePopulation(ts);

  if (state.status === "waiting") {
    tryAutoBetSlots();
    updateWaitingPlayerRamp(ts);
    const sec = Math.max(0, (state.roundStartAt - ts) / 1000);
    ui.centerWait.style.display = "block";
    state.bets.forEach((bet, slot) => {
      if (bet.placed) return;
      if (ui.slots[slot].autoBet.checked) updateBetStatus(slot, `Auto-bet armed ${sec.toFixed(1)}s`, "#9ad9ff");
      else updateBetStatus(slot, `Waiting ${sec.toFixed(1)}s`);
    });

    if (ts < state.roundStartAt) {
      ui.waitTimer.textContent = `Starts in ${sec.toFixed(1)}s`;
      ui.centerWait.textContent = `Starts in ${sec.toFixed(1)}s`;
    } else {
      if (!state.finalizeUntilAt) {
        state.finalizeUntilAt = state.roundStartAt + state.betFinalizeMs;
      }
      const finalizeSec = Math.max(0, (state.finalizeUntilAt - ts) / 1000);
      if (ts < state.finalizeUntilAt) {
        ui.waitTimer.textContent = "Finalizing bets...";
        ui.centerWait.textContent = `Finalizing bets ${finalizeSec.toFixed(1)}s`;
      } else if (state.roundReady && state.serverRoundStatus === "running") {
        startRunning();
      } else if (state.roundReady) {
        ui.waitTimer.textContent = "Syncing live round...";
        ui.centerWait.textContent = "Syncing live round...";
        if (!roundSyncBusy) syncRiskPauseState().catch(() => {});
      } else {
        startWaiting();
      }
    }
  } else if (state.status === "running") {
    ui.centerWait.style.display = "none";
    state.elapsed += dt;
    state.multiplier = Math.exp(GROWTH_RATE * state.elapsed);
    state.points.push({ x: state.elapsed, y: state.multiplier });

    if (CASHOUT_ENABLED) {
      state.bets.forEach((bet, slot) => {
        if (!bet.placed || bet.cashedOut || !bet.autoEnabled) return;
        if (bet.autoAt <= state.multiplier && bet.autoAt <= state.crashAt) {
          cashOut(slot, bet.autoAt, "auto").catch(() => {});
        }
      });
    }

    flushFakeFeed(Math.max(4, Math.floor(state.fake.roundPlayers / 110)));

    if (state.multiplier >= state.crashAt) {
      state.multiplier = state.crashAt;
      state.points.push({ x: state.elapsed, y: state.multiplier });
      crashRound({ scheduleNext: false });
    }
  }

  if (state.status === "crashed") {
    ui.centerWait.style.display = "none";
  }

  drawFlight(dt);
  if (ts - lastUiUpdateAt >= UI_UPDATE_INTERVAL_MS) {
    updateUi(dt);
    lastUiUpdateAt = ts;
  }
  rafId = requestAnimationFrame(tick);
}

ui.slots.forEach((slotUi, slot) => {
  slotUi.betBtn.addEventListener("click", async () => {
    const bet = state.bets[slot];
    if (bet.pendingNext) {
      cancelPendingNextBet(slot);
      return;
    }
    if (!bet.placed) {
      const placed = await placeBet(slot);
      if (placed) setMobileBalanceOpen(false);
      return;
    }
    if (!bet.cashedOut && state.status === "waiting" && bet.remaining > 0) {
      await cancelWaitingBet(slot);
      return;
    }
    if (CASHOUT_ENABLED && !bet.cashedOut && state.status === "running" && bet.remaining > 0) {
      await cashOut(slot, state.multiplier, "manual");
    }
  });
  slotUi.autoBet.addEventListener("change", () => {
    state.bets[slot].autoBet = slotUi.autoBet.checked;
    saveState();
  });
  slotUi.autoEnabled.addEventListener("change", () => {
    if (!CASHOUT_ENABLED) {
      slotUi.autoEnabled.checked = false;
      state.bets[slot].autoEnabled = false;
      slotUi.autoAt.disabled = true;
      saveState();
      return;
    }
    state.bets[slot].autoEnabled = slotUi.autoEnabled.checked;
    slotUi.autoAt.disabled = !slotUi.autoEnabled.checked;
    saveState();
  });
  slotUi.amountInput.addEventListener("change", () => {
    const amount = sanitizeBetAmount(Number(slotUi.amountInput.value));
    if (Number.isFinite(amount) && amount > 0) {
      slotUi.amountInput.value = String(amount);
      state.bets[slot].amount = amount;
    }
    saveState();
  });
  slotUi.autoAt.addEventListener("change", () => {
    const at = Number(slotUi.autoAt.value);
    if (Number.isFinite(at) && at >= 1.01) state.bets[slot].autoAt = at;
    saveState();
  });
  slotUi.autoAt.disabled = !CASHOUT_ENABLED || !slotUi.autoEnabled.checked;
});

document.querySelectorAll("[data-set]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const slot = Number(btn.getAttribute("data-slot"));
    const delta = Number(btn.getAttribute("data-set"));
    const current = Number(ui.slots[slot].amountInput.value) || 0;
    const next = sanitizeBetAmount(current + delta);
    ui.slots[slot].amountInput.value = String(next);
    state.bets[slot].amount = next;
    saveState();
  });
});

if (ui.depositBtn) ui.depositBtn.addEventListener("click", handleDeposit);
if (ui.depositAmount) {
  ui.depositAmount.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") handleDeposit();
  });
}
if (ui.withdrawBtn) ui.withdrawBtn.addEventListener("click", handleWithdrawMpesa);
if (ui.withdrawAmount) {
  ui.withdrawAmount.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") handleWithdrawMpesa();
  });
}
if (ui.accountWithdrawBtn) ui.accountWithdrawBtn.addEventListener("click", handleAccountPanelWithdraw);
if (ui.accountWithdrawAmount) {
  ui.accountWithdrawAmount.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") handleAccountPanelWithdraw();
  });
}
if (ui.withdrawModalClose) {
  ui.withdrawModalClose.addEventListener("click", () => closeWithdrawModal());
}
if (ui.withdrawModalCancel) {
  ui.withdrawModalCancel.addEventListener("click", () => closeWithdrawModal({ confirmed: false }));
}
if (ui.withdrawModalConfirm) {
  ui.withdrawModalConfirm.addEventListener("click", () => closeWithdrawModal({ confirmed: true }));
}
if (ui.withdrawModal) {
  ui.withdrawModal.addEventListener("click", (ev) => {
    if (ev.target === ui.withdrawModal && !document.body.classList.contains("withdraw-modal-loading")) {
      const isConfirm = document.body.classList.contains("withdraw-modal-confirm");
      closeWithdrawModal({ confirmed: isConfirm ? false : undefined });
    }
  });
}
if (ui.accountActivityFilters?.length) {
  ui.accountActivityFilters.forEach((btn) => {
    btn.addEventListener("click", () => {
      setAccountActivityFilter(btn.getAttribute("data-activity-filter") || "all");
      saveState();
    });
  });
}
if (ui.accountsToggle) {
  ui.accountsToggle.addEventListener("click", () => {
    const next = !document.body.classList.contains("accounts-open");
    setAccountsOpen(next);
  });
}
if (ui.accountsOverlay) {
  ui.accountsOverlay.addEventListener("click", () => setAccountsOpen(false));
}
if (ui.accountsBackBtn) {
  ui.accountsBackBtn.addEventListener("click", () => setAccountsOpen(false));
}
if (ui.notificationsToggle) {
  ui.notificationsToggle.addEventListener("click", () => {
    if (isAccountRestricted()) {
      if (ui.feedbackStatus) {
        ui.feedbackStatus.textContent = "Notifications are unavailable while your account is under review.";
        ui.feedbackStatus.style.color = "#ffd38f";
      }
      return;
    }
    const next = !document.body.classList.contains("notifications-open");
    setNotificationsOpen(next);
  });
}
if (ui.notificationsOverlay) {
  ui.notificationsOverlay.addEventListener("click", () => setNotificationsOpen(false));
}
if (ui.notificationsBackBtn) {
  ui.notificationsBackBtn.addEventListener("click", () => setNotificationsOpen(false));
}
if (ui.notificationsRefreshBtn) {
  ui.notificationsRefreshBtn.addEventListener("click", async () => {
    if (ui.notificationsRefreshBtn.classList.contains("is-loading")) return;
    ui.notificationsRefreshBtn.classList.add("is-loading");
    ui.notificationsRefreshBtn.classList.remove("is-success");
    if (ui.notificationsRefreshLabel) ui.notificationsRefreshLabel.textContent = "Refreshing...";
    const ok = await fetchNotifications({ silent: false });
    ui.notificationsRefreshBtn.classList.remove("is-loading");
    if (ok) {
      ui.notificationsRefreshBtn.classList.add("is-success");
      if (ui.notificationsRefreshLabel) ui.notificationsRefreshLabel.textContent = "Updated";
      setTimeout(() => {
        ui.notificationsRefreshBtn.classList.remove("is-success");
        if (ui.notificationsRefreshLabel) ui.notificationsRefreshLabel.textContent = "Refresh";
      }, 1100);
    } else {
      if (ui.notificationsRefreshLabel) ui.notificationsRefreshLabel.textContent = "Retry";
      setTimeout(() => {
        if (ui.notificationsRefreshLabel) ui.notificationsRefreshLabel.textContent = "Refresh";
      }, 1200);
    }
  });
}
if (ui.notificationsList) {
  ui.notificationsList.addEventListener("click", (ev) => {
    const item = ev.target instanceof HTMLElement ? ev.target.closest("[data-notification-id]") : null;
    if (!item) return;
    const action = ev.target instanceof HTMLElement ? ev.target.closest("[data-notification-action]") : null;
    if (action && action.dataset.notificationAction === "mark-read") {
      markNotificationRead(action.getAttribute("data-notification-id"));
      return;
    }
    markNotificationRead(item.getAttribute("data-notification-id"));
  });
}
if (ui.notificationsMarkAllBtn) {
  ui.notificationsMarkAllBtn.addEventListener("click", () => {
    markAllNotificationsRead();
  });
}
if (ui.openLoginBtn) {
  ui.openLoginBtn.addEventListener("click", () => {
    document.body.classList.add("login-open");
    setAccountsOpen(false);
    if (ui.loginPhone) ui.loginPhone.focus();
  });
}
if (ui.modeDemoBtn) {
  ui.modeDemoBtn.addEventListener("click", () => setGameMode("demo"));
}
if (ui.modeRealBtn) {
  ui.modeRealBtn.addEventListener("click", () => setGameMode("real"));
}
if (ui.mobileBalanceToggle) {
  ui.mobileBalanceToggle.addEventListener("click", () => {
    const next = !document.body.classList.contains("mobile-balance-open");
    if (next) {
      openMobileBalanceFor("deposit");
    } else {
      setMobileBalanceOpen(false);
    }
  });
}
if (ui.mobileWithdrawToggle) {
  ui.mobileWithdrawToggle.addEventListener("click", () => {
    openMobileBalanceFor("withdraw");
  });
}
if (ui.mobileBalanceOverlay) {
  ui.mobileBalanceOverlay.addEventListener("click", () => setMobileBalanceOpen(false));
}
if (ui.musicToggle) {
  ui.musicToggle.addEventListener("click", toggleMusicMute);
}
if (ui.growthApplyBtn) {
  ui.growthApplyBtn.addEventListener("click", () => {
    applyReferralCode();
  });
}
if (ui.growthCopyCodeBtn) {
  ui.growthCopyCodeBtn.addEventListener("click", () => {
    handleCopyReferralCode();
  });
}
if (ui.growthCopyLinkBtn) {
  ui.growthCopyLinkBtn.addEventListener("click", () => {
    handleCopyReferralLink();
  });
}
if (ui.growthShareBtn) {
  ui.growthShareBtn.addEventListener("click", () => {
    handleShareReferralNative();
  });
}
if (ui.growthShareWhatsappBtn) {
  ui.growthShareWhatsappBtn.addEventListener("click", () => {
    handleShareReferralPlatform("whatsapp");
  });
}
if (ui.growthShareTelegramBtn) {
  ui.growthShareTelegramBtn.addEventListener("click", () => {
    handleShareReferralPlatform("telegram");
  });
}
if (ui.growthShareXBtn) {
  ui.growthShareXBtn.addEventListener("click", () => {
    handleShareReferralPlatform("x");
  });
}
if (ui.growthApplyCode) {
  ui.growthApplyCode.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      applyReferralCode();
    }
  });
}
if (ui.growthClaimBtn) {
  ui.growthClaimBtn.addEventListener("click", () => {
    claimDailyReward();
  });
}
if (ui.growthBonusClaimBtn) {
  ui.growthBonusClaimBtn.addEventListener("click", () => {
    openReferralClaimModal();
  });
}
if (ui.referralClaimCancel) {
  ui.referralClaimCancel.addEventListener("click", () => {
    closeReferralClaimModal();
  });
}
if (ui.referralClaimConfirm) {
  ui.referralClaimConfirm.addEventListener("click", () => {
    confirmReferralClaimFromModal();
  });
}
if (ui.referralClaimModal) {
  ui.referralClaimModal.addEventListener("click", (ev) => {
    if (ev.target === ui.referralClaimModal) closeReferralClaimModal();
  });
}
if (ui.openCrashHistoryBtn) {
  ui.openCrashHistoryBtn.addEventListener("click", () => {
    openCrashHistoryModal();
  });
}
if (ui.crashHistoryCloseBtn) {
  ui.crashHistoryCloseBtn.addEventListener("click", () => {
    closeCrashHistoryModal();
  });
}
if (ui.crashHistoryLoadMoreBtn) {
  ui.crashHistoryLoadMoreBtn.addEventListener("click", () => {
    loadMoreCrashHistory();
  });
}
if (ui.crashHistoryLatestBtn) {
  ui.crashHistoryLatestBtn.addEventListener("click", () => {
    if (ui.crashHistoryList) ui.crashHistoryList.scrollTop = 0;
  });
}
if (ui.crashHistoryModal) {
  ui.crashHistoryModal.addEventListener("click", (ev) => {
    if (ev.target === ui.crashHistoryModal) closeCrashHistoryModal();
  });
}
if (ui.appUpdateLater) {
  ui.appUpdateLater.addEventListener("click", () => {
    setAppUpdateModalOpen(false);
  });
}
if (ui.appUpdateNow) {
  ui.appUpdateNow.addEventListener("click", () => {
    installNativeAppUpdateNow().catch(() => {});
  });
}
if (ui.appUpdateModal) {
  ui.appUpdateModal.addEventListener("click", (ev) => {
    if (ev.target === ui.appUpdateModal && !appUpdateInfo?.forceUpdate) setAppUpdateModalOpen(false);
  });
}
if (ui.growthRedeemBtn) {
  ui.growthRedeemBtn.addEventListener("click", () => {
    redeemGrowthPoints();
  });
}
if (ui.growthRedeemPoints) {
  ui.growthRedeemPoints.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      redeemGrowthPoints();
    }
  });
}
if (ui.feedbackSendBtn) {
  ui.feedbackSendBtn.addEventListener("click", () => {
    handleFeedbackSubmit();
  });
}
if (ui.installAppBtn) {
  ui.installAppBtn.addEventListener("click", () => {
    handleInstallAppClick();
  });
}
if (ui.feedbackRefreshBtn) {
  ui.feedbackRefreshBtn.addEventListener("click", () => {
    fetchMySupportRequests({ silent: false });
  });
}
if (ui.feedbackClearBtn) {
  ui.feedbackClearBtn.addEventListener("click", () => {
    clearMySupportRequests();
  });
}
if (ui.feedbackMessage) {
  ui.feedbackMessage.addEventListener("keydown", (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
      ev.preventDefault();
      handleFeedbackSubmit();
    }
  });
}
if (ui.accountRestrictionReportBtn) {
  ui.accountRestrictionReportBtn.addEventListener("click", () => {
    const supportCard = ui.feedbackMessage?.closest(".support-card");
    supportCard?.scrollIntoView({ behavior: lowPowerProfile ? "auto" : "smooth", block: "center" });
    if (ui.feedbackMessage) ui.feedbackMessage.focus();
    if (ui.feedbackStatus) {
      ui.feedbackStatus.textContent = "Describe what happened. Support will review your request and update status below.";
      ui.feedbackStatus.style.color = "#9ad9ff";
    }
  });
}

ui.houseEdge.addEventListener("change", () => {
  const parsed = Number(ui.houseEdge.value);
  if (!Number.isFinite(parsed)) return;
  state.houseEdgePercent = clamp(parsed, 0, 20);
  saveState();
  updateUi();
});

ui.verifyBtn.addEventListener("click", verifyPreviousRound);

window.addEventListener("resize", () => {
  resizeCanvas();
  if (!isMobileViewport()) {
    setMobileBalanceOpen(false);
    setAccountsOpen(false);
    setNotificationsOpen(false);
  }
  refreshMobileControls();
});
window.addEventListener("keydown", (ev) => {
  if (ev.key !== "Escape") return;
  if (document.body.classList.contains("app-update-open")) {
    if (!appUpdateInfo?.forceUpdate) setAppUpdateModalOpen(false);
    return;
  }
  if (document.body.classList.contains("crash-history-open")) {
    closeCrashHistoryModal();
    return;
  }
  if (document.body.classList.contains("referral-claim-open")) {
    closeReferralClaimModal();
    return;
  }
  if (document.body.classList.contains("withdraw-modal-open") && !document.body.classList.contains("withdraw-modal-loading")) {
    const isConfirm = document.body.classList.contains("withdraw-modal-confirm");
    closeWithdrawModal({ confirmed: isConfirm ? false : undefined });
    return;
  }
  document.body.classList.remove("login-open");
  setAccountsOpen(false);
  setMobileBalanceOpen(false);
  setNotificationsOpen(false);
});
window.addEventListener("beforeunload", () => {
  if (rafId) cancelAnimationFrame(rafId);
  if (riskSyncTimer) clearTimeout(riskSyncTimer);
  if (appUpdateCheckTimer) clearInterval(appUpdateCheckTimer);
  stopAudioLoops();
  if (appUpdateDownloadedBlobUrl) {
    URL.revokeObjectURL(appUpdateDownloadedBlobUrl);
    appUpdateDownloadedBlobUrl = "";
  }
});
window.addEventListener("beforeinstallprompt", (ev) => {
  ev.preventDefault();
  deferredInstallPrompt = ev;
  refreshInstallButtonState();
  updateInstallCta("Install is ready. Tap 'Install Android App'.", "#8df4ba");
});
window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  refreshInstallButtonState();
  updateInstallCta("App installed successfully.", "#8df4ba");
});
window.addEventListener("error", () => {
  if (ui.message) {
    ui.message.innerHTML = "<span class=\"bad\">Temporary issue detected. Reconnecting...</span>";
  }
});
window.addEventListener("unhandledrejection", () => {
  if (ui.message) {
    ui.message.innerHTML = "<span class=\"bad\">Connection issue detected. Please retry.</span>";
  }
});
window.addEventListener("online", () => {
  updateConnectivityState();
});
window.addEventListener("offline", () => {
  updateConnectivityState();
});

if (ui.loginPasswordToggle) {
  ui.loginPasswordToggle.addEventListener("click", () => {
    togglePasswordVisibility(ui.loginPassword, ui.loginPasswordToggle, "password");
  });
}
if (ui.loginConfirmPasswordToggle) {
  ui.loginConfirmPasswordToggle.addEventListener("click", () => {
    togglePasswordVisibility(ui.loginConfirmPassword, ui.loginConfirmPasswordToggle, "confirm password");
  });
}

if (ui.loginForm) {
  ui.loginForm.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const rawPhone = String(ui.loginPhone?.value || "").trim();
    const password = String(ui.loginPassword?.value || "").trim();
    const normalizedPhone = normalizeMpesaPhone(rawPhone);
    if (!normalizedPhone) {
      setLoginStatus("Enter a valid phone number (07... or 2547...).", "#ffb3b3");
      if (ui.loginPhone) ui.loginPhone.focus();
      return;
    }
    if (password.length < 4) {
      setLoginStatus("Password must be at least 4 characters.", "#ffb3b3");
      if (ui.loginPassword) ui.loginPassword.focus();
      return;
    }

    if (ui.loginBtn) ui.loginBtn.disabled = true;
    setLoginStatus(authMode === "create" ? "Creating account..." : "Signing in...", "#9ad9ff");

    try {
      if (authMode === "create") {
        const confirmPassword = String(ui.loginConfirmPassword?.value || "").trim();
        if (confirmPassword !== password) {
          setLoginStatus("Passwords do not match.", "#ffb3b3");
          if (ui.loginConfirmPassword) ui.loginConfirmPassword.focus();
          return;
        }
        const referralCode = String(ui.loginReferralCode?.value || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
        await apiJson("/api/auth/signup", {
          method: "POST",
          body: {
            phone: normalizedPhone,
            password,
            referralCode: referralCode || undefined,
          },
        });
      } else {
        await apiJson("/api/auth/login", {
          method: "POST",
          body: {
            phone: normalizedPhone,
            password,
          },
        });
      }

      const me = await apiJson("/api/auth/me");
      if (!me.authenticated || !me.user) throw new Error("Authentication failed");

      if (ui.loginBtn) ui.loginBtn.disabled = false;
      setAuthMode("login");
      document.body.classList.remove("login-open");
      await applyAuthMeSession(me, {
        greeting: me?.blocked ? "" : `Welcome, ${me.user.phone}.`,
      });
    } catch (err) {
      if (ui.loginBtn) ui.loginBtn.disabled = false;
      setLoginStatus(err.message || "Authentication failed.", "#ffb3b3");
    }
  });
}

if (ui.continueGuestBtn) {
  ui.continueGuestBtn.addEventListener("click", () => {
    apiJson("/api/auth/logout", { method: "POST" }).catch(() => {});
    document.body.classList.remove("login-open");
    setAuthState(false);
    setGameMode("demo", { silent: true });
    startGameIfNeeded();
  });
}

if (ui.authModeToggle) {
  ui.authModeToggle.addEventListener("click", () => {
    const nextMode = authMode === "login" ? "create" : "login";
    setAuthMode(nextMode);
    setLoginStatus(nextMode === "create" ? "Create a new account using your phone number." : "Enter phone number and password to sign in.");
    if (ui.loginPassword) ui.loginPassword.value = "";
    if (ui.loginConfirmPassword) ui.loginConfirmPassword.value = "";
    if (ui.loginReferralCode) ui.loginReferralCode.value = "";
  });
}

if (ui.logoutBtn) {
  ui.logoutBtn.addEventListener("click", logoutUser);
}

setAuthMode("login");
renderGrowthProfile();
refreshInstallButtonState();
setBootSplashVisible(true);
setBootStatus("Loading secure session...");
updateConnectivityState();
refreshApkDownloadLink().catch(() => {});
registerPwaServiceWorker().then((ok) => {
  if (!ok) return;
  if (!deferredInstallPrompt) {
    updateInstallCta("Android install supported. Use browser menu to install app.", "#9ad9ff");
  }
});

(async () => {
  const bootStart = Date.now();
  try {
    setBootStatus("Checking account session...");
    const me = await apiJson("/api/auth/me");
    if (me.authenticated && me.user) {
      await applyAuthMeSession(me, {
        greeting: me?.blocked ? "" : `Welcome back, ${me.user.phone}.`,
      });
      document.body.classList.remove("login-open");
      return;
    }
  } catch {
    // Fallback to guest mode below.
  } finally {
    if (!gameStarted) {
      state.currentUser = "Guest";
      state.growth = null;
      setAuthState(false);
      setLoginStatus("Guest mode active. Login for Real wallet access.");
      document.body.classList.remove("login-open");
      startGameIfNeeded();
      setGameMode("demo", { silent: true });
    }
    const minBootMs = 650;
    const remaining = Math.max(0, minBootMs - (Date.now() - bootStart));
    setTimeout(() => {
      setBootSplashVisible(false);
      updateConnectivityState();
    }, remaining);
  }
})();
