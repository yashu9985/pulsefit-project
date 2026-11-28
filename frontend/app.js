const AUTH_URL = "http://localhost:8081";
const MEMBER_URL = "http://localhost:8082";
const SUB_URL = "http://localhost:8083";
const ATT_URL = "http://localhost:8084";
const page = document.body.dataset.page;
const membersById = new Map();
let attendanceRecords = [];
let currentChartDays = 7;

const icons = {
  dashboard: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="5" rx="1.5"/><rect x="13" y="10" width="8" height="11" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/></svg>',
  members: '<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  subscriptions: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18m-14 5h4"/></svg>',
  attendance: '<svg viewBox="0 0 24 24"><path d="M8 3v3m8-3v3M4 9h16"/><rect x="4" y="5" width="16" height="16" rx="2"/><path d="m9 14 2 2 4-4"/></svg>'
};

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function safeText(value, fallback = "—") {
  return value == null || value === "" ? fallback : String(value);
}

async function request(url, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = sessionStorage.getItem("pulsefitToken");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(url, { ...options, headers });
  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json") ? await response.json() : await response.text();
  if (!response.ok) {
    const detail = payload && typeof payload === "object" ? payload.error || payload.message : payload;
    throw new Error(detail || `Request failed (${response.status})`);
  }
  return payload;
}

function buildShell() {
  const username = sessionStorage.getItem("pulsefitUsername") || "Club administrator";
  const initial = username.slice(0, 1).toUpperCase();
  const nav = [
    ["dashboard", "Overview", "dashboard.html"],
    ["members", "Members", "members.html"],
    ["subscriptions", "Subscriptions", "subscriptions.html"],
    ["attendance", "Attendance", "attendance.html"]
  ];

  document.getElementById("sidebar").innerHTML = `
    <a class="brand" href="dashboard.html" aria-label="PulseFit overview"><span class="brand-symbol"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg></span><span>pulsefit<span class="brand-period">.</span></span></a>
    <span class="sidebar-label">CLUB MANAGEMENT</span>
    <nav class="sidebar-nav" aria-label="Main navigation">${nav.map(([key, label, href]) => `<a class="nav-link${page === key ? " active" : ""}" href="${href}"${page === key ? ' aria-current="page"' : ""}>${icons[key]}<span>${label}</span></a>`).join("")}</nav>
    <div class="sidebar-bottom">
      <div class="service-status"><span class="service-indicator" id="serviceIndicator"></span><span id="serviceMessage">Connecting to services…</span></div>
      <div class="user-profile"><span class="avatar">${initial}</span><div class="user-profile-copy"><strong>${escapeHtml(username)}</strong><span>Club administrator</span></div><button class="signout-button" id="signOut" type="button" aria-label="Sign out"><svg viewBox="0 0 24 24"><path d="M10 17l5-5-5-5m5 5H3m9-9h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/></svg></button></div>
    </div>`;

  const currentLabel = nav.find(([key]) => page === key)?.[1] || "Overview";
  document.getElementById("topbar").innerHTML = `
    <div class="breadcrumbs"><span>PulseFit</span><span aria-hidden="true">/</span><strong>${currentLabel}</strong></div>
    <div class="topbar-right"><span class="topbar-date">${new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</span><span class="topbar-avatar" aria-hidden="true">${initial}</span></div>`;

  document.getElementById("signOut").addEventListener("click", () => {
    sessionStorage.removeItem("pulsefitToken");
    sessionStorage.removeItem("pulsefitUsername");
    window.location.assign("index.html");
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function setServiceStatus(results) {
  const allOnline = results.every((result) => result.status === "fulfilled");
  const indicator = document.getElementById("serviceIndicator");
  indicator.className = `service-indicator ${allOnline ? "online" : "offline"}`;
  document.getElementById("serviceMessage").textContent = allOnline
    ? "Services connected"
    : "Some services unavailable";
}

function showInitialLoadError(service, error) {
  console.error(`PulseFit ${service} data failed to load:`, error);
  if (service === "members") {
    const count = document.getElementById("memberCount");
    if (count) count.textContent = "—";
    const tbody = document.getElementById("membersBody");
    if (tbody) renderEmpty(tbody, 4, `Could not load members: ${error.message}`);
  }
  if (service === "subscriptions") {
    const count = document.getElementById("activeCount");
    if (count) count.textContent = "—";
    const tbody = document.getElementById("subscriptionsBody");
    if (tbody) renderEmpty(tbody, 6, `Could not load subscriptions: ${error.message}`);
    const expiringList = document.getElementById("expiringList");
    if (expiringList) {
      const message = document.createElement("div");
      message.className = "empty-state";
      message.textContent = `Could not load memberships: ${error.message}`;
      expiringList.replaceChildren(message);
    }
  }
  if (service === "attendance") {
    for (const id of ["attendanceCount", "todayCount", "weekCount", "dailyAverage"]) {
      const element = document.getElementById(id);
      if (element) element.textContent = "—";
    }
    const tbody = document.getElementById("attendanceBody") || document.getElementById("recentAttendance");
    if (tbody) renderEmpty(tbody, 4, `Could not load attendance: ${error.message}`);
    const empty = document.getElementById("chartEmpty");
    if (empty) {
      empty.textContent = `Could not load attendance: ${error.message}`;
      empty.classList.add("visible");
    }
  }
}

function setMessage(id, message, kind = "") {
  const element = document.getElementById(id);
  element.textContent = message;
  element.className = `form-message${kind ? ` ${kind}` : ""}`;
}

function addCell(row, value, className = "") {
  const cell = document.createElement("td");
  cell.textContent = safeText(value);
  if (className) cell.className = className;
  row.append(cell);
  return cell;
}

function renderEmpty(tbody, columns, message) {
  const row = document.createElement("tr");
  const cell = document.createElement("td");
  cell.colSpan = columns;
  cell.className = "empty-cell";
  cell.textContent = message;
  row.append(cell);
  tbody.replaceChildren(row);
}

function memberLabel(id) {
  const member = membersById.get(String(id));
  return member ? member.name || `Member #${id}` : `Member #${safeText(id)}`;
}

function populateMemberOptions() {
  for (const id of ["subscriptionMember", "checkinMember"]) {
    const select = document.getElementById(id);
    if (!select) continue;
    const selected = select.value;
    select.replaceChildren(new Option("Choose a member", ""));
    for (const member of membersById.values()) {
      select.add(new Option(`${member.name || "Unnamed member"} (#${member.id})`, member.id));
    }
    if (Array.from(select.options).some((option) => option.value === selected)) select.value = selected;
  }
}

async function loadMembers() {
  const members = await request(`${MEMBER_URL}/members`);
  membersById.clear();
  for (const member of members) membersById.set(String(member.id), member);
  const count = document.getElementById("memberCount");
  if (count) count.textContent = String(members.length);
  populateMemberOptions();

  const tbody = document.getElementById("membersBody");
  if (!tbody) return members;
  if (!members.length) {
    renderEmpty(tbody, 4, "No members yet. Add a member profile above to get started.");
    return members;
  }

  const rows = members.map((member) => {
    const row = document.createElement("tr");
    addCell(row, member.name, "cell-primary");
    addCell(row, member.email);
    addCell(row, member.phone);
    addCell(row, member.id);
    return row;
  });
  tbody.replaceChildren(...rows);
  return members;
}

function subscriptionStatus(subscription) {
  if (!subscription.expiryDate) return { label: "Unknown", kind: "expired" };
  const today = localDateKey();
  if (subscription.expiryDate < today) return { label: "Expired", kind: "expired" };
  const expiry = new Date(`${subscription.expiryDate}T00:00:00`);
  const remaining = Math.ceil((expiry.getTime() - new Date(`${today}T00:00:00`).getTime()) / 86400000);
  if (remaining <= 30) return { label: `Expires in ${remaining}d`, kind: "expiring" };
  return { label: "Active", kind: "" };
}

async function loadSubscriptions() {
  const subscriptions = await request(`${SUB_URL}/subscriptions`);
  const today = localDateKey();
  const active = subscriptions.filter((subscription) => subscription.expiryDate >= today).length;
  const count = document.getElementById("activeCount");
  if (count) count.textContent = String(active);

  const tbody = document.getElementById("subscriptionsBody");
  if (tbody) {
    if (!subscriptions.length) {
      renderEmpty(tbody, 6, "No subscriptions yet. Create the first membership plan above.");
    } else {
      const rows = subscriptions.map((subscription) => {
        const row = document.createElement("tr");
        addCell(row, memberLabel(subscription.memberId), "cell-primary");
        addCell(row, subscription.planType);
        addCell(row, subscription.startDate);
        addCell(row, subscription.expiryDate);
        const statusCell = document.createElement("td");
        const status = subscriptionStatus(subscription);
        const badge = document.createElement("span");
        badge.className = `status-badge${status.kind ? ` ${status.kind}` : ""}`;
        badge.textContent = status.label;
        statusCell.append(badge);
        row.append(statusCell);
        const actionCell = document.createElement("td");
        const renew = document.createElement("button");
        renew.className = "renew-button";
        renew.type = "button";
        renew.dataset.subscriptionId = subscription.id;
        renew.textContent = "＋ 1 month";
        renew.setAttribute("aria-label", `Renew ${memberLabel(subscription.memberId)} for one month`);
        actionCell.append(renew);
        row.append(actionCell);
        return row;
      });
      tbody.replaceChildren(...rows);
    }
  }

  const expiringList = document.getElementById("expiringList");
  if (expiringList) {
    const expiring = subscriptions
      .filter((subscription) => subscription.expiryDate >= today)
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
      .slice(0, 4);
    if (!expiring.length) {
      expiringList.innerHTML = '<div class="empty-state">No upcoming expirations. You’re all caught up.</div>';
    } else {
      expiringList.replaceChildren(...expiring.map((subscription) => {
        const item = document.createElement("div");
        item.className = "expiry-item";
        const copy = document.createElement("div");
        copy.className = "expiry-member";
        const name = document.createElement("strong");
        name.textContent = memberLabel(subscription.memberId);
        const plan = document.createElement("span");
        plan.textContent = safeText(subscription.planType);
        copy.append(name, plan);
        const date = document.createElement("span");
        date.className = "expiry-date";
        date.textContent = `Until ${subscription.expiryDate}`;
        item.append(copy, date);
        return item;
      }));
    }
  }
  return subscriptions;
}

function getDailyCounts(days) {
  const values = [];
  const counts = new Map();
  for (const record of attendanceRecords) {
    const date = parseDate(record.checkInTime);
    if (!date) continue;
    const key = localDateKey(date);
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - offset);
    const key = localDateKey(date);
    values.push({ date, key, count: counts.get(key) || 0 });
  }
  return values;
}

function drawAttendanceChart() {
  const canvas = document.getElementById("attendanceChart");
  if (!canvas) return;
  const context = canvas.getContext("2d");
  const bounds = canvas.getBoundingClientRect();
  if (!context || bounds.width === 0 || bounds.height === 0) return;

  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(bounds.width * dpr);
  canvas.height = Math.round(bounds.height * dpr);
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  const width = bounds.width;
  const height = bounds.height;
  const compact = canvas.closest(".chart-container-compact") !== null;
  const data = getDailyCounts(currentChartDays);
  const total = data.reduce((sum, item) => sum + item.count, 0);
  const max = Math.max(4, Math.ceil(Math.max(...data.map((item) => item.count), 0) / 4) * 4);
  const padding = { top: 13, right: 12, bottom: compact ? 27 : 32, left: 30 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const gap = currentChartDays === 7 ? 13 : 4;
  const barWidth = Math.max(3, (chartWidth - gap * (data.length - 1)) / data.length);

  context.clearRect(0, 0, width, height);
  context.font = "10px DM Sans, sans-serif";
  context.textBaseline = "middle";
  context.lineWidth = 1;

  for (let tick = 0; tick <= 4; tick += 1) {
    const value = max - (max / 4) * tick;
    const y = padding.top + (chartHeight / 4) * tick;
    context.strokeStyle = "#edf1ee";
    context.beginPath();
    context.moveTo(padding.left, y);
    context.lineTo(width - padding.right, y);
    context.stroke();
    context.fillStyle = "#9ca79f";
    context.textAlign = "right";
    context.fillText(String(Math.round(value)), padding.left - 8, y);
  }

  const animationDuration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 550;
  const started = performance.now();
  const draw = (now) => {
    const progress = Math.min(1, (now - started) / animationDuration);
    const eased = 1 - (1 - progress) ** 3;
    for (let index = 0; index < data.length; index += 1) {
      const item = data[index];
      const x = padding.left + index * (barWidth + gap);
      const barHeight = (item.count / max) * chartHeight * eased;
      const y = padding.top + chartHeight - barHeight;
      const radius = Math.min(4, barWidth / 2);
      context.fillStyle = item.count > 0 ? "#3d9363" : "#e4ece6";
      context.beginPath();
      context.roundRect(x, y, barWidth, Math.max(2, barHeight), [radius, radius, 1, 1]);
      context.fill();

      const showLabel = currentChartDays === 7 || index % 5 === 0 || index === data.length - 1;
      if (showLabel) {
        context.fillStyle = "#8c9990";
        context.textAlign = "center";
        const label = currentChartDays === 7
          ? item.date.toLocaleDateString(undefined, { weekday: "short" })
          : item.date.toLocaleDateString(undefined, { month: "numeric", day: "numeric" });
        context.fillText(label, x + barWidth / 2, height - 11);
      }
    }
    if (progress < 1) requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);

  const empty = document.getElementById("chartEmpty");
  if (empty) empty.classList.toggle("visible", total === 0);
  const totalTarget = document.getElementById("chartTotal") || document.getElementById("weekTotal");
  if (totalTarget) totalTarget.textContent = String(total);
  const period = document.getElementById("chartPeriod");
  if (period) period.textContent = `visits in the last ${currentChartDays} days`;
  if (page === "attendance") {
    const average = document.getElementById("dailyAverage");
    if (average) {
      const lastWeekTotal = getDailyCounts(7).reduce((sum, item) => sum + item.count, 0);
      average.textContent = (lastWeekTotal / 7).toFixed(1);
    }
  }
}

function renderRecentAttendance(records, limit = records.length) {
  const tbody = document.getElementById("attendanceBody") || document.getElementById("recentAttendance");
  if (!tbody) return;
  if (!records.length) {
    renderEmpty(tbody, tbody.id === "recentAttendance" ? 4 : 4, "No check-ins recorded yet.");
    return;
  }

  const sorted = [...records].sort((a, b) => {
    const first = parseDate(a.checkInTime)?.getTime() || 0;
    const second = parseDate(b.checkInTime)?.getTime() || 0;
    return second - first;
  }).slice(0, limit);
  const rows = sorted.map((record) => {
    const row = document.createElement("tr");
    const date = parseDate(record.checkInTime);
    addCell(row, memberLabel(record.memberId), "cell-primary");
    addCell(row, record.memberId);
    if (tbody.id === "attendanceBody") addCell(row, date ? date.toLocaleDateString() : record.checkInTime);
    addCell(row, date ? date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : record.checkInTime);
    if (tbody.id === "recentAttendance") {
      const cell = document.createElement("td");
      const activity = document.createElement("span");
      activity.className = "activity-pill";
      activity.textContent = "Checked in";
      cell.append(activity);
      row.append(cell);
    }
    return row;
  });
  tbody.replaceChildren(...rows);
}

async function loadAttendance() {
  attendanceRecords = await request(`${ATT_URL}/attendance`);
  const today = localDateKey();
  const todayCount = attendanceRecords.filter((record) => {
    const date = parseDate(record.checkInTime);
    return date && localDateKey(date) === today;
  }).length;
  const totalTarget = document.getElementById("attendanceCount");
  if (totalTarget) totalTarget.textContent = String(attendanceRecords.length);
  const todayTarget = document.getElementById("todayCount");
  if (todayTarget) todayTarget.textContent = String(todayCount);
  const weekTarget = document.getElementById("weekCount");
  if (weekTarget) weekTarget.textContent = String(getDailyCounts(7).reduce((sum, item) => sum + item.count, 0));
  renderRecentAttendance(attendanceRecords, page === "dashboard" ? 6 : attendanceRecords.length);
  drawAttendanceChart();
  return attendanceRecords;
}

async function refreshPage() {
  const jobs = [];
  if (page === "dashboard") jobs.push(["members", loadMembers], ["subscriptions", loadSubscriptions], ["attendance", loadAttendance]);
  if (page === "members") jobs.push(["members", loadMembers]);
  if (page === "subscriptions") jobs.push(["members", loadMembers], ["subscriptions", loadSubscriptions]);
  if (page === "attendance") jobs.push(["members", loadMembers], ["attendance", loadAttendance]);
  const results = await Promise.allSettled(jobs.map(([, load]) => load()));
  setServiceStatus(results);

  results.forEach((result, index) => {
    if (result.status === "rejected") showInitialLoadError(jobs[index][0], result.reason);
  });
}

function initMemberForm() {
  const form = document.getElementById("memberForm");
  if (!form) return;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button[type='submit']");
    button.disabled = true;
    setMessage("memberMessage", "Adding member…");
    try {
      const member = await request(`${MEMBER_URL}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: document.getElementById("memberName").value.trim(),
          email: document.getElementById("memberEmail").value.trim(),
          phone: document.getElementById("memberPhone").value.trim()
        })
      });
      form.reset();
      try {
        await loadMembers();
        setMessage("memberMessage", `${member.name || "Member"} added successfully.`, "success");
      } catch (error) {
        setMessage("memberMessage", `Member was added, but the list could not refresh: ${error.message}`, "error");
      }
    } catch (error) {
      setMessage("memberMessage", `Unable to add member: ${error.message}`, "error");
    } finally {
      button.disabled = false;
    }
  });

  document.getElementById("refreshMembers").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await loadMembers();
      setMessage("memberMessage", "Member list updated.", "success");
    } catch (error) {
      setMessage("memberMessage", `Unable to refresh members: ${error.message}`, "error");
    } finally {
      button.disabled = false;
    }
  });
}

function initSubscriptionForm() {
  const form = document.getElementById("subscriptionForm");
  if (!form) return;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button[type='submit']");
    button.disabled = true;
    setMessage("subscriptionMessage", "Creating subscription…");
    try {
      const created = await request(`${SUB_URL}/subscriptions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: Number(document.getElementById("subscriptionMember").value),
          planType: document.getElementById("subscriptionPlan").value,
          expiryDate: document.getElementById("subscriptionExpiry").value
        })
      });
      form.reset();
      try {
        await loadSubscriptions();
        setMessage("subscriptionMessage", `Subscription #${created.id} created successfully.`, "success");
      } catch (error) {
        setMessage("subscriptionMessage", `Subscription #${created.id} was created, but the list could not refresh: ${error.message}`, "error");
      }
    } catch (error) {
      setMessage("subscriptionMessage", `Unable to create subscription: ${error.message}`, "error");
    } finally {
      button.disabled = false;
    }
  });

  document.getElementById("refreshSubscriptions").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await loadSubscriptions();
      setMessage("subscriptionMessage", "Subscriptions updated.", "success");
    } catch (error) {
      setMessage("subscriptionMessage", `Unable to refresh subscriptions: ${error.message}`, "error");
    } finally {
      button.disabled = false;
    }
  });

  document.getElementById("subscriptionsBody").addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-subscription-id]");
    if (!button) return;
    button.disabled = true;
    setMessage("subscriptionMessage", "Renewing membership…");
    try {
      await request(`${SUB_URL}/subscriptions/${encodeURIComponent(button.dataset.subscriptionId)}/renew?months=1`, { method: "PUT" });
      await loadSubscriptions();
      setMessage("subscriptionMessage", "Membership renewed for one month.", "success");
    } catch (error) {
      setMessage("subscriptionMessage", `Unable to renew membership: ${error.message}`, "error");
      button.disabled = false;
    }
  });
}

function initCheckinForm() {
  const form = document.getElementById("checkinForm");
  if (!form) return;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button[type='submit']");
    const memberId = document.getElementById("checkinMember").value;
    button.disabled = true;
    setMessage("checkinMessage", "Recording check-in…");
    try {
      const result = await request(`${ATT_URL}/attendance/checkin/${encodeURIComponent(memberId)}`, { method: "POST" });
      try {
        await loadAttendance();
        const memberName = result.memberName ? ` — ${result.memberName}` : "";
        setMessage("checkinMessage", `${result.message || "Check-in successful"}${memberName}`, "success");
      } catch (error) {
        setMessage("checkinMessage", `Check-in recorded, but attendance could not refresh: ${error.message}`, "error");
      }
    } catch (error) {
      setMessage("checkinMessage", `Unable to record check-in: ${error.message}`, "error");
    } finally {
      button.disabled = false;
    }
  });
}

function initChartControls() {
  const select = document.getElementById("chartRange");
  if (!select) return;
  select.addEventListener("change", () => {
    currentChartDays = Number(select.value);
    drawAttendanceChart();
  });
  window.addEventListener("resize", drawAttendanceChart);
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(drawAttendanceChart);
    observer.observe(document.querySelector(".chart-container"));
  }
}

function init() {
  if (!sessionStorage.getItem("pulsefitToken")) {
    window.location.replace("index.html");
    return;
  }
  buildShell();
  initMemberForm();
  initSubscriptionForm();
  initCheckinForm();
  initChartControls();
  refreshPage();
}

init();
