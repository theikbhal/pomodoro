/* ====== Grove — Pomodoro App ======
 * Vanilla JS, single file. State is persisted in localStorage so the
 * site works on a static deploy (e.g. Vercel) with no backend.
 */

// ---------- Storage helpers ----------
const STORAGE_KEY = 'grove.v1';

const defaultState = () => ({
  level: 1,
  xp: 0,
  totalPomodoros: 0,
  streak: 0,
  lastActiveDate: null, // YYYY-MM-DD
  settings: {
    workMin: 45,
    breakMin: 15,
    sound: true,
    notify: false,
  },
  theme: 'forest',
  achievements: {
    first: false,
    ten: false,
    streak3: false,
    streak7: false,
    deep: false, // 4 in a day
    marathon: false, // 8 in a day
  },
  // sessions: { 'YYYY-MM-DD': [{startTs, endTs, phase, note, durationMin}] }
  sessions: {},
  // daily notes: { 'YYYY-MM-DD': 'text' }
  dailyNotes: {},
});

const ALL_ACHV = [
  { key: 'first', emoji: '🌱', label: 'First Sprout', test: (s) => s.totalPomodoros >= 1 },
  { key: 'ten', emoji: '🌳', label: '10 Pomodoros', test: (s) => s.totalPomodoros >= 10 },
  { key: 'streak3', emoji: '🔥', label: '3-day Streak', test: (s) => s.streak >= 3 },
  { key: 'streak7', emoji: '🌟', label: '7-day Streak', test: (s) => s.streak >= 7 },
  { key: 'deep', emoji: '🎯', label: 'Deep Work (4/day)', test: (s) => todayCount(s) >= 4 },
  { key: 'marathon', emoji: '🏆', label: 'Marathon (8/day)', test: (s) => todayCount(s) >= 8 },
];

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    return { ...defaultState(), ...JSON.parse(raw) };
  } catch (e) {
    return defaultState();
  }
}
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}
function todayCount(s) {
  const arr = s.sessions[todayKey()] || [];
  return arr.filter((x) => x.phase === 'work').length;
}

// ---------- App state ----------
let state = load();
let timer = {
  phase: 'work', // 'work' | 'break'
  remaining: state.settings.workMin * 60,
  total: state.settings.workMin * 60,
  running: false,
  intervalId: null,
  startedAt: null,
};

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const els = {
  body: document.body,
  brandEmoji: $('brand-emoji'),
  level: $('stat-level'),
  xp: $('stat-xp'),
  streak: $('stat-streak'),
  total: $('stat-total'),
  themeBtns: document.querySelectorAll('.theme-btn'),
  phaseBtns: document.querySelectorAll('.phase-btn'),
  ringFg: $('ring-fg'),
  timeDisplay: $('time-display'),
  phaseLabel: $('phase-label'),
  btnStart: $('btn-start'),
  btnPause: $('btn-pause'),
  btnReset: $('btn-reset'),
  btnSkip: $('btn-skip'),
  setWork: $('set-work'),
  setBreak: $('set-break'),
  setSound: $('set-sound'),
  setNotify: $('set-notify'),
  currentNote: $('current-note'),
  garden: $('garden'),
  gardenTitle: $('garden-title'),
  gardenCount: $('garden-count'),
  timeline: $('timeline'),
  timelineDate: $('timeline-date'),
  dailyNote: $('daily-note'),
  dailySaved: $('daily-saved'),
  achievements: $('achievements'),
  modal: $('modal-backdrop'),
  modalNote: $('modal-note'),
  modalSave: $('modal-save'),
  modalSkip: $('modal-skip'),
  modalTitle: $('modal-title'),
  chime: $('chime'),
};

// Theme decoration tokens
const THEME = {
  forest: { emoji: '🌲', plant: ['🌳', '🌲', '🌴', '🌿', '🍄'], title: 'Your Forest', word: 'trees' },
  ocean: { emoji: '🌊', plant: ['🐠', '🐟', '🐬', '🪸', '🐚'], title: 'Your Reef', word: 'creatures' },
  island: { emoji: '🏝️', plant: ['🌴', '🥥', '🌺', '🦀', '🐚'], title: 'Your Island', word: 'finds' },
};

// ---------- Rendering ----------
function fmt(secs) {
  const m = Math.floor(secs / 60).toString().padStart(2, '0');
  const s = (secs % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function renderStats() {
  els.level.textContent = state.level;
  els.xp.textContent = state.xp;
  els.streak.textContent = state.streak;
  els.total.textContent = state.totalPomodoros;
}

function renderTimer() {
  els.timeDisplay.textContent = fmt(timer.remaining);
  els.phaseLabel.textContent = timer.phase === 'work' ? 'Focus' : 'Break';
  // ring (circumference 2*pi*90 = ~565.48)
  const C = 565.48;
  const pct = timer.total > 0 ? timer.remaining / timer.total : 0;
  els.ringFg.style.strokeDashoffset = `${C * (1 - pct)}`;
  // page title
  document.title = timer.running
    ? `${fmt(timer.remaining)} • ${timer.phase === 'work' ? 'Focus' : 'Break'} — Grove`
    : 'Grove — Focus Pomodoro';
}

function renderTheme() {
  els.body.dataset.theme = state.theme;
  els.brandEmoji.textContent = THEME[state.theme].emoji;
  els.gardenTitle.textContent = THEME[state.theme].title;
  els.themeBtns.forEach((b) => b.classList.toggle('active', b.dataset.theme === state.theme));
  renderGarden();
}

function renderGarden() {
  const todays = (state.sessions[todayKey()] || []).filter((s) => s.phase === 'work');
  els.gardenCount.textContent = `${todays.length} ${THEME[state.theme].word} today`;
  if (todays.length === 0) {
    els.garden.innerHTML = '<div class="garden-empty">No plants yet — finish a pomodoro to grow your space 🌱</div>';
    return;
  }
  const plants = THEME[state.theme].plant;
  els.garden.innerHTML = todays
    .map((s, i) => `<span title="${escapeAttr(s.note || 'Pomodoro #' + (i + 1))}">${plants[i % plants.length]}</span>`)
    .join('');
}

function renderTimeline() {
  const today = state.sessions[todayKey()] || [];
  const prettyDate = new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  els.timelineDate.textContent = prettyDate;
  if (today.length === 0) {
    els.timeline.innerHTML = '<div class="timeline-empty">No sessions yet today. Plant your first 🌱</div>';
    return;
  }
  els.timeline.innerHTML = today
    .slice()
    .reverse()
    .map((s) => {
      const t = new Date(s.endTs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const cls = s.phase === 'break' ? 'timeline-row break' : 'timeline-row';
      const emoji = s.phase === 'break' ? '☕' : '🍅';
      return `<div class="${cls}">
        <div class="timeline-time">${t}</div>
        <div class="timeline-note">${emoji} ${escapeHtml(s.note || (s.phase === 'break' ? 'Break' : 'Focus session'))} <span class="muted">· ${s.durationMin}m</span></div>
      </div>`;
    })
    .join('');
}

function renderAchievements() {
  els.achievements.innerHTML = ALL_ACHV
    .map((a) => {
      const unlocked = state.achievements[a.key];
      return `<span class="achv ${unlocked ? '' : 'locked'}" title="${a.label}">${a.emoji} ${a.label}</span>`;
    })
    .join('');
}

function renderAll() {
  renderStats();
  renderTimer();
  renderTheme();
  renderTimeline();
  renderAchievements();
}

function escapeHtml(s) {
  return (s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function escapeAttr(s) {
  return escapeHtml(s).replace(/\n/g, ' ');
}

// ---------- Streak handling ----------
function bumpStreakIfNeeded() {
  const today = todayKey();
  if (state.lastActiveDate === today) return;
  if (!state.lastActiveDate) {
    state.streak = 1;
  } else {
    const prev = new Date(state.lastActiveDate);
    const diff = Math.round((new Date(today) - prev) / 86400000);
    state.streak = diff === 1 ? state.streak + 1 : 1;
  }
  state.lastActiveDate = today;
}

function checkAchievements() {
  let unlockedNew = [];
  for (const a of ALL_ACHV) {
    if (!state.achievements[a.key] && a.test(state)) {
      state.achievements[a.key] = true;
      unlockedNew.push(a);
    }
  }
  if (unlockedNew.length) {
    unlockedNew.forEach((a) => toast(`🎖️ Unlocked: ${a.emoji} ${a.label}`));
  }
}

// ---------- Toast ----------
function toast(msg, ms = 2400) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), ms);
}

// ---------- Timer engine ----------
function setPhase(phase) {
  timer.phase = phase;
  const mins = phase === 'work' ? state.settings.workMin : state.settings.breakMin;
  timer.total = mins * 60;
  timer.remaining = mins * 60;
  document.querySelectorAll('.phase-btn').forEach((b) => b.classList.toggle('active', b.dataset.phase === phase));
  renderTimer();
}

function startTimer() {
  if (timer.running) return;
  timer.running = true;
  timer.startedAt = Date.now();
  els.btnStart.disabled = true;
  els.btnPause.disabled = false;
  timer.intervalId = setInterval(tick, 1000);
}

function pauseTimer() {
  timer.running = false;
  els.btnStart.disabled = false;
  els.btnPause.disabled = true;
  clearInterval(timer.intervalId);
  els.btnStart.textContent = 'Resume';
}

function resetTimer() {
  pauseTimer();
  setPhase(timer.phase);
  els.btnStart.textContent = 'Start';
}

function tick() {
  timer.remaining = Math.max(0, timer.remaining - 1);
  renderTimer();
  if (timer.remaining === 0) finishPhase();
}

function finishPhase() {
  pauseTimer();
  els.btnStart.textContent = 'Start';
  // Play sound
  if (state.settings.sound) {
    try {
      els.chime.currentTime = 0;
      els.chime.play().catch(() => {});
    } catch (e) {}
  }
  // Browser notification
  if (state.settings.notify && 'Notification' in window && Notification.permission === 'granted') {
    new Notification(timer.phase === 'work' ? 'Focus complete 🎉' : 'Break over ☕', {
      body: timer.phase === 'work' ? 'Time for a break!' : 'Back to focus.',
    });
  }
  // Record + show modal for work phase
  if (timer.phase === 'work') {
    openCompletionModal();
  } else {
    recordSession({ note: 'Break', phase: 'break' });
    setPhase('work');
    toast('☕ Break done — back to focus');
  }
}

function skipPhase() {
  pauseTimer();
  if (timer.phase === 'work') {
    openCompletionModal();
  } else {
    setPhase('work');
    els.btnStart.textContent = 'Start';
  }
}

// ---------- Completion modal ----------
function openCompletionModal() {
  els.modalNote.value = els.currentNote.value || '';
  els.modal.hidden = false;
  els.modalNote.focus();
}
function closeCompletionModal() {
  els.modal.hidden = true;
}

function commitWorkSession(note) {
  recordSession({ note: note || (els.currentNote.value || 'Focus session'), phase: 'work' });
  state.totalPomodoros += 1;
  state.xp += 1;
  state.level = 1 + Math.floor(state.xp / 10);
  bumpStreakIfNeeded();
  checkAchievements();
  save();
  renderAll();
  // Reset note input for next session
  els.currentNote.value = '';
  setPhase('break');
  toast('🌱 Pomodoro saved! +1 XP');
}

function recordSession({ note, phase }) {
  const day = todayKey();
  if (!state.sessions[day]) state.sessions[day] = [];
  const durationMin = phase === 'work' ? state.settings.workMin : state.settings.breakMin;
  state.sessions[day].push({
    startTs: timer.startedAt || Date.now() - durationMin * 60000,
    endTs: Date.now(),
    phase,
    note,
    durationMin,
  });
  save();
}

// ---------- Wire up events ----------
function bind() {
  // Theme switch
  els.themeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.theme = btn.dataset.theme;
      save();
      renderTheme();
    });
  });

  // Phase tabs
  els.phaseBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (timer.running) pauseTimer();
      setPhase(btn.dataset.phase);
      els.btnStart.textContent = 'Start';
    });
  });

  // Controls
  els.btnStart.addEventListener('click', startTimer);
  els.btnPause.addEventListener('click', pauseTimer);
  els.btnReset.addEventListener('click', resetTimer);
  els.btnSkip.addEventListener('click', skipPhase);

  // Settings inputs
  els.setWork.value = state.settings.workMin;
  els.setBreak.value = state.settings.breakMin;
  els.setSound.checked = state.settings.sound;
  els.setNotify.checked = state.settings.notify;

  els.setWork.addEventListener('change', () => {
    const v = clampInt(els.setWork.value, 1, 180, 45);
    state.settings.workMin = v;
    els.setWork.value = v;
    save();
    if (!timer.running && timer.phase === 'work') setPhase('work');
  });
  els.setBreak.addEventListener('change', () => {
    const v = clampInt(els.setBreak.value, 1, 60, 15);
    state.settings.breakMin = v;
    els.setBreak.value = v;
    save();
    if (!timer.running && timer.phase === 'break') setPhase('break');
  });
  els.setSound.addEventListener('change', () => {
    state.settings.sound = els.setSound.checked;
    save();
  });
  els.setNotify.addEventListener('change', () => {
    state.settings.notify = els.setNotify.checked;
    save();
    if (state.settings.notify && 'Notification' in window) {
      Notification.requestPermission();
    }
  });

  // Daily note (debounced save)
  let noteTimer;
  els.dailyNote.value = state.dailyNotes[todayKey()] || '';
  els.dailySaved.textContent = 'saved';
  els.dailyNote.addEventListener('input', () => {
    els.dailySaved.textContent = 'saving…';
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => {
      state.dailyNotes[todayKey()] = els.dailyNote.value;
      save();
      els.dailySaved.textContent = 'saved';
    }, 400);
  });

  // Modal
  els.modalSave.addEventListener('click', () => {
    commitWorkSession(els.modalNote.value);
    closeCompletionModal();
  });
  els.modalSkip.addEventListener('click', () => {
    commitWorkSession('');
    closeCompletionModal();
  });

  // Spacebar to start/pause
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea')) return;
    if (e.code === 'Space') {
      e.preventDefault();
      timer.running ? pauseTimer() : startTimer();
    }
  });
}

function clampInt(v, lo, hi, fallback) {
  const n = parseInt(v, 10);
  if (isNaN(n)) return fallback;
  return Math.max(lo, Math.min(hi, n));
}

// ---------- Boot ----------
function boot() {
  // Reset streak if we missed days (display only — stays consistent until next pomodoro)
  if (state.lastActiveDate) {
    const diff = Math.round((new Date(todayKey()) - new Date(state.lastActiveDate)) / 86400000);
    if (diff > 1) state.streak = 0; // streak was broken
  }
  bind();
  setPhase('work');
  renderAll();
}
boot();
