import { UI_TEXT, DRILLS, SHOT_SPECS, WEEKLY_PLAN, PHASES_12W, SCIENCE_CARDS } from './drills-data.js';
import { Arena3D } from './scene3d.js';

const STORAGE_DONE_LEGACY = 'eleven_lab_done_v1';
const STORAGE_SESSION     = 'eleven_lab_session_v2';
const STORAGE_HISTORY     = 'eleven_lab_history_v1';
const STORAGE_FAVS        = 'eleven_lab_favs_v1';
const STORAGE_BENCH       = 'eleven_lab_bench_v1';
const STORAGE_LANG        = 'eleven_lab_lang_v1';

function detectInitialLang() {
  const saved = localStorage.getItem(STORAGE_LANG);
  if (saved === 'it' || saved === 'en') return saved;
  const langs = navigator.languages && navigator.languages.length
    ? navigator.languages
    : [navigator.language || 'en'];
  const first = (langs[0] || 'en').toLowerCase();
  return first.startsWith('it') ? 'it' : 'en';
}

function safeParse(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function getDrill(id) {
  return DRILLS.find((d) => d.id === id) || DRILLS[0];
}

// Load active session (with migration from legacy doneBlocks if present)
function loadInitialSession() {
  const saved = safeParse(STORAGE_SESSION, null);
  if (saved && typeof saved === 'object') {
    return {
      level: saved.level === 1 ? 1 : 2,
      activeDay: Number(saved.activeDay) || 1,
      activeDrillId: saved.activeDrillId || '02',
      activeBlockKey: saved.activeBlockKey ?? '1-2',
      startedAt: saved.startedAt || null,
      completed: saved.completed && typeof saved.completed === 'object' ? saved.completed : {},
      customMinutes: saved.customMinutes && typeof saved.customMinutes === 'object' ? saved.customMinutes : {},
    };
  }

  // Migrate legacy checkmarks if any
  const legacyDone = safeParse(STORAGE_DONE_LEGACY, []);
  const completed = {};
  if (Array.isArray(legacyDone)) {
    legacyDone.forEach((key) => {
      const [dayStr, idxStr] = String(key).split('-');
      const plan = WEEKLY_PLAN.find((d) => d.day === Number(dayStr));
      const block = plan?.blocks[Number(idxStr)];
      if (block) {
        const drill = getDrill(block.drillId);
        completed[key] = {
          key,
          drillId: drill.id,
          level: block.recLevel,
          min: drill.min,
          completedAt: new Date().toISOString(),
        };
      }
    });
  }

  return {
    level: 2,
    activeDay: 1,
    activeDrillId: '02',
    activeBlockKey: '1-2',
    startedAt: Object.keys(completed).length ? new Date().toISOString() : null,
    completed,
    customMinutes: {},
  };
}

const initialSession = loadInitialSession();

const state = {
  lang: detectInitialLang(),
  level: initialSession.level,
  activeDay: initialSession.activeDay,
  activeCategory: 'ALL',
  activeDrillId: initialSession.activeDrillId,
  activeBlockKey: initialSession.activeBlockKey,
  sessionStartedAt: initialSession.startedAt,
  completed: initialSession.completed,         // Record<key, { key, drillId, level, min, completedAt }>
  customMinutes: initialSession.customMinutes, // Record<drillId, number>
  history: safeParse(STORAGE_HISTORY, []),     // Array<SavedSession>
  favorites: new Set(safeParse(STORAGE_FAVS, [])),
  benchmarks: safeParse(STORAGE_BENCH, []),
  weeklyChartMode: 'sessions',                 // 'sessions' | 'minutes'
  soundEnabled: true,
};

function t(key, vars = null) {
  let str = (UI_TEXT[state.lang] && UI_TEXT[state.lang][key]) || UI_TEXT.en[key] || key;
  if (vars) {
    Object.entries(vars).forEach(([k, v]) => {
      str = str.replace(`{${k}}`, String(v));
    });
  }
  return str;
}

function loc(val) {
  return typeof val === 'string' ? val : (val?.[state.lang] || val?.en || '');
}

function applyLanguage(lang, persist = false) {
  state.lang = lang === 'it' ? 'it' : 'en';
  if (persist) localStorage.setItem(STORAGE_LANG, state.lang);

  document.documentElement.lang = state.lang;
  document.title = t('pageTitle');

  document.querySelectorAll('.lang-btn').forEach((b) =>
    b.classList.toggle('active', b.dataset.lang === state.lang)
  );
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (key) el.textContent = t(key);
  });

  const bFlk = document.getElementById('b-flk');
  const bCt = document.getElementById('b-ct');
  const bOpen = document.getElementById('b-open');
  if (bFlk) bFlk.placeholder = t('phFlk');
  if (bCt) bCt.placeholder = t('phCt');
  if (bOpen) bOpen.placeholder = t('phOpen');

  const drill = getDrill(state.activeDrillId);
  document.getElementById('hud-order').textContent = drill.random ? t('rnd') : t('seq');
  document.getElementById('hud-drill-desc').textContent = loc(drill.desc);

  renderHudSession();
  renderDayDrills();
  renderLibraryFilters();
  renderLibraryDrills();
  renderStatsTab();
  renderScienceTab();
}

function persistSession() {
  localStorage.setItem(STORAGE_SESSION, JSON.stringify({
    level: state.level,
    activeDay: state.activeDay,
    activeDrillId: state.activeDrillId,
    activeBlockKey: state.activeBlockKey,
    startedAt: state.sessionStartedAt,
    completed: state.completed,
    customMinutes: state.customMinutes,
  }));
}

function persistHistory() {
  localStorage.setItem(STORAGE_HISTORY, JSON.stringify(state.history));
}

function persistFavorites() {
  localStorage.setItem(STORAGE_FAVS, JSON.stringify([...state.favorites]));
}

// Web Audio API synth for crisp feedback tones
let audioCtx = null;
function playTone(freq = 660, dur = 0.14, type = 'sine') {
  if (!state.soundEnabled) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.11, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  } catch (_) {}
}

// Subtle floating toast
let toastEl = null;
let toastTimer = null;
function showToast(msg) {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'toast';
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
}

function formatMinutes(totalMin) {
  const m = Math.round(totalMin);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem ? `${h}h ${rem}m` : `${h}h`;
}

function getDrillMinutes(drillId) {
  return state.customMinutes[drillId] || getDrill(drillId).min;
}

function getCurrentItemKey() {
  return state.activeBlockKey || `lib-${state.activeDrillId}`;
}

function getActiveSessionTotals() {
  const items = Object.values(state.completed);
  const count = items.length;
  const minutes = items.reduce((sum, it) => sum + (Number(it.min) || 0), 0);
  return { count, minutes, items };
}

function getDateKey(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function findPlanBlockKeyByDrillId(drillId) {
  for (const plan of WEEKLY_PLAN) {
    const idx = plan.blocks.findIndex((b) => b.drillId === drillId);
    if (idx !== -1) return `${plan.day}-${idx}`;
  }
  return null;
}

function getTodaySavedTotals() {
  const todayKey = getDateKey(new Date());
  let count = 0;
  let minutes = 0;
  const drillIds = new Set();
  const blockKeys = new Set();

  state.history.forEach((sess) => {
    if (getDateKey(new Date(sess.date)) !== todayKey) return;
    minutes += Number(sess.totalMin) || 0;
    (sess.drills || []).forEach((entry) => {
      count += 1;
      drillIds.add(entry.drillId);
      const bk = entry.blockKey || findPlanBlockKeyByDrillId(entry.drillId);
      if (bk) blockKeys.add(bk);
    });
  });

  return { count, minutes, drillIds, blockKeys };
}

function getThisWeekPlanDoneKeys() {
  const doneKeys = new Set();
  Object.keys(state.completed).forEach((k) => {
    if (!k.startsWith('lib-')) doneKeys.add(k);
  });

  const thisWeekKey = getWeekKey(new Date());
  state.history.forEach((sess) => {
    if (getWeekKey(new Date(sess.date)) !== thisWeekKey) return;
    (sess.drills || []).forEach((entry) => {
      const bk = entry.blockKey || findPlanBlockKeyByDrillId(entry.drillId);
      if (bk && !bk.startsWith('lib-')) doneKeys.add(bk);
    });
  });

  return doneKeys;
}

// ISO Week helpers (Monday-based week key: YYYY-Www)
function getMondayOfWeek(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0 = Sun, 1 = Mon, ...
  const diff = (day === 0 ? -6 : 1 - day);
  d.setDate(d.getDate() + diff);
  return d;
}

function getWeekKey(date) {
  const mon = getMondayOfWeek(date);
  const y = mon.getFullYear();
  const m = String(mon.getMonth() + 1).padStart(2, '0');
  const d = String(mon.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getISOWeekNumber(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

// Initialize Three.js 3D Arena
const canvas = document.getElementById('arena-canvas');
const arena = new Arena3D(canvas, (shotIdx) => {
  const pills = document.querySelectorAll('#sequence-strip .seq-pill');
  pills.forEach((p, i) => p.classList.toggle('firing', i === shotIdx));
});

// Update HUD Telemetry & 3D Scene
function selectDrill(drillId, blockKey = null, overrideLevel = null) {
  if (overrideLevel) {
    state.level = overrideLevel;
    document.querySelectorAll('.lvl-btn').forEach((b) =>
      b.classList.toggle('active', Number(b.dataset.level) === state.level)
    );
  }
  state.activeDrillId = drillId;
  state.activeBlockKey = blockKey;
  persistSession();

  const drill = getDrill(drillId);
  const prefix = state.level === 2 ? 'PH L2' : 'PH';

  document.getElementById('hud-category').textContent = drill.cat.toUpperCase();
  document.getElementById('hud-order').textContent = drill.random ? t('rnd') : t('seq');
  document.getElementById('hud-drill-name').textContent = `${prefix} - ${drill.name}`;
  document.getElementById('hud-drill-desc').textContent = loc(drill.desc);
  const mobileTitle = document.getElementById('mobile-stage-title');
  if (mobileTitle) mobileTitle.textContent = `${prefix} - ${drill.name}`;

  // Compute aggregated spin / speed / rate telemetry for this drill & level
  const shotObjs = drill.shots.map((k) => SHOT_SPECS[k]).filter(Boolean);
  const paramsList = shotObjs.map((s) => (state.level === 2 ? s.l2 : s.l1));
  const spins = paramsList.map((p) => p.tb);
  const minS = Math.min(...spins), maxS = Math.max(...spins);
  const spds = paramsList.map((p) => p.spd);
  const avgSpd = (spds.reduce((a, b) => a + b, 0) / spds.length).toFixed(1);
  const avgRate = (paramsList.reduce((a, b) => a + b.rate, 0) / paramsList.length).toFixed(2);
  const tbSp = Math.max(...paramsList.map((p) => p.tbSp));

  const fmtSpin = (v) => (v > 0 ? `+${v}` : `${v}`);
  document.getElementById('tele-spin').textContent =
    minS === maxS ? `${fmtSpin(minS)} ±${tbSp} rps` : `${fmtSpin(minS)}..${fmtSpin(maxS)} rps`;
  document.getElementById('tele-speed').textContent = `${avgSpd} m/s`;
  document.getElementById('tele-rate').textContent = `${avgRate} s`;
  document.getElementById('tele-dur').textContent = `${getDrillMinutes(drill.id)} min`;

  // Render sequence pills
  const strip = document.getElementById('sequence-strip');
  strip.innerHTML = shotObjs
    .map((s, i) => `<span class="seq-pill t-${s.type}">${i + 1}. ${s.label}</span>`)
    .join('');

  // Launch 3D trajectories
  arena.setDrill(drill, state.level);

  // Update HUD session controls, favorite state & cards
  renderHudSession();
  renderDayDrills();
  renderLibraryDrills();
}

// Render Active Session Card in HUD
function renderHudSession() {
  const drill = getDrill(state.activeDrillId);
  const currentKey = getCurrentItemKey();
  const isUnsavedDone = Boolean(state.completed[currentKey]);
  const weekDoneKeys = getThisWeekPlanDoneKeys();
  const todaySaved = getTodaySavedTotals();
  const isSavedDone = state.activeBlockKey
    ? weekDoneKeys.has(state.activeBlockKey)
    : todaySaved.drillIds.has(drill.id);
  const isDone = isUnsavedDone || isSavedDone;
  const isFav = state.favorites.has(drill.id);
  const mins = state.completed[currentKey]?.min ?? getDrillMinutes(drill.id);

  // Favorite button in HUD
  const favBtn = document.getElementById('hud-fav-btn');
  favBtn.textContent = isFav ? '★' : '☆';
  favBtn.classList.toggle('is-fav', isFav);
  favBtn.title = isFav ? t('remFavTitle') : t('addFavTitle');

  // Checkmark button
  const doneBtn = document.getElementById('hud-done-btn');
  doneBtn.classList.toggle('is-done', isDone);
  document.getElementById('hud-done-label').textContent = isUnsavedDone
    ? 'Fatto!'
    : (isSavedDone ? 'Fatto (salvato)' : 'Segna Fatto');

  // Minutes stepper & telemetry duration
  document.getElementById('session-drill-min').textContent = mins;
  document.getElementById('tele-dur').textContent = `${mins} min`;

  // Live session pill & progress bar (combines saved today + unsaved active)
  const { count, minutes } = getActiveSessionTotals();
  const totalTodayCount = todaySaved.count + count;
  const totalTodayMin = todaySaved.minutes + minutes;
  const pill = document.getElementById('session-live-pill');
  if (count > 0 && todaySaved.count > 0) {
    pill.textContent = `Oggi ${totalTodayCount} drill · ${totalTodayMin}m (+${count})`;
  } else {
    pill.textContent = `${totalTodayCount} drill · ${totalTodayMin} min`;
  }

  const dayPlan = WEEKLY_PLAN.find((d) => d.day === state.activeDay);
  const dayTotal = dayPlan ? dayPlan.blocks.length : 1;
  const dayDone = dayPlan
    ? dayPlan.blocks.filter((_, idx) => weekDoneKeys.has(`${dayPlan.day}-${idx}`)).length
    : 0;
  const pct = Math.min(100, Math.round(((dayDone || totalTodayCount) / Math.max(dayTotal, 1)) * 100));
  document.getElementById('session-progress').style.width = `${(dayDone > 0 || totalTodayCount > 0) ? pct : 0}%`;

  const saveBtn = document.getElementById('save-session-btn');
  saveBtn.disabled = count === 0;
  if (count > 0) {
    saveBtn.textContent = `✓ Salva Allenamento (${minutes}m)`;
  } else if (todaySaved.count > 0) {
    saveBtn.textContent = `✓ Salvato oggi (${todaySaved.minutes}m)`;
  } else {
    saveBtn.textContent = '✓ Salva Allenamento';
  }
}

// Toggle completion of any drill or protocol block
function toggleItemDone(key, drillId, level = state.level) {
  if (state.completed[key]) {
    delete state.completed[key];
    playTone(440, 0.08);
  } else {
    if (!state.sessionStartedAt) state.sessionStartedAt = new Date().toISOString();
    state.completed[key] = {
      key,
      drillId,
      level,
      min: getDrillMinutes(drillId),
      completedAt: new Date().toISOString(),
    };
    playTone(880, 0.12);
  }
  if (Object.keys(state.completed).length === 0) {
    state.sessionStartedAt = null;
  }
  persistSession();
  updateProgressBadge();
  renderHudSession();
  renderDayDrills();
  renderLibraryDrills();
  renderStatsTab();
}

function toggleFavorite(drillId) {
  if (state.favorites.has(drillId)) {
    state.favorites.delete(drillId);
  } else {
    state.favorites.add(drillId);
    playTone(980, 0.09);
  }
  persistFavorites();
  renderHudSession();
  renderDayDrills();
  renderLibraryFilters();
  renderLibraryDrills();
  renderStatsTab();
}

function adjustCurrentMinutes(delta) {
  const drillId = state.activeDrillId;
  const cur = getDrillMinutes(drillId);
  const next = Math.max(1, Math.min(60, cur + delta));
  state.customMinutes[drillId] = next;
  const key = getCurrentItemKey();
  if (state.completed[key]) {
    state.completed[key].min = next;
  }
  persistSession();
  renderHudSession();
  renderDayDrills();
  renderLibraryDrills();
  renderStatsTab();
}

function goNextDrill() {
  if (state.activeBlockKey) {
    const [dayStr, idxStr] = state.activeBlockKey.split('-');
    const plan = WEEKLY_PLAN.find((d) => d.day === Number(dayStr));
    if (plan) {
      const nextIdx = (Number(idxStr) + 1) % plan.blocks.length;
      const nextBlock = plan.blocks[nextIdx];
      selectDrill(nextBlock.drillId, `${plan.day}-${nextIdx}`, nextBlock.recLevel);
      return;
    }
  }
  const idx = DRILLS.findIndex((d) => d.id === state.activeDrillId);
  const nextDrill = DRILLS[(idx + 1) % DRILLS.length];
  selectDrill(nextDrill.id, null);
}

function deriveSessionLabel(items) {
  const dayCounts = {};
  let libCount = 0;
  items.forEach((it) => {
    if (it.key.startsWith('lib-')) {
      libCount++;
    } else {
      const d = Number(it.key.split('-')[0]);
      dayCounts[d] = (dayCounts[d] || 0) + 1;
    }
  });
  const days = Object.keys(dayCounts).map(Number).sort((a, b) => dayCounts[b] - dayCounts[a]);
  if (days.length === 1 && libCount === 0) {
    const plan = WEEKLY_PLAN.find((p) => p.day === days[0]);
    return `${t('dayShortPrefix')}${plan.day} · ${loc(plan.title)}`;
  }
  if (days.length >= 1) {
    const plan = WEEKLY_PLAN.find((p) => p.day === days[0]);
    return `${t('dayShortPrefix')}${plan.day} + Extra (${items.length} drill)`;
  }
  return `${t('freeSession')} (${items.length} drill)`;
}

function saveCurrentSession() {
  const { count, minutes, items } = getActiveSessionTotals();
  if (count === 0) {
    showToast(t('toastCheckOne'));
    return;
  }

  const record = {
    id: `sess_${Date.now()}`,
    date: new Date().toISOString(),
    label: deriveSessionLabel(items),
    totalMin: minutes,
    drills: items.map((it) => {
      const d = getDrill(it.drillId);
      return {
        drillId: d.id,
        blockKey: it.key,
        cat: d.cat,
        level: it.level || state.level,
        min: Number(it.min) || d.min,
      };
    }),
  };

  state.history.push(record);
  persistHistory();

  // Clear active session checkmarks ready for the next workout
  state.completed = {};
  state.sessionStartedAt = null;
  persistSession();

  playTone(784, 0.14);
  setTimeout(() => playTone(1046, 0.22), 130);
  showToast(t('toastSaved', { c: count, m: formatMinutes(minutes) }));

  updateProgressBadge();
  renderHudSession();
  renderDayDrills();
  renderLibraryDrills();
  renderStatsTab();
}

function resetActiveSession() {
  const { count } = getActiveSessionTotals();
  if (count === 0) return;
  if (!confirm(t('confirmClearSess', { c: count }))) return;
  state.completed = {};
  state.sessionStartedAt = null;
  persistSession();
  updateProgressBadge();
  renderHudSession();
  renderDayDrills();
  renderLibraryDrills();
  renderStatsTab();
  showToast(t('toastCleared'));
}

function updateProgressBadge() {
  const total = WEEKLY_PLAN.reduce((sum, d) => sum + d.blocks.length, 0);
  const planDone = getThisWeekPlanDoneKeys().size;
  document.getElementById('completed-count').textContent = planDone;
  document.getElementById('total-plan-count').textContent = total;
}

// Render 4-Day Protocol
function renderDayTabs() {
  const weekDoneKeys = getThisWeekPlanDoneKeys();
  const wrap = document.getElementById('day-tabs');
  wrap.innerHTML = WEEKLY_PLAN.map((d) => {
    const doneInDay = d.blocks.filter((_, idx) => weekDoneKeys.has(`${d.day}-${idx}`)).length;
    const sub = doneInDay > 0 ? `${doneInDay}/${d.blocks.length} ✓` : d.duration;
    return `
      <button class="day-tab ${d.day === state.activeDay ? 'active' : ''}" data-day="${d.day}">
        <strong>${t('dayShortPrefix')}${d.day}</strong>
        <span>${sub}</span>
      </button>
    `;
  }).join('');

  wrap.querySelectorAll('.day-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeDay = Number(btn.dataset.day);
      persistSession();
      renderDayTabs();
      renderDayDrills();
      const firstBlock = WEEKLY_PLAN.find((d) => d.day === state.activeDay).blocks[0];
      selectDrill(firstBlock.drillId, `${state.activeDay}-0`, firstBlock.recLevel);
    });
  });
}

function renderDayDrills() {
  renderDayTabs();
  const plan = WEEKLY_PLAN.find((d) => d.day === state.activeDay);
  document.getElementById('day-summary').innerHTML = `
    <h3>${t('dayWord')} ${plan.day} — ${loc(plan.title)}</h3>
    <p>${loc(plan.focus)}</p>
  `;

  const weekDoneKeys = getThisWeekPlanDoneKeys();
  const list = document.getElementById('day-drill-list');
  list.innerHTML = plan.blocks.map((b, idx) => {
    const drill = getDrill(b.drillId);
    const key = `${plan.day}-${idx}`;
    const isActive = state.activeBlockKey === key;
    const isDone = weekDoneKeys.has(key);
    const isFav = state.favorites.has(drill.id);
    const mins = state.completed[key]?.min ?? getDrillMinutes(drill.id);
    const pref = b.recLevel === 2 ? 'PH L2' : 'PH';

    return `
      <div class="drill-card ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}" data-id="${drill.id}" data-key="${key}" data-lvl="${b.recLevel}" role="button" tabindex="0">
        <button class="dc-check ${isDone ? 'checked' : ''}" data-action="check" type="button" title="${isDone ? 'Rimuovi spunta' : 'Segna come fatto'}" aria-label="Segna completato">✓</button>
        <div class="dc-body">
          <div class="dc-top">
            <span class="dc-phase">${loc(b.phase)}</span>
            <span class="dc-meta">
              ${drill.random ? '<span class="tag-rnd">RND</span>' : ''}
              <span>${mins} min</span>
              <button class="dc-fav ${isFav ? 'is-fav' : ''}" data-action="fav" type="button" title="${isFav ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti'}">${isFav ? '★' : '☆'}</button>
            </span>
          </div>
          <div class="dc-title">${pref} - ${drill.name}</div>
          <div class="dc-desc">${loc(drill.desc)}</div>
        </div>
      </div>
    `;
  }).join('');

  list.querySelectorAll('.drill-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      const actionBtn = e.target.closest('[data-action]');
      if (actionBtn) {
        e.stopPropagation();
        const act = actionBtn.dataset.action;
        if (act === 'check') {
          toggleItemDone(card.dataset.key, card.dataset.id, Number(card.dataset.lvl));
        } else if (act === 'fav') {
          toggleFavorite(card.dataset.id);
        }
        return;
      }
      selectDrill(card.dataset.id, card.dataset.key, Number(card.dataset.lvl));
      if (window.innerWidth <= 960) {
        document.getElementById('canvas-wrap')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

// Render 32-Drill Library
function renderLibraryFilters() {
  const favLabel = `★ ${t('favCat')}${state.favorites.size ? ` (${state.favorites.size})` : ''}`;
  const cats = ['ALL', 'FAV', ...new Set(DRILLS.map((d) => d.cat))];
  const wrap = document.getElementById('category-filters');
  wrap.innerHTML = cats.map((c) => `
    <button class="flt-btn ${c === state.activeCategory ? 'active' : ''}" data-cat="${c}">
      ${c === 'ALL' ? t('allCat') : (c === 'FAV' ? favLabel : c)}
    </button>
  `).join('');

  wrap.querySelectorAll('.flt-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeCategory = btn.dataset.cat;
      renderLibraryFilters();
      renderLibraryDrills();
    });
  });
}

function renderLibraryDrills() {
  let filtered = DRILLS;
  if (state.activeCategory === 'FAV') {
    filtered = DRILLS.filter((d) => state.favorites.has(d.id));
  } else if (state.activeCategory !== 'ALL') {
    filtered = DRILLS.filter((d) => d.cat === state.activeCategory);
  }
  const prefix = state.level === 2 ? 'PH L2' : 'PH';

  const list = document.getElementById('library-drill-list');
  if (!filtered.length) {
    list.innerHTML = `<div class="empty-hint">${t('favEmptyLib')}</div>`;
    return;
  }

  const todaySaved = getTodaySavedTotals();
  list.innerHTML = filtered.map((d) => {
    const key = `lib-${d.id}`;
    const isDone = Boolean(state.completed[key]) || todaySaved.drillIds.has(d.id);
    const isFav = state.favorites.has(d.id);
    const mins = state.completed[key]?.min ?? getDrillMinutes(d.id);
    return `
      <div class="drill-card ${d.id === state.activeDrillId && !state.activeBlockKey ? 'active' : ''} ${isDone ? 'done' : ''}" data-id="${d.id}" data-key="${key}" role="button" tabindex="0">
        <button class="dc-check ${isDone ? 'checked' : ''}" data-action="check" type="button" title="${isDone ? 'Rimuovi spunta' : 'Segna come fatto'}" aria-label="Segna completato">✓</button>
        <div class="dc-body">
          <div class="dc-top">
            <span class="dc-phase">${d.cat.toUpperCase()}</span>
            <span class="dc-meta">
              ${d.random ? '<span class="tag-rnd">RND</span>' : ''}
              <span>${mins} min</span>
              <button class="dc-fav ${isFav ? 'is-fav' : ''}" data-action="fav" type="button" title="${isFav ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti'}">${isFav ? '★' : '☆'}</button>
            </span>
          </div>
          <div class="dc-title">${prefix} - ${d.name}</div>
          <div class="dc-desc">${loc(d.desc)}</div>
        </div>
      </div>
    `;
  }).join('');

  list.querySelectorAll('.drill-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      const actionBtn = e.target.closest('[data-action]');
      if (actionBtn) {
        e.stopPropagation();
        const act = actionBtn.dataset.action;
        if (act === 'check') {
          toggleItemDone(card.dataset.key, card.dataset.id, state.level);
        } else if (act === 'fav') {
          toggleFavorite(card.dataset.id);
        }
        return;
      }
      selectDrill(card.dataset.id, null);
      if (window.innerWidth <= 960) {
        document.getElementById('canvas-wrap')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

// ==================== STATISTICS TAB ====================
function computeWeeklyBuckets(numWeeks = 8) {
  const now = new Date();
  const thisMonday = getMondayOfWeek(now);
  const buckets = [];
  const map = new Map();

  for (let i = numWeeks - 1; i >= 0; i--) {
    const mon = new Date(thisMonday);
    mon.setDate(thisMonday.getDate() - i * 7);
    const key = getWeekKey(mon);
    const label = i === 0 ? t('thisWeekShort') : `${t('weekShortPrefix')}${getISOWeekNumber(mon)}`;
    const bucket = { key, label, sessions: 0, minutes: 0, isCurrent: i === 0 };
    buckets.push(bucket);
    map.set(key, bucket);
  }

  state.history.forEach((sess) => {
    const wk = getWeekKey(new Date(sess.date));
    const b = map.get(wk);
    if (b) {
      b.sessions += 1;
      b.minutes += Number(sess.totalMin) || 0;
    }
  });

  return buckets;
}

function computeWeekStreak() {
  if (!state.history.length) return 0;
  const activeWeeks = new Set(state.history.map((s) => getWeekKey(new Date(s.date))));
  const nowMon = getMondayOfWeek(new Date());
  let streak = 0;

  // Allow streak to start from this week or last week if user hasn't trained yet this week
  let cursor = new Date(nowMon);
  if (!activeWeeks.has(getWeekKey(cursor))) {
    cursor.setDate(cursor.getDate() - 7);
  }
  while (activeWeeks.has(getWeekKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 7);
  }
  return streak;
}

function renderStatsTab() {
  // Active session banner
  const { count: activeCount, minutes: activeMins } = getActiveSessionTotals();
  const banner = document.getElementById('stats-active-banner');
  if (activeCount > 0) {
    banner.classList.remove('hidden');
    document.getElementById('stats-active-text').textContent =
      t('sessionInProgress', { c: activeCount, m: formatMinutes(activeMins) });
  } else {
    banner.classList.add('hidden');
  }

  // Aggregate metrics from saved sessions
  const totalSessions = state.history.length;
  const totalMinutes = state.history.reduce((s, x) => s + (Number(x.totalMin) || 0), 0);
  const avgMin = totalSessions ? Math.round(totalMinutes / totalSessions) : 0;
  const totalDrills = state.history.reduce((s, x) => s + (x.drills?.length || 0), 0);

  const thisWeekKey = getWeekKey(new Date());
  const thisWeekSessions = state.history.filter((s) => getWeekKey(new Date(s.date)) === thisWeekKey).length;

  // Average sessions/week over active span (at least 1 week)
  let avgPerWeek = 0;
  if (totalSessions > 0) {
    const dates = state.history.map((s) => getMondayOfWeek(new Date(s.date)).getTime());
    const earliest = Math.min(...dates);
    const current = getMondayOfWeek(new Date()).getTime();
    const spanWeeks = Math.max(1, Math.round((current - earliest) / (7 * 86400000)) + 1);
    avgPerWeek = totalSessions / spanWeeks;
  }

  const streak = computeWeekStreak();

  document.getElementById('kpi-total-time').textContent = formatMinutes(totalMinutes);
  document.getElementById('kpi-avg-time').textContent = t('avgMinSess', { n: avgMin });
  document.getElementById('kpi-week-sessions').textContent = `${thisWeekSessions} / 4`;
  document.getElementById('kpi-week-avg').textContent = t('avgPerWeek', { n: avgPerWeek.toFixed(1) });
  document.getElementById('kpi-total-sessions').textContent = String(totalSessions);
  document.getElementById('kpi-streak').textContent = t('streakLabel', { n: streak });
  document.getElementById('kpi-total-drills').textContent = String(totalDrills);
  document.getElementById('kpi-fav-count').textContent = t('favCount', { n: state.favorites.size });

  // Weekly bar chart
  drawWeeklyChart();

  // Drill counts & category minutes
  const drillStats = new Map(); // drillId -> { count, min }
  const catStats = new Map();   // cat -> { count, min }
  state.history.forEach((sess) => {
    (sess.drills || []).forEach((entry) => {
      const d = getDrill(entry.drillId);
      const cur = drillStats.get(d.id) || { count: 0, min: 0 };
      cur.count += 1;
      cur.min += Number(entry.min) || d.min;
      drillStats.set(d.id, cur);

      const cCur = catStats.get(d.cat) || { count: 0, min: 0 };
      cCur.count += 1;
      cCur.min += Number(entry.min) || d.min;
      catStats.set(d.cat, cCur);
    });
  });

  // Favorites list
  const favWrap = document.getElementById('stats-fav-list');
  const favDrills = DRILLS.filter((d) => state.favorites.has(d.id));
  if (!favDrills.length) {
    favWrap.innerHTML = `<div class="empty-hint">${t('favEmptyStats')}</div>`;
  } else {
    favWrap.innerHTML = favDrills.map((d) => {
      const st = drillStats.get(d.id);
      const stText = st ? `${st.count}× · ${formatMinutes(st.min)}` : `${getDrillMinutes(d.id)} min`;
      return `
        <div class="fav-row" data-id="${d.id}">
          <div class="fav-row-info">
            <div class="fav-row-title">${d.name}</div>
            <div class="fav-row-sub">${d.cat.toUpperCase()} · ${stText}</div>
          </div>
          <button class="dc-fav is-fav" data-unfav="${d.id}" type="button" title="Rimuovi dai preferiti">★</button>
        </div>
      `;
    }).join('');

    favWrap.querySelectorAll('.fav-row').forEach((row) => {
      row.addEventListener('click', (e) => {
        const unfav = e.target.closest('[data-unfav]');
        if (unfav) {
          e.stopPropagation();
          toggleFavorite(unfav.dataset.unfav);
          return;
        }
        selectDrill(row.dataset.id, null);
        showToast(t('toastLoaded3D', { name: getDrill(row.dataset.id).name }));
      });
    });
  }

  // Top 5 most practiced drills
  const topWrap = document.getElementById('stats-top-drills');
  const topList = [...drillStats.entries()]
    .sort((a, b) => b[1].count - a[1].count || b[1].min - a[1].min)
    .slice(0, 5);
  if (!topList.length) {
    topWrap.innerHTML = `<div class="empty-hint">${t('topEmpty')}</div>`;
  } else {
    topWrap.innerHTML = topList.map(([id, st], i) => {
      const d = getDrill(id);
      return `
        <div class="top-drill-row">
          <span class="top-drill-rank">#${i + 1}</span>
          <span class="top-drill-name">${d.name}</span>
          <span class="top-drill-stat">${st.count}× · ${st.min}m</span>
        </div>
      `;
    }).join('');
  }

  // Category breakdown bars
  const catWrap = document.getElementById('stats-cat-bars');
  const sortedCats = [...catStats.entries()].sort((a, b) => b[1].min - a[1].min);
  if (!sortedCats.length) {
    catWrap.innerHTML = '';
    catWrap.style.display = 'none';
  } else {
    catWrap.style.display = 'flex';
    const maxCatMin = Math.max(1, ...sortedCats.map(([, s]) => s.min));
    catWrap.innerHTML = sortedCats.map(([cat, st]) => {
      const pct = Math.round((st.min / maxCatMin) * 100);
      return `
        <div class="cat-bar-item">
          <div class="cat-bar-head">
            <strong>${cat}</strong>
            <span>${st.count} drill · ${formatMinutes(st.min)}</span>
          </div>
          <div class="cat-bar-track">
            <div class="cat-bar-fill" style="width:${pct}%"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  // Session History list
  const histWrap = document.getElementById('session-history-list');
  if (!state.history.length) {
    histWrap.innerHTML = `<div class="empty-hint">${t('histEmpty')}</div>`;
  } else {
    histWrap.innerHTML = [...state.history].reverse().slice(0, 20).map((s) => {
      const dt = new Date(s.date);
      const locale = state.lang === 'it' ? 'it-IT' : 'en-US';
      const dateStr = dt.toLocaleDateString(locale, { day: '2-digit', month: '2-digit' });
      const timeStr = dt.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
      const nDrills = s.drills?.length || 0;
      return `
        <div class="hist-row">
          <div class="hist-main">
            <div class="hist-title">
              <span class="hist-date">${dateStr} ${timeStr}</span>
              <span>${s.label}</span>
            </div>
            <div class="hist-meta">${t('drillsCompleted', { n: nDrills })} · ${formatMinutes(s.totalMin)}</div>
          </div>
          <button class="hist-del" data-del-id="${s.id}" type="button" title="Elimina sessione">×</button>
        </div>
      `;
    }).join('');

    histWrap.querySelectorAll('.hist-del').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.history = state.history.filter((s) => s.id !== btn.dataset.delId);
        persistHistory();
        updateProgressBadge();
        renderHudSession();
        renderDayDrills();
        renderLibraryDrills();
        renderStatsTab();
        showToast(t('toastDeletedSess'));
      });
    });
  }
}

function drawWeeklyChart() {
  const c = document.getElementById('weekly-chart');
  if (!c) return;
  const ctx = c.getContext('2d');
  const w = c.width, h = c.height;
  ctx.clearRect(0, 0, w, h);

  const buckets = computeWeeklyBuckets(8);
  const isSessions = state.weeklyChartMode === 'sessions';
  const vals = buckets.map((b) => (isSessions ? b.sessions : b.minutes));
  const maxVal = isSessions ? Math.max(4, ...vals) : Math.max(40, ...vals);

  const padTop = 26;
  const padBottom = 24;
  const padX = 14;
  const chartH = h - padTop - padBottom;
  const slotW = (w - padX * 2) / buckets.length;
  const barW = Math.min(28, slotW - 10);

  // Target dashed line behind bars (4 sessions/week in sessions mode)
  let targetY = null;
  if (isSessions) {
    targetY = padTop + chartH - (4 / maxVal) * chartH;
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.32)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, targetY);
    ctx.lineTo(w - padX, targetY);
    ctx.stroke();
    ctx.restore();
  }

  buckets.forEach((b, i) => {
    const val = vals[i];
    const cx = padX + i * slotW + slotW / 2;
    const x = cx - barW / 2;
    const barH = val > 0 ? Math.max(4, (val / maxVal) * chartH) : 2;
    const y = padTop + chartH - barH;

    // Bar fill
    if (val > 0) {
      const grad = ctx.createLinearGradient(0, y, 0, padTop + chartH);
      if (b.isCurrent) {
        grad.addColorStop(0, '#39ff88');
        grad.addColorStop(1, '#00c48c');
      } else {
        grad.addColorStop(0, '#00f0ff');
        grad.addColorStop(1, '#3b82f6');
      }
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    }

    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, barW, barH, [4, 4, 2, 2]) : ctx.rect(x, y, barW, barH);
    ctx.fill();

    // Value label
    if (val > 0) {
      ctx.fillStyle = b.isCurrent ? '#39ff88' : '#edf2f7';
      ctx.font = '600 10px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(isSessions ? String(val) : `${val}m`, cx, y - 6);
    }

    // Week label
    ctx.fillStyle = b.isCurrent ? '#39ff88' : '#8a99b3';
    ctx.font = '9px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, cx, h - 8);
  });

  // Draw target 4 badge on the LEFT edge with subtle dark backdrop so it never overlaps the rightmost green bar
  if (isSessions && targetY !== null) {
    const tag = 'target 4';
    ctx.font = '9px JetBrains Mono, monospace';
    const tw = ctx.measureText(tag).width;
    const bx = padX;
    const by = Math.max(4, targetY - 14);
    ctx.fillStyle = 'rgba(6, 8, 12, 0.84)';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(bx - 2, by, tw + 8, 13, 3) : ctx.rect(bx - 2, by, tw + 8, 13);
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 240, 255, 0.85)';
    ctx.textAlign = 'left';
    ctx.fillText(tag, bx + 2, by + 9.5);
  }
}

// Render 12-Week Science & Benchmark Tracker
function renderScienceTab() {
  document.getElementById('phase-grid').innerHTML = PHASES_12W.map((p) => `
    <div class="phase-card">
      <div class="phase-top"><span>${loc(p.phase)} · ${loc(p.weeks)}</span><span>${p.ratio}</span></div>
      <h3>${loc(p.name)}</h3>
      <p>${loc(p.note)}</p>
    </div>
  `).join('');

  document.getElementById('science-cards').innerHTML = SCIENCE_CARDS.map((s) => `
    <div class="sci-card">
      <div class="sci-metric">${s.metric}</div>
      <div class="sci-label">${loc(s.label)}</div>
      <div class="sci-detail">${loc(s.detail)}</div>
    </div>
  `).join('');

  renderBenchmarks();
}

function renderBenchmarks() {
  const log = document.getElementById('bench-log');
  if (!state.benchmarks.length) {
    log.innerHTML = `<div class="bench-row"><span>${t('benchEmpty')}</span></div>`;
  } else {
    log.innerHTML = state.benchmarks.slice(-5).reverse().map((b) => `
      <div class="bench-row">
        <span>${b.date}</span>
        <span>FLK: ${b.flk} · CT: ${b.ct} · OPEN: ${b.open}/20</span>
      </div>
    `).join('');
  }
  drawBenchChart();
}

function drawBenchChart() {
  const c = document.getElementById('bench-chart');
  const ctx = c.getContext('2d');
  const w = c.width, h = c.height;
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  [0.25, 0.5, 0.75].forEach((k) => {
    ctx.beginPath(); ctx.moveTo(0, h * k); ctx.lineTo(w, h * k); ctx.stroke();
  });

  if (state.benchmarks.length < 2) {
    ctx.fillStyle = '#8a99b3';
    ctx.font = '11px JetBrains Mono, monospace';
    ctx.fillText(t('benchHint'), 14, h / 2 + 4);
    return;
  }

  const drawSeries = (vals, color, maxVal) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    vals.forEach((v, i) => {
      const x = 18 + (i / (vals.length - 1)) * (w - 36);
      const y = h - 14 - (v / maxVal) * (h - 28);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
  };

  const maxFlk = Math.max(30, ...state.benchmarks.map((b) => b.flk));
  const maxCt  = Math.max(30, ...state.benchmarks.map((b) => b.ct));
  drawSeries(state.benchmarks.map((b) => b.flk), '#00f0ff', maxFlk);
  drawSeries(state.benchmarks.map((b) => b.ct),  '#ff4d2e', maxCt);
  drawSeries(state.benchmarks.map((b) => b.open), '#39ff88', 20);
}

// ==================== EVENT WIRING ====================
document.querySelectorAll('.nav-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-pill').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    if (btn.dataset.tab === 'stats') renderStatsTab();
  });
});

document.querySelectorAll('.lang-btn').forEach((btn) => {
  btn.addEventListener('click', () => applyLanguage(btn.dataset.lang, true));
});

document.querySelectorAll('.lvl-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.level = Number(btn.dataset.level);
    document.querySelectorAll('.lvl-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectDrill(state.activeDrillId, state.activeBlockKey);
  });
});

document.querySelectorAll('.cam-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.cam-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    arena.setCameraPreset(btn.dataset.cam);
  });
});

// HUD Session Controls
document.getElementById('hud-fav-btn').addEventListener('click', () => toggleFavorite(state.activeDrillId));
document.getElementById('hud-done-btn').addEventListener('click', () => {
  toggleItemDone(getCurrentItemKey(), state.activeDrillId, state.level);
});
document.getElementById('min-dec').addEventListener('click', () => adjustCurrentMinutes(-1));
document.getElementById('min-inc').addEventListener('click', () => adjustCurrentMinutes(1));
document.getElementById('hud-next-btn').addEventListener('click', goNextDrill);
document.getElementById('save-session-btn').addEventListener('click', saveCurrentSession);
document.getElementById('reset-session-btn').addEventListener('click', resetActiveSession);
document.getElementById('sound-toggle').addEventListener('click', (e) => {
  state.soundEnabled = !state.soundEnabled;
  e.target.textContent = state.soundEnabled ? '🔊' : '🔇';
});

// Stats Tab Controls
document.getElementById('stats-quick-save').addEventListener('click', saveCurrentSession);
document.querySelectorAll('[data-chart-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.weeklyChartMode = btn.dataset.chartMode;
    document.querySelectorAll('[data-chart-mode]').forEach((b) =>
      b.classList.toggle('active', b.dataset.chartMode === state.weeklyChartMode)
    );
    drawWeeklyChart();
  });
});

document.getElementById('clear-history-btn').addEventListener('click', () => {
  if (!state.history.length) return;
  if (!confirm(t('confirmClearHist'))) return;
  state.history = [];
  persistHistory();
  updateProgressBadge();
  renderHudSession();
  renderDayDrills();
  renderLibraryDrills();
  renderStatsTab();
  showToast(t('toastClearedHist'));
});

document.getElementById('export-stats-btn').addEventListener('click', () => {
  const payload = {
    exportedAt: new Date().toISOString(),
    favorites: [...state.favorites],
    history: state.history,
    benchmarks: state.benchmarks,
    activeSession: state.completed,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `eleven-lab-stats-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast(t('toastExported'));
});

// Benchmarks Form
document.getElementById('bench-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const flk = Number(document.getElementById('b-flk').value);
  const ct = Number(document.getElementById('b-ct').value);
  const open = Number(document.getElementById('b-open').value);
  const locale = state.lang === 'it' ? 'it-IT' : 'en-US';
  const date = new Date().toLocaleDateString(locale, { day: '2-digit', month: '2-digit' });
  state.benchmarks.push({ date, flk, ct, open });
  localStorage.setItem(STORAGE_BENCH, JSON.stringify(state.benchmarks));
  e.target.reset();
  renderBenchmarks();
  playTone(880, 0.14);
});

document.getElementById('clear-bench').addEventListener('click', () => {
  state.benchmarks = [];
  localStorage.removeItem(STORAGE_BENCH);
  renderBenchmarks();
});

const mobileExpandBtn = document.getElementById('mobile-expand-btn');
if (mobileExpandBtn) {
  mobileExpandBtn.addEventListener('click', () => {
    const wrap = document.getElementById('canvas-wrap');
    const expanded = wrap.classList.toggle('expanded');
    mobileExpandBtn.textContent = expanded ? '✕' : '⛶';
  });
}

// Boot
document.querySelectorAll('.lvl-btn').forEach((b) =>
  b.classList.toggle('active', Number(b.dataset.level) === state.level)
);
renderDayTabs();
renderLibraryFilters();
renderScienceTab();
renderStatsTab();
updateProgressBadge();
selectDrill(state.activeDrillId, state.activeBlockKey, state.level);
applyLanguage(state.lang, false);
