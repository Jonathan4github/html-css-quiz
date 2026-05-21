# HTML & CSS Test App — Legacy Computer Institute

A self-contained quiz app built with **only HTML, CSS and JavaScript** — no
frameworks, no build step, no server. Made to test beginner students on
everything in the HTML & CSS course.

## What it does

- Asks for the **student's name** before starting.
- Pulls a **random subset** (10 / 20 / 40 / 60 / 100 / or all 200) from a bank
  of **200 questions**.
- Each question has **4 options, 1 correct + 3 wrong**. Option order is
  **shuffled** every attempt, so the answer is never in a fixed spot.
- **Timed**: 45 seconds per question (a 40-question test = 30 minutes). When the
  time runs out, the test auto-submits.
- **Back / Next** buttons to move between questions; you can change answers
  before submitting.
- After **Submit**, the student sees their **score, grade, time used, and a
  full review** of every question with the correct answers.
- Every result is **saved automatically** (see "Where results go" below).

## Topics covered

HTML: structure, basic tags, lists, tables, links, elements, attributes,
headings, class & id, forms, video & audio.
CSS: intro & syntax, selectors, the 3 ways to add CSS (external / internal /
inline), background, color, border, the box model (margin, padding, height,
width), text & font, link pseudo-classes, position, and flexbox.

## How to run

No installation needed. Just open the file in a browser:

```
Open index.html  →  double-click it, or right-click → Open with → your browser
```

(If you want a local web server instead: `python3 -m http.server` inside this
folder, then visit http://localhost:8000)

## Where results go (the "dummy JSON")

A static HTML/CSS/JS page **cannot write to a file on your disk** — browsers
block that for security. So results are stored in two ways:

1. **Automatically in the browser** under `localStorage` (key
   `htmlCssQuizResults`). This is the live JSON store — it survives page
   reloads. The Start screen shows recent results, and you can clear them.

2. **Downloadable JSON files** so you can keep them:
   - On the result screen, **"Download result (JSON)"** saves that single
     student's result as `result_<name>.json`.
   - To export **all** saved results at once, open the browser console
     (F12 → Console) and run:
     ```js
     exportAllResults()
     ```
     This downloads `results.json` containing every attempt. Save it over
     `data/results.json` (or anywhere you like) to keep a class record.

`data/results.json` in this folder is a **sample** showing the exact shape of a
saved result, so you know what the exported file looks like.

## Admin view (see all results)

Students only ever see **their own** result. To view **everyone's** results,
open the separate admin page:

```
Open admin.html  →  enter the passcode
```

Default passcode is `admin123` — change `ADMIN_PASSCODE` at the top of
`js/admin.js`. The admin dashboard has two tabs:

- **📊 Results** — a searchable table of every attempt (name, score, %, grade,
  time, date), an expandable per-question review, summary stats (count,
  average, top scorer), and **Export JSON / Export CSV / Clear all** buttons.
- **📖 Answer Key** — every question in the bank with the **correct option
  marked** and a short **explanation** of why. Filter by topic or search the
  question text. Useful for teaching, marking, or revising.

> The passcode lives in the browser, so it only keeps casual students out — it
> is **not real security**. A determined student could read `localStorage` in
> DevTools. For true protection you need a backend (e.g. Node/Express or PHP)
> that stores results server-side. Say the word and I'll add one.

## Files

```
html-css-quiz/
├── index.html        # the test (start / quiz / result screens)
├── admin.html        # admin route: passcode-gated, shows ALL results
├── css/style.css     # all styling
├── js/questions.js   # the 200+ question bank
├── js/app.js         # quiz logic, timer, scoring, storage
├── js/admin.js       # admin dashboard logic
├── data/results.json # sample of a saved result
└── README.md
```

## Result JSON shape

```json
{
  "name": "Jane Doe",
  "score": 34,
  "total": 40,
  "correct": 34,
  "wrong": 4,
  "unanswered": 2,
  "percentage": 85,
  "grade": "B",
  "timeUsedSeconds": 1120,
  "timedOut": false,
  "date": "2026-05-21T09:30:00.000Z",
  "answers": [ { "question": "...", "yourAnswer": "...", "correctAnswer": "...", "status": "correct" } ]
}
```
