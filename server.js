const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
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

const STARTING_HOUSE_BANKROLL = 500;
const HOUSE_BANKROLL_FLOOR = 500;
const TARGET_MARGIN = Number(process.env.TARGET_MARGIN) || 0.15;
const RESERVE_RATIO = Number(process.env.RESERVE_RATIO) || 0.7;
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
const JWT_EXPIRES = process.env.JWT_EXPIRES || "7d";
const AUTH_COOKIE = "aviator_token";

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const ADMIN_WITHDRAW_LOCKED_PHONE_RAW = process.env.ADMIN_WITHDRAW_LOCKED_PHONE || "0701577917";
const ADMIN_COMBINED_WITHDRAW_COOLDOWN_MS = Math.max(0, Number(process.env.ADMIN_COMBINED_WITHDRAW_COOLDOWN_MS) || 45_000);
const ADMIN_MAX_FAILURES = Number(process.env.ADMIN_MAX_FAILURES) || 8;
const ADMIN_LOCK_MS = Number(process.env.ADMIN_LOCK_MS) || 10 * 60 * 1000;
const ADMIN_WINDOW_MS = Number(process.env.ADMIN_WINDOW_MS) || 15 * 60 * 1000;
const ADMIN_AUTH_COOKIE = process.env.ADMIN_AUTH_COOKIE || "aviator_admin_token";
const ADMIN_SESSION_TTL_MS = Math.max(5 * 60 * 1000, Number(process.env.ADMIN_SESSION_TTL_MS) || 12 * 60 * 60 * 1000);
const ADMIN_IP_ALLOWLIST = (process.env.ADMIN_IP_ALLOWLIST || "")
  .split(",")
  .map((x) => x.trim())
  .filter(Boolean);

const FORCE_HTTPS = String(process.env.FORCE_HTTPS || "").toLowerCase() === "true"
  || String(process.env.FORCE_HTTPS || "") === "1";
const TLS_KEY_PATH = process.env.TLS_KEY_PATH || "";
const TLS_CERT_PATH = process.env.TLS_CERT_PATH || "";
const TLS_CA_PATH = process.env.TLS_CA_PATH || "";

const WAITING_MS = 8000;
const BET_FINALIZE_MS = Number(process.env.BET_FINALIZE_MS) || 350;
const CRASH_PAUSE_MS = 2200;
const GROWTH_RATE = 0.085;
const MIN_DEPOSIT_KES = 50;
const MIN_WITHDRAW_KES = 50;
const WITHDRAW_TAX_RATE = 0.07;
const PROFIT_PROTECTION_RATIO = clamp(Number(process.env.PROFIT_PROTECTION_RATIO) || 0.24, 0, 0.95);
const BONUS_WAGER_MULTIPLIER = Math.max(1, Number(process.env.BONUS_WAGER_MULTIPLIER) || 3);
const BONUS_EXPIRY_DAYS = Math.max(1, Number(process.env.BONUS_EXPIRY_DAYS) || 30);
const REFERRAL_DEPOSIT_BONUS_ENABLED = String(process.env.REFERRAL_DEPOSIT_BONUS_ENABLED || "true").toLowerCase() !== "false";
const REFERRAL_DEPOSIT_BONUS_RATE = clamp(Number(process.env.REFERRAL_DEPOSIT_BONUS_RATE) || 0.10, 0, 1);
const REFERRAL_DEPOSIT_BONUS_MAX_DEPOSITS = Math.max(1, Number(process.env.REFERRAL_DEPOSIT_BONUS_MAX_DEPOSITS) || 10);
const REFERRAL_DEPOSIT_BONUS_STREAK_POINTS = Math.max(0, Number(process.env.REFERRAL_DEPOSIT_BONUS_STREAK_POINTS) || 5);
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
const TX_TIMEOUT_MS = Math.max(2000, Number(process.env.TX_TIMEOUT_MS) || 8000);
const TX_LOCK_WAIT_SECONDS = Math.max(1, Math.min(10, Number(process.env.TX_LOCK_WAIT_SECONDS) || 3));
const ONLINE_WINDOW_MS = Math.max(20_000, Number(process.env.ONLINE_WINDOW_MS) || 90_000);
const ONLINE_STALE_MS = Math.max(ONLINE_WINDOW_MS * 4, 10 * 60 * 1000);
const ROUND_ENGINE_TICK_MS = Math.max(120, Number(process.env.ROUND_ENGINE_TICK_MS) || 200);
const OWNER_SWEEP_TICK_MS = Math.max(10_000, Number(process.env.OWNER_SWEEP_TICK_MS) || 60_000);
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

const FIXED_CRASH_POINTS = require("./crash-values.json");
if (!Array.isArray(FIXED_CRASH_POINTS) || FIXED_CRASH_POINTS.length === 0) {
  throw new Error("crash-values.json is missing or invalid");
}

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
};

function staticCacheControlFor(ext) {
  if (ext === ".html") return "no-store";
  if (ext === ".css" || ext === ".js" || ext === ".webmanifest") return "public, max-age=300, must-revalidate";
  if (ext === ".png" || ext === ".jpg" || ext === ".jpeg" || ext === ".svg" || ext === ".mp3" || ext === ".wav" || ext === ".ogg") {
    return "public, max-age=2592000, immutable";
  }
  return "public, max-age=300, must-revalidate";
}

let pool;
const adminAuthAttempts = new Map();
const activeAdminSessions = new Map();
const activeBetRequests = new Set();
const activeUserSessions = new Map();
const publicRateLimitBuckets = new Map();
const roundEngine = {
  current: null,
  busy: false,
};
const ROUND_ENGINE_DB_LOCK = "crashlift_round_engine_lock";
let ownerIncomeSweepBusy = false;
let adminCombinedWithdrawLastAt = 0;
const PUBLIC_RATE_LIMIT_POLICIES = {
  "POST:/api/auth/signup": { windowMs: 10 * 60 * 1000, max: 12, keyMode: "ip" },
  "POST:/api/auth/login": { windowMs: 10 * 60 * 1000, max: 30, keyMode: "ip" },
  "POST:/api/game/bet": { windowMs: 10 * 1000, max: 80, keyMode: "user_or_ip" },
  "POST:/api/game/cancel-bet": { windowMs: 10 * 1000, max: 80, keyMode: "user_or_ip" },
  "POST:/api/game/cashout": { windowMs: 10 * 1000, max: 120, keyMode: "user_or_ip" },
  "POST:/api/wallet/deposit": { windowMs: 10 * 60 * 1000, max: 24, keyMode: "user_or_ip" },
  "POST:/api/wallet/withdraw": { windowMs: 10 * 60 * 1000, max: 12, keyMode: "user_or_ip" },
  "POST:/api/feedback": { windowMs: 10 * 60 * 1000, max: 20, keyMode: "user_or_ip" },
  "GET:/api/game/state": { windowMs: 10 * 1000, max: 240, keyMode: "user_or_ip" },
};

if (!DB_PASSWORD && !DB_SOCKET) {
  throw new Error("Missing DB_PASSWORD. Set DB_PASSWORD in environment (or configure DB_SOCKET auth).");
}
if (!JWT_SECRET) {
  throw new Error("Missing JWT_SECRET. Set JWT_SECRET in environment.");
}
if (!ADMIN_PASSWORD) {
  throw new Error("Missing ADMIN_PASSWORD. Set ADMIN_PASSWORD in environment.");
}

function nowMs() {
  return Date.now();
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

function computeHousePayoutBudget(houseRow) {
  const bankroll = asNumber(houseRow?.bankroll, 0);
  const totalProfit = asNumber(houseRow?.total_profit, 0);
  const bankrollBudget = Math.max(0, round2(bankroll - HOUSE_BANKROLL_FLOOR));
  const protectionPeak = Math.max(0, round2(asNumber(houseRow?.profit_protection_peak, Math.max(0, totalProfit))));
  const protectedFloor = round2(protectionPeak * PROFIT_PROTECTION_RATIO);
  const profitBudget = Math.max(0, round2(totalProfit - protectedFloor));
  return round2(Math.min(bankrollBudget, profitBudget));
}

function normalizePhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  return null;
}

const ADMIN_WITHDRAW_LOCKED_PHONE = normalizePhone(ADMIN_WITHDRAW_LOCKED_PHONE_RAW);
if (!ADMIN_WITHDRAW_LOCKED_PHONE) {
  throw new Error("Invalid ADMIN_WITHDRAW_LOCKED_PHONE value; expected 07XXXXXXXX/01XXXXXXXX/254...");
}

function computeProfitProtectionPeak(currentPeak, nextTotalProfit) {
  return round2(Math.max(
    0,
    asNumber(currentPeak, 0),
    asNumber(nextTotalProfit, 0)
  ));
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
    `SELECT id, phone, account_state, account_state_note, account_state_until, account_state_changed_at, account_state_changed_by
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
  return jwt.sign(
    {
      uid: user.id,
      phone: user.phone,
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

function setAuthCookie(req, res, token) {
  const parts = [`${AUTH_COOKIE}=${encodeURIComponent(token)}`, "Path=/", "HttpOnly", "SameSite=Strict"];
  const secureCookie = req.socket?.encrypted || FORCE_HTTPS;
  if (secureCookie) parts.push("Secure");
  const maxAge = 60 * 60 * 24 * 7;
  parts.push(`Max-Age=${maxAge}`);
  res.setHeader("Set-Cookie", parts.join("; "));
}

function clearAuthCookie(req, res) {
  const parts = [`${AUTH_COOKIE}=`, "Path=/", "HttpOnly", "SameSite=Strict", "Max-Age=0"];
  const secureCookie = req.socket?.encrypted || FORCE_HTTPS;
  if (secureCookie) parts.push("Secure");
  res.setHeader("Set-Cookie", parts.join("; "));
}

function setAdminAuthCookie(req, res, token) {
  const parts = [`${ADMIN_AUTH_COOKIE}=${encodeURIComponent(token)}`, "Path=/", "HttpOnly", "SameSite=Strict"];
  const secureCookie = req.socket?.encrypted || FORCE_HTTPS;
  if (secureCookie) parts.push("Secure");
  parts.push(`Max-Age=${Math.max(60, Math.floor(ADMIN_SESSION_TTL_MS / 1000))}`);
  res.setHeader("Set-Cookie", parts.join("; "));
}

function clearAdminAuthCookie(req, res) {
  const parts = [`${ADMIN_AUTH_COOKIE}=`, "Path=/", "HttpOnly", "SameSite=Strict", "Max-Age=0"];
  const secureCookie = req.socket?.encrypted || FORCE_HTTPS;
  if (secureCookie) parts.push("Secure");
  res.setHeader("Set-Cookie", parts.join("; "));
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
    touchUserSession(payload.uid, payload.phone);
    return { id: payload.uid, phone: payload.phone };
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

function timingSafeEqualText(a, b) {
  const aHash = crypto.createHash("sha256").update(String(a)).digest();
  const bHash = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(aHash, bHash);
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

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) {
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
      phone VARCHAR(32) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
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
  await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS signup_ip VARCHAR(64) NULL");
  await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS signup_ua_hash VARCHAR(64) NULL");
  await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS account_state ENUM('active','review','temp_ban','perm_ban') NOT NULL DEFAULT 'active'");
  await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS account_state_note VARCHAR(255) NULL");
  await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS account_state_until DATETIME(3) NULL");
  await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS account_state_changed_at DATETIME(3) NULL");
  await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS account_state_changed_by VARCHAR(64) NULL");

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
  await pool.query("ALTER TABLE wallets ADD COLUMN IF NOT EXISTS bonus_balance DECIMAL(18,2) NOT NULL DEFAULT 0");
  await pool.query("ALTER TABLE wallets ADD COLUMN IF NOT EXISTS bonus_rollover_remaining DECIMAL(18,2) NOT NULL DEFAULT 0");

  await pool.query(`
    CREATE TABLE IF NOT EXISTS growth_users (
      user_id BIGINT PRIMARY KEY,
      referral_code VARCHAR(16) NOT NULL UNIQUE,
      referred_by_user_id BIGINT NULL,
      referred_by_code VARCHAR(16) NULL,
      referred_at DATETIME(3) NULL,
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
      INDEX idx_growth_referrer (referred_by_user_id)
    ) ENGINE=InnoDB;
  `);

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
      betting_paused TINYINT(1) NOT NULL DEFAULT 0,
      pause_reason VARCHAR(255) NULL,
      pause_manual_only TINYINT(1) NOT NULL DEFAULT 0,
      daily_loss_override_until DATETIME NULL,
      total_wagered DECIMAL(18,2) NOT NULL DEFAULT 0,
      total_payout DECIMAL(18,2) NOT NULL DEFAULT 0,
      total_profit DECIMAL(18,2) NOT NULL DEFAULT 0,
      profit_protection_peak DECIMAL(18,2) NOT NULL DEFAULT 0,
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
    ) ENGINE=InnoDB;
  `);
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS margin_floor_percent DECIMAL(6,2) NOT NULL DEFAULT 5.00");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS liquidity_floor_amount DECIMAL(18,2) NOT NULL DEFAULT 10000.00");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS daily_max_loss_cap DECIMAL(18,2) NOT NULL DEFAULT 25000.00");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS owner_income_balance DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS owner_income_withdrawn DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS bonus_vault_balance DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS bonus_vault_withdrawn DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS referral_deposit_bonus_enabled TINYINT(1) NOT NULL DEFAULT 1");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS referral_deposit_bonus_rate DECIMAL(8,4) NOT NULL DEFAULT 0.1000");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS referral_deposit_bonus_max_deposits INT NOT NULL DEFAULT 10");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS bonus_wager_multiplier DECIMAL(8,2) NOT NULL DEFAULT 3.00");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS bonus_expiry_days INT NOT NULL DEFAULT 30");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS owner_last_sweep_at DATETIME(3) NULL");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS betting_paused TINYINT(1) NOT NULL DEFAULT 0");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS pause_reason VARCHAR(255) NULL");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS pause_manual_only TINYINT(1) NOT NULL DEFAULT 0");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS daily_loss_override_until DATETIME NULL");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS profit_protection_peak DECIMAL(18,2) NOT NULL DEFAULT 0");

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
  await pool.query("ALTER TABLE rounds ADD COLUMN IF NOT EXISTS crash_cap DECIMAL(8,2) NOT NULL DEFAULT 1.00");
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
  await pool.query("ALTER TABLE bets ADD COLUMN IF NOT EXISTS cash_amount_used DECIMAL(18,2) NOT NULL DEFAULT 0");
  await pool.query("ALTER TABLE bets ADD COLUMN IF NOT EXISTS bonus_amount_used DECIMAL(18,2) NOT NULL DEFAULT 0");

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
  await pool.query("ALTER TABLE feedback_messages ADD COLUMN IF NOT EXISTS user_id BIGINT NULL");
  await pool.query("ALTER TABLE feedback_messages ADD COLUMN IF NOT EXISTS phone VARCHAR(32) NULL");
  await pool.query("ALTER TABLE feedback_messages ADD COLUMN IF NOT EXISTS category VARCHAR(32) NOT NULL DEFAULT 'general'");
  await pool.query("ALTER TABLE feedback_messages ADD COLUMN IF NOT EXISTS status ENUM('open','resolved') NOT NULL DEFAULT 'open'");
  await pool.query("ALTER TABLE feedback_messages ADD COLUMN IF NOT EXISTS admin_note VARCHAR(255) NULL");
  await pool.query("ALTER TABLE feedback_messages ADD COLUMN IF NOT EXISTS resolved_at DATETIME(3) NULL");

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
  await pool.query("ALTER TABLE referral_deposit_bonus ADD COLUMN IF NOT EXISTS claimed_at DATETIME(3) NULL");
  try {
    await pool.query(
      "ALTER TABLE referral_deposit_bonus MODIFY COLUMN status ENUM('active','claimed','expired') NOT NULL DEFAULT 'active'"
    );
  } catch {
    // Keep startup resilient on older DB variants; existing enum values still function.
  }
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
    clamp(RESERVE_RATIO, 0.1, 0.95),
    clamp(TARGET_MARGIN, 0.01, 0.6),
    clamp(ROUND_LIABILITY_RATIO, 0.01, 0.9),
    clamp(SINGLE_BET_RATIO, 0.001, 0.5),
    clamp(USER_ROUND_MULTIPLIER, 1, 20),
    clamp(RISK_MARGIN_FLOOR_PERCENT, -50, 100),
    round2(Math.max(0, RISK_LIQUIDITY_FLOOR_KES)),
    round2(Math.max(0, RISK_DAILY_MAX_LOSS_KES)),
    new Date(),
  ]);

  const [[house]] = await pool.query("SELECT bankroll FROM house_state WHERE id = 1 LIMIT 1");
  if (!house || asNumber(house.bankroll) < HOUSE_BANKROLL_FLOOR) {
    await pool.query("UPDATE house_state SET bankroll = ? WHERE id = 1", [round2(HOUSE_BANKROLL_FLOOR)]);
  }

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
     SET profit_protection_peak = GREATEST(COALESCE(profit_protection_peak, 0), GREATEST(COALESCE(total_profit, 0), 0))
     WHERE id = 1`
  );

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

function crashPointFromNonce(nonce) {
  const safeNonce = Math.max(1, Math.trunc(asNumber(nonce, 1)));
  const idx = (safeNonce - 1) % FIXED_CRASH_POINTS.length;
  return asNumber(FIXED_CRASH_POINTS[idx], 1);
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

async function resolveCrashPointForRoundStart(conn, roundRow, houseRow) {
  const capCrashPoint = Math.max(1, round2(asNumber(roundRow.crash_cap, asNumber(roundRow.crash_point, 1))));
  const [bets] = await conn.query(
    "SELECT amount, auto_cashout FROM bets WHERE round_id = ? AND status = 'placed' FOR UPDATE",
    [roundRow.id]
  );
  const payoutBudget = computeHousePayoutBudget(houseRow);
  const adaptiveCap = await computeAdaptiveCrashCap(conn, capCrashPoint, houseRow);
  return {
    crashCap: adaptiveCap,
    resolvedCrashPoint: resolveCrashPointWithinBudget(bets, adaptiveCap, payoutBudget),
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
      "SELECT bankroll, total_profit, profit_protection_peak, target_margin FROM house_state WHERE id = 1 FOR UPDATE"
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

      if (auto !== null && auto >= 1.01 && auto <= crashPoint) {
        const payout = round2(amount * auto);
        totalSettledPayout += payout;

        const payoutOut = await applyBetPayoutWithBonusWithConn(conn, bet.user_id, bet, payout);

        const [[house]] = await conn.query(
          "SELECT bankroll, total_payout, total_profit, profit_protection_peak FROM house_state WHERE id = 1 FOR UPDATE"
        );
        const newHouseBankroll = round2(asNumber(house.bankroll) - payout);
        const newTotalProfit = round2(asNumber(house.total_profit) - payout);
        if (newHouseBankroll < HOUSE_BANKROLL_FLOOR) {
          await conn.query(
            "UPDATE bets SET status = 'lost', payout = 0, settled_at = ? WHERE id = ?",
            [settledAt, bet.id]
          );
          continue;
        }
        const newTotalPayout = round2(asNumber(house.total_payout) + payout);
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
          [payout, newHouseBankroll, String(bet.id), `Auto cashout payout to user ${bet.user_id}`]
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

async function withRoundEngineDbLock(fn) {
  const conn = await pool.getConnection();
  try {
    const [lockRows] = await conn.query("SELECT GET_LOCK(?, 0) AS got", [ROUND_ENGINE_DB_LOCK]);
    const got = Number(lockRows?.[0]?.got);
    if (got !== 1) return false;
    try {
      await fn();
      return true;
    } finally {
      await conn.query("DO RELEASE_LOCK(?)", [ROUND_ENGINE_DB_LOCK]);
    }
  } finally {
    conn.release();
  }
}

async function maybeAdvanceRound() {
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
  if (ownerIncomeSweepBusy && !force) return null;
  ownerIncomeSweepBusy = true;
  try {
    return await withTransaction(async (conn) => {
      const [[house]] = await conn.query(
        `SELECT bankroll, total_profit, profit_protection_peak, owner_income_balance, owner_income_withdrawn, owner_last_sweep_at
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
      const availableFromBankroll = round2(Math.max(0, bankroll - HOUSE_BANKROLL_FLOOR));
      const protectionPeak = Math.max(0, round2(asNumber(house.profit_protection_peak, totalProfit)));
      const protectedFloor = round2(protectionPeak * PROFIT_PROTECTION_RATIO);
      const maxSweepByProtection = round2(Math.max(0, totalProfit - protectedFloor));

      let sweepAmount = round2(totalProfit * OWNER_INCOME_SWEEP_RATE);
      sweepAmount = round2(Math.min(sweepAmount, totalProfit, availableFromBankroll, maxSweepByProtection));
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
  if (!Number.isInteger(Number(growth.referred_by_user_id)) || Number(growth.referred_by_user_id) <= 0) return false;
  if (growth.first_qualified_deposit_at) return false;
  if (round2(depositAmount) < GROWTH_REFERRAL_QUALIFY_MIN_DEPOSIT) return false;

  const referrerId = Number(growth.referred_by_user_id);
  const now = new Date();
  await conn.query(
    "UPDATE growth_users SET first_qualified_deposit_at = ?, last_active_on = ? WHERE user_id = ?",
    [now, todayYmd(), userId]
  );
  await conn.query(
    "UPDATE growth_users SET total_referred_qualified = total_referred_qualified + 1 WHERE user_id = ?",
    [referrerId]
  );

  await addGrowthPointsWithConn(conn, referrerId, "referral_qualified_referrer", GROWTH_REFERRAL_REFERRER_POINTS, {
    referredUserId: Number(userId),
    depositAmount: round2(depositAmount),
  });
  await addGrowthPointsWithConn(conn, userId, "referral_qualified_referee", GROWTH_REFERRAL_REFEREE_POINTS, {
    referrerUserId: referrerId,
    depositAmount: round2(depositAmount),
  });

  return true;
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

async function maybeAccrueReferralDepositBonusWithConn(conn, referredUserId, depositAmount, depositRefId) {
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
  const referrerId = Number(referredGrowth?.referred_by_user_id || 0);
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
     (referrer_user_id, referred_user_id, deposit_ref_id, deposit_amount, bonus_amount, status, expires_at)
     VALUES (?, ?, ?, ?, ?, 'active', ?)`,
    [referrerId, referredId, String(depositRefId || `dep-${referredId}-${Date.now()}`).slice(0, 64), deposit, bonus, expiresAt]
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
      `You unlocked KES ${bonus.toFixed(2)} claimable bonus (${priorCount + 1}/${maxDeposits} eligible deposits).`,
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

async function computeRiskLimits(conn, roundRow, houseRow, userId) {
  const bankroll = asNumber(houseRow.bankroll, 0);
  const reserveRatio = clamp(asNumber(houseRow.reserve_ratio, RESERVE_RATIO), 0.1, 0.95);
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
  const reserveRatio = clamp(asNumber(houseRow.reserve_ratio, RESERVE_RATIO), 0.1, 0.95);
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
    `SELECT u.id, u.phone, COALESCE(w.balance, 0) AS balance,
            COALESCE(w.bonus_balance, 0) AS bonus_balance,
            COALESCE(w.bonus_rollover_remaining, 0) AS bonus_rollover_remaining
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

  try {
    const accountState = await getUserAccountState(user.id, { autoLiftExpired: true });
    if (!accountState) {
      clearAuthCookie(req, res);
      json(res, 401, { error: "Authentication required" });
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
    const password = String(body.password || "").trim();
    const referralCodeRaw = String(body.referralCode || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    const signupIp = String(getClientIp(req) || "").slice(0, 64) || null;
    const uaRaw = String(req.headers["user-agent"] || "");
    const signupUaHash = uaRaw
      ? crypto.createHash("sha256").update(uaRaw).digest("hex").slice(0, 64)
      : null;

    if (!phone) {
      json(res, 400, { error: "Invalid phone number" });
      return;
    }
    if (password.length < 4) {
      json(res, 400, { error: "Password must be at least 4 characters" });
      return;
    }

    const passwordHash = await hashPassword(password);

    const user = await withTransaction(async (conn) => {
      const [existing] = await conn.query("SELECT id FROM users WHERE phone = ? LIMIT 1", [phone]);
      if (existing.length) {
        const err = new Error("Account already exists");
        err.code = "ACCOUNT_EXISTS";
        throw err;
      }

      const [insertUser] = await conn.query(
        "INSERT INTO users (phone, password_hash, signup_ip, signup_ua_hash) VALUES (?, ?, ?, ?)",
        [phone, passwordHash, signupIp, signupUaHash]
      );
      const userId = Number(insertUser.insertId);
      await conn.query("INSERT INTO wallets (user_id, balance) VALUES (?, 0)", [userId]);
      const growth = await ensureGrowthUserWithConn(conn, userId);
      let referralApplied = false;
      if (growth && referralCodeRaw) {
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
        referralCode: growth?.referral_code || null,
        referralApplied,
      };
    });

    const token = signUserToken(user);
    setAuthCookie(req, res, token);

    json(res, 200, {
      ok: true,
      user: {
        id: user.id,
        phone: user.phone,
        referralCode: user.referralCode,
        referralApplied: user.referralApplied,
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
    const body = await readJsonBody(req);
    const phone = normalizePhone(body.phone);
    const password = String(body.password || "").trim();

    if (!phone || !password) {
      json(res, 400, { error: "Phone and password are required" });
      return;
    }

    const [rows] = await pool.query(
      `SELECT u.id, u.phone, u.password_hash,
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
      json(res, 401, { error: "Invalid credentials" });
      return;
    }

    const user = rows[0];
    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      json(res, 401, { error: "Invalid credentials" });
      return;
    }

    const token = signUserToken({ id: Number(user.id), phone: user.phone });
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

function handleAuthLogout(req, res) {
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

  const accountState = await getUserAccountState(Number(hydrated.id), { autoLiftExpired: true });
  if (!accountState) {
    clearAuthCookie(req, res);
    activeUserSessions.delete(Number(user.id));
    json(res, 200, { authenticated: false });
    return;
  }
  const accountBlock = buildAccountStateBlock(accountState);
  if (accountBlock) {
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
    };
  });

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
  const [[houseBonusPolicy]] = await conn.query(
    `SELECT referral_deposit_bonus_enabled, referral_deposit_bonus_rate, referral_deposit_bonus_max_deposits,
            bonus_wager_multiplier, bonus_expiry_days
     FROM house_state WHERE id = 1 LIMIT 1`
  );
  const wagerMultiplier = Math.max(1, asNumber(houseBonusPolicy?.bonus_wager_multiplier, BONUS_WAGER_MULTIPLIER));
  const bonusRate = clamp(asNumber(houseBonusPolicy?.referral_deposit_bonus_rate, REFERRAL_DEPOSIT_BONUS_RATE), 0, 1);
  const maxDeposits = Math.max(1, Math.floor(asNumber(houseBonusPolicy?.referral_deposit_bonus_max_deposits, REFERRAL_DEPOSIT_BONUS_MAX_DEPOSITS)));
  const bonusEnabled = Number(houseBonusPolicy?.referral_deposit_bonus_enabled || 0) === 1;
  const bonusExpiryDays = Math.max(1, Math.floor(asNumber(houseBonusPolicy?.bonus_expiry_days, BONUS_EXPIRY_DAYS)));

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
      },
    },
    bonusWallet: {
      balance: round2(asNumber(walletRow?.bonus_balance, 0)),
      rolloverRemaining: round2(asNumber(walletRow?.bonus_rollover_remaining, 0)),
    },
    referralDepositBonus: depositBonus,
    leaderboard,
    totalReferrals: Number(refRows.count || 0),
  };
}

async function handleGrowthProfile(req, res) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;
  try {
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
      return getGrowthProfilePayload(conn, auth.id);
    });

    json(res, 200, { ok: true, growth: out, serverTime: nowMs() });
  } catch (err) {
    if (
      err.code === "REFERRAL_ALREADY_SET"
      || err.code === "REFERRAL_INVALID"
      || err.code === "REFERRAL_SELF"
      || err.code === "REFERRAL_ANTI_ABUSE"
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
      const [[house]] = await conn.query(
        "SELECT bankroll, total_payout, total_profit, profit_protection_peak FROM house_state WHERE id = 1 FOR UPDATE"
      );
      if (!wallet || !house) {
        const err = new Error("Wallet unavailable");
        err.code = "WALLET_MISSING";
        throw err;
      }

      const newWalletBalance = round2(asNumber(wallet.balance) + creditedAmount);
      const newHouseBankroll = round2(asNumber(house.bankroll) - creditedAmount);
      if (newHouseBankroll < HOUSE_BANKROLL_FLOOR) {
        const err = new Error("Redeem temporarily unavailable");
        err.code = "HOUSE_LIQUIDITY";
        throw err;
      }
      const newTotalPayout = round2(asNumber(house.total_payout) + creditedAmount);
      const newTotalProfit = round2(asNumber(house.total_profit) - creditedAmount);
      const newProfitProtectionPeak = computeProfitProtectionPeak(house.profit_protection_peak, newTotalProfit);
      const pointsAfter = currentPoints - pointsUsed;

      await conn.query("UPDATE wallets SET balance = ? WHERE user_id = ?", [newWalletBalance, auth.id]);
      await conn.query(
        `UPDATE house_state
         SET bankroll = ?, total_payout = ?, total_profit = ?, profit_protection_peak = ?
         WHERE id = 1`,
        [newHouseBankroll, newTotalPayout, newTotalProfit, newProfitProtectionPeak]
      );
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
        [auth.id, creditedAmount, newWalletBalance, refId, `Redeemed ${pointsUsed} growth points`]
      );
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (NULL, 'house', 'debit', ?, ?, 'growth_redeem', ?, ?)`,
        [creditedAmount, newHouseBankroll, refId, `Growth redeem payout to user ${auth.id}`]
      );

      const profile = await getGrowthProfilePayload(conn, auth.id);
      return {
        creditedAmount,
        pointsUsed,
        pointsBalance: pointsAfter,
        walletBalance: newWalletBalance,
        bonusBalance: round2(asNumber(wallet.bonus_balance, 0)),
        bonusRolloverRemaining: round2(asNumber(wallet.bonus_rollover_remaining, 0)),
        growth: profile,
      };
    });

    json(res, 200, {
      ok: true,
      redeem: {
        creditedAmount: out.creditedAmount,
        pointsUsed: out.pointsUsed,
        pointsBalance: out.pointsBalance,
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

      const [[claimRow]] = await conn.query(
        `SELECT COUNT(*) AS count, COALESCE(SUM(bonus_amount),0) AS amount
         FROM referral_deposit_bonus
         WHERE referrer_user_id = ? AND status = 'active'
         FOR UPDATE`,
        [auth.id]
      );
      const claimCount = Number(claimRow?.count || 0);
      const claimAmount = round2(asNumber(claimRow?.amount, 0));
      if (claimCount <= 0 || claimAmount <= 0) {
        const err = new Error("No referral bonus available to claim yet.");
        err.code = "NO_BONUS";
        throw err;
      }

      const [[wallet]] = await conn.query(
        "SELECT bonus_balance, bonus_rollover_remaining FROM wallets WHERE user_id = ? FOR UPDATE",
        [auth.id]
      );
      if (!wallet) {
        const err = new Error("Wallet not found");
        err.code = "WALLET_NOT_FOUND";
        throw err;
      }

      const newBonusBalance = round2(asNumber(wallet.bonus_balance, 0) + claimAmount);
      const newRollover = round2(asNumber(wallet.bonus_rollover_remaining, 0) + claimAmount * wagerMultiplier);
      await conn.query(
        "UPDATE wallets SET bonus_balance = ?, bonus_rollover_remaining = ? WHERE user_id = ?",
        [newBonusBalance, newRollover, auth.id]
      );
      await conn.query(
        `UPDATE referral_deposit_bonus
         SET status = 'claimed', claimed_at = NOW(3)
         WHERE referrer_user_id = ? AND status = 'active'`,
        [auth.id]
      );
      await conn.query(
        `INSERT INTO growth_events (user_id, event_type, points, meta)
         VALUES (?, 'referral_deposit_bonus_claim', 0, ?)`,
        [
          auth.id,
          JSON.stringify({
            claimAmount,
            claimCount,
            wagerMultiplier,
            claimedAt: nowMs(),
          }).slice(0, 2000),
        ]
      );

      const growth = await getGrowthProfilePayload(conn, auth.id);
      return {
        claimAmount,
        claimCount,
        bonusBalance: newBonusBalance,
        bonusRolloverRemaining: newRollover,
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

async function handleWalletDeposit(req, res) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;

  try {
    const body = await readJsonBody(req);
    const amount = round2(Number(body.amount));
    if (!Number.isFinite(amount) || amount < MIN_DEPOSIT_KES) {
      json(res, 400, { error: `Minimum deposit is KES ${MIN_DEPOSIT_KES}` });
      return;
    }

    const out = await withTransaction(async (conn) => {
      const [[wallet]] = await conn.query("SELECT balance FROM wallets WHERE user_id = ? FOR UPDATE", [auth.id]);
      if (!wallet) {
        const err = new Error("Wallet not found");
        err.code = "WALLET_NOT_FOUND";
        throw err;
      }

      const [[house]] = await conn.query("SELECT bankroll FROM house_state WHERE id = 1 FOR UPDATE");
      const newWalletBalance = round2(asNumber(wallet.balance) + amount);
      const newHouseBankroll = round2(asNumber(house.bankroll) + amount);

      await conn.query("UPDATE wallets SET balance = ? WHERE user_id = ?", [newWalletBalance, auth.id]);
      await conn.query("UPDATE house_state SET bankroll = ? WHERE id = 1", [newHouseBankroll]);

      const refId = `dep-${auth.id}-${Date.now()}`;
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (?, 'user', 'credit', ?, ?, 'deposit', ?, ?)`,
        [auth.id, amount, newWalletBalance, refId, "Simulated deposit"]
      );
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (NULL, 'house', 'credit', ?, ?, 'deposit', ?, ?)`,
        [amount, newHouseBankroll, refId, `Deposit by user ${auth.id}`]
      );
      let growth = null;
      let referralQualifiedAwarded = false;
      let referralDepositBonus = { accrued: false };
      try {
        await maybeAwardFirstDepositPointsWithConn(conn, auth.id, amount);
        referralQualifiedAwarded = await maybeApplyReferralQualificationWithConn(conn, auth.id, amount);
        referralDepositBonus = await maybeAccrueReferralDepositBonusWithConn(conn, auth.id, amount, refId);
        growth = await getGrowthProfilePayload(conn, auth.id);
      } catch {
        growth = null;
        referralQualifiedAwarded = false;
        referralDepositBonus = { accrued: false };
      }

      return {
        balance: newWalletBalance,
        bonusBalance: round2(asNumber(wallet.bonus_balance, 0)),
        bonusRolloverRemaining: round2(asNumber(wallet.bonus_rollover_remaining, 0)),
        growth,
        referralQualifiedAwarded,
        referralDepositBonus,
      };
    });

    json(res, 200, { ok: true, wallet: out });
  } catch (err) {
    json(res, 400, { error: err.message || "Deposit failed" });
  }
}

async function handleWalletWithdraw(req, res) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;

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

    const tax = round2(amount * WITHDRAW_TAX_RATE);
    const netAmount = round2(amount - tax);
    const b2cFee = round2(computeMpesaSendMoneyFee(netAmount));
    const adminSurplus = round2(Math.max(0, tax - b2cFee));

    const out = await withTransaction(async (conn) => {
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

      const [[house]] = await conn.query("SELECT bankroll, bonus_vault_balance FROM house_state WHERE id = 1 FOR UPDATE");
      const currentHouse = asNumber(house.bankroll);
      const houseDeductionNow = round2(netAmount + b2cFee);

      if (currentHouse < houseDeductionNow) {
        const err = new Error("House liquidity unavailable");
        err.code = "HOUSE_LIQUIDITY";
        throw err;
      }
      if (round2(currentHouse - houseDeductionNow) < HOUSE_BANKROLL_FLOOR) {
        const err = new Error("House liquidity unavailable");
        err.code = "HOUSE_LIQUIDITY";
        throw err;
      }
      const openLiability = await getOpenLiability(conn, { forUpdate: true });
      if (round2(currentHouse - houseDeductionNow) < openLiability) {
        const err = new Error("House liquidity unavailable");
        err.code = "HOUSE_LIQUIDITY";
        throw err;
      }

      const newWalletBalance = round2(current - amount);
      const newHouseBankroll = round2(currentHouse - houseDeductionNow);
      const oldVaultBalance = round2(asNumber(house.bonus_vault_balance, 0));
      const newVaultBalance = round2(oldVaultBalance + adminSurplus);

      await conn.query("UPDATE wallets SET balance = ? WHERE user_id = ?", [newWalletBalance, auth.id]);
      await conn.query("UPDATE house_state SET bankroll = ?, bonus_vault_balance = ? WHERE id = 1", [newHouseBankroll, newVaultBalance]);

      const refId = `wd-${auth.id}-${Date.now()}`;
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (?, 'user', 'debit', ?, ?, 'withdraw', ?, ?)`,
        [auth.id, amount, newWalletBalance, refId, `To ${phone}; service fee ${tax}`]
      );
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (NULL, 'house', 'debit', ?, ?, 'withdraw', ?, ?)`,
        [round2(netAmount + b2cFee), newHouseBankroll, refId, `Withdrawal by user ${auth.id} (amount+provider fee)`]
      );
      if (adminSurplus > 0) {
        await conn.query(
          `INSERT INTO bonus_vault_ledger (direction, amount, balance_after, note)
           VALUES ('credit', ?, ?, ?)`,
          [
            adminSurplus,
            newVaultBalance,
            `Withdrawal service fee surplus ${refId}`,
          ]
        );
      }

      return {
        balance: newWalletBalance,
        bonusBalance: round2(asNumber(wallet.bonus_balance, 0)),
        bonusRolloverRemaining: round2(asNumber(wallet.bonus_rollover_remaining, 0)),
        vaultShare: adminSurplus,
      };
    });

    json(res, 200, {
      ok: true,
      wallet: out,
      withdrawal: {
        amount,
        tax,
        netAmount,
        amountToReceive: netAmount,
        b2cFee,
        adminSurplus,
        phone,
      },
    });
  } catch (err) {
    if (err.code === "INSUFFICIENT_BALANCE") {
      json(res, 409, { error: "Insufficient balance" });
      return;
    }
    if (err.code === "HOUSE_LIQUIDITY") {
      json(res, 503, { error: "Withdrawal temporarily unavailable" });
      return;
    }
    json(res, 400, { error: err.message || "Withdrawal failed" });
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
       AND ref_type IN ('deposit', 'withdraw')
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

async function handleFeedbackSubmit(req, res) {
  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    json(res, 400, { error: err.message || "Invalid request body" });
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
    `INSERT INTO feedback_messages (user_id, phone, category, message, status)
     VALUES (?, ?, ?, ?, 'open')`,
    [userId, phone, category, finalMessage]
  );

  json(res, 200, {
    ok: true,
    feedback: {
      id: Number(out.insertId),
      category,
      status: "open",
      createdAt: nowMs(),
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
    `SELECT id, category, message, status, admin_note, created_at, resolved_at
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
    })),
    serverTime: nowMs(),
  });
}

async function handleFeedbackMineClear(req, res) {
  const auth = requireUser(req, res);
  if (!auth) return;

  const [users] = await pool.query("SELECT phone FROM users WHERE id = ? LIMIT 1", [auth.id]);
  const profilePhone = normalizePhone(users?.[0]?.phone || auth.phone || "");
  const [out] = await pool.query(
    `DELETE FROM feedback_messages
     WHERE user_id = ? OR (user_id IS NULL AND phone = ?)`,
    [auth.id, profilePhone]
  );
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
          nonce: current.nonce,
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
  await maybeAdvanceRound();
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
  const round = roundEngine.current;
  if (!round) {
    json(res, 503, { error: "Round engine unavailable" });
    return;
  }

  const [[house]] = await pool.query(
    "SELECT bankroll, reserve_ratio, target_margin, single_bet_ratio, user_round_multiplier, betting_paused, pause_reason FROM house_state WHERE id = 1"
  );
  const bankroll = asNumber(house?.bankroll, STARTING_HOUSE_BANKROLL);
  const maxSingleBet = round2(Math.max(10, bankroll * asNumber(house?.single_bet_ratio, SINGLE_BET_RATIO)));
  const maxUserRoundStake = round2(maxSingleBet * asNumber(house?.user_round_multiplier, USER_ROUND_MULTIPLIER));

  const auth = parseJwtUser(req);
  const onlineIds = getOnlineUserIds(nowMs());
  let wallet = null;
  if (auth) {
    const user = await getAuthUserWithWallet(auth.id);
    if (user) {
      wallet = {
        balance: asNumber(user.balance, 0),
        bonusBalance: asNumber(user.bonus_balance, 0),
        bonusRolloverRemaining: asNumber(user.bonus_rollover_remaining, 0),
      };
    }
  }

  json(res, 200, {
    round: {
      id: round.id,
      nonce: round.nonce,
      status: round.status,
      crashPoint: round.crashPoint,
      crashCap: round.crashCap || round.crashPoint,
      waitStartsAt: round.waitStartsAtMs,
      runStartsAt: round.runStartsAtMs,
      crashAt: round.crashAtMs,
      crashedAt: round.crashedAtMs,
      nextRoundAt: round.nextRoundAtMs,
      multiplier: round2(getCurrentMultiplier(round)),
      totalWagered: round2(round.totalWagered || 0),
      projectedPayout: round2(round.projectedPayout || 0),
      settledPayout: round2(round.settledPayout || 0),
      realOnlineUsers: onlineIds.size,
    },
    risk: {
      bankroll: round2(bankroll),
      targetMargin: asNumber(house?.target_margin, TARGET_MARGIN),
      reserveRatio: asNumber(house?.reserve_ratio, RESERVE_RATIO),
      maxSingleBet,
      maxUserRoundStake,
      bettingPaused: asNumber(house?.betting_paused, 0) === 1,
      pauseReason: house?.pause_reason || null,
    },
    wallet,
    serverTime: nowMs(),
    fixedSequenceLength: FIXED_CRASH_POINTS.length,
    waitingMs: WAITING_MS,
    betFinalizeMs: BET_FINALIZE_MS,
    growthRate: GROWTH_RATE,
  });
}


async function handlePlaceBet(req, res) {
  const auth = await requireActiveUser(req, res);
  if (!auth) return;
  const betLockKey = `u:${auth.id}`;
  if (activeBetRequests.has(betLockKey)) {
    json(res, 429, { error: "Bet request already in progress" });
    return;
  }
  activeBetRequests.add(betLockKey);

  await maybeAdvanceRound();

  try {
    const body = await readJsonBody(req);
    const amount = round2(Number(body.amount));
    let autoCashout = body.autoCashout;

    if (!Number.isFinite(amount) || amount <= 0) {
      json(res, 400, { error: "Invalid amount" });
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

      const [[wallet]] = await conn.query("SELECT balance FROM wallets WHERE user_id = ? FOR UPDATE", [auth.id]);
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
      const availableTotal = round2(walletBalance + walletBonusBalance);
      if (availableTotal < amount) {
        const err = new Error("Insufficient balance");
        err.code = "INSUFFICIENT_BALANCE";
        throw err;
      }
      const bonusUsed = round2(Math.min(walletBonusBalance, amount));
      const cashUsed = round2(amount - bonusUsed);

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
      const newHouseBankroll = round2(asNumber(house.bankroll) + amount);
      const newTotalWagered = round2(asNumber(house.total_wagered) + amount);
      const newTotalProfit = round2(asNumber(house.total_profit) + amount);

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
         SET bankroll = ?, total_wagered = ?, total_profit = ?, profit_protection_peak = GREATEST(COALESCE(profit_protection_peak,0), ?)
         WHERE id = 1`,
        [newHouseBankroll, newTotalWagered, newTotalProfit, Math.max(0, newTotalProfit)]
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
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (NULL, 'house', 'credit', ?, ?, 'bet_place', ?, ?)`,
        [amount, newHouseBankroll, refId, `User ${auth.id} bet in round ${roundRow.id}`]
      );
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
      json(res, 409, { error: "Insufficient balance" });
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
  } finally {
    activeBetRequests.delete(betLockKey);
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
      const newHouseBankroll = round2(asNumber(house.bankroll) - amount);
      if (newHouseBankroll < HOUSE_BANKROLL_FLOOR) {
        const err = new Error("House liquidity unavailable");
        err.code = "HOUSE_NEGATIVE";
        throw err;
      }

      const newHouseWagered = round2(Math.max(0, asNumber(house.total_wagered) - amount));
      const newHouseProfit = round2(asNumber(house.total_profit) - amount);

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
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (NULL, 'house', 'debit', ?, ?, 'bet_cancel', ?, ?)`,
        [amount, newHouseBankroll, refId, `Cancelled bet refund to user ${auth.id}`]
      );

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
    if (err.code === "HOUSE_NEGATIVE") {
      json(res, 503, { error: "Cancellation temporarily unavailable" });
      return;
    }
    json(res, 400, { error: err.message || "Cancel failed" });
  }
}

async function handleCashout(req, res) {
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
      if (!roundRow || roundRow.status !== "running") {
        const err = new Error("Round not running");
        err.code = "ROUND_NOT_RUNNING";
        throw err;
      }

      const runStartsAtMs = new Date(roundRow.run_starts_at).getTime();
      const crashPoint = asNumber(roundRow.crash_point);
      const currentMultiplier = Math.min(crashPoint, Math.exp(GROWTH_RATE * Math.max(0, (nowMs() - runStartsAtMs) / 1000)));
      if (currentMultiplier >= crashPoint) {
        const err = new Error("Round already crashed");
        err.code = "ROUND_CRASHED";
        throw err;
      }

      const cashoutMultiplier = round2(currentMultiplier);
      const payout = round2(asNumber(bet.amount) * cashoutMultiplier);

      const [[house]] = await conn.query(
        "SELECT bankroll, total_payout, total_profit, profit_protection_peak FROM house_state WHERE id = 1 FOR UPDATE"
      );
      const newHouseBankroll = round2(asNumber(house.bankroll) - payout);
      const newTotalProfit = round2(asNumber(house.total_profit) - payout);
      if (newHouseBankroll < HOUSE_BANKROLL_FLOOR) {
        const err = new Error("House liquidity unavailable");
        err.code = "HOUSE_LIQUIDITY";
        throw err;
      }
      const newTotalPayout = round2(asNumber(house.total_payout) + payout);
      const newProfitProtectionPeak = computeProfitProtectionPeak(house.profit_protection_peak, newTotalProfit);

      await conn.query(
        `UPDATE bets
         SET status = 'cashed', cashout_multiplier = ?, payout = ?, settled_at = ?
         WHERE id = ?`,
        [cashoutMultiplier, payout, new Date(), bet.id]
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
        [payout, newHouseBankroll, refId, `Manual cashout to user ${auth.id}`]
      );

      return {
        betId: Number(bet.id),
        cashoutMultiplier,
        payout,
        balance: payoutOut.cashBalance,
        bonusBalance: payoutOut.bonusBalance,
      };
    });

    json(res, 200, { ok: true, cashout: out });
  } catch (err) {
    if (["BET_NOT_FOUND", "BET_SETTLED", "ROUND_NOT_RUNNING", "ROUND_CRASHED"].includes(err.code)) {
      json(res, 409, { error: err.message });
      return;
    }
    if (err.code === "HOUSE_LIQUIDITY") {
      json(res, 503, { error: "Cashout temporarily unavailable" });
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
    nonce: round.nonce,
    serverSeedHash: `nonce:${round.nonce}`,
    crashPoint: round.crashPoint,
    clientSeed: "server-managed",
    houseEdgePercent,
    previousRound: null,
    nextServerSeedHash: `nonce:${round.nonce + 1}`,
    crashCap: round.crashCap || round.crashPoint,
    roundStatus: round.status,
    waitStartsAt: round.waitStartsAtMs,
    runStartsAt: round.runStartsAtMs,
    crashAt: round.crashAtMs,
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
  readJsonBody(req)
    .then((body) => {
      const nonce = Number(body.nonce);
      if (!Number.isInteger(nonce) || nonce <= 0) {
        json(res, 400, { error: "Invalid nonce" });
        return;
      }
      const computedCrashPoint = crashPointFromNonce(nonce);
      const crashWithinCap = typeof body.crashPoint === "number"
        ? round2(body.crashPoint) <= round2(computedCrashPoint)
        : null;

      json(res, 200, {
        hashMatches: true,
        crashWithinCap,
        computedHash: `nonce:${nonce}`,
      });
    })
    .catch((err) => {
      json(res, 400, { error: err.message });
    });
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
  const profitProtectionPeak = round2(Math.max(0, asNumber(house.profit_protection_peak, totalProfit)));
  const profitProtectionFloor = round2(profitProtectionPeak * PROFIT_PROTECTION_RATIO);
  const ownerIncomeBalance = round2(asNumber(house.owner_income_balance, 0));
  const ownerIncomeWithdrawn = round2(asNumber(house.owner_income_withdrawn, 0));
  const ownerLastSweepAt = house.owner_last_sweep_at ? new Date(house.owner_last_sweep_at).getTime() : null;
  const ownerNextSweepAt = ownerLastSweepAt ? ownerLastSweepAt + OWNER_INCOME_SWEEP_INTERVAL_MS : nowMs() + OWNER_INCOME_SWEEP_INTERVAL_MS;
  const realizedMargin = totalWagered > 0 ? round2((totalProfit / totalWagered) * 100) : 0;
  const openLiability = round2(asNumber(liabilityRow.openLiability, 0));
  const dailyLoss = round2(Math.max(0, -(
    asNumber(todayRow.totalBetAmount) - asNumber(todayRow.totalPayoutAmount)
  )));
  const freeLiquidity = round2(Math.max(0, bankroll * (1 - asNumber(house.reserve_ratio))));

  json(res, 200, {
    house: {
      bankroll,
      bankrollFloor: round2(HOUSE_BANKROLL_FLOOR),
      reserveRatio: asNumber(house.reserve_ratio),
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
      ownerLastSweepAt,
      ownerNextSweepAt,
      ownerSweepRatePercent: round2(OWNER_INCOME_SWEEP_RATE * 100),
      ownerSweepIntervalMs: OWNER_INCOME_SWEEP_INTERVAL_MS,
      realizedMarginPercent: realizedMargin,
      reserveFloorAmount: round2(bankroll * asNumber(house.reserve_ratio)),
      freePayoutLiquidity: freeLiquidity,
      bettingPaused: asNumber(house.betting_paused, 0) === 1,
      pauseReason: house.pause_reason || null,
      pauseManualOnly: asNumber(house.pause_manual_only, 0) === 1,
      marginFloorPercent: asNumber(house.margin_floor_percent, RISK_MARGIN_FLOOR_PERCENT),
      liquidityFloorAmount: round2(asNumber(house.liquidity_floor_amount, RISK_LIQUIDITY_FLOOR_KES)),
      dailyMaxLossCap: round2(asNumber(house.daily_max_loss_cap, RISK_DAILY_MAX_LOSS_KES)),
      referralDepositBonusEnabled: asNumber(house.referral_deposit_bonus_enabled, 1) === 1,
      referralDepositBonusRatePercent: round2(asNumber(house.referral_deposit_bonus_rate, REFERRAL_DEPOSIT_BONUS_RATE) * 100),
      referralDepositBonusMaxDeposits: Math.max(1, Math.floor(asNumber(house.referral_deposit_bonus_max_deposits, REFERRAL_DEPOSIT_BONUS_MAX_DEPOSITS))),
      bonusWagerMultiplier: round2(asNumber(house.bonus_wager_multiplier, BONUS_WAGER_MULTIPLIER)),
      bonusExpiryDays: Math.max(1, Math.floor(asNumber(house.bonus_expiry_days, BONUS_EXPIRY_DAYS))),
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
    const [[refBonusRow]] = await pool.query(
      `SELECT COUNT(*) AS bonusCount, COALESCE(SUM(bonus_amount),0) AS bonusIssued
       FROM referral_deposit_bonus`
    );
    const [[refBonusActiveRow]] = await pool.query(
      `SELECT COUNT(*) AS activeCount, COALESCE(SUM(bonus_amount),0) AS activeAmount
       FROM referral_deposit_bonus
       WHERE status = 'active'`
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
        referralDepositBonusIssuedCount: Number(refBonusRow.bonusCount || 0),
        referralDepositBonusIssuedAmount: round2(asNumber(refBonusRow.bonusIssued, 0)),
        referralDepositBonusActiveCount: Number(refBonusActiveRow.activeCount || 0),
        referralDepositBonusActiveAmount: round2(asNumber(refBonusActiveRow.activeAmount, 0)),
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

async function handleAdminRiskControlsGet(_req, res) {
  const [[house]] = await pool.query("SELECT * FROM house_state WHERE id = 1");
  if (!house) {
    json(res, 503, { error: "House state unavailable" });
    return;
  }

  json(res, 200, {
    controls: {
      bettingPaused: asNumber(house.betting_paused, 0) === 1,
      pauseReason: house.pause_reason || null,
      pauseManualOnly: asNumber(house.pause_manual_only, 0) === 1,
      marginFloorPercent: asNumber(house.margin_floor_percent, RISK_MARGIN_FLOOR_PERCENT),
      liquidityFloorAmount: round2(asNumber(house.liquidity_floor_amount, RISK_LIQUIDITY_FLOOR_KES)),
      dailyMaxLossCap: round2(asNumber(house.daily_max_loss_cap, RISK_DAILY_MAX_LOSS_KES)),
      referralDepositBonusEnabled: asNumber(house.referral_deposit_bonus_enabled, 1) === 1,
      referralDepositBonusRatePercent: round2(asNumber(house.referral_deposit_bonus_rate, REFERRAL_DEPOSIT_BONUS_RATE) * 100),
      referralDepositBonusMaxDeposits: Math.max(1, Math.floor(asNumber(house.referral_deposit_bonus_max_deposits, REFERRAL_DEPOSIT_BONUS_MAX_DEPOSITS))),
      bonusWagerMultiplier: round2(asNumber(house.bonus_wager_multiplier, BONUS_WAGER_MULTIPLIER)),
      bonusExpiryDays: Math.max(1, Math.floor(asNumber(house.bonus_expiry_days, BONUS_EXPIRY_DAYS))),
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
      let marginFloorPercent = asNumber(house.margin_floor_percent, RISK_MARGIN_FLOOR_PERCENT);
      let liquidityFloorAmount = round2(asNumber(house.liquidity_floor_amount, RISK_LIQUIDITY_FLOOR_KES));
      let dailyMaxLossCap = round2(asNumber(house.daily_max_loss_cap, RISK_DAILY_MAX_LOSS_KES));
      let referralDepositBonusEnabled = asNumber(house.referral_deposit_bonus_enabled, 1) === 1 ? 1 : 0;
      let referralDepositBonusRate = clamp(asNumber(house.referral_deposit_bonus_rate, REFERRAL_DEPOSIT_BONUS_RATE), 0, 1);
      let referralDepositBonusMaxDeposits = Math.max(1, Math.floor(asNumber(house.referral_deposit_bonus_max_deposits, REFERRAL_DEPOSIT_BONUS_MAX_DEPOSITS)));
      let bonusWagerMultiplier = Math.max(1, asNumber(house.bonus_wager_multiplier, BONUS_WAGER_MULTIPLIER));
      let bonusExpiryDays = Math.max(1, Math.floor(asNumber(house.bonus_expiry_days, BONUS_EXPIRY_DAYS)));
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

      if (
        !Number.isFinite(marginFloorPercent)
        || !Number.isFinite(liquidityFloorAmount)
        || !Number.isFinite(dailyMaxLossCap)
        || !Number.isFinite(referralDepositBonusRate)
        || !Number.isFinite(referralDepositBonusMaxDeposits)
        || !Number.isFinite(bonusWagerMultiplier)
        || !Number.isFinite(bonusExpiryDays)
      ) {
        const err = new Error("Invalid control values");
        err.code = "INVALID_CONTROLS";
        throw err;
      }

      await conn.query(
        `UPDATE house_state
         SET betting_paused = ?, pause_reason = ?, pause_manual_only = ?,
             margin_floor_percent = ?, liquidity_floor_amount = ?, daily_max_loss_cap = ?,
             referral_deposit_bonus_enabled = ?, referral_deposit_bonus_rate = ?, referral_deposit_bonus_max_deposits = ?,
             bonus_wager_multiplier = ?, bonus_expiry_days = ?,
             daily_loss_override_until = ?
         WHERE id = 1`,
        [
          bettingPaused,
          pauseReason,
          pauseManualOnly,
          marginFloorPercent,
          liquidityFloorAmount,
          dailyMaxLossCap,
          referralDepositBonusEnabled,
          referralDepositBonusRate,
          referralDepositBonusMaxDeposits,
          bonusWagerMultiplier,
          bonusExpiryDays,
          dailyLossOverrideUntil ? dailyLossOverrideUntil : null,
        ]
      );

      return {
        bettingPaused: bettingPaused === 1,
        pauseReason: pauseReason || null,
        pauseManualOnly: pauseManualOnly === 1,
        marginFloorPercent,
        liquidityFloorAmount,
        dailyMaxLossCap,
        referralDepositBonusEnabled: referralDepositBonusEnabled === 1,
        referralDepositBonusRatePercent: round2(referralDepositBonusRate * 100),
        referralDepositBonusMaxDeposits,
        bonusWagerMultiplier: round2(bonusWagerMultiplier),
        bonusExpiryDays,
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

    json(res, 200, { ok: true, controls: out, serverTime: nowMs() });
  } catch (err) {
    if (err.code === "INVALID_CONTROLS") {
      json(res, 400, { error: "Invalid control values" });
      return;
    }
    json(res, 400, { error: err.message || "Failed to update controls" });
  }
}

async function handleAdminOwnerIncomeWithdraw(req, res) {
  try {
    await maybeSweepOwnerIncome({ force: true });
    const body = await readJsonBody(req);
    const requestedAmount = body && body.amount !== undefined ? Number(body.amount) : null;

    const out = await withTransaction(async (conn) => {
      const [[house]] = await conn.query(
        "SELECT owner_income_balance, owner_income_withdrawn FROM house_state WHERE id = 1 FOR UPDATE"
      );
      if (!house) {
        const err = new Error("House state unavailable");
        err.code = "HOUSE_STATE_MISSING";
        throw err;
      }

      const ownerIncomeBalance = round2(asNumber(house.owner_income_balance, 0));
      if (ownerIncomeBalance <= 0) {
        const err = new Error("No owner income available");
        err.code = "NO_OWNER_INCOME";
        throw err;
      }

      let amount = requestedAmount;
      if (!Number.isFinite(amount) || amount <= 0) {
        amount = ownerIncomeBalance;
      }
      amount = round2(amount);
      if (amount <= 0) {
        const err = new Error("Invalid amount");
        err.code = "INVALID_AMOUNT";
        throw err;
      }
      if (amount > ownerIncomeBalance) {
        const err = new Error("Amount exceeds owner income balance");
        err.code = "OWNER_INCOME_EXCEEDED";
        err.meta = { ownerIncomeBalance };
        throw err;
      }

      const newOwnerIncomeBalance = round2(ownerIncomeBalance - amount);
      const newOwnerIncomeWithdrawn = round2(asNumber(house.owner_income_withdrawn, 0) + amount);
      await conn.query(
        "UPDATE house_state SET owner_income_balance = ?, owner_income_withdrawn = ? WHERE id = 1",
        [newOwnerIncomeBalance, newOwnerIncomeWithdrawn]
      );
      await conn.query(
        `INSERT INTO owner_income_ledger (direction, amount, balance_after, note)
         VALUES ('debit', ?, ?, ?)`,
        [amount, newOwnerIncomeBalance, "Manual owner income withdrawal"]
      );

      return {
        amount,
        ownerIncomeBalance: newOwnerIncomeBalance,
        ownerIncomeWithdrawn: newOwnerIncomeWithdrawn,
      };
    });
    await insertAdminAudit({
      actor: `admin:${ADMIN_USERNAME}`,
      action: "owner_income.withdraw",
      targetType: "owner_income_vault",
      targetId: "house:1",
      ip: normalizeIp(getClientIp(req)),
      details: out,
    });

    json(res, 200, { ok: true, withdrawal: out, serverTime: nowMs() });
  } catch (err) {
    if (err.code === "NO_OWNER_INCOME" || err.code === "INVALID_AMOUNT") {
      json(res, 400, { error: err.message });
      return;
    }
    if (err.code === "OWNER_INCOME_EXCEEDED") {
      json(res, 409, { error: err.message, details: err.meta || null });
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
    const phone = ADMIN_WITHDRAW_LOCKED_PHONE;

    const out = await withTransaction(async (conn) => {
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
      const bonusBalance = round2(asNumber(house.bonus_vault_balance, 0));
      const bonusWithdrawn = round2(asNumber(house.bonus_vault_withdrawn, 0));
      const combinedBalance = round2(ownerBalance + bonusBalance);
      if (combinedBalance <= 0) {
        const err = new Error("No balance available in owner + bonus wallets");
        err.code = "NO_COMBINED_BALANCE";
        throw err;
      }

      let amount = requestedAmount;
      if (!Number.isFinite(amount) || amount <= 0) amount = combinedBalance;
      amount = round2(amount);
      if (amount <= 0) {
        const err = new Error("Invalid amount");
        err.code = "INVALID_AMOUNT";
        throw err;
      }
      if (amount > combinedBalance) {
        const err = new Error("Amount exceeds combined wallet balance");
        err.code = "COMBINED_BALANCE_EXCEEDED";
        err.meta = { combinedBalance };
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
      let bonusPortion = round2(amount - ownerPortion);
      if (bonusPortion > bonusBalance) {
        bonusPortion = bonusBalance;
        ownerPortion = round2(amount - bonusPortion);
      }

      const newOwnerBalance = round2(ownerBalance - ownerPortion);
      const newOwnerWithdrawn = round2(ownerWithdrawn + ownerPortion);
      const newBonusBalance = round2(bonusBalance - bonusPortion);
      const newBonusWithdrawn = round2(bonusWithdrawn + bonusPortion);

      await conn.query(
        `UPDATE house_state
         SET owner_income_balance = ?, owner_income_withdrawn = ?, bonus_vault_balance = ?, bonus_vault_withdrawn = ?
         WHERE id = 1`,
        [newOwnerBalance, newOwnerWithdrawn, newBonusBalance, newBonusWithdrawn]
      );

      const note = `Combined payout to ${phone}; tx cost ${b2cFee}; net ${netAmount}`;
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

      return {
        amount,
        phone: `0${phone.slice(3)}`,
        b2cFee,
        netAmount,
        ownerPortion,
        bonusPortion,
        ownerBalance: newOwnerBalance,
        bonusBalance: newBonusBalance,
        combinedBalance: round2(newOwnerBalance + newBonusBalance),
        ownerWithdrawn: newOwnerWithdrawn,
        bonusWithdrawn: newBonusWithdrawn,
      };
    });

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
  if (entry.count >= ADMIN_MAX_FAILURES) {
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

function requireAdminAuth(req, res) {
  const session = getAdminSession(req);
  if (!session) {
    json(res, 401, { error: "Admin authentication required" });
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

async function publicHandler(req, res) {
  applySecurityHeaders(req, res, { admin: false });
  const urlObj = new URL(req.url, `http://${req.headers.host}`);
  const { pathname } = urlObj;

  try {
    if (!checkPublicRateLimit(req, res, pathname)) return;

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

    if (req.method === "POST" && pathname === "/api/wallet/withdraw") {
      await handleWalletWithdraw(req, res);
      return;
    }

    if (req.method === "GET" && pathname === "/api/wallet/activity") {
      await handleWalletActivity(req, res, urlObj);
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

async function adminHandler(req, res) {
  applySecurityHeaders(req, res, { admin: true });

  if (!isAdminIpAllowed(req)) {
    text(res, 403, "Forbidden");
    return;
  }

  const urlObj = new URL(req.url, `http://${req.headers.host}`);
  const { pathname } = urlObj;

  try {
    if (req.method === "GET" && pathname === "/api/admin/auth/status") {
      handleAdminAuthStatus(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/admin/auth/login") {
      await handleAdminAuthLogin(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/admin/auth/logout") {
      handleAdminAuthLogout(req, res);
      return;
    }

    const isAdminApi = pathname.startsWith("/api/admin/");
    const isAdminAuthApi = pathname.startsWith("/api/admin/auth/");
    if (isAdminApi && !isAdminAuthApi && !requireAdminAuth(req, res)) return;

    if (req.method === "GET" && pathname === "/api/admin/next-crashes") {
      await handleAdminNextCrashes(req, res, urlObj);
      return;
    }

    if (req.method === "GET" && pathname === "/api/admin/metrics") {
      await handleAdminMetrics(req, res);
      return;
    }

    if (req.method === "GET" && pathname === "/api/admin/kpis") {
      await handleAdminKpis(req, res);
      return;
    }

    if (req.method === "GET" && pathname === "/api/admin/growth-metrics") {
      await handleAdminGrowthMetrics(req, res);
      return;
    }

    if (req.method === "GET" && pathname === "/api/admin/users") {
      await handleAdminRegisteredUsers(req, res, urlObj);
      return;
    }

    if (req.method === "GET" && pathname === "/api/admin/users/activity") {
      await handleAdminUserActivity(req, res, urlObj);
      return;
    }

    if (req.method === "POST" && pathname === "/api/admin/users/account-state") {
      await handleAdminUserAccountStateUpdate(req, res);
      return;
    }

    if (req.method === "GET" && pathname === "/api/admin/income/history") {
      await handleAdminOwnerIncomeHistory(req, res, urlObj);
      return;
    }

    if (req.method === "GET" && pathname === "/api/admin/risk-controls") {
      await handleAdminRiskControlsGet(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/admin/risk-controls") {
      await handleAdminRiskControlsUpdate(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/admin/income/withdraw") {
      await handleAdminOwnerIncomeWithdraw(req, res);
      return;
    }

    if (req.method === "GET" && pathname === "/api/admin/bonus-wallet") {
      await handleAdminBonusVaultGet(req, res, urlObj);
      return;
    }

    if (req.method === "POST" && pathname === "/api/admin/bonus-wallet/withdraw") {
      await handleAdminBonusVaultWithdraw(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/admin/wallets/withdraw") {
      await handleAdminCombinedWalletWithdraw(req, res);
      return;
    }

    if (req.method === "GET" && pathname === "/api/admin/feedback") {
      await handleAdminFeedbackList(req, res, urlObj);
      return;
    }

    if (req.method === "POST" && pathname === "/api/admin/feedback/update") {
      await handleAdminFeedbackUpdate(req, res);
      return;
    }

    if (req.method === "GET" && pathname === "/api/admin/notifications") {
      await handleAdminNotificationsList(req, res, urlObj);
      return;
    }

    if (req.method === "GET" && pathname === "/api/admin/audit") {
      await handleAdminAuditList(req, res, urlObj);
      return;
    }

    if (req.method === "POST" && pathname === "/api/admin/notifications/send") {
      await handleAdminNotificationsSend(req, res);
      return;
    }

    if (!["GET", "HEAD"].includes(req.method)) {
      text(res, 405, "Method Not Allowed", { Allow: "GET, HEAD, POST" });
      return;
    }

    const requested = pathname === "/" ? "/admin.html" : pathname;
    serveStaticRequestedPath(req, res, requested, { admin: true });
  } catch (err) {
    console.error("Admin handler error:", err);
    json(res, 500, { error: "Internal server error" });
  }
}

async function startServer() {
  await initDatabase();
  await ensureRoundEngineState();
  await maybeSweepOwnerIncome();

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
    adminHandler(req, res);
  });

  publicHttpServer.listen(PORT, () => {
    console.log(`CrashLift running at http://localhost:${PORT}`);
  });

  adminHttpServer.listen(ADMIN_PORT, () => {
    console.log(`CrashLift Admin running at http://localhost:${ADMIN_PORT}`);
  });

  if (tlsEnabled) {
    https.createServer(tlsOptions, publicHandler).listen(HTTPS_PORT, () => {
      console.log(`CrashLift HTTPS running at https://localhost:${HTTPS_PORT}`);
    });

    https.createServer(tlsOptions, adminHandler).listen(ADMIN_HTTPS_PORT, () => {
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
