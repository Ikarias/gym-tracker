let equipment = [];
let activeEquipment = null;

const tabWorkout = document.getElementById('tabWorkout');
const tabEquipment = document.getElementById('tabEquipment');
const viewWorkout = document.getElementById('viewWorkout');
const viewEquipment = document.getElementById('viewEquipment');

tabWorkout.addEventListener('click', () => switchTab('workout'));
tabEquipment.addEventListener('click', () => switchTab('equipment'));

function switchTab(tab) {
  const isWorkout = tab === 'workout';
  viewWorkout.classList.toggle('hidden', !isWorkout);
  viewEquipment.classList.toggle('hidden', isWorkout);

  tabWorkout.className = isWorkout
    ? 'px-4 py-2 rounded-md text-sm font-medium bg-emerald-500 text-slate-950 transition'
    : 'px-4 py-2 rounded-md text-sm font-medium text-slate-300 hover:bg-slate-800 transition';
  tabEquipment.className = !isWorkout
    ? 'px-4 py-2 rounded-md text-sm font-medium bg-emerald-500 text-slate-950 transition'
    : 'px-4 py-2 rounded-md text-sm font-medium text-slate-300 hover:bg-slate-800 transition';
}

async function fetchEquipment() {
  const res = await fetch('/api/equipment');
  equipment = await res.json();
  renderWorkoutView();
  renderEquipmentManageView();
}

function formatSummary(item) {
  const parts = [];
  if (item.track_reps && item.last_reps != null) parts.push(`${item.last_reps} reps`);
  if (item.track_kg && item.last_kg != null) parts.push(`${item.last_kg} kg`);
  if (item.track_minutes && item.last_minutes != null) parts.push(`${item.last_minutes} min`);
  if (item.track_distance && item.last_distance != null) parts.push(`${item.last_distance} km`);
  return parts.length ? parts.join(' • ') : 'Nog niets gelogd';
}

function renderWorkoutView() {
  const list = document.getElementById('workoutList');
  const empty = document.getElementById('emptyWorkout');
  const available = equipment.filter(e => e.available === 1);

  if (available.length === 0) {
    list.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }

  empty.classList.add('hidden');
  list.innerHTML = available.map(item => `
    <div class="bg-slate-900 border border-slate-800 hover:border-emerald-500/60 rounded-xl p-4 flex flex-col justify-between transition">
      <div>
        <div class="flex justify-between items-start gap-2">
          <h3 class="font-semibold text-white text-base">${item.name}</h3>
          <span class="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">${item.category}</span>
        </div>
        <p class="text-sm text-emerald-400 mt-2">${formatSummary(item)}</p>
        ${item.last_logged_at ? `<p class="text-xs text-slate-500 mt-1">Laatst: ${new Date(item.last_logged_at + 'Z').toLocaleString('nl-NL')}</p>` : ''}
      </div>
      <button onclick="openLogModal(${item.id})"
        class="mt-4 w-full bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-slate-200 font-medium py-2 rounded-lg text-sm transition">
        + Set loggen / historie
      </button>
    </div>
  `).join('');
}

function renderEquipmentManageView() {
  const list = document.getElementById('equipmentManageList');
  const activeCount = equipment.filter(e => e.available === 1).length;
  document.getElementById('equipmentCount').textContent = `${activeCount} / ${equipment.length} actief`;

  list.innerHTML = equipment.map(item => `
    <li class="px-4 py-3 flex items-center justify-between gap-3">
      <label class="flex items-center gap-3 cursor-pointer flex-1">
        <input type="checkbox" ${item.available ? 'checked' : ''}
          onchange="toggleEquipment(${item.id}, this.checked)"
          class="w-5 h-5 accent-emerald-500" />
        <div>
          <div class="font-medium ${item.available ? 'text-white' : 'text-slate-500 line-through'}">${item.name}</div>
          <div class="text-xs text-slate-400">${item.category}</div>
        </div>
      </label>
      <button onclick="deleteEquipment(${item.id})" class="text-slate-500 hover:text-red-400 px-2 py-1 text-sm" title="Verwijderen">
        ✕
      </button>
    </li>
  `).join('');
}

async function toggleEquipment(id, available) {
  await fetch(`/api/equipment/${id}/toggle`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ available })
  });
  fetchEquipment();
}

async function deleteEquipment(id) {
  if (!confirm('Weet je zeker dat je dit apparaat en alle bijbehorende logs wilt verwijderen?')) return;
  await fetch(`/api/equipment/${id}`, { method: 'DELETE' });
  fetchEquipment();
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
  fetchEquipment();
});

const modal = document.getElementById('logModal');
document.getElementById('closeModal').addEventListener('click', () => modal.classList.add('hidden'));

async function openLogModal(id) {
  activeEquipment = equipment.find(e => e.id === id);
  if (!activeEquipment) return;

  document.getElementById('modalTitle').textContent = activeEquipment.name;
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

  await loadHistory(id);
  modal.classList.remove('hidden');
}

async function loadHistory(id) {
  const res = await fetch(`/api/equipment/${id}/logs`);
  const logs = await res.json();
  const ul = document.getElementById('logHistory');
  if (!logs.length) {
    ul.innerHTML = '<li class="text-slate-500">Nog geen historie voor dit apparaat.</li>';
    return;
  }
  ul.innerHTML = logs.map(l => {
    const parts = [];
    if (l.reps != null) parts.push(`${l.reps} reps`);
    if (l.kg != null) parts.push(`${l.kg} kg`);
    if (l.minutes != null) parts.push(`${l.minutes} min`);
    if (l.distance != null) parts.push(`${l.distance} km`);
    return `
      <li class="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 flex justify-between items-center">
        <div>
          <div class="text-slate-100 font-medium">${parts.join(' • ') || '-'}</div>
          <div class="text-xs text-slate-500">${new Date(l.logged_at + 'Z').toLocaleString('nl-NL')} ${l.notes ? `— ${l.notes}` : ''}</div>
        </div>
        <button onclick="deleteLog(${l.id}, ${id})" class="text-slate-500 hover:text-red-400 text-xs">✕</button>
      </li>
    `;
  }).join('');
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
  await fetch('/api/logs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  await fetchEquipment();
  await loadHistory(payload.equipment_id);
});

async function deleteLog(logId, equipmentId) {
  await fetch(`/api/logs/${logId}`, { method: 'DELETE' });
  await fetchEquipment();
  await loadHistory(equipmentId);
}

fetchEquipment();
