let equipment = [];
let templates = [];
let activeTemplateId = 'ALL';
let activeEquipment = null;
let currentLogs = [];
let equipmentChartInstance = null;
let topEquipmentChartInstance = null;
let manageSearchQuery = '';

// Timer state
let timerInterval = null;
let timerSecondsLeft = 0;

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// Offline SVG-illustraties per apparaat / categorie
function getEquipmentSvg(name, category) {
  const n = (name || '').toLowerCase();
  const color = category === 'Cardio' ? '#c084fc' : category === 'Handgereedschap' ? '#34d399' : '#38bdf8';

  if (n.includes('dumbbell')) {
    return `<svg viewBox="0 0 80 50" class="w-full h-full p-1.5" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round">
      <line x1="20" y1="25" x2="60" y2="25"/>
      <rect x="12" y="13" width="6" height="24" rx="2" fill="${color}" fill-opacity="0.25"/>
      <rect x="6" y="17" width="5" height="16" rx="1.5" fill="${color}" fill-opacity="0.25"/>
      <rect x="62" y="13" width="6" height="24" rx="2" fill="${color}" fill-opacity="0.25"/>
      <rect x="69" y="17" width="5" height="16" rx="1.5" fill="${color}" fill-opacity="0.25"/>
    </svg>`;
  }
  if (n.includes('barbell') || n.includes('halter') || n.includes('ez-curl')) {
    return `<svg viewBox="0 0 80 50" class="w-full h-full p-1.5" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round">
      <line x1="6" y1="25" x2="74" y2="25"/>
      <rect x="12" y="10" width="5" height="30" rx="1.5" fill="${color}" fill-opacity="0.3"/>
      <rect x="19" y="15" width="4" height="20" rx="1" fill="${color}" fill-opacity="0.2"/>
      <rect x="63" y="10" width="5" height="30" rx="1.5" fill="${color}" fill-opacity="0.3"/>
      <rect x="57" y="15" width="4" height="20" rx="1" fill="${color}" fill-opacity="0.2"/>
    </svg>`;
  }
  if (n.includes('kettlebell')) {
    return `<svg viewBox="0 0 80 50" class="w-full h-full p-1.5" fill="none" stroke="${color}" stroke-width="3">
      <path d="M31 20 C31 9, 49 9, 49 20" stroke-linecap="round"/>
      <circle cx="40" cy="30" r="13" fill="${color}" fill-opacity="0.22"/>
      <line x1="33" y1="42" x2="47" y2="42" stroke-linecap="round"/>
    </svg>`;
  }
  if (n.includes('loopband') || n.includes('treadmill')) {
    return `<svg viewBox="0 0 80 50" class="w-full h-full p-1.5" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <line x1="14" y1="38" x2="66" y2="38"/>
      <path d="M18 38 L22 33 L62 33 L66 38" fill="${color}" fill-opacity="0.2"/>
      <line x1="56" y1="33" x2="64" y2="12"/>
      <line x1="58" y1="12" x2="68" y2="10"/>
    </svg>`;
  }
  if (n.includes('roei') || n.includes('skierg')) {
    return `<svg viewBox="0 0 80 50" class="w-full h-full p-1.5" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round">
      <circle cx="20" cy="24" r="10" fill="${color}" fill-opacity="0.2"/>
      <line x1="20" y1="34" x2="66" y2="34"/>
      <line x1="30" y1="24" x2="46" y2="24"/>
      <rect x="44" y="29" width="12" height="5" rx="1.5" fill="${color}" fill-opacity="0.35"/>
      <line x1="16" y1="34" x2="12" y2="42"/>
      <line x1="62" y1="34" x2="66" y2="42"/>
    </svg>`;
  }
  if (n.includes('fiets') || n.includes('bike') || n.includes('crosstrainer')) {
    return `<svg viewBox="0 0 80 50" class="w-full h-full p-1.5" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round">
      <circle cx="24" cy="34" r="9" fill="${color}" fill-opacity="0.2"/>
      <circle cx="56" cy="34" r="9" fill="${color}" fill-opacity="0.2"/>
      <path d="M24 34 L38 20 L52 34 L38 34 Z"/>
      <line x1="38" y1="20" x2="34" y2="14"/>
      <line x1="29" y1="14" x2="39" y2="14"/>
      <line x1="56" y1="34" x2="58" y2="14"/>
      <line x1="54" y1="14" x2="64" y2="12"/>
    </svg>`;
  }
  if (n.includes('stairmaster') || n.includes('trap')) {
    return `<svg viewBox="0 0 80 50" class="w-full h-full p-1.5" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path d="M18 40 L18 32 L30 32 L30 24 L42 24 L42 16 L54 16 L54 40 Z" fill="${color}" fill-opacity="0.2"/>
      <line x1="54" y1="16" x2="62" y2="10"/>
      <line x1="62" y1="10" x2="62" y2="40"/>
    </svg>`;
  }
  if (n.includes('bench') || n.includes('preacher')) {
    return `<svg viewBox="0 0 80 50" class="w-full h-full p-1.5" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round">
      <line x1="16" y1="30" x2="64" y2="30" stroke-width="4"/>
      <line x1="24" y1="30" x2="20" y2="42"/>
      <line x1="56" y1="30" x2="60" y2="42"/>
      <line x1="54" y1="14" x2="54" y2="30"/>
      <circle cx="54" cy="14" r="3" fill="${color}"/>
      <line x1="42" y1="14" x2="66" y2="14" stroke-width="2"/>
    </svg>`;
  }
  if (n.includes('leg press') || n.includes('squat') || n.includes('smith')) {
    return `<svg viewBox="0 0 80 50" class="w-full h-full p-1.5" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round">
      <line x1="16" y1="40" x2="64" y2="40"/>
      <line x1="22" y1="40" x2="22" y2="10"/>
      <line x1="58" y1="40" x2="58" y2="10"/>
      <line x1="12" y1="22" x2="68" y2="22"/>
      <rect x="16" y="15" width="4" height="14" fill="${color}" fill-opacity="0.35"/>
      <rect x="60" y="15" width="4" height="14" fill="${color}" fill-opacity="0.35"/>
    </svg>`;
  }
  if (n.includes('cable') || n.includes('pulley') || n.includes('lat') || n.includes('row')) {
    return `<svg viewBox="0 0 80 50" class="w-full h-full p-1.5" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round">
      <rect x="18" y="8" width="12" height="34" rx="2" fill="${color}" fill-opacity="0.2"/>
      <line x1="30" y1="10" x2="58" y2="10"/>
      <line x1="52" y1="10" x2="52" y2="28" stroke-width="2"/>
      <line x1="44" y1="28" x2="60" y2="28"/>
      <line x1="14" y1="42" x2="64" y2="42"/>
    </svg>`;
  }
  if (n.includes('springtouw')) {
    return `<svg viewBox="0 0 80 50" class="w-full h-full p-1.5" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round">
      <rect x="14" y="12" width="6" height="14" rx="2" fill="${color}" fill-opacity="0.3"/>
      <rect x="60" y="12" width="6" height="14" rx="2" fill="${color}" fill-opacity="0.3"/>
      <path d="M17 26 C17 44, 63 44, 63 26"/>
    </svg>`;
  }
  if (n.includes('ball') || n.includes('roller') || n.includes('ab ')) {
    return `<svg viewBox="0 0 80 50" class="w-full h-full p-1.5" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round">
      <circle cx="40" cy="25" r="15" fill="${color}" fill-opacity="0.22"/>
      <line x1="25" y1="25" x2="55" y2="25" stroke-width="2"/>
      <line x1="40" y1="10" x2="40" y2="40" stroke-width="2"/>
    </svg>`;
  }
  // Standaard krachtapparaat / overig
  return `<svg viewBox="0 0 80 50" class="w-full h-full p-1.5" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round">
    <rect x="22" y="10" width="36" height="30" rx="4" fill="${color}" fill-opacity="0.15"/>
    <line x1="30" y1="20" x2="50" y2="20"/>
    <line x1="30" y1="28" x2="50" y2="28"/>
    <line x1="16" y1="40" x2="64" y2="40"/>
  </svg>`;
}

// Tabs
const tabs = {
  workout: { btn: document.getElementById('tabWorkout'), view: document.getElementById('viewWorkout') },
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
  const [eqRes, tplRes] = await Promise.all([
    fetch('/api/equipment'),
    fetch('/api/templates')
  ]);
  equipment = await eqRes.json();
  templates = await tplRes.json();
  renderTemplateFilterBar();
  renderWorkoutView();
  renderEquipmentManageView();
  renderTemplateManageView();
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
  const weeks = 13;
  let html = '';
  for (let w = weeks - 1; w >= 0; w--) {
    html += '<div class="flex flex-col gap-1">';
    for (let d = 6; d >= 0; d--) {
      const date = new Date(today);
      date.setDate(today.getDate() - (w * 7 + d));
      const key = date.toISOString().slice(0, 10);
      const count = dayMap[key] || 0;
      let color = 'bg-slate-800';
      if (count >= 6) color = 'bg-emerald-400';
      else if (count >= 3) color = 'bg-emerald-600';
      else if (count >= 1) color = 'bg-emerald-900';
      html += `<div class="heatmap-cell ${color}" title="${key}: ${count} sets"></div>`;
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
    const svg = getEquipmentSvg(item.name, item.category);
    return `
      <div class="bg-slate-900 border border-slate-800 hover:border-emerald-500/60 rounded-xl overflow-hidden flex flex-col justify-between transition">
        <div class="h-24 bg-slate-950/90 border-b border-slate-800 flex items-center justify-center relative">
          <div class="w-28 h-20">${svg}</div>
          <span class="absolute top-2 right-2 text-[10px] px-2 py-0.5 rounded-full border ${style.badge}">${style.icon} ${item.category}</span>
        </div>
        <div class="p-4 flex-1 flex flex-col justify-between">
          <div>
            <h3 class="font-semibold text-white text-base leading-snug">${item.name}</h3>
            <p class="text-sm text-emerald-400 font-medium mt-1">${formatSummary(item)}</p>
            ${hasLast ? `<p class="text-xs text-slate-500 mt-1">Laatst: ${new Date(item.last_logged_at + 'Z').toLocaleString('nl-NL')}</p>` : ''}
          </div>
          <div class="mt-4 flex gap-2">
            <button onclick="openLogModal(${item.id})"
              class="flex-1 bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-slate-200 font-medium py-2 rounded-lg text-xs transition">
              + Loggen &amp; grafiek
            </button>
            ${hasLast ? `
              <button onclick="quickRepeatSet(${item.id})" title="Herhaal vorige set"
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

async function quickRepeatSet(id) {
  const item = equipment.find(e => e.id === id);
  if (!item) return;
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
  if (result.is_pr) showPrToast();
  startTimer(90);
  fetchAll();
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
      <label class="flex items-center gap-3 cursor-pointer flex-1">
        <input type="checkbox" ${item.available ? 'checked' : ''}
          onchange="toggleEquipment(${item.id}, this.checked)"
          class="w-5 h-5 accent-emerald-500 shrink-0" />
        <div class="w-12 h-9 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0">
          ${getEquipmentSvg(item.name, item.category)}
        </div>
        <div>
          <div class="font-medium ${item.available ? 'text-white' : 'text-slate-500 line-through'}">${item.name}</div>
          <div class="text-xs text-slate-400">${item.category}</div>
        </div>
      </label>
      <button onclick="deleteEquipment(${item.id})" class="text-slate-500 hover:text-red-400 px-2 py-1 text-sm" title="Verwijderen">✕</button>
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
  fetchAll();
});

const modal = document.getElementById('logModal');
document.getElementById('closeModal').addEventListener('click', () => modal.classList.add('hidden'));

async function openLogModal(id) {
  activeEquipment = equipment.find(e => e.id === id);
  if (!activeEquipment) return;

  document.getElementById('modalIllustration').innerHTML = getEquipmentSvg(activeEquipment.name, activeEquipment.category);
  document.getElementById('modalTitle').textContent = activeEquipment.name;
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

document.getElementById('logForm').addEventListener('submit', async (e) => {
  e.preventDefault();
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
  if (result.is_pr) showPrToast();
  startTimer(90);
  await fetchAll();
  await loadHistory(payload.equipment_id);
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
  timerSecondsLeft = 0;
  updateTimerDisplay();
  document.getElementById('restTimerBar').classList.remove('timer-active');
}

function showPrToast() {
  const toast = document.getElementById('prToast');
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 3500);
}

fetchAll();
