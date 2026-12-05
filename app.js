/* ==========================================================================
   BoardPilot — Client-Side Application Logic
   Architecture: Data Access Layer | Business Logic Layer | Presentation Layer
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'boardpilot_state_v1';
  const SCHEMA_VERSION = 1;

  // ------------------------------------------------------------------------
  // 1. CBSE CLASS XII PRESETS
  // ------------------------------------------------------------------------
  const CBSE_PRESETS = [
    {
      name: 'Physics',
      color: '#8B5CF6',
      difficulty: 'Hard',
      chapters: [
        'Electric Charges and Fields',
        'Electrostatic Potential and Capacitance',
        'Current Electricity',
        'Moving Charges and Magnetism',
        'Electromagnetic Induction',
        'Ray Optics and Optical Instruments',
        'Semiconductor Electronics'
      ]
    },
    {
      name: 'Chemistry',
      color: '#22D3EE',
      difficulty: 'Hard',
      chapters: [
        'Solutions',
        'Electrochemistry',
        'Chemical Kinetics',
        'd and f Block Elements',
        'Coordination Compounds',
        'Aldehydes, Ketones and Carboxylic Acids',
        'Biomolecules'
      ]
    },
    {
      name: 'Mathematics',
      color: '#F59E0B',
      difficulty: 'Hard',
      chapters: [
        'Relations and Functions',
        'Matrices and Determinants',
        'Continuity and Differentiability',
        'Applications of Derivatives',
        'Integrals',
        'Differential Equations',
        'Vector Algebra and 3D Geometry',
        'Probability'
      ]
    },
    {
      name: 'English Core',
      color: '#22C55E',
      difficulty: 'Easy',
      chapters: [
        'Flamingo: Prose',
        'Flamingo: Poetry',
        'Vistas: Supplementary Reader',
        'Reading Comprehension Practice',
        'Creative Writing Skills'
      ]
    },
    {
      name: 'Informatics Practices',
      color: '#EC4899',
      difficulty: 'Medium',
      chapters: [
        'Data Handling using Pandas',
        'Data Visualization with Matplotlib',
        'Database Query using SQL',
        'Computer Networks',
        'Societal Impacts'
      ]
    },
    {
      name: 'Computer Science',
      color: '#6366F1',
      difficulty: 'Medium',
      chapters: [
        'Python Revision & Functions',
        'File Handling & CSV',
        'Data Structures (Stack)',
        'Computer Networks',
        'Database Management & SQL'
      ]
    },
    {
      name: 'Biology',
      color: '#10B981',
      difficulty: 'Medium',
      chapters: [
        'Sexual Reproduction in Flowering Plants',
        'Human Reproduction',
        'Principles of Inheritance and Variation',
        'Molecular Basis of Inheritance',
        'Biotechnology: Principles and Processes'
      ]
    },
    {
      name: 'Accountancy',
      color: '#F97316',
      difficulty: 'Hard',
      chapters: [
        'Accounting for Partnership Firms',
        'Reconstitution of Partnership',
        'Accounting for Share Capital',
        'Analysis of Financial Statements',
        'Cash Flow Statement'
      ]
    },
    {
      name: 'Business Studies',
      color: '#14B8A6',
      difficulty: 'Medium',
      chapters: [
        'Nature and Significance of Management',
        'Principles of Management',
        'Planning and Organising',
        'Financial Management',
        'Marketing Management'
      ]
    },
    {
      name: 'Economics',
      color: '#EAB308',
      difficulty: 'Medium',
      chapters: [
        'National Income and Related Aggregates',
        'Money and Banking',
        'Determination of Income and Employment',
        'Government Budget and the Economy',
        'Indian Economic Development'
      ]
    },
    { name: 'History', color: '#A855F7', difficulty: 'Medium', chapters: ['Bricks, Beads and Bones', 'Kings, Farmers and Towns', 'Bhakti-Sufi Traditions', 'Mahatma Gandhi and the Nationalist Movement'] },
    { name: 'Political Science', color: '#3B82F6', difficulty: 'Medium', chapters: ['The End of Bipolarity', 'Contemporary Centres of Power', 'Challenges of Nation Building', 'Politics of Planned Development'] },
    { name: 'Geography', color: '#06B6D4', difficulty: 'Medium', chapters: ['Human Geography Nature and Scope', 'The World Population', 'Human Settlements', 'Planning and Sustainable Development'] },
    { name: 'Psychology', color: '#F43F5E', difficulty: 'Easy', chapters: ['Variations in Psychological Attributes', 'Self and Personality', 'Meeting Life Challenges', 'Psychological Disorders'] }
  ];

  // ------------------------------------------------------------------------
  // 2. DATA ACCESS LAYER
  // ------------------------------------------------------------------------
  let storageAvailable = true;
  let activeView = 'overview';
  let chapterFilter = 'all';

  function createDefaultState() {
    return {
      schemaVersion: SCHEMA_VERSION,
      preferences: {
        studentName: '',
        board: 'CBSE',
        studentClass: 'Class XII',
        stream: 'Science',
        dailyStudyMinutes: 180,
        onboardingCompleted: false
      },
      subjects: [],
      examinations: [],
      chapters: [],
      events: [],
      xp: 0
    };
  }

  function validateState(data) {
    if (!data || typeof data !== 'object') return null;
    const base = createDefaultState();
    const prefs = data.preferences && typeof data.preferences === 'object' ? data.preferences : {};
    return {
      schemaVersion: SCHEMA_VERSION,
      preferences: {
        studentName: typeof prefs.studentName === 'string' ? prefs.studentName.trim().slice(0, 40) : '',
        board: typeof prefs.board === 'string' ? prefs.board : base.preferences.board,
        studentClass: typeof prefs.studentClass === 'string' ? prefs.studentClass : base.preferences.studentClass,
        stream: typeof prefs.stream === 'string' ? prefs.stream : base.preferences.stream,
        dailyStudyMinutes: clampNumber(Number(prefs.dailyStudyMinutes) || 180, 15, 720),
        onboardingCompleted: Boolean(prefs.onboardingCompleted)
      },
      subjects: Array.isArray(data.subjects) ? data.subjects.filter(s => s && s.id && s.name) : [],
      examinations: Array.isArray(data.examinations) ? data.examinations.filter(e => e && e.id && e.subjectId && e.date) : [],
      chapters: Array.isArray(data.chapters) ? data.chapters.filter(c => c && c.id && c.subjectId && c.name) : [],
      events: Array.isArray(data.events) ? data.events.filter(ev => ev && ev.id && ev.title && ev.date) : [],
      xp: typeof data.xp === 'number' && data.xp >= 0 ? data.xp : 0
    };
  }

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return validateState(parsed) || createDefaultState();
    } catch (err) {
      storageAvailable = false;
      const banner = document.getElementById('storage-warning');
      if (banner) banner.classList.remove('hidden');
      return createDefaultState();
    }
  }

  function saveState() {
    if (!storageAvailable) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      storageAvailable = false;
      const banner = document.getElementById('storage-warning');
      if (banner) banner.classList.remove('hidden');
    }
  }

  let state = loadState();

  // ------------------------------------------------------------------------
  // 3. UTILITIES & VALIDATION
  // ------------------------------------------------------------------------
  function generateId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function clampNumber(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function addDaysISO(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function parseLocalDateTime(dateStr, timeStr = '00:00') {
    if (!dateStr || typeof dateStr !== 'string') return null;
    const parts = dateStr.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
    const timeParts = (timeStr || '00:00').split(':').map(Number);
    const hours = Number.isNaN(timeParts[0]) ? 0 : timeParts[0];
    const mins = Number.isNaN(timeParts[1]) ? 0 : timeParts[1];
    const dt = new Date(parts[0], parts[1] - 1, parts[2], hours, mins, 0, 0);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }

  function formatDisplayDate(dateStr) {
    const dt = parseLocalDateTime(dateStr, '00:00');
    if (!dt) return 'Invalid date';
    return dt.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  }

  function clearElement(el) {
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = createEl('div', `toast toast-${type}`);
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('width', '16');
    icon.setAttribute('height', '16');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('fill', 'none');
    icon.setAttribute('stroke', 'currentColor');
    icon.setAttribute('stroke-width', '2');
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = type === 'success'
      ? '<polyline points="20 6 9 17 4 12"/>'
      : '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>';
    toast.appendChild(icon);
    toast.appendChild(createEl('span', '', message));
    container.appendChild(toast);
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 3500);
  }

  // ------------------------------------------------------------------------
  // 4. BUSINESS LOGIC LAYER
  // ------------------------------------------------------------------------
  function calculateCountdown(dateStr, timeStr) {
    const target = parseLocalDateTime(dateStr, timeStr || '10:30');
    if (!target) {
      return { valid: false, completed: false, days: 0, hours: 0, minutes: 0, totalMs: 0, label: 'Invalid Date' };
    }
    const now = new Date();
    const diffMs = target.getTime() - now.getTime();
    if (diffMs <= 0) {
      return { valid: true, completed: true, days: 0, hours: 0, minutes: 0, totalMs: 0, label: 'Completed' };
    }
    const totalMinutes = Math.floor(diffMs / 60000);
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;

    let label = `${days}d ${hours}h ${minutes}m`;
    if (days === 0) label = `Today • ${hours}h ${minutes}m`;
    else if (days === 1) label = `Tomorrow • ${hours}h ${minutes}m`;

    return { valid: true, completed: false, days, hours, minutes, totalMs: diffMs, label };
  }

  function getSortedExaminations() {
    return [...state.examinations].sort((a, b) => {
      const da = parseLocalDateTime(a.date, a.time || '10:30');
      const db = parseLocalDateTime(b.date, b.time || '10:30');
      return (da ? da.getTime() : 0) - (db ? db.getTime() : 0);
    });
  }

  function getUpcomingExaminations() {
    return getSortedExaminations().filter(ex => !calculateCountdown(ex.date, ex.time).completed);
  }

  function getSubjectById(id) {
    return state.subjects.find(s => s.id === id) || null;
  }

  function getSubjectProgress(subjectId) {
    const list = state.chapters.filter(c => c.subjectId === subjectId);
    const total = list.length;
    const completed = list.filter(c => c.completed).length;
    const today = getTodayISO();
    const overdue = list.filter(c => !c.completed && c.targetDate && c.targetDate < today).length;
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, completed, pending: total - completed, overdue, percentage };
  }

  function getOverallProgress() {
    const total = state.chapters.length;
    const completed = state.chapters.filter(c => c.completed).length;
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, completed, pending: total - completed, percentage };
  }

  function generateTodayPlan() {
    const todayISO = getTodayISO();
    const availableMinutes = state.preferences.dailyStudyMinutes || 180;
    const difficultyWeights = { Easy: 1.0, Medium: 1.25, Hard: 1.5 };
    const upcomingExams = getUpcomingExaminations();

    const pendingChapters = state.chapters.filter(c => !c.completed);
    if (pendingChapters.length === 0) {
      return { tasks: [], allocatedMinutes: 0, availableMinutes, allCompleted: state.chapters.length > 0, insufficientTime: false };
    }

    const subjectScores = new Map();
    state.subjects.forEach(subj => {
      const subjPending = pendingChapters.filter(c => c.subjectId === subj.id);
      if (subjPending.length === 0) return;

      const exam = upcomingExams.find(e => e.subjectId === subj.id);
      let daysRemaining = 30;
      if (exam) {
        const cd = calculateCountdown(exam.date, exam.time);
        daysRemaining = Math.max(1, cd.days);
      } else {
        const earliestTarget = subjPending
          .map(c => c.targetDate)
          .filter(Boolean)
          .sort()[0];
        if (earliestTarget) {
          const dt = parseLocalDateTime(earliestTarget, '23:59');
          if (dt) {
            daysRemaining = Math.max(1, Math.ceil((dt.getTime() - Date.now()) / 86400000));
          }
        }
      }

      const hasOverdue = subjPending.some(c => c.targetDate && c.targetDate < todayISO);
      const diffWeight = difficultyWeights[subj.difficulty] || 1.25;
      const overdueWeight = hasOverdue ? 1.5 : 1.0;
      const priorityScore = (subjPending.length / Math.max(1, daysRemaining)) * diffWeight * overdueWeight;

      subjectScores.set(subj.id, { score: priorityScore, exam, daysRemaining, hasOverdue });
    });

    const candidateTasks = pendingChapters.map(ch => {
      const subj = getSubjectById(ch.subjectId);
      const meta = subjectScores.get(ch.subjectId) || { score: 1, exam: null, daysRemaining: 30, hasOverdue: false };
      const isOverdue = Boolean(ch.targetDate && ch.targetDate < todayISO);
      const estimatedMinutes = subj && subj.difficulty === 'Hard' ? 60 : subj && subj.difficulty === 'Medium' ? 45 : 30;

      let reason = `Scheduled for ${subj ? subj.name : 'subject'} preparation.`;
      if (isOverdue && meta.exam) {
        reason = `Prioritised because your ${subj.name} exam is in ${meta.daysRemaining} day(s) and this chapter is overdue.`;
      } else if (isOverdue) {
        reason = `Overdue target date (${formatDisplayDate(ch.targetDate)}). Recommended to clear backlog.`;
      } else if (meta.exam) {
        reason = `${subj.name} examination in ${meta.daysRemaining} day(s) (${subj.difficulty} difficulty).`;
      }

      return {
        chapter: ch,
        subject: subj,
        isOverdue,
        estimatedMinutes,
        sortScore: meta.score + (isOverdue ? 5 : 0),
        reason,
        priorityLabel: meta.score >= 1.5 || isOverdue ? 'High' : meta.score >= 0.7 ? 'Medium' : 'Normal'
      };
    });

    candidateTasks.sort((a, b) => {
      if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
      if (b.sortScore !== a.sortScore) return b.sortScore - a.sortScore;
      return (a.chapter.targetDate || '9999-12-31').localeCompare(b.chapter.targetDate || '9999-12-31');
    });

    const selected = [];
    let allocated = 0;
    for (const task of candidateTasks) {
      if (allocated + task.estimatedMinutes <= availableMinutes) {
        selected.push(task);
        allocated += task.estimatedMinutes;
      }
    }

    const totalPendingMinutes = candidateTasks.reduce((sum, t) => sum + t.estimatedMinutes, 0);
    return {
      tasks: selected,
      allocatedMinutes: allocated,
      availableMinutes,
      totalPendingMinutes,
      allCompleted: false,
      insufficientTime: selected.length === 0 && candidateTasks.length > 0
    };
  }

  function generateWarnings() {
    const warnings = [];
    const upcoming = getUpcomingExaminations();
    const todayISO = getTodayISO();

    // 1. Examination proximity (< 48 hours apart)
    for (let i = 0; i < upcoming.length - 1; i++) {
      const d1 = parseLocalDateTime(upcoming[i].date, upcoming[i].time || '10:30');
      const d2 = parseLocalDateTime(upcoming[i + 1].date, upcoming[i + 1].time || '10:30');
      if (d1 && d2) {
        const diffHours = (d2.getTime() - d1.getTime()) / 3600000;
        if (diffHours < 48) {
          const s1 = getSubjectById(upcoming[i].subjectId)?.name || 'Exam 1';
          const s2 = getSubjectById(upcoming[i + 1].subjectId)?.name || 'Exam 2';
          warnings.push({
            level: 'critical',
            text: `${s1} and ${s2} are less than 48 hours apart (${Math.round(diffHours)}h). Plan revision in advance.`
          });
        }
      }
    }

    // 2. Overdue chapters
    const overdueCount = state.chapters.filter(c => !c.completed && c.targetDate && c.targetDate < todayISO).length;
    if (overdueCount > 0) {
      warnings.push({
        level: 'warning',
        text: `You have ${overdueCount} overdue chapter${overdueCount > 1 ? 's' : ''}. Check the Today view to tackle them first.`
      });
    }

    // 3. Upcoming exam within 7 days with pending preparation
    upcoming.forEach(ex => {
      const cd = calculateCountdown(ex.date, ex.time);
      if (cd.days <= 7) {
        const prog = getSubjectProgress(ex.subjectId);
        const subjName = getSubjectById(ex.subjectId)?.name || 'Subject';
        if (prog.pending > 0) {
          warnings.push({
            level: 'critical',
            text: `${subjName} exam is in ${cd.days} day(s) with ${prog.pending} pending chapter(s).`
          });
        }
      }
    });

    // 4. Workload warning
    const plan = generateTodayPlan();
    if (upcoming.length > 0 && plan.totalPendingMinutes > 0) {
      const nearest = calculateCountdown(upcoming[0].date, upcoming[0].time);
      const totalAvailableBeforeNext = Math.max(1, nearest.days) * state.preferences.dailyStudyMinutes;
      if (plan.totalPendingMinutes > totalAvailableBeforeNext * 1.5) {
        warnings.push({
          level: 'warning',
          text: `Estimated remaining syllabus (~${Math.round(plan.totalPendingMinutes / 60)}h) exceeds your current daily pace before the next exam. Consider increasing daily study time or prioritising key chapters.`
        });
      }
    }

    return warnings;
  }

  // ------------------------------------------------------------------------
  // 5. DEMO DATA & PRESETS
  // ------------------------------------------------------------------------
  function addPresetSubjects(selectedNames) {
    selectedNames.forEach(name => {
      const exists = state.subjects.some(s => s.name.toLowerCase() === name.toLowerCase());
      if (exists) return;
      const preset = CBSE_PRESETS.find(p => p.name === name);
      if (!preset) return;
      const subjId = generateId('subj');
      state.subjects.push({
        id: subjId,
        name: preset.name,
        color: preset.color,
        difficulty: preset.difficulty
      });
      preset.chapters.forEach((chName, idx) => {
        state.chapters.push({
          id: generateId('chap'),
          subjectId: subjId,
          name: chName,
          targetDate: addDaysISO(5 + idx * 3),
          completed: false,
          completedDate: null
        });
      });
    });
    saveState();
  }

  function loadDemoData() {
    state = createDefaultState();
    state.preferences.onboardingCompleted = true;
    state.preferences.dailyStudyMinutes = 180;

    addPresetSubjects(['Physics', 'Chemistry', 'Mathematics', 'English Core']);

    const phys = state.subjects.find(s => s.name === 'Physics');
    const chem = state.subjects.find(s => s.name === 'Chemistry');
    const math = state.subjects.find(s => s.name === 'Mathematics');
    const eng = state.subjects.find(s => s.name === 'English Core');

    if (phys && chem && math && eng) {
      state.examinations.push(
        { id: generateId('exam'), subjectId: eng.id, date: addDaysISO(6), time: '10:30', notes: 'Demo date — CBSE Class XII' },
        { id: generateId('exam'), subjectId: phys.id, date: addDaysISO(10), time: '10:30', notes: 'Demo date — CBSE Class XII' },
        { id: generateId('exam'), subjectId: chem.id, date: addDaysISO(11), time: '10:30', notes: 'Demo date — <48h gap demo' },
        { id: generateId('exam'), subjectId: math.id, date: addDaysISO(16), time: '10:30', notes: 'Demo date — CBSE Class XII' }
      );

      // Mark a few chapters completed and one overdue for realistic demo
      const physChapters = state.chapters.filter(c => c.subjectId === phys.id);
      if (physChapters[0]) { physChapters[0].completed = true; physChapters[0].completedDate = getTodayISO(); state.xp += 25; }
      if (physChapters[1]) { physChapters[1].targetDate = addDaysISO(-2); }
      const engChapters = state.chapters.filter(c => c.subjectId === eng.id);
      if (engChapters[0]) { engChapters[0].completed = true; engChapters[0].completedDate = getTodayISO(); state.xp += 25; }
      if (engChapters[1]) { engChapters[1].completed = true; engChapters[1].completedDate = getTodayISO(); state.xp += 25; }
    }

    state.events.push(
      { id: generateId('evt'), title: 'Physics Practical Examination', category: 'Practical Examination', date: addDaysISO(3), time: '09:00', notes: 'Demo event' },
      { id: generateId('evt'), title: 'Admit Card Release', category: 'Admit Card Release', date: addDaysISO(2), time: '', notes: 'Collect from school' }
    );

    saveState();
    renderAll();
    showToast('Demo data loaded.', 'info');
  }

  // ------------------------------------------------------------------------
  // 6. ICS CALENDAR EXPORT (Optional Feature)
  // ------------------------------------------------------------------------
  function escapeICS(text) {
    return String(text || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  }

  function formatICSDate(dateStr, timeStr) {
    const dt = parseLocalDateTime(dateStr, timeStr || '09:00');
    if (!dt) return '';
    const pad = n => String(n).padStart(2, '0');
    return `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`;
  }

  function exportCalendarICS() {
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//BoardPilot//Academic Schedule//EN'
    ];

    state.examinations.forEach(ex => {
      const subj = getSubjectById(ex.subjectId)?.name || 'Examination';
      const start = formatICSDate(ex.date, ex.time || '10:30');
      if (!start) return;
      lines.push('BEGIN:VEVENT');
      lines.push(`UID:${ex.id}@boardpilot`);
      lines.push(`DTSTART:${start}`);
      lines.push(`SUMMARY:${escapeICS(subj + ' Board Examination')}`);
      if (ex.notes) lines.push(`DESCRIPTION:${escapeICS(ex.notes)}`);
      lines.push('END:VEVENT');
    });

    state.events.forEach(ev => {
      const start = formatICSDate(ev.date, ev.time || '09:00');
      if (!start) return;
      lines.push('BEGIN:VEVENT');
      lines.push(`UID:${ev.id}@boardpilot`);
      lines.push(`DTSTART:${start}`);
      lines.push(`SUMMARY:${escapeICS(ev.title + ' (' + ev.category + ')')}`);
      if (ev.notes) lines.push(`DESCRIPTION:${escapeICS(ev.notes)}`);
      lines.push('END:VEVENT');
    });

    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'boardpilot-schedule.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // ------------------------------------------------------------------------
  // 7. FOCUS TIMER (Optional Feature)
  // ------------------------------------------------------------------------
  const timerState = {
    mode: 'study', // 'study' | 'break'
    secondsLeft: 25 * 60,
    running: false,
    intervalId: null
  };

  function updateTimerUI() {
    const display = document.getElementById('timer-display');
    const badge = document.getElementById('timer-mode-badge');
    const btn = document.getElementById('timer-toggle-btn');
    if (!display || !badge || !btn) return;
    const m = String(Math.floor(timerState.secondsLeft / 60)).padStart(2, '0');
    const s = String(timerState.secondsLeft % 60).padStart(2, '0');
    display.textContent = `${m}:${s}`;
    badge.textContent = timerState.mode === 'study' ? '25m Study' : '5m Break';
    btn.textContent = timerState.running ? 'Pause' : 'Start';
  }

  function toggleTimer() {
    if (timerState.running) {
      clearInterval(timerState.intervalId);
      timerState.running = false;
      updateTimerUI();
      return;
    }
    timerState.running = true;
    timerState.intervalId = setInterval(() => {
      if (timerState.secondsLeft > 0) {
        timerState.secondsLeft -= 1;
      } else {
        timerState.mode = timerState.mode === 'study' ? 'break' : 'study';
        timerState.secondsLeft = timerState.mode === 'study' ? 25 * 60 : 5 * 60;
        clearInterval(timerState.intervalId);
        timerState.running = false;
      }
      updateTimerUI();
    }, 1000);
    updateTimerUI();
  }

  function resetTimer() {
    clearInterval(timerState.intervalId);
    timerState.running = false;
    timerState.mode = 'study';
    timerState.secondsLeft = 25 * 60;
    updateTimerUI();
  }

  // ------------------------------------------------------------------------
  // 8. PRESENTATION LAYER — RENDERING
  // ------------------------------------------------------------------------
  function switchView(viewName) {
    activeView = viewName;
    const titles = {
      overview: 'Overview',
      examinations: 'Examinations',
      preparation: 'Preparation',
      today: 'Today',
      calendar: 'Calendar',
      settings: 'Settings'
    };
    document.getElementById('view-title').textContent = titles[viewName] || 'BoardPilot';

    document.querySelectorAll('.view').forEach(sec => {
      const isTarget = sec.id === `view-${viewName}`;
      sec.hidden = !isTarget;
      sec.classList.toggle('active', isTarget);
    });

    document.querySelectorAll('[data-view]').forEach(btn => {
      const isCurrent = btn.getAttribute('data-view') === viewName;
      btn.classList.toggle('active', isCurrent);
      if (isCurrent) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
  }

  function renderOverview() {
    const upcoming = getUpcomingExaminations();
    const overall = getOverallProgress();
    const warnings = generateWarnings();
    const plan = generateTodayPlan();

    // Next exam hero
    const nextContainer = document.getElementById('next-exam-content');
    const nextDateLabel = document.getElementById('next-exam-date-label');
    clearElement(nextContainer);

    if (upcoming.length === 0) {
      nextDateLabel.textContent = '';
      nextContainer.appendChild(createEl('p', 'muted', 'No upcoming examinations scheduled. Add your board exam dates in Examinations.'));
    } else {
      const next = upcoming[0];
      const subj = getSubjectById(next.subjectId);
      const cd = calculateCountdown(next.date, next.time);
      nextDateLabel.textContent = `${formatDisplayDate(next.date)} • ${next.time || '10:30'}`;

      nextContainer.appendChild(createEl('h3', '', subj ? subj.name : 'Examination'));
      const digits = createEl('div', 'countdown-digits');
      digits.setAttribute('data-countdown-date', next.date);
      digits.setAttribute('data-countdown-time', next.time || '10:30');

      [['days', cd.days, 'Days'], ['hours', cd.hours, 'Hours'], ['minutes', cd.minutes, 'Mins']].forEach(([key, val, lbl]) => {
        const unit = createEl('div', 'countdown-unit');
        const num = createEl('span', 'num', String(val));
        num.setAttribute('data-unit', key);
        unit.appendChild(num);
        unit.appendChild(createEl('span', 'lbl', lbl));
        digits.appendChild(unit);
      });
      nextContainer.appendChild(digits);
    }

    // Stats
    document.getElementById('overall-progress-badge').textContent = `${overall.percentage}%`;
    document.getElementById('overall-progress-value').textContent = `${overall.percentage}%`;
    document.getElementById('overall-progress-bar').style.width = `${overall.percentage}%`;
    document.getElementById('overall-chapters-count').textContent = `${overall.completed} of ${overall.total} chapters completed`;
    document.getElementById('upcoming-exams-count').textContent = String(upcoming.length);
    document.getElementById('pending-chapters-count').textContent = `${overall.pending} pending chapters`;

    // Today preview
    const todayList = document.getElementById('overview-today-list');
    clearElement(todayList);
    if (plan.allCompleted) {
      todayList.appendChild(createEl('p', 'badge badge-success', 'All chapters completed! Focus on sample papers & revision.'));
    } else if (plan.tasks.length === 0) {
      todayList.appendChild(createEl('p', 'muted', 'Add subjects and chapters in Preparation to generate your daily study plan.'));
    } else {
      plan.tasks.slice(0, 3).forEach(t => {
        const row = createEl('div', 'list-item');
        const left = createEl('div');
        left.appendChild(createEl('strong', '', `${t.subject ? t.subject.name : ''}: ${t.chapter.name}`));
        left.appendChild(createEl('div', 'muted', `~${t.estimatedMinutes} mins (est.) • ${t.reason}`));
        row.appendChild(left);
        row.appendChild(createEl('span', `badge ${t.priorityLabel === 'High' ? 'badge-error' : 'badge-purple'}`, t.priorityLabel));
        todayList.appendChild(row);
      });
    }

    // Warnings
    const warnList = document.getElementById('overview-warnings-list');
    clearElement(warnList);
    if (warnings.length === 0) {
      warnList.appendChild(createEl('p', 'muted', 'No urgent warnings. Keep up your steady pace!'));
    } else {
      warnings.forEach(w => {
        warnList.appendChild(createEl('div', `warning-item ${w.level === 'critical' ? 'critical' : ''}`, w.text));
      });
    }

    // Subject Readiness
    const subjList = document.getElementById('overview-subjects-list');
    clearElement(subjList);
    if (state.subjects.length === 0) {
      subjList.appendChild(createEl('p', 'muted', 'No subjects added yet.'));
    } else {
      state.subjects.forEach(s => {
        const prog = getSubjectProgress(s.id);
        const item = createEl('div');
        const top = createEl('div', 'card-header');
        top.style.marginBottom = '0.35rem';
        top.appendChild(createEl('span', '', s.name));
        top.appendChild(createEl('span', 'muted', `${prog.percentage}% (${prog.completed}/${prog.total})`));
        const track = createEl('div', 'progress-track');
        const fill = createEl('div', 'progress-fill');
        fill.style.width = `${prog.percentage}%`;
        track.appendChild(fill);
        item.appendChild(top);
        item.appendChild(track);
        subjList.appendChild(item);
      });
    }

    // Upcoming events
    const evtList = document.getElementById('overview-events-list');
    clearElement(evtList);
    const todayISO = getTodayISO();
    const upcomingEvents = [...state.events]
      .filter(e => e.date >= todayISO)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 4);

    if (upcomingEvents.length === 0) {
      evtList.appendChild(createEl('p', 'muted', 'No upcoming academic events.'));
    } else {
      upcomingEvents.forEach(ev => {
        const row = createEl('div', 'list-item');
        const left = createEl('div');
        left.appendChild(createEl('strong', '', ev.title));
        left.appendChild(createEl('div', 'muted', `${formatDisplayDate(ev.date)}${ev.time ? ' • ' + ev.time : ''}`));
        row.appendChild(left);
        row.appendChild(createEl('span', 'badge badge-cyan', ev.category));
        evtList.appendChild(row);
      });
    }
  }

  function renderExaminations() {
    const container = document.getElementById('exams-list');
    clearElement(container);
    const sorted = getSortedExaminations();

    if (sorted.length === 0) {
      container.appendChild(createEl('p', 'muted', 'No examinations added yet. Click "+ Add examination" to schedule your board exams.'));
      return;
    }

    sorted.forEach(ex => {
      const subj = getSubjectById(ex.subjectId);
      const cd = calculateCountdown(ex.date, ex.time);
      const row = createEl('article', 'exam-row');

      const left = createEl('div', 'exam-row-left');
      left.appendChild(createEl('div', 'exam-row-title', subj ? subj.name : 'Unknown Subject'));

      const meta = createEl('div', 'exam-row-meta');
      const clockSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      clockSvg.setAttribute('width', '14');
      clockSvg.setAttribute('height', '14');
      clockSvg.setAttribute('viewBox', '0 0 24 24');
      clockSvg.setAttribute('fill', 'none');
      clockSvg.setAttribute('stroke', 'currentColor');
      clockSvg.setAttribute('stroke-width', '2');
      clockSvg.setAttribute('aria-hidden', 'true');
      clockSvg.innerHTML = '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>';
      meta.appendChild(clockSvg);
      meta.appendChild(createEl('span', '', `${formatDisplayDate(ex.date)} · ${ex.time || '10:30'}`));
      if (ex.notes && /demo|sample/i.test(ex.notes)) {
        meta.appendChild(createEl('span', 'exam-sample-badge', 'Sample'));
      }
      left.appendChild(meta);

      if (cd.completed) {
        left.appendChild(createEl('span', 'badge badge-success mt-sm', 'Completed'));
      } else {
        const tiles = createEl('div', 'exam-tiles');
        tiles.setAttribute('data-exam-tiles', ex.id);
        [['days', cd.days, 'DAYS'], ['hours', cd.hours, 'HOURS'], ['minutes', cd.minutes, 'MINS']].forEach(([unit, val, lbl]) => {
          const tile = createEl('div', 'exam-tile');
          const num = createEl('span', 'num', String(val));
          num.setAttribute('data-unit', unit);
          tile.appendChild(num);
          tile.appendChild(createEl('span', 'lbl', lbl));
          tiles.appendChild(tile);
        });
        left.appendChild(tiles);
      }

      const actions = createEl('div', 'exam-row-actions');
      const editBtn = createEl('button', 'btn btn-sm btn-secondary', 'Edit');
      editBtn.type = 'button';
      editBtn.addEventListener('click', () => openExamDialog(ex));

      const delBtn = createEl('button', 'btn btn-sm btn-danger', 'Delete');
      delBtn.type = 'button';
      delBtn.addEventListener('click', () => {
        if (window.confirm(`Delete ${subj ? subj.name : 'this'} examination?`)) {
          state.examinations = state.examinations.filter(item => item.id !== ex.id);
          saveState();
          renderAll();
          showToast('Examination deleted.', 'info');
        }
      });

      actions.appendChild(editBtn);
      actions.appendChild(delBtn);
      row.appendChild(left);
      row.appendChild(actions);
      container.appendChild(row);
    });
  }

  function renderPreparation() {
    const grid = document.getElementById('preparation-subjects-grid');
    clearElement(grid);

    if (state.subjects.length === 0) {
      grid.appendChild(createEl('p', 'muted', 'No subjects yet. Add a subject or load CBSE Class XII presets in Settings.'));
      return;
    }

    const todayISO = getTodayISO();

    state.subjects.forEach(subj => {
      const prog = getSubjectProgress(subj.id);
      const card = createEl('article', 'card');

      const header = createEl('div', 'card-header');
      header.appendChild(createEl('h3', '', subj.name));
      header.appendChild(createEl('span', 'badge badge-purple', `${subj.difficulty} • ${prog.percentage}%`));
      card.appendChild(header);

      const track = createEl('div', 'progress-track mb-1');
      const fill = createEl('div', 'progress-fill');
      fill.style.width = `${prog.percentage}%`;
      track.appendChild(fill);
      card.appendChild(track);

      card.appendChild(createEl('p', 'muted', `${prog.completed} of ${prog.total} chapters completed${prog.overdue ? ` • ${prog.overdue} overdue` : ''}`));

      const chaptersList = createEl('div', 'stack-list mt-1');
      let chapters = state.chapters.filter(c => c.subjectId === subj.id);
      if (chapterFilter === 'pending') chapters = chapters.filter(c => !c.completed);
      else if (chapterFilter === 'completed') chapters = chapters.filter(c => c.completed);
      else if (chapterFilter === 'overdue') chapters = chapters.filter(c => !c.completed && c.targetDate && c.targetDate < todayISO);

      if (chapters.length === 0) {
        chaptersList.appendChild(createEl('p', 'muted', 'No chapters match this filter.'));
      } else {
        chapters.forEach(ch => {
          const row = createEl('div', 'chapter-row');
          const left = createEl('label', 'chapter-left');
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.checked = ch.completed;
          cb.addEventListener('change', () => {
            ch.completed = cb.checked;
            ch.completedDate = cb.checked ? getTodayISO() : null;
            state.xp = Math.max(0, (state.xp || 0) + (cb.checked ? 25 : -25));
            saveState();
            renderAll();
            const namePrefix = state.preferences.studentName ? `Nice work, ${state.preferences.studentName}! ` : '';
            showToast(
              cb.checked ? `${namePrefix}Task "${ch.name}" marked completed! +25 XP` : `Task "${ch.name}" marked pending.`,
              cb.checked ? 'success' : 'info'
            );
          });

          const isOverdue = !ch.completed && ch.targetDate && ch.targetDate < todayISO;
          const title = createEl('span', `chapter-title ${ch.completed ? 'completed' : ''}`, ch.name);
          left.appendChild(cb);
          left.appendChild(title);
          row.appendChild(left);

          const right = createEl('div', 'toolbar-actions');
          if (isOverdue) right.appendChild(createEl('span', 'badge badge-error', 'Overdue'));
          else if (ch.targetDate) right.appendChild(createEl('span', 'muted', ch.targetDate));

          const editBtn = createEl('button', 'btn btn-ghost btn-sm', 'Edit');
          editBtn.type = 'button';
          editBtn.addEventListener('click', () => openChapterDialog(ch));

          const delBtn = createEl('button', 'btn btn-ghost btn-sm', '×');
          delBtn.type = 'button';
          delBtn.setAttribute('aria-label', `Delete ${ch.name}`);
          delBtn.addEventListener('click', () => {
            if (window.confirm(`Delete chapter "${ch.name}"?`)) {
              state.chapters = state.chapters.filter(item => item.id !== ch.id);
              saveState();
              renderAll();
            }
          });

          right.appendChild(editBtn);
          right.appendChild(delBtn);
          row.appendChild(right);
          chaptersList.appendChild(row);
        });
      }

      card.appendChild(chaptersList);
      grid.appendChild(card);
    });
  }

  function renderToday() {
    document.getElementById('today-minutes-input').value = state.preferences.dailyStudyMinutes;
    const plan = generateTodayPlan();
    const banner = document.getElementById('today-summary-banner');
    const list = document.getElementById('today-tasks-list');
    clearElement(banner);
    clearElement(list);

    if (plan.allCompleted) {
      banner.appendChild(createEl('strong', '', 'Syllabus Complete!'));
      banner.appendChild(createEl('p', 'muted', 'All tracked chapters are marked completed. Use your daily study time for full-length sample papers and revision.'));
      return;
    }

    if (plan.tasks.length === 0) {
      banner.appendChild(createEl('strong', '', 'No tasks scheduled'));
      banner.appendChild(createEl('p', 'muted', plan.insufficientTime
        ? 'Your available daily study time is too short for the minimum 30-minute task block. Increase daily minutes above.'
        : 'Add subjects and chapters in Preparation to generate your adaptive plan.'));
      return;
    }

    banner.appendChild(createEl('strong', '', `Allocated ${plan.allocatedMinutes} of ${plan.availableMinutes} daily minutes`));
    banner.appendChild(createEl('p', 'muted', 'Durations are estimates. Remember to take a 5-minute break every 25–45 minutes.'));

    plan.tasks.forEach(t => {
      const row = createEl('div', 'list-item');
      const left = createEl('label', 'chapter-left');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = t.chapter.completed;
      cb.addEventListener('change', () => {
        t.chapter.completed = cb.checked;
        t.chapter.completedDate = cb.checked ? getTodayISO() : null;
        state.xp = Math.max(0, (state.xp || 0) + (cb.checked ? 25 : -25));
        saveState();
        renderAll();
        const namePrefix = state.preferences.studentName ? `Nice work, ${state.preferences.studentName}! ` : '';
        showToast(
          cb.checked ? `${namePrefix}Task "${t.chapter.name}" marked completed! +25 XP` : `Task "${t.chapter.name}" marked pending.`,
          cb.checked ? 'success' : 'info'
        );
      });

      const info = createEl('div');
      info.appendChild(createEl('strong', '', `${t.subject ? t.subject.name : ''} — ${t.chapter.name}`));
      info.appendChild(createEl('div', 'muted', `${t.reason} • Est. ${t.estimatedMinutes} mins`));
      left.appendChild(cb);
      left.appendChild(info);

      row.appendChild(left);
      row.appendChild(createEl('span', `badge ${t.priorityLabel === 'High' ? 'badge-error' : 'badge-purple'}`, t.priorityLabel));
      list.appendChild(row);
    });
  }

  function renderCalendar() {
    const timeline = document.getElementById('calendar-timeline');
    clearElement(timeline);

    const combined = [
      ...state.examinations.map(ex => ({
        kind: 'exam',
        id: ex.id,
        date: ex.date,
        time: ex.time || '10:30',
        title: `${getSubjectById(ex.subjectId)?.name || 'Subject'} Board Examination`,
        category: 'Board Exam',
        notes: ex.notes,
        raw: ex
      })),
      ...state.events.map(ev => ({
        kind: 'event',
        id: ev.id,
        date: ev.date,
        time: ev.time || '',
        title: ev.title,
        category: ev.category,
        notes: ev.notes,
        raw: ev
      }))
    ].sort((a, b) => a.date.localeCompare(b.date));

    if (combined.length === 0) {
      timeline.appendChild(createEl('p', 'muted', 'No examinations or academic events scheduled yet.'));
      return;
    }

    combined.forEach(item => {
      const row = createEl('div', 'list-item');
      const left = createEl('div');
      left.appendChild(createEl('strong', '', item.title));
      left.appendChild(createEl('div', 'muted', `${formatDisplayDate(item.date)}${item.time ? ' • ' + item.time : ''}${item.notes ? ' — ' + item.notes : ''}`));

      const right = createEl('div', 'toolbar-actions');
      right.appendChild(createEl('span', `badge ${item.kind === 'exam' ? 'badge-purple' : 'badge-cyan'}`, item.category));

      if (item.kind === 'event') {
        const editBtn = createEl('button', 'btn btn-sm btn-secondary', 'Edit');
        editBtn.type = 'button';
        editBtn.addEventListener('click', () => openEventDialog(item.raw));

        const delBtn = createEl('button', 'btn btn-sm btn-danger', 'Delete');
        delBtn.type = 'button';
        delBtn.addEventListener('click', () => {
          if (window.confirm(`Delete event "${item.title}"?`)) {
            state.events = state.events.filter(e => e.id !== item.id);
            saveState();
            renderAll();
          }
        });
        right.appendChild(editBtn);
        right.appendChild(delBtn);
      }

      row.appendChild(left);
      row.appendChild(right);
      timeline.appendChild(row);
    });
  }

  function renderSettings() {
    document.getElementById('setting-name').value = state.preferences.studentName || '';
    document.getElementById('setting-board').value = state.preferences.board;
    document.getElementById('setting-class').value = state.preferences.studentClass;
    document.getElementById('setting-stream').value = state.preferences.stream;
    document.getElementById('setting-daily-minutes').value = state.preferences.dailyStudyMinutes;
  }

  function renderAll() {
    const xpEl = document.getElementById('xp-value');
    if (xpEl) xpEl.textContent = `${state.xp || 0} XP`;
    const subEl = document.getElementById('view-subtitle');
    if (subEl) {
      subEl.textContent = state.preferences.studentName
        ? `Welcome back, ${state.preferences.studentName} • Your exams. Your plan. Your future.`
        : 'Your exams. Your plan. Your future.';
    }
    renderOverview();
    renderExaminations();
    renderPreparation();
    renderToday();
    renderCalendar();
    renderSettings();
  }

  // Single shared countdown updater (updates only countdown DOM nodes)
  function startSharedCountdownTicker() {
    setInterval(() => {
      const heroDigits = document.querySelector('[data-countdown-date]');
      if (heroDigits) {
        const cd = calculateCountdown(heroDigits.getAttribute('data-countdown-date'), heroDigits.getAttribute('data-countdown-time'));
        const dEl = heroDigits.querySelector('[data-unit="days"]');
        const hEl = heroDigits.querySelector('[data-unit="hours"]');
        const mEl = heroDigits.querySelector('[data-unit="minutes"]');
        if (dEl) dEl.textContent = String(cd.days);
        if (hEl) hEl.textContent = String(cd.hours);
        if (mEl) mEl.textContent = String(cd.minutes);
      }

      document.querySelectorAll('[data-exam-tiles]').forEach(tiles => {
        const exId = tiles.getAttribute('data-exam-tiles');
        const ex = state.examinations.find(e => e.id === exId);
        if (ex) {
          const cd = calculateCountdown(ex.date, ex.time);
          const dEl = tiles.querySelector('[data-unit="days"]');
          const hEl = tiles.querySelector('[data-unit="hours"]');
          const mEl = tiles.querySelector('[data-unit="minutes"]');
          if (dEl) dEl.textContent = String(cd.days);
          if (hEl) hEl.textContent = String(cd.hours);
          if (mEl) mEl.textContent = String(cd.minutes);
        }
      });
    }, 30000);
  }

  // ------------------------------------------------------------------------
  // 9. DIALOGS & EVENT HANDLERS
  // ------------------------------------------------------------------------
  function populateSubjectSelect(selectEl, selectedId) {
    clearElement(selectEl);
    state.subjects.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = s.name;
      if (s.id === selectedId) opt.selected = true;
      selectEl.appendChild(opt);
    });
  }

  function openExamDialog(exam = null) {
    if (state.subjects.length === 0) {
      window.alert('Please add at least one subject first (in Preparation or Settings -> CBSE Presets).');
      return;
    }
    document.getElementById('exam-dialog-title').textContent = exam ? 'Edit Examination' : 'Add Examination';
    document.getElementById('exam-id').value = exam ? exam.id : '';
    populateSubjectSelect(document.getElementById('exam-subject'), exam ? exam.subjectId : state.subjects[0].id);
    document.getElementById('exam-date').value = exam ? exam.date : addDaysISO(14);
    document.getElementById('exam-time').value = exam ? (exam.time || '10:30') : '10:30';
    document.getElementById('exam-notes').value = exam ? (exam.notes || '') : '';
    document.getElementById('exam-form-error').textContent = '';
    document.getElementById('exam-dialog').showModal();
  }

  function openChapterDialog(chapter = null) {
    if (state.subjects.length === 0) {
      window.alert('Please add a subject first.');
      return;
    }
    document.getElementById('chapter-dialog-title').textContent = chapter ? 'Edit Chapter' : 'Add Chapter';
    document.getElementById('chapter-id').value = chapter ? chapter.id : '';
    populateSubjectSelect(document.getElementById('chapter-subject'), chapter ? chapter.subjectId : state.subjects[0].id);
    document.getElementById('chapter-name').value = chapter ? chapter.name : '';
    document.getElementById('chapter-target-date').value = chapter ? (chapter.targetDate || addDaysISO(7)) : addDaysISO(7);
    document.getElementById('chapter-form-error').textContent = '';
    document.getElementById('chapter-dialog').showModal();
  }

  function openEventDialog(ev = null) {
    document.getElementById('event-dialog-title').textContent = ev ? 'Edit Academic Event' : 'Add Academic Event';
    document.getElementById('event-id').value = ev ? ev.id : '';
    document.getElementById('event-title').value = ev ? ev.title : '';
    document.getElementById('event-category').value = ev ? ev.category : 'Practical Examination';
    document.getElementById('event-date').value = ev ? ev.date : addDaysISO(5);
    document.getElementById('event-time').value = ev ? (ev.time || '') : '';
    document.getElementById('event-notes').value = ev ? (ev.notes || '') : '';
    document.getElementById('event-form-error').textContent = '';
    document.getElementById('event-dialog').showModal();
  }

  function renderPresetCheckboxes(containerEl) {
    clearElement(containerEl);
    CBSE_PRESETS.forEach(p => {
      const label = createEl('label', 'preset-chip');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.value = p.name;
      label.appendChild(cb);
      label.appendChild(createEl('span', '', p.name));
      containerEl.appendChild(label);
    });
  }

  function bindEvents() {
    // Navigation
    document.querySelectorAll('[data-view]').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.getAttribute('data-view')));
    });
    document.querySelectorAll('[data-nav-jump]').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.getAttribute('data-nav-jump')));
    });

    // Close dialogs
    document.querySelectorAll('[data-close-dialog]').forEach(btn => {
      btn.addEventListener('click', () => {
        const dlg = document.getElementById(btn.getAttribute('data-close-dialog'));
        if (dlg) dlg.close();
      });
    });

    // Focus timer
    document.getElementById('timer-toggle-btn').addEventListener('click', toggleTimer);
    document.getElementById('timer-reset-btn').addEventListener('click', resetTimer);

    // Demo buttons
    document.getElementById('open-demo-btn').addEventListener('click', loadDemoData);
    document.getElementById('load-demo-settings-btn').addEventListener('click', loadDemoData);

    // Chapter filters
    document.querySelectorAll('[data-chapter-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        chapterFilter = btn.getAttribute('data-chapter-filter');
        document.querySelectorAll('[data-chapter-filter]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderPreparation();
      });
    });

    // Today minutes live update
    document.getElementById('today-minutes-input').addEventListener('change', e => {
      state.preferences.dailyStudyMinutes = clampNumber(Number(e.target.value) || 180, 15, 720);
      saveState();
      renderAll();
    });

    // Add buttons
    document.getElementById('add-exam-btn').addEventListener('click', () => openExamDialog());
    document.getElementById('add-subject-btn').addEventListener('click', () => {
      document.getElementById('subject-name').value = '';
      document.getElementById('subject-form-error').textContent = '';
      document.getElementById('subject-dialog').showModal();
    });
    document.getElementById('add-chapter-btn').addEventListener('click', () => openChapterDialog());
    document.getElementById('add-event-btn').addEventListener('click', () => openEventDialog());
    document.getElementById('export-ics-btn').addEventListener('click', exportCalendarICS);

    // Presets modal
    document.getElementById('open-presets-btn').addEventListener('click', () => {
      renderPresetCheckboxes(document.getElementById('presets-checkboxes'));
      document.getElementById('presets-dialog').showModal();
    });

    document.getElementById('presets-form').addEventListener('submit', e => {
      e.preventDefault();
      const selected = Array.from(document.querySelectorAll('#presets-checkboxes input:checked')).map(cb => cb.value);
      addPresetSubjects(selected);
      document.getElementById('presets-dialog').close();
      renderAll();
    });

    // Exam form submit
    document.getElementById('exam-form').addEventListener('submit', e => {
      e.preventDefault();
      const id = document.getElementById('exam-id').value;
      const subjectId = document.getElementById('exam-subject').value;
      const date = document.getElementById('exam-date').value;
      const time = document.getElementById('exam-time').value;
      const notes = document.getElementById('exam-notes').value.trim();

      if (!subjectId || !parseLocalDateTime(date, time)) {
        document.getElementById('exam-form-error').textContent = 'Please provide a valid subject, date, and time.';
        return;
      }
      const duplicate = state.examinations.some(ex => ex.subjectId === subjectId && ex.date === date && ex.id !== id);
      if (duplicate) {
        document.getElementById('exam-form-error').textContent = 'An examination for this subject on this date already exists.';
        return;
      }

      if (id) {
        const existing = state.examinations.find(ex => ex.id === id);
        if (existing) Object.assign(existing, { subjectId, date, time, notes });
      } else {
        state.examinations.push({ id: generateId('exam'), subjectId, date, time, notes });
      }
      saveState();
      document.getElementById('exam-dialog').close();
      renderAll();
    });

    // Subject form submit
    document.getElementById('subject-form').addEventListener('submit', e => {
      e.preventDefault();
      const name = document.getElementById('subject-name').value.trim();
      const difficulty = document.getElementById('subject-difficulty').value;
      const color = document.getElementById('subject-color').value;
      if (!name) {
        document.getElementById('subject-form-error').textContent = 'Subject name is required.';
        return;
      }
      if (state.subjects.some(s => s.name.toLowerCase() === name.toLowerCase())) {
        document.getElementById('subject-form-error').textContent = 'This subject already exists.';
        return;
      }
      state.subjects.push({ id: generateId('subj'), name, difficulty, color });
      saveState();
      document.getElementById('subject-dialog').close();
      renderAll();
    });

    // Chapter form submit
    document.getElementById('chapter-form').addEventListener('submit', e => {
      e.preventDefault();
      const id = document.getElementById('chapter-id').value;
      const subjectId = document.getElementById('chapter-subject').value;
      const name = document.getElementById('chapter-name').value.trim();
      const targetDate = document.getElementById('chapter-target-date').value;
      if (!subjectId || !name || !targetDate) {
        document.getElementById('chapter-form-error').textContent = 'All fields are required.';
        return;
      }
      if (id) {
        const existing = state.chapters.find(c => c.id === id);
        if (existing) Object.assign(existing, { subjectId, name, targetDate });
      } else {
        state.chapters.push({ id: generateId('chap'), subjectId, name, targetDate, completed: false, completedDate: null });
      }
      saveState();
      document.getElementById('chapter-dialog').close();
      renderAll();
    });

    // Event form submit
    document.getElementById('event-form').addEventListener('submit', e => {
      e.preventDefault();
      const id = document.getElementById('event-id').value;
      const title = document.getElementById('event-title').value.trim();
      const category = document.getElementById('event-category').value;
      const date = document.getElementById('event-date').value;
      const time = document.getElementById('event-time').value;
      const notes = document.getElementById('event-notes').value.trim();
      if (!title || !date) {
        document.getElementById('event-form-error').textContent = 'Title and date are required.';
        return;
      }
      if (id) {
        const existing = state.events.find(ev => ev.id === id);
        if (existing) Object.assign(existing, { title, category, date, time, notes });
      } else {
        state.events.push({ id: generateId('evt'), title, category, date, time, notes });
      }
      saveState();
      document.getElementById('event-dialog').close();
      renderAll();
    });

    // Settings form
    document.getElementById('settings-form').addEventListener('submit', e => {
      e.preventDefault();
      state.preferences.studentName = document.getElementById('setting-name').value.trim().slice(0, 40);
      state.preferences.board = document.getElementById('setting-board').value;
      state.preferences.studentClass = document.getElementById('setting-class').value;
      state.preferences.stream = document.getElementById('setting-stream').value;
      state.preferences.dailyStudyMinutes = clampNumber(Number(document.getElementById('setting-daily-minutes').value) || 180, 15, 720);
      saveState();
      renderAll();
      showToast('Preferences saved.', 'success');
    });

    // Reset data
    document.getElementById('reset-data-btn').addEventListener('click', () => {
      if (window.confirm('Reset all BoardPilot data? This will permanently clear your local schedule.')) {
        state = createDefaultState();
        state.preferences.onboardingCompleted = true;
        saveState();
        renderAll();
      }
    });

    // Onboarding
    document.getElementById('onboard-skip-btn').addEventListener('click', () => {
      state.preferences.onboardingCompleted = true;
      saveState();
      document.getElementById('onboarding-dialog').close();
    });
    document.getElementById('onboard-demo-btn').addEventListener('click', () => {
      const enteredName = document.getElementById('onboard-name').value.trim().slice(0, 40);
      loadDemoData();
      if (enteredName) {
        state.preferences.studentName = enteredName;
        saveState();
        renderAll();
      }
      document.getElementById('onboarding-dialog').close();
    });
    document.getElementById('onboarding-form').addEventListener('submit', e => {
      e.preventDefault();
      state.preferences.studentName = document.getElementById('onboard-name').value.trim().slice(0, 40);
      state.preferences.board = document.getElementById('onboard-board').value;
      state.preferences.studentClass = document.getElementById('onboard-class').value;
      state.preferences.dailyStudyMinutes = clampNumber(Number(document.getElementById('onboard-minutes').value) || 180, 15, 720);
      state.preferences.onboardingCompleted = true;
      const selected = Array.from(document.querySelectorAll('#onboard-presets input:checked')).map(cb => cb.value);
      addPresetSubjects(selected);
      saveState();
      document.getElementById('onboarding-dialog').close();
      renderAll();
      showToast(
        state.preferences.studentName
          ? `Welcome aboard, ${state.preferences.studentName}! Your subjects are saved.`
          : 'Your subjects are saved.',
        'success'
      );
    });
  }

  // ------------------------------------------------------------------------
  // 10. INITIALISATION
  // ------------------------------------------------------------------------
  function init() {
    bindEvents();
    updateTimerUI();
    renderAll();
    startSharedCountdownTicker();

    if (!state.preferences.onboardingCompleted && state.subjects.length === 0) {
      renderPresetCheckboxes(document.getElementById('onboard-presets'));
      document.getElementById('onboarding-dialog').showModal();
    } else {
      const warnings = generateWarnings();
      if (warnings.length > 0) {
        showToast(warnings[0].text, 'warning');
      }
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
