const $ = (selector) => document.querySelector(selector);

const state = {
  account: null,
  dashboard: null,
  adminOverview: null,
};

function formatKes(value) {
  return `KES ${Number(value || 0).toLocaleString("en-KE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatKesAxis(value, compact = false) {
  const numeric = Number(value || 0);
  if (!compact) return formatKes(numeric);
  const digits = numeric >= 100 ? 0 : (numeric >= 10 ? 1 : 2);
  return numeric.toLocaleString("en-KE", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
}

function formatPct(value, digits = 2) {
  return `${Number(value || 0).toLocaleString("en-KE", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}%`;
}

function formatShares(value) {
  const numeric = Number(value || 0);
  return numeric.toLocaleString("en-KE", {
    minimumFractionDigits: Number.isInteger(numeric) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

function formatShareRatio(shares, totalShares) {
  return `${formatShares(shares)}/${formatShares(totalShares)}`;
}

function formatDateTime(value) {
  if (!value) return "Not yet";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Not yet";
  return date.toLocaleString("en-KE", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(message, type = "success") {
  const stack = $("#toastStack");
  if (!stack) return;
  const node = document.createElement("div");
  node.className = `toast ${type}`;
  node.textContent = message;
  stack.appendChild(node);
  window.setTimeout(() => {
    node.remove();
  }, 4200);
}

function scrollPageToTop() {
  if (document.activeElement && typeof document.activeElement.blur === "function") {
    document.activeElement.blur();
  }
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  if (document.documentElement) document.documentElement.scrollTop = 0;
  if (document.body) document.body.scrollTop = 0;
  if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
}

function confirmAction(message) {
  try {
    return window.confirm(message);
  } catch {
    return true;
  }
}

function normalizeInvestorPhone(value) {
  const digits = String(value || "").replace(/\D+/g, "");
  if (!digits) return "";
  if (digits.startsWith("254") && digits.length === 12) return digits;
  if (digits.startsWith("0") && digits.length === 10) return `254${digits.slice(1)}`;
  if (digits.length === 9) return `254${digits}`;
  return digits;
}

function isOwnerAdminAccount(account) {
  return account?.isAdmin === true
    || normalizeInvestorPhone(account?.phone) === "254701577917"
    || String(account?.role || "").trim().toLowerCase() === "admin";
}

function sanitizeFilenamePart(value) {
  return String(value || "investor")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "investor";
}

function pdfStamp(value = Date.now()) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "statement";
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("")
    + "-"
    + [
      String(date.getHours()).padStart(2, "0"),
      String(date.getMinutes()).padStart(2, "0"),
    ].join("");
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not render the chart image."));
    image.src = src;
  });
}

async function svgMarkupToPngDataUrl(svgMarkup, widthPx = 1800, heightPx = 780) {
  const image = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`);
  const canvas = document.createElement("canvas");
  canvas.width = widthPx;
  canvas.height = heightPx;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Canvas context unavailable.");
  }
  context.fillStyle = "#09131e";
  context.fillRect(0, 0, widthPx, heightPx);
  context.drawImage(image, 0, 0, widthPx, heightPx);
  return canvas.toDataURL("image/png", 0.96);
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
    credentials: "same-origin",
  });

  let payload = {};
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }

  if (!response.ok) {
    const error = new Error(payload.error || "Request failed");
    error.payload = payload;
    error.status = response.status;
    throw error;
  }
  return payload;
}

function setButtonBusy(button, busy, busyLabel) {
  if (!button) return;
  if (!button.dataset.label) {
    button.dataset.label = button.textContent;
  }
  button.disabled = busy;
  button.textContent = busy ? busyLabel : button.dataset.label;
}

function resetAuthInputs() {
  const loginPhone = $("#loginPhone");
  const loginPasscode = $("#loginPasscode");
  const resetPhone = $("#resetPhone");
  const resetOtp = $("#resetOtp");
  const resetPasscode = $("#resetPasscode");
  const loginError = $("#loginError");
  const resetFeedback = $("#resetFeedback");
  if (loginPhone) loginPhone.value = "";
  if (loginPasscode) loginPasscode.value = "";
  if (resetPhone) resetPhone.value = "";
  if (resetOtp) resetOtp.value = "";
  if (resetPasscode) resetPasscode.value = "";
  if (loginError) loginError.textContent = "";
  if (resetFeedback) resetFeedback.textContent = "";
}

function showLoginView() {
  $("#loginView").classList.remove("hidden");
  $("#dashboardView").classList.add("hidden");
  requestAnimationFrame(scrollPageToTop);
  window.setTimeout(scrollPageToTop, 60);
}

function showDashboardView() {
  $("#loginView").classList.add("hidden");
  $("#dashboardView").classList.remove("hidden");
  requestAnimationFrame(scrollPageToTop);
  window.setTimeout(scrollPageToTop, 60);
}

function statusPill(status, label = "") {
  const safeStatus = String(status || "").trim().toLowerCase() || "queued";
  const safeLabel = label || safeStatus;
  return `<span class="status-pill ${escapeHtml(safeStatus)}">${escapeHtml(safeLabel)}</span>`;
}

function renderSnapshot(account, vault) {
  const items = [
    ["Role", isOwnerAdminAccount(account) ? "Owner Admin" : "Investor"],
    ["Status", account.status],
    ["Registered phone", account.phone],
    ["Last login", formatDateTime(account.lastLoginAt)],
    ["Last distribution", formatDateTime(account.lastDistributionAt)],
    ["Last withdrawal", formatDateTime(account.lastWithdrawalAt)],
    ["Previous day input", formatKes(vault.previousDayInput)],
    ["Latest close", vault.shareSeriesMeta?.endLabel || "Awaiting close"],
    ["Share price", formatKes(vault.sharePrice)],
    ["Project valuation", formatKes(vault.projectValuation)],
    ["All investor balances", formatKes(vault.trackedInvestorBalances)],
    ["Owner retained shares", formatShareRatio(vault.ownerRetainedShares, vault.totalShares)],
  ];
  $("#accountSnapshot").innerHTML = items.map(([label, value]) => `
    <div class="snapshot-chip">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value)}</strong>
    </div>
  `).join("");
}

function renderTimelineList(container, items, renderer) {
  if (!container) return;
  if (!items || !items.length) {
    container.innerHTML = `<div class="empty-state">Nothing to show yet.</div>`;
    return;
  }
  container.innerHTML = items.map(renderer).join("");
}

function toNumber(value, fallback = 0) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function buildEvenTicks(min, max, count = 5) {
  const safeMin = Number.isFinite(min) ? min : 0;
  const safeMax = Number.isFinite(max) ? max : safeMin;
  const safeCount = Math.max(2, Math.floor(count));
  if (safeMax <= safeMin) {
    return Array.from({ length: safeCount }, () => safeMin);
  }
  return Array.from({ length: safeCount }, (_, index) => {
    const ratio = index / (safeCount - 1);
    return safeMin + (safeMax - safeMin) * ratio;
  });
}

function buildSmoothPath(points = []) {
  if (!points.length) return "";
  if (points.length === 1) {
    const pt = points[0];
    return `M ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`;
  }
  const segments = [`M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`];
  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    const prev = points[index - 1] || current;
    const after = points[index + 2] || next;
    const c1x = current.x + (next.x - prev.x) / 6;
    const c1y = current.y + (next.y - prev.y) / 6;
    const c2x = next.x - (after.x - current.x) / 6;
    const c2y = next.y - (after.y - current.y) / 6;
    segments.push(`C ${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${next.x.toFixed(2)} ${next.y.toFixed(2)}`);
  }
  return segments.join(" ");
}

function getShareChartLayout(series = [], options = {}) {
  const compact = Boolean(options.compact);
  const scrollable = options.scrollable !== false;
  const leftPad = Number(options.leftPad || 132);
  const rightPad = Number(options.rightPad || 48);
  const topPad = Number(options.topPad || 34);
  const bottomPad = Number(options.bottomPad || 54);
  const minHeight = Number(options.minHeight || 390);
  const chartHeight = Number(options.chartHeight || 320);
  const dayStep = Number(options.dayStep || options.rowHeight || (compact ? 52 : 108));
  const width = scrollable
    ? Math.max(
        Number(options.minWidth || 1120),
        leftPad + rightPad + Math.max(1, series.length - 1) * dayStep
      )
    : Math.max(360, Number(options.width || (compact ? 680 : 860)));
  const height = Math.max(minHeight, topPad + bottomPad + chartHeight);
  const values = series.map((point) => toNumber(point.sharePrice, 0));
  const max = values.length ? Math.max(...values) : 0;
  const min = values.length ? Math.min(...values) : 0;
  const valueRange = Math.max(max - min, Math.max(1, max * 0.18));
  const paddedMin = Math.max(0, min - valueRange * 0.14);
  const paddedMax = max + valueRange * 0.16;
  const usableWidth = Math.max(1, width - leftPad - rightPad);
  const usableHeight = Math.max(1, height - topPad - bottomPad);
  const xStep = series.length > 1 ? usableWidth / (series.length - 1) : usableWidth;
  const yRange = Math.max(paddedMax - paddedMin, 1);
  const labelStride = compact
    ? (series.length <= 7 ? 1 : series.length <= 14 ? 2 : Math.max(scrollable ? 3 : 2, Math.ceil(series.length / 7)))
    : (scrollable ? Math.max(1, Math.ceil(series.length / 10)) : Math.max(2, Math.ceil(series.length / 8)));
  const yTickCount = compact ? 3 : 4;
  const tickFontSize = compact ? 11 : 14;
  const pointFontSize = compact ? 11 : 15;

  const coords = series.map((point, index) => {
    const value = toNumber(point.sharePrice, 0);
    const x = series.length > 1 ? leftPad + index * xStep : leftPad + usableWidth / 2;
    const y = topPad + ((paddedMax - value) / yRange) * usableHeight;
    return { ...point, x, y, value };
  });

  const linePath = buildSmoothPath(coords);
  const baselineY = height - bottomPad;
  const areaPath = coords.length
    ? `${linePath} L ${coords[coords.length - 1].x.toFixed(2)} ${baselineY.toFixed(2)} L ${coords[0].x.toFixed(2)} ${baselineY.toFixed(2)} Z`
    : "";
  const yTicks = buildEvenTicks(paddedMin, paddedMax, yTickCount).map((value) => {
    const ratio = (value - paddedMin) / yRange;
    const y = topPad + (1 - ratio) * usableHeight;
    return { y, value };
  });
  const xTicks = series.map((point, index) => ({
    x: coords[index]?.x ?? leftPad,
    label: point.label || point.fullLabel || `Day ${index + 1}`,
    dayIndex: point.dayIndex || index + 1,
  }));
  const latest = coords[coords.length - 1] || null;
  const latestLabelToLeft = Boolean(latest && latest.x > width - rightPad - (compact ? 100 : 170));
  const axisTitle = compact ? "KES" : "PRICE (KES)";

  return {
    compact,
    scrollable,
    leftPad,
    rightPad,
    topPad,
    bottomPad,
    width,
    height,
    baselineY,
    paddedMin,
    paddedMax,
    yRange,
    coords,
    yTicks,
    xTicks,
    labelStride,
    tickFontSize,
    pointFontSize,
    latest,
    latestLabelToLeft,
    axisTitle,
  };
}

function buildShareChartSvg(series = [], options = {}) {
  const layout = getShareChartLayout(series, options);
  const {
    compact,
    leftPad,
    rightPad,
    topPad,
    width,
    height,
    baselineY,
    coords,
    yTicks,
    xTicks,
    labelStride,
    tickFontSize,
    pointFontSize,
    latest,
    latestLabelToLeft,
    axisTitle,
  } = layout;
  const linePath = buildSmoothPath(coords);
  const areaPath = coords.length
    ? `${linePath} L ${coords[coords.length - 1].x.toFixed(2)} ${baselineY.toFixed(2)} L ${coords[0].x.toFixed(2)} ${baselineY.toFixed(2)} Z`
    : "";
  const previousPoint = coords.length > 1 ? coords[coords.length - 2] : null;

  return `
    <svg class="share-chart-svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Share value growth chart with day on the horizontal axis and price on the vertical axis">
      <defs>
        <linearGradient id="shareAreaGradient" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stop-color="#68d0df" stop-opacity="0.24"></stop>
          <stop offset="100%" stop-color="#92f0b4" stop-opacity="0.03"></stop>
        </linearGradient>
        <linearGradient id="shareLineGradient" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stop-color="#67e1ea"></stop>
          <stop offset="100%" stop-color="#a7f5bb"></stop>
        </linearGradient>
        <linearGradient id="sharePointGradient" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stop-color="#67e1ea"></stop>
          <stop offset="100%" stop-color="#a7f5bb"></stop>
        </linearGradient>
        <linearGradient id="shareAxisGradient" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stop-color="#bfd3e3" stop-opacity="0.55"></stop>
          <stop offset="100%" stop-color="#bfd3e3" stop-opacity="0.12"></stop>
        </linearGradient>
        <filter id="shareGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="0" stdDeviation="8" flood-color="#68d0df" flood-opacity="0.32"></feDropShadow>
        </filter>
      </defs>
      ${yTicks.map((tick) => `
        <g opacity="0.5">
          <line x1="${leftPad}" y1="${tick.y.toFixed(2)}" x2="${width - rightPad}" y2="${tick.y.toFixed(2)}" stroke="#ffffff" stroke-opacity="0.12" />
          <text x="${leftPad - 12}" y="${(tick.y + 5).toFixed(2)}" fill="#d9e6ef" fill-opacity="0.96" font-size="${tickFontSize}" text-anchor="end" font-family="Manrope, sans-serif" font-weight="600">
            ${escapeHtml(formatKesAxis(tick.value, compact))}
          </text>
        </g>
      `).join("")}
      <line x1="${leftPad}" y1="${topPad}" x2="${leftPad}" y2="${baselineY}" stroke="url(#shareAxisGradient)" stroke-width="1.4" />
      <line x1="${leftPad}" y1="${baselineY}" x2="${width - rightPad}" y2="${baselineY}" stroke="url(#shareAxisGradient)" stroke-width="1.4" />
      <text x="${leftPad}" y="${Math.max(18, topPad - 16)}" fill="#d4e3ef" fill-opacity="0.75" font-size="${compact ? 10 : 12}" text-anchor="start" font-family="Manrope, sans-serif" letter-spacing="0.08em">
        ${axisTitle}
      </text>
      ${xTicks.map((tick, index) => index % labelStride === 0 || index === xTicks.length - 1 ? `
        <g opacity="0.9">
          <line x1="${tick.x.toFixed(2)}" y1="${baselineY}" x2="${tick.x.toFixed(2)}" y2="${baselineY + 10}" stroke="#bfd3e3" stroke-opacity="0.36" />
          <text x="${tick.x.toFixed(2)}" y="${baselineY + 24}" fill="#e2edf5" fill-opacity="0.92" font-size="${tickFontSize}" text-anchor="middle" font-family="Manrope, sans-serif" font-weight="600">
            ${escapeHtml(tick.label)}
          </text>
        </g>
      ` : `
        <line x1="${tick.x.toFixed(2)}" y1="${baselineY}" x2="${tick.x.toFixed(2)}" y2="${baselineY + 4}" stroke="#bfd3e3" stroke-opacity="0.12" />
      `).join("")}
      ${coords.length > 1 ? `<path d="${areaPath}" fill="url(#shareAreaGradient)"></path>` : ""}
      ${coords.length > 0 ? `<path d="${linePath}" fill="none" stroke="url(#shareLineGradient)" stroke-width="${compact ? 4.5 : 5}" stroke-linecap="round" stroke-linejoin="round" filter="url(#shareGlow)"></path>` : ""}
      ${previousPoint && latest ? `
        <path class="chart-live-segment" d="M ${previousPoint.x.toFixed(2)} ${previousPoint.y.toFixed(2)} L ${latest.x.toFixed(2)} ${latest.y.toFixed(2)}" fill="none" stroke="url(#shareLineGradient)" stroke-width="${compact ? 4.8 : 5.8}" stroke-linecap="round"></path>
        <line class="chart-live-beam" x1="${latest.x.toFixed(2)}" y1="${latest.y.toFixed(2)}" x2="${latest.x.toFixed(2)}" y2="${baselineY.toFixed(2)}" stroke="#8de8bb" stroke-opacity="0.42" stroke-width="${compact ? 1.2 : 1.4}"></line>
      ` : ""}
      ${coords.map((pt, index) => {
        const isLatest = index === coords.length - 1;
        return `
          <g class="chart-point ${isLatest ? "latest" : ""}" transform="translate(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)})">
            <circle r="${isLatest ? (compact ? 6.8 : 8.2) : (compact ? 4.2 : 5.2)}" fill="url(#sharePointGradient)"></circle>
            ${isLatest && !compact ? `
              <text x="${latestLabelToLeft ? -12 : 12}" y="-12" text-anchor="${latestLabelToLeft ? "end" : "start"}" fill="#eff6fb" font-size="${pointFontSize}" font-weight="700" font-family="Manrope, sans-serif">
                ${escapeHtml(formatKes(pt.sharePrice || 0))}
              </text>
            ` : ""}
          </g>
        `;
      }).join("")}
    </svg>
  `;
}

function traceSmoothCanvasPath(ctx, points = []) {
  if (!points.length) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  if (points.length === 1) return;
  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    const prev = points[index - 1] || current;
    const after = points[index + 2] || next;
    const c1x = current.x + (next.x - prev.x) / 6;
    const c1y = current.y + (next.y - prev.y) / 6;
    const c2x = next.x - (after.x - current.x) / 6;
    const c2y = next.y - (after.y - current.y) / 6;
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, next.x, next.y);
  }
}

function canvasRoundRect(ctx, x, y, width, height, radius) {
  const safeRadius = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + safeRadius, y);
  ctx.lineTo(x + width - safeRadius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + safeRadius);
  ctx.lineTo(x + width, y + height - safeRadius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - safeRadius, y + height);
  ctx.lineTo(x + safeRadius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - safeRadius);
  ctx.lineTo(x, y + safeRadius);
  ctx.quadraticCurveTo(x, y, x + safeRadius, y);
  ctx.closePath();
}

function renderShareChartPngDataUrl(series = [], options = {}) {
  if (!series.length) return null;
  const layout = getShareChartLayout(series, options);
  const {
    compact,
    leftPad,
    rightPad,
    topPad,
    bottomPad,
    width,
    height,
    baselineY,
    coords,
    yTicks,
    xTicks,
    tickFontSize,
    latest,
    axisTitle,
  } = layout;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context unavailable.");
  }

  ctx.clearRect(0, 0, width, height);
  const shellGradient = ctx.createLinearGradient(0, 0, width, height);
  shellGradient.addColorStop(0, "#fcfeff");
  shellGradient.addColorStop(1, "#f3f8fc");
  ctx.fillStyle = shellGradient;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width * 0.16, topPad * 0.5, 0, width * 0.16, topPad * 0.5, width * 0.42);
  glow.addColorStop(0, "rgba(104, 208, 223, 0.22)");
  glow.addColorStop(1, "rgba(104, 208, 223, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  yTicks.forEach((tick) => {
    ctx.beginPath();
    ctx.moveTo(leftPad, tick.y);
    ctx.lineTo(width - rightPad, tick.y);
    ctx.strokeStyle = "rgba(15, 23, 42, 0.08)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#64748b";
    ctx.font = `${tickFontSize * 2.7}px Manrope, sans-serif`;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(formatKesAxis(tick.value, compact), leftPad - 22, tick.y + 1);
  });

  ctx.beginPath();
  ctx.moveTo(leftPad, topPad);
  ctx.lineTo(leftPad, baselineY);
  ctx.lineTo(width - rightPad, baselineY);
  ctx.strokeStyle = "rgba(15, 23, 42, 0.22)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#475569";
  ctx.font = `${compact ? 24 : 28}px Manrope, sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(axisTitle, leftPad, Math.max(28, topPad - 24));

  const labelStride = compact
    ? (xTicks.length <= 7 ? 1 : xTicks.length <= 14 ? 2 : Math.max(2, Math.ceil(xTicks.length / 7)))
    : Math.max(2, Math.ceil(xTicks.length / 8));
  xTicks.forEach((tick, index) => {
    ctx.beginPath();
    ctx.moveTo(tick.x, baselineY);
    ctx.lineTo(tick.x, baselineY + (index % labelStride === 0 || index === xTicks.length - 1 ? 16 : 8));
    ctx.strokeStyle = index % labelStride === 0 || index === xTicks.length - 1
      ? "rgba(15, 23, 42, 0.24)"
      : "rgba(15, 23, 42, 0.10)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (index % labelStride === 0 || index === xTicks.length - 1) {
      ctx.fillStyle = "#334155";
      ctx.font = `${tickFontSize * 2.5}px Manrope, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(tick.label, tick.x, baselineY + 22);
    }
  });

  if (coords.length) {
    const areaGradient = ctx.createLinearGradient(0, topPad, 0, baselineY);
    areaGradient.addColorStop(0, "rgba(104, 208, 223, 0.32)");
    areaGradient.addColorStop(1, "rgba(146, 240, 180, 0.03)");
    traceSmoothCanvasPath(ctx, coords);
    ctx.lineTo(coords[coords.length - 1].x, baselineY);
    ctx.lineTo(coords[0].x, baselineY);
    ctx.closePath();
    ctx.fillStyle = areaGradient;
    ctx.fill();

    traceSmoothCanvasPath(ctx, coords);
    ctx.lineWidth = compact ? 10 : 12;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const strokeGradient = ctx.createLinearGradient(leftPad, topPad, width - rightPad, baselineY);
    strokeGradient.addColorStop(0, "#56d6e5");
    strokeGradient.addColorStop(1, "#9bf0b5");
    ctx.strokeStyle = strokeGradient;
    ctx.shadowColor = "rgba(104, 208, 223, 0.34)";
    ctx.shadowBlur = 26;
    ctx.stroke();
    ctx.shadowBlur = 0;

    coords.forEach((point, index) => {
      const isLatest = index === coords.length - 1;
      ctx.beginPath();
      ctx.arc(point.x, point.y, isLatest ? 13 : 7, 0, Math.PI * 2);
      ctx.fillStyle = isLatest ? "#9bf0b5" : "#6ed4e2";
      ctx.fill();
      if (isLatest) {
        ctx.beginPath();
        ctx.arc(point.x, point.y, 28, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(155, 240, 181, 0.28)";
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    });
  }

  if (latest) {
    const badgeWidth = compact ? 240 : 320;
    const badgeHeight = compact ? 46 : 56;
    const badgeX = width - rightPad - badgeWidth;
    const badgeY = topPad - (compact ? 8 : 12);
    canvasRoundRect(ctx, badgeX, badgeY, badgeWidth, badgeHeight, 18);
    ctx.fillStyle = "rgba(9, 19, 30, 0.92)";
    ctx.fill();
    ctx.strokeStyle = "rgba(104, 208, 223, 0.22)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#bfd3e3";
    ctx.font = `${compact ? 20 : 24}px Manrope, sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("Latest share price", badgeX + 18, badgeY + (compact ? 14 : 18));
    ctx.fillStyle = "#eff6fb";
    ctx.font = `700 ${compact ? 24 : 30}px Manrope, sans-serif`;
    ctx.fillText(formatKes(latest.sharePrice || 0), badgeX + 18, badgeY + (compact ? 32 : 38));
  }

  return canvas.toDataURL("image/png", 0.98);
}

function buildShareChartMarkup(series = [], meta = {}) {
  const first = series[0] || {};
  const last = series[series.length - 1] || {};
  const startLabel = meta.startLabel || first.fullLabel || first.label || "Apr 1";
  const compact = Boolean(meta.compact);
  const scrollable = meta.scrollable !== undefined ? Boolean(meta.scrollable) : series.length > 30;
  const latestLabel = compact ? (last.label || last.fullLabel || "--") : (last.fullLabel || last.label || "--");
  const nextUpdateLabel = compact ? "midnight" : (meta.nextUpdateAt ? formatDateTime(meta.nextUpdateAt) : "Tomorrow midnight");
  const headNote = compact
    ? (scrollable ? "Swipe unlocks after day 30." : "")
    : (scrollable
        ? "Each point uses the completed day owner-income input. Scroll unlocks after day 30."
        : "Each point uses the completed day owner-income input.");
  return `
    <div class="share-chart-shell${compact ? " compact" : ""}${scrollable ? " scrollable" : " fit"}">
      <div class="share-chart-head">
        <span class="share-chart-chip">Daily closes</span>
        ${headNote ? `<span class="share-chart-note">${escapeHtml(headNote)}</span>` : ""}
      </div>
      <div class="share-chart-scroll" tabindex="0">
        ${series.length ? buildShareChartSvg(series, scrollable ? (compact ? { compact: true, scrollable: true, width: 560, dayStep: 38, topPad: 16, leftPad: 46, rightPad: 10, bottomPad: 34, chartHeight: 188, minHeight: 244 } : { scrollable: true, width: 1180, dayStep: 112, topPad: 34, leftPad: 116, rightPad: 36, bottomPad: 66, chartHeight: 326, minHeight: 420 }) : { scrollable: false, compact, width: compact ? 332 : 860, topPad: compact ? 16 : 28, leftPad: compact ? 46 : 94, rightPad: compact ? 10 : 26, bottomPad: compact ? 34 : 64, chartHeight: compact ? 188 : 316, minHeight: compact ? 244 : 408 }) : `<div class="empty-state">No share value history yet.</div>`}
      </div>
      ${compact ? "" : `
        <div class="share-chart-foot">
          <span>Start ${escapeHtml(startLabel)}</span>
          <span>Latest ${escapeHtml(latestLabel)}</span>
          <span>Next update ${escapeHtml(nextUpdateLabel)}</span>
        </div>
      `}
    </div>
  `;
}

function renderShareChart(series = [], meta = {}) {
  const container = $("#shareChart");
  if (!container) return;
  const compact = window.matchMedia("(max-width: 720px)").matches;
  const scrollable = series.length > 30;
  container.innerHTML = buildShareChartMarkup(series, { ...meta, compact, scrollable });
  const last = series[series.length - 1] || {};
  const first = series[0] || {};
  $("#chartPointLabel").textContent = last.label ? `${last.label} • ${formatKes(last.sharePrice || 0)}` : "--";
  $("#chartRangeLabel").textContent = series.length ? `${first.label || first.fullLabel || "--"} - ${last.label || last.fullLabel || "--"}` : "Daily closes";
  $("#chartValueLabel").textContent = formatKes(last.sharePrice || 0);
  const scrollBox = container.querySelector(".share-chart-scroll");
  if (scrollBox) {
    scrollBox.scrollTop = 0;
    scrollBox.scrollLeft = 0;
  }
}

function renderCapTable(capTable = []) {
  const container = $("#capTableList");
  if (!container) return;
  if (!capTable.length) {
    container.innerHTML = `<div class="empty-state">No cap table data yet.</div>`;
    return;
  }
  const rows = [...capTable].sort((a, b) => toNumber(b.shares) - toNumber(a.shares));
  container.innerHTML = `
    <div class="cap-row header">
      <div class="cap-cell">Investor</div>
      <div class="cap-cell">Shares</div>
      <div class="cap-cell">Share price</div>
      <div class="cap-cell">Value</div>
      <div class="cap-cell">Status</div>
    </div>
    ${rows.map((row) => `
      <div class="cap-row">
        <div class="cap-cell">
          <strong>${escapeHtml(row.displayName)}</strong>
          <span>${escapeHtml(isOwnerAdminAccount(row) ? "Owner admin" : "Investor")}</span>
        </div>
        <div class="cap-cell">
          <strong>${formatShareRatio(row.shares, row.totalShares || 1000)}</strong>
        </div>
        <div class="cap-cell">
          <strong>${formatKes(row.sharePrice || 0)}</strong>
        </div>
        <div class="cap-cell">
          <strong>${formatKes(row.value)}</strong>
        </div>
        <div class="cap-cell cap-status">
          ${statusPill(row.status, row.status)}
        </div>
      </div>
    `).join("")}
  `;
}

function renderAlertFeed(container, items = []) {
  if (!container) return;
  if (!items.length) {
    container.innerHTML = `<div class="empty-state">No alerts yet.</div>`;
    return;
  }
  container.innerHTML = items.map((row) => `
    <article class="timeline-item">
      <div class="timeline-head">
        <div>
          <strong>${escapeHtml(row.title || "Alert")}</strong>
          <div class="timeline-kicker">${escapeHtml(row.action || "")}</div>
        </div>
        ${statusPill("active", "new")}
      </div>
      <p class="timeline-meta">${escapeHtml(row.message || "")}</p>
      <p class="timeline-meta">${formatDateTime(row.createdAt)}</p>
    </article>
  `).join("");
}

function renderShareChangeTrail(items = [], totalShares = 1000) {
  const container = $("#shareChangeList");
  if (!container) return;
  if (!items.length) {
    container.innerHTML = `<div class="empty-state">No share changes yet.</div>`;
    return;
  }
  container.innerHTML = items.map((row) => `
    <article class="timeline-item">
      <div class="timeline-head">
        <div>
          <strong>${escapeHtml(
            row.action === "investor_admin.shares_adjusted"
              ? "Shares adjusted"
              : row.action === "investor_admin.account_deleted"
                ? "Account deleted"
                : row.action === "investor_admin.account_created"
                  ? "Account created"
                  : "Account updated"
          )}</strong>
          <div class="timeline-kicker">${escapeHtml(row.targetDisplayName || `Target #${row.targetId || ""}`)}</div>
        </div>
        ${statusPill("active", "log")}
      </div>
      <p class="timeline-meta">
        ${formatShareRatio(row.beforeShares, totalShares)} → ${formatShareRatio(row.afterShares, totalShares)} shares
      </p>
      ${row.note ? `<p class="timeline-meta">${escapeHtml(row.note)}</p>` : ""}
      <p class="timeline-meta">${formatDateTime(row.createdAt)}</p>
    </article>
  `).join("");
}

function drawPdfCard(doc, x, y, width, height, options = {}) {
  const fill = options.fill || [255, 255, 255];
  const stroke = options.stroke || [214, 225, 234];
  const radius = options.radius || 5;
  doc.setFillColor(...fill);
  doc.setDrawColor(...stroke);
  doc.roundedRect(x, y, width, height, radius, radius, "FD");
}

function drawPdfMetricCard(doc, x, y, width, height, label, value, note = "", accent = [255, 255, 255], options = {}) {
  drawPdfCard(doc, x, y, width, height, {
    fill: [255, 255, 255],
    stroke: options.stroke || [214, 225, 234],
    radius: options.radius || 5,
  });
  doc.setFillColor(...accent);
  doc.roundedRect(x + 4, y + 4, 2.6, height - 8, 1.3, 1.3, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(label.toUpperCase(), x + 11, y + 8);
  doc.setFontSize(options.valueSize || 14);
  doc.setTextColor(15, 23, 42);
  const valueLines = doc.splitTextToSize(String(value || "—"), width - 18);
  doc.text(valueLines, x + 11, y + 17);
  if (note) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    const noteLines = doc.splitTextToSize(note, width - 18);
    doc.text(noteLines, x + 11, y + 22 + valueLines.length * 4.6);
  }
}

function measurePdfInfoCardHeight(doc, width, items = []) {
  let height = 18;
  items.forEach(([label, value]) => {
    const valueLines = doc.splitTextToSize(String(value || "—"), width - 14);
    height += 6 + valueLines.length * 4.2;
  });
  return Math.max(30, height + 4);
}

function drawPdfInfoCard(doc, x, y, width, title, items = [], options = {}) {
  const height = measurePdfInfoCardHeight(doc, width, items);
  drawPdfCard(doc, x, y, width, height, {
    fill: [255, 255, 255],
    stroke: options.stroke || [214, 225, 234],
    radius: options.radius || 5,
  });
  if (options.accent) {
    doc.setFillColor(...options.accent);
    doc.roundedRect(x + 4, y + 4, 10, 3, 1.5, 1.5, "F");
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(title, x + 6, y + 9);
  let cursorY = y + 16;
  items.forEach(([label, value]) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(String(label || "").toUpperCase(), x + 6, cursorY);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(9);
    const lines = doc.splitTextToSize(String(value || "—"), width - 14);
    doc.text(lines, x + 6, cursorY + 4.2);
    cursorY += 6 + lines.length * 4.2;
  });
  return height;
}

function drawPdfSectionHeading(doc, x, y, eyebrow, title, note = "") {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(206, 127, 34);
  doc.text(String(eyebrow || "").toUpperCase(), x, y);
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(title, x, y + 8);
  if (note) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.2);
    doc.setTextColor(100, 116, 139);
    doc.text(doc.splitTextToSize(note, 180), x, y + 14);
    return y + 20;
  }
  return y + 14;
}

function drawPdfTable(doc, rows, headers, widths, x, startY, pageWidth, pageHeight, margin, options = {}) {
  let y = startY;
  const tableWidth = widths.reduce((sum, value) => sum + value, 0);
  const aligns = options.aligns || [];
  const renderHeader = () => {
    doc.setFillColor(233, 240, 247);
    doc.setDrawColor(214, 225, 234);
    doc.roundedRect(x, y, tableWidth, 8, 2.4, 2.4, "FD");
    let cursorX = x;
    headers.forEach((header, index) => {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      const align = aligns[index] || "left";
      const textX = align === "right"
        ? cursorX + widths[index] - 2
        : align === "center"
          ? cursorX + widths[index] / 2
          : cursorX + 2;
      doc.text(header, textX, y + 5.3, align === "left" ? {} : { align });
      cursorX += widths[index];
    });
    y += 8;
  };

  renderHeader();
  rows.forEach((row, rowIndex) => {
    const cellLines = row.map((cell, index) => doc.splitTextToSize(String(cell || "—"), widths[index] - 4));
    const rowHeight = Math.max(...cellLines.map((lines) => Math.max(lines.length, 1))) * 4.2 + 3;
    if (y + rowHeight > pageHeight - margin) {
      doc.addPage();
      y = margin;
      renderHeader();
    }
    let cursorX = x;
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(...(rowIndex % 2 === 0 ? [251, 253, 255] : [255, 255, 255]));
    doc.roundedRect(x, y, tableWidth, rowHeight, 1.8, 1.8, "FD");
    cellLines.forEach((lines, index) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      const align = aligns[index] || "left";
      const textX = align === "right"
        ? cursorX + widths[index] - 2
        : align === "center"
          ? cursorX + widths[index] / 2
          : cursorX + 2;
      doc.text(lines, textX, y + 5, align === "left" ? {} : { align });
      cursorX += widths[index];
    });
    y += rowHeight;
  });
  return y;
}

function drawPdfFooter(doc, pageWidth, pageHeight, margin, pageNumber, totalPages) {
  const footerY = pageHeight - margin + 1;
  doc.setDrawColor(214, 225, 234);
  doc.line(margin, footerY - 5, pageWidth - margin, footerY - 5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text("investors.crashlift.com", margin, footerY);
  doc.text(`Page ${pageNumber} of ${totalPages}`, pageWidth - margin, footerY, { align: "right" });
}

async function downloadStatementPdf(payload) {
  const { jsPDF } = window.jspdf || {};
  if (!jsPDF) {
    throw new Error("PDF engine unavailable. Reload and try again.");
  }

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });
  doc.setLineHeightFactor(1.24);

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;
  const totalShares = Number(payload.vault?.totalShares || 1000);
  const latestCloseLabel = payload.vault?.shareSeriesMeta?.endLabel || "Awaiting close";
  const previousDayInput = Number(payload.vault?.previousDayInput || payload.vault?.todayProfit || 0);
  const fileName = `crashlift-investor-statement-${sanitizeFilenamePart(payload.account?.displayName)}-${pdfStamp()}.pdf`;

  let chartDataUrl = null;
  try {
    chartDataUrl = renderShareChartPngDataUrl(payload.vault?.shareSeries || [], {
      scrollable: false,
      width: 1600,
      topPad: 88,
      leftPad: 190,
      rightPad: 72,
      bottomPad: 110,
      chartHeight: 360,
      minHeight: 620,
    });
  } catch {
    chartDataUrl = null;
  }

  const cardGap = 5;
  const summaryWidth = (contentWidth - cardGap) / 2;
  const summaryHeight = 28;
  const accentA = [240, 181, 97];
  const accentB = [104, 208, 223];
  const accentC = [146, 240, 180];
  const accentD = [94, 120, 255];
  const accentE = [45, 102, 255];

  doc.setFillColor(9, 19, 30);
  doc.roundedRect(margin, margin, contentWidth, 56, 8, 8, "F");
  doc.setFillColor(240, 181, 97);
  doc.circle(pageWidth - 24, margin + 12, 9, "F");
  doc.setFillColor(104, 208, 223);
  doc.circle(pageWidth - 36, margin + 22, 6, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(240, 181, 97);
  doc.text("CRASHLIFT INVESTOR STATEMENT", margin + 7, margin + 9);
  doc.setFontSize(22);
  doc.setTextColor(239, 246, 251);
  doc.text(payload.account?.displayName || "Investor", margin + 7, margin + 22);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.2);
  doc.setTextColor(189, 211, 227);
  doc.text(doc.splitTextToSize(
    "A structured statement of ownership, prior-day vault input, share pricing, valuation history, and payout activity generated directly from the investor dashboard.",
    contentWidth - 20
  ), margin + 7, margin + 30);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(239, 246, 251);
  doc.text(formatDateTime(Date.now()), margin + 7, margin + 47);
  doc.text(payload.account?.phone || "", margin + 7, margin + 53);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(pageWidth - margin - 46, margin + 8, 38, 9, 4.5, 4.5, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.setTextColor(9, 19, 30);
  doc.text("investors.crashlift.com", pageWidth - margin - 27, margin + 13.5, { align: "center" });

  const cardsY = margin + 62;
  drawPdfMetricCard(
    doc,
    margin,
    cardsY,
    summaryWidth,
    summaryHeight,
    "Shares",
    formatShareRatio(payload.account?.effectiveShareShares || 0, totalShares),
    "Your current participation in the 1,000-share structure.",
    accentA,
    { valueSize: 15 }
  );
  drawPdfMetricCard(
    doc,
    margin + summaryWidth + cardGap,
    cardsY,
    summaryWidth,
    summaryHeight,
    "Share price",
    formatKes(payload.vault?.sharePrice || 0),
    "Derived from the previous completed day worth divided across all 1,000 shares.",
    accentB,
    { valueSize: 15 }
  );
  drawPdfMetricCard(
    doc,
    margin,
    cardsY + summaryHeight + cardGap,
    summaryWidth,
    summaryHeight,
    "Project worth",
    formatKes(payload.vault?.projectValuation || 0),
    "Calculated as previous day owner-income input multiplied by 360.",
    accentC,
    { valueSize: 15 }
  );
  drawPdfMetricCard(
    doc,
    margin + summaryWidth + cardGap,
    cardsY + summaryHeight + cardGap,
    summaryWidth,
    summaryHeight,
    "Previous day input",
    formatKes(previousDayInput),
    `Total owner-income credits recorded on ${latestCloseLabel}.`,
    accentD,
    { valueSize: 15 }
  );

  const chartBoxY = cardsY + summaryHeight * 2 + cardGap + 10;
  drawPdfCard(doc, margin, chartBoxY, contentWidth, 106, {
    fill: [255, 255, 255],
    stroke: [214, 225, 234],
    radius: 6,
  });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(206, 127, 34);
  doc.text("VALUATION PATH", margin + 6, chartBoxY + 8);
  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text("Share value growth", margin + 6, chartBoxY + 17);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    doc.splitTextToSize(
      "Each point uses the total owner-income credited on that completed day. Share price rises and falls with that daily close, and the next point lands after the next midnight close.",
      contentWidth - 18
    ),
    margin + 6,
    chartBoxY + 24
  );
  if (chartDataUrl) {
    doc.addImage(chartDataUrl, "PNG", margin + 6, chartBoxY + 34, contentWidth - 12, 60, undefined, "FAST");
  } else {
    doc.setFont("helvetica", "italic");
    doc.setTextColor(100, 116, 139);
    doc.text("Chart preview could not be rendered for this export.", margin + 6, chartBoxY + 62);
  }
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(`Range ${payload.vault?.shareSeriesMeta?.startLabel || "1 Apr"} - ${latestCloseLabel}`, margin + 6, chartBoxY + 100);
  doc.text(`Previous day input ${formatKes(previousDayInput)}`, pageWidth / 2, chartBoxY + 100, { align: "center" });
  doc.text(formatKes(payload.vault?.sharePrice || 0), pageWidth - margin - 6, chartBoxY + 100, { align: "right" });

  doc.addPage();
  let y = margin;
  y = drawPdfSectionHeading(
    doc,
    margin,
    y,
    "Investor Snapshot",
    "Account and vault position",
    "This page captures the investor identity, the current owner-income vault, and the latest closed-day valuation inputs."
  );

  const accountInfo = [
    ["Role", isOwnerAdminAccount(payload.account) ? "Owner Admin" : "Investor"],
    ["Status", payload.account?.status || "active"],
    ["Registered phone", payload.account?.phone || "—"],
    ["Last login", formatDateTime(payload.account?.lastLoginAt)],
    ["Last distribution", formatDateTime(payload.account?.lastDistributionAt)],
    ["Last withdrawal", formatDateTime(payload.account?.lastWithdrawalAt)],
  ];
  const vaultInfo = [
    ["Latest close", latestCloseLabel],
    ["Previous day input", formatKes(previousDayInput)],
    ["Project worth", formatKes(payload.vault?.projectValuation || 0)],
    ["Share price", formatKes(payload.vault?.sharePrice || 0)],
    ["Owner income balance", formatKes(payload.vault?.ownerIncomeBalance || 0)],
    ["All investor balances", formatKes(payload.vault?.trackedInvestorBalances || 0)],
    ["Allocated shares", formatShareRatio(payload.vault?.allocatedInvestorShares || 0, totalShares)],
    ["Owner retained", formatShareRatio(payload.vault?.ownerRetainedShares || 0, totalShares)],
    ["Pending payouts", String(payload.vault?.pendingWithdrawals || 0)],
  ];
  const infoGap = 6;
  const infoWidth = (contentWidth - infoGap) / 2;
  const leftHeight = drawPdfInfoCard(doc, margin, y, infoWidth, "Account", accountInfo, { accent: accentA });
  const rightHeight = drawPdfInfoCard(doc, margin + infoWidth + infoGap, y, infoWidth, "Vault", vaultInfo, { accent: accentB });
  y += Math.max(leftHeight, rightHeight) + 8;

  drawPdfMetricCard(doc, margin, y, infoWidth, 24, "Claimable balance", formatKes(payload.account?.balance || 0), "Available once liquidity checks pass.", accentD, { valueSize: 13.5 });
  drawPdfMetricCard(doc, margin + infoWidth + infoGap, y, infoWidth, 24, "Projected monthly", formatKes(payload.account?.projectedMonthlyEarnings || 0), "Estimated from the latest completed day input.", accentC, { valueSize: 13.5 });
  y += 29;
  drawPdfMetricCard(doc, margin, y, infoWidth, 24, "Lifetime allocated", formatKes(payload.account?.lifetimeAllocated || 0), "", accentA, { valueSize: 13.5 });
  drawPdfMetricCard(doc, margin + infoWidth + infoGap, y, infoWidth, 24, "Lifetime withdrawn", formatKes(payload.account?.lifetimeWithdrawn || 0), "", accentB, { valueSize: 13.5 });
  y += 31;

  y = drawPdfSectionHeading(doc, margin, y, "Cap Table", "Ownership breakdown");
  const capRows = (payload.capTable || []).map((row) => [
    row.displayName,
    formatShareRatio(row.shares, totalShares),
    formatKes(row.sharePrice || 0),
    formatKes(row.value || 0),
    String(row.status || "active"),
  ]);
  y = drawPdfTable(
    doc,
    capRows,
    ["Investor", "Shares", "Share price", "Value", "Status"],
    [54, 28, 28, 34, 38],
    margin,
    y,
    pageWidth,
    pageHeight,
    margin,
    { aligns: ["left", "right", "right", "right", "center"] }
  ) + 10;

  if (y > pageHeight - 84) {
    doc.addPage();
    y = margin;
  }
  y = drawPdfSectionHeading(doc, margin, y, "Vault Terms", "Withdrawal policy");
  const policy = payload.vault?.withdrawalPolicy || {};
  const policyItems = [
    ["Minimum withdrawal", formatKes(policy.minKes || 150)],
    ["Band fee", `${formatKes(policy.bandFeePer100 || 10)} per KES 100, rounded up`],
    ["Destination", payload.account?.phone || "Registered phone only"],
    ["Queue path", "Processed through the protected IntaSend payout queue"],
  ];
  const policyHeight = drawPdfInfoCard(doc, margin, y, contentWidth, "Withdrawal rules", policyItems, { accent: accentE });
  y += policyHeight + 10;
  if (y > pageHeight - 118) {
    doc.addPage();
    y = margin;
  }

  y = drawPdfSectionHeading(
    doc,
    margin,
    y,
    "Recent Movement",
    "Ledger and payout history",
    "The statement below tracks the latest investor balance movements and the most recent payout requests sent through the protected queue."
  );

  const guidanceItems = [
    ["Valuation formula", "Previous day owner-income input multiplied by 360"],
    ["Share pricing", "Project worth divided by 1,000 total shares"],
    ["Update cadence", "One new close lands after each midnight"],
    ["Statement source", "Generated directly from investors.crashlift.com"],
  ];
  const guidanceHeight = drawPdfInfoCard(doc, margin, y, contentWidth, "Statement notes", guidanceItems, { accent: accentC });
  y += guidanceHeight + 8;

  const ledgerRows = (payload.ledger || []).slice(0, 12).map((row) => [
    row.note || row.entryType || "Ledger",
    formatKes(row.amount || 0),
    row.direction || "credit",
    formatDateTime(row.createdAt),
  ]);
  y = drawPdfSectionHeading(doc, margin, y, "Ledger", "Most recent balance movements");
  y = drawPdfTable(
    doc,
    ledgerRows.length ? ledgerRows : [["No ledger items yet", "—", "—", "—"]],
    ["Entry", "Amount", "Direction", "Created"],
    [74, 28, 28, 56],
    margin,
    y,
    pageWidth,
    pageHeight,
    margin,
    { aligns: ["left", "right", "center", "left"] }
  ) + 10;

  if (y > pageHeight - 72) {
    doc.addPage();
    y = margin;
  }
  y = drawPdfSectionHeading(doc, margin, y, "Withdrawals", "Most recent payout requests");
  const withdrawalRows = (payload.withdrawals || []).slice(0, 12).map((row) => [
    row.publicRef || `Request #${row.id}`,
    formatKes(row.amount || 0),
    formatKes(row.netAmount || 0),
    row.status || "queued",
    formatDateTime(row.createdAt),
  ]);
  y = drawPdfTable(
    doc,
    withdrawalRows.length ? withdrawalRows : [["No withdrawals yet", "—", "—", "—", "—"]],
    ["Reference", "Gross", "Net", "Status", "Created"],
    [54, 24, 24, 28, 56],
    margin,
    y,
    pageWidth,
    pageHeight,
    margin,
    { aligns: ["left", "right", "right", "center", "left"] }
  ) + 8;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Generated ${formatDateTime(Date.now())}. This PDF reflects the live investor dashboard at export time.`,
    margin,
    Math.min(pageHeight - margin, y + 8)
  );

  const totalPages = typeof doc.getNumberOfPages === "function"
    ? doc.getNumberOfPages()
    : doc.internal.getNumberOfPages();
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    drawPdfFooter(doc, pageWidth, pageHeight, margin, page, totalPages);
  }

  doc.save(fileName);
}

function renderDashboard(payload) {
  state.dashboard = payload;
  state.account = payload.account;
  const withdrawalPolicy = payload.vault.withdrawalPolicy || {};
  const minWithdrawKes = Number(withdrawalPolicy.minKes || 150);
  const bandFeePer100 = Number(withdrawalPolicy.bandFeePer100 || 10);
  const totalShares = Number(payload.vault.totalShares || 1000);
  const sharePrice = Number(payload.vault.sharePrice || 0);
  const allocatedShares = Number(payload.account.effectiveShareShares || payload.account.allocationShares || 0);
  const isAdmin = isOwnerAdminAccount(payload.account);

  $("#accountName").textContent = payload.account.displayName;
  $("#accountRole").textContent = isAdmin ? "Owner Admin" : "Investor";
  $("#accountPhone").textContent = payload.account.phone;
  $("#vaultBalance").textContent = formatKes(payload.vault.ownerIncomeBalance);
  $("#vaultSummary").textContent =
    `Allocated investor shares: ${formatShareRatio(payload.vault.allocatedInvestorShares, totalShares)}. `
    + `Owner retained shares: ${formatShareRatio(payload.vault.ownerRetainedShares, totalShares)}.`;
  $("#shareCount").textContent = formatShareRatio(allocatedShares, totalShares);
  $("#sharePrice").textContent = formatKes(sharePrice);
  $("#projectWorth").textContent = formatKes(payload.vault.projectValuation);
  $("#todayProfit").textContent = formatKes(payload.vault.previousDayInput ?? payload.vault.todayProfit);
  $("#sharePriceLive").textContent = formatKes(sharePrice);
  $("#projectedMonthlyEarnings").textContent = formatKes(payload.account.projectedMonthlyEarnings);
  $("#claimableBalance").textContent = formatKes(payload.account.balance);
  $("#lifetimeAllocated").textContent = formatKes(payload.account.lifetimeAllocated);
  $("#lifetimeWithdrawn").textContent = formatKes(payload.account.lifetimeWithdrawn);
  $("#pendingWithdrawals").textContent = String(payload.vault.pendingWithdrawals || 0);
  $("#trackedBalances").textContent = `All investor balances: ${formatKes(payload.vault.trackedInvestorBalances)}`;
  $("#monthlyAllocated").textContent = `30d distribution: ${formatKes(payload.monthly.distributed30d)}`;
  $("#monthlyWithdrawn").textContent = `30d withdrawals: ${formatKes(payload.monthly.withdrawn30d)}`;

  $("#progressTitle").textContent = payload.progress.title || "Progress";
  $("#progressPercent").textContent = formatShareRatio(payload.account.effectiveShareShares || 0, totalShares);
  $("#progressLabel").textContent = payload.progress.label || "";
  $("#progressMeta").textContent = `${formatKes(payload.progress.current)} / ${formatKes(payload.progress.total)}`;
  $("#progressBar").style.width = `${Math.max(0, Math.min(100, Number(payload.progress.percent || 0)))}%`;

  $("#progress2Title").textContent = payload.progress2.title || "Progress 2";
  $("#progress2Percent").textContent = formatKes(payload.vault.ownerIncomeBalance);
  $("#progress2Label").textContent = payload.progress2.label || "";
  $("#progress2Meta").textContent = `${formatKes(payload.progress2.current)} / ${formatKes(payload.progress2.total)}`;
  $("#progress2Bar").style.width = `${Math.max(0, Math.min(100, Number(payload.progress2.percent || 0)))}%`;

  $("#withdrawAmount").min = String(minWithdrawKes);
  $("#withdrawAmount").placeholder = `${minWithdrawKes.toFixed(2)}`;
  $("#withdrawPhoneHint").textContent =
    `Withdrawals go only to ${payload.account.phone} and are queued through IntaSend like the main wallet.`;
  $("#withdrawPolicyNote").textContent =
    `Minimum withdrawal is KES ${minWithdrawKes.toFixed(2)}. Transaction cost is KES ${bandFeePer100.toFixed(2)} per KES 100, rounded up. No extra owner fee is added.`;

  renderSnapshot(payload.account, payload.vault);
  renderShareChart(payload.vault.shareSeries || [], payload.vault.shareSeriesMeta || {});
  renderCapTable(payload.capTable || []);

  renderTimelineList($("#withdrawalList"), payload.withdrawals, (row) => `
    <article class="timeline-item">
      <div class="timeline-head">
        <div>
          <strong>${formatKes(row.amount)}</strong>
          <div class="timeline-kicker">${escapeHtml(row.publicRef || `Request #${row.id}`)} • ${escapeHtml(row.phone)}</div>
        </div>
        ${statusPill(row.status, row.status)}
      </div>
      <p class="timeline-meta">
        Net ${formatKes(row.netAmount)} • B2C ${formatKes(row.b2cFee)} • Provider ${formatKes(row.providerFee)}
      </p>
      <p class="timeline-meta">
        Created ${formatDateTime(row.createdAt)}${row.processedAt ? ` • Processed ${formatDateTime(row.processedAt)}` : ""}
      </p>
      ${row.failureReason ? `<p class="timeline-meta">${escapeHtml(row.failureReason)}</p>` : ""}
    </article>
  `);
}

function buildAccountCard(account) {
  const isAdmin = isOwnerAdminAccount(account);
  const totalShares = Number(account.totalShares || 1000);
  const shareDisplay = formatShareRatio(isAdmin ? account.effectiveShareShares : account.allocationShares, totalShares);
  return `
    <article class="account-card" data-account-id="${account.id}">
      <div class="account-card-header">
        <div>
          <h3>${escapeHtml(account.displayName)}</h3>
          <div class="account-meta">
            ${escapeHtml(account.phone)} • ${isAdmin ? "Owner Admin" : "Investor"} • Pending ${account.pendingWithdrawals}
          </div>
        </div>
        ${statusPill(account.status, account.status)}
      </div>
      <div class="account-form-grid">
        <label>
          <span>Display name</span>
          <input data-field="displayName" type="text" value="${escapeHtml(account.displayName)}" maxlength="120">
        </label>
        <label>
          <span>Phone number</span>
          <input data-field="phone" type="tel" value="${escapeHtml(account.phone)}" ${isAdmin ? "readonly" : ""}>
        </label>
        <label>
          <span>Shares</span>
          <input data-field="allocationShares" type="number" min="0" max="${totalShares}" step="1" value="${Number(isAdmin ? account.effectiveShareShares : account.allocationShares || 0)}" ${isAdmin ? "readonly" : ""}>
        </label>
        ${isAdmin ? "" : `
          <div class="full share-adjusters">
            <button class="ghost-btn share-bump" type="button" data-delta="-10">-10</button>
            <button class="ghost-btn share-bump" type="button" data-delta="-1">-1</button>
            <button class="ghost-btn share-bump" type="button" data-delta="+1">+1</button>
            <button class="ghost-btn share-bump" type="button" data-delta="+10">+10</button>
          </div>
        `}
        <label>
          <span>Status</span>
          <select data-field="status" ${isAdmin ? "disabled" : ""}>
            <option value="active" ${account.status === "active" ? "selected" : ""}>Active</option>
            <option value="disabled" ${account.status === "disabled" ? "selected" : ""}>Disabled</option>
          </select>
        </label>
        <label class="full">
          <span>Optional new passcode</span>
          <input data-field="passcode" type="password" inputmode="numeric" placeholder="Leave blank to keep current passcode">
        </label>
        <label class="full">
          <span>Notes</span>
          <textarea data-field="notes" rows="3" placeholder="Optional investor notes">${escapeHtml(account.notes || "")}</textarea>
        </label>
      </div>
      <div class="inline-actions">
        <button class="ghost-btn account-save" type="button">Save Changes</button>
        ${isAdmin ? "" : `<button class="ghost-btn account-delete danger" type="button">Delete Account</button>`}
        <span class="timeline-meta">
          Shares ${escapeHtml(shareDisplay)} • Balance ${formatKes(account.balance)} • Lifetime allocated ${formatKes(account.lifetimeAllocated)} • Lifetime withdrawn ${formatKes(account.lifetimeWithdrawn)}
        </span>
      </div>
    </article>
  `;
}

function renderAdmin(payload) {
  state.adminOverview = payload;
  $("#adminSection").classList.remove("hidden");
  $("#adminVaultSummary").textContent =
    `Allocated investor shares ${formatShareRatio(payload.vault.allocatedInvestorShares, payload.vault.totalShares || 1000)}. `
    + `Owner retained ${formatShareRatio(payload.vault.ownerRetainedShares, payload.vault.totalShares || 1000)}. `
    + `Share price ${formatKes(payload.vault.sharePrice)}. `
    + `Previous day input ${formatKes(payload.vault.previousDayInput || 0)}. `
    + `${payload.vault.pendingDistributionCredits} owner-income credits waiting for sync.`;

  $("#accountAdminList").innerHTML = payload.accounts.length
    ? payload.accounts.map(buildAccountCard).join("")
    : `<div class="empty-state">No investor accounts yet.</div>`;

  renderShareChangeTrail(payload.shareAuditTrail || [], payload.vault?.totalShares || 1000);

  document.querySelectorAll(".account-save").forEach((button) => {
    button.addEventListener("click", async () => {
      const card = button.closest("[data-account-id]");
      if (!card) return;
      const accountId = Number(card.dataset.accountId);
      const body = {
        accountId,
        displayName: card.querySelector('[data-field="displayName"]').value,
        phone: card.querySelector('[data-field="phone"]').value,
        allocationShares: Number(card.querySelector('[data-field="allocationShares"]').value || 0),
        status: card.querySelector('[data-field="status"]')?.value || "active",
        passcode: card.querySelector('[data-field="passcode"]').value,
        notes: card.querySelector('[data-field="notes"]').value,
      };
      try {
        setButtonBusy(button, true, "Saving...");
        const response = await api("/api/investor/admin/accounts/update", {
          method: "POST",
          body,
        });
        const returnedShares = Number(response.transferredShares || 0);
        const returnedBalance = Number(response.transferredBalance || 0);
        if (returnedShares > 0 || returnedBalance > 0) {
          showToast(`Investor account updated. ${formatShares(returnedShares)} shares and ${formatKes(returnedBalance)} moved to owner admin.`);
        } else {
          showToast("Investor account updated.");
        }
        await loadDashboard(false);
      } catch (error) {
        showToast(error.message || "Could not update investor account.", "error");
      } finally {
        setButtonBusy(button, false, "Saving...");
      }
    });
  });

  document.querySelectorAll(".share-bump").forEach((button) => {
    button.addEventListener("click", () => {
      const card = button.closest("[data-account-id]");
      if (!card) return;
      const input = card.querySelector('[data-field="allocationShares"]');
      if (!input) return;
      const delta = Number(button.dataset.delta || 0);
      const totalShares = Number(input.max || 1000);
      const next = Math.max(0, Math.min(totalShares, Number(input.value || 0) + delta));
      input.value = String(next);
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
  });

  document.querySelectorAll(".account-delete").forEach((button) => {
    button.addEventListener("click", async () => {
      const card = button.closest("[data-account-id]");
      if (!card) return;
      const accountId = Number(card.dataset.accountId);
      const name = card.querySelector("h3")?.textContent?.trim() || "this investor";
      if (!confirmAction(`Delete ${name}? Any remaining balance and returned shares will be moved to the owner admin account.`)) {
        return;
      }
      try {
        setButtonBusy(button, true, "Deleting...");
        const response = await api("/api/investor/admin/accounts/delete", {
          method: "POST",
          body: { accountId },
        });
        showToast(`Deleted ${name}. ${formatShares(response.transferredShares || 0)} shares and ${formatKes(response.transferredBalance || 0)} moved to owner admin.`);
        await loadDashboard(false);
      } catch (error) {
        showToast(error.message || "Could not delete investor account.", "error");
      } finally {
        setButtonBusy(button, false, "Deleting...");
      }
    });
  });
}

async function loadDashboard(notify = false) {
  const dashboard = await api("/api/investor/dashboard");
  renderDashboard(dashboard);
  showDashboardView();
  if (isOwnerAdminAccount(dashboard.account)) {
    const overview = await api("/api/investor/admin/overview");
    renderAdmin(overview);
  } else {
    $("#adminSection").classList.add("hidden");
  }
  if (notify) {
    showToast("Investor dashboard refreshed.");
  }
}

async function loadAuthStatus() {
  try {
    const status = await api("/api/investor/auth/status");
    if (!status.authenticated) {
      showLoginView();
      return;
    }
    await loadDashboard(false);
  } catch {
    showLoginView();
  }
}

async function onLoginSubmit(event) {
  event.preventDefault();
  const errorNode = $("#loginError");
  errorNode.textContent = "";
  const button = $("#loginButton");
  try {
    setButtonBusy(button, true, "Unlocking...");
    const response = await api("/api/investor/auth/login", {
      method: "POST",
      body: {
        phone: $("#loginPhone").value,
        passcode: $("#loginPasscode").value,
      },
    });
    $("#loginPasscode").value = "";
    if (response.dashboard) {
      renderDashboard(response.dashboard);
    }
    showDashboardView();
    try {
      const roleAccount = response?.dashboard?.account || state.account || {};
      if (isOwnerAdminAccount(roleAccount)) {
        const overview = await api("/api/investor/admin/overview");
        renderAdmin(overview);
      } else {
        $("#adminSection").classList.add("hidden");
        state.adminOverview = null;
      }
    } catch (adminErr) {
      $("#adminSection").classList.add("hidden");
      state.adminOverview = null;
      console.warn("Investor admin suite unavailable:", adminErr?.message || adminErr);
    }
    showToast("Investor deck unlocked.");
    scrollPageToTop();
  } catch (error) {
    const baseMessage = error.message || "Login failed.";
    errorNode.textContent = /invalid investor credentials/i.test(baseMessage)
      ? `${baseMessage} Use your own registered phone number. If this is your first login, use Forgot passcode to set a passcode with OTP.`
      : baseMessage;
  } finally {
    setButtonBusy(button, false, "Unlocking...");
  }
}

function openForgotPasswordFlow() {
  showLoginView();
  const fallbackPhone = state.account?.phone || $("#loginPhone").value || "";
  if (fallbackPhone) {
    $("#resetPhone").value = fallbackPhone;
    $("#loginPhone").value = fallbackPhone;
  }
  $("#resetOtp").value = "";
  $("#resetPasscode").value = "";
  $("#resetFeedback").textContent = "";
  $("#resetPhone").focus();
  $("#resetPhone").scrollIntoView({ behavior: "smooth", block: "center" });
}

function onChangePasscodeClick() {
  if (!confirmAction("Open the OTP flow to change the passcode for this investor account?")) {
    return;
  }
  openForgotPasswordFlow();
}

async function onResetRequestSubmit(event) {
  event.preventDefault();
  const feedback = $("#resetFeedback");
  feedback.textContent = "";
  const button = $("#resetRequestButton");
  try {
    setButtonBusy(button, true, "Sending...");
    const response = await api("/api/investor/auth/password-reset", {
      method: "POST",
      body: {
        phone: $("#resetPhone").value,
      },
    });
    feedback.textContent = response.message || "If the number exists, an OTP has been sent.";
    showToast("OTP request sent.");
  } catch (error) {
    feedback.textContent = error.message || "Could not send OTP.";
  } finally {
    setButtonBusy(button, false, "Sending...");
  }
}

async function onResetConfirmSubmit(event) {
  event.preventDefault();
  const feedback = $("#resetFeedback");
  feedback.textContent = "";
  const button = $("#resetConfirmButton");
  try {
    setButtonBusy(button, true, "Resetting...");
    const response = await api("/api/investor/auth/password-reset/confirm", {
      method: "POST",
      body: {
        phone: $("#resetPhone").value,
        otp: $("#resetOtp").value,
        passcode: $("#resetPasscode").value,
      },
    });
    $("#resetOtp").value = "";
    $("#resetPasscode").value = "";
    $("#loginPhone").value = $("#resetPhone").value;
    $("#loginPasscode").value = "";
    feedback.textContent = response.message || "Passcode has been reset.";
    showToast("Passcode reset. You can log in again.");
  } catch (error) {
    feedback.textContent = error.message || "Could not reset passcode.";
  } finally {
    setButtonBusy(button, false, "Resetting...");
  }
}

async function onWithdrawSubmit(event) {
  event.preventDefault();
  const feedback = $("#withdrawFeedback");
  feedback.textContent = "";
  const button = $("#withdrawButton");
  try {
    setButtonBusy(button, true, "Queueing...");
    const response = await api("/api/investor/withdraw", {
      method: "POST",
      body: {
        amount: Number($("#withdrawAmount").value || 0),
      },
    });
    $("#withdrawAmount").value = "";
    feedback.textContent = `Queued ${formatKes(response.withdrawal.amount)} to ${response.withdrawal.phone}.`;
    showToast("Withdrawal queued.");
    await loadDashboard(false);
  } catch (error) {
    feedback.textContent = error.message || "Could not queue withdrawal.";
  } finally {
    setButtonBusy(button, false, "Queueing...");
  }
}

async function onCreateAccountSubmit(event) {
  event.preventDefault();
  if (!isOwnerAdminAccount(state?.account)) {
    showToast("Owner admin access required.", "error");
    return;
  }
  const feedback = $("#createAccountFeedback");
  feedback.textContent = "";
  feedback.dataset.tone = "";
  const button = $("#createAccountButton");
  const noteText = $("#createNotes").value.trim();
  try {
    setButtonBusy(button, true, "Creating...");
    const response = await api("/api/investor/admin/accounts/create", {
      method: "POST",
      body: {
        displayName: $("#createName").value,
        phone: $("#createPhone").value,
        passcode: $("#createPasscode").value,
        allocationShares: Number($("#createShares").value || 0),
        notes: $("#createNotes").value,
      },
    });
    $("#createAccountForm").reset();
    $("#createShares").value = "0";
    if (noteText) {
      if (response.noteSmsSent) {
        feedback.dataset.tone = "success";
        feedback.textContent = `Investor account created and the onboarding SMS was sent to ${response.account.phone}.`;
        showToast("Investor account created and onboarding SMS sent.");
      } else {
        feedback.dataset.tone = "warning";
        feedback.textContent = `Investor account created, but the onboarding SMS could not be sent: ${response.noteSmsWarning || "Delivery failed."}`;
        showToast("Investor account created, but the onboarding SMS failed.");
      }
    } else {
      feedback.dataset.tone = "success";
      feedback.textContent = `Investor account created with ${formatShareRatio(response.account.allocationShares || 0, response.account.totalShares || 1000)} assigned, and the onboarding SMS was sent to ${response.account.phone}.`;
      showToast("Investor account created.");
    }
    showToast("The investor can now log in with the temporary passcode or use Forgot passcode to set a new one.");
    await loadDashboard(false);
  } catch (error) {
    feedback.dataset.tone = "error";
    feedback.textContent = error.message || "Could not create investor account.";
  } finally {
    setButtonBusy(button, false, "Creating...");
  }
}

async function onLogout() {
  if (!confirmAction("Log out of the investor dashboard now?")) {
    return;
  }
  try {
    await api("/api/investor/auth/logout", { method: "POST" });
  } catch {
    // Ignore logout errors so the UI can still reset.
  }
  state.account = null;
  state.dashboard = null;
  state.adminOverview = null;
  $("#adminSection").classList.add("hidden");
  resetAuthInputs();
  showLoginView();
}

async function onExportStatement() {
  if (!state.dashboard) {
    showToast("Load the dashboard first so the statement has live data.", "error");
    return;
  }
  const buttons = ["#exportStatementButton", "#downloadStatementButton"]
    .map((selector) => $(selector))
    .filter(Boolean);
  try {
    buttons.forEach((button) => setButtonBusy(button, true, "Generating..."));
    await downloadStatementPdf(state.dashboard);
    showToast("Statement PDF downloaded.");
  } catch (error) {
    showToast(error.message || "Could not generate the statement PDF.", "error");
  } finally {
    buttons.forEach((button) => setButtonBusy(button, false, "Generating..."));
  }
}

function bindEvents() {
  $("#loginForm").addEventListener("submit", onLoginSubmit);
  $("#resetRequestForm").addEventListener("submit", onResetRequestSubmit);
  $("#resetConfirmForm").addEventListener("submit", onResetConfirmSubmit);
  $("#withdrawForm").addEventListener("submit", onWithdrawSubmit);
  $("#forgotPasswordButton").addEventListener("click", onChangePasscodeClick);
  $("#exportStatementButton").addEventListener("click", onExportStatement);
  $("#downloadStatementButton").addEventListener("click", onExportStatement);
  $("#logoutButton").addEventListener("click", onLogout);
  $("#refreshButton").addEventListener("click", async () => {
    try {
      setButtonBusy($("#refreshButton"), true, "Refreshing...");
      await loadDashboard(true);
    } catch (error) {
      showToast(error.message || "Could not refresh investor deck.", "error");
    } finally {
      setButtonBusy($("#refreshButton"), false, "Refreshing...");
    }
  });
  $("#createAccountForm").addEventListener("submit", onCreateAccountSubmit);
}

if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}

bindEvents();
loadAuthStatus();
