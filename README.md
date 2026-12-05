# BoardPilot

**Your exams. Your plan. Your future.**

BoardPilot is a lightweight, privacy-first examination management and adaptive preparation platform designed for senior secondary students (Grades 11–12, with CBSE Class XII presets).

## Problem Statement

Board examinations require students to juggle theory exam dates, practicals, admit cards, pre-boards, and syllabus completion simultaneously. Standard countdown apps only show how much time is left—they do not help students decide what to study today.

BoardPilot answers three core questions:
1. **How much time remains until my examinations?**
2. **How much of my syllabus have I completed?**
3. **What should I study today?**

## Implemented Features

- **Examination Management & Live Countdown Engine**: Add, edit, and delete exams; view chronological schedules; live days/hours/minutes countdowns using a single shared timer; non-negative handling for today/tomorrow/completed exams.
- **CBSE Class XII Presets**: One-click subject presets with preconfigured chapter lists (editable), plus custom subject creation.
- **Adaptive Today Study Engine**: Rule-based daily study planner factoring in days remaining, pending chapters, overdue deadlines, subject difficulty (`Easy: 1.0`, `Medium: 1.25`, `Hard: 1.5`), and available daily study minutes.
- **Smart Warnings**: Dynamic alerts for exams < 48 hours apart, overdue chapters, exams within 7 days with pending chapters, and workload exceeding available study pace.
- **Readiness Dashboard**: Subject-wise and overall syllabus completion percentages (clearly noted as syllabus completion, not predicted marks).
- **Academic Calendar & `.ics` Export**: Chronological timeline of exams, practicals, pre-boards, admit cards, and result dates with native `.ics` calendar export.
- **Focus Timer**: Built-in 25m study / 5m break Pomodoro timer.
- **Onboarding & Demo Mode**: Quick setup wizard with optional demo data.

## Technology Stack

- HTML5 (Semantic elements, native `<dialog>`)
- CSS3 (Custom properties, CSS Grid, Flexbox, responsive breakpoints)
- Vanilla JavaScript (ES6+, zero external runtime dependencies)
- Browser `localStorage` (`boardpilot_state_v1`)

## System Architecture

`app.js` is structured into three logical layers with unidirectional data flow:
- **Data Access Layer**: `localStorage` read/write, schema validation, and in-memory fallback.
- **Business Logic Layer**: Countdown calculations, progress metrics, rule-based Today planner, smart warnings, and `.ics` generation.
- **Presentation Layer**: Safe DOM rendering (`textContent` / `createElement`) across 6 SPA views (`Overview`, `Examinations`, `Preparation`, `Today`, `Calendar`, `Settings`).

## Study Planning Algorithm

```text
Priority = (Pending Chapters / max(1, Days Remaining)) × Difficulty Weight × Overdue Weight
```

Overdue chapters are prioritised first, followed by earliest target completion dates, allocated within the user's configured daily study minutes.

## Privacy & Security

- **Local-only**: All data stays in your browser's `localStorage`. No accounts, analytics, or external API calls.
- **XSS-safe**: All user-provided strings are rendered via `textContent`, never unsanitised `innerHTML`.
- **Full control**: Includes a one-click **Reset All Data** option in Settings. Note that clearing browser storage will remove saved data.

## Local Usage

1. Clone or download the repository.
2. Open `index.html` directly in any modern web browser. No build step or server required.

## GitHub Pages Deployment

1. Push the repository to GitHub (`main` branch, root directory).
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, and click **Save**.
4. Your app will be live at `https://<username>.github.io/<repo-name>/`.

## Known Limitations

- Data is stored per-browser and per-device (no cloud sync).
- Official CBSE examination dates are not bundled; students enter their own dates or use Demo Mode.

## Manual Testing Checklist

- [ ] Open `index.html` in a browser and verify zero console errors.
- [ ] Complete or skip onboarding, or load Demo Mode.
- [ ] Add, edit, and delete an examination; verify live countdowns.
- [ ] Toggle chapter completion and verify subject/overall progress and Today plan update.
- [ ] Export `.ics` calendar file and verify it opens in a calendar app.
- [ ] Refresh the page and confirm data persists.
- [ ] Test responsive layout at 360px, 768px, 1024px, and 1440px.
