
const $ = (id) => document.getElementById(id);
const STORE = "tabunganku_users_v1";

let mode = "login";
let currentUser = null;
let data = null;
let activeGoalId = null;
let moneyMode = "add";

// DATABASE LOKAL
function getUsers() {
  try {
    return JSON.parse(localStorage.getItem(STORE)) || {};
  } catch {
    return {};
  }
}

function saveUsers(users) {
  localStorage.setItem(STORE, JSON.stringify(users));
}

function saveData() {
  const users = getUsers();
  users[currentUser] = {
    ...users[currentUser],
    goals: data.goals,
    transactions: data.transactions
  };
  saveUsers(users);
}

function rupiah(n) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(n || 0);
}

function safe(text) {
  return String(text).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");

  setTimeout(() => {
    t.classList.remove("show");
  }, 2300);
}

function makeId() {
  return Date.now().toString(36) +
    Math.random().toString(36).slice(2, 7);
}

// LOGIN DAN REGISTER
function setAuthMode(next) {
  mode = next;

  $("authTitle").textContent =
    mode === "login"
      ? "Yuk, mulai nabung!"
      : "Bikin markas tabungan!";

  $("authSubtitle").textContent =
    mode === "login"
      ? "Masuk ke markas tabunganmu atau bikin akun baru."
      : "Buat akun baru untuk menyimpan targetmu.";

  $("authSubmit").textContent =
    mode === "login"
      ? "Masuk ke akun 🚀"
      : "Buat akun baru 🎉";

  $("authSwitch").innerHTML =
    mode === "login"
      ? 'Belum punya akun? <button type="button" class="text-btn" id="toggleAuth">Bikin akun baru</button>'
      : 'Sudah punya akun? <button type="button" class="text-btn" id="toggleAuth">Masuk di sini</button>';

  $("toggleAuth").addEventListener("click", () => {
    setAuthMode(mode === "login" ? "register" : "login");
  });

  $("authError").textContent = "";
  $("password").value = "";
}

$("toggleAuth").addEventListener("click", () => {
  setAuthMode("register");
});

$("authForm").addEventListener("submit", e => {
  e.preventDefault();

  const name = $("username").value.trim().toLowerCase();
  const pass = $("password").value;
  const users = getUsers();

  if (name.length < 3 || pass.length < 4) {
    $("authError").textContent =
      "Nama minimal 3 karakter dan password minimal 4 karakter!";
    return;
  }

  if (mode === "register") {
    if (users[name]) {
      $("authError").textContent =
        "Nama pengguna sudah dipakai!";
      return;
    }

    users[name] = {
      password: pass,
      goals: [],
      transactions: []
    };

    saveUsers(users);
    toast("Akun berhasil dibuat! 🎉");

  } else {
    if (!users[name] || users[name].password !== pass) {
      $("authError").textContent =
        "Nama pengguna atau password salah!";
      return;
    }
  }

  currentUser = name;

  data = {
    goals: users[name].goals || [],
    transactions: users[name].transactions || []
  };

  $("authScreen").classList.add("hidden");
  $("appScreen").classList.remove("hidden");

  $("profileName").textContent = name;

  $("avatar").textContent =
    ["😎", "🐸", "🦊", "🐼", "🐱"][name.length % 5];

  render();
});

// LOGOUT
$("logoutBtn").addEventListener("click", () => {
  currentUser = null;
  data = null;

  $("appScreen").classList.add("hidden");
  $("authScreen").classList.remove("hidden");

  $("password").value = "";
  $("username").value = "";

  setAuthMode("login");
});

// MODAL
function openModal(id) {
  $(id).classList.remove("hidden");
}

function closeModal(id) {
  $(id).classList.add("hidden");
}

document.querySelectorAll("[data-close]").forEach(b => {
  b.addEventListener("click", () => {
    closeModal(b.dataset.close);
  });
});

document.querySelectorAll(".modal-backdrop").forEach(back => {
  back.addEventListener("click", e => {
    if (e.target === back) {
      closeModal(back.id);
    }
  });
});

// NAVIGASI
function showView(view) {
  document.querySelectorAll(".view").forEach(v => {
    v.classList.add("hidden");
  });

  $(view + "View").classList.remove("hidden");

  document.querySelectorAll(".nav-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.view === view);
  });

  if (view === "history") renderHistory();
  if (view === "goals") renderGoals($("allGoals"));
}

document.querySelectorAll(".nav-btn").forEach(b => {
  b.addEventListener("click", () => {
    showView(b.dataset.view);
  });
});

// MEMBUAT TARGET
function addGoal() {
  $("goalForm").reset();
  openModal("goalModal");

  setTimeout(() => $("goalName").focus(), 50);
}

["addGoalBtn", "addGoalBtn2", "emptyAddBtn"].forEach(id => {
  $(id).addEventListener("click", addGoal);
});

$("goalForm").addEventListener("submit", e => {
  e.preventDefault();

  const name = $("goalName").value.trim();
  const target = Number($("goalTarget").value);

  if (!name || !Number.isFinite(target) || target <= 0) return;

  data.goals.unshift({
    id: makeId(),
    name,
    target,
    saved: 0,
    icon: $("goalIcon").value,
    created: new Date().toISOString()
  });

  saveData();
  closeModal("goalModal");
  render();

  toast("Target baru berhasil dibuat! 🎯");
});

// MENAMBAH DAN MENGAMBIL UANG
function openMoney(id, kind) {
  const goal = data.goals.find(g => g.id === id);
  if (!goal) return;

  activeGoalId = id;
  moneyMode = kind;

  $("moneyForm").reset();

  $("moneyEmoji").textContent =
    kind === "add" ? "🪙" : "🛍️";

  $("moneyTitle").textContent =
    kind === "add" ? "Tambah uang" : "Ambil uang";

  $("moneyGoalLabel").textContent =
    goal.icon + " " + goal.name +
    " · tersimpan " + rupiah(goal.saved);

  $("moneySubmit").textContent =
    kind === "add"
      ? "Gas, simpan! 🚀"
      : "Konfirmasi ambil uang";

  openModal("moneyModal");
}

$("moneyForm").addEventListener("submit", e => {
  e.preventDefault();

  const amount = Number($("moneyAmount").value);
  const goal = data.goals.find(g => g.id === activeGoalId);

  if (!goal || !Number.isFinite(amount) || amount <= 0) return;

  if (moneyMode === "remove" && amount > goal.saved) {
    toast("Uangnya belum sebanyak itu 😅");
    return;
  }

  goal.saved += moneyMode === "add" ? amount : -amount;

  data.transactions.unshift({
    id: makeId(),
    goalId: goal.id,
    goalName: goal.name,
    icon: goal.icon,
    type: moneyMode,
    amount,
    note: $("moneyNote").value.trim(),
    date: new Date().toISOString()
  });

  saveData();
  closeModal("moneyModal");
  render();

  toast(
    moneyMode === "add"
      ? "Wih, tabungan bertambah! 💜"
      : "Uang berhasil diambil."
  );
});

// TOMBOL ISI TABUNGAN
$("heroAddBtn").addEventListener("click", () => {
  if (!data.goals.length) {
    addGoal();
    return;
  }

  openMoney(data.goals[0].id, "add");
});

// TAMPILAN KARTU TARGET
function goalCard(g) {
  const pct = Math.min(
    100,
    Math.round(g.saved / g.target * 100)
  );

  const done = g.saved >= g.target;

  return `
    <article class="goal-card">

      <div class="goal-card-top">
        <div class="goal-icon">${g.icon}</div>

        <div class="goal-name">
          ${safe(g.name)}
        </div>

        <div class="goal-percent">
          ${pct}%
        </div>
      </div>

      <div class="goal-money">
        <span>${rupiah(g.saved)}</span>
        <span>dari ${rupiah(g.target)}</span>
      </div>

      <div class="progress-track">
        <div class="progress-fill"
          style="width:${pct}%">
        </div>
      </div>

      <div class="goal-actions">

        <button class="btn soft-btn"
          data-money="add"
          data-id="${g.id}">
          ＋ Nabung
        </button>

        <button class="btn pale-btn"
          data-money="remove"
          data-id="${g.id}">
          − Ambil
        </button>

        <button class="btn soft-btn"
          data-delete="${g.id}">
          🗑️
        </button>

      </div>

      ${done
        ? '<p style="font-size:10px;color:#20ad7c;font-weight:1000;margin:12px 0 0">🏆 TARGET TERCAPAI! Kamu keren!</p>'
        : ""}

    </article>
  `;
}

// TOMBOL KARTU TARGET
function bindGoalButtons(root) {
  root.querySelectorAll("[data-money]").forEach(b => {
    b.addEventListener("click", () => {
      openMoney(b.dataset.id, b.dataset.money);
    });
  });

  root.querySelectorAll("[data-delete]").forEach(b => {
    b.addEventListener("click", () => {
      const g = data.goals.find(x => x.id === b.dataset.delete);

      if (confirm(`Hapus target "${g.name}" beserta riwayat transaksinya?`)) {
        data.goals = data.goals.filter(x => x.id !== g.id);

        data.transactions = data.transactions.filter(
          x => x.goalId !== g.id
        );

        saveData();
        render();

        toast("Target dihapus.");
      }
    });
  });
}

// MENAMPILKAN SEMUA TARGET
function renderGoals(root) {
  root.innerHTML = data.goals.map(goalCard).join("");
  bindGoalButtons(root);
}

// DASHBOARD
function render() {
  const total = data.goals.reduce(
    (s, g) => s + g.saved, 0
  );

  const active = data.goals.filter(
    g => g.saved < g.target
  ).length;

  const completed = data.goals.filter(
    g => g.saved >= g.target
  ).length;

  $("totalSaved").textContent = rupiah(total);
  $("activeGoals").textContent = active;
  $("completedGoals").textContent = completed;

  const dash = $("dashboardGoals");

  dash.innerHTML = data.goals
    .slice(0, 4)
    .map(goalCard)
    .join("");

  bindGoalButtons(dash);

  $("emptyDashboard").classList.toggle(
    "hidden",
    data.goals.length > 0
  );

  renderGoals($("allGoals"));

  $("emptyGoals").classList.toggle(
    "hidden",
    data.goals.length > 0
  );

  $("greeting").textContent =
    `Halo, ${currentUser}! 👋`;

  renderHistory();
}

// RIWAYAT TRANSAKSI
function renderHistory() {
  const list = $("historyList");

  $("historyCount").textContent =
    `${data.transactions.length} transaksi`;

  list.innerHTML = data.transactions
    .slice(0, 80)
    .map(t => {
      const date = new Date(t.date).toLocaleString(
        "id-ID",
        {
          dateStyle: "medium",
          timeStyle: "short"
        }
      );

      return `
        <div class="history-row">

          <div class="history-symbol">
            ${t.icon}
          </div>

          <div class="history-info">

            <strong>
              ${t.type === "add" ? "Nabung ke" : "Ambil dari"}
              ${safe(t.goalName)}
            </strong>

            <small>
              ${safe(t.note || "Tanpa catatan")}
              · ${date}
            </small>

          </div>

          <div class="history-amount ${t.type === "add" ? "income" : "expense"}">
            ${t.type === "add" ? "+" : "−"}${rupiah(t.amount)}
          </div>

        </div>
      `;
    })
    .join("");

  $("emptyHistory").classList.toggle(
    "hidden",
    data.transactions.length > 0
  );
}

// KATA-KATA PENYEMANGAT
const quotes = [
  "Recehan hari ini adalah calon legenda masa depan. 🪙",
  "Jangan tunggu kaya buat mulai menabung. Mulai dulu! 🌱",
  "Target besar dimulai dari langkah kecil. 🐢",
  "Uang jajan boleh lewat, asal sebagian mampir ke tabungan. 😎",
  "Kamu bukan pelit, kamu sedang punya misi! 🎯"
];

$("dailyQuote").textContent =
  "“" + quotes[new Date().getDate() % quotes.length] + "”";
