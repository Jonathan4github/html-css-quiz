/* ============================================================
   ADMIN DASHBOARD
   - Simple passcode gate (client-side only — see note below)
   - Reads ALL results from the same localStorage array
   - Table view, search, summary stats, expandable review
   - Export to JSON / CSV, clear all

   NOTE: This passcode lives in the browser, so it only keeps
   casual students out. It is NOT real security. For true
   protection you need a backend that stores results server-side.
   ============================================================ */

"use strict";

const ADMIN_PASSCODE = "admin123"; // ← change this
const STORAGE_KEY = "htmlCssQuizResults"; // must match app.js

const $ = (id) => document.getElementById(id);

/* ---------- Data ---------- */
function loadResults() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str == null ? "" : String(str);
  return div.innerHTML;
}

function formatTime(totalSec) {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/* ---------- Summary stats ---------- */
function renderStats(results) {
  $("stat-count").textContent = results.length;
  if (results.length === 0) {
    $("stat-avg").textContent = "0%";
    $("stat-top").textContent = "—";
    return;
  }
  const avg = Math.round(
    results.reduce((sum, r) => sum + r.percentage, 0) / results.length
  );
  $("stat-avg").textContent = `${avg}%`;
  const top = results.reduce((a, b) => (b.percentage > a.percentage ? b : a));
  $("stat-top").textContent = `${top.name} (${top.percentage}%)`;
}

/* ---------- Table ---------- */
function renderTable(filter = "") {
  const all = loadResults();
  const results = filter
    ? all.filter((r) => r.name.toLowerCase().includes(filter.toLowerCase()))
    : all;

  renderStats(all);

  const body = $("results-body");
  body.innerHTML = "";
  $("empty-msg").classList.toggle("hidden", all.length !== 0);

  results.forEach((r, i) => {
    const tr = document.createElement("tr");
    tr.className = "result-row";
    const when = new Date(r.date).toLocaleString();
    tr.innerHTML = `
      <td>${i + 1}</td>
      <td>${escapeHtml(r.name)}</td>
      <td>${r.score}/${r.total}</td>
      <td><span class="pct ${pctClass(r.percentage)}">${r.percentage}%</span></td>
      <td>${escapeHtml(r.grade)}${r.timedOut ? " ⏱" : ""}</td>
      <td>${formatTime(r.timeUsedSeconds)}</td>
      <td>${when}</td>
      <td><button class="btn btn-ghost tiny toggle-review">Review</button></td>
    `;
    const reviewRow = document.createElement("tr");
    reviewRow.className = "review-row hidden";
    reviewRow.innerHTML = `<td colspan="8">${buildReview(r)}</td>`;

    tr.querySelector(".toggle-review").addEventListener("click", () => {
      reviewRow.classList.toggle("hidden");
    });

    body.appendChild(tr);
    body.appendChild(reviewRow);
  });
}

function pctClass(p) {
  if (p >= 70) return "good";
  if (p >= 50) return "mid";
  return "bad";
}

function buildReview(r) {
  if (!r.answers || r.answers.length === 0) return "<em>No detail saved.</em>";
  const rows = r.answers
    .map((a) => {
      const yours =
        a.status === "unanswered"
          ? "<em>(not answered)</em>"
          : escapeHtml(a.yourAnswer);
      const mark =
        a.status === "correct" ? "✅" : a.status === "wrong" ? "❌" : "⬜";
      return `<li>${mark} <strong>${escapeHtml(a.question)}</strong><br>
        Answer given: ${yours}
        ${a.status !== "correct" ? `<br><span class="r-correct">Correct: ${escapeHtml(a.correctAnswer)}</span>` : ""}
      </li>`;
    })
    .join("");
  return `<ul class="admin-review">${rows}</ul>`;
}

/* ---------- Export ---------- */
function download(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportCsv(results) {
  const headers = [
    "name",
    "score",
    "total",
    "percentage",
    "grade",
    "correct",
    "wrong",
    "unanswered",
    "timeUsedSeconds",
    "timedOut",
    "date",
  ];
  const escape = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [headers.join(",")];
  results.forEach((r) => {
    lines.push(headers.map((h) => escape(r[h])).join(","));
  });
  return lines.join("\n");
}

/* ============================================================
   ANSWER KEY (study mode) — all questions, correct answer + explanation
   ============================================================ */
function buildTopicFilter() {
  const select = $("ak-topic");
  const topics = [...new Set(QUESTION_BANK.map((q) => q.topic))];
  select.innerHTML =
    `<option value="">All topics (${QUESTION_BANK.length})</option>` +
    topics
      .map((t) => {
        const n = QUESTION_BANK.filter((q) => q.topic === t).length;
        return `<option value="${escapeHtml(t)}">${escapeHtml(t)} (${n})</option>`;
      })
      .join("");
}

function renderAnswerKey(topic = "", search = "") {
  const list = $("answer-key");
  const term = search.toLowerCase();

  const filtered = QUESTION_BANK.filter((q) => {
    const matchTopic = !topic || q.topic === topic;
    const matchSearch = !term || q.q.toLowerCase().includes(term);
    return matchTopic && matchSearch;
  });

  $("ak-count").textContent = filtered.length;
  const letters = ["A", "B", "C", "D"];

  list.innerHTML = filtered
    .map((q) => {
      const opts = q.options
        .map((opt, i) => {
          const correct = i === q.answer;
          // 'is-answer' marks the correct option but is only highlighted
          // once the item is revealed (see CSS).
          return `<li class="ak-opt ${correct ? "is-answer" : ""}">
            <span class="ak-letter">${letters[i]}</span>
            <span>${escapeHtml(opt)}</span>
            ${correct ? '<span class="ak-check">✓ correct</span>' : ""}
          </li>`;
        })
        .join("");
      const correctLetter = letters[q.answer];
      return `<li class="ak-item">
        <span class="ak-topic">${escapeHtml(q.topic)}</span>
        <p class="ak-question">${escapeHtml(q.q)}</p>
        <ul class="ak-options">${opts}</ul>
        <button class="btn btn-ghost tiny ak-toggle">Show answer ▾</button>
        <div class="ak-answer">
          <p class="ak-answer-line"><strong>Answer:</strong> ${correctLetter}. ${escapeHtml(q.options[q.answer])}</p>
          <p class="ak-explain"><strong>Why:</strong> ${escapeHtml(q.explain)}</p>
        </div>
      </li>`;
    })
    .join("");

  if (filtered.length === 0) {
    list.innerHTML = '<p class="muted">No questions match.</p>';
  }
}

/* ============================================================
   EVENT WIRING
   ============================================================ */
document.addEventListener("DOMContentLoaded", () => {
  // Login gate
  $("login-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if ($("passcode").value === ADMIN_PASSCODE) {
      $("login-screen").classList.remove("active");
      $("dashboard").classList.add("active");
      renderTable();
      buildTopicFilter();
      renderAnswerKey();
    } else {
      $("login-error").classList.remove("hidden");
    }
  });

  // Tab switching
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      tab.classList.add("active");
      $(`tab-${target}`).classList.add("active");
    });
  });

  // Answer Key filters
  $("ak-topic").addEventListener("change", () => {
    renderAnswerKey($("ak-topic").value, $("ak-search").value.trim());
  });
  $("ak-search").addEventListener("input", () => {
    renderAnswerKey($("ak-topic").value, $("ak-search").value.trim());
  });

  // Answer Key accordion (each "Show answer" reveals only its own answer)
  $("answer-key").addEventListener("click", (e) => {
    const btn = e.target.closest(".ak-toggle");
    if (!btn) return;
    const item = btn.closest(".ak-item");
    const open = item.classList.toggle("revealed");
    btn.textContent = open ? "Hide answer ▴" : "Show answer ▾";
  });

  // Search
  $("search-input").addEventListener("input", (e) => {
    renderTable(e.target.value.trim());
  });

  // Exports
  $("export-json").addEventListener("click", () => {
    download(
      JSON.stringify(loadResults(), null, 2),
      "results.json",
      "application/json"
    );
  });

  $("export-csv").addEventListener("click", () => {
    download(exportCsv(loadResults()), "results.csv", "text/csv");
  });

  // Clear
  $("clear-all").addEventListener("click", () => {
    if (confirm("Delete ALL saved results? This cannot be undone.")) {
      localStorage.removeItem(STORAGE_KEY);
      renderTable();
    }
  });
});
