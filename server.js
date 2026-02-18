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
const ADMIN_MAX_FAILURES = Number(process.env.ADMIN_MAX_FAILURES) || 8;
const ADMIN_LOCK_MS = Number(process.env.ADMIN_LOCK_MS) || 10 * 60 * 1000;
const ADMIN_WINDOW_MS = Number(process.env.ADMIN_WINDOW_MS) || 15 * 60 * 1000;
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
const WITHDRAW_TAX_RATE = 0.05;
const OWNER_INCOME_SWEEP_INTERVAL_MS = 10 * 60 * 1000;
const OWNER_INCOME_SWEEP_RATE = 0.06;
const GROWTH_DAILY_BASE_POINTS = 5;
const GROWTH_DAILY_MAX_POINTS = 20;
const GROWTH_FIRST_BET_DAILY_POINTS = 2;
const GROWTH_FIRST_DEPOSIT_DAILY_POINTS = 4;
const GROWTH_REFERRAL_REFERRER_POINTS = 12;
const GROWTH_REFERRAL_REFEREE_POINTS = 8;
const GROWTH_REFERRAL_QUALIFY_MIN_DEPOSIT = 50;

const FIXED_CRASH_POINTS = require("./crash-values.json");
if (!Array.isArray(FIXED_CRASH_POINTS) || FIXED_CRASH_POINTS.length === 0) {
  throw new Error("crash-values.json is missing or invalid");
}

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
};

let pool;
const adminAuthAttempts = new Map();
const roundEngine = {
  current: null,
  busy: false,
};
const ROUND_ENGINE_DB_LOCK = "skyscrash_round_engine_lock";
let ownerIncomeSweepBusy = false;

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
  const profitBudget = Math.max(0, round2(totalProfit));
  return round2(Math.min(bankrollBudget, profitBudget));
}

function normalizePhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  return null;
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

function parseJwtUser(req) {
  const cookies = parseCookies(req);
  const token = cookies[AUTH_COOKIE];
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (!payload || !Number.isInteger(payload.uid) || typeof payload.phone !== "string") return null;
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
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
    ) ENGINE=InnoDB;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS wallets (
      user_id BIGINT PRIMARY KEY,
      balance DECIMAL(18,2) NOT NULL DEFAULT 0,
      CHECK (balance >= 0),
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      CONSTRAINT fk_wallet_user FOREIGN KEY (user_id) REFERENCES users(id)
    ) ENGINE=InnoDB;
  `);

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
      owner_last_sweep_at DATETIME(3) NULL,
      betting_paused TINYINT(1) NOT NULL DEFAULT 0,
      pause_reason VARCHAR(255) NULL,
      pause_manual_only TINYINT(1) NOT NULL DEFAULT 0,
      daily_loss_override_until DATETIME NULL,
      total_wagered DECIMAL(18,2) NOT NULL DEFAULT 0,
      total_payout DECIMAL(18,2) NOT NULL DEFAULT 0,
      total_profit DECIMAL(18,2) NOT NULL DEFAULT 0,
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
    ) ENGINE=InnoDB;
  `);
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS margin_floor_percent DECIMAL(6,2) NOT NULL DEFAULT 5.00");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS liquidity_floor_amount DECIMAL(18,2) NOT NULL DEFAULT 10000.00");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS daily_max_loss_cap DECIMAL(18,2) NOT NULL DEFAULT 25000.00");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS owner_income_balance DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS owner_income_withdrawn DECIMAL(18,2) NOT NULL DEFAULT 0.00");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS owner_last_sweep_at DATETIME(3) NULL");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS betting_paused TINYINT(1) NOT NULL DEFAULT 0");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS pause_reason VARCHAR(255) NULL");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS pause_manual_only TINYINT(1) NOT NULL DEFAULT 0");
  await pool.query("ALTER TABLE house_state ADD COLUMN IF NOT EXISTS daily_loss_override_until DATETIME NULL");

  await pool.query(`
    CREATE TABLE IF NOT EXISTS rounds (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      nonce BIGINT NOT NULL UNIQUE,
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

  await pool.query(`
    CREATE TABLE IF NOT EXISTS bets (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      round_id BIGINT NOT NULL,
      user_id BIGINT NOT NULL,
      amount DECIMAL(18,2) NOT NULL,
      CHECK (amount > 0),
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
    INSERT INTO house_state (
      id, bankroll, reserve_ratio, target_margin, round_liability_ratio, single_bet_ratio, user_round_multiplier,
      margin_floor_percent, liquidity_floor_amount, daily_max_loss_cap, owner_income_balance, owner_income_withdrawn, owner_last_sweep_at,
      betting_paused, pause_reason, pause_manual_only, daily_loss_override_until,
      total_wagered, total_payout, total_profit
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, 0, NULL, 0, NULL, 0, 0, 0)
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
    await conn.beginTransaction();
    const result = await fn(conn);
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
  const capCrashPoint = Math.max(1, round2(asNumber(roundRow.crash_point, 1)));
  const [bets] = await conn.query(
    "SELECT amount, auto_cashout FROM bets WHERE round_id = ? AND status = 'placed' FOR UPDATE",
    [roundRow.id]
  );
  const payoutBudget = computeHousePayoutBudget(houseRow);
  return resolveCrashPointWithinBudget(bets, capCrashPoint, payoutBudget);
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
  const crashPoint = crashPointFromNonce(nonce);
  const waitStartsAt = new Date(nowMs() + WAITING_MS);
  try {
    const [result] = await conn.query(
      `INSERT INTO rounds (nonce, crash_point, status, wait_starts_at, total_wagered, projected_payout, settled_payout)
       VALUES (?, ?, 'waiting', ?, 0, 0, 0)`,
      [nonce, crashPoint, waitStartsAt]
    );

    return {
      id: Number(result.insertId),
      nonce,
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

    const [[houseRow]] = await conn.query("SELECT bankroll, total_profit FROM house_state WHERE id = 1 FOR UPDATE");
    const resolvedCrashPoint = await resolveCrashPointForRoundStart(conn, roundRow, houseRow);

    const runStartsAtMs = nowMs();
    const runStartsAt = new Date(runStartsAtMs);
    const crashDelayMs = Math.log(Math.max(resolvedCrashPoint, 1.0001)) / GROWTH_RATE * 1000;
    const minDelayMs = resolvedCrashPoint <= 1.01 ? 8 : 120;
    const crashAtMs = Math.max(runStartsAtMs + minDelayMs, Math.floor(runStartsAtMs + crashDelayMs));
    const crashAt = new Date(crashAtMs);

    await conn.query(
      "UPDATE rounds SET status = 'running', crash_point = ?, run_starts_at = ?, crash_at = ? WHERE id = ? AND status = 'waiting'",
      [resolvedCrashPoint, runStartsAt, crashAt, round.id]
    );

    return { kind: "started", resolvedCrashPoint, runStartsAtMs, crashAtMs };
  });

  if (result.kind === "stale" && result.row) {
    roundEngine.current = result.row;
    return;
  }
  if (result.kind !== "started") return;

  roundEngine.current = {
    ...round,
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

        const [[wallet]] = await conn.query("SELECT balance FROM wallets WHERE user_id = ? FOR UPDATE", [bet.user_id]);
        const newWalletBalance = round2(asNumber(wallet.balance) + payout);
        await conn.query("UPDATE wallets SET balance = ? WHERE user_id = ?", [newWalletBalance, bet.user_id]);

        const [[house]] = await conn.query("SELECT bankroll, total_payout, total_profit FROM house_state WHERE id = 1 FOR UPDATE");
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
        await conn.query(
          "UPDATE house_state SET bankroll = ?, total_payout = ?, total_profit = ? WHERE id = 1",
          [newHouseBankroll, newTotalPayout, newTotalProfit]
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
          [bet.user_id, payout, newWalletBalance, String(bet.id), `Auto cashout @ ${round2(auto)}x`]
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
          const [[houseRow]] = await conn.query("SELECT bankroll, total_profit FROM house_state WHERE id = 1 FOR UPDATE");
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
        "SELECT bankroll, total_profit, owner_income_balance, owner_income_withdrawn, owner_last_sweep_at FROM house_state WHERE id = 1 FOR UPDATE"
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

      let sweepAmount = round2(totalProfit * OWNER_INCOME_SWEEP_RATE);
      sweepAmount = round2(Math.min(sweepAmount, totalProfit, availableFromBankroll));
      if (sweepAmount < 0.01) {
        sweepAmount = 0;
      }

      const sweepAt = new Date(now);
      if (sweepAmount > 0) {
        const newBankroll = round2(bankroll - sweepAmount);
        const newTotalProfit = round2(totalProfit - sweepAmount);
        const newOwnerIncomeBalance = round2(ownerIncomeBalance + sweepAmount);

        await conn.query(
          `UPDATE house_state
           SET bankroll = ?, total_profit = ?, owner_income_balance = ?, owner_last_sweep_at = ?
           WHERE id = 1`,
          [newBankroll, newTotalProfit, newOwnerIncomeBalance, sweepAt]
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

async function getAuthUserWithWallet(userId) {
  const [rows] = await pool.query(
    `SELECT u.id, u.phone, COALESCE(w.balance, 0) AS balance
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

async function handleAuthSignup(req, res) {
  try {
    const body = await readJsonBody(req);
    const phone = normalizePhone(body.phone);
    const password = String(body.password || "").trim();
    const referralCodeRaw = String(body.referralCode || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");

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

      const [insertUser] = await conn.query("INSERT INTO users (phone, password_hash) VALUES (?, ?)", [phone, passwordHash]);
      const userId = Number(insertUser.insertId);
      await conn.query("INSERT INTO wallets (user_id, balance) VALUES (?, 0)", [userId]);
      const growth = await ensureGrowthUserWithConn(conn, userId);
      let referralApplied = false;
      if (growth && referralCodeRaw) {
        const [refRows] = await conn.query(
          "SELECT user_id FROM growth_users WHERE referral_code = ? LIMIT 1",
          [referralCodeRaw]
        );
        if (refRows.length && Number(refRows[0].user_id) !== userId) {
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
      `SELECT u.id, u.phone, u.password_hash, COALESCE(w.balance, 0) AS balance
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

    await withTransaction(async (conn) => {
      await ensureGrowthUserWithConn(conn, Number(user.id));
    });

    const token = signUserToken({ id: Number(user.id), phone: user.phone });
    setAuthCookie(req, res, token);

    json(res, 200, {
      ok: true,
      user: {
        id: Number(user.id),
        phone: user.phone,
      },
      wallet: {
        balance: asNumber(user.balance, 0),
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
    leaderboard,
    totalReferrals: Number(refRows.count || 0),
  };
}

async function handleGrowthProfile(req, res) {
  const auth = requireUser(req, res);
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
  const auth = requireUser(req, res);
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
        "SELECT user_id FROM growth_users WHERE referral_code = ? LIMIT 1 FOR UPDATE",
        [referralCode]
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
    ) {
      json(res, 409, { error: err.message });
      return;
    }
    json(res, 400, { error: err.message || "Apply referral failed" });
  }
}

async function handleGrowthDailyClaim(req, res) {
  const auth = requireUser(req, res);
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

async function handleWalletDeposit(req, res) {
  const auth = requireUser(req, res);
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
      try {
        await maybeAwardFirstDepositPointsWithConn(conn, auth.id, amount);
        await maybeApplyReferralQualificationWithConn(conn, auth.id, amount);
        growth = await getGrowthProfilePayload(conn, auth.id);
      } catch {
        growth = null;
      }

      return {
        balance: newWalletBalance,
        growth,
      };
    });

    json(res, 200, { ok: true, wallet: out });
  } catch (err) {
    json(res, 400, { error: err.message || "Deposit failed" });
  }
}

async function handleWalletWithdraw(req, res) {
  const auth = requireUser(req, res);
  if (!auth) return;

  try {
    const body = await readJsonBody(req);
    const amount = round2(Number(body.amount));
    const phone = normalizePhone(body.phone);

    if (!Number.isFinite(amount) || amount < MIN_WITHDRAW_KES) {
      json(res, 400, { error: `Minimum withdrawal is KES ${MIN_WITHDRAW_KES}` });
      return;
    }
    if (!phone) {
      json(res, 400, { error: "Invalid M-Pesa number" });
      return;
    }

    const tax = round2(amount * WITHDRAW_TAX_RATE);
    const netAmount = round2(amount - tax);

    const out = await withTransaction(async (conn) => {
      const [[wallet]] = await conn.query("SELECT balance FROM wallets WHERE user_id = ? FOR UPDATE", [auth.id]);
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

      const [[house]] = await conn.query("SELECT bankroll FROM house_state WHERE id = 1 FOR UPDATE");
      const currentHouse = asNumber(house.bankroll);
      if (currentHouse < amount) {
        const err = new Error("House liquidity unavailable");
        err.code = "HOUSE_LIQUIDITY";
        throw err;
      }
      if (round2(currentHouse - amount) < HOUSE_BANKROLL_FLOOR) {
        const err = new Error("House liquidity unavailable");
        err.code = "HOUSE_LIQUIDITY";
        throw err;
      }
      const openLiability = await getOpenLiability(conn, { forUpdate: true });
      if (round2(currentHouse - amount) < openLiability) {
        const err = new Error("House liquidity unavailable");
        err.code = "HOUSE_LIQUIDITY";
        throw err;
      }

      const newWalletBalance = round2(current - amount);
      const newHouseBankroll = round2(currentHouse - amount);

      await conn.query("UPDATE wallets SET balance = ? WHERE user_id = ?", [newWalletBalance, auth.id]);
      await conn.query("UPDATE house_state SET bankroll = ? WHERE id = 1", [newHouseBankroll]);

      const refId = `wd-${auth.id}-${Date.now()}`;
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (?, 'user', 'debit', ?, ?, 'withdraw', ?, ?)`,
        [auth.id, amount, newWalletBalance, refId, `To ${phone}; tax ${tax}`]
      );
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (NULL, 'house', 'debit', ?, ?, 'withdraw', ?, ?)`,
        [amount, newHouseBankroll, refId, `Withdrawal by user ${auth.id}`]
      );

      return {
        balance: newWalletBalance,
      };
    });

    json(res, 200, {
      ok: true,
      wallet: out,
      withdrawal: {
        amount,
        tax,
        netAmount,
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
  const auth = requireUser(req, res);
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
  let wallet = null;
  if (auth) {
    const user = await getAuthUserWithWallet(auth.id);
    if (user) wallet = { balance: asNumber(user.balance, 0) };
  }

  json(res, 200, {
    round: {
      id: round.id,
      nonce: round.nonce,
      status: round.status,
      crashPoint: round.crashPoint,
      waitStartsAt: round.waitStartsAtMs,
      runStartsAt: round.runStartsAtMs,
      crashAt: round.crashAtMs,
      crashedAt: round.crashedAtMs,
      nextRoundAt: round.nextRoundAtMs,
      multiplier: round2(getCurrentMultiplier(round)),
      totalWagered: round2(round.totalWagered || 0),
      projectedPayout: round2(round.projectedPayout || 0),
      settledPayout: round2(round.settledPayout || 0),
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

async function handlePublicTrustSnapshot(_req, res) {
  try {
    const [[usersRow]] = await pool.query("SELECT COUNT(*) AS users FROM users");
    const [[betsRow]] = await pool.query("SELECT COUNT(*) AS bets FROM bets");
    const [[roundsRow]] = await pool.query("SELECT COUNT(*) AS rounds FROM rounds");
    const [[house]] = await pool.query(
      "SELECT bankroll, total_wagered, total_payout, total_profit FROM house_state WHERE id = 1"
    );
    const [[todayRow]] = await pool.query(
      `SELECT
        COUNT(*) AS todayBets,
        COALESCE(SUM(amount),0) AS todayBetAmount,
        COALESCE(SUM(payout),0) AS todayPayoutAmount
       FROM bets
       WHERE created_at >= CURDATE()`
    );

    const totalWagered = round2(asNumber(house?.total_wagered, 0));
    const totalPayout = round2(asNumber(house?.total_payout, 0));
    const totalProfit = round2(asNumber(house?.total_profit, 0));
    const payoutRatio = totalWagered > 0 ? round2((totalPayout / totalWagered) * 100) : 0;

    json(res, 200, {
      trust: {
        users: Number(usersRow.users || 0),
        rounds: Number(roundsRow.rounds || 0),
        bets: Number(betsRow.bets || 0),
        bankroll: round2(asNumber(house?.bankroll, 0)),
        totalWagered,
        totalPayout,
        totalProfit,
        payoutRatioPercent: payoutRatio,
        todayBets: Number(todayRow.todayBets || 0),
        todayBetAmount: round2(asNumber(todayRow.todayBetAmount, 0)),
        todayPayoutAmount: round2(asNumber(todayRow.todayPayoutAmount, 0)),
      },
      serverTime: nowMs(),
    });
  } catch (err) {
    json(res, 500, { error: err.message || "Trust snapshot unavailable" });
  }
}

async function handlePlaceBet(req, res) {
  const auth = requireUser(req, res);
  if (!auth) return;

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
      if (walletBalance < amount) {
        const err = new Error("Insufficient balance");
        err.code = "INSUFFICIENT_BALANCE";
        throw err;
      }

      const crashPoint = Math.max(1, asNumber(roundRow.crash_point, 1));
      const [openRoundBets] = await conn.query(
        "SELECT amount, auto_cashout FROM bets WHERE round_id = ? AND status = 'placed' FOR UPDATE",
        [roundRow.id]
      );
      const projectedRoundBets = openRoundBets.concat([{ amount, auto_cashout: autoCashout }]);
      const projectedWagers = round2(asNumber(roundRow.total_wagered) + amount);

      const newWalletBalance = round2(walletBalance - amount);
      const newHouseBankroll = round2(asNumber(house.bankroll) + amount);
      const newTotalWagered = round2(asNumber(house.total_wagered) + amount);
      const newTotalProfit = round2(asNumber(house.total_profit) + amount);

      const payoutBudgetAfterBet = computeHousePayoutBudget({
        bankroll: newHouseBankroll,
        total_profit: newTotalProfit,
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

      await conn.query("UPDATE wallets SET balance = ? WHERE user_id = ?", [newWalletBalance, auth.id]);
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
        "UPDATE house_state SET bankroll = ?, total_wagered = ?, total_profit = ? WHERE id = 1",
        [newHouseBankroll, newTotalWagered, newTotalProfit]
      );

      const [betInsert] = await conn.query(
        `INSERT INTO bets (round_id, user_id, amount, auto_cashout, potential_payout, status)
         VALUES (?, ?, ?, ?, ?, 'placed')`,
        [roundRow.id, auth.id, amount, autoCashout, potentialPayout]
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
        autoCashout,
        potentialPayout,
        walletBalance: newWalletBalance,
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
    json(res, 400, { error: err.message || "Bet failed" });
  }
}

async function handleCancelBet(req, res) {
  const auth = requireUser(req, res);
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
      const potentialPayout = asNumber(bet.potential_payout);

      const [[wallet]] = await conn.query("SELECT balance FROM wallets WHERE user_id = ? FOR UPDATE", [auth.id]);
      const [[house]] = await conn.query("SELECT bankroll, total_wagered, total_profit FROM house_state WHERE id = 1 FOR UPDATE");

      const newWalletBalance = round2(asNumber(wallet.balance) + amount);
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

      await conn.query("UPDATE wallets SET balance = ? WHERE user_id = ?", [newWalletBalance, auth.id]);
      await conn.query(
        "UPDATE house_state SET bankroll = ?, total_wagered = ?, total_profit = ? WHERE id = 1",
        [newHouseBankroll, newHouseWagered, newHouseProfit]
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
  const auth = requireUser(req, res);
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

      const [[wallet]] = await conn.query("SELECT balance FROM wallets WHERE user_id = ? FOR UPDATE", [auth.id]);
      const [[house]] = await conn.query("SELECT bankroll, total_payout, total_profit FROM house_state WHERE id = 1 FOR UPDATE");

      const newWalletBalance = round2(asNumber(wallet.balance) + payout);
      const newHouseBankroll = round2(asNumber(house.bankroll) - payout);
      const newTotalProfit = round2(asNumber(house.total_profit) - payout);
      if (newHouseBankroll < HOUSE_BANKROLL_FLOOR) {
        const err = new Error("House liquidity unavailable");
        err.code = "HOUSE_LIQUIDITY";
        throw err;
      }
      const newTotalPayout = round2(asNumber(house.total_payout) + payout);

      await conn.query(
        `UPDATE bets
         SET status = 'cashed', cashout_multiplier = ?, payout = ?, settled_at = ?
         WHERE id = ?`,
        [cashoutMultiplier, payout, new Date(), bet.id]
      );

      await conn.query("UPDATE wallets SET balance = ? WHERE user_id = ?", [newWalletBalance, auth.id]);
      await conn.query(
        "UPDATE house_state SET bankroll = ?, total_payout = ?, total_profit = ? WHERE id = 1",
        [newHouseBankroll, newTotalPayout, newTotalProfit]
      );
      await conn.query(
        "UPDATE rounds SET settled_payout = settled_payout + ? WHERE id = ?",
        [payout, bet.round_id]
      );

      const refId = `bet-${bet.id}`;
      await conn.query(
        `INSERT INTO wallet_ledger (user_id, actor, direction, amount, balance_after, ref_type, ref_id, note)
         VALUES (?, 'user', 'credit', ?, ?, 'bet_cashout', ?, ?)`,
        [auth.id, payout, newWalletBalance, refId, `Manual cashout @ ${cashoutMultiplier}x`]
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
        balance: newWalletBalance,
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

async function handleMyBets(req, res) {
  const auth = requireUser(req, res);
  if (!auth) return;

  const limit = clamp(Number(new URL(req.url, `http://${req.headers.host}`).searchParams.get("limit")) || 40, 1, 100);
  const [rows] = await pool.query(
    `SELECT b.id, b.round_id, b.amount, b.auto_cashout, b.status, b.cashout_multiplier, b.payout, b.created_at, b.settled_at,
            r.nonce, r.crash_point
     FROM bets b
     JOIN rounds r ON r.id = b.round_id
     WHERE b.user_id = ?
     ORDER BY b.id DESC
     LIMIT ?`,
    [auth.id, limit]
  );

  json(res, 200, {
    bets: rows.map((r) => ({
      id: Number(r.id),
      roundId: Number(r.round_id),
      nonce: Number(r.nonce),
      amount: asNumber(r.amount),
      autoCashout: r.auto_cashout === null ? null : asNumber(r.auto_cashout),
      status: r.status,
      cashoutMultiplier: r.cashout_multiplier === null ? null : asNumber(r.cashout_multiplier),
      payout: asNumber(r.payout),
      crashPoint: asNumber(r.crash_point),
      createdAt: new Date(r.created_at).getTime(),
      settledAt: r.settled_at ? new Date(r.settled_at).getTime() : null,
    })),
  });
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
        computedCrashPointCap: computedCrashPoint,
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
    const sequenceCap = crashPointFromNonce(current.nonce);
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
        sequenceCap: crashPointFromNonce(current.nonce),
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
  const [[walletsRow]] = await pool.query("SELECT COALESCE(SUM(balance),0) AS totalUserBalances FROM wallets");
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
      currentRound: current
        ? {
          id: current.id,
          nonce: current.nonce,
          status: current.status,
          crashPoint: current.crashPoint,
          sequenceCap: crashPointFromNonce(current.nonce),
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

      if (
        !Number.isFinite(marginFloorPercent)
        || !Number.isFinite(liquidityFloorAmount)
        || !Number.isFinite(dailyMaxLossCap)
      ) {
        const err = new Error("Invalid control values");
        err.code = "INVALID_CONTROLS";
        throw err;
      }

      await conn.query(
        `UPDATE house_state
         SET betting_paused = ?, pause_reason = ?, pause_manual_only = ?,
             margin_floor_percent = ?, liquidity_floor_amount = ?, daily_max_loss_cap = ?,
             daily_loss_override_until = ?
         WHERE id = 1`,
        [
          bettingPaused,
          pauseReason,
          pauseManualOnly,
          marginFloorPercent,
          liquidityFloorAmount,
          dailyMaxLossCap,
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
        dailyLossOverrideUntil: dailyLossOverrideUntil ? dailyLossOverrideUntil.getTime() : null,
      };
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

function parseBasicAuth(header) {
  if (typeof header !== "string" || !header.startsWith("Basic ")) return null;
  const token = header.slice(6).trim();
  if (!token) return null;
  try {
    const decoded = Buffer.from(token, "base64").toString("utf8");
    const sep = decoded.indexOf(":");
    if (sep < 0) return null;
    return {
      username: decoded.slice(0, sep),
      password: decoded.slice(sep + 1),
    };
  } catch {
    return null;
  }
}

function requireAdminAuth(req, res) {
  const ip = getClientIp(req);
  const now = nowMs();
  const entry = adminAuthAttempts.get(ip) || {
    count: 0,
    windowStart: now,
    lockedUntil: 0,
  };

  if (now - entry.windowStart > ADMIN_WINDOW_MS) {
    entry.count = 0;
    entry.windowStart = now;
  }

  if (entry.lockedUntil > now) {
    text(res, 429, "Too many attempts. Try again later.", {
      "Retry-After": String(Math.ceil((entry.lockedUntil - now) / 1000)),
    });
    return false;
  }

  const credentials = parseBasicAuth(req.headers.authorization);
  const authorized = credentials
    && timingSafeEqualText(credentials.username, ADMIN_USERNAME)
    && timingSafeEqualText(credentials.password, ADMIN_PASSWORD);

  if (authorized) {
    entry.count = 0;
    entry.windowStart = now;
    entry.lockedUntil = 0;
    adminAuthAttempts.set(ip, entry);
    return true;
  }

  entry.count += 1;
  if (entry.count >= ADMIN_MAX_FAILURES) {
    entry.lockedUntil = now + ADMIN_LOCK_MS;
    entry.count = 0;
    entry.windowStart = now;
  }
  adminAuthAttempts.set(ip, entry);

  res.writeHead(401, {
    "WWW-Authenticate": 'Basic realm="SkyCrash Admin", charset="UTF-8"',
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end("Unauthorized");
  return false;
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

  fs.readFile(filePath, (err, data) => {
    if (err) {
      text(res, 404, "Not found");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": mimeTypes[ext] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    res.end(data);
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

    if (req.method === "POST" && pathname === "/api/growth/apply-referral") {
      await handleGrowthApplyReferral(req, res);
      return;
    }

    if (req.method === "GET" && pathname === "/api/public/trust") {
      await handlePublicTrustSnapshot(req, res);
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

    if (req.method === "GET" && pathname === "/api/game/my-bets") {
      await handleMyBets(req, res);
      return;
    }

    // Compatibility endpoints for existing frontend flow.
    if (req.method === "POST" && pathname === "/api/round/start") {
      await handleRoundStartCompat(req, res);
      return;
    }

    if (req.method === "POST" && pathname === "/api/round/verify") {
      handleRoundVerifyCompat(req, res);
      return;
    }

    if (pathname === "/admin.html" || pathname === "/admin.js" || pathname.startsWith("/api/admin/")) {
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

  if (!requireAdminAuth(req, res)) return;

  const urlObj = new URL(req.url, `http://${req.headers.host}`);
  const { pathname } = urlObj;

  try {
    if (req.method === "GET" && pathname === "/api/admin/next-crashes") {
      await handleAdminNextCrashes(req, res, urlObj);
      return;
    }

    if (req.method === "GET" && pathname === "/api/admin/metrics") {
      await handleAdminMetrics(req, res);
      return;
    }

    if (req.method === "GET" && pathname === "/api/admin/growth-metrics") {
      await handleAdminGrowthMetrics(req, res);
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
  }, 120);

  setInterval(() => {
    maybeSweepOwnerIncome().catch((err) => {
      console.error("Owner income sweep failed:", err);
    });
  }, 10_000);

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
    console.log(`SkyCrash running at http://localhost:${PORT}`);
  });

  adminHttpServer.listen(ADMIN_PORT, () => {
    console.log(`SkyCrash Admin running at http://localhost:${ADMIN_PORT}`);
  });

  if (tlsEnabled) {
    https.createServer(tlsOptions, publicHandler).listen(HTTPS_PORT, () => {
      console.log(`SkyCrash HTTPS running at https://localhost:${HTTPS_PORT}`);
    });

    https.createServer(tlsOptions, adminHandler).listen(ADMIN_HTTPS_PORT, () => {
      console.log(`SkyCrash Admin HTTPS running at https://localhost:${ADMIN_HTTPS_PORT}`);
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
