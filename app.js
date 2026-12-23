import { DRILLS, SHOT_SPECS, WEEKLY_PLAN, PHASES_12W, SCIENCE_CARDS } from './drills-data.js';
import { Arena3D } from './scene3d.js';

const STORAGE_DONE  = 'eleven_lab_done_v1';
const STORAGE_BENCH = 'eleven_lab_bench_v1';

const state = {
  level: 2,
  activeDay: 1,
  activeCategory: 'Tutti',
  activeDrillId: '02',
  activeBlockKey: '1-2',
  doneBlocks: new Set(JSON.parse(localStorage.getItem(STORAGE_DONE) || '[]')),
  benchmarks: JSON.parse(localStorage.getItem(STORAGE_BENCH) || '[]'),
  soundEnabled: true,
  timerSeconds: 240,
  timerTotal: 240,
  timerRunning: false,
  timerInterval: null,
};

// Web Audio API synth for crisp start/finish tones
let audioCtx = null;
function playTone(freq = 660, dur = 0.14, type = 'sine') {
  if (!state.soundEnabled) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  } catch (_) {}
}

function getDrill(id) {
  return DRILLS.find((d) => d.id === id) || DRILLS[0];
}

function formatTime(sec) {
  const m = Math.floor(sec / 60).toString().padStart(2, '0');
  const s = (sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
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

  const drill = getDrill(drillId);
  const prefix = state.level === 2 ? 'PH L2' : 'PH';

  document.getElementById('hud-category').textContent = drill.cat.toUpperCase();
  document.getElementById('hud-order').textContent = drill.random ? 'CASUALE (RANDOM)' : 'SEQUENZIALE';
  document.getElementById('hud-drill-name').textContent = `${prefix} - ${drill.name}`;
  document.getElementById('hud-drill-desc').textContent = drill.desc;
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
  document.getElementById('tele-dur').textContent = `${drill.min}:00`;

  // Render sequence pills
  const strip = document.getElementById('sequence-strip');
  strip.innerHTML = shotObjs
    .map((s, i) => `<span class="seq-pill t-${s.type}">${i + 1}. ${s.label}</span>`)
    .join('');

  // Reset timer to drill's recommended Penhold minutes
  stopTimer();
  state.timerTotal = drill.min * 60;
  state.timerSeconds = state.timerTotal;
  renderTimer();

  // Launch 3D trajectories
  arena.setDrill(drill, state.level);

  // Highlight active cards
  renderDayDrills();
  renderLibraryDrills();
}

// Timer Logic
function renderTimer() {
  document.getElementById('timer-display').textContent = formatTime(state.timerSeconds);
  const pct = state.timerTotal > 0 ? ((state.timerTotal - state.timerSeconds) / state.timerTotal) * 100 : 0;
  document.getElementById('timer-progress').style.width = `${pct}%`;
  document.getElementById('timer-play').textContent = state.timerRunning ? '⏸ Pausa' : '▶ Avvia';
}

function stopTimer() {
  state.timerRunning = false;
  if (state.timerInterval) clearInterval(state.timerInterval);
  state.timerInterval = null;
}

function toggleTimer() {
  if (state.timerRunning) {
    stopTimer();
  } else {
    if (state.timerSeconds <= 0) state.timerSeconds = state.timerTotal;
    state.timerRunning = true;
    playTone(740, 0.12);
    state.timerInterval = setInterval(() => {
      state.timerSeconds--;
      if (state.timerSeconds <= 0) {
        state.timerSeconds = 0;
        stopTimer();
        playTone(880, 0.25);
        setTimeout(() => playTone(1100, 0.3), 180);
        markCurrentDone();
      }
      renderTimer();
    }, 1000);
  }
  renderTimer();
}

function markCurrentDone() {
  if (!state.activeBlockKey) return;
  if (state.doneBlocks.has(state.activeBlockKey)) {
    state.doneBlocks.delete(state.activeBlockKey);
  } else {
    state.doneBlocks.add(state.activeBlockKey);
    playTone(980, 0.14);
  }
  localStorage.setItem(STORAGE_DONE, JSON.stringify([...state.doneBlocks]));
  updateProgressBadge();
  renderDayDrills();
}

function updateProgressBadge() {
  const total = WEEKLY_PLAN.reduce((sum, d) => sum + d.blocks.length, 0);
  document.getElementById('completed-count').textContent = state.doneBlocks.size;
  document.getElementById('total-plan-count').textContent = total;
}

// Render 4-Day Protocol
function renderDayTabs() {
  const wrap = document.getElementById('day-tabs');
  wrap.innerHTML = WEEKLY_PLAN.map((d) => `
    <button class="day-tab ${d.day === state.activeDay ? 'active' : ''}" data-day="${d.day}">
      <strong>${d.short}</strong>
      <span>${d.duration}</span>
    </button>
  `).join('');

  wrap.querySelectorAll('.day-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeDay = Number(btn.dataset.day);
      renderDayTabs();
      renderDayDrills();
      const firstBlock = WEEKLY_PLAN.find((d) => d.day === state.activeDay).blocks[0];
      selectDrill(firstBlock.drillId, `${state.activeDay}-0`, firstBlock.recLevel);
    });
  });
}

function renderDayDrills() {
  const plan = WEEKLY_PLAN.find((d) => d.day === state.activeDay);
  document.getElementById('day-summary').innerHTML = `
    <h3>Giorno ${plan.day} — ${plan.title}</h3>
    <p>${plan.focus}</p>
  `;

  const list = document.getElementById('day-drill-list');
  list.innerHTML = plan.blocks.map((b, idx) => {
    const drill = getDrill(b.drillId);
    const key = `${plan.day}-${idx}`;
    const isActive = state.activeBlockKey === key;
    const isDone = state.doneBlocks.has(key);
    const pref = b.recLevel === 2 ? 'PH L2' : 'PH';
    return `
      <button class="drill-card ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}" data-id="${drill.id}" data-key="${key}" data-lvl="${b.recLevel}">
        <div class="dc-top">
          <span class="dc-phase">${isDone ? '✓ ' : ''}${b.phase}</span>
          <span class="dc-meta">
            ${drill.random ? '<span class="tag-rnd">RND</span>' : ''}
            <span>${drill.min} min</span>
          </span>
        </div>
        <div class="dc-title">${pref} - ${drill.name}</div>
        <div class="dc-desc">${drill.desc}</div>
      </button>
    `;
  }).join('');

  list.querySelectorAll('.drill-card').forEach((card) => {
    card.addEventListener('click', () => {
      selectDrill(card.dataset.id, card.dataset.key, Number(card.dataset.lvl));
      if (window.innerWidth <= 960) {
        document.getElementById('canvas-wrap')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

// Render 32-Drill Library
function renderLibraryFilters() {
  const cats = ['Tutti', ...new Set(DRILLS.map((d) => d.cat))];
  const wrap = document.getElementById('category-filters');
  wrap.innerHTML = cats.map((c) => `
    <button class="flt-btn ${c === state.activeCategory ? 'active' : ''}" data-cat="${c}">${c}</button>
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
  const filtered = state.activeCategory === 'Tutti'
    ? DRILLS
    : DRILLS.filter((d) => d.cat === state.activeCategory);
  const prefix = state.level === 2 ? 'PH L2' : 'PH';

  const list = document.getElementById('library-drill-list');
  list.innerHTML = filtered.map((d) => `
    <button class="drill-card ${d.id === state.activeDrillId && !state.activeBlockKey ? 'active' : ''}" data-id="${d.id}">
      <div class="dc-top">
        <span class="dc-phase">${d.cat.toUpperCase()}</span>
        <span class="dc-meta">
          ${d.random ? '<span class="tag-rnd">RND</span>' : ''}
          <span>${d.min} min</span>
        </span>
      </div>
      <div class="dc-title">${prefix} - ${d.name}</div>
      <div class="dc-desc">${d.desc}</div>
    </button>
  `).join('');

  list.querySelectorAll('.drill-card').forEach((card) => {
    card.addEventListener('click', () => {
      selectDrill(card.dataset.id, null);
      if (window.innerWidth <= 960) {
        document.getElementById('canvas-wrap')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

// Render 12-Week Science & Benchmark Tracker
function renderScienceTab() {
  document.getElementById('phase-grid').innerHTML = PHASES_12W.map((p) => `
    <div class="phase-card">
      <div class="phase-top"><span>${p.phase} · ${p.weeks}</span><span>${p.ratio}</span></div>
      <h3>${p.name}</h3>
      <p>${p.note}</p>
    </div>
  `).join('');

  document.getElementById('science-cards').innerHTML = SCIENCE_CARDS.map((s) => `
    <div class="sci-card">
      <div class="sci-metric">${s.metric}</div>
      <div class="sci-label">${s.label}</div>
      <div class="sci-detail">${s.detail}</div>
    </div>
  `).join('');

  renderBenchmarks();
}

function renderBenchmarks() {
  const log = document.getElementById('bench-log');
  if (!state.benchmarks.length) {
    log.innerHTML = `<div class="bench-row"><span>Nessun test registrato. Fai il primo test oggi!</span></div>`;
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

  // Subtle horizontal grid
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  [0.25, 0.5, 0.75].forEach((k) => {
    ctx.beginPath(); ctx.moveTo(0, h * k); ctx.lineTo(w, h * k); ctx.stroke();
  });

  if (state.benchmarks.length < 2) {
    ctx.fillStyle = '#8a99b3';
    ctx.font = '11px JetBrains Mono, monospace';
    ctx.fillText('Inserisci almeno 2 test per vedere il trend', 14, h / 2 + 4);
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

// Event Wiring
document.querySelectorAll('.nav-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-pill').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  });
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

document.getElementById('timer-play').addEventListener('click', toggleTimer);
document.getElementById('timer-reset').addEventListener('click', () => {
  stopTimer();
  state.timerSeconds = state.timerTotal;
  renderTimer();
});
document.getElementById('timer-done').addEventListener('click', markCurrentDone);
document.getElementById('sound-toggle').addEventListener('click', (e) => {
  state.soundEnabled = !state.soundEnabled;
  e.target.textContent = state.soundEnabled ? '🔊' : '🔇';
});

document.getElementById('bench-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const flk = Number(document.getElementById('b-flk').value);
  const ct = Number(document.getElementById('b-ct').value);
  const open = Number(document.getElementById('b-open').value);
  const date = new Date().toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' });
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
renderDayTabs();
renderLibraryFilters();
renderScienceTab();
updateProgressBadge();
selectDrill('02', '1-2', 2);
