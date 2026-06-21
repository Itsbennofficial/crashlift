const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const Busboy = require("busboy");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const PORT = Number(process.env.PORT) || 8080;
const ADMIN_PORT = Number(process.env.ADMIN_PORT) || 8081;
const HTTPS_PORT = Number(process.env.HTTPS_PORT) || 8443;
const ADMIN_HTTPS_PORT = Number(process.env.ADMIN_HTTPS_PORT) || 8444;
const ROOT = __dirname;

const DB_HOST = process.env.DB_HOST || "localhost";
const DB_PORT = Number(process.env.DB_PORT) || 3306;
const DB_USER = process.env.DB_USER || "aviator_app";
const DB_PASSWORD = process.env.DB_PASSWORD || "";
const DB_NAME = process.env.DB_NAME || "aviator_db";
const DB_SOCKET = process.env.DB_SOCKET || "";

const STARTING_HOUSE_BANKROLL = 25;
const HOUSE_BANKROLL_FLOOR = 0;
const TARGET_MARGIN = Number(process.env.TARGET_MARGIN) || 0.15;
const RESERVE_RATIO = Number(process.env.RESERVE_RATIO) || 0;
const ROUND_LIABILITY_RATIO = Number(process.env.ROUND_LIABILITY_RATIO) || 0.2;
const SINGLE_BET_RATIO = Number(process.env.SINGLE_BET_RATIO) || 0.05;
const USER_ROUND_MULTIPLIER = Number(process.env.USER_ROUND_MULTIPLIER) || 3;
const RISK_MARGIN_FLOOR_PERCENT = Number(process.env.RISK_MARGIN_FLOOR_PERCENT) || 5;
const RISK_LIQUIDITY_FLOOR_KES = Number(process.env.RISK_LIQUIDITY_FLOOR_KES)
  || Math.max(50, round2(STARTING_HOUSE_BANKROLL * 0.12));
const RISK_DAILY_MAX_LOSS_KES = Number(process.env.RISK_DAILY_MAX_LOSS_KES)
  || Math.max(100, round2(STARTING_HOUSE_BANKROLL * 0.25));
const RISK_MARGIN_MIN_WAGERED_KES = Number(process.env.RISK_MARGIN_MIN_WAGERED_KES) || 5000;

const JWT_SECRET = process.env.JWT_SECRET || "";
const JWT_EXPIRES = process.env.JWT_EXPIRES || "3650d";
const AUTH_COOKIE_MAX_AGE_DAYS = Math.max(1, Number(process.env.AUTH_COOKIE_MAX_AGE_DAYS) || 3650);
const AUTH_COOKIE_MAX_AGE_SECONDS = Math.floor(AUTH_COOKIE_MAX_AGE_DAYS * 24 * 60 * 60);
const AUTH_COOKIE = "aviator_token";
const USER_DEVICE_COOKIE = process.env.USER_DEVICE_COOKIE || "aviator_device";
const USER_PASSWORD_MIN_LEN = 6;
const USER_PASSWORD_POLICY_VERSION = 2;
const USER_RECOVERY_PIN_LEN = 6;

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const ADMIN_WITHDRAW_LOCKED_PHONE_RAW = String(process.env.ADMIN_WITHDRAW_LOCKED_PHONE || "").trim();
const INVESTOR_PORTAL_HOSTS = (process.env.INVESTOR_PORTAL_HOSTS || "investors.crashlift.com")
  .split(",")
  .map((value) => String(value || "").trim().toLowerCase())
  .filter(Boolean);
const INVESTOR_ADMIN_PHONE_RAW = String(process.env.INVESTOR_ADMIN_PHONE || "").trim();
const INVESTOR_ADMIN_DISPLAY_NAME = String(process.env.INVESTOR_ADMIN_DISPLAY_NAME || "CrashLift Owner").trim() || "CrashLift Owner";
const INVESTOR_ADMIN_PASSCODE_HASH = String(
  process.env.INVESTOR_ADMIN_PASSCODE_HASH
  || "$2b$12$in30Mcl9g504SKri8GEUPurBYiM/rziVl3JKPASZKEXaoe4lAp14C"
).trim();
const INVESTOR_TOTAL_SHARES = Math.max(1, Math.floor(Number(process.env.INVESTOR_TOTAL_SHARES) || 1000));
const INVESTOR_PROJECT_VALUATION_KES = Math.max(0, round2(Number(process.env.INVESTOR_PROJECT_VALUATION_KES) || 360000));
const INVESTOR_SHARE_PRICE_KES = round2(INVESTOR_PROJECT_VALUATION_KES / INVESTOR_TOTAL_SHARES);
const INVESTOR_VALUATION_MULTIPLIER = 360;
const INVESTOR_UI_BUILD_TAG = String(process.env.INVESTOR_UI_BUILD_TAG || "20260406l").trim() || "20260406l";
const INVESTOR_AUTH_COOKIE = process.env.INVESTOR_AUTH_COOKIE || "crashlift_investor_token";
const INVESTOR_SESSION_TTL_MS = Math.max(30 * 60 * 1000, Number(process.env.INVESTOR_SESSION_TTL_MS) || 30 * 24 * 60 * 60 * 1000);
const INVESTOR_LOGIN_MAX_FAILURES = Math.max(1, Number(process.env.INVESTOR_LOGIN_MAX_FAILURES) || 5);
const INVESTOR_LOGIN_LOCK_MS = Math.max(60_000, Number(process.env.INVESTOR_LOGIN_LOCK_MS) || 10 * 60 * 1000);
const INVESTOR_LOGIN_WINDOW_MS = Math.max(60_000, Number(process.env.INVESTOR_LOGIN_WINDOW_MS) || 15 * 60 * 1000);
const WITHDRAW_REQUEST_SOURCE_INVESTOR_PORTAL = "investor_portal";
const INVESTOR_SYNC_INTERVAL_MS = Math.max(2_000, Number(process.env.INVESTOR_SYNC_INTERVAL_MS) || 5_000);
const ADMIN_COMBINED_WITHDRAW_COOLDOWN_MS = Math.max(0, Number(process.env.ADMIN_COMBINED_WITHDRAW_COOLDOWN_MS) || 45_000);
const WITHDRAW_REQUEST_SOURCE_USER_WALLET = "user_wallet";
const WITHDRAW_REQUEST_SOURCE_ADMIN_LOCKED_WALLET = "admin_locked_wallet";
const ADMIN_MAX_FAILURES = Math.max(0, Number(process.env.ADMIN_MAX_FAILURES ?? 0));
const ADMIN_LOCK_MS = Number(process.env.ADMIN_LOCK_MS) || 10 * 60 * 1000;
const ADMIN_WINDOW_MS = Number(process.env.ADMIN_WINDOW_MS) || 15 * 60 * 1000;
const ADMIN_AUTH_COOKIE = process.env.ADMIN_AUTH_COOKIE || "aviator_admin_token";
const ADMIN_SESSION_TTL_MS = Math.max(5 * 60 * 1000, Number(process.env.ADMIN_SESSION_TTL_MS) || 12 * 60 * 60 * 1000);
const ADMIN_QUEUE_AUTH_COOKIE = process.env.ADMIN_QUEUE_AUTH_COOKIE || "aviator_queue_token";
const ADMIN_QUEUE_SESSION_TTL_MS = Math.max(30 * 60 * 1000, Number(process.env.ADMIN_QUEUE_SESSION_TTL_MS) || 30 * 24 * 60 * 60 * 1000);
const ADMIN_QUEUE_MAX_FAILURES = Math.max(0, Number(process.env.ADMIN_QUEUE_MAX_FAILURES ?? 0));
const ADMIN_QUEUE_LOCK_MS = Number(process.env.ADMIN_QUEUE_LOCK_MS) || 10 * 60 * 1000;
const ADMIN_QUEUE_WINDOW_MS = Number(process.env.ADMIN_QUEUE_WINDOW_MS) || 15 * 60 * 1000;
const ADMIN_IP_ALLOWLIST = (process.env.ADMIN_IP_ALLOWLIST || "")
  .split(",")
  .map((x) => x.trim())
  .filter(Boolean);
const ADMIN_ENTRY_PATH_RAW = String(process.env.ADMIN_ENTRY_PATH || "").trim();
const ADMIN_QUEUE_ENTRY_PATH_RAW = String(process.env.ADMIN_QUEUE_ENTRY_PATH || "").trim();
const ADMIN_QUEUE_USERNAME = String(process.env.ADMIN_QUEUE_USERNAME || "queue").trim() || "queue";
const ADMIN_QUEUE_PASSWORD = String(process.env.ADMIN_QUEUE_PASSWORD || "").trim();
function resolveEntryPath(raw, fallback) {
  let candidate = String(raw || "").trim() || String(fallback || "").trim();
  if (!candidate.startsWith("/")) candidate = `/${candidate}`;
  candidate = candidate.replace(/\/+$/, "");
  if (!/^\/[A-Za-z0-9._~-]{4,80}$/.test(candidate)) {
    throw new Error("Invalid admin entry path. Use a single path segment like /control-desk.");
  }
  return candidate;
}
const ADMIN_ENTRY_PATH = resolveEntryPath(ADMIN_ENTRY_PATH_RAW, "/control-desk");
const ADMIN_QUEUE_ENTRY_PATH = resolveEntryPath(ADMIN_QUEUE_ENTRY_PATH_RAW, "/queue-desk");
if (ADMIN_ENTRY_PATH === ADMIN_QUEUE_ENTRY_PATH) {
  throw new Error("ADMIN_QUEUE_ENTRY_PATH must be different from ADMIN_ENTRY_PATH.");
}
const OPENSMS_BASE_URL = String(process.env.OPENSMS_BASE_URL || "https://www.opensms.co.ke/api/v3").trim().replace(/\/+$/, "");
const OPENSMS_HTTP_URL = String(process.env.OPENSMS_HTTP_URL || "").trim();
const OPENSMS_API_TOKEN = String(process.env.OPENSMS_API_TOKEN || "").trim();
const OPENSMS_SENDER_ID = String(process.env.OPENSMS_SENDER_ID || "").trim();
const OPENSMS_SMS_PREFIX = String(process.env.OPENSMS_SMS_PREFIX || "CrashLift Agencies").trim() || "CrashLift Agencies";
const PASSWORD_RESET_OTP_LEN = 6;
const PASSWORD_RESET_OTP_TTL_MS = Math.max(60_000, Number(process.env.PASSWORD_RESET_OTP_TTL_MS) || 10 * 60 * 1000);
const USER_LOGIN_MAX_FAILURES = Math.max(1, Number(process.env.USER_LOGIN_MAX_FAILURES) || 5);
const USER_LOGIN_LOCK_MS = Math.max(60_000, Number(process.env.USER_LOGIN_LOCK_MS) || 5 * 60 * 1000);
const USER_LOGIN_WINDOW_MS = Math.max(60_000, Number(process.env.USER_LOGIN_WINDOW_MS) || 15 * 60 * 1000);

const FORCE_HTTPS = String(process.env.FORCE_HTTPS || "").toLowerCase() === "true"
  || String(process.env.FORCE_HTTPS || "") === "1";
const TLS_KEY_PATH = process.env.TLS_KEY_PATH || "";
const TLS_CERT_PATH = process.env.TLS_CERT_PATH || "";
const TLS_CA_PATH = process.env.TLS_CA_PATH || "";

const WAITING_MS = 8000;
const BET_FINALIZE_MS = Number(process.env.BET_FINALIZE_MS) || 350;
const CRASH_PAUSE_MS = 2200;
const GROWTH_RATE = 0.085;
const MIN_STAKE_KES = 5;
const MIN_DEPOSIT_KES = 30;
const MAX_DEPOSIT_KES = Math.max(MIN_DEPOSIT_KES, Number(process.env.MAX_DEPOSIT_KES) || 1000);
const MIN_WITHDRAW_KES = Math.max(0, Number(process.env.MIN_WITHDRAW_KES) || 70);
const INVESTOR_MIN_WITHDRAW_KES = 150;
const WITHDRAW_TAX_RATE = clamp(Number(process.env.WITHDRAW_TAX_RATE) || 0, 0, 0.5);
const DEPOSIT_PLATFORM_FEE_RATE = clamp(Number(process.env.DEPOSIT_PLATFORM_FEE_RATE) || 0.055, 0, 0.35);
const DEPOSIT_PROMOTER_SHARE_RATE = clamp(Number(process.env.DEPOSIT_PROMOTER_SHARE_RATE) || 0.02, 0, DEPOSIT_PLATFORM_FEE_RATE);
const PROMOTER_FIRST_REWARD_RATE = clamp(
  Number(process.env.PROMOTER_FIRST_REWARD_RATE) || 0.02,
  0,
  DEPOSIT_PLATFORM_FEE_RATE
);
const PROMOTER_FIRST_REWARD_MAX_DEPOSITS = Math.max(
  1,
  Math.floor(Number(process.env.PROMOTER_FIRST_REWARD_MAX_DEPOSITS) || 5)
);
const PROMOTER_STANDARD_REWARD_RATE = clamp(
  Number(process.env.PROMOTER_STANDARD_REWARD_RATE) || 0.015,
  0,
  DEPOSIT_PLATFORM_FEE_RATE
);
const PROMOTER_TOP_REWARD_RATE = clamp(
  Number(process.env.PROMOTER_TOP_REWARD_RATE) || 0.02,
  0,
  DEPOSIT_PLATFORM_FEE_RATE
);
const PROMOTER_OWNER_MIN_SHARE_RATE = clamp(
  Number(process.env.PROMOTER_OWNER_MIN_SHARE_RATE) || 0.035,
  0,
  DEPOSIT_PLATFORM_FEE_RATE
);
const PROMOTER_AUTO_TIER_ENABLED = String(process.env.PROMOTER_AUTO_TIER_ENABLED || "true").toLowerCase() !== "false";
const PROMOTER_TOP_TIER_MIN_REFERRALS_30D = Math.max(
  1,
  Math.floor(Number(process.env.PROMOTER_TOP_TIER_MIN_REFERRALS_30D) || 10)
);
const PROMOTER_TOP_TIER_MIN_VOLUME_30D = Math.max(
  0,
  round2(Number(process.env.PROMOTER_TOP_TIER_MIN_VOLUME_30D) || 25000)
);
const PROMOTER_TOP_TIER_MIN_REWARDED_DEPOSITS_30D = Math.max(
  1,
  Math.floor(Number(process.env.PROMOTER_TOP_TIER_MIN_REWARDED_DEPOSITS_30D) || 15)
);
const PROMOTER_TIER_REVIEW_INTERVAL_MINUTES = Math.max(
  5,
  Math.floor(Number(process.env.PROMOTER_TIER_REVIEW_INTERVAL_MINUTES) || 30)
);
const PROMOTER_HOLD_MINUTES_STANDARD = Math.max(
  0,
  Math.floor(Number(process.env.PROMOTER_HOLD_MINUTES_STANDARD) || 120)
);
const PROMOTER_HOLD_MINUTES_TOP = Math.max(
  0,
  Math.floor(Number(process.env.PROMOTER_HOLD_MINUTES_TOP) || 45)
);
const PROMOTER_CLAIM_MIN_KES = Math.max(0, round2(Number(process.env.PROMOTER_CLAIM_MIN_KES) || 10));
const PROFIT_PROTECTION_RATIO = clamp(Number(process.env.PROFIT_PROTECTION_RATIO) || 0.24, 0, 0.95);
const BONUS_WAGER_MULTIPLIER = Math.max(1, Number(process.env.BONUS_WAGER_MULTIPLIER) || 3);
const BONUS_EXPIRY_DAYS = Math.max(1, Number(process.env.BONUS_EXPIRY_DAYS) || 30);
const REFERRAL_DEPOSIT_BONUS_ENABLED = String(process.env.REFERRAL_DEPOSIT_BONUS_ENABLED || "true").toLowerCase() !== "false";
const REFERRAL_DEPOSIT_BONUS_RATE = clamp(Number(process.env.REFERRAL_DEPOSIT_BONUS_RATE) || 0.10, 0, 1);
const REFERRAL_DEPOSIT_BONUS_MAX_DEPOSITS = Math.max(1, Number(process.env.REFERRAL_DEPOSIT_BONUS_MAX_DEPOSITS) || 10);
const REFERRAL_DEPOSIT_BONUS_STREAK_POINTS = Math.max(0, Number(process.env.REFERRAL_DEPOSIT_BONUS_STREAK_POINTS) || 5);
const PROMO_FIRST_DEPOSIT_BONUS_RATE = clamp(Number(process.env.PROMO_FIRST_DEPOSIT_BONUS_RATE) || 0.10, 0, 1);
const FIRST_DEPOSIT_BONUS_CAMPAIGN_START_AT_MS = (() => {
  const fallback = Date.parse("2026-04-01T19:39:19+03:00");
  const candidate = Date.parse(String(process.env.FIRST_DEPOSIT_BONUS_CAMPAIGN_START_AT || "2026-04-01T19:39:19+03:00"));
  return Number.isFinite(candidate) ? candidate : fallback;
})();
const FIRST_DEPOSIT_BONUS_CAMPAIGN_RATE = clamp(Number(process.env.FIRST_DEPOSIT_BONUS_CAMPAIGN_RATE) || 0.50, 0, 1);
const FIRST_DEPOSIT_BONUS_CAMPAIGN_END_AT_MS = (() => {
  const fallback = Date.parse("2026-04-04T00:00:00+03:00");
  const candidate = Date.parse(String(process.env.FIRST_DEPOSIT_BONUS_CAMPAIGN_END_AT || "2026-04-04T00:00:00+03:00"));
  return Number.isFinite(candidate) ? candidate : fallback;
})();
const PROMOTER_QUALIFIED_LADDER_MAX_REFERRALS = Math.max(
  1,
  Math.floor(Number(process.env.PROMOTER_QUALIFIED_LADDER_MAX_REFERRALS) || 250)
);
const PROMOTER_SECOND_LEVEL_REWARD_RATE = clamp(
  Number(process.env.PROMOTER_SECOND_LEVEL_REWARD_RATE) || 0.01,
  0,
  1
);
const PROMOTER_LADDER_REWARD_PER_STEP_KES = Math.max(
  0,
  round2(Number(process.env.PROMOTER_LADDER_REWARD_PER_STEP_KES) || 10)
);
const PROMOTER_LADDER_STEP_DEPOSIT_KES = Math.max(
  1,
  round2(Number(process.env.PROMOTER_LADDER_STEP_DEPOSIT_KES) || 100)
);
const PROMOTER_REWARD_MAX_DEPOSITS_PER_USER = Math.max(1, Number(process.env.PROMOTER_REWARD_MAX_DEPOSITS_PER_USER) || PROMOTER_FIRST_REWARD_MAX_DEPOSITS);
const OWNER_INCOME_SWEEP_INTERVAL_MS = 10 * 60 * 1000;
const OWNER_INCOME_SWEEP_RATE = 0.06;
const GROWTH_DAILY_BASE_POINTS = 5;
const GROWTH_DAILY_MAX_POINTS = 20;
const GROWTH_FIRST_BET_DAILY_POINTS = 2;
const GROWTH_FIRST_DEPOSIT_DAILY_POINTS = 4;
const GROWTH_REFERRAL_REFERRER_POINTS = 12;
const GROWTH_REFERRAL_REFEREE_POINTS = 8;
const GROWTH_REFERRAL_QUALIFY_MIN_DEPOSIT = 50;
const GROWTH_REDEEM_POINTS_PER_KES = Math.max(1, Number(process.env.GROWTH_REDEEM_POINTS_PER_KES) || 5);
const GROWTH_REDEEM_MIN_POINTS = Math.max(GROWTH_REDEEM_POINTS_PER_KES, Number(process.env.GROWTH_REDEEM_MIN_POINTS) || 50);
const ADAPTIVE_MARGIN_ENABLED = String(process.env.ADAPTIVE_MARGIN_ENABLED || "true").toLowerCase() !== "false";
const ADAPTIVE_MARGIN_WINDOW_MINUTES = Math.max(5, Number(process.env.ADAPTIVE_MARGIN_WINDOW_MINUTES) || 15);
const ADAPTIVE_MARGIN_MIN_WAGERED = Math.max(500, Number(process.env.ADAPTIVE_MARGIN_MIN_WAGERED) || 12000);
const ADAPTIVE_MARGIN_TARGET_MIN = clamp(Number(process.env.ADAPTIVE_MARGIN_TARGET_MIN) || 0.05, 0.01, 0.4);
const ADAPTIVE_MARGIN_TARGET_MAX = clamp(Number(process.env.ADAPTIVE_MARGIN_TARGET_MAX) || 0.12, 0.02, 0.5);
const ADAPTIVE_MARGIN_DEADBAND = clamp(Number(process.env.ADAPTIVE_MARGIN_DEADBAND) || 0.015, 0, 0.12);
const ADAPTIVE_MARGIN_STRENGTH = clamp(Number(process.env.ADAPTIVE_MARGIN_STRENGTH) || 0.7, 0.05, 3);
const ADAPTIVE_CAP_MAX_TIGHTEN = clamp(Number(process.env.ADAPTIVE_CAP_MAX_TIGHTEN) || 0.08, 0.01, 0.35);
const ADAPTIVE_CAP_MAX_LOOSEN = clamp(Number(process.env.ADAPTIVE_CAP_MAX_LOOSEN) || 0.06, 0.01, 0.35);
const IDLE_REALISM_EARLY_CRASH_RATE = clamp(Number(process.env.IDLE_REALISM_EARLY_CRASH_RATE) || 0.24, 0, 0.33);
const IDLE_REALISM_EARLY_CRASH_MIN = clamp(Number(process.env.IDLE_REALISM_EARLY_CRASH_MIN) || 1.06, 1.01, 3);
const IDLE_REALISM_EARLY_CRASH_MAX = Math.max(
  IDLE_REALISM_EARLY_CRASH_MIN + 0.05,
  clamp(Number(process.env.IDLE_REALISM_EARLY_CRASH_MAX) || 1.85, 1.1, 4)
);
const IDLE_REALISM_EARLY_CRASH_RECENT_BLOCK = Math.max(1, Math.min(5, Number(process.env.IDLE_REALISM_EARLY_CRASH_RECENT_BLOCK) || 2));
const TX_TIMEOUT_MS = Math.max(2000, Number(process.env.TX_TIMEOUT_MS) || 8000);
const TX_LOCK_WAIT_SECONDS = Math.max(1, Math.min(10, Number(process.env.TX_LOCK_WAIT_SECONDS) || 3));
const ONLINE_WINDOW_MS = Math.max(20_000, Number(process.env.ONLINE_WINDOW_MS) || 90_000);
const ONLINE_STALE_MS = Math.max(ONLINE_WINDOW_MS * 4, 10 * 60 * 1000);
const ROUND_ENGINE_TICK_MS = Math.max(120, Number(process.env.ROUND_ENGINE_TICK_MS) || 200);
const OWNER_SWEEP_TICK_MS = Math.max(10_000, Number(process.env.OWNER_SWEEP_TICK_MS) || 60_000);
const PESAPAL_ENV = String(process.env.PESAPAL_ENV || "live").trim().toLowerCase();
const PESAPAL_BASE_URL = String(
  process.env.PESAPAL_BASE_URL
  || (PESAPAL_ENV === "sandbox" || PESAPAL_ENV === "test"
    ? "https://cybqa.pesapal.com/pesapalv3"
    : "https://pay.pesapal.com/v3")
).trim().replace(/\/+$/, "");
const PESAPAL_CONSUMER_KEY = String(process.env.PESAPAL_CONSUMER_KEY || "").trim();
const PESAPAL_CONSUMER_SECRET = String(process.env.PESAPAL_CONSUMER_SECRET || "").trim();
const PESAPAL_CALLBACK_URL = String(process.env.PESAPAL_CALLBACK_URL || "").trim();
const PESAPAL_IPN_URL = String(process.env.PESAPAL_IPN_URL || "").trim();
const PESAPAL_NOTIFICATION_ID = String(process.env.PESAPAL_NOTIFICATION_ID || "").trim();
const PESAPAL_IPN_METHOD = String(process.env.PESAPAL_IPN_METHOD || "GET").trim().toUpperCase() === "POST" ? "POST" : "GET";
const PESAPAL_CURRENCY = String(process.env.PESAPAL_CURRENCY || "KES").trim().toUpperCase();
const PESAPAL_TIMEOUT_MS = Math.max(4000, Number(process.env.PESAPAL_TIMEOUT_MS) || 15_000);
const PESAPAL_DEPOSIT_FEE_RATE = clamp(Number(process.env.PESAPAL_DEPOSIT_FEE_RATE) || 0, 0, 0.5);
const PESAPAL_DEPOSIT_FEE_FIXED = Math.max(0, round2(Number(process.env.PESAPAL_DEPOSIT_FEE_FIXED) || 0));
const PESAPAL_DEPOSIT_FEE_VAT_RATE = clamp(Number(process.env.PESAPAL_DEPOSIT_FEE_VAT_RATE) || 0, 0, 0.5);
const INTASEND_PUBLISHABLE_KEY = String(process.env.INTASEND_PUBLISHABLE_KEY || "").trim();
const INTASEND_SECRET_KEY = String(process.env.INTASEND_SECRET_KEY || "").trim();
const INTASEND_WALLET_ID = String(process.env.INTASEND_WALLET_ID || "").trim();
const INTASEND_TEST_MODE = String(process.env.INTASEND_TEST_MODE || "").trim().toLowerCase() === "true";
const INTASEND_PAYOUT_BASE_URL = String(
  process.env.INTASEND_PAYOUT_BASE_URL
  || (INTASEND_TEST_MODE ? "https://sandbox.intasend.com" : "https://payment.intasend.com")
).trim().replace(/\/+$/, "");
const INTASEND_PAYOUT_PROVIDER = String(process.env.INTASEND_PAYOUT_PROVIDER || "MPESA-B2C").trim().toUpperCase();
const INTASEND_PAYOUT_REQUIRES_APPROVAL = String(process.env.INTASEND_PAYOUT_REQUIRES_APPROVAL || "NO")
  .trim()
  .toUpperCase() === "YES";
const INTASEND_PAYOUT_TIMEOUT_MS = Math.max(3000, Number(process.env.INTASEND_PAYOUT_TIMEOUT_MS) || 15_000);
const WITHDRAW_PROVIDER_FEE_RATE = clamp(Number(process.env.WITHDRAW_PROVIDER_FEE_RATE) || 0, 0, 0.5);
const WITHDRAW_PROVIDER_FEE_FIXED = Math.max(0, round2(Number(process.env.WITHDRAW_PROVIDER_FEE_FIXED) || 0));
const WITHDRAW_BAND_FEE_PER_100 = Math.max(0, round2(Number(process.env.WITHDRAW_BAND_FEE_PER_100) || 10));
const WITHDRAW_OWNER_FEE_FIXED = Math.max(0, round2(Number(process.env.WITHDRAW_OWNER_FEE_FIXED) || 5));
const WITHDRAW_PAYOUT_MODE = String(process.env.WITHDRAW_PAYOUT_MODE || "manual").trim().toLowerCase();
const WITHDRAW_PAYOUT_WEBHOOK_URL = String(process.env.WITHDRAW_PAYOUT_WEBHOOK_URL || "").trim();
const WITHDRAW_PAYOUT_WEBHOOK_SECRET = String(process.env.WITHDRAW_PAYOUT_WEBHOOK_SECRET || "").trim();
const WITHDRAW_PAYOUT_WEBHOOK_TIMEOUT_MS = Math.max(2500, Number(process.env.WITHDRAW_PAYOUT_WEBHOOK_TIMEOUT_MS) || 12000);
const WITHDRAW_AUTO_REFUND_ENABLED = String(process.env.WITHDRAW_AUTO_REFUND_ENABLED || "false").trim().toLowerCase() === "true";
const WITHDRAW_QUEUE_TIMEOUT_MS = Math.max(60_000, Number(process.env.WITHDRAW_QUEUE_TIMEOUT_MS) || 20 * 60 * 1000);
const WITHDRAW_QUEUE_TICK_MS = Math.max(10_000, Number(process.env.WITHDRAW_QUEUE_TICK_MS) || 30_000);
const PENDING_DEPOSIT_SYNC_LIMIT = Math.max(1, Math.min(50, Number(process.env.PENDING_DEPOSIT_SYNC_LIMIT) || 20));
const PENDING_DEPOSIT_SYNC_TICK_MS = Math.max(
  15_000,
  Number(process.env.PENDING_DEPOSIT_SYNC_TICK_MS) || 45_000
);
const ORPHAN_WALLET_REPAIR_TICK_MS = Math.max(
  60_000,
  Number(process.env.ORPHAN_WALLET_REPAIR_TICK_MS) || 10 * 60 * 1000
);
const ACCOUNT_STATE_ACTIVE = "active";
const ACCOUNT_STATE_REVIEW = "review";
const ACCOUNT_STATE_TEMP_BAN = "temp_ban";
const ACCOUNT_STATE_PERM_BAN = "perm_ban";
const ACCOUNT_STATE_VALUES = new Set([
  ACCOUNT_STATE_ACTIVE,
  ACCOUNT_STATE_REVIEW,
  ACCOUNT_STATE_TEMP_BAN,
  ACCOUNT_STATE_PERM_BAN,
]);
const FEEDBACK_UPLOAD_DIR = path.join(ROOT, "uploads", "feedback");
const FEEDBACK_UPLOAD_PUBLIC_PREFIX = "/uploads/feedback/";
const FEEDBACK_MAX_ATTACHMENT_BYTES = Math.max(
  1_000_000,
  Math.floor(Number(process.env.FEEDBACK_MAX_ATTACHMENT_BYTES) || 25 * 1024 * 1024)
);
const DEFAULT_MAINTENANCE_NOTICE = "We are performing scheduled maintenance. Service will be back shortly. Thank you for your patience.";

const FIXED_CRASH_POINTS = require("./crash-values.json");
if (!Array.isArray(FIXED_CRASH_POINTS) || FIXED_CRASH_POINTS.length === 0) {
  throw new Error("crash-values.json is missing or invalid");
}

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".bmp": "image/bmp",
  ".avif": "image/avif",
  ".heic": "image/heic",
  ".heif": "image/heif",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".m4v": "video/x-m4v",
  ".3gp": "video/3gpp",
  ".avi": "video/x-msvideo",
  ".mkv": "video/x-matroska",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
};

function staticCacheControlFor(ext) {
  if (ext === ".html") return "no-store";
  if (ext === ".css" || ext === ".js" || ext === ".webmanifest") return "public, max-age=604800, immutable";
  if (ext === ".txt" || ext === ".xml") return "public, max-age=21600, must-revalidate";
  if (
    ext === ".ico"
    || ext === ".png"
    || ext === ".jpg"
    || ext === ".jpeg"
    || ext === ".webp"
    || ext === ".gif"
    || ext === ".bmp"
    || ext === ".avif"
    || ext === ".heic"
    || ext === ".heif"
    || ext === ".svg"
    || ext === ".mp4"
    || ext === ".webm"
    || ext === ".mov"
    || ext === ".m4v"
    || ext === ".3gp"
    || ext === ".avi"
    || ext === ".mkv"
    || ext === ".mp3"
    || ext === ".wav"
    || ext === ".ogg"
  ) {
    return "public, max-age=2592000, immutable";
  }
  return "public, max-age=300, must-revalidate";
}

let pool;
const adminAuthAttempts = new Map();
const activeAdminSessions = new Map();
const queueAuthAttempts = new Map();
const activeQueueSessions = new Map();
const investorLoginAttempts = new Map();
const activeInvestorSessions = new Map();
const activeDepositRequests = new Set();
const activeWithdrawRequests = new Set();
const activeInvestorWithdrawRequests = new Set();
const activeUserSessions = new Map();
const publicRateLimitBuckets = new Map();
const userLoginAttempts = new Map();
const userActionGuards = new Map();
const userSessionSignals = new Map();
const pesapalTokenCache = {
  token: "",
  expiresAt: 0,
};
const pesapalNotificationCache = {
  id: "",
  expiresAt: 0,
};
const roundEngine = {
  current: null,
  busy: false,
};
const maintenanceRuntimeState = {
  enabled: false,
  notice: DEFAULT_MAINTENANCE_NOTICE,
};
const ROUND_ENGINE_DB_LOCK = "crashlift_round_engine_lock";
let ownerIncomeSweepBusy = false;
let withdrawQueueMaintenanceBusy = false;
let pendingDepositMaintenanceBusy = false;
let orphanWalletRepairBusy = false;
let investorDistributionSyncBusy = false;
let adminCombinedWithdrawLastAt = 0;
const PUBLIC_RATE_LIMIT_POLICIES = {
  "POST:/api/auth/signup": { windowMs: 10 * 60 * 1000, max: 10, keyMode: "ip" },
  "POST:/api/auth/login": { windowMs: 10 * 60 * 1000, max: 40, keyMode: "ip" },
  "POST:/api/auth/password-reset": { windowMs: 10 * 60 * 1000, max: 10, keyMode: "ip" },
  "POST:/api/auth/change-password": { windowMs: 10 * 60 * 1000, max: 12, keyMode: "user_or_ip" },
  "GET:/api/auth/me": { windowMs: 60 * 1000, max: 180, keyMode: "user_or_ip" },
  "POST:/api/auth/logout": { windowMs: 60 * 1000, max: 60, keyMode: "user_or_ip" },
  "POST:/api/game/cancel-bet": { windowMs: 10 * 1000, max: 80, keyMode: "user_or_ip" },
  "POST:/api/game/cashout": { windowMs: 10 * 1000, max: 45, keyMode: "user_or_ip" },
  "POST:/api/wallet/deposit": { windowMs: 10 * 60 * 1000, max: 24, keyMode: "user_or_ip" },
  "GET:/api/wallet/deposit/status": { windowMs: 10 * 1000, max: 120, keyMode: "user_or_ip" },
  "POST:/api/wallet/withdraw": { windowMs: 10 * 60 * 1000, max: 12, keyMode: "user_or_ip" },
  "GET:/api/wallet/withdrawals": { windowMs: 30 * 1000, max: 60, keyMode: "user_or_ip" },
  "GET:/api/wallet/activity": { windowMs: 30 * 1000, max: 80, keyMode: "user_or_ip" },
  "POST:/api/feedback": { windowMs: 10 * 60 * 1000, max: 20, keyMode: "user_or_ip" },
  "GET:/api/feedback/mine": { windowMs: 30 * 1000, max: 60, keyMode: "user_or_ip" },
  "GET:/api/game/state": { windowMs: 10 * 1000, max: 240, keyMode: "user_or_ip" },
};
const USER_ACTION_RULES = {
  bet: { minIntervalMs: 220, burstWindowMs: 4_000, burstMax: 16, strikeDecayMs: 5_000, maxStrikes: 5, cooldownMs: 10_000 },
  cashout: { minIntervalMs: 180, burstWindowMs: 4_000, burstMax: 22, strikeDecayMs: 5_000, maxStrikes: 6, cooldownMs: 12_000 },
  withdraw: { minIntervalMs: 4_000, burstWindowMs: 45_000, burstMax: 2, strikeDecayMs: 20_000, maxStrikes: 2, cooldownMs: 60_000 },
};
const USER_SESSION_SIGNAL_WINDOW_MS = 15 * 60 * 1000;
const USER_SESSION_IP_MAX = 6;
const USER_SESSION_UA_MAX = 3;
const USER_SESSION_BLOCK_SCORE = 6;
const USER_SESSION_BLOCK_MS = 10 * 60 * 1000;
const USER_SESSION_TRUSTED_DEVICE_MAX = Math.max(1, Number(process.env.USER_SESSION_TRUSTED_DEVICE_MAX) || 3);
const USER_SESSION_TRUSTED_DEVICE_TTL_MS = Math.max(
  24 * 60 * 60 * 1000,
  Number(process.env.USER_SESSION_TRUSTED_DEVICE_TTL_MS) || 45 * 24 * 60 * 60 * 1000
);

async function safeEnsureIndex(sql) {
  try {
    await pool.query(sql);
  } catch {
    // index may already exist or engine may not support this variant
  }
}

async function safeAddColumn(tableName, columnDefSql) {
  const table = String(tableName || "").trim();
  if (!/^[A-Za-z0-9_]+$/.test(table)) {
    throw new Error(`Invalid table name for safeAddColumn: ${tableName}`);
  }
  try {
    await pool.query(`ALTER TABLE \`${table}\` ADD COLUMN ${columnDefSql}`);
  } catch (err) {
    // MySQL/MariaDB compatibility: ignore if column already exists.
    if (err?.code === "ER_DUP_FIELDNAME" || err?.code === "ER_DUP_KEYNAME") return;
    throw err;
  }
}

async function ensureWithdrawalRequestStatusEnum() {
  try {
    await pool.query(
      "ALTER TABLE withdrawal_requests MODIFY status ENUM('queued','processing','sent','failed') NOT NULL DEFAULT 'queued'"
    );
  } catch (err) {
    if (err?.code === "ER_NO_SUCH_TABLE") return;
    throw err;
  }
}

if (!DB_PASSWORD && !DB_SOCKET) {
  throw new Error("Missing DB_PASSWORD. Set DB_PASSWORD in environment (or configure DB_SOCKET auth).");
}
if (!JWT_SECRET) {
  throw new Error("Missing JWT_SECRET. Set JWT_SECRET in environment.");
}
if (!ADMIN_PASSWORD) {
  throw new Error("Missing ADMIN_PASSWORD. Set ADMIN_PASSWORD in environment.");
}
if (!ADMIN_QUEUE_PASSWORD) {
  throw new Error("Missing ADMIN_QUEUE_PASSWORD. Set ADMIN_QUEUE_PASSWORD in environment.");
}
if (String(process.env.NODE_ENV || "").toLowerCase() === "production") {
  if (String(JWT_SECRET).length < 24) {
    throw new Error("JWT_SECRET is too short for production. Use at least 24 characters.");
  }
  if (String(ADMIN_PASSWORD).length < 8) {
    throw new Error("ADMIN_PASSWORD is too short for production. Use at least 8 characters.");
  }
  if (String(ADMIN_QUEUE_PASSWORD).length < 8) {
    throw new Error("ADMIN_QUEUE_PASSWORD is too short for production. Use at least 8 characters.");
  }
}

function nowMs() {
  return Date.now();
}

function getActiveFirstDepositBonusCampaignRate(atMs = nowMs()) {
  if (FIRST_DEPOSIT_BONUS_CAMPAIGN_RATE <= 0) return 0;
  return atMs >= FIRST_DEPOSIT_BONUS_CAMPAIGN_START_AT_MS && atMs < FIRST_DEPOSIT_BONUS_CAMPAIGN_END_AT_MS
    ? FIRST_DEPOSIT_BONUS_CAMPAIGN_RATE
    : 0;
}

function logMoneyEvent(event, details = {}) {
  try {
    const payload = {
      type: "money_event",
      event: String(event || "unknown"),
      at: new Date().toISOString(),
      ...details,
    };
    console.log(JSON.stringify(payload));
  } catch {
    // best effort logging only
  }
}

function asNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function round2(value) {
  return Number(asNumber(value).toFixed(2));
}

function round4(value) {
  return Number(asNumber(value).toFixed(4));
}

function formatKes(value) {
  return `KES ${round2(asNumber(value, 0)).toLocaleString("en-KE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatShares(value) {
  const numeric = round2(asNumber(value, 0));
  return numeric.toLocaleString("en-KE", {
    minimumFractionDigits: Number.isInteger(numeric) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

function sanitizeMaintenanceNotice(value) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (!text) return DEFAULT_MAINTENANCE_NOTICE;
  return text.slice(0, 320);
}

function applyRuntimeMaintenanceState(enabled, notice) {
  maintenanceRuntimeState.enabled = !!enabled;
  maintenanceRuntimeState.notice = sanitizeMaintenanceNotice(notice);
}

function isMaintenanceModeEnabled() {
  return maintenanceRuntimeState.enabled === true;
}

function getMaintenancePublicPayload() {
  return {
    enabled: maintenanceRuntimeState.enabled === true,
    notice: sanitizeMaintenanceNotice(maintenanceRuntimeState.notice),
  };
}

async function refreshMaintenanceState(opts = {}) {
  const conn = opts.conn || null;
  try {
    let row = null;
    if (conn) {
      const [rows] = await conn.query(
        "SELECT maintenance_mode, maintenance_notice FROM house_state WHERE id = 1 LIMIT 1"
      );
      row = rows?.[0] || null;
    } else if (pool) {
      const [rows] = await pool.query(
        "SELECT maintenance_mode, maintenance_notice FROM house_state WHERE id = 1 LIMIT 1"
      );
      row = rows?.[0] || null;
    }
    if (!row) return getMaintenancePublicPayload();
    applyRuntimeMaintenanceState(asNumber(row.maintenance_mode, 0) === 1, row.maintenance_notice);
  } catch {
    // Keep runtime state as-is on transient DB errors.
  }
  return getMaintenancePublicPayload();
}

function dataUrlBytesEstimate(dataUrl) {
  const input = String(dataUrl || "");
  const idx = input.indexOf(",");
  if (idx <= 0) return 0;
  const base64 = input.slice(idx + 1);
  const clean = base64.replace(/\s+/g, "");
  if (!clean) return 0;
  const padding = clean.endsWith("==") ? 2 : clean.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
}

const FEEDBACK_ATTACHMENT_EXT_BY_MIME = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/bmp": "bmp",
  "image/avif": "avif",
  "image/heic": "heic",
  "image/heif": "heif",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
  "video/x-m4v": "m4v",
  "video/3gpp": "3gp",
  "video/x-msvideo": "avi",
  "video/x-matroska": "mkv",
};

const FEEDBACK_ALLOWED_ATTACHMENT_EXTS = new Set(Object.values(FEEDBACK_ATTACHMENT_EXT_BY_MIME));

function normalizeFeedbackAttachmentMime(mime) {
  const normalized = String(mime || "").trim().toLowerCase();
  if (!normalized) return "";
  if (normalized === "image/jpg") return "image/jpeg";
  if (normalized === "video/x-quicktime") return "video/quicktime";
  return normalized;
}

function isAllowedFeedbackAttachmentMime(mime) {
  const normalized = normalizeFeedbackAttachmentMime(mime);
  return normalized.startsWith("image/") || normalized.startsWith("video/");
}

function inferFeedbackAttachmentExt(fileName, mime) {
  let ext = path.extname(String(fileName || "")).toLowerCase().replace(/^\./, "");
  if (ext === "jpeg") ext = "jpg";
  if (ext && FEEDBACK_ALLOWED_ATTACHMENT_EXTS.has(ext)) return ext;
  return FEEDBACK_ATTACHMENT_EXT_BY_MIME[normalizeFeedbackAttachmentMime(mime)] || "";
}

function sanitizeFeedbackFileName(name) {
  return String(name || "")
    .replace(/[^\w.\-+]+/g, "_")
    .slice(0, 120);
}

function parseFeedbackAttachmentDataUrl(dataUrl) {
  const input = String(dataUrl || "").trim();
  if (!input) return null;
  const match = input.match(/^data:([A-Za-z0-9!#$&^_.+-]+\/[A-Za-z0-9!#$&^_.+-]+);base64,([A-Za-z0-9+/=\s]+)$/);
  if (!match) {
    throw new Error("Attachment format is invalid.");
  }
  const mime = normalizeFeedbackAttachmentMime(match[1]);
  if (!isAllowedFeedbackAttachmentMime(mime)) {
    throw new Error("Attachment must be an image or video.");
  }
  const ext = inferFeedbackAttachmentExt("", mime);
  if (!ext) {
    throw new Error("Unsupported attachment type.");
  }
  const approxBytes = dataUrlBytesEstimate(input);
  if (approxBytes <= 0) {
    throw new Error("Attachment payload is empty.");
  }
  if (approxBytes > FEEDBACK_MAX_ATTACHMENT_BYTES) {
    throw new Error(`Attachment is too large (max ${Math.floor(FEEDBACK_MAX_ATTACHMENT_BYTES / (1024 * 1024))}MB).`);
  }
  const rawBase64 = String(match[2] || "").replace(/\s+/g, "");
  const buffer = Buffer.from(rawBase64, "base64");
  if (!buffer.length) {
    throw new Error("Attachment payload is empty.");
  }
  if (buffer.length > FEEDBACK_MAX_ATTACHMENT_BYTES) {
    throw new Error(`Attachment is too large (max ${Math.floor(FEEDBACK_MAX_ATTACHMENT_BYTES / (1024 * 1024))}MB).`);
  }
  return {
    mime,
    ext,
    bytes: buffer.length,
    buffer,
    originalName: "",
  };
}

function parseFeedbackMultipartBody(req) {
  return new Promise((resolve, reject) => {
    let busboy;
    try {
      busboy = Busboy({
        headers: req.headers,
        limits: {
          files: 1,
          fileSize: FEEDBACK_MAX_ATTACHMENT_BYTES,
          fields: 12,
          parts: 20,
          fieldNameSize: 80,
          fieldSize: 4096,
        },
      });
    } catch {
      reject(new Error("Invalid upload request."));
      return;
    }

    const fields = {};
    const fileWrites = [];
    let attachment = null;
    let parseError = null;

    const setError = (message) => {
      if (!parseError) parseError = new Error(String(message || "Attachment upload failed."));
    };

    busboy.on("field", (name, value) => {
      const key = String(name || "").trim();
      if (!key) return;
      fields[key] = String(value ?? "");
    });

    busboy.on("file", (fieldName, file, info) => {
      const key = String(fieldName || "").trim();
      if (key !== "attachment") {
        file.resume();
        return;
      }
      if (attachment) {
        setError("Only one attachment is allowed.");
        file.resume();
        return;
      }

      const mime = normalizeFeedbackAttachmentMime(info?.mimeType || "");
      if (!isAllowedFeedbackAttachmentMime(mime)) {
        setError("Attachment must be an image or video file.");
        file.resume();
        return;
      }
      const ext = inferFeedbackAttachmentExt(info?.filename || "", mime);
      if (!ext) {
        setError("Unsupported attachment format.");
        file.resume();
        return;
      }

      const tempName = `fb-tmp-${Date.now()}-${crypto.randomBytes(5).toString("hex")}.${ext}`;
      const tempAbsPath = path.join(FEEDBACK_UPLOAD_DIR, tempName);
      const writeStream = fs.createWriteStream(tempAbsPath, { flags: "wx" });
      const writeDone = new Promise((resolveWrite, rejectWrite) => {
        writeStream.on("finish", resolveWrite);
        writeStream.on("error", rejectWrite);
        file.on("error", rejectWrite);
      });
      fileWrites.push(writeDone);

      attachment = {
        tempAbsPath,
        mime,
        ext,
        bytes: 0,
        originalName: sanitizeFeedbackFileName(info?.filename || ""),
      };

      file.on("data", (chunk) => {
        attachment.bytes += chunk.length;
      });
      file.on("limit", () => {
        setError(`Attachment is too large (max ${Math.floor(FEEDBACK_MAX_ATTACHMENT_BYTES / (1024 * 1024))}MB).`);
      });
      file.pipe(writeStream);
    });

    busboy.on("filesLimit", () => setError("Only one attachment is allowed."));
    busboy.on("partsLimit", () => setError("Upload has too many parts."));
    busboy.on("fieldsLimit", () => setError("Upload has too many fields."));
    busboy.on("error", (err) => {
      parseError = err instanceof Error ? err : new Error("Invalid upload payload.");
    });

    busboy.on("close", async () => {
      if (fileWrites.length) {
        try {
          await Promise.all(fileWrites);
        } catch {
          setError("Could not store attachment.");
        }
      }

      if (attachment && attachment.bytes <= 0) {
        setError("Attachment payload is empty.");
      }

      if (parseError) {
        if (attachment?.tempAbsPath) {
          try {
            await fs.promises.unlink(attachment.tempAbsPath);
          } catch {
            // ignore cleanup errors
          }
        }
        reject(parseError);
        return;
      }

      resolve({ fields, attachment });
    });

    req.pipe(busboy);
  });
}

async function finalizeFeedbackAttachment(feedbackId, attachment) {
  const id = Number(feedbackId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Invalid feedback id.");
  }
  if (!attachment?.tempAbsPath || !attachment?.ext) {
    throw new Error("Invalid attachment payload.");
  }

  const fileName = `fb-${id}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${attachment.ext}`;
  const absPath = path.join(FEEDBACK_UPLOAD_DIR, fileName);
  await fs.promises.rename(attachment.tempAbsPath, absPath);
  return `${FEEDBACK_UPLOAD_PUBLIC_PREFIX}${fileName}`;
}

async function safeDeleteFeedbackAttachment(attachmentPath) {
  const rel = String(attachmentPath || "").trim();
  if (!rel.startsWith(FEEDBACK_UPLOAD_PUBLIC_PREFIX)) return;
  const fileName = rel.slice(FEEDBACK_UPLOAD_PUBLIC_PREFIX.length);
  if (!/^[a-zA-Z0-9._-]+$/.test(fileName)) return;
  const absPath = path.join(FEEDBACK_UPLOAD_DIR, fileName);
  if (!absPath.startsWith(FEEDBACK_UPLOAD_DIR)) return;
  try {
    await fs.promises.unlink(absPath);
  } catch {
    // Ignore missing files during cleanup.
  }
}

function normalizeFeedbackAttachmentPath(attachmentPath) {
  const rel = String(attachmentPath || "").trim();
  return rel.startsWith(FEEDBACK_UPLOAD_PUBLIC_PREFIX) ? rel : "";
}

const MPESA_SEND_MONEY_TARIFF = [
  { min: 1, max: 49, fee: 0 },
  { min: 50, max: 100, fee: 0 },
  { min: 101, max: 500, fee: 7 },
  { min: 501, max: 1000, fee: 13 },
  { min: 1001, max: 1500, fee: 23 },
  { min: 1501, max: 2500, fee: 33 },
  { min: 2501, max: 3500, fee: 53 },
  { min: 3501, max: 5000, fee: 57 },
  { min: 5001, max: 7500, fee: 78 },
  { min: 7501, max: 10000, fee: 90 },
  { min: 10001, max: 15000, fee: 100 },
  { min: 15001, max: 20000, fee: 105 },
  { min: 20001, max: 35000, fee: 108 },
  { min: 35001, max: 50000, fee: 108 },
  { min: 50001, max: 250000, fee: 108 },
];

function computeMpesaSendMoneyFee(amount) {
  const n = round2(asNumber(amount, 0));
  if (n <= 0) return 0;
  for (const band of MPESA_SEND_MONEY_TARIFF) {
    if (n >= band.min && n <= band.max) return round2(band.fee);
  }
  if (n > 250000) return 108;
  return 0;
}

function computeWithdrawalBandFee(amount) {
  const gross = round2(asNumber(amount, 0));
  if (gross <= 0) return 0;
  return round2(Math.max(1, Math.ceil(gross / 100)) * WITHDRAW_BAND_FEE_PER_100);
}

function computePesapalDepositFees(amount) {
  const gross = round2(asNumber(amount, 0));
  if (gross <= 0) {
    return {
      grossAmount: 0,
      providerFeeBase: 0,
      providerFeeVat: 0,
      providerFeeTotal: 0,
      platformFeeTotal: 0,
      promoterSharePool: 0,
      ownerShareCandidate: 0,
      houseServiceFeePortion: 0,
      netCreditedToUser: 0,
      netSettledToHouse: 0,
      houseCreditAmount: 0,
    };
  }
  const providerFeeBase = round2(gross * PESAPAL_DEPOSIT_FEE_RATE + PESAPAL_DEPOSIT_FEE_FIXED);
  const providerFeeVat = round2(providerFeeBase * PESAPAL_DEPOSIT_FEE_VAT_RATE);
  const providerFeeTotal = round2(providerFeeBase + providerFeeVat);
  const platformFeeTotal = round2(gross * DEPOSIT_PLATFORM_FEE_RATE);
  const promoterSharePool = round2(gross * DEPOSIT_PROMOTER_SHARE_RATE);
  const ownerShareCandidate = round2(Math.min(platformFeeTotal, promoterSharePool));
  const houseServiceFeePortion = round2(Math.max(0, platformFeeTotal - ownerShareCandidate));
  const netSettledToHouse = round2(Math.max(0, gross - providerFeeTotal));
  const netCreditedToUser = round2(Math.max(0, gross - providerFeeTotal - platformFeeTotal));
  const houseCreditAmount = round2(Math.max(0, netSettledToHouse - ownerShareCandidate));
  return {
    grossAmount: gross,
    providerFeeBase,
    providerFeeVat,
    providerFeeTotal,
    platformFeeTotal,
    promoterSharePool,
    ownerShareCandidate,
    houseServiceFeePortion,
    netCreditedToUser,
    netSettledToHouse,
    houseCreditAmount,
  };
}

function computeWithdrawalCostBreakdown(requestAmount) {
  const gross = round2(asNumber(requestAmount, 0));
  const tax = round2(gross * WITHDRAW_TAX_RATE);
  const b2cFee = round2(computeWithdrawalBandFee(gross));
  const providerFee = round2(gross * WITHDRAW_PROVIDER_FEE_RATE + WITHDRAW_PROVIDER_FEE_FIXED);
  const adminSurplus = round2(WITHDRAW_OWNER_FEE_FIXED + tax);
  const netAmount = round2(Math.max(0, gross - b2cFee - providerFee - adminSurplus));
  const totalPlatformCost = round2(netAmount + b2cFee + providerFee);
  return {
    gross,
    tax,
    netAmount,
    b2cFee,
    providerFee,
    totalPlatformCost,
    adminSurplus,
  };
}

function computeInvestorWithdrawalCostBreakdown(requestAmount) {
  const gross = round2(asNumber(requestAmount, 0));
  const b2cFee = round2(computeWithdrawalBandFee(gross));
  const providerFee = round2(gross * WITHDRAW_PROVIDER_FEE_RATE + WITHDRAW_PROVIDER_FEE_FIXED);
  const netAmount = round2(Math.max(0, gross - b2cFee - providerFee));
  const totalPlatformCost = round2(netAmount + b2cFee + providerFee);
  return {
    gross,
    tax: 0,
    netAmount,
    b2cFee,
    providerFee,
    totalPlatformCost,
    adminSurplus: 0,
  };
}

function formatLocalYmd(dateObj) {
  const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
  if (!Number.isFinite(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function toYmd(value) {
  if (!value) return null;
  if (typeof value === "string") {
    const m = value.match(/^(\d{4}-\d{2}-\d{2})/);
    if (m) return m[1];
  }
  return formatLocalYmd(value);
}

function todayYmd() {
  return formatLocalYmd(new Date());
}

function ymdOffset(baseYmd, deltaDays) {
  if (!baseYmd) return null;
  const m = String(baseYmd).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (!Number.isFinite(d.getTime())) return null;
  d.setDate(d.getDate() + deltaDays);
  return formatLocalYmd(d);
}

function generateReferralCodeRaw() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 8; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

function normalizePromoCode(raw) {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "")
    .slice(0, 24);
}

function computeHousePayoutBudget(houseRow) {
  const bankroll = asNumber(houseRow?.bankroll, 0);
  const totalProfit = asNumber(houseRow?.total_profit, 0);
  const bankrollBudget = Math.max(0, round2(bankroll));
  const protectionPeak = Math.max(
    0,
    round2(asNumber(houseRow?.profit_protection_peak, Math.max(0, totalProfit) * PROFIT_PROTECTION_RATIO))
  );
  const protectedFloor = protectionPeak;
  const profitBudget = Math.max(0, round2(totalProfit - protectedFloor));
  return round2(Math.min(bankrollBudget, profitBudget));
}

function toMultiplierTicks(value) {
  return Math.round(round2(asNumber(value, 0)) * 100);
}

function hasReachedMultiplier(currentValue, targetValue) {
  return toMultiplierTicks(currentValue) >= toMultiplierTicks(targetValue);
}

function toPlayerBetState(row) {
  return {
    betId: Number(row?.id || 0),
    roundId: Number(row?.round_id || 0),
    status: String(row?.status || "placed"),
    amount: round2(asNumber(row?.amount, 0)),
    autoCashout: row?.auto_cashout === null ? null : round2(asNumber(row?.auto_cashout, 0)),
    payout: round2(asNumber(row?.payout, 0)),
    cashoutMultiplier: row?.cashout_multiplier === null ? null : round2(asNumber(row?.cashout_multiplier, 0)),
    settledAt: row?.settled_at ? new Date(row.settled_at).getTime() : null,
  };
}

async function getPlayerBetStatePayloadWithConn(conn, userId, currentRoundId) {
  const uid = Number(userId);
  if (!Number.isInteger(uid) || uid <= 0) return [];
  const minRoundId = Math.max(1, Math.floor(Number(currentRoundId) || 1) - 2);
  const [rows] = await conn.query(
    `SELECT id, round_id, status, amount, auto_cashout, payout, cashout_multiplier, settled_at
     FROM bets
     WHERE user_id = ?
       AND (status = 'placed' OR round_id >= ?)
     ORDER BY id DESC
     LIMIT 12`,
    [uid, minRoundId]
  );
  return rows.map(toPlayerBetState);
}

async function getPlayerBetStatePayload(userId, currentRoundId) {
  return getPlayerBetStatePayloadWithConn(pool, userId, currentRoundId);
}

async function getSettledCashoutPayloadWithConn(conn, userId, betRow) {
  const uid = Number(userId);
  const [[wallet]] = await conn.query(
    "SELECT balance, bonus_balance FROM wallets WHERE user_id = ? LIMIT 1",
    [uid]
  );
  return {
    betId: Number(betRow?.id || 0),
    cashoutMultiplier: round2(asNumber(betRow?.cashout_multiplier, 0)),
    payout: round2(asNumber(betRow?.payout, 0)),
    balance: round2(asNumber(wallet?.balance, 0)),
    bonusBalance: round2(asNumber(wallet?.bonus_balance, 0)),
    settled: true,
    status: String(betRow?.status || "cashed"),
  };
}

function normalizePhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  return null;
}

function toE164Phone(raw) {
  const normalized = normalizePhone(raw);
  return normalized ? `+${normalized}` : null;
}

function normalizeSmsMessage(raw) {
  const message = String(raw || "").replace(/\r\n/g, "\n").trim();
  if (!message) return "";
  const barePrefix = OPENSMS_SMS_PREFIX.replace(/:\s*$/, "").trim();
  if (!barePrefix) return message.slice(0, 480);
  const lowered = message.toLowerCase();
  if (lowered.startsWith(barePrefix.toLowerCase())) return message.slice(0, 480);
  return `${barePrefix}:\n\n${message}`.slice(0, 480);
}

function isOpenSmsConfigured() {
  return Boolean(OPENSMS_API_TOKEN);
}

async function sendOpenSmsViaHttpFallback(phone, message) {
  if (!OPENSMS_HTTP_URL) {
    const err = new Error("OpenSMS HTTP fallback is not configured");
    err.code = "OPENSMS_CONFIG";
    throw err;
  }
  const target = new URL(OPENSMS_HTTP_URL);
  target.searchParams.set("recipient", phone);
  target.searchParams.set("message", normalizeSmsMessage(message));
  target.searchParams.set("api_token", OPENSMS_API_TOKEN);
  if (OPENSMS_SENDER_ID) target.searchParams.set("sender_id", OPENSMS_SENDER_ID);
  const response = await httpsJsonRequest(target, { method: "GET", timeoutMs: 15_000 });
  const payloadStatus = String(response?.payload?.status || "").trim().toLowerCase();
  if (!response.ok || (payloadStatus && payloadStatus !== "success")) {
    const err = new Error(`OpenSMS HTTP ${response.status}`);
    err.code = "OPENSMS_HTTP";
    err.status = response.status;
    err.details = response.payload;
    throw err;
  }
  return response;
}

async function sendOpenSms(phone, message) {
  if (!isOpenSmsConfigured()) {
    const err = new Error("OpenSMS API is not configured");
    err.code = "OPENSMS_CONFIG";
    throw err;
  }
  const target = new URL(`${OPENSMS_BASE_URL}/sms/send`);
  const body = {
    recipient: phone,
    message: normalizeSmsMessage(message),
  };
  if (OPENSMS_SENDER_ID) body.sender_id = OPENSMS_SENDER_ID;
  let response;
  try {
    response = await httpsJsonRequest(target, {
      method: "POST",
      timeoutMs: 15_000,
      headers: {
        Authorization: `Bearer ${OPENSMS_API_TOKEN}`,
      },
      body,
    });
  } catch (err) {
    if (OPENSMS_HTTP_URL) return sendOpenSmsViaHttpFallback(phone, message);
    throw err;
  }
  const payloadStatus = String(response?.payload?.status || "").trim().toLowerCase();
  if (response.ok && (!payloadStatus || payloadStatus === "success")) return response;
  if (OPENSMS_HTTP_URL) {
    try {
      return await sendOpenSmsViaHttpFallback(phone, message);
    } catch (fallbackErr) {
      fallbackErr.primary = {
        status: response.status,
        payload: response.payload,
      };
      throw fallbackErr;
    }
  }
  const err = new Error(`OpenSMS HTTP ${response.status}`);
  err.code = "OPENSMS_SEND";
  err.status = response.status;
  err.details = response.payload;
  throw err;
}

async function sendOpenSmsBatch(messages) {
  if (!isOpenSmsConfigured()) {
    const err = new Error("OpenSMS API is not configured");
    err.code = "OPENSMS_CONFIG";
    throw err;
  }
  const safeMessages = Array.isArray(messages) ? messages.filter(Boolean) : [];
  if (!safeMessages.length) return { ok: true, status: 200, payload: { messages: [] } };
  const concurrency = Math.max(1, Math.min(12, safeMessages.length));
  const results = new Array(safeMessages.length);
  let cursor = 0;

  async function worker() {
    while (true) {
      const idx = cursor;
      cursor += 1;
      if (idx >= safeMessages.length) return;
      const entry = safeMessages[idx];
      try {
        const response = await sendOpenSms(entry.phone, entry.message);
        results[idx] = {
          ok: true,
          phone: entry.phone,
          status: Number(response?.status || 200),
          payload: response?.payload || null,
        };
      } catch (err) {
        results[idx] = {
          ok: false,
          phone: entry.phone,
          status: Number(err?.status || 0),
          error: err?.message || "SMS delivery failed",
          details: err?.details || null,
        };
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  const sentCount = results.filter((row) => row?.ok).length;
  const failures = results.filter((row) => row && !row.ok);
  return {
    ok: failures.length === 0,
    status: 200,
    payload: {
      results,
      total: safeMessages.length,
      sentCount,
      failedCount: failures.length,
      failures: failures.slice(0, 20),
    },
  };
}

function normalizeUserPassword(raw) {
  return String(raw || "").trim();
}

function validateUserPassword(password) {
  const value = normalizeUserPassword(password);
  if (value.length < USER_PASSWORD_MIN_LEN) {
    return {
      ok: false,
      password: value,
      error: `Password must be at least ${USER_PASSWORD_MIN_LEN} characters.`,
    };
  }
  return { ok: true, password: value };
}

function normalizeRecoveryPin(raw) {
  return String(raw || "").replace(/\D/g, "");
}

function generateRecoveryPin() {
  return String(crypto.randomInt(0, 10 ** USER_RECOVERY_PIN_LEN)).padStart(USER_RECOVERY_PIN_LEN, "0");
}

function normalizePasswordResetOtp(raw) {
  return String(raw || "").replace(/\D/g, "");
}

function generatePasswordResetOtp() {
  return String(crypto.randomInt(0, 10 ** PASSWORD_RESET_OTP_LEN)).padStart(PASSWORD_RESET_OTP_LEN, "0");
}

function normalizeInvestorPasscode(raw) {
  return String(raw || "").replace(/\D/g, "").slice(0, 16);
}

function validateInvestorPasscode(raw) {
  const passcode = normalizeInvestorPasscode(raw);
  if (!/^\d{4,16}$/.test(passcode)) {
    return {
      ok: false,
      passcode,
      error: "Passcode must be 4 to 16 digits.",
    };
  }
  return { ok: true, passcode };
}

function validateRecoveryPin(pin) {
  const value = normalizeRecoveryPin(pin);
  if (!new RegExp(`^\\d{${USER_RECOVERY_PIN_LEN}}$`).test(value)) {
    return {
      ok: false,
      pin: value,
      error: `Recovery backup code must be exactly ${USER_RECOVERY_PIN_LEN} digits.`,
    };
  }
  return { ok: true, pin: value };
}

function validatePasswordResetOtp(raw) {
  const otp = normalizePasswordResetOtp(raw);
  if (!new RegExp(`^\\d{${PASSWORD_RESET_OTP_LEN}}$`).test(otp)) {
    return {
      ok: false,
      otp,
      error: `OTP must be exactly ${PASSWORD_RESET_OTP_LEN} digits.`,
    };
  }
  return { ok: true, otp };
}

const ADMIN_WITHDRAW_LOCKED_PHONE = normalizePhone(ADMIN_WITHDRAW_LOCKED_PHONE_RAW);
if (!ADMIN_WITHDRAW_LOCKED_PHONE) {
  throw new Error("Invalid ADMIN_WITHDRAW_LOCKED_PHONE value; expected 07XXXXXXXX/01XXXXXXXX/254...");
}
const INVESTOR_ADMIN_PHONE = normalizePhone(INVESTOR_ADMIN_PHONE_RAW);
if (!INVESTOR_ADMIN_PHONE) {
  throw new Error("Invalid INVESTOR_ADMIN_PHONE value; expected 07XXXXXXXX/01XXXXXXXX/254...");
}

function computeProfitProtectionPeak(currentPeak, nextTotalProfit) {
  const fixedPeak = Math.max(0, round2(asNumber(currentPeak, 0)));
  const ratioPeak = round2(Math.max(0, asNumber(nextTotalProfit, 0)) * PROFIT_PROTECTION_RATIO);
  return round2(Math.max(fixedPeak, ratioPeak));
}

function normalizeAccountState(raw) {
  const value = String(raw || "").trim().toLowerCase();
  return ACCOUNT_STATE_VALUES.has(value) ? value : ACCOUNT_STATE_ACTIVE;
}

function sanitizeAccountStateNote(raw) {
  const text = String(raw || "").trim().replace(/\s+/g, " ");
  return text ? text.slice(0, 255) : null;
}

function formatUtcDateTime(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const mm = String(date.getUTCMinutes()).padStart(2, "0");
  return `${y}-${m}-${d} ${hh}:${mm} UTC`;
}

function buildAccountStateBlock(row) {
  const state = normalizeAccountState(row?.state);
  const note = sanitizeAccountStateNote(row?.note);
  const untilAtMs = row?.untilAt ? new Date(row.untilAt).getTime() : null;
  const changedAtMs = row?.changedAt ? new Date(row.changedAt).getTime() : null;
  if (state === ACCOUNT_STATE_ACTIVE) return null;

  let code = "ACCOUNT_RESTRICTED";
  let error = "Account access is currently restricted. Please contact support.";
  if (state === ACCOUNT_STATE_REVIEW) {
    code = "ACCOUNT_REVIEW";
    error = note
      ? `Account is under review: ${note}`
      : "Account is under review. Please contact support.";
  } else if (state === ACCOUNT_STATE_TEMP_BAN) {
    code = "ACCOUNT_TEMP_BAN";
    const untilText = formatUtcDateTime(untilAtMs);
    if (untilText && note) error = `Account is temporarily suspended until ${untilText}: ${note}`;
    else if (untilText) error = `Account is temporarily suspended until ${untilText}.`;
    else if (note) error = `Account is temporarily suspended: ${note}`;
    else error = "Account is temporarily suspended. Please contact support.";
  } else if (state === ACCOUNT_STATE_PERM_BAN) {
    code = "ACCOUNT_PERM_BAN";
    error = note
      ? `Account is permanently suspended: ${note}`
      : "Account is permanently suspended. Please contact support.";
  }

  return {
    allowed: false,
    state,
    code,
    error,
    details: {
      state,
      note,
      untilAt: Number.isFinite(untilAtMs) ? untilAtMs : null,
      changedAt: Number.isFinite(changedAtMs) ? changedAtMs : null,
      changedBy: row?.changedBy ? String(row.changedBy) : null,
    },
  };
}

async function getUserAccountStateWithConn(conn, userId, opts = {}) {
  const uid = Number(userId);
  if (!Number.isInteger(uid) || uid <= 0) return null;
  const forUpdate = opts.forUpdate === true;
  const autoLiftExpired = opts.autoLiftExpired !== false;
  const lock = forUpdate ? " FOR UPDATE" : "";
  const [rows] = await conn.query(
    `SELECT id, phone, auth_version, account_state, account_state_note, account_state_until, account_state_changed_at, account_state_changed_by
     FROM users
     WHERE id = ?
     LIMIT 1${lock}`,
    [uid]
  );
  if (!rows.length) return null;
  const row = rows[0];
  let state = normalizeAccountState(row.account_state);
  let note = sanitizeAccountStateNote(row.account_state_note);
  let untilAt = row.account_state_until ? new Date(row.account_state_until) : null;
  let changedAt = row.account_state_changed_at ? new Date(row.account_state_changed_at) : null;
  let changedBy = row.account_state_changed_by || null;

  if (autoLiftExpired && state === ACCOUNT_STATE_TEMP_BAN && untilAt && Number.isFinite(untilAt.getTime()) && untilAt.getTime() <= nowMs()) {
    const liftedAt = new Date();
    await conn.query(
      `UPDATE users
       SET account_state = ?, account_state_note = NULL, account_state_until = NULL,
           account_state_changed_at = ?, account_state_changed_by = ?
       WHERE id = ?`,
      [ACCOUNT_STATE_ACTIVE, liftedAt, "system:auto-lift", uid]
    );
    state = ACCOUNT_STATE_ACTIVE;
    note = null;
    untilAt = null;
    changedAt = liftedAt;
    changedBy = "system:auto-lift";
  }

  return {
    id: Number(row.id),
    phone: String(row.phone || ""),
    authVersion: Math.max(1, Number(row.auth_version || 1)),
    state,
    note,
    untilAt,
    changedAt,
    changedBy: changedBy ? String(changedBy) : null,
  };
}

async function getUserAccountState(userId, opts = {}) {
  return getUserAccountStateWithConn(pool, userId, opts);
}

function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

function signUserToken(user) {
  const authVersion = Math.max(1, Number(user?.authVersion || 1));
  return jwt.sign(
    {
      uid: user.id,
      phone: user.phone,
      av: authVersion,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES }
  );
}

function parseCookies(req) {
  const header = req.headers.cookie;
  if (!header) return {};
  return header.split(";").reduce((acc, part) => {
    const i = part.indexOf("=");
    if (i <= 0) return acc;
    const key = part.slice(0, i).trim();
    const value = part.slice(i + 1).trim();
    acc[key] = decodeURIComponent(value);
    return acc;
  }, {});
}

function appendSetCookieHeader(res, cookieValue) {
  const prev = res.getHeader("Set-Cookie");
  if (!prev) {
    res.setHeader("Set-Cookie", [cookieValue]);
    return;
  }
  if (Array.isArray(prev)) {
    res.setHeader("Set-Cookie", prev.concat(cookieValue));
    return;
  }
  res.setHeader("Set-Cookie", [String(prev), cookieValue]);
}

function normalizeUserDeviceId(raw) {
  const value = String(raw || "").trim().toLowerCase();
  if (!/^[a-f0-9]{24,64}$/.test(value)) return "";
  return value;
}

function createUserDeviceId() {
  return crypto.randomBytes(18).toString("hex");
}

function setUserDeviceCookie(req, res, deviceId) {
  const normalized = normalizeUserDeviceId(deviceId);
  if (!normalized) return "";
  const parts = [`${USER_DEVICE_COOKIE}=${encodeURIComponent(normalized)}`, "Path=/", "HttpOnly", "SameSite=Strict"];
  const secureCookie = req.socket?.encrypted || FORCE_HTTPS;
  if (secureCookie) parts.push("Secure");
  parts.push(`Max-Age=${AUTH_COOKIE_MAX_AGE_SECONDS}`);
  appendSetCookieHeader(res, parts.join("; "));
  return normalized;
}

function getUserDeviceId(req) {
  const cookies = parseCookies(req);
  return normalizeUserDeviceId(cookies[USER_DEVICE_COOKIE]);
}

function ensureUserDeviceCookie(req, res) {
  const current = getUserDeviceId(req);
  if (current) return current;
  const created = createUserDeviceId();
  return setUserDeviceCookie(req, res, created);
}

function setAuthCookie(req, res, token) {
  const parts = [`${AUTH_COOKIE}=${encodeURIComponent(token)}`, "Path=/", "HttpOnly", "SameSite=Strict"];
  const secureCookie = req.socket?.encrypted || FORCE_HTTPS;
  if (secureCookie) parts.push("Secure");
  parts.push(`Max-Age=${AUTH_COOKIE_MAX_AGE_SECONDS}`);
  appendSetCookieHeader(res, parts.join("; "));
}

function clearAuthCookie(req, res) {
  const parts = [`${AUTH_COOKIE}=`, "Path=/", "HttpOnly", "SameSite=Strict", "Max-Age=0"];
  const secureCookie = req.socket?.encrypted || FORCE_HTTPS;
  if (secureCookie) parts.push("Secure");
  appendSetCookieHeader(res, parts.join("; "));
}

function setAdminAuthCookie(req, res, token) {
  const parts = [`${ADMIN_AUTH_COOKIE}=${encodeURIComponent(token)}`, "Path=/", "HttpOnly", "SameSite=Strict"];
  const secureCookie = req.socket?.encrypted || FORCE_HTTPS;
  if (secureCookie) parts.push("Secure");
  parts.push(`Max-Age=${Math.max(60, Math.floor(ADMIN_SESSION_TTL_MS / 1000))}`);
  appendSetCookieHeader(res, parts.join("; "));
}

function clearAdminAuthCookie(req, res) {
  const parts = [`${ADMIN_AUTH_COOKIE}=`, "Path=/", "HttpOnly", "SameSite=Strict", "Max-Age=0"];
  const secureCookie = req.socket?.encrypted || FORCE_HTTPS;
  if (secureCookie) parts.push("Secure");
  appendSetCookieHeader(res, parts.join("; "));
}

function setQueueAuthCookie(req, res, token) {
  const parts = [`${ADMIN_QUEUE_AUTH_COOKIE}=${encodeURIComponent(token)}`, "Path=/", "HttpOnly", "SameSite=Strict"];
  const secureCookie = req.socket?.encrypted || FORCE_HTTPS;
  if (secureCookie) parts.push("Secure");
  parts.push(`Max-Age=${Math.max(60, Math.floor(ADMIN_QUEUE_SESSION_TTL_MS / 1000))}`);
  appendSetCookieHeader(res, parts.join("; "));
}

function clearQueueAuthCookie(req, res) {
  const parts = [`${ADMIN_QUEUE_AUTH_COOKIE}=`, "Path=/", "HttpOnly", "SameSite=Strict", "Max-Age=0"];
  const secureCookie = req.socket?.encrypted || FORCE_HTTPS;
  if (secureCookie) parts.push("Secure");
  appendSetCookieHeader(res, parts.join("; "));
}

function setInvestorAuthCookie(req, res, token) {
  const parts = [`${INVESTOR_AUTH_COOKIE}=${encodeURIComponent(token)}`, "Path=/", "HttpOnly", "SameSite=Strict"];
  const secureCookie = req.socket?.encrypted || FORCE_HTTPS;
  if (secureCookie) parts.push("Secure");
  parts.push(`Max-Age=${Math.max(60, Math.floor(INVESTOR_SESSION_TTL_MS / 1000))}`);
  appendSetCookieHeader(res, parts.join("; "));
}

function clearInvestorAuthCookie(req, res) {
  const parts = [`${INVESTOR_AUTH_COOKIE}=`, "Path=/", "HttpOnly", "SameSite=Strict", "Max-Age=0"];
  const secureCookie = req.socket?.encrypted || FORCE_HTTPS;
  if (secureCookie) parts.push("Secure");
  appendSetCookieHeader(res, parts.join("; "));
}

function cleanupActiveAdminSessions(now = nowMs()) {
  for (const [token, session] of activeAdminSessions.entries()) {
    const lastSeenAt = Number(session?.lastSeenAt || 0);
    if (!Number.isFinite(lastSeenAt) || now - lastSeenAt > ADMIN_SESSION_TTL_MS) {
      activeAdminSessions.delete(token);
    }
  }
}

function createAdminSession(req) {
  const now = nowMs();
  cleanupActiveAdminSessions(now);
  const token = crypto.randomBytes(32).toString("base64url");
  const ua = String(req.headers["user-agent"] || "");
  const uaHash = ua ? crypto.createHash("sha256").update(ua).digest("hex").slice(0, 64) : "";
  activeAdminSessions.set(token, {
    createdAt: now,
    lastSeenAt: now,
    ip: normalizeIp(getClientIp(req)),
    uaHash,
  });
  return token;
}

function getAdminSession(req) {
  const cookies = parseCookies(req);
  const token = String(cookies[ADMIN_AUTH_COOKIE] || "").trim();
  if (!token) return null;
  const now = nowMs();
  const session = activeAdminSessions.get(token);
  if (!session) return null;
  if (now - Number(session.lastSeenAt || 0) > ADMIN_SESSION_TTL_MS) {
    activeAdminSessions.delete(token);
    return null;
  }

  const reqIp = normalizeIp(getClientIp(req));
  if (session.ip && reqIp && session.ip !== reqIp) {
    activeAdminSessions.delete(token);
    return null;
  }

  const reqUa = String(req.headers["user-agent"] || "");
  const reqUaHash = reqUa ? crypto.createHash("sha256").update(reqUa).digest("hex").slice(0, 64) : "";
  if (session.uaHash && reqUaHash && session.uaHash !== reqUaHash) {
    activeAdminSessions.delete(token);
    return null;
  }

  session.lastSeenAt = now;
  activeAdminSessions.set(token, session);
  if (Math.random() < 0.01) cleanupActiveAdminSessions(now);
  return { token, ...session };
}

function invalidateAdminSession(req) {
  const cookies = parseCookies(req);
  const token = String(cookies[ADMIN_AUTH_COOKIE] || "").trim();
  if (!token) return;
  activeAdminSessions.delete(token);
}

function cleanupActiveQueueSessions(now = nowMs()) {
  for (const [token, session] of activeQueueSessions.entries()) {
    const lastSeenAt = Number(session?.lastSeenAt || 0);
    if (!Number.isFinite(lastSeenAt) || now - lastSeenAt > ADMIN_QUEUE_SESSION_TTL_MS) {
      activeQueueSessions.delete(token);
    }
  }
}

function createQueueSession(req) {
  const now = nowMs();
  cleanupActiveQueueSessions(now);
  const token = crypto.randomBytes(32).toString("base64url");
  const ua = String(req.headers["user-agent"] || "");
  const uaHash = ua ? crypto.createHash("sha256").update(ua).digest("hex").slice(0, 64) : "";
  activeQueueSessions.set(token, {
    createdAt: now,
    lastSeenAt: now,
    ip: normalizeIp(getClientIp(req)),
    uaHash,
  });
  return token;
}

function getQueueSession(req) {
  const cookies = parseCookies(req);
  const token = String(cookies[ADMIN_QUEUE_AUTH_COOKIE] || "").trim();
  if (!token) return null;
  const now = nowMs();
  const session = activeQueueSessions.get(token);
  if (!session) return null;
  if (now - Number(session.lastSeenAt || 0) > ADMIN_QUEUE_SESSION_TTL_MS) {
    activeQueueSessions.delete(token);
    return null;
  }

  const reqIp = normalizeIp(getClientIp(req));
  if (session.ip && reqIp && session.ip !== reqIp) {
    activeQueueSessions.delete(token);
    return null;
  }

  const reqUa = String(req.headers["user-agent"] || "");
  const reqUaHash = reqUa ? crypto.createHash("sha256").update(reqUa).digest("hex").slice(0, 64) : "";
  if (session.uaHash && reqUaHash && session.uaHash !== reqUaHash) {
    activeQueueSessions.delete(token);
    return null;
  }

  session.lastSeenAt = now;
  activeQueueSessions.set(token, session);
  if (Math.random() < 0.01) cleanupActiveQueueSessions(now);
  return { token, ...session };
}

function invalidateQueueSession(req) {
  const cookies = parseCookies(req);
  const token = String(cookies[ADMIN_QUEUE_AUTH_COOKIE] || "").trim();
  if (!token) return;
  activeQueueSessions.delete(token);
}

function cleanupActiveInvestorSessions(now = nowMs()) {
  for (const [token, session] of activeInvestorSessions.entries()) {
    const lastSeenAt = Number(session?.lastSeenAt || 0);
    if (!Number.isFinite(lastSeenAt) || now - lastSeenAt > INVESTOR_SESSION_TTL_MS) {
      activeInvestorSessions.delete(token);
    }
  }
}

function createInvestorSession(req, account) {
  const now = nowMs();
  cleanupActiveInvestorSessions(now);
  const token = crypto.randomBytes(32).toString("base64url");
  const ua = String(req.headers["user-agent"] || "");
  const uaHash = ua ? crypto.createHash("sha256").update(ua).digest("hex").slice(0, 64) : "";
  activeInvestorSessions.set(token, {
    accountId: Number(account?.id || 0),
    role: String(account?.role || "investor"),
    createdAt: now,
    lastSeenAt: now,
    ip: normalizeIp(getClientIp(req)),
    uaHash,
  });
  return token;
}

function getInvestorSession(req) {
  const cookies = parseCookies(req);
  const token = String(cookies[INVESTOR_AUTH_COOKIE] || "").trim();
  if (!token) return null;
  const now = nowMs();
  const session = activeInvestorSessions.get(token);
  if (!session) return null;
  if (now - Number(session.lastSeenAt || 0) > INVESTOR_SESSION_TTL_MS) {
    activeInvestorSessions.delete(token);
    return null;
  }
  const reqIp = normalizeIp(getClientIp(req));
  if (session.ip && reqIp && session.ip !== reqIp) {
    activeInvestorSessions.delete(token);
    return null;
  }
  const reqUa = String(req.headers["user-agent"] || "");
  const reqUaHash = reqUa ? crypto.createHash("sha256").update(reqUa).digest("hex").slice(0, 64) : "";
  if (session.uaHash && reqUaHash && session.uaHash !== reqUaHash) {
    activeInvestorSessions.delete(token);
    return null;
  }
  session.lastSeenAt = now;
  activeInvestorSessions.set(token, session);
  if (Math.random() < 0.01) cleanupActiveInvestorSessions(now);
  return { token, ...session };
}

function invalidateInvestorSession(req) {
  const cookies = parseCookies(req);
  const token = String(cookies[INVESTOR_AUTH_COOKIE] || "").trim();
  if (!token) return;
  activeInvestorSessions.delete(token);
}

function clearInvestorSessionsForAccountId(accountId) {
  const targetId = Number(accountId || 0);
  if (!Number.isInteger(targetId) || targetId <= 0) return;
  for (const [token, session] of activeInvestorSessions.entries()) {
    if (Number(session?.accountId || 0) !== targetId) continue;
    activeInvestorSessions.delete(token);
  }
}

function cleanupActiveUserSessions(now = nowMs()) {
  for (const [uid, session] of activeUserSessions.entries()) {
    const lastSeen = Number(session?.lastSeenAt || 0);
    if (!Number.isFinite(lastSeen) || now - lastSeen > ONLINE_STALE_MS) {
      activeUserSessions.delete(uid);
    }
  }
}

function touchUserSession(userId, phone) {
  const uid = Number(userId);
  if (!Number.isInteger(uid) || uid <= 0) return;
  const now = nowMs();
  const prev = activeUserSessions.get(uid);
  if (prev && now - Number(prev.lastSeenAt || 0) < 5000) return;
  activeUserSessions.set(uid, {
    lastSeenAt: now,
    phone: String(phone || ""),
  });
  if (activeUserSessions.size > 20000 || (activeUserSessions.size > 0 && Math.random() < 0.01)) {
    cleanupActiveUserSessions(now);
  }
}

function getOnlineUserIds(now = nowMs()) {
  cleanupActiveUserSessions(now);
  const ids = new Set();
  for (const [uid, session] of activeUserSessions.entries()) {
    const lastSeen = Number(session?.lastSeenAt || 0);
    if (Number.isFinite(lastSeen) && now - lastSeen <= ONLINE_WINDOW_MS) {
      ids.add(uid);
    }
  }
  return ids;
}

function parseJwtUser(req) {
  const cookies = parseCookies(req);
  const token = cookies[AUTH_COOKIE];
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (!payload || !Number.isInteger(payload.uid) || typeof payload.phone !== "string") return null;
    const authVersion = Math.max(1, Number(payload?.av || 1));
    touchUserSession(payload.uid, payload.phone);
    return { id: payload.uid, phone: payload.phone, authVersion };
  } catch {
    return null;
  }
}

function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

function normalizeIp(ip) {
  if (!ip || typeof ip !== "string") return "unknown";
  let out = ip.trim();
  if (!out) return "unknown";
  if (out.startsWith("::ffff:")) out = out.slice(7);
  if (out.startsWith("[") && out.endsWith("]")) out = out.slice(1, -1);
  return out;
}

function ipv4ToInt(ip) {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  const nums = parts.map((part) => Number(part));
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
  return ((nums[0] * 256 + nums[1]) * 256 + nums[2]) * 256 + nums[3];
}

function isIpInCidr(ip, cidr) {
  const [base, rawMask] = cidr.split("/");
  const maskBits = Number(rawMask);
  const ipInt = ipv4ToInt(ip);
  const baseInt = ipv4ToInt(base);
  if (ipInt === null || baseInt === null || !Number.isInteger(maskBits) || maskBits < 0 || maskBits > 32) {
    return false;
  }
  const mask = maskBits === 0 ? 0 : (0xffffffff << (32 - maskBits)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

function isAdminIpAllowed(req) {
  if (!ADMIN_IP_ALLOWLIST.length) return true;
  const ip = normalizeIp(getClientIp(req));
  return ADMIN_IP_ALLOWLIST.some((rule) => {
    const normalizedRule = normalizeIp(rule);
    if (normalizedRule.includes("/")) return isIpInCidr(ip, normalizedRule);
    return ip === normalizedRule;
  });
}

function cleanupPublicRateLimitBuckets(now = nowMs()) {
  for (const [bucketKey, bucket] of publicRateLimitBuckets.entries()) {
    if (!bucket || !Number.isFinite(bucket.resetAt) || now >= bucket.resetAt + 120_000) {
      publicRateLimitBuckets.delete(bucketKey);
    }
  }
}

function getPublicRateLimitKey(req, policy, pathname) {
  const ip = normalizeIp(getClientIp(req));
  const mode = policy?.keyMode || "ip";
  if (mode === "user_or_ip") {
    const auth = parseJwtUser(req);
    if (auth && Number.isInteger(auth.id) && auth.id > 0) {
      return `${pathname}:u:${auth.id}`;
    }
  }
  return `${pathname}:ip:${ip}`;
}

function checkPublicRateLimit(req, res, pathname) {
  const policyKey = `${String(req.method || "GET").toUpperCase()}:${pathname}`;
  const policy = PUBLIC_RATE_LIMIT_POLICIES[policyKey];
  if (!policy) return true;

  const now = nowMs();
  if (publicRateLimitBuckets.size > 80_000 || (publicRateLimitBuckets.size > 0 && Math.random() < 0.01)) {
    cleanupPublicRateLimitBuckets(now);
  }
  const bucketKey = getPublicRateLimitKey(req, policy, pathname);
  const existing = publicRateLimitBuckets.get(bucketKey);
  let bucket = existing;

  if (!bucket || now >= bucket.resetAt) {
    bucket = {
      count: 0,
      resetAt: now + Math.max(500, Number(policy.windowMs) || 1_000),
    };
  }

  bucket.count += 1;
  publicRateLimitBuckets.set(bucketKey, bucket);
  if (bucket.count <= Number(policy.max || 1)) return true;

  const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
  res.setHeader("Retry-After", String(retryAfterSec));
  json(res, 429, {
    error: "Too many requests. Please wait and retry.",
    retryAfterSec,
  });
  return false;
}

function isPesapalConfigured() {
  return !!(PESAPAL_CONSUMER_KEY && PESAPAL_CONSUMER_SECRET);
}

function resolvePublicOrigin(req) {
  const protoHeader = String(req?.headers?.["x-forwarded-proto"] || "").split(",")[0].trim().toLowerCase();
  const proto = protoHeader || (req?.socket?.encrypted ? "https" : "http");
  const host = String(req?.headers?.host || "").trim();
  if (!host) return "";
  return `${proto}://${host}`;
}

function resolvePesapalCallbackUrl(req) {
  if (PESAPAL_CALLBACK_URL) return PESAPAL_CALLBACK_URL;
  const origin = resolvePublicOrigin(req);
  return origin ? `${origin}/api/payments/pesapal/callback` : "";
}

function resolvePesapalIpnUrl(req) {
  if (PESAPAL_IPN_URL) return PESAPAL_IPN_URL;
  const origin = resolvePublicOrigin(req);
  return origin ? `${origin}/api/payments/pesapal/ipn` : "";
}

function generatePesapalMerchantReference(userId) {
  const suffix = crypto.randomBytes(4).toString("hex");
  return `dep-${Number(userId)}-${Date.now()}-${suffix}`.slice(0, 64);
}

function randomDigits(length) {
  const size = Math.max(1, Math.floor(Number(length) || 1));
  let out = "";
  while (out.length < size) {
    out += Math.floor(Math.random() * 10);
  }
  return out.slice(0, size);
}

async function allocateUniquePlayerCodeWithConn(conn) {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const digitsLen = attempt < 40 ? 4 : 5;
    const candidate = `P${randomDigits(digitsLen)}`;
    const [rows] = await conn.query("SELECT id FROM users WHERE player_code = ? LIMIT 1", [candidate]);
    if (!rows.length) return candidate;
  }
  const fallback = `P${Date.now().toString().slice(-6)}${randomDigits(2)}`;
  return fallback.slice(0, 12);
}

async function allocateUniqueWithdrawalRefWithConn(conn) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const candidate = `WD${Date.now().toString().slice(-8)}${randomDigits(4)}`;
    const [rows] = await conn.query(
      "SELECT id FROM withdrawal_requests WHERE public_ref = ? LIMIT 1",
      [candidate]
    );
    if (!rows.length) return candidate;
  }
  return `WD${Date.now()}${randomDigits(6)}`.slice(0, 20);
}

function normalizeWithdrawalRequestSource(value) {
  const raw = String(value || "").trim().toLowerCase();
  if (raw === WITHDRAW_REQUEST_SOURCE_INVESTOR_PORTAL) return WITHDRAW_REQUEST_SOURCE_INVESTOR_PORTAL;
  return raw === WITHDRAW_REQUEST_SOURCE_ADMIN_LOCKED_WALLET
    ? WITHDRAW_REQUEST_SOURCE_ADMIN_LOCKED_WALLET
    : WITHDRAW_REQUEST_SOURCE_USER_WALLET;
}

function isAdminLockedWithdrawalRow(row) {
  return normalizeWithdrawalRequestSource(row?.request_source) === WITHDRAW_REQUEST_SOURCE_ADMIN_LOCKED_WALLET;
}

function isInvestorPortalWithdrawalRow(row) {
  return normalizeWithdrawalRequestSource(row?.request_source) === WITHDRAW_REQUEST_SOURCE_INVESTOR_PORTAL;
}

async function backfillMissingPlayerCodes() {
  const [rows] = await pool.query(
    "SELECT id FROM users WHERE player_code IS NULL OR player_code = '' ORDER BY id ASC LIMIT 2000"
  );
  if (!rows.length) return;
  await withTransaction(async (conn) => {
    for (const row of rows) {
      const id = Number(row.id);
      if (!Number.isInteger(id) || id <= 0) continue;
      const code = await allocateUniquePlayerCodeWithConn(conn);
      await conn.query("UPDATE users SET player_code = ? WHERE id = ? AND (player_code IS NULL OR player_code = '')", [code, id]);
    }
  });
}

async function backfillMissingWithdrawalRefs() {
  const [rows] = await pool.query(
    "SELECT id FROM withdrawal_requests WHERE public_ref IS NULL OR public_ref = '' ORDER BY id ASC LIMIT 4000"
  );
  if (!rows.length) return;
  await withTransaction(async (conn) => {
    for (const row of rows) {
      const id = Number(row.id);
      if (!Number.isInteger(id) || id <= 0) continue;
      const ref = await allocateUniqueWithdrawalRefWithConn(conn);
      await conn.query(
        "UPDATE withdrawal_requests SET public_ref = ? WHERE id = ? AND (public_ref IS NULL OR public_ref = '')",
        [ref, id]
      );
    }
  });
}

async function backfillWithdrawalRecipientPhones() {
  // Repair legacy rows that were queued with blank/locked payout phones.
  const [rows] = await pool.query(
    `SELECT w.id, u.phone AS user_phone
     FROM withdrawal_requests w
     INNER JOIN users u ON u.id = w.user_id
     WHERE
       COALESCE(w.request_source, 'user_wallet') = 'user_wallet'
       AND
       (w.phone IS NULL OR TRIM(w.phone) = '' OR w.phone = ?)
       AND u.phone IS NOT NULL AND TRIM(u.phone) <> ''
     ORDER BY w.id DESC
     LIMIT 5000`,
    [ADMIN_WITHDRAW_LOCKED_PHONE]
  );
  if (!rows.length) return 0;

  let updated = 0;
  await withTransaction(async (conn) => {
    for (const row of rows) {
      const id = Number(row.id);
      const phone = normalizePhone(row.user_phone);
      if (!Number.isInteger(id) || id <= 0 || !phone) continue;
      const [result] = await conn.query(
        "UPDATE withdrawal_requests SET phone = ? WHERE id = ?",
        [phone, id]
      );
      updated += Number(result?.affectedRows || 0);
    }
  });
  return updated;
}

async function requeueAutoTimeoutRefundedWithdrawals() {
  const [rows] = await pool.query(
    `SELECT id, user_id, amount, total_platform_cost, admin_surplus
     FROM withdrawal_requests
     WHERE status = 'failed'
       AND COALESCE(request_source, 'user_wallet') = 'user_wallet'
       AND processed_by = 'system:auto_timeout'
       AND (failure_reason IS NULL OR failure_reason = '' OR failure_reason = 'Payout timed out. Funds refunded automatically.')
     ORDER BY id ASC
     LIMIT 5000`
  );
  if (!rows.length) return { found: 0, requeued: 0, skipped: 0 };

  let requeued = 0;
  let skipped = 0;
  await withTransaction(async (conn) => {
    const [[house]] = await conn.query(
      "SELECT bankroll, bonus_vault_balance FROM house_state WHERE id = 1 FOR UPDATE"
    );
    let houseBankroll = round2(asNumber(house?.bankroll, 0));
    let bonusVault = round2(asNumber(house?.bonus_vault_balance, 0));

    for (const row of rows) {
      const id = Number(row.id);
      const uid = Number(row.user_id);
      const amount = round2(asNumber(row.amount, 0));
      const totalPlatformCost = round2(asNumber(row.total_platform_cost, 0));
      const adminSurplus = round2(asNumber(row.admin_surplus, 0));
      if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(uid) || uid <= 0 || amount <= 0 || totalPlatformCost <= 0) {
        skipped += 1;
        continue;
      }

      const [[lockedReq]] = await conn.query(
        "SELECT id, status, processed_by FROM withdrawal_requests WHERE id = ? FOR UPDATE",
        [id]
      );
      if (!lockedReq || String(lockedReq.status) !== "failed" || String(lockedReq.processed_by || "") !== "system:auto_timeout") {
        skipped += 1;
        continue;
      }

      const [[wallet]] = await conn.query(
        "SELECT balance FROM wallets WHERE user_id = ? FOR UPDATE",
        [uid]
      );
      const walletBalance = round2(asNumber(wallet?.balance, 0));
      if (!wallet || walletBalance < amount || houseBankroll < totalPlatformCost) {
        skipped += 1;
        continue;
      }

      const newWalletBalance = round2(walletBalance - amount);
      houseBankroll = round2(houseBankroll - totalPlatformCost);
      bonusVault = round2(bonusVault + adminSurplus);

      const refId = `wd-requeue-${id}-${Date.now()}`;
      await conn.query("UPDATE wallets SET balance = ? WHERE user_id = ?", [newWalletBalance, uid]);
      await conn.query("UPDATE house_state SET bankroll = ?, bonus_vault_balance = ? WHERE id = 1", [houseBankroll, bonusVault]);
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (?, 'user', 'debit', ?, ?, 'withdraw_requeue', ?, ?)`,
        [uid, amount, newWalletBalance, refId, `Re-queued withdrawal #${id} after timeout auto-refund rollback`]
      );
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (NULL, 'house', 'debit', ?, ?, 'withdraw_requeue', ?, ?)`,
        [totalPlatformCost, houseBankroll, refId, `Re-queued withdrawal #${id} rollover`]
      );
      if (adminSurplus > 0) {
        await conn.query(
          `INSERT INTO bonus_vault_ledger (direction, amount, balance_after, note)
           VALUES ('credit', ?, ?, ?)`,
          [adminSurplus, bonusVault, `Re-queued withdrawal surplus #${id}`]
        );
      }
      await conn.query(
        `UPDATE withdrawal_requests
         SET status = 'queued', failure_reason = NULL, processed_by = NULL, processed_at = NULL
         WHERE id = ?`,
        [id]
      );
      requeued += 1;
    }
  });

  return {
    found: rows.length,
    requeued,
    skipped,
  };
}

function normalizePesapalStatus(raw) {
  const value = String(raw || "").trim().toUpperCase();
  if (!value) return "PENDING";
  if (value === "COMPLETED") return "COMPLETED";
  if (value === "INVALID" || value === "FAILED" || value === "REVERSED") return "FAILED";
  return "PENDING";
}

function normalizeIntaSendDepositStatus(raw) {
  const value = String(raw || "").trim().toUpperCase();
  if (!value) return "PENDING";
  if (
    value === "COMPLETE"
    || value === "COMPLETED"
    || value === "SUCCESS"
    || value === "SUCCESSFUL"
    || value === "PAID"
  ) {
    return "COMPLETED";
  }
  if (
    value === "FAILED"
    || value === "INVALID"
    || value === "CANCELLED"
    || value === "CANCELED"
    || value === "DECLINED"
    || value === "REJECTED"
    || value === "EXPIRED"
    || value === "REVERSED"
  ) {
    return "FAILED";
  }
  return "PENDING";
}

function extractPesapalOrderIdentifiers(source) {
  const data = source && typeof source === "object" ? source : {};
  const orderTrackingId = String(
    data.orderTrackingId
    || data.OrderTrackingId
    || data.order_tracking_id
    || ""
  ).trim();
  const merchantReference = String(
    data.orderMerchantReference
    || data.OrderMerchantReference
    || data.merchantReference
    || data.id
    || ""
  ).trim();
  return { orderTrackingId, merchantReference };
}

function extractIntaSendInvoiceId(source) {
  const data = source && typeof source === "object" ? source : {};
  return String(
    data.invoiceId
    || data.invoice_id
    || data.invoice?.invoice_id
    || data.invoice?.id
    || data.id
    || data.tracking_id
    || ""
  ).trim();
}

function isIntaSendDepositConfigured() {
  return Boolean(INTASEND_PUBLISHABLE_KEY && INTASEND_SECRET_KEY);
}

function computeIntaSendDepositFees(amount, providerFeeTotal = 0) {
  const gross = round2(asNumber(amount, 0));
  const providerFee = round2(Math.max(0, asNumber(providerFeeTotal, 0)));
  const fees = computePesapalDepositFees(gross);
  const netSettledToHouse = round2(Math.max(0, gross - providerFee));
  const netCreditedToUser = round2(Math.max(0, netSettledToHouse - fees.platformFeeTotal));
  const houseCreditAmount = round2(Math.max(0, netSettledToHouse - fees.ownerShareCandidate));
  return {
    ...fees,
    providerFeeBase: providerFee,
    providerFeeVat: 0,
    providerFeeTotal: providerFee,
    netSettledToHouse,
    netCreditedToUser,
    houseCreditAmount,
  };
}

async function pesapalRequest(pathname, options = {}) {
  const method = String(options.method || "GET").toUpperCase();
  const headers = {
    Accept: "application/json",
    ...(options.headers || {}),
  };
  const body = options.body !== undefined ? JSON.stringify(options.body) : undefined;
  if (body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PESAPAL_TIMEOUT_MS);
  const target = `${PESAPAL_BASE_URL}${pathname}`;
  try {
    const response = await fetch(target, {
      method,
      headers,
      body,
      signal: controller.signal,
    });
    const payloadText = await response.text();
    let payload = {};
    if (payloadText) {
      try {
        payload = JSON.parse(payloadText);
      } catch {
        payload = { raw: payloadText };
      }
    }
    if (!response.ok) {
      const err = new Error(
        String(payload?.error?.message || payload?.message || payload?.error || `PesaPal HTTP ${response.status}`)
      );
      err.code = "PESAPAL_HTTP";
      err.status = response.status;
      err.payload = payload;
      throw err;
    }
    return payload;
  } catch (err) {
    if (String(err?.name || "").toLowerCase() === "aborterror") {
      const timeoutErr = new Error("PesaPal request timed out");
      timeoutErr.code = "PESAPAL_TIMEOUT";
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

async function getPesapalAccessToken(forceRefresh = false) {
  if (!isPesapalConfigured()) {
    const err = new Error("PesaPal is not configured");
    err.code = "PESAPAL_CONFIG";
    throw err;
  }
  const now = nowMs();
  if (!forceRefresh && pesapalTokenCache.token && now < pesapalTokenCache.expiresAt) {
    return pesapalTokenCache.token;
  }

  const out = await pesapalRequest("/api/Auth/RequestToken", {
    method: "POST",
    body: {
      consumer_key: PESAPAL_CONSUMER_KEY,
      consumer_secret: PESAPAL_CONSUMER_SECRET,
    },
  });

  const token = String(out?.token || out?.access_token || "").trim();
  if (!token) {
    const err = new Error("PesaPal token response missing token");
    err.code = "PESAPAL_AUTH";
    throw err;
  }
  const expiresSec = Math.max(60, Number(out?.expires_in || 300));
  pesapalTokenCache.token = token;
  pesapalTokenCache.expiresAt = now + (expiresSec - 30) * 1000;
  return token;
}

async function pesapalApi(pathname, options = {}) {
  const token = await getPesapalAccessToken(false);
  try {
    return await pesapalRequest(pathname, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    });
  } catch (err) {
    if (err.code === "PESAPAL_HTTP" && Number(err.status) === 401) {
      const fresh = await getPesapalAccessToken(true);
      return pesapalRequest(pathname, {
        ...options,
        headers: {
          Authorization: `Bearer ${fresh}`,
          ...(options.headers || {}),
        },
      });
    }
    throw err;
  }
}

async function getPesapalNotificationId(req) {
  if (PESAPAL_NOTIFICATION_ID) return PESAPAL_NOTIFICATION_ID;
  const now = nowMs();
  if (pesapalNotificationCache.id && now < pesapalNotificationCache.expiresAt) {
    return pesapalNotificationCache.id;
  }
  const ipnUrl = resolvePesapalIpnUrl(req);
  if (!ipnUrl) {
    const err = new Error("Missing PesaPal IPN URL");
    err.code = "PESAPAL_CONFIG";
    throw err;
  }
  const out = await pesapalApi("/api/URLSetup/RegisterIPN", {
    method: "POST",
    body: {
      url: ipnUrl,
      ipn_notification_type: PESAPAL_IPN_METHOD,
    },
  });
  const ipnId = String(out?.ipn_id || out?.ipnId || "").trim();
  if (!ipnId) {
    const err = new Error("PesaPal IPN registration failed");
    err.code = "PESAPAL_IPN";
    throw err;
  }
  pesapalNotificationCache.id = ipnId;
  pesapalNotificationCache.expiresAt = now + 24 * 60 * 60 * 1000;
  return ipnId;
}

function isIntaSendConfigured() {
  return Boolean(INTASEND_PUBLISHABLE_KEY && INTASEND_SECRET_KEY && INTASEND_WALLET_ID);
}

function httpsJsonRequest(target, options = {}) {
  return new Promise((resolve, reject) => {
    const url = target instanceof URL ? target : new URL(String(target));
    const method = String(options.method || "GET").toUpperCase();
    const headers = {
      Accept: "application/json",
      ...(options.headers || {}),
    };
    const body = options.body !== undefined ? JSON.stringify(options.body) : undefined;
    if (body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
    if (body && !headers["Content-Length"]) headers["Content-Length"] = Buffer.byteLength(body);

    const req = https.request({
      protocol: url.protocol,
      hostname: url.hostname,
      port: url.port || (url.protocol === "https:" ? 443 : 80),
      path: `${url.pathname}${url.search}`,
      method,
      headers,
    }, (response) => {
      let payloadText = "";
      response.setEncoding("utf8");
      response.on("data", (chunk) => {
        payloadText += chunk;
      });
      response.on("end", () => {
        let payload = {};
        if (payloadText) {
          try {
            payload = JSON.parse(payloadText);
          } catch {
            payload = { raw: payloadText };
          }
        }
        resolve({
          ok: Number(response.statusCode || 0) >= 200 && Number(response.statusCode || 0) < 300,
          status: Number(response.statusCode || 0),
          payload,
        });
      });
    });

    req.setTimeout(Math.max(1, Number(options.timeoutMs) || 10_000), () => {
      req.destroy(new Error("HTTPS request timed out"));
    });
    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });
}

async function intasendCollectionRequest(pathname, payload) {
  if (!isIntaSendDepositConfigured()) {
    const err = new Error("IntaSend is not configured");
    err.code = "INTASEND_CONFIG";
    throw err;
  }
  const target = new URL(pathname, `${INTASEND_PAYOUT_BASE_URL.replace(/\/+$/, "")}/`);
  try {
    const response = await httpsJsonRequest(target, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${INTASEND_SECRET_KEY}`,
        Accept: "application/json",
        "Content-Type": "application/json",
        INTASEND_PUBLIC_API_KEY: INTASEND_PUBLISHABLE_KEY,
      },
      body: {
        ...(payload || {}),
        public_key: INTASEND_PUBLISHABLE_KEY,
      },
      timeoutMs: INTASEND_PAYOUT_TIMEOUT_MS,
    });
    const payloadOut = response.payload || {};
    if (!response.ok) {
      const err = new Error(
        String(payloadOut?.detail || payloadOut?.error || payloadOut?.message || `IntaSend HTTP ${response.status}`)
      );
      err.code = "INTASEND_HTTP";
      err.status = response.status;
      err.payload = payloadOut;
      throw err;
    }
    return payloadOut;
  } catch (err) {
    if (String(err?.message || "").toLowerCase().includes("timed out")) {
      const timeoutErr = new Error("IntaSend request timed out");
      timeoutErr.code = "INTASEND_TIMEOUT";
      throw timeoutErr;
    }
    throw err;
  }
}

async function intasendPayoutRequest(pathname, payload) {
  if (!isIntaSendConfigured()) {
    const err = new Error("IntaSend is not configured");
    err.code = "INTASEND_CONFIG";
    throw err;
  }
  const body = {
    ...(payload || {}),
  };
  if (!body.public_key) {
    body.public_key = INTASEND_PUBLISHABLE_KEY;
  }
  const target = new URL(pathname, `${INTASEND_PAYOUT_BASE_URL.replace(/\/+$/, "")}/`);
  try {
    const response = await httpsJsonRequest(target, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${INTASEND_SECRET_KEY}`,
        Accept: "application/json",
        "Content-Type": "application/json",
        INTASEND_PUBLIC_API_KEY: INTASEND_PUBLISHABLE_KEY,
      },
      body,
      timeoutMs: INTASEND_PAYOUT_TIMEOUT_MS,
    });
    const payloadOut = response.payload || {};
    if (!response.ok) {
      const err = new Error(
        String(payloadOut?.detail || payloadOut?.error || payloadOut?.message || `IntaSend HTTP ${response.status}`)
      );
      err.code = "INTASEND_HTTP";
      err.status = response.status;
      err.payload = payloadOut;
      throw err;
    }
    return payloadOut;
  } catch (err) {
    if (String(err?.message || "").toLowerCase().includes("timed out")) {
      const timeoutErr = new Error("IntaSend request timed out");
      timeoutErr.code = "INTASEND_TIMEOUT";
      throw timeoutErr;
    }
    throw err;
  }
}

async function fetchIntaSendWalletSnapshot() {
  if (!isIntaSendConfigured()) return null;
  const pathname = INTASEND_WALLET_ID
    ? `/api/v1/wallets/${encodeURIComponent(INTASEND_WALLET_ID)}/`
    : "/api/v1/wallets/";
  try {
    const response = await httpsJsonRequest(`https://api.intasend.com${pathname}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${INTASEND_SECRET_KEY}`,
        Accept: "application/json",
        INTASEND_PUBLIC_API_KEY: INTASEND_PUBLISHABLE_KEY,
      },
      timeoutMs: INTASEND_PAYOUT_TIMEOUT_MS,
    });
    const payload = response.payload || {};
    if (!response.ok) {
      const err = new Error(
        String(payload?.detail || payload?.error || payload?.message || `IntaSend HTTP ${response.status}`)
      );
      err.code = "INTASEND_HTTP";
      err.status = response.status;
      err.payload = payload;
      throw err;
    }
    const candidate = Array.isArray(payload?.results)
      ? payload.results.find((row) => String(row?.wallet_id || "").trim() === INTASEND_WALLET_ID) || payload.results[0]
      : payload;
    if (!candidate || typeof candidate !== "object") return null;
    return {
      walletId: String(candidate.wallet_id || INTASEND_WALLET_ID || "").trim(),
      label: String(candidate.label || "").trim() || null,
      currency: String(candidate.currency || "").trim().toUpperCase() || "KES",
      walletType: String(candidate.wallet_type || "").trim().toUpperCase() || null,
      canDisburse: candidate.can_disburse === true,
      currentBalance: round2(asNumber(candidate.current_balance, 0)),
      availableBalance: round2(asNumber(candidate.available_balance, 0)),
      updatedAt: candidate.updated_at ? new Date(candidate.updated_at).getTime() : null,
    };
  } catch (err) {
    if (String(err?.message || "").toLowerCase().includes("timed out")) {
      const timeoutErr = new Error("IntaSend request timed out");
      timeoutErr.code = "INTASEND_TIMEOUT";
      throw timeoutErr;
    }
    throw err;
  }
}

function parseIntaSendPayoutResponse(resp) {
  const tx = Array.isArray(resp?.transactions) ? resp.transactions[0] : null;
  const trackingId = String(
    resp?.tracking_id
    || resp?.trackingId
    || resp?.batch_reference
    || resp?.batch_reference_id
    || ""
  ).trim();
  const statusCode = String(resp?.status_code || resp?.statusCode || "").trim().toUpperCase();
  const statusText = String(resp?.status || resp?.status_text || "").trim();
  const txStatusCode = String(tx?.status_code || tx?.statusCode || "").trim().toUpperCase();
  const txStatus = String(tx?.status || "").trim();
  const providerReference = String(
    tx?.provider_reference || tx?.providerReference || tx?.transaction_id || ""
  ).trim();
  const failureReason = String(
    tx?.failed_reason || tx?.failure_reason || resp?.detail || resp?.error || resp?.message || ""
  ).trim();

  const success =
    txStatusCode.startsWith("TS100")
    || /success|successful|completed/i.test(txStatus)
    || statusCode.startsWith("BC100")
    || /success|successful|completed/i.test(statusText);

  const failure =
    txStatusCode.startsWith("TF")
    || txStatusCode.startsWith("TC")
    || /failed|rejected|cancelled|canceled/i.test(txStatus)
    || statusCode.startsWith("BF")
    || statusCode.startsWith("BE")
    || /failed|rejected|cancelled|canceled/i.test(statusText);

  return {
    trackingId,
    statusCode,
    statusText,
    txStatusCode,
    txStatus,
    providerReference,
    failureReason,
    success,
    failure,
  };
}

async function initiateIntaSendPayout(row) {
  const amount = round2(asNumber(row.net_amount ?? row.netAmount ?? row.amount, 0));
  if (!Number.isFinite(amount) || amount <= 0) {
    const err = new Error("Invalid payout amount");
    err.code = "INTASEND_AMOUNT";
    throw err;
  }
  const phone = normalizePhone(row.phone || "");
  if (!phone) {
    const err = new Error("Invalid payout phone");
    err.code = "INTASEND_PHONE";
    throw err;
  }

  const batchRef = row && row.public_ref ? String(row.public_ref).trim() : "";
  const payload = {
    currency: "KES",
    requires_approval: INTASEND_PAYOUT_REQUIRES_APPROVAL ? "YES" : "NO",
    provider: INTASEND_PAYOUT_PROVIDER,
    wallet_id: INTASEND_WALLET_ID,
    transactions: [
      {
        name: "CrashLift User",
        account: phone,
        amount: amount.toFixed(2),
        narrative: String(`CrashLift payout ${row.public_ref || row.id || ""}`)
          .replace(/[^A-Za-z0-9 _-]/g, "")
          .trim(),
      },
    ],
  };
  if (batchRef) {
    payload.batch_reference = batchRef;
  }

  const response = await intasendPayoutRequest("/api/v1/send-money/initiate/", payload);
  if (INTASEND_PAYOUT_REQUIRES_APPROVAL) {
    try {
      return await intasendPayoutRequest("/api/v1/send-money/approve/", response);
    } catch {
      return response;
    }
  }
  return response;
}

async function fetchIntaSendPayoutStatus(trackingId) {
  if (!trackingId) {
    const err = new Error("Missing IntaSend tracking id");
    err.code = "INTASEND_TRACKING";
    throw err;
  }
  return intasendPayoutRequest("/api/v1/send-money/status/", { tracking_id: trackingId });
}

function hashUserAgent(req) {
  const ua = String(req?.headers?.["user-agent"] || "").trim();
  if (!ua) return "none";
  return crypto.createHash("sha256").update(ua).digest("hex").slice(0, 32);
}

function pruneTrustedSessionDevices(signal, now = nowMs()) {
  if (!(signal?.trustedDevices instanceof Map)) {
    signal.trustedDevices = new Map();
    return;
  }
  for (const [deviceId, entry] of signal.trustedDevices.entries()) {
    const lastSeenAt = Number(entry?.lastSeenAt || 0);
    if (!Number.isFinite(lastSeenAt) || now - lastSeenAt > USER_SESSION_TRUSTED_DEVICE_TTL_MS) {
      signal.trustedDevices.delete(deviceId);
    }
  }
}

function cleanupUserActionGuards(now = nowMs()) {
  for (const [uid, guard] of userActionGuards.entries()) {
    const lastSeenAt = Number(guard?.lastSeenAt || 0);
    if (!Number.isFinite(lastSeenAt) || now - lastSeenAt > 2 * 60 * 60 * 1000) {
      userActionGuards.delete(uid);
    }
  }
}

function cleanupUserSessionSignals(now = nowMs()) {
  for (const [uid, session] of userSessionSignals.entries()) {
    const lastSeenAt = Number(session?.lastSeenAt || 0);
    if (!Number.isFinite(lastSeenAt) || now - lastSeenAt > 2 * 60 * 60 * 1000) {
      userSessionSignals.delete(uid);
      continue;
    }
    pruneTrustedSessionDevices(session, now);
    if (now - Number(session?.windowStart || 0) > USER_SESSION_SIGNAL_WINDOW_MS) {
      session.windowStart = now;
      session.ipHits = new Map([[session.lastIp || "unknown", 1]]);
      session.uaHits = new Map([[session.lastUa || "none", 1]]);
      session.score = 0;
      userSessionSignals.set(uid, session);
    }
  }
}

function ensureUserActionGuard(userId, now = nowMs()) {
  const uid = Number(userId);
  if (!Number.isInteger(uid) || uid <= 0) return null;
  let guard = userActionGuards.get(uid);
  if (!guard) {
    guard = {
      blockedUntil: 0,
      lastSeenAt: now,
      actions: {},
    };
  }
  guard.lastSeenAt = now;
  userActionGuards.set(uid, guard);
  return guard;
}

function enforceUserActionGuard(res, userId, action) {
  const uid = Number(userId);
  const rule = USER_ACTION_RULES[action];
  if (!Number.isInteger(uid) || uid <= 0 || !rule) return true;
  const now = nowMs();
  if (userActionGuards.size > 20000 || (userActionGuards.size > 0 && Math.random() < 0.01)) {
    cleanupUserActionGuards(now);
  }
  const guard = ensureUserActionGuard(uid, now);
  if (!guard) return true;
  if (now < Number(guard.blockedUntil || 0)) {
    const retryAfterSec = Math.max(1, Math.ceil((Number(guard.blockedUntil) - now) / 1000));
    res.setHeader("Retry-After", String(retryAfterSec));
    json(res, 429, {
      error: "Too many rapid actions. Please wait briefly and retry.",
      retryAfterSec,
    });
    return false;
  }

  const actionState = guard.actions[action] || {
    lastAt: 0,
    windowStart: now,
    inWindow: 0,
    strikes: 0,
    strikeAt: 0,
  };

  if (now - Number(actionState.windowStart || 0) > rule.burstWindowMs) {
    actionState.windowStart = now;
    actionState.inWindow = 0;
  }
  actionState.inWindow += 1;

  const interval = now - Number(actionState.lastAt || 0);
  const tooFast = Number(actionState.lastAt || 0) > 0 && interval < rule.minIntervalMs;
  const burstExceeded = actionState.inWindow > rule.burstMax;

  if (now - Number(actionState.strikeAt || 0) > rule.strikeDecayMs) {
    actionState.strikes = 0;
  }

  if (tooFast || burstExceeded) {
    actionState.strikes += 1;
    actionState.strikeAt = now;
    if (actionState.strikes >= rule.maxStrikes) {
      guard.blockedUntil = now + rule.cooldownMs;
      const retryAfterSec = Math.max(1, Math.ceil(rule.cooldownMs / 1000));
      guard.actions[action] = actionState;
      userActionGuards.set(uid, guard);
      res.setHeader("Retry-After", String(retryAfterSec));
      json(res, 429, {
        error: "Action rate limit reached. Please wait and retry.",
        retryAfterSec,
      });
      return false;
    }
    guard.actions[action] = actionState;
    userActionGuards.set(uid, guard);
    json(res, 429, { error: "Action too fast. Slow down and try again." });
    return false;
  }

  actionState.lastAt = now;
  guard.actions[action] = actionState;
  userActionGuards.set(uid, guard);
  return true;
}

function inspectUserSessionIntegrity(req, userId) {
  const uid = Number(userId);
  if (!Number.isInteger(uid) || uid <= 0) return { ok: true };
  const now = nowMs();
  if (userSessionSignals.size > 20000 || (userSessionSignals.size > 0 && Math.random() < 0.01)) {
    cleanupUserSessionSignals(now);
  }
  const ip = normalizeIp(getClientIp(req));
  const uaHash = hashUserAgent(req);
  const deviceId = getUserDeviceId(req);

  let signal = userSessionSignals.get(uid);
  if (!signal) {
    const trustedDevices = new Map();
    if (deviceId) {
      trustedDevices.set(deviceId, { lastSeenAt: now, uaHash, ip });
    }
    signal = {
      windowStart: now,
      lastSeenAt: now,
      lastIp: ip,
      lastUa: uaHash,
      lastDeviceId: deviceId || "",
      ipHits: new Map([[ip, 1]]),
      uaHits: new Map([[uaHash, 1]]),
      trustedDevices,
      score: 0,
      blockedUntil: 0,
    };
    userSessionSignals.set(uid, signal);
    return { ok: true };
  }

  if (now < Number(signal.blockedUntil || 0)) {
    return {
      ok: false,
      status: 401,
      error: "Session verification failed. Please login again.",
      code: "SESSION_REVERIFY_REQUIRED",
      clearCookie: true,
    };
  }

  if (now - Number(signal.windowStart || 0) > USER_SESSION_SIGNAL_WINDOW_MS) {
    signal.windowStart = now;
    signal.ipHits = new Map([[ip, 1]]);
    signal.uaHits = new Map([[uaHash, 1]]);
    signal.score = 0;
  } else {
    signal.ipHits.set(ip, Number(signal.ipHits.get(ip) || 0) + 1);
    signal.uaHits.set(uaHash, Number(signal.uaHits.get(uaHash) || 0) + 1);
  }

  pruneTrustedSessionDevices(signal, now);
  let trustedDevice = false;
  let trustedLimitExceeded = false;
  if (deviceId) {
    const knownDevice = signal.trustedDevices.get(deviceId);
    if (knownDevice) {
      trustedDevice = true;
      signal.trustedDevices.set(deviceId, { lastSeenAt: now, uaHash, ip });
    } else if (signal.trustedDevices.size < USER_SESSION_TRUSTED_DEVICE_MAX) {
      trustedDevice = true;
      signal.trustedDevices.set(deviceId, { lastSeenAt: now, uaHash, ip });
    } else {
      trustedLimitExceeded = true;
    }
  }

  const switchedTrustedDevice = (
    trustedDevice
    && !!deviceId
    && !!signal.lastDeviceId
    && signal.lastDeviceId !== deviceId
    && signal.trustedDevices.has(signal.lastDeviceId)
  );
  const uaChanged = !!signal.lastUa && signal.lastUa !== uaHash;
  const ipChanged = !!signal.lastIp && signal.lastIp !== ip;
  if (!switchedTrustedDevice) {
    if (uaChanged) signal.score += 2;
    if (ipChanged) signal.score += 1;
  }
  if (trustedLimitExceeded) signal.score += 3;
  if (signal.ipHits.size > USER_SESSION_IP_MAX) signal.score += 2;
  if (signal.uaHits.size > USER_SESSION_UA_MAX) signal.score += 3;
  signal.score = Math.max(0, Math.min(20, Number(signal.score || 0)));

  if (signal.score >= USER_SESSION_BLOCK_SCORE) {
    signal.blockedUntil = now + USER_SESSION_BLOCK_MS;
    signal.lastSeenAt = now;
    signal.lastIp = ip;
    signal.lastUa = uaHash;
    signal.lastDeviceId = deviceId || "";
    userSessionSignals.set(uid, signal);
    console.warn(`[security] Suspicious session pattern blocked for user ${uid}`);
    void insertAdminAudit({
      actor: `system:session-risk`,
      action: "security.session_risk_block",
      targetType: "user",
      targetId: String(uid),
      ip,
      details: {
        score: signal.score,
        uaHash,
        ipHits: signal.ipHits.size,
        uaHits: signal.uaHits.size,
        trustedDevices: signal.trustedDevices.size,
        trustedLimitExceeded,
        blockedMs: USER_SESSION_BLOCK_MS,
      },
    });
    return {
      ok: false,
      status: 401,
      error: "Session verification failed. Please login again.",
      code: "SESSION_RISK_BLOCK",
      clearCookie: true,
    };
  }

  signal.lastSeenAt = now;
  signal.lastIp = ip;
  signal.lastUa = uaHash;
  signal.lastDeviceId = deviceId || "";
  userSessionSignals.set(uid, signal);
  return { ok: true };
}

function timingSafeEqualText(a, b) {
  const aHash = crypto.createHash("sha256").update(String(a)).digest();
  const bHash = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

function verifyControlPassword(input, opts = {}) {
  const allowQueue = opts.allowQueue === true;
  const password = String(input || "");
  if (!password) return false;
  if (timingSafeEqualText(password, ADMIN_PASSWORD)) return true;
  if (allowQueue && timingSafeEqualText(password, ADMIN_QUEUE_PASSWORD)) return true;
  return false;
}

function applySecurityHeaders(req, res, opts = {}) {
  const admin = opts.admin === true;
  const csp = admin
    ? "default-src 'self'; base-uri 'self'; frame-ancestors 'none'; object-src 'none'; form-action 'self'; connect-src 'self'; img-src 'self' data:; font-src 'self' https://fonts.gstatic.com; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; media-src 'self'"
    : "default-src 'self'; base-uri 'self'; frame-ancestors 'none'; object-src 'none'; form-action 'self'; connect-src 'self'; img-src 'self' data:; font-src 'self' https://fonts.gstatic.com; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; media-src 'self'";

  res.setHeader("Content-Security-Policy", csp);
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  if (req.socket?.encrypted) {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
}

function json(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function text(res, statusCode, body, extraHeaders = {}) {
  const out = String(body || "");
  res.writeHead(statusCode, {
    "Content-Type": "text/plain; charset=utf-8",
    "Content-Length": Buffer.byteLength(out),
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end(out);
}

function readJsonBody(req, maxBytes = 1e6) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > maxBytes) {
        reject(new Error("Body too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

function assertDbNameSafe(name) {
  if (!/^[a-zA-Z0-9_]+$/.test(name)) {
    throw new Error("DB_NAME contains unsupported characters");
  }
}

async function initDatabase() {
  assertDbNameSafe(DB_NAME);
  const baseDbConfig = {
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    ...(DB_SOCKET ? { socketPath: DB_SOCKET } : {}),
  };

  try {
    const rootConn = await mysql.createConnection({
      ...baseDbConfig,
      multipleStatements: true,
    });
    await rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await rootConn.end();
  } catch (err) {
    const accessDeniedCodes = new Set([
      "ER_ACCESS_DENIED_ERROR",
      "ER_ACCESS_DENIED_NO_PASSWORD_ERROR",
      "ER_DBACCESS_DENIED_ERROR",
    ]);
    if (!accessDeniedCodes.has(err.code)) throw err;
    console.warn(
      `DB bootstrap warning (${err.code}): unable to create database automatically; continuing with existing database "${DB_NAME}".`
    );
  }

  pool = mysql.createPool({
    ...baseDbConfig,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 12,
    queueLimit: 0,
    decimalNumbers: true,
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      player_code VARCHAR(12) NULL UNIQUE,
      phone VARCHAR(32) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      password_char_len SMALLINT NULL,
      password_policy_version SMALLINT NOT NULL DEFAULT 1,
      password_changed_at DATETIME(3) NULL,
      recovery_pin_hash VARCHAR(255) NULL,
      recovery_pin_set_at DATETIME(3) NULL,
      password_reset_otp_hash VARCHAR(255) NULL,
      password_reset_otp_sent_at DATETIME(3) NULL,
      password_reset_otp_expires_at DATETIME(3) NULL,
      auth_version INT NOT NULL DEFAULT 1,
      signup_ip VARCHAR(64) NULL,
      signup_ua_hash VARCHAR(64) NULL,
      account_state ENUM('active','review','temp_ban','perm_ban') NOT NULL DEFAULT 'active',
      account_state_note VARCHAR(255) NULL,
      account_state_until DATETIME(3) NULL,
      account_state_changed_at DATETIME(3) NULL,
      account_state_changed_by VARCHAR(64) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
    ) ENGINE=InnoDB;
  `);
  await safeAddColumn("users", "signup_ip VARCHAR(64) NULL");
  await safeAddColumn("users", "signup_ua_hash VARCHAR(64) NULL");
  await safeAddColumn("users", "player_code VARCHAR(12) NULL UNIQUE");
  await safeAddColumn("users", "password_char_len SMALLINT NULL");
  await safeAddColumn("users", "password_policy_version SMALLINT NOT NULL DEFAULT 1");
  await safeAddColumn("users", "password_changed_at DATETIME(3) NULL");
  await safeAddColumn("users", "recovery_pin_hash VARCHAR(255) NULL");
  await safeAddColumn("users", "recovery_pin_set_at DATETIME(3) NULL");
  await safeAddColumn("users", "password_reset_otp_hash VARCHAR(255) NULL");
  await safeAddColumn("users", "password_reset_otp_sent_at DATETIME(3) NULL");
  await safeAddColumn("users", "password_reset_otp_expires_at DATETIME(3) NULL");
  await safeAddColumn("users", "auth_version INT NOT NULL DEFAULT 1");
  await safeAddColumn("users", "account_state ENUM('active','review','temp_ban','perm_ban') NOT NULL DEFAULT 'active'");
  await safeAddColumn("users", "account_state_note VARCHAR(255) NULL");
  await safeAddColumn("users", "account_state_until DATETIME(3) NULL");
  await safeAddColumn("users", "account_state_changed_at DATETIME(3) NULL");
  await safeAddColumn("users", "account_state_changed_by VARCHAR(64) NULL");
  await pool.query("UPDATE users SET password_changed_at = COALESCE(password_changed_at, created_at, CURRENT_TIMESTAMP(3))");

  await pool.query(`
    CREATE TABLE IF NOT EXISTS wallets (
      user_id BIGINT PRIMARY KEY,
      balance DECIMAL(18,2) NOT NULL DEFAULT 0,
      bonus_balance DECIMAL(18,2) NOT NULL DEFAULT 0,
      bonus_rollover_remaining DECIMAL(18,2) NOT NULL DEFAULT 0,
      CHECK (balance >= 0),
      CHECK (bonus_balance >= 0),
      CHECK (bonus_rollover_remaining >= 0),
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      CONSTRAINT fk_wallet_user FOREIGN KEY (user_id) REFERENCES users(id)
    ) ENGINE=InnoDB;
  `);
  await safeAddColumn("wallets", "bonus_balance DECIMAL(18,2) NOT NULL DEFAULT 0");
  await safeAddColumn("wallets", "bonus_rollover_remaining DECIMAL(18,2) NOT NULL DEFAULT 0");

  await pool.query(`
    CREATE TABLE IF NOT EXISTS growth_users (
      user_id BIGINT PRIMARY KEY,
      referral_code VARCHAR(16) NOT NULL UNIQUE,
      referred_by_user_id BIGINT NULL,
      referred_by_code VARCHAR(16) NULL,
      referred_at DATETIME(3) NULL,
      promo_inviter_user_id BIGINT NULL,
      promo_code_used VARCHAR(24) NULL,
      promo_first_deposit_bonus_credited TINYINT(1) NOT NULL DEFAULT 0,
      promo_deposit_reward_count INT NOT NULL DEFAULT 0,
      promoter_enabled TINYINT(1) NOT NULL DEFAULT 0,
      promoter_code VARCHAR(24) NULL UNIQUE,
      promoter_activated_at DATETIME(3) NULL,
      first_qualified_deposit_at DATETIME(3) NULL,
      streak_days INT NOT NULL DEFAULT 0,
      last_claim_on DATE NULL,
      last_active_on DATE NULL,
      daily_first_bet_on DATE NULL,
      daily_first_deposit_on DATE NULL,
      points_balance INT NOT NULL DEFAULT 0,
      lifetime_points INT NOT NULL DEFAULT 0,
      total_referred_users INT NOT NULL DEFAULT 0,
      total_referred_qualified INT NOT NULL DEFAULT 0,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      CONSTRAINT fk_growth_user FOREIGN KEY (user_id) REFERENCES users(id),
      CONSTRAINT fk_growth_referrer FOREIGN KEY (referred_by_user_id) REFERENCES users(id),
      CONSTRAINT fk_growth_promo_inviter FOREIGN KEY (promo_inviter_user_id) REFERENCES users(id),
      INDEX idx_growth_referrer (referred_by_user_id)
    ) ENGINE=InnoDB;
  `);
  await safeAddColumn("growth_users", "promo_inviter_user_id BIGINT NULL");
  await safeAddColumn("growth_users", "promo_code_used VARCHAR(24) NULL");
  await safeAddColumn("growth_users", "promo_first_deposit_bonus_credited TINYINT(1) NOT NULL DEFAULT 0");
  await safeAddColumn("growth_users", "promo_deposit_reward_count INT NOT NULL DEFAULT 0");
  await safeAddColumn("growth_users", "promoter_enabled TINYINT(1) NOT NULL DEFAULT 0");
  await safeAddColumn("growth_users", "promoter_code VARCHAR(24) NULL UNIQUE");
  await safeAddColumn("growth_users", "promoter_activated_at DATETIME(3) NULL");
  await safeAddColumn("growth_users", "promoter_tier VARCHAR(16) NOT NULL DEFAULT 'standard'");
  await safeAddColumn("growth_users", "promoter_tier_updated_at DATETIME(3) NULL");
  await safeAddColumn("growth_users", "promoter_last_tier_eval_at DATETIME(3) NULL");
  await safeAddColumn("growth_users", "promoter_claimed_total DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await pool.query(
    "UPDATE growth_users SET promoter_tier = 'standard' WHERE promoter_tier IS NULL OR promoter_tier NOT IN ('standard','top')"
  );

  await pool.query(`
    CREATE TABLE IF NOT EXISTS growth_events (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      user_id BIGINT NOT NULL,
      event_type VARCHAR(48) NOT NULL,
      points INT NOT NULL DEFAULT 0,
      meta TEXT NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      CONSTRAINT fk_growth_event_user FOREIGN KEY (user_id) REFERENCES users(id),
      INDEX idx_growth_events_user_time (user_id, created_at),
      INDEX idx_growth_events_type_time (event_type, created_at)
    ) ENGINE=InnoDB;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS house_state (
      id TINYINT PRIMARY KEY,
      bankroll DECIMAL(18,2) NOT NULL,
      CHECK (bankroll >= 0),
      reserve_ratio DECIMAL(6,4) NOT NULL,
      target_margin DECIMAL(6,4) NOT NULL,
      round_liability_ratio DECIMAL(6,4) NOT NULL,
      single_bet_ratio DECIMAL(6,4) NOT NULL,
      user_round_multiplier DECIMAL(6,4) NOT NULL,
      margin_floor_percent DECIMAL(6,2) NOT NULL DEFAULT 5.00,
      liquidity_floor_amount DECIMAL(18,2) NOT NULL DEFAULT 10000.00,
      daily_max_loss_cap DECIMAL(18,2) NOT NULL DEFAULT 25000.00,
      owner_income_balance DECIMAL(18,2) NOT NULL DEFAULT 0.00,
      owner_income_withdrawn DECIMAL(18,2) NOT NULL DEFAULT 0.00,
      bonus_vault_balance DECIMAL(18,2) NOT NULL DEFAULT 0.00,
      bonus_vault_withdrawn DECIMAL(18,2) NOT NULL DEFAULT 0.00,
      referral_deposit_bonus_enabled TINYINT(1) NOT NULL DEFAULT 1,
      referral_deposit_bonus_rate DECIMAL(8,4) NOT NULL DEFAULT 0.1000,
      referral_deposit_bonus_max_deposits INT NOT NULL DEFAULT 10,
      bonus_wager_multiplier DECIMAL(8,2) NOT NULL DEFAULT 3.00,
      bonus_expiry_days INT NOT NULL DEFAULT 30,
      owner_last_sweep_at DATETIME(3) NULL,
      owner_sweep_paused TINYINT(1) NOT NULL DEFAULT 0,
      betting_paused TINYINT(1) NOT NULL DEFAULT 0,
      pause_reason VARCHAR(255) NULL,
      pause_manual_only TINYINT(1) NOT NULL DEFAULT 0,
      maintenance_mode TINYINT(1) NOT NULL DEFAULT 0,
      maintenance_notice VARCHAR(320) NULL,
      daily_loss_override_until DATETIME NULL,
      total_wagered DECIMAL(18,2) NOT NULL DEFAULT 0,
      total_payout DECIMAL(18,2) NOT NULL DEFAULT 0,
      total_profit DECIMAL(18,2) NOT NULL DEFAULT 0,
      profit_protection_peak DECIMAL(18,2) NOT NULL DEFAULT 0,
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
    ) ENGINE=InnoDB;
  `);
  await safeAddColumn("house_state", "margin_floor_percent DECIMAL(6,2) NOT NULL DEFAULT 5.00");
  await safeAddColumn("house_state", "liquidity_floor_amount DECIMAL(18,2) NOT NULL DEFAULT 10000.00");
  await safeAddColumn("house_state", "daily_max_loss_cap DECIMAL(18,2) NOT NULL DEFAULT 25000.00");
  await safeAddColumn("house_state", "owner_income_balance DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await safeAddColumn("house_state", "owner_income_withdrawn DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await safeAddColumn("house_state", "bonus_vault_balance DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await safeAddColumn("house_state", "bonus_vault_withdrawn DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await safeAddColumn("house_state", "referral_deposit_bonus_enabled TINYINT(1) NOT NULL DEFAULT 1");
  await safeAddColumn("house_state", "referral_deposit_bonus_rate DECIMAL(8,4) NOT NULL DEFAULT 0.1000");
  await safeAddColumn("house_state", "referral_deposit_bonus_max_deposits INT NOT NULL DEFAULT 10");
  await safeAddColumn("house_state", "bonus_wager_multiplier DECIMAL(8,2) NOT NULL DEFAULT 3.00");
  await safeAddColumn("house_state", "bonus_expiry_days INT NOT NULL DEFAULT 30");
  await safeAddColumn("house_state", "owner_last_sweep_at DATETIME(3) NULL");
  await safeAddColumn("house_state", "owner_sweep_paused TINYINT(1) NOT NULL DEFAULT 0");
  await safeAddColumn("house_state", "betting_paused TINYINT(1) NOT NULL DEFAULT 0");
  await safeAddColumn("house_state", "pause_reason VARCHAR(255) NULL");
  await safeAddColumn("house_state", "pause_manual_only TINYINT(1) NOT NULL DEFAULT 0");
  await safeAddColumn("house_state", "maintenance_mode TINYINT(1) NOT NULL DEFAULT 0");
  await safeAddColumn("house_state", "maintenance_notice VARCHAR(320) NULL");
  await safeAddColumn("house_state", "daily_loss_override_until DATETIME NULL");
  await safeAddColumn("house_state", "profit_protection_peak DECIMAL(18,2) NOT NULL DEFAULT 0");
  await safeAddColumn("house_state", "promoter_commission_pool DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await safeAddColumn("house_state", "promoter_commission_paid_total DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await safeAddColumn("house_state", "promoter_first_reward_rate DECIMAL(8,4) NOT NULL DEFAULT 0.0200");
  await safeAddColumn("house_state", "promoter_first_reward_max_deposits INT NOT NULL DEFAULT 5");
  await safeAddColumn("house_state", "promoter_standard_reward_rate DECIMAL(8,4) NOT NULL DEFAULT 0.0150");
  await safeAddColumn("house_state", "promoter_top_reward_rate DECIMAL(8,4) NOT NULL DEFAULT 0.0200");
  await safeAddColumn("house_state", "promoter_owner_min_share_rate DECIMAL(8,4) NOT NULL DEFAULT 0.0350");
  await safeAddColumn("house_state", "promoter_auto_tier_enabled TINYINT(1) NOT NULL DEFAULT 1");
  await safeAddColumn("house_state", "promoter_top_tier_min_referrals_30d INT NOT NULL DEFAULT 10");
  await safeAddColumn("house_state", "promoter_top_tier_min_volume_30d DECIMAL(18,2) NOT NULL DEFAULT 25000.00");
  await safeAddColumn("house_state", "promoter_top_tier_min_rewarded_deposits_30d INT NOT NULL DEFAULT 15");
  await safeAddColumn("house_state", "promoter_tier_review_interval_minutes INT NOT NULL DEFAULT 30");
  await safeAddColumn("house_state", "promoter_hold_minutes_standard INT NOT NULL DEFAULT 120");
  await safeAddColumn("house_state", "promoter_hold_minutes_top INT NOT NULL DEFAULT 45");
  await safeAddColumn("house_state", "promoter_claim_min_amount DECIMAL(18,2) NOT NULL DEFAULT 10.00");

  await pool.query(`
    CREATE TABLE IF NOT EXISTS rounds (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      nonce BIGINT NOT NULL UNIQUE,
      crash_cap DECIMAL(8,2) NOT NULL,
      crash_point DECIMAL(8,2) NOT NULL,
      status ENUM('waiting','running','crashed') NOT NULL,
      wait_starts_at DATETIME(3) NOT NULL,
      run_starts_at DATETIME(3) NULL,
      crash_at DATETIME(3) NULL,
      crashed_at DATETIME(3) NULL,
      total_wagered DECIMAL(18,2) NOT NULL DEFAULT 0,
      projected_payout DECIMAL(18,2) NOT NULL DEFAULT 0,
      settled_payout DECIMAL(18,2) NOT NULL DEFAULT 0,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ) ENGINE=InnoDB;
  `);
  await safeAddColumn("rounds", "crash_cap DECIMAL(8,2) NOT NULL DEFAULT 1.00");
  await pool.query("UPDATE rounds SET crash_cap = crash_point WHERE crash_cap IS NULL OR crash_cap <= 0");

  await pool.query(`
    CREATE TABLE IF NOT EXISTS bets (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      round_id BIGINT NOT NULL,
      user_id BIGINT NOT NULL,
      amount DECIMAL(18,2) NOT NULL,
      CHECK (amount > 0),
      cash_amount_used DECIMAL(18,2) NOT NULL DEFAULT 0,
      bonus_amount_used DECIMAL(18,2) NOT NULL DEFAULT 0,
      auto_cashout DECIMAL(8,2) NULL,
      potential_payout DECIMAL(18,2) NOT NULL,
      CHECK (potential_payout >= 0),
      status ENUM('placed','cashed','lost','cancelled','rejected') NOT NULL DEFAULT 'placed',
      cashout_multiplier DECIMAL(8,2) NULL,
      payout DECIMAL(18,2) NOT NULL DEFAULT 0,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      settled_at DATETIME(3) NULL,
      CONSTRAINT fk_bet_round FOREIGN KEY (round_id) REFERENCES rounds(id),
      CONSTRAINT fk_bet_user FOREIGN KEY (user_id) REFERENCES users(id),
      INDEX idx_bets_round_status (round_id, status),
      INDEX idx_bets_user_status (user_id, status)
    ) ENGINE=InnoDB;
  `);
  await safeAddColumn("bets", "cash_amount_used DECIMAL(18,2) NOT NULL DEFAULT 0");
  await safeAddColumn("bets", "bonus_amount_used DECIMAL(18,2) NOT NULL DEFAULT 0");

  await pool.query(`
    CREATE TABLE IF NOT EXISTS wallet_ledger (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      user_id BIGINT NULL,
      actor ENUM('user','house') NOT NULL,
      direction ENUM('credit','debit') NOT NULL,
      amount DECIMAL(18,2) NOT NULL,
      balance_after DECIMAL(18,2) NOT NULL,
      ref_type VARCHAR(32) NOT NULL,
      ref_id VARCHAR(64) NOT NULL,
      note VARCHAR(255) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      INDEX idx_ledger_user_time (user_id, created_at)
    ) ENGINE=InnoDB;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS owner_income_ledger (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      direction ENUM('credit','debit') NOT NULL,
      amount DECIMAL(18,2) NOT NULL,
      balance_after DECIMAL(18,2) NOT NULL,
      note VARCHAR(255) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      INDEX idx_owner_income_ledger_time (created_at)
    ) ENGINE=InnoDB;
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS bonus_vault_ledger (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      direction ENUM('credit','debit') NOT NULL,
      amount DECIMAL(18,2) NOT NULL,
      balance_after DECIMAL(18,2) NOT NULL,
      note VARCHAR(255) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      INDEX idx_bonus_vault_ledger_time (created_at)
    ) ENGINE=InnoDB;
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS promoter_commission_ledger (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      direction ENUM('credit','debit') NOT NULL,
      amount DECIMAL(18,2) NOT NULL,
      balance_after DECIMAL(18,2) NOT NULL,
      note VARCHAR(255) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      INDEX idx_promoter_commission_ledger_time (created_at)
    ) ENGINE=InnoDB;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS feedback_messages (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      user_id BIGINT NULL,
      phone VARCHAR(32) NULL,
      category VARCHAR(32) NOT NULL DEFAULT 'general',
      message TEXT NOT NULL,
      status ENUM('open','resolved') NOT NULL DEFAULT 'open',
      admin_note VARCHAR(255) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      resolved_at DATETIME(3) NULL,
      CONSTRAINT fk_feedback_user FOREIGN KEY (user_id) REFERENCES users(id),
      INDEX idx_feedback_status_created (status, created_at),
      INDEX idx_feedback_user_created (user_id, created_at)
    ) ENGINE=InnoDB;
  `);
  await safeAddColumn("feedback_messages", "user_id BIGINT NULL");
  await safeAddColumn("feedback_messages", "phone VARCHAR(32) NULL");
  await safeAddColumn("feedback_messages", "category VARCHAR(32) NOT NULL DEFAULT 'general'");
  await safeAddColumn("feedback_messages", "status ENUM('open','resolved') NOT NULL DEFAULT 'open'");
  await safeAddColumn("feedback_messages", "admin_note VARCHAR(255) NULL");
  await safeAddColumn("feedback_messages", "resolved_at DATETIME(3) NULL");
  await safeAddColumn("feedback_messages", "screenshot_path VARCHAR(255) NULL");
  await safeAddColumn("feedback_messages", "screenshot_mime VARCHAR(32) NULL");
  await safeAddColumn("feedback_messages", "screenshot_size_bytes INT NOT NULL DEFAULT 0");

  await pool.query(`
    CREATE TABLE IF NOT EXISTS referral_deposit_bonus (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      referrer_user_id BIGINT NOT NULL,
      referred_user_id BIGINT NOT NULL,
      deposit_ref_id VARCHAR(64) NOT NULL UNIQUE,
      deposit_amount DECIMAL(18,2) NOT NULL,
      bonus_amount DECIMAL(18,2) NOT NULL,
      status ENUM('active','claimed','expired') NOT NULL DEFAULT 'active',
      claimed_at DATETIME(3) NULL,
      expires_at DATETIME(3) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      CONSTRAINT fk_ref_dep_bonus_referrer FOREIGN KEY (referrer_user_id) REFERENCES users(id),
      CONSTRAINT fk_ref_dep_bonus_referred FOREIGN KEY (referred_user_id) REFERENCES users(id),
      INDEX idx_ref_dep_bonus_referrer_status (referrer_user_id, status, created_at),
      INDEX idx_ref_dep_bonus_referred_created (referred_user_id, created_at)
    ) ENGINE=InnoDB;
  `);
  await safeAddColumn("referral_deposit_bonus", "claimed_at DATETIME(3) NULL");
  try {
    await pool.query(
      "ALTER TABLE referral_deposit_bonus MODIFY COLUMN status ENUM('active','claimed','expired') NOT NULL DEFAULT 'active'"
    );
  } catch {
    // Keep startup resilient on older DB variants; existing enum values still function.
  }
  await pool.query(`
    CREATE TABLE IF NOT EXISTS promoter_deposit_rewards (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      promoter_user_id BIGINT NOT NULL,
      promoted_user_id BIGINT NOT NULL,
      deposit_ref_id VARCHAR(64) NOT NULL UNIQUE,
      source_deposit_ref_id VARCHAR(64) NOT NULL,
      deposit_amount DECIMAL(18,2) NOT NULL,
      reward_amount DECIMAL(18,2) NOT NULL,
      reward_rate DECIMAL(8,4) NOT NULL DEFAULT 0.0000,
      reward_tier VARCHAR(16) NOT NULL DEFAULT 'standard',
      reward_kind VARCHAR(16) NOT NULL DEFAULT 'direct',
      reward_status ENUM('pending','claimable','paid','rejected') NOT NULL DEFAULT 'paid',
      hold_until DATETIME(3) NULL,
      claimable_at DATETIME(3) NULL,
      paid_at DATETIME(3) NULL,
      paid_ref_id VARCHAR(64) NULL,
      note VARCHAR(255) NULL,
      sequence_no INT NOT NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      CONSTRAINT fk_promoter_rewards_promoter FOREIGN KEY (promoter_user_id) REFERENCES users(id),
      CONSTRAINT fk_promoter_rewards_user FOREIGN KEY (promoted_user_id) REFERENCES users(id),
      INDEX idx_promoter_rewards_promoter (promoter_user_id, created_at),
      INDEX idx_promoter_rewards_user (promoted_user_id, created_at)
    ) ENGINE=InnoDB;
  `);
  await safeAddColumn("promoter_deposit_rewards", "source_deposit_ref_id VARCHAR(64) NOT NULL DEFAULT ''");
  await safeAddColumn("promoter_deposit_rewards", "reward_rate DECIMAL(8,4) NOT NULL DEFAULT 0.0000");
  await safeAddColumn("promoter_deposit_rewards", "reward_tier VARCHAR(16) NOT NULL DEFAULT 'standard'");
  await safeAddColumn("promoter_deposit_rewards", "reward_kind VARCHAR(16) NOT NULL DEFAULT 'direct'");
  await safeAddColumn("promoter_deposit_rewards", "reward_status ENUM('pending','claimable','paid','rejected') NOT NULL DEFAULT 'paid'");
  await safeAddColumn("promoter_deposit_rewards", "hold_until DATETIME(3) NULL");
  await safeAddColumn("promoter_deposit_rewards", "claimable_at DATETIME(3) NULL");
  await safeAddColumn("promoter_deposit_rewards", "paid_at DATETIME(3) NULL");
  await safeAddColumn("promoter_deposit_rewards", "paid_ref_id VARCHAR(64) NULL");
  await safeAddColumn("promoter_deposit_rewards", "note VARCHAR(255) NULL");
  await safeEnsureIndex("CREATE INDEX idx_promoter_rewards_status_hold ON promoter_deposit_rewards (reward_status, hold_until)");
  await safeEnsureIndex(
    "CREATE INDEX idx_promoter_rewards_promoter_kind_created ON promoter_deposit_rewards (promoter_user_id, reward_kind, created_at)"
  );
  await pool.query(
    "ALTER TABLE promoter_deposit_rewards MODIFY COLUMN reward_kind VARCHAR(24) NOT NULL DEFAULT 'direct'"
  ).catch(() => {});
  await pool.query(
    `UPDATE promoter_deposit_rewards
     SET claimable_at = COALESCE(claimable_at, created_at),
         paid_at = COALESCE(paid_at, created_at),
         paid_ref_id = COALESCE(paid_ref_id, CONCAT('legacy-paid-', id)),
         note = COALESCE(note, 'Legacy promoter reward row (already credited to wallet)'),
         source_deposit_ref_id = COALESCE(NULLIF(source_deposit_ref_id, ''), deposit_ref_id)
     WHERE reward_status = 'paid'`
  );
  await pool.query(
    `UPDATE promoter_deposit_rewards
     SET source_deposit_ref_id = COALESCE(NULLIF(source_deposit_ref_id, ''), deposit_ref_id)
     WHERE source_deposit_ref_id IS NULL OR source_deposit_ref_id = ''`
  );
  await pool.query(
    "UPDATE promoter_deposit_rewards SET reward_tier = 'standard' WHERE reward_tier IS NULL OR reward_tier NOT IN ('standard','top')"
  );
  await pool.query(
    "UPDATE promoter_deposit_rewards SET reward_kind = 'ladder' WHERE reward_kind = 'qualified'"
  );
  await pool.query(
    "UPDATE promoter_deposit_rewards SET reward_kind = 'direct' WHERE reward_kind IS NULL OR reward_kind NOT IN ('direct','indirect','ladder')"
  );
  await pool.query(`
    CREATE TABLE IF NOT EXISTS payment_deposits (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      user_id BIGINT NOT NULL,
      provider VARCHAR(24) NOT NULL,
      merchant_reference VARCHAR(64) NOT NULL UNIQUE,
      order_tracking_id VARCHAR(96) NULL UNIQUE,
      amount DECIMAL(18,2) NOT NULL,
      currency VARCHAR(8) NOT NULL DEFAULT 'KES',
      status ENUM('PENDING','COMPLETED','FAILED') NOT NULL DEFAULT 'PENDING',
      redirect_url TEXT NULL,
      payment_status_description VARCHAR(64) NULL,
      confirmation_code VARCHAR(128) NULL,
      payment_method VARCHAR(64) NULL,
      paid_amount DECIMAL(18,2) NULL,
      wagered_amount DECIMAL(18,2) NOT NULL DEFAULT 0.00,
      credited_at DATETIME(3) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      CONSTRAINT fk_payment_deposits_user FOREIGN KEY (user_id) REFERENCES users(id),
      INDEX idx_payment_deposits_user_created (user_id, created_at),
      INDEX idx_payment_deposits_status_created (status, created_at)
    ) ENGINE=InnoDB;
  `);
  await safeAddColumn("payment_deposits", "order_tracking_id VARCHAR(96) NULL");
  await safeAddColumn("payment_deposits", "status ENUM('PENDING','COMPLETED','FAILED') NOT NULL DEFAULT 'PENDING'");
  await safeAddColumn("payment_deposits", "redirect_url TEXT NULL");
  await safeAddColumn("payment_deposits", "payment_status_description VARCHAR(64) NULL");
  await safeAddColumn("payment_deposits", "confirmation_code VARCHAR(128) NULL");
  await safeAddColumn("payment_deposits", "payment_method VARCHAR(64) NULL");
  await safeAddColumn("payment_deposits", "paid_amount DECIMAL(18,2) NULL");
  await safeAddColumn("payment_deposits", "wagered_amount DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await safeAddColumn("payment_deposits", "credited_at DATETIME(3) NULL");

  await pool.query(`
    CREATE TABLE IF NOT EXISTS deposit_bonus_locks (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      beneficiary_user_id BIGINT NOT NULL,
      source_user_id BIGINT NOT NULL,
      source_deposit_id BIGINT NOT NULL,
      source_deposit_ref_id VARCHAR(64) NOT NULL,
      source_deposit_amount DECIMAL(18,2) NOT NULL,
      bonus_amount DECIMAL(18,2) NOT NULL,
      unlocked_amount DECIMAL(18,2) NOT NULL DEFAULT 0.00,
      lock_type ENUM('referral_claim','promo_first_deposit') NOT NULL,
      status ENUM('locked','released') NOT NULL DEFAULT 'locked',
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      released_at DATETIME(3) NULL,
      CONSTRAINT fk_bonus_lock_beneficiary FOREIGN KEY (beneficiary_user_id) REFERENCES users(id),
      CONSTRAINT fk_bonus_lock_source_user FOREIGN KEY (source_user_id) REFERENCES users(id),
      CONSTRAINT fk_bonus_lock_source_deposit FOREIGN KEY (source_deposit_id) REFERENCES payment_deposits(id) ON DELETE CASCADE,
      INDEX idx_bonus_locks_beneficiary_status (beneficiary_user_id, status, created_at),
      INDEX idx_bonus_locks_source_deposit (source_deposit_id, status),
      INDEX idx_bonus_locks_source_user (source_user_id, status, created_at)
    ) ENGINE=InnoDB;
  `);
  await safeAddColumn("deposit_bonus_locks", "unlocked_amount DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await safeAddColumn("deposit_bonus_locks", "lock_type ENUM('referral_claim','promo_first_deposit') NOT NULL DEFAULT 'referral_claim'");
  await safeAddColumn("deposit_bonus_locks", "status ENUM('locked','released') NOT NULL DEFAULT 'locked'");
  await safeAddColumn("deposit_bonus_locks", "released_at DATETIME(3) NULL");
  await safeAddColumn("deposit_bonus_locks", "source_deposit_ref_id VARCHAR(64) NOT NULL DEFAULT ''");
  await safeAddColumn("deposit_bonus_locks", "source_deposit_amount DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await safeAddColumn("deposit_bonus_locks", "source_user_id BIGINT NOT NULL DEFAULT 0");
  await safeAddColumn("deposit_bonus_locks", "beneficiary_user_id BIGINT NOT NULL DEFAULT 0");
  await safeAddColumn("deposit_bonus_locks", "source_deposit_id BIGINT NOT NULL DEFAULT 0");
  await safeAddColumn("referral_deposit_bonus", "source_deposit_id BIGINT NULL");
  await pool.query(
    `UPDATE referral_deposit_bonus r
     LEFT JOIN payment_deposits d ON d.merchant_reference = r.deposit_ref_id
     SET r.source_deposit_id = d.id
     WHERE (r.source_deposit_id IS NULL OR r.source_deposit_id = 0) AND d.id IS NOT NULL`
  );
  await pool.query(`
    CREATE TABLE IF NOT EXISTS withdrawal_requests (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      user_id BIGINT NOT NULL,
      public_ref VARCHAR(32) NULL UNIQUE,
      phone VARCHAR(32) NOT NULL,
      amount DECIMAL(18,2) NOT NULL,
      tax DECIMAL(18,2) NOT NULL,
      net_amount DECIMAL(18,2) NOT NULL,
      b2c_fee DECIMAL(18,2) NOT NULL DEFAULT 0.00,
      provider_fee DECIMAL(18,2) NOT NULL DEFAULT 0.00,
      total_platform_cost DECIMAL(18,2) NOT NULL,
      admin_surplus DECIMAL(18,2) NOT NULL DEFAULT 0.00,
      request_source VARCHAR(32) NOT NULL DEFAULT 'user_wallet',
      source_owner_amount DECIMAL(18,2) NOT NULL DEFAULT 0.00,
      source_bonus_amount DECIMAL(18,2) NOT NULL DEFAULT 0.00,
      status ENUM('queued','processing','sent','failed') NOT NULL DEFAULT 'queued',
      provider_reference VARCHAR(128) NULL,
      failure_reason VARCHAR(255) NULL,
      processed_by VARCHAR(64) NULL,
      processed_at DATETIME(3) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      CONSTRAINT fk_withdrawal_requests_user FOREIGN KEY (user_id) REFERENCES users(id),
      INDEX idx_withdrawal_requests_status_created (status, created_at),
      INDEX idx_withdrawal_requests_user_created (user_id, created_at)
    ) ENGINE=InnoDB;
  `);
  await safeAddColumn("withdrawal_requests", "b2c_fee DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await safeAddColumn("withdrawal_requests", "provider_fee DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await safeAddColumn("withdrawal_requests", "public_ref VARCHAR(32) NULL UNIQUE");
  await safeAddColumn("withdrawal_requests", "total_platform_cost DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await safeAddColumn("withdrawal_requests", "admin_surplus DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await safeAddColumn("withdrawal_requests", "request_source VARCHAR(32) NOT NULL DEFAULT 'user_wallet'");
  await safeAddColumn("withdrawal_requests", "source_owner_amount DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await safeAddColumn("withdrawal_requests", "source_bonus_amount DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await safeAddColumn("withdrawal_requests", "provider_reference VARCHAR(128) NULL");
  await safeAddColumn("withdrawal_requests", "failure_reason VARCHAR(255) NULL");
  await safeAddColumn("withdrawal_requests", "processed_by VARCHAR(64) NULL");
  await safeAddColumn("withdrawal_requests", "processed_at DATETIME(3) NULL");
  await safeAddColumn("withdrawal_requests", "investor_account_id BIGINT NULL");
  await ensureWithdrawalRequestStatusEnum();
  await safeEnsureIndex("CREATE INDEX idx_withdraw_req_phone_status_created ON withdrawal_requests (phone, status, created_at)");
  await safeEnsureIndex("CREATE INDEX idx_withdraw_req_source_phone_status_created ON withdrawal_requests (request_source, phone, status, created_at)");
  await safeEnsureIndex("CREATE INDEX idx_withdraw_req_source_investor_status_created ON withdrawal_requests (request_source, investor_account_id, status, created_at)");
  await safeEnsureIndex("CREATE INDEX idx_wallet_ledger_user_ref_created ON wallet_ledger (user_id, ref_type, created_at)");
  await safeEnsureIndex("CREATE INDEX idx_wallet_ledger_actor_ref_created ON wallet_ledger (actor, ref_type, created_at)");

  await pool.query(`
    CREATE TABLE IF NOT EXISTS notifications (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      scope ENUM('all','user') NOT NULL,
      target_user_id BIGINT NULL,
      title VARCHAR(120) NOT NULL,
      message TEXT NOT NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      CONSTRAINT fk_notifications_target_user FOREIGN KEY (target_user_id) REFERENCES users(id),
      INDEX idx_notifications_scope_time (scope, created_at),
      INDEX idx_notifications_user_time (target_user_id, created_at)
    ) ENGINE=InnoDB;
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS notification_reads (
      notification_id BIGINT NOT NULL,
      user_id BIGINT NOT NULL,
      read_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      PRIMARY KEY (notification_id, user_id),
      CONSTRAINT fk_notification_reads_notification FOREIGN KEY (notification_id) REFERENCES notifications(id),
      CONSTRAINT fk_notification_reads_user FOREIGN KEY (user_id) REFERENCES users(id),
      INDEX idx_notification_reads_user_time (user_id, read_at)
    ) ENGINE=InnoDB;
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS admin_audit_log (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      actor VARCHAR(64) NOT NULL,
      action VARCHAR(64) NOT NULL,
      target_type VARCHAR(32) NULL,
      target_id VARCHAR(64) NULL,
      details TEXT NULL,
      ip VARCHAR(64) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      INDEX idx_admin_audit_time (created_at),
      INDEX idx_admin_audit_action_time (action, created_at)
    ) ENGINE=InnoDB;
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS investor_accounts (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      display_name VARCHAR(120) NOT NULL,
      phone VARCHAR(32) NOT NULL UNIQUE,
      passcode_hash VARCHAR(255) NOT NULL,
      role ENUM('admin','investor') NOT NULL DEFAULT 'investor',
      status ENUM('active','disabled','deleted') NOT NULL DEFAULT 'active',
      allocation_percent DECIMAL(8,4) NOT NULL DEFAULT 0.0000,
      balance DECIMAL(18,2) NOT NULL DEFAULT 0.00,
      lifetime_allocated DECIMAL(18,2) NOT NULL DEFAULT 0.00,
      lifetime_withdrawn DECIMAL(18,2) NOT NULL DEFAULT 0.00,
      created_by_account_id BIGINT NULL,
      notes VARCHAR(255) NULL,
      last_login_at DATETIME(3) NULL,
      last_distribution_at DATETIME(3) NULL,
      last_withdrawal_at DATETIME(3) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      CONSTRAINT fk_investor_accounts_creator FOREIGN KEY (created_by_account_id) REFERENCES investor_accounts(id),
      INDEX idx_investor_accounts_role_status (role, status),
      INDEX idx_investor_accounts_status_updated (status, updated_at)
    ) ENGINE=InnoDB;
  `);
  await pool.query(
    "ALTER TABLE investor_accounts MODIFY COLUMN status ENUM('active','disabled','deleted') NOT NULL DEFAULT 'active'"
  ).catch(() => {});
  await safeAddColumn("investor_accounts", "notes VARCHAR(255) NULL");
  await safeAddColumn("investor_accounts", "last_login_at DATETIME(3) NULL");
  await safeAddColumn("investor_accounts", "last_distribution_at DATETIME(3) NULL");
  await safeAddColumn("investor_accounts", "last_withdrawal_at DATETIME(3) NULL");
  await safeAddColumn("investor_accounts", "lifetime_allocated DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await safeAddColumn("investor_accounts", "lifetime_withdrawn DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await safeAddColumn("investor_accounts", "password_reset_otp_hash VARCHAR(255) NULL");
  await safeAddColumn("investor_accounts", "password_reset_otp_sent_at DATETIME(3) NULL");
  await safeAddColumn("investor_accounts", "password_reset_otp_expires_at DATETIME(3) NULL");
  await pool.query(`
    CREATE TABLE IF NOT EXISTS investor_ledger (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      investor_account_id BIGINT NOT NULL,
      direction ENUM('credit','debit') NOT NULL,
      amount DECIMAL(18,2) NOT NULL,
      balance_after DECIMAL(18,2) NOT NULL,
      entry_type VARCHAR(32) NOT NULL,
      ref_id VARCHAR(64) NULL,
      note VARCHAR(255) NULL,
      metadata_json TEXT NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      CONSTRAINT fk_investor_ledger_account FOREIGN KEY (investor_account_id) REFERENCES investor_accounts(id),
      INDEX idx_investor_ledger_account_time (investor_account_id, created_at),
      INDEX idx_investor_ledger_type_time (entry_type, created_at),
      INDEX idx_investor_ledger_ref (ref_id)
    ) ENGINE=InnoDB;
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS investor_owner_income_sync (
      owner_income_ledger_id BIGINT PRIMARY KEY,
      source_amount DECIMAL(18,2) NOT NULL,
      distributed_total DECIMAL(18,2) NOT NULL DEFAULT 0.00,
      owner_retained_total DECIMAL(18,2) NOT NULL DEFAULT 0.00,
      share_snapshot_json TEXT NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      CONSTRAINT fk_investor_sync_owner_income FOREIGN KEY (owner_income_ledger_id) REFERENCES owner_income_ledger(id)
    ) ENGINE=InnoDB;
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS investor_portal_state (
      id TINYINT PRIMARY KEY,
      bootstrapped TINYINT(1) NOT NULL DEFAULT 0,
      bootstrap_owner_balance DECIMAL(18,2) NOT NULL DEFAULT 0.00,
      owner_income_sync_start_id BIGINT NOT NULL DEFAULT 0,
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
    ) ENGINE=InnoDB;
  `);
  await safeAddColumn("investor_portal_state", "owner_income_sync_start_id BIGINT NOT NULL DEFAULT 0");
  await pool.query(`
    CREATE TABLE IF NOT EXISTS investor_audit_log (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      actor_account_id BIGINT NULL,
      action VARCHAR(64) NOT NULL,
      target_type VARCHAR(32) NULL,
      target_id VARCHAR(64) NULL,
      details TEXT NULL,
      ip VARCHAR(64) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      CONSTRAINT fk_investor_audit_actor FOREIGN KEY (actor_account_id) REFERENCES investor_accounts(id),
      INDEX idx_investor_audit_time (created_at),
      INDEX idx_investor_audit_action_time (action, created_at)
    ) ENGINE=InnoDB;
  `);
  await pool.query(
    "INSERT INTO investor_portal_state (id, bootstrapped, bootstrap_owner_balance) VALUES (1, 0, 0.00) ON DUPLICATE KEY UPDATE id = id"
  );

  await pool.query(`
    INSERT INTO house_state (
      id, bankroll, reserve_ratio, target_margin, round_liability_ratio, single_bet_ratio, user_round_multiplier,
      margin_floor_percent, liquidity_floor_amount, daily_max_loss_cap, owner_income_balance, owner_income_withdrawn, owner_last_sweep_at,
      betting_paused, pause_reason, pause_manual_only, daily_loss_override_until,
      total_wagered, total_payout, total_profit, profit_protection_peak
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, 0, NULL, 0, NULL, 0, 0, 0, 0)
    ON DUPLICATE KEY UPDATE
      reserve_ratio = VALUES(reserve_ratio),
      target_margin = VALUES(target_margin),
      round_liability_ratio = VALUES(round_liability_ratio),
      single_bet_ratio = VALUES(single_bet_ratio),
      user_round_multiplier = VALUES(user_round_multiplier),
      margin_floor_percent = COALESCE(margin_floor_percent, VALUES(margin_floor_percent)),
      liquidity_floor_amount = COALESCE(liquidity_floor_amount, VALUES(liquidity_floor_amount)),
      daily_max_loss_cap = COALESCE(daily_max_loss_cap, VALUES(daily_max_loss_cap))
  `, [
    1,
    round2(STARTING_HOUSE_BANKROLL),
    clamp(RESERVE_RATIO, 0, 0.95),
    clamp(TARGET_MARGIN, 0.01, 0.6),
    clamp(ROUND_LIABILITY_RATIO, 0.01, 0.9),
    clamp(SINGLE_BET_RATIO, 0.001, 0.5),
    clamp(USER_ROUND_MULTIPLIER, 1, 20),
    clamp(RISK_MARGIN_FLOOR_PERCENT, -50, 100),
    round2(Math.max(0, RISK_LIQUIDITY_FLOOR_KES)),
    round2(Math.max(0, RISK_DAILY_MAX_LOSS_KES)),
    new Date(),
  ]);

  // Clean up legacy auto-pause state now that pause control is manual-only.
  await pool.query(
    `UPDATE house_state
     SET betting_paused = 0, pause_reason = NULL, pause_manual_only = 0
     WHERE id = 1 AND pause_reason LIKE 'Auto paused:%'`
  );
  await pool.query(
    "UPDATE house_state SET owner_last_sweep_at = COALESCE(owner_last_sweep_at, ?) WHERE id = 1",
    [new Date()]
  );
  await pool.query(
    `UPDATE house_state
     SET promoter_first_reward_rate = COALESCE(promoter_first_reward_rate, ?),
         promoter_first_reward_max_deposits = COALESCE(promoter_first_reward_max_deposits, ?),
         promoter_standard_reward_rate = COALESCE(promoter_standard_reward_rate, ?),
         promoter_top_reward_rate = COALESCE(promoter_top_reward_rate, ?),
         promoter_owner_min_share_rate = COALESCE(promoter_owner_min_share_rate, ?),
         promoter_auto_tier_enabled = COALESCE(promoter_auto_tier_enabled, ?),
         promoter_top_tier_min_referrals_30d = COALESCE(promoter_top_tier_min_referrals_30d, ?),
         promoter_top_tier_min_volume_30d = COALESCE(promoter_top_tier_min_volume_30d, ?),
         promoter_top_tier_min_rewarded_deposits_30d = COALESCE(promoter_top_tier_min_rewarded_deposits_30d, ?),
         promoter_tier_review_interval_minutes = COALESCE(promoter_tier_review_interval_minutes, ?),
         promoter_hold_minutes_standard = COALESCE(promoter_hold_minutes_standard, ?),
         promoter_hold_minutes_top = COALESCE(promoter_hold_minutes_top, ?),
         promoter_claim_min_amount = COALESCE(promoter_claim_min_amount, ?)
     WHERE id = 1`,
    [
      PROMOTER_FIRST_REWARD_RATE,
      PROMOTER_FIRST_REWARD_MAX_DEPOSITS,
      PROMOTER_STANDARD_REWARD_RATE,
      PROMOTER_TOP_REWARD_RATE,
      PROMOTER_OWNER_MIN_SHARE_RATE,
      PROMOTER_AUTO_TIER_ENABLED ? 1 : 0,
      PROMOTER_TOP_TIER_MIN_REFERRALS_30D,
      PROMOTER_TOP_TIER_MIN_VOLUME_30D,
      PROMOTER_TOP_TIER_MIN_REWARDED_DEPOSITS_30D,
      PROMOTER_TIER_REVIEW_INTERVAL_MINUTES,
      PROMOTER_HOLD_MINUTES_STANDARD,
      PROMOTER_HOLD_MINUTES_TOP,
      PROMOTER_CLAIM_MIN_KES,
    ]
  );
  await pool.query(
    `UPDATE house_state
     SET profit_protection_peak = GREATEST(
       COALESCE(profit_protection_peak, 0),
       ROUND(GREATEST(COALESCE(total_profit, 0), 0) * ?, 2)
     )
     WHERE id = 1`
    ,
    [PROFIT_PROTECTION_RATIO]
  );
  await pool.query(
    `UPDATE house_state
     SET maintenance_notice = COALESCE(NULLIF(TRIM(maintenance_notice), ''), ?)
     WHERE id = 1 AND maintenance_mode = 1`,
    [DEFAULT_MAINTENANCE_NOTICE]
  );

  await cleanupLegacyPasswordAccounts();
  await backfillMissingPlayerCodes();
  await backfillMissingWithdrawalRefs();
  await backfillWithdrawalRecipientPhones();
  await requeueAutoTimeoutRefundedWithdrawals();

  const [missingGrowthUsers] = await pool.query(
    `SELECT u.id
     FROM users u
     LEFT JOIN growth_users g ON g.user_id = u.id
     WHERE g.user_id IS NULL
     LIMIT 5000`
  );
  for (const row of missingGrowthUsers) {
    await withTransaction(async (conn) => {
      await ensureGrowthUserWithConn(conn, Number(row.id));
    });
  }
}

async function withTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.query("SET SESSION innodb_lock_wait_timeout = ?", [TX_LOCK_WAIT_SECONDS]);
    await conn.beginTransaction();
    const timeoutErr = new Error("Request took too long, please retry");
    timeoutErr.code = "TX_TIMEOUT";
    const result = await Promise.race([
      fn(conn),
      new Promise((_, reject) => setTimeout(() => reject(timeoutErr), TX_TIMEOUT_MS)),
    ]);
    await conn.commit();
    return result;
  } catch (err) {
    try {
      await conn.rollback();
    } catch {
      // ignore rollback errors
    }
    throw err;
  } finally {
    conn.release();
  }
}

async function purgeUsersByIdsWithConn(conn, userIds) {
  const ids = Array.from(new Set((userIds || []).map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0)));
  if (!ids.length) return 0;
  const placeholders = ids.map(() => "?").join(", ");

  await conn.query(
    `UPDATE growth_users
     SET referred_by_user_id = NULL, referred_by_code = NULL, referred_at = NULL
     WHERE referred_by_user_id IN (${placeholders})`,
    ids
  );

  const [notificationRows] = await conn.query(
    `SELECT id FROM notifications WHERE target_user_id IN (${placeholders})`,
    ids
  );
  const notificationIds = notificationRows
    .map((row) => Number(row?.id))
    .filter((id) => Number.isInteger(id) && id > 0);

  await conn.query(`DELETE FROM notification_reads WHERE user_id IN (${placeholders})`, ids);
  if (notificationIds.length) {
    const notifPlaceholders = notificationIds.map(() => "?").join(", ");
    await conn.query(
      `DELETE FROM notification_reads WHERE notification_id IN (${notifPlaceholders})`,
      notificationIds
    );
  }
  await conn.query(`DELETE FROM notifications WHERE target_user_id IN (${placeholders})`, ids);
  await conn.query(`DELETE FROM feedback_messages WHERE user_id IN (${placeholders})`, ids);
  await conn.query(`DELETE FROM payment_deposits WHERE user_id IN (${placeholders})`, ids);
  await conn.query(`DELETE FROM withdrawal_requests WHERE user_id IN (${placeholders})`, ids);
  await conn.query(
    `DELETE FROM referral_deposit_bonus
     WHERE referrer_user_id IN (${placeholders}) OR referred_user_id IN (${placeholders})`,
    ids.concat(ids)
  );
  await conn.query(
    `DELETE FROM promoter_deposit_rewards
     WHERE promoter_user_id IN (${placeholders}) OR promoted_user_id IN (${placeholders})`,
    ids.concat(ids)
  );
  await conn.query(`DELETE FROM growth_events WHERE user_id IN (${placeholders})`, ids);
  await conn.query(`DELETE FROM bets WHERE user_id IN (${placeholders})`, ids);
  await conn.query(`DELETE FROM wallet_ledger WHERE user_id IN (${placeholders})`, ids);
  await conn.query(`DELETE FROM growth_users WHERE user_id IN (${placeholders})`, ids);
  await conn.query(`DELETE FROM wallets WHERE user_id IN (${placeholders})`, ids);
  const [deleteUsers] = await conn.query(`DELETE FROM users WHERE id IN (${placeholders})`, ids);

  for (const id of ids) {
    userActionGuards.delete(id);
    userSessionSignals.delete(id);
    activeUserSessions.delete(id);
  }
  return Number(deleteUsers?.affectedRows || 0);
}

async function cleanupLegacyPasswordAccounts() {
  let totalDeleted = 0;
  while (true) {
    const [rows] = await pool.query(
      `SELECT id
       FROM users
       WHERE COALESCE(password_policy_version, 0) < ?
       ORDER BY id ASC
       LIMIT 300`,
      [USER_PASSWORD_POLICY_VERSION]
    );
    const ids = rows
      .map((row) => Number(row?.id))
      .filter((id) => Number.isInteger(id) && id > 0);
    if (!ids.length) break;

    const deleted = await withTransaction(async (conn) => purgeUsersByIdsWithConn(conn, ids));
    totalDeleted += deleted;
    if (deleted <= 0) break;
  }
  if (totalDeleted > 0) {
    console.log(`[auth] Deleted ${totalDeleted} legacy user account(s) below password policy v${USER_PASSWORD_POLICY_VERSION}.`);
  }
}

function crashPointFromNonce(nonce) {
  const safeNonce = Math.max(1, Math.trunc(asNumber(nonce, 1)));
  const idx = (safeNonce - 1) % FIXED_CRASH_POINTS.length;
  return asNumber(FIXED_CRASH_POINTS[idx], 1);
}

function deterministicNonceUnit(nonce, salt = 0) {
  const safeNonce = Math.max(1, Math.trunc(asNumber(nonce, 1)));
  const raw = Math.sin((safeNonce + salt) * 12.9898) * 43758.5453123;
  return raw - Math.floor(raw);
}

async function maybeApplyIdleRoundRealismCrash(conn, roundRow, resolvedCrashPoint, capCrashPoint) {
  const current = Math.max(1, round2(asNumber(resolvedCrashPoint, 1)));
  if (!roundRow) return current;
  const totalWagered = round2(asNumber(roundRow.total_wagered, 0));
  if (totalWagered > 0.009 || current <= 1.05 || IDLE_REALISM_EARLY_CRASH_RATE <= 0) {
    return current;
  }

  const nonce = Math.max(1, Math.trunc(asNumber(roundRow.nonce, 1)));
  const triggerRoll = deterministicNonceUnit(nonce, 17);
  if (triggerRoll >= IDLE_REALISM_EARLY_CRASH_RATE) {
    return current;
  }

  const [recentRows] = await conn.query(
    `SELECT crash_point, total_wagered
     FROM rounds
     WHERE id < ?
     ORDER BY id DESC
     LIMIT ${IDLE_REALISM_EARLY_CRASH_RECENT_BLOCK}`,
    [roundRow.id]
  );
  const hasRecentIdleEarly = recentRows.some((row) => (
    asNumber(row?.total_wagered, 0) <= 0.009
      && asNumber(row?.crash_point, 999) < 2
  ));
  if (hasRecentIdleEarly) {
    return current;
  }

  let minCrash = IDLE_REALISM_EARLY_CRASH_MIN;
  let maxCrash = IDLE_REALISM_EARLY_CRASH_MAX;
  const tierRoll = deterministicNonceUnit(nonce, 43);
  if (tierRoll > 0.84) {
    minCrash = Math.max(1.12, minCrash);
    maxCrash = Math.max(minCrash + 0.05, Math.min(2.15, maxCrash + 0.22));
  }
  if (tierRoll > 0.965) {
    minCrash = 1.01;
    maxCrash = Math.max(1.08, Math.min(1.18, maxCrash));
  }

  const spreadRoll = deterministicNonceUnit(nonce, 29);
  const targetCrash = round2(minCrash + (maxCrash - minCrash) * spreadRoll);
  const strictCap = capCrashPoint > 1 ? round2(capCrashPoint - 0.01) : 1;
  const adjusted = round2(clamp(targetCrash, 1, strictCap));
  return adjusted < current ? adjusted : current;
}

function worstCaseRoundPayoutAtMultiplier(bets, multiplier) {
  const m = Math.max(1, asNumber(multiplier, 1));
  let payout = 0;
  for (const bet of bets) {
    const amount = asNumber(bet.amount);
    if (amount <= 0) continue;
    const auto = bet.auto_cashout === null ? null : asNumber(bet.auto_cashout);
    if (auto !== null && auto >= 1.01 && auto <= m) payout += amount * auto;
    else payout += amount * m;
  }
  return round2(payout);
}

function resolveCrashPointWithinBudget(bets, capCrashPoint, payoutBudget) {
  const strictCap = capCrashPoint > 1 ? round2(capCrashPoint - 0.01) : 1;
  if (!Array.isArray(bets) || bets.length === 0) return strictCap;
  if (payoutBudget <= 0) return 1;

  const payoutAtCap = worstCaseRoundPayoutAtMultiplier(bets, strictCap);
  if (payoutAtCap <= payoutBudget) return strictCap;

  let lo = 1;
  let hi = strictCap;
  for (let i = 0; i < 28; i += 1) {
    const mid = (lo + hi) / 2;
    const payout = worstCaseRoundPayoutAtMultiplier(bets, mid);
    if (payout <= payoutBudget) lo = mid;
    else hi = mid;
  }
  return round2(Math.max(1, Math.min(strictCap, lo)));
}

async function resolveLiveRiskCrash(conn, roundRow, houseRow) {
  if (!roundRow || roundRow.status !== "running") return null;
  const runStartsAtMs = roundRow.run_starts_at ? new Date(roundRow.run_starts_at).getTime() : 0;
  if (!Number.isFinite(runStartsAtMs) || runStartsAtMs <= 0) return null;

  const now = nowMs();
  const elapsedSec = Math.max(0, (now - runStartsAtMs) / 1000);
  const currentMultiplier = Math.max(1, round2(Math.exp(GROWTH_RATE * elapsedSec)));

  const [[stakeRow]] = await conn.query(
    "SELECT COALESCE(SUM(amount),0) AS openStake FROM bets WHERE round_id = ? AND status = 'placed' FOR UPDATE",
    [roundRow.id]
  );
  const openStake = round2(asNumber(stakeRow.openStake, 0));
  if (openStake <= 0) return null;

  const payoutBudget = computeHousePayoutBudget(houseRow);
  const requiredPayoutNow = round2(openStake * currentMultiplier);
  if (requiredPayoutNow <= payoutBudget) return null;

  const safeMultiplier = openStake > 0 ? round2(payoutBudget / openStake) : 1;
  const currentCap = Math.max(1, asNumber(roundRow.crash_point, 1));
  const strictCap = currentCap > 1 ? round2(currentCap - 0.01) : 1;
  const forcedCrashPoint = round2(Math.max(1, Math.min(currentMultiplier, safeMultiplier, strictCap)));
  const forcedCrashAtMs = now;
  const forcedCrashAt = new Date(forcedCrashAtMs);

  await conn.query(
    "UPDATE rounds SET crash_point = ?, crash_at = ? WHERE id = ? AND status = 'running'",
    [forcedCrashPoint, forcedCrashAt, roundRow.id]
  );

  return {
    forced: true,
    crashPoint: forcedCrashPoint,
    crashAtMs: forcedCrashAtMs,
  };
}

async function maybeRestoreCrashToCapWhenNoOpenRisk(conn, roundRow) {
  if (!roundRow || roundRow.status !== "running") return null;

  const totalWagered = round2(asNumber(roundRow.total_wagered, 0));
  if (totalWagered <= 0.009) return null;

  const currentCrashPoint = Math.max(1, round2(asNumber(roundRow.crash_point, 1)));
  const capCrashPoint = Math.max(1, round2(asNumber(roundRow.crash_cap, currentCrashPoint)));
  if (capCrashPoint <= currentCrashPoint + 0.0001) return null;

  const [openRows] = await conn.query(
    "SELECT id FROM bets WHERE round_id = ? AND status = 'placed' LIMIT 1 FOR UPDATE",
    [roundRow.id]
  );
  if (openRows.length) return null;

  const runStartsAtMs = roundRow.run_starts_at ? new Date(roundRow.run_starts_at).getTime() : 0;
  if (!Number.isFinite(runStartsAtMs) || runStartsAtMs <= 0) return null;

  const now = nowMs();
  const elapsedSec = Math.max(0, (now - runStartsAtMs) / 1000);
  const currentMultiplier = Math.max(1, round2(Math.exp(GROWTH_RATE * elapsedSec)));
  const restoredCrashPoint = round2(Math.max(capCrashPoint, currentMultiplier + 0.01));
  const crashDelayMs = Math.log(Math.max(restoredCrashPoint, 1.0001)) / GROWTH_RATE * 1000;
  const minDelayMs = restoredCrashPoint <= 1.01 ? 8 : 120;
  const restoredCrashAtMs = Math.max(now + minDelayMs, Math.floor(runStartsAtMs + crashDelayMs));
  const restoredCrashAt = new Date(restoredCrashAtMs);

  await conn.query(
    "UPDATE rounds SET crash_point = ?, crash_at = ? WHERE id = ? AND status = 'running'",
    [restoredCrashPoint, restoredCrashAt, roundRow.id]
  );

  return {
    restored: true,
    crashPoint: restoredCrashPoint,
    crashAtMs: restoredCrashAtMs,
  };
}

async function resolveCrashPointForRoundStart(conn, roundRow, houseRow) {
  const capCrashPoint = Math.max(1, round2(asNumber(roundRow.crash_cap, asNumber(roundRow.crash_point, 1))));
  const [bets] = await conn.query(
    "SELECT amount, auto_cashout FROM bets WHERE round_id = ? AND status = 'placed' FOR UPDATE",
    [roundRow.id]
  );
  const payoutBudget = computeHousePayoutBudget(houseRow);
  const adaptiveCap = await computeAdaptiveCrashCap(conn, capCrashPoint, houseRow);
  let resolvedCrashPoint = resolveCrashPointWithinBudget(bets, adaptiveCap, payoutBudget);
  if (bets.length === 0 && asNumber(roundRow.total_wagered, 0) <= 0.009) {
    // Idle-round realism: very rare early rounds only when no real player stake exists.
    resolvedCrashPoint = await maybeApplyIdleRoundRealismCrash(conn, roundRow, resolvedCrashPoint, adaptiveCap);
  }
  return {
    crashCap: adaptiveCap,
    resolvedCrashPoint,
  };
}

async function computeAdaptiveCrashCap(conn, baseCapCrashPoint, houseRow) {
  const baseCap = Math.max(1, round2(asNumber(baseCapCrashPoint, 1)));
  if (!ADAPTIVE_MARGIN_ENABLED || baseCap <= 1.01) return baseCap;

  const windowStart = new Date(nowMs() - ADAPTIVE_MARGIN_WINDOW_MINUTES * 60 * 1000);
  const [[windowRow]] = await conn.query(
    `SELECT
      COALESCE(SUM(amount),0) AS totalWagered,
      COALESCE(SUM(payout),0) AS totalPayout
     FROM bets
     WHERE settled_at >= ?
       AND status IN ('cashed','lost')`,
    [windowStart]
  );

  const totalWagered = asNumber(windowRow?.totalWagered, 0);
  const totalPayout = asNumber(windowRow?.totalPayout, 0);

  // Do not "chase missed time": if volume is small, keep default cap unchanged.
  if (totalWagered < ADAPTIVE_MARGIN_MIN_WAGERED) return baseCap;

  const realizedMargin = totalWagered > 0 ? (totalWagered - totalPayout) / totalWagered : 0;
  const baseTarget = clamp(asNumber(houseRow?.target_margin, TARGET_MARGIN), ADAPTIVE_MARGIN_TARGET_MIN, ADAPTIVE_MARGIN_TARGET_MAX);
  const low = baseTarget - ADAPTIVE_MARGIN_DEADBAND;
  const high = baseTarget + ADAPTIVE_MARGIN_DEADBAND;

  let factor = 1;
  if (realizedMargin < low) {
    const gap = low - realizedMargin;
    const tighten = clamp(gap * ADAPTIVE_MARGIN_STRENGTH, 0, ADAPTIVE_CAP_MAX_TIGHTEN);
    factor = 1 - tighten;
  } else if (realizedMargin > high) {
    const gap = realizedMargin - high;
    const loosen = clamp(gap * ADAPTIVE_MARGIN_STRENGTH * 0.55, 0, ADAPTIVE_CAP_MAX_LOOSEN);
    factor = 1 + loosen;
  }

  const adjusted = round2(baseCap * factor);
  return clamp(adjusted, 1, Math.max(1, round2(baseCap * (1 + ADAPTIVE_CAP_MAX_LOOSEN))));
}

function getCurrentMultiplier(round, atMs = nowMs()) {
  if (!round) return 1;
  if (round.status === "waiting") return 1;
  if (round.status === "crashed") return round.crashPoint;
  if (round.status !== "running") return 1;
  const runStartsAtMs = asNumber(round.runStartsAtMs);
  if (runStartsAtMs <= 0) return 1;
  const elapsedSec = Math.max(0, (atMs - runStartsAtMs) / 1000);
  return Math.min(round.crashPoint, Math.exp(GROWTH_RATE * elapsedSec));
}

function parseDbRound(row) {
  if (!row) return null;
  const waitMs = row.wait_starts_at ? new Date(row.wait_starts_at).getTime() : null;
  const runMs = row.run_starts_at ? new Date(row.run_starts_at).getTime() : null;
  const crashMs = row.crash_at ? new Date(row.crash_at).getTime() : null;
  const crashedMs = row.crashed_at ? new Date(row.crashed_at).getTime() : null;
  const nextRoundAtMs = row.status === "crashed" && crashedMs ? crashedMs + CRASH_PAUSE_MS : null;

  return {
    id: Number(row.id),
    nonce: Number(row.nonce),
    crashCap: asNumber(row.crash_cap, asNumber(row.crash_point, 1)),
    crashPoint: asNumber(row.crash_point, 1),
    status: row.status,
    waitStartsAtMs: waitMs,
    runStartsAtMs: runMs,
    crashAtMs: crashMs,
    crashedAtMs: crashedMs,
    nextRoundAtMs,
    totalWagered: asNumber(row.total_wagered, 0),
    projectedPayout: asNumber(row.projected_payout, 0),
    settledPayout: asNumber(row.settled_payout, 0),
  };
}

async function loadLatestRound() {
  const [rows] = await pool.query("SELECT * FROM rounds ORDER BY id DESC LIMIT 1");
  if (!rows.length) return null;
  return parseDbRound(rows[0]);
}

async function loadLatestRoundWithConn(conn) {
  const [rows] = await conn.query("SELECT * FROM rounds ORDER BY id DESC LIMIT 1");
  if (!rows.length) return null;
  return parseDbRound(rows[0]);
}

async function getOpenLiability(conn, { forUpdate = false } = {}) {
  const lockClause = forUpdate ? " FOR UPDATE" : "";
  const [[row]] = await conn.query(
    `SELECT COALESCE(SUM(potential_payout),0) AS openLiability
     FROM bets
     WHERE status = 'placed'${lockClause}`
  );
  return round2(asNumber(row?.openLiability, 0));
}

async function createWaitingRound(conn, nonce) {
  const crashCap = crashPointFromNonce(nonce);
  const crashPoint = crashCap;
  const waitStartsAt = new Date(nowMs() + WAITING_MS);
  try {
    const [result] = await conn.query(
      `INSERT INTO rounds (nonce, crash_cap, crash_point, status, wait_starts_at, total_wagered, projected_payout, settled_payout)
       VALUES (?, ?, ?, 'waiting', ?, 0, 0, 0)`,
      [nonce, crashCap, crashPoint, waitStartsAt]
    );

    return {
      id: Number(result.insertId),
      nonce,
      crashCap,
      crashPoint,
      status: "waiting",
      waitStartsAtMs: waitStartsAt.getTime(),
      runStartsAtMs: null,
      crashAtMs: null,
      crashedAtMs: null,
      nextRoundAtMs: null,
      totalWagered: 0,
      projectedPayout: 0,
      settledPayout: 0,
    };
  } catch (err) {
    if (err.code !== "ER_DUP_ENTRY") throw err;
    const [rows] = await conn.query("SELECT * FROM rounds WHERE nonce = ? LIMIT 1", [nonce]);
    if (!rows.length) throw err;
    return parseDbRound(rows[0]);
  }
}

async function ensureRoundEngineState() {
  let latest = await loadLatestRound();
  if (!latest) {
    latest = await withTransaction(async (conn) => createWaitingRound(conn, 1));
  }

  if (latest.status === "running" && latest.crashAtMs && latest.crashAtMs <= nowMs()) {
    await settleRoundAndCrash(latest);
    latest = roundEngine.current;
  }

  if (latest.status === "crashed") {
    const nextRound = await withTransaction(async (conn) => {
      const liveLatest = await loadLatestRoundWithConn(conn);
      const nextNonce = liveLatest ? liveLatest.nonce + 1 : 1;
      return createWaitingRound(conn, nextNonce);
    });
    latest = nextRound;
  }

  roundEngine.current = latest;
}

async function markRoundRunning(round) {
  const result = await withTransaction(async (conn) => {
    const [[roundRow]] = await conn.query("SELECT * FROM rounds WHERE id = ? FOR UPDATE", [round.id]);
    if (!roundRow) return { kind: "missing" };
    if (roundRow.status !== "waiting") return { kind: "stale", row: parseDbRound(roundRow) };

    const [[houseRow]] = await conn.query(
      "SELECT bankroll, total_profit, profit_protection_peak, target_margin, bonus_wager_multiplier FROM house_state WHERE id = 1 FOR UPDATE"
    );
    const { crashCap, resolvedCrashPoint } = await resolveCrashPointForRoundStart(conn, roundRow, houseRow);

    const runStartsAtMs = nowMs();
    const runStartsAt = new Date(runStartsAtMs);
    const crashDelayMs = Math.log(Math.max(resolvedCrashPoint, 1.0001)) / GROWTH_RATE * 1000;
    const minDelayMs = resolvedCrashPoint <= 1.01 ? 8 : 120;
    const crashAtMs = Math.max(runStartsAtMs + minDelayMs, Math.floor(runStartsAtMs + crashDelayMs));
    const crashAt = new Date(crashAtMs);

    await conn.query(
      "UPDATE rounds SET status = 'running', crash_cap = ?, crash_point = ?, run_starts_at = ?, crash_at = ? WHERE id = ? AND status = 'waiting'",
      [crashCap, resolvedCrashPoint, runStartsAt, crashAt, round.id]
    );
    const [placedBetRows] = await conn.query(
      `SELECT user_id, COALESCE(SUM(amount),0) AS totalAmount
       FROM bets
       WHERE round_id = ?
         AND status = 'placed'
       GROUP BY user_id
       FOR UPDATE`,
      [round.id]
    );
    for (const row of placedBetRows) {
      await unlockDepositLinkedBonusesForUserWithConn(conn, Number(row.user_id), asNumber(row.totalAmount, 0), {
        sourceLabel: "round start",
        roundId: round.id,
        wagerMultiplier: Math.max(1, asNumber(houseRow?.bonus_wager_multiplier, BONUS_WAGER_MULTIPLIER)),
      });
    }

    return { kind: "started", crashCap, resolvedCrashPoint, runStartsAtMs, crashAtMs };
  });

  if (result.kind === "stale" && result.row) {
    roundEngine.current = result.row;
    return;
  }
  if (result.kind !== "started") return;

  roundEngine.current = {
    ...round,
    crashCap: result.crashCap,
    crashPoint: result.resolvedCrashPoint,
    status: "running",
    runStartsAtMs: result.runStartsAtMs,
    crashAtMs: result.crashAtMs,
  };
}

async function settleReachedAutoCashoutsWithConn(conn, roundRow, opts = {}) {
  if (!roundRow || roundRow.status !== "running") return { processed: 0, settledPayout: 0 };
  const runStartsAtMs = roundRow.run_starts_at ? new Date(roundRow.run_starts_at).getTime() : 0;
  if (!Number.isFinite(runStartsAtMs) || runStartsAtMs <= 0) return { processed: 0, settledPayout: 0 };

  const nowAtMs = Number.isFinite(Number(opts.nowAtMs)) ? Number(opts.nowAtMs) : nowMs();
  const crashPoint = Math.max(1, asNumber(roundRow.crash_point, 1));
  const currentMultiplier = round2(Math.min(crashPoint, Math.exp(GROWTH_RATE * Math.max(0, (nowAtMs - runStartsAtMs) / 1000))));
  if (currentMultiplier < 1.01) return { processed: 0, settledPayout: 0, currentMultiplier };

  const [readyBets] = await conn.query(
    `SELECT *
     FROM bets
     WHERE round_id = ?
       AND status = 'placed'
       AND auto_cashout IS NOT NULL
       AND auto_cashout >= 1.01
       AND auto_cashout <= ?
     FOR UPDATE`,
    [roundRow.id, currentMultiplier]
  );
  if (!readyBets.length) return { processed: 0, settledPayout: 0, currentMultiplier };

  const [[house]] = await conn.query(
    "SELECT bankroll, total_payout, total_profit, profit_protection_peak FROM house_state WHERE id = 1 FOR UPDATE"
  );
  let houseBankroll = round2(asNumber(house.bankroll, 0));
  let totalPayout = round2(asNumber(house.total_payout, 0));
  let totalProfit = round2(asNumber(house.total_profit, 0));

  let processed = 0;
  let settledPayout = 0;
  const settledAt = new Date(nowAtMs);

  for (const bet of readyBets) {
    const auto = bet.auto_cashout === null ? null : asNumber(bet.auto_cashout);
    if (auto === null || auto < 1.01 || !hasReachedMultiplier(currentMultiplier, auto)) continue;

    const payout = round2(asNumber(bet.amount) * round2(auto));
    const houseDebit = computeHouseDebitForBetPayout(bet, payout);
    const payoutOut = await applyBetPayoutWithBonusWithConn(conn, bet.user_id, bet, payout);

    houseBankroll = round2(houseBankroll - houseDebit);
    totalPayout = round2(totalPayout + houseDebit);
    totalProfit = round2(totalProfit - houseDebit);

    await conn.query(
      `UPDATE bets
       SET status = 'cashed', cashout_multiplier = ?, payout = ?, settled_at = ?
       WHERE id = ?`,
      [round2(auto), payout, settledAt, bet.id]
    );

    const refId = `bet-${bet.id}`;
    await conn.query(
      `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
       VALUES (?, 'user', 'credit', ?, ?, 'bet_cashout', ?, ?)`,
      [
        bet.user_id,
        payoutOut.cashCredit,
        payoutOut.cashBalance,
        refId,
        payoutOut.bonusCredit > 0
          ? `Auto cashout @ ${round2(auto)}x (cash ${payoutOut.cashCredit}, bonus ${payoutOut.bonusCredit})`
          : `Auto cashout @ ${round2(auto)}x`,
      ]
    );
    await conn.query(
      `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
       VALUES (NULL, 'house', 'debit', ?, ?, 'bet_cashout', ?, ?)`,
      [houseDebit, houseBankroll, refId, `Auto cashout cash payout to user ${bet.user_id}`]
    );

    processed += 1;
    settledPayout = round2(settledPayout + payout);
  }

  if (processed > 0) {
    const nextPeak = computeProfitProtectionPeak(house.profit_protection_peak, totalProfit);
    await conn.query(
      `UPDATE house_state
       SET bankroll = ?, total_payout = ?, total_profit = ?, profit_protection_peak = ?
       WHERE id = 1`,
      [houseBankroll, totalPayout, totalProfit, nextPeak]
    );
    await conn.query(
      "UPDATE rounds SET settled_payout = settled_payout + ? WHERE id = ?",
      [settledPayout, roundRow.id]
    );
  }

  return { processed, settledPayout, currentMultiplier };
}

async function settleRoundAndCrash(round) {
  const settledAt = new Date();

  await withTransaction(async (conn) => {
    const [[roundRow]] = await conn.query("SELECT * FROM rounds WHERE id = ? FOR UPDATE", [round.id]);
    if (!roundRow || roundRow.status === "crashed") return;

    const crashPoint = asNumber(roundRow.crash_point, round.crashPoint);

    const [openBets] = await conn.query(
      "SELECT * FROM bets WHERE round_id = ? AND status = 'placed' FOR UPDATE",
      [round.id]
    );

    let totalSettledPayout = 0;

    for (const bet of openBets) {
      const auto = bet.auto_cashout === null ? null : asNumber(bet.auto_cashout);
      const amount = asNumber(bet.amount);

      if (auto !== null && auto >= 1.01 && hasReachedMultiplier(crashPoint, auto)) {
        const payout = round2(amount * auto);
        totalSettledPayout += payout;
        const houseDebit = computeHouseDebitForBetPayout(bet, payout);

        const [[house]] = await conn.query(
          "SELECT bankroll, total_payout, total_profit, profit_protection_peak FROM house_state WHERE id = 1 FOR UPDATE"
        );
        const newHouseBankroll = round2(asNumber(house.bankroll) - houseDebit);
        const newTotalProfit = round2(asNumber(house.total_profit) - houseDebit);
        const payoutOut = await applyBetPayoutWithBonusWithConn(conn, bet.user_id, bet, payout);
        const newTotalPayout = round2(asNumber(house.total_payout) + houseDebit);
        const newProfitProtectionPeak = computeProfitProtectionPeak(house.profit_protection_peak, newTotalProfit);
        await conn.query(
          `UPDATE house_state
           SET bankroll = ?, total_payout = ?, total_profit = ?, profit_protection_peak = ?
           WHERE id = 1`,
          [newHouseBankroll, newTotalPayout, newTotalProfit, newProfitProtectionPeak]
        );

        await conn.query(
          `UPDATE bets
           SET status = 'cashed', cashout_multiplier = ?, payout = ?, settled_at = ?
           WHERE id = ?`,
          [round2(auto), payout, settledAt, bet.id]
        );

        await conn.query(
          `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
           VALUES (?, 'user', 'credit', ?, ?, 'bet_cashout', ?, ?)`,
          [
            bet.user_id,
            payoutOut.cashCredit,
            payoutOut.cashBalance,
            String(bet.id),
            payoutOut.bonusCredit > 0
              ? `Auto cashout @ ${round2(auto)}x (cash ${payoutOut.cashCredit}, bonus ${payoutOut.bonusCredit})`
              : `Auto cashout @ ${round2(auto)}x`,
          ]
        );

        await conn.query(
          `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
           VALUES (NULL, 'house', 'debit', ?, ?, 'bet_cashout', ?, ?)`,
          [houseDebit, newHouseBankroll, String(bet.id), `Auto cashout cash payout to user ${bet.user_id}`]
        );
      } else {
        await conn.query(
          "UPDATE bets SET status = 'lost', payout = 0, settled_at = ? WHERE id = ?",
          [settledAt, bet.id]
        );
      }
    }

    await conn.query(
      `UPDATE rounds
       SET status = 'crashed', crashed_at = ?, settled_payout = settled_payout + ?
       WHERE id = ?`,
      [settledAt, round2(totalSettledPayout), round.id]
    );
  });

  roundEngine.current = {
    ...round,
    status: "crashed",
    crashedAtMs: settledAt.getTime(),
    nextRoundAtMs: settledAt.getTime() + CRASH_PAUSE_MS,
  };
}

async function withRoundEngineDbLock(fn, timeoutSeconds = 0) {
  const conn = await pool.getConnection();
  try {
    const waitSeconds = Math.max(0, Math.min(3, Math.floor(Number(timeoutSeconds) || 0)));
    const [lockRows] = await conn.query("SELECT GET_LOCK(?, ?) AS got", [ROUND_ENGINE_DB_LOCK, waitSeconds]);
    const got = Number(lockRows?.[0]?.got);
    if (got !== 1) return false;
    try {
      const result = await fn();
      return result === undefined ? true : result;
    } finally {
      await conn.query("DO RELEASE_LOCK(?)", [ROUND_ENGINE_DB_LOCK]);
    }
  } finally {
    conn.release();
  }
}

async function maybeAdvanceRound() {
  if (isMaintenanceModeEnabled()) return;
  if (roundEngine.busy) return;
  roundEngine.busy = true;

  try {
    await withRoundEngineDbLock(async () => {
      let current = roundEngine.current;
      if (!current) {
        await ensureRoundEngineState();
        current = roundEngine.current;
      }
      if (current) {
        const liveLatest = await loadLatestRound();
        if (liveLatest && liveLatest.id !== current.id) {
          current = liveLatest;
          roundEngine.current = liveLatest;
        }
      }
      if (!current) return;

      const now = nowMs();

      if (current.status === "running") {
        const restoreResult = await withTransaction(async (conn) => {
          const [[roundRow]] = await conn.query("SELECT * FROM rounds WHERE id = ? FOR UPDATE", [current.id]);
          if (!roundRow || roundRow.status !== "running") return null;
          return maybeRestoreCrashToCapWhenNoOpenRisk(conn, roundRow);
        });
        if (restoreResult && restoreResult.restored) {
          current = {
            ...current,
            crashPoint: restoreResult.crashPoint,
            crashAtMs: restoreResult.crashAtMs,
          };
          roundEngine.current = current;
        }
      }

      if (current.status === "running") {
        const autoSettleResult = await withTransaction(async (conn) => {
          const [[roundRow]] = await conn.query("SELECT * FROM rounds WHERE id = ? FOR UPDATE", [current.id]);
          if (!roundRow || roundRow.status !== "running") return null;
          return settleReachedAutoCashoutsWithConn(conn, roundRow, { nowAtMs: nowMs() });
        });
        if (autoSettleResult && autoSettleResult.processed > 0) {
          const refreshed = await loadLatestRound();
          if (refreshed && refreshed.id === current.id) {
            current = refreshed;
            roundEngine.current = refreshed;
          }
        }
      }

      if (current.status === "waiting" && current.waitStartsAtMs && now >= (current.waitStartsAtMs + BET_FINALIZE_MS)) {
        await markRoundRunning(current);
        return;
      }

      if (current.status === "running" && current.crashAtMs && now >= current.crashAtMs) {
        await settleRoundAndCrash(current);
        return;
      }

      if (current.status === "running") {
        const forceResult = await withTransaction(async (conn) => {
          const [[roundRow]] = await conn.query("SELECT * FROM rounds WHERE id = ? FOR UPDATE", [current.id]);
          if (!roundRow || roundRow.status !== "running") return null;
          const [[houseRow]] = await conn.query(
            "SELECT bankroll, total_profit, profit_protection_peak FROM house_state WHERE id = 1 FOR UPDATE"
          );
          return resolveLiveRiskCrash(conn, roundRow, houseRow);
        });

        if (forceResult && forceResult.forced) {
          const forcedRound = {
            ...current,
            crashPoint: forceResult.crashPoint,
            crashAtMs: forceResult.crashAtMs,
          };
          roundEngine.current = forcedRound;
          await settleRoundAndCrash(forcedRound);
          return;
        }
      }

      if (current.status === "crashed" && current.nextRoundAtMs && now >= current.nextRoundAtMs) {
        const nextRound = await withTransaction(async (conn) => {
          const liveLatest = await loadLatestRoundWithConn(conn);
          const nextNonce = liveLatest ? liveLatest.nonce + 1 : 1;
          return createWaitingRound(conn, nextNonce);
        });
        roundEngine.current = nextRound;
      }
    });
  } catch (err) {
    if (err && err.code === "ER_DUP_ENTRY" && String(err.sqlMessage || "").includes("nonce")) {
      await ensureRoundEngineState();
      return;
    }
    throw err;
  } finally {
    roundEngine.busy = false;
  }
}

async function maybeSweepOwnerIncome(opts = {}) {
  const force = opts.force === true;
  if (!force && isMaintenanceModeEnabled()) {
    return {
      swept: false,
      paused: true,
      reason: "maintenance",
    };
  }
  if (ownerIncomeSweepBusy && !force) return null;
  ownerIncomeSweepBusy = true;
  try {
    return await withTransaction(async (conn) => {
      const [[house]] = await conn.query(
        `SELECT bankroll, total_profit, profit_protection_peak, owner_income_balance, owner_income_withdrawn, owner_last_sweep_at, owner_sweep_paused
         FROM house_state
         WHERE id = 1
         FOR UPDATE`
      );
      if (!house) return null;

      const now = nowMs();
      const lastSweepMs = house.owner_last_sweep_at ? new Date(house.owner_last_sweep_at).getTime() : 0;
      const elapsed = lastSweepMs > 0 ? now - lastSweepMs : OWNER_INCOME_SWEEP_INTERVAL_MS;
      if (!force && elapsed < OWNER_INCOME_SWEEP_INTERVAL_MS) {
        return {
          swept: false,
          ownerIncomeBalance: round2(asNumber(house.owner_income_balance)),
          ownerIncomeWithdrawn: round2(asNumber(house.owner_income_withdrawn)),
          lastSweepAt: lastSweepMs || null,
          nextSweepAt: (lastSweepMs || now) + OWNER_INCOME_SWEEP_INTERVAL_MS,
        };
      }

      const totalProfit = round2(Math.max(0, asNumber(house.total_profit)));
      const bankroll = round2(asNumber(house.bankroll));
      const ownerIncomeBalance = round2(asNumber(house.owner_income_balance));
      const sweepPaused = asNumber(house.owner_sweep_paused, 0) === 1;
      if (sweepPaused) {
        return {
          swept: false,
          paused: true,
          sweepAmount: 0,
          ownerIncomeBalance,
          ownerIncomeWithdrawn: round2(asNumber(house.owner_income_withdrawn)),
          lastSweepAt: lastSweepMs || null,
          nextSweepAt: null,
        };
      }
      const protectionPeak = Math.max(0, round2(asNumber(house.profit_protection_peak, totalProfit * PROFIT_PROTECTION_RATIO)));
      const protectedFloor = protectionPeak;
      const maxSweepByProtection = round2(Math.max(0, totalProfit - protectedFloor));

      let sweepAmount = round2(totalProfit * OWNER_INCOME_SWEEP_RATE);
      sweepAmount = round2(Math.min(sweepAmount, totalProfit, bankroll, maxSweepByProtection));
      if (sweepAmount < 0.01) {
        sweepAmount = 0;
      }

      const sweepAt = new Date(now);
      if (sweepAmount > 0) {
        const newBankroll = round2(bankroll - sweepAmount);
        const newTotalProfit = round2(totalProfit - sweepAmount);
        const newOwnerIncomeBalance = round2(ownerIncomeBalance + sweepAmount);
        const newProfitProtectionPeak = computeProfitProtectionPeak(house.profit_protection_peak, newTotalProfit);

        await conn.query(
          `UPDATE house_state
           SET bankroll = ?, total_profit = ?, profit_protection_peak = ?, owner_income_balance = ?, owner_last_sweep_at = ?
           WHERE id = 1`,
          [newBankroll, newTotalProfit, newProfitProtectionPeak, newOwnerIncomeBalance, sweepAt]
        );
        await conn.query(
          `INSERT INTO owner_income_ledger (direction, amount, balance_after, note)
           VALUES ('credit', ?, ?, ?)`,
          [sweepAmount, newOwnerIncomeBalance, `Auto sweep ${round2(OWNER_INCOME_SWEEP_RATE * 100)}% of profit`]
        );
        await conn.query(
          `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
           VALUES (NULL, 'house', 'debit', ?, ?, 'owner_sweep', ?, ?)`,
          [sweepAmount, newBankroll, `owner-sweep-${now}`, `Owner income sweep (${round2(OWNER_INCOME_SWEEP_RATE * 100)}%)`]
        );

        return {
          swept: true,
          sweepAmount,
          ownerIncomeBalance: newOwnerIncomeBalance,
          ownerIncomeWithdrawn: round2(asNumber(house.owner_income_withdrawn)),
          lastSweepAt: now,
          nextSweepAt: now + OWNER_INCOME_SWEEP_INTERVAL_MS,
        };
      }

      await conn.query("UPDATE house_state SET owner_last_sweep_at = ? WHERE id = 1", [sweepAt]);
      return {
        swept: false,
        sweepAmount: 0,
        ownerIncomeBalance,
        ownerIncomeWithdrawn: round2(asNumber(house.owner_income_withdrawn)),
        lastSweepAt: now,
        nextSweepAt: now + OWNER_INCOME_SWEEP_INTERVAL_MS,
      };
    });
  } finally {
    ownerIncomeSweepBusy = false;
  }
}

async function generateUniqueReferralCodeWithConn(conn) {
  for (let i = 0; i < 20; i += 1) {
    const code = generateReferralCodeRaw();
    const [rows] = await conn.query("SELECT user_id FROM growth_users WHERE referral_code = ? LIMIT 1", [code]);
    if (!rows.length) return code;
  }
  return `${generateReferralCodeRaw()}${Math.floor(Math.random() * 9)}`;
}

async function ensureGrowthUserWithConn(conn, userId) {
  const uid = Number(userId);
  if (!Number.isInteger(uid) || uid <= 0) return null;

  const [existing] = await conn.query("SELECT * FROM growth_users WHERE user_id = ? LIMIT 1", [uid]);
  if (existing.length) return existing[0];

  for (let i = 0; i < 6; i += 1) {
    const code = await generateUniqueReferralCodeWithConn(conn);
    try {
      await conn.query(
        `INSERT INTO growth_users (user_id, referral_code)
         VALUES (?, ?)`,
        [uid, code]
      );
      const [rows] = await conn.query("SELECT * FROM growth_users WHERE user_id = ? LIMIT 1", [uid]);
      if (rows.length) return rows[0];
    } catch (err) {
      if (err.code !== "ER_DUP_ENTRY") throw err;
    }
  }

  const [rows] = await conn.query("SELECT * FROM growth_users WHERE user_id = ? LIMIT 1", [uid]);
  return rows[0] || null;
}

async function getGrowthUserWithConn(conn, userId, { forUpdate = false } = {}) {
  const uid = Number(userId);
  if (!Number.isInteger(uid) || uid <= 0) return null;
  const lock = forUpdate ? " FOR UPDATE" : "";
  const [rows] = await conn.query(`SELECT * FROM growth_users WHERE user_id = ? LIMIT 1${lock}`, [uid]);
  if (rows.length) return rows[0];
  const created = await ensureGrowthUserWithConn(conn, uid);
  if (!created) return null;
  if (!forUpdate) return created;
  const [locked] = await conn.query("SELECT * FROM growth_users WHERE user_id = ? LIMIT 1 FOR UPDATE", [uid]);
  return locked[0] || null;
}

async function addGrowthPointsWithConn(conn, userId, eventType, points, meta = null) {
  const uid = Number(userId);
  const pts = Math.max(0, Math.floor(asNumber(points, 0)));
  if (!Number.isInteger(uid) || uid <= 0 || pts <= 0) return null;
  const growth = await getGrowthUserWithConn(conn, uid, { forUpdate: true });
  if (!growth) return null;

  const newPointsBalance = Math.max(0, Number(growth.points_balance || 0)) + pts;
  const newLifetimePoints = Math.max(0, Number(growth.lifetime_points || 0)) + pts;
  const activeOn = todayYmd();
  await conn.query(
    `UPDATE growth_users
     SET points_balance = ?, lifetime_points = ?, last_active_on = ?
     WHERE user_id = ?`,
    [newPointsBalance, newLifetimePoints, activeOn, uid]
  );

  const metaText = meta ? JSON.stringify(meta).slice(0, 2000) : null;
  await conn.query(
    `INSERT INTO growth_events (user_id, event_type, points, meta)
     VALUES (?, ?, ?, ?)`,
    [uid, String(eventType || "event").slice(0, 48), pts, metaText]
  );

  return {
    pointsBalance: newPointsBalance,
    lifetimePoints: newLifetimePoints,
  };
}

async function maybeAwardFirstBetPointsWithConn(conn, userId) {
  const growth = await getGrowthUserWithConn(conn, userId, { forUpdate: true });
  if (!growth) return false;
  const today = todayYmd();
  if (toYmd(growth.daily_first_bet_on) === today) return false;
  await conn.query(
    "UPDATE growth_users SET daily_first_bet_on = ?, last_active_on = ? WHERE user_id = ?",
    [today, today, userId]
  );
  await addGrowthPointsWithConn(conn, userId, "daily_first_bet", GROWTH_FIRST_BET_DAILY_POINTS, { today });
  return true;
}

async function maybeAwardFirstDepositPointsWithConn(conn, userId, amount) {
  const growth = await getGrowthUserWithConn(conn, userId, { forUpdate: true });
  if (!growth) return false;
  const today = todayYmd();
  let awarded = false;
  if (toYmd(growth.daily_first_deposit_on) !== today) {
    await conn.query(
      "UPDATE growth_users SET daily_first_deposit_on = ?, last_active_on = ? WHERE user_id = ?",
      [today, today, userId]
    );
    await addGrowthPointsWithConn(conn, userId, "daily_first_deposit", GROWTH_FIRST_DEPOSIT_DAILY_POINTS, {
      today,
      amount: round2(amount),
    });
    awarded = true;
  }
  return awarded;
}

async function maybeApplyReferralQualificationWithConn(conn, userId, depositAmount) {
  const growth = await getGrowthUserWithConn(conn, userId, { forUpdate: true });
  if (!growth) return false;
  const referrerId = Number(growth.referred_by_user_id || 0);
  const promoInviterId = Number(growth.promo_inviter_user_id || 0);
  const hasReferralReferrer = Number.isInteger(referrerId) && referrerId > 0;
  const hasPromoInviter = Number.isInteger(promoInviterId) && promoInviterId > 0;
  if (!hasReferralReferrer && !hasPromoInviter) return false;
  if (growth.first_qualified_deposit_at) return false;
  const cleanDepositAmount = round2(depositAmount);
  if (hasReferralReferrer && cleanDepositAmount < GROWTH_REFERRAL_QUALIFY_MIN_DEPOSIT) return false;

  const qualifiedForUserId = hasReferralReferrer ? referrerId : promoInviterId;
  const now = new Date();
  await conn.query(
    "UPDATE growth_users SET first_qualified_deposit_at = ?, last_active_on = ? WHERE user_id = ?",
    [now, todayYmd(), userId]
  );
  await conn.query(
    "UPDATE growth_users SET total_referred_qualified = total_referred_qualified + 1 WHERE user_id = ?",
    [qualifiedForUserId]
  );

  if (!hasReferralReferrer) {
    return true;
  }

  await addGrowthPointsWithConn(conn, referrerId, "referral_qualified_referrer", GROWTH_REFERRAL_REFERRER_POINTS, {
    referredUserId: Number(userId),
    depositAmount: cleanDepositAmount,
  });
  await addGrowthPointsWithConn(conn, userId, "referral_qualified_referee", GROWTH_REFERRAL_REFEREE_POINTS, {
    referrerUserId: referrerId,
    depositAmount: cleanDepositAmount,
  });
  await insertUserNotificationWithConn(conn, {
    scope: "user",
    targetUserId: referrerId,
    title: "Referral qualified",
    message:
      `A referral made a qualifying deposit. You earned +${GROWTH_REFERRAL_REFERRER_POINTS} points.`,
  });
  await insertUserNotificationWithConn(conn, {
    scope: "user",
    targetUserId: userId,
    title: "Referral reward earned",
    message:
      `Your qualifying deposit earned +${GROWTH_REFERRAL_REFEREE_POINTS} bonus points.`,
  });

  return true;
}

async function getBonusLockOutstandingBalanceWithConn(conn, userId) {
  const uid = Number(userId);
  if (!Number.isInteger(uid) || uid <= 0) return 0;
  const [[row]] = await conn.query(
    `SELECT COALESCE(SUM(GREATEST(0, bonus_amount - unlocked_amount)),0) AS lockedBalance
     FROM deposit_bonus_locks
     WHERE beneficiary_user_id = ?
       AND status = 'locked'`,
    [uid]
  );
  return round2(asNumber(row?.lockedBalance, 0));
}

async function creditBonusWalletWithConn(conn, userId, amount, opts = {}) {
  const uid = Number(userId);
  const creditAmount = round2(asNumber(amount, 0));
  if (!Number.isInteger(uid) || uid <= 0 || creditAmount <= 0) {
    return null;
  }

  const refType = String(opts.refType || "bonus_unlock").slice(0, 32);
  const refId = String(opts.refId || `bonus-${uid}-${Date.now()}`).slice(0, 64);
  const note = String(opts.note || "Bonus credited").slice(0, 255);
  const wagerMultiplier = Math.max(1, asNumber(opts.wagerMultiplier, BONUS_WAGER_MULTIPLIER));

  const [[wallet]] = await conn.query(
    "SELECT bonus_balance, bonus_rollover_remaining FROM wallets WHERE user_id = ? FOR UPDATE",
    [uid]
  );
  if (!wallet) {
    const err = new Error("Wallet not found");
    err.code = "WALLET_NOT_FOUND";
    throw err;
  }

  const newBonusBalance = round2(asNumber(wallet.bonus_balance, 0) + creditAmount);
  const newRollover = round2(asNumber(wallet.bonus_rollover_remaining, 0) + creditAmount * wagerMultiplier);
  await conn.query(
    "UPDATE wallets SET bonus_balance = ?, bonus_rollover_remaining = ? WHERE user_id = ?",
    [newBonusBalance, newRollover, uid]
  );
  await conn.query(
    `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
     VALUES (?, 'user', 'credit', ?, ?, ?, ?, ?)`,
    [uid, creditAmount, newBonusBalance, refType, refId, note]
  );

  return {
    bonusBalance: newBonusBalance,
    bonusRolloverRemaining: newRollover,
  };
}

async function createDepositBonusLockWithConn(conn, opts = {}) {
  const beneficiaryUserId = Number(opts.beneficiaryUserId);
  const sourceUserId = Number(opts.sourceUserId);
  const sourceDepositId = Number(opts.sourceDepositId);
  const bonusAmount = round2(asNumber(opts.bonusAmount, 0));
  if (
    !Number.isInteger(beneficiaryUserId) || beneficiaryUserId <= 0
    || !Number.isInteger(sourceUserId) || sourceUserId <= 0
    || !Number.isInteger(sourceDepositId) || sourceDepositId <= 0
    || bonusAmount <= 0
  ) {
    return null;
  }

  const lockType = opts.lockType === "promo_first_deposit" ? "promo_first_deposit" : "referral_claim";
  const wagerMultiplier = Math.max(1, asNumber(opts.wagerMultiplier, BONUS_WAGER_MULTIPLIER));
  const sourceDepositRefId = String(opts.sourceDepositRefId || "").slice(0, 64);
  const note = String(opts.note || "").slice(0, 255);
  const now = new Date();

  const [[depositRow]] = await conn.query(
    `SELECT id, user_id, amount, merchant_reference, COALESCE(wagered_amount,0) AS wagered_amount
     FROM payment_deposits
     WHERE id = ? FOR UPDATE`,
    [sourceDepositId]
  );
  if (!depositRow) {
    const err = new Error("Source deposit not found");
    err.code = "SOURCE_DEPOSIT_NOT_FOUND";
    throw err;
  }

  const depositAmount = Math.max(0, round2(asNumber(depositRow.amount, 0)));
  const sourceDepositWagered = round2(Math.max(0, asNumber(depositRow.wagered_amount, 0)));
  const resolvedRefId = sourceDepositRefId || String(depositRow.merchant_reference || "").slice(0, 64);
  const unlockedAmount = depositAmount > 0
    ? round2(Math.min(bonusAmount, bonusAmount * (sourceDepositWagered / depositAmount)))
    : 0;
  const remainingLocked = round2(Math.max(0, bonusAmount - unlockedAmount));
  const status = remainingLocked <= 0.005 ? "released" : "locked";

  const [insertResult] = await conn.query(
    `INSERT INTO deposit_bonus_locks
     (beneficiary_user_id, source_user_id, source_deposit_id, source_deposit_ref_id, source_deposit_amount,
      bonus_amount, unlocked_amount, lock_type, status, released_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      beneficiaryUserId,
      sourceUserId,
      sourceDepositId,
      resolvedRefId,
      depositAmount,
      bonusAmount,
      unlockedAmount,
      lockType,
      status,
      status === "released" ? now : null,
    ]
  );

  let wallet = null;
  if (unlockedAmount > 0) {
    wallet = await creditBonusWalletWithConn(conn, beneficiaryUserId, unlockedAmount, {
      refType: "bonus_unlock",
      refId: `bonus-lock-${insertResult.insertId}`,
      note: note || `Unlocked bonus from ${lockType === "promo_first_deposit" ? "promo deposit" : "referral deposit"}`,
      wagerMultiplier,
    });
  }

  return {
    lockId: Number(insertResult.insertId),
    sourceDepositId,
    sourceDepositRefId: resolvedRefId,
    bonusAmount,
    unlockedAmount,
    lockedAmount: remainingLocked,
    status,
    wallet,
  };
}

async function unlockDepositLinkedBonusesForUserWithConn(conn, sourceUserId, wagerAmount, opts = {}) {
  const uid = Number(sourceUserId);
  const wager = round2(asNumber(wagerAmount, 0));
  if (!Number.isInteger(uid) || uid <= 0 || wager <= 0) {
    return {
      appliedAmount: 0,
      unlockedAmount: 0,
      depositCount: 0,
      beneficiaryCount: 0,
      deposits: [],
    };
  }

  const wagerMultiplier = Math.max(1, asNumber(opts.wagerMultiplier, BONUS_WAGER_MULTIPLIER));
  const sourceLabel = String(opts.sourceLabel || "round start").slice(0, 64);
  const [depositRows] = await conn.query(
    `SELECT id, amount, merchant_reference, COALESCE(wagered_amount,0) AS wagered_amount
     FROM payment_deposits
     WHERE user_id = ?
       AND status = 'COMPLETED'
       AND credited_at IS NOT NULL
     ORDER BY credited_at ASC, id ASC
     FOR UPDATE`,
    [uid]
  );
  if (!depositRows.length) {
    return {
      appliedAmount: 0,
      unlockedAmount: 0,
      depositCount: 0,
      beneficiaryCount: 0,
      deposits: [],
    };
  }

  const beneficiaryTotals = new Map();
  const deposits = [];
  let remaining = wager;

  for (const row of depositRows) {
    if (remaining <= 0) break;
    const depositId = Number(row.id);
    const depositAmount = round2(asNumber(row.amount, 0));
    const usedBefore = round2(Math.max(0, asNumber(row.wagered_amount, 0)));
    const available = round2(Math.max(0, depositAmount - usedBefore));
    if (available <= 0) continue;

    const applied = round2(Math.min(available, remaining));
    if (applied <= 0) continue;

    const usedAfter = round2(usedBefore + applied);
    await conn.query(
      "UPDATE payment_deposits SET wagered_amount = ? WHERE id = ?",
      [usedAfter, depositId]
    );

    const [locks] = await conn.query(
      `SELECT id, beneficiary_user_id, bonus_amount, unlocked_amount
       FROM deposit_bonus_locks
       WHERE source_deposit_id = ?
         AND status = 'locked'
       FOR UPDATE`,
      [depositId]
    );

    const lockUpdates = [];
    for (const lock of locks) {
      const bonusTotal = round2(asNumber(lock.bonus_amount, 0));
      const unlockedBefore = round2(Math.max(0, asNumber(lock.unlocked_amount, 0)));
      const targetUnlocked = depositAmount > 0
        ? round2(Math.min(bonusTotal, bonusTotal * (usedAfter / depositAmount)))
        : 0;
      const delta = round2(Math.max(0, targetUnlocked - unlockedBefore));
      if (delta <= 0) continue;

      const unlockedAfter = round2(unlockedBefore + delta);
      const fullyUnlocked = unlockedAfter >= bonusTotal - 0.005;
      await conn.query(
        `UPDATE deposit_bonus_locks
         SET unlocked_amount = ?, status = ?, released_at = ?
         WHERE id = ?`,
        [fullyUnlocked ? bonusTotal : unlockedAfter, fullyUnlocked ? "released" : "locked", fullyUnlocked ? new Date() : null, lock.id]
      );

      const beneficiaryId = Number(lock.beneficiary_user_id);
      const prev = beneficiaryTotals.get(beneficiaryId) || { amount: 0, releaseAmount: 0, locks: [] };
      prev.amount = round2(prev.amount + delta);
      prev.releaseAmount = round2(prev.releaseAmount + delta);
      prev.locks.push({
        lockId: Number(lock.id),
        amount: delta,
        bonusTotal,
        unlockedAfter,
      });
      beneficiaryTotals.set(beneficiaryId, prev);
      lockUpdates.push({
        lockId: Number(lock.id),
        beneficiaryUserId: beneficiaryId,
        amount: delta,
      });
    }

    deposits.push({
      depositId,
      merchantReference: String(row.merchant_reference || ""),
      amount: applied,
      usedBefore,
      usedAfter,
      lockUpdates,
    });
    remaining = round2(Math.max(0, remaining - applied));
  }

  const unlockedByBeneficiary = [];
  for (const [beneficiaryId, stat] of beneficiaryTotals.entries()) {
    if (stat.amount <= 0) continue;
    const wallet = await creditBonusWalletWithConn(conn, beneficiaryId, stat.amount, {
      refType: "bonus_unlock",
      refId: `bonus-unlock-${uid}-${opts.roundId || Date.now()}`,
      note: `${sourceLabel} unlocked bonus from wagered deposit usage`,
      wagerMultiplier,
    });
    unlockedByBeneficiary.push({
      beneficiaryUserId: beneficiaryId,
      amount: stat.amount,
      wallet,
    });
  }

  return {
    appliedAmount: round2(wager - remaining),
    unlockedAmount: round2(unlockedByBeneficiary.reduce((sum, row) => sum + asNumber(row.amount, 0), 0)),
    depositCount: deposits.length,
    beneficiaryCount: unlockedByBeneficiary.length,
    deposits,
    beneficiaries: unlockedByBeneficiary,
  };
}

async function expireReferralDepositBonusesWithConn(conn) {
  const [expiredRows] = await conn.query(
    `SELECT referrer_user_id, COALESCE(SUM(bonus_amount),0) AS totalBonus
     FROM referral_deposit_bonus
     WHERE status = 'active' AND expires_at IS NOT NULL AND expires_at <= NOW(3)
     GROUP BY referrer_user_id`
  );
  await conn.query(
    `UPDATE referral_deposit_bonus
     SET status = 'expired'
     WHERE status = 'active' AND expires_at IS NOT NULL AND expires_at <= NOW(3)`
  );
  for (const row of expiredRows) {
    const userId = Number(row.referrer_user_id);
    const expiredAmount = round2(asNumber(row.totalBonus, 0));
    if (!Number.isInteger(userId) || userId <= 0 || expiredAmount <= 0) continue;
    const [[wallet]] = await conn.query(
      "SELECT bonus_balance, bonus_rollover_remaining FROM wallets WHERE user_id = ? FOR UPDATE",
      [userId]
    );
    if (!wallet) continue;
    const oldBonus = round2(asNumber(wallet.bonus_balance, 0));
    const oldRollover = round2(asNumber(wallet.bonus_rollover_remaining, 0));
    const deduction = Math.min(oldBonus, expiredAmount);
    const newBonus = round2(Math.max(0, oldBonus - deduction));
    const newRollover = round2(Math.max(0, oldRollover - expiredAmount * BONUS_WAGER_MULTIPLIER));
    if (deduction > 0 || newRollover !== oldRollover) {
      await conn.query(
        "UPDATE wallets SET bonus_balance = ?, bonus_rollover_remaining = ? WHERE user_id = ?",
        [newBonus, newRollover, userId]
      );
    }
  }
}

async function insertUserNotificationWithConn(conn, { scope = "user", targetUserId = null, title = "", message = "" } = {}) {
  const safeScope = scope === "all" ? "all" : "user";
  const safeTitle = String(title || "").trim().slice(0, 120);
  const safeMessage = String(message || "").trim().slice(0, 2000);
  if (!safeTitle || !safeMessage) return null;
  let targetId = null;
  if (safeScope === "user") {
    const uid = Number(targetUserId);
    if (!Number.isInteger(uid) || uid <= 0) return null;
    targetId = uid;
  }
  const [out] = await conn.query(
    `INSERT INTO notifications (scope, target_user_id, title, message, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [safeScope, targetId, safeTitle, safeMessage, new Date()]
  );
  return Number(out?.insertId || 0) || null;
}

function stringifyAuditDetails(details) {
  if (details === null || details === undefined) return null;
  if (typeof details === "string") {
    const clean = details.trim();
    return clean ? clean.slice(0, 4000) : null;
  }
  try {
    return JSON.stringify(details).slice(0, 4000);
  } catch {
    return String(details).slice(0, 4000);
  }
}

function parseAuditDetails(raw) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== "string") return raw;
  const text = raw.trim();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function insertAdminAudit(event = {}) {
  try {
    if (!pool) return;
    const actor = String(event.actor || `admin:${ADMIN_USERNAME}`).slice(0, 64);
    const action = String(event.action || "unknown").slice(0, 64);
    const targetType = event.targetType === null || event.targetType === undefined
      ? null
      : String(event.targetType).slice(0, 32);
    const targetId = event.targetId === null || event.targetId === undefined
      ? null
      : String(event.targetId).slice(0, 64);
    const details = stringifyAuditDetails(event.details);
    const ip = event.ip === null || event.ip === undefined ? null : String(event.ip).slice(0, 64);
    await pool.query(
      `INSERT INTO admin_audit_log (actor, action, target_type, target_id, details, ip, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [actor, action, targetType, targetId, details, ip, new Date()]
    );
  } catch (err) {
    console.warn("Admin audit insert skipped:", err?.message || err);
  }
}

function normalizeInvestorStatus(raw) {
  const value = String(raw || "").trim().toLowerCase();
  if (value === "deleted") return "deleted";
  if (value === "disabled") return "disabled";
  return "active";
}

function isInvestorHost(req) {
  const rawHost = String(req?.headers?.host || "").trim().toLowerCase();
  if (!rawHost) return false;
  let hostname = rawHost;
  try {
    hostname = new URL(`http://${rawHost}`).hostname.toLowerCase();
  } catch {
    hostname = rawHost.split(":")[0].toLowerCase();
  }
  return INVESTOR_PORTAL_HOSTS.includes(hostname);
}

async function insertInvestorAudit(event = {}) {
  try {
    if (!pool) return;
    const actorAccountId = Number.isInteger(Number(event.actorAccountId)) && Number(event.actorAccountId) > 0
      ? Number(event.actorAccountId)
      : null;
    const action = String(event.action || "unknown").slice(0, 64);
    const targetType = event.targetType === null || event.targetType === undefined
      ? null
      : String(event.targetType).slice(0, 32);
    const targetId = event.targetId === null || event.targetId === undefined
      ? null
      : String(event.targetId).slice(0, 64);
    const details = stringifyAuditDetails(event.details);
    const ip = event.ip === null || event.ip === undefined ? null : String(event.ip).slice(0, 64);
    await pool.query(
      `INSERT INTO investor_audit_log (actor_account_id, action, target_type, target_id, details, ip, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [actorAccountId, action, targetType, targetId, details, ip, new Date()]
    );
  } catch (err) {
    console.warn("Investor audit insert skipped:", err?.message || err);
  }
}

async function getInvestorAccountByIdWithConn(conn, accountId, opts = {}) {
  const id = Number(accountId);
  if (!Number.isInteger(id) || id <= 0) return null;
  const lock = opts.forUpdate ? " FOR UPDATE" : "";
  const [rows] = await conn.query(`SELECT * FROM investor_accounts WHERE id = ? LIMIT 1${lock}`, [id]);
  return rows[0] || null;
}

async function getInvestorAccountByPhoneWithConn(conn, phone, opts = {}) {
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) return null;
  const lock = opts.forUpdate ? " FOR UPDATE" : "";
  const [rows] = await conn.query(`SELECT * FROM investor_accounts WHERE phone = ? LIMIT 1${lock}`, [normalizedPhone]);
  return rows[0] || null;
}

function toInvestorDisplayPhone(raw) {
  const phone = normalizePhone(raw);
  return phone ? `0${phone.slice(3)}` : "";
}

function isInvestorOwnerAccount(row = {}) {
  const phone = normalizePhone(row?.phone || "");
  return Boolean(phone && phone === INVESTOR_ADMIN_PHONE);
}

function isInvestorAdminAccount(row = {}) {
  return isInvestorOwnerAccount(row);
}

function buildInvestorOnboardingSms({ phone, passcode, notes }) {
  const message = [
    "CrashLift investor access",
    "Portal: https://investors.crashlift.com",
    `Phone: ${toInvestorDisplayPhone(phone)}`,
    `Temporary passcode: ${String(passcode || "").trim()}`,
    "Log in with these details or tap Forgot passcode to change the passcode by OTP.",
    notes ? `Admin note: ${String(notes).trim()}` : null,
  ].filter(Boolean).join("\n");
  return normalizeSmsMessage(message);
}

function allocationPercentToShares(allocationPercent) {
  return round2((clamp(round4(asNumber(allocationPercent, 0)), 0, 100) / 100) * INVESTOR_TOTAL_SHARES);
}

function allocationSharesToPercent(allocationShares) {
  return round4((clamp(round2(asNumber(allocationShares, 0)), 0, INVESTOR_TOTAL_SHARES) / INVESTOR_TOTAL_SHARES) * 100);
}

function buildInvestorCapTableRow(row, totalShares = INVESTOR_TOTAL_SHARES, sharePrice = INVESTOR_SHARE_PRICE_KES) {
  const shares = round2(asNumber(row?.allocation_shares ?? row?.allocationShares ?? allocationPercentToShares(row?.allocation_percent), 0));
  const percent = round4(asNumber(row?.allocation_percent ?? row?.allocationPercent, 0));
  const isAdmin = isInvestorAdminAccount(row);
  return {
    id: Number(row?.id || 0),
    displayName: String(row?.display_name || row?.displayName || "Investor"),
    shares,
    percent,
    sharePrice: round2(sharePrice),
    shareRatio: `${shares.toLocaleString("en-KE", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}/${totalShares.toLocaleString("en-KE", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`,
    value: round2(shares * sharePrice),
    balance: round2(asNumber(row?.balance, 0)),
    status: normalizeInvestorStatus(row?.status),
    role: isAdmin ? "admin" : "investor",
    lastUpdatedAt: row?.updated_at ? new Date(row.updated_at).getTime() : null,
  };
}

function getInvestorChartStartDate(now = new Date()) {
  const candidate = new Date(now.getFullYear(), 3, 1, 0, 0, 0, 0);
  if (now < candidate) {
    candidate.setFullYear(candidate.getFullYear() - 1);
  }
  return candidate;
}

function getInvestorLatestClosedDate(now = new Date()) {
  const candidate = new Date(now);
  candidate.setHours(0, 0, 0, 0);
  candidate.setDate(candidate.getDate() - 1);
  return candidate;
}

function formatInvestorDayBucket(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function formatInvestorDayLabel(date) {
  return date.toLocaleDateString("en-KE", {
    month: "short",
    day: "numeric",
  });
}

function buildInvestorShareSeriesFromRows(rows = [], opts = {}) {
  const now = new Date();
  const startDate = opts.startDate instanceof Date ? new Date(opts.startDate) : getInvestorChartStartDate(now);
  startDate.setHours(0, 0, 0, 0);
  const cursor = new Date(startDate);
  const end = opts.endDate instanceof Date ? new Date(opts.endDate) : new Date(now);
  end.setHours(0, 0, 0, 0);
  if (end < startDate) {
    return [];
  }
  const buckets = new Map();
  for (const row of rows) {
    const key = String(row.bucket || row.dayKey || row.dateKey || "");
    if (!key) continue;
    buckets.set(key, round2(asNumber(row.vault_input ?? row.inputAmount ?? row.ownerIncomeInput ?? row.profit, 0)));
  }
  const series = [];
  while (cursor <= end) {
    const key = formatInvestorDayBucket(cursor);
    const dailyVaultInput = round2(Math.max(0, asNumber(buckets.get(key), 0)));
    const projectValue = round2(dailyVaultInput * INVESTOR_VALUATION_MULTIPLIER);
    const sharePrice = round2(INVESTOR_TOTAL_SHARES > 0 ? projectValue / INVESTOR_TOTAL_SHARES : 0);
    series.push({
      label: formatInvestorDayLabel(cursor),
      dayKey: key,
      dayIndex: series.length + 1,
      fullLabel: cursor.toLocaleDateString("en-KE", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      profit: dailyVaultInput,
      ownerIncomeInput: dailyVaultInput,
      vaultInput: dailyVaultInput,
      projectValue,
      sharePrice,
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  return series;
}

async function getInvestorValuationWithConn(conn) {
  const [[currentDayInputRow]] = await conn.query(
    `SELECT COALESCE(SUM(amount), 0) AS inputAmount
     FROM owner_income_ledger
     WHERE direction = 'credit'
       AND created_at >= CURDATE()`
  );
  const currentDayInput = round2(Math.max(0, asNumber(currentDayInputRow?.inputAmount, 0)));
  const seriesStartDate = getInvestorChartStartDate(new Date());
  const latestClosedDate = getInvestorLatestClosedDate(new Date());
  const seriesStartBucket = formatInvestorDayBucket(seriesStartDate);
  const latestClosedBucket = formatInvestorDayBucket(latestClosedDate);
  let series = [];
  if (latestClosedDate >= seriesStartDate) {
    const [seriesRows] = await conn.query(
      `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS bucket,
              COALESCE(SUM(amount), 0) AS vault_input
       FROM owner_income_ledger
       WHERE direction = 'credit'
         AND created_at >= STR_TO_DATE(?, '%Y-%m-%d')
         AND created_at < DATE_ADD(STR_TO_DATE(?, '%Y-%m-%d'), INTERVAL 1 DAY)
       GROUP BY bucket
       ORDER BY bucket`,
      [seriesStartBucket, latestClosedBucket]
    );
    series = buildInvestorShareSeriesFromRows(seriesRows, {
      startDate: seriesStartDate,
      endDate: latestClosedDate,
    });
  }
  const latestClose = series[series.length - 1] || null;
  const previousDayInput = round2(asNumber(latestClose?.ownerIncomeInput ?? latestClose?.profit, 0));
  const projectValue = round2(asNumber(latestClose?.projectValue, 0));
  const sharePrice = round2(asNumber(latestClose?.sharePrice, 0));
  const nextSeriesPointAt = new Date(nowMs());
  nextSeriesPointAt.setDate(nextSeriesPointAt.getDate() + 1);
  nextSeriesPointAt.setHours(0, 0, 0, 0);
  return {
    currentDayInput,
    previousDayInput,
    dailyProfit: previousDayInput,
    closedProfit: previousDayInput,
    projectValue,
    sharePrice,
    totalShares: INVESTOR_TOTAL_SHARES,
    sharePriceBase: INVESTOR_SHARE_PRICE_KES,
    series,
    seriesMeta: {
      startAt: seriesStartDate.getTime(),
      startLabel: formatInvestorDayLabel(seriesStartDate),
      endAt: latestClose ? latestClosedDate.getTime() : null,
      endLabel: latestClose ? formatInvestorDayLabel(latestClosedDate) : "Awaiting close",
      nextUpdateAt: nextSeriesPointAt.getTime(),
      resolution: "daily",
    },
  };
}

async function getInvestorNotificationFeedWithConn(conn, accountId, limit = 12) {
  const targetId = String(Number(accountId || 0) || 0);
  const [rows] = await conn.query(
    `SELECT id, actor_account_id, action, target_type, target_id, details, ip, created_at
     FROM investor_audit_log
     WHERE target_id = ? OR (target_type = 'investor_account' AND target_id = ?)
     ORDER BY id DESC
     LIMIT ?`,
    [targetId, targetId, clamp(Math.floor(limit), 1, 50)]
  );
  return rows.map((row) => {
    const details = parseAuditDetails(row.details) || {};
    const label = String(row.action || "").replace(/^investor_/, "").replace(/[._]/g, " ");
    const action = String(row.action || "");
    const title = action === "investor_admin.shares_adjusted"
      ? "Share Adjustment"
      : action === "investor_admin.account_created"
        ? "Account Created"
        : action === "investor_admin.account_updated"
          ? "Account Updated"
          : action === "investor_admin.account_deleted"
            ? "Account Deleted"
          : action === "investor_auth.password_reset_success"
            ? "Password Reset"
            : label
              ? label.split(" ").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ")
              : "Update";
    return {
      id: Number(row.id),
      title,
      message: summarizeInvestorAuditMessage(action, details),
      action,
      createdAt: row.created_at ? new Date(row.created_at).getTime() : nowMs(),
      details,
    };
  }).slice(0, limit);
}

function summarizeInvestorAuditMessage(action, details = {}) {
  const safeAction = String(action || "");
  if (safeAction === "investor_admin.shares_adjusted") {
    const before = details.beforeShares ?? details.oldShares ?? details.previousShares;
    const after = details.afterShares ?? details.newShares ?? details.currentShares;
    return `Shares adjusted from ${formatShares(before)} to ${formatShares(after)}.`;
  }
  if (safeAction === "investor_admin.account_created") {
    const shares = details.allocatedInvestorShares ?? details.allocatedShares ?? details.account?.allocationShares;
    return `Investor account created with ${formatShares(shares)} shares.`;
  }
  if (safeAction === "investor_admin.account_updated") {
    const shares = details.account?.allocationShares ?? details.allocatedInvestorShares;
    return `Investor account updated${shares !== undefined ? `, now at ${formatShares(shares)} shares` : ""}.`;
  }
  if (safeAction === "investor_admin.account_deleted") {
    const shares = details.transferredShares ?? details.beforeShares ?? 0;
    const balance = details.transferredBalance ?? 0;
    return `Investor account removed. ${formatShares(shares)} shares and ${formatKes(balance)} returned to owner admin.`;
  }
  if (safeAction === "investor_auth.password_reset_success") {
    return "Passcode reset successfully.";
  }
  if (safeAction === "investor_admin.note_sms_sent") {
    return "Investor note SMS sent successfully.";
  }
  return String(details.note || details.message || "Recent account activity.");
}

async function getInvestorShareAuditTrailWithConn(conn, limit = 20) {
  const [rows] = await conn.query(
    `SELECT id, actor_account_id, action, target_type, target_id, details, ip, created_at
     FROM investor_audit_log
     WHERE action IN ('investor_admin.shares_adjusted', 'investor_admin.account_created', 'investor_admin.account_updated', 'investor_admin.account_deleted')
     ORDER BY id DESC
     LIMIT ?`,
    [clamp(Math.floor(limit), 1, 50)]
  );
  return rows.map((row) => {
    const details = parseAuditDetails(row.details) || {};
    const isCreated = String(row.action || "") === "investor_admin.account_created";
    return {
      id: Number(row.id),
      action: String(row.action || ""),
      actorAccountId: row.actor_account_id ? Number(row.actor_account_id) : null,
      targetId: row.target_id ? String(row.target_id) : "",
      targetType: String(row.target_type || ""),
      targetDisplayName: details.account?.displayName || details.displayName || details.targetDisplayName || details.deletedDisplayName || "",
      beforeShares: details.beforeShares ?? details.oldShares ?? details.previousShares ?? (isCreated ? 0 : null),
      afterShares: details.afterShares ?? details.newShares ?? details.currentShares ?? details.allocatedInvestorShares ?? null,
      note: details.note || details.message || "",
      createdAt: row.created_at ? new Date(row.created_at).getTime() : null,
      details,
    };
  });
}

function toInvestorAccountPayload(row, opts = {}) {
  if (!row) return null;
  const allocationPercent = round4(asNumber(row.allocation_percent, 0));
  const allocationShares = allocationPercentToShares(allocationPercent);
  const isAdmin = isInvestorAdminAccount(row);
  return {
    id: Number(row.id),
    displayName: String(row.display_name || "Investor"),
    phone: opts.includePhone ? toInvestorDisplayPhone(row.phone) : maskPhoneForBoard(toInvestorDisplayPhone(row.phone)),
    role: isAdmin ? "admin" : "investor",
    isAdmin,
    status: normalizeInvestorStatus(row.status),
    allocationPercent,
    allocationShares,
    balance: round2(asNumber(row.balance, 0)),
    lifetimeAllocated: round2(asNumber(row.lifetime_allocated, 0)),
    lifetimeWithdrawn: round2(asNumber(row.lifetime_withdrawn, 0)),
    sharePrice: INVESTOR_SHARE_PRICE_KES,
    totalShares: INVESTOR_TOTAL_SHARES,
    projectValuation: INVESTOR_PROJECT_VALUATION_KES,
    notes: row.notes ? String(row.notes) : null,
    lastLoginAt: row.last_login_at ? new Date(row.last_login_at).getTime() : null,
    lastDistributionAt: row.last_distribution_at ? new Date(row.last_distribution_at).getTime() : null,
    lastWithdrawalAt: row.last_withdrawal_at ? new Date(row.last_withdrawal_at).getTime() : null,
    createdAt: row.created_at ? new Date(row.created_at).getTime() : null,
    updatedAt: row.updated_at ? new Date(row.updated_at).getTime() : null,
  };
}

async function ensureInvestorAdminAccountWithConn(conn) {
  let account = await getInvestorAccountByPhoneWithConn(conn, INVESTOR_ADMIN_PHONE, { forUpdate: true });
  if (!account) {
    const [result] = await conn.query(
      `INSERT INTO investor_accounts
       (display_name, phone, passcode_hash, role, status, allocation_percent, balance, lifetime_allocated, lifetime_withdrawn)
       VALUES (?, ?, ?, 'admin', 'active', 0.0000, 0.00, 0.00, 0.00)`,
      [INVESTOR_ADMIN_DISPLAY_NAME, INVESTOR_ADMIN_PHONE, INVESTOR_ADMIN_PASSCODE_HASH]
    );
    account = await getInvestorAccountByIdWithConn(conn, Number(result.insertId), { forUpdate: true });
  } else {
    const updates = [];
    const params = [];
    if (String(account.role || "") !== "admin") {
      updates.push("role = 'admin'");
    }
    if (normalizeInvestorStatus(account.status) !== "active") {
      updates.push("status = 'active'");
    }
    if (!String(account.display_name || "").trim()) {
      updates.push("display_name = ?");
      params.push(INVESTOR_ADMIN_DISPLAY_NAME);
    }
    if (!String(account.passcode_hash || "").trim()) {
      updates.push("passcode_hash = ?");
      params.push(INVESTOR_ADMIN_PASSCODE_HASH);
    }
    if (updates.length) {
      params.push(account.id);
      await conn.query(`UPDATE investor_accounts SET ${updates.join(", ")} WHERE id = ?`, params);
      account = await getInvestorAccountByIdWithConn(conn, Number(account.id), { forUpdate: true });
    }
  }
  return account;
}

async function getInvestorAllocationSnapshotWithConn(conn) {
  const adminAccount = await ensureInvestorAdminAccountWithConn(conn);
  const [rows] = await conn.query(
    `SELECT id, display_name, phone, role, status, allocation_percent, balance, lifetime_allocated, lifetime_withdrawn,
            notes, last_login_at, last_distribution_at, last_withdrawal_at, created_at, updated_at
     FROM investor_accounts
     WHERE status = 'active'
     ORDER BY CASE WHEN role = 'admin' THEN 0 ELSE 1 END, id ASC`
  );
  let allocatedPercent = 0;
  let allocatedShares = 0;
  const investors = [];
  for (const row of rows) {
    if (Number(row.id) === Number(adminAccount.id) || isInvestorOwnerAccount(row) || String(row.role || "") === "admin") {
      continue;
    }
    const pct = clamp(round4(asNumber(row.allocation_percent, 0)), 0, 100);
    const shares = allocationPercentToShares(pct);
    allocatedPercent = round4(allocatedPercent + pct);
    allocatedShares = round2(allocatedShares + shares);
    investors.push({ ...row, allocation_percent: pct, allocation_shares: shares });
  }
  if (allocatedPercent > 100.0001) {
    const err = new Error("Investor allocation exceeds 100%");
    err.code = "INVESTOR_ALLOCATION_EXCEEDED";
    throw err;
  }
  return {
    adminAccount,
    investors,
    allocatedPercent: round4(allocatedPercent),
    allocatedShares: round2(allocatedShares),
    ownerRetainedPercent: round4(Math.max(0, 100 - allocatedPercent)),
    ownerRetainedShares: round2(Math.max(0, INVESTOR_TOTAL_SHARES - allocatedShares)),
  };
}

async function applyInvestorBalanceDeltaWithConn(conn, accountId, amount, opts = {}) {
  const deltaAmount = round2(asNumber(amount, 0));
  if (deltaAmount <= 0) return null;
  const direction = String(opts.direction || "credit").trim().toLowerCase() === "debit" ? "debit" : "credit";
  const account = opts.accountRow && Number(opts.accountRow.id) === Number(accountId)
    ? opts.accountRow
    : await getInvestorAccountByIdWithConn(conn, accountId, { forUpdate: true });
  if (!account) {
    const err = new Error("Investor account not found");
    err.code = "INVESTOR_NOT_FOUND";
    throw err;
  }

  const currentBalance = round2(asNumber(account.balance, 0));
  const currentLifetimeAllocated = round2(asNumber(account.lifetime_allocated, 0));
  const currentLifetimeWithdrawn = round2(asNumber(account.lifetime_withdrawn, 0));
  let newBalance = currentBalance;
  let newLifetimeAllocated = currentLifetimeAllocated;
  let newLifetimeWithdrawn = currentLifetimeWithdrawn;

  if (direction === "debit") {
    if (currentBalance < deltaAmount) {
      const err = new Error("Insufficient investor balance");
      err.code = "INVESTOR_BALANCE_LOW";
      throw err;
    }
    newBalance = round2(currentBalance - deltaAmount);
    if (opts.reverseAllocated === true) {
      newLifetimeAllocated = round2(Math.max(0, currentLifetimeAllocated - deltaAmount));
    }
    if (opts.affectsWithdrawn === true) {
      newLifetimeWithdrawn = round2(currentLifetimeWithdrawn + deltaAmount);
    }
  } else {
    newBalance = round2(currentBalance + deltaAmount);
    if (opts.affectsAllocated !== false) {
      newLifetimeAllocated = round2(currentLifetimeAllocated + deltaAmount);
    }
    if (opts.reverseWithdrawn === true) {
      newLifetimeWithdrawn = round2(Math.max(0, currentLifetimeWithdrawn - deltaAmount));
    }
  }

  const updates = [
    "balance = ?",
    "lifetime_allocated = ?",
    "lifetime_withdrawn = ?",
  ];
  const params = [newBalance, newLifetimeAllocated, newLifetimeWithdrawn];
  if (opts.markDistribution === true) {
    updates.push("last_distribution_at = NOW(3)");
  }
  if (opts.markWithdrawal === true) {
    updates.push("last_withdrawal_at = NOW(3)");
  }
  if (opts.markLogin === true) {
    updates.push("last_login_at = NOW(3)");
  }
  params.push(account.id);
  await conn.query(`UPDATE investor_accounts SET ${updates.join(", ")} WHERE id = ?`, params);

  const entryType = String(opts.entryType || "adjustment").trim().slice(0, 32) || "adjustment";
  const refId = opts.refId === null || opts.refId === undefined ? null : String(opts.refId).slice(0, 64);
  const note = opts.note === null || opts.note === undefined ? null : String(opts.note).slice(0, 255);
  const metadata = stringifyAuditDetails(opts.metadata);
  await conn.query(
    `INSERT INTO investor_ledger (investor_account_id, direction, amount, balance_after, entry_type, ref_id, note, metadata_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(3))`,
    [account.id, direction, deltaAmount, newBalance, entryType, refId, note, metadata]
  );

  return {
    ...account,
    balance: newBalance,
    lifetime_allocated: newLifetimeAllocated,
    lifetime_withdrawn: newLifetimeWithdrawn,
    last_distribution_at: opts.markDistribution === true ? new Date() : account.last_distribution_at,
    last_withdrawal_at: opts.markWithdrawal === true ? new Date() : account.last_withdrawal_at,
    last_login_at: opts.markLogin === true ? new Date() : account.last_login_at,
  };
}

async function transferInvestorBalanceBetweenAccountsWithConn(conn, opts = {}) {
  const sourceAccountId = Number(opts.sourceAccountId);
  const destinationAccountId = Number(opts.destinationAccountId);
  const amount = round2(asNumber(opts.amount, 0));
  if (!Number.isInteger(sourceAccountId) || sourceAccountId <= 0 || !Number.isInteger(destinationAccountId) || destinationAccountId <= 0) {
    const err = new Error("Invalid investor balance transfer");
    err.code = "INVESTOR_TRANSFER_INVALID";
    throw err;
  }
  if (sourceAccountId === destinationAccountId || amount <= 0) {
    return {
      transferredAmount: 0,
      sourceAccount: await getInvestorAccountByIdWithConn(conn, sourceAccountId, { forUpdate: false }),
      destinationAccount: await getInvestorAccountByIdWithConn(conn, destinationAccountId, { forUpdate: false }),
    };
  }
  const source = await getInvestorAccountByIdWithConn(conn, sourceAccountId, { forUpdate: true });
  const destination = await getInvestorAccountByIdWithConn(conn, destinationAccountId, { forUpdate: true });
  if (!source || !destination) {
    const err = new Error("Investor account missing for transfer");
    err.code = "INVESTOR_TRANSFER_ACCOUNT_MISSING";
    throw err;
  }
  const refId = String(opts.refId || `investor-transfer-${sourceAccountId}-${destinationAccountId}-${Date.now()}`).slice(0, 64);
  const entryType = String(opts.entryType || "transfer").trim().slice(0, 32) || "transfer";
  const metadata = {
    ...(opts.metadata && typeof opts.metadata === "object" ? opts.metadata : {}),
    sourceAccountId,
    destinationAccountId,
  };
  const debited = await applyInvestorBalanceDeltaWithConn(conn, sourceAccountId, amount, {
    direction: "debit",
    entryType,
    refId,
    note: opts.debitNote || opts.note || "Internal investor transfer out",
    metadata,
    affectsWithdrawn: false,
  });
  const credited = await applyInvestorBalanceDeltaWithConn(conn, destinationAccountId, amount, {
    direction: "credit",
    entryType,
    refId,
    note: opts.creditNote || opts.note || "Internal investor transfer in",
    metadata,
    affectsAllocated: false,
  });
  return {
    transferredAmount: amount,
    sourceAccount: debited,
    destinationAccount: credited,
  };
}

async function getInvestorPendingWithdrawalCountWithConn(conn, accountId) {
  const [[row]] = await conn.query(
    `SELECT COUNT(*) AS count
     FROM withdrawal_requests
     WHERE investor_account_id = ?
       AND status IN ('queued', 'processing')`,
    [Number(accountId)]
  );
  return Number(row?.count || 0);
}

function buildDeletedInvestorPhone(accountId) {
  const seed = `${Date.now()}`.slice(-10);
  return `deleted-${Number(accountId)}-${seed}`.slice(0, 32);
}

async function seedHistoricalOwnerIncomeSyncWithConn(conn, note = "bootstrap_seed") {
  const [rows] = await conn.query(
    `SELECT l.id, l.amount
     FROM owner_income_ledger l
     LEFT JOIN investor_owner_income_sync s ON s.owner_income_ledger_id = l.id
     WHERE l.direction = 'credit' AND s.owner_income_ledger_id IS NULL
     ORDER BY l.id ASC`
  );
  for (const row of rows) {
    await conn.query(
      `INSERT INTO investor_owner_income_sync
       (owner_income_ledger_id, source_amount, distributed_total, owner_retained_total, share_snapshot_json)
       VALUES (?, ?, 0.00, 0.00, ?)`,
      [
        row.id,
        round2(asNumber(row.amount, 0)),
        stringifyAuditDetails({
          bootstrapSeed: true,
          note,
        }),
      ]
    );
  }
  return rows.length;
}

async function repairInvestorBootstrapIfNeededWithConn(conn, state, adminAccount) {
  if (!state || Number(state.bootstrapped || 0) !== 1) return false;
  const [[bootstrapRow]] = await conn.query(
    `SELECT ROUND(COALESCE(SUM(CASE
        WHEN entry_type = 'bootstrap' AND direction = 'credit' THEN amount
        WHEN entry_type = 'bootstrap_cleanup' AND direction = 'debit' THEN -amount
        ELSE 0
      END), 0), 2) AS outstanding
     FROM investor_ledger
     WHERE investor_account_id = ?`,
    [adminAccount.id]
  );
  const outstandingBootstrap = round2(asNumber(bootstrapRow?.outstanding, 0));
  const stateBootstrap = round2(asNumber(state.bootstrap_owner_balance, 0));
  let repaired = false;

  if (outstandingBootstrap > 0) {
    await applyInvestorBalanceDeltaWithConn(conn, adminAccount.id, outstandingBootstrap, {
      direction: "debit",
      entryType: "bootstrap_cleanup",
      refId: "owner-income-bootstrap-cleanup",
      note: "Removed investor portal opening owner-income balance",
      metadata: {
        removedBootstrap: outstandingBootstrap,
        priorBootstrapOwnerBalance: stateBootstrap,
      },
      reverseAllocated: true,
      accountRow: adminAccount,
    });
    repaired = true;
  }

  if (stateBootstrap > 0) {
    await conn.query(
      `UPDATE investor_portal_state
       SET bootstrap_owner_balance = 0.00,
           updated_at = NOW(3)
       WHERE id = 1`
    );
    repaired = true;
  }

  return repaired;
}

async function ensureInvestorPortalBootstrappedWithConn(conn) {
  const adminAccount = await ensureInvestorAdminAccountWithConn(conn);
  const [[state]] = await conn.query("SELECT * FROM investor_portal_state WHERE id = 1 FOR UPDATE");
  if (state && Number(state.bootstrapped) === 1) {
    const repaired = await repairInvestorBootstrapIfNeededWithConn(conn, state, adminAccount);
    const [[freshState]] = await conn.query("SELECT * FROM investor_portal_state WHERE id = 1");
    return {
      adminAccount: await getInvestorAccountByIdWithConn(conn, adminAccount.id, { forUpdate: true }),
      state: freshState || state,
      bootstrappedNow: false,
      repaired,
    };
  }
  const [[maxCreditRow]] = await conn.query(
    "SELECT COALESCE(MAX(id), 0) AS maxId FROM owner_income_ledger WHERE direction = 'credit'"
  );
  const syncStartId = Math.max(0, Math.floor(asNumber(maxCreditRow?.maxId, 0)));
  await conn.query(
    `UPDATE investor_portal_state
     SET bootstrapped = 1, bootstrap_owner_balance = ?, owner_income_sync_start_id = ?, updated_at = NOW(3)
     WHERE id = 1`,
    [0, syncStartId]
  );
  return {
    adminAccount: await getInvestorAccountByIdWithConn(conn, adminAccount.id, { forUpdate: true }),
    state: {
      ...(state || {}),
      bootstrapped: 1,
      bootstrap_owner_balance: 0,
      owner_income_sync_start_id: syncStartId,
    },
    bootstrappedNow: true,
  };
}

async function syncInvestorOwnerIncomeCreditsWithConn(conn, opts = {}) {
  await ensureInvestorPortalBootstrappedWithConn(conn);
  const [[portalState]] = await conn.query(
    `SELECT owner_income_sync_start_id
     FROM investor_portal_state
     WHERE id = 1`
  );
  const syncStartId = Math.max(0, Math.floor(asNumber(portalState?.owner_income_sync_start_id, 0)));
  const limit = clamp(Number(opts.limit) || 50, 1, 300);
  const [rows] = await conn.query(
    `SELECT l.id, l.amount, l.note, l.created_at
     FROM owner_income_ledger l
     LEFT JOIN investor_owner_income_sync s ON s.owner_income_ledger_id = l.id
     WHERE l.direction = 'credit' AND l.id > ? AND s.owner_income_ledger_id IS NULL
     ORDER BY l.id ASC
     LIMIT ?`,
    [syncStartId, limit]
  );
  let processed = 0;
  for (const row of rows) {
    const sourceAmount = round2(asNumber(row.amount, 0));
    if (sourceAmount <= 0) {
      await conn.query(
        `INSERT INTO investor_owner_income_sync (owner_income_ledger_id, source_amount, distributed_total, owner_retained_total, share_snapshot_json)
         VALUES (?, ?, 0.00, 0.00, ?)`,
        [row.id, sourceAmount, stringifyAuditDetails({ skipped: true, reason: "non_positive" })]
      );
      continue;
    }
    const snapshot = await getInvestorAllocationSnapshotWithConn(conn);
    let distributedTotal = 0;
    for (const investor of snapshot.investors) {
      const pct = clamp(round4(asNumber(investor.allocation_percent, 0)), 0, 100);
      if (pct <= 0) continue;
      const shareAmount = round2(sourceAmount * (pct / 100));
      if (shareAmount <= 0) continue;
      await applyInvestorBalanceDeltaWithConn(conn, investor.id, shareAmount, {
        direction: "credit",
        entryType: "owner_income_share",
        refId: `owner-income-${row.id}`,
        note: `Profit share from owner income #${row.id}`,
        metadata: {
          ownerIncomeLedgerId: Number(row.id),
          allocationPercent: pct,
          sourceAmount,
        },
        markDistribution: true,
      });
      distributedTotal = round2(distributedTotal + shareAmount);
    }
    const ownerRetainedTotal = round2(Math.max(0, sourceAmount - distributedTotal));
    if (ownerRetainedTotal > 0) {
      await applyInvestorBalanceDeltaWithConn(conn, snapshot.adminAccount.id, ownerRetainedTotal, {
        direction: "credit",
        entryType: "owner_income_share",
        refId: `owner-income-${row.id}`,
        note: `Retained owner share from owner income #${row.id}`,
        metadata: {
          ownerIncomeLedgerId: Number(row.id),
          retainedPercent: snapshot.ownerRetainedPercent,
          sourceAmount,
        },
        markDistribution: true,
      });
    }
    await conn.query(
      `INSERT INTO investor_owner_income_sync
       (owner_income_ledger_id, source_amount, distributed_total, owner_retained_total, share_snapshot_json)
       VALUES (?, ?, ?, ?, ?)`,
      [
        row.id,
        sourceAmount,
        distributedTotal,
        ownerRetainedTotal,
        stringifyAuditDetails({
          ownerRetainedPercent: snapshot.ownerRetainedPercent,
          allocatedInvestorPercent: snapshot.allocatedPercent,
          investors: snapshot.investors.map((investor) => ({
            id: Number(investor.id),
            displayName: String(investor.display_name || ""),
            allocationPercent: round4(asNumber(investor.allocation_percent, 0)),
          })),
        }),
      ]
    );
    processed += 1;
  }
  return { processed };
}

async function maybeSyncInvestorDistributions(opts = {}) {
  if (investorDistributionSyncBusy && opts.force !== true) {
    return { processed: 0, skipped: true, reason: "busy" };
  }
  investorDistributionSyncBusy = true;
  try {
    return await withTransaction((conn) => syncInvestorOwnerIncomeCreditsWithConn(conn, opts));
  } finally {
    investorDistributionSyncBusy = false;
  }
}

async function getInvestorDashboardPayloadWithConn(conn, accountId) {
  const account = await getInvestorAccountByIdWithConn(conn, accountId, { forUpdate: false });
  if (!account) return null;
  const snapshot = await getInvestorAllocationSnapshotWithConn(conn);
  const valuation = await getInvestorValuationWithConn(conn);
  const isAdmin = isInvestorAdminAccount(account);
  const effectiveSharePercent = isAdmin
    ? snapshot.ownerRetainedPercent
    : round4(asNumber(account.allocation_percent, 0));
  const effectiveShareShares = isAdmin
    ? snapshot.ownerRetainedShares
    : allocationPercentToShares(account.allocation_percent);
  const [[house]] = await conn.query(
    `SELECT owner_income_balance, owner_income_withdrawn
     FROM house_state
     WHERE id = 1`
  );
  const [[totals]] = await conn.query(
    `SELECT COALESCE(SUM(balance), 0) AS totalBalance,
            COUNT(*) AS accounts
     FROM investor_accounts
     WHERE status = 'active'`
  );
  const [[pending]] = await conn.query(
    `SELECT COUNT(*) AS count
     FROM withdrawal_requests
     WHERE investor_account_id = ?
       AND status IN ('queued', 'processing')`,
    [account.id]
  );
  const [ledgerRows] = await conn.query(
    `SELECT id, direction, amount, balance_after, entry_type, ref_id, note, metadata_json, created_at
     FROM investor_ledger
     WHERE investor_account_id = ?
     ORDER BY id DESC
     LIMIT 20`,
    [account.id]
  );
  const [withdrawalRows] = await conn.query(
    `SELECT id, public_ref, phone, amount, tax, net_amount, b2c_fee, provider_fee, status, provider_reference, failure_reason, created_at, processed_at
     FROM withdrawal_requests
     WHERE investor_account_id = ?
     ORDER BY id DESC
     LIMIT 20`,
    [account.id]
  );
  const [monthlyRows] = await conn.query(
    `SELECT entry_type,
            COALESCE(SUM(amount), 0) AS amount
     FROM investor_ledger
     WHERE investor_account_id = ?
       AND created_at >= DATE_SUB(NOW(3), INTERVAL 30 DAY)
     GROUP BY entry_type`,
    [account.id]
  );
  const monthlyMap = new Map(monthlyRows.map((row) => [String(row.entry_type || ""), round2(asNumber(row.amount, 0))]));
  const accountPayload = toInvestorAccountPayload(account, { includePhone: true });
  const progressShare = effectiveSharePercent;
  const payoutProgress = accountPayload.lifetimeAllocated > 0
    ? clamp(round2((accountPayload.balance / accountPayload.lifetimeAllocated) * 100), 0, 100)
    : 0;
  const vaultCoverage = round2(asNumber(house?.owner_income_balance, 0)) > 0
    ? clamp(round2((accountPayload.balance / round2(asNumber(house?.owner_income_balance, 0))) * 100), 0, 100)
    : 0;
  const capTable = [
    buildInvestorCapTableRow({
      id: snapshot.adminAccount?.id || account.id,
      display_name: snapshot.adminAccount?.display_name || INVESTOR_ADMIN_DISPLAY_NAME,
      allocation_percent: 100 - snapshot.allocatedPercent,
      balance: snapshot.adminAccount?.balance || 0,
      status: snapshot.adminAccount?.status || "active",
      role: "admin",
    }, INVESTOR_TOTAL_SHARES, valuation.sharePrice),
    ...snapshot.investors.map((investor) => buildInvestorCapTableRow(investor, INVESTOR_TOTAL_SHARES, valuation.sharePrice)),
  ];
  const alerts = await getInvestorNotificationFeedWithConn(conn, account.id, 10);
  const shareRatio = round4(effectiveShareShares / INVESTOR_TOTAL_SHARES);
  const projectedMonthlyEarnings = round2(valuation.previousDayInput * 30 * shareRatio);

  return {
    account: {
      ...accountPayload,
      effectiveSharePercent: progressShare,
      effectiveShareShares,
      projectedMonthlyEarnings,
    },
    vault: {
      ownerIncomeBalance: round2(asNumber(house?.owner_income_balance, 0)),
      ownerIncomeWithdrawn: round2(asNumber(house?.owner_income_withdrawn, 0)),
      activeAccounts: Number(totals?.accounts || 0),
      trackedInvestorBalances: round2(asNumber(totals?.totalBalance, 0)),
      allocatedInvestorPercent: snapshot.allocatedPercent,
      ownerRetainedPercent: snapshot.ownerRetainedPercent,
      allocatedInvestorShares: snapshot.allocatedShares,
      ownerRetainedShares: snapshot.ownerRetainedShares,
      totalShares: INVESTOR_TOTAL_SHARES,
      sharePrice: valuation.sharePrice,
      projectValuation: valuation.projectValue,
      previousDayInput: valuation.previousDayInput,
      currentDayInput: valuation.currentDayInput,
      todayProfit: valuation.previousDayInput,
      todayProjectValue: valuation.projectValue,
      shareSeries: valuation.series,
      shareSeriesMeta: valuation.seriesMeta,
      pendingWithdrawals: Number(pending?.count || 0),
      withdrawalPolicy: {
        minKes: INVESTOR_MIN_WITHDRAW_KES,
        bandFeePer100: WITHDRAW_BAND_FEE_PER_100,
      },
    },
    progress: {
      title: "Progress",
      percent: payoutProgress,
      label: "Claimable balance vs lifetime allocated",
      current: accountPayload.balance,
      total: accountPayload.lifetimeAllocated,
    },
    progress2: {
      title: "Progress 2",
      percent: vaultCoverage,
      label: "Your claimable balance vs live owner-income vault",
      current: accountPayload.balance,
      total: round2(asNumber(house?.owner_income_balance, 0)),
    },
    capTable,
    alerts,
    monthly: {
      distributed30d: monthlyMap.get("owner_income_share") || 0,
      withdrawn30d: monthlyMap.get("withdraw") || 0,
      refunded30d: monthlyMap.get("withdraw_refund") || 0,
    },
    ledger: ledgerRows.map((row) => ({
      id: Number(row.id),
      direction: String(row.direction || "credit"),
      amount: round2(asNumber(row.amount, 0)),
      balanceAfter: round2(asNumber(row.balance_after, 0)),
      entryType: String(row.entry_type || "adjustment"),
      refId: row.ref_id ? String(row.ref_id) : null,
      note: row.note ? String(row.note) : "",
      metadata: parseAuditDetails(row.metadata_json),
      createdAt: row.created_at ? new Date(row.created_at).getTime() : null,
    })),
    withdrawals: withdrawalRows.map((row) => ({
      id: Number(row.id),
      publicRef: row.public_ref ? String(row.public_ref) : null,
      phone: toInvestorDisplayPhone(row.phone),
      amount: round2(asNumber(row.amount, 0)),
      tax: round2(asNumber(row.tax, 0)),
      netAmount: round2(asNumber(row.net_amount, 0)),
      b2cFee: round2(asNumber(row.b2c_fee, 0)),
      providerFee: round2(asNumber(row.provider_fee, 0)),
      status: String(row.status || "queued"),
      providerReference: row.provider_reference ? String(row.provider_reference) : null,
      failureReason: row.failure_reason ? String(row.failure_reason) : null,
      createdAt: row.created_at ? new Date(row.created_at).getTime() : null,
      processedAt: row.processed_at ? new Date(row.processed_at).getTime() : null,
    })),
    serverTime: nowMs(),
  };
}

async function getInvestorAdminOverviewPayloadWithConn(conn) {
  const snapshot = await getInvestorAllocationSnapshotWithConn(conn);
  const valuation = await getInvestorValuationWithConn(conn);
  const [[house]] = await conn.query(
    `SELECT owner_income_balance, owner_income_withdrawn
     FROM house_state
     WHERE id = 1`
  );
  const [[pendingSyncRow]] = await conn.query(
    `SELECT COUNT(*) AS count
     FROM owner_income_ledger l
     LEFT JOIN investor_owner_income_sync s ON s.owner_income_ledger_id = l.id
     WHERE l.direction = 'credit' AND s.owner_income_ledger_id IS NULL`
  );
  const [accountRows] = await conn.query(
    `SELECT a.*,
            COALESCE(SUM(CASE WHEN w.status IN ('queued', 'processing') THEN 1 ELSE 0 END), 0) AS pending_withdrawals
     FROM investor_accounts a
     LEFT JOIN withdrawal_requests w ON w.investor_account_id = a.id
     WHERE a.status <> 'deleted'
     GROUP BY a.id
     ORDER BY CASE WHEN a.role = 'admin' THEN 0 ELSE 1 END, a.display_name ASC, a.id ASC`
  );
  const [distributionRows] = await conn.query(
    `SELECT s.owner_income_ledger_id, s.source_amount, s.distributed_total, s.owner_retained_total, s.share_snapshot_json, l.note, l.created_at
     FROM investor_owner_income_sync s
     JOIN owner_income_ledger l ON l.id = s.owner_income_ledger_id
     ORDER BY s.owner_income_ledger_id DESC
     LIMIT 20`
  );
  const shareAuditTrail = await getInvestorShareAuditTrailWithConn(conn, 20);
  const capTable = [
    buildInvestorCapTableRow({
      id: snapshot.adminAccount?.id || 0,
      display_name: snapshot.adminAccount?.display_name || INVESTOR_ADMIN_DISPLAY_NAME,
      allocation_percent: 100 - snapshot.allocatedPercent,
      allocation_shares: snapshot.ownerRetainedShares,
      balance: snapshot.adminAccount?.balance || 0,
      status: snapshot.adminAccount?.status || "active",
      role: "admin",
    }, INVESTOR_TOTAL_SHARES, valuation.sharePrice),
    ...snapshot.investors.map((investor) => buildInvestorCapTableRow(investor, INVESTOR_TOTAL_SHARES, valuation.sharePrice)),
  ];
  return {
    vault: {
      ownerIncomeBalance: round2(asNumber(house?.owner_income_balance, 0)),
      ownerIncomeWithdrawn: round2(asNumber(house?.owner_income_withdrawn, 0)),
      allocatedInvestorPercent: snapshot.allocatedPercent,
      ownerRetainedPercent: snapshot.ownerRetainedPercent,
      allocatedInvestorShares: snapshot.allocatedShares,
      ownerRetainedShares: snapshot.ownerRetainedShares,
      totalShares: INVESTOR_TOTAL_SHARES,
      sharePrice: valuation.sharePrice,
      projectValuation: valuation.projectValue,
      previousDayInput: valuation.previousDayInput,
      currentDayInput: valuation.currentDayInput,
      todayProfit: valuation.previousDayInput,
      todayProjectValue: valuation.projectValue,
      shareSeries: valuation.series,
      shareSeriesMeta: valuation.seriesMeta,
      pendingDistributionCredits: Number(pendingSyncRow?.count || 0),
    },
    capTable,
    accounts: accountRows.map((row) => {
      const payload = toInvestorAccountPayload(row, { includePhone: true });
      const isAdmin = isInvestorAdminAccount(row);
      return {
        ...payload,
        effectiveSharePercent: isAdmin
          ? snapshot.ownerRetainedPercent
          : round4(asNumber(row.allocation_percent, 0)),
        effectiveShareShares: isAdmin
          ? snapshot.ownerRetainedShares
          : allocationPercentToShares(row.allocation_percent),
        pendingWithdrawals: Number(row.pending_withdrawals || 0),
      };
    }),
    shareAuditTrail,
    distributions: distributionRows.map((row) => ({
      ownerIncomeLedgerId: Number(row.owner_income_ledger_id),
      sourceAmount: round2(asNumber(row.source_amount, 0)),
      distributedTotal: round2(asNumber(row.distributed_total, 0)),
      ownerRetainedTotal: round2(asNumber(row.owner_retained_total, 0)),
      note: row.note ? String(row.note) : "",
      snapshot: parseAuditDetails(row.share_snapshot_json),
      createdAt: row.created_at ? new Date(row.created_at).getTime() : null,
    })),
    serverTime: nowMs(),
  };
}

async function queueInvestorPortalWithdrawalWithConn(conn, investorAccountId, opts = {}) {
  await ensureInvestorPortalBootstrappedWithConn(conn);
  const investor = await getInvestorAccountByIdWithConn(conn, investorAccountId, { forUpdate: true });
  if (!investor) {
    const err = new Error("Investor account not found");
    err.code = "INVESTOR_NOT_FOUND";
    throw err;
  }
  if (normalizeInvestorStatus(investor.status) !== "active") {
    const err = new Error("Investor account is not active");
    err.code = "INVESTOR_DISABLED";
    throw err;
  }

  const phone = normalizePhone(opts.phone || investor.phone);
  const registeredPhone = normalizePhone(investor.phone);
  if (!phone || !registeredPhone || phone !== registeredPhone) {
    const err = new Error("Withdrawals can only be sent to the registered number");
    err.code = "INVESTOR_PHONE_LOCKED";
    throw err;
  }

  const amount = round2(asNumber(opts.requestedAmount, 0));
  if (!Number.isFinite(amount) || amount < INVESTOR_MIN_WITHDRAW_KES) {
    const err = new Error(`Minimum withdrawal is KES ${INVESTOR_MIN_WITHDRAW_KES}`);
    err.code = "INVESTOR_WITHDRAW_MIN";
    throw err;
  }

  const requestSource = String(opts.requestSource || WITHDRAW_REQUEST_SOURCE_INVESTOR_PORTAL).trim().toLowerCase()
    === WITHDRAW_REQUEST_SOURCE_ADMIN_LOCKED_WALLET || isInvestorAdminAccount(investor)
    ? WITHDRAW_REQUEST_SOURCE_ADMIN_LOCKED_WALLET
    : WITHDRAW_REQUEST_SOURCE_INVESTOR_PORTAL;

  const [pendingRows] = await conn.query(
    `SELECT id, public_ref, status
     FROM withdrawal_requests
     WHERE request_source = ?
       AND investor_account_id = ?
       AND status IN ('queued', 'processing')
     ORDER BY id DESC
     LIMIT 1
     FOR UPDATE`,
    [requestSource, investor.id]
  );
  if (pendingRows.length) {
    const err = new Error("A withdrawal is already being processed for this investor");
    err.code = "INVESTOR_WITHDRAWAL_PENDING";
    err.pendingRequestId = Number(pendingRows[0].id || 0) || null;
    err.pendingPublicRef = String(pendingRows[0].public_ref || "").trim() || null;
    throw err;
  }

  const costs = computeInvestorWithdrawalCostBreakdown(amount);
  if (costs.netAmount <= 0) {
    const err = new Error("Amount is too small after transaction cost");
    err.code = "NET_TOO_LOW";
    throw err;
  }

  const lockedAccount = await findUserBySelectorWithConn(conn, {
    phone: ADMIN_WITHDRAW_LOCKED_PHONE,
  }, { forUpdate: true });
  if (!lockedAccount) {
    const err = new Error("Admin locked payout account is missing");
    err.code = "ADMIN_LOCKED_PHONE_ACCOUNT_MISSING";
    throw err;
  }

  const [[house]] = await conn.query(
    `SELECT owner_income_balance, owner_income_withdrawn
     FROM house_state
     WHERE id = 1
     FOR UPDATE`
  );
  if (!house) {
    const err = new Error("House state unavailable");
    err.code = "HOUSE_STATE_MISSING";
    throw err;
  }

  const ownerIncomeBalance = round2(asNumber(house.owner_income_balance, 0));
  const ownerIncomeWithdrawn = round2(asNumber(house.owner_income_withdrawn, 0));
  if (ownerIncomeBalance < costs.totalPlatformCost) {
    const err = new Error("Owner income liquidity unavailable");
    err.code = "OWNER_INCOME_LIQUIDITY";
    throw err;
  }

  const publicRef = await allocateUniqueWithdrawalRefWithConn(conn);
  await applyInvestorBalanceDeltaWithConn(conn, investor.id, amount, {
    direction: "debit",
    entryType: "withdraw",
    refId: publicRef,
    note: `Investor withdrawal ${publicRef} to ${toInvestorDisplayPhone(phone)}`,
    metadata: {
      requestSource,
      grossAmount: amount,
      netAmount: costs.netAmount,
      b2cFee: costs.b2cFee,
      providerFee: costs.providerFee,
    },
    affectsWithdrawn: true,
    markWithdrawal: true,
    accountRow: investor,
  });

  const newOwnerIncomeBalance = round2(ownerIncomeBalance - costs.totalPlatformCost);
  const newOwnerIncomeWithdrawn = round2(ownerIncomeWithdrawn + costs.totalPlatformCost);
  await conn.query(
    `UPDATE house_state
     SET owner_income_balance = ?, owner_income_withdrawn = ?
     WHERE id = 1`,
    [newOwnerIncomeBalance, newOwnerIncomeWithdrawn]
  );
  await conn.query(
    `INSERT INTO owner_income_ledger (direction, amount, balance_after, note)
     VALUES ('debit', ?, ?, ?)`,
    [
      costs.totalPlatformCost,
      newOwnerIncomeBalance,
      `Investor payout ${publicRef} to ${toInvestorDisplayPhone(phone)} (investor #${investor.id})`,
    ]
  );

  const [withdrawReq] = await conn.query(
    `INSERT INTO withdrawal_requests
     (user_id, public_ref, phone, amount, tax, net_amount, b2c_fee, provider_fee, total_platform_cost, admin_surplus,
      request_source, source_owner_amount, source_bonus_amount, investor_account_id, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0.00, ?, 'queued')`,
    [
      lockedAccount.id,
      publicRef,
      phone,
      amount,
      costs.tax,
      costs.netAmount,
      costs.b2cFee,
      costs.providerFee,
      costs.totalPlatformCost,
      costs.adminSurplus,
      requestSource,
      costs.totalPlatformCost,
      investor.id,
    ]
  );

  return {
    requestId: Number(withdrawReq.insertId),
    publicRef,
    status: "queued",
    amount,
    netAmount: costs.netAmount,
    b2cFee: costs.b2cFee,
    providerFee: costs.providerFee,
    tax: costs.tax,
    phone: toInvestorDisplayPhone(phone),
    balance: round2(asNumber(investor.balance, 0) - amount),
    ownerIncomeBalance: newOwnerIncomeBalance,
    requestSource,
  };
}

function normalizePromoterTier(value) {
  const raw = String(value || "").trim().toLowerCase();
  return raw === "top" ? "top" : "standard";
}

function promoterTierLabel(tier) {
  return normalizePromoterTier(tier) === "top" ? "Top Tier" : "Standard";
}

function getPromoterPolicyFromHouseRow(house = null) {
  const firstRate = clamp(
    asNumber(house?.promoter_first_reward_rate, PROMOTER_FIRST_REWARD_RATE),
    0,
    DEPOSIT_PLATFORM_FEE_RATE
  );
  const firstMaxDeposits = Math.max(
    1,
    Math.floor(asNumber(house?.promoter_first_reward_max_deposits, PROMOTER_FIRST_REWARD_MAX_DEPOSITS))
  );
  const standardRate = clamp(
    asNumber(house?.promoter_standard_reward_rate, PROMOTER_STANDARD_REWARD_RATE),
    0,
    DEPOSIT_PLATFORM_FEE_RATE
  );
  const topRate = clamp(
    asNumber(house?.promoter_top_reward_rate, PROMOTER_TOP_REWARD_RATE),
    0,
    DEPOSIT_PLATFORM_FEE_RATE
  );
  const ownerMinShareRate = clamp(
    asNumber(house?.promoter_owner_min_share_rate, PROMOTER_OWNER_MIN_SHARE_RATE),
    0,
    DEPOSIT_PLATFORM_FEE_RATE
  );
  return {
    firstRate,
    firstMaxDeposits,
    standardRate,
    topRate,
    ownerMinShareRate,
    autoTierEnabled: asNumber(house?.promoter_auto_tier_enabled, PROMOTER_AUTO_TIER_ENABLED ? 1 : 0) === 1,
    topTierMinReferrals30d: Math.max(
      1,
      Math.floor(asNumber(house?.promoter_top_tier_min_referrals_30d, PROMOTER_TOP_TIER_MIN_REFERRALS_30D))
    ),
    topTierMinVolume30d: Math.max(
      0,
      round2(asNumber(house?.promoter_top_tier_min_volume_30d, PROMOTER_TOP_TIER_MIN_VOLUME_30D))
    ),
    topTierMinRewardedDeposits30d: Math.max(
      1,
      Math.floor(
        asNumber(house?.promoter_top_tier_min_rewarded_deposits_30d, PROMOTER_TOP_TIER_MIN_REWARDED_DEPOSITS_30D)
      )
    ),
    tierReviewIntervalMinutes: Math.max(
      5,
      Math.floor(asNumber(house?.promoter_tier_review_interval_minutes, PROMOTER_TIER_REVIEW_INTERVAL_MINUTES))
    ),
    holdMinutesStandard: Math.max(
      0,
      Math.floor(asNumber(house?.promoter_hold_minutes_standard, PROMOTER_HOLD_MINUTES_STANDARD))
    ),
    holdMinutesTop: Math.max(
      0,
      Math.floor(asNumber(house?.promoter_hold_minutes_top, PROMOTER_HOLD_MINUTES_TOP))
    ),
    claimMinAmount: Math.max(0, round2(asNumber(house?.promoter_claim_min_amount, PROMOTER_CLAIM_MIN_KES))),
  };
}

function resolvePromoterRewardRate(policy, tier, sequenceNo) {
  const cleanPolicy = policy || getPromoterPolicyFromHouseRow(null);
  const sequence = Math.max(1, Number(sequenceNo) || 1);
  if (sequence <= cleanPolicy.firstMaxDeposits) {
    return clamp(cleanPolicy.firstRate, 0, DEPOSIT_PLATFORM_FEE_RATE);
  }
  if (normalizePromoterTier(tier) === "top") {
    return clamp(cleanPolicy.topRate, 0, DEPOSIT_PLATFORM_FEE_RATE);
  }
  return clamp(cleanPolicy.standardRate, 0, DEPOSIT_PLATFORM_FEE_RATE);
}

function resolvePromoterHoldMinutes(policy, tier) {
  const cleanPolicy = policy || getPromoterPolicyFromHouseRow(null);
  return normalizePromoterTier(tier) === "top"
    ? Math.max(0, Math.floor(cleanPolicy.holdMinutesTop))
    : Math.max(0, Math.floor(cleanPolicy.holdMinutesStandard));
}

function normalizePromoterRewardKind(value) {
  const raw = String(value || "").trim().toLowerCase();
  if (raw === "indirect") return "indirect";
  if (raw === "ladder" || raw === "qualified") return "ladder";
  return "direct";
}

function buildPromoterRewardRefId(sourceDepositRefId, rewardKind, promoterUserId, promotedUserId, sequenceNo = 1) {
  const payload = [
    String(sourceDepositRefId || ""),
    normalizePromoterRewardKind(rewardKind),
    Number(promoterUserId) || 0,
    Number(promotedUserId) || 0,
    Math.max(1, Number(sequenceNo) || 1),
  ].join("|");
  const digest = crypto.createHash("sha256").update(payload).digest("hex").slice(0, 48);
  return `pr-${digest}`.slice(0, 64);
}

function computePromoterLadderRewardAmount(depositAmount) {
  const deposit = round2(asNumber(depositAmount, 0));
  if (deposit <= 0 || PROMOTER_LADDER_REWARD_PER_STEP_KES <= 0) return 0;
  const steps = Math.max(1, Math.ceil(deposit / PROMOTER_LADDER_STEP_DEPOSIT_KES));
  return round2(steps * PROMOTER_LADDER_REWARD_PER_STEP_KES);
}

async function createPromoterRewardWithConn(conn, opts = {}) {
  const promoterUserId = Number(opts.promoterUserId);
  const promotedUserId = Number(opts.promotedUserId);
  const depositAmount = round2(asNumber(opts.depositAmount, 0));
  const rewardAmount = round2(asNumber(opts.rewardAmount, 0));
  const sourceDepositRefId = String(opts.sourceDepositRefId || "").trim().slice(0, 64);
  if (
    !Number.isInteger(promoterUserId) || promoterUserId <= 0
    || !Number.isInteger(promotedUserId) || promotedUserId <= 0
    || !sourceDepositRefId
    || depositAmount <= 0
    || rewardAmount <= 0
  ) {
    return null;
  }

  const rewardKind = normalizePromoterRewardKind(opts.rewardKind);
  const rewardTier = normalizePromoterTier(opts.rewardTier || "standard");
  const rewardRate = round2(Math.max(0, asNumber(opts.rewardRate, 0)));
  const sequenceNo = Math.max(1, Number(opts.sequenceNo) || 1);
  const policy = opts.policy || getPromoterPolicyFromHouseRow(null);
  const holdMinutes = resolvePromoterHoldMinutes(policy, rewardTier);
  const holdUntil = holdMinutes > 0 ? new Date(nowMs() + holdMinutes * 60 * 1000) : null;
  const rewardStatus = holdUntil ? "pending" : "claimable";
  const createdAt = new Date();
  const claimableAt = holdUntil ? null : createdAt;
  const note = String(opts.note || "").trim().slice(0, 255) || null;
  const depositRefId = buildPromoterRewardRefId(
    sourceDepositRefId,
    rewardKind,
    promoterUserId,
    promotedUserId,
    sequenceNo
  );

  await conn.query(
    `INSERT INTO promoter_deposit_rewards
     (promoter_user_id, promoted_user_id, deposit_ref_id, source_deposit_ref_id, deposit_amount, reward_amount,
      reward_rate, reward_tier, reward_kind, reward_status, hold_until, claimable_at, sequence_no, note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      promoterUserId,
      promotedUserId,
      depositRefId,
      sourceDepositRefId,
      depositAmount,
      rewardAmount,
      rewardRate,
      rewardTier,
      rewardKind,
      rewardStatus,
      holdUntil,
      claimableAt,
      sequenceNo,
      note,
    ]
  );

  return {
    promoterUserId,
    promotedUserId,
    sourceDepositRefId,
    depositAmount,
    rewardAmount,
    rewardRate,
    rewardRatePercent: round2(rewardRate * 100),
    rewardTier,
    rewardKind,
    rewardStatus,
    holdUntil: holdUntil ? holdUntil.getTime() : null,
    claimableAt: claimableAt ? claimableAt.getTime() : null,
    sequenceNo,
    note,
  };
}

async function releasePromoterRewardsWithConn(conn, opts = {}) {
  const now = new Date();
  const limit = clamp(Math.floor(Number(opts.limit) || 1000), 1, 5000);
  const notify = opts.notify !== false;
  const [rows] = await conn.query(
    `SELECT id, promoter_user_id, reward_amount
     FROM promoter_deposit_rewards
     WHERE reward_status = 'pending'
       AND hold_until IS NOT NULL
       AND hold_until <= ?
     ORDER BY id ASC
     LIMIT ?
     FOR UPDATE`,
    [now, limit]
  );
  if (!rows.length) {
    return { released: 0, affectedPromoters: 0 };
  }
  const ids = rows.map((row) => Number(row.id)).filter((id) => Number.isInteger(id) && id > 0);
  if (!ids.length) {
    return { released: 0, affectedPromoters: 0 };
  }
  await conn.query(
    `UPDATE promoter_deposit_rewards
     SET reward_status = 'claimable',
         claimable_at = COALESCE(claimable_at, ?)
     WHERE id IN (${ids.map(() => "?").join(",")})`,
    [now, ...ids]
  );

  const grouped = new Map();
  for (const row of rows) {
    const promoterId = Number(row.promoter_user_id);
    if (!Number.isInteger(promoterId) || promoterId <= 0) continue;
    const prev = grouped.get(promoterId) || { count: 0, amount: 0 };
    prev.count += 1;
    prev.amount = round2(prev.amount + asNumber(row.reward_amount, 0));
    grouped.set(promoterId, prev);
  }

  if (notify) {
    for (const [promoterId, stat] of grouped.entries()) {
      await insertUserNotificationWithConn(conn, {
        scope: "user",
        targetUserId: promoterId,
        title: "Promoter commission unlocked",
        message:
          `${stat.count} promoter commission entr${stat.count === 1 ? "y is" : "ies are"} now claimable. ` +
          `Total ready: KES ${stat.amount.toFixed(2)}.`,
      });
    }
  }

  return { released: ids.length, affectedPromoters: grouped.size };
}

async function getPromoterRollingStatsWithConn(conn, promoterUserId, days = 30) {
  const uid = Number(promoterUserId);
  if (!Number.isInteger(uid) || uid <= 0) {
    return {
      referrals30d: 0,
      depositors30d: 0,
      deposits30d: 0,
      volume30d: 0,
      rewardedDeposits30d: 0,
    };
  }
  const lookbackDays = clamp(Math.floor(Number(days) || 30), 1, 90);
  const since = new Date(nowMs() - lookbackDays * 24 * 60 * 60 * 1000);
  const [[refRow]] = await conn.query(
    `SELECT COUNT(*) AS referrals30d
     FROM growth_users
     WHERE (promo_inviter_user_id = ? OR referred_by_user_id = ?)
       AND COALESCE(referred_at, created_at) >= ?`,
    [uid, uid, since]
  );
  const [[depRow]] = await conn.query(
    `SELECT
       COUNT(*) AS deposits30d,
       COUNT(DISTINCT d.user_id) AS depositors30d,
       COALESCE(SUM(d.amount),0) AS volume30d
     FROM payment_deposits d
     JOIN growth_users g ON g.user_id = d.user_id
     WHERE (g.promo_inviter_user_id = ? OR g.referred_by_user_id = ?)
       AND d.status = 'COMPLETED'
       AND COALESCE(d.credited_at, d.created_at) >= ?`,
    [uid, uid, since]
  );
  const [[rewardedRow]] = await conn.query(
    `SELECT COUNT(DISTINCT COALESCE(NULLIF(source_deposit_ref_id, ''), deposit_ref_id)) AS rewardedDeposits30d
     FROM promoter_deposit_rewards
     WHERE promoter_user_id = ?
       AND reward_status <> 'rejected'
       AND created_at >= ?`,
    [uid, since]
  );
  return {
    referrals30d: Number(refRow?.referrals30d || 0),
    depositors30d: Number(depRow?.depositors30d || 0),
    deposits30d: Number(depRow?.deposits30d || 0),
    volume30d: round2(asNumber(depRow?.volume30d, 0)),
    rewardedDeposits30d: Number(rewardedRow?.rewardedDeposits30d || 0),
  };
}

async function evaluatePromoterTierForUserWithConn(conn, promoterUserId, policy, opts = {}) {
  const uid = Number(promoterUserId);
  if (!Number.isInteger(uid) || uid <= 0) return null;
  const now = new Date();
  const [[growth]] = await conn.query(
    `SELECT user_id, promoter_enabled, promoter_tier, promoter_last_tier_eval_at
     FROM growth_users
     WHERE user_id = ?
     LIMIT 1
     FOR UPDATE`,
    [uid]
  );
  if (!growth || Number(growth.promoter_enabled || 0) !== 1) return null;
  const cleanPolicy = policy || getPromoterPolicyFromHouseRow(null);
  const force = opts.force === true;
  const intervalMs = Math.max(5, cleanPolicy.tierReviewIntervalMinutes) * 60 * 1000;
  const lastEvalAt = growth.promoter_last_tier_eval_at ? new Date(growth.promoter_last_tier_eval_at).getTime() : 0;
  if (!force && lastEvalAt > 0 && nowMs() - lastEvalAt < intervalMs) {
    return {
      evaluated: false,
      changed: false,
      userId: uid,
      currentTier: normalizePromoterTier(growth.promoter_tier),
    };
  }

  const stats = await getPromoterRollingStatsWithConn(conn, uid, 30);
  const qualifiesTopTier = stats.depositors30d >= cleanPolicy.topTierMinReferrals30d
    && stats.volume30d >= cleanPolicy.topTierMinVolume30d
    && stats.rewardedDeposits30d >= cleanPolicy.topTierMinRewardedDeposits30d;
  const currentTier = normalizePromoterTier(growth.promoter_tier);
  const nextTier = cleanPolicy.autoTierEnabled && qualifiesTopTier ? "top" : "standard";
  const changed = currentTier !== nextTier;
  await conn.query(
    `UPDATE growth_users
     SET promoter_tier = ?, promoter_tier_updated_at = ?, promoter_last_tier_eval_at = ?
     WHERE user_id = ?`,
    [nextTier, changed ? now : growth.promoter_last_tier_eval_at, now, uid]
  );
  if (changed) {
    await insertUserNotificationWithConn(conn, {
      scope: "user",
      targetUserId: uid,
      title: nextTier === "top" ? "Top tier unlocked" : "Promoter tier updated",
      message: nextTier === "top"
        ? "You have been upgraded to Top Tier. Your qualifying promoter commission rate is now higher."
        : "Your promoter profile is currently on Standard tier. Keep scaling quality deposits to regain Top Tier.",
    });
    await conn.query(
      `INSERT INTO growth_events (user_id, event_type, points, meta)
       VALUES (?, 'promoter_tier_update', 0, ?)`,
      [
        uid,
        JSON.stringify({
          from: currentTier,
          to: nextTier,
          auto: true,
          stats,
          at: now.getTime(),
        }).slice(0, 2000),
      ]
    );
  }
  return {
    evaluated: true,
    changed,
    userId: uid,
    currentTier,
    nextTier,
    stats,
  };
}

let promoterMaintenanceLastAt = 0;
let promoterMaintenanceRunning = false;

async function maybeRunPromoterMaintenance(opts = {}) {
  const force = opts.force === true;
  if (!force && isMaintenanceModeEnabled()) {
    return { ran: false, reason: "maintenance" };
  }
  const now = nowMs();
  const minIntervalMs = 30_000;
  if (!force && (promoterMaintenanceRunning || now - promoterMaintenanceLastAt < minIntervalMs)) {
    return { ran: false, reason: "throttled" };
  }
  promoterMaintenanceRunning = true;
  try {
    const out = await withTransaction(async (conn) => {
      const [[house]] = await conn.query("SELECT * FROM house_state WHERE id = 1 FOR UPDATE");
      const policy = getPromoterPolicyFromHouseRow(house || null);
      const release = await releasePromoterRewardsWithConn(conn, { notify: true, limit: 1500 });
      let evaluated = 0;
      let changed = 0;
      if (policy.autoTierEnabled || force) {
        const [promoters] = await conn.query(
          `SELECT user_id
           FROM growth_users
           WHERE promoter_enabled = 1
           ORDER BY user_id ASC`
        );
        for (const row of promoters) {
          const result = await evaluatePromoterTierForUserWithConn(conn, Number(row.user_id), policy, { force });
          if (result?.evaluated) evaluated += 1;
          if (result?.changed) changed += 1;
        }
      }
      return { release, evaluated, changed };
    });
    promoterMaintenanceLastAt = nowMs();
    return { ran: true, ...out };
  } catch (err) {
    return { ran: false, error: err?.message || String(err) };
  } finally {
    promoterMaintenanceRunning = false;
  }
}

async function maybeAccrueReferralDepositBonusWithConn(conn, referredUserId, depositAmount, depositRefId, sourceDepositId = null) {
  if (!REFERRAL_DEPOSIT_BONUS_ENABLED || REFERRAL_DEPOSIT_BONUS_RATE <= 0) return { accrued: false };
  const referredId = Number(referredUserId);
  if (!Number.isInteger(referredId) || referredId <= 0) return { accrued: false };

  const [[house]] = await conn.query(
    `SELECT referral_deposit_bonus_enabled, referral_deposit_bonus_rate, referral_deposit_bonus_max_deposits,
            bonus_wager_multiplier, bonus_expiry_days
     FROM house_state WHERE id = 1 FOR UPDATE`
  );
  const enabled = Number(house?.referral_deposit_bonus_enabled || 0) === 1;
  const rate = clamp(asNumber(house?.referral_deposit_bonus_rate, REFERRAL_DEPOSIT_BONUS_RATE), 0, 1);
  const maxDeposits = Math.max(1, Math.floor(asNumber(house?.referral_deposit_bonus_max_deposits, REFERRAL_DEPOSIT_BONUS_MAX_DEPOSITS)));
  const wagerMultiplier = Math.max(1, asNumber(house?.bonus_wager_multiplier, BONUS_WAGER_MULTIPLIER));
  const expiryDays = Math.max(1, Math.floor(asNumber(house?.bonus_expiry_days, BONUS_EXPIRY_DAYS)));
  if (!enabled || rate <= 0) return { accrued: false };

  const referredGrowth = await getGrowthUserWithConn(conn, referredId, { forUpdate: true });
  const explicitReferrerId = Number(referredGrowth?.referred_by_user_id || 0);
  const promoInviterId = Number(referredGrowth?.promo_inviter_user_id || 0);
  const referrerId = explicitReferrerId > 0 ? explicitReferrerId : promoInviterId;
  if (!Number.isInteger(referrerId) || referrerId <= 0 || referrerId === referredId) return { accrued: false };

  const [[countRow]] = await conn.query(
    "SELECT COUNT(*) AS count FROM referral_deposit_bonus WHERE referred_user_id = ? FOR UPDATE",
    [referredId]
  );
  const priorCount = Number(countRow?.count || 0);
  if (priorCount >= maxDeposits) return { accrued: false };

  const deposit = round2(asNumber(depositAmount, 0));
  const bonus = round2(deposit * rate);
  if (bonus <= 0) return { accrued: false };

  const expiresAt = new Date(nowMs() + expiryDays * 24 * 60 * 60 * 1000);
  await conn.query(
    `INSERT INTO referral_deposit_bonus
     (referrer_user_id, referred_user_id, deposit_ref_id, source_deposit_id, deposit_amount, bonus_amount, status, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, 'active', ?)`,
    [
      referrerId,
      referredId,
      String(depositRefId || `dep-${referredId}-${Date.now()}`).slice(0, 64),
      Number.isInteger(Number(sourceDepositId)) && Number(sourceDepositId) > 0 ? Number(sourceDepositId) : null,
      deposit,
      bonus,
      expiresAt,
    ]
  );

  if (REFERRAL_DEPOSIT_BONUS_STREAK_POINTS > 0) {
    await addGrowthPointsWithConn(conn, referrerId, "referral_deposit_bonus_streak", REFERRAL_DEPOSIT_BONUS_STREAK_POINTS, {
      referredUserId: referredId,
      depositAmount: deposit,
      bonusAmount: bonus,
      sequence: priorCount + 1,
      max: maxDeposits,
    });
  }
  await conn.query(
    `INSERT INTO growth_events (user_id, event_type, points, meta)
     VALUES (?, 'referral_deposit_bonus_credit', 0, ?)`,
    [
      referrerId,
      JSON.stringify({
        referredUserId: referredId,
        depositAmount: deposit,
        bonusAmount: bonus,
        sequence: priorCount + 1,
        max: maxDeposits,
        wagerMultiplier,
        claimRequired: true,
        expiresAt: expiresAt.getTime(),
      }).slice(0, 2000),
    ]
  );
  await insertUserNotificationWithConn(conn, {
    scope: "user",
    targetUserId: referrerId,
    title: "Referral bonus ready to claim",
    message:
      `A referral deposited KES ${deposit.toFixed(2)}. ` +
      `You unlocked KES ${bonus.toFixed(2)} claimable bonus (${priorCount + 1}/${maxDeposits} eligible deposits). ` +
      "Once claimed, it will sit locked until the referral wagers the deposited amount.",
  });
  return {
    accrued: true,
    referrerId,
    referredId,
    bonusAmount: bonus,
    sequence: priorCount + 1,
    maxDeposits,
    streakPointsAwarded: REFERRAL_DEPOSIT_BONUS_STREAK_POINTS,
    wagerMultiplier,
  };
}

async function applyPromoDepositBenefitsWithConn(conn, userId, depositAmount, depositRefId, opts = {}) {
  const uid = Number(userId);
  const deposit = round2(asNumber(depositAmount, 0));
  const platformFeeTotal = round2(Math.max(0, asNumber(opts.platformFeeTotal, 0)));
  const promoterPolicy = opts.promoterPolicy || getPromoterPolicyFromHouseRow(null);
  const ownerShare = round2(platformFeeTotal);
  const out = {
    ownerShareCredit: ownerShare,
    promoterRewardCredit: 0,
    promoterUserId: null,
    promoterCode: null,
    promoterTier: "standard",
    promoterRatePercent: 0,
    promoterRewardStatus: null,
    promoterHoldUntil: null,
    promoterSequence: 0,
    promoBonusUserCredit: 0,
    promoBonusApplied: false,
    firstDepositBonusCampaignApplied: false,
    firstDepositBonusRatePercent: 0,
    promoterRewards: [],
  };
  if (!Number.isInteger(uid) || uid <= 0 || deposit <= 0) return out;

  const growth = await getGrowthUserWithConn(conn, uid, { forUpdate: true });
  if (!growth) return out;

  const inviterUserId = Number(growth.promo_inviter_user_id || 0);
  const referralPromoterCandidateId = Number(growth.referred_by_user_id || 0);
  const promoCodeUsed = normalizePromoCode(growth.promo_code_used || "");
  const hasPromoInviter = Number.isInteger(inviterUserId) && inviterUserId > 0 && inviterUserId !== uid && !!promoCodeUsed;
  let inviterGrowth = null;
  let inviterPromoterEnabled = false;
  let directPromoterUserId = null;
  let directPromoterGrowth = null;
  let directPromoterSource = null;

  if (hasPromoInviter) {
    inviterGrowth = await getGrowthUserWithConn(conn, inviterUserId, { forUpdate: true });
    inviterPromoterEnabled = Number(inviterGrowth?.promoter_enabled || 0) === 1;
    if (!inviterPromoterEnabled) {
      out.ownerShareCredit = platformFeeTotal;
    } else {
      out.promoterTier = normalizePromoterTier(inviterGrowth?.promoter_tier || "standard");
      out.promoterUserId = inviterUserId;
      out.promoterCode = promoCodeUsed;
      directPromoterUserId = inviterUserId;
      directPromoterGrowth = inviterGrowth;
      directPromoterSource = "promo";
    }
  }

  if (
    !directPromoterUserId
    && Number.isInteger(referralPromoterCandidateId)
    && referralPromoterCandidateId > 0
    && referralPromoterCandidateId !== uid
  ) {
    const referralPromoterGrowth = await getGrowthUserWithConn(conn, referralPromoterCandidateId, { forUpdate: true });
    if (Number(referralPromoterGrowth?.promoter_enabled || 0) === 1) {
      directPromoterUserId = referralPromoterCandidateId;
      directPromoterGrowth = referralPromoterGrowth;
      directPromoterSource = "referral";
      out.promoterTier = normalizePromoterTier(referralPromoterGrowth?.promoter_tier || "standard");
      out.promoterUserId = referralPromoterCandidateId;
      out.promoterCode = normalizePromoCode(
        referralPromoterGrowth?.promoter_code || referralPromoterGrowth?.referral_code || ""
      );
    }
  }

  if (directPromoterUserId && directPromoterGrowth && platformFeeTotal > 0) {
    const promoterTier = normalizePromoterTier(directPromoterGrowth?.promoter_tier || "standard");
    const directPromoterLabel = directPromoterSource === "promo" ? "promo code" : "direct referral";
    const [[countRow]] = await conn.query(
      `SELECT COUNT(*) AS count
       FROM promoter_deposit_rewards
       WHERE promoter_user_id = ?
         AND promoted_user_id = ?
         AND reward_kind = 'direct'
         AND reward_status <> 'rejected'
       FOR UPDATE`,
      [directPromoterUserId, uid]
    );
    const sequence = Number(countRow?.count || 0) + 1;
    const rewardRate = resolvePromoterRewardRate(promoterPolicy, promoterTier, sequence);
    const rewardRatePercent = round2(rewardRate * 100);
    const ownerMinShareByPolicy = round2(deposit * promoterPolicy.ownerMinShareRate);
    const maxPromoterReward = round2(Math.max(0, platformFeeTotal - ownerMinShareByPolicy));
    const promoterReward = round2(Math.min(platformFeeTotal, maxPromoterReward, round2(deposit * rewardRate)));
    const ownerShareAfterPromo = round2(Math.max(0, platformFeeTotal - promoterReward));
    out.promoterRatePercent = rewardRatePercent;

    if (promoterReward > 0) {
      const directReward = await createPromoterRewardWithConn(conn, {
        promoterUserId: directPromoterUserId,
        promotedUserId: uid,
        sourceDepositRefId: String(depositRefId || `promo-${uid}-${Date.now()}`).slice(0, 64),
        depositAmount: deposit,
        rewardAmount: promoterReward,
        rewardRate,
        rewardTier: promoterTier,
        rewardKind: "direct",
        sequenceNo: sequence,
        note: `${directPromoterSource === "promo" ? "Promo" : "Referral"} commission (${promoterTierLabel(promoterTier)})`,
        policy: promoterPolicy,
      });
      if (directPromoterSource === "promo") {
        await conn.query(
          `UPDATE growth_users
           SET promo_deposit_reward_count = ?, last_active_on = ?
           WHERE user_id = ?`,
          [sequence, todayYmd(), uid]
        );
      }
      if (directReward) {
        await insertUserNotificationWithConn(conn, {
          scope: "user",
          targetUserId: directPromoterUserId,
          title: directReward.rewardStatus === "claimable" ? "Promoter commission ready" : "Promoter commission pending",
          message: directReward.rewardStatus === "claimable"
            ? `A user on your ${directPromoterLabel} deposited KES ${deposit.toFixed(2)}. KES ${promoterReward.toFixed(2)} is now ready to claim.`
            : `A user on your ${directPromoterLabel} deposited KES ${deposit.toFixed(2)}. KES ${promoterReward.toFixed(2)} will unlock after review hold.`,
        });
        out.promoterRewards.push(directReward);
        out.promoterRewardStatus = directReward.rewardStatus;
        out.promoterHoldUntil = directReward.holdUntil;
      }
      out.ownerShareCredit = ownerShareAfterPromo;
      out.promoterRewardCredit = round2(out.promoterRewardCredit + promoterReward);
      out.promoterSequence = sequence;
    } else {
      out.ownerShareCredit = platformFeeTotal;
    }
  }

  const [[priorCreditedDepositRow]] = await conn.query(
    `SELECT COUNT(*) AS count
     FROM payment_deposits
     WHERE user_id = ?
       AND credited_at IS NOT NULL
     FOR UPDATE`,
    [uid]
  );
  const priorCreditedDeposits = Math.max(0, Number(priorCreditedDepositRow?.count || 0));

  if (directPromoterUserId && directPromoterGrowth && priorCreditedDeposits === 0) {
    const [[ladderRow]] = await conn.query(
      `SELECT COUNT(*) AS count
       FROM promoter_deposit_rewards
       WHERE promoter_user_id = ?
         AND reward_kind = 'ladder'
         AND reward_status <> 'rejected'
       FOR UPDATE`,
      [directPromoterUserId]
    );
    const ladderSequence = Number(ladderRow?.count || 0) + 1;
    if (ladderSequence <= PROMOTER_QUALIFIED_LADDER_MAX_REFERRALS) {
      const ladderRewardAmount = computePromoterLadderRewardAmount(deposit);
      if (ladderRewardAmount > 0) {
        const ladderReward = await createPromoterRewardWithConn(conn, {
          promoterUserId: directPromoterUserId,
          promotedUserId: uid,
          sourceDepositRefId: String(depositRefId || `promo-${uid}-${Date.now()}`).slice(0, 64),
          depositAmount: deposit,
          rewardAmount: ladderRewardAmount,
          rewardRate: 0,
          rewardTier: out.promoterTier,
          rewardKind: "ladder",
          sequenceNo: ladderSequence,
          note: `Qualified ladder reward ${ladderSequence}/${PROMOTER_QUALIFIED_LADDER_MAX_REFERRALS}`,
          policy: promoterPolicy,
        });
        if (ladderReward) {
          await insertUserNotificationWithConn(conn, {
            scope: "user",
            targetUserId: directPromoterUserId,
            title: ladderReward.rewardStatus === "claimable" ? "Ladder reward ready" : "Ladder reward pending",
            message: ladderReward.rewardStatus === "claimable"
              ? `A direct referral completed a first deposit of KES ${deposit.toFixed(2)}. Ladder reward KES ${ladderRewardAmount.toFixed(2)} is now ready to claim.`
              : `A direct referral completed a first deposit of KES ${deposit.toFixed(2)}. Ladder reward KES ${ladderRewardAmount.toFixed(2)} will unlock after review hold.`,
          });
          out.promoterRewards.push(ladderReward);
        }
        out.promoterRewardCredit = round2(out.promoterRewardCredit + ladderRewardAmount);
      }
    }
  }

  const middleUserId = Number(growth.referred_by_user_id || 0);
  if (Number.isInteger(middleUserId) && middleUserId > 0 && middleUserId !== uid) {
    const middleGrowth = await getGrowthUserWithConn(conn, middleUserId, { forUpdate: true });
    if (middleGrowth && Number(middleGrowth.promoter_enabled || 0) !== 1) {
      let secondLevelPromoterId = Number(middleGrowth.promo_inviter_user_id || 0);
      if (
        !Number.isInteger(secondLevelPromoterId)
        || secondLevelPromoterId <= 0
        || secondLevelPromoterId === middleUserId
        || secondLevelPromoterId === uid
      ) {
        const fallbackPromoterId = Number(middleGrowth.referred_by_user_id || 0);
        if (
          Number.isInteger(fallbackPromoterId)
          && fallbackPromoterId > 0
          && fallbackPromoterId !== middleUserId
          && fallbackPromoterId !== uid
        ) {
          secondLevelPromoterId = fallbackPromoterId;
        }
      }
      if (Number.isInteger(secondLevelPromoterId) && secondLevelPromoterId > 0) {
        const secondLevelPromoterGrowth = await getGrowthUserWithConn(conn, secondLevelPromoterId, { forUpdate: true });
        if (secondLevelPromoterGrowth && Number(secondLevelPromoterGrowth.promoter_enabled || 0) === 1) {
          const indirectRewardAmount = round2(deposit * PROMOTER_SECOND_LEVEL_REWARD_RATE);
          if (indirectRewardAmount > 0) {
            const indirectTier = normalizePromoterTier(secondLevelPromoterGrowth.promoter_tier || "standard");
            const [[indirectCountRow]] = await conn.query(
              `SELECT COUNT(*) AS count
               FROM promoter_deposit_rewards
               WHERE promoter_user_id = ?
                 AND promoted_user_id = ?
                 AND reward_kind = 'indirect'
                 AND reward_status <> 'rejected'
               FOR UPDATE`,
              [secondLevelPromoterId, uid]
            );
            const indirectSequence = Number(indirectCountRow?.count || 0) + 1;
            const indirectReward = await createPromoterRewardWithConn(conn, {
              promoterUserId: secondLevelPromoterId,
              promotedUserId: uid,
              sourceDepositRefId: String(depositRefId || `promo-${uid}-${Date.now()}`).slice(0, 64),
              depositAmount: deposit,
              rewardAmount: indirectRewardAmount,
              rewardRate: PROMOTER_SECOND_LEVEL_REWARD_RATE,
              rewardTier: indirectTier,
              rewardKind: "indirect",
              sequenceNo: indirectSequence,
              note: `Second-level commission via user ${middleUserId}`,
              policy: promoterPolicy,
            });
            if (indirectReward) {
              await insertUserNotificationWithConn(conn, {
                scope: "user",
                targetUserId: secondLevelPromoterId,
                title: indirectReward.rewardStatus === "claimable" ? "Second-level reward ready" : "Second-level reward pending",
                message: indirectReward.rewardStatus === "claimable"
                  ? `A second-level referral deposited KES ${deposit.toFixed(2)}. KES ${indirectRewardAmount.toFixed(2)} is now ready to claim.`
                  : `A second-level referral deposited KES ${deposit.toFixed(2)}. KES ${indirectRewardAmount.toFixed(2)} will unlock after review hold.`,
              });
              out.promoterRewards.push(indirectReward);
            }
            out.promoterRewardCredit = round2(out.promoterRewardCredit + indirectRewardAmount);
          }
        }
      }
    }
  }

  const bonusCreditedFlag = Number(growth.promo_first_deposit_bonus_credited || 0) === 1;
  const campaignBonusRate = getActiveFirstDepositBonusCampaignRate();
  const hasPromoCodeInvite = !bonusCreditedFlag && inviterUserId > 0 && promoCodeUsed;
  const firstDepositBonusRate = priorCreditedDeposits === 0
    ? (
      hasPromoCodeInvite
        ? PROMO_FIRST_DEPOSIT_BONUS_RATE
        : (campaignBonusRate > 0 ? campaignBonusRate : 0)
    )
    : 0;
  if (firstDepositBonusRate > 0) {
    const promoBonus = round2(deposit * firstDepositBonusRate);
    if (promoBonus > 0) {
      out.promoBonusUserCredit = promoBonus;
      out.promoBonusApplied = true;
      out.firstDepositBonusCampaignApplied = campaignBonusRate > 0 && !hasPromoCodeInvite;
      out.firstDepositBonusRatePercent = round2(firstDepositBonusRate * 100);
      if (!bonusCreditedFlag) {
        await conn.query(
          `UPDATE growth_users
           SET promo_first_deposit_bonus_credited = 1, last_active_on = ?
           WHERE user_id = ?`,
          [todayYmd(), uid]
        );
      }
    }
  }

  return out;
}

async function getReferralDepositBonusSummaryWithConn(conn, referrerUserId, limit = 20) {
  const uid = Number(referrerUserId);
  if (!Number.isInteger(uid) || uid <= 0) {
    return { activeAmount: 0, activeCount: 0, history: [] };
  }
  await expireReferralDepositBonusesWithConn(conn);
  const safeLimit = clamp(Number(limit) || 20, 1, 100);
  const [[activeRow]] = await conn.query(
    `SELECT COALESCE(SUM(bonus_amount),0) AS activeAmount, COUNT(*) AS activeCount
     FROM referral_deposit_bonus
     WHERE referrer_user_id = ? AND status = 'active'`,
    [uid]
  );
  const [historyRows] = await conn.query(
    `SELECT b.id, b.referred_user_id, b.deposit_amount, b.bonus_amount, b.status, b.created_at, b.claimed_at, b.expires_at, u.phone
     FROM referral_deposit_bonus b
     LEFT JOIN users u ON u.id = b.referred_user_id
     WHERE b.referrer_user_id = ?
     ORDER BY b.id DESC
     LIMIT ?`,
    [uid, safeLimit]
  );
  return {
    activeAmount: round2(asNumber(activeRow?.activeAmount, 0)),
    activeCount: Number(activeRow?.activeCount || 0),
    history: historyRows.map((row) => ({
      id: Number(row.id),
      referredUserId: Number(row.referred_user_id),
      referredUser: maskPhoneForBoard(row.phone),
      depositAmount: round2(asNumber(row.deposit_amount, 0)),
      bonusAmount: round2(asNumber(row.bonus_amount, 0)),
      status: String(row.status || "active"),
      createdAt: new Date(row.created_at).getTime(),
      claimedAt: row.claimed_at ? new Date(row.claimed_at).getTime() : null,
      expiresAt: row.expires_at ? new Date(row.expires_at).getTime() : null,
    })),
  };
}

async function getPromoterRewardSummaryWithConn(conn, promoterUserId, limit = 30) {
  const uid = Number(promoterUserId);
  if (!Number.isInteger(uid) || uid <= 0) {
    return {
      totalRewards: 0,
      rewardsCount: 0,
      rewardedDepositsCount: 0,
      pendingAmount: 0,
      pendingCount: 0,
      claimableAmount: 0,
      claimableCount: 0,
      paidAmount: 0,
      paidCount: 0,
      history: [],
    };
  }
  await releasePromoterRewardsWithConn(conn, { notify: false, limit: 1000 });
  const safeLimit = clamp(Number(limit) || 30, 1, 120);
  const [[sumRow]] = await conn.query(
    `SELECT
       COALESCE(SUM(reward_amount),0) AS totalRewards,
       COUNT(*) AS rewardsCount,
       COUNT(DISTINCT COALESCE(NULLIF(source_deposit_ref_id, ''), deposit_ref_id)) AS rewardedDepositsCount,
       COALESCE(SUM(CASE WHEN reward_status = 'pending' THEN reward_amount ELSE 0 END),0) AS pendingAmount,
       SUM(CASE WHEN reward_status = 'pending' THEN 1 ELSE 0 END) AS pendingCount,
       COALESCE(SUM(CASE WHEN reward_status = 'claimable' THEN reward_amount ELSE 0 END),0) AS claimableAmount,
       SUM(CASE WHEN reward_status = 'claimable' THEN 1 ELSE 0 END) AS claimableCount,
       COALESCE(SUM(CASE WHEN reward_status = 'paid' THEN reward_amount ELSE 0 END),0) AS paidAmount,
       SUM(CASE WHEN reward_status = 'paid' THEN 1 ELSE 0 END) AS paidCount
     FROM promoter_deposit_rewards
     WHERE promoter_user_id = ?`,
    [uid]
  );
  const [rows] = await conn.query(
    `SELECT id, promoted_user_id, deposit_amount, reward_amount, reward_rate, reward_tier, reward_kind,
            reward_status, hold_until, claimable_at, paid_at, sequence_no, created_at
     FROM promoter_deposit_rewards
     WHERE promoter_user_id = ?
     ORDER BY id DESC
     LIMIT ?`,
    [uid, safeLimit]
  );
  return {
    totalRewards: round2(asNumber(sumRow?.totalRewards, 0)),
    rewardsCount: Number(sumRow?.rewardsCount || 0),
    rewardedDepositsCount: Number(sumRow?.rewardedDepositsCount || 0),
    pendingAmount: round2(asNumber(sumRow?.pendingAmount, 0)),
    pendingCount: Number(sumRow?.pendingCount || 0),
    claimableAmount: round2(asNumber(sumRow?.claimableAmount, 0)),
    claimableCount: Number(sumRow?.claimableCount || 0),
    paidAmount: round2(asNumber(sumRow?.paidAmount, 0)),
    paidCount: Number(sumRow?.paidCount || 0),
    history: rows.map((row) => ({
      id: Number(row.id),
      promotedUserId: Number(row.promoted_user_id),
      depositAmount: round2(asNumber(row.deposit_amount, 0)),
      rewardAmount: round2(asNumber(row.reward_amount, 0)),
      rewardRatePercent: round2(asNumber(row.reward_rate, 0) * 100),
      tier: normalizePromoterTier(row.reward_tier || "standard"),
      rewardKind: normalizePromoterRewardKind(row.reward_kind || "direct"),
      status: String(row.reward_status || "paid"),
      holdUntil: row.hold_until ? new Date(row.hold_until).getTime() : null,
      claimableAt: row.claimable_at ? new Date(row.claimable_at).getTime() : null,
      paidAt: row.paid_at ? new Date(row.paid_at).getTime() : null,
      sequenceNo: Number(row.sequence_no || 0),
      createdAt: row.created_at ? new Date(row.created_at).getTime() : null,
    })),
  };
}

async function computeRiskLimits(conn, roundRow, houseRow, userId) {
  const bankroll = asNumber(houseRow.bankroll, 0);
  const reserveRatio = clamp(asNumber(houseRow.reserve_ratio, RESERVE_RATIO), 0, 0.95);
  const targetMargin = clamp(asNumber(houseRow.target_margin, TARGET_MARGIN), 0.01, 0.6);
  const roundLiabilityRatio = clamp(asNumber(houseRow.round_liability_ratio, ROUND_LIABILITY_RATIO), 0.01, 0.9);
  const singleBetRatio = clamp(asNumber(houseRow.single_bet_ratio, SINGLE_BET_RATIO), 0.001, 0.5);
  const userRoundMultiplier = clamp(asNumber(houseRow.user_round_multiplier, USER_ROUND_MULTIPLIER), 1, 20);

  const dynamicMaxSingleBet = Math.max(10, round2(bankroll * singleBetRatio));
  const maxUserRoundStake = Math.max(dynamicMaxSingleBet, round2(dynamicMaxSingleBet * userRoundMultiplier));
  const roundLiabilityCap = Math.max(100, round2(bankroll * roundLiabilityRatio));
  const reserveAvailablePayout = Math.max(0, round2(bankroll * (1 - reserveRatio)));

  const [[userRoundStakeRow]] = await conn.query(
    "SELECT COALESCE(SUM(amount),0) AS totalStake FROM bets WHERE round_id = ? AND user_id = ? AND status = 'placed'",
    [roundRow.id, userId]
  );

  return {
    bankroll,
    targetMargin,
    dynamicMaxSingleBet,
    maxUserRoundStake,
    roundLiabilityCap,
    reserveAvailablePayout,
    userRoundStake: asNumber(userRoundStakeRow.totalStake, 0),
  };
}

async function evaluateRiskBrakes(conn, houseRow) {
  const bankroll = asNumber(houseRow.bankroll, 0);
  const totalWagered = asNumber(houseRow.total_wagered, 0);
  const totalProfit = asNumber(houseRow.total_profit, 0);
  const reserveRatio = clamp(asNumber(houseRow.reserve_ratio, RESERVE_RATIO), 0, 0.95);
  const realizedMarginPercent = totalWagered > 0 ? (totalProfit / totalWagered) * 100 : 0;
  const freeLiquidity = bankroll * (1 - reserveRatio);
  const dailyMaxLossCap = Math.max(0, asNumber(houseRow.daily_max_loss_cap, RISK_DAILY_MAX_LOSS_KES));

  const [[todayRow]] = await conn.query(
    `SELECT
      COALESCE(SUM(amount),0) AS totalBetAmount,
      COALESCE(SUM(payout),0) AS totalPayoutAmount
     FROM bets
     WHERE created_at >= CURDATE()`
  );
  const todayGgr = asNumber(todayRow.totalBetAmount, 0) - asNumber(todayRow.totalPayoutAmount, 0);
  const dailyLoss = Math.max(0, -todayGgr);
  const currentlyPaused = asNumber(houseRow.betting_paused, 0) === 1;
  const manualOnly = asNumber(houseRow.pause_manual_only, 0) === 1;

  return {
    paused: currentlyPaused,
    reason: houseRow.pause_reason || null,
    manualOnly,
    realizedMarginPercent: round2(realizedMarginPercent),
    freeLiquidity: round2(freeLiquidity),
    todayGgr: round2(todayGgr),
    dailyLoss: round2(dailyLoss),
    dailyMaxLossCap: round2(dailyMaxLossCap),
  };
}

function betPotentialPayout(amount, autoCashout, crashPoint) {
  if (autoCashout === null || autoCashout === undefined) {
    return round2(amount * crashPoint);
  }
  const auto = asNumber(autoCashout);
  if (!Number.isFinite(auto) || auto < 1.01) {
    return round2(amount * crashPoint);
  }
  if (auto > crashPoint) return 0;
  return round2(amount * auto);
}

function computeHouseDebitForBetPayout(betRow, payout) {
  const totalPayout = round2(asNumber(payout, 0));
  const betAmount = round2(asNumber(betRow?.amount, 0));
  const bonusUsed = round2(asNumber(betRow?.bonus_amount_used, 0));
  const cashUsed = round2(Math.max(0, betAmount - bonusUsed));
  if (bonusUsed > 0) {
    // Bonus principal is internal (bonus wallet), only cash/profit impacts real house funds.
    const profit = round2(Math.max(0, totalPayout - betAmount));
    return round2(cashUsed + profit);
  }
  return totalPayout;
}

async function applyBetPayoutWithBonusWithConn(conn, userId, betRow, payout) {
  const uid = Number(userId);
  const totalPayout = round2(asNumber(payout, 0));
  const betAmount = round2(asNumber(betRow?.amount, 0));
  const bonusUsed = round2(asNumber(betRow?.bonus_amount_used, 0));
  const cashUsed = round2(Math.max(0, betAmount - bonusUsed));

  const [[wallet]] = await conn.query(
    "SELECT balance, bonus_balance, bonus_rollover_remaining FROM wallets WHERE user_id = ? FOR UPDATE",
    [uid]
  );
  if (!wallet) {
    const err = new Error("Wallet not found");
    err.code = "WALLET_NOT_FOUND";
    throw err;
  }

  let cashCredit = totalPayout;
  let bonusCredit = 0;
  if (bonusUsed > 0) {
    // Bonus principal remains in bonus wallet; only winnings flow to cash wallet.
    const profit = round2(Math.max(0, totalPayout - betAmount));
    cashCredit = round2(cashUsed + profit);
    bonusCredit = round2(bonusUsed);
  }

  const newCashBalance = round2(asNumber(wallet.balance, 0) + cashCredit);
  const newBonusBalance = round2(asNumber(wallet.bonus_balance, 0) + bonusCredit);
  await conn.query(
    "UPDATE wallets SET balance = ?, bonus_balance = ? WHERE user_id = ?",
    [newCashBalance, newBonusBalance, uid]
  );

  return {
    cashCredit,
    bonusCredit,
    cashBalance: newCashBalance,
    bonusBalance: newBonusBalance,
  };
}

async function getAuthUserWithWallet(userId) {
  const [rows] = await pool.query(
    `SELECT u.id, u.phone, u.auth_version, COALESCE(w.balance, 0) AS balance,
            COALESCE(w.bonus_balance, 0) AS bonus_balance,
            COALESCE(w.bonus_rollover_remaining, 0) AS bonus_rollover_remaining,
            COALESCE((
              SELECT SUM(GREATEST(0, bl.bonus_amount - bl.unlocked_amount))
              FROM deposit_bonus_locks bl
              WHERE bl.beneficiary_user_id = u.id
                AND bl.status = 'locked'
            ), 0) AS bonus_locked_balance,
            COALESCE((
              SELECT SUM(wr.amount)
              FROM withdrawal_requests wr
              WHERE wr.user_id = u.id
                AND wr.status IN ('queued', 'processing')
                AND COALESCE(wr.request_source, 'user_wallet') = 'user_wallet'
            ), 0) +
            COALESCE((
              SELECT SUM(GREATEST(0, bl.bonus_amount - bl.unlocked_amount))
              FROM deposit_bonus_locks bl
              WHERE bl.beneficiary_user_id = u.id
                AND bl.status = 'locked'
            ), 0) AS locked_balance
     FROM users u
     LEFT JOIN wallets w ON w.user_id = u.id
     WHERE u.id = ?
     LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

function requireUser(req, res) {
  const user = parseJwtUser(req);
  if (!user) {
    json(res, 401, { error: "Authentication required" });
    return null;
  }
  return user;
}

async function requireActiveUser(req, res, opts = {}) {
  const allowRestricted = opts.allowRestricted === true;
  const clearCookieOnRestriction = opts.clearCookieOnRestriction === true;
  const user = requireUser(req, res);
  if (!user) return null;
  if (allowRestricted) return user;

  const sessionCheck = inspectUserSessionIntegrity(req, user.id);
  if (!sessionCheck.ok) {
    if (sessionCheck.clearCookie) clearAuthCookie(req, res);
    const status = Number(sessionCheck.status) || 401;
    json(res, status, {
      error: sessionCheck.error || "Session verification failed.",
      code: sessionCheck.code || "SESSION_INVALID",
    });
    return null;
  }

  try {
    const accountState = await getUserAccountState(user.id, { autoLiftExpired: true });
    if (!accountState) {
      clearAuthCookie(req, res);
      json(res, 401, { error: "Authentication required" });
      return null;
    }
    if (Number(user.authVersion || 1) !== Number(accountState.authVersion || 1)) {
      clearAuthCookie(req, res);
      activeUserSessions.delete(Number(user.id));
      json(res, 401, { error: "Session expired. Please login again.", code: "SESSION_VERSION_MISMATCH" });
      return null;
    }
    const block = buildAccountStateBlock(accountState);
    if (block) {
      activeUserSessions.delete(Number(user.id));
      if (clearCookieOnRestriction) clearAuthCookie(req, res);
      json(res, 403, {
        error: block.error,
        code: block.code,
        account: block.details,
      });
      return null;
    }
    return user;
  } catch (err) {
    json(res, 503, { error: err.message || "Account check unavailable" });
    return null;
  }
}

async function handleAuthSignup(req, res) {
  try {
    const body = await readJsonBody(req);
    const phone = normalizePhone(body.phone);
    const passwordCheck = validateUserPassword(body.password);
    const password = passwordCheck.password;
    const referralCodeRaw = String(body.referralCode || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    const promoCodeRaw = normalizePromoCode(body.promoCode || "");
    const signupIp = String(getClientIp(req) || "").slice(0, 64) || null;
    const uaRaw = String(req.headers["user-agent"] || "");
    const signupUaHash = uaRaw
      ? crypto.createHash("sha256").update(uaRaw).digest("hex").slice(0, 64)
      : null;

    if (!phone) {
      json(res, 400, { error: "Invalid phone number" });
      return;
    }
    if (!passwordCheck.ok) {
      json(res, 400, { error: passwordCheck.error });
      return;
    }

    const passwordHash = await hashPassword(password);
    const recoveryPin = generateRecoveryPin();
    const recoveryPinHash = await hashPassword(recoveryPin);

    const user = await withTransaction(async (conn) => {
      const [existing] = await conn.query("SELECT id FROM users WHERE phone = ? LIMIT 1", [phone]);
      if (existing.length) {
        const err = new Error("Account already exists");
        err.code = "ACCOUNT_EXISTS";
        throw err;
      }

      const [insertUser] = await conn.query(
        `INSERT INTO users (
           phone, password_hash, password_char_len, password_policy_version, password_changed_at,
           recovery_pin_hash, recovery_pin_set_at, auth_version, signup_ip, signup_ua_hash
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          phone,
          passwordHash,
          password.length,
          USER_PASSWORD_POLICY_VERSION,
          new Date(),
          recoveryPinHash,
          new Date(),
          1,
          signupIp,
          signupUaHash,
        ]
      );
      const userId = Number(insertUser.insertId);
      await conn.query("INSERT INTO wallets (user_id, balance) VALUES (?, 0)", [userId]);
      const growth = await ensureGrowthUserWithConn(conn, userId);
      let referralApplied = false;
      let promoApplied = false;
      if (growth && promoCodeRaw) {
        const [promoRows] = await conn.query(
          `SELECT g.user_id, u.signup_ip, u.signup_ua_hash
           FROM growth_users g
           JOIN users u ON u.id = g.user_id
           WHERE g.promoter_enabled = 1 AND g.promoter_code = ?
           LIMIT 1`,
          [promoCodeRaw]
        );
        if (promoRows.length && Number(promoRows[0].user_id) !== userId) {
          const sameIp = signupIp && String(promoRows[0].signup_ip || "") === signupIp;
          const sameUa = signupUaHash && String(promoRows[0].signup_ua_hash || "") === signupUaHash;
          if (!sameIp && !sameUa) {
            const promoterId = Number(promoRows[0].user_id);
            await conn.query(
              `UPDATE growth_users
               SET promo_inviter_user_id = ?, promo_code_used = ?
               WHERE user_id = ?`,
              [promoterId, promoCodeRaw, userId]
            );
            promoApplied = true;
            await insertUserNotificationWithConn(conn, {
              scope: "user",
              targetUserId: promoterId,
              title: "New promo signup",
              message:
                `A new user joined with your promo code ${promoCodeRaw}. ` +
                "You will receive rewards on their first two deposits.",
            });
          }
        }
      }
      if (growth && !promoApplied && referralCodeRaw) {
        const [refRows] = await conn.query(
          `SELECT g.user_id, u.signup_ip, u.signup_ua_hash
           FROM growth_users g
           JOIN users u ON u.id = g.user_id
           WHERE g.referral_code = ?
           LIMIT 1`,
          [referralCodeRaw]
        );
        if (refRows.length && Number(refRows[0].user_id) !== userId) {
          const sameIp = signupIp && String(refRows[0].signup_ip || "") === signupIp;
          const sameUa = signupUaHash && String(refRows[0].signup_ua_hash || "") === signupUaHash;
          if (sameIp || sameUa) {
            referralApplied = false;
          } else {
          const referrerId = Number(refRows[0].user_id);
          await conn.query(
            `UPDATE growth_users
             SET referred_by_user_id = ?, referred_by_code = ?, referred_at = ?
             WHERE user_id = ?`,
            [referrerId, referralCodeRaw, new Date(), userId]
          );
          await conn.query(
            "UPDATE growth_users SET total_referred_users = total_referred_users + 1 WHERE user_id = ?",
            [referrerId]
          );
          referralApplied = true;
          }
        }
      }
      return {
        id: userId,
        phone,
        authVersion: 1,
        recoveryPin,
        referralCode: growth?.referral_code || null,
        referralApplied,
        promoApplied,
        promoCodeUsed: promoApplied ? promoCodeRaw : null,
      };
    });

    const token = signUserToken(user);
    ensureUserDeviceCookie(req, res);
    setAuthCookie(req, res, token);

    json(res, 200, {
      ok: true,
      user: {
        id: user.id,
        phone: user.phone,
        referralCode: user.referralCode,
        referralApplied: user.referralApplied,
        promoApplied: !!user.promoApplied,
        promoCodeUsed: user.promoCodeUsed || null,
      },
      recovery: {
        pin: user.recoveryPin,
        pinDigits: USER_RECOVERY_PIN_LEN,
        policy: "Store this recovery backup safely. It is required for password reset.",
      },
      wallet: {
        balance: 0,
        bonusBalance: 0,
        bonusRolloverRemaining: 0,
      },
    });
  } catch (err) {
    if (err.code === "ACCOUNT_EXISTS") {
      json(res, 409, { error: "Account already exists" });
      return;
    }
    json(res, 400, { error: err.message || "Signup failed" });
  }
}

async function handleAuthLogin(req, res) {
  try {
    const now = nowMs();
    const body = await readJsonBody(req);
    const phone = normalizePhone(body.phone);
    const password = normalizeUserPassword(body.password);

    if (!phone || !password) {
      json(res, 400, { error: "Phone and password are required" });
      return;
    }
    const { key: loginAttemptKey, entry: loginAttemptEntry } = getUserLoginAttemptState(phone, getClientIp(req), now);
    if (loginAttemptEntry.lockedUntil > now) {
      const retryAfterSec = Math.ceil((loginAttemptEntry.lockedUntil - now) / 1000);
      json(res, 429, {
        error: "Too many login attempts. Try again later.",
        attemptsRemaining: 0,
        maxAttempts: USER_LOGIN_MAX_FAILURES,
        locked: true,
        retryAfterSec,
        lockUntilMs: loginAttemptEntry.lockedUntil,
      });
      return;
    }

    const [rows] = await pool.query(
      `SELECT u.id, u.phone, u.password_hash,
              COALESCE(u.auth_version, 1) AS auth_version,
              u.account_state, u.account_state_note, u.account_state_until, u.account_state_changed_at, u.account_state_changed_by,
              COALESCE(w.balance, 0) AS balance,
              COALESCE(w.bonus_balance, 0) AS bonus_balance,
              COALESCE(w.bonus_rollover_remaining, 0) AS bonus_rollover_remaining
       FROM users u
       LEFT JOIN wallets w ON w.user_id = u.id
       WHERE u.phone = ?
       LIMIT 1`,
      [phone]
    );

    if (!rows.length) {
      const updated = registerUserLoginFailure(loginAttemptKey, loginAttemptEntry, nowMs());
      const lockNow = nowMs();
      const locked = updated.lockedUntil > lockNow;
      const attemptsRemaining = locked ? 0 : Math.max(0, USER_LOGIN_MAX_FAILURES - updated.count);
      const retryAfterSec = locked ? Math.ceil((updated.lockedUntil - lockNow) / 1000) : null;
      json(res, 401, {
        error: "Invalid credentials",
        attemptsRemaining,
        maxAttempts: USER_LOGIN_MAX_FAILURES,
        locked,
        ...(retryAfterSec ? { retryAfterSec } : {}),
        ...(locked ? { lockUntilMs: updated.lockedUntil } : {}),
      });
      return;
    }

    const user = rows[0];
    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      const updated = registerUserLoginFailure(loginAttemptKey, loginAttemptEntry, nowMs());
      const locked = updated.lockedUntil > nowMs();
      const attemptsRemaining = locked ? 0 : Math.max(0, USER_LOGIN_MAX_FAILURES - updated.count);
      const retryAfterSec = locked ? Math.ceil((updated.lockedUntil - nowMs()) / 1000) : null;
      json(res, 401, {
        error: "Invalid credentials",
        attemptsRemaining,
        maxAttempts: USER_LOGIN_MAX_FAILURES,
        locked,
        ...(retryAfterSec ? { retryAfterSec } : {}),
        ...(locked ? { lockUntilMs: updated.lockedUntil } : {}),
      });
      return;
    }
    clearUserLoginFailures(loginAttemptKey, loginAttemptEntry, nowMs());

    const loginUserId = Number(user.id);
    userActionGuards.delete(loginUserId);
    userSessionSignals.delete(loginUserId);

    const token = signUserToken({
      id: loginUserId,
      phone: user.phone,
      authVersion: Math.max(1, Number(user.auth_version || 1)),
    });
    ensureUserDeviceCookie(req, res);
    setAuthCookie(req, res, token);

    const accountState = await getUserAccountState(Number(user.id), { autoLiftExpired: true });
    const accountBlock = buildAccountStateBlock(accountState);
    if (accountBlock) {
      json(res, 200, {
        ok: true,
        user: {
          id: Number(user.id),
          phone: user.phone,
        },
        wallet: {
          balance: asNumber(user.balance, 0),
          bonusBalance: asNumber(user.bonus_balance, 0),
          bonusRolloverRemaining: asNumber(user.bonus_rollover_remaining, 0),
        },
        blocked: {
          code: accountBlock.code,
          message: accountBlock.error,
          account: accountBlock.details,
        },
        account: {
          state: accountState?.state || accountBlock.details.state,
          note: accountState?.note || accountBlock.details.note || null,
          untilAt: accountState?.untilAt ? accountState.untilAt.getTime() : accountBlock.details.untilAt || null,
          changedAt: accountState?.changedAt ? accountState.changedAt.getTime() : accountBlock.details.changedAt || null,
          changedBy: accountState?.changedBy || accountBlock.details.changedBy || null,
        },
      });
      return;
    }

    await withTransaction(async (conn) => {
      await ensureGrowthUserWithConn(conn, Number(user.id));
    });

    json(res, 200, {
      ok: true,
      user: {
        id: Number(user.id),
        phone: user.phone,
      },
      wallet: {
        balance: asNumber(user.balance, 0),
        bonusBalance: asNumber(user.bonus_balance, 0),
        bonusRolloverRemaining: asNumber(user.bonus_rollover_remaining, 0),
      },
    });
  } catch (err) {
    json(res, 400, { error: err.message || "Login failed" });
  }
}

async function handleAuthPasswordReset(req, res) {
  try {
    const body = await readJsonBody(req);
    const phone = normalizePhone(body.phone);

    if (!phone) {
      json(res, 400, { error: "Invalid phone number" });
      return;
    }

    const legacyRecoveryFlow = body && Object.prototype.hasOwnProperty.call(body, "recoveryPin");
    if (!legacyRecoveryFlow) {
      const out = await withTransaction(async (conn) => {
        const [rows] = await conn.query(
          "SELECT id FROM users WHERE phone = ? LIMIT 1 FOR UPDATE",
          [phone]
        );
        if (!rows.length) return { sent: false };
        const otp = generatePasswordResetOtp();
        const otpHash = await hashPassword(otp);
        const now = new Date();
        const expiresAt = new Date(nowMs() + PASSWORD_RESET_OTP_TTL_MS);
        await conn.query(
          `UPDATE users
           SET password_reset_otp_hash = ?, password_reset_otp_sent_at = ?, password_reset_otp_expires_at = ?
           WHERE id = ?`,
          [otpHash, now, expiresAt, Number(rows[0].id)]
        );
        return { sent: true, otp };
      });
      if (out.sent) {
        await sendOpenSms(toE164Phone(phone), `Your password reset OTP is ${out.otp}. It expires in ${Math.round(PASSWORD_RESET_OTP_TTL_MS / 60000)} minutes.`);
      }
      json(res, 200, { ok: true, message: `If the account exists, a ${PASSWORD_RESET_OTP_LEN}-digit OTP has been sent.` });
      return;
    }

    const passwordCheck = validateUserPassword(body.password);
    const password = passwordCheck.password;
    const recoveryPinCheck = validateRecoveryPin(body.recoveryPin);
    const recoveryPin = recoveryPinCheck.pin;

    if (!passwordCheck.ok) {
      json(res, 400, { error: passwordCheck.error });
      return;
    }
    if (!recoveryPinCheck.ok) {
      json(res, 400, { error: recoveryPinCheck.error });
      return;
    }

    const out = await withTransaction(async (conn) => {
      const [rows] = await conn.query(
        "SELECT id, recovery_pin_hash, COALESCE(auth_version, 1) AS auth_version FROM users WHERE phone = ? LIMIT 1 FOR UPDATE",
        [phone]
      );
      if (!rows.length) return { reset: false };

      const userId = Number(rows[0].id);
      const recoveryPinHash = String(rows[0].recovery_pin_hash || "");
      if (!recoveryPinHash) {
        const err = new Error("Recovery setup missing. Contact support.");
        err.code = "RECOVERY_SETUP_MISSING";
        throw err;
      }
      const recoveryValid = await verifyPassword(recoveryPin, recoveryPinHash);
      if (!recoveryValid) {
        const err = new Error("Invalid recovery backup.");
        err.code = "RECOVERY_PIN_INVALID";
        throw err;
      }
      const nextAuthVersion = Math.max(1, Number(rows[0].auth_version || 1)) + 1;
      const passwordHash = await hashPassword(password);
      await conn.query(
        `UPDATE users
         SET password_hash = ?, password_char_len = ?, password_policy_version = ?, password_changed_at = ?, auth_version = ?
         WHERE id = ?`,
        [passwordHash, password.length, USER_PASSWORD_POLICY_VERSION, new Date(), nextAuthVersion, userId]
      );
      return { reset: true, userId };
    });

    clearAuthCookie(req, res);
    if (out.reset && Number.isInteger(out.userId)) {
      userActionGuards.delete(out.userId);
      userSessionSignals.delete(out.userId);
      activeUserSessions.delete(out.userId);
    }
    clearUserLoginFailuresForPhone(phone, nowMs());

    // Generic success response to avoid exposing whether a phone exists.
    json(res, 200, { ok: true, message: "If account details are valid, password has been reset." });
  } catch (err) {
    if (err.code === "RECOVERY_SETUP_MISSING" || err.code === "RECOVERY_PIN_INVALID") {
      json(res, 400, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Password reset failed" });
  }
}

async function handleAuthPasswordResetConfirm(req, res) {
  try {
    const body = await readJsonBody(req);
    const phone = normalizePhone(body.phone);
    const passwordCheck = validateUserPassword(body.password);
    const password = passwordCheck.password;
    const otpCheck = validatePasswordResetOtp(body.otp);
    const otp = otpCheck.otp;

    if (!phone) {
      json(res, 400, { error: "Invalid phone number" });
      return;
    }
    if (!passwordCheck.ok) {
      json(res, 400, { error: passwordCheck.error });
      return;
    }
    if (!otpCheck.ok) {
      json(res, 400, { error: otpCheck.error });
      return;
    }

    const out = await withTransaction(async (conn) => {
      const [rows] = await conn.query(
        `SELECT id, password_reset_otp_hash, password_reset_otp_expires_at, COALESCE(auth_version, 1) AS auth_version
         FROM users
         WHERE phone = ?
         LIMIT 1
         FOR UPDATE`,
        [phone]
      );
      if (!rows.length) {
        const err = new Error("Invalid or expired OTP.");
        err.code = "RESET_OTP_INVALID";
        throw err;
      }
      const row = rows[0];
      const otpHash = String(row.password_reset_otp_hash || "");
      const expiresAtMs = row.password_reset_otp_expires_at ? new Date(row.password_reset_otp_expires_at).getTime() : 0;
      if (!otpHash || !expiresAtMs || expiresAtMs < nowMs()) {
        await conn.query(
          `UPDATE users
           SET password_reset_otp_hash = NULL, password_reset_otp_sent_at = NULL, password_reset_otp_expires_at = NULL
           WHERE id = ?`,
          [Number(row.id)]
        );
        const err = new Error("Invalid or expired OTP.");
        err.code = "RESET_OTP_INVALID";
        throw err;
      }
      const valid = await verifyPassword(otp, otpHash);
      if (!valid) {
        const err = new Error("Invalid or expired OTP.");
        err.code = "RESET_OTP_INVALID";
        throw err;
      }
      const nextAuthVersion = Math.max(1, Number(row.auth_version || 1)) + 1;
      const passwordHash = await hashPassword(password);
      await conn.query(
        `UPDATE users
         SET password_hash = ?, password_char_len = ?, password_policy_version = ?, password_changed_at = ?, auth_version = ?,
             password_reset_otp_hash = NULL, password_reset_otp_sent_at = NULL, password_reset_otp_expires_at = NULL
         WHERE id = ?`,
        [passwordHash, password.length, USER_PASSWORD_POLICY_VERSION, new Date(), nextAuthVersion, Number(row.id)]
      );
      return { reset: true, userId: Number(row.id) };
    });

    clearAuthCookie(req, res);
    if (out.reset && Number.isInteger(out.userId)) {
      userActionGuards.delete(out.userId);
      userSessionSignals.delete(out.userId);
      activeUserSessions.delete(out.userId);
    }
    clearUserLoginFailuresForPhone(phone, nowMs());
    json(res, 200, { ok: true, message: "Password reset successful." });
  } catch (err) {
    if (err.code === "RESET_OTP_INVALID") {
      json(res, 400, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Password reset failed" });
  }
}

async function handleAuthChangePassword(req, res) {
  try {
    const user = await requireActiveUser(req, res, { clearCookieOnRestriction: true });
    if (!user) return;

    const body = await readJsonBody(req);
    const currentPassword = normalizeUserPassword(body.currentPassword);
    const passwordCheck = validateUserPassword(body.newPassword);
    const nextPassword = passwordCheck.password;

    if (!currentPassword) {
      json(res, 400, { error: "Current password is required." });
      return;
    }
    if (!passwordCheck.ok) {
      json(res, 400, { error: passwordCheck.error });
      return;
    }
    if (currentPassword === nextPassword) {
      json(res, 400, { error: "New password must be different from current password." });
      return;
    }

    const out = await withTransaction(async (conn) => {
      const [rows] = await conn.query(
        `SELECT id, phone, password_hash, COALESCE(auth_version, 1) AS auth_version
         FROM users
         WHERE id = ?
         LIMIT 1
         FOR UPDATE`,
        [Number(user.id)]
      );
      if (!rows.length) {
        const err = new Error("Authentication required");
        err.code = "AUTH_REQUIRED";
        throw err;
      }

      const userRow = rows[0];
      const currentHash = String(userRow.password_hash || "");
      const currentOk = currentHash ? await verifyPassword(currentPassword, currentHash) : false;
      if (!currentOk) {
        const err = new Error("Current password is incorrect.");
        err.code = "CURRENT_PASSWORD_INVALID";
        throw err;
      }

      const nextHash = await hashPassword(nextPassword);
      const nextAuthVersion = Math.max(1, Number(userRow.auth_version || 1)) + 1;
      await conn.query(
        `UPDATE users
         SET password_hash = ?, password_char_len = ?, password_policy_version = ?, password_changed_at = ?, auth_version = ?
         WHERE id = ?`,
        [nextHash, nextPassword.length, USER_PASSWORD_POLICY_VERSION, new Date(), nextAuthVersion, Number(userRow.id)]
      );
      return {
        id: Number(userRow.id),
        phone: String(userRow.phone || user.phone || ""),
        authVersion: nextAuthVersion,
      };
    });

    userActionGuards.delete(out.id);
    userSessionSignals.delete(out.id);
    ensureUserDeviceCookie(req, res);
    setAuthCookie(req, res, signUserToken(out));

    json(res, 200, { ok: true, message: "Password changed successfully." });
  } catch (err) {
    if (err.code === "CURRENT_PASSWORD_INVALID") {
      json(res, 400, { error: err.message });
      return;
    }
    if (err.code === "AUTH_REQUIRED") {
      clearAuthCookie(req, res);
      json(res, 401, { error: "Authentication required" });
      return;
    }
    json(res, 400, { error: err.message || "Could not change password" });
  }
}

function handleAuthLogout(req, res) {
  const user = parseJwtUser(req);
  if (user && Number.isInteger(user.id)) {
    userActionGuards.delete(Number(user.id));
    userSessionSignals.delete(Number(user.id));
    activeUserSessions.delete(Number(user.id));
  }
  clearAuthCookie(req, res);
  json(res, 200, { ok: true });
}

async function handleAuthMe(req, res) {
  const user = parseJwtUser(req);
  if (!user) {
    json(res, 200, { authenticated: false });
    return;
  }

  const hydrated = await getAuthUserWithWallet(user.id);
  if (!hydrated) {
    clearAuthCookie(req, res);
    json(res, 200, { authenticated: false });
    return;
  }
  const userAuthVersion = Math.max(1, Number(user.authVersion || 1));
  const dbAuthVersion = Math.max(1, Number(hydrated.auth_version || 1));
  if (userAuthVersion !== dbAuthVersion) {
    clearAuthCookie(req, res);
    activeUserSessions.delete(Number(user.id));
    json(res, 200, { authenticated: false });
    return;
  }

  const accountState = await getUserAccountState(Number(hydrated.id), { autoLiftExpired: true });
  if (!accountState) {
    clearAuthCookie(req, res);
    activeUserSessions.delete(Number(user.id));
    json(res, 200, { authenticated: false });
    return;
  }
  const accountBlock = buildAccountStateBlock(accountState);
  if (accountBlock) {
    ensureUserDeviceCookie(req, res);
    setAuthCookie(req, res, signUserToken({
      id: Number(hydrated.id),
      phone: hydrated.phone,
      authVersion: dbAuthVersion,
    }));
    json(res, 200, {
      authenticated: true,
      user: {
        id: Number(hydrated.id),
        phone: hydrated.phone,
      },
      wallet: {
        balance: asNumber(hydrated.balance, 0),
        bonusBalance: asNumber(hydrated.bonus_balance, 0),
        bonusRolloverRemaining: asNumber(hydrated.bonus_rollover_remaining, 0),
        bonusLockedBalance: asNumber(hydrated.bonus_locked_balance, 0),
        lockedBalance: asNumber(hydrated.locked_balance, 0),
      },
      account: {
        state: accountState.state,
        note: accountState.note,
        untilAt: accountState.untilAt ? accountState.untilAt.getTime() : null,
        changedAt: accountState.changedAt ? accountState.changedAt.getTime() : null,
        changedBy: accountState.changedBy || null,
      },
      blocked: {
        code: accountBlock.code,
        message: accountBlock.error,
        account: accountBlock.details,
      },
    });
    return;
  }

  const growthLite = await withTransaction(async (conn) => {
    const growth = await getGrowthUserWithConn(conn, user.id, { forUpdate: false });
    if (!growth) return null;
    return {
      referralCode: growth.referral_code || "",
      pointsBalance: Number(growth.points_balance || 0),
      streakDays: Number(growth.streak_days || 0),
      promoterEnabled: Number(growth.promoter_enabled || 0) === 1,
      promoterCode: normalizePromoCode(growth.promoter_code || "") || null,
      promoCodeUsed: normalizePromoCode(growth.promo_code_used || "") || null,
    };
  });

  ensureUserDeviceCookie(req, res);
  setAuthCookie(req, res, signUserToken({
    id: Number(hydrated.id),
    phone: hydrated.phone,
    authVersion: dbAuthVersion,
  }));
  json(res, 200, {
    authenticated: true,
    user: {
      id: Number(hydrated.id),
      phone: hydrated.phone,
    },
    wallet: {
      balance: asNumber(hydrated.balance, 0),
      bonusBalance: asNumber(hydrated.bonus_balance, 0),
      bonusRolloverRemaining: asNumber(hydrated.bonus_rollover_remaining, 0),
      bonusLockedBalance: asNumber(hydrated.bonus_locked_balance, 0),
      lockedBalance: asNumber(hydrated.locked_balance, 0),
    },
    account: {
      state: accountState.state,
      note: accountState.note,
      untilAt: accountState.untilAt ? accountState.untilAt.getTime() : null,
      changedAt: accountState.changedAt ? accountState.changedAt.getTime() : null,
      changedBy: accountState.changedBy || null,
    },
    growth: growthLite,
  });
}

async function requireInvestorAccount(req, res, opts = {}) {
  const requireAdmin = opts.admin === true;
  const session = getInvestorSession(req);
  if (!session) {
    json(res, 401, { error: "Investor authentication required" });
    return null;
  }
  const account = await getInvestorAccountByIdWithConn(pool, session.accountId, { forUpdate: false });
  if (!account) {
    clearInvestorAuthCookie(req, res);
    json(res, 401, { error: "Investor session expired" });
    return null;
  }
  if (normalizeInvestorStatus(account.status) !== "active") {
    clearInvestorAuthCookie(req, res);
    json(res, 403, { error: "Investor account is disabled" });
    return null;
  }
  if (requireAdmin && !isInvestorAdminAccount(account)) {
    json(res, 403, { error: "Admin access required" });
    return null;
  }
  return account;
}

async function handleInvestorAuthLogin(req, res) {
  const now = nowMs();
  try {
    const body = await readJsonBody(req);
    const phone = normalizePhone(body.phone);
    const passcodeCheck = validateInvestorPasscode(body.passcode);
    const passcode = passcodeCheck.passcode;
    if (!phone || !passcodeCheck.ok) {
      json(res, 400, { error: !phone ? "Valid phone number is required" : passcodeCheck.error });
      return;
    }

    const { key, entry } = getInvestorLoginAttemptState(phone, getClientIp(req), now);
    if (entry.lockedUntil > now) {
      const retryAfterSec = Math.ceil((entry.lockedUntil - now) / 1000);
      json(res, 429, {
        error: "Too many investor login attempts. Try again later.",
        retryAfterSec,
      });
      return;
    }

    await maybeSyncInvestorDistributions({ force: true, limit: 100 });
    const account = await getInvestorAccountByPhoneWithConn(pool, phone, { forUpdate: false });
    const valid = account ? await verifyPassword(passcode, account.passcode_hash) : false;
    if (!account || !valid) {
      const updated = registerInvestorLoginFailure(key, entry, nowMs());
      const locked = updated.lockedUntil > nowMs();
      await insertInvestorAudit({
        actorAccountId: account ? Number(account.id) : null,
        action: "investor_auth.login_failed",
        targetType: "investor_portal",
        targetId: phone,
        ip: normalizeIp(getClientIp(req)),
        details: {
          accountFound: Boolean(account),
          attemptsRemaining: locked ? 0 : Math.max(0, INVESTOR_LOGIN_MAX_FAILURES - updated.count),
        },
      });
      json(res, 401, {
        error: "Invalid investor credentials. Use your own registered phone number. If this is your first login, use Forgot passcode to set a passcode with OTP.",
        attemptsRemaining: locked ? 0 : Math.max(0, INVESTOR_LOGIN_MAX_FAILURES - updated.count),
      });
      return;
    }
    if (normalizeInvestorStatus(account.status) !== "active") {
      json(res, 403, { error: "Investor account is disabled" });
      return;
    }

    clearInvestorLoginFailures(key, entry, nowMs());
    await pool.query("UPDATE investor_accounts SET last_login_at = NOW(3) WHERE id = ?", [account.id]);
    const token = createInvestorSession(req, account);
    setInvestorAuthCookie(req, res, token);
    const snapshot = await withTransaction((conn) => getInvestorAllocationSnapshotWithConn(conn));

    await insertInvestorAudit({
      actorAccountId: Number(account.id),
      action: "investor_auth.login_success",
      targetType: "investor_portal",
      targetId: String(account.id),
      ip: normalizeIp(getClientIp(req)),
      details: {
        role: String(account.role || "investor"),
      },
    });

    json(res, 200, {
      ok: true,
      authenticated: true,
      account: {
        ...toInvestorAccountPayload(account, { includePhone: true }),
        effectiveSharePercent: isInvestorAdminAccount(account)
          ? snapshot.ownerRetainedPercent
          : round4(asNumber(account.allocation_percent, 0)),
        effectiveShareShares: isInvestorAdminAccount(account)
          ? snapshot.ownerRetainedShares
          : allocationPercentToShares(account.allocation_percent),
      },
      dashboard: await withTransaction((conn) => getInvestorDashboardPayloadWithConn(conn, account.id)),
      expiresInSec: Math.floor(INVESTOR_SESSION_TTL_MS / 1000),
      serverTime: nowMs(),
    });
  } catch (err) {
    json(res, 400, { error: err.message || "Investor login failed" });
  }
}

async function handleInvestorAuthPasswordReset(req, res) {
  try {
    const body = await readJsonBody(req);
    const phone = normalizePhone(body.phone);

    if (!phone) {
      json(res, 400, { error: "Invalid phone number" });
      return;
    }

    const out = await withTransaction(async (conn) => {
      const [rows] = await conn.query(
        "SELECT id FROM investor_accounts WHERE phone = ? LIMIT 1 FOR UPDATE",
        [phone]
      );
      if (!rows.length) return { sent: false };

      const otp = generatePasswordResetOtp();
      const otpHash = await hashPassword(otp);
      const now = new Date();
      const expiresAt = new Date(nowMs() + PASSWORD_RESET_OTP_TTL_MS);
      await conn.query(
        `UPDATE investor_accounts
         SET password_reset_otp_hash = ?, password_reset_otp_sent_at = ?, password_reset_otp_expires_at = ?
         WHERE id = ?`,
        [otpHash, now, expiresAt, Number(rows[0].id)]
      );
      return { sent: true, otp, accountId: Number(rows[0].id) };
    });

    if (out.sent) {
      await sendOpenSms(
        toE164Phone(phone),
        `Your CrashLift investor passcode reset OTP is ${out.otp}. It expires in ${Math.round(PASSWORD_RESET_OTP_TTL_MS / 60000)} minutes.`
      );
    }

    json(res, 200, {
      ok: true,
      message: `If the account exists, a ${PASSWORD_RESET_OTP_LEN}-digit OTP has been sent.`,
    });
  } catch (err) {
    json(res, 400, { error: err.message || "Investor password reset failed" });
  }
}

async function handleInvestorAuthPasswordResetConfirm(req, res) {
  try {
    const body = await readJsonBody(req);
    const phone = normalizePhone(body.phone);
    const passcodeCheck = validateInvestorPasscode(body.passcode);
    const passcode = passcodeCheck.passcode;
    const otpCheck = validatePasswordResetOtp(body.otp);
    const otp = otpCheck.otp;

    if (!phone) {
      json(res, 400, { error: "Invalid phone number" });
      return;
    }
    if (!passcodeCheck.ok) {
      json(res, 400, { error: passcodeCheck.error });
      return;
    }
    if (!otpCheck.ok) {
      json(res, 400, { error: otpCheck.error });
      return;
    }

    const out = await withTransaction(async (conn) => {
      const [rows] = await conn.query(
        `SELECT id, password_reset_otp_hash, password_reset_otp_expires_at
         FROM investor_accounts
         WHERE phone = ?
         LIMIT 1
         FOR UPDATE`,
        [phone]
      );
      if (!rows.length) {
        const err = new Error("Invalid or expired OTP.");
        err.code = "INVESTOR_OTP_INVALID";
        throw err;
      }

      const row = rows[0];
      const expiresAt = row.password_reset_otp_expires_at ? new Date(row.password_reset_otp_expires_at).getTime() : 0;
      if (!row.password_reset_otp_hash || !expiresAt || expiresAt < nowMs()) {
        const err = new Error("Invalid or expired OTP.");
        err.code = "INVESTOR_OTP_INVALID";
        throw err;
      }
      const valid = await verifyPassword(otp, String(row.password_reset_otp_hash || ""));
      if (!valid) {
        const err = new Error("Invalid or expired OTP.");
        err.code = "INVESTOR_OTP_INVALID";
        throw err;
      }

      const passcodeHash = await hashPassword(passcode);
      await conn.query(
        `UPDATE investor_accounts
         SET passcode_hash = ?, password_reset_otp_hash = NULL, password_reset_otp_sent_at = NULL, password_reset_otp_expires_at = NULL
         WHERE id = ?`,
        [passcodeHash, Number(row.id)]
      );
      return { accountId: Number(row.id) };
    });

    clearInvestorAuthCookie(req, res);
    clearInvestorLoginFailuresForPhone(phone, nowMs());
    clearInvestorSessionsForAccountId(out.accountId);
    await insertInvestorAudit({
      actorAccountId: Number(out.accountId),
      action: "investor_auth.password_reset_success",
      targetType: "investor_account",
      targetId: String(out.accountId),
      ip: normalizeIp(getClientIp(req)),
      details: {
        phone,
      },
    });
    json(res, 200, {
      ok: true,
      message: "If the OTP is valid, the investor passcode has been reset.",
    });
  } catch (err) {
    if (err.code === "INVESTOR_OTP_INVALID") {
      json(res, 400, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Investor password reset failed" });
  }
}

async function handleInvestorAuthStatus(req, res) {
  const session = getInvestorSession(req);
  if (!session) {
    json(res, 200, { authenticated: false });
    return;
  }
  const account = await getInvestorAccountByIdWithConn(pool, session.accountId, { forUpdate: false });
  if (!account || normalizeInvestorStatus(account.status) !== "active") {
    clearInvestorAuthCookie(req, res);
    json(res, 200, { authenticated: false });
    return;
  }
  const snapshot = await withTransaction((conn) => getInvestorAllocationSnapshotWithConn(conn));
  json(res, 200, {
    authenticated: true,
    account: {
      ...toInvestorAccountPayload(account, { includePhone: true }),
      effectiveSharePercent: isInvestorAdminAccount(account)
        ? snapshot.ownerRetainedPercent
        : round4(asNumber(account.allocation_percent, 0)),
      effectiveShareShares: isInvestorAdminAccount(account)
        ? snapshot.ownerRetainedShares
        : allocationPercentToShares(account.allocation_percent),
    },
    serverTime: nowMs(),
  });
}

function handleInvestorAuthLogout(req, res) {
  invalidateInvestorSession(req);
  clearInvestorAuthCookie(req, res);
  json(res, 200, { ok: true });
}

async function handleInvestorDashboard(req, res) {
  const account = await requireInvestorAccount(req, res);
  if (!account) return;
  await maybeSyncInvestorDistributions({ force: true, limit: 100 });
  const payload = await withTransaction((conn) => getInvestorDashboardPayloadWithConn(conn, account.id));
  if (!payload) {
    json(res, 404, { error: "Investor dashboard unavailable" });
    return;
  }
  json(res, 200, payload);
}

async function handleInvestorAdminOverview(req, res) {
  const account = await requireInvestorAccount(req, res, { admin: true });
  if (!account) return;
  await maybeSyncInvestorDistributions({ force: true, limit: 100 });
  const payload = await withTransaction((conn) => getInvestorAdminOverviewPayloadWithConn(conn));
  json(res, 200, payload);
}

async function handleInvestorAdminCreateAccount(req, res) {
  const actor = await requireInvestorAccount(req, res, { admin: true });
  if (!actor) return;
  try {
    const body = await readJsonBody(req);
    const displayName = String(body.displayName || "").trim().replace(/\s+/g, " ").slice(0, 120);
    const phone = normalizePhone(body.phone);
    const passcodeCheck = validateInvestorPasscode(body.passcode);
    const requestedShares = body.allocationShares === undefined || body.allocationShares === null || String(body.allocationShares).trim() === ""
      ? null
      : clamp(round2(asNumber(body.allocationShares, 0)), 0, INVESTOR_TOTAL_SHARES);
    const allocationPercent = body.allocationPercent === undefined || body.allocationPercent === null || String(body.allocationPercent).trim() === ""
      ? (requestedShares === null ? 0 : allocationSharesToPercent(requestedShares))
      : clamp(round4(asNumber(body.allocationPercent, 0)), 0, 100);
    const allocationShares = requestedShares === null
      ? allocationPercentToShares(allocationPercent)
      : requestedShares;
    const notes = body.notes === null || body.notes === undefined
      ? null
      : String(body.notes).trim().replace(/\s+/g, " ").slice(0, 255) || null;

    if (!displayName) {
      json(res, 400, { error: "Display name is required" });
      return;
    }
    if (!phone) {
      json(res, 400, { error: "Valid phone number is required" });
      return;
    }
    if (!passcodeCheck.ok) {
      json(res, 400, { error: passcodeCheck.error });
      return;
    }

    const out = await withTransaction(async (conn) => {
      await syncInvestorOwnerIncomeCreditsWithConn(conn, { limit: 200 });
      const snapshot = await getInvestorAllocationSnapshotWithConn(conn);
      if (round2(snapshot.allocatedShares + allocationShares) > INVESTOR_TOTAL_SHARES) {
        const err = new Error("Allocation exceeds 100%");
        err.code = "INVESTOR_ALLOCATION_EXCEEDED";
        throw err;
      }
      const existing = await getInvestorAccountByPhoneWithConn(conn, phone, { forUpdate: true });
      if (existing) {
        const err = new Error("Investor account already exists for that phone");
        err.code = "INVESTOR_EXISTS";
        throw err;
      }
      const passcodeHash = await hashPassword(passcodeCheck.passcode);
      const [result] = await conn.query(
        `INSERT INTO investor_accounts
         (display_name, phone, passcode_hash, role, status, allocation_percent, balance, lifetime_allocated, lifetime_withdrawn, created_by_account_id, notes)
         VALUES (?, ?, ?, 'investor', 'active', ?, 0.00, 0.00, 0.00, ?, ?)`,
        [displayName, phone, passcodeHash, allocationPercent, actor.id, notes]
      );
      const created = await getInvestorAccountByIdWithConn(conn, Number(result.insertId), { forUpdate: false });
      return {
        account: toInvestorAccountPayload(created, { includePhone: true }),
        allocatedInvestorPercent: round4(snapshot.allocatedPercent + allocationPercent),
        ownerRetainedPercent: round4(Math.max(0, 100 - (snapshot.allocatedPercent + allocationPercent))),
        allocatedInvestorShares: round2(snapshot.allocatedShares + allocationShares),
        ownerRetainedShares: round2(Math.max(0, INVESTOR_TOTAL_SHARES - (snapshot.allocatedShares + allocationShares))),
      };
    });

    const onboardingSmsMessage = buildInvestorOnboardingSms({
      phone,
      passcode: passcodeCheck.passcode,
      notes,
    });

    let noteSmsSent = false;
    let noteSmsWarning = null;
    if (onboardingSmsMessage) {
      const noteRecipient = toE164Phone(phone);
      for (let attempt = 1; attempt <= 2 && !noteSmsSent; attempt += 1) {
        try {
          await sendOpenSms(noteRecipient, onboardingSmsMessage);
          noteSmsSent = true;
        } catch (smsErr) {
          noteSmsWarning = smsErr?.message || "SMS delivery failed";
          if (attempt < 2) {
            await new Promise((resolve) => setTimeout(resolve, 900));
          } else {
            console.warn(`Investor note SMS failed for ${phone}: ${noteSmsWarning}`);
          }
        }
      }
    }

    await insertInvestorAudit({
      actorAccountId: Number(actor.id),
      action: "investor_admin.account_created",
      targetType: "investor_account",
      targetId: String(out.account.id),
      ip: normalizeIp(getClientIp(req)),
      details: {
        ...out,
        noteSmsSent,
        ...(noteSmsWarning ? { noteSmsWarning } : {}),
      },
    });
    json(res, 200, {
      ok: true,
      ...out,
      noteSmsSent,
      ...(noteSmsWarning ? { noteSmsWarning } : {}),
      serverTime: nowMs(),
    });
  } catch (err) {
    if (err.code === "INVESTOR_EXISTS" || err.code === "INVESTOR_ALLOCATION_EXCEEDED") {
      json(res, 409, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Could not create investor account" });
  }
}

async function handleInvestorAdminUpdateAccount(req, res) {
  const actor = await requireInvestorAccount(req, res, { admin: true });
  if (!actor) return;
  try {
    const body = await readJsonBody(req);
    const targetId = Number(body.accountId);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      json(res, 400, { error: "Invalid investor account" });
      return;
    }
    const passcodeRaw = body.passcode;
    const passcodeCheck = passcodeRaw === undefined || passcodeRaw === null || String(passcodeRaw).trim() === ""
      ? null
      : validateInvestorPasscode(passcodeRaw);
    if (passcodeCheck && !passcodeCheck.ok) {
      json(res, 400, { error: passcodeCheck.error });
      return;
    }

    let auditAction = "investor_admin.account_updated";
    let auditDetails = null;
    let beforeShares = null;
    let afterShares = null;
    let transferredBalance = 0;
    const out = await withTransaction(async (conn) => {
      await syncInvestorOwnerIncomeCreditsWithConn(conn, { limit: 200 });
      const target = await getInvestorAccountByIdWithConn(conn, targetId, { forUpdate: true });
      if (!target) {
        const err = new Error("Investor account not found");
        err.code = "INVESTOR_NOT_FOUND";
        throw err;
      }
      if (normalizeInvestorStatus(target.status) === "deleted") {
        const err = new Error("Investor account not found");
        err.code = "INVESTOR_NOT_FOUND";
        throw err;
      }
      const isAdminTarget = String(target.role || "") === "admin";
      const nextDisplayName = body.displayName === undefined
        ? String(target.display_name || "")
        : String(body.displayName || "").trim().replace(/\s+/g, " ").slice(0, 120);
      const nextPhone = body.phone === undefined ? normalizePhone(target.phone) : normalizePhone(body.phone);
      const nextNotes = body.notes === undefined
        ? (target.notes ? String(target.notes) : null)
        : (String(body.notes || "").trim().replace(/\s+/g, " ").slice(0, 255) || null);
      const nextStatus = body.status === undefined ? normalizeInvestorStatus(target.status) : normalizeInvestorStatus(body.status);
      if (nextStatus === "deleted") {
        const err = new Error("Use delete account for permanent removal");
        err.code = "INVESTOR_DELETE_ROUTE_REQUIRED";
        throw err;
      }
      const requestedShares = body.allocationShares === undefined || body.allocationShares === null || String(body.allocationShares).trim() === ""
        ? null
        : clamp(round2(asNumber(body.allocationShares, 0)), 0, INVESTOR_TOTAL_SHARES);
      const requestedAllocation = body.allocationPercent === undefined || body.allocationPercent === null || String(body.allocationPercent).trim() === ""
        ? (requestedShares === null ? round4(asNumber(target.allocation_percent, 0)) : allocationSharesToPercent(requestedShares))
        : clamp(round4(asNumber(body.allocationPercent, 0)), 0, 100);
      if (!nextDisplayName) {
        const err = new Error("Display name is required");
        err.code = "INVALID_DISPLAY_NAME";
        throw err;
      }
      if (!nextPhone) {
        const err = new Error("Valid phone number is required");
        err.code = "INVALID_PHONE";
        throw err;
      }
      if (isAdminTarget && nextStatus !== "active") {
        const err = new Error("Owner admin account cannot be disabled");
        err.code = "INVESTOR_ADMIN_REQUIRED";
        throw err;
      }
      if (nextPhone !== normalizePhone(target.phone)) {
        const existing = await getInvestorAccountByPhoneWithConn(conn, nextPhone, { forUpdate: true });
        if (existing && Number(existing.id) !== Number(target.id)) {
          const err = new Error("Another investor already uses that phone");
          err.code = "INVESTOR_PHONE_EXISTS";
          throw err;
        }
      }

      const snapshot = await getInvestorAllocationSnapshotWithConn(conn);
      const currentPct = isAdminTarget ? 0 : round4(asNumber(target.allocation_percent, 0));
      const currentShares = isAdminTarget ? 0 : allocationPercentToShares(currentPct);
      const nextPct = isAdminTarget ? 0 : requestedAllocation;
      const nextShares = isAdminTarget ? 0 : (requestedShares === null ? allocationPercentToShares(nextPct) : requestedShares);
      const nextAllocatedTotal = round4(snapshot.allocatedPercent - currentPct + nextPct);
      const nextAllocatedShares = round2(snapshot.allocatedShares - currentShares + nextShares);
      if (nextAllocatedShares > INVESTOR_TOTAL_SHARES) {
        const err = new Error("Allocation exceeds 100%");
        err.code = "INVESTOR_ALLOCATION_EXCEEDED";
        throw err;
      }
      const shareChanged = !isAdminTarget && round2(currentShares) !== round2(nextShares);
      beforeShares = round2(currentShares);
      afterShares = round2(nextShares);
      if (shareChanged) {
        auditAction = "investor_admin.shares_adjusted";
      }

      if (!isAdminTarget && nextShares < currentShares) {
        const currentBalance = round2(asNumber(target.balance, 0));
        if (currentBalance > 0 && currentShares > 0) {
          const reclaimRatio = clamp((currentShares - nextShares) / currentShares, 0, 1);
          const reclaimAmount = round2(currentBalance * reclaimRatio);
          if (reclaimAmount > 0) {
            const transfer = await transferInvestorBalanceBetweenAccountsWithConn(conn, {
              sourceAccountId: target.id,
              destinationAccountId: snapshot.adminAccount.id,
              amount: reclaimAmount,
              entryType: "share_reclaim",
              refId: `share-reclaim-${target.id}-${Date.now()}`,
              debitNote: `Reclaimed to owner admin after reducing shares from ${formatShares(currentShares)} to ${formatShares(nextShares)}`,
              creditNote: `Reclaimed from ${String(target.display_name || "investor")} after reducing shares from ${formatShares(currentShares)} to ${formatShares(nextShares)}`,
              metadata: {
                actorAccountId: Number(actor.id),
                reason: "share_reduction",
                beforeShares: currentShares,
                afterShares: nextShares,
              },
            });
            transferredBalance = round2(transfer.transferredAmount);
          }
        }
      }

      const updates = ["display_name = ?", "phone = ?", "notes = ?", "status = ?"];
      const params = [nextDisplayName, nextPhone, nextNotes, nextStatus];
      if (!isAdminTarget) {
        updates.push("allocation_percent = ?");
        params.push(nextPct);
      }
      if (passcodeCheck) {
        updates.push("passcode_hash = ?", "password_reset_otp_hash = NULL", "password_reset_otp_sent_at = NULL", "password_reset_otp_expires_at = NULL");
        params.push(await hashPassword(passcodeCheck.passcode));
      }
      params.push(target.id);
      await conn.query(`UPDATE investor_accounts SET ${updates.join(", ")} WHERE id = ?`, params);
      const updated = await getInvestorAccountByIdWithConn(conn, target.id, { forUpdate: false });
      return {
        account: toInvestorAccountPayload(updated, { includePhone: true }),
        allocatedInvestorPercent: round4(Math.max(0, nextAllocatedTotal)),
        ownerRetainedPercent: round4(Math.max(0, 100 - nextAllocatedTotal)),
        allocatedInvestorShares: round2(Math.max(0, nextAllocatedShares)),
        ownerRetainedShares: round2(Math.max(0, INVESTOR_TOTAL_SHARES - nextAllocatedShares)),
        transferredBalance,
        transferredShares: round2(Math.max(0, currentShares - nextShares)),
      };
    });

    auditDetails = {
      ...out,
      beforeShares,
      afterShares,
      transferredBalance: round2(transferredBalance),
    };

    await insertInvestorAudit({
      actorAccountId: Number(actor.id),
      action: auditAction,
      targetType: "investor_account",
      targetId: String(out.account.id),
      ip: normalizeIp(getClientIp(req)),
      details: auditDetails || out,
    });
    json(res, 200, { ok: true, ...out, serverTime: nowMs() });
  } catch (err) {
    if (new Set([
      "INVESTOR_NOT_FOUND",
      "INVESTOR_PHONE_EXISTS",
      "INVESTOR_ALLOCATION_EXCEEDED",
      "INVESTOR_ADMIN_REQUIRED",
      "INVESTOR_DELETE_ROUTE_REQUIRED",
    ]).has(err.code)) {
      json(res, err.code === "INVESTOR_NOT_FOUND" ? 404 : 409, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Could not update investor account" });
  }
}

async function handleInvestorAdminDeleteAccount(req, res) {
  const actor = await requireInvestorAccount(req, res, { admin: true });
  if (!actor) return;
  try {
    const body = await readJsonBody(req);
    const targetId = Number(body.accountId);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      json(res, 400, { error: "Invalid investor account" });
      return;
    }

    const out = await withTransaction(async (conn) => {
      await syncInvestorOwnerIncomeCreditsWithConn(conn, { limit: 200 });
      const target = await getInvestorAccountByIdWithConn(conn, targetId, { forUpdate: true });
      if (!target || normalizeInvestorStatus(target.status) === "deleted") {
        const err = new Error("Investor account not found");
        err.code = "INVESTOR_NOT_FOUND";
        throw err;
      }
      if (String(target.role || "") === "admin") {
        const err = new Error("Owner admin account cannot be deleted");
        err.code = "INVESTOR_ADMIN_REQUIRED";
        throw err;
      }
      const pendingWithdrawals = await getInvestorPendingWithdrawalCountWithConn(conn, target.id);
      if (pendingWithdrawals > 0) {
        const err = new Error("Investor has pending withdrawals. Wait for them to finish before deleting the account.");
        err.code = "INVESTOR_PENDING_WITHDRAWALS";
        throw err;
      }

      const snapshot = await getInvestorAllocationSnapshotWithConn(conn);
      const currentShares = allocationPercentToShares(target.allocation_percent);
      const currentBalance = round2(asNumber(target.balance, 0));
      let transferredBalance = 0;
      if (currentBalance > 0) {
        const transfer = await transferInvestorBalanceBetweenAccountsWithConn(conn, {
          sourceAccountId: target.id,
          destinationAccountId: snapshot.adminAccount.id,
          amount: currentBalance,
          entryType: "account_close_transfer",
          refId: `investor-delete-${target.id}-${Date.now()}`,
          debitNote: "Balance transferred to owner admin before investor deletion",
          creditNote: `Balance reclaimed from ${String(target.display_name || "investor")} during account deletion`,
          metadata: {
            actorAccountId: Number(actor.id),
            reason: "account_deletion",
            deletedAccountId: Number(target.id),
            deletedAccountPhone: toInvestorDisplayPhone(target.phone),
          },
        });
        transferredBalance = round2(transfer.transferredAmount);
      }

      const tombstonePhone = buildDeletedInvestorPhone(target.id);
      const deletedName = String(`${target.display_name || "Investor"} (deleted)`).slice(0, 120);
      const deletedNotes = [
        target.notes ? String(target.notes).trim() : "",
        `Deleted by owner admin on ${new Date().toISOString()}`,
      ].filter(Boolean).join(" | ").slice(0, 255);
      await conn.query(
        `UPDATE investor_accounts
         SET display_name = ?,
             phone = ?,
             status = 'deleted',
             allocation_percent = 0.0000,
             balance = 0.00,
             notes = ?,
             passcode_hash = ?,
             password_reset_otp_hash = NULL,
             password_reset_otp_sent_at = NULL,
             password_reset_otp_expires_at = NULL
         WHERE id = ?`,
        [deletedName, tombstonePhone, deletedNotes || null, target.passcode_hash, target.id]
      );

      const nextAllocatedPercent = round4(Math.max(0, snapshot.allocatedPercent - round4(asNumber(target.allocation_percent, 0))));
      const nextAllocatedShares = round2(Math.max(0, snapshot.allocatedShares - currentShares));
      return {
        deletedAccountId: Number(target.id),
        deletedDisplayName: String(target.display_name || "Investor"),
        deletedPhone: toInvestorDisplayPhone(target.phone),
        transferredBalance,
        transferredShares: round2(currentShares),
        allocatedInvestorPercent: nextAllocatedPercent,
        ownerRetainedPercent: round4(Math.max(0, 100 - nextAllocatedPercent)),
        allocatedInvestorShares: nextAllocatedShares,
        ownerRetainedShares: round2(Math.max(0, INVESTOR_TOTAL_SHARES - nextAllocatedShares)),
      };
    });

    await insertInvestorAudit({
      actorAccountId: Number(actor.id),
      action: "investor_admin.account_deleted",
      targetType: "investor_account",
      targetId: String(out.deletedAccountId),
      ip: normalizeIp(getClientIp(req)),
      details: out,
    });
    json(res, 200, { ok: true, ...out, serverTime: nowMs() });
  } catch (err) {
    if (new Set([
      "INVESTOR_NOT_FOUND",
      "INVESTOR_ADMIN_REQUIRED",
      "INVESTOR_PENDING_WITHDRAWALS",
    ]).has(err.code)) {
      json(res, err.code === "INVESTOR_NOT_FOUND" ? 404 : 409, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Could not delete investor account" });
  }
}

async function handleInvestorWithdraw(req, res) {
  const account = await requireInvestorAccount(req, res);
  if (!account) return;
  const withdrawLockKey = `investor:${account.id}`;
  if (activeInvestorWithdrawRequests.has(withdrawLockKey)) {
    json(res, 429, { error: "Withdrawal request already in progress" });
    return;
  }
  activeInvestorWithdrawRequests.add(withdrawLockKey);
  try {
    const body = await readJsonBody(req);
    const requestedAmount = round2(asNumber(body.amount, 0));
    const out = await withTransaction((conn) => queueInvestorPortalWithdrawalWithConn(conn, account.id, {
      requestedAmount,
      phone: account.phone,
      requestSource: isInvestorAdminAccount(account)
        ? WITHDRAW_REQUEST_SOURCE_ADMIN_LOCKED_WALLET
        : WITHDRAW_REQUEST_SOURCE_INVESTOR_PORTAL,
    }));

    await insertInvestorAudit({
      actorAccountId: Number(account.id),
      action: "investor.withdraw",
      targetType: "withdrawal_request",
      targetId: String(out.requestId),
      ip: normalizeIp(getClientIp(req)),
      details: out,
    });

    json(res, 200, { ok: true, withdrawal: out, serverTime: nowMs() });
    setImmediate(() => {
      maybeProcessQueuedWithdrawals().catch((queueErr) => {
        console.error(`Immediate investor payout tick failed for request #${out.requestId}:`, queueErr.message || queueErr);
      });
    });
  } catch (err) {
    if (err.code === "INVESTOR_WITHDRAWAL_PENDING") {
      json(res, 409, {
        error: err.message,
        pendingRequestId: err.pendingRequestId || null,
        pendingPublicRef: err.pendingPublicRef || null,
      });
      return;
    }
    if (new Set([
      "INVESTOR_BALANCE_LOW",
      "OWNER_INCOME_LIQUIDITY",
      "INVESTOR_PHONE_LOCKED",
      "NET_TOO_LOW",
      "INVESTOR_DISABLED",
    ]).has(err.code)) {
      json(res, err.code === "OWNER_INCOME_LIQUIDITY" ? 503 : 409, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Investor withdrawal failed" });
  } finally {
    activeInvestorWithdrawRequests.delete(withdrawLockKey);
  }
}

function maskPhoneForBoard(raw) {
  const phone = String(raw || "");
  if (!phone) return "User";
  if (phone.length < 6) return `***${phone.slice(-2)}`;
  return `${phone.slice(0, 4)}****${phone.slice(-2)}`;
}

async function getGrowthProfilePayload(conn, userId) {
  const growth = await getGrowthUserWithConn(conn, userId, { forUpdate: false });
  if (!growth) return null;

  const today = todayYmd();
  const lastClaimOn = toYmd(growth.last_claim_on);
  const dailyClaimAvailable = lastClaimOn !== today;

  const [[refRows]] = await conn.query(
    "SELECT COUNT(*) AS count FROM growth_users WHERE referred_by_user_id = ?",
    [userId]
  );
  const [leaderRows] = await conn.query(
    `SELECT g.user_id, g.lifetime_points, u.phone
     FROM growth_users g
     JOIN users u ON u.id = g.user_id
     ORDER BY g.lifetime_points DESC, g.user_id ASC
     LIMIT 8`
  );

  const leaderboard = leaderRows.map((row, idx) => ({
    rank: idx + 1,
    user: maskPhoneForBoard(row.phone),
    lifetimePoints: Number(row.lifetime_points || 0),
    me: Number(row.user_id) === Number(userId),
  }));
  const depositBonus = await getReferralDepositBonusSummaryWithConn(conn, userId, 20);
  const [[walletRow]] = await conn.query(
    "SELECT bonus_balance, bonus_rollover_remaining FROM wallets WHERE user_id = ? LIMIT 1",
    [userId]
  );
  const bonusLockedBalance = await getBonusLockOutstandingBalanceWithConn(conn, userId);
  const [[houseBonusPolicy]] = await conn.query(
    `SELECT referral_deposit_bonus_enabled, referral_deposit_bonus_rate, referral_deposit_bonus_max_deposits,
            bonus_wager_multiplier, bonus_expiry_days, promoter_commission_pool,
            promoter_first_reward_rate, promoter_first_reward_max_deposits,
            promoter_standard_reward_rate, promoter_top_reward_rate, promoter_owner_min_share_rate,
            promoter_auto_tier_enabled, promoter_top_tier_min_referrals_30d, promoter_top_tier_min_volume_30d,
            promoter_top_tier_min_rewarded_deposits_30d, promoter_tier_review_interval_minutes,
            promoter_hold_minutes_standard, promoter_hold_minutes_top, promoter_claim_min_amount
     FROM house_state WHERE id = 1 LIMIT 1`
  );
  const promoterPolicy = getPromoterPolicyFromHouseRow(houseBonusPolicy || null);
  const wagerMultiplier = Math.max(1, asNumber(houseBonusPolicy?.bonus_wager_multiplier, BONUS_WAGER_MULTIPLIER));
  const bonusRate = clamp(asNumber(houseBonusPolicy?.referral_deposit_bonus_rate, REFERRAL_DEPOSIT_BONUS_RATE), 0, 1);
  const maxDeposits = Math.max(1, Math.floor(asNumber(houseBonusPolicy?.referral_deposit_bonus_max_deposits, REFERRAL_DEPOSIT_BONUS_MAX_DEPOSITS)));
  const bonusEnabled = Number(houseBonusPolicy?.referral_deposit_bonus_enabled || 0) === 1;
  const bonusExpiryDays = Math.max(1, Math.floor(asNumber(houseBonusPolicy?.bonus_expiry_days, BONUS_EXPIRY_DAYS)));
  const promoterEnabled = Number(growth.promoter_enabled || 0) === 1;
  const promoterCode = normalizePromoCode(growth.promoter_code || "");
  const promoterTier = normalizePromoterTier(growth.promoter_tier || "standard");
  const promoterTierLabelText = promoterTier === "top" ? "Top Tier Agency" : "Agency";
  const promoterRewards = promoterEnabled
    ? await getPromoterRewardSummaryWithConn(conn, userId, 30)
    : {
      totalRewards: 0,
      rewardsCount: 0,
      rewardedDepositsCount: 0,
      pendingAmount: 0,
      pendingCount: 0,
      claimableAmount: 0,
      claimableCount: 0,
      paidAmount: 0,
      paidCount: 0,
      history: [],
    };
  const promoterRollingStats = promoterEnabled
    ? await getPromoterRollingStatsWithConn(conn, userId, 30)
    : {
      referrals30d: 0,
      depositors30d: 0,
      deposits30d: 0,
      volume30d: 0,
      rewardedDeposits30d: 0,
    };
  const [[promoterTotalsRow]] = promoterEnabled
    ? await conn.query(
      `SELECT
         COUNT(*) AS referralsCount,
         COALESCE(SUM(CASE WHEN first_qualified_deposit_at IS NOT NULL THEN 1 ELSE 0 END), 0) AS qualifiedReferrals
       FROM growth_users
       WHERE promo_inviter_user_id = ? OR referred_by_user_id = ?`,
      [userId, userId]
    )
    : [{ referralsCount: 0, qualifiedReferrals: 0 }];
  const promoterReferralsCount = Math.max(0, Number(promoterTotalsRow?.referralsCount || 0));
  const promoterQualifiedReferrals = Math.max(0, Number(promoterTotalsRow?.qualifiedReferrals || 0));
  const promoterNextRate = promoterEnabled
    ? resolvePromoterRewardRate(
      promoterPolicy,
      promoterTier,
      Math.max(1, Number(promoterRewards?.rewardsCount || 0) + 1)
    )
    : 0;
  const promoterHoldMinutes = promoterEnabled
    ? resolvePromoterHoldMinutes(promoterPolicy, promoterTier)
    : promoterPolicy.holdMinutesStandard;
  const promoterTopTierEligible = promoterEnabled
    && promoterRollingStats.depositors30d >= promoterPolicy.topTierMinReferrals30d
    && promoterRollingStats.volume30d >= promoterPolicy.topTierMinVolume30d
    && promoterRollingStats.rewardedDeposits30d >= promoterPolicy.topTierMinRewardedDeposits30d;
  const [referralsDetailRows] = await conn.query(
    `SELECT
       ru.id AS user_id,
       ru.player_code,
       ru.phone,
       rg.referred_at,
       rg.first_qualified_deposit_at,
       rg.promo_code_used,
       COALESCE(dep.deposit_count, 0) AS deposit_count,
       COALESCE(dep.deposit_total, 0) AS deposit_total,
       COALESCE(refb.bonus_total, 0) AS ref_bonus_total,
       COALESCE(refb.bonus_claimed, 0) AS ref_bonus_claimed,
       COALESCE(refb.bonus_active, 0) AS ref_bonus_active,
       COALESCE(prom.reward_total, 0) AS promoter_reward_total,
       COALESCE(prom.reward_count, 0) AS promoter_reward_count,
       COALESCE(bet.bet_count, 0) AS bet_count,
       COALESCE(bet.bet_amount_total, 0) AS bet_amount_total,
       COALESCE(bet.bet_payout_total, 0) AS bet_payout_total
     FROM growth_users rg
     JOIN users ru ON ru.id = rg.user_id
     LEFT JOIN (
       SELECT user_id, COUNT(*) AS deposit_count, COALESCE(SUM(amount), 0) AS deposit_total
       FROM payment_deposits
       WHERE status = 'COMPLETED'
       GROUP BY user_id
     ) dep ON dep.user_id = rg.user_id
     LEFT JOIN (
       SELECT
         referred_user_id,
         COALESCE(SUM(bonus_amount), 0) AS bonus_total,
         COALESCE(SUM(CASE WHEN status = 'claimed' THEN bonus_amount ELSE 0 END), 0) AS bonus_claimed,
         COALESCE(SUM(CASE WHEN status = 'active' THEN bonus_amount ELSE 0 END), 0) AS bonus_active
       FROM referral_deposit_bonus
       WHERE referrer_user_id = ?
       GROUP BY referred_user_id
     ) refb ON refb.referred_user_id = rg.user_id
     LEFT JOIN (
       SELECT
         promoted_user_id,
         COALESCE(SUM(reward_amount), 0) AS reward_total,
         COUNT(*) AS reward_count
       FROM promoter_deposit_rewards
       WHERE promoter_user_id = ?
       GROUP BY promoted_user_id
     ) prom ON prom.promoted_user_id = rg.user_id
     LEFT JOIN (
       SELECT
         user_id,
         COUNT(*) AS bet_count,
         COALESCE(SUM(amount), 0) AS bet_amount_total,
         COALESCE(SUM(payout), 0) AS bet_payout_total
       FROM bets
       WHERE status <> 'rejected'
       GROUP BY user_id
     ) bet ON bet.user_id = rg.user_id
     WHERE rg.referred_by_user_id = ? OR rg.promo_inviter_user_id = ?
     ORDER BY COALESCE(rg.referred_at, ru.created_at) DESC
     LIMIT 120`,
    [userId, userId, userId, userId]
  );
  const promoInviterUserId = Number(growth.promo_inviter_user_id || 0);
  const promoCodeUsed = normalizePromoCode(growth.promo_code_used || "");

  return {
    referralCode: growth.referral_code || "",
    referredByCode: growth.referred_by_code || null,
    referredByUserId: Number.isInteger(Number(growth.referred_by_user_id)) && Number(growth.referred_by_user_id) > 0
      ? Number(growth.referred_by_user_id)
      : null,
    streakDays: Number(growth.streak_days || 0),
    pointsBalance: Number(growth.points_balance || 0),
    lifetimePoints: Number(growth.lifetime_points || 0),
    totalReferredUsers: Number(growth.total_referred_users || 0),
    totalReferredQualified: Number(growth.total_referred_qualified || 0),
    promoter: {
      enabled: promoterEnabled,
      code: promoterEnabled ? promoterCode : null,
      activatedAt: growth.promoter_activated_at ? new Date(growth.promoter_activated_at).getTime() : null,
      tier: promoterEnabled ? promoterTier : null,
      tierLabel: promoterEnabled ? promoterTierLabelText : null,
      tierUpdatedAt: growth.promoter_tier_updated_at ? new Date(growth.promoter_tier_updated_at).getTime() : null,
      lastTierEvalAt: growth.promoter_last_tier_eval_at ? new Date(growth.promoter_last_tier_eval_at).getTime() : null,
      claimedTotal: round2(asNumber(growth.promoter_claimed_total, 0)),
      referralsCount: promoterReferralsCount,
      qualifiedReferrals: promoterQualifiedReferrals,
      rewardedDepositsCount: Math.max(0, Number(promoterRewards?.rewardedDepositsCount || 0)),
      qualifiedRewardProgress: Math.min(
        promoterQualifiedReferrals,
        PROMOTER_QUALIFIED_LADDER_MAX_REFERRALS
      ),
      rolling30d: promoterRollingStats,
      topTierEligibleNow: promoterTopTierEligible,
      rewards: promoterRewards,
    },
    promo: {
      inviterUserId: Number.isInteger(promoInviterUserId) && promoInviterUserId > 0 ? promoInviterUserId : null,
      codeUsed: promoCodeUsed || null,
      firstDepositBonusCredited: Number(growth.promo_first_deposit_bonus_credited || 0) === 1,
      rewardedDepositsCount: Math.max(0, Number(growth.promo_deposit_reward_count || 0)),
    },
    missions: {
      dailyClaim: {
        available: dailyClaimAvailable,
        lastClaimOn,
      },
      firstBetTodayDone: toYmd(growth.daily_first_bet_on) === today,
      firstDepositTodayDone: toYmd(growth.daily_first_deposit_on) === today,
    },
    policy: {
      referralQualified: {
        minDepositKes: GROWTH_REFERRAL_QUALIFY_MIN_DEPOSIT,
        referrerPoints: GROWTH_REFERRAL_REFERRER_POINTS,
        refereePoints: GROWTH_REFERRAL_REFEREE_POINTS,
      },
      redeem: {
        pointsPerKes: GROWTH_REDEEM_POINTS_PER_KES,
        minPoints: GROWTH_REDEEM_MIN_POINTS,
      },
      referralDepositBonus: {
        enabled: bonusEnabled,
        ratePercent: round2(bonusRate * 100),
        maxEligibleDeposits: maxDeposits,
        streakPointsPerEligibleDeposit: REFERRAL_DEPOSIT_BONUS_STREAK_POINTS,
        claimRequired: true,
        bonusExpiryDays,
      },
      bonusWallet: {
        wagerMultiplier,
        lockedBalance: bonusLockedBalance,
      },
      promoter: {
        rewardRatePercent: round2(promoterNextRate * 100),
        rewardMaxDepositsPerUser: promoterPolicy.firstMaxDeposits,
        firstRewardRatePercent: round2(promoterPolicy.firstRate * 100),
        standardRewardRatePercent: round2(promoterPolicy.standardRate * 100),
        topRewardRatePercent: round2(promoterPolicy.topRate * 100),
        ownerMinShareRatePercent: round2(promoterPolicy.ownerMinShareRate * 100),
        secondLevelRewardRatePercent: round2(PROMOTER_SECOND_LEVEL_REWARD_RATE * 100),
        qualifiedLadderRewardPerStepKes: round2(PROMOTER_LADDER_REWARD_PER_STEP_KES),
        qualifiedLadderStepDepositKes: round2(PROMOTER_LADDER_STEP_DEPOSIT_KES),
        holdMinutes: promoterHoldMinutes,
        claimMinAmount: round2(promoterPolicy.claimMinAmount),
        autoTierEnabled: !!promoterPolicy.autoTierEnabled,
        topTierMinReferrals30d: promoterPolicy.topTierMinReferrals30d,
        topTierMinVolume30d: round2(promoterPolicy.topTierMinVolume30d),
        topTierMinRewardedDeposits30d: promoterPolicy.topTierMinRewardedDeposits30d,
        tierReviewIntervalMinutes: promoterPolicy.tierReviewIntervalMinutes,
        firstDepositBonusRatePercent: round2(
          (getActiveFirstDepositBonusCampaignRate() > 0 ? getActiveFirstDepositBonusCampaignRate() : PROMO_FIRST_DEPOSIT_BONUS_RATE) * 100
        ),
        qualifiedRewardMaxReferrals: PROMOTER_QUALIFIED_LADDER_MAX_REFERRALS,
      },
      deposits: {
        minDepositKes: MIN_DEPOSIT_KES,
        platformFeePercent: round2(DEPOSIT_PLATFORM_FEE_RATE * 100),
        promoterSharePercent: round2(promoterPolicy.standardRate * 100),
        firstDepositBonusRatePercent: round2(getActiveFirstDepositBonusCampaignRate() * 100),
        firstDepositBonusEndsAt: getActiveFirstDepositBonusCampaignRate() > 0 ? FIRST_DEPOSIT_BONUS_CAMPAIGN_END_AT_MS : null,
        firstDepositBonusBonusWalletLocked: true,
      },
    },
    bonusWallet: {
      balance: round2(asNumber(walletRow?.bonus_balance, 0)),
      rolloverRemaining: round2(asNumber(walletRow?.bonus_rollover_remaining, 0)),
      lockedBalance: round2(bonusLockedBalance),
    },
    promoterReserve: {
      poolBalance: round2(asNumber(houseBonusPolicy?.promoter_commission_pool, 0)),
    },
    referralDepositBonus: depositBonus,
    referralsDetail: referralsDetailRows.map((row) => ({
      userId: Number(row.user_id),
      playerCode: String(row.player_code || ""),
      phoneMasked: maskPhoneForBoard(row.phone),
      referredAt: row.referred_at ? new Date(row.referred_at).getTime() : null,
      firstQualifiedDepositAt: row.first_qualified_deposit_at ? new Date(row.first_qualified_deposit_at).getTime() : null,
      promoCodeUsed: normalizePromoCode(row.promo_code_used || "") || null,
      depositsCount: Number(row.deposit_count || 0),
      depositsTotal: round2(asNumber(row.deposit_total, 0)),
      referralBonusEarned: round2(asNumber(row.ref_bonus_total, 0)),
      referralBonusClaimed: round2(asNumber(row.ref_bonus_claimed, 0)),
      referralBonusActive: round2(asNumber(row.ref_bonus_active, 0)),
      promoterRewardsEarned: round2(asNumber(row.promoter_reward_total, 0)),
      promoterRewardsCount: Number(row.promoter_reward_count || 0),
      betsCount: Number(row.bet_count || 0),
      betAmountTotal: round2(asNumber(row.bet_amount_total, 0)),
      betPayoutTotal: round2(asNumber(row.bet_payout_total, 0)),
    })),
    leaderboard,
    totalReferrals: Number(refRows.count || 0),
  };
}

async function handleGrowthProfile(req, res) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;
  try {
    await maybeRunPromoterMaintenance({ force: false });
    const out = await withTransaction(async (conn) => getGrowthProfilePayload(conn, auth.id));
    if (!out) {
      json(res, 404, { error: "Growth profile unavailable" });
      return;
    }
    json(res, 200, { ok: true, growth: out, serverTime: nowMs() });
  } catch (err) {
    json(res, 400, { error: err.message || "Growth profile failed" });
  }
}

async function handleGrowthApplyReferral(req, res) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;
  try {
    const body = await readJsonBody(req);
    const referralCode = String(body.code || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (referralCode.length < 6) {
      json(res, 400, { error: "Invalid referral code" });
      return;
    }

    const out = await withTransaction(async (conn) => {
      const growth = await getGrowthUserWithConn(conn, auth.id, { forUpdate: true });
      if (!growth) {
        const err = new Error("Growth profile unavailable");
        err.code = "GROWTH_MISSING";
        throw err;
      }
      if (Number.isInteger(Number(growth.referred_by_user_id)) && Number(growth.referred_by_user_id) > 0) {
        const err = new Error("Referral already set");
        err.code = "REFERRAL_ALREADY_SET";
        throw err;
      }
      if (Number.isInteger(Number(growth.promo_inviter_user_id)) && Number(growth.promo_inviter_user_id) > 0) {
        const err = new Error("Promo code already applied on this account");
        err.code = "PROMO_ALREADY_SET";
        throw err;
      }

      const [refRows] = await conn.query(
        `SELECT g.user_id, ru.signup_ip AS ref_signup_ip, ru.signup_ua_hash AS ref_signup_ua_hash,
                uu.signup_ip AS user_signup_ip, uu.signup_ua_hash AS user_signup_ua_hash
         FROM growth_users g
         JOIN users ru ON ru.id = g.user_id
         JOIN users uu ON uu.id = ?
         WHERE g.referral_code = ?
         LIMIT 1 FOR UPDATE`,
        [auth.id, referralCode]
      );
      if (!refRows.length) {
        const err = new Error("Referral code not found");
        err.code = "REFERRAL_INVALID";
        throw err;
      }
      const referrerId = Number(refRows[0].user_id);
      if (referrerId === Number(auth.id)) {
        const err = new Error("You cannot refer yourself");
        err.code = "REFERRAL_SELF";
        throw err;
      }
      const sameIp = refRows[0].user_signup_ip && String(refRows[0].user_signup_ip) === String(refRows[0].ref_signup_ip || "");
      const sameUa = refRows[0].user_signup_ua_hash
        && String(refRows[0].user_signup_ua_hash) === String(refRows[0].ref_signup_ua_hash || "");
      if (sameIp || sameUa) {
        const err = new Error("Referral blocked by anti-abuse checks");
        err.code = "REFERRAL_ANTI_ABUSE";
        throw err;
      }

      await conn.query(
        `UPDATE growth_users
         SET referred_by_user_id = ?, referred_by_code = ?, referred_at = ?
         WHERE user_id = ?`,
        [referrerId, referralCode, new Date(), auth.id]
      );
      await conn.query(
        "UPDATE growth_users SET total_referred_users = total_referred_users + 1 WHERE user_id = ?",
        [referrerId]
      );
      await insertUserNotificationWithConn(conn, {
        scope: "user",
        targetUserId: auth.id,
        title: "Referral code applied",
        message: `Referral code ${referralCode} is now linked to your account.`,
      });
      await insertUserNotificationWithConn(conn, {
        scope: "user",
        targetUserId: referrerId,
        title: "New referral linked",
        message: "A new user linked your referral code.",
      });
      return getGrowthProfilePayload(conn, auth.id);
    });

    json(res, 200, { ok: true, growth: out, serverTime: nowMs() });
  } catch (err) {
    if (
      err.code === "REFERRAL_ALREADY_SET"
      || err.code === "REFERRAL_INVALID"
      || err.code === "REFERRAL_SELF"
      || err.code === "REFERRAL_ANTI_ABUSE"
      || err.code === "PROMO_ALREADY_SET"
    ) {
      json(res, 409, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Apply referral failed" });
  }
}

async function handleGrowthDailyClaim(req, res) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;
  try {
    const out = await withTransaction(async (conn) => {
      const growth = await getGrowthUserWithConn(conn, auth.id, { forUpdate: true });
      if (!growth) {
        const err = new Error("Growth profile unavailable");
        err.code = "GROWTH_MISSING";
        throw err;
      }
      const today = todayYmd();
      const lastClaimOn = toYmd(growth.last_claim_on);
      if (lastClaimOn === today) {
        const err = new Error("Daily reward already claimed");
        err.code = "DAILY_ALREADY";
        throw err;
      }
      const yesterday = ymdOffset(today, -1);
      const currentStreak = Number(growth.streak_days || 0);
      const streakDays = lastClaimOn && lastClaimOn === yesterday ? currentStreak + 1 : 1;
      const points = clamp(
        GROWTH_DAILY_BASE_POINTS + (streakDays - 1),
        GROWTH_DAILY_BASE_POINTS,
        GROWTH_DAILY_MAX_POINTS
      );

      await conn.query(
        "UPDATE growth_users SET streak_days = ?, last_claim_on = ?, last_active_on = ? WHERE user_id = ?",
        [streakDays, today, today, auth.id]
      );
      const pointsState = await addGrowthPointsWithConn(conn, auth.id, "daily_claim", points, { streakDays, today });
      await insertUserNotificationWithConn(conn, {
        scope: "user",
        targetUserId: auth.id,
        title: "Daily streak claimed",
        message: `You earned +${points} streak points. Current streak: ${streakDays} day(s).`,
      });
      const profile = await getGrowthProfilePayload(conn, auth.id);
      return {
        streakDays,
        pointsAwarded: points,
        pointsBalance: pointsState?.pointsBalance ?? profile?.pointsBalance ?? 0,
        growth: profile,
      };
    });

    json(res, 200, { ok: true, claim: out, serverTime: nowMs() });
  } catch (err) {
    if (err.code === "DAILY_ALREADY") {
      json(res, 409, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Daily claim failed" });
  }
}

async function handleGrowthRedeemPoints(req, res) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;
  try {
    const body = await readJsonBody(req);
    const requestedPoints = Math.floor(asNumber(body?.points, 0));
    if (!Number.isFinite(requestedPoints) || requestedPoints < GROWTH_REDEEM_MIN_POINTS) {
      json(res, 400, { error: `Minimum redeem is ${GROWTH_REDEEM_MIN_POINTS} points.` });
      return;
    }

    const out = await withTransaction(async (conn) => {
      const growth = await getGrowthUserWithConn(conn, auth.id, { forUpdate: true });
      if (!growth) {
        const err = new Error("Growth profile unavailable");
        err.code = "GROWTH_MISSING";
        throw err;
      }

      const currentPoints = Math.floor(asNumber(growth.points_balance, 0));
      if (currentPoints < requestedPoints) {
        const err = new Error("Insufficient points balance");
        err.code = "POINTS_INSUFFICIENT";
        throw err;
      }

      const pointsUsed = Math.floor(requestedPoints / GROWTH_REDEEM_POINTS_PER_KES) * GROWTH_REDEEM_POINTS_PER_KES;
      if (pointsUsed < GROWTH_REDEEM_MIN_POINTS) {
        const err = new Error(`Redeem amount must be at least ${GROWTH_REDEEM_MIN_POINTS} points`);
        err.code = "POINTS_TOO_LOW";
        throw err;
      }
      const creditedAmount = round2(pointsUsed / GROWTH_REDEEM_POINTS_PER_KES);
      if (creditedAmount <= 0) {
        const err = new Error("Redeem amount too small");
        err.code = "POINTS_TOO_LOW";
        throw err;
      }

      const [[wallet]] = await conn.query(
        "SELECT balance, bonus_balance, bonus_rollover_remaining FROM wallets WHERE user_id = ? FOR UPDATE",
        [auth.id]
      );
      const [[bonusPolicy]] = await conn.query(
        "SELECT bonus_wager_multiplier FROM house_state WHERE id = 1 FOR UPDATE"
      );
      const [[house]] = await conn.query(
        "SELECT bankroll, bonus_vault_balance, total_payout FROM house_state WHERE id = 1 FOR UPDATE"
      );
      if (!wallet || !house) {
        const err = new Error("Wallet unavailable");
        err.code = "WALLET_MISSING";
        throw err;
      }

      const currentWalletBalance = round2(asNumber(wallet.balance));
      const wagerMultiplier = Math.max(1, asNumber(bonusPolicy?.bonus_wager_multiplier, BONUS_WAGER_MULTIPLIER));
      const newBonusBalance = round2(asNumber(wallet.bonus_balance) + creditedAmount);
      const newBonusRolloverRemaining = round2(asNumber(wallet.bonus_rollover_remaining) + creditedAmount * wagerMultiplier);
      const currentHouseBankroll = round2(asNumber(house.bankroll, 0));
      const oldBonusVaultBalance = round2(asNumber(house.bonus_vault_balance, 0));
      const bonusVaultDebit = round2(Math.min(oldBonusVaultBalance, creditedAmount));
      const newBonusVaultBalance = round2(oldBonusVaultBalance - bonusVaultDebit);
      const pointsAfter = currentPoints - pointsUsed;

      await conn.query(
        "UPDATE wallets SET bonus_balance = ?, bonus_rollover_remaining = ? WHERE user_id = ?",
        [newBonusBalance, newBonusRolloverRemaining, auth.id]
      );
      await conn.query(
        `UPDATE house_state
         SET bonus_vault_balance = ?
         WHERE id = 1`,
        [newBonusVaultBalance]
      );
      if (bonusVaultDebit > 0) {
        await conn.query(
          `INSERT INTO bonus_vault_ledger (direction, amount, balance_after, note)
           VALUES ('debit', ?, ?, ?)`,
          [
            bonusVaultDebit,
            newBonusVaultBalance,
            `Growth redeem funding for user ${auth.id}`,
          ]
        );
      }
      await conn.query(
        "UPDATE growth_users SET points_balance = ?, last_active_on = ? WHERE user_id = ?",
        [pointsAfter, todayYmd(), auth.id]
      );
      await conn.query(
        `INSERT INTO growth_events (user_id, event_type, points, meta)
         VALUES (?, 'points_redeem', ?, ?)`,
        [auth.id, -pointsUsed, JSON.stringify({ creditedAmount, pointsUsed }).slice(0, 2000)]
      );

      const refId = `redeem-${auth.id}-${Date.now()}`;
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (?, 'user', 'credit', ?, ?, 'growth_redeem', ?, ?)`,
        [auth.id, creditedAmount, currentWalletBalance, refId, `Redeemed ${pointsUsed} growth points to Bonus Wallet`]
      );
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (NULL, 'house', 'debit', ?, ?, 'growth_redeem', ?, ?)`,
        [creditedAmount, currentHouseBankroll, refId, `Growth redeem credited to bonus wallet for user ${auth.id}`]
      );
      await insertUserNotificationWithConn(conn, {
        scope: "user",
        targetUserId: auth.id,
        title: "Points moved to Bonus Wallet",
        message:
          `You moved ${pointsUsed} points to Bonus Wallet and received KES ${creditedAmount.toFixed(2)} bet-only balance.`,
      });

      const profile = await getGrowthProfilePayload(conn, auth.id);
      return {
        creditedAmount,
        pointsUsed,
        pointsBalance: pointsAfter,
        walletBalance: currentWalletBalance,
        bonusBalance: newBonusBalance,
        bonusRolloverRemaining: newBonusRolloverRemaining,
        growth: profile,
      };
    });

    json(res, 200, {
      ok: true,
      redeem: {
        creditedAmount: out.creditedAmount,
        pointsUsed: out.pointsUsed,
        pointsBalance: out.pointsBalance,
        destination: "bonus_wallet",
        growth: out.growth,
      },
      wallet: {
        balance: out.walletBalance,
        bonusBalance: out.bonusBalance,
        bonusRolloverRemaining: out.bonusRolloverRemaining,
      },
      serverTime: nowMs(),
    });
  } catch (err) {
    if (["POINTS_INSUFFICIENT", "POINTS_TOO_LOW", "HOUSE_LIQUIDITY"].includes(err.code)) {
      json(res, 409, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Points redeem failed" });
  }
}

async function handleGrowthClaimReferralWithdrawBonus(req, res) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;
  try {
    const out = await withTransaction(async (conn) => {
      await expireReferralDepositBonusesWithConn(conn);
      const [[houseBonusPolicy]] = await conn.query(
        `SELECT bonus_wager_multiplier
         FROM house_state WHERE id = 1 FOR UPDATE`
      );
      const wagerMultiplier = Math.max(1, asNumber(houseBonusPolicy?.bonus_wager_multiplier, BONUS_WAGER_MULTIPLIER));

      const [claimRows] = await conn.query(
        `SELECT id, referred_user_id, deposit_ref_id, source_deposit_id, deposit_amount, bonus_amount
         FROM referral_deposit_bonus
         WHERE referrer_user_id = ? AND status = 'active'
         ORDER BY id ASC
         FOR UPDATE`,
        [auth.id]
      );
      const claimCount = Number(claimRows?.length || 0);
      const claimAmount = round2(claimRows.reduce((sum, row) => sum + asNumber(row.bonus_amount, 0), 0));
      if (claimCount <= 0 || claimAmount <= 0) {
        const err = new Error("No referral bonus available to claim yet.");
        err.code = "NO_BONUS";
        throw err;
      }

      let totalUnlockedNow = 0;
      let totalLockedNow = 0;
      for (const row of claimRows) {
        let sourceDepositId = Number(row.source_deposit_id || 0);
        if (!Number.isInteger(sourceDepositId) || sourceDepositId <= 0) {
          const [[depositRow]] = await conn.query(
            `SELECT id
             FROM payment_deposits
             WHERE merchant_reference = ?
             LIMIT 1
             FOR UPDATE`,
            [String(row.deposit_ref_id || "").slice(0, 64)]
          );
          sourceDepositId = Number(depositRow?.id || 0);
        }
        if (!Number.isInteger(sourceDepositId) || sourceDepositId <= 0) {
          const err = new Error("Source deposit not found for referral bonus claim");
          err.code = "SOURCE_DEPOSIT_NOT_FOUND";
          throw err;
        }

        const lockOut = await createDepositBonusLockWithConn(conn, {
          beneficiaryUserId: auth.id,
          sourceUserId: Number(row.referred_user_id || 0),
          sourceDepositId,
          sourceDepositRefId: String(row.deposit_ref_id || "").slice(0, 64),
          bonusAmount: asNumber(row.bonus_amount, 0),
          lockType: "referral_claim",
          wagerMultiplier,
          note: `Referral bonus claim locked from deposit ${String(row.deposit_ref_id || sourceDepositId)}`,
        });
        totalUnlockedNow = round2(totalUnlockedNow + asNumber(lockOut?.unlockedAmount, 0));
        totalLockedNow = round2(totalLockedNow + asNumber(lockOut?.lockedAmount, 0));
      }

      await conn.query(
        `UPDATE referral_deposit_bonus
         SET status = 'claimed', claimed_at = NOW(3)
         WHERE referrer_user_id = ? AND status = 'active'`,
        [auth.id]
      );

      const [[wallet]] = await conn.query(
        "SELECT bonus_balance, bonus_rollover_remaining FROM wallets WHERE user_id = ? FOR UPDATE",
        [auth.id]
      );
      if (!wallet) {
        const err = new Error("Wallet not found");
        err.code = "WALLET_NOT_FOUND";
        throw err;
      }

      const bonusLockedBalance = await getBonusLockOutstandingBalanceWithConn(conn, auth.id);
      const newBonusBalance = round2(asNumber(wallet.bonus_balance, 0));
      const newRollover = round2(asNumber(wallet.bonus_rollover_remaining, 0));

      await conn.query(
        `INSERT INTO growth_events (user_id, event_type, points, meta)
         VALUES (?, 'referral_deposit_bonus_claim', 0, ?)`,
        [
          auth.id,
          JSON.stringify({
            claimAmount,
            claimCount,
            wagerMultiplier,
            lockedAmount: totalLockedNow,
            unlockedImmediately: totalUnlockedNow,
            claimedAt: nowMs(),
          }).slice(0, 2000),
        ]
      );
      await insertUserNotificationWithConn(conn, {
        scope: "user",
        targetUserId: auth.id,
        title: "Referral bonus locked",
        message:
          `Claimed KES ${claimAmount.toFixed(2)} from ${claimCount} referral bonus entr${claimCount === 1 ? "y" : "ies"}. ` +
          `It is now locked and will unlock as the referred deposits are wagered.`,
      });

      const growth = await getGrowthProfilePayload(conn, auth.id);
      return {
        claimAmount,
        claimCount,
        bonusBalance: newBonusBalance,
        bonusRolloverRemaining: newRollover,
        bonusLockedBalance,
        growth,
      };
    });

    json(res, 200, {
      ok: true,
      claim: {
        amount: out.claimAmount,
        count: out.claimCount,
        growth: out.growth,
      },
      wallet: {
        bonusBalance: out.bonusBalance,
        bonusRolloverRemaining: out.bonusRolloverRemaining,
        bonusLockedBalance: out.bonusLockedBalance,
      },
      serverTime: nowMs(),
    });
  } catch (err) {
    if (err.code === "NO_BONUS") {
      json(res, 409, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Referral bonus claim failed" });
  }
}

async function handleGrowthClaimPromoterRewards(req, res) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;
  try {
    const out = await withTransaction(async (conn) => {
      await releasePromoterRewardsWithConn(conn, { notify: false, limit: 3000 });
      const growth = await getGrowthUserWithConn(conn, auth.id, { forUpdate: true });
      if (!growth) {
        const err = new Error("Growth profile unavailable");
        err.code = "GROWTH_MISSING";
        throw err;
      }
      if (Number(growth.promoter_enabled || 0) !== 1) {
        const err = new Error("Promoter profile is not active on this account.");
        err.code = "PROMOTER_DISABLED";
        throw err;
      }

      const [[wallet]] = await conn.query(
        "SELECT balance FROM wallets WHERE user_id = ? FOR UPDATE",
        [auth.id]
      );
      const [[house]] = await conn.query(
        `SELECT promoter_commission_pool, promoter_commission_paid_total,
                promoter_first_reward_rate, promoter_first_reward_max_deposits,
                promoter_standard_reward_rate, promoter_top_reward_rate, promoter_owner_min_share_rate,
                promoter_auto_tier_enabled, promoter_top_tier_min_referrals_30d, promoter_top_tier_min_volume_30d,
                promoter_top_tier_min_rewarded_deposits_30d, promoter_tier_review_interval_minutes,
                promoter_hold_minutes_standard, promoter_hold_minutes_top, promoter_claim_min_amount
         FROM house_state
         WHERE id = 1
         FOR UPDATE`
      );
      if (!wallet || !house) {
        const err = new Error("Wallet unavailable");
        err.code = "WALLET_MISSING";
        throw err;
      }
      const policy = getPromoterPolicyFromHouseRow(house || null);
      const [[claimRow]] = await conn.query(
        `SELECT COUNT(*) AS count, COALESCE(SUM(reward_amount),0) AS amount
         FROM promoter_deposit_rewards
         WHERE promoter_user_id = ?
           AND reward_status = 'claimable'
         FOR UPDATE`,
        [auth.id]
      );
      const claimCount = Number(claimRow?.count || 0);
      const claimAmount = round2(asNumber(claimRow?.amount, 0));
      if (claimCount <= 0 || claimAmount <= 0) {
        const err = new Error("No promoter commission is ready to claim yet.");
        err.code = "PROMOTER_NOTHING_TO_CLAIM";
        throw err;
      }
      const minAmount = round2(Math.max(0, policy.claimMinAmount));
      if (claimAmount < minAmount) {
        const err = new Error(`Minimum promoter claim is KES ${minAmount.toFixed(2)}.`);
        err.code = "PROMOTER_CLAIM_MIN";
        throw err;
      }

      const currentPool = round2(asNumber(house.promoter_commission_pool, 0));
      if (currentPool + 0.0001 < claimAmount) {
        const err = new Error("Promoter reserve is syncing. Try again shortly.");
        err.code = "PROMOTER_POOL_LOW";
        throw err;
      }

      const paidRefId = `promoter-claim-${auth.id}-${Date.now()}`.slice(0, 64);
      const now = new Date();
      await conn.query(
        `UPDATE promoter_deposit_rewards
         SET reward_status = 'paid',
             paid_at = ?,
             paid_ref_id = ?,
             note = CASE
               WHEN note IS NULL OR note = '' THEN 'Promoter claim settled'
               ELSE note
             END
         WHERE promoter_user_id = ?
           AND reward_status = 'claimable'`,
        [now, paidRefId, auth.id]
      );

      const newWalletBalance = round2(asNumber(wallet.balance, 0) + claimAmount);
      const newPoolBalance = round2(Math.max(0, currentPool - claimAmount));
      const newPaidTotal = round2(asNumber(house.promoter_commission_paid_total, 0) + claimAmount);
      await conn.query(
        "UPDATE wallets SET balance = ? WHERE user_id = ?",
        [newWalletBalance, auth.id]
      );
      await conn.query(
        `UPDATE growth_users
         SET promoter_claimed_total = promoter_claimed_total + ?,
             last_active_on = ?
         WHERE user_id = ?`,
        [claimAmount, todayYmd(), auth.id]
      );
      await conn.query(
        `UPDATE house_state
         SET promoter_commission_pool = ?,
             promoter_commission_paid_total = ?
         WHERE id = 1`,
        [newPoolBalance, newPaidTotal]
      );
      await conn.query(
        `INSERT INTO promoter_commission_ledger (direction, amount, balance_after, note)
         VALUES ('debit', ?, ?, ?)`,
        [claimAmount, newPoolBalance, `Promoter claim payout user ${auth.id}`]
      );
      await conn.query(
        `INSERT INTO wallet_ledger
         (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (?, 'user', 'credit', ?, ?, 'promoter_claim', ?, ?)`,
        [
          auth.id,
          claimAmount,
          newWalletBalance,
          paidRefId,
          `Promoter commission claimed (${claimCount} entr${claimCount === 1 ? "y" : "ies"})`,
        ]
      );
      await conn.query(
        `INSERT INTO growth_events (user_id, event_type, points, meta)
         VALUES (?, 'promoter_claim', 0, ?)`,
        [
          auth.id,
          JSON.stringify({
            amount: claimAmount,
            count: claimCount,
            paidRefId,
            at: now.getTime(),
          }).slice(0, 2000),
        ]
      );
      await insertUserNotificationWithConn(conn, {
        scope: "user",
        targetUserId: auth.id,
        title: "Promoter commission paid",
        message:
          `KES ${claimAmount.toFixed(2)} promoter commission from ${claimCount} entr${claimCount === 1 ? "y" : "ies"} ` +
          "has been credited to your cash balance.",
      });

      const growthOut = await getGrowthProfilePayload(conn, auth.id);
      return {
        amount: claimAmount,
        count: claimCount,
        minAmount,
        poolAfter: newPoolBalance,
        walletBalance: newWalletBalance,
        growth: growthOut,
      };
    });

    json(res, 200, {
      ok: true,
      claim: {
        amount: out.amount,
        count: out.count,
        minAmount: out.minAmount,
        growth: out.growth,
      },
      wallet: {
        balance: out.walletBalance,
      },
      promoterReserve: {
        poolBalance: out.poolAfter,
      },
      serverTime: nowMs(),
    });
  } catch (err) {
    if (
      err.code === "PROMOTER_NOTHING_TO_CLAIM"
      || err.code === "PROMOTER_CLAIM_MIN"
      || err.code === "PROMOTER_POOL_LOW"
      || err.code === "PROMOTER_DISABLED"
    ) {
      json(res, 409, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Promoter claim failed" });
  }
}

async function creditWalletDepositWithConn(conn, userId, amount, refId, note = "Deposit", opts = {}) {
  const uid = Number(userId);
  const depositAmount = round2(asNumber(amount, 0));
  const computedFees = computePesapalDepositFees(depositAmount);
  const rawDepositFees = opts.depositFees && typeof opts.depositFees === "object"
    ? opts.depositFees
    : computedFees;
  const depositFees = {
    grossAmount: round2(asNumber(rawDepositFees.grossAmount, computedFees.grossAmount)),
    providerFeeBase: round2(asNumber(rawDepositFees.providerFeeBase, computedFees.providerFeeBase)),
    providerFeeVat: round2(asNumber(rawDepositFees.providerFeeVat, computedFees.providerFeeVat)),
    providerFeeTotal: round2(asNumber(rawDepositFees.providerFeeTotal, computedFees.providerFeeTotal)),
    platformFeeTotal: round2(asNumber(rawDepositFees.platformFeeTotal, computedFees.platformFeeTotal)),
    promoterSharePool: round2(asNumber(rawDepositFees.promoterSharePool, computedFees.promoterSharePool)),
    ownerShareCandidate: round2(asNumber(rawDepositFees.ownerShareCandidate, computedFees.ownerShareCandidate)),
    houseServiceFeePortion: round2(asNumber(rawDepositFees.houseServiceFeePortion, computedFees.houseServiceFeePortion)),
    netCreditedToUser: round2(asNumber(rawDepositFees.netCreditedToUser, computedFees.netCreditedToUser)),
    netSettledToHouse: round2(asNumber(rawDepositFees.netSettledToHouse, computedFees.netSettledToHouse)),
    houseCreditAmount: round2(asNumber(rawDepositFees.houseCreditAmount, computedFees.houseCreditAmount)),
  };
  if (!Number.isInteger(uid) || uid <= 0 || !Number.isFinite(depositAmount) || depositAmount <= 0) {
    const err = new Error("Invalid deposit credit payload");
    err.code = "INVALID_DEPOSIT_CREDIT";
    throw err;
  }
  const safeRefId = String(refId || `dep-${uid}-${Date.now()}`).slice(0, 64);
  const sourceDepositId = Number(opts.sourceDepositId || 0);

  const [[wallet]] = await conn.query(
    "SELECT balance, bonus_balance, bonus_rollover_remaining FROM wallets WHERE user_id = ? FOR UPDATE",
    [uid]
  );
  if (!wallet) {
    const err = new Error("Wallet not found");
    err.code = "WALLET_NOT_FOUND";
    throw err;
  }
  const [[house]] = await conn.query(
    `SELECT bankroll, owner_income_balance, promoter_commission_pool,
            bonus_wager_multiplier,
            promoter_first_reward_rate, promoter_first_reward_max_deposits,
            promoter_standard_reward_rate, promoter_top_reward_rate, promoter_owner_min_share_rate,
            promoter_auto_tier_enabled, promoter_top_tier_min_referrals_30d, promoter_top_tier_min_volume_30d,
            promoter_top_tier_min_rewarded_deposits_30d, promoter_tier_review_interval_minutes,
            promoter_hold_minutes_standard, promoter_hold_minutes_top, promoter_claim_min_amount
     FROM house_state
     WHERE id = 1
     FOR UPDATE`
  );
  const promoterPolicy = getPromoterPolicyFromHouseRow(house || null);
  const bonusWagerMultiplier = Math.max(1, asNumber(house?.bonus_wager_multiplier, BONUS_WAGER_MULTIPLIER));
  const promoEffects = await applyPromoDepositBenefitsWithConn(
    conn,
    uid,
    depositAmount,
    safeRefId,
    {
      platformFeeTotal: depositFees.platformFeeTotal,
      promoterPolicy,
    }
  );
  const creditedAmount = round2(
    Math.max(
      0,
      Math.min(depositAmount, asNumber(opts.creditedAmount, depositFees.netCreditedToUser))
    )
  );
  const promoterReserveCredit = round2(Math.max(0, asNumber(promoEffects.promoterRewardCredit, 0)));
  const ownerShareCredit = round2(
    Math.max(0, Math.min(asNumber(promoEffects.ownerShareCredit, 0), asNumber(depositFees.platformFeeTotal, 0)))
  );
  const settledToHouse = round2(Math.max(0, asNumber(depositFees.netSettledToHouse, depositAmount)));
  const safeHouseCredit = round2(Math.max(0, Math.min(settledToHouse, settledToHouse - ownerShareCredit - promoterReserveCredit)));
  const promoBonusUserCredit = round2(Math.max(0, asNumber(promoEffects.promoBonusUserCredit, 0)));
  const newWalletBalance = round2(asNumber(wallet.balance) + creditedAmount);
  let newWalletBonusBalance = round2(asNumber(wallet.bonus_balance, 0));
  let newWalletBonusRollover = round2(asNumber(wallet.bonus_rollover_remaining, 0));
  const newHouseBankroll = round2(asNumber(house.bankroll) + safeHouseCredit);
  const newOwnerIncomeBalance = round2(asNumber(house.owner_income_balance, 0) + ownerShareCredit);
  const newPromoterCommissionPool = round2(asNumber(house.promoter_commission_pool, 0) + promoterReserveCredit);
  const providerFeeTotal = round2(asNumber(depositFees.providerFeeTotal, 0));
  const platformFeeTotal = round2(asNumber(depositFees.platformFeeTotal, 0));
  const creditNote = providerFeeTotal > 0 || platformFeeTotal > 0
    ? `${note} (gross ${depositAmount.toFixed(2)}, provider fee ${providerFeeTotal.toFixed(2)}, platform fee ${platformFeeTotal.toFixed(2)}, net ${creditedAmount.toFixed(2)})`
    : note;
  let newBonusLockedBalance = await getBonusLockOutstandingBalanceWithConn(conn, uid);

  await conn.query(
    "UPDATE wallets SET balance = ?, bonus_balance = ?, bonus_rollover_remaining = ? WHERE user_id = ?",
    [newWalletBalance, newWalletBonusBalance, newWalletBonusRollover, uid]
  );
  await conn.query(
    "UPDATE house_state SET bankroll = ?, owner_income_balance = ?, promoter_commission_pool = ? WHERE id = 1",
    [newHouseBankroll, newOwnerIncomeBalance, newPromoterCommissionPool]
  );
  await conn.query(
    `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
     VALUES (?, 'user', 'credit', ?, ?, 'deposit', ?, ?)`,
    [uid, creditedAmount, newWalletBalance, safeRefId, creditNote]
  );
  if (promoBonusUserCredit > 0) {
    const firstDepositBonusCampaignApplied = promoEffects.firstDepositBonusCampaignApplied === true;
    const firstDepositBonusRatePercent = round2(
      Math.max(0, asNumber(promoEffects.firstDepositBonusRatePercent, PROMO_FIRST_DEPOSIT_BONUS_RATE * 100))
    );
    const bonusLock = await createDepositBonusLockWithConn(conn, {
      beneficiaryUserId: uid,
      sourceUserId: uid,
      sourceDepositId,
      sourceDepositRefId: safeRefId,
      bonusAmount: promoBonusUserCredit,
      lockType: "promo_first_deposit",
      wagerMultiplier: bonusWagerMultiplier,
      note: `${firstDepositBonusCampaignApplied ? "First deposit bonus" : "Promo bonus on first deposit"} locked until you wager the deposited amount`,
    });
    if (bonusLock?.wallet) {
      newWalletBonusBalance = round2(asNumber(bonusLock.wallet.bonusBalance, newWalletBonusBalance));
      newWalletBonusRollover = round2(asNumber(bonusLock.wallet.bonusRolloverRemaining, newWalletBonusRollover));
    }
    newBonusLockedBalance = await getBonusLockOutstandingBalanceWithConn(conn, uid);
    await conn.query(
      `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
       VALUES (?, 'user', 'credit', ?, ?, 'promo_bonus', ?, ?)`,
      [
        uid,
        promoBonusUserCredit,
        newWalletBonusBalance,
        `promo-bonus-${safeRefId}`,
        `${firstDepositBonusCampaignApplied ? "First deposit bonus" : "Promo bonus on first deposit"} locked (+${firstDepositBonusRatePercent}%)`,
      ]
    );
    await insertUserNotificationWithConn(conn, {
      scope: "user",
      targetUserId: uid,
      title: firstDepositBonusCampaignApplied ? "First deposit bonus locked" : "Promo bonus locked",
      message:
        `Your first deposit bonus of KES ${promoBonusUserCredit.toFixed(2)} is now locked. ` +
        "It will unlock gradually as you wager the deposited amount.",
    });
  }
  await conn.query(
    `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
     VALUES (NULL, 'house', 'credit', ?, ?, 'deposit', ?, ?)`,
    [safeHouseCredit, newHouseBankroll, safeRefId, `Deposit by user ${uid}`]
  );
  if (ownerShareCredit > 0) {
    await conn.query(
      `INSERT INTO owner_income_ledger (direction, amount, balance_after, note)
       VALUES ('credit', ?, ?, ?)`,
      [
        ownerShareCredit,
        newOwnerIncomeBalance,
        `Deposit owner share ${safeRefId}`,
      ]
    );
  }
  if (promoterReserveCredit > 0) {
    await conn.query(
      `INSERT INTO promoter_commission_ledger (direction, amount, balance_after, note)
       VALUES ('credit', ?, ?, ?)`,
      [
        promoterReserveCredit,
        newPromoterCommissionPool,
        `Promoter reserve from deposit ${safeRefId}`,
      ]
    );
  }
  await insertUserNotificationWithConn(conn, {
    scope: "user",
    targetUserId: uid,
    title: "Deposit confirmed",
    message:
      `KES ${depositAmount.toFixed(2)} received. ` +
      `KES ${creditedAmount.toFixed(2)} added to cash balance after payment and platform fees.`,
  });

  let growth = null;
  let referralQualifiedAwarded = false;
  let referralDepositBonus = { accrued: false };
  try {
    await maybeAwardFirstDepositPointsWithConn(conn, uid, depositAmount);
    referralQualifiedAwarded = await maybeApplyReferralQualificationWithConn(conn, uid, depositAmount);
    referralDepositBonus = await maybeAccrueReferralDepositBonusWithConn(conn, uid, depositAmount, safeRefId, sourceDepositId || null);
    growth = await getGrowthProfilePayload(conn, uid);
  } catch {
    growth = null;
    referralQualifiedAwarded = false;
    referralDepositBonus = { accrued: false };
  }

  return {
    balance: newWalletBalance,
    bonusBalance: newWalletBonusBalance,
    bonusRolloverRemaining: newWalletBonusRollover,
    bonusLockedBalance: newBonusLockedBalance,
    creditedAmount,
    growth,
    referralQualifiedAwarded,
    referralDepositBonus,
    promo: {
      ownerShareCredit,
      promoterRewardCredit: round2(asNumber(promoEffects.promoterRewardCredit, 0)),
      promoterUserId: Number.isInteger(Number(promoEffects.promoterUserId))
        ? Number(promoEffects.promoterUserId)
        : null,
      promoterCode: promoEffects.promoterCode || null,
      promoterTier: normalizePromoterTier(promoEffects.promoterTier || "standard"),
      promoterRatePercent: round2(asNumber(promoEffects.promoterRatePercent, 0)),
      promoterRewardStatus: promoEffects.promoterRewardStatus || null,
      promoterHoldUntil: Number.isFinite(Number(promoEffects.promoterHoldUntil))
        ? Number(promoEffects.promoterHoldUntil)
        : null,
      promoterSequence: Number(promoEffects.promoterSequence || 0),
      promoBonusUserCredit,
      promoBonusApplied: promoBonusUserCredit > 0,
      firstDepositBonusCampaignApplied: promoEffects.firstDepositBonusCampaignApplied === true,
      firstDepositBonusRatePercent: round2(asNumber(promoEffects.firstDepositBonusRatePercent, 0)),
      promoterPoolBalance: newPromoterCommissionPool,
    },
    depositFees: {
      grossAmount: round2(asNumber(depositFees.grossAmount, depositAmount)),
      providerFeeBase: round2(asNumber(depositFees.providerFeeBase, 0)),
      providerFeeVat: round2(asNumber(depositFees.providerFeeVat, 0)),
      providerFeeTotal: round2(asNumber(depositFees.providerFeeTotal, 0)),
      platformFeeTotal: round2(asNumber(depositFees.platformFeeTotal, 0)),
      promoterSharePool: promoterReserveCredit,
      ownerShareCandidate: round2(asNumber(depositFees.platformFeeTotal, 0)),
      ownerShareApplied: ownerShareCredit,
      houseServiceFeePortion: round2(asNumber(depositFees.houseServiceFeePortion, 0)),
      netCreditedToUser: creditedAmount,
      netSettledToHouse: settledToHouse,
      houseCreditAmount: safeHouseCredit,
    },
  };
}

async function createPesapalDepositOrder(req, authUser, amount) {
  if (!isPesapalConfigured()) {
    const err = new Error("PesaPal is not configured");
    err.code = "PESAPAL_CONFIG";
    throw err;
  }
  const callbackUrl = resolvePesapalCallbackUrl(req);
  if (!callbackUrl) {
    const err = new Error("Unable to resolve payment callback URL");
    err.code = "PESAPAL_CONFIG";
    throw err;
  }
  const notificationId = await getPesapalNotificationId(req);
  const merchantReference = generatePesapalMerchantReference(authUser.id);
  const normalizedPhone = normalizePhone(authUser.phone);
  const payload = {
    id: merchantReference,
    currency: PESAPAL_CURRENCY,
    amount: round2(amount),
    description: "CrashLift wallet top-up",
    callback_url: callbackUrl,
    notification_id: notificationId,
    billing_address: {
      email_address: `user${Number(authUser.id)}@crashlift.local`,
      phone_number: normalizedPhone || authUser.phone || "",
      country_code: "KE",
      first_name: "CrashLift",
      middle_name: "",
      last_name: `U${Number(authUser.id)}`,
      line_1: "Nairobi",
      line_2: "",
      city: "Nairobi",
      state: "Nairobi",
      postal_code: "00100",
      zip_code: "00100",
    },
  };

  const out = await pesapalApi("/api/Transactions/SubmitOrderRequest", {
    method: "POST",
    body: payload,
  });
  const redirectUrl = String(out?.redirect_url || out?.redirectUrl || "").trim();
  const orderTrackingId = String(out?.order_tracking_id || out?.orderTrackingId || "").trim();
  if (!redirectUrl || !orderTrackingId) {
    const err = new Error("PesaPal order request failed");
    err.code = "PESAPAL_ORDER";
    throw err;
  }

  await pool.query(
    `INSERT INTO payment_deposits
     (user_id, provider, merchant_reference, order_tracking_id, amount, currency, status, redirect_url)
     VALUES (?, 'pesapal', ?, ?, ?, ?, 'PENDING', ?)`,
    [authUser.id, merchantReference, orderTrackingId, round2(amount), PESAPAL_CURRENCY, redirectUrl]
  );

  return {
    provider: "pesapal",
    merchantReference,
    orderTrackingId,
    redirectUrl,
    amount: round2(amount),
    currency: PESAPAL_CURRENCY,
    status: "PENDING",
    feeEstimate: computePesapalDepositFees(amount),
  };
}

async function createIntaSendDepositOrder(req, authUser, amount) {
  if (!isIntaSendDepositConfigured()) {
    const err = new Error("IntaSend is not configured");
    err.code = "INTASEND_CONFIG";
    throw err;
  }
  const phone = normalizePhone(authUser.phone);
  if (!phone) {
    const err = new Error("Account phone number is invalid for deposit");
    err.code = "INTASEND_PHONE";
    throw err;
  }

  const merchantReference = generatePesapalMerchantReference(authUser.id);
  const payload = {
    amount: round2(amount),
    currency: PESAPAL_CURRENCY,
    email: `user${Number(authUser.id)}@crashlift.local`,
    phone_number: phone,
    api_ref: merchantReference,
    narrative: "CrashLift wallet top-up",
  };
  if (INTASEND_WALLET_ID) {
    payload.wallet_id = INTASEND_WALLET_ID;
  }

  const out = await intasendCollectionRequest("/api/v1/payment/mpesa-stk-push/", payload);
  const invoiceId = extractIntaSendInvoiceId(out);
  if (!invoiceId) {
    const err = new Error("IntaSend deposit request did not return an invoice id");
    err.code = "INTASEND_ORDER";
    throw err;
  }

  const stateText = String(
    out?.invoice?.state
    || out?.state
    || out?.status
    || "PENDING"
  ).trim();
  const status = normalizeIntaSendDepositStatus(stateText);
  const checkoutUrl = String(out?.url || out?.invoice?.url || out?.invoice?.host || "").trim() || null;

  await pool.query(
    `INSERT INTO payment_deposits
     (user_id, provider, merchant_reference, order_tracking_id, amount, currency, status, redirect_url, payment_status_description)
     VALUES (?, 'intasend', ?, ?, ?, ?, ?, ?, ?)`,
    [authUser.id, merchantReference, invoiceId, round2(amount), PESAPAL_CURRENCY, status, checkoutUrl, stateText || null]
  );

  return {
    provider: "intasend",
    merchantReference,
    invoiceId,
    orderTrackingId: invoiceId,
    redirectUrl: checkoutUrl,
    amount: round2(amount),
    currency: PESAPAL_CURRENCY,
    status,
    feeEstimate: computeIntaSendDepositFees(amount),
  };
}

async function syncPesapalDepositByIdentifiers(input = {}, opts = {}) {
  const givenTrackingId = String(input.orderTrackingId || "").trim();
  const givenReference = String(input.merchantReference || "").trim();
  const requireUserId = Number(opts.requireUserId || 0);
  const trigger = String(opts.trigger || "manual");
  if (!givenTrackingId && !givenReference) {
    const err = new Error("Missing payment identifier");
    err.code = "PESAPAL_IDENTIFIER";
    throw err;
  }

  let query = `SELECT * FROM payment_deposits WHERE `;
  const params = [];
  if (givenTrackingId) {
    query += "order_tracking_id = ?";
    params.push(givenTrackingId);
  } else {
    query += "merchant_reference = ?";
    params.push(givenReference);
  }
  if (Number.isInteger(requireUserId) && requireUserId > 0) {
    query += " AND user_id = ?";
    params.push(requireUserId);
  }
  query += " LIMIT 1";

  const [rows] = await pool.query(query, params);
  if (!rows.length) {
    const err = new Error("Deposit request not found");
    err.code = "DEPOSIT_NOT_FOUND";
    throw err;
  }
  const row = rows[0];
  const orderTrackingId = String(givenTrackingId || row.order_tracking_id || "").trim();
  if (!orderTrackingId) {
    return {
      id: Number(row.id),
      userId: Number(row.user_id),
      merchantReference: String(row.merchant_reference || ""),
      orderTrackingId: "",
      status: String(row.status || "PENDING"),
      wallet: null,
    };
  }

  const statusOut = await pesapalApi(
    `/api/Transactions/GetTransactionStatus?orderTrackingId=${encodeURIComponent(orderTrackingId)}`
  );
  const paymentStatusDescription = String(
    statusOut?.payment_status_description || statusOut?.status || statusOut?.payment_status || "PENDING"
  ).trim();
  const normalizedStatus = normalizePesapalStatus(paymentStatusDescription);
  const confirmationCode = String(statusOut?.confirmation_code || statusOut?.confirmationCode || "").trim() || null;
  const paymentMethod = String(statusOut?.payment_method || statusOut?.paymentMethod || "").trim() || null;
  const paidAmount = Number(statusOut?.amount ?? statusOut?.paid_amount ?? row.amount);
  const paidAmountRounded = Number.isFinite(paidAmount) ? round2(paidAmount) : round2(asNumber(row.amount, 0));

  const out = await withTransaction(async (conn) => {
    const [[dep]] = await conn.query("SELECT * FROM payment_deposits WHERE id = ? FOR UPDATE", [row.id]);
    if (!dep) {
      const err = new Error("Deposit request not found");
      err.code = "DEPOSIT_NOT_FOUND";
      throw err;
    }

    let statusToStore = normalizedStatus;
    if (dep.credited_at) statusToStore = "COMPLETED";
    await conn.query(
      `UPDATE payment_deposits
       SET order_tracking_id = COALESCE(?, order_tracking_id),
           status = ?,
           payment_status_description = ?,
           confirmation_code = ?,
           payment_method = ?,
           paid_amount = ?
       WHERE id = ?`,
      [orderTrackingId || null, statusToStore, paymentStatusDescription || null, confirmationCode, paymentMethod, paidAmountRounded, dep.id]
    );

    let wallet = null;
    let credited = false;
    if (!dep.credited_at && statusToStore === "COMPLETED") {
      const depositFees = computePesapalDepositFees(asNumber(dep.amount, 0));
      wallet = await creditWalletDepositWithConn(
        conn,
        Number(dep.user_id),
        asNumber(dep.amount, 0),
        String(dep.merchant_reference || `dep-${dep.user_id}-${dep.id}`),
        "Pesapal deposit",
        {
          sourceDepositId: dep.id,
          houseCreditAmount: depositFees.netSettledToHouse,
          depositFees,
        }
      );
      await conn.query(
        "UPDATE payment_deposits SET credited_at = ?, status = 'COMPLETED' WHERE id = ?",
        [new Date(), dep.id]
      );
      credited = true;
    }

    return {
      id: Number(dep.id),
      userId: Number(dep.user_id),
      merchantReference: String(dep.merchant_reference || ""),
      orderTrackingId: String(orderTrackingId || dep.order_tracking_id || ""),
      status: statusToStore,
      paymentStatusDescription,
      confirmationCode,
      paymentMethod,
      paidAmount: paidAmountRounded,
      credited,
      wallet,
      trigger,
    };
  });

  if (out.credited) {
    logMoneyEvent("deposit_credited", {
      userId: out.userId,
      merchantReference: out.merchantReference,
      orderTrackingId: out.orderTrackingId,
      paidAmount: out.paidAmount,
      trigger,
    });
  }

  return out;
}

async function syncIntaSendDepositByIdentifiers(input = {}, opts = {}) {
  const givenInvoiceId = String(input.invoiceId || input.orderTrackingId || "").trim();
  const givenReference = String(input.merchantReference || "").trim();
  const requireUserId = Number(opts.requireUserId || 0);
  const trigger = String(opts.trigger || "manual");
  if (!givenInvoiceId && !givenReference) {
    const err = new Error("Missing payment identifier");
    err.code = "INTASEND_IDENTIFIER";
    throw err;
  }

  let query = `SELECT * FROM payment_deposits WHERE provider = 'intasend' AND `;
  const params = [];
  if (givenInvoiceId) {
    query += "order_tracking_id = ?";
    params.push(givenInvoiceId);
  } else {
    query += "merchant_reference = ?";
    params.push(givenReference);
  }
  if (Number.isInteger(requireUserId) && requireUserId > 0) {
    query += " AND user_id = ?";
    params.push(requireUserId);
  }
  query += " LIMIT 1";

  const [rows] = await pool.query(query, params);
  if (!rows.length) {
    const err = new Error("Deposit request not found");
    err.code = "DEPOSIT_NOT_FOUND";
    throw err;
  }

  const row = rows[0];
  const invoiceId = String(givenInvoiceId || row.order_tracking_id || "").trim();
  if (!invoiceId) {
    return {
      id: Number(row.id),
      userId: Number(row.user_id),
      merchantReference: String(row.merchant_reference || ""),
      orderTrackingId: "",
      invoiceId: "",
      status: String(row.status || "PENDING"),
      wallet: null,
    };
  }

  const statusOut = await intasendCollectionRequest("/api/v1/payment/status/", { invoice_id: invoiceId });
  const invoice = statusOut?.invoice && typeof statusOut.invoice === "object" ? statusOut.invoice : statusOut;
  const paymentState = String(
    invoice?.state
    || invoice?.status
    || statusOut?.state
    || statusOut?.status
    || "PENDING"
  ).trim();
  const failureReason = String(
    invoice?.failed_reason
    || invoice?.failure_reason
    || statusOut?.detail
    || statusOut?.message
    || ""
  ).trim();
  const paymentMethod = String(
    invoice?.provider
    || invoice?.method
    || statusOut?.provider
    || "intasend"
  ).trim() || null;
  const grossAmount = round2(asNumber(invoice?.value ?? invoice?.amount ?? row.amount, asNumber(row.amount, 0)));
  const providerFeeTotal = round2(asNumber(invoice?.charges ?? statusOut?.charges ?? 0, 0));
  const statusToStore = normalizeIntaSendDepositStatus(paymentState);
  const paymentStatusDescription = failureReason || paymentState || statusToStore;

  const out = await withTransaction(async (conn) => {
    const [[dep]] = await conn.query("SELECT * FROM payment_deposits WHERE id = ? FOR UPDATE", [row.id]);
    if (!dep) {
      const err = new Error("Deposit request not found");
      err.code = "DEPOSIT_NOT_FOUND";
      throw err;
    }

    let resolvedStatus = statusToStore;
    if (dep.credited_at) resolvedStatus = "COMPLETED";
    await conn.query(
      `UPDATE payment_deposits
       SET order_tracking_id = COALESCE(?, order_tracking_id),
           status = ?,
           payment_status_description = ?,
           payment_method = ?,
           paid_amount = ?
       WHERE id = ?`,
      [invoiceId || null, resolvedStatus, paymentStatusDescription || null, paymentMethod, grossAmount, dep.id]
    );

    let wallet = null;
    let credited = false;
    if (!dep.credited_at && resolvedStatus === "COMPLETED") {
      const depositFees = computeIntaSendDepositFees(asNumber(dep.amount, 0), providerFeeTotal);
      wallet = await creditWalletDepositWithConn(
        conn,
        Number(dep.user_id),
        asNumber(dep.amount, 0),
        String(dep.merchant_reference || `dep-${dep.user_id}-${dep.id}`),
        "IntaSend deposit",
        {
          sourceDepositId: dep.id,
          houseCreditAmount: depositFees.netSettledToHouse,
          depositFees,
        }
      );
      await conn.query(
        "UPDATE payment_deposits SET credited_at = ?, status = 'COMPLETED' WHERE id = ?",
        [new Date(), dep.id]
      );
      credited = true;
    }

    return {
      id: Number(dep.id),
      userId: Number(dep.user_id),
      merchantReference: String(dep.merchant_reference || ""),
      orderTrackingId: invoiceId,
      invoiceId,
      status: resolvedStatus,
      paymentStatusDescription,
      paymentMethod,
      paidAmount: grossAmount,
      credited,
      wallet,
      trigger,
    };
  });

  if (out.credited) {
    logMoneyEvent("deposit_credited", {
      userId: out.userId,
      merchantReference: out.merchantReference,
      orderTrackingId: out.orderTrackingId,
      paidAmount: out.paidAmount,
      trigger,
    });
  }

  return out;
}

function sendPesapalCallbackHtml(res, message) {
  const body = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CrashLift Payment</title></head><body style="font-family:system-ui,Segoe UI,Roboto,Arial,sans-serif;background:#061426;color:#d8e6ff;padding:28px"><h2 style="margin:0 0 10px">Payment Update</h2><p style="margin:0 0 8px">${String(message || "Payment processing complete.")}</p><p style="opacity:.82;margin:0">You can return to CrashLift now.</p></body></html>`;
  res.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
  });
  res.end(body);
}

async function handleWalletDeposit(req, res) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;
  const depositLockKey = `u:${auth.id}`;
  if (activeDepositRequests.has(depositLockKey)) {
    json(res, 429, { error: "Deposit request already in progress" });
    return;
  }
  activeDepositRequests.add(depositLockKey);

  try {
    const body = await readJsonBody(req);
    const amount = round2(Number(body.amount));
    if (!Number.isFinite(amount) || amount < MIN_DEPOSIT_KES) {
      json(res, 400, { error: `Minimum deposit is KES ${MIN_DEPOSIT_KES}` });
      return;
    }
    if (amount > MAX_DEPOSIT_KES) {
      json(res, 400, { error: `Maximum deposit is KES ${MAX_DEPOSIT_KES}` });
      return;
    }

    if (isIntaSendDepositConfigured()) {
      const hydrated = await getAuthUserWithWallet(auth.id);
      if (!hydrated) {
        json(res, 404, { error: "Account not found" });
        return;
      }
      const payment = await createIntaSendDepositOrder(req, hydrated, amount);
      json(res, 200, {
        ok: true,
        payment,
        fees: payment.feeEstimate || computeIntaSendDepositFees(amount),
        note: "Confirm the M-Pesa prompt on your phone. Wallet will credit after provider confirmation.",
      });
      logMoneyEvent("deposit_order_created", {
        userId: auth.id,
        merchantReference: payment.merchantReference,
        orderTrackingId: payment.orderTrackingId || payment.invoiceId || null,
        grossAmount: amount,
        provider: "intasend",
      });
      return;
    }

    if (!isPesapalConfigured()) {
      logMoneyEvent("deposit_request_rejected", {
        userId: auth.id,
        grossAmount: amount,
        reason: "provider_not_configured",
      });
      json(res, 503, {
        error: "Deposits are temporarily unavailable. Payment provider is not configured. No balance was changed.",
      });
      return;
    }

    const hydrated = await getAuthUserWithWallet(auth.id);
    if (!hydrated) {
      json(res, 404, { error: "Account not found" });
      return;
    }
    const payment = await createPesapalDepositOrder(req, hydrated, amount);
    json(res, 200, {
      ok: true,
      payment,
      fees: payment.feeEstimate || computePesapalDepositFees(amount),
      note: "Open the redirect URL to complete payment. Wallet will credit after provider confirmation.",
    });
    logMoneyEvent("deposit_order_created", {
      userId: auth.id,
      merchantReference: payment.merchantReference,
      orderTrackingId: payment.orderTrackingId,
      grossAmount: amount,
    });
  } catch (err) {
    if (err.code === "INTASEND_CONFIG") {
      json(res, 503, { error: "Payment provider not fully configured. Please try again later." });
      return;
    }
    if (err.code === "INTASEND_PHONE") {
      json(res, 400, { error: err.message || "Account phone number is invalid for deposit" });
      return;
    }
    if (err.code === "PESAPAL_CONFIG") {
      json(res, 503, { error: "Payment provider not fully configured. Set callback/IPN and try again." });
      return;
    }
    if (err.code && String(err.code).startsWith("INTASEND")) {
      json(res, 502, { error: err.message || "Payment provider unavailable" });
      return;
    }
    if (err.code && String(err.code).startsWith("PESAPAL")) {
      json(res, 502, { error: err.message || "Payment provider unavailable" });
      return;
    }
    json(res, 400, { error: err.message || "Deposit failed" });
  } finally {
    activeDepositRequests.delete(depositLockKey);
  }
}

async function handleWalletDepositStatus(req, res, urlObj) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;

  try {
    const invoiceId = String(urlObj.searchParams.get("invoiceId") || "").trim();
    const merchantReference = String(
      urlObj.searchParams.get("merchantReference")
      || urlObj.searchParams.get("invoiceId")
      || urlObj.searchParams.get("reference")
      || ""
    ).trim();
    let row = null;
    if (invoiceId) {
      const [rows] = await pool.query(
        "SELECT * FROM payment_deposits WHERE user_id = ? AND (order_tracking_id = ? OR merchant_reference = ?) ORDER BY id DESC LIMIT 1",
        [auth.id, invoiceId, invoiceId]
      );
      row = rows[0] || null;
    } else if (merchantReference) {
      const [rows] = await pool.query(
        "SELECT * FROM payment_deposits WHERE user_id = ? AND merchant_reference = ? LIMIT 1",
        [auth.id, merchantReference]
      );
      row = rows[0] || null;
    } else {
      const [rows] = await pool.query(
        "SELECT * FROM payment_deposits WHERE user_id = ? ORDER BY id DESC LIMIT 1",
        [auth.id]
      );
      row = rows[0] || null;
    }
    if (!row) {
      json(res, 404, { error: "No deposit request found" });
      return;
    }

    const provider = String(row.provider || "").trim().toLowerCase();
    const providerConfigured = provider === "intasend"
      ? isIntaSendDepositConfigured()
      : isPesapalConfigured();
    let synced = null;
    if (providerConfigured) {
      try {
        synced = provider === "intasend"
          ? await syncIntaSendDepositByIdentifiers(
            {
              invoiceId: invoiceId || row.order_tracking_id,
              merchantReference: row.merchant_reference,
            },
            { requireUserId: auth.id, trigger: "status" }
          )
          : await syncPesapalDepositByIdentifiers(
            {
              orderTrackingId: row.order_tracking_id,
              merchantReference: row.merchant_reference,
            },
            { requireUserId: auth.id, trigger: "status" }
          );
      } catch (err) {
        if (
          err.code !== "PESAPAL_HTTP"
          && err.code !== "PESAPAL_TIMEOUT"
          && err.code !== "INTASEND_HTTP"
          && err.code !== "INTASEND_TIMEOUT"
        ) {
          throw err;
        }
      }
    }

    const [latestRows] = await pool.query(
      "SELECT * FROM payment_deposits WHERE id = ? LIMIT 1",
      [row.id]
    );
    const latest = latestRows[0] || row;
    const feeBreakdown = String(latest.provider || "").trim().toLowerCase() === "intasend"
      ? computeIntaSendDepositFees(asNumber(latest.amount, 0))
      : computePesapalDepositFees(asNumber(latest.amount, 0));
    let wallet = synced?.wallet || null;
    if (!wallet && String(latest.status || "").toUpperCase() === "COMPLETED") {
      const hydrated = await getAuthUserWithWallet(auth.id);
      if (hydrated) {
        wallet = {
          balance: round2(asNumber(hydrated.balance, 0)),
          bonusBalance: round2(asNumber(hydrated.bonus_balance, 0)),
          bonusRolloverRemaining: round2(asNumber(hydrated.bonus_rollover_remaining, 0)),
          bonusLockedBalance: round2(asNumber(hydrated.bonus_locked_balance, 0)),
        };
      }
    }
    json(res, 200, {
      ok: true,
      deposit: {
        merchantReference: String(latest.merchant_reference || ""),
        orderTrackingId: String(latest.order_tracking_id || ""),
        invoiceId: String(latest.order_tracking_id || ""),
        amount: round2(asNumber(latest.amount, 0)),
        currency: String(latest.currency || PESAPAL_CURRENCY),
        status: String(latest.status || "PENDING"),
        paymentStatusDescription: String(latest.payment_status_description || ""),
        confirmationCode: latest.confirmation_code ? String(latest.confirmation_code) : null,
        feeBreakdown,
        creditedAmount: round2(asNumber(feeBreakdown.netCreditedToUser, 0)),
      },
      wallet,
      providerUnavailable: !providerConfigured,
      serverTime: nowMs(),
    });
  } catch (err) {
    json(res, 400, { error: err.message || "Unable to fetch deposit status" });
  }
}

async function handlePesapalCallback(req, res, urlObj) {
  if (!isPesapalConfigured()) {
    sendPesapalCallbackHtml(res, "Payment callback received. Provider is not configured on this server.");
    return;
  }
  try {
    const params = Object.fromEntries(urlObj.searchParams.entries());
    const { orderTrackingId, merchantReference } = extractPesapalOrderIdentifiers(params);
    if (!orderTrackingId && !merchantReference) {
      sendPesapalCallbackHtml(res, "Payment callback received but no transaction reference was provided.");
      return;
    }
    await syncPesapalDepositByIdentifiers({ orderTrackingId, merchantReference }, { trigger: "callback" });
    sendPesapalCallbackHtml(res, "Payment update received. Return to CrashLift to view your wallet.");
  } catch (err) {
    console.error("PesaPal callback sync error:", err);
    sendPesapalCallbackHtml(res, "Payment update received. If wallet has not updated yet, refresh in a few seconds.");
  }
}

async function handlePesapalIpn(req, res, urlObj) {
  if (!isPesapalConfigured()) {
    json(res, 200, { ok: true, ignored: true });
    return;
  }
  try {
    let payload = Object.fromEntries(urlObj.searchParams.entries());
    if (req.method === "POST") {
      try {
        const body = await readJsonBody(req);
        payload = { ...payload, ...(body || {}) };
      } catch {
        // keep GET/query fallback
      }
    }
    const { orderTrackingId, merchantReference } = extractPesapalOrderIdentifiers(payload);
    if (!orderTrackingId && !merchantReference) {
      json(res, 400, { error: "Missing order identifier" });
      return;
    }
    await syncPesapalDepositByIdentifiers(
      { orderTrackingId, merchantReference },
      { trigger: "ipn" }
    );
    json(res, 200, {
      ok: true,
      orderTrackingId: orderTrackingId || null,
      merchantReference: merchantReference || null,
    });
  } catch (err) {
    console.error("PesaPal IPN sync error:", err);
    json(res, 200, { ok: false, error: err.message || "Sync failed" });
  }
}

async function maybeSyncPendingDeposits() {
  if (!isPesapalConfigured() && !isIntaSendDepositConfigured()) {
    return { processed: 0, skipped: true, reason: "payment_provider_not_configured" };
  }
  if (pendingDepositMaintenanceBusy) return { processed: 0, skipped: true, reason: "busy" };
  pendingDepositMaintenanceBusy = true;
  try {
    const [rows] = await pool.query(
      `SELECT id, user_id, provider, merchant_reference, order_tracking_id
       FROM payment_deposits
       WHERE status = 'PENDING'
       ORDER BY id ASC
       LIMIT ?`,
      [PENDING_DEPOSIT_SYNC_LIMIT]
    );
    let processed = 0;
    for (const row of rows) {
      try {
        if (String(row.provider || "").trim().toLowerCase() === "intasend") {
          await syncIntaSendDepositByIdentifiers(
            {
              invoiceId: row.order_tracking_id,
              merchantReference: row.merchant_reference,
            },
            {
              requireUserId: Number(row.user_id),
              trigger: "auto_pending",
            }
          );
        } else {
          await syncPesapalDepositByIdentifiers(
            {
              orderTrackingId: row.order_tracking_id,
              merchantReference: row.merchant_reference,
            },
            {
              requireUserId: Number(row.user_id),
              trigger: "auto_pending",
            }
          );
        }
        processed += 1;
      } catch (err) {
        console.error("Pending deposit sync failed:", err?.message || err);
      }
    }
    return { processed };
  } finally {
    pendingDepositMaintenanceBusy = false;
  }
}

async function repairOrphanWalletBalances() {
  if (orphanWalletRepairBusy) return { repaired: 0, skipped: true, reason: "busy" };
  orphanWalletRepairBusy = true;
  try {
    const [rows] = await pool.query(
      `SELECT
         u.id,
         u.phone,
         COALESCE(w.balance, 0) AS balance,
         COALESCE(w.bonus_balance, 0) AS bonus_balance,
         COALESCE(w.bonus_rollover_remaining, 0) AS bonus_rollover_remaining
       FROM wallets w
       JOIN users u ON u.id = w.user_id
       LEFT JOIN wallet_ledger l ON l.user_id = w.user_id
       WHERE COALESCE(w.balance, 0) > 0
          OR COALESCE(w.bonus_balance, 0) > 0
          OR COALESCE(w.bonus_rollover_remaining, 0) > 0
       GROUP BY u.id, u.phone, w.balance, w.bonus_balance, w.bonus_rollover_remaining
       HAVING COUNT(l.id) = 0
       ORDER BY u.id ASC
       LIMIT 100`
    );
    if (!rows.length) return { repaired: 0 };

    const repaired = [];
    await withTransaction(async (conn) => {
      for (const row of rows) {
        const userId = Number(row.id);
        if (!Number.isInteger(userId) || userId <= 0) continue;
        const [[wallet]] = await conn.query(
          "SELECT balance, bonus_balance, bonus_rollover_remaining FROM wallets WHERE user_id = ? FOR UPDATE",
          [userId]
        );
        if (!wallet) continue;
        const [[ledgerCountRow]] = await conn.query(
          "SELECT COUNT(*) AS count FROM wallet_ledger WHERE user_id = ? FOR UPDATE",
          [userId]
        );
        const ledgerCount = Number(ledgerCountRow?.count || 0);
        const cashBalance = round2(asNumber(wallet.balance, 0));
        const bonusBalance = round2(asNumber(wallet.bonus_balance, 0));
        const rollover = round2(asNumber(wallet.bonus_rollover_remaining, 0));
        if (ledgerCount > 0 || (cashBalance <= 0 && bonusBalance <= 0 && rollover <= 0)) continue;

        await conn.query(
          "UPDATE wallets SET balance = 0, bonus_balance = 0, bonus_rollover_remaining = 0 WHERE user_id = ?",
          [userId]
        );

        const refBase = `integrity-${userId}-${Date.now()}`;
        if (cashBalance > 0) {
          await conn.query(
            `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
             VALUES (?, 'admin', 'debit', ?, 0, 'integrity_repair', ?, ?)`,
            [userId, cashBalance, `${refBase}-cash`, "Removed orphan cash balance with no supporting ledger entries"]
          );
        }
        if (bonusBalance > 0) {
          await conn.query(
            `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
             VALUES (?, 'admin', 'debit', ?, 0, 'integrity_repair', ?, ?)`,
            [userId, bonusBalance, `${refBase}-bonus`, "Removed orphan bonus balance with no supporting ledger entries"]
          );
        }

        repaired.push({
          userId,
          phone: String(row.phone || ""),
          cashBalance,
          bonusBalance,
          rollover,
        });
      }
    });

    for (const row of repaired) {
      await insertAdminAudit({
        actor: "system:integrity",
        action: "wallet.orphan_balance.reset",
        targetType: "user",
        targetId: row.userId,
        details: row,
      });
    }

    return {
      repaired: repaired.length,
      users: repaired,
    };
  } finally {
    orphanWalletRepairBusy = false;
  }
}

async function handleWalletWithdraw(req, res) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;
  if (!enforceUserActionGuard(res, auth.id, "withdraw")) return;
  const withdrawLockKey = `u:${auth.id}`;
  if (activeWithdrawRequests.has(withdrawLockKey)) {
    json(res, 429, { error: "Withdrawal request already in progress" });
    return;
  }
  activeWithdrawRequests.add(withdrawLockKey);

  try {
    const body = await readJsonBody(req);
    const amount = round2(Number(body.amount));
    const phone = normalizePhone(auth.phone);

    if (!Number.isFinite(amount) || amount < MIN_WITHDRAW_KES) {
      json(res, 400, { error: `Minimum withdrawal is KES ${MIN_WITHDRAW_KES}` });
      return;
    }
    if (!phone) {
      json(res, 400, { error: "Account phone number is invalid for withdrawal" });
      return;
    }

    const costs = computeWithdrawalCostBreakdown(amount);
    const tax = costs.tax;
    const netAmount = costs.netAmount;
    const b2cFee = costs.b2cFee;
    const providerFee = costs.providerFee;
    const adminSurplus = costs.adminSurplus;

    const out = await withTransaction(async (conn) => {
      const [pendingRows] = await conn.query(
        `SELECT id, public_ref, status
         FROM withdrawal_requests
         WHERE user_id = ? AND status IN ('queued', 'processing')
           AND COALESCE(request_source, 'user_wallet') = 'user_wallet'
         ORDER BY id DESC
         LIMIT 1
         FOR UPDATE`,
        [auth.id]
      );
      if (pendingRows.length) {
        const err = new Error("A withdrawal is already being processed for this account");
        err.code = "WITHDRAWAL_PENDING";
        err.pendingRequestId = Number(pendingRows[0].id || 0) || null;
        err.pendingPublicRef = String(pendingRows[0].public_ref || "").trim() || null;
        throw err;
      }

      const [[wallet]] = await conn.query(
        "SELECT balance, bonus_balance, bonus_rollover_remaining FROM wallets WHERE user_id = ? FOR UPDATE",
        [auth.id]
      );
      if (!wallet) {
        const err = new Error("Wallet not found");
        err.code = "WALLET_NOT_FOUND";
        throw err;
      }
      const current = asNumber(wallet.balance);
      if (current < amount) {
        const err = new Error("Insufficient balance");
        err.code = "INSUFFICIENT_BALANCE";
        throw err;
      }

      const [[house]] = await conn.query(
        "SELECT bankroll, owner_income_balance FROM house_state WHERE id = 1 FOR UPDATE"
      );
      const currentHouse = asNumber(house.bankroll);
      const houseDeductionNow = round2(costs.totalPlatformCost);

      if (currentHouse < houseDeductionNow) {
        const err = new Error("House liquidity unavailable");
        err.code = "HOUSE_LIQUIDITY";
        throw err;
      }

      const newWalletBalance = round2(current - amount);
      const newHouseBankroll = round2(currentHouse - houseDeductionNow);
      const oldOwnerIncomeBalance = round2(asNumber(house.owner_income_balance, 0));
      const newOwnerIncomeBalance = round2(oldOwnerIncomeBalance + adminSurplus);
      const publicRef = await allocateUniqueWithdrawalRefWithConn(conn);

      await conn.query("UPDATE wallets SET balance = ? WHERE user_id = ?", [newWalletBalance, auth.id]);
      await conn.query(
        "UPDATE house_state SET bankroll = ?, owner_income_balance = ? WHERE id = 1",
        [newHouseBankroll, newOwnerIncomeBalance]
      );

      const refId = `wd-${auth.id}-${Date.now()}`;
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (?, 'user', 'debit', ?, ?, 'withdraw', ?, ?)`,
        [auth.id, amount, newWalletBalance, refId, `To ${phone}; tax ${tax}; b2c ${b2cFee}; provider ${providerFee}; owner ${adminSurplus}`]
      );
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (NULL, 'house', 'debit', ?, ?, 'withdraw', ?, ?)`,
        [round2(costs.totalPlatformCost), newHouseBankroll, refId, `Withdrawal by user ${auth.id} (net+b2c+provider)`]
      );
      if (adminSurplus > 0) {
        await conn.query(
          `INSERT INTO owner_income_ledger (direction, amount, balance_after, note)
           VALUES ('credit', ?, ?, ?)`,
          [
            adminSurplus,
            newOwnerIncomeBalance,
            `Withdrawal owner fee ${refId}`,
          ]
        );
      }
      const [withdrawReq] = await conn.query(
        `INSERT INTO withdrawal_requests
         (user_id, phone, amount, tax, net_amount, b2c_fee, provider_fee, total_platform_cost, admin_surplus, public_ref, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'queued')`,
        [auth.id, phone, amount, tax, netAmount, b2cFee, providerFee, round2(costs.totalPlatformCost), adminSurplus, publicRef]
      );
      await insertUserNotificationWithConn(conn, {
        scope: "user",
        targetUserId: auth.id,
        title: "Withdrawal queued",
        message:
          `Your withdrawal request for KES ${amount.toFixed(2)} is queued. ` +
          `Expected receive amount: KES ${netAmount.toFixed(2)} to 0${phone.slice(3)}.`,
      });

      return {
        requestId: Number(withdrawReq.insertId),
        publicRef,
        status: "queued",
        balance: newWalletBalance,
        bonusBalance: round2(asNumber(wallet.bonus_balance, 0)),
        bonusRolloverRemaining: round2(asNumber(wallet.bonus_rollover_remaining, 0)),
        ownerFeeShare: adminSurplus,
      };
    });

    json(res, 200, {
      ok: true,
      wallet: out,
      withdrawal: {
        requestId: out.requestId,
        publicRef: out.publicRef,
        status: out.status,
        amount,
        tax,
        netAmount,
        amountToReceive: netAmount,
        b2cFee,
        providerFee,
        totalPlatformCost: round2(costs.totalPlatformCost),
        adminSurplus,
        phone,
      },
    });
    logMoneyEvent("withdrawal_queued", {
      userId: auth.id,
      requestId: out.requestId,
      publicRef: out.publicRef,
      grossAmount: amount,
      tax,
      netAmount,
      payoutPhone: phone,
      b2cFee,
      providerFee,
    });
    setImmediate(() => {
      maybeProcessQueuedWithdrawals().catch((queueErr) => {
        console.error(`Immediate withdrawal auto-payout tick failed for request #${out.requestId}:`, queueErr.message || queueErr);
      });
    });
  } catch (err) {
    if (err.code === "WITHDRAWAL_PENDING") {
      json(res, 409, {
        error: "A withdrawal is already being processed for this account",
        pendingRequestId: err.pendingRequestId || null,
        pendingPublicRef: err.pendingPublicRef || null,
      });
      return;
    }
    if (err.code === "INSUFFICIENT_BALANCE") {
      json(res, 409, { error: "Insufficient balance" });
      return;
    }
    if (err.code === "HOUSE_LIQUIDITY") {
      json(res, 503, { error: "Withdrawal temporarily unavailable" });
      return;
    }
    json(res, 400, { error: err.message || "Withdrawal failed" });
    logMoneyEvent("withdrawal_queue_failed", {
      userId: auth.id,
      reason: err.message || "Withdrawal failed",
      code: err.code || null,
    });
  } finally {
    activeWithdrawRequests.delete(withdrawLockKey);
  }
}

async function handleWalletActivity(req, res, urlObj) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;

  const limit = clamp(Number(urlObj.searchParams.get("limit")) || 60, 1, 200);
  const [rows] = await pool.query(
    `SELECT id, amount, ref_type, note, created_at
     FROM wallet_ledger
     WHERE user_id = ?
       AND ref_type IN ('deposit', 'withdraw', 'withdraw_refund')
     ORDER BY id DESC
     LIMIT ?`,
    [auth.id, limit]
  );

  json(res, 200, {
    activity: rows.map((row) => ({
      id: Number(row.id),
      type: row.ref_type === "deposit" ? "deposit" : "withdraw",
      amount: asNumber(row.amount),
      note: row.note || "",
      at: new Date(row.created_at).getTime(),
    })),
  });
}

async function handleWalletWithdrawals(req, res, urlObj) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;
  const limit = clamp(Number(urlObj.searchParams.get("limit")) || 40, 1, 200);
  const [rows] = await pool.query(
    `SELECT id, phone, amount, tax, net_amount, b2c_fee, provider_fee, status, provider_reference, failure_reason, created_at, processed_at
     FROM withdrawal_requests
     WHERE user_id = ?
       AND COALESCE(request_source, 'user_wallet') = 'user_wallet'
     ORDER BY id DESC
     LIMIT ?`,
    [auth.id, limit]
  );

  json(res, 200, {
    withdrawals: rows.map((row) => ({
      id: Number(row.id),
      phone: String(row.phone || ""),
      amount: round2(asNumber(row.amount, 0)),
      tax: round2(asNumber(row.tax, 0)),
      netAmount: round2(asNumber(row.net_amount, 0)),
      b2cFee: round2(asNumber(row.b2c_fee, 0)),
      providerFee: round2(asNumber(row.provider_fee, 0)),
      status: String(row.status || "queued"),
      providerReference: row.provider_reference ? String(row.provider_reference) : null,
      failureReason: row.failure_reason ? String(row.failure_reason) : null,
      createdAt: row.created_at ? new Date(row.created_at).getTime() : null,
      processedAt: row.processed_at ? new Date(row.processed_at).getTime() : null,
    })),
    serverTime: nowMs(),
  });
}

async function failQueuedWithdrawalWithRefundConn(conn, row, opts = {}) {
  if (isInvestorPortalWithdrawalRow(row)) {
    const reason = String(opts.reason || "Payout failed").slice(0, 255);
    const processedBy = String(opts.processedBy || ADMIN_USERNAME).slice(0, 64);
    const investorAccountId = Number(row.investor_account_id || 0);
    const ownerPortion = round2(asNumber(row.source_owner_amount, asNumber(row.total_platform_cost, 0)));
    const grossAmount = round2(asNumber(row.amount, 0));
    if (!Number.isInteger(investorAccountId) || investorAccountId <= 0) {
      const err = new Error("Investor payout refund is missing investor account");
      err.code = "INVESTOR_WITHDRAW_REFUND_MISSING_ACCOUNT";
      throw err;
    }

    const [[house]] = await conn.query(
      `SELECT owner_income_balance, owner_income_withdrawn
       FROM house_state
       WHERE id = 1
       FOR UPDATE`
    );
    if (!house) {
      const err = new Error("House state unavailable");
      err.code = "HOUSE_STATE_MISSING";
      throw err;
    }
    const newOwnerIncomeBalance = round2(asNumber(house.owner_income_balance, 0) + ownerPortion);
    const newOwnerIncomeWithdrawn = round2(Math.max(0, asNumber(house.owner_income_withdrawn, 0) - ownerPortion));
    await conn.query(
      `UPDATE house_state
       SET owner_income_balance = ?, owner_income_withdrawn = ?
       WHERE id = 1`,
      [newOwnerIncomeBalance, newOwnerIncomeWithdrawn]
    );
    if (ownerPortion > 0) {
      await conn.query(
        `INSERT INTO owner_income_ledger (direction, amount, balance_after, note)
         VALUES ('credit', ?, ?, ?)`,
        [ownerPortion, newOwnerIncomeBalance, `Refund for investor payout #${row.id}`]
      );
    }
    const investorOut = await applyInvestorBalanceDeltaWithConn(conn, investorAccountId, grossAmount, {
      direction: "credit",
      entryType: "withdraw_refund",
      refId: `investor-wd-refund-${row.id}`,
      note: `Investor withdrawal refund for request #${row.id}`,
      metadata: {
        withdrawalRequestId: Number(row.id),
        reason,
      },
      affectsAllocated: false,
      reverseWithdrawn: true,
    });
    await conn.query(
      `UPDATE withdrawal_requests
       SET status = 'failed', failure_reason = ?, processed_by = ?, processed_at = NOW(3)
       WHERE id = ?`,
      [reason, processedBy, row.id]
    );
    return {
      id: Number(row.id),
      status: "failed",
      reason,
      refundedAmount: grossAmount,
      ownerIncomeBalance: newOwnerIncomeBalance,
      investorBalance: round2(asNumber(investorOut?.balance, 0)),
    };
  }

  if (isAdminLockedWithdrawalRow(row)) {
    const reason = String(opts.reason || "Payout failed").slice(0, 255);
    const processedBy = String(opts.processedBy || ADMIN_USERNAME).slice(0, 64);
    const ownerPortion = round2(asNumber(row.source_owner_amount, 0));
    const bonusPortion = round2(asNumber(row.source_bonus_amount, 0));
    const refundAmount = round2(ownerPortion + bonusPortion);
    const investorAccountId = Number(row.investor_account_id || 0);
    const grossAmount = round2(asNumber(row.amount, 0));

    const [[house]] = await conn.query(
      `SELECT owner_income_balance, owner_income_withdrawn, bonus_vault_balance, bonus_vault_withdrawn
       FROM house_state
       WHERE id = 1
       FOR UPDATE`
    );
    if (!house) {
      const err = new Error("House state unavailable");
      err.code = "HOUSE_STATE_MISSING";
      throw err;
    }

    const newOwnerIncomeBalance = round2(asNumber(house.owner_income_balance, 0) + ownerPortion);
    const newOwnerIncomeWithdrawn = round2(Math.max(0, asNumber(house.owner_income_withdrawn, 0) - ownerPortion));
    const newBonusVaultBalance = round2(asNumber(house.bonus_vault_balance, 0) + bonusPortion);
    const newBonusVaultWithdrawn = round2(Math.max(0, asNumber(house.bonus_vault_withdrawn, 0) - bonusPortion));

    await conn.query(
      `UPDATE house_state
       SET owner_income_balance = ?, owner_income_withdrawn = ?, bonus_vault_balance = ?, bonus_vault_withdrawn = ?
       WHERE id = 1`,
      [newOwnerIncomeBalance, newOwnerIncomeWithdrawn, newBonusVaultBalance, newBonusVaultWithdrawn]
    );

    if (ownerPortion > 0) {
      await conn.query(
        `INSERT INTO owner_income_ledger (direction, amount, balance_after, note)
         VALUES ('credit', ?, ?, ?)`,
        [ownerPortion, newOwnerIncomeBalance, `Refund for admin payout #${row.id}`]
      );
    }
    if (bonusPortion > 0) {
      await conn.query(
        `INSERT INTO bonus_vault_ledger (direction, amount, balance_after, note)
         VALUES ('credit', ?, ?, ?)`,
        [bonusPortion, newBonusVaultBalance, `Refund for admin payout #${row.id}`]
      );
    }
    let investorBalance = null;
    if (investorAccountId > 0 && grossAmount > 0) {
      const investorOut = await applyInvestorBalanceDeltaWithConn(conn, investorAccountId, grossAmount, {
        direction: "credit",
        entryType: "withdraw_refund",
        refId: `investor-wd-refund-${row.id}`,
        note: `Investor withdrawal refund for request #${row.id}`,
        metadata: {
          withdrawalRequestId: Number(row.id),
          reason,
          requestSource: WITHDRAW_REQUEST_SOURCE_ADMIN_LOCKED_WALLET,
        },
        affectsAllocated: false,
        reverseWithdrawn: true,
      });
      investorBalance = round2(asNumber(investorOut?.balance, 0));
    }

    await conn.query(
      `UPDATE withdrawal_requests
       SET status = 'failed', failure_reason = ?, processed_by = ?, processed_at = NOW(3)
       WHERE id = ?`,
      [reason, processedBy, row.id]
    );

    return {
      id: Number(row.id),
      status: "failed",
      reason,
      refundedAmount: refundAmount,
      ownerIncomeBalance: newOwnerIncomeBalance,
      bonusVaultBalance: newBonusVaultBalance,
      investorBalance,
    };
  }

  const reason = String(opts.reason || "Payout failed").slice(0, 255);
  const processedBy = String(opts.processedBy || ADMIN_USERNAME).slice(0, 64);
  const amount = round2(asNumber(row.amount, 0));
  const totalPlatformCost = round2(asNumber(row.total_platform_cost, 0));
  const adminSurplus = round2(asNumber(row.admin_surplus, 0));
  const uid = Number(row.user_id);

  const [[wallet]] = await conn.query(
    "SELECT balance FROM wallets WHERE user_id = ? FOR UPDATE",
    [uid]
  );
  if (!wallet) {
    const err = new Error("Wallet not found");
    err.code = "WALLET_NOT_FOUND";
    throw err;
  }

  const [[house]] = await conn.query(
    "SELECT bankroll, owner_income_balance FROM house_state WHERE id = 1 FOR UPDATE"
  );
  const houseBankroll = round2(asNumber(house.bankroll, 0));
  const ownerIncomeBalance = round2(asNumber(house.owner_income_balance, 0));
  const ownerReversalAmount = round2(Math.min(adminSurplus, ownerIncomeBalance));
  const ownerShortfall = round2(Math.max(0, adminSurplus - ownerReversalAmount));

  const newWalletBalance = round2(asNumber(wallet.balance, 0) + amount);
  const newHouseBankroll = round2(houseBankroll + totalPlatformCost);
  const newOwnerIncomeBalance = round2(ownerIncomeBalance - ownerReversalAmount);
  const refId = `wd-refund-${row.id}-${Date.now()}`;

  await conn.query("UPDATE wallets SET balance = ? WHERE user_id = ?", [newWalletBalance, uid]);
  await conn.query(
    "UPDATE house_state SET bankroll = ?, owner_income_balance = ? WHERE id = 1",
    [newHouseBankroll, newOwnerIncomeBalance]
  );
  await conn.query(
    `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
     VALUES (?, 'user', 'credit', ?, ?, 'withdraw_refund', ?, ?)`,
    [uid, amount, newWalletBalance, refId, `Withdrawal refund for request #${row.id}`]
  );
  await conn.query(
    `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
     VALUES (NULL, 'house', 'credit', ?, ?, 'withdraw_refund', ?, ?)`,
    [
      totalPlatformCost,
      newHouseBankroll,
      refId,
      ownerShortfall > 0
        ? `Withdrawal refund reversal #${row.id} (owner income shortfall ${ownerShortfall.toFixed(2)})`
        : `Withdrawal refund reversal #${row.id}`,
    ]
  );
  if (ownerReversalAmount > 0) {
    await conn.query(
      `INSERT INTO owner_income_ledger (direction, amount, balance_after, note)
       VALUES ('debit', ?, ?, ?)`,
      [ownerReversalAmount, newOwnerIncomeBalance, `Reversal of withdrawal owner fee #${row.id}`]
    );
  }

  await conn.query(
    `UPDATE withdrawal_requests
     SET status = 'failed', failure_reason = ?, processed_by = ?, processed_at = NOW(3)
     WHERE id = ?`,
    [reason, processedBy, row.id]
  );

  return {
    id: Number(row.id),
    status: "failed",
    reason,
    refundedAmount: amount,
    balance: newWalletBalance,
  };
}

async function markWithdrawalFailedNoRefundConn(conn, row, opts = {}) {
  const reason = String(opts.reason || "Payout failed").slice(0, 255);
  const processedBy = String(opts.processedBy || ADMIN_USERNAME).slice(0, 64);
  await conn.query(
    `UPDATE withdrawal_requests
     SET status = 'failed', failure_reason = ?, processed_by = ?, processed_at = NOW(3)
     WHERE id = ?`,
    [reason, processedBy, row.id]
  );
  return {
    id: Number(row.id),
    status: "failed",
    reason,
    refundedAmount: 0,
  };
}

async function sendQueuedWithdrawalViaWebhook(row) {
  if (WITHDRAW_PAYOUT_MODE !== "webhook" || !WITHDRAW_PAYOUT_WEBHOOK_URL) {
    const err = new Error("Auto payout provider is not configured");
    err.code = "AUTO_PAYOUT_NOT_CONFIGURED";
    throw err;
  }
  const payloadObj = {
    requestId: Number(row.id),
    userId: Number(row.user_id),
    payoutPhone: String(row.phone || ""),
    grossAmount: round2(asNumber(row.amount, 0)),
    tax: round2(asNumber(row.tax, 0)),
    amountToReceive: round2(asNumber(row.net_amount, 0)),
    b2cFee: round2(asNumber(row.b2c_fee, 0)),
    providerFee: round2(asNumber(row.provider_fee, 0)),
    currency: "KES",
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
  const payload = JSON.stringify(payloadObj);
  const ts = String(nowMs());
  const headers = {
    "Content-Type": "application/json",
    "X-CrashLift-Event": "withdrawal.payout.requested",
    "X-CrashLift-Timestamp": ts,
    "X-CrashLift-Idempotency-Key": `wdq-${payloadObj.requestId}`,
  };
  if (WITHDRAW_PAYOUT_WEBHOOK_SECRET) {
    headers["X-CrashLift-Signature"] = crypto
      .createHmac("sha256", WITHDRAW_PAYOUT_WEBHOOK_SECRET)
      .update(`${ts}.${payload}`)
      .digest("hex");
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), WITHDRAW_PAYOUT_WEBHOOK_TIMEOUT_MS);
  try {
    const response = await fetch(WITHDRAW_PAYOUT_WEBHOOK_URL, {
      method: "POST",
      headers,
      body: payload,
      signal: controller.signal,
    });
    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }
    if (!response.ok || data?.ok === false) {
      const err = new Error(
        (data && typeof data.error === "string" && data.error)
        || `Payout webhook HTTP ${response.status}`
      );
      err.code = "AUTO_PAYOUT_WEBHOOK_FAILED";
      throw err;
    }
    const providerReference = String(data?.providerReference || data?.transactionId || data?.reference || "").trim().slice(0, 128);
    return {
      providerReference: providerReference || `auto-${payloadObj.requestId}-${Date.now()}`,
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function processQueuedWithdrawalsViaWebhook() {
  if (!WITHDRAW_PAYOUT_WEBHOOK_URL) {
    return { processed: 0, skipped: true, reason: "webhook_missing" };
  }
  withdrawQueueMaintenanceBusy = true;
  try {
    const [rows] = await pool.query(
      `SELECT id, user_id, phone, amount, tax, net_amount, b2c_fee, provider_fee, created_at
       FROM withdrawal_requests
       WHERE status = 'queued'
       ORDER BY id ASC
       LIMIT 20`
    );
    let processed = 0;
    for (const row of rows) {
      try {
        const provider = await sendQueuedWithdrawalViaWebhook(row);
        await withTransaction(async (conn) => {
          const [[locked]] = await conn.query(
            "SELECT id, status FROM withdrawal_requests WHERE id = ? FOR UPDATE",
            [row.id]
          );
          if (!locked || String(locked.status) !== "queued") return;
          await conn.query(
            `UPDATE withdrawal_requests
             SET status = 'sent', provider_reference = ?, processed_by = ?, processed_at = NOW(3), failure_reason = NULL
             WHERE id = ?`,
            [provider.providerReference, "system:auto_payout", row.id]
          );
        });
        logMoneyEvent("withdrawal_auto_sent", {
          requestId: Number(row.id),
          providerReference: provider.providerReference,
          mode: WITHDRAW_PAYOUT_MODE,
        });
        processed += 1;
      } catch (err) {
        console.error(`Auto payout webhook failed for withdrawal #${row.id}:`, err.message || err);
      }
    }
    return { processed };
  } finally {
    withdrawQueueMaintenanceBusy = false;
  }
}

async function processQueuedWithdrawalsViaIntaSend() {
  if (!isIntaSendConfigured()) {
    return { processed: 0, skipped: true, reason: "intasend_not_configured" };
  }
  withdrawQueueMaintenanceBusy = true;
  try {
    let processed = 0;

    const [processingRows] = await pool.query(
      `SELECT *
       FROM withdrawal_requests
       WHERE status = 'processing'
       ORDER BY id ASC
       LIMIT 20`
    );

    for (const row of processingRows) {
      const trackingId = String(row.provider_reference || "").trim();
      if (!trackingId) {
        await pool.query(
          "UPDATE withdrawal_requests SET status = 'queued', processed_by = NULL, processed_at = NULL WHERE id = ?",
          [row.id]
        );
        continue;
      }
      try {
        const statusResp = await fetchIntaSendPayoutStatus(trackingId);
        const parsed = parseIntaSendPayoutResponse(statusResp);
        if (parsed.success) {
          await withTransaction(async (conn) => {
            const [[locked]] = await conn.query(
              "SELECT id, status FROM withdrawal_requests WHERE id = ? FOR UPDATE",
              [row.id]
            );
            if (!locked || String(locked.status) !== "processing") return;
            await conn.query(
              `UPDATE withdrawal_requests
               SET status = 'sent', provider_reference = ?, processed_by = ?, processed_at = NOW(3), failure_reason = NULL
               WHERE id = ?`,
              [parsed.providerReference || trackingId, "system:intasend", row.id]
            );
          });
          logMoneyEvent("withdrawal_auto_sent", {
            requestId: Number(row.id),
            providerReference: parsed.providerReference || trackingId,
            mode: "intasend",
          });
          processed += 1;
        } else if (parsed.failure) {
          await withTransaction(async (conn) => {
            const [[locked]] = await conn.query(
              "SELECT * FROM withdrawal_requests WHERE id = ? FOR UPDATE",
              [row.id]
            );
            if (!locked || String(locked.status) !== "processing") return;
            await failQueuedWithdrawalWithRefundConn(conn, locked, {
              reason: parsed.failureReason || "IntaSend payout failed",
              processedBy: "system:intasend",
            });
          });
          processed += 1;
        }
      } catch (err) {
        console.error(`IntaSend payout status check failed for withdrawal #${row.id}:`, err.message || err);
      }
    }

    const [queuedRows] = await pool.query(
      `SELECT *
       FROM withdrawal_requests
       WHERE status = 'queued'
       ORDER BY id ASC
       LIMIT 20`
    );

    for (const row of queuedRows) {
      try {
        const submitMarker = `submit:${String(row.public_ref || row.id || "").trim() || row.id}`;
        let claimed = false;
        await withTransaction(async (conn) => {
          const [[locked]] = await conn.query(
            "SELECT id, status FROM withdrawal_requests WHERE id = ? FOR UPDATE",
            [row.id]
          );
          if (!locked || String(locked.status) !== "queued") return;
          await conn.query(
            `UPDATE withdrawal_requests
             SET status = 'processing', provider_reference = ?, processed_by = ?, processed_at = NULL, failure_reason = ?
             WHERE id = ?`,
            [submitMarker, "system:intasend_submit", "Submitting to IntaSend", row.id]
          );
          claimed = true;
        });
        if (!claimed) continue;

        const response = await initiateIntaSendPayout(row);
        const parsed = parseIntaSendPayoutResponse(response);
        const trackingId = parsed.trackingId || parsed.providerReference || `intasend-${row.id}-${Date.now()}`;

        if (parsed.success) {
          await withTransaction(async (conn) => {
            const [[locked]] = await conn.query(
              "SELECT id, status FROM withdrawal_requests WHERE id = ? FOR UPDATE",
              [row.id]
            );
            if (!locked || String(locked.status) !== "processing") return;
            await conn.query(
              `UPDATE withdrawal_requests
               SET status = 'sent', provider_reference = ?, processed_by = ?, processed_at = NOW(3), failure_reason = NULL
               WHERE id = ?`,
              [parsed.providerReference || trackingId, "system:intasend", row.id]
            );
          });
          logMoneyEvent("withdrawal_auto_sent", {
            requestId: Number(row.id),
            providerReference: parsed.providerReference || trackingId,
            mode: "intasend",
          });
          processed += 1;
          continue;
        }

        if (parsed.failure) {
          await withTransaction(async (conn) => {
            const [[locked]] = await conn.query(
              "SELECT * FROM withdrawal_requests WHERE id = ? FOR UPDATE",
              [row.id]
            );
            if (!locked || String(locked.status) !== "processing") return;
            await failQueuedWithdrawalWithRefundConn(conn, locked, {
              reason: parsed.failureReason || "IntaSend payout failed",
              processedBy: "system:intasend",
            });
          });
          processed += 1;
          continue;
        }

        await withTransaction(async (conn) => {
          const [[locked]] = await conn.query(
            "SELECT id, status FROM withdrawal_requests WHERE id = ? FOR UPDATE",
            [row.id]
          );
          if (!locked || String(locked.status) !== "processing") return;
          await conn.query(
            `UPDATE withdrawal_requests
             SET status = 'processing', provider_reference = ?, processed_by = ?, processed_at = NULL, failure_reason = NULL
             WHERE id = ?`,
            [trackingId, "system:intasend_submit", row.id]
          );
        });
      } catch (err) {
        console.error(`IntaSend payout initiation failed for withdrawal #${row.id}:`, err.message || err);
        const permanentReject = err?.code === "INTASEND_HTTP"
          && Number.isFinite(Number(err?.status))
          && Number(err.status) >= 400
          && Number(err.status) < 500;
        try {
          await withTransaction(async (conn) => {
            const [[locked]] = await conn.query(
              "SELECT * FROM withdrawal_requests WHERE id = ? FOR UPDATE",
              [row.id]
            );
            if (!locked || String(locked.status) !== "processing") return;
            if (!permanentReject) {
              await markWithdrawalFailedNoRefundConn(conn, locked, {
                reason: `Payout submission uncertain after network error: ${String(err?.message || "Unknown error")}`.slice(0, 255),
                processedBy: "system:intasend_review",
              });
              return;
            }
            const rawProviderError = String(err?.payload?.raw || err?.message || "").trim();
            const reason = rawProviderError
              ? `Payout rejected by provider: ${rawProviderError}`.slice(0, 255)
              : `Payout rejected by provider (HTTP ${Number(err.status)})`;
            await failQueuedWithdrawalWithRefundConn(conn, locked, {
              reason,
              processedBy: "system:intasend_reject",
            });
          });
          processed += 1;
        } catch (refundErr) {
          console.error(`Automatic failure handling failed for withdrawal #${row.id}:`, refundErr.message || refundErr);
        }
      }
    }

    return { processed };
  } finally {
    withdrawQueueMaintenanceBusy = false;
  }
}

async function maybeProcessQueuedWithdrawals() {
  if (isMaintenanceModeEnabled()) {
    return { processed: 0, skipped: true, reason: "maintenance" };
  }
  if (withdrawQueueMaintenanceBusy) return { processed: 0 };
  if (WITHDRAW_PAYOUT_MODE === "webhook") {
    return processQueuedWithdrawalsViaWebhook();
  }
  if (WITHDRAW_PAYOUT_MODE === "intasend") {
    return processQueuedWithdrawalsViaIntaSend();
  }
  return { processed: 0, skipped: true };
}

async function maybeExpireQueuedWithdrawals() {
  if (isMaintenanceModeEnabled()) {
    return { expired: 0, skipped: true, reason: "maintenance" };
  }
  if (!WITHDRAW_AUTO_REFUND_ENABLED) return { expired: 0, skipped: true };
  if (withdrawQueueMaintenanceBusy) return { expired: 0 };
  withdrawQueueMaintenanceBusy = true;
  try {
    const cutoff = new Date(nowMs() - WITHDRAW_QUEUE_TIMEOUT_MS);
    const [rows] = await pool.query(
      `SELECT id
       FROM withdrawal_requests
       WHERE status = 'queued' AND created_at <= ?
       ORDER BY id ASC
       LIMIT 100`,
      [cutoff]
    );
    let expired = 0;
    for (const row of rows) {
      try {
        await withTransaction(async (conn) => {
          const [[locked]] = await conn.query(
            "SELECT * FROM withdrawal_requests WHERE id = ? FOR UPDATE",
            [row.id]
          );
          if (!locked || String(locked.status) !== "queued") return;
          await failQueuedWithdrawalWithRefundConn(conn, locked, {
            reason: "Payout timed out. Funds refunded automatically.",
            processedBy: "system:auto_timeout",
          });
        });
        logMoneyEvent("withdrawal_auto_refunded_timeout", {
          requestId: Number(row.id),
          timeoutMs: WITHDRAW_QUEUE_TIMEOUT_MS,
        });
        expired += 1;
      } catch (err) {
        console.error(`Auto refund failed for queued withdrawal #${row.id}:`, err.message || err);
      }
    }
    return { expired };
  } finally {
    withdrawQueueMaintenanceBusy = false;
  }
}

async function handleAdminWithdrawalQueue(_req, res, urlObj) {
  try {
    const status = String(urlObj.searchParams.get("status") || "all").trim().toLowerCase();
    const requestedLimit = String(urlObj.searchParams.get("limit") || "").trim().toLowerCase();
    const limit = requestedLimit === "all" ? 5000 : clamp(Number(requestedLimit) || 120, 1, 5000);
    const phoneLike = String(urlObj.searchParams.get("phone") || "").replace(/\D/g, "");
    const where = [];
    const params = [];
    if (status === "queued") {
      where.push("w.status IN ('queued','processing')");
    } else if (status === "sent" || status === "failed") {
      where.push("w.status = ?");
      params.push(status);
    }
    if (phoneLike) {
      where.push(
        "("
          + "REPLACE(REPLACE(REPLACE(w.phone,'+',''),' ',''),'-','') LIKE ? "
          + "OR REPLACE(REPLACE(REPLACE(u.phone,'+',''),' ',''),'-','') LIKE ?"
          + ")"
      );
      params.push(`%${phoneLike}%`, `%${phoneLike}%`);
    }
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM withdrawal_requests w
       LEFT JOIN users u ON u.id = w.user_id
       ${whereSql}`,
      params
    );
    const [rows] = await pool.query(
      `SELECT
         w.id, w.user_id, w.phone, w.amount, w.tax, w.net_amount, w.b2c_fee, w.provider_fee,
         w.total_platform_cost, w.admin_surplus, w.request_source, w.source_owner_amount, w.source_bonus_amount,
         w.status, w.provider_reference, w.failure_reason,
         w.processed_by, w.processed_at, w.created_at, u.phone AS user_phone
       FROM withdrawal_requests w
       LEFT JOIN users u ON u.id = w.user_id
       ${whereSql}
       ORDER BY w.id DESC
       LIMIT ?`,
      [...params, limit]
    );

    json(res, 200, {
      queue: rows.map((row) => ({
        id: Number(row.id),
        userId: Number(row.user_id) || null,
        userPhone: String(row.user_phone || ""),
        payoutPhone: String(row.phone || row.user_phone || ""),
        amount: round2(asNumber(row.amount, 0)),
        tax: round2(asNumber(row.tax, 0)),
        netAmount: round2(asNumber(row.net_amount, 0)),
        b2cFee: round2(asNumber(row.b2c_fee, 0)),
        providerFee: round2(asNumber(row.provider_fee, 0)),
        totalPlatformCost: round2(asNumber(row.total_platform_cost, 0)),
        adminSurplus: round2(asNumber(row.admin_surplus, 0)),
        requestSource: normalizeWithdrawalRequestSource(row.request_source),
        sourceOwnerAmount: round2(asNumber(row.source_owner_amount, 0)),
        sourceBonusAmount: round2(asNumber(row.source_bonus_amount, 0)),
        status: String(row.status || "queued"),
        providerReference: row.provider_reference ? String(row.provider_reference) : null,
        failureReason: row.failure_reason ? String(row.failure_reason) : null,
        processedBy: row.processed_by ? String(row.processed_by) : null,
        processedAt: row.processed_at ? new Date(row.processed_at).getTime() : null,
        createdAt: row.created_at ? new Date(row.created_at).getTime() : nowMs(),
      })),
      totalCount: Number(countRow?.total || 0),
      returnedCount: rows.length,
      serverTime: nowMs(),
    });
  } catch (err) {
    json(res, 500, { error: err.message || "Withdrawal queue unavailable" });
  }
}

function csvCell(value) {
  const raw = value === null || value === undefined ? "" : String(value);
  if (/[",\n]/.test(raw)) return `"${raw.replace(/"/g, "\"\"")}"`;
  return raw;
}

async function handleAdminWithdrawalQueueCsv(_req, res, urlObj) {
  const status = String(urlObj.searchParams.get("status") || "all").trim().toLowerCase();
  const phoneLike = String(urlObj.searchParams.get("phone") || "").replace(/\D/g, "");
  const where = [];
  const params = [];
  if (status === "queued") {
    where.push("w.status IN ('queued','processing')");
  } else if (status === "sent" || status === "failed") {
    where.push("w.status = ?");
    params.push(status);
  }
  if (phoneLike) {
    where.push(
      "("
        + "REPLACE(REPLACE(REPLACE(w.phone,'+',''),' ',''),'-','') LIKE ? "
        + "OR REPLACE(REPLACE(REPLACE(u.phone,'+',''),' ',''),'-','') LIKE ?"
        + ")"
    );
    params.push(`%${phoneLike}%`, `%${phoneLike}%`);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const [rows] = await pool.query(
    `SELECT
       w.id, w.user_id, u.phone AS user_phone, w.phone AS payout_phone, w.amount, w.tax, w.net_amount,
       w.b2c_fee, w.provider_fee, w.total_platform_cost, w.admin_surplus, w.status, w.provider_reference,
       w.failure_reason, w.processed_by, w.created_at, w.processed_at
     FROM withdrawal_requests w
     LEFT JOIN users u ON u.id = w.user_id
     ${whereSql}
     ORDER BY w.id DESC
     LIMIT 5000`,
    params
  );
  const header = [
    "id",
    "user_id",
    "user_phone",
    "payout_phone",
    "amount",
    "tax",
    "net_amount",
    "b2c_fee",
    "provider_fee",
    "total_platform_cost",
    "admin_surplus",
    "status",
    "provider_reference",
    "failure_reason",
    "processed_by",
    "created_at",
    "processed_at",
  ];
  const lines = [header.join(",")];
  for (const row of rows) {
    const values = [
      row.id,
      row.user_id,
      row.user_phone || "",
      row.payout_phone || row.user_phone || "",
      row.amount,
      row.tax,
      row.net_amount,
      row.b2c_fee,
      row.provider_fee,
      row.total_platform_cost,
      row.admin_surplus,
      row.status,
      row.provider_reference || "",
      row.failure_reason || "",
      row.processed_by || "",
      row.created_at ? new Date(row.created_at).toISOString() : "",
      row.processed_at ? new Date(row.processed_at).toISOString() : "",
    ];
    lines.push(values.map(csvCell).join(","));
  }
  const out = lines.join("\n");
  res.writeHead(200, {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename=\"withdrawals-${Date.now()}.csv\"`,
    "Cache-Control": "no-store",
  });
  res.end(out);
}

async function handleAdminWithdrawalBulkUpdate(req, res, opts = {}) {
  const allowQueuePassword = opts.allowQueuePassword === true;
  const actorName = allowQueuePassword ? ADMIN_QUEUE_USERNAME : ADMIN_USERNAME;
  try {
    const body = await readJsonBody(req);
    const adminPassword = String(body?.adminPassword || "");
    if (!verifyControlPassword(adminPassword, { allowQueue: allowQueuePassword })) {
      json(res, 401, { error: "Admin password is incorrect" });
      return;
    }
    const action = String(body?.action || "").trim().toLowerCase();
    const ids = Array.isArray(body?.ids)
      ? body.ids.map((x) => Number(x)).filter((n) => Number.isInteger(n) && n > 0)
      : [];
    const reason = sanitizeAccountStateNote(body?.reason || "") || "Bulk update action";
    if (!ids.length) {
      json(res, 400, { error: "No withdrawal IDs provided" });
      return;
    }
    if (!["sent", "failed"].includes(action)) {
      json(res, 400, { error: "Invalid bulk action" });
      return;
    }
    if (action === "failed" && !reason.trim()) {
      json(res, 400, { error: "Failure reason is required" });
      return;
    }

    const out = await withTransaction(async (conn) => {
      const placeholders = ids.map(() => "?").join(",");
      const [rows] = await conn.query(
        `SELECT * FROM withdrawal_requests WHERE id IN (${placeholders}) FOR UPDATE`,
        ids
      );
      const actionable = rows.filter((row) => {
        const status = String(row.status || "");
        return status === "queued" || status === "processing";
      });
      const updated = [];
      const skipped = [];
      for (const id of ids) {
        const row = actionable.find((r) => Number(r.id) === id);
        if (!row) {
          skipped.push(id);
          continue;
        }
        if (action === "sent") {
          const providerReference = `bulk-${id}-${Date.now()}`;
          await conn.query(
            `UPDATE withdrawal_requests
             SET status='sent', provider_reference=?, processed_by=?, processed_at=NOW(3), failure_reason=NULL
             WHERE id=?`,
            [providerReference, actorName, id]
          );
          updated.push(id);
        } else {
          await failQueuedWithdrawalWithRefundConn(conn, row, {
            reason,
            processedBy: actorName,
          });
          updated.push(id);
        }
      }
      return { updated, skipped };
    });

    json(res, 200, {
      ok: true,
      action,
      updatedCount: out.updated.length,
      skippedCount: out.skipped.length,
      updatedIds: out.updated,
      skippedIds: out.skipped,
      serverTime: nowMs(),
    });
  } catch (err) {
    json(res, 400, { error: err.message || "Bulk update failed" });
  }
}

async function handleAdminWithdrawalMarkSent(req, res, requestId, opts = {}) {
  const allowQueuePassword = opts.allowQueuePassword === true;
  const actorName = allowQueuePassword ? ADMIN_QUEUE_USERNAME : ADMIN_USERNAME;
  try {
    const body = await readJsonBody(req);
    const adminPassword = String(body.adminPassword || "");
    if (!verifyControlPassword(adminPassword, { allowQueue: allowQueuePassword })) {
      json(res, 401, { error: "Admin password is incorrect" });
      return;
    }
    const providerReference = String(body.providerReference || "").trim().slice(0, 128) || null;
    const note = sanitizeAccountStateNote(body.note) || null;

    const out = await withTransaction(async (conn) => {
      const [[row]] = await conn.query(
        "SELECT * FROM withdrawal_requests WHERE id = ? FOR UPDATE",
        [requestId]
      );
      if (!row) {
        const err = new Error("Withdrawal request not found");
        err.code = "NOT_FOUND";
        throw err;
      }
      if (!["queued", "processing"].includes(String(row.status))) {
        const err = new Error("Only queued or processing withdrawals can be marked sent");
        err.code = "INVALID_STATE";
        throw err;
      }

      await conn.query(
        `UPDATE withdrawal_requests
         SET status = 'sent', provider_reference = ?, processed_by = ?, processed_at = NOW(3), failure_reason = ?
         WHERE id = ?`,
        [providerReference, actorName, note, requestId]
      );

      return {
        id: Number(row.id),
        status: "sent",
        providerReference,
      };
    });

    json(res, 200, { ok: true, withdrawal: out, serverTime: nowMs() });
    logMoneyEvent("withdrawal_marked_sent", {
      requestId: out.id,
      providerReference: out.providerReference || null,
      actor: `admin:${actorName}`,
    });
  } catch (err) {
    if (err.code === "NOT_FOUND") {
      json(res, 404, { error: err.message });
      return;
    }
    if (err.code === "INVALID_STATE") {
      json(res, 409, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Failed to mark withdrawal as sent" });
  }
}

async function handleAdminWithdrawalMarkFailed(req, res, requestId, opts = {}) {
  const allowQueuePassword = opts.allowQueuePassword === true;
  const actorName = allowQueuePassword ? ADMIN_QUEUE_USERNAME : ADMIN_USERNAME;
  try {
    const body = await readJsonBody(req);
    const adminPassword = String(body.adminPassword || "");
    if (!verifyControlPassword(adminPassword, { allowQueue: allowQueuePassword })) {
      json(res, 401, { error: "Admin password is incorrect" });
      return;
    }
    const reason = sanitizeAccountStateNote(body.reason) || "";
    if (reason.length < 4) {
      json(res, 400, { error: "A clear failure reason is required (min 4 chars)." });
      return;
    }

    const out = await withTransaction(async (conn) => {
      const [[row]] = await conn.query(
        "SELECT * FROM withdrawal_requests WHERE id = ? FOR UPDATE",
        [requestId]
      );
      if (!row) {
        const err = new Error("Withdrawal request not found");
        err.code = "NOT_FOUND";
        throw err;
      }
      if (!["queued", "processing"].includes(String(row.status))) {
        const err = new Error("Only queued or processing withdrawals can be marked failed");
        err.code = "INVALID_STATE";
        throw err;
      }
      return failQueuedWithdrawalWithRefundConn(conn, row, {
        reason,
        processedBy: actorName,
      });
    });

    json(res, 200, { ok: true, withdrawal: out, serverTime: nowMs() });
    logMoneyEvent("withdrawal_marked_failed", {
      requestId: out.id,
      reason: out.reason,
      refundedAmount: out.refundedAmount,
      actor: `admin:${actorName}`,
    });
  } catch (err) {
    if (err.code === "NOT_FOUND") {
      json(res, 404, { error: err.message });
      return;
    }
    if (["INVALID_STATE", "VAULT_INSUFFICIENT"].includes(err.code)) {
      json(res, 409, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Failed to mark withdrawal as failed" });
  }
}

async function handleAdminDepositHistory(_req, res, urlObj) {
  try {
    const status = String(urlObj.searchParams.get("status") || "all").trim().toLowerCase();
    const requestedLimit = String(urlObj.searchParams.get("limit") || "").trim().toLowerCase();
    const limit = requestedLimit === "all" ? 5000 : clamp(Number(requestedLimit) || 200, 1, 5000);
    const phoneLike = String(urlObj.searchParams.get("phone") || "").replace(/\D/g, "");
    const where = [];
    const params = [];
    if (status === "pending") {
      where.push("d.status = 'PENDING'");
    } else if (status === "completed") {
      where.push("d.status = 'COMPLETED'");
    } else if (status === "failed") {
      where.push("d.status = 'FAILED'");
    }
    if (phoneLike) {
      where.push("REPLACE(REPLACE(REPLACE(u.phone,'+',''),' ',''),'-','') LIKE ?");
      params.push(`%${phoneLike}%`);
    }
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM payment_deposits d
       LEFT JOIN users u ON u.id = d.user_id
       ${whereSql}`,
      params
    );
    const [rows] = await pool.query(
      `SELECT
         d.id, d.user_id, u.phone AS user_phone, d.amount, d.paid_amount, d.status,
         d.payment_status_description, d.merchant_reference, d.order_tracking_id,
         d.confirmation_code, d.payment_method, d.created_at, d.credited_at
       FROM payment_deposits d
       LEFT JOIN users u ON u.id = d.user_id
       ${whereSql}
       ORDER BY d.id DESC
       LIMIT ?`,
      [...params, limit]
    );
    json(res, 200, {
      deposits: rows.map((row) => ({
        id: Number(row.id),
        userId: Number(row.user_id),
        phone: String(row.user_phone || ""),
        amount: round2(asNumber(row.amount, 0)),
        paidAmount: round2(asNumber(row.paid_amount, 0)),
        status: String(row.status || "PENDING"),
        paymentStatusDescription: String(row.payment_status_description || ""),
        merchantReference: String(row.merchant_reference || ""),
        orderTrackingId: String(row.order_tracking_id || ""),
        confirmationCode: row.confirmation_code ? String(row.confirmation_code) : null,
        paymentMethod: row.payment_method ? String(row.payment_method) : null,
        createdAt: row.created_at ? new Date(row.created_at).getTime() : null,
        creditedAt: row.credited_at ? new Date(row.credited_at).getTime() : null,
      })),
      totalCount: Number(countRow?.total || 0),
      returnedCount: rows.length,
      serverTime: nowMs(),
    });
  } catch (err) {
    json(res, 500, { error: err.message || "Deposit history unavailable" });
  }
}

async function handleAdminDepositMarkComplete(req, res, depositId) {
  try {
    const body = await readJsonBody(req);
    const adminPassword = String(body?.adminPassword || "");
    if (!verifyControlPassword(adminPassword, { allowQueue: false })) {
      json(res, 401, { error: "Admin password is incorrect" });
      return;
    }
    const note = sanitizeAccountStateNote(body?.note) || "Admin manual deposit completion";

    let preflight = null;
    try {
      const [rows] = await pool.query("SELECT * FROM payment_deposits WHERE id = ? LIMIT 1", [depositId]);
      preflight = rows[0] || null;
      if (preflight && String(preflight.status || "").toUpperCase() === "PENDING") {
        try {
          if (String(preflight.provider || "").trim().toLowerCase() === "intasend") {
            await syncIntaSendDepositByIdentifiers(
              {
                invoiceId: preflight.order_tracking_id,
                merchantReference: preflight.merchant_reference,
              },
              {
                requireUserId: Number(preflight.user_id),
                trigger: "admin_manual_complete",
              }
            );
          } else {
            await syncPesapalDepositByIdentifiers(
              {
                orderTrackingId: preflight.order_tracking_id,
                merchantReference: preflight.merchant_reference,
              },
              {
                requireUserId: Number(preflight.user_id),
                trigger: "admin_manual_complete",
              }
            );
          }
        } catch {
          // Manual completion is the fallback when provider reconciliation is unavailable.
        }
      }
    } catch {
      preflight = null;
    }

    const out = await withTransaction(async (conn) => {
      const [[dep]] = await conn.query(
        "SELECT * FROM payment_deposits WHERE id = ? FOR UPDATE",
        [depositId]
      );
      if (!dep) {
        const err = new Error("Deposit request not found");
        err.code = "NOT_FOUND";
        throw err;
      }
      const status = String(dep.status || "PENDING").toUpperCase();
      if (dep.credited_at || status === "COMPLETED") {
        return {
          id: Number(dep.id),
          userId: Number(dep.user_id),
          status: "COMPLETED",
          credited: false,
          mode: "already_completed",
        };
      }
      if (status === "FAILED") {
        const err = new Error("Cancelled deposit cannot be completed");
        err.code = "INVALID_STATE";
        throw err;
      }

      const wallet = await creditWalletDepositWithConn(
        conn,
        Number(dep.user_id),
        asNumber(dep.amount, 0),
        String(dep.merchant_reference || `dep-${dep.user_id}-${dep.id}`),
        note,
        { sourceDepositId: dep.id }
      );
      await conn.query(
        `UPDATE payment_deposits
         SET status = 'COMPLETED',
             credited_at = NOW(3),
             payment_status_description = CASE
               WHEN payment_status_description IS NULL OR payment_status_description = '' THEN ?
               ELSE payment_status_description
             END
         WHERE id = ?`,
        [note, dep.id]
      );

      return {
        id: Number(dep.id),
        userId: Number(dep.user_id),
        status: "COMPLETED",
        credited: true,
        mode: "manual_complete",
        wallet,
      };
    });

    await insertAdminAudit({
      actor: `admin:${ADMIN_USERNAME}`,
      action: "deposit.manual_complete",
      targetType: "payment_deposit",
      targetId: depositId,
      ip: normalizeIp(getClientIp(req)),
      details: out,
    });
    if (out.credited) {
      logMoneyEvent("deposit_credited", {
        userId: out.userId,
        depositId: out.id,
        trigger: "admin_manual_complete",
      });
    }
    json(res, 200, { ok: true, deposit: out, serverTime: nowMs() });
  } catch (err) {
    if (err.code === "NOT_FOUND") {
      json(res, 404, { error: err.message });
      return;
    }
    if (err.code === "INVALID_STATE") {
      json(res, 409, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Failed to complete deposit" });
  }
}

async function handleAdminDepositMarkFailed(req, res, depositId) {
  try {
    const body = await readJsonBody(req);
    const adminPassword = String(body?.adminPassword || "");
    if (!verifyControlPassword(adminPassword, { allowQueue: false })) {
      json(res, 401, { error: "Admin password is incorrect" });
      return;
    }
    const reason = sanitizeAccountStateNote(body?.reason) || "Admin cancelled pending deposit";

    let preflight = null;
    try {
      const [rows] = await pool.query("SELECT * FROM payment_deposits WHERE id = ? LIMIT 1", [depositId]);
      preflight = rows[0] || null;
      if (preflight && String(preflight.status || "").toUpperCase() === "PENDING") {
        try {
          if (String(preflight.provider || "").trim().toLowerCase() === "intasend") {
            await syncIntaSendDepositByIdentifiers(
              {
                invoiceId: preflight.order_tracking_id,
                merchantReference: preflight.merchant_reference,
              },
              {
                requireUserId: Number(preflight.user_id),
                trigger: "admin_manual_cancel",
              }
            );
          } else {
            await syncPesapalDepositByIdentifiers(
              {
                orderTrackingId: preflight.order_tracking_id,
                merchantReference: preflight.merchant_reference,
              },
              {
                requireUserId: Number(preflight.user_id),
                trigger: "admin_manual_cancel",
              }
            );
          }
        } catch {
          // Fall through to manual cancellation when provider sync is unavailable.
        }
      }
    } catch {
      preflight = null;
    }

    const out = await withTransaction(async (conn) => {
      const [[dep]] = await conn.query(
        "SELECT * FROM payment_deposits WHERE id = ? FOR UPDATE",
        [depositId]
      );
      if (!dep) {
        const err = new Error("Deposit request not found");
        err.code = "NOT_FOUND";
        throw err;
      }
      const status = String(dep.status || "PENDING").toUpperCase();
      if (dep.credited_at || status === "COMPLETED") {
        const err = new Error("Completed deposit cannot be cancelled");
        err.code = "INVALID_STATE";
        throw err;
      }
      if (status === "FAILED") {
        return {
          id: Number(dep.id),
          userId: Number(dep.user_id),
          status: "FAILED",
          mode: "already_failed",
        };
      }

      await conn.query(
        `UPDATE payment_deposits
         SET status = 'FAILED',
             payment_status_description = ?
         WHERE id = ?`,
        [reason, dep.id]
      );
      return {
        id: Number(dep.id),
        userId: Number(dep.user_id),
        status: "FAILED",
        mode: "manual_cancel",
        reason,
      };
    });

    await insertAdminAudit({
      actor: `admin:${ADMIN_USERNAME}`,
      action: "deposit.manual_cancel",
      targetType: "payment_deposit",
      targetId: depositId,
      ip: normalizeIp(getClientIp(req)),
      details: out,
    });
    json(res, 200, { ok: true, deposit: out, serverTime: nowMs() });
  } catch (err) {
    if (err.code === "NOT_FOUND") {
      json(res, 404, { error: err.message });
      return;
    }
    if (err.code === "INVALID_STATE") {
      json(res, 409, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Failed to cancel deposit" });
  }
}

async function handleAdminWalletCredit(req, res) {
  try {
    const body = await readJsonBody(req);
    const adminPassword = String(body?.adminPassword || "");
    if (!verifyControlPassword(adminPassword, { allowQueue: false })) {
      json(res, 401, { error: "Admin password is incorrect" });
      return;
    }
    const selector = {
      userId: Number(body?.userId),
      phone: String(body?.phone || ""),
    };
    const amount = round2(Number(body?.amount));
    if (!Number.isFinite(amount) || amount <= 0) {
      json(res, 400, { error: "Credit amount must be greater than zero" });
      return;
    }
    const note = sanitizeAccountStateNote(body?.note) || "Manual admin wallet credit";

    const out = await withTransaction(async (conn) => {
      const selected = await findUserBySelectorWithConn(conn, selector, { forUpdate: true });
      if (!selected) {
        const err = new Error("User not found");
        err.code = "USER_NOT_FOUND";
        throw err;
      }

      const [[wallet]] = await conn.query(
        "SELECT balance, bonus_balance, bonus_rollover_remaining FROM wallets WHERE user_id = ? FOR UPDATE",
        [selected.id]
      );
      const [[house]] = await conn.query(
        "SELECT bankroll FROM house_state WHERE id = 1 FOR UPDATE"
      );
      if (!wallet || !house) {
        const err = new Error("Wallet unavailable");
        err.code = "WALLET_MISSING";
        throw err;
      }

      const currentHouseBankroll = round2(asNumber(house.bankroll, 0));
      if (currentHouseBankroll + 0.0001 < amount) {
        const err = new Error("House liquidity unavailable");
        err.code = "HOUSE_LIQUIDITY";
        throw err;
      }

      const newWalletBalance = round2(asNumber(wallet.balance, 0) + amount);
      const newHouseBankroll = round2(currentHouseBankroll - amount);
      const refId = `admin-credit-${selected.id}-${Date.now()}`;

      await conn.query(
        "UPDATE wallets SET balance = ? WHERE user_id = ?",
        [newWalletBalance, selected.id]
      );
      await conn.query(
        "UPDATE house_state SET bankroll = ? WHERE id = 1",
        [newHouseBankroll]
      );
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (?, 'admin', 'credit', ?, ?, 'admin_credit', ?, ?)`,
        [selected.id, amount, newWalletBalance, refId, note]
      );
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (NULL, 'house', 'debit', ?, ?, 'admin_credit', ?, ?)`,
        [amount, newHouseBankroll, refId, `Admin wallet credit for user ${selected.id}`]
      );
      await insertUserNotificationWithConn(conn, {
        scope: "user",
        targetUserId: selected.id,
        title: "Wallet credit applied",
        message: `KES ${amount.toFixed(2)} has been credited to your cash balance. ${note}`,
      });

      return {
        id: selected.id,
        phone: selected.phone,
        amount,
        balance: newWalletBalance,
        houseBankroll: newHouseBankroll,
      };
    });

    await insertAdminAudit({
      actor: `admin:${ADMIN_USERNAME}`,
      action: "wallet.credit.manual",
      targetType: "user",
      targetId: out.id,
      ip: normalizeIp(getClientIp(req)),
      details: out,
    });
    json(res, 200, { ok: true, credit: out, serverTime: nowMs() });
  } catch (err) {
    if (err.code === "USER_NOT_FOUND") {
      json(res, 404, { error: err.message });
      return;
    }
    if (err.code === "HOUSE_LIQUIDITY") {
      json(res, 409, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Failed to credit wallet" });
  }
}

async function handleFeedbackSubmit(req, res) {
  let body = {};
  let attachment = null;
  try {
    const contentType = String(req.headers["content-type"] || "").toLowerCase();
    if (contentType.includes("multipart/form-data")) {
      await fs.promises.mkdir(FEEDBACK_UPLOAD_DIR, { recursive: true });
      const parsed = await parseFeedbackMultipartBody(req);
      body = parsed.fields || {};
      attachment = parsed.attachment || null;
    } else {
      body = await readJsonBody(req, 5_000_000);
      attachment = parseFeedbackAttachmentDataUrl(body?.attachmentDataUrl || body?.screenshotDataUrl || "");
    }
  } catch (err) {
    json(res, 400, { error: err.message || "Invalid feedback payload" });
    return;
  }

  const message = String(body?.message || "").trim();
  const categoryRaw = String(body?.category || "general").trim().toLowerCase();
  const allowedCategories = new Set(["general", "bug", "deposit", "withdraw", "gameplay"]);
  const category = allowedCategories.has(categoryRaw) ? categoryRaw : "general";
  const page = String(body?.page || "").trim().slice(0, 120);

  if (message.length < 8) {
    json(res, 400, { error: "Feedback message must be at least 8 characters." });
    return;
  }
  if (message.length > 700) {
    json(res, 400, { error: "Feedback message must be 700 characters or less." });
    return;
  }

  const auth = parseJwtUser(req);
  let userId = null;
  let phone = null;
  if (auth && Number.isInteger(auth.id) && auth.id > 0) {
    userId = auth.id;
    phone = String(auth.phone || "").trim() || null;
  } else {
    const guestPhone = normalizePhone(body?.contactPhone || "");
    phone = guestPhone || null;
  }

  const finalMessage = page ? `[${page}] ${message}` : message;
  const [out] = await pool.query(
    `INSERT INTO feedback_messages (user_id, phone, category, message, status, screenshot_path, screenshot_mime, screenshot_size_bytes)
     VALUES (?, ?, ?, ?, 'open', NULL, NULL, 0)`,
    [userId, phone, category, finalMessage]
  );
  const feedbackId = Number(out.insertId);
  let attachmentUrl = null;
  let attachmentMime = "";
  let attachmentSizeBytes = 0;
  if (attachment) {
    try {
      if (attachment.buffer && !attachment.tempAbsPath) {
        await fs.promises.mkdir(FEEDBACK_UPLOAD_DIR, { recursive: true });
        const tempName = `fb-tmp-${Date.now()}-${crypto.randomBytes(5).toString("hex")}.${attachment.ext}`;
        const tempAbsPath = path.join(FEEDBACK_UPLOAD_DIR, tempName);
        await fs.promises.writeFile(tempAbsPath, attachment.buffer);
        attachment.tempAbsPath = tempAbsPath;
      }
      attachmentUrl = await finalizeFeedbackAttachment(feedbackId, attachment);
      attachmentMime = String(attachment.mime || "");
      attachmentSizeBytes = Math.max(0, Number(attachment.bytes) || 0);
      await pool.query(
        "UPDATE feedback_messages SET screenshot_path = ?, screenshot_mime = ?, screenshot_size_bytes = ? WHERE id = ?",
        [attachmentUrl, attachmentMime || null, attachmentSizeBytes, feedbackId]
      );
    } catch (err) {
      if (attachment?.tempAbsPath) {
        try {
          await fs.promises.unlink(attachment.tempAbsPath);
        } catch {
          // ignore cleanup error
        }
      }
      await pool.query("DELETE FROM feedback_messages WHERE id = ? LIMIT 1", [feedbackId]).catch(() => {});
      json(res, 500, { error: "Could not save attachment. Please try again." });
      return;
    }
  }

  json(res, 200, {
    ok: true,
    feedback: {
      id: feedbackId,
      category,
      status: "open",
      createdAt: nowMs(),
      attachmentUrl,
      attachmentMime,
      attachmentSizeBytes,
      screenshotUrl: attachmentUrl,
    },
  });
}

async function handleFeedbackMine(req, res, urlObj) {
  const auth = requireUser(req, res);
  if (!auth) return;

  const limit = clamp(Number(urlObj.searchParams.get("limit")) || 80, 1, 240);
  const [users] = await pool.query("SELECT phone FROM users WHERE id = ? LIMIT 1", [auth.id]);
  const profilePhone = normalizePhone(users?.[0]?.phone || auth.phone || "");
  const [rows] = await pool.query(
    `SELECT id, category, message, status, admin_note, created_at, resolved_at, screenshot_path, screenshot_mime, screenshot_size_bytes
     FROM feedback_messages
     WHERE user_id = ? OR (user_id IS NULL AND phone = ?)
     ORDER BY id DESC
     LIMIT ?`,
    [auth.id, profilePhone, limit]
  );

  json(res, 200, {
    feedback: rows.map((row) => ({
      id: Number(row.id),
      category: String(row.category || "general"),
      message: String(row.message || ""),
      status: String(row.status || "open"),
      adminNote: row.admin_note ? String(row.admin_note) : "",
      createdAt: row.created_at ? new Date(row.created_at).getTime() : nowMs(),
      resolvedAt: row.resolved_at ? new Date(row.resolved_at).getTime() : null,
      attachmentUrl: normalizeFeedbackAttachmentPath(row.screenshot_path),
      attachmentMime: String(row.screenshot_mime || ""),
      attachmentSizeBytes: Math.max(0, Number(row.screenshot_size_bytes) || 0),
      screenshotUrl: normalizeFeedbackAttachmentPath(row.screenshot_path),
    })),
    serverTime: nowMs(),
  });
}

async function handleFeedbackMineClear(req, res) {
  const auth = requireUser(req, res);
  if (!auth) return;

  const [users] = await pool.query("SELECT phone FROM users WHERE id = ? LIMIT 1", [auth.id]);
  const profilePhone = normalizePhone(users?.[0]?.phone || auth.phone || "");
  const [files] = await pool.query(
    `SELECT screenshot_path
     FROM feedback_messages
     WHERE user_id = ? OR (user_id IS NULL AND phone = ?)`,
    [auth.id, profilePhone]
  );
  const [out] = await pool.query(
    `DELETE FROM feedback_messages
     WHERE user_id = ? OR (user_id IS NULL AND phone = ?)`,
    [auth.id, profilePhone]
  );
  if (Array.isArray(files) && files.length) {
    await Promise.all(files.map((row) => safeDeleteFeedbackAttachment(row?.screenshot_path)));
  }
  json(res, 200, { ok: true, removed: Number(out?.affectedRows || 0) });
}

async function handleAdminFeedbackList(req, res, urlObj) {
  const statusRaw = String(urlObj.searchParams.get("status") || "open").trim().toLowerCase();
  const status = statusRaw === "resolved" ? "resolved" : statusRaw === "all" ? "all" : "open";
  const limit = clamp(Number(urlObj.searchParams.get("limit")) || 200, 1, 800);

  const where = status === "all" ? "" : "WHERE f.status = ?";
  const params = status === "all" ? [limit] : [status, limit];
  const [rows] = await pool.query(
    `SELECT f.id, f.user_id, f.phone, f.category, f.message, f.status, f.admin_note, f.created_at, f.resolved_at,
            f.screenshot_path, f.screenshot_mime, f.screenshot_size_bytes,
            u.phone AS user_phone
     FROM feedback_messages f
     LEFT JOIN users u ON u.id = f.user_id
     ${where}
     ORDER BY f.id DESC
     LIMIT ?`,
    params
  );

  json(res, 200, {
    feedback: rows.map((row) => ({
      id: Number(row.id),
      userId: Number(row.user_id) || null,
      phone: row.user_phone || row.phone || null,
      category: String(row.category || "general"),
      message: String(row.message || ""),
      status: String(row.status || "open"),
      adminNote: row.admin_note || "",
      createdAt: new Date(row.created_at).getTime(),
      resolvedAt: row.resolved_at ? new Date(row.resolved_at).getTime() : null,
      attachmentUrl: normalizeFeedbackAttachmentPath(row.screenshot_path),
      attachmentMime: String(row.screenshot_mime || ""),
      attachmentSizeBytes: Math.max(0, Number(row.screenshot_size_bytes) || 0),
      screenshotUrl: normalizeFeedbackAttachmentPath(row.screenshot_path),
    })),
  });
}

async function handleAdminFeedbackUpdate(req, res) {
  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    json(res, 400, { error: err.message || "Invalid request body" });
    return;
  }

  const id = Number(body?.id);
  const statusRaw = String(body?.status || "").trim().toLowerCase();
  const status = statusRaw === "resolved" ? "resolved" : statusRaw === "open" ? "open" : null;
  const adminNote = String(body?.adminNote || "").trim().slice(0, 255);

  if (!Number.isInteger(id) || id <= 0) {
    json(res, 400, { error: "Invalid feedback id" });
    return;
  }
  if (!status) {
    json(res, 400, { error: "Invalid feedback status" });
    return;
  }

  const resolvedAt = status === "resolved" ? new Date() : null;
  const [out] = await pool.query(
    "UPDATE feedback_messages SET status = ?, admin_note = ?, resolved_at = ? WHERE id = ?",
    [status, adminNote || null, resolvedAt, id]
  );
  if (!out.affectedRows) {
    json(res, 404, { error: "Feedback item not found" });
    return;
  }
  await insertAdminAudit({
    actor: `admin:${ADMIN_USERNAME}`,
    action: "feedback.update",
    targetType: "feedback",
    targetId: id,
    ip: normalizeIp(getClientIp(req)),
    details: {
      status,
      adminNote: adminNote || null,
      resolvedAt: resolvedAt ? resolvedAt.getTime() : null,
    },
  });

  json(res, 200, {
    ok: true,
    feedback: {
      id,
      status,
      adminNote: adminNote || "",
      resolvedAt: resolvedAt ? resolvedAt.getTime() : null,
    },
  });
}

async function handleUserNotifications(req, res, urlObj) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;
  const limit = clamp(Number(urlObj.searchParams.get("limit")) || 50, 1, 200);
  const [rows] = await pool.query(
    `SELECT n.id, n.scope, n.title, n.message, n.created_at,
            CASE WHEN r.user_id IS NULL THEN 0 ELSE 1 END AS is_read
     FROM notifications n
     LEFT JOIN notification_reads r
       ON r.notification_id = n.id AND r.user_id = ?
     WHERE n.scope = 'all' OR (n.scope = 'user' AND n.target_user_id = ?)
     ORDER BY n.id DESC
     LIMIT ?`,
    [auth.id, auth.id, limit]
  );
  const unreadCount = rows.reduce((sum, row) => sum + (Number(row.is_read || 0) ? 0 : 1), 0);
  json(res, 200, {
    notifications: rows.map((row) => ({
      id: Number(row.id),
      scope: String(row.scope || "all"),
      title: String(row.title || "Notification"),
      message: String(row.message || ""),
      read: Number(row.is_read || 0) === 1,
      createdAt: row.created_at ? new Date(row.created_at).getTime() : nowMs(),
    })),
    unreadCount,
    serverTime: nowMs(),
  });
}

async function handleUserNotificationRead(req, res) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;
  try {
    const body = await readJsonBody(req);
    const id = Number(body?.id);
    if (!Number.isInteger(id) || id <= 0) {
      json(res, 400, { error: "Invalid notification id" });
      return;
    }
    const [rows] = await pool.query(
      `SELECT id FROM notifications
       WHERE id = ? AND (scope = 'all' OR (scope = 'user' AND target_user_id = ?))
       LIMIT 1`,
      [id, auth.id]
    );
    if (!rows.length) {
      json(res, 404, { error: "Notification not found" });
      return;
    }
    await pool.query(
      `INSERT INTO notification_reads (notification_id, user_id, read_at)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE read_at = VALUES(read_at)`,
      [id, auth.id, new Date()]
    );
    json(res, 200, { ok: true });
  } catch (err) {
    json(res, 400, { error: err.message || "Failed to mark read" });
  }
}

async function handleUserNotificationsReadAll(req, res) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;
  try {
    const now = new Date();
    await pool.query(
      `INSERT INTO notification_reads (notification_id, user_id, read_at)
       SELECT n.id, ?, ?
       FROM notifications n
       LEFT JOIN notification_reads r
         ON r.notification_id = n.id AND r.user_id = ?
       WHERE (n.scope = 'all' OR (n.scope = 'user' AND n.target_user_id = ?))
         AND r.notification_id IS NULL`,
      [auth.id, now, auth.id, auth.id]
    );
    json(res, 200, { ok: true });
  } catch (err) {
    json(res, 400, { error: err.message || "Failed to mark all as read" });
  }
}

async function handleAdminNotificationsSend(req, res) {
  try {
    const body = await readJsonBody(req);
    const scopeRaw = String(body?.scope || "").trim().toLowerCase();
    const scope = scopeRaw === "user" ? "user" : "all";
    const title = String(body?.title || "").trim().slice(0, 120);
    const message = String(body?.message || "").trim().slice(0, 2000);
    const adminPassword = String(body?.adminPassword || "");
    const targetPhoneRaw = String(body?.targetPhone || "").trim();
    const targetPhone = targetPhoneRaw ? normalizePhone(targetPhoneRaw) : null;

    if (!title || !message) {
      json(res, 400, { error: "Title and message are required" });
      return;
    }
    if (scope === "all") {
      if (!adminPassword || !timingSafeEqualText(adminPassword, ADMIN_PASSWORD)) {
        json(res, 401, { error: "Admin password confirmation failed" });
        return;
      }
    }

    let targetUserId = null;
    if (scope === "user") {
      if (!targetPhone) {
        json(res, 400, { error: "Valid target phone is required for user notifications" });
        return;
      }
      const [userRows] = await pool.query("SELECT id FROM users WHERE phone = ? LIMIT 1", [targetPhone]);
      if (!userRows.length) {
        json(res, 404, { error: "Target account not found" });
        return;
      }
      targetUserId = Number(userRows[0].id);
    }

    const [out] = await pool.query(
      `INSERT INTO notifications (scope, target_user_id, title, message, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [scope, targetUserId, title, message, new Date()]
    );
    await insertAdminAudit({
      actor: `admin:${ADMIN_USERNAME}`,
      action: "notifications.send",
      targetType: scope === "all" ? "all_users" : "user",
      targetId: scope === "all" ? "all" : targetUserId,
      ip: normalizeIp(getClientIp(req)),
      details: {
        scope,
        title,
        targetPhone: targetPhone || null,
      },
    });

    json(res, 200, {
      ok: true,
      notification: {
        id: Number(out.insertId),
        scope,
        targetUserId,
        title,
      },
      serverTime: nowMs(),
    });
  } catch (err) {
    json(res, 400, { error: err.message || "Failed to send notification" });
  }
}

async function handleAdminSmsSend(req, res) {
  try {
    const body = await readJsonBody(req);
    const scopeRaw = String(body?.scope || "").trim().toLowerCase();
    const scope = scopeRaw === "user" ? "user" : "all";
    const message = normalizeSmsMessage(body?.message || "");
    const adminPassword = String(body?.adminPassword || "");
    const targetPhoneRaw = String(body?.targetPhone || "").trim();
    const targetPhone = targetPhoneRaw ? toE164Phone(targetPhoneRaw) : null;

    if (!message) {
      json(res, 400, { error: "SMS message is required" });
      return;
    }
    if (!isOpenSmsConfigured()) {
      json(res, 503, { error: "OpenSMS is not configured on the server" });
      return;
    }
    if (scope === "all") {
      if (!adminPassword || !timingSafeEqualText(adminPassword, ADMIN_PASSWORD)) {
        json(res, 401, { error: "Admin password confirmation failed" });
        return;
      }
      const [rows] = await pool.query("SELECT id, phone FROM users WHERE phone IS NOT NULL AND phone <> '' ORDER BY id DESC");
      const seen = new Set();
      const messages = [];
      for (const row of rows) {
        const phone = toE164Phone(row.phone);
        if (!phone || seen.has(phone)) continue;
        seen.add(phone);
        messages.push({ phone, message });
      }
      if (!messages.length) {
        json(res, 400, { error: "No valid phone numbers found" });
        return;
      }
      const chunkSize = 36;
      const failed = [];
      let sentCount = 0;
      for (let i = 0; i < messages.length; i += chunkSize) {
        const batch = await sendOpenSmsBatch(messages.slice(i, i + chunkSize));
        sentCount += Number(batch?.payload?.sentCount || 0);
        if (Array.isArray(batch?.payload?.failures)) {
          for (const entry of batch.payload.failures) {
            if (failed.length >= 20) break;
            failed.push({
              phone: entry?.phone || "",
              error: entry?.details?.message || entry?.error || "Failed",
            });
          }
        }
      }
      await insertAdminAudit({
        actor: `admin:${ADMIN_USERNAME}`,
        action: "sms.send",
        targetType: "all_users",
        targetId: "all",
        ip: normalizeIp(getClientIp(req)),
        details: {
          scope,
          total: messages.length,
          sent: sentCount,
          failed: Math.max(0, messages.length - sentCount),
          provider: "opensms",
        },
      });
      json(res, sentCount > 0 ? 200 : 502, {
        ok: sentCount > 0,
        total: messages.length,
        sent: sentCount,
        failed: Math.max(0, messages.length - sentCount),
        failedPhones: failed,
        serverTime: nowMs(),
      });
      return;
    }

    if (!targetPhone) {
      json(res, 400, { error: "Valid target phone is required" });
      return;
    }
    await sendOpenSms(targetPhone, message);
    await insertAdminAudit({
      actor: `admin:${ADMIN_USERNAME}`,
      action: "sms.send",
      targetType: "user",
      targetId: targetPhone,
      ip: normalizeIp(getClientIp(req)),
      details: {
        scope,
        targetPhone,
        provider: "opensms",
      },
    });
    json(res, 200, {
      ok: true,
      targetPhone,
      serverTime: nowMs(),
    });
  } catch (err) {
    const providerDetail = err?.details?.message || err?.details?.error || err?.details?.raw || "";
    const errorText = providerDetail
      ? `${err.message}: ${String(providerDetail).slice(0, 220)}`
      : (err.message || "Failed to send SMS");
    json(res, 400, { error: errorText });
  }
}

async function handleAdminNotificationsList(_req, res, urlObj) {
  try {
    const limit = clamp(Number(urlObj.searchParams.get("limit")) || 120, 1, 500);
    const [rows] = await pool.query(
      `SELECT n.id, n.scope, n.target_user_id, n.title, n.message, n.created_at, u.phone
       FROM notifications n
       LEFT JOIN users u ON u.id = n.target_user_id
       ORDER BY n.id DESC
       LIMIT ?`,
      [limit]
    );
    json(res, 200, {
      notifications: rows.map((row) => ({
        id: Number(row.id),
        scope: String(row.scope || "all"),
        targetUserId: row.target_user_id ? Number(row.target_user_id) : null,
        targetPhone: row.phone || null,
        title: String(row.title || ""),
        message: String(row.message || ""),
        createdAt: row.created_at ? new Date(row.created_at).getTime() : nowMs(),
      })),
      serverTime: nowMs(),
    });
  } catch (err) {
    json(res, 500, { error: err.message || "Notifications list unavailable" });
  }
}

async function handleHealth(_req, res) {
  try {
    const [[dbPing]] = await pool.query("SELECT 1 AS ok");
    const current = roundEngine.current || await loadLatestRound();
    json(res, 200, {
      ok: true,
      serverTime: nowMs(),
      uptimeSec: Math.round(process.uptime()),
      services: {
        db: Number(dbPing?.ok) === 1 ? "up" : "degraded",
        roundEngine: current ? "up" : "degraded",
      },
      round: current
        ? {
          id: current.id,
          status: current.status,
        }
        : null,
    });
  } catch (err) {
    json(res, 503, {
      ok: false,
      error: err.message || "Health check failed",
      serverTime: nowMs(),
      uptimeSec: Math.round(process.uptime()),
      services: {
        db: "down",
        roundEngine: roundEngine.current ? "up" : "down",
      },
    });
  }
}

async function handleGameState(req, res) {
  if (!isMaintenanceModeEnabled()) {
    await maybeAdvanceRound();
  }
  const liveRound = await loadLatestRound();
  if (liveRound) {
    const current = roundEngine.current;
    if (!current
      || liveRound.id !== current.id
      || liveRound.status !== current.status
      || round2(liveRound.crashPoint) !== round2(current.crashPoint)
      || asNumber(liveRound.crashAtMs, 0) !== asNumber(current.crashAtMs, 0)) {
      roundEngine.current = liveRound;
    }
  }
  const [[house]] = await pool.query(
    `SELECT bankroll, reserve_ratio, target_margin, single_bet_ratio, user_round_multiplier,
            betting_paused, pause_reason, maintenance_mode, maintenance_notice
     FROM house_state
     WHERE id = 1`
  );
  const maintenanceEnabled = asNumber(house?.maintenance_mode, 0) === 1;
  const maintenanceNotice = sanitizeMaintenanceNotice(house?.maintenance_notice);
  applyRuntimeMaintenanceState(maintenanceEnabled, maintenanceNotice);
  const round = roundEngine.current;
  if (!round) {
    json(res, 503, {
      error: maintenanceEnabled ? maintenanceNotice : "Round engine unavailable",
      maintenance: {
        enabled: maintenanceEnabled,
        notice: maintenanceNotice,
      },
    });
    return;
  }
  const bankroll = asNumber(house?.bankroll, STARTING_HOUSE_BANKROLL);
  const maxSingleBet = round2(Math.max(10, bankroll * asNumber(house?.single_bet_ratio, SINGLE_BET_RATIO)));
  const maxUserRoundStake = round2(maxSingleBet * asNumber(house?.user_round_multiplier, USER_ROUND_MULTIPLIER));

  const auth = parseJwtUser(req);
  const onlineIds = getOnlineUserIds(nowMs());
  let wallet = null;
  let playerBets = [];
  if (auth) {
    const user = await getAuthUserWithWallet(auth.id);
    if (user) {
      wallet = {
        balance: asNumber(user.balance, 0),
        bonusBalance: asNumber(user.bonus_balance, 0),
        bonusRolloverRemaining: asNumber(user.bonus_rollover_remaining, 0),
        bonusLockedBalance: asNumber(user.bonus_locked_balance, 0),
        lockedBalance: asNumber(user.locked_balance, 0),
      };
      playerBets = await getPlayerBetStatePayload(auth.id, round.id);
    }
  }

  json(res, 200, {
    round: {
      id: round.id,
      status: round.status,
      crashCap: round.crashCap || round.crashPoint,
      crashPoint: round.status === "crashed" ? round2(round.crashPoint) : null,
      waitStartsAt: round.waitStartsAtMs,
      runStartsAt: round.runStartsAtMs,
      crashedAt: round.crashedAtMs,
      nextRoundAt: round.nextRoundAtMs,
      multiplier: round2(getCurrentMultiplier(round)),
      totalWagered: round2(round.totalWagered || 0),
      projectedPayout: round2(round.projectedPayout || 0),
      settledPayout: round2(round.settledPayout || 0),
      realOnlineUsers: onlineIds.size,
    },
    risk: {
      maxSingleBet,
      maxUserRoundStake,
      bettingPaused: maintenanceEnabled || asNumber(house?.betting_paused, 0) === 1,
      pauseReason: maintenanceEnabled ? maintenanceNotice : (house?.pause_reason || null),
    },
    maintenance: {
      enabled: maintenanceEnabled,
      notice: maintenanceNotice,
    },
    wallet,
    playerBets,
    serverTime: nowMs(),
    waitingMs: WAITING_MS,
    betFinalizeMs: BET_FINALIZE_MS,
    limits: {
      minStakeKes: MIN_STAKE_KES,
      minDepositKes: MIN_DEPOSIT_KES,
      minWithdrawKes: MIN_WITHDRAW_KES,
      maxDepositKes: MAX_DEPOSIT_KES,
    },
  });
}


async function handlePlaceBet(req, res) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;

  await maybeAdvanceRound();

  try {
    const body = await readJsonBody(req);
    const amount = round2(Number(body.amount));
    let autoCashout = body.autoCashout;
    let fundSource = String(body?.fundSource || "auto").trim().toLowerCase();

    if (!Number.isFinite(amount) || amount < MIN_STAKE_KES) {
      json(res, 400, { error: `Minimum stake is KES ${MIN_STAKE_KES}` });
      return;
    }

    if (autoCashout === undefined || autoCashout === null || autoCashout === "") {
      autoCashout = null;
    } else {
      autoCashout = round2(Number(autoCashout));
      if (!Number.isFinite(autoCashout) || autoCashout < 1.01) {
        json(res, 400, { error: "Auto cashout must be >= 1.01" });
        return;
      }
    }
    if (!["auto", "cash", "bonus"].includes(fundSource)) {
      json(res, 400, { error: "Invalid fund source" });
      return;
    }

    const out = await withTransaction(async (conn) => {
      await expireReferralDepositBonusesWithConn(conn);
      const current = roundEngine.current;
      if (!current) {
        const err = new Error("Round unavailable");
        err.code = "ROUND_UNAVAILABLE";
        throw err;
      }

      const [[roundRow]] = await conn.query("SELECT * FROM rounds WHERE id = ? FOR UPDATE", [current.id]);
      if (!roundRow || roundRow.status !== "waiting") {
        const err = new Error("Betting window closed");
        err.code = "BETTING_CLOSED";
        throw err;
      }

      const [[wallet]] = await conn.query(
        "SELECT balance, bonus_balance, bonus_rollover_remaining FROM wallets WHERE user_id = ? FOR UPDATE",
        [auth.id]
      );
      if (!wallet) {
        const err = new Error("Wallet not found");
        err.code = "WALLET_NOT_FOUND";
        throw err;
      }

      const [[house]] = await conn.query("SELECT * FROM house_state WHERE id = 1 FOR UPDATE");
      const brakes = await evaluateRiskBrakes(conn, house);
      if (brakes.paused) {
        const err = new Error(brakes.reason || "Betting is paused for safety.");
        err.code = "BETTING_PAUSED";
        err.meta = {
          paused: true,
          reason: brakes.reason || null,
          manualOnly: !!brakes.manualOnly,
        };
        throw err;
      }

      const limits = await computeRiskLimits(conn, roundRow, house, auth.id);
      let forceCrashToOne = false;

      if (amount > limits.dynamicMaxSingleBet) forceCrashToOne = true;
      if (limits.userRoundStake + amount > limits.maxUserRoundStake) forceCrashToOne = true;

      const walletBalance = asNumber(wallet.balance);
      const walletBonusBalance = asNumber(wallet.bonus_balance, 0);
      let cashUsed = 0;
      let bonusUsed = 0;

      if (fundSource === "cash") {
        if (walletBalance < amount) {
          const err = new Error("Insufficient cash balance");
          err.code = "INSUFFICIENT_BALANCE";
          throw err;
        }
        cashUsed = amount;
      } else if (fundSource === "bonus") {
        if (walletBonusBalance < amount) {
          const err = new Error("Insufficient bonus balance");
          err.code = "INSUFFICIENT_BALANCE";
          throw err;
        }
        bonusUsed = amount;
      } else {
        const availableTotal = round2(walletBalance + walletBonusBalance);
        if (availableTotal < amount) {
          const err = new Error("Insufficient balance");
          err.code = "INSUFFICIENT_BALANCE";
          throw err;
        }
        bonusUsed = round2(Math.min(walletBonusBalance, amount));
        cashUsed = round2(amount - bonusUsed);
      }

      const crashPoint = Math.max(1, asNumber(roundRow.crash_point, 1));
      const [openRoundBets] = await conn.query(
        "SELECT amount, auto_cashout FROM bets WHERE round_id = ? AND status = 'placed' FOR UPDATE",
        [roundRow.id]
      );
      const projectedRoundBets = openRoundBets.concat([{ amount, auto_cashout: autoCashout }]);
      const projectedWagers = round2(asNumber(roundRow.total_wagered) + amount);

      const newWalletBalance = round2(walletBalance - cashUsed);
      const newWalletBonusBalance = round2(walletBonusBalance - bonusUsed);
      const currentRollover = round2(asNumber(wallet.bonus_rollover_remaining, 0));
      const newRollover = round2(Math.max(0, currentRollover - bonusUsed));
      const newHouseBankroll = round2(asNumber(house.bankroll) + cashUsed);
      const newTotalWagered = round2(asNumber(house.total_wagered) + cashUsed);
      const newTotalProfit = round2(asNumber(house.total_profit) + cashUsed);

      const payoutBudgetAfterBet = computeHousePayoutBudget({
        bankroll: newHouseBankroll,
        total_profit: newTotalProfit,
        profit_protection_peak: computeProfitProtectionPeak(house.profit_protection_peak, newTotalProfit),
      });
      let resolvedCrashPoint = resolveCrashPointWithinBudget(projectedRoundBets, crashPoint, payoutBudgetAfterBet);
      let projectedPayout = worstCaseRoundPayoutAtMultiplier(projectedRoundBets, resolvedCrashPoint);

      if (projectedPayout > round2(payoutBudgetAfterBet + 0.05)) {
        forceCrashToOne = true;
      }
      if (forceCrashToOne) {
        resolvedCrashPoint = 1;
        projectedPayout = worstCaseRoundPayoutAtMultiplier(projectedRoundBets, 1);
      }
      const potentialPayout = betPotentialPayout(amount, autoCashout, resolvedCrashPoint);

      await conn.query(
        "UPDATE wallets SET balance = ?, bonus_balance = ?, bonus_rollover_remaining = ? WHERE user_id = ?",
        [newWalletBalance, newWalletBonusBalance, newRollover, auth.id]
      );
      if (forceCrashToOne) {
        await conn.query(
          "UPDATE rounds SET total_wagered = ?, projected_payout = ?, crash_point = 1.00 WHERE id = ?",
          [projectedWagers, projectedPayout, roundRow.id]
        );
      } else {
        await conn.query(
          "UPDATE rounds SET total_wagered = ?, projected_payout = ? WHERE id = ?",
          [projectedWagers, projectedPayout, roundRow.id]
        );
      }
      await conn.query(
        `UPDATE house_state
         SET bankroll = ?, total_wagered = ?, total_profit = ?, profit_protection_peak = ?
         WHERE id = 1`,
        [newHouseBankroll, newTotalWagered, newTotalProfit, computeProfitProtectionPeak(house.profit_protection_peak, newTotalProfit)]
      );

      const [betInsert] = await conn.query(
        `INSERT INTO bets (round_id, user_id, amount, cash_amount_used, bonus_amount_used, auto_cashout, potential_payout, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'placed')`,
        [roundRow.id, auth.id, amount, cashUsed, bonusUsed, autoCashout, potentialPayout]
      );

      const betId = Number(betInsert.insertId);
      const refId = `bet-${betId}`;
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (?, 'user', 'debit', ?, ?, 'bet_place', ?, ?)`,
        [auth.id, amount, newWalletBalance, refId, `Round ${roundRow.id} bet`]
      );
      if (cashUsed > 0) {
        await conn.query(
          `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
           VALUES (NULL, 'house', 'credit', ?, ?, 'bet_place', ?, ?)`,
          [cashUsed, newHouseBankroll, refId, `User ${auth.id} cash stake in round ${roundRow.id}`]
        );
      }
      let growth = null;
      try {
        await maybeAwardFirstBetPointsWithConn(conn, auth.id);
        growth = await getGrowthProfilePayload(conn, auth.id);
      } catch {
        growth = null;
      }

      return {
        betId,
        roundId: Number(roundRow.id),
        amount,
        cashUsed,
        bonusUsed,
        fundSource,
        effectiveFundSource: bonusUsed > 0 && cashUsed > 0
          ? "mixed"
          : (bonusUsed > 0 ? "bonus" : "cash"),
        autoCashout,
        potentialPayout,
        walletBalance: newWalletBalance,
        bonusBalance: newWalletBonusBalance,
        bonusRolloverRemaining: newRollover,
        forcedCrashToOne: forceCrashToOne,
        maxSingleBet: limits.dynamicMaxSingleBet,
        maxUserRoundStake: limits.maxUserRoundStake,
        growth,
      };
    });

    const liveRound = await loadLatestRound();
    if (liveRound && roundEngine.current && liveRound.id === roundEngine.current.id) {
      roundEngine.current.totalWagered = liveRound.totalWagered;
      roundEngine.current.projectedPayout = liveRound.projectedPayout;
    }

    json(res, 200, { ok: true, bet: out });
  } catch (err) {
    if (err.code === "BETTING_CLOSED") {
      json(res, 409, { error: "Betting window closed" });
      return;
    }
    if (err.code === "INSUFFICIENT_BALANCE") {
      json(res, 409, { error: err.message || "Insufficient balance" });
      return;
    }
    if (err.code === "MAX_SINGLE" || err.code === "MAX_USER_ROUND" || err.code === "RISK_REJECT") {
      json(res, 409, { error: err.message, details: err.meta || null });
      return;
    }
    if (err.code === "BETTING_PAUSED") {
      json(res, 423, { error: err.message, details: err.meta || null });
      return;
    }
    if (err.code === "TX_TIMEOUT" || err.code === "ER_LOCK_WAIT_TIMEOUT") {
      json(res, 503, { error: "Server busy, please retry your bet" });
      return;
    }
    json(res, 400, { error: err.message || "Bet failed" });
  }
}

async function handleCancelBet(req, res) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;

  await maybeAdvanceRound();

  try {
    const body = await readJsonBody(req);
    const betId = Number(body.betId);
    if (!Number.isInteger(betId) || betId <= 0) {
      json(res, 400, { error: "Invalid betId" });
      return;
    }

    const out = await withTransaction(async (conn) => {
      const [[bet]] = await conn.query(
        "SELECT * FROM bets WHERE id = ? AND user_id = ? FOR UPDATE",
        [betId, auth.id]
      );

      if (!bet) {
        const err = new Error("Bet not found");
        err.code = "BET_NOT_FOUND";
        throw err;
      }
      if (bet.status !== "placed") {
        const err = new Error("Bet already settled");
        err.code = "BET_SETTLED";
        throw err;
      }

      const [[roundRow]] = await conn.query("SELECT * FROM rounds WHERE id = ? FOR UPDATE", [bet.round_id]);
      if (!roundRow || roundRow.status !== "waiting") {
        const err = new Error("Bet can only be cancelled while round is waiting");
        err.code = "CANNOT_CANCEL";
        throw err;
      }

      const amount = asNumber(bet.amount);
      const cashUsed = round2(asNumber(bet.cash_amount_used, amount));
      const bonusUsed = round2(asNumber(bet.bonus_amount_used, 0));
      const potentialPayout = asNumber(bet.potential_payout);

      const [[wallet]] = await conn.query(
        "SELECT balance, bonus_balance, bonus_rollover_remaining FROM wallets WHERE user_id = ? FOR UPDATE",
        [auth.id]
      );
      const [[house]] = await conn.query(
        "SELECT bankroll, total_wagered, total_profit, profit_protection_peak FROM house_state WHERE id = 1 FOR UPDATE"
      );

      const newWalletBalance = round2(asNumber(wallet.balance) + cashUsed);
      const newWalletBonusBalance = round2(asNumber(wallet.bonus_balance, 0) + bonusUsed);
      const newRollover = round2(asNumber(wallet.bonus_rollover_remaining, 0) + bonusUsed);
      const newHouseBankroll = round2(asNumber(house.bankroll) - cashUsed);
      const newHouseProfit = round2(asNumber(house.total_profit) - cashUsed);
      const protectionPeak = round2(Math.max(0, asNumber(house.profit_protection_peak, 0)));
      if (newHouseProfit < protectionPeak) {
        const err = new Error("Cancellation temporarily unavailable");
        err.code = "HOUSE_PROFIT_PROTECTION";
        throw err;
      }

      const newHouseWagered = round2(Math.max(0, asNumber(house.total_wagered) - cashUsed));

      const newRoundWagered = round2(Math.max(0, asNumber(roundRow.total_wagered) - amount));
      const newRoundProjected = round2(Math.max(0, asNumber(roundRow.projected_payout) - potentialPayout));

      await conn.query(
        "UPDATE bets SET status = 'cancelled', payout = 0, settled_at = ? WHERE id = ?",
        [new Date(), bet.id]
      );

      await conn.query(
        "UPDATE wallets SET balance = ?, bonus_balance = ?, bonus_rollover_remaining = ? WHERE user_id = ?",
        [newWalletBalance, newWalletBonusBalance, newRollover, auth.id]
      );
      await conn.query(
        `UPDATE house_state
         SET bankroll = ?, total_wagered = ?, total_profit = ?, profit_protection_peak = ?
         WHERE id = 1`,
        [newHouseBankroll, newHouseWagered, newHouseProfit, computeProfitProtectionPeak(house.profit_protection_peak, newHouseProfit)]
      );
      await conn.query(
        "UPDATE rounds SET total_wagered = ?, projected_payout = ? WHERE id = ?",
        [newRoundWagered, newRoundProjected, roundRow.id]
      );

      const refId = `bet-${bet.id}`;
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (?, 'user', 'credit', ?, ?, 'bet_cancel', ?, ?)`,
        [auth.id, amount, newWalletBalance, refId, `Cancelled bet in round ${roundRow.id}`]
      );
      if (cashUsed > 0) {
        await conn.query(
          `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
           VALUES (NULL, 'house', 'debit', ?, ?, 'bet_cancel', ?, ?)`,
          [cashUsed, newHouseBankroll, refId, `Cancelled cash stake refund to user ${auth.id}`]
        );
      }

      return {
        betId: Number(bet.id),
        roundId: Number(roundRow.id),
        amount,
        balance: newWalletBalance,
        bonusBalance: newWalletBonusBalance,
        bonusRolloverRemaining: newRollover,
        roundWagered: newRoundWagered,
        roundProjectedPayout: newRoundProjected,
      };
    });

    if (roundEngine.current && roundEngine.current.id === out.roundId) {
      roundEngine.current.totalWagered = out.roundWagered;
      roundEngine.current.projectedPayout = out.roundProjectedPayout;
    }

    json(res, 200, { ok: true, cancel: out });
  } catch (err) {
    if (err.code === "BET_NOT_FOUND") {
      json(res, 404, { error: "Bet not found" });
      return;
    }
    if (["BET_SETTLED", "CANNOT_CANCEL"].includes(err.code)) {
      json(res, 409, { error: err.message });
      return;
    }
    if (err.code === "HOUSE_PROFIT_PROTECTION") {
      json(res, 503, { error: "Cancellation temporarily unavailable" });
      return;
    }
    json(res, 400, { error: err.message || "Cancel failed" });
  }
}

async function handleCashout(req, res) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;
  if (!enforceUserActionGuard(res, auth.id, "cashout")) return;
  const requestReceivedAtMs = nowMs();

  try {
    const body = await readJsonBody(req);
    const betId = Number(body.betId);
    if (!Number.isInteger(betId) || betId <= 0) {
      json(res, 400, { error: "Invalid betId" });
      return;
    }

    const out = await withRoundEngineDbLock(async () => withTransaction(async (conn) => {
      const [[bet]] = await conn.query(
        "SELECT * FROM bets WHERE id = ? AND user_id = ? FOR UPDATE",
        [betId, auth.id]
      );

      if (!bet) {
        const err = new Error("Bet not found");
        err.code = "BET_NOT_FOUND";
        throw err;
      }
      if (bet.status === "cashed") {
        return getSettledCashoutPayloadWithConn(conn, auth.id, bet);
      }
      if (bet.status !== "placed") {
        const err = new Error("Bet already settled");
        err.code = "BET_SETTLED";
        throw err;
      }

      const [[roundRow]] = await conn.query("SELECT * FROM rounds WHERE id = ? FOR UPDATE", [bet.round_id]);
      if (!roundRow || roundRow.status !== "running") {
        const err = new Error("Round not running");
        err.code = "ROUND_NOT_RUNNING";
        throw err;
      }

      const runStartsAtMs = roundRow.run_starts_at ? new Date(roundRow.run_starts_at).getTime() : 0;
      const crashAtMs = roundRow.crash_at ? new Date(roundRow.crash_at).getTime() : 0;
      const crashPoint = asNumber(roundRow.crash_point);
      if (!Number.isFinite(runStartsAtMs) || runStartsAtMs <= 0) {
        const err = new Error("Round not running");
        err.code = "ROUND_NOT_RUNNING";
        throw err;
      }
      if (crashAtMs > 0 && requestReceivedAtMs > crashAtMs) {
        const err = new Error("Round already crashed");
        err.code = "ROUND_CRASHED";
        throw err;
      }

      const settleAtMs = crashAtMs > 0
        ? Math.max(runStartsAtMs, Math.min(requestReceivedAtMs, crashAtMs))
        : Math.max(runStartsAtMs, requestReceivedAtMs);
      const currentMultiplier = Math.min(crashPoint, Math.exp(GROWTH_RATE * Math.max(0, (settleAtMs - runStartsAtMs) / 1000)));
      const cashoutMultiplier = round2(currentMultiplier);
      const payout = round2(asNumber(bet.amount) * cashoutMultiplier);
      const houseDebit = computeHouseDebitForBetPayout(bet, payout);

      const [[house]] = await conn.query(
        "SELECT bankroll, total_payout, total_profit, profit_protection_peak FROM house_state WHERE id = 1 FOR UPDATE"
      );
      const newHouseBankroll = round2(asNumber(house.bankroll) - houseDebit);
      const newTotalProfit = round2(asNumber(house.total_profit) - houseDebit);
      const newTotalPayout = round2(asNumber(house.total_payout) + houseDebit);
      const newProfitProtectionPeak = computeProfitProtectionPeak(house.profit_protection_peak, newTotalProfit);
      const settledAt = new Date(requestReceivedAtMs);

      await conn.query(
        `UPDATE bets
         SET status = 'cashed', cashout_multiplier = ?, payout = ?, settled_at = ?
         WHERE id = ?`,
        [cashoutMultiplier, payout, settledAt, bet.id]
      );

      const payoutOut = await applyBetPayoutWithBonusWithConn(conn, auth.id, bet, payout);
      await conn.query(
        `UPDATE house_state
         SET bankroll = ?, total_payout = ?, total_profit = ?, profit_protection_peak = ?
         WHERE id = 1`,
        [newHouseBankroll, newTotalPayout, newTotalProfit, newProfitProtectionPeak]
      );
      await conn.query(
        "UPDATE rounds SET settled_payout = settled_payout + ? WHERE id = ?",
        [payout, bet.round_id]
      );

      const refId = `bet-${bet.id}`;
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (?, 'user', 'credit', ?, ?, 'bet_cashout', ?, ?)`,
        [
          auth.id,
          payoutOut.cashCredit,
          payoutOut.cashBalance,
          refId,
          payoutOut.bonusCredit > 0
            ? `Manual cashout @ ${cashoutMultiplier}x (cash ${payoutOut.cashCredit}, bonus ${payoutOut.bonusCredit})`
            : `Manual cashout @ ${cashoutMultiplier}x`,
        ]
      );
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (NULL, 'house', 'debit', ?, ?, 'bet_cashout', ?, ?)`,
        [houseDebit, newHouseBankroll, refId, `Manual cashout cash payout to user ${auth.id}`]
      );

      return {
        betId: Number(bet.id),
        cashoutMultiplier,
        payout,
        balance: payoutOut.cashBalance,
        bonusBalance: payoutOut.bonusBalance,
        settled: true,
        status: "cashed",
      };
    }), 1);
    if (out === false) {
      json(res, 503, { error: "Cashout temporarily unavailable. Retry immediately." });
      return;
    }

    json(res, 200, { ok: true, cashout: out });
  } catch (err) {
    if (["BET_NOT_FOUND", "BET_SETTLED", "ROUND_NOT_RUNNING", "ROUND_CRASHED"].includes(err.code)) {
      json(res, 409, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Cashout failed" });
  }
}


async function handleRoundStartCompat(req, res) {
  await maybeAdvanceRound();
  const liveRound = await loadLatestRound();
  if (liveRound) {
    roundEngine.current = liveRound;
  }
  const round = roundEngine.current;
  if (!round) {
    json(res, 503, { error: "Round unavailable" });
    return;
  }
  const [[house]] = await pool.query("SELECT target_margin, betting_paused, pause_reason FROM house_state WHERE id = 1");
  const houseEdgePercent = round2(asNumber(house?.target_margin, TARGET_MARGIN) * 100);

  json(res, 200, {
    roundId: round.id,
    // Do not expose exact crash internals to public clients.
    clientSeed: "server-managed",
    houseEdgePercent,
    previousRound: null,
    crashCap: round.crashCap || round.crashPoint,
    crashPoint: round.status === "crashed" ? round2(round.crashPoint) : null,
    roundStatus: round.status,
    waitStartsAt: round.waitStartsAtMs,
    runStartsAt: round.runStartsAtMs,
    multiplier: round2(getCurrentMultiplier(round)),
    serverTime: nowMs(),
    betFinalizeMs: BET_FINALIZE_MS,
    bettingPaused: asNumber(house?.betting_paused, 0) === 1,
    pauseReason: house?.pause_reason || null,
  });
}

async function handleRoundHistory(req, res, urlObj) {
  const limit = clamp(Number(urlObj.searchParams.get("limit")) || 30, 1, 100);
  const [rows] = await pool.query(
    `SELECT crash_point
     FROM rounds
     WHERE crash_point IS NOT NULL
     ORDER BY id DESC
     LIMIT ?`,
    [limit]
  );
  json(res, 200, {
    history: rows
      .map((row) => round2(asNumber(row.crash_point, 0)))
      .filter((v) => Number.isFinite(v) && v >= 1),
    serverTime: nowMs(),
  });
}

function handleRoundVerifyCompat(req, res) {
  // Public verify endpoint intentionally disabled to avoid exposing
  // deterministic round internals via nonce probing.
  void req;
  json(res, 410, { error: "Round verification endpoint is unavailable on public clients." });
}

async function handleAdminNextCrashes(req, res, urlObj) {
  const count = clamp(Number(urlObj.searchParams.get("count")) || 20, 1, 100);
  await maybeAdvanceRound();
  const current = roundEngine.current;
  const values = [];

  const startNonce = current ? current.nonce : 1;
  if (current) {
    const sequenceCap = Number.isFinite(Number(current.crashCap))
      ? Number(current.crashCap)
      : crashPointFromNonce(current.nonce);
    values.push({
      nonce: current.nonce,
      sequenceIndex: ((current.nonce - 1) % FIXED_CRASH_POINTS.length) + 1,
      crashPoint: current.crashPoint,
      sequenceCap,
      actualCrashPoint: current.crashPoint,
      phase: current.status === "waiting" || current.status === "running" ? "current" : "upcoming",
      roundId: current.id,
      status: current.status,
    });
  }

  const remaining = count - values.length;
  for (let i = 0; i < remaining; i += 1) {
    const nonce = startNonce + i + 1;
    const crashPoint = crashPointFromNonce(nonce);
    values.push({
      nonce,
      sequenceIndex: ((nonce - 1) % FIXED_CRASH_POINTS.length) + 1,
      crashPoint,
      sequenceCap: crashPoint,
      actualCrashPoint: null,
      phase: "upcoming",
      roundId: null,
      status: null,
    });
  }

  json(res, 200, {
    activeRound: current
      ? {
        id: current.id,
        nonce: current.nonce,
        crashPoint: current.crashPoint,
        sequenceCap: Number.isFinite(Number(current.crashCap))
          ? Number(current.crashCap)
          : crashPointFromNonce(current.nonce),
        actualCrashPoint: current.crashPoint,
        status: current.status,
      }
      : null,
    fixedSequenceLength: FIXED_CRASH_POINTS.length,
    values,
    serverTime: nowMs(),
  });
}

async function handleAdminMetrics(_req, res) {
  await maybeAdvanceRound();
  await maybeSweepOwnerIncome();
  const current = roundEngine.current;

  const [[house]] = await pool.query("SELECT * FROM house_state WHERE id = 1");
  const [[usersRow]] = await pool.query("SELECT COUNT(*) AS users FROM users");
  const [[openBetsRow]] = await pool.query("SELECT COUNT(*) AS openBets, COALESCE(SUM(amount),0) AS openStake FROM bets WHERE status = 'placed'");
  const [[liabilityRow]] = await pool.query("SELECT COALESCE(SUM(potential_payout),0) AS openLiability FROM bets WHERE status = 'placed'");
  const [[walletsRow]] = await pool.query(
    "SELECT COALESCE(SUM(balance),0) AS totalUserBalances, COALESCE(SUM(bonus_balance),0) AS totalBonusBalances FROM wallets"
  );
  const [[bonusLocksRow]] = await pool.query(
    `SELECT COALESCE(SUM(GREATEST(0, bonus_amount - unlocked_amount)),0) AS totalLockedBonusBalances
     FROM deposit_bonus_locks
     WHERE status = 'locked'`
  );
  const intasendWallet = await fetchIntaSendWalletSnapshot().catch(() => null);
  const [[todayRow]] = await pool.query(
    `SELECT
      COALESCE(SUM(amount),0) AS totalBetAmount,
      COALESCE(SUM(payout),0) AS totalPayoutAmount,
      COUNT(*) AS totalBets
     FROM bets
     WHERE created_at >= CURDATE()`
  );

  const bankroll = round2(asNumber(house.bankroll));
  const totalWagered = round2(asNumber(house.total_wagered));
  const totalPayout = round2(asNumber(house.total_payout));
  const totalProfit = round2(asNumber(house.total_profit));
  const profitProtectionPeak = round2(Math.max(0, asNumber(house.profit_protection_peak, totalProfit * PROFIT_PROTECTION_RATIO)));
  const profitProtectionFloor = profitProtectionPeak;
  const ownerIncomeBalance = round2(asNumber(house.owner_income_balance, 0));
  const ownerIncomeWithdrawn = round2(asNumber(house.owner_income_withdrawn, 0));
  const ownerLastSweepAt = house.owner_last_sweep_at ? new Date(house.owner_last_sweep_at).getTime() : null;
  const ownerNextSweepAt = ownerLastSweepAt ? ownerLastSweepAt + OWNER_INCOME_SWEEP_INTERVAL_MS : nowMs() + OWNER_INCOME_SWEEP_INTERVAL_MS;
  const promoterPolicy = getPromoterPolicyFromHouseRow(house || null);
  const realizedMargin = totalWagered > 0 ? round2((totalProfit / totalWagered) * 100) : 0;
  const openLiability = round2(asNumber(liabilityRow.openLiability, 0));
  const dailyLoss = round2(Math.max(0, -(
    asNumber(todayRow.totalBetAmount) - asNumber(todayRow.totalPayoutAmount)
  )));
  const providerBackedBankroll = intasendWallet ? round2(asNumber(intasendWallet.availableBalance, bankroll)) : bankroll;
  const bankrollProviderDelta = round2(bankroll - providerBackedBankroll);
  const freeLiquidity = round2(Math.max(0, providerBackedBankroll));

  json(res, 200, {
    house: {
      bankroll,
      bankrollDisplay: providerBackedBankroll,
      bankrollSource: intasendWallet ? "intasend_available_balance" : "house_state",
      bankrollProviderDelta,
      bankrollFloor: round2(HOUSE_BANKROLL_FLOOR),
      reserveRatio: 0,
      targetMargin: asNumber(house.target_margin),
      roundLiabilityRatio: asNumber(house.round_liability_ratio),
      singleBetRatio: asNumber(house.single_bet_ratio),
      userRoundMultiplier: asNumber(house.user_round_multiplier),
      totalWagered,
      totalPayout,
      totalProfit,
      profitProtectionRatioPercent: round2(PROFIT_PROTECTION_RATIO * 100),
      profitProtectionPeak,
      profitProtectionFloor,
      adminWithdrawLockedPhone: `0${ADMIN_WITHDRAW_LOCKED_PHONE.slice(3)}`,
      ownerIncomeBalance,
      ownerIncomeWithdrawn,
      bonusVaultBalance: round2(asNumber(house.bonus_vault_balance, 0)),
      bonusVaultWithdrawn: round2(asNumber(house.bonus_vault_withdrawn, 0)),
      promoterCommissionPool: round2(asNumber(house.promoter_commission_pool, 0)),
      promoterCommissionPaidTotal: round2(asNumber(house.promoter_commission_paid_total, 0)),
      ownerLastSweepAt,
      ownerNextSweepAt,
      ownerSweepRatePercent: round2(OWNER_INCOME_SWEEP_RATE * 100),
      ownerSweepIntervalMs: OWNER_INCOME_SWEEP_INTERVAL_MS,
      realizedMarginPercent: realizedMargin,
      reserveFloorAmount: 0,
      freePayoutLiquidity: freeLiquidity,
      bettingPaused: asNumber(house.betting_paused, 0) === 1,
      pauseReason: house.pause_reason || null,
      pauseManualOnly: asNumber(house.pause_manual_only, 0) === 1,
      maintenanceMode: asNumber(house.maintenance_mode, 0) === 1,
      maintenanceNotice: sanitizeMaintenanceNotice(house.maintenance_notice),
      marginFloorPercent: asNumber(house.margin_floor_percent, RISK_MARGIN_FLOOR_PERCENT),
      liquidityFloorAmount: round2(asNumber(house.liquidity_floor_amount, RISK_LIQUIDITY_FLOOR_KES)),
      dailyMaxLossCap: round2(asNumber(house.daily_max_loss_cap, RISK_DAILY_MAX_LOSS_KES)),
      referralDepositBonusEnabled: asNumber(house.referral_deposit_bonus_enabled, 1) === 1,
      referralDepositBonusRatePercent: round2(asNumber(house.referral_deposit_bonus_rate, REFERRAL_DEPOSIT_BONUS_RATE) * 100),
      referralDepositBonusMaxDeposits: Math.max(1, Math.floor(asNumber(house.referral_deposit_bonus_max_deposits, REFERRAL_DEPOSIT_BONUS_MAX_DEPOSITS))),
      bonusWagerMultiplier: round2(asNumber(house.bonus_wager_multiplier, BONUS_WAGER_MULTIPLIER)),
      bonusExpiryDays: Math.max(1, Math.floor(asNumber(house.bonus_expiry_days, BONUS_EXPIRY_DAYS))),
      promoterFirstRewardRatePercent: round2(promoterPolicy.firstRate * 100),
      promoterFirstRewardMaxDeposits: promoterPolicy.firstMaxDeposits,
      promoterStandardRewardRatePercent: round2(promoterPolicy.standardRate * 100),
      promoterTopRewardRatePercent: round2(promoterPolicy.topRate * 100),
      promoterOwnerMinShareRatePercent: round2(promoterPolicy.ownerMinShareRate * 100),
      promoterAutoTierEnabled: !!promoterPolicy.autoTierEnabled,
      promoterTopTierMinReferrals30d: promoterPolicy.topTierMinReferrals30d,
      promoterTopTierMinVolume30d: round2(promoterPolicy.topTierMinVolume30d),
      promoterTopTierMinRewardedDeposits30d: promoterPolicy.topTierMinRewardedDeposits30d,
      promoterTierReviewIntervalMinutes: promoterPolicy.tierReviewIntervalMinutes,
      promoterHoldMinutesStandard: promoterPolicy.holdMinutesStandard,
      promoterHoldMinutesTop: promoterPolicy.holdMinutesTop,
      promoterClaimMinAmount: round2(promoterPolicy.claimMinAmount),
      ownerSweepPaused: asNumber(house.owner_sweep_paused, 0) === 1,
      dailyLossOverrideUntil: house.daily_loss_override_until
        ? new Date(house.daily_loss_override_until).getTime()
        : null,
    },
    live: {
      users: Number(usersRow.users),
      openBets: Number(openBetsRow.openBets),
      openStake: round2(asNumber(openBetsRow.openStake)),
      openLiability,
      bankrollAfterOpenLiability: round2(bankroll - openLiability),
      totalUserBalances: round2(asNumber(walletsRow.totalUserBalances)),
      totalBonusBalances: round2(asNumber(walletsRow.totalBonusBalances)),
      totalLockedBonusBalances: round2(asNumber(bonusLocksRow?.totalLockedBonusBalances, 0)),
      intasendWallet,
      currentRound: current
        ? {
          id: current.id,
          nonce: current.nonce,
          status: current.status,
          crashPoint: current.crashPoint,
          sequenceCap: Number.isFinite(Number(current.crashCap))
            ? Number(current.crashCap)
            : crashPointFromNonce(current.nonce),
          actualCrashPoint: current.crashPoint,
          waitStartsAt: current.waitStartsAtMs,
          runStartsAt: current.runStartsAtMs,
          crashAt: current.crashAtMs,
          nextRoundAt: current.nextRoundAtMs,
          multiplier: round2(getCurrentMultiplier(current)),
          totalWagered: round2(current.totalWagered || 0),
          projectedPayout: round2(current.projectedPayout || 0),
          settledPayout: round2(current.settledPayout || 0),
        }
        : null,
    },
    today: {
      totalBets: Number(todayRow.totalBets),
      totalBetAmount: round2(asNumber(todayRow.totalBetAmount)),
      totalPayoutAmount: round2(asNumber(todayRow.totalPayoutAmount)),
      grossGamingRevenue: round2(asNumber(todayRow.totalBetAmount) - asNumber(todayRow.totalPayoutAmount)),
      dailyLoss,
    },
    serverTime: nowMs(),
  });
}

async function handleAdminGrowthMetrics(_req, res) {
  try {
    const [[usersRow]] = await pool.query("SELECT COUNT(*) AS users FROM users");
    const [[growthUsersRow]] = await pool.query("SELECT COUNT(*) AS growthUsers FROM growth_users");
    const [[referredRow]] = await pool.query(
      "SELECT COUNT(*) AS referredUsers FROM growth_users WHERE referred_by_user_id IS NOT NULL"
    );
    const [[qualifiedRow]] = await pool.query(
      "SELECT COUNT(*) AS qualifiedUsers FROM growth_users WHERE first_qualified_deposit_at IS NOT NULL"
    );
    const [[claimsTodayRow]] = await pool.query(
      "SELECT COUNT(*) AS claimsToday FROM growth_events WHERE event_type = 'daily_claim' AND created_at >= CURDATE()"
    );
    const [[firstBetTodayRow]] = await pool.query(
      "SELECT COUNT(*) AS firstBetAwardsToday FROM growth_events WHERE event_type = 'daily_first_bet' AND created_at >= CURDATE()"
    );
    const [[firstDepositTodayRow]] = await pool.query(
      "SELECT COUNT(*) AS firstDepositAwardsToday FROM growth_events WHERE event_type = 'daily_first_deposit' AND created_at >= CURDATE()"
    );
    const [[pointsRow]] = await pool.query(
      "SELECT COALESCE(SUM(points_balance),0) AS pointsOutstanding, COALESCE(SUM(lifetime_points),0) AS lifetimePoints FROM growth_users"
    );
    const [[bonusWalletsRow]] = await pool.query(
      "SELECT COALESCE(SUM(bonus_balance),0) AS bonusOutstanding, COALESCE(SUM(bonus_rollover_remaining),0) AS bonusRolloverOutstanding FROM wallets"
    );
    const [[bonusLocksRow]] = await pool.query(
      `SELECT COALESCE(SUM(GREATEST(0, bonus_amount - unlocked_amount)),0) AS bonusLockedOutstanding
       FROM deposit_bonus_locks
       WHERE status = 'locked'`
    );
    const [[refBonusRow]] = await pool.query(
      `SELECT COUNT(*) AS bonusCount, COALESCE(SUM(bonus_amount),0) AS bonusIssued
       FROM referral_deposit_bonus`
    );
    const [[refBonusActiveRow]] = await pool.query(
      `SELECT COUNT(*) AS activeCount, COALESCE(SUM(bonus_amount),0) AS activeAmount
       FROM referral_deposit_bonus
       WHERE status = 'active'`
    );
    const [[promotersRow]] = await pool.query(
      `SELECT
         COUNT(*) AS promotersEnabled,
         SUM(CASE WHEN promoter_tier = 'top' THEN 1 ELSE 0 END) AS promotersTopTier
       FROM growth_users
       WHERE promoter_enabled = 1`
    );
    const [[promoterRewardsRow]] = await pool.query(
      `SELECT
         COUNT(*) AS rewardsCount,
         COALESCE(SUM(reward_amount),0) AS rewardsAmount,
         SUM(CASE WHEN reward_status = 'pending' THEN 1 ELSE 0 END) AS pendingCount,
         COALESCE(SUM(CASE WHEN reward_status = 'pending' THEN reward_amount ELSE 0 END),0) AS pendingAmount,
         SUM(CASE WHEN reward_status = 'claimable' THEN 1 ELSE 0 END) AS claimableCount,
         COALESCE(SUM(CASE WHEN reward_status = 'claimable' THEN reward_amount ELSE 0 END),0) AS claimableAmount,
         SUM(CASE WHEN reward_status = 'paid' THEN 1 ELSE 0 END) AS paidCount,
         COALESCE(SUM(CASE WHEN reward_status = 'paid' THEN reward_amount ELSE 0 END),0) AS paidAmount
       FROM promoter_deposit_rewards`
    );
    const [[housePromoterRow]] = await pool.query(
      `SELECT promoter_commission_pool, promoter_commission_paid_total
       FROM house_state
       WHERE id = 1
       LIMIT 1`
    );
    const [leaders] = await pool.query(
      `SELECT g.user_id, g.lifetime_points, g.streak_days, u.phone
       FROM growth_users g
       JOIN users u ON u.id = g.user_id
       ORDER BY g.lifetime_points DESC, g.user_id ASC
       LIMIT 8`
    );

    json(res, 200, {
      growth: {
        users: Number(usersRow.users || 0),
        growthUsers: Number(growthUsersRow.growthUsers || 0),
        referredUsers: Number(referredRow.referredUsers || 0),
        qualifiedUsers: Number(qualifiedRow.qualifiedUsers || 0),
        claimsToday: Number(claimsTodayRow.claimsToday || 0),
        firstBetAwardsToday: Number(firstBetTodayRow.firstBetAwardsToday || 0),
        firstDepositAwardsToday: Number(firstDepositTodayRow.firstDepositAwardsToday || 0),
        pointsOutstanding: Number(pointsRow.pointsOutstanding || 0),
        lifetimePoints: Number(pointsRow.lifetimePoints || 0),
        bonusOutstanding: round2(asNumber(bonusWalletsRow.bonusOutstanding, 0)),
        bonusRolloverOutstanding: round2(asNumber(bonusWalletsRow.bonusRolloverOutstanding, 0)),
        bonusLockedOutstanding: round2(asNumber(bonusLocksRow?.bonusLockedOutstanding, 0)),
        referralDepositBonusIssuedCount: Number(refBonusRow.bonusCount || 0),
        referralDepositBonusIssuedAmount: round2(asNumber(refBonusRow.bonusIssued, 0)),
        referralDepositBonusActiveCount: Number(refBonusActiveRow.activeCount || 0),
        referralDepositBonusActiveAmount: round2(asNumber(refBonusActiveRow.activeAmount, 0)),
        promotersEnabled: Number(promotersRow.promotersEnabled || 0),
        promotersTopTier: Number(promotersRow.promotersTopTier || 0),
        promoterRewardsCount: Number(promoterRewardsRow.rewardsCount || 0),
        promoterRewardsAmount: round2(asNumber(promoterRewardsRow.rewardsAmount, 0)),
        promoterRewardsPendingCount: Number(promoterRewardsRow.pendingCount || 0),
        promoterRewardsPendingAmount: round2(asNumber(promoterRewardsRow.pendingAmount, 0)),
        promoterRewardsClaimableCount: Number(promoterRewardsRow.claimableCount || 0),
        promoterRewardsClaimableAmount: round2(asNumber(promoterRewardsRow.claimableAmount, 0)),
        promoterRewardsPaidCount: Number(promoterRewardsRow.paidCount || 0),
        promoterRewardsPaidAmount: round2(asNumber(promoterRewardsRow.paidAmount, 0)),
        promoterCommissionPool: round2(asNumber(housePromoterRow?.promoter_commission_pool, 0)),
        promoterCommissionPaidTotal: round2(asNumber(housePromoterRow?.promoter_commission_paid_total, 0)),
        leaders: leaders.map((row, idx) => ({
          rank: idx + 1,
          user: maskPhoneForBoard(row.phone),
          lifetimePoints: Number(row.lifetime_points || 0),
          streakDays: Number(row.streak_days || 0),
        })),
      },
      serverTime: nowMs(),
    });
  } catch (err) {
    json(res, 500, { error: err.message || "Growth metrics unavailable" });
  }
}

async function handleAdminKpis(_req, res) {
  try {
    const now = nowMs();
    const windowStart = new Date(now - 24 * 60 * 60 * 1000);

    const [[signupRow]] = await pool.query(
      "SELECT COUNT(*) AS signups24h FROM users WHERE created_at >= ?",
      [windowStart]
    );
    const [[depositRow]] = await pool.query(
      `SELECT
         COUNT(*) AS deposits24hCount,
         COALESCE(SUM(amount),0) AS deposits24hAmount,
         COUNT(DISTINCT user_id) AS depositUsers24h
       FROM wallet_ledger
       WHERE user_id IS NOT NULL
         AND ref_type = 'deposit'
         AND created_at >= ?`,
      [windowStart]
    );
    const [[withdrawRow]] = await pool.query(
      `SELECT
         COUNT(*) AS withdrawals24hCount,
         COALESCE(SUM(amount),0) AS withdrawals24hAmount,
         COUNT(DISTINCT user_id) AS withdrawUsers24h
       FROM wallet_ledger
       WHERE user_id IS NOT NULL
         AND ref_type = 'withdraw'
         AND created_at >= ?`,
      [windowStart]
    );
    const [[bettorRow]] = await pool.query(
      "SELECT COUNT(DISTINCT user_id) AS bettors24h FROM bets WHERE created_at >= ?",
      [windowStart]
    );
    const [[activeRow]] = await pool.query(
      `SELECT COUNT(DISTINCT user_id) AS activeUsers24h
       FROM (
         SELECT user_id FROM bets WHERE created_at >= ?
         UNION
         SELECT user_id FROM wallet_ledger WHERE user_id IS NOT NULL AND created_at >= ?
         UNION
         SELECT user_id FROM feedback_messages WHERE user_id IS NOT NULL AND created_at >= ?
       ) x`,
      [windowStart, windowStart, windowStart]
    );
    const [[firstDepositRow]] = await pool.query(
      `SELECT COUNT(*) AS firstDepositors24h
       FROM (
         SELECT user_id, MIN(created_at) AS first_dep_at
         FROM wallet_ledger
         WHERE user_id IS NOT NULL AND ref_type = 'deposit'
         GROUP BY user_id
       ) t
       WHERE t.first_dep_at >= ?`,
      [windowStart]
    );
    const [[openFeedbackRow]] = await pool.query(
      "SELECT COUNT(*) AS openFeedbackCount FROM feedback_messages WHERE status = 'open'"
    );

    const signups24h = Number(signupRow?.signups24h || 0);
    const depositUsers24h = Number(depositRow?.depositUsers24h || 0);
    const withdrawUsers24h = Number(withdrawRow?.withdrawUsers24h || 0);
    const bettors24h = Number(bettorRow?.bettors24h || 0);
    const activeUsers24h = Number(activeRow?.activeUsers24h || 0);
    const depositConversionRate = signups24h > 0 ? round2((depositUsers24h / signups24h) * 100) : 0;
    const betActivationRate = activeUsers24h > 0 ? round2((bettors24h / activeUsers24h) * 100) : 0;
    const withdrawalRate = depositUsers24h > 0 ? round2((withdrawUsers24h / depositUsers24h) * 100) : 0;

    json(res, 200, {
      kpis: {
        signups24h,
        activeUsers24h,
        bettors24h,
        firstDepositors24h: Number(firstDepositRow?.firstDepositors24h || 0),
        deposits24hCount: Number(depositRow?.deposits24hCount || 0),
        deposits24hAmount: round2(asNumber(depositRow?.deposits24hAmount, 0)),
        depositUsers24h,
        withdrawals24hCount: Number(withdrawRow?.withdrawals24hCount || 0),
        withdrawals24hAmount: round2(asNumber(withdrawRow?.withdrawals24hAmount, 0)),
        withdrawUsers24h,
        openFeedbackCount: Number(openFeedbackRow?.openFeedbackCount || 0),
        depositConversionRate,
        betActivationRate,
        withdrawalRate,
      },
      windowHours: 24,
      serverTime: now,
    });
  } catch (err) {
    json(res, 500, { error: err.message || "KPI metrics unavailable" });
  }
}

async function handleAdminReconciliation(_req, res) {
  try {
    const [[house]] = await pool.query(
      `SELECT bankroll, total_wagered, total_payout, total_profit, owner_income_balance, bonus_vault_balance
       FROM house_state WHERE id = 1 LIMIT 1`
    );
    const [[wallets]] = await pool.query(
      "SELECT COALESCE(SUM(balance),0) AS cashBalances, COALESCE(SUM(bonus_balance),0) AS bonusBalances FROM wallets"
    );
    const [[ledger]] = await pool.query(
      `SELECT
         COALESCE(SUM(CASE WHEN actor='house' AND direction='credit' THEN amount ELSE 0 END),0) AS houseCredits,
         COALESCE(SUM(CASE WHEN actor='house' AND direction='debit' THEN amount ELSE 0 END),0) AS houseDebits,
         COALESCE(SUM(CASE WHEN actor='user' AND direction='credit' THEN amount ELSE 0 END),0) AS userCredits,
         COALESCE(SUM(CASE WHEN actor='user' AND direction='debit' THEN amount ELSE 0 END),0) AS userDebits
       FROM wallet_ledger`
    );
    const [[latestHouseLedger]] = await pool.query(
      `SELECT balance_after
       FROM wallet_ledger
       WHERE actor='house'
       ORDER BY id DESC
       LIMIT 1`
    );
    const [[queue]] = await pool.query(
      `SELECT
         SUM(CASE WHEN status='queued' THEN 1 ELSE 0 END) AS queuedCount,
         COALESCE(SUM(CASE WHEN status='queued' THEN amount ELSE 0 END),0) AS queuedGross,
         COALESCE(SUM(CASE WHEN status='queued' THEN net_amount ELSE 0 END),0) AS queuedNet
       FROM withdrawal_requests`
    );

    const houseCredits = round2(asNumber(ledger.houseCredits, 0));
    const houseDebits = round2(asNumber(ledger.houseDebits, 0));
    const houseLedgerNet = round2(houseCredits - houseDebits);
    const expectedFromLedger = round2(HOUSE_BANKROLL_FLOOR + houseLedgerNet);
    const latestHouseLedgerBalance = round2(asNumber(latestHouseLedger?.balance_after, expectedFromLedger));
    const liveBankroll = round2(asNumber(house.bankroll, 0));
    const bankrollDelta = round2(liveBankroll - latestHouseLedgerBalance);
    const bankrollDeltaFromLedgerNet = round2(liveBankroll - expectedFromLedger);

    json(res, 200, {
      reconciliation: {
        house: {
          bankroll: liveBankroll,
          totalWagered: round2(asNumber(house.total_wagered, 0)),
          totalPayout: round2(asNumber(house.total_payout, 0)),
          totalProfit: round2(asNumber(house.total_profit, 0)),
          ownerIncomeBalance: round2(asNumber(house.owner_income_balance, 0)),
          bonusVaultBalance: round2(asNumber(house.bonus_vault_balance, 0)),
        },
        wallets: {
          cashBalances: round2(asNumber(wallets.cashBalances, 0)),
          bonusBalances: round2(asNumber(wallets.bonusBalances, 0)),
        },
        ledger: {
          houseCredits,
          houseDebits,
          houseLedgerNet,
          expectedBankrollFromLedger: expectedFromLedger,
          latestHouseLedgerBalance,
          userCredits: round2(asNumber(ledger.userCredits, 0)),
          userDebits: round2(asNumber(ledger.userDebits, 0)),
        },
        queue: {
          queuedCount: Number(queue.queuedCount || 0),
          queuedGross: round2(asNumber(queue.queuedGross, 0)),
          queuedNet: round2(asNumber(queue.queuedNet, 0)),
        },
        checks: {
          bankrollDeltaFromLatestHouseLedger: bankrollDelta,
          bankrollDeltaFromLedgerNet,
          healthy: Math.abs(bankrollDelta) <= 0.05,
        },
      },
      serverTime: nowMs(),
    });
  } catch (err) {
    json(res, 500, { error: err.message || "Reconciliation unavailable" });
  }
}

async function handleAdminSystemHealth(_req, res) {
  try {
    const [[queuedRow]] = await pool.query(
      `SELECT
         SUM(CASE WHEN status='queued' THEN 1 ELSE 0 END) AS queuedWithdrawals,
         SUM(CASE WHEN status='failed' THEN 1 ELSE 0 END) AS failedWithdrawals,
         SUM(CASE WHEN status='sent' THEN 1 ELSE 0 END) AS sentWithdrawals
       FROM withdrawal_requests`
    );
    json(res, 200, {
      ok: true,
      system: {
        pid: process.pid,
        uptimeSec: Math.floor(process.uptime()),
        nodeVersion: process.version,
      },
      queues: {
        queuedWithdrawals: Number(queuedRow?.queuedWithdrawals || 0),
        failedWithdrawals: Number(queuedRow?.failedWithdrawals || 0),
        sentWithdrawals: Number(queuedRow?.sentWithdrawals || 0),
      },
      serverTime: nowMs(),
    });
  } catch (err) {
    json(res, 500, { error: err.message || "System health unavailable" });
  }
}

async function handleAdminAuditList(_req, res, urlObj) {
  try {
    const limit = clamp(Number(urlObj.searchParams.get("limit")) || 180, 20, 500);
    const actionFilter = String(urlObj.searchParams.get("action") || "").trim().slice(0, 64);
    const actorFilter = String(urlObj.searchParams.get("actor") || "").trim().slice(0, 64);
    let rows = [];

    if (actionFilter) {
      const [filtered] = await pool.query(
        `SELECT id, actor, action, target_type, target_id, details, ip, created_at
         FROM admin_audit_log
         WHERE action = ?
         ORDER BY id DESC
         LIMIT ?`,
        [actionFilter, limit]
      );
      rows = filtered;
    } else if (actorFilter) {
      const [filtered] = await pool.query(
        `SELECT id, actor, action, target_type, target_id, details, ip, created_at
         FROM admin_audit_log
         WHERE actor = ?
         ORDER BY id DESC
         LIMIT ?`,
        [actorFilter, limit]
      );
      rows = filtered;
    } else {
      const [allRows] = await pool.query(
        `SELECT id, actor, action, target_type, target_id, details, ip, created_at
         FROM admin_audit_log
         ORDER BY id DESC
         LIMIT ?`,
        [limit]
      );
      rows = allRows;
    }

    json(res, 200, {
      rows: rows.map((row) => ({
        id: Number(row.id),
        actor: String(row.actor || ""),
        action: String(row.action || ""),
        targetType: row.target_type ? String(row.target_type) : null,
        targetId: row.target_id ? String(row.target_id) : null,
        details: parseAuditDetails(row.details),
        ip: row.ip ? String(row.ip) : null,
        createdAt: row.created_at ? new Date(row.created_at).getTime() : null,
      })),
      limit,
      serverTime: nowMs(),
    });
  } catch (err) {
    json(res, 500, { error: err.message || "Audit log unavailable" });
  }
}

async function handleAdminRegisteredUsers(_req, res, urlObj) {
  try {
    const limit = clamp(Number(urlObj.searchParams.get("limit")) || 180, 1, 1000);
    const now = nowMs();
    const onlineIds = getOnlineUserIds(now);
    const [[house]] = await pool.query(
      "SELECT referral_deposit_bonus_max_deposits FROM house_state WHERE id = 1 LIMIT 1"
    );
    const maxEligibleDeposits = Math.max(
      1,
      Math.floor(asNumber(house?.referral_deposit_bonus_max_deposits, REFERRAL_DEPOSIT_BONUS_MAX_DEPOSITS))
    );

    const [[totalUsersRow]] = await pool.query("SELECT COUNT(*) AS totalUsers FROM users");
    const [rows] = await pool.query(
      `SELECT u.id, u.phone, u.created_at,
              u.account_state, u.account_state_note, u.account_state_until, u.account_state_changed_at, u.account_state_changed_by,
              COALESCE(w.balance,0) AS balance,
              COALESCE(w.bonus_balance,0) AS bonus_balance,
              g.referral_code,
              g.referred_by_code,
              g.promoter_enabled,
              g.promoter_code,
              g.promoter_activated_at,
              g.promoter_tier,
              g.promo_code_used,
              g.promo_inviter_user_id,
              g.promo_first_deposit_bonus_credited,
              g.promo_deposit_reward_count,
              COALESCE(g.total_referred_users,0) AS total_referred_users,
              COALESCE(g.total_referred_qualified,0) AS total_referred_qualified,
              COALESCE(rb.total_bonus_count,0) AS referral_bonus_total_count,
              COALESCE(rb.total_bonus_amount,0) AS referral_bonus_total_amount,
              COALESCE(rb.claimed_bonus_amount,0) AS referral_bonus_claimed_amount,
              COALESCE(rb.active_bonus_count,0) AS referral_bonus_active_count,
              COALESCE(rb.active_bonus_amount,0) AS referral_bonus_active_amount,
              rb.last_bonus_created_at
       FROM users u
       LEFT JOIN wallets w ON w.user_id = u.id
       LEFT JOIN growth_users g ON g.user_id = u.id
       LEFT JOIN (
         SELECT
           referrer_user_id,
           COUNT(*) AS total_bonus_count,
           COALESCE(SUM(bonus_amount),0) AS total_bonus_amount,
           COALESCE(SUM(CASE WHEN status = 'claimed' THEN bonus_amount ELSE 0 END),0) AS claimed_bonus_amount,
           COALESCE(SUM(CASE WHEN status = 'active' THEN bonus_amount ELSE 0 END),0) AS active_bonus_amount,
           SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_bonus_count,
           MAX(created_at) AS last_bonus_created_at
         FROM referral_deposit_bonus
         GROUP BY referrer_user_id
       ) rb ON rb.referrer_user_id = u.id
       ORDER BY u.id DESC
       LIMIT ?`,
      [limit]
    );

    let onlineInList = 0;
    const users = rows.map((row) => {
      const id = Number(row.id);
      const session = activeUserSessions.get(id) || null;
      const lastSeenAt = session ? Number(session.lastSeenAt || 0) : null;
      const isOnline = onlineIds.has(id);
      const rawState = normalizeAccountState(row.account_state);
      const untilAtMs = row.account_state_until ? new Date(row.account_state_until).getTime() : null;
      const effectiveState = rawState === ACCOUNT_STATE_TEMP_BAN
        && Number.isFinite(untilAtMs)
        && untilAtMs <= now
        ? ACCOUNT_STATE_ACTIVE
        : rawState;
      if (isOnline) onlineInList += 1;
      return {
        id,
        phone: String(row.phone || ""),
        balance: round2(asNumber(row.balance, 0)),
        bonusBalance: round2(asNumber(row.bonus_balance, 0)),
        referralCode: String(row.referral_code || ""),
        referredByCode: String(row.referred_by_code || ""),
        promoterEnabled: Number(row.promoter_enabled || 0) === 1,
        promoterCode: normalizePromoCode(row.promoter_code || "") || "",
        promoterActivatedAt: row.promoter_activated_at ? new Date(row.promoter_activated_at).getTime() : null,
        promoterTier: normalizePromoterTier(row.promoter_tier || "standard"),
        promoCodeUsed: normalizePromoCode(row.promo_code_used || "") || "",
        promoInviterUserId: Number.isInteger(Number(row.promo_inviter_user_id)) && Number(row.promo_inviter_user_id) > 0
          ? Number(row.promo_inviter_user_id)
          : null,
        promoFirstDepositBonusCredited: Number(row.promo_first_deposit_bonus_credited || 0) === 1,
        promoDepositRewardCount: Math.max(0, Number(row.promo_deposit_reward_count || 0)),
        referralsCount: Number(row.total_referred_users || 0),
        qualifiedReferrals: Number(row.total_referred_qualified || 0),
        referralBonusEligibleUsed: Number(row.referral_bonus_total_count || 0),
        referralBonusTotalAmount: round2(asNumber(row.referral_bonus_total_amount, 0)),
        referralBonusClaimedAmount: round2(asNumber(row.referral_bonus_claimed_amount, 0)),
        referralBonusActiveCount: Number(row.referral_bonus_active_count || 0),
        referralBonusActiveAmount: round2(asNumber(row.referral_bonus_active_amount, 0)),
        referralLastActivityAt: row.last_bonus_created_at ? new Date(row.last_bonus_created_at).getTime() : null,
        createdAt: row.created_at ? new Date(row.created_at).getTime() : null,
        accountState: effectiveState,
        accountStateNote: sanitizeAccountStateNote(row.account_state_note),
        accountStateUntil: Number.isFinite(untilAtMs) ? untilAtMs : null,
        accountStateChangedAt: row.account_state_changed_at ? new Date(row.account_state_changed_at).getTime() : null,
        accountStateChangedBy: row.account_state_changed_by ? String(row.account_state_changed_by) : null,
        online: isOnline,
        lastSeenAt: Number.isFinite(lastSeenAt) ? lastSeenAt : null,
      };
    });

    json(res, 200, {
      users,
      summary: {
        totalUsers: Number(totalUsersRow?.totalUsers || 0),
        onlineNow: onlineIds.size,
        onlineInList,
        maxEligibleDeposits,
      },
      serverTime: now,
    });
  } catch (err) {
    json(res, 500, { error: err.message || "Registered users unavailable" });
  }
}

async function findUserBySelectorWithConn(conn, selector, opts = {}) {
  const forUpdate = opts.forUpdate === true;
  const userId = Number(selector?.userId);
  const phone = normalizePhone(selector?.phone || "");
  if (!Number.isInteger(userId) && !phone) return null;
  const lock = forUpdate ? " FOR UPDATE" : "";
  let rows = [];
  if (Number.isInteger(userId) && userId > 0) {
    [rows] = await conn.query(
      `SELECT id, phone FROM users WHERE id = ? LIMIT 1${lock}`,
      [userId]
    );
  } else if (phone) {
    [rows] = await conn.query(
      `SELECT id, phone FROM users WHERE phone = ? LIMIT 1${lock}`,
      [phone]
    );
  }
  if (!rows.length) return null;
  return {
    id: Number(rows[0].id),
    phone: String(rows[0].phone || ""),
  };
}

function buildAccountStatusNotificationMessage(state, note, untilAt) {
  const cleanState = normalizeAccountState(state);
  const cleanNote = sanitizeAccountStateNote(note);
  if (cleanState === ACCOUNT_STATE_ACTIVE) {
    return cleanNote
      ? `Your account access has been restored. Note: ${cleanNote}`
      : "Your account access has been restored. You can continue using CrashLift.";
  }
  if (cleanState === ACCOUNT_STATE_REVIEW) {
    return cleanNote
      ? `Your account is under review: ${cleanNote}`
      : "Your account is under review. Please wait for an admin update.";
  }
  if (cleanState === ACCOUNT_STATE_TEMP_BAN) {
    const untilText = formatUtcDateTime(untilAt);
    if (untilText && cleanNote) return `Your account is temporarily suspended until ${untilText}: ${cleanNote}`;
    if (untilText) return `Your account is temporarily suspended until ${untilText}.`;
    if (cleanNote) return `Your account is temporarily suspended: ${cleanNote}`;
    return "Your account is temporarily suspended.";
  }
  return cleanNote
    ? `Your account is permanently suspended: ${cleanNote}`
    : "Your account is permanently suspended. Contact support for help.";
}

async function handleAdminUserActivity(_req, res, urlObj) {
  try {
    const selector = {
      userId: Number(urlObj.searchParams.get("userId")),
      phone: String(urlObj.searchParams.get("phone") || ""),
    };
    const limit = clamp(Number(urlObj.searchParams.get("limit")) || 220, 20, 800);
    const selected = await findUserBySelectorWithConn(pool, selector, { forUpdate: false });
    if (!selected) {
      json(res, 404, { error: "User not found" });
      return;
    }

    await getUserAccountState(selected.id, { autoLiftExpired: true });
    const [userRows] = await pool.query(
      `SELECT u.id, u.phone, u.created_at,
              u.account_state, u.account_state_note, u.account_state_until, u.account_state_changed_at, u.account_state_changed_by,
              COALESCE(w.balance,0) AS balance,
              COALESCE(w.bonus_balance,0) AS bonus_balance,
              COALESCE(w.bonus_rollover_remaining,0) AS bonus_rollover_remaining,
              g.referral_code, g.referred_by_code,
              COALESCE(g.total_referred_users,0) AS total_referred_users,
              COALESCE(g.total_referred_qualified,0) AS total_referred_qualified
       FROM users u
       LEFT JOIN wallets w ON w.user_id = u.id
       LEFT JOIN growth_users g ON g.user_id = u.id
       WHERE u.id = ?
       LIMIT 1`,
      [selected.id]
    );
    if (!userRows.length) {
      json(res, 404, { error: "User not found" });
      return;
    }

    const userRow = userRows[0];
    const stateRaw = normalizeAccountState(userRow.account_state);
    const stateUntilMs = userRow.account_state_until ? new Date(userRow.account_state_until).getTime() : null;
    const state = stateRaw === ACCOUNT_STATE_TEMP_BAN
      && Number.isFinite(stateUntilMs)
      && stateUntilMs <= nowMs()
      ? ACCOUNT_STATE_ACTIVE
      : stateRaw;

    const [betRows] = await pool.query(
      `SELECT id, round_id, status, amount, payout, auto_cashout, cashout_multiplier, created_at, settled_at
       FROM bets
       WHERE user_id = ?
       ORDER BY id DESC
       LIMIT ?`,
      [selected.id, limit]
    );
    const [ledgerRows] = await pool.query(
      `SELECT id, direction, amount, balance_after, ref_type, ref_id, note, created_at
       FROM wallet_ledger
       WHERE user_id = ?
       ORDER BY id DESC
       LIMIT ?`,
      [selected.id, limit]
    );
    const [feedbackRows] = await pool.query(
      `SELECT id, category, status, message, admin_note, created_at, resolved_at
       FROM feedback_messages
       WHERE user_id = ?
       ORDER BY id DESC
       LIMIT ?`,
      [selected.id, Math.max(20, Math.floor(limit / 2))]
    );
    const [[betStats]] = await pool.query(
      `SELECT COUNT(*) AS total_bets,
              COALESCE(SUM(amount),0) AS total_wagered,
              COALESCE(SUM(payout),0) AS total_payout
       FROM bets
       WHERE user_id = ?`,
      [selected.id]
    );
    const [[walletStats]] = await pool.query(
      `SELECT
        COALESCE(SUM(CASE WHEN ref_type = 'deposit' THEN amount ELSE 0 END),0) AS total_deposits,
        COALESCE(SUM(CASE WHEN ref_type = 'withdraw' THEN amount ELSE 0 END),0) AS total_withdrawals,
        SUM(CASE WHEN ref_type = 'deposit' THEN 1 ELSE 0 END) AS deposit_count,
        SUM(CASE WHEN ref_type = 'withdraw' THEN 1 ELSE 0 END) AS withdrawal_count
       FROM wallet_ledger
       WHERE user_id = ?`,
      [selected.id]
    );

    const activity = [];
    for (const row of betRows) {
      activity.push({
        id: `bet-${Number(row.id)}`,
        source: "bet",
        type: String(row.status || "placed"),
        amount: round2(asNumber(row.amount, 0)),
        payout: round2(asNumber(row.payout, 0)),
        note: `Round ${Number(row.round_id || 0)} | ${String(row.status || "placed")}`
          + (row.cashout_multiplier ? ` @ ${round2(asNumber(row.cashout_multiplier, 0)).toFixed(2)}x` : ""),
        at: row.settled_at ? new Date(row.settled_at).getTime() : new Date(row.created_at).getTime(),
      });
    }
    for (const row of ledgerRows) {
      activity.push({
        id: `ledger-${Number(row.id)}`,
        source: "wallet",
        type: String(row.ref_type || "wallet"),
        direction: String(row.direction || ""),
        amount: round2(asNumber(row.amount, 0)),
        balanceAfter: round2(asNumber(row.balance_after, 0)),
        note: String(row.note || ""),
        refId: String(row.ref_id || ""),
        at: row.created_at ? new Date(row.created_at).getTime() : nowMs(),
      });
    }
    for (const row of feedbackRows) {
      activity.push({
        id: `feedback-${Number(row.id)}`,
        source: "feedback",
        type: String(row.status || "open"),
        note: `[${String(row.category || "general")}] ${String(row.message || "").slice(0, 220)}`,
        adminNote: row.admin_note ? String(row.admin_note) : "",
        at: row.resolved_at ? new Date(row.resolved_at).getTime() : new Date(row.created_at).getTime(),
      });
    }
    activity.sort((a, b) => Number(b.at || 0) - Number(a.at || 0));

    const onlineIds = getOnlineUserIds(nowMs());
    const session = activeUserSessions.get(Number(selected.id)) || null;
    const lastSeenAt = session ? Number(session.lastSeenAt || 0) : null;

    json(res, 200, {
      user: {
        id: Number(userRow.id),
        phone: String(userRow.phone || ""),
        createdAt: userRow.created_at ? new Date(userRow.created_at).getTime() : null,
        online: onlineIds.has(Number(userRow.id)),
        lastSeenAt: Number.isFinite(lastSeenAt) ? lastSeenAt : null,
        balance: round2(asNumber(userRow.balance, 0)),
        bonusBalance: round2(asNumber(userRow.bonus_balance, 0)),
        bonusRolloverRemaining: round2(asNumber(userRow.bonus_rollover_remaining, 0)),
        bonusLockedBalance: await getBonusLockOutstandingBalanceWithConn(pool, selected.id),
        referralCode: String(userRow.referral_code || ""),
        referredByCode: String(userRow.referred_by_code || ""),
        referralsCount: Number(userRow.total_referred_users || 0),
        qualifiedReferrals: Number(userRow.total_referred_qualified || 0),
        accountState: state,
        accountStateNote: sanitizeAccountStateNote(userRow.account_state_note),
        accountStateUntil: Number.isFinite(stateUntilMs) ? stateUntilMs : null,
        accountStateChangedAt: userRow.account_state_changed_at ? new Date(userRow.account_state_changed_at).getTime() : null,
        accountStateChangedBy: userRow.account_state_changed_by ? String(userRow.account_state_changed_by) : null,
      },
      stats: {
        totalBets: Number(betStats?.total_bets || 0),
        totalWagered: round2(asNumber(betStats?.total_wagered, 0)),
        totalPayout: round2(asNumber(betStats?.total_payout, 0)),
        depositCount: Number(walletStats?.deposit_count || 0),
        withdrawalCount: Number(walletStats?.withdrawal_count || 0),
        totalDeposits: round2(asNumber(walletStats?.total_deposits, 0)),
        totalWithdrawals: round2(asNumber(walletStats?.total_withdrawals, 0)),
      },
      activity: activity.slice(0, limit),
      serverTime: nowMs(),
    });
  } catch (err) {
    json(res, 500, { error: err.message || "User activity unavailable" });
  }
}

async function handleAdminUserAccountStateUpdate(req, res) {
  try {
    const body = await readJsonBody(req);
    const rawAction = String(body?.action || "").trim().toLowerCase();
    const action = (
      rawAction === "review" || rawAction === "under_review"
        ? "review"
        : rawAction === "temp_ban" || rawAction === "temp" || rawAction === "temporary"
          ? "temp_ban"
          : rawAction === "perm_ban" || rawAction === "permanent" || rawAction === "ban"
            ? "perm_ban"
            : rawAction === "lift" || rawAction === "unban" || rawAction === "active" || rawAction === "restore"
              ? "lift"
              : null
    );
    if (!action) {
      json(res, 400, { error: "Invalid account action" });
      return;
    }
    const userId = Number(body?.userId);
    const phone = String(body?.phone || "");
    const requestedDurationHours = Number(body?.durationHours);
    const durationHours = clamp(
      Number.isFinite(requestedDurationHours) ? requestedDurationHours : 24,
      1,
      24 * 365
    );
    const note = sanitizeAccountStateNote(body?.note);

    const out = await withTransaction(async (conn) => {
      const selected = await findUserBySelectorWithConn(conn, { userId, phone }, { forUpdate: true });
      if (!selected) {
        const err = new Error("User not found");
        err.code = "USER_NOT_FOUND";
        throw err;
      }

      let nextState = ACCOUNT_STATE_ACTIVE;
      let nextNote = note;
      let nextUntilAt = null;
      if (action === "review") {
        nextState = ACCOUNT_STATE_REVIEW;
        if (!nextNote) nextNote = "Security review in progress.";
      } else if (action === "temp_ban") {
        nextState = ACCOUNT_STATE_TEMP_BAN;
        nextUntilAt = new Date(nowMs() + durationHours * 60 * 60 * 1000);
        if (!nextNote) nextNote = "Temporary suspension applied.";
      } else if (action === "perm_ban") {
        nextState = ACCOUNT_STATE_PERM_BAN;
        if (!nextNote) nextNote = "Account permanently suspended.";
      } else {
        nextState = ACCOUNT_STATE_ACTIVE;
        nextUntilAt = null;
      }

      const changedAt = new Date();
      const changedBy = `admin:${ADMIN_USERNAME}`;
      await conn.query(
        `UPDATE users
         SET account_state = ?, account_state_note = ?, account_state_until = ?,
             account_state_changed_at = ?, account_state_changed_by = ?
         WHERE id = ?`,
        [nextState, nextNote, nextUntilAt, changedAt, changedBy, selected.id]
      );

      const notifMessage = buildAccountStatusNotificationMessage(nextState, nextNote, nextUntilAt);
      await conn.query(
        `INSERT INTO notifications (scope, target_user_id, title, message, created_at)
         VALUES ('user', ?, ?, ?, ?)`,
        [selected.id, "Account Update", notifMessage, changedAt]
      );

      return {
        id: selected.id,
        phone: selected.phone,
        state: nextState,
        note: nextNote,
        untilAt: nextUntilAt ? nextUntilAt.getTime() : null,
        changedAt: changedAt.getTime(),
        changedBy,
        message: notifMessage,
      };
    });

    if (out.state !== ACCOUNT_STATE_ACTIVE) {
      activeUserSessions.delete(Number(out.id));
    }
    await insertAdminAudit({
      actor: `admin:${ADMIN_USERNAME}`,
      action: "user.account_state.update",
      targetType: "user",
      targetId: out.id,
      ip: normalizeIp(getClientIp(req)),
      details: {
        state: out.state,
        note: out.note || null,
        untilAt: out.untilAt,
        changedBy: out.changedBy,
      },
    });

    json(res, 200, {
      ok: true,
      account: out,
      serverTime: nowMs(),
    });
  } catch (err) {
    if (err.code === "USER_NOT_FOUND") {
      json(res, 404, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Failed to update account state" });
  }
}

async function handleAdminGiftStreakPoints(req, res) {
  try {
    const body = await readJsonBody(req);
    const selector = {
      userId: Number(body?.userId),
      phone: String(body?.phone || ""),
    };
    const points = Math.max(1, Math.floor(Number(body?.points)));
    const note = String(body?.note || "").trim().slice(0, 200);
    if (!Number.isFinite(points) || points <= 0 || points > 100000) {
      json(res, 400, { error: "Points must be between 1 and 100000." });
      return;
    }

    const out = await withTransaction(async (conn) => {
      const selected = await findUserBySelectorWithConn(conn, selector, { forUpdate: true });
      if (!selected) {
        const err = new Error("User not found");
        err.code = "USER_NOT_FOUND";
        throw err;
      }
      await ensureGrowthUserWithConn(conn, selected.id);
      const growth = await getGrowthUserWithConn(conn, selected.id, { forUpdate: true });
      if (!growth) {
        const err = new Error("Growth profile unavailable");
        err.code = "GROWTH_MISSING";
        throw err;
      }
      const newPoints = Math.max(0, Number(growth.points_balance || 0)) + points;
      const newLifetime = Math.max(0, Number(growth.lifetime_points || 0)) + points;
      await conn.query(
        `UPDATE growth_users
         SET points_balance = ?, lifetime_points = ?, last_active_on = ?
         WHERE user_id = ?`,
        [newPoints, newLifetime, todayYmd(), selected.id]
      );
      await conn.query(
        `INSERT INTO growth_events (user_id, event_type, points, meta)
         VALUES (?, 'admin_streak_gift', ?, ?)`,
        [
          selected.id,
          points,
          JSON.stringify({
            note: note || null,
            by: `admin:${ADMIN_USERNAME}`,
          }).slice(0, 2000),
        ]
      );
      const message = note
        ? `Support team awarded you +${points} streak points. ${note}`
        : `Support team awarded you +${points} streak points for your activity and feedback.`;
      await insertUserNotificationWithConn(conn, {
        scope: "user",
        targetUserId: selected.id,
        title: "Support bonus awarded",
        message,
      });
      return {
        id: selected.id,
        phone: selected.phone,
        pointsAdded: points,
        pointsBalance: newPoints,
        lifetimePoints: newLifetime,
      };
    });

    await insertAdminAudit({
      actor: `admin:${ADMIN_USERNAME}`,
      action: "growth.streak_points.gift",
      targetType: "user",
      targetId: out.id,
      ip: normalizeIp(getClientIp(req)),
      details: out,
    });
    json(res, 200, { ok: true, gift: out, serverTime: nowMs() });
  } catch (err) {
    if (err.code === "USER_NOT_FOUND") {
      json(res, 404, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Could not gift streak points" });
  }
}

async function handleAdminPromoterUpdate(req, res) {
  try {
    const body = await readJsonBody(req);
    const selector = {
      userId: Number(body?.userId),
      phone: String(body?.phone || ""),
    };
    const enabled = body?.enabled !== false;
    let promoCode = normalizePromoCode(body?.promoCode || "");
    if (enabled && promoCode.length < 4) {
      json(res, 400, { error: "Promo code must be at least 4 characters." });
      return;
    }

    const out = await withTransaction(async (conn) => {
      const selected = await findUserBySelectorWithConn(conn, selector, { forUpdate: true });
      if (!selected) {
        const err = new Error("User not found");
        err.code = "USER_NOT_FOUND";
        throw err;
      }
      await ensureGrowthUserWithConn(conn, selected.id);
      const growth = await getGrowthUserWithConn(conn, selected.id, { forUpdate: true });
      if (!growth) {
        const err = new Error("Growth profile unavailable");
        err.code = "GROWTH_MISSING";
        throw err;
      }

      if (enabled) {
        const [existingRows] = await conn.query(
          "SELECT user_id FROM growth_users WHERE promoter_code = ? AND user_id <> ? LIMIT 1 FOR UPDATE",
          [promoCode, selected.id]
        );
        if (existingRows.length) {
          const err = new Error("Promo code already in use by another account.");
          err.code = "PROMO_CODE_TAKEN";
          throw err;
        }
      } else {
        promoCode = "";
      }

      await conn.query(
        `UPDATE growth_users
         SET promoter_enabled = ?, promoter_code = ?, promoter_activated_at = ?
         WHERE user_id = ?`,
        [enabled ? 1 : 0, promoCode || null, enabled ? new Date() : null, selected.id]
      );

      const title = enabled ? "CrashLift Agencies: profile activated" : "Promoter account paused";
      const message = enabled
        ? `Welcome to CrashLift Agencies. Your promoter profile is now active and your promo code is ${promoCode}. Share it to start earning promoter rewards on qualifying deposits.`
        : "Your promoter profile is currently paused by support. Contact support if you need more details.";
      await insertUserNotificationWithConn(conn, {
        scope: "user",
        targetUserId: selected.id,
        title,
        message,
      });

      return {
        id: selected.id,
        phone: selected.phone,
        promoterEnabled: enabled,
        promoterCode: promoCode || null,
      };
    });

    await insertAdminAudit({
      actor: `admin:${ADMIN_USERNAME}`,
      action: "growth.promoter.update",
      targetType: "user",
      targetId: out.id,
      ip: normalizeIp(getClientIp(req)),
      details: out,
    });
    json(res, 200, { ok: true, promoter: out, serverTime: nowMs() });
  } catch (err) {
    if (err.code === "USER_NOT_FOUND") {
      json(res, 404, { error: err.message });
      return;
    }
    if (err.code === "PROMO_CODE_TAKEN") {
      json(res, 409, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Could not update promoter status" });
  }
}

async function handleAdminPromoterPoolAdjust(req, res) {
  try {
    const body = await readJsonBody(req);
    const action = String(body?.action || "").trim().toLowerCase();
    const amount = round2(Math.max(0, Number(body?.amount || 0)));
    const note = String(body?.note || "").trim().slice(0, 220);
    if (!["credit", "debit"].includes(action)) {
      json(res, 400, { error: "Action must be 'credit' or 'debit'." });
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      json(res, 400, { error: "Amount must be greater than zero." });
      return;
    }

    const out = await withTransaction(async (conn) => {
      const [[house]] = await conn.query(
        `SELECT promoter_commission_pool
         FROM house_state
         WHERE id = 1
         FOR UPDATE`
      );
      if (!house) {
        const err = new Error("House state unavailable");
        err.code = "HOUSE_STATE_MISSING";
        throw err;
      }
      const current = round2(asNumber(house.promoter_commission_pool, 0));
      if (action === "debit" && current + 0.0001 < amount) {
        const err = new Error("Amount exceeds promoter reserve pool.");
        err.code = "PROMOTER_POOL_LOW";
        throw err;
      }
      const next = action === "credit"
        ? round2(current + amount)
        : round2(Math.max(0, current - amount));
      await conn.query(
        "UPDATE house_state SET promoter_commission_pool = ? WHERE id = 1",
        [next]
      );
      await conn.query(
        `INSERT INTO promoter_commission_ledger (direction, amount, balance_after, note)
         VALUES (?, ?, ?, ?)`,
        [
          action,
          amount,
          next,
          note || `Admin ${action} on promoter reserve`,
        ]
      );
      return {
        action,
        amount,
        balanceBefore: current,
        balanceAfter: next,
        note: note || null,
      };
    });

    await insertAdminAudit({
      actor: `admin:${ADMIN_USERNAME}`,
      action: "growth.promoter_pool.adjust",
      targetType: "house_state",
      targetId: 1,
      ip: normalizeIp(getClientIp(req)),
      details: out,
    });

    json(res, 200, { ok: true, adjustment: out, serverTime: nowMs() });
  } catch (err) {
    if (err.code === "PROMOTER_POOL_LOW") {
      json(res, 409, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Could not adjust promoter reserve" });
  }
}

async function handleAdminRiskControlsGet(_req, res) {
  const [[house]] = await pool.query("SELECT * FROM house_state WHERE id = 1");
  if (!house) {
    json(res, 503, { error: "House state unavailable" });
    return;
  }
  const promoterPolicy = getPromoterPolicyFromHouseRow(house || null);

  json(res, 200, {
    controls: {
      bettingPaused: asNumber(house.betting_paused, 0) === 1,
      pauseReason: house.pause_reason || null,
      pauseManualOnly: asNumber(house.pause_manual_only, 0) === 1,
      maintenanceMode: asNumber(house.maintenance_mode, 0) === 1,
      maintenanceNotice: sanitizeMaintenanceNotice(house.maintenance_notice),
      marginFloorPercent: asNumber(house.margin_floor_percent, RISK_MARGIN_FLOOR_PERCENT),
      liquidityFloorAmount: round2(asNumber(house.liquidity_floor_amount, RISK_LIQUIDITY_FLOOR_KES)),
      dailyMaxLossCap: round2(asNumber(house.daily_max_loss_cap, RISK_DAILY_MAX_LOSS_KES)),
      referralDepositBonusEnabled: asNumber(house.referral_deposit_bonus_enabled, 1) === 1,
      referralDepositBonusRatePercent: round2(asNumber(house.referral_deposit_bonus_rate, REFERRAL_DEPOSIT_BONUS_RATE) * 100),
      referralDepositBonusMaxDeposits: Math.max(1, Math.floor(asNumber(house.referral_deposit_bonus_max_deposits, REFERRAL_DEPOSIT_BONUS_MAX_DEPOSITS))),
      bonusWagerMultiplier: round2(asNumber(house.bonus_wager_multiplier, BONUS_WAGER_MULTIPLIER)),
      bonusExpiryDays: Math.max(1, Math.floor(asNumber(house.bonus_expiry_days, BONUS_EXPIRY_DAYS))),
      promoterFirstRewardRatePercent: round2(promoterPolicy.firstRate * 100),
      promoterFirstRewardMaxDeposits: promoterPolicy.firstMaxDeposits,
      promoterStandardRewardRatePercent: round2(promoterPolicy.standardRate * 100),
      promoterTopRewardRatePercent: round2(promoterPolicy.topRate * 100),
      promoterOwnerMinShareRatePercent: round2(promoterPolicy.ownerMinShareRate * 100),
      promoterAutoTierEnabled: !!promoterPolicy.autoTierEnabled,
      promoterTopTierMinReferrals30d: promoterPolicy.topTierMinReferrals30d,
      promoterTopTierMinVolume30d: round2(promoterPolicy.topTierMinVolume30d),
      promoterTopTierMinRewardedDeposits30d: promoterPolicy.topTierMinRewardedDeposits30d,
      promoterTierReviewIntervalMinutes: promoterPolicy.tierReviewIntervalMinutes,
      promoterHoldMinutesStandard: promoterPolicy.holdMinutesStandard,
      promoterHoldMinutesTop: promoterPolicy.holdMinutesTop,
      promoterClaimMinAmount: round2(promoterPolicy.claimMinAmount),
      dailyLossOverrideUntil: house.daily_loss_override_until
        ? new Date(house.daily_loss_override_until).getTime()
        : null,
    },
    serverTime: nowMs(),
  });
}

async function handleAdminRiskControlsUpdate(req, res) {
  try {
    const body = await readJsonBody(req);
    const action = String(body.action || "").trim().toLowerCase();

    const out = await withTransaction(async (conn) => {
      const [[house]] = await conn.query("SELECT * FROM house_state WHERE id = 1 FOR UPDATE");
      if (!house) {
        const err = new Error("House state unavailable");
        err.code = "HOUSE_STATE_MISSING";
        throw err;
      }

      let bettingPaused = asNumber(house.betting_paused, 0) === 1 ? 1 : 0;
      let pauseReason = house.pause_reason || null;
      let pauseManualOnly = asNumber(house.pause_manual_only, 0) === 1 ? 1 : 0;
      let maintenanceMode = asNumber(house.maintenance_mode, 0) === 1 ? 1 : 0;
      let maintenanceNotice = sanitizeMaintenanceNotice(house.maintenance_notice);
      let marginFloorPercent = asNumber(house.margin_floor_percent, RISK_MARGIN_FLOOR_PERCENT);
      let liquidityFloorAmount = round2(asNumber(house.liquidity_floor_amount, RISK_LIQUIDITY_FLOOR_KES));
      let dailyMaxLossCap = round2(asNumber(house.daily_max_loss_cap, RISK_DAILY_MAX_LOSS_KES));
      let referralDepositBonusEnabled = asNumber(house.referral_deposit_bonus_enabled, 1) === 1 ? 1 : 0;
      let referralDepositBonusRate = clamp(asNumber(house.referral_deposit_bonus_rate, REFERRAL_DEPOSIT_BONUS_RATE), 0, 1);
      let referralDepositBonusMaxDeposits = Math.max(1, Math.floor(asNumber(house.referral_deposit_bonus_max_deposits, REFERRAL_DEPOSIT_BONUS_MAX_DEPOSITS)));
      let bonusWagerMultiplier = Math.max(1, asNumber(house.bonus_wager_multiplier, BONUS_WAGER_MULTIPLIER));
      let bonusExpiryDays = Math.max(1, Math.floor(asNumber(house.bonus_expiry_days, BONUS_EXPIRY_DAYS)));
      const promoterPolicy = getPromoterPolicyFromHouseRow(house || null);
      let promoterFirstRewardRate = promoterPolicy.firstRate;
      let promoterFirstRewardMaxDeposits = promoterPolicy.firstMaxDeposits;
      let promoterStandardRewardRate = promoterPolicy.standardRate;
      let promoterTopRewardRate = promoterPolicy.topRate;
      let promoterOwnerMinShareRate = promoterPolicy.ownerMinShareRate;
      let promoterAutoTierEnabled = promoterPolicy.autoTierEnabled ? 1 : 0;
      let promoterTopTierMinReferrals30d = promoterPolicy.topTierMinReferrals30d;
      let promoterTopTierMinVolume30d = promoterPolicy.topTierMinVolume30d;
      let promoterTopTierMinRewardedDeposits30d = promoterPolicy.topTierMinRewardedDeposits30d;
      let promoterTierReviewIntervalMinutes = promoterPolicy.tierReviewIntervalMinutes;
      let promoterHoldMinutesStandard = promoterPolicy.holdMinutesStandard;
      let promoterHoldMinutesTop = promoterPolicy.holdMinutesTop;
      let promoterClaimMinAmount = promoterPolicy.claimMinAmount;
      let ownerSweepPaused = asNumber(house.owner_sweep_paused, 0) === 1 ? 1 : 0;
      let dailyLossOverrideUntil = house.daily_loss_override_until ? new Date(house.daily_loss_override_until) : null;

      if (action === "pause") {
        bettingPaused = 1;
        pauseReason = String(body.reason || "Manually paused by admin").slice(0, 220);
        pauseManualOnly = 1;
      } else if (action === "unpause") {
        bettingPaused = 0;
        pauseReason = null;
        pauseManualOnly = 0;
        const overrideHours = clamp(Number(body.overrideHours) || 24, 1, 72);
        dailyLossOverrideUntil = new Date(nowMs() + overrideHours * 60 * 60 * 1000);
      }

      if (body.marginFloorPercent !== undefined) {
        marginFloorPercent = clamp(Number(body.marginFloorPercent), -50, 100);
      }
      if (body.liquidityFloorAmount !== undefined) {
        liquidityFloorAmount = round2(Math.max(0, Number(body.liquidityFloorAmount)));
      }
      if (body.dailyMaxLossCap !== undefined) {
        dailyMaxLossCap = round2(Math.max(0, Number(body.dailyMaxLossCap)));
      }
      if (body.referralDepositBonusEnabled !== undefined) {
        referralDepositBonusEnabled = body.referralDepositBonusEnabled ? 1 : 0;
      }
      if (body.referralDepositBonusRatePercent !== undefined) {
        referralDepositBonusRate = clamp(Number(body.referralDepositBonusRatePercent) / 100, 0, 1);
      }
      if (body.referralDepositBonusMaxDeposits !== undefined) {
        referralDepositBonusMaxDeposits = Math.max(1, Math.floor(Number(body.referralDepositBonusMaxDeposits)));
      }
      if (body.bonusWagerMultiplier !== undefined) {
        bonusWagerMultiplier = Math.max(1, Number(body.bonusWagerMultiplier));
      }
      if (body.bonusExpiryDays !== undefined) {
        bonusExpiryDays = Math.max(1, Math.floor(Number(body.bonusExpiryDays)));
      }
      if (body.promoterFirstRewardRatePercent !== undefined) {
        promoterFirstRewardRate = clamp(Number(body.promoterFirstRewardRatePercent) / 100, 0, DEPOSIT_PLATFORM_FEE_RATE);
      }
      if (body.promoterFirstRewardMaxDeposits !== undefined) {
        promoterFirstRewardMaxDeposits = Math.max(1, Math.floor(Number(body.promoterFirstRewardMaxDeposits)));
      }
      if (body.promoterStandardRewardRatePercent !== undefined) {
        promoterStandardRewardRate = clamp(Number(body.promoterStandardRewardRatePercent) / 100, 0, DEPOSIT_PLATFORM_FEE_RATE);
      }
      if (body.promoterTopRewardRatePercent !== undefined) {
        promoterTopRewardRate = clamp(Number(body.promoterTopRewardRatePercent) / 100, 0, DEPOSIT_PLATFORM_FEE_RATE);
      }
      if (body.promoterOwnerMinShareRatePercent !== undefined) {
        promoterOwnerMinShareRate = clamp(Number(body.promoterOwnerMinShareRatePercent) / 100, 0, DEPOSIT_PLATFORM_FEE_RATE);
      }
      if (body.promoterAutoTierEnabled !== undefined) {
        promoterAutoTierEnabled = body.promoterAutoTierEnabled ? 1 : 0;
      }
      if (body.promoterTopTierMinReferrals30d !== undefined) {
        promoterTopTierMinReferrals30d = Math.max(1, Math.floor(Number(body.promoterTopTierMinReferrals30d)));
      }
      if (body.promoterTopTierMinVolume30d !== undefined) {
        promoterTopTierMinVolume30d = round2(Math.max(0, Number(body.promoterTopTierMinVolume30d)));
      }
      if (body.promoterTopTierMinRewardedDeposits30d !== undefined) {
        promoterTopTierMinRewardedDeposits30d = Math.max(1, Math.floor(Number(body.promoterTopTierMinRewardedDeposits30d)));
      }
      if (body.promoterTierReviewIntervalMinutes !== undefined) {
        promoterTierReviewIntervalMinutes = Math.max(5, Math.floor(Number(body.promoterTierReviewIntervalMinutes)));
      }
      if (body.promoterHoldMinutesStandard !== undefined) {
        promoterHoldMinutesStandard = Math.max(0, Math.floor(Number(body.promoterHoldMinutesStandard)));
      }
      if (body.promoterHoldMinutesTop !== undefined) {
        promoterHoldMinutesTop = Math.max(0, Math.floor(Number(body.promoterHoldMinutesTop)));
      }
      if (body.promoterClaimMinAmount !== undefined) {
        promoterClaimMinAmount = round2(Math.max(0, Number(body.promoterClaimMinAmount)));
      }
      if (body.ownerSweepPaused !== undefined) {
        ownerSweepPaused = body.ownerSweepPaused ? 1 : 0;
      }

      const maintenanceTouched = body.maintenanceMode !== undefined || body.maintenanceNotice !== undefined;
      if (body.maintenanceMode !== undefined) {
        maintenanceMode = body.maintenanceMode ? 1 : 0;
      }
      if (body.maintenanceNotice !== undefined) {
        maintenanceNotice = sanitizeMaintenanceNotice(body.maintenanceNotice);
      }
      if (maintenanceMode === 1 && !maintenanceNotice) {
        maintenanceNotice = DEFAULT_MAINTENANCE_NOTICE;
      }
      if (maintenanceTouched) {
        const adminPassword = String(body?.adminPassword || "");
        if (!verifyControlPassword(adminPassword, { allowQueue: false })) {
          const err = new Error("Admin password is incorrect");
          err.code = "ADMIN_PASSWORD_CONFIRMATION_FAILED";
          throw err;
        }
      }

      if (
        !Number.isFinite(marginFloorPercent)
        || !Number.isFinite(liquidityFloorAmount)
        || !Number.isFinite(dailyMaxLossCap)
        || !Number.isFinite(referralDepositBonusRate)
        || !Number.isFinite(referralDepositBonusMaxDeposits)
        || !Number.isFinite(bonusWagerMultiplier)
        || !Number.isFinite(bonusExpiryDays)
        || !Number.isFinite(promoterFirstRewardRate)
        || !Number.isFinite(promoterFirstRewardMaxDeposits)
        || !Number.isFinite(promoterStandardRewardRate)
        || !Number.isFinite(promoterTopRewardRate)
        || !Number.isFinite(promoterOwnerMinShareRate)
        || !Number.isFinite(promoterTopTierMinReferrals30d)
        || !Number.isFinite(promoterTopTierMinVolume30d)
        || !Number.isFinite(promoterTopTierMinRewardedDeposits30d)
        || !Number.isFinite(promoterTierReviewIntervalMinutes)
        || !Number.isFinite(promoterHoldMinutesStandard)
        || !Number.isFinite(promoterHoldMinutesTop)
        || !Number.isFinite(promoterClaimMinAmount)
      ) {
        const err = new Error("Invalid control values");
        err.code = "INVALID_CONTROLS";
        throw err;
      }

      await conn.query(
        `UPDATE house_state
         SET betting_paused = ?, pause_reason = ?, pause_manual_only = ?,
             maintenance_mode = ?, maintenance_notice = ?,
             margin_floor_percent = ?, liquidity_floor_amount = ?, daily_max_loss_cap = ?,
             referral_deposit_bonus_enabled = ?, referral_deposit_bonus_rate = ?, referral_deposit_bonus_max_deposits = ?,
             bonus_wager_multiplier = ?, bonus_expiry_days = ?,
             promoter_first_reward_rate = ?, promoter_first_reward_max_deposits = ?,
             promoter_standard_reward_rate = ?, promoter_top_reward_rate = ?, promoter_owner_min_share_rate = ?,
             promoter_auto_tier_enabled = ?, promoter_top_tier_min_referrals_30d = ?, promoter_top_tier_min_volume_30d = ?,
             promoter_top_tier_min_rewarded_deposits_30d = ?, promoter_tier_review_interval_minutes = ?,
             promoter_hold_minutes_standard = ?, promoter_hold_minutes_top = ?, promoter_claim_min_amount = ?,
             owner_sweep_paused = ?,
             daily_loss_override_until = ?
         WHERE id = 1`,
        [
          bettingPaused,
          pauseReason,
          pauseManualOnly,
          maintenanceMode,
          maintenanceNotice,
          marginFloorPercent,
          liquidityFloorAmount,
          dailyMaxLossCap,
          referralDepositBonusEnabled,
          referralDepositBonusRate,
          referralDepositBonusMaxDeposits,
          bonusWagerMultiplier,
          bonusExpiryDays,
          promoterFirstRewardRate,
          promoterFirstRewardMaxDeposits,
          promoterStandardRewardRate,
          promoterTopRewardRate,
          promoterOwnerMinShareRate,
          promoterAutoTierEnabled,
          promoterTopTierMinReferrals30d,
          promoterTopTierMinVolume30d,
          promoterTopTierMinRewardedDeposits30d,
          promoterTierReviewIntervalMinutes,
          promoterHoldMinutesStandard,
          promoterHoldMinutesTop,
          promoterClaimMinAmount,
          ownerSweepPaused,
          dailyLossOverrideUntil ? dailyLossOverrideUntil : null,
        ]
      );

      return {
        bettingPaused: bettingPaused === 1,
        pauseReason: pauseReason || null,
        pauseManualOnly: pauseManualOnly === 1,
        maintenanceMode: maintenanceMode === 1,
        maintenanceNotice: sanitizeMaintenanceNotice(maintenanceNotice),
        marginFloorPercent,
        liquidityFloorAmount,
        dailyMaxLossCap,
        referralDepositBonusEnabled: referralDepositBonusEnabled === 1,
        referralDepositBonusRatePercent: round2(referralDepositBonusRate * 100),
        referralDepositBonusMaxDeposits,
        bonusWagerMultiplier: round2(bonusWagerMultiplier),
        bonusExpiryDays,
        promoterFirstRewardRatePercent: round2(promoterFirstRewardRate * 100),
        promoterFirstRewardMaxDeposits,
        promoterStandardRewardRatePercent: round2(promoterStandardRewardRate * 100),
        promoterTopRewardRatePercent: round2(promoterTopRewardRate * 100),
        promoterOwnerMinShareRatePercent: round2(promoterOwnerMinShareRate * 100),
        promoterAutoTierEnabled: promoterAutoTierEnabled === 1,
        promoterTopTierMinReferrals30d,
        promoterTopTierMinVolume30d: round2(promoterTopTierMinVolume30d),
        promoterTopTierMinRewardedDeposits30d,
        promoterTierReviewIntervalMinutes,
        promoterHoldMinutesStandard,
        promoterHoldMinutesTop,
        promoterClaimMinAmount: round2(promoterClaimMinAmount),
        ownerSweepPaused: ownerSweepPaused === 1,
        dailyLossOverrideUntil: dailyLossOverrideUntil ? dailyLossOverrideUntil.getTime() : null,
      };
    });
    await insertAdminAudit({
      actor: `admin:${ADMIN_USERNAME}`,
      action: "risk.controls.update",
      targetType: "house_state",
      targetId: 1,
      ip: normalizeIp(getClientIp(req)),
      details: out,
    });
    applyRuntimeMaintenanceState(out.maintenanceMode, out.maintenanceNotice);

    json(res, 200, { ok: true, controls: out, serverTime: nowMs() });
  } catch (err) {
    if (err.code === "ADMIN_PASSWORD_CONFIRMATION_FAILED") {
      json(res, 403, { error: err.message || "Admin password is incorrect" });
      return;
    }
    if (err.code === "INVALID_CONTROLS") {
      json(res, 400, { error: "Invalid control values" });
      return;
    }
    json(res, 400, { error: err.message || "Failed to update controls" });
  }
}

async function queueAdminLockedWithdrawalWithConn(conn, opts = {}) {
  await ensureInvestorPortalBootstrappedWithConn(conn);
  const allowBonusVault = opts.allowBonusVault !== false;
  const requestedAmount = opts && opts.requestedAmount !== undefined ? Number(opts.requestedAmount) : null;
  const noBalanceCode = allowBonusVault ? "NO_COMBINED_BALANCE" : "NO_OWNER_INCOME";
  const noBalanceMessage = allowBonusVault
    ? "No balance available in owner + bonus wallets"
    : "No owner income available";
  const exceededCode = allowBonusVault ? "COMBINED_BALANCE_EXCEEDED" : "OWNER_INCOME_EXCEEDED";
  const exceededMessage = allowBonusVault
    ? "Amount exceeds combined wallet balance"
    : "Amount exceeds owner income balance";

  const lockedAccount = await findUserBySelectorWithConn(conn, {
    phone: ADMIN_WITHDRAW_LOCKED_PHONE,
  }, { forUpdate: true });
  if (!lockedAccount) {
    const err = new Error("Admin locked payout account is missing");
    err.code = "ADMIN_LOCKED_PHONE_ACCOUNT_MISSING";
    throw err;
  }

  const [pendingRows] = await conn.query(
    `SELECT id, public_ref, status
     FROM withdrawal_requests
     WHERE phone = ?
       AND request_source = ?
       AND status IN ('queued', 'processing')
     ORDER BY id DESC
     LIMIT 1
     FOR UPDATE`,
    [ADMIN_WITHDRAW_LOCKED_PHONE, WITHDRAW_REQUEST_SOURCE_ADMIN_LOCKED_WALLET]
  );
  if (pendingRows.length) {
    const err = new Error("An admin withdrawal is already being processed");
    err.code = "ADMIN_WITHDRAWAL_PENDING";
    err.pendingRequestId = Number(pendingRows[0].id || 0) || null;
    err.pendingPublicRef = String(pendingRows[0].public_ref || "").trim() || null;
    throw err;
  }

  const [[house]] = await conn.query(
    `SELECT owner_income_balance, owner_income_withdrawn, bonus_vault_balance, bonus_vault_withdrawn
     FROM house_state
     WHERE id = 1
     FOR UPDATE`
  );
  if (!house) {
    const err = new Error("House state unavailable");
    err.code = "HOUSE_STATE_MISSING";
    throw err;
  }

  const ownerBalance = round2(asNumber(house.owner_income_balance, 0));
  const ownerWithdrawn = round2(asNumber(house.owner_income_withdrawn, 0));
  const bonusBalance = allowBonusVault ? round2(asNumber(house.bonus_vault_balance, 0)) : 0;
  const bonusWithdrawn = round2(asNumber(house.bonus_vault_withdrawn, 0));
  const availableBalance = round2(ownerBalance + bonusBalance);
  if (availableBalance <= 0) {
    const err = new Error(noBalanceMessage);
    err.code = noBalanceCode;
    throw err;
  }

  let amount = requestedAmount;
  if (!Number.isFinite(amount) || amount <= 0) amount = availableBalance;
  amount = round2(amount);
  if (amount <= 0) {
    const err = new Error("Invalid amount");
    err.code = "INVALID_AMOUNT";
    throw err;
  }
  if (amount > availableBalance) {
    const err = new Error(exceededMessage);
    err.code = exceededCode;
    err.meta = allowBonusVault ? { combinedBalance: availableBalance } : { ownerIncomeBalance: ownerBalance };
    throw err;
  }

  const b2cFee = round2(computeMpesaSendMoneyFee(amount));
  const netAmount = round2(amount - b2cFee);
  if (netAmount <= 0) {
    const err = new Error("Amount is too small after transaction cost");
    err.code = "NET_TOO_LOW";
    throw err;
  }

  let ownerPortion = round2(Math.min(ownerBalance, amount));
  let bonusPortion = allowBonusVault ? round2(amount - ownerPortion) : 0;
  if (bonusPortion > bonusBalance) {
    bonusPortion = bonusBalance;
    ownerPortion = round2(amount - bonusPortion);
  }

  const newOwnerBalance = round2(ownerBalance - ownerPortion);
  const newOwnerWithdrawn = round2(ownerWithdrawn + ownerPortion);
  const newBonusBalance = round2(bonusBalance - bonusPortion);
  const newBonusWithdrawn = round2(bonusWithdrawn + bonusPortion);
  const publicRef = await allocateUniqueWithdrawalRefWithConn(conn);
  const note = `Admin payout ${publicRef} to ${ADMIN_WITHDRAW_LOCKED_PHONE}; tx cost ${b2cFee}; net ${netAmount}`;
  const investorAdmin = await ensureInvestorAdminAccountWithConn(conn);
  let investorBalanceAfter = round2(asNumber(investorAdmin.balance, 0));
  if (ownerPortion > 0) {
    if (investorBalanceAfter + 0.0001 < ownerPortion) {
      const err = new Error("Owner retained investor balance is too low for this payout");
      err.code = "OWNER_RETAINED_BALANCE_LOW";
      err.meta = {
        ownerRetainedBalance: investorBalanceAfter,
        ownerPortion,
      };
      throw err;
    }
    const investorOut = await applyInvestorBalanceDeltaWithConn(conn, investorAdmin.id, ownerPortion, {
      direction: "debit",
      entryType: "withdraw",
      refId: publicRef,
      note,
      metadata: {
        requestSource: WITHDRAW_REQUEST_SOURCE_ADMIN_LOCKED_WALLET,
        ownerPortion,
        bonusPortion,
      },
      affectsWithdrawn: true,
      markWithdrawal: true,
      accountRow: investorAdmin,
    });
    investorBalanceAfter = round2(asNumber(investorOut?.balance, investorBalanceAfter));
  }

  await conn.query(
    `UPDATE house_state
     SET owner_income_balance = ?, owner_income_withdrawn = ?, bonus_vault_balance = ?, bonus_vault_withdrawn = ?
     WHERE id = 1`,
    [newOwnerBalance, newOwnerWithdrawn, newBonusBalance, newBonusWithdrawn]
  );

  if (ownerPortion > 0) {
    await conn.query(
      `INSERT INTO owner_income_ledger (direction, amount, balance_after, note)
       VALUES ('debit', ?, ?, ?)`,
      [ownerPortion, newOwnerBalance, note]
    );
  }
  if (bonusPortion > 0) {
    await conn.query(
      `INSERT INTO bonus_vault_ledger (direction, amount, balance_after, note)
       VALUES ('debit', ?, ?, ?)`,
      [bonusPortion, newBonusBalance, note]
    );
  }

  const [withdrawReq] = await conn.query(
    `INSERT INTO withdrawal_requests
     (user_id, public_ref, phone, amount, tax, net_amount, b2c_fee, provider_fee, total_platform_cost, admin_surplus,
      request_source, source_owner_amount, source_bonus_amount, investor_account_id, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'queued')`,
    [
      lockedAccount.id,
      publicRef,
      ADMIN_WITHDRAW_LOCKED_PHONE,
      amount,
      0,
      netAmount,
      b2cFee,
      0,
      amount,
      0,
      WITHDRAW_REQUEST_SOURCE_ADMIN_LOCKED_WALLET,
      ownerPortion,
      bonusPortion,
      ownerPortion > 0 ? investorAdmin.id : null,
    ]
  );

  return {
    requestId: Number(withdrawReq.insertId),
    publicRef,
    status: "queued",
    amount,
    phone: `0${ADMIN_WITHDRAW_LOCKED_PHONE.slice(3)}`,
    b2cFee,
    netAmount,
    ownerPortion,
    bonusPortion,
    ownerBalance: newOwnerBalance,
    bonusBalance: newBonusBalance,
    combinedBalance: round2(newOwnerBalance + newBonusBalance),
    ownerWithdrawn: newOwnerWithdrawn,
    bonusWithdrawn: newBonusWithdrawn,
    investorBalance: investorBalanceAfter,
    requestSource: WITHDRAW_REQUEST_SOURCE_ADMIN_LOCKED_WALLET,
  };
}

async function handleAdminOwnerIncomeWithdraw(req, res) {
  try {
    await maybeSweepOwnerIncome({ force: true });
    const body = await readJsonBody(req);
    const requestedAmount = body && body.amount !== undefined ? Number(body.amount) : null;

    const out = await withTransaction(async (conn) => queueAdminLockedWithdrawalWithConn(conn, {
      requestedAmount,
      allowBonusVault: false,
    }));
    await insertAdminAudit({
      actor: `admin:${ADMIN_USERNAME}`,
      action: "owner_income.withdraw",
      targetType: "owner_income_vault",
      targetId: "house:1",
      ip: normalizeIp(getClientIp(req)),
      details: out,
    });

    json(res, 200, { ok: true, withdrawal: out, serverTime: nowMs() });
    setImmediate(() => {
      maybeProcessQueuedWithdrawals().catch((queueErr) => {
        console.error(`Immediate admin owner-income payout tick failed for request #${out.requestId}:`, queueErr.message || queueErr);
      });
    });
  } catch (err) {
    if (err.code === "NO_OWNER_INCOME" || err.code === "INVALID_AMOUNT" || err.code === "NET_TOO_LOW") {
      json(res, 400, { error: err.message });
      return;
    }
    if (err.code === "ADMIN_LOCKED_PHONE_ACCOUNT_MISSING") {
      json(res, 503, { error: err.message || "Admin payout account is unavailable" });
      return;
    }
    if (err.code === "OWNER_INCOME_EXCEEDED") {
      json(res, 409, { error: err.message, details: err.meta || null });
      return;
    }
    if (err.code === "OWNER_RETAINED_BALANCE_LOW") {
      json(res, 409, { error: err.message, details: err.meta || null });
      return;
    }
    if (err.code === "ADMIN_WITHDRAWAL_PENDING") {
      json(res, 409, {
        error: err.message || "An admin withdrawal is already being processed",
        pendingRequestId: err.pendingRequestId || null,
        pendingPublicRef: err.pendingPublicRef || null,
      });
      return;
    }
    json(res, 400, { error: err.message || "Owner income withdraw failed" });
  }
}

async function handleAdminOwnerIncomeHistory(_req, res, urlObj) {
  try {
    const limit = clamp(Math.floor(Number(urlObj.searchParams.get("limit")) || 100), 1, 500);
    const requestedDirection = String(urlObj.searchParams.get("direction") || "credit")
      .trim()
      .toLowerCase();
    const direction = requestedDirection === "debit" || requestedDirection === "all"
      ? requestedDirection
      : "credit";

    let rows = [];
    if (direction === "all") {
      const [allRows] = await pool.query(
        `SELECT id, direction, amount, balance_after, note, created_at
         FROM owner_income_ledger
         ORDER BY id DESC
         LIMIT ?`,
        [limit]
      );
      rows = allRows;
    } else {
      const [filteredRows] = await pool.query(
        `SELECT id, direction, amount, balance_after, note, created_at
         FROM owner_income_ledger
         WHERE direction = ?
         ORDER BY id DESC
         LIMIT ?`,
        [direction, limit]
      );
      rows = filteredRows;
    }

    json(res, 200, {
      history: rows.map((row) => ({
        id: Number(row.id),
        direction: String(row.direction || "credit"),
        amount: round2(asNumber(row.amount, 0)),
        balanceAfter: round2(asNumber(row.balance_after, 0)),
        note: row.note || null,
        createdAt: row.created_at ? new Date(row.created_at).getTime() : null,
      })),
      direction,
      limit,
      serverTime: nowMs(),
    });
  } catch (err) {
    json(res, 500, { error: err.message || "Owner income history unavailable" });
  }
}

async function handleAdminBonusVaultGet(_req, res, urlObj) {
  try {
    const limit = clamp(Math.floor(Number(urlObj.searchParams.get("limit")) || 120), 1, 500);
    const [[house]] = await pool.query(
      "SELECT bonus_vault_balance, bonus_vault_withdrawn FROM house_state WHERE id = 1"
    );
    const [rows] = await pool.query(
      `SELECT id, direction, amount, balance_after, note, created_at
       FROM bonus_vault_ledger
       ORDER BY id DESC
       LIMIT ?`,
      [limit]
    );

    json(res, 200, {
      vault: {
        balance: round2(asNumber(house?.bonus_vault_balance, 0)),
        withdrawn: round2(asNumber(house?.bonus_vault_withdrawn, 0)),
      },
      history: rows.map((row) => ({
        id: Number(row.id),
        direction: String(row.direction || "credit"),
        amount: round2(asNumber(row.amount, 0)),
        balanceAfter: round2(asNumber(row.balance_after, 0)),
        note: row.note || null,
        createdAt: row.created_at ? new Date(row.created_at).getTime() : null,
      })),
      limit,
      serverTime: nowMs(),
    });
  } catch (err) {
    json(res, 500, { error: err.message || "Bonus vault unavailable" });
  }
}

async function handleAdminBonusVaultWithdraw(req, res) {
  try {
    const body = await readJsonBody(req);
    const requestedAmount = body && body.amount !== undefined ? Number(body.amount) : null;

    const out = await withTransaction(async (conn) => {
      const [[house]] = await conn.query(
        "SELECT bonus_vault_balance, bonus_vault_withdrawn FROM house_state WHERE id = 1 FOR UPDATE"
      );
      const balance = round2(asNumber(house?.bonus_vault_balance, 0));
      if (balance <= 0) {
        const err = new Error("No bonus vault balance available");
        err.code = "NO_VAULT_BALANCE";
        throw err;
      }

      let amount = requestedAmount;
      if (!Number.isFinite(amount) || amount <= 0) amount = balance;
      amount = round2(amount);
      if (amount <= 0) {
        const err = new Error("Invalid amount");
        err.code = "INVALID_AMOUNT";
        throw err;
      }
      if (amount > balance) {
        const err = new Error("Amount exceeds bonus vault balance");
        err.code = "VAULT_EXCEEDED";
        throw err;
      }

      const newBalance = round2(balance - amount);
      const newWithdrawn = round2(asNumber(house?.bonus_vault_withdrawn, 0) + amount);
      await conn.query(
        "UPDATE house_state SET bonus_vault_balance = ?, bonus_vault_withdrawn = ? WHERE id = 1",
        [newBalance, newWithdrawn]
      );
      await conn.query(
        `INSERT INTO bonus_vault_ledger (direction, amount, balance_after, note)
         VALUES ('debit', ?, ?, ?)`,
        [amount, newBalance, "Manual bonus vault withdrawal"]
      );
      return {
        amount,
        balance: newBalance,
        withdrawn: newWithdrawn,
      };
    });
    await insertAdminAudit({
      actor: `admin:${ADMIN_USERNAME}`,
      action: "bonus_vault.withdraw",
      targetType: "bonus_vault",
      targetId: "house:1",
      ip: normalizeIp(getClientIp(req)),
      details: out,
    });

    json(res, 200, { ok: true, withdrawal: out, serverTime: nowMs() });
  } catch (err) {
    if (err.code === "NO_VAULT_BALANCE" || err.code === "INVALID_AMOUNT") {
      json(res, 400, { error: err.message });
      return;
    }
    if (err.code === "VAULT_EXCEEDED") {
      json(res, 409, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Bonus vault withdrawal failed" });
  }
}

async function handleAdminCombinedWalletWithdraw(req, res) {
  try {
    const now = nowMs();
    if (adminCombinedWithdrawLastAt > 0 && ADMIN_COMBINED_WITHDRAW_COOLDOWN_MS > 0) {
      const elapsed = now - adminCombinedWithdrawLastAt;
      if (elapsed < ADMIN_COMBINED_WITHDRAW_COOLDOWN_MS) {
        const retryAfterSec = Math.max(1, Math.ceil((ADMIN_COMBINED_WITHDRAW_COOLDOWN_MS - elapsed) / 1000));
        res.setHeader("Retry-After", String(retryAfterSec));
        json(res, 429, { error: "Please wait before making another admin withdrawal", retryAfterSec });
        return;
      }
    }

    await maybeSweepOwnerIncome({ force: true });
    const body = await readJsonBody(req);
    const requestedAmount = body && body.amount !== undefined ? Number(body.amount) : null;
    const adminPassword = String(body?.adminPassword || "");
    if (!adminPassword || !timingSafeEqualText(adminPassword, ADMIN_PASSWORD)) {
      const err = new Error("Admin password confirmation failed");
      err.code = "ADMIN_PASSWORD_CONFIRMATION_FAILED";
      throw err;
    }

    const out = await withTransaction(async (conn) => queueAdminLockedWithdrawalWithConn(conn, {
      requestedAmount,
      allowBonusVault: true,
    }));

    await insertAdminAudit({
      actor: `admin:${ADMIN_USERNAME}`,
      action: "admin.wallets.withdraw",
      targetType: "admin_combined_wallet",
      targetId: "house:1",
      ip: normalizeIp(getClientIp(req)),
      details: out,
    });
    adminCombinedWithdrawLastAt = nowMs();

    json(res, 200, { ok: true, withdrawal: out, serverTime: nowMs() });
    setImmediate(() => {
      maybeProcessQueuedWithdrawals().catch((queueErr) => {
        console.error(`Immediate admin combined payout tick failed for request #${out.requestId}:`, queueErr.message || queueErr);
      });
    });
  } catch (err) {
    if (
      err.code === "NO_COMBINED_BALANCE"
      || err.code === "INVALID_AMOUNT"
      || err.code === "NET_TOO_LOW"
    ) {
      json(res, 400, { error: err.message });
      return;
    }
    if (err.code === "ADMIN_PASSWORD_CONFIRMATION_FAILED") {
      json(res, 401, { error: err.message });
      return;
    }
    if (err.code === "COMBINED_BALANCE_EXCEEDED") {
      json(res, 409, { error: err.message, details: err.meta || null });
      return;
    }
    if (err.code === "OWNER_RETAINED_BALANCE_LOW") {
      json(res, 409, { error: err.message, details: err.meta || null });
      return;
    }
    if (err.code === "ADMIN_LOCKED_PHONE_ACCOUNT_MISSING") {
      json(res, 503, { error: err.message || "Admin payout account is unavailable" });
      return;
    }
    if (err.code === "ADMIN_WITHDRAWAL_PENDING") {
      json(res, 409, {
        error: err.message || "An admin withdrawal is already being processed",
        pendingRequestId: err.pendingRequestId || null,
        pendingPublicRef: err.pendingPublicRef || null,
      });
      return;
    }
    json(res, 400, { error: err.message || "Combined wallet withdrawal failed" });
  }
}

function getAdminAttemptState(ipRaw, now = nowMs()) {
  const ip = normalizeIp(ipRaw);
  const entry = adminAuthAttempts.get(ip) || {
    count: 0,
    windowStart: now,
    lockedUntil: 0,
  };
  if (now - entry.windowStart > ADMIN_WINDOW_MS) {
    entry.count = 0;
    entry.windowStart = now;
    entry.lockedUntil = 0;
  }
  return { ip, entry };
}

function registerAdminAuthFailure(ip, entry, now = nowMs()) {
  entry.count += 1;
  if (ADMIN_MAX_FAILURES > 0 && entry.count >= ADMIN_MAX_FAILURES) {
    entry.lockedUntil = now + ADMIN_LOCK_MS;
    entry.count = 0;
    entry.windowStart = now;
  }
  adminAuthAttempts.set(ip, entry);
  return entry;
}

function clearAdminAuthFailures(ip, entry, now = nowMs()) {
  entry.count = 0;
  entry.windowStart = now;
  entry.lockedUntil = 0;
  adminAuthAttempts.set(ip, entry);
}

function getQueueAttemptState(ipRaw, now = nowMs()) {
  const ip = normalizeIp(ipRaw);
  const entry = queueAuthAttempts.get(ip) || {
    count: 0,
    windowStart: now,
    lockedUntil: 0,
  };
  if (now - entry.windowStart > ADMIN_QUEUE_WINDOW_MS) {
    entry.count = 0;
    entry.windowStart = now;
    entry.lockedUntil = 0;
  }
  return { ip, entry };
}

function registerQueueAuthFailure(ip, entry, now = nowMs()) {
  entry.count += 1;
  if (ADMIN_QUEUE_MAX_FAILURES > 0 && entry.count >= ADMIN_QUEUE_MAX_FAILURES) {
    entry.lockedUntil = now + ADMIN_QUEUE_LOCK_MS;
    entry.count = 0;
    entry.windowStart = now;
  }
  queueAuthAttempts.set(ip, entry);
  return entry;
}

function clearQueueAuthFailures(ip, entry, now = nowMs()) {
  entry.count = 0;
  entry.windowStart = now;
  entry.lockedUntil = 0;
  queueAuthAttempts.set(ip, entry);
}

function makeUserLoginAttemptKey(phone, ipRaw) {
  return `${String(phone || "").trim()}|${normalizeIp(ipRaw)}`;
}

function getUserLoginAttemptState(phone, ipRaw, now = nowMs()) {
  const key = makeUserLoginAttemptKey(phone, ipRaw);
  const entry = userLoginAttempts.get(key) || {
    count: 0,
    windowStart: now,
    lockedUntil: 0,
  };
  if (now - entry.windowStart > USER_LOGIN_WINDOW_MS) {
    entry.count = 0;
    entry.windowStart = now;
    entry.lockedUntil = 0;
  }
  return { key, entry };
}

function registerUserLoginFailure(key, entry, now = nowMs()) {
  entry.count += 1;
  if (entry.count >= USER_LOGIN_MAX_FAILURES) {
    entry.lockedUntil = now + USER_LOGIN_LOCK_MS;
    entry.count = 0;
    entry.windowStart = now;
  }
  userLoginAttempts.set(key, entry);
  return entry;
}

function clearUserLoginFailures(key, entry, now = nowMs()) {
  entry.count = 0;
  entry.windowStart = now;
  entry.lockedUntil = 0;
  userLoginAttempts.set(key, entry);
}

function clearUserLoginFailuresForPhone(phone, now = nowMs()) {
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) return;
  const prefix = `${normalizedPhone}|`;
  for (const [key, entry] of userLoginAttempts.entries()) {
    if (!String(key).startsWith(prefix)) continue;
    clearUserLoginFailures(key, entry, now);
  }
}

function clearInvestorLoginFailuresForPhone(phone, now = nowMs()) {
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) return;
  const prefix = `${normalizedPhone}|`;
  for (const [key, entry] of investorLoginAttempts.entries()) {
    if (!String(key).startsWith(prefix)) continue;
    clearInvestorLoginFailures(key, entry, now);
  }
}

function makeInvestorLoginAttemptKey(phone, ip) {
  const normalizedPhone = normalizePhone(phone);
  const normalizedIp = normalizeIp(ip);
  return `${normalizedPhone || "unknown"}|${normalizedIp || "unknown"}`;
}

function getInvestorLoginAttemptState(phone, ipRaw, now = nowMs()) {
  const key = makeInvestorLoginAttemptKey(phone, ipRaw);
  const entry = investorLoginAttempts.get(key) || {
    count: 0,
    windowStart: now,
    lockedUntil: 0,
  };
  if (now - entry.windowStart > INVESTOR_LOGIN_WINDOW_MS) {
    entry.count = 0;
    entry.windowStart = now;
    entry.lockedUntil = 0;
  }
  return { key, entry };
}

function registerInvestorLoginFailure(key, entry, now = nowMs()) {
  entry.count += 1;
  if (entry.count >= INVESTOR_LOGIN_MAX_FAILURES) {
    entry.lockedUntil = now + INVESTOR_LOGIN_LOCK_MS;
    entry.count = 0;
    entry.windowStart = now;
  }
  investorLoginAttempts.set(key, entry);
  return entry;
}

function clearInvestorLoginFailures(key, entry, now = nowMs()) {
  entry.count = 0;
  entry.windowStart = now;
  entry.lockedUntil = 0;
  investorLoginAttempts.set(key, entry);
}

async function handleAdminAuthLogin(req, res) {
  const now = nowMs();
  const { ip, entry } = getAdminAttemptState(getClientIp(req), now);

  if (entry.lockedUntil > now) {
    const retryAfterSec = Math.ceil((entry.lockedUntil - now) / 1000);
    json(res, 429, {
      error: "Too many admin login attempts. Try again later.",
      retryAfterSec,
    });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const username = String(body?.username || "").trim();
    const password = String(body?.password || "");
    if (!username || !password) {
      json(res, 400, { error: "Username and password are required." });
      return;
    }

    const authorized = timingSafeEqualText(username, ADMIN_USERNAME)
      && timingSafeEqualText(password, ADMIN_PASSWORD);

    if (!authorized) {
      const updated = registerAdminAuthFailure(ip, entry, nowMs());
      const locked = updated.lockedUntil > nowMs();
      const retryAfterSec = locked ? Math.ceil((updated.lockedUntil - nowMs()) / 1000) : null;
      const attemptsRemaining = locked ? 0 : Math.max(0, ADMIN_MAX_FAILURES - updated.count);
      insertAdminAudit({
        actor: `admin:${ADMIN_USERNAME}`,
        action: "admin_auth.login_failed",
        targetType: "admin_portal",
        targetId: ADMIN_USERNAME,
        ip,
        details: {
          username,
          attemptsRemaining,
          locked,
        },
      });
      json(res, 401, {
        error: "Invalid admin credentials.",
        attemptsRemaining,
        ...(retryAfterSec ? { retryAfterSec } : {}),
      });
      return;
    }

    clearAdminAuthFailures(ip, entry, nowMs());
    const token = createAdminSession(req);
    setAdminAuthCookie(req, res, token);
    await insertAdminAudit({
      actor: `admin:${ADMIN_USERNAME}`,
      action: "admin_auth.login_success",
      targetType: "admin_portal",
      targetId: ADMIN_USERNAME,
      ip,
      details: {
        expiresInSec: Math.floor(ADMIN_SESSION_TTL_MS / 1000),
      },
    });
    json(res, 200, {
      ok: true,
      authenticated: true,
      username: ADMIN_USERNAME,
      expiresInSec: Math.floor(ADMIN_SESSION_TTL_MS / 1000),
      serverTime: nowMs(),
    });
  } catch (err) {
    json(res, 400, { error: err.message || "Admin login failed" });
  }
}

function handleAdminAuthStatus(req, res) {
  const session = getAdminSession(req);
  if (!session) {
    json(res, 200, { authenticated: false });
    return;
  }
  json(res, 200, {
    authenticated: true,
    username: ADMIN_USERNAME,
    serverTime: nowMs(),
  });
}

function handleAdminAuthLogout(req, res) {
  invalidateAdminSession(req);
  clearAdminAuthCookie(req, res);
  json(res, 200, { ok: true });
}

async function handleQueueAuthLogin(req, res) {
  const now = nowMs();
  const { ip, entry } = getQueueAttemptState(getClientIp(req), now);

  if (entry.lockedUntil > now) {
    const retryAfterSec = Math.ceil((entry.lockedUntil - now) / 1000);
    json(res, 429, {
      error: "Too many queue login attempts. Try again later.",
      retryAfterSec,
    });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const username = String(body?.username || "").trim();
    const password = String(body?.password || "");
    if (!username || !password) {
      json(res, 400, { error: "Username and password are required." });
      return;
    }

    const authorized = timingSafeEqualText(username, ADMIN_QUEUE_USERNAME)
      && timingSafeEqualText(password, ADMIN_QUEUE_PASSWORD);
    if (!authorized) {
      const updated = registerQueueAuthFailure(ip, entry, nowMs());
      const locked = updated.lockedUntil > nowMs();
      const retryAfterSec = locked ? Math.ceil((updated.lockedUntil - nowMs()) / 1000) : null;
      const attemptsRemaining = locked || ADMIN_QUEUE_MAX_FAILURES <= 0
        ? null
        : Math.max(0, ADMIN_QUEUE_MAX_FAILURES - updated.count);
      json(res, 401, {
        error: "Invalid queue credentials.",
        attemptsRemaining,
        ...(retryAfterSec ? { retryAfterSec } : {}),
      });
      return;
    }

    clearQueueAuthFailures(ip, entry, nowMs());
    const token = createQueueSession(req);
    setQueueAuthCookie(req, res, token);
    json(res, 200, {
      ok: true,
      authenticated: true,
      username: ADMIN_QUEUE_USERNAME,
      expiresInSec: Math.floor(ADMIN_QUEUE_SESSION_TTL_MS / 1000),
      serverTime: nowMs(),
    });
  } catch (err) {
    json(res, 400, { error: err.message || "Queue login failed" });
  }
}

function handleQueueAuthStatus(req, res) {
  const session = getQueueSession(req);
  if (!session) {
    json(res, 200, { authenticated: false });
    return;
  }
  json(res, 200, {
    authenticated: true,
    username: ADMIN_QUEUE_USERNAME,
    serverTime: nowMs(),
  });
}

function handleQueueAuthLogout(req, res) {
  invalidateQueueSession(req);
  clearQueueAuthCookie(req, res);
  json(res, 200, { ok: true });
}

function requireAdminAuth(req, res) {
  const session = getAdminSession(req);
  if (!session) {
    json(res, 401, { error: "Admin authentication required" });
    return false;
  }
  return true;
}

function requireQueueAuth(req, res) {
  const session = getQueueSession(req);
  if (!session) {
    json(res, 401, { error: "Queue authentication required" });
    return false;
  }
  return true;
}

function serveStaticRequestedPath(req, res, requestedPath, opts = {}) {
  const cleanPath = path.normalize(requestedPath).replace(/^\.+/, "");
  const requested = cleanPath.startsWith("/") ? cleanPath : `/${cleanPath}`;
  const filePath = path.join(ROOT, requested);
  applySecurityHeaders(req, res, opts);

  if (!filePath.startsWith(ROOT)) {
    text(res, 403, "Forbidden");
    return;
  }

  fs.stat(filePath, (statErr, stats) => {
    if (statErr || !stats || !stats.isFile()) {
      text(res, 404, "Not found");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const etag = `W/"${stats.size}-${Math.floor(stats.mtimeMs)}"`;
    const ifNoneMatch = String(req.headers["if-none-match"] || "");
    const cacheControl = staticCacheControlFor(ext);

    if (ifNoneMatch && ifNoneMatch === etag) {
      res.writeHead(304, {
        ETag: etag,
        "Cache-Control": cacheControl,
      });
      res.end();
      return;
    }

    fs.readFile(filePath, (readErr, data) => {
      if (readErr) {
        text(res, 404, "Not found");
        return;
      }

      res.writeHead(200, {
        "Content-Type": mimeTypes[ext] || "application/octet-stream",
        "Cache-Control": cacheControl,
        ETag: etag,
      });
      if (req.method === "HEAD") {
        res.end();
        return;
      }
      res.end(data);
    });
  });
}

function serveStatic(req, res) {
  const urlPath = new URL(req.url, `http://${req.headers.host}`).pathname;
  const requested = urlPath === "/" ? "/index.html" : urlPath;
  serveStaticRequestedPath(req, res, requested, { admin: false });
}

function serveInvestorStatic(req, res) {
  const urlPath = new URL(req.url, `http://${req.headers.host}`).pathname;
  const requestedUrl = new URL(req.url, `http://${req.headers.host}`);
  if (urlPath === "/" || urlPath === "/investors.html") {
    if (requestedUrl.searchParams.get("v") !== INVESTOR_UI_BUILD_TAG) {
      const location = `/investors.html?v=${encodeURIComponent(INVESTOR_UI_BUILD_TAG)}`;
      res.writeHead(302, { Location: location, "Cache-Control": "no-store" });
      res.end();
      return;
    }
  }
  const requested = urlPath === "/" ? "/investors.html" : urlPath;
  serveStaticRequestedPath(req, res, requested, { admin: false });
}

function loadTlsOptions() {
  if (!TLS_KEY_PATH || !TLS_CERT_PATH) return null;
  try {
    const options = {
      key: fs.readFileSync(path.resolve(ROOT, TLS_KEY_PATH)),
      cert: fs.readFileSync(path.resolve(ROOT, TLS_CERT_PATH)),
    };
    if (TLS_CA_PATH) {
      options.ca = fs.readFileSync(path.resolve(ROOT, TLS_CA_PATH));
    }
    return options;
  } catch (err) {
    console.error(`TLS config error: ${err.message}`);
    return null;
  }
}

function redirectToHttps(req, res, targetPort) {
  applySecurityHeaders(req, res, { admin: false });
  const rawHost = String(req.headers.host || "localhost");
  let hostname = "localhost";
  try {
    hostname = new URL(`http://${rawHost}`).hostname;
  } catch {
    hostname = rawHost;
  }
  const bracketedHost = hostname.includes(":") ? `[${hostname}]` : hostname;
  const portPart = targetPort === 443 ? "" : `:${targetPort}`;
  const location = `https://${bracketedHost}${portPart}${req.url || "/"}`;
  res.writeHead(308, { Location: location, "Cache-Control": "no-store" });
  res.end("Use HTTPS");
}

const MAINTENANCE_ALLOWED_PUBLIC_APIS = new Set([
  "GET:/api/health",
  "GET:/api/game/state",
  "POST:/api/feedback",
  "GET:/api/feedback/mine",
  "POST:/api/feedback/mine/clear",
  "POST:/api/auth/signup",
  "POST:/api/auth/login",
  "POST:/api/auth/password-reset",
  "POST:/api/auth/password-reset/confirm",
  "POST:/api/auth/logout",
  "GET:/api/auth/me",
  "GET:/api/payments/pesapal/callback",
  "GET:/api/payments/pesapal/ipn",
  "POST:/api/payments/pesapal/ipn",
  "GET:/api/wallet/deposit/status",
]);

function isPublicApiAllowedDuringMaintenance(method, pathname) {
  const key = `${String(method || "GET").toUpperCase()}:${String(pathname || "/")}`;
  return MAINTENANCE_ALLOWED_PUBLIC_APIS.has(key);
}

async function publicHandler(req, res) {
  applySecurityHeaders(req, res, { admin: false });
  const urlObj = new URL(req.url, `http://${req.headers.host}`);
  const { pathname } = urlObj;

  try {
    if (isInvestorHost(req)) {
      await investorHandler(req, res);
      return;
    }

    if (!checkPublicRateLimit(req, res, pathname)) return;

    if (
      isMaintenanceModeEnabled()
      && pathname.startsWith("/api/")
      && !isPublicApiAllowedDuringMaintenance(req.method, pathname)
    ) {
      const maintenance = getMaintenancePublicPayload();
      json(res, 503, {
        error: maintenance.notice,
        maintenance,
      });
      return;
    }

    if (req.method === "GET" && pathname === "/api/health") {
      await handleHealth(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/auth/signup") {
      await handleAuthSignup(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/auth/login") {
      await handleAuthLogin(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/auth/password-reset") {
      await handleAuthPasswordReset(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/auth/password-reset/confirm") {
      await handleAuthPasswordResetConfirm(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/auth/change-password") {
      await handleAuthChangePassword(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/auth/logout") {
      handleAuthLogout(req, res);
      return;
    }

    if (req.method === "GET" && pathname === "/api/auth/me") {
      await handleAuthMe(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/wallet/deposit") {
      await handleWalletDeposit(req, res);
      return;
    }

    if (req.method === "GET" && pathname === "/api/wallet/deposit/status") {
      await handleWalletDepositStatus(req, res, urlObj);
      return;
    }

    if (req.method === "POST" && pathname === "/api/wallet/withdraw") {
      await handleWalletWithdraw(req, res);
      return;
    }

    if (req.method === "GET" && pathname === "/api/payments/pesapal/callback") {
      await handlePesapalCallback(req, res, urlObj);
      return;
    }

    if ((req.method === "GET" || req.method === "POST") && pathname === "/api/payments/pesapal/ipn") {
      await handlePesapalIpn(req, res, urlObj);
      return;
    }

    if (req.method === "GET" && pathname === "/api/wallet/activity") {
      await handleWalletActivity(req, res, urlObj);
      return;
    }

    if (req.method === "GET" && pathname === "/api/wallet/withdrawals") {
      await handleWalletWithdrawals(req, res, urlObj);
      return;
    }

    if (req.method === "GET" && pathname === "/api/growth/profile") {
      await handleGrowthProfile(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/growth/claim-daily") {
      await handleGrowthDailyClaim(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/growth/redeem-points") {
      await handleGrowthRedeemPoints(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/growth/referral-withdraw-bonus/claim") {
      await handleGrowthClaimReferralWithdrawBonus(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/growth/promoter/claim") {
      await handleGrowthClaimPromoterRewards(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/growth/apply-referral") {
      await handleGrowthApplyReferral(req, res);
      return;
    }


    if (req.method === "POST" && pathname === "/api/feedback") {
      await handleFeedbackSubmit(req, res);
      return;
    }

    if (req.method === "GET" && pathname === "/api/feedback/mine") {
      await handleFeedbackMine(req, res, urlObj);
      return;
    }

    if (req.method === "POST" && pathname === "/api/feedback/mine/clear") {
      await handleFeedbackMineClear(req, res);
      return;
    }

    if (req.method === "GET" && pathname === "/api/notifications") {
      await handleUserNotifications(req, res, urlObj);
      return;
    }

    if (req.method === "POST" && pathname === "/api/notifications/read") {
      await handleUserNotificationRead(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/notifications/read-all") {
      await handleUserNotificationsReadAll(req, res);
      return;
    }

    if (req.method === "GET" && pathname === "/api/game/state") {
      await handleGameState(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/game/bet") {
      await handlePlaceBet(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/game/cancel-bet") {
      await handleCancelBet(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/game/cashout") {
      await handleCashout(req, res);
      return;
    }


    // Compatibility endpoints for existing frontend flow.
    if (req.method === "POST" && pathname === "/api/round/start") {
      await handleRoundStartCompat(req, res);
      return;
    }

    if (req.method === "GET" && pathname === "/api/round/history") {
      await handleRoundHistory(req, res, urlObj);
      return;
    }

    if (req.method === "POST" && pathname === "/api/round/verify") {
      handleRoundVerifyCompat(req, res);
      return;
    }

    if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin/")) {
      text(res, 404, "Not found");
      return;
    }

    if (!["GET", "HEAD", "POST"].includes(req.method)) {
      text(res, 405, "Method Not Allowed", { Allow: "GET, HEAD, POST" });
      return;
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      text(res, 404, "Not found");
      return;
    }

    serveStatic(req, res);
  } catch (err) {
    console.error("Public handler error:", err);
    json(res, 500, { error: "Internal server error" });
  }
}

async function investorHandler(req, res) {
  applySecurityHeaders(req, res, { admin: false });
  const urlObj = new URL(req.url, `http://${req.headers.host}`);
  const { pathname } = urlObj;

  try {
    if (req.method === "GET" && pathname === "/api/investor/auth/status") {
      await handleInvestorAuthStatus(req, res);
      return;
    }
    if (req.method === "POST" && pathname === "/api/investor/auth/login") {
      await handleInvestorAuthLogin(req, res);
      return;
    }
    if (req.method === "POST" && pathname === "/api/investor/auth/password-reset") {
      await handleInvestorAuthPasswordReset(req, res);
      return;
    }
    if (req.method === "POST" && pathname === "/api/investor/auth/password-reset/confirm") {
      await handleInvestorAuthPasswordResetConfirm(req, res);
      return;
    }
    if (req.method === "POST" && pathname === "/api/investor/auth/logout") {
      handleInvestorAuthLogout(req, res);
      return;
    }
    if (req.method === "GET" && pathname === "/api/investor/dashboard") {
      await handleInvestorDashboard(req, res);
      return;
    }
    if (req.method === "POST" && pathname === "/api/investor/withdraw") {
      await handleInvestorWithdraw(req, res);
      return;
    }
    if (req.method === "GET" && pathname === "/api/investor/admin/overview") {
      await handleInvestorAdminOverview(req, res);
      return;
    }
    if (req.method === "POST" && pathname === "/api/investor/admin/accounts/create") {
      await handleInvestorAdminCreateAccount(req, res);
      return;
    }
    if (req.method === "POST" && pathname === "/api/investor/admin/accounts/update") {
      await handleInvestorAdminUpdateAccount(req, res);
      return;
    }
    if (req.method === "POST" && pathname === "/api/investor/admin/accounts/delete") {
      await handleInvestorAdminDeleteAccount(req, res);
      return;
    }

    if (!["GET", "HEAD"].includes(req.method)) {
      text(res, 405, "Method Not Allowed", { Allow: "GET, HEAD, POST" });
      return;
    }

    serveInvestorStatic(req, res);
  } catch (err) {
    console.error("Investor handler error:", err);
    json(res, 500, { error: "Internal server error" });
  }
}

function stripScopedEntryPath(pathname, basePath) {
  if (!pathname.startsWith(basePath)) return null;
  const boundary = pathname.charAt(basePath.length);
  if (boundary && boundary !== "/") return null;
  const rest = pathname.slice(basePath.length);
  if (!rest) return "/";
  return rest.startsWith("/") ? rest : `/${rest}`;
}

async function adminHandler(req, res) {
  applySecurityHeaders(req, res, { admin: true });

  if (!isAdminIpAllowed(req)) {
    text(res, 403, "Forbidden");
    return;
  }

  const urlObj = new URL(req.url, `http://${req.headers.host}`);
  const { pathname } = urlObj;
  const adminPath = stripScopedEntryPath(pathname, ADMIN_ENTRY_PATH);
  if (!adminPath) {
    text(res, 404, "Not found");
    return;
  }

  try {
    if (req.method === "GET" && adminPath === "/api/admin/auth/status") {
      handleAdminAuthStatus(req, res);
      return;
    }

    if (req.method === "POST" && adminPath === "/api/admin/auth/login") {
      await handleAdminAuthLogin(req, res);
      return;
    }

    if (req.method === "POST" && adminPath === "/api/admin/auth/logout") {
      handleAdminAuthLogout(req, res);
      return;
    }

    const isAdminApi = adminPath.startsWith("/api/admin/");
    const isAdminAuthApi = adminPath.startsWith("/api/admin/auth/");
    if (isAdminApi && !isAdminAuthApi && !requireAdminAuth(req, res)) return;

    if (req.method === "GET" && adminPath === "/api/admin/next-crashes") {
      await handleAdminNextCrashes(req, res, urlObj);
      return;
    }

    if (req.method === "GET" && adminPath === "/api/admin/metrics") {
      await handleAdminMetrics(req, res);
      return;
    }

    if (req.method === "GET" && adminPath === "/api/admin/kpis") {
      await handleAdminKpis(req, res);
      return;
    }

    if (req.method === "GET" && adminPath === "/api/admin/reconciliation") {
      await handleAdminReconciliation(req, res);
      return;
    }

    if (req.method === "GET" && adminPath === "/api/admin/system-health") {
      await handleAdminSystemHealth(req, res);
      return;
    }

    if (req.method === "GET" && adminPath === "/api/admin/growth-metrics") {
      await handleAdminGrowthMetrics(req, res);
      return;
    }

    if (req.method === "GET" && adminPath === "/api/admin/users") {
      await handleAdminRegisteredUsers(req, res, urlObj);
      return;
    }

    if (req.method === "GET" && adminPath === "/api/admin/users/activity") {
      await handleAdminUserActivity(req, res, urlObj);
      return;
    }

    if (req.method === "POST" && adminPath === "/api/admin/users/account-state") {
      await handleAdminUserAccountStateUpdate(req, res);
      return;
    }
    if (req.method === "POST" && adminPath === "/api/admin/users/gift-streak") {
      await handleAdminGiftStreakPoints(req, res);
      return;
    }
    if (req.method === "POST" && adminPath === "/api/admin/users/promoter") {
      await handleAdminPromoterUpdate(req, res);
      return;
    }
    if (req.method === "POST" && adminPath === "/api/admin/promoter/pool-adjust") {
      await handleAdminPromoterPoolAdjust(req, res);
      return;
    }

    if (req.method === "GET" && adminPath === "/api/admin/income/history") {
      await handleAdminOwnerIncomeHistory(req, res, urlObj);
      return;
    }

    if (req.method === "GET" && adminPath === "/api/admin/risk-controls") {
      await handleAdminRiskControlsGet(req, res);
      return;
    }

    if (req.method === "POST" && adminPath === "/api/admin/risk-controls") {
      await handleAdminRiskControlsUpdate(req, res);
      return;
    }

    if (req.method === "POST" && adminPath === "/api/admin/income/withdraw") {
      json(res, 410, { error: "Owner-income withdrawals have been removed from the admin control desk" });
      return;
    }

    if (req.method === "GET" && adminPath === "/api/admin/bonus-wallet") {
      await handleAdminBonusVaultGet(req, res, urlObj);
      return;
    }

    if (req.method === "POST" && adminPath === "/api/admin/bonus-wallet/withdraw") {
      await handleAdminBonusVaultWithdraw(req, res);
      return;
    }

    if (req.method === "POST" && adminPath === "/api/admin/wallets/withdraw") {
      json(res, 410, { error: "Owner-income withdrawals have been removed from the admin control desk" });
      return;
    }
    if (req.method === "POST" && adminPath === "/api/admin/wallets/credit") {
      await handleAdminWalletCredit(req, res);
      return;
    }

    if (req.method === "GET" && adminPath === "/api/admin/deposits") {
      await handleAdminDepositHistory(req, res, urlObj);
      return;
    }

    const depositCompleteMatch = adminPath.match(/^\/api\/admin\/deposits\/(\d+)\/complete$/);
    if (req.method === "POST" && depositCompleteMatch) {
      await handleAdminDepositMarkComplete(req, res, Number(depositCompleteMatch[1]));
      return;
    }

    const depositCancelMatch = adminPath.match(/^\/api\/admin\/deposits\/(\d+)\/cancel$/);
    if (req.method === "POST" && depositCancelMatch) {
      await handleAdminDepositMarkFailed(req, res, Number(depositCancelMatch[1]));
      return;
    }

    if (req.method === "GET" && adminPath === "/api/admin/withdrawals") {
      await handleAdminWithdrawalQueue(req, res, urlObj);
      return;
    }

    if (req.method === "GET" && adminPath === "/api/admin/withdrawals/export.csv") {
      await handleAdminWithdrawalQueueCsv(req, res, urlObj);
      return;
    }

    if (req.method === "POST" && adminPath === "/api/admin/withdrawals/bulk-update") {
      await handleAdminWithdrawalBulkUpdate(req, res);
      return;
    }

    const withdrawSentMatch = adminPath.match(/^\/api\/admin\/withdrawals\/(\d+)\/mark-sent$/);
    if (req.method === "POST" && withdrawSentMatch) {
      await handleAdminWithdrawalMarkSent(req, res, Number(withdrawSentMatch[1]));
      return;
    }

    const withdrawFailedMatch = adminPath.match(/^\/api\/admin\/withdrawals\/(\d+)\/mark-failed$/);
    if (req.method === "POST" && withdrawFailedMatch) {
      await handleAdminWithdrawalMarkFailed(req, res, Number(withdrawFailedMatch[1]));
      return;
    }

    if (req.method === "GET" && adminPath === "/api/admin/feedback") {
      await handleAdminFeedbackList(req, res, urlObj);
      return;
    }

    if (req.method === "POST" && adminPath === "/api/admin/feedback/update") {
      await handleAdminFeedbackUpdate(req, res);
      return;
    }

    if (req.method === "GET" && adminPath === "/api/admin/notifications") {
      await handleAdminNotificationsList(req, res, urlObj);
      return;
    }

    if (req.method === "GET" && adminPath === "/api/admin/audit") {
      await handleAdminAuditList(req, res, urlObj);
      return;
    }

    if (req.method === "POST" && adminPath === "/api/admin/notifications/send") {
      await handleAdminNotificationsSend(req, res);
      return;
    }

    if (req.method === "POST" && adminPath === "/api/admin/sms/send") {
      await handleAdminSmsSend(req, res);
      return;
    }

    if (!["GET", "HEAD"].includes(req.method)) {
      text(res, 405, "Method Not Allowed", { Allow: "GET, HEAD, POST" });
      return;
    }

    const requested = adminPath === "/" ? "/admin.html" : adminPath;
    serveStaticRequestedPath(req, res, requested, { admin: true });
  } catch (err) {
    console.error("Admin handler error:", err);
    json(res, 500, { error: "Internal server error" });
  }
}

async function queueHandler(req, res) {
  applySecurityHeaders(req, res, { admin: true });
  if (!isAdminIpAllowed(req)) {
    text(res, 403, "Forbidden");
    return;
  }

  const urlObj = new URL(req.url, `http://${req.headers.host}`);
  const { pathname } = urlObj;
  const queuePath = stripScopedEntryPath(pathname, ADMIN_QUEUE_ENTRY_PATH);
  if (!queuePath) {
    text(res, 404, "Not found");
    return;
  }

  try {
    if (req.method === "GET" && queuePath === "/api/admin/auth/status") {
      handleQueueAuthStatus(req, res);
      return;
    }
    if (req.method === "POST" && queuePath === "/api/admin/auth/login") {
      await handleQueueAuthLogin(req, res);
      return;
    }
    if (req.method === "POST" && queuePath === "/api/admin/auth/logout") {
      handleQueueAuthLogout(req, res);
      return;
    }

    const isQueueApi = queuePath.startsWith("/api/admin/");
    const isQueueAuthApi = queuePath.startsWith("/api/admin/auth/");
    if (isQueueApi && !isQueueAuthApi && !requireQueueAuth(req, res)) return;

    if (req.method === "GET" && queuePath === "/api/admin/withdrawals") {
      await handleAdminWithdrawalQueue(req, res, urlObj);
      return;
    }
    if (req.method === "GET" && queuePath === "/api/admin/withdrawals/export.csv") {
      await handleAdminWithdrawalQueueCsv(req, res, urlObj);
      return;
    }
    if (req.method === "POST" && queuePath === "/api/admin/withdrawals/bulk-update") {
      await handleAdminWithdrawalBulkUpdate(req, res, { allowQueuePassword: true });
      return;
    }

    const withdrawSentMatch = queuePath.match(/^\/api\/admin\/withdrawals\/(\d+)\/mark-sent$/);
    if (req.method === "POST" && withdrawSentMatch) {
      await handleAdminWithdrawalMarkSent(req, res, Number(withdrawSentMatch[1]), { allowQueuePassword: true });
      return;
    }

    const withdrawFailedMatch = queuePath.match(/^\/api\/admin\/withdrawals\/(\d+)\/mark-failed$/);
    if (req.method === "POST" && withdrawFailedMatch) {
      await handleAdminWithdrawalMarkFailed(req, res, Number(withdrawFailedMatch[1]), { allowQueuePassword: true });
      return;
    }

    if (!["GET", "HEAD"].includes(req.method)) {
      text(res, 405, "Method Not Allowed", { Allow: "GET, HEAD, POST" });
      return;
    }

    const requested = queuePath === "/" ? "/admin-queue.html" : queuePath;
    serveStaticRequestedPath(req, res, requested, { admin: true });
  } catch (err) {
    console.error("Queue handler error:", err);
    json(res, 500, { error: "Internal server error" });
  }
}

async function startServer() {
  await initDatabase();
  await refreshMaintenanceState();
  await repairOrphanWalletBalances();
  await ensureRoundEngineState();
  await maybeSweepOwnerIncome();
  await maybeSyncInvestorDistributions({ force: true, limit: 200 });
  await maybeRunPromoterMaintenance({ force: true });
  await maybeSyncPendingDeposits();
  await maybeProcessQueuedWithdrawals();
  await maybeExpireQueuedWithdrawals();

  setInterval(() => {
    maybeAdvanceRound().catch((err) => {
      console.error("Round engine tick failed:", err);
    });
  }, ROUND_ENGINE_TICK_MS);

  setInterval(() => {
    maybeSweepOwnerIncome().catch((err) => {
      console.error("Owner income sweep failed:", err);
    });
  }, OWNER_SWEEP_TICK_MS);

  setInterval(() => {
    maybeSyncInvestorDistributions({ limit: 100 }).catch((err) => {
      console.error("Investor distribution sync failed:", err);
    });
  }, INVESTOR_SYNC_INTERVAL_MS);

  setInterval(() => {
    maybeSyncPendingDeposits().catch((err) => {
      console.error("Pending deposit sync tick failed:", err);
    });
    maybeProcessQueuedWithdrawals().catch((err) => {
      console.error("Queued withdrawal auto-payout tick failed:", err);
    });
    maybeExpireQueuedWithdrawals().catch((err) => {
      console.error("Queued withdrawal timeout refund tick failed:", err);
    });
  }, Math.min(WITHDRAW_QUEUE_TICK_MS, PENDING_DEPOSIT_SYNC_TICK_MS));

  setInterval(() => {
    repairOrphanWalletBalances().catch((err) => {
      console.error("Orphan wallet repair tick failed:", err);
    });
  }, ORPHAN_WALLET_REPAIR_TICK_MS);

  setInterval(() => {
    maybeRunPromoterMaintenance({ force: false }).catch((err) => {
      console.error("Promoter maintenance tick failed:", err);
    });
  }, 45_000);

  const tlsOptions = loadTlsOptions();
  const tlsEnabled = Boolean(tlsOptions);

  const publicHttpServer = http.createServer((req, res) => {
    if (tlsEnabled && FORCE_HTTPS) {
      redirectToHttps(req, res, HTTPS_PORT);
      return;
    }
    publicHandler(req, res);
  });

  const adminHttpServer = http.createServer((req, res) => {
    if (tlsEnabled && FORCE_HTTPS) {
      redirectToHttps(req, res, ADMIN_HTTPS_PORT);
      return;
    }
    let pathname = "/";
    try {
      pathname = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`).pathname;
    } catch {
      pathname = String(req.url || "/").split("?")[0] || "/";
    }
    if (stripScopedEntryPath(pathname, ADMIN_QUEUE_ENTRY_PATH)) {
      queueHandler(req, res);
      return;
    }
    adminHandler(req, res);
  });

  publicHttpServer.listen(PORT, () => {
    console.log(`CrashLift running at http://localhost:${PORT}`);
  });

  adminHttpServer.listen(ADMIN_PORT, () => {
    console.log(`CrashLift Admin running at http://localhost:${ADMIN_PORT}`);
    console.log(`Admin entry path: ${ADMIN_ENTRY_PATH}/`);
    console.log(`Queue entry path: ${ADMIN_QUEUE_ENTRY_PATH}/`);
  });

  if (tlsEnabled) {
    https.createServer(tlsOptions, publicHandler).listen(HTTPS_PORT, () => {
      console.log(`CrashLift HTTPS running at https://localhost:${HTTPS_PORT}`);
    });

    https.createServer(tlsOptions, (req, res) => {
      let pathname = "/";
      try {
        pathname = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`).pathname;
      } catch {
        pathname = String(req.url || "/").split("?")[0] || "/";
      }
      if (stripScopedEntryPath(pathname, ADMIN_QUEUE_ENTRY_PATH)) {
        queueHandler(req, res);
        return;
      }
      adminHandler(req, res);
    }).listen(ADMIN_HTTPS_PORT, () => {
      console.log(`CrashLift Admin HTTPS running at https://localhost:${ADMIN_HTTPS_PORT}`);
    });
  } else {
    console.log("TLS disabled: set TLS_KEY_PATH and TLS_CERT_PATH to enable HTTPS.");
  }
}

startServer().catch((err) => {
  if (err && err.code === "ER_BAD_DB_ERROR") {
    console.error(`Startup failed: database "${DB_NAME}" does not exist or is inaccessible.`);
    process.exitCode = 1;
    return;
  }
  if (err && (err.code === "ER_ACCESS_DENIED_ERROR" || err.code === "ER_ACCESS_DENIED_NO_PASSWORD_ERROR")) {
    console.error("Startup failed: MySQL authentication rejected the configured credentials.");
    console.error("If root uses socket auth, set DB_SOCKET or use a dedicated MySQL user/password.");
    process.exitCode = 1;
    return;
  }
  console.error("Startup failed:", err);
  process.exitCode = 1;
});
