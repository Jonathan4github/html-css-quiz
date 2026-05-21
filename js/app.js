/* ============================================================
   QUIZ APP LOGIC
   - Picks a random subset of questions from QUESTION_BANK
   - Shuffles option order so the answer isn't always first
   - Timed test (45 seconds per question)
   - Back / Next navigation
   - Saves every result to localStorage (the "dummy JSON store")
   - Lets you download results as a JSON file
   ============================================================ */

"use strict";

/* ---------- Config ---------- */
const SECONDS_PER_QUESTION = 45;
const STORAGE_KEY = "htmlCssQuizResults"; // results live here (acts as our JSON store)

/* ---------- State ---------- */
let questions = []; // the questions for THIS attempt
let answers = []; // user's selected option index per question (null = unanswered)
let current = 0; // current question index
let studentName = "";
let totalSeconds = 0;
let remaining = 0;
let timerId = null;
let startedAt = null;

/* ---------- Element shortcuts ---------- */
const $ = (id) => document.getElementById(id);

const screens = {
  start: $("start-screen"),
  quiz: $("quiz-screen"),
  result: $("result-screen"),
};

/* ---------- Helpers ---------- */

// Fisher–Yates shuffle (returns a new array)
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function formatTime(totalSec) {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function showScreen(name) {
  Object.values(screens).forEach((s) => s.classList.remove("active"));
  screens[name].classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- Build the attempt ---------- */
function buildQuiz(count) {
  // 1. pick `count` random questions from the bank
  const picked = shuffle(QUESTION_BANK).slice(0, count);

  // 2. for each, shuffle the options but remember the correct one
  questions = picked.map((item) => {
    const correctText = item.options[item.answer];
    const shuffledOptions = shuffle(item.options);
    return {
      topic: item.topic,
      q: item.q,
      options: shuffledOptions,
      correctIndex: shuffledOptions.indexOf(correctText),
      correctText,
    };
  });

  answers = new Array(questions.length).fill(null);
  current = 0;
}

/* ---------- Render current question ---------- */
function renderQuestion() {
  const total = questions.length;
  const item = questions[current];

  $("progress-badge").textContent = `Question ${current + 1} of ${total}`;
  $("topic-tag").textContent = item.topic;
  $("question-text").textContent = item.q;
  $("progress-fill").style.width = `${((current + 1) / total) * 100}%`;

  const list = $("options-list");
  list.innerHTML = "";
  const letters = ["A", "B", "C", "D"];

  item.options.forEach((opt, i) => {
    const li = document.createElement("li");
    li.className = "option" + (answers[current] === i ? " selected" : "");
    li.innerHTML = `<span class="letter">${letters[i]}</span><span>${escapeHtml(opt)}</span>`;
    li.addEventListener("click", () => {
      answers[current] = i;
      renderQuestion();
      updateAnsweredCount();
    });
    list.appendChild(li);
  });

  // Nav button states
  $("back-btn").disabled = current === 0;
  const isLast = current === total - 1;
  $("next-btn").classList.toggle("hidden", isLast);
  $("submit-btn").classList.toggle("hidden", !isLast);

  updateAnsweredCount();
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function updateAnsweredCount() {
  const done = answers.filter((a) => a !== null).length;
  $("answered-count").textContent = `${done} of ${questions.length} answered`;
}

/* ---------- Timer ---------- */
function startTimer() {
  remaining = totalSeconds;
  $("timer").textContent = formatTime(remaining);
  timerId = setInterval(() => {
    remaining--;
    $("timer").textContent = formatTime(remaining);
    if (remaining <= 30) $("timer").classList.add("warning");
    if (remaining <= 0) {
      clearInterval(timerId);
      finishQuiz(true); // auto-submit when time runs out
    }
  }, 1000);
}

/* ---------- Scoring & results ---------- */
function gradeFor(pct) {
  if (pct >= 90) return "A";
  if (pct >= 80) return "B";
  if (pct >= 70) return "C";
  if (pct >= 60) return "D";
  if (pct >= 50) return "E";
  return "F";
}

function finishQuiz(timedOut) {
  if (timerId) clearInterval(timerId);

  let correct = 0;
  let wrong = 0;
  let unanswered = 0;

  const detail = questions.map((item, i) => {
    const chosen = answers[i];
    let status;
    if (chosen === null) {
      unanswered++;
      status = "unanswered";
    } else if (chosen === item.correctIndex) {
      correct++;
      status = "correct";
    } else {
      wrong++;
      status = "wrong";
    }
    return {
      question: item.q,
      topic: item.topic,
      yourAnswer: chosen === null ? null : item.options[chosen],
      correctAnswer: item.correctText,
      status,
    };
  });

  const total = questions.length;
  const percent = Math.round((correct / total) * 100);
  const timeUsed = totalSeconds - Math.max(remaining, 0);

  const result = {
    name: studentName,
    score: correct,
    total,
    correct,
    wrong,
    unanswered,
    percentage: percent,
    grade: gradeFor(percent),
    timeUsedSeconds: timeUsed,
    timedOut: !!timedOut,
    date: new Date().toISOString(),
    answers: detail,
  };

  saveResult(result);
  renderResult(result);
  showScreen("result");
}

/* ---------- Persist to localStorage (our dummy JSON store) ---------- */
function loadResults() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveResult(result) {
  const all = loadResults();
  all.push(result);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all, null, 2));
}

/* ---------- Render result screen ---------- */
let lastResult = null;

function renderResult(r) {
  lastResult = r;
  $("score-percent").textContent = `${r.percentage}%`;
  $("result-name").textContent = r.name;
  $("result-score").textContent = `${r.score} / ${r.total}`;
  $("result-correct").textContent = r.correct;
  $("result-wrong").textContent = r.wrong;
  $("result-unanswered").textContent = r.unanswered;
  $("result-time").textContent = formatTime(r.timeUsedSeconds);
  $("result-grade").textContent = r.grade + (r.timedOut ? " (time up)" : "");

  // color the score circle by performance
  const circle = $("score-circle");
  const color =
    r.percentage >= 70 ? "#16a34a" : r.percentage >= 50 ? "#d97706" : "#dc2626";
  circle.style.background = color;

  // build the review list
  const list = $("review-list");
  list.innerHTML = "";
  r.answers.forEach((a) => {
    const li = document.createElement("li");
    li.className = "review-item";
    const yours =
      a.status === "unanswered"
        ? "<em>(not answered)</em>"
        : escapeHtml(a.yourAnswer);
    const yourClass = a.status === "correct" ? "r-correct" : "r-wrong";
    li.innerHTML = `
      <div class="r-question">${escapeHtml(a.question)}</div>
      <div class="r-line ${yourClass}">Your answer: ${yours}</div>
      ${
        a.status !== "correct"
          ? `<div class="r-line r-correct">Correct answer: ${escapeHtml(a.correctAnswer)}</div>`
          : ""
      }
    `;
    list.appendChild(li);
  });
}

/* ---------- Download results as JSON file ---------- */
function downloadJson(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/* ============================================================
   EVENT WIRING
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {
  // Start the test
  $("start-form").addEventListener("submit", (e) => {
    e.preventDefault();
    studentName = $("student-name").value.trim();
    if (!studentName) return;

    const count = Math.min(parseInt($("num-questions").value, 10), QUESTION_BANK.length);
    totalSeconds = count * SECONDS_PER_QUESTION;

    buildQuiz(count);
    renderQuestion();
    $("timer").classList.remove("warning");
    startTimer();
    showScreen("quiz");
  });

  // Navigation
  $("next-btn").addEventListener("click", () => {
    if (current < questions.length - 1) {
      current++;
      renderQuestion();
    }
  });

  $("back-btn").addEventListener("click", () => {
    if (current > 0) {
      current--;
      renderQuestion();
    }
  });

  // Submit
  $("submit-btn").addEventListener("click", () => {
    const done = answers.filter((a) => a !== null).length;
    if (done < questions.length) {
      const ok = confirm(
        `You have answered ${done} of ${questions.length} questions. Submit anyway?`
      );
      if (!ok) return;
    }
    finishQuiz(false);
  });

  // Download the most recent single result
  $("download-btn").addEventListener("click", () => {
    if (lastResult) {
      const safe = lastResult.name.replace(/[^a-z0-9]+/gi, "_").toLowerCase();
      downloadJson(lastResult, `result_${safe}.json`);
    }
  });

});

/* Expose a console helper so the teacher can export ALL results at once.
   In the browser console, type:  exportAllResults()  */
window.exportAllResults = function () {
  downloadJson(loadResults(), "results.json");
  return `Exported ${loadResults().length} result(s) to results.json`;
};
