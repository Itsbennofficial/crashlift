const STORAGE_KEY = "crashlift_gamble_v1";
const AUTH_STORAGE_KEY = "crashlift_login_v1";
const AUTH_USERS_STORAGE_KEY = "crashlift_users_v1";
const AUDIO_UNLOCK_EVENTS = ["pointerdown", "keydown", "touchstart"];
const GROWTH_RATE = 0.085;
const TAKEOFF_X_RATE = 0.33;
const FLIGHT_MARKER_SCALE = 1.44;
const VISUAL_SPEED_BOOST_MAX = 0.52;
const USER_PASSWORD_MIN_LEN = 6;
const MIN_STAKE_KES = 5;
const MIN_DEPOSIT_KES = 30;
const MAX_DEPOSIT_KES = 1000;
const MIN_WITHDRAW_KES = 70;
const WITHDRAW_TAX_RATE = 0;
const MAX_BET_PER_SLOT = 20000;
const CASHOUT_ENABLED = true;
const MIN_ONLINE_PLAYERS = 180;
const MAX_ONLINE_PLAYERS = 461;
const PULSE_ONLINE_MIN = 8;
const PULSE_ONLINE_SOFT_MAX = 38;
const PULSE_ONLINE_REAL_OVERRIDE = 39;
const ROUND_SYNC_RUNNING_MS = 180;
const ROUND_SYNC_WAITING_MS = 1200;
const ROUND_SYNC_RUNNING_LOW_POWER_MS = 260;
const ROUND_SYNC_WAITING_LOW_POWER_MS = 1900;
const GROWTH_PROFILE_SYNC_MS = 5000;
const UI_UPDATE_INTERVAL_MS = 120;
const ROUND_SYNC_RUNNING_SAFE_MS = 320;
const ROUND_SYNC_WAITING_SAFE_MS = 2600;
const UI_UPDATE_INTERVAL_SAFE_MS = 180;
const ROUND_SYNC_RUNNING_ACTIVE_MS = 120;
const ROUND_SYNC_RUNNING_ACTIVE_LOW_POWER_MS = 180;
const ROUND_SYNC_RUNNING_ACTIVE_SAFE_MS = 220;
const ROUND_SYNC_PROJECTION_MS = 140;
const ROUND_SYNC_PROJECTION_LOW_POWER_MS = 180;
const ROUND_SYNC_PROJECTION_SAFE_MS = 220;
const MAX_CRASH_HISTORY_ITEMS = 200;
const CRASH_HISTORY_PREVIEW_COUNT = 30;
const CRASH_HISTORY_MODAL_PAGE_SIZE = 40;
const APP_UPDATE_CHECK_MS = 120000;
const NATIVE_APP_UPDATE_PENDING_KEY = "crashlift_native_update_pending_v1";
const NATIVE_NOTIFICATION_PROMPT_KEY = "crashlift_native_notification_prompt_v1";
const NATIVE_NOTIFICATION_REMINDER_TS_KEY = "crashlift_native_notification_reminders_ts_v1";
const NATIVE_NOTIFICATION_RESCHEDULE_MS = 8 * 60 * 60 * 1000;
const NATIVE_REMINDER_BASE_ID = 910000;
const SLOW_NETWORK_LATENCY_MS = 2200;
const SLOW_NETWORK_RECOVERY_LATENCY_MS = 900;
const SLOW_NETWORK_HOLD_MS = 12000;
const PROMOTER_WELCOME_SEEN_PREFIX = "crashlift_promoter_welcome_seen_v1:";
const ENABLE_PANEL_STARS = false;
const STATE_SAVE_DEBOUNCE_MS = 260;
const NATIVE_NOTICE_CURSOR_PREFIX = "crashlift_notice_cursor_v1:";
const WEB_SW_RESET_VERSION = "20260310e";
const WEB_SW_RESET_KEY = `crashlift_sw_reset_${WEB_SW_RESET_VERSION}`;
const DISABLE_WEB_SERVICE_WORKER = true;
const DECISION_LENS_MAX_EXTRA = 18;
const DEFAULT_MAINTENANCE_NOTICE = "We are performing scheduled maintenance. Service will be back shortly. Thank you for your patience.";
const STREAK_TIER_STEPS = [
  { min: 0, label: "Starter", accent: "starter" },
  { min: 3, label: "Bronze", accent: "bronze" },
  { min: 7, label: "Silver", accent: "silver" },
  { min: 14, label: "Gold", accent: "gold" },
  { min: 30, label: "Legend", accent: "legend" },
];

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
  displayMultiplier: 1,
  crashLockedRoundId: 0,
  crashAt: 1,
  capTarget: null,
  capDisplayTarget: null,
  capDisplayLockedRoundId: null,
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
  withdrawalsHistory: [],
  accountActivityFilter: "all",
  gameMode: "demo",
  demoBalance: 100000,
  realBalance: 0,
  bonusBalance: 0,
  bonusRolloverRemaining: 0,
  bonusLockedBalance: 0,
  lockedBalance: 0,
  balance: 100000,
  currentUser: "Guest",
  musicMuted: false,
  notifications: [],
  notificationsUnread: 0,
  nativeNoticeCursor: 0,
  lastBalanceRendered: null,
  depositProcessing: false,
  pendingDeposit: null,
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
  maintenanceActive: false,
  maintenanceNotice: DEFAULT_MAINTENANCE_NOTICE,
  syncFailureCount: 0,
  serverRoundStatus: "waiting",
  serverMultiplier: 1,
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
      fundSource: "cash",
      placed: false,
      autoBet: false,
      autoEnabled: false,
      autoAt: 2,
      remaining: 0,
      cashedOut: false,
      cashingOut: false,
      manualCashoutRequestedAt: 0,
      payout: 0,
      serverBetId: null,
      pendingNext: null,
    },
    {
      amount: 20,
      fundSource: "cash",
      placed: false,
      autoBet: false,
      autoEnabled: false,
      autoAt: 2,
      remaining: 0,
      cashedOut: false,
      cashingOut: false,
      manualCashoutRequestedAt: 0,
      payout: 0,
      serverBetId: null,
      pendingNext: null,
    },
  ],
};

const gfx = {
  loaded: false,
  stars: [],
  fireFrames: [],
  ambience: [],
  backdropCache: null,
  backdropCacheKey: "",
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
  loginPasswordRequirements: document.getElementById("login-password-requirements"),
  loginConfirmPasswordWrap: document.getElementById("login-confirm-password-wrap"),
  loginConfirmPassword: document.getElementById("login-confirm-password"),
  loginConfirmPasswordToggle: document.getElementById("login-confirm-password-toggle"),
  loginReferralCode: document.getElementById("login-referral-code"),
  loginPromoCode: document.getElementById("login-promo-code"),
  loginRecoveryPin: document.getElementById("login-recovery-pin"),
  loginBtn: document.getElementById("login-btn"),
  authModeToggle: document.getElementById("auth-mode-toggle"),
  forgotPasswordBtn: document.getElementById("forgot-password-btn"),
  continueGuestBtn: document.getElementById("continue-guest-btn"),
  loginStatus: document.getElementById("login-status"),
  recoveryFileModal: document.getElementById("recovery-file-modal"),
  recoveryFileMessage: document.getElementById("recovery-file-message"),
  recoveryFileConfirmCheck: document.getElementById("recovery-file-confirm-check"),
  recoveryFileConfirmStatus: document.getElementById("recovery-file-confirm-status"),
  recoveryFileRedownloadBtn: document.getElementById("recovery-file-redownload-btn"),
  recoveryFileCloseBtn: document.getElementById("recovery-file-close-btn"),
  welcomeOffersModal: document.getElementById("welcome-offers-modal"),
  welcomeOffersCountdown: document.getElementById("welcome-offers-countdown"),
  welcomeOffersCloseBtn: document.getElementById("welcome-offers-close-btn"),
  supportBonusModal: document.getElementById("support-bonus-modal"),
  supportBonusMessage: document.getElementById("support-bonus-message"),
  supportBonusApkPanel: document.getElementById("support-bonus-apk-panel"),
  supportBonusCloseBtn: document.getElementById("support-bonus-close-btn"),
  promoterWelcomeModal: document.getElementById("promoter-welcome-modal"),
  promoterWelcomeMessage: document.getElementById("promoter-welcome-message"),
  promoterWelcomeCode: document.getElementById("promoter-welcome-code"),
  promoterWelcomeCloseBtn: document.getElementById("promoter-welcome-close-btn"),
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
  streakToggle: document.getElementById("streak-toggle"),
  streakPanel: document.getElementById("streak-panel"),
  streakOverlay: document.getElementById("streak-overlay"),
  streakBackBtn: document.getElementById("streak-back-btn"),
  streakUnread: document.getElementById("streak-unread"),
  streakDays: document.getElementById("streak-days"),
  streakPoints: document.getElementById("streak-points"),
  streakBonusWallet: document.getElementById("streak-bonus-wallet"),
  streakBonusRollover: document.getElementById("streak-bonus-rollover"),
  streakClaimBtn: document.getElementById("streak-claim-btn"),
  streakRedeemPoints: document.getElementById("streak-redeem-points"),
  streakRedeemBtn: document.getElementById("streak-redeem-btn"),
  streakStatus: document.getElementById("streak-status"),
  streakPremium: document.getElementById("streak-premium"),
  streakPremiumTier: document.getElementById("streak-premium-tier"),
  streakPremiumFill: document.getElementById("streak-premium-fill"),
  streakPremiumNext: document.getElementById("streak-premium-next"),
  streakMilestones: document.getElementById("streak-milestones"),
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
  accountDepositAmount: document.getElementById("account-deposit-amount"),
  accountDepositBtn: document.getElementById("account-deposit-btn"),
  accountDepositStatus: document.getElementById("account-deposit-status"),
  accountWithdrawAmount: document.getElementById("account-withdraw-amount"),
  accountWithdrawBtn: document.getElementById("account-withdraw-btn"),
  accountWithdrawStatus: document.getElementById("account-withdraw-status"),
  changePasswordCurrent: document.getElementById("change-password-current"),
  changePasswordNext: document.getElementById("change-password-next"),
  changePasswordConfirm: document.getElementById("change-password-confirm"),
  changePasswordBtn: document.getElementById("change-password-btn"),
  changePasswordStatus: document.getElementById("change-password-status"),
  accountActivityFilters: Array.from(document.querySelectorAll("[data-activity-filter]")),
  accountActivityList: document.getElementById("account-activity-list"),
  accountWithdrawalsList: document.getElementById("account-withdrawals-list"),
  withdrawalsRefreshBtn: document.getElementById("withdrawals-refresh-btn"),
  growthPoints: document.getElementById("growth-points"),
  growthStreak: document.getElementById("growth-streak"),
  growthReferralCode: document.getElementById("growth-referral-code"),
  growthReferralLink: document.getElementById("growth-referral-link"),
  growthReferrals: document.getElementById("growth-referrals"),
  growthPromoterCard: document.getElementById("growth-promoter-card"),
  growthPromoterStatus: document.getElementById("growth-promoter-status"),
  growthPromoterTier: document.getElementById("growth-promoter-tier"),
  growthPromoterCode: document.getElementById("growth-promoter-code"),
  growthPromoterReferrals: document.getElementById("growth-promoter-referrals"),
  growthPromoterQualified: document.getElementById("growth-promoter-qualified"),
  growthPromoterRewarded: document.getElementById("growth-promoter-rewarded"),
  growthPromoterEarned: document.getElementById("growth-promoter-earned"),
  growthPromoterCount: document.getElementById("growth-promoter-count"),
  growthPromoterProgram: document.getElementById("growth-promoter-program"),
  growthPromoterClaimable: document.getElementById("growth-promoter-claimable"),
  growthPromoterPending: document.getElementById("growth-promoter-pending"),
  growthPromoterClaimBtn: document.getElementById("growth-promoter-claim-btn"),
  growthPromoterClaimStatus: document.getElementById("growth-promoter-claim-status"),
  growthPromoterHint: document.getElementById("growth-promoter-hint"),
  growthPromoterHistory: document.getElementById("growth-promoter-history"),
  growthReferralsList: document.getElementById("growth-referrals-list"),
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
  growthBonusLocked: document.getElementById("growth-bonus-locked"),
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
  walletPanel: document.getElementById("wallet-panel"),
  walletBreakdown: document.getElementById("wallet-balance-breakdown"),
  walletRealBalance: document.getElementById("wallet-real-balance"),
  walletBonusBalance: document.getElementById("wallet-bonus-balance"),
  walletLockedBalance: document.getElementById("wallet-locked-balance"),
  walletReferralCode: document.getElementById("wallet-referral-code"),
  walletReferralLink: document.getElementById("wallet-referral-link"),
  walletReferralCount: document.getElementById("wallet-referral-count"),
  walletReferralCopyCodeBtn: document.getElementById("wallet-referral-copy-code-btn"),
  walletReferralCopyLinkBtn: document.getElementById("wallet-referral-copy-link-btn"),
  walletReferralShareBtn: document.getElementById("wallet-referral-share-btn"),
  walletReferralStatus: document.getElementById("wallet-referral-status"),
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
  feedbackScreenshot: document.getElementById("feedback-screenshot"),
  feedbackScreenshotClearBtn: document.getElementById("feedback-screenshot-clear-btn"),
  feedbackScreenshotPreview: document.getElementById("feedback-screenshot-preview"),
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
  gamePanel: document.querySelector(".game-panel"),
  arenaSide: document.querySelector(".arena-side"),
  offlineBanner: document.getElementById("offline-banner"),
  slowNetworkBanner: document.getElementById("slow-network-banner"),
  maintenanceOverlay: document.getElementById("maintenance-overlay"),
  maintenanceNoticeText: document.getElementById("maintenance-notice-text"),
  maintenanceContact: document.getElementById("maintenance-contact"),
  maintenanceMessage: document.getElementById("maintenance-message"),
  maintenanceSendBtn: document.getElementById("maintenance-send-btn"),
  maintenanceStatus: document.getElementById("maintenance-status"),
  nativeNotificationModal: document.getElementById("native-notification-modal"),
  nativeNotificationStatus: document.getElementById("native-notification-status"),
  nativeNotificationEnableBtn: document.getElementById("native-notification-enable-btn"),
  nativeNotificationLaterBtn: document.getElementById("native-notification-later-btn"),
  mobileBalanceToggle: document.getElementById("mobile-balance-toggle"),
  mobileWithdrawToggle: document.getElementById("mobile-withdraw-toggle"),
  mobileBalanceOverlay: document.getElementById("mobile-balance-overlay"),
  mobileWalletSlot: document.getElementById("mobile-wallet-slot"),
  mobileWalletSummarySlot: document.getElementById("mobile-wallet-summary-slot"),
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
    sourceRow: document.getElementById(`bet-source-row-${slot}`),
    sourceCash: document.getElementById(`bet-source-cash-${slot}`),
    sourceBonus: document.getElementById(`bet-source-bonus-${slot}`),
    sourceHint: document.getElementById(`bet-source-hint-${slot}`),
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
let slowNetworkVisible = false;
let slowNetworkHoldUntil = 0;
let slowNetworkFastSamples = 0;
let withdrawModalTimer = null;
let withdrawConfirmResolver = null;
let cashoutPopupTimer = null;
let riskSyncTimer = null;
let depositStatusPollTimer = null;
let roundSyncBusy = false;
let growthProfileSyncBusy = false;
let nextGrowthProfileSyncAt = 0;
let lastUiUpdateAt = 0;
let lastPulseRenderAt = 0;
let lastRoundSyncAt = 0;
let lastCrashAnimationRoundId = 0;
let deferredInstallPrompt = null;
let serviceWorkerReady = false;
let swRegistrationRef = null;
let swControllerReloadPending = false;
let appUpdateCheckTimer = null;
let appUpdateInfo = null;
let appUpdateDownloading = false;
let appUpdateDownloadedBlobUrl = "";
let nativeUpdateArmedThisSession = false;
let feedbackAttachmentFile = null;
let feedbackAttachmentPreviewUrl = "";
let maintenanceRuntimePaused = false;
let streakBurstTimer = null;
let nativeStreakFxReady = false;
let nativeAppLifecycleBound = false;
let browserVisibilityLifecycleBound = false;
let nativeLocalNotificationsReady = false;
let nativeLocalNotificationsPlugin = null;
let nativeNotificationPromptShownSession = false;
let stateSaveTimer = null;
let stateSaveQueued = false;
let pendingWelcomeAfterRecovery = false;
let pendingSupportBonusAfterWelcome = false;
let pendingPromoterWelcomeGrowth = null;
let lastRecoveryBackupDownloaded = true;
let pendingRecoveryBackupPhone = "";
let pendingRecoveryBackupPin = "";
let welcomeOffersCountdownTimer = null;
let welcomeOffersUnlockAtMs = 0;
let loginLockCountdownTimer = null;
let loginLockUnlockAtMs = 0;
let lastPulseFeedSignature = "";
let pulseFeedFreezeOnWaiting = false;
let pulseFeedFrozenRoundId = 0;
const pulseRoundLocks = new Map();
const WELCOME_OFFERS_LOCK_SECONDS = 5;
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
const lowPowerProfileBase = prefersReducedMotion || lowPowerDevice;
const weakMobilePhone = (() => {
  if (!isMobileViewport()) return false;
  const mem = Number(navigator.deviceMemory || 0);
  const cores = Number(navigator.hardwareConcurrency || 0);
  const limitedMem = Number.isFinite(mem) && mem > 0 && mem <= 6;
  const limitedCores = Number.isFinite(cores) && cores > 0 && cores <= 6;
  return limitedMem || limitedCores || slowNetwork;
})();
const safeModeProfile = lowPowerProfileBase || weakMobilePhone;
const lowPowerProfile = safeModeProfile || isMobileViewport() || isNativeAppRuntime;
const richVisualsEnabled = !lowPowerProfile && !slowNetwork && !isNativeAppRuntime;
document.body.classList.toggle("low-power-mode", lowPowerProfile);
document.body.classList.toggle("lite-visual-mode", !richVisualsEnabled);
document.body.classList.toggle("safe-mode", safeModeProfile);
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
  if (state.capDisplayLockedRoundId !== rid || !Number.isFinite(Number(state.capDisplayTarget)) || Number(state.capDisplayTarget) < 1) {
    const boostRoll = deterministicUnit(rid, 1, 907);
    let shownCap = cap;
    if (boostRoll < 0.68) {
      const boostShape = Math.pow(deterministicUnit(rid, 2, 911), 1.65);
      const boostDelta = round2(clamp(0.03 + boostShape * (DECISION_LENS_MAX_EXTRA - 0.03), 0.03, DECISION_LENS_MAX_EXTRA));
      shownCap = round2(cap + boostDelta);
    }
    state.capDisplayLockedRoundId = rid;
    state.capDisplayTarget = round2(clamp(shownCap, cap, cap + DECISION_LENS_MAX_EXTRA));
  }
}

function deriveLocalCrashTarget(roundId, capValue) {
  const rid = Number(roundId);
  const cap = Number(capValue);
  const safeCap = Number.isFinite(cap) && cap > 1.01 ? cap : Math.max(1.2, Number(state.capTarget) || 2.2);
  const seedBase = Number.isInteger(rid) && rid > 0 ? rid : Math.floor(Date.now() / 1000);
  const seeded = ((seedBase * 9301 + 49297) % 233280) / 233280;
  const minRatio = safeCap <= 2 ? 0.78 : 0.56;
  const ratio = clamp(minRatio + seeded * 0.34, minRatio, 0.94);
  const hidden = Math.max(1.01, Math.min(safeCap - 0.01, safeCap * ratio));
  return round2(hidden);
}

function fmtMoney(v) {
  return fmtKES.format(v);
}

function fmtMult(v) {
  return `${v.toFixed(2)}x`;
}

function fmtLiveMult(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 1) return "1.00x";
  return `${n.toFixed(2)}x`;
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

function fmtRate(bytesPerSecond) {
  const n = Number(bytesPerSecond);
  if (!Number.isFinite(n) || n <= 0) return "--";
  return `${fmtBytes(n)}/s`;
}

function fmtEta(seconds) {
  const n = Math.max(0, Math.ceil(Number(seconds) || 0));
  if (n <= 0) return "0s";
  const h = Math.floor(n / 3600);
  const m = Math.floor((n % 3600) / 60);
  const s = n % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
  if (m > 0) return `${m}m ${String(s).padStart(2, "0")}s`;
  return `${s}s`;
}

function round2(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Number(n.toFixed(2));
}

function hasOpenLocalBet() {
  return state.bets.some((bet) => bet && bet.placed && !bet.cashedOut && Number(bet.remaining) > 0);
}

function getRunningRoundSyncBaseDelay() {
  const activeBet = hasOpenLocalBet();
  if (safeModeProfile) return activeBet ? ROUND_SYNC_RUNNING_ACTIVE_SAFE_MS : ROUND_SYNC_RUNNING_SAFE_MS;
  if (lowPowerProfile) return activeBet ? ROUND_SYNC_RUNNING_ACTIVE_LOW_POWER_MS : ROUND_SYNC_RUNNING_LOW_POWER_MS;
  return activeBet ? ROUND_SYNC_RUNNING_ACTIVE_MS : ROUND_SYNC_RUNNING_MS;
}

function getRunningRoundProjectionBudgetMs() {
  const activeBet = hasOpenLocalBet();
  if (safeModeProfile) return activeBet ? ROUND_SYNC_PROJECTION_SAFE_MS : ROUND_SYNC_PROJECTION_SAFE_MS + 40;
  if (lowPowerProfile) return activeBet ? ROUND_SYNC_PROJECTION_LOW_POWER_MS : ROUND_SYNC_PROJECTION_LOW_POWER_MS + 40;
  return activeBet ? ROUND_SYNC_PROJECTION_MS : ROUND_SYNC_PROJECTION_MS + 30;
}

function normalizeServerBetStatus(raw) {
  const value = String(raw || "").trim().toLowerCase();
  if (["placed", "cashed", "lost", "cancelled"].includes(value)) return value;
  return "";
}

function applyWalletSnapshotFromGameState(data) {
  if (!data?.wallet || typeof data.wallet !== "object") return;
  const walletBalance = Number(data.wallet.balance);
  if (Number.isFinite(walletBalance)) {
    state.realBalance = walletBalance;
    if (state.gameMode === "real") state.balance = walletBalance;
  }
  const bonusBalance = Number(data.wallet.bonusBalance);
  if (Number.isFinite(bonusBalance)) state.bonusBalance = bonusBalance;
  const bonusRollover = Number(data.wallet.bonusRolloverRemaining);
  if (Number.isFinite(bonusRollover)) state.bonusRolloverRemaining = bonusRollover;
  const bonusLockedBalance = Number(data.wallet.bonusLockedBalance);
  if (Number.isFinite(bonusLockedBalance)) state.bonusLockedBalance = bonusLockedBalance;
  const lockedBalance = Number(data.wallet.lockedBalance);
  if (Number.isFinite(lockedBalance)) state.lockedBalance = lockedBalance;
}

function applyServerBetRowToLocalSlot(slot, row, opts = {}) {
  const bet = state.bets[slot];
  if (!bet) return "";
  const localBetId = Number(bet.serverBetId);
  const serverBetId = Number(row?.betId);
  if (!Number.isInteger(localBetId) || localBetId <= 0 || serverBetId !== localBetId) return "";

  const status = normalizeServerBetStatus(row?.status);
  if (!status || status === "placed") return "";

  const resolvedMultiplier = Number.isFinite(Number(row?.cashoutMultiplier)) && Number(row.cashoutMultiplier) >= 1
    ? Number(row.cashoutMultiplier)
    : (Number.isFinite(Number(bet.autoAt)) && Number(bet.autoAt) >= 1 ? Number(bet.autoAt) : 1);
  const payout = Number.isFinite(Number(row?.payout))
    ? Number(row.payout)
    : Number((Number(bet.amount || 0) * resolvedMultiplier).toFixed(2));
  const stakeAtRisk = round2(Math.max(0, Number(bet.remaining) || Number(bet.amount) || 0));

  bet.cashingOut = false;
  bet.manualCashoutRequestedAt = 0;
  bet.serverBetId = null;
  bet.remaining = 0;

  if (status === "cashed") {
    bet.cashedOut = true;
    bet.payout = payout;
    updateBetStatus(slot, `${opts.kindLabel || "Settled"} @ ${fmtMult(resolvedMultiplier)} => ${fmtMoney(payout)}`, "#31e49d");
    if (opts.showCashedFeedback) {
      animateBetCard(slot, "good");
      ui.message.innerHTML = `<span class="good">${opts.kindLabel || "Cashout"} successful: Bet ${slot === 0 ? "A" : "B"} paid ${fmtMoney(payout)}.</span>`;
      playSfx("cashout");
      showCashoutPopup(payout, resolvedMultiplier, slot);
    }
    return status;
  }

  bet.cashedOut = false;
  bet.payout = 0;
  if (status === "cancelled") {
    updateBetStatus(slot, "Bet cancelled", "#ffd37a");
    if (opts.showLostFeedback) {
      ui.message.innerHTML = '<span class="bad">Bet was cancelled before payout.</span>';
    }
    return status;
  }

  updateBetStatus(slot, `Lost ${fmtMoney(stakeAtRisk)}`, "#ff5f6d");
  if (opts.showLostFeedback) {
    animateBetCard(slot, "bad");
    ui.message.innerHTML = '<span class="bad">Too late to cash out. The round has already ended.</span>';
  }
  return status;
}

function reconcileLocalBetsFromPlayerRows(rows, opts = {}) {
  const result = new Map();
  const playerRows = Array.isArray(rows) ? rows : [];
  let changed = false;

  state.bets.forEach((bet, slot) => {
    const localBetId = Number(bet.serverBetId);
    if (!Number.isInteger(localBetId) || localBetId <= 0) return;
    const hit = playerRows.find((row) => Number(row?.betId) === localBetId);
    if (!hit) return;
    const status = applyServerBetRowToLocalSlot(slot, hit, opts);
    if (!status) return;
    result.set(slot, status);
    changed = true;
  });

  if (changed) {
    saveState();
    updateUi();
  }
  return result;
}

async function reconcileLiveBetState(slot, opts = {}) {
  const bet = state.bets[slot];
  if (!bet || !Number.isInteger(Number(bet.serverBetId))) return "";
  try {
    const data = await apiJson("/api/game/state", { retries: 1, retryDelayMs: 120 });
    syncMaintenanceStateFromPayload(data);
    applyWalletSnapshotFromGameState(data);
    lastRoundSyncAt = Date.now();
    const statuses = reconcileLocalBetsFromPlayerRows(data?.playerBets, opts);
    const round = data?.round;
    if (round && Number.isInteger(Number(round.id))) {
      state.round = Number(round.id);
      lockDisplayedCapForRound(round.id, round.crashCap);
      state.serverRoundStatus = typeof round.status === "string" ? round.status : state.serverRoundStatus;
      if (state.serverRoundStatus === "crashed") {
        const revealedCrash = Number(round.crashPoint);
        if (Number.isFinite(revealedCrash) && revealedCrash >= 1) {
          state.crashAt = round2(Math.max(1, revealedCrash));
          state.multiplier = state.crashAt;
          state.displayMultiplier = state.crashAt;
        }
        if (state.status !== "crashed" || Number(state.crashLockedRoundId) !== Number(round.id)) {
          crashRound({ scheduleNext: false });
        }
      }
    }
    return statuses.get(slot) || "";
  } catch {
    return "";
  }
}

function clearFeedbackScreenshotSelection() {
  feedbackAttachmentFile = null;
  if (feedbackAttachmentPreviewUrl) {
    URL.revokeObjectURL(feedbackAttachmentPreviewUrl);
    feedbackAttachmentPreviewUrl = "";
  }
  if (ui.feedbackScreenshot) ui.feedbackScreenshot.value = "";
  if (ui.feedbackScreenshotPreview) {
    ui.feedbackScreenshotPreview.hidden = true;
    ui.feedbackScreenshotPreview.innerHTML = "";
  }
}

function getFeedbackAttachmentKind(input) {
  const mime = String(input || "").toLowerCase();
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  return "";
}

function setFeedbackScreenshotPreview(file) {
  feedbackAttachmentFile = file || null;
  if (!ui.feedbackScreenshotPreview) return;
  if (!feedbackAttachmentFile) {
    ui.feedbackScreenshotPreview.hidden = true;
    ui.feedbackScreenshotPreview.innerHTML = "";
    return;
  }
  if (feedbackAttachmentPreviewUrl) {
    URL.revokeObjectURL(feedbackAttachmentPreviewUrl);
    feedbackAttachmentPreviewUrl = "";
  }
  const mime = String(feedbackAttachmentFile.type || "").toLowerCase();
  const kind = getFeedbackAttachmentKind(mime);
  const bytes = Math.max(0, Number(feedbackAttachmentFile.size) || 0);
  const name = String(feedbackAttachmentFile.name || "").trim() || "attachment";
  feedbackAttachmentPreviewUrl = URL.createObjectURL(feedbackAttachmentFile);

  ui.feedbackScreenshotPreview.hidden = false;
  ui.feedbackScreenshotPreview.innerHTML = "";

  if (kind === "video") {
    const video = document.createElement("video");
    video.src = feedbackAttachmentPreviewUrl;
    video.controls = true;
    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.className = "feedback-attachment-preview-media";
    ui.feedbackScreenshotPreview.append(video);
  } else {
    const img = document.createElement("img");
    img.src = feedbackAttachmentPreviewUrl;
    img.alt = "Feedback attachment preview";
    img.loading = "lazy";
    img.className = "feedback-attachment-preview-media";
    ui.feedbackScreenshotPreview.append(img);
  }

  const meta = document.createElement("div");
  meta.className = "feedback-screenshot-meta";
  const kindLabel = kind === "video" ? "video" : "image";
  meta.textContent = `Attached ${kindLabel}: ${name} (${fmtBytes(bytes)})`;

  ui.feedbackScreenshotPreview.append(meta);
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

async function initNativeStreakEffects() {
  if (!isNativeAppRuntime || nativeStreakFxReady) return;
  const loaded = await loadScriptOnce("vendor/gsap.min.js");
  nativeStreakFxReady = !!loaded && !!window.gsap;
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

function getPromoCodeFromUrl() {
  try {
    const url = new URL(window.location.href);
    const raw = String(url.searchParams.get("promo") || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    return raw.length >= 4 ? raw.slice(0, 24) : "";
  } catch {
    return "";
  }
}

function setSignupReferralFieldLock(creating) {
  if (!ui.loginReferralCode) return;
  const inviteCode = getReferralCodeFromUrl();
  const shouldLock = !!creating && !!inviteCode;
  if (shouldLock) {
    ui.loginReferralCode.value = inviteCode;
  }
  ui.loginReferralCode.readOnly = shouldLock;
  ui.loginReferralCode.classList.toggle("input-locked", shouldLock);
  ui.loginReferralCode.placeholder = shouldLock
    ? "Referral code (auto-filled from invite link)"
    : "Referral code (optional)";
  if (shouldLock) {
    ui.loginReferralCode.setAttribute("aria-readonly", "true");
  } else {
    ui.loginReferralCode.removeAttribute("aria-readonly");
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
  const requestBody = options.body;
  const isFormDataBody = typeof FormData !== "undefined" && requestBody instanceof FormData;
  const retryStatuses = new Set(
    Array.isArray(options.retryOnStatuses) && options.retryOnStatuses.length
      ? options.retryOnStatuses.map((v) => Number(v))
      : [429, 502, 503, 504]
  );

  let lastErr = null;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const attemptStartedAt = Date.now();
    let timeoutId = null;
    try {
      const controller = new AbortController();
      timeoutId = setTimeout(() => controller.abort(new Error("timeout")), timeoutMs);
      const headers = {
        ...(options.headers || {}),
      };
      if (!isFormDataBody) {
        headers["Content-Type"] = "application/json";
      }
      const response = await fetch(path, {
        method,
        headers,
        body: requestBody !== undefined
          ? (isFormDataBody ? requestBody : JSON.stringify(requestBody))
          : undefined,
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
        if (
          Number(response.status) === 401
          && typeof path === "string"
          && path.startsWith("/api/")
          && !path.startsWith("/api/admin/")
          && path !== "/api/auth/login"
          && path !== "/api/auth/signup"
        ) {
          handleUserAuthRequired("Authentication required. Please sign in to continue.");
        }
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
      noteNetworkPerformance(Date.now() - attemptStartedAt, false);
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
      noteNetworkPerformance(Date.now() - attemptStartedAt, true);
      if (attempt >= retries) break;
      const status = Number(lastErr?.status || 0);
      const retriable = !status || retryStatuses.has(status);
      if (!retriable) throw lastErr;
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs * (attempt + 1)));
    }
  }
  throw lastErr || new Error("Request failed");
}

let lastGlobalUiErrorAt = 0;
let lastGlobalUiErrorMessage = "";
function showGlobalUiError(message) {
  if (!ui?.message) return;
  const now = Date.now();
  if (now - lastGlobalUiErrorAt < 1200) return;
  lastGlobalUiErrorAt = now;
  lastGlobalUiErrorMessage = String(message || "");
  ui.message.innerHTML = `<span class="bad">${message}</span>`;
}

function clearGlobalUiError() {
  if (!ui?.message) return;
  if (!lastGlobalUiErrorMessage) return;
  const current = String(ui.message.textContent || "");
  if (!current.includes("Reconnecting") && !current.includes("temporary app error")) {
    lastGlobalUiErrorMessage = "";
    return;
  }
  if (state.status === "running") {
    ui.message.textContent = "Session in progress.";
  } else if (state.status === "waiting") {
    ui.message.textContent = "Place entries before the session starts.";
  } else {
    ui.message.textContent = "";
  }
  lastGlobalUiErrorMessage = "";
}

async function handleUserAuthRequired(message = "Authentication required. Please sign in to continue.") {
  clearDepositStatusPoll();
  try {
    const response = await fetch("/api/auth/me", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });
    const me = await response.json().catch(() => null);
    if (response.ok && me && me.authenticated && me.user) {
      await applyAuthMeSession(me, { greeting: `Welcome back, ${me.user.phone}.` });
      return;
    }
  } catch {
    // Fall through to interactive login.
  }
  clearSavedLogin();
  setAuthState(false);
  setAuthMode("login");
  setLoginStatus(message, "#ffb3b3");
  document.body.classList.add("login-open");
}

function setWebUpdateBanner(open, text = "") {
  void open;
  void text;
}

function wireServiceWorkerUpdateFlow(registration) {
  if (!registration) return;
  swRegistrationRef = registration;

  if (registration.waiting) {
    registration.waiting.postMessage({ type: "SKIP_WAITING" });
  }

  registration.addEventListener("updatefound", () => {
    const worker = registration.installing;
    if (!worker) return;
    worker.addEventListener("statechange", () => {
      if (worker.state === "installed" && navigator.serviceWorker.controller) {
        worker.postMessage({ type: "SKIP_WAITING" });
      }
    });
  });

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (swControllerReloadPending) return;
    swControllerReloadPending = true;
    window.location.reload();
  });
}

window.addEventListener("unhandledrejection", (event) => {
  const raw = String(event?.reason?.message || event?.reason || "");
  if (!raw) return;
  if (raw.toLowerCase().includes("aborted")) return;
  showGlobalUiError(`Connection issue: ${raw}. Reconnecting...`);
});

window.addEventListener("error", (_event) => {
  showGlobalUiError("A temporary app error occurred. Please retry.");
});

function applyMusicUi() {
  if (!ui.musicToggle) return;
  const isOn = !state.musicMuted;
  if (ui.musicToggleLabel) {
    ui.musicToggleLabel.textContent = "Sound";
  } else {
    ui.musicToggle.textContent = "Sound";
  }
  ui.musicToggle.classList.toggle("is-muted", !isOn);
  ui.musicToggle.setAttribute("aria-label", isOn ? "Mute all sound" : "Unmute all sound");
  ui.musicToggle.title = isOn ? "Sound On" : "Sound Off";
  ui.musicToggle.setAttribute("aria-pressed", String(!isOn));
}

function getAllAudioTracks() {
  const tracks = [];
  if (audio.music) tracks.push(audio.music);
  if (audio.rhythm) tracks.push(audio.rhythm);
  Object.values(audio.sfx || {}).forEach((track) => {
    if (track) tracks.push(track);
  });
  return tracks;
}

function applyGlobalAudioMute() {
  const muted = !!state.musicMuted;
  getAllAudioTracks().forEach((track) => {
    track.muted = muted;
  });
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

  applyGlobalAudioMute();
  bindAudioUnlock();
  applyMusicUi();
}

function playSfx(name) {
  if (!audio.unlocked || state.musicMuted) return;
  if (name !== "crash") return; // keep only crash sound; suppress activity SFX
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
  applyGlobalAudioMute();
  saveState();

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

function handleRuntimeVisibilityChange(isVisible) {
  handleAudioAppVisibility(!!isVisible);
  if (!gameStarted) return;
  if (state.maintenanceActive) return;
  if (riskSyncTimer) clearTimeout(riskSyncTimer);
  if (isVisible) {
    scheduleRoundSync(140);
    syncRiskPauseState().catch(() => {});
    return;
  }
  scheduleRoundSync(2200);
}

async function bindNativeAppLifecycle() {
  if (nativeAppLifecycleBound) return;
  if (!isNativeAppRuntime || !window.Capacitor?.Plugins?.App) return;
  nativeAppLifecycleBound = true;
  const appPlugin = window.Capacitor.Plugins.App;
  try {
    await appPlugin.addListener("appStateChange", ({ isActive }) => {
      handleRuntimeVisibilityChange(!!isActive);
    });
    await appPlugin.addListener("pause", () => {
      handleRuntimeVisibilityChange(false);
    });
    await appPlugin.addListener("resume", () => {
      handleRuntimeVisibilityChange(true);
      checkForNativeAppUpdate({ silent: true }).catch(() => {});
      maybeShowNativeNotificationPrompt().catch(() => {});
      maybeScheduleNativeRetentionReminders().catch(() => {});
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
    handleRuntimeVisibilityChange(!document.hidden);
  });
  window.addEventListener("pagehide", () => {
    handleRuntimeVisibilityChange(false);
    saveState({ immediate: true });
  });
  window.addEventListener("pageshow", () => {
    handleRuntimeVisibilityChange(!document.hidden);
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

async function forceWebServiceWorkerReset() {
  if (isNativeAppRuntime) return;
  if (!("serviceWorker" in navigator)) return;
  try {
    if (localStorage.getItem(WEB_SW_RESET_KEY)) return;
    localStorage.setItem(WEB_SW_RESET_KEY, "1");
    const didUnregister = await unregisterPwaServiceWorkers();
    if (didUnregister) {
      window.location.reload();
    }
  } catch {
    // Ignore reset failures.
  }
}

function sanitizeBetAmount(value) {
  if (!Number.isFinite(value)) return NaN;
  return clamp(Math.round(value), MIN_STAKE_KES, MAX_BET_PER_SLOT);
}

function setLoginStatus(text, color = "#9cb0cf") {
  if (!ui.loginStatus) return;
  ui.loginStatus.textContent = text;
  ui.loginStatus.style.color = color;
}

function fmtLockCountdown(seconds) {
  const total = Math.max(0, Math.ceil(Number(seconds) || 0));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

function clearLoginLockCountdown() {
  if (loginLockCountdownTimer) {
    clearInterval(loginLockCountdownTimer);
    loginLockCountdownTimer = null;
  }
  loginLockUnlockAtMs = 0;
  if (ui.loginBtn) ui.loginBtn.disabled = false;
}

function startLoginLockCountdown(retryAfterSec, prefix = "Login temporarily locked.") {
  const lockSeconds = Math.max(1, Math.ceil(Number(retryAfterSec) || 0));
  clearLoginLockCountdown();
  loginLockUnlockAtMs = Date.now() + lockSeconds * 1000;
  const render = () => {
    const remainingSec = Math.max(0, Math.ceil((loginLockUnlockAtMs - Date.now()) / 1000));
    if (remainingSec <= 0) {
      clearLoginLockCountdown();
      if (ui.loginBtn) ui.loginBtn.disabled = false;
      setLoginStatus("Login unlocked. You can try again now.", "#9ad9ff");
      return;
    }
    setLoginStatus(`${prefix} Try again in ${fmtLockCountdown(remainingSec)}.`, "#ffd38f");
  };
  if (ui.loginBtn) ui.loginBtn.disabled = true;
  render();
  loginLockCountdownTimer = setInterval(render, 1000);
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
  if (ui.accountDepositBtn) ui.accountDepositBtn.disabled = !canUseDeposit || state.depositProcessing;
  if (ui.accountDepositAmount) ui.accountDepositAmount.disabled = !canUseDeposit || state.depositProcessing;
  if (ui.withdrawBtn) ui.withdrawBtn.disabled = !canUseWithdraw;
  if (ui.withdrawAmount) ui.withdrawAmount.disabled = !canUseWithdraw;
  if (ui.accountWithdrawBtn) ui.accountWithdrawBtn.disabled = !canUseWithdraw;
  if (ui.accountWithdrawAmount) ui.accountWithdrawAmount.disabled = !canUseWithdraw;
  if (ui.notificationsToggle) ui.notificationsToggle.disabled = restricted;
  if (ui.streakToggle) ui.streakToggle.disabled = restricted;
  if (ui.notificationsMarkAllBtn) ui.notificationsMarkAllBtn.disabled = restricted || state.notificationsUnread <= 0;
  if (ui.modeRealBtn) ui.modeRealBtn.disabled = restricted;
  if (ui.feedbackSendBtn) ui.feedbackSendBtn.disabled = false;
  if (ui.feedbackType) ui.feedbackType.disabled = false;
  if (ui.feedbackContact) ui.feedbackContact.disabled = false;
  if (ui.feedbackScreenshot) ui.feedbackScreenshot.disabled = false;
  if (ui.feedbackScreenshotClearBtn) ui.feedbackScreenshotClearBtn.disabled = false;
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
    if (ui.streakClaimBtn) ui.streakClaimBtn.disabled = true;
    if (ui.streakRedeemBtn) ui.streakRedeemBtn.disabled = true;
    if (ui.streakRedeemPoints) ui.streakRedeemPoints.disabled = true;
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
  if (ui.streakClaimBtn) ui.streakClaimBtn.disabled = !isAuthenticated();
  if (ui.streakRedeemBtn) ui.streakRedeemBtn.disabled = !isAuthenticated();
  if (ui.streakRedeemPoints) ui.streakRedeemPoints.disabled = !isAuthenticated();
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
    seedTickerValues();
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
  if (!isNativeAppRuntime && DISABLE_WEB_SERVICE_WORKER) {
    await unregisterPwaServiceWorkers();
    serviceWorkerReady = false;
    return false;
  }
  if (!("serviceWorker" in navigator)) return false;
  try {
    const reg = await navigator.serviceWorker.register("/service-worker.js", { scope: "/" });
    wireServiceWorkerUpdateFlow(reg);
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
    updateInstallCta("Open browser menu and tap 'Install app' for home-screen access.", "#9ad9ff");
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
  if (offline) {
    setSlowNetworkBanner(false);
  }
  if (isNativeAppRuntime && ui.appBootStatus && ui.appBootSplash && !ui.appBootSplash.hidden && offline) {
    setBootStatus("You are offline. Connect to the internet...");
  }
}

function setSlowNetworkBanner(show, message = "Connection is slow. Live updates may delay.") {
  const next = !!show && navigator.onLine !== false;
  slowNetworkVisible = next;
  if (!ui.slowNetworkBanner) return;
  if (next) {
    ui.slowNetworkBanner.textContent = String(message || "Connection is slow. Live updates may delay.");
  }
  ui.slowNetworkBanner.hidden = !next;
}

function noteNetworkPerformance(durationMs, hadNetworkError = false) {
  if (navigator.onLine === false) {
    setSlowNetworkBanner(false);
    return;
  }
  const duration = Math.max(0, Number(durationMs) || 0);
  if (hadNetworkError || duration >= SLOW_NETWORK_LATENCY_MS) {
    slowNetworkHoldUntil = Date.now() + SLOW_NETWORK_HOLD_MS;
    slowNetworkFastSamples = 0;
    setSlowNetworkBanner(true);
    return;
  }
  if (!slowNetworkVisible) return;
  if (duration <= SLOW_NETWORK_RECOVERY_LATENCY_MS) {
    slowNetworkFastSamples += 1;
  } else {
    slowNetworkFastSamples = 0;
  }
  if (Date.now() >= slowNetworkHoldUntil && slowNetworkFastSamples >= 3) {
    setSlowNetworkBanner(false);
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

function readPendingNativeUpdate() {
  if (!isNativeAppRuntime) return null;
  try {
    const raw = localStorage.getItem(NATIVE_APP_UPDATE_PENDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return {
      versionCode: Number(parsed.versionCode || 0),
      versionName: String(parsed.versionName || "").trim(),
      phase: String(parsed.phase || "await_restart"),
      armedAt: Number(parsed.armedAt || 0),
      startedAt: Number(parsed.startedAt || 0),
      updatedAt: Number(parsed.updatedAt || 0),
    };
  } catch {
    return null;
  }
}

function writePendingNativeUpdate(next) {
  if (!isNativeAppRuntime) return;
  try {
    if (!next || typeof next !== "object") {
      localStorage.removeItem(NATIVE_APP_UPDATE_PENDING_KEY);
      return;
    }
    const payload = {
      versionCode: Number(next.versionCode || 0),
      versionName: String(next.versionName || "").trim(),
      phase: String(next.phase || "await_restart"),
      armedAt: Number(next.armedAt || Date.now()),
      startedAt: Number(next.startedAt || 0),
      updatedAt: Date.now(),
    };
    localStorage.setItem(NATIVE_APP_UPDATE_PENDING_KEY, JSON.stringify(payload));
  } catch {
    // no-op
  }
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

async function forceNativeAppUpdateNow() {
  setBootSplashVisible(true);
  setBootStatus("Critical update required. Downloading update...");
  const ok = await installNativeAppUpdateNow();
  if (!ok) {
    setBootStatus("Update download failed. Reopen app and try again.");
    return false;
  }
  setBootStatus("Update downloaded. Installer is launching...");
  return true;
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
    if (!newerByCode && !newerByName && !blockedByMinRequired) {
      writePendingNativeUpdate(null);
      nativeUpdateArmedThisSession = false;
      return false;
    }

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

    const pending = readPendingNativeUpdate();
    const samePending = pending
      && (
        (Number.isFinite(appUpdateInfo.versionCode) && appUpdateInfo.versionCode > 0 && pending.versionCode === appUpdateInfo.versionCode)
        || (pending.versionName && pending.versionName === appUpdateInfo.versionName)
      );
    const shouldAutoOnReopen = true;

    if (shouldAutoOnReopen) {
      if (!samePending) {
        writePendingNativeUpdate({
          versionCode: appUpdateInfo.versionCode,
          versionName: appUpdateInfo.versionName,
          phase: "await_restart",
          armedAt: Date.now(),
        });
        nativeUpdateArmedThisSession = true;
        if (ui.appUpdateStatus) {
          ui.appUpdateStatus.textContent = appUpdateInfo.forceUpdate
            ? "Update required. Restart the app once. Download will start automatically on next launch."
            : "Update armed. Reopen app once to start automatic download.";
          ui.appUpdateStatus.style.color = appUpdateInfo.forceUpdate ? "#ffd6a3" : "#9ad9ff";
        }
        return true;
      }

      if (!nativeUpdateArmedThisSession && samePending && pending.phase === "await_restart") {
        writePendingNativeUpdate({
          ...pending,
          versionCode: appUpdateInfo.versionCode,
          versionName: appUpdateInfo.versionName,
          phase: "downloading",
          startedAt: Date.now(),
        });
        if (ui.appUpdateStatus) {
          ui.appUpdateStatus.textContent = "Restart detected. Starting automatic update download...";
          ui.appUpdateStatus.style.color = "#8df4ba";
        }
        const ok = appUpdateInfo.forceUpdate
          ? await forceNativeAppUpdateNow()
          : await installNativeAppUpdateNow();
        if (ok) {
          writePendingNativeUpdate({
            versionCode: appUpdateInfo.versionCode,
            versionName: appUpdateInfo.versionName,
            phase: "installer_handoff",
            startedAt: Date.now(),
          });
        } else {
          writePendingNativeUpdate({
            versionCode: appUpdateInfo.versionCode,
            versionName: appUpdateInfo.versionName,
            phase: "await_restart",
            armedAt: Date.now(),
          });
          nativeUpdateArmedThisSession = true;
        }
        return true;
      }
    }

    if (appUpdateInfo.forceUpdate) {
      return true;
    }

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

async function triggerNativeApkInstaller(href, blobUrl = "") {
  if (!isNativeAppRuntime) return false;
  const targetUrl = String(blobUrl || href || "").trim();
  if (!targetUrl) return false;
  try {
    if (window.Capacitor?.Plugins?.App?.openUrl) {
      await window.Capacitor.Plugins.App.openUrl({ url: targetUrl });
      return true;
    }
  } catch {
    // fall through to direct location handoff
  }
  try {
    window.location.assign(targetUrl);
    return true;
  } catch {
    return false;
  }
}

async function installNativeAppUpdateNow() {
  if (!appUpdateInfo?.apkUrl || appUpdateDownloading) return false;
  appUpdateDownloading = true;
  const href = new URL(appUpdateInfo.apkUrl, window.location.origin).toString();
  const downloadStartedAt = Date.now();
  const versionLabel = String(appUpdateInfo.versionName || "").trim();
  const expectedSize = Math.max(0, Number(appUpdateInfo.apkSizeBytes || 0));
  if (ui.appUpdateNow) ui.appUpdateNow.disabled = true;
  if (ui.appUpdateStatus) {
    ui.appUpdateStatus.textContent = expectedSize > 0
      ? `Starting update ${versionLabel ? `v${versionLabel} ` : ""}(${fmtBytes(expectedSize)})...`
      : `Starting update ${versionLabel ? `v${versionLabel}` : "download"}...`;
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
      const elapsedSec = Math.max(0.2, (Date.now() - downloadStartedAt) / 1000);
      const avgSpeedBps = blob.size / elapsedSec;
      if (ui.appUpdateStatus) {
        ui.appUpdateStatus.textContent = `Download complete (${fmtBytes(blob.size)}). Installer opens in 5s.`;
        ui.appUpdateStatus.style.color = "#ffd6a3";
      }
      await new Promise((resolve) => {
        let remaining = 5;
        const tick = () => {
          if (ui.appUpdateStatus) {
            ui.appUpdateStatus.textContent = `Download complete (${fmtBytes(blob.size)}). Installer opens in ${remaining}s.`;
          }
          if (remaining <= 0) {
            resolve();
            return;
          }
          remaining -= 1;
          setTimeout(tick, 1000);
        };
        tick();
      });
      const opened = await triggerNativeApkInstaller(href, appUpdateDownloadedBlobUrl);
      if (!opened) {
        const a = document.createElement("a");
        a.href = appUpdateDownloadedBlobUrl;
        a.download = "crashlift-update.apk";
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      if (ui.appUpdateStatus) {
        ui.appUpdateStatus.textContent = opened
          ? `Download complete (${fmtBytes(blob.size)} in ${fmtEta(elapsedSec)} at ${fmtRate(avgSpeedBps)}). Installer launched.`
          : `Download complete (${fmtBytes(blob.size)} in ${fmtEta(elapsedSec)} at ${fmtRate(avgSpeedBps)}). Installer handoff started.`;
      }
      writePendingNativeUpdate({
        versionCode: Number(appUpdateInfo?.versionCode || 0),
        versionName: String(appUpdateInfo?.versionName || ""),
        phase: "installer_handoff",
        startedAt: downloadStartedAt,
      });
      return true;
    }
    const reader = res.body.getReader();
    const chunks = [];
    let received = 0;
    let lastUiPaintAt = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        received += value.length;
        const now = Date.now();
        if (ui.appUpdateStatus && (now - lastUiPaintAt >= 180 || (total > 0 && received >= total))) {
          lastUiPaintAt = now;
          const percent = total > 0 ? Math.min(100, Math.round((received / total) * 100)) : null;
          const elapsedSec = Math.max(0.2, (now - downloadStartedAt) / 1000);
          const avgSpeedBps = received / elapsedSec;
          const etaSec = total > 0 && avgSpeedBps > 0 ? Math.max(0, (total - received) / avgSpeedBps) : null;
          const downloaded = total > 0
            ? `${fmtBytes(received)} / ${fmtBytes(total)}`
            : fmtBytes(received);
          ui.appUpdateStatus.textContent = percent === null
            ? `Downloading update... ${downloaded} • ${fmtRate(avgSpeedBps)}`
            : `Downloading update... ${percent}% • ${downloaded} • ${fmtRate(avgSpeedBps)} • ETA ${etaSec === null ? "--" : fmtEta(etaSec)}`;
        }
      }
    }
    const blob = new Blob(chunks, { type: "application/vnd.android.package-archive" });
    if (appUpdateDownloadedBlobUrl) URL.revokeObjectURL(appUpdateDownloadedBlobUrl);
    appUpdateDownloadedBlobUrl = URL.createObjectURL(blob);
    const elapsedSec = Math.max(0.2, (Date.now() - downloadStartedAt) / 1000);
    const avgSpeedBps = received / elapsedSec;
    if (ui.appUpdateStatus) {
      ui.appUpdateStatus.textContent = `Download complete (${fmtBytes(received)}). Installer opens in 5s.`;
      ui.appUpdateStatus.style.color = "#ffd6a3";
    }
    await new Promise((resolve) => {
      let remaining = 5;
      const tick = () => {
        if (ui.appUpdateStatus) {
          ui.appUpdateStatus.textContent = `Download complete (${fmtBytes(received)}). Installer opens in ${remaining}s.`;
        }
        if (remaining <= 0) {
          resolve();
          return;
        }
        remaining -= 1;
        setTimeout(tick, 1000);
      };
      tick();
    });
    const opened = await triggerNativeApkInstaller(href, appUpdateDownloadedBlobUrl);
    if (!opened) {
      const a = document.createElement("a");
      a.href = appUpdateDownloadedBlobUrl;
      a.download = "crashlift-update.apk";
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    if (ui.appUpdateStatus) {
      ui.appUpdateStatus.textContent = opened
        ? `Download complete (${fmtBytes(received)} in ${fmtEta(elapsedSec)} at ${fmtRate(avgSpeedBps)}). Installer launched.`
        : `Download complete (${fmtBytes(received)} in ${fmtEta(elapsedSec)} at ${fmtRate(avgSpeedBps)}). Installer handoff started.`;
      ui.appUpdateStatus.style.color = "#8df4ba";
    }
    writePendingNativeUpdate({
      versionCode: Number(appUpdateInfo?.versionCode || 0),
      versionName: String(appUpdateInfo?.versionName || ""),
      phase: "installer_handoff",
      startedAt: downloadStartedAt,
    });
    return true;
  } catch (err) {
    if (ui.appUpdateStatus) {
      ui.appUpdateStatus.textContent = `${err?.message || "Download failed"}. Retrying installer handoff...`;
      ui.appUpdateStatus.style.color = "#ffcc8a";
    }
    const fallback = await triggerNativeApkInstaller(href);
    if (!fallback) {
      writePendingNativeUpdate({
        versionCode: Number(appUpdateInfo?.versionCode || 0),
        versionName: String(appUpdateInfo?.versionName || ""),
        phase: "await_restart",
        armedAt: Date.now(),
      });
      nativeUpdateArmedThisSession = true;
    }
    return fallback;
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

function nativeNoticeCursorStorageKey(phone) {
  const key = normalizePhoneKey(phone || state.currentUser);
  return key ? `${NATIVE_NOTICE_CURSOR_PREFIX}${key}` : `${NATIVE_NOTICE_CURSOR_PREFIX}guest`;
}

function loadNativeNoticeCursor(phone) {
  try {
    const raw = localStorage.getItem(nativeNoticeCursorStorageKey(phone));
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  } catch {
    return 0;
  }
}

function persistNativeNoticeCursor(value, phone) {
  const cursor = Number(value);
  if (!Number.isFinite(cursor) || cursor <= 0) return;
  try {
    localStorage.setItem(nativeNoticeCursorStorageKey(phone), String(Math.floor(cursor)));
  } catch {
    // Ignore storage write failures.
  }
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
  clearLoginLockCountdown();
  authMode = mode === "create" ? "create" : mode === "reset" ? "reset" : "login";
  const creating = authMode === "create";
  const resetting = authMode === "reset";
  document.body.classList.toggle("auth-create-mode", creating);
  document.body.classList.toggle("auth-reset-mode", resetting);
  if (ui.loginModeTitle) ui.loginModeTitle.textContent = creating
    ? "Create Account"
    : resetting
      ? "Reset Password"
      : "Welcome Back";
  if (ui.loginCopy) ui.loginCopy.textContent = creating
    ? `Create an account using your valid phone number. Password must be at least ${USER_PASSWORD_MIN_LEN} characters. Referral or promo code is optional.`
    : resetting
      ? `Enter your registered phone, request an OTP, and set a new password (min ${USER_PASSWORD_MIN_LEN} chars).`
      : "Sign in with your phone number and password.";
  if (ui.loginBtn) ui.loginBtn.textContent = creating
    ? "Create Account"
    : resetting
      ? "Reset Password"
      : "Login";
  if (ui.authModeToggle) ui.authModeToggle.textContent = (creating || resetting) ? "Back to login" : "Create account";
  if (ui.loginPassword) ui.loginPassword.autocomplete = (creating || resetting) ? "new-password" : "current-password";
  if (ui.loginConfirmPassword) ui.loginConfirmPassword.value = "";
  if (ui.loginReferralCode && !creating) ui.loginReferralCode.value = "";
  if (ui.loginPromoCode && !creating) ui.loginPromoCode.value = "";
  if (ui.loginRecoveryPin) ui.loginRecoveryPin.value = "";
  setSignupReferralFieldLock(creating);
  if (ui.loginPromoCode && creating && !ui.loginPromoCode.value) {
    const promoCode = getPromoCodeFromUrl();
    if (promoCode) ui.loginPromoCode.value = promoCode;
  }
  if (ui.forgotPasswordBtn) ui.forgotPasswordBtn.hidden = creating || resetting;
  if (ui.loginPasswordRequirements) {
    ui.loginPasswordRequirements.textContent = `Password requirement: minimum ${USER_PASSWORD_MIN_LEN} characters.`;
  }
  resetAuthPasswordVisibility();
}

function downloadRecoveryPinBackup(phone, recoveryPin) {
  const pin = String(recoveryPin || "").replace(/\D/g, "");
  if (!/^\d{6}$/.test(pin)) return false;
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`;
  const safePhone = String(phone || "account").replace(/[^\d]/g, "").slice(-10) || "account";
  const filename = `crashlift-recovery-pin-${safePhone}-${stamp}.txt`;
  const content = [
    "CrashLift Account Recovery Backup",
    "",
    `Phone: ${phone || "-"}`,
    `Recovery backup code: ${pin}`,
    `Generated: ${now.toISOString()}`,
    "",
    "Keep this file private and offline.",
    "Use this PIN when resetting your password.",
  ].join("\n");
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return true;
}

function setRecoveryFileModalOpen(open, phone = "", downloaded = true) {
  const shouldOpen = !!open;
  document.body.classList.toggle("recovery-file-open", shouldOpen);
  if (!shouldOpen) return;
  if (ui.recoveryFileConfirmCheck) ui.recoveryFileConfirmCheck.checked = false;
  if (ui.recoveryFileCloseBtn) ui.recoveryFileCloseBtn.disabled = true;
  if (ui.recoveryFileConfirmStatus) ui.recoveryFileConfirmStatus.textContent = "Please confirm to continue.";
  if (ui.recoveryFileMessage) {
    const maskedPhone = String(phone || "").trim();
    if (downloaded) {
      ui.recoveryFileMessage.textContent = maskedPhone
        ? `A recovery backup was downloaded for ${maskedPhone}. Keep it private. You will need it if you forget your password.`
        : "A recovery backup was downloaded. Keep it private. You will need it if you forget your password.";
    } else {
      ui.recoveryFileMessage.textContent = maskedPhone
        ? `Your account for ${maskedPhone} is ready, but the recovery backup did not auto-download on this device. Please save it now before continuing.`
        : "Your account is ready, but the recovery backup did not auto-download on this device. Please save it now before continuing.";
    }
  }
  if (ui.recoveryFileRedownloadBtn) {
    ui.recoveryFileRedownloadBtn.disabled = !(pendingRecoveryBackupPhone && /^\d{6}$/.test(pendingRecoveryBackupPin));
  }
}

function canCloseRecoveryFileModal() {
  return !!ui.recoveryFileConfirmCheck?.checked;
}

function syncRecoveryFileConfirmUi() {
  const confirmed = canCloseRecoveryFileModal();
  if (ui.recoveryFileCloseBtn) ui.recoveryFileCloseBtn.disabled = !confirmed;
  if (ui.recoveryFileConfirmStatus) {
    ui.recoveryFileConfirmStatus.textContent = confirmed
      ? "Confirmed. You can continue."
      : "Please confirm to continue.";
  }
}

function redownloadRecoveryFileFromModal() {
  const phone = String(pendingRecoveryBackupPhone || "").trim();
  const pin = String(pendingRecoveryBackupPin || "").replace(/\D/g, "");
  if (!phone || !/^\d{6}$/.test(pin)) {
    if (ui.recoveryFileConfirmStatus) ui.recoveryFileConfirmStatus.textContent = "Recovery file data not available.";
    return;
  }
  const downloaded = downloadRecoveryPinBackup(phone, pin);
  if (ui.recoveryFileConfirmStatus) {
    ui.recoveryFileConfirmStatus.textContent = downloaded
      ? "Recovery file download retried. Confirm after saving it."
      : "Could not trigger download. Check browser permissions and retry.";
  }
}

function clearWelcomeOffersCountdown() {
  if (welcomeOffersCountdownTimer) {
    clearInterval(welcomeOffersCountdownTimer);
    welcomeOffersCountdownTimer = null;
  }
}

function isWelcomeOffersLocked() {
  return !!(ui.welcomeOffersCloseBtn && ui.welcomeOffersCloseBtn.disabled);
}

function updateWelcomeOffersCountdownUi() {
  const remainingMs = Math.max(0, welcomeOffersUnlockAtMs - Date.now());
  const remainingSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const unlocked = remainingSec <= 0;

  if (ui.welcomeOffersCloseBtn) {
    ui.welcomeOffersCloseBtn.disabled = !unlocked;
    ui.welcomeOffersCloseBtn.textContent = unlocked ? "Start Now" : `Start Now (${remainingSec}s)`;
  }
  if (ui.welcomeOffersCountdown) {
    ui.welcomeOffersCountdown.textContent = unlocked
      ? "Ready. You can start now."
      : `Please read first. Start unlocks in ${remainingSec}s.`;
  }
  return unlocked;
}

function startWelcomeOffersCountdown() {
  clearWelcomeOffersCountdown();
  welcomeOffersUnlockAtMs = Date.now() + WELCOME_OFFERS_LOCK_SECONDS * 1000;
  const tick = () => {
    const unlocked = updateWelcomeOffersCountdownUi();
    if (unlocked) clearWelcomeOffersCountdown();
  };
  tick();
  welcomeOffersCountdownTimer = setInterval(tick, 120);
}

function setWelcomeOffersModalOpen(open) {
  const shouldOpen = !!open;
  document.body.classList.toggle("welcome-offers-open", shouldOpen);
  if (shouldOpen) {
    startWelcomeOffersCountdown();
  } else {
    clearWelcomeOffersCountdown();
    welcomeOffersUnlockAtMs = 0;
    if (ui.welcomeOffersCloseBtn) {
      ui.welcomeOffersCloseBtn.disabled = false;
      ui.welcomeOffersCloseBtn.textContent = "Start Now";
    }
    if (ui.welcomeOffersCountdown) {
      ui.welcomeOffersCountdown.textContent = "";
    }
  }
}

function setSupportBonusModalOpen(open) {
  const shouldOpen = !!open;
  document.body.classList.toggle("support-bonus-open", shouldOpen);
  if (!shouldOpen) return;
  const nativeOnly = !!isNativeAppRuntime;
  if (ui.supportBonusApkPanel) {
    ui.supportBonusApkPanel.hidden = nativeOnly;
  }
  if (ui.supportBonusMessage) {
    ui.supportBonusMessage.textContent = nativeOnly
      ? "Our team reviews your suggestions and bug reports. Valuable feedback can be rewarded with bonus streak points."
      : "Our team reviews your suggestions and bug reports. Valuable feedback can be rewarded with bonus streak points. Install the app for faster sessions and smoother gameplay.";
  }
}

function promoterWelcomeSeenKey(userPhone) {
  const normalized = normalizeMpesaPhone(userPhone) || String(userPhone || "").trim();
  return `${PROMOTER_WELCOME_SEEN_PREFIX}${normalized || "unknown"}`;
}

function getPromoterWelcomeSeenToken(userPhone) {
  if (!window.localStorage) return "";
  try {
    return String(localStorage.getItem(promoterWelcomeSeenKey(userPhone)) || "");
  } catch {
    return "";
  }
}

function setPromoterWelcomeSeenToken(userPhone, token) {
  if (!window.localStorage) return;
  try {
    localStorage.setItem(promoterWelcomeSeenKey(userPhone), String(token || ""));
  } catch {}
}

function getPromoterActivationToken(growth = null) {
  const promoter = growth?.promoter;
  if (!promoter || !promoter.enabled) return "";
  const activatedAt = Number(promoter.activatedAt || 0);
  const code = String(promoter.code || "").trim().toUpperCase();
  return `${activatedAt || 0}:${code || "-"}`;
}

function hasBlockingIntroModalOpen() {
  return document.body.classList.contains("recovery-file-open")
    || document.body.classList.contains("welcome-offers-open")
    || document.body.classList.contains("support-bonus-open")
    || document.body.classList.contains("withdraw-modal-open")
    || document.body.classList.contains("referral-claim-open");
}

function setPromoterWelcomeModalOpen(open, growth = null) {
  const shouldOpen = !!open;
  document.body.classList.toggle("promoter-welcome-open", shouldOpen);
  if (ui.promoterWelcomeModal) ui.promoterWelcomeModal.setAttribute("aria-hidden", shouldOpen ? "false" : "true");
  if (!shouldOpen) return;
  const promoterCode = String(growth?.promoter?.code || state?.growth?.promoter?.code || "").trim().toUpperCase();
  const policy = growth?.policy?.promoter || state?.growth?.policy?.promoter || {};
  const ladderCap = Math.max(1, Number(policy?.qualifiedRewardMaxReferrals) || 250);
  const secondLevelRate = Math.max(0, Number(policy?.secondLevelRewardRatePercent) || 1);
  const ladderStepKes = Math.max(0, Number(policy?.qualifiedLadderRewardPerStepKes) || 10);
  const ladderStepDepositKes = Math.max(1, Number(policy?.qualifiedLadderStepDepositKes) || 100);
  if (ui.promoterWelcomeCode) ui.promoterWelcomeCode.textContent = promoterCode || "-";
  if (ui.promoterWelcomeMessage) {
    ui.promoterWelcomeMessage.textContent =
      `You are now active in CrashLift Promoter. Direct referrals earn 2% on every completed deposit, second-level referrals add ${secondLevelRate.toFixed(0)}% when the middle user is not a promoter, and ladder rewards pay KES ${fmtWhole(ladderStepKes)} per started KES ${fmtWhole(ladderStepDepositKes)} on a referral's first completed deposit. The ladder counts the first ${fmtWhole(ladderCap)} qualified referrals.`;
  }
}

function flushPendingPromoterWelcome() {
  if (!pendingPromoterWelcomeGrowth || !isAuthenticated()) return;
  if (hasBlockingIntroModalOpen()) return;
  const token = getPromoterActivationToken(pendingPromoterWelcomeGrowth);
  if (!token) {
    pendingPromoterWelcomeGrowth = null;
    return;
  }
  setPromoterWelcomeSeenToken(state.currentUser, token);
  setPromoterWelcomeModalOpen(true, pendingPromoterWelcomeGrowth);
  pendingPromoterWelcomeGrowth = null;
}

function maybeShowPromoterWelcome(growth = null) {
  if (!isAuthenticated()) return;
  const profile = growth && typeof growth === "object" ? growth : state.growth;
  const token = getPromoterActivationToken(profile);
  if (!token) return;
  const seen = getPromoterWelcomeSeenToken(state.currentUser);
  if (seen === token) return;
  if (hasBlockingIntroModalOpen()) {
    pendingPromoterWelcomeGrowth = profile;
    return;
  }
  setPromoterWelcomeSeenToken(state.currentUser, token);
  setPromoterWelcomeModalOpen(true, profile);
}

function maybeShowSupportBonusAfterWelcome() {
  if (!pendingSupportBonusAfterWelcome || !isAuthenticated()) return;
  pendingSupportBonusAfterWelcome = false;
  setSupportBonusModalOpen(true);
  flushPendingPromoterWelcome();
}

async function applyAuthMeSession(me, opts = {}) {
  if (!me || !me.authenticated || !me.user) return false;
  state.currentUser = me.user.phone;
  state.nativeNoticeCursor = loadNativeNoticeCursor(state.currentUser);
  state.withdrawalsHistory = [];
  state.lockedBalance = 0;
  state.bonusLockedBalance = 0;
  if (Number.isFinite(Number(me.wallet?.balance))) {
    state.realBalance = Number(me.wallet.balance);
  }
  if (Number.isFinite(Number(me.wallet?.bonusBalance))) {
    state.bonusBalance = Number(me.wallet.bonusBalance);
  }
  if (Number.isFinite(Number(me.wallet?.bonusRolloverRemaining))) {
    state.bonusRolloverRemaining = Number(me.wallet.bonusRolloverRemaining);
  }
  if (Number.isFinite(Number(me.wallet?.bonusLockedBalance))) {
    state.bonusLockedBalance = Number(me.wallet.bonusLockedBalance);
  }
  if (Number.isFinite(Number(me.wallet?.lockedBalance))) {
    state.lockedBalance = Number(me.wallet.lockedBalance);
  }
  if (me.growth && typeof me.growth === "object") {
    state.growth = {
      ...state.growth,
      ...me.growth,
    };
  }

  setAuthState(true);
  if (!pendingWelcomeAfterRecovery) {
    setRecoveryFileModalOpen(false);
  }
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
    await loadWithdrawalsHistory();
    await fetchGrowthProfile();
    await fetchNotifications({ silent: true });
    const streakReminder = buildStreakReminder(state.growth);
    setLoginStatus(`${String(opts.greeting || `Welcome, ${state.currentUser}.`).trim()} ${streakReminder}`, "#8df4ba");
    setGrowthStatus(streakReminder, "#9ad9ff");
  }
  updateUi();
  maybeShowPromoterWelcome(state.growth);
  saveState();
  return true;
}

function logoutUser() {
  apiJson("/api/auth/logout", { method: "POST" }).catch(() => {});
  setReferralClaimModalOpen(false);
  setWelcomeOffersModalOpen(false);
  setSupportBonusModalOpen(false);
  setPromoterWelcomeModalOpen(false);
  pendingPromoterWelcomeGrowth = null;
  pendingWelcomeAfterRecovery = false;
  pendingSupportBonusAfterWelcome = false;
  syncActiveWallet();
  persistCurrentUserAccount();
  clearSavedLogin();
  clearAccountRestriction();
  setAuthState(false);
  setAuthMode("login");
  state.accountActivity = [];
  state.notifications = [];
  state.notificationsUnread = 0;
  state.nativeNoticeCursor = 0;
  state.growth = null;
  state.bonusBalance = 0;
  state.bonusRolloverRemaining = 0;
  state.bonusLockedBalance = 0;
  setAccountActivityFilter("all");
  renderGrowthProfile();
  setMobileBalanceOpen(false);
  if (ui.loginPassword) ui.loginPassword.value = "";
  if (ui.loginConfirmPassword) ui.loginConfirmPassword.value = "";
  clearFeedbackScreenshotSelection();
  resetAuthPasswordVisibility();
  setGameMode("demo", { silent: true });
  setLoginStatus("Logged out. Please login to continue.", "#9ad9ff");
}

function setAuthState(isAuthed) {
  document.body.classList.toggle("authenticated", isAuthed);
  if (isAuthed) document.body.classList.remove("login-open");
  if (!isAuthed) {
    clearDepositStatusPoll();
    clearAccountRestriction();
    setReferralClaimModalOpen(false);
    setPromoterWelcomeModalOpen(false);
    document.body.classList.remove("accounts-open");
    document.body.classList.remove("notifications-open");
    document.body.classList.remove("streak-open");
    document.body.classList.remove("promoter-mode");
    if (state.gameMode === "real") {
      state.gameMode = "demo";
      state.balance = state.demoBalance;
    }
    state.growth = null;
    state.bonusBalance = 0;
    state.bonusRolloverRemaining = 0;
    state.bonusLockedBalance = 0;
    state.notifications = [];
    state.notificationsUnread = 0;
    state.nativeNoticeCursor = 0;
    state.supportRequests = [];
    state.withdrawalsHistory = [];
    state.lockedBalance = 0;
    state.pendingDeposit = null;
    clearFeedbackScreenshotSelection();
    setWelcomeOffersModalOpen(false);
    setSupportBonusModalOpen(false);
    pendingWelcomeAfterRecovery = false;
    pendingSupportBonusAfterWelcome = false;
    pendingPromoterWelcomeGrowth = null;
    if (ui.changePasswordCurrent) ui.changePasswordCurrent.value = "";
    if (ui.changePasswordNext) ui.changePasswordNext.value = "";
    if (ui.changePasswordConfirm) ui.changePasswordConfirm.value = "";
    setChangePasswordStatus("Use a strong password with 6 or more characters.");
    document.body.classList.add("login-open");
  }
  if (ui.accountsToggle) ui.accountsToggle.setAttribute("aria-expanded", "false");
  if (ui.streakToggle) ui.streakToggle.setAttribute("aria-expanded", "false");
  if (ui.notificationsToggle) ui.notificationsToggle.setAttribute("aria-expanded", "false");
  refreshModeUi();
  renderGrowthProfile();
  renderNotificationsMenu();
  renderMySupportRequests();
  renderWithdrawalsHistory();
}

function setAccountsOpen(open) {
  const nextOpen = !!open;
  if (nextOpen) {
    document.body.classList.remove("mobile-balance-open");
    document.body.classList.remove("notifications-open");
    document.body.classList.remove("streak-open");
  }
  document.body.classList.toggle("accounts-open", nextOpen);
  if (ui.accountsToggle) {
    ui.accountsToggle.setAttribute("aria-expanded", String(nextOpen));
    ui.accountsToggle.setAttribute("aria-label", nextOpen ? "Close account panel" : "Open account panel");
  }
}

function setStreakOpen(open) {
  const nextOpen = !!open;
  if (nextOpen) {
    document.body.classList.remove("accounts-open", "notifications-open", "mobile-balance-open");
  }
  document.body.classList.toggle("streak-open", nextOpen);
  if (ui.streakToggle) {
    ui.streakToggle.setAttribute("aria-expanded", String(nextOpen));
    ui.streakToggle.setAttribute("aria-label", nextOpen ? "Close streak center" : "Open streak center");
  }
}

function setNotificationsOpen(open) {
  const nextOpen = !!open;
  if (nextOpen) {
    document.body.classList.remove("accounts-open", "streak-open", "mobile-balance-open");
  }
  document.body.classList.toggle("notifications-open", nextOpen);
  if (ui.notificationsToggle) {
    ui.notificationsToggle.setAttribute("aria-expanded", String(nextOpen));
  }
}

function closeOpenPanels() {
  setAccountsOpen(false);
  setStreakOpen(false);
  setNotificationsOpen(false);
}

function handleOutsidePanelDismiss(ev) {
  const target = ev?.target;
  if (!(target instanceof Element)) return;

  const accountsOpen = document.body.classList.contains("accounts-open");
  if (
    accountsOpen
    && ui.accountsPanel
    && !ui.accountsPanel.contains(target)
    && ui.accountsToggle
    && !ui.accountsToggle.contains(target)
  ) {
    setAccountsOpen(false);
  }

  const streakOpen = document.body.classList.contains("streak-open");
  if (
    streakOpen
    && ui.streakPanel
    && !ui.streakPanel.contains(target)
    && ui.streakToggle
    && !ui.streakToggle.contains(target)
  ) {
    setStreakOpen(false);
  }

  const notificationsOpen = document.body.classList.contains("notifications-open");
  if (
    notificationsOpen
    && ui.notificationsPanel
    && !ui.notificationsPanel.contains(target)
    && ui.notificationsToggle
    && !ui.notificationsToggle.contains(target)
  ) {
    setNotificationsOpen(false);
  }

  const mobileBalanceOpen = document.body.classList.contains("mobile-balance-open");
  if (
    mobileBalanceOpen
    && ui.walletPanel
    && !ui.walletPanel.contains(target)
    && ui.mobileBalanceToggle
    && !ui.mobileBalanceToggle.contains(target)
    && ui.mobileWithdrawToggle
    && !ui.mobileWithdrawToggle.contains(target)
  ) {
    setMobileBalanceOpen(false);
  }
}

function setStreakStatus(text, color = "#93a7c5") {
  if (!ui.streakStatus) return;
  ui.streakStatus.textContent = text;
  ui.streakStatus.style.color = color;
}

function resolveStreakTier(streakDays) {
  const streak = Math.max(0, Number(streakDays) || 0);
  let current = STREAK_TIER_STEPS[0];
  let next = null;
  for (let i = 0; i < STREAK_TIER_STEPS.length; i += 1) {
    const tier = STREAK_TIER_STEPS[i];
    if (streak >= tier.min) {
      current = tier;
      next = STREAK_TIER_STEPS[i + 1] || null;
    }
  }
  const lower = current.min;
  const upper = next ? next.min : (current.min + 10);
  const progress = next
    ? clamp(((streak - lower) / Math.max(1, upper - lower)) * 100, 0, 100)
    : 100;
  const daysToNext = next ? Math.max(0, upper - streak) : 0;
  const nextText = next
    ? `${fmtWhole(daysToNext)} day(s) to ${next.label}`
    : "Top tier active. Keep momentum.";
  return {
    current,
    next,
    progress,
    nextText,
  };
}

function triggerStreakBurst() {
  if (!isNativeAppRuntime || !ui.streakPremium) return;
  if (streakBurstTimer) {
    clearTimeout(streakBurstTimer);
    streakBurstTimer = null;
  }
  ui.streakPremium.classList.remove("is-burst");
  void ui.streakPremium.offsetWidth;
  ui.streakPremium.classList.add("is-burst");
  streakBurstTimer = setTimeout(() => {
    if (ui.streakPremium) ui.streakPremium.classList.remove("is-burst");
    streakBurstTimer = null;
  }, 980);
}

function renderNativeStreakPremium(streak, points, claimAvailable) {
  if (!ui.streakPremium) return;
  const showPremium = isNativeAppRuntime;
  ui.streakPremium.hidden = !showPremium;
  if (!showPremium) return;

  const tier = resolveStreakTier(streak);
  ui.streakPremium.dataset.tier = tier.current.accent;
  if (ui.streakPremiumTier) ui.streakPremiumTier.textContent = `${tier.current.label} Tier`;
  if (ui.streakPremiumNext) {
    const claimHint = claimAvailable
      ? "Claim available now to keep the chain alive."
      : "Place at least one round today to avoid streak loss.";
    ui.streakPremiumNext.textContent = `${tier.nextText} ${claimHint}`;
  }

  if (ui.streakPremiumFill) {
    const targetWidth = `${tier.progress.toFixed(1)}%`;
    if (nativeStreakFxReady && window.gsap) {
      window.gsap.to(ui.streakPremiumFill, {
        width: targetWidth,
        duration: 0.5,
        ease: "power2.out",
        overwrite: true,
      });
    } else {
      ui.streakPremiumFill.style.width = targetWidth;
    }
  }

  if (ui.streakMilestones) {
    const chips = Array.from(ui.streakMilestones.querySelectorAll("[data-streak-step]"));
    chips.forEach((chip) => {
      const step = Math.max(0, Number(chip.getAttribute("data-streak-step")) || 0);
      chip.classList.toggle("is-hit", streak >= step);
      chip.classList.toggle("is-next", streak < step && tier.next && step === tier.next.min);
    });
  }

  if (ui.streakPremium) {
    ui.streakPremium.setAttribute(
      "aria-label",
      `Streak ${fmtWhole(streak)} days, ${fmtWhole(points)} points, ${tier.current.label} tier`
    );
  }
}

function renderStreakHub() {
  const authed = isAuthenticated();
  const growth = state.growth && typeof state.growth === "object" ? state.growth : null;
  const points = Math.max(0, Number(growth?.pointsBalance || 0));
  const streak = Math.max(0, Number(growth?.streakDays || 0));
  const claimAvailable = !!growth?.missions?.dailyClaim?.available;
  const pointsPerKes = Math.max(1, Number(growth?.policy?.redeem?.pointsPerKes) || 5);
  const minRedeemPoints = Math.max(pointsPerKes, Number(growth?.policy?.redeem?.minPoints) || pointsPerKes * 10);
  const bonusBalance = Math.max(0, Number(growth?.bonusWallet?.balance || state.bonusBalance || 0));
  const bonusRollover = Math.max(0, Number(growth?.bonusWallet?.rolloverRemaining || state.bonusRolloverRemaining || 0));

  if (ui.streakDays) ui.streakDays.textContent = fmtWhole(streak);
  if (ui.streakPoints) ui.streakPoints.textContent = fmtWhole(points);
  if (ui.streakBonusWallet) ui.streakBonusWallet.textContent = fmtMoney(bonusBalance);
  if (ui.streakBonusRollover) ui.streakBonusRollover.textContent = fmtMoney(bonusRollover);

  if (ui.streakClaimBtn) {
    ui.streakClaimBtn.disabled = !authed || !claimAvailable || isAccountRestricted();
    ui.streakClaimBtn.textContent = claimAvailable ? "Claim Daily Streak" : "Daily Claimed";
  }
  if (ui.streakRedeemPoints) {
    ui.streakRedeemPoints.disabled = !authed || isAccountRestricted();
    ui.streakRedeemPoints.placeholder = authed ? `Min ${fmtWhole(minRedeemPoints)} pts` : "Login required";
    if (authed && !ui.streakRedeemPoints.value) ui.streakRedeemPoints.value = String(minRedeemPoints);
  }
  if (ui.streakRedeemBtn) {
    ui.streakRedeemBtn.disabled = !authed || points < minRedeemPoints || isAccountRestricted();
  }
  if (ui.streakUnread) {
    const badge = claimAvailable ? "!" : (streak > 0 ? String(Math.min(99, streak)) : "");
    ui.streakUnread.hidden = !badge;
    ui.streakUnread.textContent = badge;
  }
  renderNativeStreakPremium(streak, points, claimAvailable);
  if (!authed) {
    setStreakStatus("Login to start your daily streak and bonus-wallet rewards.");
  } else if (claimAvailable) {
    setStreakStatus("Daily streak claim is ready. Claim now to keep your chain alive.", "#9ad9ff");
  } else {
    setStreakStatus("Streak is active. Place at least one round today to keep momentum.", "#8df4ba");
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

async function ensureNativeLocalNotificationsPermission(opts = {}) {
  const requestPermissions = opts?.request === true;
  if (!isNativeAppRuntime) return null;
  if (nativeLocalNotificationsReady && nativeLocalNotificationsPlugin) return nativeLocalNotificationsPlugin;
  const plugin = window.Capacitor?.Plugins?.LocalNotifications;
  if (!plugin) return null;
  try {
    const current = await plugin.checkPermissions();
    let display = String(current?.display || "").toLowerCase();
    if (display !== "granted" && requestPermissions) {
      const requested = await plugin.requestPermissions();
      display = String(requested?.display || "").toLowerCase();
    }
    if (display !== "granted") return null;
    nativeLocalNotificationsReady = true;
    nativeLocalNotificationsPlugin = plugin;
    return plugin;
  } catch {
    return null;
  }
}

async function pushNativeUnreadNotifications(rows) {
  if (!isNativeAppRuntime || !isAuthenticated() || isAccountRestricted()) return;
  const plugin = await ensureNativeLocalNotificationsPermission({ request: false });
  if (!plugin) return;
  const notifications = Array.isArray(rows) ? rows : [];
  const lastCursor = Math.max(0, Number(state.nativeNoticeCursor || 0));
  const pending = notifications
    .filter((row) => {
      const id = Number(row?.id);
      return Number.isInteger(id) && id > lastCursor && !row?.read;
    })
    .sort((a, b) => Number(a.id) - Number(b.id))
    .slice(-3);
  if (!pending.length) return;
  const now = Date.now();
  try {
    await plugin.schedule({
      notifications: pending.map((row, idx) => {
        const id = Number(row.id);
        const title = String(row.title || "CrashLift update").slice(0, 64);
        const body = String(row.message || "").slice(0, 140) || "New account activity.";
        return {
          id: 600000 + (id % 300000),
          title,
          body,
          schedule: { at: new Date(now + (idx * 280)) },
        };
      }),
    });
    const maxSeen = pending.reduce((max, row) => Math.max(max, Number(row?.id) || 0), lastCursor);
    if (maxSeen > lastCursor) {
      state.nativeNoticeCursor = maxSeen;
      persistNativeNoticeCursor(maxSeen, state.currentUser);
    }
  } catch {
    // Ignore native schedule errors to avoid blocking in-app notices.
  }
}

function setNativeNotificationModalOpen(open) {
  const next = !!open;
  document.body.classList.toggle("native-notification-open", next);
  if (ui.nativeNotificationModal) {
    ui.nativeNotificationModal.setAttribute("aria-hidden", next ? "false" : "true");
  }
}

function setNativeNotificationStatus(text, color = "#9ad9ff") {
  if (!ui.nativeNotificationStatus) return;
  ui.nativeNotificationStatus.textContent = String(text || "");
  ui.nativeNotificationStatus.style.color = color;
}

function readNativeReminderScheduledAt() {
  try {
    return Number(localStorage.getItem(NATIVE_NOTIFICATION_REMINDER_TS_KEY) || 0);
  } catch {
    return 0;
  }
}

function writeNativeReminderScheduledAt(ts) {
  try {
    localStorage.setItem(NATIVE_NOTIFICATION_REMINDER_TS_KEY, String(Math.max(0, Number(ts) || Date.now())));
  } catch {
    // no-op
  }
}

function readNativeNotificationPromptState() {
  try {
    return String(localStorage.getItem(NATIVE_NOTIFICATION_PROMPT_KEY) || "");
  } catch {
    return "";
  }
}

function writeNativeNotificationPromptState(value) {
  try {
    localStorage.setItem(NATIVE_NOTIFICATION_PROMPT_KEY, String(value || ""));
  } catch {
    // no-op
  }
}

function buildNativeRetentionReminderPayload() {
  const growth = state?.growth || {};
  const claimAvailable = !!growth?.missions?.dailyClaim?.available;
  const streak = Math.max(0, Number(growth?.streakDays || 0));
  const claimText = claimAvailable
    ? "Daily streak claim is ready now."
    : "Open CrashLift and keep your streak alive today.";
  const streakText = streak > 0
    ? `Current streak: ${fmtWhole(streak)} day(s). Don't break it.`
    : "Start your streak today and unlock bonus momentum.";
  return [
    {
      id: NATIVE_REMINDER_BASE_ID + 1,
      title: "CrashLift Streak Reminder",
      body: claimText,
      schedule: { on: { hour: 9, minute: 15 }, repeats: true, allowWhileIdle: true },
    },
    {
      id: NATIVE_REMINDER_BASE_ID + 2,
      title: "Decision Lens Is Live",
      body: "Rounds are active. Check your target and place smart entries.",
      schedule: { on: { hour: 13, minute: 0 }, repeats: true, allowWhileIdle: true },
    },
    {
      id: NATIVE_REMINDER_BASE_ID + 3,
      title: "Reward Check",
      body: streakText,
      schedule: { on: { hour: 20, minute: 30 }, repeats: true, allowWhileIdle: true },
    },
    {
      id: NATIVE_REMINDER_BASE_ID + 4,
      title: "We Saved Your Spot",
      body: "Come back and continue your CrashLift session.",
      schedule: { at: new Date(Date.now() + (18 * 60 * 60 * 1000)), allowWhileIdle: true },
    },
  ];
}

async function scheduleNativeRetentionReminders(force = false) {
  if (!isNativeAppRuntime) return false;
  const plugin = await ensureNativeLocalNotificationsPermission({ request: false });
  if (!plugin) return false;
  const last = readNativeReminderScheduledAt();
  if (!force && Date.now() - last < NATIVE_NOTIFICATION_RESCHEDULE_MS) return true;
  const payload = buildNativeRetentionReminderPayload();
  try {
    const ids = payload.map((n) => ({ id: Number(n.id) }));
    await plugin.cancel({ notifications: ids }).catch(() => {});
    await plugin.schedule({ notifications: payload });
    writeNativeReminderScheduledAt(Date.now());
    return true;
  } catch {
    return false;
  }
}

async function maybeScheduleNativeRetentionReminders() {
  return scheduleNativeRetentionReminders(false);
}

async function maybeShowNativeNotificationPrompt() {
  if (!isNativeAppRuntime) return false;
  const plugin = window.Capacitor?.Plugins?.LocalNotifications;
  if (!plugin) return false;
  try {
    const current = await plugin.checkPermissions();
    const display = String(current?.display || "").toLowerCase();
    if (display === "granted") {
      writeNativeNotificationPromptState("granted");
      nativeNotificationPromptShownSession = true;
      setNativeNotificationModalOpen(false);
      await maybeScheduleNativeRetentionReminders();
      return false;
    }
    if (nativeNotificationPromptShownSession) return true;
    const prior = readNativeNotificationPromptState();
    if (prior === "granted") return false;
    nativeNotificationPromptShownSession = true;
    setNativeNotificationStatus("Enable notifications to activate streak and reward reminders.", "#9ad9ff");
    setNativeNotificationModalOpen(true);
    return true;
  } catch {
    return false;
  }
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
    const previousCursor = Math.max(0, Number(state.nativeNoticeCursor || 0));
    const data = await apiJson("/api/notifications?limit=60", { retries: 2, retryDelayMs: 180 });
    const rows = Array.isArray(data?.notifications) ? data.notifications : [];
    state.notifications = rows;
    state.notificationsUnread = Math.max(0, Number(data?.unreadCount || 0));
    if (!state.notificationsUnread) {
      const maxId = rows.reduce((max, row) => {
        const id = Number(row?.id);
        return Number.isInteger(id) ? Math.max(max, id) : max;
      }, previousCursor);
      if (maxId > previousCursor) {
        state.nativeNoticeCursor = maxId;
        persistNativeNoticeCursor(maxId, state.currentUser);
      }
    } else {
      await pushNativeUnreadNotifications(rows);
    }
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
    try {
      await apiJson("/api/notifications/read-all", {
        method: "POST",
        body: {},
      });
    } catch (err) {
      // Backward-compat fallback for servers that don't yet expose /read-all.
      if (Number(err?.status) !== 404) throw err;
      for (const n of unread) {
        await apiJson("/api/notifications/read", {
          method: "POST",
          body: { id: Number(n.id) },
        });
      }
    }
    state.notifications = state.notifications.map((n) => ({ ...n, read: true }));
    state.notificationsUnread = 0;
    renderNotificationsMenu();
    if (ui.notificationsStatus) {
      ui.notificationsStatus.textContent = "All messages marked as read.";
      ui.notificationsStatus.style.color = "#8df4ba";
    }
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
  flushPendingPromoterWelcome();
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
  syncWalletPanelPlacement();
  setMobileBalanceOpen(false);
  refreshMobileControls();
  setDepositProcessing(false);
  if (state.pendingDeposit?.merchantReference && state.gameMode === "real" && isAuthenticated()) {
    setDepositProcessing(true);
    setDepositStatus("Checking pending deposit status...", "#9ad9ff");
    clearDepositStatusPoll();
    pollPesapalDepositStatus(String(state.pendingDeposit.merchantReference), 0).catch(() => {
      setDepositProcessing(false);
    });
  }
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
  if (isNativeAppRuntime) {
    initNativeStreakEffects().catch(() => {});
  }
  if (riskSyncTimer) clearTimeout(riskSyncTimer);
  syncMaintenanceStatusPassive().catch(() => {}).finally(() => {
    if (state.maintenanceActive) {
      setMaintenanceMode(true, state.maintenanceNotice);
      return;
    }
    startWaiting();
    scheduleRoundSync(120);
  });
  if (isAuthenticated()) {
    fetchGrowthProfile().catch(() => {});
    fetchNotifications({ silent: true }).catch(() => {});
  }
  if (isNativeAppRuntime) {
    checkForNativeAppUpdate({ silent: true }).catch(() => {});
    scheduleNativeAppUpdateChecks();
    maybeShowNativeNotificationPrompt().catch(() => {});
    maybeScheduleNativeRetentionReminders().catch(() => {});
  }
  rafId = requestAnimationFrame(tick);
}

function scheduleRoundSync(delayMs = 300) {
  if (state.maintenanceActive) return;
  const baseDelay = Math.max(150, Number(delayMs) || ROUND_SYNC_WAITING_MS);
  const delay = document.hidden ? Math.max(2200, Math.round(baseDelay * 2.8)) : baseDelay;
  if (riskSyncTimer) clearTimeout(riskSyncTimer);
  riskSyncTimer = setTimeout(async () => {
    await syncRiskPauseState();
    if (state.maintenanceActive) return;
    const nextDelayBase = state.serverRoundStatus === "running"
      ? getRunningRoundSyncBaseDelay()
      : (safeModeProfile
        ? ROUND_SYNC_WAITING_SAFE_MS
        : (lowPowerProfile ? ROUND_SYNC_WAITING_LOW_POWER_MS : ROUND_SYNC_WAITING_MS));
    const nextDelay = document.hidden
      ? Math.max(2200, Math.round(nextDelayBase * 2.8))
      : nextDelayBase;
    scheduleRoundSync(nextDelay);
  }, delay);
}

async function syncMaintenanceStatusPassive() {
  try {
    const res = await fetch("/api/game/state", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!res.ok) return;
    const data = await res.json().catch(() => null);
    if (!data || typeof data !== "object") return;
    syncMaintenanceStateFromPayload(data);
  } catch {
    // Ignore passive maintenance sync errors.
  }
}

async function enterWaitingFromServer(waitDeltaMs) {
  setStatus("waiting", "Waiting");
  state.roundReady = true;
  state.multiplier = 1;
  state.displayMultiplier = 1;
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
    bet.cashingOut = false;
    bet.manualCashoutRequestedAt = 0;
    bet.remaining = 0;
    bet.payout = 0;
    bet.serverBetId = null;
    bet.fundSource = normalizeFundSource(ui.slots[slot].sourceBonus?.checked ? "bonus" : "cash");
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
    lastRoundSyncAt = Date.now();
    if (ui.playersLiveText) {
      ui.playersLiveText.textContent = "Sync: active";
      ui.playersLiveText.style.color = "";
    }
    syncMaintenanceStateFromPayload(data);
    const paused = !!data?.risk?.bettingPaused;
    const reason = typeof data?.risk?.pauseReason === "string" ? data.risk.pauseReason : "";
    state.bettingPaused = paused;
    state.pauseReason = reason;
    if (Number.isFinite(Number(data?.betFinalizeMs)) && Number(data.betFinalizeMs) >= 0) {
      state.betFinalizeMs = Number(data.betFinalizeMs);
    }
    applyWalletSnapshotFromGameState(data);
    reconcileLocalBetsFromPlayerRows(data?.playerBets, {
      kindLabel: "Auto",
      showCashedFeedback: false,
      showLostFeedback: false,
    });

    if (state.maintenanceActive) {
      state.bettingPaused = true;
      state.pauseReason = state.maintenanceNotice || DEFAULT_MAINTENANCE_NOTICE;
      state.serverRoundStatus = "maintenance";
      state.roundReady = false;
      state.status = "waiting";
      state.multiplier = 1;
      state.displayMultiplier = 1;
      state.elapsed = 0;
      state.points = [{ x: 0, y: 1 }];
      ui.waitTimer.textContent = "Maintenance in progress";
      ui.centerWait.style.display = "block";
      ui.centerWait.textContent = "Maintenance in progress";
      ui.message.innerHTML = `<span class="bad">${state.pauseReason}</span>`;
      updateRiskPauseBanner();
      return;
    }

    const round = data?.round;
    if (round && Number.isInteger(round.id)) {
      state.round = round.id;
      lockDisplayedCapForRound(round.id, round.crashCap);
      if (typeof round.status === "string" && round.status === "waiting") {
        state.crashAt = deriveLocalCrashTarget(round.id, round.crashCap);
      } else if (!Number.isFinite(state.crashAt) || state.crashAt <= 1) {
        state.crashAt = deriveLocalCrashTarget(round.id, round.crashCap);
      }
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
        const elapsedSec = Math.max(0, (Number(data.serverTime) - Number(round.runStartsAt)) / 1000);
        state.syncedRunElapsedSec = elapsedSec;
        const serverMultiplier = Number(round.multiplier);
        if (Number.isFinite(serverMultiplier) && serverMultiplier >= 1) {
          state.multiplier = serverMultiplier;
          state.serverMultiplier = serverMultiplier;
        }
        if (state.status !== "running") {
          startRunning();
        } else if (Math.abs(state.elapsed - state.syncedRunElapsedSec) > 0.35) {
          state.elapsed = state.syncedRunElapsedSec;
          if (!Number.isFinite(serverMultiplier) || serverMultiplier < 1) {
            const capClamp = Number.isFinite(Number(state.capTarget)) && Number(state.capTarget) > 1
              ? Number(state.capTarget)
              : Number.POSITIVE_INFINITY;
            state.multiplier = Math.min(Math.exp(GROWTH_RATE * state.elapsed), capClamp);
          }
        }
      } else if (state.serverRoundStatus === "crashed") {
        const sameRoundAlreadyCrashed =
          state.status === "crashed" && Number(state.crashLockedRoundId) === Number(round.id);
        if (!sameRoundAlreadyCrashed) {
          const revealedCrash = Number(round.crashPoint);
          if (Number.isFinite(revealedCrash) && revealedCrash >= 1) {
            state.crashAt = round2(Math.max(1, revealedCrash));
            state.multiplier = state.crashAt;
          } else {
            const serverMultiplier = Number(round.multiplier);
            if (Number.isFinite(serverMultiplier) && serverMultiplier >= 1) {
              state.crashAt = round2(Math.max(1, serverMultiplier));
              state.multiplier = state.crashAt;
            }
          }
          state.displayMultiplier = state.multiplier;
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

function syncWalletPanelPlacement() {
  if (!ui.walletPanel || !ui.arenaSide) return;
  const targetParent = ui.arenaSide;
  if (ui.walletPanel.parentElement !== targetParent) {
    targetParent.prepend(ui.walletPanel);
  }
  if (ui.walletBreakdown) {
    const targetBreakdownParent = isMobileViewport() && ui.mobileWalletSummarySlot
      ? ui.mobileWalletSummarySlot
      : ui.walletPanel;
    if (ui.walletBreakdown.parentElement !== targetBreakdownParent) {
      if (targetBreakdownParent === ui.walletPanel && ui.balance) {
        ui.balance.insertAdjacentElement("afterend", ui.walletBreakdown);
      } else {
        targetBreakdownParent.appendChild(ui.walletBreakdown);
      }
    }
  }
  document.body.classList.remove("mobile-wallet-docked");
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

function seedTickerValues() {
  const history = state.history
    .filter((x) => Number.isFinite(Number(x)) && Number(x) >= 1)
    .slice(0, 26);
  if (!history.length) {
    state.tickerValues = [];
    return;
  }
  const values = [];
  for (let i = 0; i < 26; i += 1) {
    values.push(history[i % history.length]);
  }
  state.tickerValues = values;
}

function renderTicker() {
  if (!ui.ticker) return;
  seedTickerValues();
  const base = state.tickerValues.slice(0, 26);
  if (!base.length) {
    ui.ticker.innerHTML = "";
    return;
  }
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
  return Math.max(0, Math.floor(online * 0.85));
}

function minInRoundForOnline(onlinePlayers) {
  const online = Math.max(0, Math.floor(Number(onlinePlayers) || 0));
  return Math.max(0, Math.ceil(online * 0.65));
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

function targetPulseCashoutRatio(roundId, crashPoint, capReference = crashPoint) {
  const crash = Math.max(1.01, Number(crashPoint) || 1.01);
  const cap = Math.max(1.01, Number(capReference) || crash);
  let minRatio = 0.48;
  let maxRatio = 0.82;

  if (cap <= 1.2 || crash <= 1.2) {
    minRatio = 0.04;
    maxRatio = 0.16;
  } else if (cap <= 1.55 || crash <= 1.55) {
    minRatio = 0.08;
    maxRatio = 0.28;
  } else if (cap <= 2.1 || crash <= 2.1) {
    minRatio = 0.16;
    maxRatio = 0.42;
  } else if (crash < 3.5) {
    minRatio = 0.24;
    maxRatio = 0.55;
  } else if (crash < 7) {
    minRatio = 0.36;
    maxRatio = 0.7;
  }

  const u = deterministicUnit(roundId, 9, 131);
  return clamp(minRatio + (maxRatio - minRatio) * u, 0.03, 0.94);
}

function fakeInRoundCapRatioForCap(capReference) {
  const cap = Math.max(1.01, Number(capReference) || 1.01);
  if (cap <= 1.2) return 0.035;
  if (cap <= 1.55) return 0.079;
  if (cap <= 2.1) return 0.49;
  return 0.79;
}

function deterministicPulseExitTarget(roundId, idx, targetCeil) {
  const hardCeil = Math.max(1.02, Number(targetCeil) || 1.02);
  const u = deterministicUnit(roundId, idx + 1, 101);
  const band = deterministicUnit(roundId, idx + 1, 173);
  let raw = 1.02 + u * 0.35;
  if (band < 0.24) {
    raw = 1.02 + u * 0.38;
  } else if (band < 0.62) {
    raw = 1.12 + u * 1.1;
  } else if (band < 0.9) {
    raw = 1.45 + u * 2.6;
  } else {
    raw = 2.2 + u * 4.6;
  }
  return round2(clamp(raw, 1.01, hardCeil));
}

function simulateSharedPulse(round, serverTimeMs, online, fakeOnline = online) {
  const roundId = Math.max(1, Number(round?.id) || state.round || 1);
  const status = String(round?.status || "waiting");
  const serverMs = Number(serverTimeMs) || Date.now();
  const waitStartsAt = Number(round?.waitStartsAt) || serverMs + state.waitingMs;
  const runStartsAt = Number(round?.runStartsAt) || serverMs;
  const fallbackCap = Math.max(1.05, Number(round?.crashCap) || Number(state.capTarget) || 2.2);
  const estCrashDelayMs = Math.max(500, Math.log(fallbackCap) / GROWTH_RATE * 1000);
  const crashAtMs = Number(round?.crashAt) || (runStartsAt + estCrashDelayMs);
  const liveMult = Math.max(1, Number(round?.multiplier) || 1);
  const crashPoint = Math.max(1.01, Number(round?.crashPoint) || state.crashAt || 1.01);
  const capReference = Math.max(1.02, Number(round?.crashCap) || crashPoint);
  const fakeCashoutCeil = Math.max(1.01, Math.min(crashPoint - 0.01, capReference - 0.02));

  const totalOnline = Math.max(0, Math.floor(Number(online) || 0));
  const fakeOnlineCount = clamp(Math.floor(Number(fakeOnline) || 0), 0, totalOnline);
  const fakeRoundRatio = fakeInRoundCapRatioForCap(capReference);
  const fakeRoundCapByOnline = Math.max(0, Math.floor(totalOnline * fakeRoundRatio));
  const fakeRoundCap = clamp(Math.min(fakeOnlineCount, fakeRoundCapByOnline), 0, fakeOnlineCount);
  if (fakeOnlineCount <= 0 || fakeRoundCap <= 0) {
    return { entrants: 0, inRound: 0, cashed: 0, pool: 0, payout: 0, avgStake: 0 };
  }
  let fillMin = 0.68;
  let fillMax = 0.92;
  if (capReference <= 1.55) {
    fillMin = 0.42;
    fillMax = 0.76;
  }
  if (capReference <= 1.2) {
    fillMin = 0.22;
    fillMax = 0.5;
  }
  const targetFill = fillMin + deterministicUnit(roundId, 1, 11) * (fillMax - fillMin);
  const fakeEntrantsTotal = Math.max(0, Math.min(fakeRoundCap, Math.round(fakeRoundCap * targetFill)));
  const fakeAvgStake = 18 + Math.round(deterministicUnit(roundId, 2, 23) * 32);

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
    const finalCashRatio = targetPulseCashoutRatio(roundId, crashPoint, capReference);
    const ramp = Math.pow(runProgress, 1.18) * (0.46 + multPressure * 0.54);
    const jitter = 0.94 + deterministicUnit(roundId, 3, 7) * 0.08;
    const cashedTarget = clamp(finalCashRatio * ramp * jitter, 0, finalCashRatio * 0.999);
    const desiredCashed = Math.max(0, Math.min(fakeEntrantsTotal, Math.round(fakeEntrantsTotal * cashedTarget)));
    const visibleExitMax = Math.max(1.01, Math.min(liveMult, fakeCashoutCeil));
    const groups = buildExitGroups(roundId, fakeEntrantsTotal, desiredCashed, visibleExitMax, fakeCashoutCeil);
    const cashed = groups.reduce((sum, g) => sum + g.ids.length, 0);
    const inRound = Math.max(0, fakeEntrantsTotal - cashed);
    const payout = round2(groups.reduce((sum, g) => sum + g.ids.length * fakeAvgStake * g.multiplier, 0));
    const pool = round2(fakeEntrantsTotal * fakeAvgStake);
    return { entrants: fakeEntrantsTotal, inRound, cashed, pool, payout, avgStake: fakeAvgStake };
  }

  const finalCashRatio = targetPulseCashoutRatio(roundId, crashPoint, capReference);
  const desiredCashed = Math.max(0, Math.min(fakeEntrantsTotal, Math.round(fakeEntrantsTotal * finalCashRatio)));
  const groups = buildExitGroups(roundId, fakeEntrantsTotal, desiredCashed, fakeCashoutCeil, fakeCashoutCeil);
  const cashed = groups.reduce((sum, g) => sum + g.ids.length, 0);
  const inRound = 0;
  const payout = round2(groups.reduce((sum, g) => sum + g.ids.length * fakeAvgStake * g.multiplier, 0));
  const pool = round2(fakeEntrantsTotal * fakeAvgStake);
  return { entrants: fakeEntrantsTotal, inRound, cashed, pool, payout, avgStake: fakeAvgStake };
}

function buildExitGroups(roundId, entrantCount, desiredCashed, visibleMultiplier, targetCeil = visibleMultiplier) {
  const entrants = Math.max(0, Math.floor(Number(entrantCount) || 0));
  const requested = Math.max(0, Math.floor(Number(desiredCashed) || 0));
  const count = Math.min(entrants, requested);
  if (!count || !entrants) return [];
  const visibleMax = Math.max(1.01, Number(visibleMultiplier) || 1.01);
  const targetMax = Math.max(1.01, Number(targetCeil) || visibleMax);
  const groups = new Map();
  const candidates = [];

  for (let i = 0; i < entrants; i += 1) {
    const id = deterministicPulseId(roundId, i);
    const target = deterministicPulseExitTarget(roundId, i, targetMax);
    if (target <= visibleMax + 0.00001) {
      candidates.push({ id, multiplier: target, idx: i });
    }
  }

  const selected = candidates
    .sort((a, b) => (a.multiplier - b.multiplier) || (a.idx - b.idx))
    .slice(0, count);

  selected.forEach((entry) => {
    const bucket = Number(entry.multiplier).toFixed(2);
    if (!groups.has(bucket)) groups.set(bucket, []);
    groups.get(bucket).push(entry.id);
  });

  return Array.from(groups.entries())
    .map(([multiplier, ids]) => ({ multiplier: Number(multiplier), ids }))
    .sort((a, b) => a.multiplier - b.multiplier);
}

function deterministicPulseStake(roundId, id) {
  const rawId = String(id || "").replace(/\D/g, "");
  const idNum = Number(rawId) || 0;
  const r = deterministicUnit(roundId, idNum || 1, 211);
  if (r < 0.7) return 10 + Math.floor(r * 36);
  if (r < 0.95) return 20 + Math.floor((r - 0.7) * 92);
  return 42 + Math.floor((r - 0.95) * 160);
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
  const capReference = Math.max(1.02, Number(round?.crashCap) || Number(state.capTarget) || crashPoint);
  const liveMult = Math.max(1, Number(round?.multiplier) || 1);
  const totalWagered = Math.max(0, Number(round?.totalWagered) || 0);
  const settledPayout = Math.max(0, Number(round?.settledPayout) || 0);
  const realOnline = Math.max(0, Math.floor(Number(round?.realOnlineUsers) || 0));
  const baseOnline = 16 + ((roundId * 17) % 8);
  const wobble = Math.round(Math.sin(serverMs / 4500 + roundId * 0.23) * 2);
  const syntheticOnline = clamp(baseOnline + wobble, PULSE_ONLINE_MIN, PULSE_ONLINE_SOFT_MAX);
  const online = realOnline >= PULSE_ONLINE_REAL_OVERRIDE
    ? Math.max(realOnline, syntheticOnline)
    : clamp(Math.max(realOnline, syntheticOnline), PULSE_ONLINE_MIN, PULSE_ONLINE_SOFT_MAX);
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
  const cashedUnclamped = Math.max(0, sim.cashed + realCashed);
  const cashedOut = Math.max(0, Math.min(entrants, cashedUnclamped));
  const inRoundUnclamped = Math.max(0, sim.inRound + realInRound);
  const inRoundCap = Math.max(0, entrants - cashedOut);
  const inRound = clamp(inRoundUnclamped, 0, inRoundCap);
  const settledLoss = Math.max(0, entrants - cashedOut - inRound);
  const denominator = Math.max(1, cashedOut + settledLoss + inRound);
  const cashRatio = status === "waiting" || denominator <= 0 ? 0 : (cashedOut / denominator) * 100;
  const pool = round2(sim.pool + lockedRealWager);
  const payout = round2(sim.payout + settledPayout);
  const lastCrash = status === "crashed" ? crashPoint : Math.max(0, Number(state.history?.[0]) || 0);
  const exitTargetCeil = Math.max(1.01, Math.min(crashPoint - 0.01, capReference - 0.02));
  const exitVisibleMax = status === "crashed"
    ? exitTargetCeil
    : Math.max(1.01, Math.min(liveMult, exitTargetCeil));
  const exitGroups = buildExitGroups(roundId, entrants, cashedOut, exitVisibleMax, exitTargetCeil);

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
  } else if ((pulse.status === "waiting" || pulse.status === "running") && roundId > pulseFeedFrozenRoundId) {
    pulseFeedFreezeOnWaiting = false;
  }
  if (pulse.status === "waiting" && pulseFeedFreezeOnWaiting && roundId <= pulseFeedFrozenRoundId) {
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
  const normalized = normalizeExitPayouts(deduped, Number(pulse.payout) || 0);
  const maxSettledCash = Math.max(0, Math.floor(Number(pulse.cashedOut) || 0));
  const shownCapped = normalized.slice(-maxSettledCash || normalized.length);
  const shown = shownCapped;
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
  if (!ENABLE_PANEL_STARS) return;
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
    const richPromises = lowPowerProfile
      ? []
      : Array.from({ length: 8 }, (_, i) =>
          loadImage(`assets/graphics/fireframes/fire${String(i).padStart(2, "0")}.png`)
        );
    const loaded = await Promise.all(richPromises);

    gfx.stars = [];
    gfx.fireFrames = lowPowerProfile ? [] : loaded;
    gfx.loaded = true;
  } catch {
    // Keep custom vector marker and no fire sprite frames if loading fails.
    gfx.loaded = true;
    gfx.fireFrames = [];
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
    if (state.maintenanceActive) {
      ui.riskPauseBanner.hidden = false;
      ui.riskPauseBanner.textContent = state.maintenanceNotice || DEFAULT_MAINTENANCE_NOTICE;
    } else if (!state.bettingPaused) {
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

function normalizeMaintenanceNoticeText(input) {
  const text = String(input || "").replace(/\s+/g, " ").trim();
  return text || DEFAULT_MAINTENANCE_NOTICE;
}

function applyMaintenanceRuntimePause(active) {
  const shouldPause = !!active;
  if (shouldPause && !maintenanceRuntimePaused) {
    maintenanceRuntimePaused = true;
    if (riskSyncTimer) {
      clearTimeout(riskSyncTimer);
      riskSyncTimer = null;
    }
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    clearDepositStatusPoll();
    if (appUpdateCheckTimer) {
      clearInterval(appUpdateCheckTimer);
      appUpdateCheckTimer = null;
    }
    handleAudioAppVisibility(false);
    return;
  }
  if (!shouldPause && maintenanceRuntimePaused) {
    maintenanceRuntimePaused = false;
    if (gameStarted) {
      state.lastTs = 0;
      if (!rafId) rafId = requestAnimationFrame(tick);
      scheduleRoundSync(120);
      if (isNativeAppRuntime) scheduleNativeAppUpdateChecks();
      if (!state.musicMuted) handleAudioAppVisibility(true);
    }
  }
}

function setMaintenanceMode(active, notice) {
  const enabled = !!active;
  const normalizedNotice = normalizeMaintenanceNoticeText(notice);
  state.maintenanceActive = enabled;
  state.maintenanceNotice = normalizedNotice;
  document.body.classList.toggle("maintenance-active", enabled);
  if (ui.maintenanceOverlay) {
    ui.maintenanceOverlay.setAttribute("aria-hidden", enabled ? "false" : "true");
  }
  if (ui.maintenanceNoticeText) {
    ui.maintenanceNoticeText.textContent = normalizedNotice;
  }
  if (ui.maintenanceStatus) {
    ui.maintenanceStatus.textContent = enabled
      ? "You can send a message while maintenance is in progress."
      : "Maintenance mode is not active.";
  }
  if (enabled) {
    closeOpenPanels();
    setMobileBalanceOpen(false);
    setLoginStatus(normalizedNotice, "#ffd38f");
    showGlobalUiError(normalizedNotice);
  }
  applyMaintenanceRuntimePause(enabled);
  updateRiskPauseBanner();
  updateUi();
}

function syncMaintenanceStateFromPayload(data) {
  const payload = data && typeof data === "object" ? data.maintenance : null;
  if (!payload || typeof payload !== "object") {
    setMaintenanceMode(false, DEFAULT_MAINTENANCE_NOTICE);
    return;
  }
  const enabled = !!payload.enabled;
  const notice = normalizeMaintenanceNoticeText(payload.notice);
  setMaintenanceMode(enabled, notice);
}

function isMaintenanceBlockedAction() {
  if (!state.maintenanceActive) return false;
  const notice = state.maintenanceNotice || DEFAULT_MAINTENANCE_NOTICE;
  ui.message.innerHTML = `<span class="bad">${notice}</span>`;
  return true;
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
  }, 2200);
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
  if (ui.depositStatus) {
    ui.depositStatus.textContent = text;
    ui.depositStatus.style.color = color;
  }
  if (ui.accountDepositStatus) {
    ui.accountDepositStatus.textContent = text;
    ui.accountDepositStatus.style.color = color;
  }
}

function setDepositProcessing(active) {
  state.depositProcessing = active;
  if (ui.depositBtn) {
    ui.depositBtn.disabled = active;
    ui.depositBtn.textContent = active ? "Processing..." : "Deposit";
  }
  if (ui.depositAmount) ui.depositAmount.disabled = active;
  if (ui.accountDepositBtn) {
    ui.accountDepositBtn.disabled = active;
    ui.accountDepositBtn.textContent = active ? "Processing..." : "Deposit";
  }
  if (ui.accountDepositAmount) ui.accountDepositAmount.disabled = active;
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

function withdrawalStatusTone(status) {
  const s = String(status || "").toLowerCase();
  if (s === "sent") return "good";
  if (s === "failed") return "bad";
  return "warn";
}

function renderWithdrawalsHistory() {
  if (!ui.accountWithdrawalsList) return;
  ui.accountWithdrawalsList.innerHTML = "";
  const rows = Array.isArray(state.withdrawalsHistory) ? state.withdrawalsHistory : [];
  if (!isAuthenticated()) {
    document.body.classList.remove("promoter-mode");
    const empty = document.createElement("p");
    empty.className = "activity-item";
    empty.textContent = "Login to view withdrawal timeline.";
    ui.accountWithdrawalsList.appendChild(empty);
    return;
  }
  if (!rows.length) {
    const empty = document.createElement("p");
    empty.className = "activity-item";
    empty.textContent = "No withdrawals yet.";
    ui.accountWithdrawalsList.appendChild(empty);
    return;
  }

  rows.slice(0, 40).forEach((row) => {
    const p = document.createElement("p");
    p.className = "activity-item";
    const status = String(row?.status || "queued").toUpperCase();
    const tone = withdrawalStatusTone(status);
    const reason = row?.failureReason ? ` | ${String(row.failureReason)}` : "";
    const ref = row?.providerReference ? ` | Ref ${String(row.providerReference)}` : "";
    p.innerHTML = `<span class="${tone}">#${fmtWhole(row.id)} ${status}</span> · ${fmtMoney(Number(row.amount || 0))} -> ${fmtMoney(Number(row.netAmount || 0))}${ref}${reason}`;
    ui.accountWithdrawalsList.appendChild(p);
  });
}

function refreshLockedBalanceFromCurrentSources() {
  const withdrawalLockedBalance = round2(
    (Array.isArray(state.withdrawalsHistory) ? state.withdrawalsHistory : [])
      .filter((row) => {
        const status = String(row?.status || "").toLowerCase();
        return status === "queued" || status === "processing";
      })
      .reduce((sum, row) => sum + Number(row?.amount || 0), 0)
  );
  state.lockedBalance = round2(withdrawalLockedBalance + Math.max(0, Number(state.bonusLockedBalance || 0)));
  return state.lockedBalance;
}

async function loadWithdrawalsHistory() {
  if (!isAuthenticated()) {
    state.withdrawalsHistory = [];
    state.lockedBalance = 0;
    renderWithdrawalsHistory();
    return;
  }
  try {
    const data = await apiJson("/api/wallet/withdrawals?limit=40");
    state.withdrawalsHistory = Array.isArray(data?.withdrawals) ? data.withdrawals : [];
  } catch {
    // Keep last known history on transient failures.
  }
  refreshLockedBalanceFromCurrentSources();
  renderWithdrawalsHistory();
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
    await loadWithdrawalsHistory();
    saveState();
  } catch {
    // Keep local cache if activity fetch fails.
    renderWithdrawalsHistory();
  }
}

function setGrowthStatus(text, color = "#93a7c5") {
  if (ui.growthStatus) {
    ui.growthStatus.textContent = text;
    ui.growthStatus.style.color = color;
  }
  if (ui.walletReferralStatus) {
    ui.walletReferralStatus.textContent = text;
    ui.walletReferralStatus.style.color = color;
  }
}

function setGrowthBonusStatus(text, color = "#93a7c5") {
  if (!ui.growthBonusStatus) return;
  ui.growthBonusStatus.textContent = text;
  ui.growthBonusStatus.style.color = color;
}

function setPromoterClaimStatus(text, color = "#93a7c5") {
  if (!ui.growthPromoterClaimStatus) return;
  ui.growthPromoterClaimStatus.textContent = text;
  ui.growthPromoterClaimStatus.style.color = color;
}

function setChangePasswordStatus(text, color = "#93a7c5") {
  if (!ui.changePasswordStatus) return;
  ui.changePasswordStatus.textContent = text;
  ui.changePasswordStatus.style.color = color;
}

async function handleChangePassword() {
  if (isAccountRestricted()) {
    setChangePasswordStatus("Account restricted. Password updates are temporarily disabled.", "#ffd38f");
    return;
  }
  if (!isAuthenticated()) {
    setChangePasswordStatus("Login required to change password.", "#ffb3b3");
    document.body.classList.add("login-open");
    return;
  }
  const currentPassword = String(ui.changePasswordCurrent?.value || "").trim();
  const newPassword = String(ui.changePasswordNext?.value || "").trim();
  const confirmPassword = String(ui.changePasswordConfirm?.value || "").trim();
  if (!currentPassword) {
    setChangePasswordStatus("Enter your current password.", "#ffb3b3");
    ui.changePasswordCurrent?.focus();
    return;
  }
  if (newPassword.length < USER_PASSWORD_MIN_LEN) {
    setChangePasswordStatus(`New password must be at least ${USER_PASSWORD_MIN_LEN} characters.`, "#ffb3b3");
    ui.changePasswordNext?.focus();
    return;
  }
  if (newPassword !== confirmPassword) {
    setChangePasswordStatus("New password and confirmation do not match.", "#ffb3b3");
    ui.changePasswordConfirm?.focus();
    return;
  }
  if (currentPassword === newPassword) {
    setChangePasswordStatus("New password must be different from current password.", "#ffb3b3");
    ui.changePasswordNext?.focus();
    return;
  }

  if (ui.changePasswordBtn) ui.changePasswordBtn.disabled = true;
  setChangePasswordStatus("Updating password...", "#9ad9ff");
  try {
    await apiJson("/api/auth/change-password", {
      method: "POST",
      body: {
        currentPassword,
        newPassword,
      },
    });
    if (ui.changePasswordCurrent) ui.changePasswordCurrent.value = "";
    if (ui.changePasswordNext) ui.changePasswordNext.value = "";
    if (ui.changePasswordConfirm) ui.changePasswordConfirm.value = "";
    setChangePasswordStatus("Password changed successfully.", "#8df4ba");
    setLoginStatus("Password updated successfully.", "#8df4ba");
  } catch (err) {
    setChangePasswordStatus(err.message || "Could not change password.", "#ffb3b3");
  } finally {
    if (ui.changePasswordBtn) ui.changePasswordBtn.disabled = false;
  }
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

function renderPromoterRewardHistory(history, rewardLimit = 250) {
  if (!ui.growthPromoterHistory) return;
  ui.growthPromoterHistory.innerHTML = "";
  if (!Array.isArray(history) || !history.length) {
    const empty = document.createElement("p");
    empty.className = "activity-item";
    empty.textContent = "No promoter reward activity yet. Share your promo code to start earning direct, second-level, and ladder rewards.";
    ui.growthPromoterHistory.appendChild(empty);
    return;
  }
  history.slice(0, 30).forEach((row) => {
    const p = document.createElement("p");
    const status = String(row?.status || "paid");
    const statusClass = status === "pending"
      ? "activity-withdraw"
      : status === "claimable"
        ? "activity-win"
        : "activity-deposit";
    p.className = `activity-item ${statusClass}`;
    const deposit = fmtMoney(Number(row?.depositAmount || 0));
    const reward = fmtMoney(Number(row?.rewardAmount || 0));
    const seq = Math.max(1, Number(row?.sequenceNo || 1));
    const rewardKind = String(row?.rewardKind || "qualified");
    const created = row?.createdAt ? formatActivityTime(row.createdAt) : "-";
    const holdUntil = row?.holdUntil ? formatActivityTime(row.holdUntil) : "";
    const claimableAt = row?.claimableAt ? formatActivityTime(row.claimableAt) : "";
    const paidAt = row?.paidAt ? formatActivityTime(row.paidAt) : "";
    const rewardText = rewardKind === "direct"
      ? `direct 2% reward on deposit ${deposit}`
      : rewardKind === "indirect"
        ? `second-level 1% reward on deposit ${deposit}`
        : rewardLimit > 0
          ? `qualified ladder reward ${fmtWhole(seq)} of ${fmtWhole(rewardLimit)} from first deposit ${deposit}`
          : `qualified ladder reward ${fmtWhole(seq)} from first deposit ${deposit}`;
    const statusText = status === "pending"
      ? `pending review${holdUntil ? ` until ${holdUntil}` : ""}`
      : status === "claimable"
        ? `ready to claim${claimableAt ? ` from ${claimableAt}` : ""}`
        : status === "paid"
          ? `paid${paidAt ? ` ${paidAt}` : ""}`
          : status;
    p.textContent = `${created} · ${rewardText} -> reward ${reward} (${statusText})`;
    ui.growthPromoterHistory.appendChild(p);
  });
}

function renderGrowthReferralsDetails(details) {
  if (!ui.growthReferralsList) return;
  ui.growthReferralsList.innerHTML = "";
  if (!Array.isArray(details) || !details.length) {
    const empty = document.createElement("p");
    empty.className = "activity-item";
    empty.textContent = "No referral details yet. Invite users to start tracking deposits and earnings.";
    ui.growthReferralsList.appendChild(empty);
    return;
  }

  details.slice(0, 120).forEach((row) => {
    const p = document.createElement("p");
    p.className = "activity-item";
    const code = String(row?.playerCode || row?.playerId || "Player");
    const phone = String(row?.phoneMasked || row?.phone || "");
    const depositsCount = Math.max(0, Number(row?.depositsCount || 0));
    const depositsTotal = fmtMoney(Number(row?.depositsTotal || 0));
    const referralEarned = fmtMoney(Number(row?.referralBonusEarned || 0));
    const referralClaimed = fmtMoney(Number(row?.referralBonusClaimed || 0));
    const referralActive = fmtMoney(Number(row?.referralBonusActive || 0));
    const promoterEarned = fmtMoney(Number(row?.promoterRewardsEarned || 0));
    const betsCount = Math.max(0, Number(row?.betsCount || 0));
    const betAmount = fmtMoney(Number(row?.betAmountTotal || 0));
    const joinedAt = row?.referredAt ? formatActivityTime(row.referredAt) : "-";
    const qualified = row?.firstQualifiedDepositAt ? "qualified" : "pending qualification";
    p.textContent =
      `${joinedAt} · ${code}${phone ? ` (${phone})` : ""} · deposits ${fmtWhole(depositsCount)} (${depositsTotal}) · ` +
      `your referral bonus ${referralEarned} (claimed ${referralClaimed}, active ${referralActive}) · ` +
      `promoter rewards ${promoterEarned} · bets ${fmtWhole(betsCount)} (${betAmount}) · ${qualified}`;
    ui.growthReferralsList.appendChild(p);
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
    if (ui.walletReferralCode) ui.walletReferralCode.textContent = "-";
    if (ui.walletReferralLink) ui.walletReferralLink.textContent = "-";
    if (ui.walletReferralCount) ui.walletReferralCount.textContent = "0";
    if (ui.growthPromoterCard) ui.growthPromoterCard.hidden = true;
    if (ui.growthPromoterStatus) ui.growthPromoterStatus.textContent = "Inactive";
    if (ui.growthPromoterCode) ui.growthPromoterCode.textContent = "-";
    if (ui.growthPromoterReferrals) ui.growthPromoterReferrals.textContent = "0";
    if (ui.growthPromoterQualified) ui.growthPromoterQualified.textContent = "0";
    if (ui.growthPromoterRewarded) ui.growthPromoterRewarded.textContent = "0";
    if (ui.growthPromoterEarned) ui.growthPromoterEarned.textContent = fmtMoney(0);
    if (ui.growthPromoterCount) ui.growthPromoterCount.textContent = "0 / 250";
    if (ui.growthPromoterTier) ui.growthPromoterTier.textContent = "-";
    if (ui.growthPromoterProgram) ui.growthPromoterProgram.textContent = "--";
    if (ui.growthPromoterClaimable) ui.growthPromoterClaimable.textContent = fmtMoney(0);
    if (ui.growthPromoterPending) ui.growthPromoterPending.textContent = fmtMoney(0);
    if (ui.growthPromoterClaimBtn) {
      ui.growthPromoterClaimBtn.disabled = true;
      ui.growthPromoterClaimBtn.textContent = "Claim Promoter Rewards";
    }
    setPromoterClaimStatus("Promoter rewards are paid to your balance once eligible.");
    if (ui.growthPromoterHint) ui.growthPromoterHint.textContent = "Promoter tools sync automatically.";
    renderPromoterRewardHistory([]);
    if (ui.growthCopyCodeBtn) ui.growthCopyCodeBtn.disabled = true;
    if (ui.growthCopyLinkBtn) ui.growthCopyLinkBtn.disabled = true;
    if (ui.growthShareBtn) ui.growthShareBtn.disabled = true;
    if (ui.growthShareWhatsappBtn) ui.growthShareWhatsappBtn.disabled = true;
    if (ui.growthShareTelegramBtn) ui.growthShareTelegramBtn.disabled = true;
    if (ui.growthShareXBtn) ui.growthShareXBtn.disabled = true;
    if (ui.walletReferralCopyCodeBtn) ui.walletReferralCopyCodeBtn.disabled = true;
    if (ui.walletReferralCopyLinkBtn) ui.walletReferralCopyLinkBtn.disabled = true;
    if (ui.walletReferralShareBtn) ui.walletReferralShareBtn.disabled = true;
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
      ui.growthRedeemHint.textContent = "Redeem 5 points = KES 1 to Bonus Wallet (bet-only). Invite a friend: when they make their first valid deposit, you get 12 points and they get 8 points.";
    }
    if (ui.growthBonusPending) ui.growthBonusPending.textContent = fmtMoney(0);
    if (ui.growthBonusLocked) ui.growthBonusLocked.textContent = fmtMoney(0);
    if (ui.growthBonusRollover) ui.growthBonusRollover.textContent = fmtMoney(0);
    if (ui.growthBonusClaimBtn) {
      ui.growthBonusClaimBtn.disabled = true;
      ui.growthBonusClaimBtn.textContent = "Claim Referral Bonus";
    }
    renderGrowthBonusHistory([]);
    renderGrowthReferralsDetails([]);
    setGrowthBonusStatus("Referral bonus entries are claimable and stay locked until the referred deposit is wagered.");
    if (ui.accountsBonusDot) ui.accountsBonusDot.hidden = true;
    if (ui.growthMissionClaim) ui.growthMissionClaim.textContent = "Daily claim: pending";
    if (ui.growthMissionBet) ui.growthMissionBet.textContent = "First bet today: pending";
    if (ui.growthMissionDeposit) ui.growthMissionDeposit.textContent = "First deposit today: pending";
    renderGrowthBoard([]);
    setGrowthStatus("Login to activate growth rewards.");
    renderStreakHub();
    return;
  }

  const growth = state.growth;
  if (!growth || typeof growth !== "object") {
    document.body.classList.remove("promoter-mode");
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
    if (ui.growthBonusLocked) ui.growthBonusLocked.textContent = fmtMoney(0);
    if (ui.growthBonusRollover) ui.growthBonusRollover.textContent = fmtMoney(0);
    if (ui.growthBonusClaimBtn) {
      ui.growthBonusClaimBtn.disabled = true;
      ui.growthBonusClaimBtn.textContent = "Claim Referral Bonus";
    }
    renderGrowthBonusHistory([]);
    renderGrowthReferralsDetails([]);
    setGrowthBonusStatus("Syncing bonus wallet...", "#9ad9ff");
    if (ui.accountsBonusDot) ui.accountsBonusDot.hidden = true;
    if (ui.growthMissionClaim) ui.growthMissionClaim.textContent = "Daily claim: pending";
    if (ui.growthMissionBet) ui.growthMissionBet.textContent = "First bet today: pending";
    if (ui.growthMissionDeposit) ui.growthMissionDeposit.textContent = "First deposit today: pending";
    if (ui.growthPromoterCard) ui.growthPromoterCard.hidden = true;
    if (ui.growthPromoterReferrals) ui.growthPromoterReferrals.textContent = "0";
    if (ui.growthPromoterQualified) ui.growthPromoterQualified.textContent = "0";
    if (ui.growthPromoterRewarded) ui.growthPromoterRewarded.textContent = "0";
    if (ui.growthPromoterTier) ui.growthPromoterTier.textContent = "-";
    if (ui.growthPromoterProgram) ui.growthPromoterProgram.textContent = "--";
    if (ui.growthPromoterCount) ui.growthPromoterCount.textContent = "0 / 250";
    if (ui.growthPromoterClaimable) ui.growthPromoterClaimable.textContent = fmtMoney(0);
    if (ui.growthPromoterPending) ui.growthPromoterPending.textContent = fmtMoney(0);
    if (ui.growthPromoterClaimBtn) {
      ui.growthPromoterClaimBtn.disabled = true;
      ui.growthPromoterClaimBtn.textContent = "Claim Promoter Rewards";
    }
    setPromoterClaimStatus("Promoter rewards are paid to your balance once eligible.");
    if (ui.growthPromoterHint) ui.growthPromoterHint.textContent = "Promoter tools sync automatically.";
    renderPromoterRewardHistory([]);
    if (ui.walletReferralCode) ui.walletReferralCode.textContent = "-";
    if (ui.walletReferralLink) ui.walletReferralLink.textContent = "-";
    if (ui.walletReferralCount) ui.walletReferralCount.textContent = "0";
    if (ui.walletReferralCopyCodeBtn) ui.walletReferralCopyCodeBtn.disabled = true;
    if (ui.walletReferralCopyLinkBtn) ui.walletReferralCopyLinkBtn.disabled = true;
    if (ui.walletReferralShareBtn) ui.walletReferralShareBtn.disabled = true;
    renderGrowthBoard([]);
    setGrowthStatus("Syncing growth profile...", "#9ad9ff");
    renderStreakHub();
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
  const bonusLockedBalance = Math.max(0, Number(growth?.bonusWallet?.lockedBalance) || state.bonusLockedBalance || 0);
  const bonusRolloverRemaining = Math.max(0, Number(growth?.bonusWallet?.rolloverRemaining) || state.bonusRolloverRemaining || 0);
  const bonusHistoryCount = Math.max(0, Number(growth?.referralDepositBonus?.activeCount) || 0);
  const promoterEnabled = !!growth?.promoter?.enabled;
  const promoterCode = String(growth?.promoter?.code || "").trim();
  const promoterRewards = Number(growth?.promoter?.rewards?.totalRewards || 0);
  const promoterRewardCount = Number(
    growth?.promoter?.rewardedDepositsCount
    ?? growth?.promo?.rewardedDepositsCount
    ?? growth?.promoter?.rewardedDeposits
    ?? growth?.promoter?.rewards?.rewardsCount
    ?? 0
  );
  const promoterQualifiedRewardCount = Number(
    growth?.promoter?.qualifiedRewardProgress
    ?? growth?.promoter?.qualifiedReferrals
    ?? growth?.totalReferredQualified
    ?? growth?.promoter?.rewards?.qualifiedRewardCount
    ?? 0
  );
  const promoterReferrals = Math.max(
    0,
    Number(growth?.promoter?.referralsCount ?? 0),
    Number(growth?.totalReferrals ?? 0),
    Number(growth?.totalReferredUsers ?? 0)
  );
  const promoterQualified = Math.max(
    0,
    Number(growth?.promoter?.qualifiedReferrals ?? 0),
    Number(growth?.totalQualifiedReferrals ?? 0),
    Number(growth?.totalReferredQualified ?? 0)
  );
  const promoterQualifiedLadder = Math.max(
    0,
    Number(promoterQualifiedRewardCount || 0),
    promoterQualified
  );
  const promoterQualifiedRewardMaxReferrals = Math.max(1, Number(growth?.policy?.promoter?.qualifiedRewardMaxReferrals) || 250);
  const promoterClaimMinAmount = Math.max(0, Number(growth?.policy?.promoter?.claimMinAmount) || 0);
  const promoterClaimableAmount = Math.max(0, Number(growth?.promoter?.rewards?.claimableAmount || 0));
  const promoterClaimableCount = Math.max(0, Number(growth?.promoter?.rewards?.claimableCount || 0));
  const promoterPendingAmount = Math.max(0, Number(growth?.promoter?.rewards?.pendingAmount || 0));
  const promoterSecondLevelRewardRate = Math.max(0, Number(growth?.policy?.promoter?.secondLevelRewardRatePercent) || 1);
  const promoterLadderRewardPerStepKes = Math.max(0, Number(growth?.policy?.promoter?.qualifiedLadderRewardPerStepKes) || 10);
  const promoterLadderStepDepositKes = Math.max(1, Number(growth?.policy?.promoter?.qualifiedLadderStepDepositKes) || 100);
  const promoterHistory = Array.isArray(growth?.promoter?.rewards?.history) ? growth.promoter.rewards.history : [];

  if (ui.growthPoints) ui.growthPoints.textContent = fmtWhole(points);
  if (ui.growthStreak) ui.growthStreak.textContent = fmtWhole(streak);
  if (ui.growthReferralCode) ui.growthReferralCode.textContent = myCode || "-";
  if (ui.growthReferralLink) ui.growthReferralLink.textContent = myLink || "-";
  if (ui.growthReferrals) ui.growthReferrals.textContent = fmtWhole(referrals);
  if (ui.walletReferralCode) ui.walletReferralCode.textContent = myCode || "-";
  if (ui.walletReferralLink) ui.walletReferralLink.textContent = myLink || "-";
  if (ui.walletReferralCount) ui.walletReferralCount.textContent = fmtWhole(referrals);
  if (ui.growthPromoterCard) ui.growthPromoterCard.hidden = !promoterEnabled;
  document.body.classList.toggle("promoter-mode", !!promoterEnabled);
  if (ui.growthPromoterStatus) ui.growthPromoterStatus.textContent = promoterEnabled ? "Promoter system active" : "Inactive";
  if (ui.growthPromoterTier) ui.growthPromoterTier.textContent = promoterEnabled ? "Direct 2% / second-level +1%" : "-";
  if (ui.growthPromoterCode) ui.growthPromoterCode.textContent = promoterEnabled ? (promoterCode || "-") : "-";
  if (ui.growthPromoterReferrals) ui.growthPromoterReferrals.textContent = fmtWhole(promoterReferrals);
  if (ui.growthPromoterQualified) ui.growthPromoterQualified.textContent = fmtWhole(promoterQualified);
  if (ui.growthPromoterRewarded) ui.growthPromoterRewarded.textContent = fmtWhole(promoterRewardCount);
  if (ui.growthPromoterEarned) ui.growthPromoterEarned.textContent = fmtMoney(promoterRewards);
  if (ui.growthPromoterCount) {
    ui.growthPromoterCount.textContent = `${fmtWhole(promoterQualifiedLadder)} / ${fmtWhole(promoterQualifiedRewardMaxReferrals)}`;
  }
  if (ui.growthPromoterClaimable) ui.growthPromoterClaimable.textContent = fmtMoney(promoterClaimableAmount);
  if (ui.growthPromoterPending) ui.growthPromoterPending.textContent = fmtMoney(promoterPendingAmount);
  if (ui.growthPromoterProgram) {
    ui.growthPromoterProgram.textContent = promoterEnabled
      ? `Direct referrals earn 2% on every completed deposit. Second-level referrals add ${promoterSecondLevelRewardRate.toFixed(0)}% when the middle user is not a promoter. Qualified ladder rewards pay KES ${fmtWhole(promoterLadderRewardPerStepKes)} per started KES ${fmtWhole(promoterLadderStepDepositKes)} on a referral's first completed deposit and stop at the first ${fmtWhole(promoterQualifiedRewardMaxReferrals)} qualified referrals.`
      : "--";
  }
  if (ui.growthPromoterHint) {
    ui.growthPromoterHint.textContent = promoterEnabled
      ? `Completed deposits from direct referrals pay 2% automatically. Second-level referrals pay an extra ${promoterSecondLevelRewardRate.toFixed(0)}% when the middle user is not a promoter. Ladder rewards pay KES ${fmtWhole(promoterLadderRewardPerStepKes)} per started KES ${fmtWhole(promoterLadderStepDepositKes)} on first completed deposits and stop after the first ${fmtWhole(promoterQualifiedRewardMaxReferrals)} qualified referrals.`
      : "Promoter tools sync automatically.";
  }
  if (ui.growthPromoterClaimBtn) {
    const canClaimPromoter = promoterEnabled
      && promoterClaimableCount > 0
      && promoterClaimableAmount >= promoterClaimMinAmount
      && !isAccountRestricted();
    ui.growthPromoterClaimBtn.disabled = !canClaimPromoter;
    ui.growthPromoterClaimBtn.textContent = promoterClaimableCount > 0
      ? `Claim Promoter Rewards (${fmtWhole(promoterClaimableCount)})`
      : "Claim Promoter Rewards";
  }
  if (!promoterEnabled) {
    setPromoterClaimStatus("Promoter rewards are paid to your balance once eligible.");
  } else if (promoterClaimableCount > 0 && promoterClaimableAmount >= promoterClaimMinAmount) {
    setPromoterClaimStatus(`Claim ${fmtMoney(promoterClaimableAmount)} from ${fmtWhole(promoterClaimableCount)} ready reward entr${promoterClaimableCount === 1 ? "y" : "ies"}.`, "#8df4ba");
  } else if (promoterClaimableCount > 0 && promoterClaimMinAmount > promoterClaimableAmount) {
    setPromoterClaimStatus(`Ready amount ${fmtMoney(promoterClaimableAmount)} is below minimum claim ${fmtMoney(promoterClaimMinAmount)}.`, "#ffd38f");
  } else if (promoterPendingAmount > 0) {
    setPromoterClaimStatus(`Pending review amount: ${fmtMoney(promoterPendingAmount)}. It will auto-unlock after hold.`, "#9ad9ff");
  } else {
    setPromoterClaimStatus("No promoter reward is ready yet. Direct referrals earn 2% on completed deposits, second-level referrals earn 1% when the middle user is not a promoter, and ladder rewards unlock on first completed deposits.", "#93a7c5");
  }
  renderPromoterRewardHistory(promoterEnabled ? promoterHistory : [], promoterQualifiedRewardMaxReferrals);
  if (ui.growthCopyCodeBtn) ui.growthCopyCodeBtn.disabled = !myCode;
  if (ui.growthCopyLinkBtn) ui.growthCopyLinkBtn.disabled = !myLink;
  if (ui.growthShareBtn) ui.growthShareBtn.disabled = !myLink;
  if (ui.growthShareWhatsappBtn) ui.growthShareWhatsappBtn.disabled = !myLink;
  if (ui.growthShareTelegramBtn) ui.growthShareTelegramBtn.disabled = !myLink;
  if (ui.growthShareXBtn) ui.growthShareXBtn.disabled = !myLink;
  if (ui.walletReferralCopyCodeBtn) ui.walletReferralCopyCodeBtn.disabled = !myCode;
  if (ui.walletReferralCopyLinkBtn) ui.walletReferralCopyLinkBtn.disabled = !myLink;
  if (ui.walletReferralShareBtn) ui.walletReferralShareBtn.disabled = !myLink;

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
      `Redeem ${fmtWhole(pointsPerKes)} points = KES 1 to Bonus Wallet (bet-only). Invite a friend: when they make their first valid deposit, you get ${fmtWhole(referrerQualifiedPts)} points and they get ${fmtWhole(refereeQualifiedPts)} points.`;
  }
  if (ui.growthBonusPending) ui.growthBonusPending.textContent = fmtMoney(bonusBalance);
  if (ui.growthBonusLocked) ui.growthBonusLocked.textContent = fmtMoney(bonusLockedBalance);
  if (ui.growthBonusRollover) ui.growthBonusRollover.textContent = fmtMoney(bonusRolloverRemaining);
  if (ui.growthBonusClaimBtn) {
    ui.growthBonusClaimBtn.disabled = bonusHistoryCount <= 0;
    ui.growthBonusClaimBtn.textContent = bonusHistoryCount > 0
      ? `Claim Referral Bonus (${fmtWhole(bonusHistoryCount)})`
      : "Claim Referral Bonus";
  }
  renderGrowthBonusHistory(growth?.referralDepositBonus?.history);
  renderGrowthReferralsDetails(growth?.referralsDetail);
  if (bonusBalance > 0 || bonusLockedBalance > 0) {
    setGrowthBonusStatus(
      `Bonus wallet active: ${fmtMoney(bonusBalance)} spendable, ${fmtMoney(bonusLockedBalance)} locked. Rollover left ${fmtMoney(bonusRolloverRemaining)} before profit unlock.`,
      "#8df4ba"
    );
  } else {
    setGrowthBonusStatus(
      `Claimable bonus rule: earn ${referralDepositRate.toFixed(2)}% of first ${fmtWhole(referralDepositMax)} deposits per referral (+${fmtWhole(referralDepositStreakPts)} points each). Bonus expires in ${fmtWhole(bonusExpiryDays)} days.`,
      "#93a7c5"
    );
  }
  if (ui.accountsBonusDot) ui.accountsBonusDot.hidden = bonusBalance <= 0 && bonusLockedBalance <= 0 && bonusHistoryCount <= 0;

  if (ui.growthMissionClaim) ui.growthMissionClaim.textContent = `Daily claim: ${claimAvailable ? "pending" : "done"}`;
  if (ui.growthMissionBet) ui.growthMissionBet.textContent = `First bet today: ${firstBetDone ? "done" : "pending"}`;
  if (ui.growthMissionDeposit) ui.growthMissionDeposit.textContent = `First deposit today: ${firstDepositDone ? "done" : "pending"}`;
  renderGrowthBoard(growth.leaderboard);

  if (claimAvailable) {
    setGrowthStatus("Daily reward available. Claim now.", "#9ad9ff");
  } else if (promoterEnabled) {
    setGrowthStatus(
      `Promoter system active (${promoterCode || "code ready"}). Track direct 2%, second-level +1%, and ladder rewards in real time.`,
      "#8df4ba"
    );
  } else if (referredByCode) {
    setGrowthStatus(`Referral linked with ${referredByCode}. Claimable bonus entries: ${fmtWhole(bonusHistoryCount)}.`, "#8df4ba");
  } else {
    setGrowthStatus("Referral code can only be applied once.");
  }
  renderStreakHub();
}

function applyGrowthProfile(profile, statusText = "", statusColor = "#8df4ba") {
  if (profile && typeof profile === "object") {
    state.growth = profile;
    if (Number.isFinite(Number(profile?.bonusWallet?.balance))) {
      state.bonusBalance = Number(profile.bonusWallet.balance);
    }
    if (Number.isFinite(Number(profile?.bonusWallet?.lockedBalance))) {
      state.bonusLockedBalance = Number(profile.bonusWallet.lockedBalance);
    }
    if (Number.isFinite(Number(profile?.bonusWallet?.rolloverRemaining))) {
      state.bonusRolloverRemaining = Number(profile.bonusWallet.rolloverRemaining);
    }
  }
  refreshLockedBalanceFromCurrentSources();
  renderGrowthProfile();
  maybeShowPromoterWelcome(state.growth);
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
      if (Number.isFinite(Number(data.growth?.bonusWallet?.lockedBalance))) {
        state.bonusLockedBalance = Number(data.growth.bonusWallet.lockedBalance);
      }
      if (Number.isFinite(Number(data.growth?.bonusWallet?.rolloverRemaining))) {
        state.bonusRolloverRemaining = Number(data.growth.bonusWallet.rolloverRemaining);
      }
      refreshLockedBalanceFromCurrentSources();
      renderGrowthProfile();
      maybeScheduleNativeRetentionReminders().catch(() => {});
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
  setStreakStatus("Claiming daily streak...", "#9ad9ff");
  try {
    const data = await apiJson("/api/growth/claim-daily", {
      method: "POST",
      body: {},
    });
    const growth = data?.claim?.growth || data?.growth || null;
    const pointsAwarded = Number(data?.claim?.pointsAwarded || 0);
    if (growth && typeof growth === "object") {
      applyGrowthProfile(growth, `Daily reward claimed: +${fmtWhole(pointsAwarded)} points.`, "#8df4ba");
      setStreakStatus(`Daily streak claimed: +${fmtWhole(pointsAwarded)} points.`, "#8df4ba");
      triggerStreakBurst();
    } else {
      setGrowthStatus("Daily reward claimed.", "#8df4ba");
      setStreakStatus("Daily streak claimed.", "#8df4ba");
      triggerStreakBurst();
      await fetchGrowthProfile();
    }
  } catch (err) {
    renderGrowthProfile();
    setGrowthStatus(err.message || "Daily claim failed.", "#ffb3b3");
    setStreakStatus(err.message || "Daily streak claim failed.", "#ffb3b3");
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
  setStreakStatus("Withdrawing streak points to Bonus Wallet...", "#9ad9ff");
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
    const newBonusLockedBalance = Number(data?.wallet?.bonusLockedBalance);
    if (Number.isFinite(newBonusLockedBalance)) state.bonusLockedBalance = newBonusLockedBalance;
    const newBonusRollover = Number(data?.wallet?.bonusRolloverRemaining);
    if (Number.isFinite(newBonusRollover)) state.bonusRolloverRemaining = newBonusRollover;
    refreshLockedBalanceFromCurrentSources();
    const growth = data?.redeem?.growth || data?.growth || null;
    if (growth && typeof growth === "object") {
      state.growth = growth;
    } else {
      await fetchGrowthProfile({ silent: true });
    }
    renderGrowthProfile();
    updateUi();
    saveState();
    setGrowthStatus(`Moved ${fmtWhole(pointsUsed)} points as ${fmtMoney(credited)} to Bonus Wallet.`, "#8df4ba");
    setStreakStatus(`Moved ${fmtWhole(pointsUsed)} points to Bonus Wallet (${fmtMoney(credited)}).`, "#8df4ba");
  } catch (err) {
    renderGrowthProfile();
    setGrowthStatus(err.message || "Redeem failed.", "#ffb3b3");
    setStreakStatus(err.message || "Withdraw to Bonus Wallet failed.", "#ffb3b3");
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
    const newBonusLockedBalance = Number(data?.wallet?.bonusLockedBalance);
    if (Number.isFinite(newBonusLockedBalance)) state.bonusLockedBalance = newBonusLockedBalance;
    const newBonusRollover = Number(data?.wallet?.bonusRolloverRemaining);
    if (Number.isFinite(newBonusRollover)) state.bonusRolloverRemaining = newBonusRollover;
    refreshLockedBalanceFromCurrentSources();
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

async function claimPromoterRewards() {
  if (!requireAccountActive("Promoter claim")) {
    setPromoterClaimStatus("Account restricted. Promoter payouts are paused for this account.", "#ffd38f");
    return;
  }
  if (!isAuthenticated()) {
    setPromoterClaimStatus("Login to claim promoter rewards.", "#ffb3b3");
    return;
  }
  if (!state.growth?.promoter?.enabled) {
    setPromoterClaimStatus("Promoter profile is not active on this account.", "#ffb3b3");
    return;
  }
  if (ui.growthPromoterClaimBtn) ui.growthPromoterClaimBtn.disabled = true;
  setPromoterClaimStatus("Claiming promoter rewards...", "#9ad9ff");
  try {
    const data = await apiJson("/api/growth/promoter/claim", {
      method: "POST",
      body: {},
    });
    const amount = Number(data?.claim?.amount || 0);
    const count = Number(data?.claim?.count || 0);
    const growth = data?.claim?.growth || data?.growth || null;
    if (growth && typeof growth === "object") {
      applyGrowthProfile(
        growth,
        `Promoter claim successful: ${fmtMoney(amount)} from ${fmtWhole(count)} entr${count === 1 ? "y" : "ies"}.`,
        "#8df4ba"
      );
    } else {
      await fetchGrowthProfile();
      setGrowthStatus(`Promoter claim successful: ${fmtMoney(amount)}.`, "#8df4ba");
    }
    setPromoterClaimStatus(`Claim successful: ${fmtMoney(amount)} credited to cash balance.`, "#8df4ba");
    showToast(`Promoter reward claimed: ${fmtMoney(amount)}`, "success");
    await loadUserNotifications();
  } catch (err) {
    renderGrowthProfile();
    setPromoterClaimStatus(err.message || "Promoter claim failed.", "#ffb3b3");
  } finally {
    const enabled = !!state.growth?.promoter?.enabled;
    if (ui.growthPromoterClaimBtn) {
      if (!enabled) {
        ui.growthPromoterClaimBtn.disabled = true;
        ui.growthPromoterClaimBtn.textContent = "Claim Promoter Rewards";
      } else {
        const claimableAmount = Math.max(0, Number(state.growth?.promoter?.rewards?.claimableAmount || 0));
        const claimableCount = Math.max(0, Number(state.growth?.promoter?.rewards?.claimableCount || 0));
        const claimMin = Math.max(0, Number(state.growth?.policy?.promoter?.claimMinAmount || 0));
        ui.growthPromoterClaimBtn.disabled = !(claimableCount > 0 && claimableAmount >= claimMin && !isAccountRestricted());
        ui.growthPromoterClaimBtn.textContent = claimableCount > 0
          ? `Claim Promoter Rewards (${fmtWhole(claimableCount)})`
          : "Claim Promoter Rewards";
      }
    }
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
  flushPendingPromoterWelcome();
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

function clearDepositStatusPoll() {
  if (depositStatusPollTimer) {
    clearTimeout(depositStatusPollTimer);
    depositStatusPollTimer = null;
  }
}

async function pollPesapalDepositStatus(merchantReference, attempt = 0) {
  const ref = String(merchantReference || "").trim();
  if (!ref) return;
  const maxAttempts = 120;
  try {
    const result = await apiJson(`/api/wallet/deposit/status?merchantReference=${encodeURIComponent(ref)}`, {
      method: "GET",
      retries: 0,
    });
    const status = String(result?.deposit?.status || "").toUpperCase();
    if (status === "COMPLETED") {
      const feeBreakdown = result?.deposit?.feeBreakdown || null;
      const grossAmount = Number(result?.deposit?.amount ?? feeBreakdown?.grossAmount ?? 0);
      const providerFee = Number(feeBreakdown?.providerFeeTotal ?? 0);
      const netCredited = Number(result?.deposit?.creditedAmount ?? (grossAmount - providerFee));
      const wallet = result?.wallet || null;
      const newBalance = Number(wallet?.balance);
      if (Number.isFinite(newBalance)) {
        state.realBalance = newBalance;
        if (state.gameMode === "real") state.balance = newBalance;
      }
      const newBonusBalance = Number(wallet?.bonusBalance);
      if (Number.isFinite(newBonusBalance)) state.bonusBalance = newBonusBalance;
      const newBonusLockedBalance = Number(wallet?.bonusLockedBalance);
      if (Number.isFinite(newBonusLockedBalance)) state.bonusLockedBalance = newBonusLockedBalance;
      const newBonusRollover = Number(wallet?.bonusRolloverRemaining);
      if (Number.isFinite(newBonusRollover)) state.bonusRolloverRemaining = newBonusRollover;
      refreshLockedBalanceFromCurrentSources();
      if (wallet?.growth && typeof wallet.growth === "object") {
        state.growth = wallet.growth;
        renderGrowthProfile();
      }
      await loadWalletActivity();
      state.pendingDeposit = null;
      clearDepositStatusPoll();
      setDepositProcessing(false);
      const hasFeeNumbers = Number.isFinite(grossAmount) && grossAmount > 0 && Number.isFinite(providerFee);
      if (hasFeeNumbers) {
        setDepositStatus(
          `Deposit confirmed. Gross ${fmtMoney(grossAmount)} - fee ${fmtMoney(Math.max(0, providerFee))} = credited ${fmtMoney(Math.max(0, netCredited))}.`,
          "#8df4ba"
        );
      } else {
        setDepositStatus("Deposit confirmed and wallet credited.", "#8df4ba");
      }
      setTimeout(() => setDepositStatus(`Minimum deposit is KES ${MIN_DEPOSIT_KES}.`), 3200);
      if (ui.depositAmount) ui.depositAmount.value = String(MIN_DEPOSIT_KES);
      saveState();
      updateUi();
      return;
    }

    if (status === "FAILED") {
      state.pendingDeposit = null;
      clearDepositStatusPoll();
      setDepositProcessing(false);
      setDepositStatus("Deposit was not completed. Please try again.", "#ffb3b3");
      setTimeout(() => setDepositStatus(`Minimum deposit is KES ${MIN_DEPOSIT_KES}.`), 3200);
      return;
    }
  } catch {
    // Keep polling window alive on transient errors.
  }

  if (attempt >= maxAttempts) {
    setDepositProcessing(false);
    setDepositStatus("Deposit is still pending. Tap Deposit Status later to refresh.", "#ffd38f");
    return;
  }
  depositStatusPollTimer = setTimeout(() => {
    pollPesapalDepositStatus(ref, attempt + 1).catch(() => {});
  }, 3000);
}

async function handleDeposit() {
  if (isMaintenanceBlockedAction()) {
    setDepositStatus(state.maintenanceNotice || DEFAULT_MAINTENANCE_NOTICE, "#ffb3b3");
    return;
  }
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
  if (rounded > MAX_DEPOSIT_KES) {
    setDepositStatus(`Maximum deposit is KES ${MAX_DEPOSIT_KES}.`, "#ffb3b3");
    return;
  }

  // Keep popup creation inside the direct click event to avoid popup blockers.
  let depositPopup = null;
  if (state.gameMode === "real") {
    try {
      depositPopup = window.open("about:blank", "_blank");
      if (depositPopup) {
        try {
          depositPopup.document.title = "CrashLift Deposit";
          depositPopup.document.body.innerHTML = "<p style='font-family:sans-serif;padding:16px;'>Preparing secure checkout...</p>";
        } catch {
          // Ignore content-write failures.
        }
      }
    } catch {
      depositPopup = null;
    }
  }

  if (state.gameMode === "real") {
    try {
      setDepositProcessing(true);
      setDepositStatus(`Processing deposit of ${fmtMoney(rounded)}...`, "#9ad9ff");
      const result = await apiJson("/api/wallet/deposit", {
        method: "POST",
        body: { amount: rounded },
      });
      const feeEstimate = result?.fees || result?.payment?.feeEstimate || null;
      const payment = result?.payment || null;
      if (payment && typeof payment === "object") {
        const provider = String(payment.provider || "").trim().toLowerCase();
        const redirectUrl = String(payment.redirectUrl || "").trim();
        const hasExternalRedirect = /^https?:\/\//i.test(redirectUrl);
        const merchantReference = String(payment.merchantReference || "").trim();
        if (merchantReference) {
          state.pendingDeposit = {
            provider: provider || "payment",
            merchantReference: merchantReference || "",
            orderTrackingId: String(payment.orderTrackingId || ""),
            amount: rounded,
            startedAt: Date.now(),
          };
          const feeText = feeEstimate && Number.isFinite(Number(feeEstimate.providerFeeTotal))
            ? ` Estimated provider fee: ${fmtMoney(Number(feeEstimate.providerFeeTotal))}.`
            : "";

          if (provider === "intasend") {
            if (depositPopup && !depositPopup.closed) {
              if (hasExternalRedirect) {
                try {
                  depositPopup.opener = null;
                } catch {
                  // Ignore opener-set failures.
                }
                depositPopup.location.href = redirectUrl;
              } else {
                try {
                  depositPopup.close();
                } catch {
                  // Ignore close failures.
                }
              }
            }
            setDepositStatus(`Confirm the M-Pesa prompt on your phone. We are waiting for confirmation...${feeText}`, "#9ad9ff");
            clearDepositStatusPoll();
            pollPesapalDepositStatus(merchantReference, 0).catch(() => {});
            saveState();
            return;
          }

          if (hasExternalRedirect) {
            if (!depositPopup || depositPopup.closed) {
              setDepositProcessing(false);
              setDepositStatus("Popup blocked. Allow popups, then tap Deposit again to continue securely.", "#ffb3b3");
              return;
            }
            try {
              depositPopup.opener = null;
            } catch {
              // Ignore opener-set failures.
            }
            depositPopup.location.href = redirectUrl;
            setDepositStatus(`Complete payment in PesaPal tab. We are waiting for confirmation...${feeText}`, "#9ad9ff");
            clearDepositStatusPoll();
            pollPesapalDepositStatus(merchantReference, 0).catch(() => {});
            saveState();
            return;
          }
        }
      }

      throw new Error("Deposit could not start securely. No balance was changed.");
    } catch (err) {
      if (depositPopup && !depositPopup.closed) {
        try {
          depositPopup.close();
        } catch {
          // Ignore close failures.
        }
      }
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

async function handleAccountPanelDeposit() {
  if (ui.accountDepositAmount && ui.depositAmount) {
    ui.depositAmount.value = String(ui.accountDepositAmount.value || "").trim();
  }
  await handleDeposit();
}

async function processWithdraw(amountRaw, setStatus) {
  if (isMaintenanceBlockedAction()) {
    setStatus(state.maintenanceNotice || DEFAULT_MAINTENANCE_NOTICE, "#ffb3b3");
    return false;
  }
  if (!requireAccountActive("Withdrawals")) return false;
  if (state.gameMode !== "real" || !isAuthenticated()) {
    setStatus("Switch to Real mode and login to withdraw.", "#ffb3b3");
    return false;
  }

  const amount = Number(amountRaw);
  if (!Number.isFinite(amount) || amount < MIN_WITHDRAW_KES) {
    setStatus(`Minimum withdrawal is KES ${MIN_WITHDRAW_KES}.`, "#ffb3b3");
    return false;
  }

  const payout = Number(amount.toFixed(2));
  const tax = Number((payout * WITHDRAW_TAX_RATE).toFixed(2));
  const netPayout = Number((payout - tax).toFixed(2));
  const confirmed = await promptWithdrawConfirmation({
    payout,
    tax,
    netPayout,
    phone: "registered payout number",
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
    const payoutPhone = normalizeMpesaPhone(result?.withdrawal?.phone) || String(result?.withdrawal?.phone || "registered payout number");
    const taxAmount = Number(result?.withdrawal?.tax ?? tax);
    const b2cFee = Number(result?.withdrawal?.b2cFee ?? 0);
    const providerFee = Number(result?.withdrawal?.providerFee ?? 0);
    const amountToReceive = Number(result?.withdrawal?.amountToReceive ?? netPayout);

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
    await loadWithdrawalsHistory();
    const totalFee = round2(b2cFee + providerFee + taxAmount);
    setStatus(
      `CrashLift payout confirmed. ${fmtMoney(amountToReceive)} to ${payoutPhone}. Transfer fee ${fmtMoney(totalFee)}. Enjoy your time. 👍`,
      "#8df4ba"
    );
    setTimeout(() => {
      setWithdrawStatus(`Minimum withdrawal is KES ${MIN_WITHDRAW_KES}. Sent to your registered number.`);
      setAccountWithdrawStatus(`Minimum withdrawal is KES ${MIN_WITHDRAW_KES}. Sent to your registered number.`);
    }, 3400);
    showWithdrawModalLoading();
    if (withdrawModalTimer) clearTimeout(withdrawModalTimer);
    withdrawModalTimer = setTimeout(() => {
      const msg = `CrashLift payout confirmed. ${fmtMoney(amountToReceive)} to ${payoutPhone}. Transfer fee ${fmtMoney(totalFee)}. Enjoy your time. 👍`;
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

async function handleMaintenanceSupportSubmit() {
  if (!ui.maintenanceMessage) return;
  const message = String(ui.maintenanceMessage.value || "").trim();
  const contactRaw = String(ui.maintenanceContact?.value || "").trim();
  if (message.length < 8) {
    if (ui.maintenanceStatus) ui.maintenanceStatus.textContent = "Please enter at least 8 characters.";
    return;
  }
  if (message.length > 700) {
    if (ui.maintenanceStatus) ui.maintenanceStatus.textContent = "Message is too long. Keep it under 700 characters.";
    return;
  }
  let contactPhone = null;
  if (contactRaw) {
    contactPhone = normalizeMpesaPhone(contactRaw);
    if (!contactPhone) {
      if (ui.maintenanceStatus) ui.maintenanceStatus.textContent = "Optional phone must be valid (07... or 2547...).";
      return;
    }
  }

  if (ui.maintenanceSendBtn) ui.maintenanceSendBtn.disabled = true;
  if (ui.maintenanceStatus) ui.maintenanceStatus.textContent = "Sending to support...";
  try {
    await apiJson("/api/feedback", {
      method: "POST",
      body: {
        category: "general",
        message: `[maintenance] ${message}`,
        page: "maintenance-overlay",
        contactPhone: contactPhone || undefined,
      },
    });
    if (ui.maintenanceMessage) ui.maintenanceMessage.value = "";
    if (ui.maintenanceContact) ui.maintenanceContact.value = "";
    if (ui.maintenanceStatus) ui.maintenanceStatus.textContent = "Message sent. Support will review it shortly.";
  } catch (err) {
    if (ui.maintenanceStatus) ui.maintenanceStatus.textContent = err?.message || "Could not send message.";
  } finally {
    if (ui.maintenanceSendBtn) ui.maintenanceSendBtn.disabled = false;
  }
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
  if (ui.feedbackScreenshot) ui.feedbackScreenshot.disabled = true;
  if (ui.feedbackScreenshotClearBtn) ui.feedbackScreenshotClearBtn.disabled = true;
  if (ui.feedbackStatus) ui.feedbackStatus.textContent = "Sending feedback...";
  try {
    const formData = new FormData();
    formData.set("category", category);
    formData.set("message", message);
    formData.set("page", window.location.pathname);
    if (contactPhone) {
      formData.set("contactPhone", contactPhone);
    }
    if (feedbackAttachmentFile) {
      const mime = String(feedbackAttachmentFile.type || "").toLowerCase();
      if (!mime.startsWith("image/") && !mime.startsWith("video/")) {
        throw new Error("Attachment must be an image or video.");
      }
      formData.set("attachment", feedbackAttachmentFile, feedbackAttachmentFile.name || "attachment");
    }
    await apiJson("/api/feedback", {
      method: "POST",
      timeoutMs: 120000,
      body: formData,
    });
    if (ui.feedbackMessage) ui.feedbackMessage.value = "";
    if (ui.feedbackContact) ui.feedbackContact.value = "";
    if (ui.feedbackType) ui.feedbackType.value = "general";
    clearFeedbackScreenshotSelection();
    if (ui.feedbackStatus) ui.feedbackStatus.textContent = "Message sent. Support will review it.";
    await fetchMySupportRequests({ silent: true });
  } catch (err) {
    if (ui.feedbackStatus) ui.feedbackStatus.textContent = err?.message || "Failed to send feedback.";
  } finally {
    if (ui.feedbackSendBtn) ui.feedbackSendBtn.disabled = false;
    if (ui.feedbackScreenshot) ui.feedbackScreenshot.disabled = false;
    if (ui.feedbackScreenshotClearBtn) ui.feedbackScreenshotClearBtn.disabled = false;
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

    const attachmentUrl = String(row?.attachmentUrl || row?.screenshotUrl || "").trim();
    if (attachmentUrl) {
      const attachmentMime = String(row?.attachmentMime || "").toLowerCase();
      const attachmentKind = attachmentMime.startsWith("video/")
        ? "video"
        : attachmentMime.startsWith("image/")
          ? "image"
          : "attachment";
      const attachment = document.createElement("a");
      attachment.className = "support-request-attachment";
      attachment.href = attachmentUrl;
      attachment.target = "_blank";
      attachment.rel = "noopener noreferrer";
      attachment.textContent = attachmentKind === "video"
        ? "View video"
        : attachmentKind === "image"
          ? "View image"
          : "View attachment";
      wrap.append(attachment);
    }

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

function normalizeFundSource(value) {
  return value === "bonus" ? "bonus" : "cash";
}

function availableBetBalanceForSource(source) {
  if (state.gameMode !== "real") return Math.max(0, Number(state.balance) || 0);
  if (source === "bonus") return Math.max(0, Number(state.bonusBalance) || 0);
  return Math.max(0, Number(state.realBalance) || 0);
}

function syncBetSourceControlsFromState() {
  const showSource = state.gameMode === "real";
  const hasBonus = Number(state.bonusBalance || 0) > 0.009;

  state.bets.forEach((bet, slot) => {
    const slotUi = ui.slots[slot];
    if (!slotUi) return;
    if (slotUi.sourceRow) slotUi.sourceRow.hidden = !showSource;
    if (!slotUi.sourceCash || !slotUi.sourceBonus) return;

    slotUi.sourceCash.disabled = !showSource;
    slotUi.sourceBonus.disabled = !showSource || !hasBonus;

    if (!showSource) {
      bet.fundSource = "cash";
      slotUi.sourceCash.checked = true;
      slotUi.sourceBonus.checked = false;
      return;
    }

    if (!hasBonus && normalizeFundSource(bet.fundSource) === "bonus") {
      bet.fundSource = "cash";
    }

    const selected = normalizeFundSource(bet.fundSource);
    slotUi.sourceCash.checked = selected === "cash";
    slotUi.sourceBonus.checked = selected === "bonus" && hasBonus;

    if (slotUi.sourceHint) {
      slotUi.sourceHint.textContent = hasBonus ? "Choose cash or bonus balance." : "Bonus source appears when bonus is available.";
    }
  });
}

function readBetForm(slot) {
  const rawAmount = Number(ui.slots[slot].amountInput.value);
  const amount = sanitizeBetAmount(rawAmount);
  if (Number.isFinite(amount)) ui.slots[slot].amountInput.value = String(amount);
  const bonusSelected = ui.slots[slot].sourceBonus?.checked === true;
  const fundSource = normalizeFundSource(bonusSelected ? "bonus" : "cash");
  const autoBet = ui.slots[slot].autoBet.checked;
  const autoEnabled = CASHOUT_ENABLED && ui.slots[slot].autoEnabled.checked;
  const autoAt = Number(ui.slots[slot].autoAt.value);
  return { amount, rawAmount, fundSource, autoBet, autoEnabled, autoAt };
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
  const fundSource = normalizeFundSource(form.fundSource ?? bet.fundSource);
  const autoBet = Boolean(form.autoBet);
  const autoEnabled = CASHOUT_ENABLED && Boolean(form.autoEnabled);
  const autoAt = Number(form.autoAt);
  if (!Number.isFinite(amount) || amount < MIN_STAKE_KES) {
    if (!silent) ui.message.innerHTML = `<span class="bad">Minimum stake is ${fmtMoney(MIN_STAKE_KES)}.</span>`;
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
    fundSource,
    autoBet,
    autoEnabled,
    autoAt,
    source,
  };

  updateBetStatus(
    slot,
    `Pending ${fmtMoney(amount)}${state.gameMode === "real" ? ` / from ${fundSource}` : ""} for next round${autoEnabled ? ` / cash@${fmtMult(autoAt)}` : ""}`,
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

function buildStatePayload() {
  syncActiveWallet();
  persistCurrentUserAccount();
  return {
    balance: state.balance,
    gameMode: state.gameMode,
    demoBalance: state.demoBalance,
    realBalance: state.realBalance,
    history: state.history,
    accountActivity: state.accountActivity,
    accountActivityFilter: state.accountActivityFilter,
    musicMuted: state.musicMuted,
    houseEdgePercent: state.houseEdgePercent,
    pendingDeposit: state.pendingDeposit && typeof state.pendingDeposit === "object"
      ? {
        provider: String(state.pendingDeposit.provider || ""),
        merchantReference: String(state.pendingDeposit.merchantReference || ""),
        orderTrackingId: String(state.pendingDeposit.orderTrackingId || ""),
        amount: Number(state.pendingDeposit.amount || 0),
        startedAt: Number(state.pendingDeposit.startedAt || Date.now()),
      }
      : null,
    betPrefs: state.bets.map((b) => ({
      amount: b.amount,
      fundSource: normalizeFundSource(b.fundSource),
      autoBet: b.autoBet,
      autoEnabled: b.autoEnabled,
      autoAt: b.autoAt,
    })),
  };
}

function flushStateSave() {
  stateSaveQueued = false;
  if (stateSaveTimer) {
    clearTimeout(stateSaveTimer);
    stateSaveTimer = null;
  }
  const payload = buildStatePayload();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore transient storage quota failures.
  }
}

function saveState(opts = {}) {
  if (opts && opts.immediate) {
    flushStateSave();
    return;
  }
  stateSaveQueued = true;
  if (stateSaveTimer) return;
  stateSaveTimer = setTimeout(() => {
    if (!stateSaveQueued) {
      stateSaveTimer = null;
      return;
    }
    flushStateSave();
  }, STATE_SAVE_DEBOUNCE_MS);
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
    // Crash history is server-authoritative and synchronized globally.
    // Ignore local cached history to prevent cross-user mismatch.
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
    if (s.pendingDeposit && typeof s.pendingDeposit === "object") {
      const provider = String(s.pendingDeposit.provider || "").trim();
      const merchantReference = String(s.pendingDeposit.merchantReference || "").trim();
      if (provider && merchantReference) {
        state.pendingDeposit = {
          provider,
          merchantReference,
          orderTrackingId: String(s.pendingDeposit.orderTrackingId || "").trim(),
          amount: Number(s.pendingDeposit.amount || 0),
          startedAt: Number(s.pendingDeposit.startedAt || Date.now()),
        };
      } else {
        state.pendingDeposit = null;
      }
    } else {
      state.pendingDeposit = null;
    }
    if (Array.isArray(s.betPrefs)) {
      s.betPrefs.slice(0, state.bets.length).forEach((pref, i) => {
        if (!pref || typeof pref !== "object") return;
        if (typeof pref.amount === "number" && pref.amount > 0) state.bets[i].amount = sanitizeBetAmount(pref.amount);
        if (typeof pref.fundSource === "string") state.bets[i].fundSource = normalizeFundSource(pref.fundSource);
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

function addCrashHistory(_v) {
  // Keep history/ticker authoritative from server so all users see the same values.
  fetchGlobalCrashHistory(CRASH_HISTORY_PREVIEW_COUNT).catch(() => {});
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
    } else {
      state.fake.settledLossPlayers += playersSettled;
    }
  }
}

function updateStrategyStrip() {
  if (!ui.strategyAdjustment || !ui.strategyTarget) return;
  const cap = Number(state.capDisplayTarget);
  ui.strategyTarget.textContent = Number.isFinite(cap) && cap >= 1 ? fmtMult(cap) : "--";
  if (state.status === "waiting") {
    ui.strategyAdjustment.textContent = "Decision Lens: Limited time.";
    ui.strategyAdjustment.style.color = "#a9c5e8";
    return;
  }
  if (state.status === "running") {
    ui.strategyAdjustment.textContent = "Decision Lens: Limited time.";
    ui.strategyAdjustment.style.color = "#ffd6a3";
    return;
  }
  ui.strategyAdjustment.textContent = "Round closed. Lens returns before takeoff.";
  ui.strategyAdjustment.style.color = "#93b9dd";
}

function renderLiveMultiplier() {
  if (!ui.multiplier) return;
  const target = Math.max(1, Number(state.multiplier) || 1);
  const current = Math.max(1, Number(state.displayMultiplier) || target);
  let shown = target;

  if (state.status === "running") {
    const diff = target - current;
    if (Math.abs(diff) < 0.0005) {
      shown = target;
    } else if (diff > 0) {
      const step = Math.max(0.0008, Math.abs(diff) * 0.28);
      shown = current + Math.min(diff, step);
    } else {
      // Ignore tiny backward sync corrections during flight to keep visual motion smooth.
      shown = current;
    }
  }

  state.displayMultiplier = shown;
  ui.multiplier.textContent = fmtLiveMult(shown);
  if (state.status === "crashed") {
    ui.multiplier.style.color = "#ff5f6d";
    ui.multiplier.style.textShadow = "0 10px 28px rgba(255, 95, 109, 0.45)";
  } else {
    ui.multiplier.style.color = "#f4f8ff";
    ui.multiplier.style.textShadow = "0 10px 28px rgba(0, 0, 0, 0.4)";
  }
}

function updateUi(dt = 1 / 60) {
  updateRiskPauseBanner();
  ui.round.textContent = `Round #${state.round}`;
  renderLiveMultiplier();
  updateStrategyStrip();

  ui.balance.textContent = fmtMoney(state.balance);
  if (ui.walletRealBalance) ui.walletRealBalance.textContent = fmtMoney(state.realBalance);
  if (ui.walletBonusBalance) ui.walletBonusBalance.textContent = fmtMoney(state.bonusBalance);
  if (ui.walletLockedBalance) ui.walletLockedBalance.textContent = fmtMoney(state.lockedBalance);
  if (ui.accountBalance) ui.accountBalance.textContent = fmtMoney(state.balance);
  if (ui.accountBonusBalance) ui.accountBonusBalance.textContent = fmtMoney(state.bonusBalance);
  if (ui.accountUser) {
    ui.accountUser.textContent = isAuthenticated() ? (state.currentUser || "-") : "Guest";
  }
  syncBetSourceControlsFromState();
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
  const now = performance.now();
  const pulseInterval = safeModeProfile ? 360 : 160;
  if (now - lastPulseRenderAt >= pulseInterval) {
    renderSharedPulseFeed();
    lastPulseRenderAt = now;
  }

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
  syncBetSourceControlsFromState();
}

function resizeCanvas() {
  const ratioCap = lowPowerProfile ? 1 : (isNativeAppRuntime ? 1 : (isMobileViewport() ? 1 : 1.35));
  const ratio = Math.min(window.devicePixelRatio || 1, ratioCap);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.imageSmoothingEnabled = true;
  resetFlightBackdropCache();
  gfx.ambience = [];
  initAmbienceSprites();
}

function resetFlightBackdropCache() {
  gfx.backdropCache = null;
  gfx.backdropCacheKey = "";
}

function createDrawBuffer(width, height) {
  if (typeof OffscreenCanvas !== "undefined") {
    return new OffscreenCanvas(width, height);
  }
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  return el;
}

function buildFlightBackdropCache(w, h) {
  const safeW = Math.max(1, Math.floor(w));
  const safeH = Math.max(1, Math.floor(h));
  const key = `${safeW}x${safeH}:${lowPowerProfile ? 1 : 0}`;
  if (gfx.backdropCache && gfx.backdropCacheKey === key) return;

  const buffer = createDrawBuffer(safeW, safeH);
  const bctx = buffer.getContext("2d");
  if (!bctx) return;

  bctx.clearRect(0, 0, safeW, safeH);
  const sky = bctx.createLinearGradient(0, 0, 0, safeH);
  sky.addColorStop(0, "rgb(3,12,22)");
  sky.addColorStop(0.42, "rgb(2,9,18)");
  sky.addColorStop(1, "rgb(2,4,9)");
  bctx.fillStyle = sky;
  bctx.fillRect(0, 0, safeW, safeH);

  const rays = lowPowerProfile ? 8 : 18;
  const span = Math.PI * 0.84;
  const startA = -Math.PI * 0.98;
  const rayLen = Math.max(safeW, safeH) * 1.8;
  for (let i = 0; i < rays; i += 1) {
    const a0 = startA + (i / rays) * span;
    const a1 = startA + ((i + 1) / rays) * span;
    const x0 = Math.cos(a0) * rayLen;
    const y0 = safeH + Math.sin(a0) * rayLen;
    const x1 = Math.cos(a1) * rayLen;
    const y1 = safeH + Math.sin(a1) * rayLen;
    bctx.beginPath();
    bctx.moveTo(0, safeH);
    bctx.lineTo(x0, y0);
    bctx.lineTo(x1, y1);
    bctx.closePath();
    bctx.fillStyle = `rgba(103, 164, 219, ${i % 2 === 0 ? 0.09 : 0.02})`;
    bctx.fill();
  }

  if (!lowPowerProfile) {
    const glow = bctx.createRadialGradient(safeW * 0.43, safeH * 0.48, 40, safeW * 0.43, safeH * 0.5, safeW * 0.72);
    glow.addColorStop(0, "rgba(85,194,255,0.32)");
    glow.addColorStop(0.6, "rgba(22,92,138,0.14)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    bctx.fillStyle = glow;
    bctx.fillRect(0, 0, safeW, safeH);
  }

  gfx.backdropCache = buffer;
  gfx.backdropCacheKey = key;
}

function drawFlightBackdrop(w, h) {
  buildFlightBackdropCache(w, h);
  if (gfx.backdropCache) {
    ctx.drawImage(gfx.backdropCache, 0, 0, w, h);
  }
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

function drawFlightMarkerHull(damaged = false, ghost = false, speedFactor = 0) {
  const now = performance.now();
  const pulse = 0.72 + Math.sin(now * 0.011) * 0.22;
  const glow = ghost ? 6 : (damaged ? 14 : 24 + speedFactor * 5);
  const stroke = damaged ? "rgba(255, 138, 128, 0.95)" : "rgba(174, 246, 255, 0.96)";
  const glowColor = damaged ? "rgba(255, 94, 109, 0.68)" : `rgba(70, 216, 255, ${0.5 + pulse * 0.2})`;

  let hullFill = null;
  if (!ghost) {
    hullFill = ctx.createLinearGradient(-31, -12, 32, 10);
    if (damaged) {
      hullFill.addColorStop(0, "rgba(255, 171, 103, 0.98)");
      hullFill.addColorStop(0.5, "rgba(255, 93, 116, 0.98)");
      hullFill.addColorStop(1, "rgba(129, 22, 48, 0.98)");
    } else {
      hullFill.addColorStop(0, "rgba(67, 244, 215, 0.98)");
      hullFill.addColorStop(0.48, "rgba(83, 203, 255, 0.98)");
      hullFill.addColorStop(1, "rgba(45, 116, 245, 0.98)");
    }
  }

  ctx.shadowBlur = glow;
  ctx.shadowColor = glowColor;
  ctx.lineWidth = ghost ? 1.2 : 1.5;
  ctx.strokeStyle = stroke;
  ctx.fillStyle = hullFill || (damaged ? "rgba(255, 128, 126, 0.88)" : "rgba(116, 225, 255, 0.9)");

  // Curved hull for a cleaner, more premium silhouette.
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.quadraticCurveTo(20.5, -9.5, 5.5, -10.6);
  ctx.lineTo(-11.8, -7.9);
  ctx.quadraticCurveTo(-24.6, -4.2, -27, 0);
  ctx.quadraticCurveTo(-24.6, 4.2, -11.8, 7.9);
  ctx.lineTo(5.5, 10.6);
  ctx.quadraticCurveTo(20.5, 9.5, 30, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-11.4, -7.5);
  ctx.lineTo(-17.6, -11.9);
  ctx.lineTo(-21.2, -9.5);
  ctx.lineTo(-15.3, -4.9);
  ctx.closePath();
  ctx.fillStyle = damaged ? "rgba(255, 203, 172, 0.82)" : "rgba(150, 251, 232, 0.9)";
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-11.4, 7.5);
  ctx.lineTo(-17.6, 11.9);
  ctx.lineTo(-21.2, 9.5);
  ctx.lineTo(-15.3, 4.9);
  ctx.closePath();
  ctx.fill();

  if (!ghost) {
    const lens = ctx.createRadialGradient(12.4, 0, 0.8, 11.4, 0, 6.3);
    lens.addColorStop(0, damaged ? "rgba(255, 236, 224, 0.95)" : "rgba(239, 253, 255, 0.97)");
    lens.addColorStop(0.6, damaged ? "rgba(255, 184, 162, 0.86)" : "rgba(173, 238, 255, 0.9)");
    lens.addColorStop(1, "rgba(118, 201, 255, 0.1)");
    ctx.fillStyle = lens;
    ctx.beginPath();
    ctx.ellipse(12.4, 0, 5.1, 3.7, 0, 0, Math.PI * 2);
    ctx.fill();

    const stripe = ctx.createLinearGradient(-3, -2.1, 19, 1.5);
    stripe.addColorStop(0, damaged ? "rgba(255, 176, 120, 0.65)" : "rgba(129, 255, 231, 0.75)");
    stripe.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = stripe;
    ctx.beginPath();
    ctx.moveTo(-3.2, -2.3);
    ctx.lineTo(18.2, -0.2);
    ctx.lineTo(18.2, 1.6);
    ctx.lineTo(-3.2, -0.6);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPlaneMotionBlur() {
  if (!state.planeTrail.length) return;
  for (let i = 0; i < state.planeTrail.length; i += 1) {
    const p = state.planeTrail[i];
    const alpha = ((i + 1) / state.planeTrail.length) * p.life * 0.24;
    if (alpha <= 0.01) continue;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    const tailLen = 15 + i * 2.6;
    const tail = ctx.createLinearGradient(-4, 0, -tailLen, 0);
    tail.addColorStop(0, "rgba(115, 240, 255, 0.55)");
    tail.addColorStop(0.4, "rgba(99, 199, 255, 0.28)");
    tail.addColorStop(1, "rgba(99, 199, 255, 0)");
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(-3.8, -1.5);
    ctx.lineTo(-tailLen, -0.35);
    ctx.lineTo(-tailLen, 0.35);
    ctx.lineTo(-3.8, 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.scale(FLIGHT_MARKER_SCALE * 0.92, FLIGHT_MARKER_SCALE * 0.92);
    drawFlightMarkerHull(false, true);
    ctx.restore();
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
  ctx.save();
  ctx.translate(x, y);
  if (damaged) {
    const shake = Math.sin((performance.now() - state.crashStartedAt) * 0.055) * 1.1;
    ctx.translate(0, shake);
  }
  ctx.rotate(angle);
  ctx.scale(FLIGHT_MARKER_SCALE, FLIGHT_MARKER_SCALE);

  if (!damaged) {
    const speed = Math.hypot(state.planeVelX || 0, state.planeVelY || 0);
    const speedFactor = clamp(speed / 560, 0, 1);
    const len = clamp(36 + speed * 0.04, 36, 74);
    const wave = Math.sin(performance.now() * 0.012) * 0.35;

    const trailOuter = ctx.createLinearGradient(-29, 0, -29 - len, 0);
    trailOuter.addColorStop(0, "rgba(104, 232, 255, 0.38)");
    trailOuter.addColorStop(0.5, "rgba(92, 187, 255, 0.16)");
    trailOuter.addColorStop(1, "rgba(92, 187, 255, 0)");
    ctx.fillStyle = trailOuter;
    ctx.beginPath();
    ctx.moveTo(-26, -3.8);
    ctx.lineTo(-27 - len, -0.95 + wave);
    ctx.lineTo(-27 - len, 0.95 - wave);
    ctx.lineTo(-26, 3.8);
    ctx.closePath();
    ctx.fill();

    const trailInner = ctx.createLinearGradient(-24, 0, -24 - len * 0.66, 0);
    trailInner.addColorStop(0, "rgba(173, 255, 246, 0.56)");
    trailInner.addColorStop(1, "rgba(173, 255, 246, 0)");
    ctx.fillStyle = trailInner;
    ctx.beginPath();
    ctx.moveTo(-23.5, -1.5);
    ctx.lineTo(-24 - len * 0.66, -0.45);
    ctx.lineTo(-24 - len * 0.66, 0.45);
    ctx.lineTo(-23.5, 1.5);
    ctx.closePath();
    ctx.fill();

    if (!lowPowerProfile) {
      const ringRadius = 3.6 + Math.sin(performance.now() * 0.02) * 0.6;
      ctx.strokeStyle = `rgba(128, 252, 235, ${0.34 + speedFactor * 0.2})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(-27.2, 0, ringRadius, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawFlightMarkerHull(false, false, speedFactor);
  } else {
    drawFlightMarkerHull(true, false, 0);
  }

  if (damaged) {
    if (gfx.fireFrames.length) {
      const frameIndex = Math.min(
        gfx.fireFrames.length - 1,
        Math.floor(((performance.now() - state.crashStartedAt) / 70) % gfx.fireFrames.length)
      );
      const flame = gfx.fireFrames[frameIndex];
      const flameW = flame.width * 1.15;
      const flameH = flame.height * 1.15;
      ctx.globalAlpha = 0.92;
      ctx.drawImage(flame, -flameW * 0.82, -flameH * 0.48, flameW, flameH);
      ctx.globalAlpha = 1;
    } else {
      const glow = ctx.createRadialGradient(-27, 0, 0, -27, 0, 11);
      glow.addColorStop(0, "rgba(255, 229, 148, 0.95)");
      glow.addColorStop(0.5, "rgba(255, 122, 76, 0.62)");
      glow.addColorStop(1, "rgba(255, 87, 87, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(-27, 0, 11, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const pulse = 0.78 + 0.22 * Math.sin(performance.now() * 0.016);
    ctx.fillStyle = `rgba(133, 255, 232, ${0.62 * pulse})`;
    ctx.beginPath();
    ctx.arc(26.2, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawAmbientStars(w, h, dt) {
  if (!ENABLE_PANEL_STARS) return;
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

function drawFlight(dt = 1 / 60) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const pad = 20;
  const launchX = 14;
  const maxXPos = w * 0.9;
  const baselineY = h - 2;

  ctx.clearRect(0, 0, w, h);
  drawFlightBackdrop(w, h);
  if (!lowPowerProfile) {
    drawAmbientStars(w, h, Math.max(0.001, dt) * 0.45);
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
  if (state.maintenanceActive) return;
  const data = await apiJson("/api/round/start", {
    method: "POST",
    body: {
      clientSeed: randomClientSeed(),
      nonce: state.round,
      houseEdgePercent: state.houseEdgePercent,
    },
  });
  lockDisplayedCapForRound(data.roundId, data.crashCap);
  const roundCap = Number(data.crashCap);
  state.crashAt = Number.isFinite(roundCap) && roundCap > 1.01
    ? round2(Math.max(1.01, roundCap - 0.01))
    : Math.max(1.01, Number(state.crashAt) || 1.01);
  state.serverHash = "server-managed";
  state.clientSeed = data.clientSeed || "server-managed";
  state.houseEdgePercent = data.houseEdgePercent;
  state.previousRound = data.previousRound || null;
  state.bettingPaused = !!data.bettingPaused;
  state.pauseReason = typeof data.pauseReason === "string" ? data.pauseReason : "";
  state.serverRoundStatus = typeof data.roundStatus === "string" ? data.roundStatus : "waiting";
  if (Number.isFinite(Number(data.betFinalizeMs)) && Number(data.betFinalizeMs) >= 0) {
    state.betFinalizeMs = Number(data.betFinalizeMs);
  }
  const serverMult = Number(data.multiplier);
  if (Number.isFinite(serverMult) && serverMult >= 1) {
    state.serverMultiplier = serverMult;
  }
  state.syncedRunElapsedSec = 0;
  lastRoundSyncAt = Date.now();
  if (Number.isInteger(data.roundId) && data.roundId > 0) state.round = data.roundId;
  if (state.serverRoundStatus === "waiting" && Number.isFinite(data.waitStartsAt) && Number.isFinite(data.serverTime)) {
    const waitDelta = data.waitStartsAt - data.serverTime;
    state.roundStartAt = performance.now() + Math.max(250, waitDelta);
  } else if (state.serverRoundStatus === "running" && Number.isFinite(data.runStartsAt) && Number.isFinite(data.serverTime)) {
    const elapsedSec = Math.max(0, (data.serverTime - data.runStartsAt) / 1000);
    const maxRunSec = Math.max(0, Math.log(Math.max(state.crashAt, 1.01)) / GROWTH_RATE - 0.05);
    state.syncedRunElapsedSec = Math.min(elapsedSec, maxRunSec);
  } else if (state.serverRoundStatus === "crashed") {
    const revealedCrash = Number(data.crashPoint);
    if (Number.isFinite(revealedCrash) && revealedCrash >= 1) {
      state.crashAt = round2(Math.max(1, revealedCrash));
      state.multiplier = state.crashAt;
    }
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
    if (!response.ok) {
      if (response.status === 410) {
        ui.verifyResult.innerHTML = '<span class="bad">Public verification is disabled for security.</span>';
        return;
      }
      throw new Error("verify failed");
    }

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
  if (isMaintenanceBlockedAction()) return false;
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
  const fundSource = normalizeFundSource(form.fundSource ?? bet.fundSource);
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
      betData: { amount, rawAmount, fundSource, autoBet, autoEnabled, autoAt },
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

  if (!Number.isFinite(amount) || amount < MIN_STAKE_KES) {
    if (!silent) ui.message.innerHTML = `<span class="bad">Minimum stake is ${fmtMoney(MIN_STAKE_KES)}.</span>`;
    return false;
  }
  if (rawAmount > MAX_BET_PER_SLOT) {
    if (!silent) ui.message.innerHTML = `<span class="bad">Maximum bet per slot is ${fmtMoney(MAX_BET_PER_SLOT)}.</span>`;
    return false;
  }

  const availableForSource = availableBetBalanceForSource(fundSource);
  if (amount > availableForSource) {
    if (state.gameMode !== "real") {
      if (!silent) {
        const shortfall = amount - availableForSource;
        ui.message.innerHTML = '<span class="bad">Insufficient balance. Please add money to continue.</span>';
        promptDepositForShortfall(shortfall);
      }
      return false;
    }
    if (!silent) {
      ui.message.textContent = "Checking live wallet balance...";
    }
  }

  if (autoEnabled && (!Number.isFinite(autoAt) || autoAt < 1.01)) {
    if (!silent) ui.message.innerHTML = '<span class="bad">Auto cashout must be >= 1.01x.</span>';
    return false;
  }

  if (state.gameMode === "real") {
    if (!isAuthenticated()) {
      if (!silent) {
        ui.message.innerHTML = '<span class="bad">Login required. Please sign in to place real bets.</span>';
      }
      handleUserAuthRequired("Login required to place real bets.");
      return false;
    }
    try {
      const result = await apiJson("/api/game/bet", {
        method: "POST",
        body: {
          amount,
          fundSource,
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
      if (err?.status === 401) {
        handleUserAuthRequired("Authentication required to continue placing bets.");
      }
      if (!silent) ui.message.innerHTML = `<span class=\"bad\">${err.message || "Bet rejected by server."}</span>`;
      return false;
    }
  } else {
    bet.serverBetId = null;
    state.balance -= amount;
  }

  bet.amount = amount;
  bet.fundSource = fundSource;
  bet.autoBet = autoBet;
  bet.remaining = amount;
  bet.placed = true;
  bet.autoEnabled = autoEnabled;
  bet.autoAt = autoAt;
  bet.cashedOut = false;
  bet.cashingOut = false;
  bet.manualCashoutRequestedAt = 0;
  bet.payout = 0;
  const mode = source === "auto" ? "Auto placed" : "Placed";
  const sourceNote = state.gameMode === "real" ? ` / from ${fundSource}` : "";
  updateBetStatus(
    slot,
    `${mode} ${fmtMoney(amount)}${sourceNote}${autoEnabled ? ` / cash@${fmtMult(autoAt)}` : ""}${autoBet ? " / auto-bet on" : ""}`,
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

    const pendingFundSource = normalizeFundSource(pending.fundSource || state.bets[slot].fundSource);
    const pendingAvailable = availableBetBalanceForSource(pendingFundSource);
    if (state.gameMode !== "real" && pending.amount > pendingAvailable) {
      rejected += 1;
      const shortfall = pending.amount - pendingAvailable;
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
  if (isMaintenanceBlockedAction()) return;
  if (isAccountRestricted()) return;
  if (!CASHOUT_ENABLED) return;
  const bet = state.bets[slot];
  if (!bet.placed || bet.cashedOut || bet.cashingOut || state.status !== "running") return;
  bet.cashingOut = true;

  let resolvedAt = Number.isFinite(Number(at)) ? Number(at) : Number(bet.autoAt || 1);
  let payout = Number((bet.remaining * at).toFixed(2));
  if (state.gameMode === "real") {
    if (!Number.isInteger(bet.serverBetId)) {
      bet.cashingOut = false;
      return;
    }
    try {
      const result = await apiJson("/api/game/cashout", {
        method: "POST",
        body: {
          betId: bet.serverBetId,
        },
      });
      const serverMultiplier = Number(result?.cashout?.cashoutMultiplier);
      if (Number.isFinite(serverMultiplier) && serverMultiplier >= 1) resolvedAt = serverMultiplier;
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
      if (bet.cashedOut) {
        bet.cashingOut = false;
        return;
      }
      const raw = String(err?.message || "").toLowerCase();
      if (
        raw.includes("already settled")
        || raw.includes("round already crashed")
        || raw.includes("round not running")
      ) {
        const reconciledStatus = await reconcileLiveBetState(slot, {
          kindLabel: kind === "auto" ? "Auto" : "Manual",
          showCashedFeedback: true,
          showLostFeedback: kind !== "auto",
        });
        if (reconciledStatus) {
          bet.cashingOut = false;
          return;
        }
      }
      let userMessage = "Cashout not completed. Please try in the next round.";
      if (raw.includes("already settled")) {
        userMessage = kind === "auto"
          ? "Auto cashout already completed."
          : "This bet was already finalized.";
      } else if (raw.includes("round already crashed") || raw.includes("round not running")) {
        userMessage = "Too late to cash out. The round has already ended.";
      } else if (raw.includes("temporarily unavailable") || raw.includes("liquidity")) {
        userMessage = "Cashout is temporarily unavailable. Try again shortly.";
      } else if (raw.includes("not found")) {
        userMessage = "We could not find this bet. Please place a new bet next round.";
      }
      updateBetStatus(slot, userMessage, "#ffb3b3");
      ui.message.innerHTML = `<span class="bad">${userMessage}</span>`;
      bet.cashingOut = false;
      return;
    }
  } else {
    state.balance += payout;
  }

  bet.remaining = 0;
  bet.cashedOut = true;
  bet.payout = payout;
  bet.serverBetId = null;
  bet.cashingOut = false;
  bet.manualCashoutRequestedAt = 0;

  updateBetStatus(slot, `${kind === "auto" ? "Auto" : "Manual"} @ ${fmtMult(resolvedAt)} => ${fmtMoney(payout)}`, "#31e49d");
  animateBetCard(slot, "good");
  ui.message.innerHTML = `<span class="good">${kind === "auto" ? "Auto cashout" : "Cashout"} successful: Bet ${slot === 0 ? "A" : "B"} paid ${fmtMoney(payout)}.</span>`;
  playSfx("cashout");
  showCashoutPopup(payout, resolvedAt, slot);

  saveState();
  updateUi();
}


async function startWaiting() {
  if (state.maintenanceActive) {
    setStatus("waiting", "Maintenance");
    state.roundReady = false;
    state.multiplier = 1;
    state.displayMultiplier = 1;
    state.elapsed = 0;
    ui.waitTimer.textContent = "Maintenance in progress";
    ui.centerWait.style.display = "block";
    ui.centerWait.textContent = "Maintenance in progress";
    ui.message.innerHTML = `<span class="bad">${state.maintenanceNotice || DEFAULT_MAINTENANCE_NOTICE}</span>`;
    updateUi();
    return;
  }
  setStatus("waiting", "Waiting");
  state.roundReady = false;
  state.multiplier = 1;
  state.displayMultiplier = 1;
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
    bet.cashingOut = false;
    bet.manualCashoutRequestedAt = 0;
    bet.remaining = 0;
    bet.payout = 0;
    bet.serverBetId = null;
    bet.fundSource = normalizeFundSource(ui.slots[slot].sourceBonus?.checked ? "bonus" : "cash");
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
  if (state.maintenanceActive) {
    setStatus("waiting", "Maintenance");
    return;
  }
  setStatus("running", "Running");
  state.finalizeUntilAt = 0;
  state.elapsed = Number.isFinite(state.syncedRunElapsedSec) ? Math.max(0, state.syncedRunElapsedSec) : 0;
  const capClamp = Number.isFinite(Number(state.capTarget)) && Number(state.capTarget) > 1
    ? Number(state.capTarget)
    : Number.POSITIVE_INFINITY;
  state.multiplier = Math.min(Math.exp(GROWTH_RATE * state.elapsed), capClamp);
  state.displayMultiplier = state.multiplier;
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
  const currentRoundId = Math.max(1, Number(state.round) || 1);
  const alreadyCrashedThisRound = state.crashLockedRoundId === currentRoundId;
  if (alreadyCrashedThisRound) return;
  const alreadyAnimatedThisRound = lastCrashAnimationRoundId === currentRoundId;
  const scheduleNext = opts.scheduleNext !== false;
  setStatus("crashed", "Crashed");
  state.crashLockedRoundId = currentRoundId;
  if (!alreadyAnimatedThisRound) {
    state.crashStartedAt = performance.now();
    lastCrashAnimationRoundId = currentRoundId;
  }
  state.multiplier = state.crashAt;
  state.displayMultiplier = state.crashAt;
  ui.waitTimer.textContent = "Resetting...";
  if (!alreadyAnimatedThisRound && Number.isFinite(state.planeDrawX) && Number.isFinite(state.planeDrawY)) {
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
  if (!alreadyAnimatedThisRound) {
    animateCrashImpact();
    playSfx("crash");
  }

  if (!alreadyAnimatedThisRound) addCrashHistory(state.crashAt);
  flushFakeFeed(200);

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
  const targetFrameMs = safeModeProfile
    ? (1000 / 16)
    : (lowPowerProfile ? 1000 / 18 : (isNativeAppRuntime ? 1000 / 36 : (isMobileViewport() ? 1000 / 24 : 1000 / 50)));
  const uiIntervalMs = safeModeProfile ? UI_UPDATE_INTERVAL_SAFE_MS : UI_UPDATE_INTERVAL_MS;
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
    const syncAgeMs = Date.now() - lastRoundSyncAt;
    const syncHealthy = Number.isFinite(syncAgeMs) && syncAgeMs <= 2600;

    if (!syncHealthy) {
      ui.centerWait.style.display = "block";
      ui.centerWait.textContent = "Live sync paused";
      if (ui.message) {
        ui.message.innerHTML = '<span class="bad">Live sync paused. Reconnecting...</span>';
      }
      if (!roundSyncBusy) {
        syncRiskPauseState().catch(() => {});
      }
    } else {
      ui.centerWait.style.display = "none";
      // Keep local flight motion smooth between live sync updates.
      state.elapsed += dt;
      const capClamp = Number.isFinite(Number(state.capTarget)) && Number(state.capTarget) > 1
        ? Number(state.capTarget)
        : Number.POSITIVE_INFINITY;
      const projectedMultiplier = Math.min(Math.exp(GROWTH_RATE * state.elapsed), capClamp);
      const authoritativeBase = Math.max(1, Number(state.serverMultiplier) || 1);
      const elapsedSinceSyncMs = Math.max(0, Date.now() - Number(lastRoundSyncAt || 0));
      const serverProjectedMultiplier = authoritativeBase > 1
        ? Math.min(
          capClamp,
          authoritativeBase * Math.exp(GROWTH_RATE * (elapsedSinceSyncMs / 1000))
        )
        : projectedMultiplier;
      state.multiplier = Math.min(Math.max(projectedMultiplier, serverProjectedMultiplier), capClamp);
      state.points.push({ x: state.elapsed, y: state.multiplier });

      if (CASHOUT_ENABLED) {
        const manualOverrideGraceMs = 1800;
        state.bets.forEach((bet, slot) => {
          if (!bet.placed || bet.cashedOut || !bet.autoEnabled) return;
          if ((Date.now() - Number(bet.manualCashoutRequestedAt || 0)) <= manualOverrideGraceMs) return;
          if (bet.autoAt <= state.multiplier) {
            cashOut(slot, bet.autoAt, "auto").catch(() => {});
          }
        });
      }
    }

    flushFakeFeed(Math.max(4, Math.floor(state.fake.roundPlayers / 110)));
  }

  if (state.status === "crashed") {
    ui.centerWait.style.display = "none";
  }

  // Keep multiplier text moving every frame (not only the slower full UI interval).
  renderLiveMultiplier();
  drawFlight(dt);
  if (ts - lastUiUpdateAt >= uiIntervalMs) {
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
      // Manual cashout must always take priority over auto cashout timing.
      bet.manualCashoutRequestedAt = Date.now();
      bet.autoEnabled = false;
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
  if (slotUi.sourceCash) {
    slotUi.sourceCash.addEventListener("change", () => {
      if (!slotUi.sourceCash.checked) return;
      state.bets[slot].fundSource = "cash";
      saveState();
    });
  }
  if (slotUi.sourceBonus) {
    slotUi.sourceBonus.addEventListener("change", () => {
      if (!slotUi.sourceBonus.checked) return;
      state.bets[slot].fundSource = "bonus";
      saveState();
    });
  }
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
  ui.depositAmount.addEventListener("input", () => {
    if (ui.accountDepositAmount && ui.accountDepositAmount.value !== ui.depositAmount.value) {
      ui.accountDepositAmount.value = ui.depositAmount.value;
    }
  });
  ui.depositAmount.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") handleDeposit();
  });
}
if (ui.accountDepositBtn) ui.accountDepositBtn.addEventListener("click", handleAccountPanelDeposit);
if (ui.accountDepositAmount) {
  ui.accountDepositAmount.addEventListener("input", () => {
    if (ui.depositAmount && ui.depositAmount.value !== ui.accountDepositAmount.value) {
      ui.depositAmount.value = ui.accountDepositAmount.value;
    }
  });
  ui.accountDepositAmount.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") handleAccountPanelDeposit();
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
if (ui.streakToggle) {
  ui.streakToggle.addEventListener("click", () => {
    if (isAccountRestricted()) {
      setStreakStatus("Streak center is unavailable while your account is under review.", "#ffd38f");
      return;
    }
    const next = !document.body.classList.contains("streak-open");
    setStreakOpen(next);
  });
}
if (ui.accountsOverlay) {
  ui.accountsOverlay.addEventListener("click", () => setAccountsOpen(false));
}
if (ui.accountsBackBtn) {
  ui.accountsBackBtn.addEventListener("click", () => setAccountsOpen(false));
}
if (ui.streakOverlay) {
  ui.streakOverlay.addEventListener("click", () => setStreakOpen(false));
}
if (ui.streakBackBtn) {
  ui.streakBackBtn.addEventListener("click", () => setStreakOpen(false));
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
document.addEventListener("pointerdown", handleOutsidePanelDismiss, { passive: true });
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape") closeOpenPanels();
});
if (ui.streakClaimBtn) {
  ui.streakClaimBtn.addEventListener("click", () => {
    claimDailyReward();
  });
}
if (ui.streakRedeemBtn) {
  ui.streakRedeemBtn.addEventListener("click", async () => {
    const val = String(ui.streakRedeemPoints?.value || "").trim();
    if (ui.growthRedeemPoints) ui.growthRedeemPoints.value = val;
    await redeemGrowthPoints();
  });
}
if (ui.streakRedeemPoints) {
  ui.streakRedeemPoints.addEventListener("keydown", async (ev) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      const val = String(ui.streakRedeemPoints?.value || "").trim();
      if (ui.growthRedeemPoints) ui.growthRedeemPoints.value = val;
      await redeemGrowthPoints();
    }
  });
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
if (ui.nativeNotificationEnableBtn) {
  ui.nativeNotificationEnableBtn.addEventListener("click", async () => {
    ui.nativeNotificationEnableBtn.disabled = true;
    setNativeNotificationStatus("Requesting notification permission...", "#9ad9ff");
    try {
      const plugin = await ensureNativeLocalNotificationsPermission({ request: true });
      if (!plugin) {
        writeNativeNotificationPromptState("declined");
        setNativeNotificationStatus("Permission not granted yet. Enable notifications in app settings to receive reminders.", "#ffcc8a");
      } else {
        writeNativeNotificationPromptState("granted");
        setNativeNotificationStatus("Notifications enabled. Scheduling reminders...", "#8df4ba");
        await scheduleNativeRetentionReminders(true);
        setNativeNotificationModalOpen(false);
      }
    } catch {
      setNativeNotificationStatus("Could not enable notifications right now. Try again.", "#ffb3b3");
    } finally {
      ui.nativeNotificationEnableBtn.disabled = false;
    }
  });
}
if (ui.nativeNotificationLaterBtn) {
  ui.nativeNotificationLaterBtn.addEventListener("click", () => {
    writeNativeNotificationPromptState("later");
    setNativeNotificationModalOpen(false);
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
if (ui.walletReferralCopyCodeBtn) {
  ui.walletReferralCopyCodeBtn.addEventListener("click", () => {
    handleCopyReferralCode();
  });
}
if (ui.growthCopyLinkBtn) {
  ui.growthCopyLinkBtn.addEventListener("click", () => {
    handleCopyReferralLink();
  });
}
if (ui.walletReferralCopyLinkBtn) {
  ui.walletReferralCopyLinkBtn.addEventListener("click", () => {
    handleCopyReferralLink();
  });
}
if (ui.growthShareBtn) {
  ui.growthShareBtn.addEventListener("click", () => {
    handleShareReferralNative();
  });
}
if (ui.walletReferralShareBtn) {
  ui.walletReferralShareBtn.addEventListener("click", () => {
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
if (ui.growthPromoterClaimBtn) {
  ui.growthPromoterClaimBtn.addEventListener("click", () => {
    claimPromoterRewards();
  });
}
if (ui.growthBonusClaimBtn) {
  ui.growthBonusClaimBtn.addEventListener("click", () => {
    openReferralClaimModal();
  });
}
if (ui.changePasswordBtn) {
  ui.changePasswordBtn.addEventListener("click", () => {
    handleChangePassword();
  });
}
if (ui.changePasswordConfirm) {
  ui.changePasswordConfirm.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      handleChangePassword();
    }
  });
}
if (ui.recoveryFileCloseBtn) {
  ui.recoveryFileCloseBtn.addEventListener("click", () => {
    if (!canCloseRecoveryFileModal()) {
      syncRecoveryFileConfirmUi();
      return;
    }
    setRecoveryFileModalOpen(false);
    if (pendingWelcomeAfterRecovery && isAuthenticated()) {
      pendingWelcomeAfterRecovery = false;
      setWelcomeOffersModalOpen(true);
    } else {
      flushPendingPromoterWelcome();
    }
  });
}
if (ui.recoveryFileConfirmCheck) {
  ui.recoveryFileConfirmCheck.addEventListener("change", () => {
    syncRecoveryFileConfirmUi();
  });
}
if (ui.recoveryFileRedownloadBtn) {
  ui.recoveryFileRedownloadBtn.addEventListener("click", () => {
    redownloadRecoveryFileFromModal();
  });
}
if (ui.recoveryFileModal) {
  ui.recoveryFileModal.addEventListener("click", (ev) => {
    if (ev.target === ui.recoveryFileModal) {
      if (!canCloseRecoveryFileModal()) {
        syncRecoveryFileConfirmUi();
        return;
      }
      setRecoveryFileModalOpen(false);
      if (pendingWelcomeAfterRecovery && isAuthenticated()) {
        pendingWelcomeAfterRecovery = false;
        setWelcomeOffersModalOpen(true);
      } else {
        flushPendingPromoterWelcome();
      }
    }
  });
}
if (ui.welcomeOffersCloseBtn) {
  ui.welcomeOffersCloseBtn.addEventListener("click", () => {
    if (isWelcomeOffersLocked()) return;
    setWelcomeOffersModalOpen(false);
    maybeShowSupportBonusAfterWelcome();
    flushPendingPromoterWelcome();
  });
}
if (ui.welcomeOffersModal) {
  ui.welcomeOffersModal.addEventListener("click", (ev) => {
    if (ev.target === ui.welcomeOffersModal && !isWelcomeOffersLocked()) {
      setWelcomeOffersModalOpen(false);
      maybeShowSupportBonusAfterWelcome();
      flushPendingPromoterWelcome();
    }
  });
}
if (ui.supportBonusCloseBtn) {
  ui.supportBonusCloseBtn.addEventListener("click", () => {
    setSupportBonusModalOpen(false);
    flushPendingPromoterWelcome();
  });
}
if (ui.supportBonusModal) {
  ui.supportBonusModal.addEventListener("click", (ev) => {
    if (ev.target === ui.supportBonusModal) {
      setSupportBonusModalOpen(false);
      flushPendingPromoterWelcome();
    }
  });
}
if (ui.promoterWelcomeCloseBtn) {
  ui.promoterWelcomeCloseBtn.addEventListener("click", () => {
    setPromoterWelcomeModalOpen(false);
    setAccountsOpen(true);
  });
}
if (ui.promoterWelcomeModal) {
  ui.promoterWelcomeModal.addEventListener("click", (ev) => {
    if (ev.target === ui.promoterWelcomeModal) setPromoterWelcomeModalOpen(false);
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
    if (appUpdateInfo?.forceUpdate) {
      writePendingNativeUpdate({
        versionCode: Number(appUpdateInfo?.versionCode || 0),
        versionName: String(appUpdateInfo?.versionName || ""),
        phase: "downloading",
        startedAt: Date.now(),
      });
    }
    installNativeAppUpdateNow().catch(() => {});
  });
}
if (ui.appUpdateModal) {
  ui.appUpdateModal.addEventListener("click", (ev) => {
    if (ev.target === ui.appUpdateModal && !appUpdateInfo?.forceUpdate) setAppUpdateModalOpen(false);
  });
}
if (ui.webUpdateDismiss) {
  ui.webUpdateDismiss.addEventListener("click", () => {
    setWebUpdateBanner(false);
  });
}
if (ui.webUpdateReload) {
  ui.webUpdateReload.addEventListener("click", () => {
    if (swRegistrationRef?.waiting) {
      setWebUpdateBanner(true, "Applying update...");
      swRegistrationRef.waiting.postMessage({ type: "SKIP_WAITING" });
      return;
    }
    window.location.reload();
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
if (ui.maintenanceSendBtn) {
  ui.maintenanceSendBtn.addEventListener("click", () => {
    handleMaintenanceSupportSubmit();
  });
}
if (ui.maintenanceMessage) {
  ui.maintenanceMessage.addEventListener("keydown", (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
      ev.preventDefault();
      handleMaintenanceSupportSubmit();
    }
  });
}
if (ui.feedbackScreenshot) {
  ui.feedbackScreenshot.addEventListener("change", () => {
    const file = ui.feedbackScreenshot?.files?.[0];
    if (!file) {
      clearFeedbackScreenshotSelection();
      return;
    }
    const mime = String(file.type || "").toLowerCase();
    if (!mime.startsWith("image/") && !mime.startsWith("video/")) {
      clearFeedbackScreenshotSelection();
      if (ui.feedbackStatus) ui.feedbackStatus.textContent = "Attachment must be an image or video file.";
      return;
    }
    setFeedbackScreenshotPreview(file);
    if (ui.feedbackStatus) ui.feedbackStatus.textContent = "Attachment added. You can now send feedback.";
  });
}
if (ui.feedbackScreenshotClearBtn) {
  ui.feedbackScreenshotClearBtn.addEventListener("click", () => {
    clearFeedbackScreenshotSelection();
    if (ui.feedbackStatus) ui.feedbackStatus.textContent = "Attachment removed.";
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
if (ui.withdrawalsRefreshBtn) {
  ui.withdrawalsRefreshBtn.addEventListener("click", () => {
    loadWithdrawalsHistory().catch(() => {});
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
  syncWalletPanelPlacement();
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
  if (document.body.classList.contains("welcome-offers-open")) {
    if (!isWelcomeOffersLocked()) {
      setWelcomeOffersModalOpen(false);
      maybeShowSupportBonusAfterWelcome();
    }
    return;
  }
  if (document.body.classList.contains("support-bonus-open")) {
    setSupportBonusModalOpen(false);
    flushPendingPromoterWelcome();
    return;
  }
  if (document.body.classList.contains("promoter-welcome-open")) {
    setPromoterWelcomeModalOpen(false);
    return;
  }
  if (document.body.classList.contains("recovery-file-open")) {
    if (!canCloseRecoveryFileModal()) {
      syncRecoveryFileConfirmUi();
      return;
    }
    setRecoveryFileModalOpen(false);
    if (pendingWelcomeAfterRecovery && isAuthenticated()) {
      pendingWelcomeAfterRecovery = false;
      setWelcomeOffersModalOpen(true);
    }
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
  if (isAuthenticated()) {
    document.body.classList.remove("login-open");
  } else {
    document.body.classList.add("login-open");
    if (ui.loginPhone) ui.loginPhone.focus();
  }
  setAccountsOpen(false);
  setMobileBalanceOpen(false);
  setNotificationsOpen(false);
});
window.addEventListener("beforeunload", () => {
  saveState({ immediate: true });
  clearWelcomeOffersCountdown();
  if (rafId) cancelAnimationFrame(rafId);
  if (riskSyncTimer) clearTimeout(riskSyncTimer);
  clearDepositStatusPoll();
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
  updateInstallCta("Update ready. Download latest APK for the best performance.", "#8df4ba");
});
window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  refreshInstallButtonState();
  updateInstallCta("App installed successfully.", "#8df4ba");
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
    const creating = authMode === "create";
    const resetting = authMode === "reset";

    if (!normalizedPhone) {
      setLoginStatus("Enter a valid phone number (07... or 2547...).", "#ffb3b3");
      if (ui.loginPhone) ui.loginPhone.focus();
      return;
    }
    if (!password) {
      setLoginStatus("Password is required.", "#ffb3b3");
      if (ui.loginPassword) ui.loginPassword.focus();
      return;
    }
    if ((creating || resetting) && password.length < USER_PASSWORD_MIN_LEN) {
      setLoginStatus(`Password must be at least ${USER_PASSWORD_MIN_LEN} characters.`, "#ffb3b3");
      if (ui.loginPassword) ui.loginPassword.focus();
      return;
    }
    if (creating || resetting) {
      const confirmPassword = String(ui.loginConfirmPassword?.value || "").trim();
      if (confirmPassword !== password) {
        setLoginStatus("Passwords do not match.", "#ffb3b3");
        if (ui.loginConfirmPassword) ui.loginConfirmPassword.focus();
        return;
      }
    }
    clearLoginLockCountdown();
    if (ui.loginBtn) ui.loginBtn.disabled = true;
    setLoginStatus(
      creating
        ? "Creating account..."
        : resetting
          ? "Resetting password..."
          : "Signing in...",
      "#9ad9ff"
    );

    let accountCreatedNow = false;
    let keepLoginButtonDisabled = false;
    try {
      if (creating) {
        const referralCode = String(ui.loginReferralCode?.value || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
        const promoCode = String(ui.loginPromoCode?.value || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 24);
        const signupResult = await apiJson("/api/auth/signup", {
          method: "POST",
          body: {
            phone: normalizedPhone,
            password,
            referralCode: referralCode || undefined,
            promoCode: promoCode || undefined,
          },
        });
        accountCreatedNow = true;
        const recoveryPin = String(signupResult?.recovery?.pin || "").replace(/\D/g, "");
        pendingRecoveryBackupPhone = normalizedPhone;
        pendingRecoveryBackupPin = recoveryPin;
        const downloaded = downloadRecoveryPinBackup(normalizedPhone, recoveryPin);
        lastRecoveryBackupDownloaded = downloaded;
        pendingWelcomeAfterRecovery = true;
        pendingSupportBonusAfterWelcome = true;
        setRecoveryFileModalOpen(true, normalizedPhone, downloaded);
        if (!downloaded) {
          setLoginStatus("Account created. Recovery backup did not auto-download. Save it now.", "#ffb3b3");
        } else {
          setLoginStatus("Account created. Recovery backup downloaded. Keep it safe.", "#8df4ba");
        }
      } else if (resetting) {
        const otpCode = String(ui.loginRecoveryPin?.value || "").replace(/\D/g, "");
        if (!otpCode) {
          await apiJson("/api/auth/password-reset", {
            method: "POST",
            body: {
              phone: normalizedPhone,
            },
          });
          setLoginStatus("OTP sent. Enter the 6-digit code and submit again.", "#8df4ba");
          if (ui.loginRecoveryPin) ui.loginRecoveryPin.focus();
          return;
        }
        if (!/^\d{6}$/.test(otpCode)) {
          setLoginStatus("Enter the 6-digit OTP code.", "#ffb3b3");
          if (ui.loginRecoveryPin) ui.loginRecoveryPin.focus();
          return;
        }
        await apiJson("/api/auth/password-reset/confirm", {
          method: "POST",
          body: {
            phone: normalizedPhone,
            password,
            otp: otpCode,
          },
        });
        setAuthMode("login");
        if (ui.loginPassword) ui.loginPassword.value = "";
        if (ui.loginConfirmPassword) ui.loginConfirmPassword.value = "";
        if (ui.loginRecoveryPin) ui.loginRecoveryPin.value = "";
        setLoginStatus("Password reset complete. Login with your new password.", "#8df4ba");
        return;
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
      if (accountCreatedNow && !pendingWelcomeAfterRecovery) {
        pendingSupportBonusAfterWelcome = true;
        setWelcomeOffersModalOpen(true);
      }
    } catch (err) {
      const payload = err?.payload && typeof err.payload === "object" ? err.payload : null;
      const retryAfterSecRaw = Number(payload?.retryAfterSec || 0);
      const retryAfterSec = Number.isFinite(retryAfterSecRaw) ? Math.max(0, Math.ceil(retryAfterSecRaw)) : 0;
      const attemptsRemainingRaw = Number(payload?.attemptsRemaining);
      const maxAttemptsRaw = Number(payload?.maxAttempts || 0);
      const attemptsRemaining = Number.isFinite(attemptsRemainingRaw)
        ? Math.max(0, Math.floor(attemptsRemainingRaw))
        : null;
      const maxAttempts = Number.isFinite(maxAttemptsRaw) && maxAttemptsRaw > 0
        ? Math.floor(maxAttemptsRaw)
        : null;
      const locked = Boolean(payload?.locked) || retryAfterSec > 0 || Number(err?.status) === 429;
      if (locked && retryAfterSec > 0) {
        const lockPrefix = maxAttempts
          ? `Too many attempts (${maxAttempts}).`
          : "Too many attempts.";
        keepLoginButtonDisabled = true;
        startLoginLockCountdown(retryAfterSec, lockPrefix);
      } else if (attemptsRemaining !== null && maxAttempts !== null) {
        const noun = attemptsRemaining === 1 ? "trial" : "trials";
        setLoginStatus(`Invalid phone or password. ${attemptsRemaining} ${noun} left.`, "#ffb3b3");
      } else {
        setLoginStatus(err.message || "Authentication failed.", "#ffb3b3");
      }
    } finally {
      if (ui.loginBtn && !keepLoginButtonDisabled) ui.loginBtn.disabled = false;
    }
  });
}

if (ui.authModeToggle) {
  ui.authModeToggle.addEventListener("click", () => {
    const nextMode = authMode === "login" ? "create" : "login";
    setAuthMode(nextMode);
    setLoginStatus(
      nextMode === "create"
        ? `Create a new account. Password must be at least ${USER_PASSWORD_MIN_LEN} characters.`
        : "Enter phone number and password to sign in."
    );
    if (ui.loginPassword) ui.loginPassword.value = "";
    if (ui.loginConfirmPassword) ui.loginConfirmPassword.value = "";
    if (ui.loginReferralCode && !(nextMode === "create" && getReferralCodeFromUrl())) ui.loginReferralCode.value = "";
    if (ui.loginPromoCode) ui.loginPromoCode.value = "";
  });
}

if (ui.forgotPasswordBtn) {
  ui.forgotPasswordBtn.addEventListener("click", () => {
    setAuthMode("reset");
    setLoginStatus(
      `Reset with phone + 6-digit OTP. Submit once to request the code, then submit again to finish the reset.`,
      "#9ad9ff"
    );
    if (ui.loginPassword) ui.loginPassword.value = "";
    if (ui.loginConfirmPassword) ui.loginConfirmPassword.value = "";
    if (ui.loginPassword) ui.loginPassword.focus();
  });
}

if (ui.logoutBtn) {
  ui.logoutBtn.addEventListener("click", logoutUser);
}

setAuthMode("login");
setChangePasswordStatus("Use a strong password with 6 or more characters.");
renderGrowthProfile();
refreshInstallButtonState();
setBootSplashVisible(true);
setBootStatus("Loading secure session...");
updateConnectivityState();
refreshApkDownloadLink().catch(() => {});
forceWebServiceWorkerReset().catch(() => {});
registerPwaServiceWorker().then((ok) => {
  if (!ok) return;
  if (!deferredInstallPrompt) {
    updateInstallCta("Download APK for smoother performance and faster repeat visits.", "#9ad9ff");
  }
});

(async () => {
  const bootStart = Date.now();
  try {
    await syncMaintenanceStatusPassive();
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
    // Fallback to login prompt below.
  } finally {
    if (!gameStarted) {
      state.currentUser = null;
      state.growth = null;
      setAuthState(false);
      setAuthMode("login");
      setLoginStatus("Login required to continue.", "#9ad9ff");
      document.body.classList.add("login-open");
    }
    if (!gameStarted) {
      startGameIfNeeded();
    }
    const minBootMs = 650;
    const remaining = Math.max(0, minBootMs - (Date.now() - bootStart));
    setTimeout(() => {
      setBootSplashVisible(false);
      updateConnectivityState();
    }, remaining);
  }
})();
