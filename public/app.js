let equipment = [];
let templates = [];
let activeTemplateId = 'ALL';
let activeEquipment = null;
let currentLogs = [];
let equipmentChartInstance = null;
let topEquipmentChartInstance = null;
let manageSearchQuery = '';
let exercises = [];
let activeExercise = null;
let currentExerciseLogs = [];
let exerciseChartInstance = null;
let exerciseSearchQuery = '';

let timerInterval = null;
let timerSecondsLeft = 0;
let preferredTimerSeconds = Number(localStorage.getItem('gym_tracker_timer_sec')) || 120;

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js?v=3.1').catch(() => {});
}

// Bouw directe Google AI Mode link op basis van de apparaatnaam
function getAiGuideUrl(name) {
  return `https://www.google.com/search?q=${encodeURIComponent(name)}&udm=50&newwindow=1`;
}

function updateTimerButtonsUI() {
  const lbl = document.getElementById('btnTimerLabel');
  if (lbl) lbl.textContent = `${preferredTimerSeconds}s`;
  const exLbl = document.getElementById('exBtnTimerLabel');
  if (exLbl) exLbl.textContent = `${preferredTimerSeconds}s`;

  [60, 90, 120].forEach(sec => {
    const btn = document.getElementById(`timerBtn${sec}`);
    if (!btn) return;
    if (sec === preferredTimerSeconds) {
      btn.className = 'px-2.5 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 rounded-lg text-xs font-semibold';
    } else {
      btn.className = 'px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs';
    }
  });
}

function getEquipmentSvg(name, category, w = 80, h = 50) {
  const n = (name || '').toLowerCase();
  const color = category === 'Cardio' ? '#c084fc' : category === 'Handgereedschap' ? '#34d399' : '#38bdf8';

  let inner = '';
  if (n.includes('dumbbell')) {
    inner = `<line x1="20" y1="25" x2="60" y2="25"/>
      <rect x="12" y="13" width="6" height="24" rx="2" fill="${color}" fill-opacity="0.25"/>
      <rect x="6" y="17" width="5" height="16" rx="1.5" fill="${color}" fill-opacity="0.25"/>
      <rect x="62" y="13" width="6" height="24" rx="2" fill="${color}" fill-opacity="0.25"/>
      <rect x="69" y="17" width="5" height="16" rx="1.5" fill="${color}" fill-opacity="0.25"/>`;
  } else if (n.includes('barbell') || n.includes('halter') || n.includes('ez-curl')) {
    inner = `<line x1="6" y1="25" x2="74" y2="25"/>
      <rect x="12" y="10" width="5" height="30" rx="1.5" fill="${color}" fill-opacity="0.3"/>
      <rect x="19" y="15" width="4" height="20" rx="1" fill="${color}" fill-opacity="0.2"/>
      <rect x="63" y="10" width="5" height="30" rx="1.5" fill="${color}" fill-opacity="0.3"/>
      <rect x="57" y="15" width="4" height="20" rx="1" fill="${color}" fill-opacity="0.2"/>`;
  } else if (n.includes('kettlebell')) {
    inner = `<path d="M31 20 C31 9, 49 9, 49 20"/>
      <circle cx="40" cy="30" r="13" fill="${color}" fill-opacity="0.22"/>
      <line x1="33" y1="42" x2="47" y2="42"/>`;
  } else if (n.includes('loopband') || n.includes('treadmill')) {
    inner = `<line x1="14" y1="38" x2="66" y2="38"/>
      <path d="M18 38 L22 33 L62 33 L66 38" fill="${color}" fill-opacity="0.2"/>
      <line x1="56" y1="33" x2="64" y2="12"/>
      <line x1="58" y1="12" x2="68" y2="10"/>`;
  } else if (n.includes('roei') || n.includes('skierg')) {
    inner = `<circle cx="20" cy="24" r="10" fill="${color}" fill-opacity="0.2"/>
      <line x1="20" y1="34" x2="66" y2="34"/>
      <line x1="30" y1="24" x2="46" y2="24"/>
      <rect x="44" y="29" width="12" height="5" rx="1.5" fill="${color}" fill-opacity="0.35"/>
      <line x1="16" y1="34" x2="12" y2="42"/>
      <line x1="62" y1="34" x2="66" y2="42"/>`;
  } else if (n.includes('fiets') || n.includes('bike') || n.includes('crosstrainer')) {
    inner = `<circle cx="24" cy="34" r="9" fill="${color}" fill-opacity="0.2"/>
      <circle cx="56" cy="34" r="9" fill="${color}" fill-opacity="0.2"/>
      <path d="M24 34 L38 20 L52 34 L38 34 Z"/>
      <line x1="38" y1="20" x2="34" y2="14"/>
      <line x1="29" y1="14" x2="39" y2="14"/>
      <line x1="56" y1="34" x2="58" y2="14"/>
      <line x1="54" y1="14" x2="64" y2="12"/>`;
  } else if (n.includes('stairmaster') || n.includes('trap')) {
    inner = `<path d="M18 40 L18 32 L30 32 L30 24 L42 24 L42 16 L54 16 L54 40 Z" fill="${color}" fill-opacity="0.2"/>
      <line x1="54" y1="16" x2="62" y2="10"/>
      <line x1="62" y1="10" x2="62" y2="40"/>`;
  } else if (n.includes('bench') || n.includes('preacher')) {
    inner = `<line x1="16" y1="30" x2="64" y2="30" stroke-width="4"/>
      <line x1="24" y1="30" x2="20" y2="42"/>
      <line x1="56" y1="30" x2="60" y2="42"/>
      <line x1="54" y1="14" x2="54" y2="30"/>
      <circle cx="54" cy="14" r="3" fill="${color}"/>
      <line x1="42" y1="14" x2="66" y2="14" stroke-width="2"/>`;
  } else if (n.includes('leg press') || n.includes('squat') || n.includes('smith')) {
    inner = `<line x1="16" y1="40" x2="64" y2="40"/>
      <line x1="22" y1="40" x2="22" y2="10"/>
      <line x1="58" y1="40" x2="58" y2="10"/>
      <line x1="12" y1="22" x2="68" y2="22"/>
      <rect x="16" y="15" width="4" height="14" fill="${color}" fill-opacity="0.35"/>
      <rect x="60" y="15" width="4" height="14" fill="${color}" fill-opacity="0.35"/>`;
  } else if (n.includes('cable') || n.includes('pulley') || n.includes('lat') || n.includes('row')) {
    inner = `<rect x="18" y="8" width="12" height="34" rx="2" fill="${color}" fill-opacity="0.2"/>
      <line x1="30" y1="10" x2="58" y2="10"/>
      <line x1="52" y1="10" x2="52" y2="28" stroke-width="2"/>
      <line x1="44" y1="28" x2="60" y2="28"/>
      <line x1="14" y1="42" x2="64" y2="42"/>`;
  } else if (n.includes('springtouw')) {
    inner = `<rect x="14" y="12" width="6" height="14" rx="2" fill="${color}" fill-opacity="0.3"/>
      <rect x="60" y="12" width="6" height="14" rx="2" fill="${color}" fill-opacity="0.3"/>
      <path d="M17 26 C17 44, 63 44, 63 26"/>`;
  } else if (n.includes('ball') || n.includes('roller') || n.includes('ab ')) {
    inner = `<circle cx="40" cy="25" r="15" fill="${color}" fill-opacity="0.22"/>
      <line x1="25" y1="25" x2="55" y2="25" stroke-width="2"/>
      <line x1="40" y1="10" x2="40" y2="40" stroke-width="2"/>`;
  } else {
    inner = `<rect x="22" y="10" width="36" height="30" rx="4" fill="${color}" fill-opacity="0.15"/>
      <line x1="30" y1="20" x2="50" y2="20"/>
      <line x1="30" y1="28" x2="50" y2="28"/>
      <line x1="16" y1="40" x2="64" y2="40"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 80 50" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="display:block;max-width:100%;max-height:100%;">${inner}</svg>`;
}

const tabs = {
  workout: { btn: document.getElementById('tabWorkout'), view: document.getElementById('viewWorkout') },
  exercises: { btn: document.getElementById('tabExercises'), view: document.getElementById('viewExercises') },
  stats: { btn: document.getElementById('tabStats'), view: document.getElementById('viewStats') },
  equipment: { btn: document.getElementById('tabEquipment'), view: document.getElementById('viewEquipment') }
};

Object.keys(tabs).forEach(key => {
  tabs[key].btn.addEventListener('click', () => switchTab(key));
});

function switchTab(activeKey) {
  Object.keys(tabs).forEach(key => {
    const isActive = key === activeKey;
    tabs[key].view.classList.toggle('hidden', !isActive);
    tabs[key].btn.className = isActive
      ? 'px-3.5 py-2 rounded-lg text-sm font-medium bg-emerald-500 text-slate-950 transition'
      : 'px-3.5 py-2 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 transition';
  });
  if (activeKey === 'stats') loadStats();
  if (activeKey === 'exercises') renderExercisesView();
}

function getCategoryStyle(category) {
  switch (category) {
    case 'Apparaat': return { badge: 'bg-sky-500/15 text-sky-400 border-sky-500/30', icon: '⚙️' };
    case 'Handgereedschap': return { badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', icon: '🏋️' };
    case 'Cardio': return { badge: 'bg-purple-500/15 text-purple-400 border-purple-500/30', icon: '🏃' };
    default: return { badge: 'bg-slate-700/40 text-slate-300 border-slate-600/40', icon: '🔹' };
  }
}

async function fetchAll() {
  const [eqRes, tplRes, exRes] = await Promise.all([
    fetch('/api/equipment'),
    fetch('/api/templates'),
    fetch('/api/exercises')
  ]);
  equipment = await eqRes.json();
  templates = await tplRes.json();
  exercises = await exRes.json();
  renderTemplateFilterBar();
  renderWorkoutView();
  renderEquipmentManageView();
  renderTemplateManageView();
  populateExerciseEquipmentSelects();
  renderExercisesView();
  loadStats();
}

async function loadStats() {
  const res = await fetch('/api/stats');
  const s = await res.json();
  document.getElementById('kpiWeekLogs').textContent = s.week_logs;
  document.getElementById('kpiVolume').textContent = `${s.total_volume_30d.toLocaleString('nl-NL')} kg`;
  document.getElementById('kpiStreak').textContent = `${s.streak} d`;
  document.getElementById('kpiPrs').textContent = s.pr_count;
  renderHeatmap(s.heatmap);
  renderTopEquipmentChart(s.top_equipment);
}

function renderHeatmap(dayMap) {
  const grid = document.getElementById('heatmapGrid');
  if (!grid) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const jsDay = today.getDay();
  const isoDay = (jsDay + 6) % 7;

  const currentMonday = new Date(today);
  currentMonday.setDate(today.getDate() - isoDay);

  const weeks = 13;
  const startMonday = new Date(currentMonday);
  startMonday.setDate(currentMonday.getDate() - (weeks - 1) * 7);

  let html = '';
  for (let w = 0; w < weeks; w++) {
    html += '<div class="flex flex-col gap-1">';
    for (let d = 0; d < 7; d++) {
      const date = new Date(startMonday);
      date.setDate(startMonday.getDate() + w * 7 + d);
      const isFuture = date > today;
      const key = date.toISOString().slice(0, 10);
      const count = dayMap[key] || 0;
      let color = 'bg-slate-800';
      if (isFuture) color = 'bg-slate-900/40';
      else if (count >= 6) color = 'bg-emerald-400';
      else if (count >= 3) color = 'bg-emerald-600';
      else if (count >= 1) color = 'bg-emerald-900';

      const dayNames = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];
      const title = isFuture ? `${dayNames[d]} ${key}` : `${dayNames[d]} ${key}: ${count} sets`;
      html += `<div class="heatmap-cell ${color}" title="${title}"></div>`;
    }
    html += '</div>';
  }
  grid.innerHTML = html;
}

function renderTopEquipmentChart(items) {
  const ctx = document.getElementById('topEquipmentChart');
  if (!ctx) return;
  if (topEquipmentChartInstance) topEquipmentChartInstance.destroy();
  topEquipmentChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: items.map(i => i.name),
      datasets: [{
        label: 'Aantal sets (30 dagen)',
        data: items.map(i => i.sets_count),
        backgroundColor: 'rgba(16, 185, 129, 0.7)',
        borderColor: '#10b981',
        borderWidth: 1,
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#94a3b8' }, grid: { display: false } },
        y: { beginAtZero: true, ticks: { color: '#94a3b8', stepSize: 1 }, grid: { color: '#1e293b' } }
      }
    }
  });
}

function formatSummary(item) {
  const parts = [];
  if (item.track_reps && item.last_reps != null) parts.push(`${item.last_reps} reps`);
  if (item.track_kg && item.last_kg != null) parts.push(`${item.last_kg} kg`);
  if (item.track_minutes && item.last_minutes != null) parts.push(`${item.last_minutes} min`);
  if (item.track_distance && item.last_distance != null) parts.push(`${item.last_distance} km`);
  return parts.length ? parts.join(' • ') : 'Nog niets gelogd';
}

function renderTemplateFilterBar() {
  const bar = document.getElementById('templateFilterBar');
  const btnClass = (active) => active
    ? 'px-3 py-1 rounded-full text-xs font-medium bg-emerald-500 text-slate-950 transition'
    : 'px-3 py-1 rounded-full text-xs font-medium bg-slate-900 border border-slate-700 text-slate-300 hover:border-emerald-500 transition';
  let html = `<button onclick="setTemplateFilter('ALL')" class="${btnClass(activeTemplateId === 'ALL')}">Alles</button>`;
  templates.forEach(t => {
    html += `<button onclick="setTemplateFilter(${t.id})" class="${btnClass(activeTemplateId === t.id)}">${t.name}</button>`;
  });
  bar.innerHTML = html;
}

function setTemplateFilter(id) {
  activeTemplateId = id;
  renderTemplateFilterBar();
  renderWorkoutView();
}

function renderWorkoutView() {
  const list = document.getElementById('workoutList');
  const empty = document.getElementById('emptyWorkout');
  let available = equipment.filter(e => e.available === 1);
  if (activeTemplateId !== 'ALL') {
    const tpl = templates.find(t => t.id === activeTemplateId);
    if (tpl) available = available.filter(e => tpl.equipment_ids.includes(e.id));
  }
  if (available.length === 0) {
    list.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');
  list.innerHTML = available.map(item => {
    const style = getCategoryStyle(item.category);
    const hasLast = item.last_logged_at != null;
    const svg = getEquipmentSvg(item.name, item.category, 108, 68);
    const aiUrl = getAiGuideUrl(item.name);
    return `
      <div class="bg-slate-900 border border-slate-800 hover:border-emerald-500/60 rounded-xl overflow-hidden flex flex-col justify-between transition">
        <div class="h-24 bg-slate-950/90 border-b border-slate-800 flex items-center justify-center relative">
          ${svg}
          <span class="absolute top-2 right-2 text-[10px] px-2 py-0.5 rounded-full border ${style.badge}">${style.icon} ${item.category}</span>
        </div>
        <div class="p-4 flex-1 flex flex-col justify-between">
          <div>
            <div class="flex items-start justify-between gap-2">
              <h3 class="font-semibold text-white text-base leading-snug">${item.name}</h3>
              <a href="${aiUrl}" target="_blank" rel="noopener noreferrer"
                title="Bekijk uitleg in Google AI Mode"
                class="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/40 font-medium transition shrink-0 mt-0.5">
                ✨ Uitleg
              </a>
            </div>
            <p class="text-sm text-emerald-400 font-medium mt-1">${formatSummary(item)}</p>
            ${hasLast ? `<p class="text-xs text-slate-500 mt-1">Laatst: ${new Date(item.last_logged_at + 'Z').toLocaleString('nl-NL')}</p>` : ''}
          </div>
          <div class="mt-4 flex gap-2">
            <button onclick="openLogModal(${item.id})"
              class="flex-1 bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-slate-200 font-medium py-2 rounded-lg text-xs transition">
              + Loggen &amp; grafiek
            </button>
            ${hasLast ? `
              <button onclick="quickRepeatSet(${item.id}, true)" title="Herhaal vorige set en start timer"
                class="px-3 bg-emerald-500/15 hover:bg-emerald-500 hover:text-slate-950 text-emerald-400 border border-emerald-500/30 font-semibold py-2 rounded-lg text-xs transition">
                +1 set
              </button>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

async function quickRepeatSet(id, withTimer = true) {
  const item = equipment.find(e => e.id === id);
  if (!item) return;
  try {
    const res = await fetch('/api/logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        equipment_id: id,
        reps: item.last_reps,
        kg: item.last_kg,
        minutes: item.last_minutes,
        distance: item.last_distance,
        notes: 'Herhaalde set'
      })
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Opslaan mislukt');
    if (result.is_pr) showPrToast();
    showStatusToast(withTimer ? `Set toegevoegd! Timer (${preferredTimerSeconds}s)` : 'Set toegevoegd!');
    if (withTimer) startTimer(preferredTimerSeconds);
    fetchAll();
  } catch (err) {
    alert('Fout bij opslaan: ' + err.message);
  }
}

document.getElementById('equipmentSearch').addEventListener('input', (e) => {
  manageSearchQuery = e.target.value.toLowerCase();
  renderEquipmentManageView();
});

function renderEquipmentManageView() {
  const list = document.getElementById('equipmentManageList');
  const activeCount = equipment.filter(e => e.available === 1).length;
  document.getElementById('equipmentCount').textContent = `${activeCount} / ${equipment.length} actief`;

  const filtered = equipment.filter(item =>
    item.name.toLowerCase().includes(manageSearchQuery) ||
    item.category.toLowerCase().includes(manageSearchQuery)
  );

  list.innerHTML = filtered.map(item => `
    <li class="px-4 py-2.5 flex items-center justify-between gap-3">
      <label class="flex items-center gap-3 cursor-pointer flex-1 min-w-0">
        <input type="checkbox" ${item.available ? 'checked' : ''}
          onchange="toggleEquipment(${item.id}, this.checked)"
          class="w-5 h-5 accent-emerald-500 shrink-0" />
        <div class="w-14 h-10 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0 p-0.5">
          ${getEquipmentSvg(item.name, item.category, 48, 30)}
        </div>
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-medium ${item.available ? 'text-white' : 'text-slate-500 line-through'} truncate">${item.name}</span>
            <a href="${getAiGuideUrl(item.name)}" target="_blank" rel="noopener noreferrer"
              onclick="event.stopPropagation()"
              title="Bekijk uitleg in Google AI Mode"
              class="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-500/15 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/40 font-medium transition shrink-0">
              ✨ Uitleg
            </a>
          </div>
          <div class="text-xs text-slate-400">${item.category}</div>
        </div>
      </label>
      <button onclick="deleteEquipment(${item.id})" class="text-slate-500 hover:text-red-400 px-2 py-1 text-sm shrink-0" title="Verwijderen">✕</button>
    </li>
  `).join('');
}

function renderTemplateManageView() {
  const eqBox = document.getElementById('tplEquipmentCheckboxes');
  eqBox.innerHTML = equipment.filter(e => e.available === 1).map(e => `
    <label class="flex items-center gap-1.5 bg-slate-950 border border-slate-700 px-2.5 py-1.5 rounded-lg cursor-pointer hover:border-sky-500">
      <input type="checkbox" class="tpl-eq-cb accent-sky-500" value="${e.id}" />
      <span>${e.name}</span>
    </label>
  `).join('');

  const list = document.getElementById('templateManageList');
  if (!templates.length) {
    list.innerHTML = '<li class="py-2 text-xs text-slate-500">Nog geen schema’s aangemaakt.</li>';
    return;
  }
  list.innerHTML = templates.map(t => {
    const names = t.equipment_ids.map(id => equipment.find(e => e.id === id)?.name).filter(Boolean).join(', ');
    return `
      <li class="py-2.5 flex items-center justify-between gap-2">
        <div>
          <div class="font-medium text-sm text-white">${t.name}</div>
          <div class="text-xs text-slate-400">${names || 'Geen apparatuur geselecteerd'}</div>
        </div>
        <button onclick="deleteTemplate(${t.id})" class="text-slate-500 hover:text-red-400 text-sm px-2">✕</button>
      </li>
    `;
  }).join('');
}

async function toggleEquipment(id, available) {
  await fetch(`/api/equipment/${id}/toggle`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ available })
  });
  fetchAll();
}

async function deleteEquipment(id) {
  if (!confirm('Weet je zeker dat je dit apparaat en alle bijbehorende logs wilt verwijderen?')) return;
  await fetch(`/api/equipment/${id}`, { method: 'DELETE' });
  fetchAll();
}

async function deleteTemplate(id) {
  await fetch(`/api/templates/${id}`, { method: 'DELETE' });
  if (activeTemplateId === id) activeTemplateId = 'ALL';
  fetchAll();
}

document.getElementById('addEquipmentForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    name: document.getElementById('eqName').value,
    category: document.getElementById('eqCategory').value,
    track_reps: document.getElementById('trackReps').checked,
    track_kg: document.getElementById('trackKg').checked,
    track_minutes: document.getElementById('trackMinutes').checked,
    track_distance: document.getElementById('trackDistance').checked
  };
  await fetch('/api/equipment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  e.target.reset();
  document.getElementById('trackReps').checked = true;
  document.getElementById('trackKg').checked = true;
  showStatusToast('Apparaat toegevoegd!');
  fetchAll();
});

document.getElementById('addTemplateForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('tplName').value;
  const equipment_ids = Array.from(document.querySelectorAll('.tpl-eq-cb:checked')).map(cb => Number(cb.value));
  await fetch('/api/templates', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, equipment_ids })
  });
  e.target.reset();
  showStatusToast('Schema opgeslagen!');
  fetchAll();
});

const modal = document.getElementById('logModal');
document.getElementById('closeModal').addEventListener('click', () => modal.classList.add('hidden'));

async function openLogModal(id) {
  activeEquipment = equipment.find(e => e.id === id);
  if (!activeEquipment) return;

  updateTimerButtonsUI();
  document.getElementById('logError').classList.add('hidden');
  document.getElementById('modalIllustration').innerHTML = getEquipmentSvg(activeEquipment.name, activeEquipment.category, 56, 36);
  document.getElementById('modalTitle').textContent = activeEquipment.name;
  document.getElementById('modalAiGuideLink').href = getAiGuideUrl(activeEquipment.name);
  document.getElementById('modalSubtitle').textContent = activeEquipment.category;
  document.getElementById('logEquipmentId').value = id;
  document.getElementById('logNotes').value = '';

  const fields = document.getElementById('logFields');
  fields.innerHTML = '';
  if (activeEquipment.track_reps) {
    fields.innerHTML += `<input type="number" step="1" id="inputReps" placeholder="Reps" value="${activeEquipment.last_reps ?? ''}" class="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm" />`;
  }
  if (activeEquipment.track_kg) {
    fields.innerHTML += `<input type="number" step="0.5" id="inputKg" placeholder="KG" value="${activeEquipment.last_kg ?? ''}" class="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm" />`;
  }
  if (activeEquipment.track_minutes) {
    fields.innerHTML += `<input type="number" step="0.5" id="inputMinutes" placeholder="Minuten" value="${activeEquipment.last_minutes ?? ''}" class="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm" />`;
  }
  if (activeEquipment.track_distance) {
    fields.innerHTML += `<input type="number" step="0.01" id="inputDistance" placeholder="Afstand (km)" value="${activeEquipment.last_distance ?? ''}" class="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm" />`;
  }

  const sel = document.getElementById('chartMetricSelect');
  sel.innerHTML = '';
  if (activeEquipment.track_kg) sel.innerHTML += `<option value="kg">KG</option>`;
  if (activeEquipment.track_reps && activeEquipment.track_kg) sel.innerHTML += `<option value="volume">Volume (reps×kg)</option>`;
  if (activeEquipment.track_reps) sel.innerHTML += `<option value="reps">Reps</option>`;
  if (activeEquipment.track_distance) sel.innerHTML += `<option value="distance">Afstand (km)</option>`;
  if (activeEquipment.track_minutes) sel.innerHTML += `<option value="minutes">Minuten</option>`;

  await loadHistory(id);
  modal.classList.remove('hidden');
}

async function loadHistory(id) {
  const res = await fetch(`/api/equipment/${id}/logs`);
  currentLogs = await res.json();
  const ul = document.getElementById('logHistory');
  if (!currentLogs.length) {
    ul.innerHTML = '<li class="text-slate-500">Nog geen historie voor dit apparaat.</li>';
  } else {
    ul.innerHTML = currentLogs.map(l => {
      const parts = [];
      if (l.reps != null) parts.push(`${l.reps} reps`);
      if (l.kg != null) parts.push(`${l.kg} kg`);
      if (l.minutes != null) parts.push(`${l.minutes} min`);
      if (l.distance != null) parts.push(`${l.distance} km`);
      return `
        <li class="bg-slate-950 border ${l.is_pr ? 'border-amber-500/50' : 'border-slate-800'} rounded-lg px-3 py-2 flex justify-between items-center">
          <div>
            <div class="text-slate-100 font-medium flex items-center gap-2">
              <span>${parts.join(' • ') || '-'}</span>
              ${l.is_pr ? '<span class="text-[10px] bg-amber-500 text-slate-950 font-bold px-1.5 py-0.5 rounded">🏆 PR</span>' : ''}
            </div>
            <div class="text-xs text-slate-500">${new Date(l.logged_at + 'Z').toLocaleString('nl-NL')} ${l.notes ? `— ${l.notes}` : ''}</div>
          </div>
          <button onclick="deleteLog(${l.id}, ${id})" class="text-slate-500 hover:text-red-400 text-xs">✕</button>
        </li>
      `;
    }).join('');
  }
  renderEquipmentChart();
}

function renderEquipmentChart() {
  const ctx = document.getElementById('equipmentChart');
  if (!ctx) return;
  if (equipmentChartInstance) equipmentChartInstance.destroy();
  const metric = document.getElementById('chartMetricSelect').value;
  const chrono = [...currentLogs].reverse().slice(-20);
  const labels = chrono.map(l => new Date(l.logged_at + 'Z').toLocaleDateString('nl-NL', { day: '2-digit', month: '2-digit' }));
  const data = chrono.map(l => metric === 'volume' ? (l.reps || 1) * (l.kg || 0) : (l[metric] ?? null));
  equipmentChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: metric.toUpperCase(),
        data,
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.15)',
        fill: true,
        tension: 0.35,
        pointRadius: 4,
        pointBackgroundColor: chrono.map(l => l.is_pr ? '#f59e0b' : '#10b981')
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { display: false } },
        y: { ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { color: '#1e293b' } }
      }
    }
  });
}

async function submitLog(withTimer) {
  const errBox = document.getElementById('logError');
  const btnOnly = document.getElementById('btnAddOnly');
  const btnTimer = document.getElementById('btnAddAndTimer');
  errBox.classList.add('hidden');
  btnOnly.disabled = true;
  btnTimer.disabled = true;

  try {
    const payload = {
      equipment_id: Number(document.getElementById('logEquipmentId').value),
      reps: document.getElementById('inputReps')?.value,
      kg: document.getElementById('inputKg')?.value,
      minutes: document.getElementById('inputMinutes')?.value,
      distance: document.getElementById('inputDistance')?.value,
      notes: document.getElementById('logNotes').value
    };
    const res = await fetch('/api/logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Serverfout bij opslaan');

    if (result.is_pr) showPrToast();
    showStatusToast(withTimer ? `Set opgeslagen! Timer (${preferredTimerSeconds}s)` : 'Set opgeslagen!');
    if (withTimer) startTimer(preferredTimerSeconds);
    await fetchAll();
    await loadHistory(payload.equipment_id);
  } catch (err) {
    errBox.textContent = 'Fout bij opslaan: ' + err.message;
    errBox.classList.remove('hidden');
  } finally {
    btnOnly.disabled = false;
    btnTimer.disabled = false;
  }
}

document.getElementById('logForm').addEventListener('submit', (e) => {
  e.preventDefault();
  submitLog(true);
});

async function deleteLog(logId, equipmentId) {
  await fetch(`/api/logs/${logId}`, { method: 'DELETE' });
  await fetchAll();
  await loadHistory(equipmentId);
}

function updateTimerDisplay() {
  const m = String(Math.floor(timerSecondsLeft / 60)).padStart(2, '0');
  const s = String(timerSecondsLeft % 60).padStart(2, '0');
  document.getElementById('timerDisplay').textContent = `${m}:${s}`;
}

function startTimer(seconds) {
  preferredTimerSeconds = seconds;
  localStorage.setItem('gym_tracker_timer_sec', String(seconds));
  updateTimerButtonsUI();

  clearInterval(timerInterval);
  timerSecondsLeft = seconds;
  updateTimerDisplay();
  const bar = document.getElementById('restTimerBar');
  bar.classList.add('timer-active');
  timerInterval = setInterval(() => {
    timerSecondsLeft--;
    updateTimerDisplay();
    if (timerSecondsLeft <= 0) {
      clearInterval(timerInterval);
      bar.classList.remove('timer-active');
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.25);
      } catch (e) {}
    }
  }, 1000);
}

function stopTimer() {
  clearInterval(timerInterval);
  
// ---- OEFENINGEN (v3.1) ----
function populateExerciseEquipmentSelects() {
  const activeEq = equipment.filter(e => e.available === 1);
  const exSel = document.getElementById('exEquipment');
  const filterSel = document.getElementById('exerciseFilterEquipment');
  if (exSel) {
    const prev = exSel.value;
    exSel.innerHTML = '<option value="">Kies apparaat (Mijn Gym)...</option>' +
      activeEq.map(e => `<option value="${e.name}">${e.name}</option>`).join('');
    if (prev) exSel.value = prev;
  }
  if (filterSel) {
    const prev = filterSel.value;
    filterSel.innerHTML = '<option value="ALL">Alle actieve apparatuur</option>' +
      activeEq.map(e => `<option value="${e.name}">${e.name}</option>`).join('');
    if (prev && Array.from(filterSel.options).some(o => o.value === prev)) {
      filterSel.value = prev;
    } else {
      filterSel.value = 'ALL';
    }
  }
}

document.getElementById('exerciseSearch')?.addEventListener('input', (e) => {
  exerciseSearchQuery = e.target.value.toLowerCase();
  renderExercisesView();
});

function getYoutubeUrl(ex) {
  if (ex.youtube_url && ex.youtube_url.trim()) return ex.youtube_url.trim();
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(ex.name + ' shorts tutorial')}`;
}

function renderExercisesView() {
  const list = document.getElementById('exercisesList');
  const empty = document.getElementById('emptyExercises');
  if (!list || !empty) return;

  const activeNames = new Set(equipment.filter(e => e.available === 1).map(e => e.name));
  const filterEq = document.getElementById('exerciseFilterEquipment')?.value || 'ALL';

  const visible = exercises.filter(ex => {
    const matchesGym = !ex.equipment_name || activeNames.has(ex.equipment_name);
    const matchesFilter = filterEq === 'ALL' || ex.equipment_name === filterEq;
    const matchesSearch = !exerciseSearchQuery ||
      ex.name.toLowerCase().includes(exerciseSearchQuery) ||
      (ex.muscle_group || '').toLowerCase().includes(exerciseSearchQuery) ||
      (ex.equipment_name || '').toLowerCase().includes(exerciseSearchQuery);
    return matchesGym && matchesFilter && matchesSearch;
  });

  if (visible.length === 0) {
    list.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');

  list.innerHTML = visible.map(ex => {
    const hasLast = ex.last_logged_at != null;
    const ytUrl = getYoutubeUrl(ex);
    return `
      <div class="bg-slate-900 border border-slate-800 hover:border-emerald-500/60 rounded-xl p-4 flex flex-col justify-between transition">
        <div>
          <div class="flex items-start justify-between gap-2">
            <h3 class="font-semibold text-white text-base leading-snug">${ex.name}</h3>
            <a href="${ytUrl}" target="_blank" rel="noopener noreferrer"
              title="Bekijk korte YouTube video"
              class="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-red-500/15 hover:bg-red-500/30 text-red-300 border border-red-500/40 font-medium transition shrink-0 mt-0.5">
              ▶ Video
            </a>
          </div>
          <div class="flex flex-wrap gap-1.5 mt-1.5">
            ${ex.equipment_name ? `<span class="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">⚙️ ${ex.equipment_name}</span>` : ''}
            ${ex.muscle_group ? `<span class="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">${ex.muscle_group}</span>` : ''}
          </div>
          ${ex.notes ? `<p class="text-xs text-slate-400 mt-2">${ex.notes}</p>` : ''}
          <p class="text-sm text-emerald-400 font-medium mt-2">${formatSummary(ex)}</p>
          ${hasLast ? `<p class="text-xs text-slate-500 mt-0.5">Laatst: ${new Date(ex.last_logged_at + 'Z').toLocaleString('nl-NL')}</p>` : ''}
        </div>
        <div class="mt-4 flex gap-2">
          <button onclick="openExerciseLogModal(${ex.id})"
            class="flex-1 bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-slate-200 font-medium py-2 rounded-lg text-xs transition">
            + Loggen &amp; grafiek
          </button>
          <button onclick="startEditExercise(${ex.id})" title="Bewerken"
            class="px-2.5 bg-slate-800 hover:bg-sky-500/20 text-sky-400 border border-slate-700 rounded-lg text-xs transition">
            ✎
          </button>
          <button onclick="deleteExercise(${ex.id})" title="Verwijderen"
            class="px-2.5 bg-slate-800 hover:bg-red-500/20 text-red-400 border border-slate-700 rounded-lg text-xs transition">
            ✕
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function startEditExercise(id) {
  const ex = exercises.find(e => e.id === id);
  if (!ex) return;
  document.getElementById('editExerciseId').value = ex.id;
  document.getElementById('exName').value = ex.name;
  document.getElementById('exEquipment').value = ex.equipment_name || '';
  document.getElementById('exMuscle').value = ex.muscle_group || '';
  document.getElementById('exYoutube').value = ex.youtube_url || '';
  document.getElementById('exNotes').value = ex.notes || '';
  document.getElementById('exTrackReps').checked = !!ex.track_reps;
  document.getElementById('exTrackKg').checked = !!ex.track_kg;
  document.getElementById('exTrackMinutes').checked = !!ex.track_minutes;
  document.getElementById('exTrackDistance').checked = !!ex.track_distance;
  document.getElementById('exerciseFormTitle').textContent = 'Oefening bewerken';
  document.getElementById('exSubmitBtn').textContent = 'Wijzigingen opslaan';
  document.getElementById('cancelEditExercise').classList.remove('hidden');
  document.getElementById('exerciseForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function resetExerciseForm() {
  document.getElementById('exerciseForm')?.reset();
  document.getElementById('editExerciseId').value = '';
  document.getElementById('exTrackReps').checked = true;
  document.getElementById('exTrackKg').checked = true;
  document.getElementById('exTrackMinutes').checked = false;
  document.getElementById('exTrackDistance').checked = false;
  document.getElementById('exerciseFormTitle').textContent = 'Nieuwe oefening toevoegen';
  document.getElementById('exSubmitBtn').textContent = '+ Oefening opslaan';
  document.getElementById('cancelEditExercise').classList.add('hidden');
}

document.getElementById('exerciseForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('editExerciseId').value;
  const payload = {
    name: document.getElementById('exName').value,
    equipment_name: document.getElementById('exEquipment').value,
    muscle_group: document.getElementById('exMuscle').value,
    youtube_url: document.getElementById('exYoutube').value,
    notes: document.getElementById('exNotes').value,
    track_reps: document.getElementById('exTrackReps').checked,
    track_kg: document.getElementById('exTrackKg').checked,
    track_minutes: document.getElementById('exTrackMinutes').checked,
    track_distance: document.getElementById('exTrackDistance').checked
  };
  if (id) {
    await fetch(`/api/exercises/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    showStatusToast('Oefening bijgewerkt!');
  } else {
    await fetch('/api/exercises', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    showStatusToast('Oefening toegevoegd!');
  }
  resetExerciseForm();
  fetchAll();
});

async function deleteExercise(id) {
  if (!confirm('Weet je zeker dat je deze oefening en alle bijbehorende logs wilt verwijderen?')) return;
  await fetch(`/api/exercises/${id}`, { method: 'DELETE' });
  showStatusToast('Oefening verwijderd.');
  fetchAll();
}

const exModal = document.getElementById('exerciseLogModal');
document.getElementById('closeExModal')?.addEventListener('click', () => exModal.classList.add('hidden'));

async function openExerciseLogModal(id) {
  activeExercise = exercises.find(e => e.id === id);
  if (!activeExercise) return;

  updateTimerButtonsUI();
  document.getElementById('exLogError').classList.add('hidden');
  document.getElementById('exModalTitle').textContent = activeExercise.name;
  document.getElementById('exModalYoutubeLink').href = getYoutubeUrl(activeExercise);
  document.getElementById('exModalSubtitle').textContent = [activeExercise.equipment_name, activeExercise.muscle_group].filter(Boolean).join(' • ');
  document.getElementById('logExerciseId').value = id;
  document.getElementById('exLogNotes').value = '';

  const fields = document.getElementById('exLogFields');
  fields.innerHTML = '';
  if (activeExercise.track_reps) {
    fields.innerHTML += `<input type="number" step="1" id="exInputReps" placeholder="Reps" value="${activeExercise.last_reps ?? ''}" class="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm" />`;
  }
  if (activeExercise.track_kg) {
    fields.innerHTML += `<input type="number" step="0.5" id="exInputKg" placeholder="KG" value="${activeExercise.last_kg ?? ''}" class="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm" />`;
  }
  if (activeExercise.track_minutes) {
    fields.innerHTML += `<input type="number" step="0.5" id="exInputMinutes" placeholder="Minuten" value="${activeExercise.last_minutes ?? ''}" class="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm" />`;
  }
  if (activeExercise.track_distance) {
    fields.innerHTML += `<input type="number" step="0.01" id="exInputDistance" placeholder="Afstand (km)" value="${activeExercise.last_distance ?? ''}" class="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm" />`;
  }

  const sel = document.getElementById('exChartMetricSelect');
  sel.innerHTML = '';
  if (activeExercise.track_kg) sel.innerHTML += `<option value="kg">KG</option>`;
  if (activeExercise.track_reps && activeExercise.track_kg) sel.innerHTML += `<option value="volume">Volume (reps×kg)</option>`;
  if (activeExercise.track_reps) sel.innerHTML += `<option value="reps">Reps</option>`;
  if (activeExercise.track_distance) sel.innerHTML += `<option value="distance">Afstand (km)</option>`;
  if (activeExercise.track_minutes) sel.innerHTML += `<option value="minutes">Minuten</option>`;

  await loadExerciseHistory(id);
  exModal.classList.remove('hidden');
}

async function loadExerciseHistory(id) {
  const res = await fetch(`/api/exercises/${id}/logs`);
  currentExerciseLogs = await res.json();
  const ul = document.getElementById('exLogHistory');
  if (!currentExerciseLogs.length) {
    ul.innerHTML = '<li class="text-slate-500">Nog geen historie voor deze oefening.</li>';
  } else {
    ul.innerHTML = currentExerciseLogs.map(l => {
      const parts = [];
      if (l.reps != null) parts.push(`${l.reps} reps`);
      if (l.kg != null) parts.push(`${l.kg} kg`);
      if (l.minutes != null) parts.push(`${l.minutes} min`);
      if (l.distance != null) parts.push(`${l.distance} km`);
      return `
        <li class="bg-slate-950 border ${l.is_pr ? 'border-amber-500/50' : 'border-slate-800'} rounded-lg px-3 py-2 flex justify-between items-center">
          <div>
            <div class="text-slate-100 font-medium flex items-center gap-2">
              <span>${parts.join(' • ') || '-'}</span>
              ${l.is_pr ? '<span class="text-[10px] bg-amber-500 text-slate-950 font-bold px-1.5 py-0.5 rounded">🏆 PR</span>' : ''}
            </div>
            <div class="text-xs text-slate-500">${new Date(l.logged_at + 'Z').toLocaleString('nl-NL')} ${l.notes ? `— ${l.notes}` : ''}</div>
          </div>
          <button onclick="deleteExerciseLog(${l.id}, ${id})" class="text-slate-500 hover:text-red-400 text-xs">✕</button>
        </li>
      `;
    }).join('');
  }
  renderExerciseChart();
}

function renderExerciseChart() {
  const ctx = document.getElementById('exerciseChart');
  if (!ctx) return;
  if (exerciseChartInstance) exerciseChartInstance.destroy();
  const metric = document.getElementById('exChartMetricSelect').value;
  const chrono = [...currentExerciseLogs].reverse().slice(-20);
  const labels = chrono.map(l => new Date(l.logged_at + 'Z').toLocaleDateString('nl-NL', { day: '2-digit', month: '2-digit' }));
  const data = chrono.map(l => metric === 'volume' ? (l.reps || 1) * (l.kg || 0) : (l[metric] ?? null));
  exerciseChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: metric.toUpperCase(),
        data,
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.15)',
        fill: true,
        tension: 0.35,
        pointRadius: 4,
        pointBackgroundColor: chrono.map(l => l.is_pr ? '#f59e0b' : '#10b981')
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { display: false } },
        y: { ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { color: '#1e293b' } }
      }
    }
  });
}

async function submitExerciseLog(withTimer) {
  const errBox = document.getElementById('exLogError');
  const btnOnly = document.getElementById('exBtnAddOnly');
  const btnTimer = document.getElementById('exBtnAddAndTimer');
  errBox.classList.add('hidden');
  btnOnly.disabled = true;
  btnTimer.disabled = true;

  try {
    const payload = {
      exercise_id: Number(document.getElementById('logExerciseId').value),
      reps: document.getElementById('exInputReps')?.value,
      kg: document.getElementById('exInputKg')?.value,
      minutes: document.getElementById('exInputMinutes')?.value,
      distance: document.getElementById('exInputDistance')?.value,
      notes: document.getElementById('exLogNotes').value
    };
    const res = await fetch('/api/exercise-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Serverfout bij opslaan');

    if (result.is_pr) showPrToast();
    showStatusToast(withTimer ? `Set opgeslagen! Timer (${preferredTimerSeconds}s)` : 'Set opgeslagen!');
    if (withTimer) startTimer(preferredTimerSeconds);
    await fetchAll();
    await loadExerciseHistory(payload.exercise_id);
  } catch (err) {
    errBox.textContent = 'Fout bij opslaan: ' + err.message;
    errBox.classList.remove('hidden');
  } finally {
    btnOnly.disabled = false;
    btnTimer.disabled = false;
  }
}

async function deleteExerciseLog(logId, exerciseId) {
  await fetch(`/api/exercise-logs/${logId}`, { method: 'DELETE' });
  await fetchAll();
  await loadExerciseHistory(exerciseId);
}

timerSecondsLeft = preferredTimerSeconds;
  updateTimerDisplay();
  document.getElementById('restTimerBar').classList.remove('timer-active');
}

function showPrToast() {
  const toast = document.getElementById('prToast');
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 3500);
}

function showStatusToast(msg) {
  const toast = document.getElementById('statusToast');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 2000);
}


// ---- OEFENINGEN (v3.1) ----
function populateExerciseEquipmentSelects() {
  const activeEq = equipment.filter(e => e.available === 1);
  const exSel = document.getElementById('exEquipment');
  const filterSel = document.getElementById('exerciseFilterEquipment');
  if (exSel) {
    const prev = exSel.value;
    exSel.innerHTML = '<option value="">Kies apparaat (Mijn Gym)...</option>' +
      activeEq.map(e => `<option value="${e.name}">${e.name}</option>`).join('');
    if (prev) exSel.value = prev;
  }
  if (filterSel) {
    const prev = filterSel.value;
    filterSel.innerHTML = '<option value="ALL">Alle actieve apparatuur</option>' +
      activeEq.map(e => `<option value="${e.name}">${e.name}</option>`).join('');
    if (prev && Array.from(filterSel.options).some(o => o.value === prev)) {
      filterSel.value = prev;
    } else {
      filterSel.value = 'ALL';
    }
  }
}

document.getElementById('exerciseSearch')?.addEventListener('input', (e) => {
  exerciseSearchQuery = e.target.value.toLowerCase();
  renderExercisesView();
});

function getYoutubeUrl(ex) {
  if (ex.youtube_url && ex.youtube_url.trim()) return ex.youtube_url.trim();
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(ex.name + ' shorts tutorial')}`;
}

function renderExercisesView() {
  const list = document.getElementById('exercisesList');
  const empty = document.getElementById('emptyExercises');
  if (!list || !empty) return;

  const activeNames = new Set(equipment.filter(e => e.available === 1).map(e => e.name));
  const filterEq = document.getElementById('exerciseFilterEquipment')?.value || 'ALL';

  const visible = exercises.filter(ex => {
    const matchesGym = !ex.equipment_name || activeNames.has(ex.equipment_name);
    const matchesFilter = filterEq === 'ALL' || ex.equipment_name === filterEq;
    const matchesSearch = !exerciseSearchQuery ||
      ex.name.toLowerCase().includes(exerciseSearchQuery) ||
      (ex.muscle_group || '').toLowerCase().includes(exerciseSearchQuery) ||
      (ex.equipment_name || '').toLowerCase().includes(exerciseSearchQuery);
    return matchesGym && matchesFilter && matchesSearch;
  });

  if (visible.length === 0) {
    list.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');

  list.innerHTML = visible.map(ex => {
    const hasLast = ex.last_logged_at != null;
    const ytUrl = getYoutubeUrl(ex);
    return `
      <div class="bg-slate-900 border border-slate-800 hover:border-emerald-500/60 rounded-xl p-4 flex flex-col justify-between transition">
        <div>
          <div class="flex items-start justify-between gap-2">
            <h3 class="font-semibold text-white text-base leading-snug">${ex.name}</h3>
            <a href="${ytUrl}" target="_blank" rel="noopener noreferrer"
              title="Bekijk korte YouTube video"
              class="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-red-500/15 hover:bg-red-500/30 text-red-300 border border-red-500/40 font-medium transition shrink-0 mt-0.5">
              ▶ Video
            </a>
          </div>
          <div class="flex flex-wrap gap-1.5 mt-1.5">
            ${ex.equipment_name ? `<span class="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">⚙️ ${ex.equipment_name}</span>` : ''}
            ${ex.muscle_group ? `<span class="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">${ex.muscle_group}</span>` : ''}
          </div>
          ${ex.notes ? `<p class="text-xs text-slate-400 mt-2">${ex.notes}</p>` : ''}
          <p class="text-sm text-emerald-400 font-medium mt-2">${formatSummary(ex)}</p>
          ${hasLast ? `<p class="text-xs text-slate-500 mt-0.5">Laatst: ${new Date(ex.last_logged_at + 'Z').toLocaleString('nl-NL')}</p>` : ''}
        </div>
        <div class="mt-4 flex gap-2">
          <button onclick="openExerciseLogModal(${ex.id})"
            class="flex-1 bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-slate-200 font-medium py-2 rounded-lg text-xs transition">
            + Loggen &amp; grafiek
          </button>
          <button onclick="startEditExercise(${ex.id})" title="Bewerken"
            class="px-2.5 bg-slate-800 hover:bg-sky-500/20 text-sky-400 border border-slate-700 rounded-lg text-xs transition">
            ✎
          </button>
          <button onclick="deleteExercise(${ex.id})" title="Verwijderen"
            class="px-2.5 bg-slate-800 hover:bg-red-500/20 text-red-400 border border-slate-700 rounded-lg text-xs transition">
            ✕
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function startEditExercise(id) {
  const ex = exercises.find(e => e.id === id);
  if (!ex) return;
  document.getElementById('editExerciseId').value = ex.id;
  document.getElementById('exName').value = ex.name;
  document.getElementById('exEquipment').value = ex.equipment_name || '';
  document.getElementById('exMuscle').value = ex.muscle_group || '';
  document.getElementById('exYoutube').value = ex.youtube_url || '';
  document.getElementById('exNotes').value = ex.notes || '';
  document.getElementById('exTrackReps').checked = !!ex.track_reps;
  document.getElementById('exTrackKg').checked = !!ex.track_kg;
  document.getElementById('exTrackMinutes').checked = !!ex.track_minutes;
  document.getElementById('exTrackDistance').checked = !!ex.track_distance;
  document.getElementById('exerciseFormTitle').textContent = 'Oefening bewerken';
  document.getElementById('exSubmitBtn').textContent = 'Wijzigingen opslaan';
  document.getElementById('cancelEditExercise').classList.remove('hidden');
  document.getElementById('exerciseForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function resetExerciseForm() {
  document.getElementById('exerciseForm')?.reset();
  document.getElementById('editExerciseId').value = '';
  document.getElementById('exTrackReps').checked = true;
  document.getElementById('exTrackKg').checked = true;
  document.getElementById('exTrackMinutes').checked = false;
  document.getElementById('exTrackDistance').checked = false;
  document.getElementById('exerciseFormTitle').textContent = 'Nieuwe oefening toevoegen';
  document.getElementById('exSubmitBtn').textContent = '+ Oefening opslaan';
  document.getElementById('cancelEditExercise').classList.add('hidden');
}

document.getElementById('exerciseForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('editExerciseId').value;
  const payload = {
    name: document.getElementById('exName').value,
    equipment_name: document.getElementById('exEquipment').value,
    muscle_group: document.getElementById('exMuscle').value,
    youtube_url: document.getElementById('exYoutube').value,
    notes: document.getElementById('exNotes').value,
    track_reps: document.getElementById('exTrackReps').checked,
    track_kg: document.getElementById('exTrackKg').checked,
    track_minutes: document.getElementById('exTrackMinutes').checked,
    track_distance: document.getElementById('exTrackDistance').checked
  };
  if (id) {
    await fetch(`/api/exercises/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    showStatusToast('Oefening bijgewerkt!');
  } else {
    await fetch('/api/exercises', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    showStatusToast('Oefening toegevoegd!');
  }
  resetExerciseForm();
  fetchAll();
});

async function deleteExercise(id) {
  if (!confirm('Weet je zeker dat je deze oefening en alle bijbehorende logs wilt verwijderen?')) return;
  await fetch(`/api/exercises/${id}`, { method: 'DELETE' });
  showStatusToast('Oefening verwijderd.');
  fetchAll();
}

const exModal = document.getElementById('exerciseLogModal');
document.getElementById('closeExModal')?.addEventListener('click', () => exModal.classList.add('hidden'));

async function openExerciseLogModal(id) {
  activeExercise = exercises.find(e => e.id === id);
  if (!activeExercise) return;

  updateTimerButtonsUI();
  document.getElementById('exLogError').classList.add('hidden');
  document.getElementById('exModalTitle').textContent = activeExercise.name;
  document.getElementById('exModalYoutubeLink').href = getYoutubeUrl(activeExercise);
  document.getElementById('exModalSubtitle').textContent = [activeExercise.equipment_name, activeExercise.muscle_group].filter(Boolean).join(' • ');
  document.getElementById('logExerciseId').value = id;
  document.getElementById('exLogNotes').value = '';

  const fields = document.getElementById('exLogFields');
  fields.innerHTML = '';
  if (activeExercise.track_reps) {
    fields.innerHTML += `<input type="number" step="1" id="exInputReps" placeholder="Reps" value="${activeExercise.last_reps ?? ''}" class="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm" />`;
  }
  if (activeExercise.track_kg) {
    fields.innerHTML += `<input type="number" step="0.5" id="exInputKg" placeholder="KG" value="${activeExercise.last_kg ?? ''}" class="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm" />`;
  }
  if (activeExercise.track_minutes) {
    fields.innerHTML += `<input type="number" step="0.5" id="exInputMinutes" placeholder="Minuten" value="${activeExercise.last_minutes ?? ''}" class="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm" />`;
  }
  if (activeExercise.track_distance) {
    fields.innerHTML += `<input type="number" step="0.01" id="exInputDistance" placeholder="Afstand (km)" value="${activeExercise.last_distance ?? ''}" class="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm" />`;
  }

  const sel = document.getElementById('exChartMetricSelect');
  sel.innerHTML = '';
  if (activeExercise.track_kg) sel.innerHTML += `<option value="kg">KG</option>`;
  if (activeExercise.track_reps && activeExercise.track_kg) sel.innerHTML += `<option value="volume">Volume (reps×kg)</option>`;
  if (activeExercise.track_reps) sel.innerHTML += `<option value="reps">Reps</option>`;
  if (activeExercise.track_distance) sel.innerHTML += `<option value="distance">Afstand (km)</option>`;
  if (activeExercise.track_minutes) sel.innerHTML += `<option value="minutes">Minuten</option>`;

  await loadExerciseHistory(id);
  exModal.classList.remove('hidden');
}

async function loadExerciseHistory(id) {
  const res = await fetch(`/api/exercises/${id}/logs`);
  currentExerciseLogs = await res.json();
  const ul = document.getElementById('exLogHistory');
  if (!currentExerciseLogs.length) {
    ul.innerHTML = '<li class="text-slate-500">Nog geen historie voor deze oefening.</li>';
  } else {
    ul.innerHTML = currentExerciseLogs.map(l => {
      const parts = [];
      if (l.reps != null) parts.push(`${l.reps} reps`);
      if (l.kg != null) parts.push(`${l.kg} kg`);
      if (l.minutes != null) parts.push(`${l.minutes} min`);
      if (l.distance != null) parts.push(`${l.distance} km`);
      return `
        <li class="bg-slate-950 border ${l.is_pr ? 'border-amber-500/50' : 'border-slate-800'} rounded-lg px-3 py-2 flex justify-between items-center">
          <div>
            <div class="text-slate-100 font-medium flex items-center gap-2">
              <span>${parts.join(' • ') || '-'}</span>
              ${l.is_pr ? '<span class="text-[10px] bg-amber-500 text-slate-950 font-bold px-1.5 py-0.5 rounded">🏆 PR</span>' : ''}
            </div>
            <div class="text-xs text-slate-500">${new Date(l.logged_at + 'Z').toLocaleString('nl-NL')} ${l.notes ? `— ${l.notes}` : ''}</div>
          </div>
          <button onclick="deleteExerciseLog(${l.id}, ${id})" class="text-slate-500 hover:text-red-400 text-xs">✕</button>
        </li>
      `;
    }).join('');
  }
  renderExerciseChart();
}

function renderExerciseChart() {
  const ctx = document.getElementById('exerciseChart');
  if (!ctx) return;
  if (exerciseChartInstance) exerciseChartInstance.destroy();
  const metric = document.getElementById('exChartMetricSelect').value;
  const chrono = [...currentExerciseLogs].reverse().slice(-20);
  const labels = chrono.map(l => new Date(l.logged_at + 'Z').toLocaleDateString('nl-NL', { day: '2-digit', month: '2-digit' }));
  const data = chrono.map(l => metric === 'volume' ? (l.reps || 1) * (l.kg || 0) : (l[metric] ?? null));
  exerciseChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: metric.toUpperCase(),
        data,
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.15)',
        fill: true,
        tension: 0.35,
        pointRadius: 4,
        pointBackgroundColor: chrono.map(l => l.is_pr ? '#f59e0b' : '#10b981')
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { display: false } },
        y: { ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { color: '#1e293b' } }
      }
    }
  });
}

async function submitExerciseLog(withTimer) {
  const errBox = document.getElementById('exLogError');
  const btnOnly = document.getElementById('exBtnAddOnly');
  const btnTimer = document.getElementById('exBtnAddAndTimer');
  errBox.classList.add('hidden');
  btnOnly.disabled = true;
  btnTimer.disabled = true;

  try {
    const payload = {
      exercise_id: Number(document.getElementById('logExerciseId').value),
      reps: document.getElementById('exInputReps')?.value,
      kg: document.getElementById('exInputKg')?.value,
      minutes: document.getElementById('exInputMinutes')?.value,
      distance: document.getElementById('exInputDistance')?.value,
      notes: document.getElementById('exLogNotes').value
    };
    const res = await fetch('/api/exercise-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Serverfout bij opslaan');

    if (result.is_pr) showPrToast();
    showStatusToast(withTimer ? `Set opgeslagen! Timer (${preferredTimerSeconds}s)` : 'Set opgeslagen!');
    if (withTimer) startTimer(preferredTimerSeconds);
    await fetchAll();
    await loadExerciseHistory(payload.exercise_id);
  } catch (err) {
    errBox.textContent = 'Fout bij opslaan: ' + err.message;
    errBox.classList.remove('hidden');
  } finally {
    btnOnly.disabled = false;
    btnTimer.disabled = false;
  }
}

async function deleteExerciseLog(logId, exerciseId) {
  await fetch(`/api/exercise-logs/${logId}`, { method: 'DELETE' });
  await fetchAll();
  await loadExerciseHistory(exerciseId);
}

timerSecondsLeft = preferredTimerSeconds;
updateTimerDisplay();
updateTimerButtonsUI();
fetchAll();
