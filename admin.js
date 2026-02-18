const ui = {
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
  mMargin: document.getElementById("m-margin"),
  mOpenStake: document.getElementById("m-open-stake"),
  mWallets: document.getElementById("m-wallets"),
  mReserveFloor: document.getElementById("m-reserve-floor"),
  mLiquidity: document.getElementById("m-liquidity"),
  mRound: document.getElementById("m-round"),
  mUsers: document.getElementById("m-users"),
  mOpenBets: document.getElementById("m-open-bets"),
  mTodayBets: document.getElementById("m-today-bets"),
  mTodayGgr: document.getElementById("m-today-ggr"),
  mOwnerIncome: document.getElementById("m-owner-income"),
  mOwnerWithdrawn: document.getElementById("m-owner-withdrawn"),
  mOwnerNextSweep: document.getElementById("m-owner-next-sweep"),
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
  growthLeaders: document.getElementById("growth-leaders"),
  ownerTabWithdraw: document.getElementById("owner-tab-withdraw"),
  ownerTabSweeps: document.getElementById("owner-tab-sweeps"),
  ownerPanelWithdraw: document.getElementById("owner-panel-withdraw"),
  ownerPanelSweeps: document.getElementById("owner-panel-sweeps"),
  ownerWithdrawAmount: document.getElementById("owner-withdraw-amount"),
  ownerWithdrawBtn: document.getElementById("owner-withdraw-btn"),
  ownerWithdrawStatus: document.getElementById("owner-withdraw-status"),
  ownerSweepsSync: document.getElementById("owner-sweeps-sync"),
  ownerSweepsList: document.getElementById("owner-sweeps-list"),
  riskMarginFloor: document.getElementById("risk-margin-floor"),
  riskLiquidityFloor: document.getElementById("risk-liquidity-floor"),
  riskDailyLossCap: document.getElementById("risk-daily-loss-cap"),
  riskSave: document.getElementById("risk-save"),
  riskPause: document.getElementById("risk-pause"),
  riskUnpause: document.getElementById("risk-unpause"),
  riskStatus: document.getElementById("risk-status"),
  metricSearch: document.getElementById("metric-search"),
  metricFilterCount: document.getElementById("metric-filter-count"),
  sequenceSearch: document.getElementById("sequence-search"),
  opsHealth: document.getElementById("ops-health"),
  compactToggle: document.getElementById("compact-toggle"),
};

let pollTimer = null;
let growthPollTick = 0;
let sweepsPollTick = 0;
let activeOwnerIncomeTab = "withdraw";
let latestUpcomingPayload = null;
let latestUpcomingValues = [];
let opsState = {
  upstream: "warn",
  metrics: "warn",
  growth: "warn",
  sweeps: "warn",
};
const OWNER_SWEEPS_HISTORY_LIMIT = 120;
const COMPACT_MODE_KEY = "adminCompactMode";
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

function nowText() {
  return new Date().toLocaleTimeString();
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

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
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
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });
  document.querySelectorAll("[data-scroll-top]").forEach((btn) => {
    btn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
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
  const round = live.currentRound;

  if (ui.mBankroll) ui.mBankroll.textContent = fmtMoney(house.bankroll);
  if (ui.mProfit) ui.mProfit.textContent = fmtMoney(house.totalProfit);
  if (ui.mMargin) ui.mMargin.textContent = fmtPct(house.realizedMarginPercent);
  if (ui.mOpenStake) ui.mOpenStake.textContent = fmtMoney(live.openStake);
  if (ui.mWallets) ui.mWallets.textContent = fmtMoney(live.totalUserBalances);
  if (ui.mReserveFloor) ui.mReserveFloor.textContent = fmtMoney(house.reserveFloorAmount);
  if (ui.mLiquidity) ui.mLiquidity.textContent = fmtMoney(house.freePayoutLiquidity);
  if (ui.mUsers) ui.mUsers.textContent = Number(live.users || 0).toLocaleString();
  if (ui.mOpenBets) ui.mOpenBets.textContent = Number(live.openBets || 0).toLocaleString();
  if (ui.mTodayBets) ui.mTodayBets.textContent = Number(today.totalBets || 0).toLocaleString();
  if (ui.mTodayGgr) ui.mTodayGgr.textContent = fmtMoney(today.grossGamingRevenue);
  if (ui.mOwnerIncome) ui.mOwnerIncome.textContent = fmtMoney(house.ownerIncomeBalance);
  if (ui.mOwnerWithdrawn) ui.mOwnerWithdrawn.textContent = fmtMoney(house.ownerIncomeWithdrawn);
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
    if (paused) {
      ui.riskStatus.innerHTML = `<span class="bad">Betting paused${house.pauseManualOnly ? " (manual unlock required)" : ""}: ${house.pauseReason || "No reason set"}.</span>`;
    } else {
      ui.riskStatus.innerHTML = '<span class="good">Betting active.</span>';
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
  applyMetricFilter();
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

  if (ui.growthSync) ui.growthSync.textContent = `Updated ${nowText()}`;
  applyMetricFilter();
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

function setOwnerIncomeTab(tab) {
  activeOwnerIncomeTab = tab === "sweeps" ? "sweeps" : "withdraw";
  const isSweeps = activeOwnerIncomeTab === "sweeps";

  if (ui.ownerTabWithdraw) ui.ownerTabWithdraw.classList.toggle("active", !isSweeps);
  if (ui.ownerTabSweeps) ui.ownerTabSweeps.classList.toggle("active", isSweeps);
  if (ui.ownerPanelWithdraw) ui.ownerPanelWithdraw.classList.toggle("active", !isSweeps);
  if (ui.ownerPanelSweeps) ui.ownerPanelSweeps.classList.toggle("active", isSweeps);

  if (isSweeps) fetchOwnerIncomeHistory();
}

async function fetchUpcoming() {
  const requested = clamp(Math.floor(Number(ui.count.value) || 20), 1, 100);
  ui.count.value = String(requested);

  try {
    const res = await fetch(`/api/admin/next-crashes?count=${requested}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderValues(data);
    ui.status.innerHTML = '<span class="good">Live sync active.</span>';
    setOpsState("upstream", "good");
  } catch (err) {
    ui.status.innerHTML = `<span class="bad">Failed to fetch upcoming crashes (${err.message}).</span>`;
    setOpsState("upstream", "bad");
  } finally {
    refreshOpsHealth();
  }
}

async function fetchMetrics() {
  try {
    const res = await fetch("/api/admin/metrics");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderMetrics(data);
    setOpsState("metrics", "good");
  } catch (err) {
    if (ui.metricsSync) {
      ui.metricsSync.textContent = `Metrics error (${err.message})`;
    }
    setOpsState("metrics", "bad");
  } finally {
    refreshOpsHealth();
  }
}

async function fetchGrowthMetrics() {
  try {
    const res = await fetch("/api/admin/growth-metrics");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderGrowthMetrics(data);
    setOpsState("growth", "good");
  } catch (err) {
    if (ui.growthSync) {
      ui.growthSync.textContent = `Growth metrics error (${err.message})`;
    }
    setOpsState("growth", "bad");
  } finally {
    refreshOpsHealth();
  }
}

async function fetchOwnerIncomeHistory() {
  try {
    const res = await fetch(`/api/admin/income/history?direction=credit&limit=${OWNER_SWEEPS_HISTORY_LIMIT}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderOwnerIncomeHistory(data);
    setOpsState("sweeps", "good");
  } catch (err) {
    if (ui.ownerSweepsSync) {
      ui.ownerSweepsSync.textContent = `Sweep history error (${err.message})`;
    }
    setOpsState("sweeps", "bad");
  } finally {
    refreshOpsHealth();
  }
}

async function updateRiskControls(payload) {
  try {
    const res = await fetch("/api/admin/risk-controls", {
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
    if (ui.riskStatus) {
      ui.riskStatus.innerHTML = `<span class="bad">Risk update failed: ${err.message}</span>`;
    }
  }
}

async function withdrawOwnerIncome() {
  const amount = Number(ui.ownerWithdrawAmount?.value);
  const payload = Number.isFinite(amount) && amount > 0 ? { amount } : {};
  if (ui.ownerWithdrawBtn) ui.ownerWithdrawBtn.disabled = true;
  if (ui.ownerWithdrawStatus) ui.ownerWithdrawStatus.textContent = "Processing owner withdrawal...";
  try {
    const res = await fetch("/api/admin/income/withdraw", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data && typeof data.error === "string" ? data.error : `HTTP ${res.status}`;
      throw new Error(msg);
    }
    const amountOut = Number(data?.withdrawal?.amount || 0);
    if (ui.ownerWithdrawStatus) ui.ownerWithdrawStatus.innerHTML = `<span class="good">Withdrawn ${fmtMoney(amountOut)} to owner vault payout.</span>`;
    if (ui.ownerWithdrawAmount) ui.ownerWithdrawAmount.value = "";
    await fetchMetrics();
    if (activeOwnerIncomeTab === "sweeps") {
      fetchOwnerIncomeHistory();
    }
  } catch (err) {
    if (ui.ownerWithdrawStatus) ui.ownerWithdrawStatus.innerHTML = `<span class="bad">Owner withdrawal failed: ${err.message}</span>`;
  } finally {
    if (ui.ownerWithdrawBtn) ui.ownerWithdrawBtn.disabled = false;
  }
}

function startPolling() {
  if (pollTimer) clearInterval(pollTimer);
  growthPollTick = 0;
  sweepsPollTick = 0;
  fetchUpcoming();
  fetchMetrics();
  fetchGrowthMetrics();
  fetchOwnerIncomeHistory();
  pollTimer = setInterval(() => {
    fetchUpcoming();
    fetchMetrics();
    growthPollTick += 1;
    sweepsPollTick += 1;
    if (growthPollTick >= 5) {
      growthPollTick = 0;
      fetchGrowthMetrics();
    }
    if (sweepsPollTick >= 10) {
      sweepsPollTick = 0;
      fetchOwnerIncomeHistory();
    }
  }, 1000);
}

ui.refresh.addEventListener("click", () => {
  fetchUpcoming();
  fetchMetrics();
  fetchGrowthMetrics();
  fetchOwnerIncomeHistory();
});
ui.count.addEventListener("change", fetchUpcoming);
if (ui.riskSave) {
  ui.riskSave.addEventListener("click", () => {
    updateRiskControls({
      marginFloorPercent: Number(ui.riskMarginFloor?.value),
      liquidityFloorAmount: Number(ui.riskLiquidityFloor?.value),
      dailyMaxLossCap: Number(ui.riskDailyLossCap?.value),
    });
  });
}
if (ui.riskPause) {
  ui.riskPause.addEventListener("click", () => {
    updateRiskControls({
      action: "pause",
      reason: "Manually paused from admin console",
    });
  });
}
if (ui.riskUnpause) {
  ui.riskUnpause.addEventListener("click", () => {
    updateRiskControls({
      action: "unpause",
      overrideHours: 24,
    });
  });
}
if (ui.ownerWithdrawBtn) {
  ui.ownerWithdrawBtn.addEventListener("click", () => {
    withdrawOwnerIncome();
  });
}
if (ui.ownerTabWithdraw) {
  ui.ownerTabWithdraw.addEventListener("click", () => {
    setOwnerIncomeTab("withdraw");
  });
}
if (ui.ownerTabSweeps) {
  ui.ownerTabSweeps.addEventListener("click", () => {
    setOwnerIncomeTab("sweeps");
  });
}

initUiEnhancements();
startPolling();

if (window.VANTA?.NET) {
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

if (window.tsParticles) {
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
