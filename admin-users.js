const ui = {
  adminAuthOverlay: document.getElementById("admin-auth-overlay"),
  adminAuthForm: document.getElementById("admin-auth-form"),
  adminAuthStatus: document.getElementById("admin-auth-status"),
  adminAuthUsername: document.getElementById("admin-auth-username"),
  adminAuthPassword: document.getElementById("admin-auth-password"),
  adminAuthPasswordToggle: document.getElementById("admin-auth-password-toggle"),
  adminAuthSubmit: document.getElementById("admin-auth-submit"),
  adminLogoutBtn: document.getElementById("admin-logout-btn"),
  opsHealth: document.getElementById("ops-health"),

  usersSync: document.getElementById("users-sync"),
  usersSearch: document.getElementById("users-search"),
  usersFilter: document.getElementById("users-filter"),
  usersRefreshBtn: document.getElementById("users-refresh-btn"),
  usersClearSearchBtn: document.getElementById("users-clear-search-btn"),
  usersLimit: document.getElementById("users-limit"),
  usersTableBody: document.getElementById("users-table-body"),

  selectedUserMeta: document.getElementById("selected-user-meta"),
  selectedUserState: document.getElementById("selected-user-state"),
  selectedUserStats: document.getElementById("selected-user-stats"),
  moderationNote: document.getElementById("moderation-note"),
  moderationTempHours: document.getElementById("moderation-temp-hours"),
  moderationStatus: document.getElementById("moderation-status"),
  actionReviewBtn: document.getElementById("action-review-btn"),
  actionTempBtn: document.getElementById("action-temp-btn"),
  actionPermBtn: document.getElementById("action-perm-btn"),
  actionLiftBtn: document.getElementById("action-lift-btn"),
  messageTargetPhone: document.getElementById("message-target-phone"),
  messageTitle: document.getElementById("message-title"),
  messageBody: document.getElementById("message-body"),
  messageSendBtn: document.getElementById("message-send-btn"),
  messageStatus: document.getElementById("message-status"),

  activityLimit: document.getElementById("activity-limit"),
  activityRefreshBtn: document.getElementById("activity-refresh-btn"),
  activitySync: document.getElementById("activity-sync"),
  activityTableBody: document.getElementById("activity-table-body"),
};

let adminAuthenticated = false;
let usersRows = [];
let selectedUserId = null;
let selectedActivity = null;
let usersPollTimer = null;
let routeTargetUserId = null;
let routeTargetPhone = "";
const ADMIN_BASE_PATH = (() => {
  const pathname = String(window.location.pathname || "/");
  const match = pathname.match(/^\/[^/]+/);
  return match ? match[0] : "";
})();

function adminScopedPath(url) {
  const raw = String(url || "");
  if (!raw.startsWith("/")) return raw;
  if (!ADMIN_BASE_PATH) return raw;
  return `${ADMIN_BASE_PATH}${raw}`;
}

function fmtWhole(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return "0";
  return Math.round(n).toLocaleString("en-KE");
}

function fmtMoney(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return "KES 0.00";
  return `KES ${n.toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtDate(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n) || n <= 0) return "-";
  return new Date(n).toLocaleString("en-KE", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function nowText() {
  return new Date().toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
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

function normalizeState(raw) {
  const value = String(raw || "").trim().toLowerCase();
  if (["active", "review", "temp_ban", "perm_ban"].includes(value)) return value;
  return "active";
}

function stateLabel(state) {
  if (state === "review") return "review";
  if (state === "temp_ban") return "temp ban";
  if (state === "perm_ban") return "perm ban";
  return "active";
}

function setOpsHealth(text, tone = "review") {
  if (!ui.opsHealth) return;
  ui.opsHealth.textContent = text;
  ui.opsHealth.className = `state-pill state-${tone}`;
}

function setAuthPrompt(showPrompt, message = "", tone = "warn") {
  document.body.classList.toggle("admin-auth-required", showPrompt);
  if (ui.adminAuthOverlay) ui.adminAuthOverlay.setAttribute("aria-hidden", showPrompt ? "false" : "true");
  if (ui.adminAuthStatus && message) {
    ui.adminAuthStatus.textContent = message;
    ui.adminAuthStatus.className = `status-line ${tone}`;
  }
  if (ui.adminLogoutBtn) ui.adminLogoutBtn.disabled = !adminAuthenticated;
}

function setAdminPasswordVisibility(show) {
  if (!ui.adminAuthPassword) return;
  ui.adminAuthPassword.type = show ? "text" : "password";
  if (ui.adminAuthPasswordToggle) {
    ui.adminAuthPasswordToggle.textContent = show ? "Hide" : "Show";
    ui.adminAuthPasswordToggle.setAttribute("aria-pressed", show ? "true" : "false");
  }
}

function setModerationStatus(text, tone = "") {
  if (!ui.moderationStatus) return;
  ui.moderationStatus.textContent = text;
  ui.moderationStatus.className = `status-line${tone ? ` ${tone}` : ""}`;
}

function setMessageStatus(text, tone = "") {
  if (!ui.messageStatus) return;
  ui.messageStatus.textContent = text;
  ui.messageStatus.className = `status-line${tone ? ` ${tone}` : ""}`;
}

async function adminFetch(url, options = {}) {
  const res = await fetch(adminScopedPath(url), {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    credentials: "same-origin",
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    if (res.status === 401) {
      adminAuthenticated = false;
      setAuthPrompt(true, "Admin session expired. Sign in again.", "bad");
      setOpsHealth("Auth required", "temp_ban");
    }
    const err = new Error(data && typeof data.error === "string" ? data.error : `HTTP ${res.status}`);
    err.status = res.status;
    err.payload = data;
    throw err;
  }
  return data;
}

function getUsersLimit() {
  const raw = Number(ui.usersLimit?.value);
  return Number.isFinite(raw) ? Math.max(20, Math.min(1200, Math.floor(raw))) : 320;
}

function getActivityLimit() {
  const raw = Number(ui.activityLimit?.value);
  return Number.isFinite(raw) ? Math.max(20, Math.min(800, Math.floor(raw))) : 240;
}

function filterUsers(rows) {
  const list = Array.isArray(rows) ? rows : [];
  const query = String(ui.usersSearch?.value || "").trim().toLowerCase();
  const filter = String(ui.usersFilter?.value || "all");
  return list.filter((row) => {
    const idText = String(row.id || "");
    const phoneText = String(row.phone || "").toLowerCase();
    if (query && !idText.includes(query) && !phoneText.includes(query)) return false;
    if (filter === "online") return !!row.online;
    if (filter === "offline") return !row.online;
    if (["active", "review", "temp_ban", "perm_ban"].includes(filter)) {
      return normalizeState(row.accountState) === filter;
    }
    return true;
  });
}

function renderUsersTable() {
  if (!ui.usersTableBody) return;
  const filtered = filterUsers(usersRows);
  ui.usersTableBody.innerHTML = "";
  if (!filtered.length) {
    const tr = document.createElement("tr");
    tr.innerHTML = "<td colspan=\"5\">No users found for this filter.</td>";
    ui.usersTableBody.appendChild(tr);
    return;
  }

  for (const row of filtered) {
    const tr = document.createElement("tr");
    tr.className = "clickable-row";
    if (Number(row.id) === Number(selectedUserId)) tr.classList.add("active");
    tr.dataset.userId = String(row.id);
    const state = normalizeState(row.accountState);
    tr.innerHTML = `
      <td>#${row.id} · ${row.phone || "-"}</td>
      <td><span class="state-pill state-${state}">${stateLabel(state)}</span></td>
      <td>${row.online ? "Online" : "Offline"}</td>
      <td>${fmtMoney(Number(row.balance || 0))}</td>
      <td>${fmtDate(row.lastSeenAt)}</td>
    `;
    ui.usersTableBody.appendChild(tr);
  }
}

function renderSelectedOverview(payload) {
  const user = payload?.user || null;
  const stats = payload?.stats || null;
  if (!user) {
    if (ui.selectedUserMeta) ui.selectedUserMeta.textContent = "Select a user from the left table.";
    if (ui.selectedUserState) {
      ui.selectedUserState.textContent = "active";
      ui.selectedUserState.className = "state-pill state-active";
    }
    if (ui.selectedUserStats) ui.selectedUserStats.innerHTML = "";
    if (ui.messageTargetPhone) ui.messageTargetPhone.value = "";
    if (ui.messageSendBtn) ui.messageSendBtn.disabled = true;
    return;
  }
  const state = normalizeState(user.accountState);
  if (ui.selectedUserMeta) {
    ui.selectedUserMeta.textContent =
      `#${user.id} · ${user.phone || "-"} · Created ${fmtDate(user.createdAt)} · Last seen ${fmtDate(user.lastSeenAt)}`;
  }
  if (ui.selectedUserState) {
    ui.selectedUserState.textContent = stateLabel(state);
    ui.selectedUserState.className = `state-pill state-${state}`;
  }
  if (ui.selectedUserStats) {
    const totalWagered = Number(stats?.totalWagered || 0);
    const totalPayout = Number(stats?.totalPayout || 0);
    ui.selectedUserStats.innerHTML = `
      <article class="stat"><p class="label">Cash Wallet</p><p class="value">${fmtMoney(user.balance)}</p></article>
      <article class="stat"><p class="label">Bonus Wallet</p><p class="value">${fmtMoney(user.bonusBalance)}</p></article>
      <article class="stat"><p class="label">Total Bets</p><p class="value">${fmtWhole(stats?.totalBets)}</p></article>
      <article class="stat"><p class="label">Wagered</p><p class="value">${fmtMoney(totalWagered)}</p></article>
      <article class="stat"><p class="label">Payout</p><p class="value">${fmtMoney(totalPayout)}</p></article>
      <article class="stat"><p class="label">Deposits</p><p class="value">${fmtWhole(stats?.depositCount)}</p></article>
      <article class="stat"><p class="label">Withdrawals</p><p class="value">${fmtWhole(stats?.withdrawalCount)}</p></article>
      <article class="stat"><p class="label">Account Note</p><p class="value">${user.accountStateNote ? user.accountStateNote : "-"}</p></article>
    `;
  }
  if (ui.messageTargetPhone) ui.messageTargetPhone.value = displayPhone(user.phone || "");
  if (ui.messageSendBtn) ui.messageSendBtn.disabled = !normalizePhone(user.phone || "");
}

function renderActivityTable(payload) {
  if (!ui.activityTableBody) return;
  const rows = Array.isArray(payload?.activity) ? payload.activity : [];
  ui.activityTableBody.innerHTML = "";
  if (!rows.length) {
    const tr = document.createElement("tr");
    tr.innerHTML = "<td colspan=\"5\">No activity found for this user.</td>";
    ui.activityTableBody.appendChild(tr);
    return;
  }
  for (const row of rows) {
    const tr = document.createElement("tr");
    const amount = Number(row.amount);
    const amountText = Number.isFinite(amount) ? fmtMoney(amount) : "-";
    tr.innerHTML = `
      <td>${fmtDate(row.at)}</td>
      <td>${row.source || "-"}</td>
      <td>${row.type || "-"}</td>
      <td>${amountText}</td>
      <td>${row.note || "-"}</td>
    `;
    ui.activityTableBody.appendChild(tr);
  }
}

async function loadUsers() {
  if (!adminAuthenticated) return;
  const limit = getUsersLimit();
  if (ui.usersSync) ui.usersSync.textContent = "Loading users...";
  try {
    const payload = await adminFetch(`/api/admin/users?limit=${limit}`);
    usersRows = Array.isArray(payload?.users) ? payload.users : [];
    renderUsersTable();

    const onlineNow = Number(payload?.summary?.onlineNow || 0);
    const totalUsers = Number(payload?.summary?.totalUsers || usersRows.length);
    if (ui.usersSync) ui.usersSync.textContent = `Updated ${nowText()} · Online ${fmtWhole(onlineNow)} / ${fmtWhole(totalUsers)}`;

    const selectedExists = usersRows.some((row) => Number(row.id) === Number(selectedUserId));
    if (!selectedExists) {
      if (!applyRouteSelection()) {
        selectedUserId = usersRows.length ? Number(usersRows[0].id) : null;
      }
      renderUsersTable();
    }
    if (selectedUserId) await loadUserActivity({ silent: true });
    setOpsHealth("Synced", "active");
  } catch (err) {
    if (ui.usersSync) ui.usersSync.textContent = `Users error: ${err.message}`;
    setOpsHealth("Sync error", "perm_ban");
  }
}

function applyRouteSelection() {
  if (!usersRows.length) return false;
  if (Number.isInteger(routeTargetUserId) && routeTargetUserId > 0) {
    const matchById = usersRows.find((row) => Number(row.id) === Number(routeTargetUserId));
    if (matchById) {
      selectedUserId = Number(matchById.id);
      routeTargetUserId = null;
      return true;
    }
  }
  if (routeTargetPhone) {
    const target = normalizePhone(routeTargetPhone);
    const matchByPhone = usersRows.find((row) => normalizePhone(row.phone) === target);
    if (matchByPhone) {
      selectedUserId = Number(matchByPhone.id);
      if (ui.usersSearch) ui.usersSearch.value = displayPhone(matchByPhone.phone || routeTargetPhone);
      routeTargetPhone = "";
      return true;
    }
  }
  return false;
}

async function loadUserActivity(opts = {}) {
  if (!adminAuthenticated) return;
  if (!selectedUserId) {
    renderSelectedOverview(null);
    renderActivityTable(null);
    return;
  }
  const limit = getActivityLimit();
  if (!opts.silent && ui.activitySync) ui.activitySync.textContent = "Loading activity...";
  try {
    const payload = await adminFetch(`/api/admin/users/activity?userId=${encodeURIComponent(selectedUserId)}&limit=${limit}`);
    selectedActivity = payload;
    renderSelectedOverview(payload);
    renderActivityTable(payload);
    if (ui.activitySync) ui.activitySync.textContent = `Updated ${nowText()} · ${fmtWhole(payload?.activity?.length || 0)} rows`;
  } catch (err) {
    selectedActivity = null;
    if (ui.activitySync) ui.activitySync.textContent = `Activity error: ${err.message}`;
    renderSelectedOverview(null);
    renderActivityTable(null);
  }
}

async function submitAccountAction(action) {
  if (!adminAuthenticated || !selectedUserId) {
    setModerationStatus("Select a user first.", "bad");
    return;
  }
  const note = String(ui.moderationNote?.value || "").trim();
  const durationHours = Number(ui.moderationTempHours?.value || 24);
  const body = {
    userId: selectedUserId,
    action,
    note: note || undefined,
    durationHours: Number.isFinite(durationHours) ? durationHours : 24,
  };
  setModerationStatus("Applying account action...", "warn");
  try {
    const payload = await adminFetch("/api/admin/users/account-state", {
      method: "POST",
      body,
    });
    const state = normalizeState(payload?.account?.state);
    const until = payload?.account?.untilAt ? ` until ${fmtDate(payload.account.untilAt)}` : "";
    setModerationStatus(`Saved: ${stateLabel(state)}${until}. User was notified.`, "good");
    await loadUsers();
    await loadUserActivity({ silent: true });
  } catch (err) {
    setModerationStatus(`Failed: ${err.message}`, "bad");
  }
}

async function sendUserMessage() {
  if (!adminAuthenticated || !selectedUserId) {
    setMessageStatus("Select a user first.", "bad");
    return;
  }
  const targetPhone = normalizePhone(ui.messageTargetPhone?.value || selectedActivity?.user?.phone || "");
  const title = String(ui.messageTitle?.value || "").trim().slice(0, 120);
  const message = String(ui.messageBody?.value || "").trim().slice(0, 2000);

  if (!targetPhone) {
    setMessageStatus("Selected user has no valid phone.", "bad");
    return;
  }
  if (!title || !message) {
    setMessageStatus("Title and message are required.", "bad");
    return;
  }

  if (ui.messageSendBtn) ui.messageSendBtn.disabled = true;
  setMessageStatus("Sending message...", "warn");
  try {
    await adminFetch("/api/admin/notifications/send", {
      method: "POST",
      body: {
        scope: "user",
        targetPhone,
        title,
        message,
      },
    });
    if (ui.messageBody) ui.messageBody.value = "";
    setMessageStatus(`Message sent to ${displayPhone(targetPhone)}.`, "good");
  } catch (err) {
    setMessageStatus(`Send failed: ${err.message}`, "bad");
  } finally {
    if (ui.messageSendBtn) ui.messageSendBtn.disabled = !targetPhone;
  }
}

async function submitAdminLogin(ev) {
  ev.preventDefault();
  const username = String(ui.adminAuthUsername?.value || "").trim();
  const password = String(ui.adminAuthPassword?.value || "");
  if (!username || !password) {
    setAuthPrompt(true, "Username and password are required.", "bad");
    return;
  }
  if (ui.adminAuthSubmit) ui.adminAuthSubmit.disabled = true;
  setAuthPrompt(true, "Checking credentials...", "warn");
  try {
    await adminFetch("/api/admin/auth/login", {
      method: "POST",
      body: { username, password },
    });
    adminAuthenticated = true;
    if (ui.adminAuthPassword) ui.adminAuthPassword.value = "";
    setAuthPrompt(false, "Authenticated.", "good");
    setOpsHealth("Authenticated", "active");
    await loadUsers();
    if (usersPollTimer) clearInterval(usersPollTimer);
    usersPollTimer = setInterval(() => {
      if (!adminAuthenticated) return;
      loadUsers();
    }, 15000);
  } catch (err) {
    adminAuthenticated = false;
    setAuthPrompt(true, err.message || "Admin login failed.", "bad");
  } finally {
    if (ui.adminAuthSubmit) ui.adminAuthSubmit.disabled = false;
  }
}

async function logoutAdmin() {
  try {
    await fetch(adminScopedPath("/api/admin/auth/logout"), {
      method: "POST",
      credentials: "same-origin",
    });
  } catch {
    // Ignore.
  }
  adminAuthenticated = false;
  usersRows = [];
  selectedUserId = null;
  selectedActivity = null;
  renderUsersTable();
  renderSelectedOverview(null);
  renderActivityTable(null);
  if (usersPollTimer) {
    clearInterval(usersPollTimer);
    usersPollTimer = null;
  }
  setAuthPrompt(true, "Signed out. Enter admin credentials to continue.", "warn");
  setOpsHealth("Signed out", "review");
}

function bindEvents() {
  if (ui.adminAuthForm) ui.adminAuthForm.addEventListener("submit", submitAdminLogin);
  if (ui.adminAuthPasswordToggle) {
    ui.adminAuthPasswordToggle.addEventListener("click", () => {
      setAdminPasswordVisibility(ui.adminAuthPassword?.type !== "text");
    });
  }
  if (ui.adminLogoutBtn) ui.adminLogoutBtn.addEventListener("click", logoutAdmin);

  if (ui.usersSearch) ui.usersSearch.addEventListener("input", renderUsersTable);
  if (ui.usersFilter) ui.usersFilter.addEventListener("change", renderUsersTable);
  if (ui.usersLimit) ui.usersLimit.addEventListener("change", () => loadUsers());
  if (ui.usersRefreshBtn) ui.usersRefreshBtn.addEventListener("click", () => loadUsers());
  if (ui.usersClearSearchBtn) {
    ui.usersClearSearchBtn.addEventListener("click", () => {
      if (ui.usersSearch) ui.usersSearch.value = "";
      renderUsersTable();
    });
  }
  if (ui.usersTableBody) {
    ui.usersTableBody.addEventListener("click", (ev) => {
      const tr = ev.target instanceof HTMLElement ? ev.target.closest("tr[data-user-id]") : null;
      if (!tr) return;
      selectedUserId = Number(tr.dataset.userId);
      renderUsersTable();
      loadUserActivity();
    });
  }

  if (ui.activityRefreshBtn) ui.activityRefreshBtn.addEventListener("click", () => loadUserActivity());
  if (ui.activityLimit) ui.activityLimit.addEventListener("change", () => loadUserActivity());

  if (ui.actionReviewBtn) ui.actionReviewBtn.addEventListener("click", () => submitAccountAction("review"));
  if (ui.actionTempBtn) ui.actionTempBtn.addEventListener("click", () => submitAccountAction("temp_ban"));
  if (ui.actionPermBtn) ui.actionPermBtn.addEventListener("click", () => submitAccountAction("perm_ban"));
  if (ui.actionLiftBtn) ui.actionLiftBtn.addEventListener("click", () => submitAccountAction("lift"));
  if (ui.messageSendBtn) ui.messageSendBtn.addEventListener("click", sendUserMessage);
  if (ui.messageBody) {
    ui.messageBody.addEventListener("keydown", (ev) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
        ev.preventDefault();
        sendUserMessage();
      }
    });
  }
}

async function bootstrap() {
  try {
    const params = new URLSearchParams(window.location.search);
    const targetUserIdRaw = Number(params.get("userId"));
    const targetPhoneRaw = String(params.get("phone") || "").trim();
    if (Number.isInteger(targetUserIdRaw) && targetUserIdRaw > 0) routeTargetUserId = targetUserIdRaw;
    if (targetPhoneRaw) routeTargetPhone = targetPhoneRaw;
  } catch {
    routeTargetUserId = null;
    routeTargetPhone = "";
  }

  setAuthPrompt(true, "Checking admin session...", "warn");
  setOpsHealth("Checking session", "review");
  setMessageStatus("Select a user to send a message.", "");
  if (ui.messageSendBtn) ui.messageSendBtn.disabled = true;
  bindEvents();
  try {
    const status = await fetch(adminScopedPath("/api/admin/auth/status"), { credentials: "same-origin" });
    const data = await status.json().catch(() => ({}));
    if (status.ok && data?.authenticated) {
      adminAuthenticated = true;
      setAuthPrompt(false, "Authenticated.", "good");
      setOpsHealth("Authenticated", "active");
      await loadUsers();
      usersPollTimer = setInterval(() => {
        if (!adminAuthenticated) return;
        loadUsers();
      }, 15000);
      return;
    }
  } catch {
    // Fall back to auth prompt.
  }
  adminAuthenticated = false;
  setAuthPrompt(true, "Enter admin username and password to unlock this desk.", "warn");
  setOpsHealth("Auth required", "review");
}

bootstrap();
