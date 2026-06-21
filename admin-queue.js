const ui = {
  authOverlay: document.getElementById("queue-auth-overlay"),
  authForm: document.getElementById("queue-auth-form"),
  authUsername: document.getElementById("queue-auth-username"),
  authPassword: document.getElementById("queue-auth-password"),
  authToggle: document.getElementById("queue-auth-toggle"),
  authSubmit: document.getElementById("queue-auth-submit"),
  authStatus: document.getElementById("queue-auth-status"),
  logoutBtn: document.getElementById("queue-logout-btn"),
  sync: document.getElementById("queue-sync"),
  status: document.getElementById("queue-status"),
  refreshBtn: document.getElementById("queue-refresh-btn"),
  exportBtn: document.getElementById("queue-export-btn"),
  filterStatus: document.getElementById("queue-filter-status"),
  filterPhone: document.getElementById("queue-filter-phone"),
  actionPassword: document.getElementById("queue-action-password"),
  failReason: document.getElementById("queue-fail-reason"),
  bulkSentBtn: document.getElementById("queue-bulk-sent-btn"),
  bulkFailedBtn: document.getElementById("queue-bulk-failed-btn"),
  tableBody: document.getElementById("queue-table-body"),
  countAll: document.getElementById("queue-count-all"),
  countQueued: document.getElementById("queue-count-queued"),
  countSent: document.getElementById("queue-count-sent"),
  countFailed: document.getElementById("queue-count-failed"),
};

const QUEUE_BASE_PATH = (() => {
  const pathname = String(window.location.pathname || "/");
  const match = pathname.match(/^\/[^/]+/);
  return match ? match[0] : "";
})();

let queueAuthenticated = false;
let pollTimer = null;
let filterPhoneTimer = null;
let visibleIds = [];

function queueScopedPath(url) {
  const raw = String(url || "");
  if (!raw.startsWith("/")) return raw;
  if (!QUEUE_BASE_PATH) return raw;
  return `${QUEUE_BASE_PATH}${raw}`;
}

function nowText() {
  return new Date().toLocaleTimeString();
}

function fmtMoney(value) {
  const n = Number(value);
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(n) ? n : 0);
}

function fmtWhole(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n).toLocaleString("en-KE") : "0";
}

function normalizePhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  return "";
}

function displayPhone(raw) {
  const n = normalizePhone(raw);
  if (!n) return String(raw || "").trim() || "-";
  return `0${n.slice(3)}`;
}

function dateTimeText(ts) {
  const t = Number(ts);
  if (!Number.isFinite(t) || t <= 0) return "-";
  return new Date(t).toLocaleString();
}

function setAuthPrompt(locked, message = "") {
  document.body.classList.toggle("queue-auth-required", !!locked);
  if (ui.authOverlay) ui.authOverlay.setAttribute("aria-hidden", locked ? "false" : "true");
  if (ui.authStatus && message) {
    ui.authStatus.textContent = message;
    ui.authStatus.className = "status";
    if (locked) ui.authStatus.classList.add("bad");
    else ui.authStatus.classList.add("good");
  }
  if (locked && ui.authPassword) {
    ui.authPassword.value = "";
    requestAnimationFrame(() => {
      if (ui.authUsername) ui.authUsername.focus();
    });
  }
}

function setAuthPasswordVisible(visible) {
  if (!ui.authPassword) return;
  const show = !!visible;
  ui.authPassword.type = show ? "text" : "password";
  if (ui.authToggle) {
    ui.authToggle.textContent = show ? "Hide" : "Show";
    ui.authToggle.setAttribute("aria-pressed", show ? "true" : "false");
  }
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

function onQueueUnauthorized(message = "Queue session expired. Sign in again.") {
  queueAuthenticated = false;
  stopPolling();
  setAuthPrompt(true, message);
}

async function queueFetch(url, options = {}) {
  const res = await fetch(queueScopedPath(url), options);
  if (res.status === 401) {
    onQueueUnauthorized("Queue authentication required.");
    const err = new Error("Queue authentication required");
    err.code = "QUEUE_AUTH_REQUIRED";
    throw err;
  }
  return res;
}

function renderQueue(rows = []) {
  if (!ui.tableBody) return;
  ui.tableBody.innerHTML = "";
  visibleIds = rows
    .map((row) => Number(row?.id))
    .filter((id) => Number.isInteger(id) && id > 0);

  const counts = { queued: 0, sent: 0, failed: 0 };
  rows.forEach((row) => {
    const status = String(row.status || "queued");
    if (status === "queued" || status === "sent" || status === "failed") counts[status] += 1;
  });
  if (ui.countAll) ui.countAll.textContent = `Visible: ${fmtWhole(rows.length)}`;
  if (ui.countQueued) ui.countQueued.textContent = `Queued: ${fmtWhole(counts.queued)}`;
  if (ui.countSent) ui.countSent.textContent = `Sent: ${fmtWhole(counts.sent)}`;
  if (ui.countFailed) ui.countFailed.textContent = `Failed: ${fmtWhole(counts.failed)}`;

  if (!rows.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 11;
    td.textContent = "No withdrawals for this filter.";
    tr.appendChild(td);
    ui.tableBody.appendChild(tr);
    return;
  }

  rows.forEach((row) => {
    const tr = document.createElement("tr");
    const status = String(row.status || "queued");
    const transferFee = Number(row.b2cFee || 0) + Number(row.providerFee || 0);
    const refText = row.providerReference
      ? `Ref: ${row.providerReference}`
      : (row.failureReason ? `Reason: ${row.failureReason}` : "-");

    const appendCell = (text, html = false) => {
      const td = document.createElement("td");
      if (html) td.innerHTML = text;
      else td.textContent = String(text);
      tr.appendChild(td);
      return td;
    };

    appendCell(`#${fmtWhole(row.id)}`);
    appendCell(displayPhone(row.userPhone || row.payoutPhone || ""));
    appendCell(displayPhone(row.payoutPhone || row.userPhone || ""));
    appendCell(
      status === "sent"
        ? '<span class="good">Sent</span>'
        : (status === "failed" ? '<span class="bad">Failed</span>' : "Queued"),
      true
    );
    appendCell(dateTimeText(row.createdAt));
    appendCell(fmtMoney(row.amount));
    appendCell(fmtMoney(row.netAmount));
    appendCell(fmtMoney(row.tax));
    appendCell(fmtMoney(transferFee));
    appendCell(refText);
    const actionTd = appendCell("-");
    if (status === "queued") {
      actionTd.textContent = "";
      const actions = document.createElement("div");
      actions.className = "row-actions";
      const sentBtn = document.createElement("button");
      sentBtn.type = "button";
      sentBtn.className = "btn slim primary";
      sentBtn.textContent = "Sent";
      sentBtn.dataset.sentId = String(row.id);
      const failedBtn = document.createElement("button");
      failedBtn.type = "button";
      failedBtn.className = "btn slim danger";
      failedBtn.textContent = "Fail + Refund";
      failedBtn.dataset.failedId = String(row.id);
      actions.append(sentBtn, failedBtn);
      actionTd.appendChild(actions);
    }
  });
}

async function fetchQueue() {
  try {
    const status = String(ui.filterStatus?.value || "queued");
    const phone = String(ui.filterPhone?.value || "").trim();
    const qs = new URLSearchParams();
    if (status) qs.set("status", status);
    if (phone) qs.set("phone", phone);
    qs.set("limit", "300");
    const res = await queueFetch(`/api/admin/withdrawals?${qs.toString()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderQueue(Array.isArray(data?.queue) ? data.queue : []);
    if (ui.sync) ui.sync.textContent = `Updated ${nowText()}`;
  } catch (err) {
    if (err?.code === "QUEUE_AUTH_REQUIRED") return;
    if (ui.status) ui.status.innerHTML = `<span class="bad">Queue sync failed: ${err.message}</span>`;
  }
}

async function markQueueItem(id, action) {
  const requestId = Number(id);
  if (!Number.isInteger(requestId) || requestId <= 0) return;
  const adminPassword = String(ui.actionPassword?.value || "");
  if (!adminPassword) {
    if (ui.status) ui.status.innerHTML = '<span class="bad">Enter queue password for queue actions.</span>';
    return;
  }
  const reason = String(ui.failReason?.value || "").trim();
  if (action === "failed" && reason.length < 4) {
    if (ui.status) ui.status.innerHTML = '<span class="bad">Enter a clear failure reason (4+ chars).</span>';
    return;
  }
  const endpoint = action === "sent"
    ? `/api/admin/withdrawals/${requestId}/mark-sent`
    : `/api/admin/withdrawals/${requestId}/mark-failed`;
  const payload = action === "sent"
    ? { adminPassword }
    : { adminPassword, reason };
  if (ui.status) {
    ui.status.textContent = action === "sent"
      ? `Marking #${requestId} as sent...`
      : `Marking #${requestId} as failed and refunding...`;
  }
  try {
    const res = await queueFetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data && typeof data.error === "string" ? data.error : `HTTP ${res.status}`;
      throw new Error(msg);
    }
    if (ui.status) {
      ui.status.innerHTML = `<span class="good">Withdrawal #${requestId} updated to ${action === "sent" ? "sent" : "failed"}.</span>`;
    }
    await fetchQueue();
  } catch (err) {
    if (err?.code === "QUEUE_AUTH_REQUIRED") return;
    if (ui.status) ui.status.innerHTML = `<span class="bad">Queue update failed: ${err.message}</span>`;
  }
}

async function bulkQueueUpdate(action) {
  const adminPassword = String(ui.actionPassword?.value || "");
  if (!adminPassword) {
    if (ui.status) ui.status.innerHTML = '<span class="bad">Enter queue password for bulk actions.</span>';
    return;
  }
  const ids = visibleIds.slice(0, 300);
  if (!ids.length) {
    if (ui.status) ui.status.innerHTML = '<span class="bad">No visible rows to update.</span>';
    return;
  }
  const reason = String(ui.failReason?.value || "").trim();
  if (action === "failed" && reason.length < 4) {
    if (ui.status) ui.status.innerHTML = '<span class="bad">Enter a clear reason (4+ chars) for failed bulk action.</span>';
    return;
  }
  if (ui.status) {
    ui.status.textContent = action === "sent"
      ? `Marking ${ids.length} visible withdrawals as sent...`
      : `Marking ${ids.length} visible withdrawals as failed and refunding...`;
  }
  try {
    const res = await queueFetch("/api/admin/withdrawals/bulk-update", {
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
    if (ui.status) {
      ui.status.innerHTML = `<span class="good">Bulk ${action} done. Updated ${fmtWhole(data?.updatedCount || 0)}, skipped ${fmtWhole(data?.skippedCount || 0)}.</span>`;
    }
    await fetchQueue();
  } catch (err) {
    if (err?.code === "QUEUE_AUTH_REQUIRED") return;
    if (ui.status) ui.status.innerHTML = `<span class="bad">Bulk update failed: ${err.message}</span>`;
  }
}

function exportCsv() {
  const status = String(ui.filterStatus?.value || "queued");
  const phone = String(ui.filterPhone?.value || "").trim();
  const qs = new URLSearchParams();
  if (status) qs.set("status", status);
  if (phone) qs.set("phone", phone);
  window.open(queueScopedPath(`/api/admin/withdrawals/export.csv?${qs.toString()}`), "_blank", "noopener,noreferrer");
}

function startPolling() {
  if (!queueAuthenticated) return;
  stopPolling();
  fetchQueue();
  pollTimer = setInterval(() => {
    fetchQueue();
  }, document.hidden ? 6000 : 2800);
}

async function checkQueueAuthStatus() {
  try {
    const res = await fetch(queueScopedPath("/api/admin/auth/status"));
    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.authenticated) {
      queueAuthenticated = true;
      setAuthPrompt(false, "Queue session active.");
      startPolling();
      return true;
    }
  } catch {
    // keep locked state
  }
  queueAuthenticated = false;
  setAuthPrompt(true, "Enter queue credentials to access withdrawals.");
  return false;
}

async function submitQueueLogin(ev) {
  ev.preventDefault();
  const username = String(ui.authUsername?.value || "").trim();
  const password = String(ui.authPassword?.value || "");
  if (!username || !password) {
    if (ui.authStatus) ui.authStatus.textContent = "Username and password are required.";
    return;
  }
  if (ui.authSubmit) ui.authSubmit.disabled = true;
  if (ui.authStatus) ui.authStatus.textContent = "Checking credentials...";
  try {
    const res = await fetch(queueScopedPath("/api/admin/auth/login"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data && typeof data.error === "string" ? data.error : `HTTP ${res.status}`;
      throw new Error(msg);
    }
    queueAuthenticated = true;
    setAuthPasswordVisible(false);
    setAuthPrompt(false, "Queue session active.");
    startPolling();
  } catch (err) {
    queueAuthenticated = false;
    setAuthPrompt(true, err.message || "Queue login failed.");
  } finally {
    if (ui.authSubmit) ui.authSubmit.disabled = false;
  }
}

async function logoutQueue() {
  try {
    await fetch(queueScopedPath("/api/admin/auth/logout"), { method: "POST" });
  } catch {
    // ignore network error on logout
  }
  queueAuthenticated = false;
  stopPolling();
  setAuthPrompt(true, "Signed out. Enter queue credentials to continue.");
}

if (ui.authToggle) {
  ui.authToggle.addEventListener("click", () => {
    setAuthPasswordVisible(ui.authPassword?.type !== "text");
  });
}
if (ui.authForm) ui.authForm.addEventListener("submit", submitQueueLogin);
if (ui.logoutBtn) ui.logoutBtn.addEventListener("click", logoutQueue);
if (ui.refreshBtn) {
  ui.refreshBtn.addEventListener("click", () => {
    if (!queueAuthenticated) return;
    fetchQueue();
  });
}
if (ui.exportBtn) {
  ui.exportBtn.addEventListener("click", () => {
    if (!queueAuthenticated) return;
    exportCsv();
  });
}
if (ui.filterStatus) {
  ui.filterStatus.addEventListener("change", () => {
    if (!queueAuthenticated) return;
    fetchQueue();
  });
}
if (ui.filterPhone) {
  ui.filterPhone.addEventListener("input", () => {
    if (!queueAuthenticated) return;
    if (filterPhoneTimer) clearTimeout(filterPhoneTimer);
    filterPhoneTimer = setTimeout(() => fetchQueue(), 240);
  });
}
if (ui.bulkSentBtn) {
  ui.bulkSentBtn.addEventListener("click", () => {
    if (!queueAuthenticated) return;
    bulkQueueUpdate("sent");
  });
}
if (ui.bulkFailedBtn) {
  ui.bulkFailedBtn.addEventListener("click", () => {
    if (!queueAuthenticated) return;
    bulkQueueUpdate("failed");
  });
}
if (ui.tableBody) {
  ui.tableBody.addEventListener("click", (ev) => {
    if (!queueAuthenticated) return;
    const btn = ev.target instanceof HTMLElement ? ev.target.closest("button") : null;
    if (!btn) return;
    if (btn.dataset.sentId) {
      markQueueItem(btn.dataset.sentId, "sent");
      return;
    }
    if (btn.dataset.failedId) {
      markQueueItem(btn.dataset.failedId, "failed");
    }
  });
}
document.addEventListener("visibilitychange", () => {
  if (queueAuthenticated) startPolling();
});

if (ui.filterStatus) ui.filterStatus.value = "queued";
setAuthPasswordVisible(false);
setAuthPrompt(true, "Checking queue session...");
checkQueueAuthStatus();
