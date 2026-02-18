const STORAGE_KEY = "skyscrash_gamble_v1";
const AUTH_STORAGE_KEY = "skyscrash_login_v1";
const AUTH_USERS_STORAGE_KEY = "skyscrash_users_v1";
const AUDIO_UNLOCK_EVENTS = ["pointerdown", "keydown", "touchstart"];
const GROWTH_RATE = 0.085;
const TAKEOFF_X_RATE = 0.33;
const PLANE_SPRITE_SCALE = 0.64;
const MIN_DEPOSIT_KES = 50;
const MIN_WITHDRAW_KES = 50;
const WITHDRAW_TAX_RATE = 0.05;
const MAX_BET_PER_SLOT = 20000;
const CASHOUT_ENABLED = true;
const MIN_ONLINE_PLAYERS = 700;
const MAX_ONLINE_PLAYERS = 836;
const TRUST_SYNC_MS = 15000;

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
  accountActivity: [],
  accountActivityFilter: "all",
  gameMode: "demo",
  demoBalance: 100000,
  realBalance: 0,
  balance: 100000,
  currentUser: "Guest",
  musicMuted: false,
  lastBalanceRendered: null,
  depositProcessing: false,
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
    queue: [],
  },
  growth: null,
  trust: null,
  trustServerTime: 0,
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
  loginCopy: document.getElementById("login-copy"),
  loginPhone: document.getElementById("login-phone"),
  loginPassword: document.getElementById("login-password"),
  loginConfirmPassword: document.getElementById("login-confirm-password"),
  loginReferralCode: document.getElementById("login-referral-code"),
  loginBtn: document.getElementById("login-btn"),
  authModeToggle: document.getElementById("auth-mode-toggle"),
  continueGuestBtn: document.getElementById("continue-guest-btn"),
  loginStatus: document.getElementById("login-status"),
  withdrawModal: document.getElementById("withdraw-modal"),
  withdrawModalTitle: document.getElementById("withdraw-modal-title"),
  withdrawModalMessage: document.getElementById("withdraw-modal-message"),
  withdrawModalClose: document.getElementById("withdraw-modal-close"),
  logoutBtn: document.getElementById("logout-btn"),
  accountsToggle: document.getElementById("accounts-toggle"),
  accountsPanel: document.getElementById("accounts-panel"),
  accountsOverlay: document.getElementById("accounts-overlay"),
  accountUser: document.getElementById("account-user"),
  openLoginBtn: document.getElementById("open-login-btn"),
  accountBalance: document.getElementById("account-balance"),
  accountWithdrawAmount: document.getElementById("account-withdraw-amount"),
  accountWithdrawPhone: document.getElementById("account-withdraw-phone"),
  accountWithdrawBtn: document.getElementById("account-withdraw-btn"),
  accountWithdrawStatus: document.getElementById("account-withdraw-status"),
  accountActivityFilters: Array.from(document.querySelectorAll("[data-activity-filter]")),
  accountActivityList: document.getElementById("account-activity-list"),
  growthPoints: document.getElementById("growth-points"),
  growthStreak: document.getElementById("growth-streak"),
  growthReferralCode: document.getElementById("growth-referral-code"),
  growthReferrals: document.getElementById("growth-referrals"),
  growthApplyCode: document.getElementById("growth-apply-code"),
  growthApplyBtn: document.getElementById("growth-apply-btn"),
  growthClaimBtn: document.getElementById("growth-claim-btn"),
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
  riskPauseBanner: document.getElementById("risk-pause-banner"),
  ticker: document.getElementById("multiplier-ticker"),
  depositAmount: document.getElementById("deposit-amount"),
  depositBtn: document.getElementById("deposit-btn"),
  depositStatus: document.getElementById("deposit-status"),
  withdrawAmount: document.getElementById("withdraw-amount"),
  withdrawPhone: document.getElementById("withdraw-phone"),
  withdrawBtn: document.getElementById("withdraw-btn"),
  withdrawStatus: document.getElementById("withdraw-status"),
  historyText: document.getElementById("history-text"),
  balance: document.getElementById("balance"),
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
  playerFeed: document.getElementById("player-feed"),
  crashList: document.getElementById("crash-list"),
  mobileBetsToggle: document.getElementById("mobile-bets-toggle"),
  mobileBetsOverlay: document.getElementById("mobile-bets-overlay"),
  mobileBalanceToggle: document.getElementById("mobile-balance-toggle"),
  mobileBalanceOverlay: document.getElementById("mobile-balance-overlay"),
  musicToggle: document.getElementById("music-toggle"),
  cashoutPopup: document.getElementById("cashout-popup"),
  cashoutPopupAmount: document.getElementById("cashout-popup-amount"),
  cashoutPopupMeta: document.getElementById("cashout-popup-meta"),
  trustUsers: document.getElementById("trust-users"),
  trustRounds: document.getElementById("trust-rounds"),
  trustPayout: document.getElementById("trust-payout"),
  trustUpdated: document.getElementById("trust-updated"),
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
let cashoutPopupTimer = null;
let riskSyncTimer = null;
let trustSyncTimer = null;
let roundSyncBusy = false;
const audio = {
  unlocked: false,
  pendingUnlockBind: false,
  music: null,
  rhythm: null,
  sfx: {},
};

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function normalizeAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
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

async function apiJson(path, options = {}) {
  const response = await fetch(path, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    credentials: "same-origin",
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data && typeof data.error === "string" ? data.error : `HTTP ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.payload = data;
    throw err;
  }
  return data;
}

function applyMusicUi() {
  if (!ui.musicToggle) return;
  const isOn = !state.musicMuted;
  ui.musicToggle.textContent = `Music: ${isOn ? "On" : "Off"}`;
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
  audio.music.preload = "auto";
  audio.music.addEventListener("ended", () => {
    if (!state.musicMuted) audio.music.play().catch(() => {});
  });

  audio.rhythm = new Audio("assets/audio/rhythm-loop.mp3");
  audio.rhythm.loop = true;
  audio.rhythm.volume = 0.08;
  audio.rhythm.preload = "auto";
  audio.rhythm.addEventListener("ended", () => {
    if (!state.musicMuted) audio.rhythm.play().catch(() => {});
  });

  audio.sfx.bet = new Audio("assets/audio/sfx-bet.mp3");
  audio.sfx.bet.volume = 0.26;
  audio.sfx.cashout = new Audio("assets/audio/sfx-cashout.mp3");
  audio.sfx.cashout.volume = 0.22;
  audio.sfx.crash = new Audio("assets/audio/sfx-crash.mp3");
  audio.sfx.crash.volume = 0.35;
  audio.sfx.start = new Audio("assets/audio/sfx-bet.mp3");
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

function syncActiveWallet() {
  if (state.gameMode === "real") {
    state.realBalance = Number(state.balance.toFixed(2));
  } else {
    state.demoBalance = Number(state.balance.toFixed(2));
  }
}

function refreshModeUi() {
  const isReal = state.gameMode === "real";
  document.body.classList.toggle("mode-real", isReal);
  if (ui.modeDemoBtn) ui.modeDemoBtn.classList.toggle("active", !isReal);
  if (ui.modeRealBtn) ui.modeRealBtn.classList.toggle("active", isReal);
  const canUseDeposit = !isReal || (isReal && isAuthenticated());
  const canUseWithdraw = isReal && isAuthenticated();
  if (ui.depositBtn) ui.depositBtn.disabled = !canUseDeposit || state.depositProcessing;
  if (ui.depositAmount) ui.depositAmount.disabled = !canUseDeposit || state.depositProcessing;
  if (ui.withdrawBtn) ui.withdrawBtn.disabled = !canUseWithdraw;
  if (ui.withdrawAmount) ui.withdrawAmount.disabled = !canUseWithdraw;
  if (ui.withdrawPhone) ui.withdrawPhone.disabled = !canUseWithdraw;
  if (ui.accountWithdrawBtn) ui.accountWithdrawBtn.disabled = !canUseWithdraw;
  if (ui.accountWithdrawAmount) ui.accountWithdrawAmount.disabled = !canUseWithdraw;
  if (ui.accountWithdrawPhone) ui.accountWithdrawPhone.disabled = !canUseWithdraw;
  if (!canUseWithdraw) {
    if (isReal) setDepositStatus(`Minimum deposit is KES ${MIN_DEPOSIT_KES}.`);
    else setDepositStatus("Demo wallet top-up (virtual funds).");
    setWithdrawStatus("Switch to Real mode and login to withdraw.");
    setAccountWithdrawStatus("Switch to Real mode and login to withdraw.");
  } else {
    setDepositStatus(`Minimum deposit is KES ${MIN_DEPOSIT_KES}.`);
    setWithdrawStatus(`Minimum withdrawal is KES ${MIN_WITHDRAW_KES}.`);
    setAccountWithdrawStatus(`Minimum withdrawal is KES ${MIN_WITHDRAW_KES}.`);
  }
}

function setGameMode(mode, opts = {}) {
  const nextMode = mode === "real" ? "real" : "demo";
  if (state.depositProcessing) {
    if (!opts.silent) setDepositStatus("Wait for the current deposit request to finish.", "#ffb3b3");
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

function setAuthMode(mode) {
  authMode = mode === "create" ? "create" : "login";
  const creating = authMode === "create";
  document.body.classList.toggle("auth-create-mode", creating);
  if (ui.loginTitle) ui.loginTitle.textContent = creating ? "Create Account" : "Welcome Back";
  if (ui.loginCopy) ui.loginCopy.textContent = creating
    ? "Create an account using your valid phone number."
    : "Sign in with your phone number and password.";
  if (ui.loginBtn) ui.loginBtn.textContent = creating ? "Create Account" : "Login";
  if (ui.authModeToggle) ui.authModeToggle.textContent = creating ? "Back to login" : "Create account";
  if (ui.loginConfirmPassword) ui.loginConfirmPassword.value = "";
  if (ui.loginReferralCode && !creating) ui.loginReferralCode.value = "";
}

function logoutUser() {
  apiJson("/api/auth/logout", { method: "POST" }).catch(() => {});
  syncActiveWallet();
  persistCurrentUserAccount();
  clearSavedLogin();
  setAuthState(false);
  setAuthMode("login");
  state.accountActivity = [];
  state.growth = null;
  setAccountActivityFilter("all");
  renderGrowthProfile();
  setMobileBetsOpen(false);
  setMobileBalanceOpen(false);
  if (ui.withdrawPhone) ui.withdrawPhone.value = "";
  if (ui.accountWithdrawPhone) ui.accountWithdrawPhone.value = "";
  if (ui.loginPassword) ui.loginPassword.value = "";
  if (ui.loginConfirmPassword) ui.loginConfirmPassword.value = "";
  setGameMode("demo", { silent: true });
  setLoginStatus("Logged out. You can continue in Demo or login again.", "#9ad9ff");
}

function setAuthState(isAuthed) {
  document.body.classList.toggle("authenticated", isAuthed);
  if (isAuthed) document.body.classList.remove("login-open");
  if (!isAuthed) {
    document.body.classList.remove("accounts-open");
    if (state.gameMode === "real") {
      state.gameMode = "demo";
      state.balance = state.demoBalance;
    }
    state.growth = null;
  }
  if (ui.accountsToggle) ui.accountsToggle.setAttribute("aria-expanded", "false");
  refreshModeUi();
  renderGrowthProfile();
}

function setAccountsOpen(open) {
  const canOpen = !isMobileViewport();
  const nextOpen = canOpen && !!open;
  document.body.classList.toggle("accounts-open", nextOpen);
  if (ui.accountsToggle) {
    ui.accountsToggle.setAttribute("aria-expanded", String(nextOpen));
    ui.accountsToggle.setAttribute("aria-label", nextOpen ? "Close account panel" : "Open account panel");
  }
}

function closeWithdrawModal() {
  document.body.classList.remove("withdraw-modal-open", "withdraw-modal-loading", "withdraw-modal-result");
  if (ui.withdrawModal) ui.withdrawModal.setAttribute("aria-hidden", "true");
  if (withdrawModalTimer) {
    clearTimeout(withdrawModalTimer);
    withdrawModalTimer = null;
  }
}

function showWithdrawModalLoading() {
  if (!ui.withdrawModalTitle || !ui.withdrawModalMessage) return;
  document.body.classList.add("withdraw-modal-open", "withdraw-modal-loading");
  document.body.classList.remove("withdraw-modal-result");
  ui.withdrawModal.setAttribute("aria-hidden", "false");
  ui.withdrawModalTitle.textContent = "Processing Withdrawal";
  ui.withdrawModalMessage.textContent = "Please wait as we process your request...";
}

function showWithdrawModalResult(message) {
  if (!ui.withdrawModalTitle || !ui.withdrawModalMessage) return;
  document.body.classList.add("withdraw-modal-open", "withdraw-modal-result");
  document.body.classList.remove("withdraw-modal-loading");
  ui.withdrawModal.setAttribute("aria-hidden", "false");
  ui.withdrawModalTitle.textContent = "Withdrawal Submitted";
  ui.withdrawModalMessage.textContent = message;
}

function applyDefaultTransactionPhone(phone) {
  const normalized = normalizeMpesaPhone(phone);
  if (!normalized) return;
  if (ui.withdrawPhone) ui.withdrawPhone.value = normalized;
  if (ui.accountWithdrawPhone) ui.accountWithdrawPhone.value = normalized;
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
  state.balance = state.gameMode === "real" ? state.realBalance : state.demoBalance;
  syncBetControlsFromState();
  setMobileBetsOpen(false);
  setMobileBalanceOpen(false);
  refreshMobileControls();
  setDepositProcessing(false);
  refreshModeUi();
  setAccountActivityFilter(state.accountActivityFilter || "all");
  renderGrowthProfile();
  renderTrustSnapshot();
  seedTickerValues();
  renderTicker();
  renderCrashHistory();
  resizeCanvas();
  updateUi();
  preloadGraphics();
  initVantaBackground();
  initParticlesBackground();
  playIntroMotion();
  startWaiting();
  if (riskSyncTimer) clearTimeout(riskSyncTimer);
  scheduleRoundSync(120);
  if (trustSyncTimer) clearTimeout(trustSyncTimer);
  scheduleTrustSync(400);
  fetchTrustSnapshot().catch(() => {});
  if (isAuthenticated()) fetchGrowthProfile().catch(() => {});
  rafId = requestAnimationFrame(tick);
}

function scheduleRoundSync(delayMs = 300) {
  const delay = Math.max(80, Number(delayMs) || 300);
  if (riskSyncTimer) clearTimeout(riskSyncTimer);
  riskSyncTimer = setTimeout(async () => {
    await syncRiskPauseState();
    const nextDelay = state.serverRoundStatus === "running" ? 100 : 320;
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
    const data = await apiJson("/api/game/state");
    const paused = !!data?.risk?.bettingPaused;
    const reason = typeof data?.risk?.pauseReason === "string" ? data.risk.pauseReason : "";
    state.bettingPaused = paused;
    state.pauseReason = reason;
    if (Number.isFinite(Number(data?.betFinalizeMs)) && Number(data.betFinalizeMs) >= 0) {
      state.betFinalizeMs = Number(data.betFinalizeMs);
    }

    const round = data?.round;
    if (round && Number.isInteger(round.id)) {
      state.round = round.id;
      state.crashAt = Number(round.crashPoint) || state.crashAt;
      state.serverRoundStatus = typeof round.status === "string" ? round.status : state.serverRoundStatus;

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
  } catch {
    // Ignore transient sync errors.
  } finally {
    roundSyncBusy = false;
  }
}

function isTinyMobileViewport() {
  return window.matchMedia("(max-width: 390px)").matches;
}

function isMobileViewport() {
  return window.matchMedia("(max-width: 980px)").matches;
}

function refreshMobileControls() {
  const betsOpen = document.body.classList.contains("mobile-bets-open");
  const balanceOpen = document.body.classList.contains("mobile-balance-open");

  if (ui.mobileBetsToggle) {
    ui.mobileBetsToggle.setAttribute("aria-expanded", String(betsOpen));
    ui.mobileBetsToggle.textContent = betsOpen ? "Close Bets" : "Bets";
  }
  if (ui.mobileBalanceToggle) {
    ui.mobileBalanceToggle.setAttribute("aria-expanded", String(balanceOpen));
    ui.mobileBalanceToggle.textContent = balanceOpen ? "Close" : "Top Up +";
    ui.mobileBalanceToggle.setAttribute(
      "aria-label",
      balanceOpen ? "Close deposit and withdrawal actions" : "Open deposit and withdrawal actions"
    );
  }
}

function setMobileBetsOpen(open) {
  const nextOpen = isTinyMobileViewport() ? !!open : false;
  if (nextOpen) document.body.classList.remove("mobile-balance-open");
  document.body.classList.toggle("mobile-bets-open", nextOpen);
  refreshMobileControls();
}

function setMobileBalanceOpen(open) {
  const nextOpen = isMobileViewport() ? !!open : false;
  if (nextOpen) document.body.classList.remove("mobile-bets-open");
  document.body.classList.toggle("mobile-balance-open", nextOpen);
  refreshMobileControls();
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
  for (let i = 0; i < 40; i += 1) {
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
    const firePromises = [];
    for (let i = 0; i < 8; i += 1) {
      firePromises.push(loadImage(`assets/graphics/fireframes/fire${String(i).padStart(2, "0")}.png`));
    }
    const [planeBlue, planeRed, speedTrail, star1, star2, star3, ...fireFrames] = await Promise.all([
      loadImage("assets/graphics/plane-blue.png"),
      loadImage("assets/graphics/plane-red.png"),
      loadImage("assets/graphics/speed.png"),
      loadImage("assets/graphics/star1.png"),
      loadImage("assets/graphics/star2.png"),
      loadImage("assets/graphics/star3.png"),
      ...firePromises,
    ]);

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
  if (!window.tsParticles || !document.getElementById("bg-particles")) return;
  try {
    await window.tsParticles.load({
      id: "bg-particles",
      options: {
        fpsLimit: 60,
        background: { color: { value: "transparent" } },
        particles: {
          number: { value: 90, density: { enable: true, width: 1400, height: 800 } },
          color: { value: ["#3bd4ff", "#31e49d", "#a46bff"] },
          opacity: { value: { min: 0.12, max: 0.45 } },
          size: { value: { min: 1, max: 3.2 } },
          move: { enable: true, speed: 0.8, outModes: { default: "out" } },
          links: { enable: true, distance: 125, opacity: 0.14, color: "#7bcfff", width: 1 },
        },
        interactivity: {
          events: {
            onHover: { enable: true, mode: "grab" },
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
  if (!ui.riskPauseBanner) return;
  if (!state.bettingPaused) {
    ui.riskPauseBanner.hidden = true;
    ui.riskPauseBanner.textContent = "Betting paused for safety.";
    return;
  }
  ui.riskPauseBanner.hidden = false;
  ui.riskPauseBanner.textContent = state.pauseReason
    ? `Betting paused: ${state.pauseReason}`
    : "Betting paused for safety.";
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
    if (ui.growthReferrals) ui.growthReferrals.textContent = "0";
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
  const referredByCode = String(growth.referredByCode || "");
  const referrals = Number(growth.totalReferrals ?? growth.totalReferredUsers ?? 0);
  const claimAvailable = !!growth?.missions?.dailyClaim?.available;
  const firstBetDone = !!growth?.missions?.firstBetTodayDone;
  const firstDepositDone = !!growth?.missions?.firstDepositTodayDone;

  if (ui.growthPoints) ui.growthPoints.textContent = fmtWhole(points);
  if (ui.growthStreak) ui.growthStreak.textContent = fmtWhole(streak);
  if (ui.growthReferralCode) ui.growthReferralCode.textContent = myCode || "-";
  if (ui.growthReferrals) ui.growthReferrals.textContent = fmtWhole(referrals);

  const canApplyReferral = !referredByCode;
  if (ui.growthApplyCode) {
    ui.growthApplyCode.disabled = !canApplyReferral;
    ui.growthApplyCode.placeholder = canApplyReferral
      ? "Enter referral code"
      : `Referral locked (${referredByCode})`;
  }
  if (ui.growthApplyBtn) ui.growthApplyBtn.disabled = !canApplyReferral;

  if (ui.growthClaimBtn) {
    ui.growthClaimBtn.disabled = !claimAvailable;
    ui.growthClaimBtn.textContent = claimAvailable ? "Claim Daily Reward" : "Daily Claimed";
  }

  if (ui.growthMissionClaim) ui.growthMissionClaim.textContent = `Daily claim: ${claimAvailable ? "pending" : "done"}`;
  if (ui.growthMissionBet) ui.growthMissionBet.textContent = `First bet today: ${firstBetDone ? "done" : "pending"}`;
  if (ui.growthMissionDeposit) ui.growthMissionDeposit.textContent = `First deposit today: ${firstDepositDone ? "done" : "pending"}`;
  renderGrowthBoard(growth.leaderboard);

  if (claimAvailable) {
    setGrowthStatus("Daily reward available. Claim now.", "#9ad9ff");
  } else if (referredByCode) {
    setGrowthStatus(`Referral linked with ${referredByCode}.`, "#8df4ba");
  } else {
    setGrowthStatus("Referral code can only be applied once.");
  }
}

function applyGrowthProfile(profile, statusText = "", statusColor = "#8df4ba") {
  if (profile && typeof profile === "object") {
    state.growth = profile;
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

  try {
    const data = await apiJson("/api/growth/profile");
    if (data?.growth && typeof data.growth === "object") {
      state.growth = data.growth;
      renderGrowthProfile();
      return data.growth;
    }
  } catch (err) {
    if (!silent) setGrowthStatus(err.message || "Growth sync failed.", "#ffb3b3");
  }

  return null;
}

async function claimDailyReward() {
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

function renderTrustSnapshot() {
  const trust = state.trust;
  if (!trust || typeof trust !== "object") {
    if (ui.trustUsers) ui.trustUsers.textContent = "0";
    if (ui.trustRounds) ui.trustRounds.textContent = "0";
    if (ui.trustPayout) ui.trustPayout.textContent = "0.00%";
    if (ui.trustUpdated) ui.trustUpdated.textContent = "Updated: -";
    return;
  }

  if (ui.trustUsers) ui.trustUsers.textContent = fmtWhole(trust.users);
  if (ui.trustRounds) ui.trustRounds.textContent = fmtWhole(trust.rounds);
  if (ui.trustPayout) ui.trustPayout.textContent = `${Number(trust.payoutRatioPercent || 0).toFixed(2)}%`;
  if (ui.trustUpdated) {
    const updateAt = Number(state.trustServerTime || 0);
    ui.trustUpdated.textContent = updateAt > 0
      ? `Updated: ${new Date(updateAt).toLocaleTimeString("en-KE")}`
      : "Updated: -";
  }
}

async function fetchTrustSnapshot() {
  try {
    const data = await apiJson("/api/public/trust");
    if (!data?.trust || typeof data.trust !== "object") return;
    state.trust = data.trust;
    state.trustServerTime = Number(data.serverTime) || Date.now();
    renderTrustSnapshot();
  } catch {
    // Keep prior trust snapshot on transient errors.
  }
}

function scheduleTrustSync(delayMs = TRUST_SYNC_MS) {
  const delay = Math.max(1000, Number(delayMs) || TRUST_SYNC_MS);
  if (trustSyncTimer) clearTimeout(trustSyncTimer);
  trustSyncTimer = setTimeout(async () => {
    await fetchTrustSnapshot();
    scheduleTrustSync(TRUST_SYNC_MS);
  }, delay);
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
      await loadWalletActivity();
      if (result?.wallet?.growth && typeof result.wallet.growth === "object") {
        state.growth = result.wallet.growth;
        renderGrowthProfile();
      }
      setDepositStatus(`Deposit confirmed: ${fmtMoney(rounded)} added.`, "#8df4ba");
      if (ui.depositAmount) ui.depositAmount.value = String(MIN_DEPOSIT_KES);
      setDepositProcessing(false);
      saveState();
      updateUi();
      return;
    } catch (err) {
      setDepositProcessing(false);
      setDepositStatus(err.message || "Deposit failed.", "#ffb3b3");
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
    addAccountActivity("deposit", rounded, note);
    if (ui.depositAmount) ui.depositAmount.value = String(MIN_DEPOSIT_KES);
    setDepositProcessing(false);
    saveState();
    updateUi();
  }, 850);
}

async function processWithdraw(amountRaw, phoneRaw, setStatus) {
  if (state.gameMode !== "real" || !isAuthenticated()) {
    setStatus("Switch to Real mode and login to withdraw.", "#ffb3b3");
    return false;
  }

  const amount = Number(amountRaw);
  const normalizedPhone = normalizeMpesaPhone(phoneRaw);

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

  try {
    const result = await apiJson("/api/wallet/withdraw", {
      method: "POST",
      body: {
        amount: payout,
        phone: normalizedPhone,
      },
    });

    const newBalance = Number(result?.wallet?.balance);
    if (Number.isFinite(newBalance)) {
      state.realBalance = newBalance;
      if (state.gameMode === "real") state.balance = newBalance;
    }

    await loadWalletActivity();
    setStatus(
      `Withdrawal requested ${fmtMoney(payout)} to ${normalizedPhone}. Tax ${fmtMoney(tax)} (${(WITHDRAW_TAX_RATE * 100).toFixed(1)}%) deducted; amount to receive ${fmtMoney(netPayout)}.`,
      "#8df4ba"
    );
    showWithdrawModalLoading();
    if (withdrawModalTimer) clearTimeout(withdrawModalTimer);
    withdrawModalTimer = setTimeout(() => {
      const msg = `${fmtMoney(netPayout)} to ${normalizedPhone} has been submitted after ${fmtMoney(tax)} tax deduction.`;
      showWithdrawModalResult(msg);
      withdrawModalTimer = null;
    }, 950);
    saveState();
    updateUi();
    return true;
  } catch (err) {
    const message = err.message || "Withdrawal failed.";
    setStatus(message, "#ffb3b3");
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
  const success = await processWithdraw(ui.withdrawAmount?.value, ui.withdrawPhone?.value, mirrorStatus);
  if (!success) return;
  if (ui.withdrawPhone) ui.withdrawPhone.value = normalizeMpesaPhone(ui.withdrawPhone.value) || ui.withdrawPhone.value;
}

async function handleAccountPanelWithdraw() {
  const mirrorStatus = (text, color) => {
    setAccountWithdrawStatus(text, color);
    setWithdrawStatus(text, color);
  };
  const success = await processWithdraw(ui.accountWithdrawAmount?.value, ui.accountWithdrawPhone?.value, mirrorStatus);
  if (!success) return;
  if (ui.accountWithdrawPhone) {
    ui.accountWithdrawPhone.value = normalizeMpesaPhone(ui.accountWithdrawPhone.value) || ui.accountWithdrawPhone.value;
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
        .filter((x) => x >= 1 && x <= 45)
        .slice(0, 8);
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

function renderCrashHistory(highlightLatest = false) {
  ui.crashList.innerHTML = "";
  state.history.forEach((v, idx) => {
    const chip = document.createElement("span");
    chip.className = "chip";
    if (v < 2) chip.classList.add("low");
    else if (v < 10) chip.classList.add("mid");
    else chip.classList.add("high");
    if (highlightLatest && idx === 0) chip.classList.add("chip-new");
    chip.textContent = fmtMult(v);
    ui.crashList.appendChild(chip);
  });

  ui.historyText.textContent = state.history.length
    ? `Recent: ${state.history.map((m) => fmtMult(m)).join("  ")}`
    : "Recent: none";
}

function addCrashHistory(v) {
  state.history.unshift(v);
  state.history = state.history.slice(0, 8);
  state.tickerValues.unshift(v);
  state.tickerValues = state.tickerValues.slice(0, 26);
  renderCrashHistory(true);
  renderTicker();
}

function resetFakeRound() {
  state.fake.queue = [];
  state.fake.payoutLive = 0;

  const previousOnline = state.fake.onlinePlayers || randInt(780, MAX_ONLINE_PLAYERS);
  const onlinePlayers = clamp(previousOnline + randInt(-10, 14), MIN_ONLINE_PLAYERS, MAX_ONLINE_PLAYERS);
  const roundCap = Math.max(180, Math.floor(onlinePlayers * 0.74));
  const roundFloor = Math.max(120, Math.floor(onlinePlayers * 0.4));
  const roundPlayersTarget = randInt(roundFloor, Math.max(roundFloor, roundCap));
  const roundPlayersStart = randInt(
    Math.max(30, Math.floor(roundPlayersTarget * 0.5)),
    Math.max(42, Math.floor(roundPlayersTarget * 0.72))
  );

  state.fake.onlinePlayers = onlinePlayers;
  state.fake.roundPlayersStart = roundPlayersStart;
  state.fake.roundPlayersTarget = roundPlayersTarget;
  state.fake.roundPlayers = roundPlayersStart;
  state.fake.nextOnlineShiftAt = performance.now() + randInt(450, 1250);
  state.fake.lastOnlineUpdateAt = performance.now();

  const sample = 700;
  const crashTime = Math.log(Math.max(state.crashAt, 1.01)) / GROWTH_RATE;
  let pool = 0;

  for (let i = 0; i < sample; i += 1) {
    const wager = randInt(20, 950);
    pool += wager;

    const r = Math.random();
    const autoAt = r < 0.55 ? Number((1.1 + Math.random() * 1.2).toFixed(2)) : r < 0.9
      ? Number((2 + Math.random() * 4.4).toFixed(2))
      : Number((6 + Math.random() * 11).toFixed(2));

    if (autoAt < state.crashAt) {
      state.fake.queue.push({
        atSec: Math.log(autoAt) / GROWTH_RATE,
        kind: "cash",
        name: `P${randInt(1000, 9999)}`,
        payout: wager * autoAt,
        wager,
        m: autoAt,
      });
    } else {
      state.fake.queue.push({
        atSec: crashTime + Math.random() * 0.3,
        kind: "loss",
        name: `P${randInt(1000, 9999)}`,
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
  const minOnlineForRound = Math.ceil((state.fake.roundPlayers || 0) / 0.74);
  nextOnline = Math.max(nextOnline, minOnlineForRound);
  state.fake.onlinePlayers = clamp(nextOnline, MIN_ONLINE_PLAYERS, MAX_ONLINE_PLAYERS);

  const maxRoundByOnline = Math.floor(state.fake.onlinePlayers * 0.74);
  state.fake.roundPlayersTarget = Math.min(state.fake.roundPlayersTarget, maxRoundByOnline);
  state.fake.roundPlayers = Math.min(state.fake.roundPlayers, maxRoundByOnline);

  state.fake.nextOnlineShiftAt = ts + randInt(480, 1400);
  state.fake.lastOnlineUpdateAt = ts;
}

function updateWaitingPlayerRamp(ts) {
  if (state.status !== "waiting") return;
  const start = state.fake.roundPlayersStart || state.fake.roundPlayers || 0;
  const maxRoundByOnline = Math.floor(state.fake.onlinePlayers * 0.74);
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
    n += 1;
    if (e.kind === "cash") {
      state.fake.payoutLive += e.payout;
      pushFeed(`${e.name} exited ${fmtMult(e.m)} -> ${fmtMoney(e.payout)}`, "good");
    } else {
      pushFeed(`${e.name} lost ${fmtMoney(e.wager)}`, "bad");
    }
  }
}

function updateUi(dt = 1 / 60) {
  updateRiskPauseBanner();
  ui.round.textContent = `Round #${state.round}`;
  ui.multiplier.textContent = fmtMult(state.multiplier);
  if (state.status === "crashed") {
    ui.multiplier.style.color = "#ff5f6d";
    ui.multiplier.style.textShadow = "0 10px 28px rgba(255, 95, 109, 0.45)";
  } else {
    ui.multiplier.style.color = "#f4f8ff";
    ui.multiplier.style.textShadow = "0 10px 28px rgba(0, 0, 0, 0.4)";
  }

  ui.balance.textContent = fmtMoney(state.balance);
  if (ui.accountBalance) ui.accountBalance.textContent = fmtMoney(state.balance);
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

  if (!state.counterDisplay.initialized) {
    state.counterDisplay.online = state.fake.onlinePlayers;
    state.counterDisplay.inRound = state.fake.roundPlayers;
    state.counterDisplay.pool = state.fake.poolTotal;
    state.counterDisplay.payout = state.fake.payoutLive;
    state.counterDisplay.initialized = true;
  }

  state.counterDisplay.online = easeValue(state.counterDisplay.online, state.fake.onlinePlayers, dt, 8.5);
  state.counterDisplay.inRound = easeValue(state.counterDisplay.inRound, state.fake.roundPlayers, dt, 9.2);
  state.counterDisplay.pool = easeValue(state.counterDisplay.pool, state.fake.poolTotal, dt, 7.2);
  state.counterDisplay.payout = easeValue(state.counterDisplay.payout, state.fake.payoutLive, dt, 8.4);
  const displayCap = state.counterDisplay.online * 0.74;
  state.counterDisplay.inRound = Math.min(state.counterDisplay.inRound, displayCap);

  ui.onlineCount.textContent = Math.round(state.counterDisplay.online).toLocaleString();
  ui.roundCount.textContent = Math.round(state.counterDisplay.inRound).toLocaleString();
  if (ui.roundCountShadow) ui.roundCountShadow.textContent = Math.round(state.counterDisplay.inRound).toLocaleString();
  if (ui.playersLiveText) {
    const ago = state.fake.lastOnlineUpdateAt ? Math.max(0, (performance.now() - state.fake.lastOnlineUpdateAt) / 1000) : 0;
    ui.playersLiveText.textContent = ago < 0.7 ? "Live sync: just now" : `Live sync: ${ago.toFixed(1)}s ago`;
  }
  ui.poolTotal.textContent = fmtMoney(state.counterDisplay.pool);
  ui.payoutTotal.textContent = fmtMoney(state.counterDisplay.payout);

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
  const ratio = window.devicePixelRatio || 1;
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
  for (let i = 0; i < 58; i += 1) {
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

function drawFlight(dt = 1 / 60) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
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
  drawAmbientStars(w, h, Math.max(0.001, dt) * 0.45);

  const rays = 18;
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

  const glow = ctx.createRadialGradient(w * 0.43, h * 0.48, 40, w * 0.43, h * 0.5, w * 0.72);
  glow.addColorStop(0, "rgba(85,194,255,0.32)");
  glow.addColorStop(0.6, "rgba(22,92,138,0.14)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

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
    const eased = 1 - Math.exp(-TAKEOFF_X_RATE * p.x);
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

  ctx.globalCompositeOperation = "screen";
  const shimmer = ctx.createLinearGradient(launchX, baselineY, lx, ly);
  shimmer.addColorStop(0, "rgba(255,255,255,0)");
  shimmer.addColorStop(clamp((Math.sin(phase) + 1) * 0.5, 0.04, 0.96), "rgba(255,255,255,0.9)");
  shimmer.addColorStop(1, "rgba(255,255,255,0)");
  ctx.strokeStyle = shimmer;
  ctx.lineWidth = 1.45 + speedFactor * 0.9;
  ctx.shadowBlur = 0;
  ctx.stroke(curvePath);

  // Tip spark cluster for "charged" feeling.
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
  const follow = 1 - Math.exp(-(state.status === "running" ? 12 : 8) * dt);
  state.planeDrawX += (lx - state.planeDrawX) * follow;
  state.planeDrawY += (ly - state.planeDrawY) * follow;
  state.planeVelX = (state.planeDrawX - prevX) / Math.max(dt, 0.001);
  state.planeVelY = (state.planeDrawY - prevY) / Math.max(dt, 0.001);

  if (state.status !== "crashed") pushPlaneTrail(state.planeDrawX, state.planeDrawY, state.planeAngle);
  fadePlaneTrail(dt);

  if (state.status === "crashed" && state.crashStartedAt) {
    const p = clamp((performance.now() - state.crashStartedAt) / state.crashDurationMs, 0, 1);
    const fxX = state.planeDrawX + 110 * p;
    const fxY = state.planeDrawY + 165 * p * p;
    drawCrashParticles(dt);
    drawCrashTrail(state.planeDrawX, state.planeDrawY, fxX, fxY, p);
    drawPlane(fxX, fxY, state.planeAngle + p * 1.2, true);
  } else {
    drawPlaneMotionBlur();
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
      ui.verifyResult.innerHTML = `<span class=\"good\">Verified (cap ${fmtMult(result.computedCrashPointCap)}).</span>`;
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
    } catch (err) {
      updateBetStatus(slot, `Cashout failed: ${err.message}`, "#ffb3b3");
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
  state.fake.roundPlayers = Math.min(runTarget, Math.floor(state.fake.onlinePlayers * 0.74));
  state.fake.poolTotal = Math.max(state.fake.poolTotal, state.fake.poolTotalTarget || state.fake.poolTotal);
  state.planeDrawX = NaN;
  state.planeDrawY = NaN;
  state.planeVelX = 0;
  state.planeVelY = 0;
  state.planeTrail = [];
  ui.waitTimer.textContent = "In flight";
  playSfx("start");
  pushFeed(`${state.fake.roundPlayers} players in this round. Pool ${fmtMoney(state.fake.poolTotal)}.`);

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
  pushFeed(`Round ${state.round} crashed ${fmtMult(state.crashAt)} | payout ${fmtMoney(state.fake.payoutLive)} / pool ${fmtMoney(state.fake.poolTotal)}`);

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
  const dt = (ts - state.lastTs) / 1000;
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
  updateUi(dt);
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
      if (placed) setMobileBetsOpen(false);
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
    const fixed = Number(btn.getAttribute("data-set"));
    const next = sanitizeBetAmount(fixed);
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
if (ui.withdrawPhone) {
  ui.withdrawPhone.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") handleWithdrawMpesa();
  });
}
if (ui.accountWithdrawBtn) ui.accountWithdrawBtn.addEventListener("click", handleAccountPanelWithdraw);
if (ui.accountWithdrawAmount) {
  ui.accountWithdrawAmount.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") handleAccountPanelWithdraw();
  });
}
if (ui.accountWithdrawPhone) {
  ui.accountWithdrawPhone.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") handleAccountPanelWithdraw();
  });
}
if (ui.withdrawModalClose) {
  ui.withdrawModalClose.addEventListener("click", closeWithdrawModal);
}
if (ui.withdrawModal) {
  ui.withdrawModal.addEventListener("click", (ev) => {
    if (ev.target === ui.withdrawModal && !document.body.classList.contains("withdraw-modal-loading")) {
      closeWithdrawModal();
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
if (ui.mobileBetsToggle) {
  ui.mobileBetsToggle.addEventListener("click", () => {
    const next = !document.body.classList.contains("mobile-bets-open");
    setMobileBetsOpen(next);
  });
}
if (ui.mobileBetsOverlay) {
  ui.mobileBetsOverlay.addEventListener("click", () => setMobileBetsOpen(false));
}
if (ui.mobileBalanceToggle) {
  ui.mobileBalanceToggle.addEventListener("click", () => {
    const next = !document.body.classList.contains("mobile-balance-open");
    setMobileBalanceOpen(next);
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
  if (isMobileViewport()) setAccountsOpen(false);
  if (!isTinyMobileViewport()) setMobileBetsOpen(false);
  if (!isMobileViewport()) setMobileBalanceOpen(false);
  refreshMobileControls();
});
window.addEventListener("keydown", (ev) => {
  if (ev.key !== "Escape") return;
  if (document.body.classList.contains("withdraw-modal-result")) {
    closeWithdrawModal();
    return;
  }
  document.body.classList.remove("login-open");
  setAccountsOpen(false);
  setMobileBetsOpen(false);
  setMobileBalanceOpen(false);
});
window.addEventListener("beforeunload", () => {
  if (rafId) cancelAnimationFrame(rafId);
  if (riskSyncTimer) clearTimeout(riskSyncTimer);
  if (trustSyncTimer) clearTimeout(trustSyncTimer);
  stopAudioLoops();
});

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

      state.currentUser = me.user.phone;
      if (Number.isFinite(Number(me.wallet?.balance))) {
        state.realBalance = Number(me.wallet.balance);
      }
      if (me.growth && typeof me.growth === "object") {
        state.growth = {
          ...state.growth,
          ...me.growth,
        };
      }
      if (state.gameMode === "real") state.balance = state.realBalance;

      if (ui.loginBtn) ui.loginBtn.disabled = false;
      applyDefaultTransactionPhone(state.currentUser);
      setAuthState(true);
      setLoginStatus(`Welcome, ${state.currentUser}.`, "#8df4ba");
      setAuthMode("login");
      document.body.classList.remove("login-open");
      if (state.gameMode !== "real") setGameMode("real", { silent: true });
      startGameIfNeeded();
      await loadWalletActivity();
      await fetchGrowthProfile();
      updateUi();
      saveState();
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
renderTrustSnapshot();

(async () => {
  try {
    const me = await apiJson("/api/auth/me");
    if (me.authenticated && me.user) {
      state.currentUser = me.user.phone;
      if (Number.isFinite(Number(me.wallet?.balance))) {
        state.realBalance = Number(me.wallet.balance);
      }
      if (me.growth && typeof me.growth === "object") {
        state.growth = {
          ...state.growth,
          ...me.growth,
        };
      }
      applyDefaultTransactionPhone(state.currentUser);
      setAuthState(true);
      setLoginStatus(`Welcome back, ${state.currentUser}.`, "#8df4ba");
      document.body.classList.remove("login-open");
      startGameIfNeeded();
      setGameMode("real", { silent: true });
      await loadWalletActivity();
      await fetchGrowthProfile();
      return;
    }
  } catch {
    // Fallback to guest mode below.
  }

  state.currentUser = "Guest";
  state.growth = null;
  setAuthState(false);
  setLoginStatus("Guest mode active. Login for Real wallet access.");
  document.body.classList.remove("login-open");
  startGameIfNeeded();
  setGameMode("demo", { silent: true });
})();
