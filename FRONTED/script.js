const API = "http://localhost:5000";

/* ─── Toast Notifications ─── */
function showToast(message, type = "success") {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.className = "toast " + type;
  setTimeout(() => toast.classList.add("show"), 10);
  setTimeout(() => toast.classList.remove("show"), 3000);
}

/* ─── LOGIN ─── */
async function login() {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  if (!email || !password) {
    showToast("Please fill in all fields", "error");
    return;
  }

  try {
    const res = await fetch(API + "/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      showToast(data.message || "Login failed", "error");
      return;
    }

    // Store email for use in token generation (email alerts)
    localStorage.setItem("userEmail", email);

    if (data.role === "admin") {
      window.location.href = "admin.html";
    } else if (data.role === "user") {
      window.location.href = "user.html";
    }
  } catch (err) {
    showToast("Server not reachable", "error");
  }
}

/* ─── REGISTER ─── */
async function registerUser() {
  const name = document.getElementById("name").value;
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  if (!name || !email || !password) {
    showToast("Please fill in all fields", "error");
    return;
  }

  try {
    const res = await fetch(API + "/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      showToast(data.message || "Registration failed", "error");
      return;
    }

    showToast("Account created! Redirecting…");
    setTimeout(() => (window.location.href = "login.html"), 1500);
  } catch (err) {
    showToast("Server not reachable", "error");
  }
}

/* ─── USER: Generate Token ─── */
let myToken = null;
let hasAlertedNearTurn = false; // Flag to ensure we only alert once per token

async function generateToken() {
  try {
    const btn = document.getElementById("generate-btn");
    if (btn) btn.disabled = true;

    const serviceSelect = document.getElementById("service-type");
    const serviceType = serviceSelect ? serviceSelect.value : "General";
    const userEmail = localStorage.getItem("userEmail") || "";

    const res = await fetch(API + "/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serviceType, email: userEmail }),
    });
    const data = await res.json();

    myToken = data.token;
    hasAlertedNearTurn = false; // Reset the alert flag for the new token
    document.getElementById("token").innerText = data.token;

    // Show hidden sections
    const tokenSection = document.getElementById("my-token-section");
    if (tokenSection) tokenSection.style.display = "";

    const queueInfo = document.getElementById("queue-info");
    if (queueInfo) queueInfo.style.display = "";

    document.getElementById("my-position").innerText = "#" + data.position;
    document.getElementById("people-ahead").innerText = data.position - 1;

    showToast("Token #" + data.token + " generated!");
    if (btn) {
      btn.textContent = "🎟️ Get Another Token";
      btn.disabled = false;
    }
  } catch (err) {
    showToast("Failed to generate token", "error");
    const btn = document.getElementById("generate-btn");
    if (btn) btn.disabled = false;
  }
}

/* ─── HISTORY PAGE ─── */
async function fetchUserHistory() {
  try {
    const res = await fetch(API + "/history/users");
    const data = await res.json();
    const tbody = document.getElementById("users-tbody");
    if (!tbody) return;

    if (data.users.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" class="empty-cell">No users found</td></tr>';
      return;
    }

    tbody.innerHTML = data.users.map(u => `
      <tr>
        <td>${u.id}</td>
        <td>${u.name}</td>
        <td>${u.email}</td>
        <td><span class="role-badge ${u.role}">${u.role}</span></td>
      </tr>
    `).join("");
  } catch (err) {
    showToast("Failed to load user history", "error");
  }
}

async function fetchTokenHistory() {
  try {
    const res = await fetch(API + "/history/tokens");
    const data = await res.json();
    const tbody = document.getElementById("tokens-tbody");
    if (!tbody) return;

    if (data.tokens.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty-cell">No tokens found</td></tr>';
      return;
    }

    tbody.innerHTML = data.tokens.map(t => `
      <tr>
        <td><span class="token-badge">#${t.token}</span></td>
        <td>${t.service_type}</td>
        <td>${t.timestamp}</td>
        <td><span class="status-badge ${t.status}">${t.status}</span></td>
      </tr>
    `).join("");
  } catch (err) {
    showToast("Failed to load token history", "error");
  }
}

function switchHistoryTab(tab) {
  const userTab = document.getElementById("tab-users");
  const tokenTab = document.getElementById("tab-tokens");
  const userTable = document.getElementById("user-table-section");
  const tokenTable = document.getElementById("token-table-section");

  if (tab === "users") {
    userTab.classList.add("active");
    tokenTab.classList.remove("active");
    userTable.style.display = "";
    tokenTable.style.display = "none";
    fetchUserHistory();
  } else {
    tokenTab.classList.add("active");
    userTab.classList.remove("active");
    tokenTable.style.display = "";
    userTable.style.display = "none";
    fetchTokenHistory();
  }
}

/* ─── ADMIN: Next Token ─── */
async function nextToken() {
  try {
    const res = await fetch(API + "/next");
    const data = await res.json();
    document.getElementById("current").innerText =
      data.currentToken || "—";

    if (data.message === "Queue empty") {
      showToast("Queue is empty", "error");
    } else {
      showToast("Now serving token #" + data.currentToken);
    }
    fetchQueueStatus();
  } catch (err) {
    showToast("Failed to get next token", "error");
  }
}

/* ─── ADMIN: Skip Token ─── */
async function skipToken() {
  try {
    const res = await fetch(API + "/skip");
    const data = await res.json();
    document.getElementById("current").innerText =
      data.currentToken || "—";

    if (data.message === "Queue empty") {
      showToast("Queue is empty", "error");
    } else {
      showToast("Skipped Token #" + data.currentToken, "error");
    }
    fetchQueueStatus();
  } catch (err) {
    showToast("Failed to skip token", "error");
  }
}

/* ─── ADMIN: Reset Queue ─── */
async function resetQueue() {
  if (!confirm("Are you sure you want to reset the entire queue?")) return;

  try {
    await fetch(API + "/reset", { method: "POST" });
    showToast("Queue has been reset");
    document.getElementById("current").innerText = "—";
    fetchQueueStatus();
  } catch (err) {
    showToast("Failed to reset queue", "error");
  }
}

/* ─── Live Queue Status Polling ─── */
async function fetchQueueStatus() {
  try {
    const res = await fetch(API + "/queue-status");
    const data = await res.json();

    // Admin stats
    const statQueue = document.getElementById("stat-queue");
    const statServed = document.getElementById("stat-served");
    const statSkipped = document.getElementById("stat-skipped");
    const statTotal = document.getElementById("stat-total");
    const currentEl = document.getElementById("current");
    const waitingList = document.getElementById("waiting-list");

    if (statQueue) statQueue.innerText = data.queueLength;
    if (statServed) statServed.innerText = data.totalServed;
    if (statSkipped) statSkipped.innerText = data.totalSkipped || 0;
    if (statTotal) statTotal.innerText = data.queueLength + data.totalServed + (data.totalSkipped || 0);
    if (currentEl) currentEl.innerText = data.currentToken || "—";

    // Waiting list chips (Admin)
    if (waitingList) {
      if (data.waitingList.length === 0) {
        waitingList.innerHTML = '<span class="empty-msg">Queue is empty</span>';
      } else {
        waitingList.innerHTML = data.waitingList
          .map((t) => '<span class="queue-chip">#' + t + "</span>")
          .join("");
      }
    }

    // Waiting list chips (User Dashboard)
    const userWaitingList = document.getElementById("user-waiting-list");
    if (userWaitingList) {
      if (data.waitingList.length === 0) {
        userWaitingList.innerHTML = '<span class="empty-msg">Queue is empty</span>';
      } else {
        userWaitingList.innerHTML = data.waitingList
          .map((t) => '<span class="queue-chip">#' + t + "</span>")
          .join("");
      }
    }

    // User dashboard: now serving
    const nowServing = document.getElementById("now-serving");
    if (nowServing) {
      nowServing.innerText = data.currentToken || "—";
    }

    // Update user queue position
    if (myToken && data.waitingList) {
      const pos = data.waitingList.indexOf(myToken);
      const posEl = document.getElementById("my-position");
      const aheadEl = document.getElementById("people-ahead");
      const waitTimeEl = document.getElementById("wait-time");
      
      if (pos >= 0) {
        if (posEl) posEl.innerText = "#" + (pos + 1);
        if (aheadEl) aheadEl.innerText = pos;
        if (waitTimeEl) waitTimeEl.innerText = "~" + (pos * 5) + " mins";

        // Alert user if their turn is very near
        if (pos > 0 && pos <= 2 && !hasAlertedNearTurn) {
          showToast("⚠️ Heads up! Your turn is coming up soon.");
          hasAlertedNearTurn = true;
          
          // Optional: Native browser alert for stronger notification
          // alert("Heads up! Your turn is coming up soon.");
        }
      } else if (data.currentToken === myToken) {
        if (posEl) posEl.innerText = "Now!";
        if (aheadEl) aheadEl.innerText = "0";
        if (waitTimeEl) waitTimeEl.innerText = "0 mins";
        showToast("🎉 It's your turn!");
      }
    }
  } catch (err) {
    // Silently retry on next poll
  }
}

/* ─── Logout ─── */
function logout() {
  window.location.href = "login.html";
}

/* ─── Auto-poll on dashboard pages ─── */
const path = window.location.pathname;
if (path.includes("admin.html") || path.includes("user.html")) {
  fetchQueueStatus();
  setInterval(fetchQueueStatus, 3000);
}

/* ─── Auto-load on history page ─── */
if (path.includes("history.html")) {
  fetchUserHistory();
}
