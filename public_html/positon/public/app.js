const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

const BASE = (() => {
  const match = location.pathname.match(/^(\/positon)(?:\/|$)/);
  return match ? match[1] : "";
})();

function apiUrl(path) {
  return `${BASE}${path}`;
}

const TOP20_CONCURRENCY = 6;

let inventoryCache = null;
let top20RatesCache = {};
let top20LoadToken = 0;
let syncButtonRef = null;

function getCachedRate(projectId) {
  return top20RatesCache[projectId] ?? top20RatesCache[String(projectId)];
}

function formatRatesLabel(rates) {
  if (!rates) return "—";
  const y = rates.yandex === null ? "—" : `${rates.yandex}%`;
  const g = rates.google === null ? "—" : `${rates.google}%`;
  return `Я:${y}/G:${g}`;
}

function updateRatesCell(projectId, text) {
  const el = document.querySelector(
    `.top20-rates[data-project-id="${projectId}"]`,
  );
  if (!el) return;
  el.textContent = text;
  el.classList.toggle("loaded", text !== "…" && text !== "—");
}

function setProjectsMeta(extra = "") {
  if (!inventoryCache) return;
  const filter = ($("#filter-projects").value || "").toLowerCase();
  const visible = inventoryCache.projects.filter(
    (p) =>
      !filter ||
      p.name.toLowerCase().includes(filter) ||
      String(p.projectId).includes(filter),
  );
  const base = `${visible.length} из ${inventoryCache.projects.length} проектов`;
  $("#projects-meta").textContent = extra ? `${base} · ${extra}` : base;
}

function toast(msg, isError = false) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.toggle("error", isError);
  el.classList.remove("hidden");
  setTimeout(() => el.classList.add("hidden"), 4000);
}

async function api(path, options = {}) {
  const res = await fetch(apiUrl(path), options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

async function loadStatus() {
  try {
    const status = await api("/api/status");
    const badge = $("#status-badge");
    badge.textContent = status.smtpConfigured
      ? `SMTP ✓ · cron ${status.pollCron}`
      : `SMTP не настроен · cron ${status.pollCron}`;
    badge.classList.add("ok");
  } catch (err) {
    $("#status-badge").textContent = "API недоступен";
    toast(err.message, true);
  }
}

function switchTab(name) {
  $$(".panel").forEach((p) => p.classList.toggle("active", p.id === `panel-${name}`));
}

function parseLastCheckDate(value) {
  const match = String(value ?? "")
    .trim()
    .match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (!match) return null;
  const timestamp = Date.UTC(
    Number(match[3]),
    Number(match[2]) - 1,
    Number(match[1]),
  );
  return Number.isNaN(timestamp) ? null : timestamp;
}

function compareByLastCheckDesc(a, b) {
  const ta = parseLastCheckDate(a.dateLastCheck);
  const tb = parseLastCheckDate(b.dateLastCheck);
  if (ta === null && tb === null) return a.projectId - b.projectId;
  if (ta === null) return 1;
  if (tb === null) return -1;
  if (tb !== ta) return tb - ta;
  return a.projectId - b.projectId;
}

function renderProjects(projects) {
  const filter = ($("#filter-projects").value || "").toLowerCase();
  const tbody = $("#projects-table tbody");
  tbody.innerHTML = "";
  const filtered = projects
    .filter(
      (p) =>
        !filter ||
        p.name.toLowerCase().includes(filter) ||
        String(p.projectId).includes(filter),
    )
    .sort(compareByLastCheckDesc);
  for (const p of filtered) {
    const cached = getCachedRate(p.projectId);
    const ratesText = cached ? formatRatesLabel(cached) : "…";
    const loadedClass = cached ? " loaded" : "";
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${p.projectId}</td>
      <td>${escapeHtml(p.name)}</td>
      <td>${escapeHtml(p.directoryName || "—")}</td>
      <td>${escapeHtml(p.dateLastCheck)}</td>
      <td>${p.phrasesAll}</td>
      <td class="top20-col">
        <span class="top20-rates${loadedClass}" data-project-id="${p.projectId}">${ratesText}</span>
      </td>
      <td class="actions-cell">
        <button class="btn btn-sm" data-action="csv-yandex" data-id="${p.projectId}">Яндекс</button>
        <button class="btn btn-sm" data-action="csv-google" data-id="${p.projectId}">Google</button>
        <button class="btn btn-sm" data-action="top20" data-id="${p.projectId}">ТОП20</button>
        <button class="btn btn-sm" data-action="check" data-id="${p.projectId}">Проверка</button>
      </td>`;
    tbody.appendChild(tr);
  }
  setProjectsMeta();
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

async function fetchProjectTop20Rates(projectId, token) {
  const rate = await api(`/api/projects/${projectId}/top20-rates`);
  if (token !== top20LoadToken) return;
  top20RatesCache[projectId] = rate;
  updateRatesCell(projectId, formatRatesLabel(rate));
}

async function loadTop20Rates(projectIds) {
  if (projectIds.length === 0) return;

  const token = ++top20LoadToken;
  let completed = 0;
  const total = projectIds.length;
  const queue = [...projectIds];

  for (const id of projectIds) {
    updateRatesCell(id, "…");
  }

  async function worker() {
    while (queue.length > 0) {
      if (token !== top20LoadToken) return;
      const id = queue.shift();
      if (id === undefined) return;

      try {
        await fetchProjectTop20Rates(id, token);
      } catch (err) {
        if (token !== top20LoadToken) return;
        updateRatesCell(id, "—");
        console.warn(`top20-rates ${id}:`, err.message);
      }

      completed += 1;
      if (token !== top20LoadToken) return;
      setProjectsMeta(`ТОП20: ${completed}/${total}`);
      if (syncButtonRef) {
        syncButtonRef.textContent = `ТОП20 ${completed}/${total}…`;
      }
    }
  }

  const workers = Math.min(TOP20_CONCURRENCY, projectIds.length);
  await Promise.all(Array.from({ length: workers }, () => worker()));

  if (token === top20LoadToken) {
    setProjectsMeta();
  }
}

async function syncProjects() {
  const btn = $("#btn-sync");
  syncButtonRef = btn;
  btn.disabled = true;
  btn.textContent = "Синхронизация…";
  top20RatesCache = {};

  try {
    inventoryCache = await api("/api/inventory");
    renderProjects(inventoryCache.projects);

    const ids = inventoryCache.projects.map((p) => p.projectId);
    btn.textContent = `ТОП20 0/${ids.length}…`;
    await loadTop20Rates(ids);

    toast(`Синхронизировано: ${ids.length} проектов`);
  } catch (err) {
    toast(err.message, true);
  } finally {
    btn.disabled = false;
    btn.textContent = "Синхронизировать";
    syncButtonRef = null;
  }
}

$("#btn-sync").addEventListener("click", syncProjects);
$("#filter-projects").addEventListener("input", () => {
  if (inventoryCache) renderProjects(inventoryCache.projects);
});

async function downloadTop20Csv(projectId, searcher, triggerBtn, date = "") {
  const params = new URLSearchParams({ searcher });
  if (date) params.set("date", date);
  const url = apiUrl(`/api/projects/${projectId}/top20-csv?${params}`);
  if (triggerBtn) triggerBtn.disabled = true;
  try {
    const res = await fetch(url);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    const blob = await res.blob();
    const disposition = res.headers.get("Content-Disposition") ?? "";
    const match = disposition.match(/filename="([^"]+)"/);
    const filename = match?.[1] ?? `${searcher}-${projectId}.csv`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
    toast(`CSV ${searcher}: ${filename}`);
  } catch (err) {
    toast(err.message, true);
  } finally {
    if (triggerBtn) triggerBtn.disabled = false;
  }
}

$("#projects-table").addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const id = btn.dataset.id;
  if (btn.dataset.action === "csv-yandex") {
    await downloadTop20Csv(id, "yandex", btn);
    return;
  }
  if (btn.dataset.action === "csv-google") {
    await downloadTop20Csv(id, "google", btn);
    return;
  }
  if (btn.dataset.action === "top20") {
    $("#top20-project-id").value = id;
    switchTab("top20");
    return;
  }
  if (btn.dataset.action === "check") {
    btn.disabled = true;
    try {
      const result = await api(`/api/projects/${id}/start-check`, { method: "POST" });
      toast(`Проверка: ${result[0]?.status || "ok"}`);
    } catch (err) {
      toast(err.message, true);
    } finally {
      btn.disabled = false;
    }
  }
});

$("#btn-top20").addEventListener("click", async () => {
  const id = $("#top20-project-id").value;
  if (!id) {
    toast("Укажите Project ID", true);
    return;
  }
  const params = new URLSearchParams();
  const date = $("#top20-date").value.trim();
  if (date) params.set("date", date);
  if ($("#top20-save").checked) params.set("save", "1");
  const btn = $("#btn-top20");
  btn.disabled = true;
  try {
    const report = await api(`/api/projects/${id}/top20?${params}`);
    $("#top20-meta").textContent = `${report.projectName} · ${report.reportDate} · ${report.phrases.length} фраз в ТОП20`;
    $("#top20-output").textContent = JSON.stringify(report, null, 2);
  } catch (err) {
    toast(err.message, true);
  } finally {
    btn.disabled = false;
  }
});

$("#btn-top20-yandex").addEventListener("click", async () => {
  const id = $("#top20-project-id").value;
  if (!id) {
    toast("Укажите Project ID", true);
    return;
  }
  await downloadTop20Csv(id, "yandex", $("#btn-top20-yandex"), $("#top20-date").value.trim());
});

$("#btn-top20-google").addEventListener("click", async () => {
  const id = $("#top20-project-id").value;
  if (!id) {
    toast("Укажите Project ID", true);
    return;
  }
  await downloadTop20Csv(id, "google", $("#btn-top20-google"), $("#top20-date").value.trim());
});

async function uploadLanding(endpoint) {
  const file = $("#landing-file").files[0];
  if (!file) {
    toast("Выберите HTML файл", true);
    return;
  }
  const fd = new FormData();
  fd.append("file", file);
  if ($("#landing-save").checked) fd.append("save", "1");
  const btn =
    endpoint === "parse" ? $("#btn-landing-parse") : $("#btn-landing-report");
  btn.disabled = true;
  try {
    const path =
      endpoint === "parse" ? "/api/landing/parse" : "/api/landing/report";
    const res = await fetch(apiUrl(path), { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    if (endpoint === "parse") {
      $("#landing-meta").textContent = `${data.projectName} · ${data.reportDate} · ${data.rows.length} строк`;
    } else {
      $("#landing-meta").textContent = `${data.projectName} · ${data.landingPages.length} посадочных · ${data.unmapped.length} unmapped`;
    }
    $("#landing-output").textContent = JSON.stringify(data, null, 2);
  } catch (err) {
    toast(err.message, true);
  } finally {
    btn.disabled = false;
  }
}

$("#btn-landing-parse").addEventListener("click", () => uploadLanding("parse"));
$("#btn-landing-report").addEventListener("click", () => uploadLanding("report"));

$("#btn-alerts").addEventListener("click", async () => {
  const fd = new FormData();
  const projectId = $("#alert-project-id").value;
  if (projectId) fd.append("projectId", projectId);
  const file = $("#alert-file").files[0];
  if (file) fd.append("file", file);
  if ($("#alert-dry-run").checked) fd.append("dryRun", "1");
  const btn = $("#btn-alerts");
  btn.disabled = true;
  try {
    const res = await fetch(apiUrl("/api/alerts/run"), { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    $("#alerts-meta").textContent = `${data.events.length} событий`;
    $("#alerts-output").textContent = JSON.stringify(data, null, 2);
    toast(`Алерты: ${data.events.length}`);
  } catch (err) {
    toast(err.message, true);
  } finally {
    btn.disabled = false;
  }
});

$("#btn-scheduler-cycle").addEventListener("click", async () => {
  const btn = $("#btn-scheduler-cycle");
  btn.disabled = true;
  try {
    await api("/api/scheduler/cycle", { method: "POST" });
    toast("Цикл scheduler выполнен");
  } catch (err) {
    toast(err.message, true);
  } finally {
    btn.disabled = false;
  }
});

loadStatus();
syncProjects();
