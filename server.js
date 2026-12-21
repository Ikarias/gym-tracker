const express = require('express');
const path = require('path');
const Database = require('better-sqlite3');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'fitness.db');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Database initialiseren
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS equipment (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    available INTEGER NOT NULL DEFAULT 1,
    track_reps INTEGER NOT NULL DEFAULT 1,
    track_kg INTEGER NOT NULL DEFAULT 1,
    track_minutes INTEGER NOT NULL DEFAULT 0,
    track_distance INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    equipment_id INTEGER NOT NULL,
    reps REAL,
    kg REAL,
    minutes REAL,
    distance REAL,
    notes TEXT,
    is_pr INTEGER NOT NULL DEFAULT 0,
    logged_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (equipment_id) REFERENCES equipment (id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS templates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    equipment_ids TEXT NOT NULL DEFAULT '[]'
  );
`);

// Automatische migratie voor oudere databases zonder is_pr kolom
const logCols = db.prepare("PRAGMA table_info(logs)").all().map(c => c.name);
if (!logCols.includes('is_pr')) {
  db.exec('ALTER TABLE logs ADD COLUMN is_pr INTEGER NOT NULL DEFAULT 0');
  console.log('Migratie uitgevoerd: kolom is_pr toegevoegd aan logs.');
}

const defaults = [
  ['Dumbbells', 'Handgereedschap', 1, 1, 1, 0, 0],
  ['Barbell / Halterstang', 'Handgereedschap', 1, 1, 1, 0, 0],
  ['Kettlebells', 'Handgereedschap', 1, 1, 1, 0, 0],
  ['EZ-Curl Stang', 'Handgereedschap', 0, 1, 1, 0, 0],
  ['Weerstandsbanden', 'Handgereedschap', 0, 1, 0, 1, 0],
  ['Springtouw', 'Handgereedschap', 0, 1, 0, 1, 0],
  ['Medicine Ball / Slam Ball', 'Handgereedschap', 0, 1, 1, 0, 0],
  ['Ab Roller (Buikspierwiel)', 'Handgereedschap', 0, 1, 0, 0, 0],
  ['Dip Belt', 'Handgereedschap', 0, 1, 1, 0, 0],
  ['Foam Roller', 'Handgereedschap', 0, 0, 0, 1, 0],

  ['Bench Press', 'Apparaat', 1, 1, 1, 0, 0],
  ['Cable Machine / Pulley', 'Apparaat', 1, 1, 1, 0, 0],
  ['Leg Press', 'Apparaat', 1, 1, 1, 0, 0],
  ['Squat Rack / Power Rack', 'Apparaat', 0, 1, 1, 0, 0],
  ['Smith Machine', 'Apparaat', 0, 1, 1, 0, 0],
  ['Lat Pulldown', 'Apparaat', 0, 1, 1, 0, 0],
  ['Seated Cable Row', 'Apparaat', 0, 1, 1, 0, 0],
  ['Chest Press Machine', 'Apparaat', 0, 1, 1, 0, 0],
  ['Pec Deck / Chest Fly', 'Apparaat', 0, 1, 1, 0, 0],
  ['Shoulder Press Machine', 'Apparaat', 0, 1, 1, 0, 0],
  ['Lateral Raise Machine', 'Apparaat', 0, 1, 1, 0, 0],
  ['Leg Extension', 'Apparaat', 0, 1, 1, 0, 0],
  ['Leg Curl (Seated / Lying)', 'Apparaat', 0, 1, 1, 0, 0],
  ['Calf Raise Machine', 'Apparaat', 0, 1, 1, 0, 0],
  ['Hip Abductor / Adductor', 'Apparaat', 0, 1, 1, 0, 0],
  ['Hip Thrust Machine', 'Apparaat', 0, 1, 1, 0, 0],
  ['Pull-up / Dip Station', 'Apparaat', 0, 1, 1, 0, 0],
  ['Preacher Curl Bench', 'Apparaat', 0, 1, 1, 0, 0],
  ['Hyperextension / Back Extension', 'Apparaat', 0, 1, 1, 0, 0],
  ['Ab Crunch Machine', 'Apparaat', 0, 1, 1, 0, 0],

  ['Loopband (Treadmill)', 'Cardio', 1, 0, 0, 1, 1],
  ['Roeimachine', 'Cardio', 1, 0, 0, 1, 1],
  ['Hometrainer / Fiets', 'Cardio', 1, 0, 0, 1, 1],
  ['Crosstrainer (Elliptical)', 'Cardio', 0, 0, 0, 1, 1],
  ['StairMaster / Traploper', 'Cardio', 0, 0, 0, 1, 0],
  ['AirBike / Assault Bike', 'Cardio', 0, 0, 0, 1, 1],
  ['SkiErg', 'Cardio', 0, 0, 0, 1, 1],
  ['Spinningfiets', 'Cardio', 0, 0, 0, 1, 1]
];

const existingNames = new Set(db.prepare('SELECT name FROM equipment').all().map(r => r.name));
const insertEq = db.prepare(`
  INSERT INTO equipment (name, category, available, track_reps, track_kg, track_minutes, track_distance)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);
const seedMissing = db.transaction((items) => {
  for (const item of items) {
    if (!existingNames.has(item[0])) insertEq.run(...item);
  }
});
seedMissing(defaults);

const tplCount = db.prepare('SELECT COUNT(*) as c FROM templates').get().c;
if (tplCount === 0) {
  const eq = db.prepare('SELECT id, name FROM equipment').all();
  const findIds = (names) => JSON.stringify(eq.filter(e => names.includes(e.name)).map(e => e.id));
  const insertTpl = db.prepare('INSERT INTO templates (name, equipment_ids) VALUES (?, ?)');
  insertTpl.run('Full Body', findIds(['Dumbbells', 'Bench Press', 'Leg Press', 'Cable Machine / Pulley']));
  insertTpl.run('Cardio', findIds(['Loopband (Treadmill)', 'Roeimachine', 'Hometrainer / Fiets']));
}

app.get('/api/equipment', (req, res) => {
  const items = db.prepare(`
    SELECT e.*,
      (SELECT reps FROM logs WHERE equipment_id = e.id ORDER BY logged_at DESC, id DESC LIMIT 1) as last_reps,
      (SELECT kg FROM logs WHERE equipment_id = e.id ORDER BY logged_at DESC, id DESC LIMIT 1) as last_kg,
      (SELECT minutes FROM logs WHERE equipment_id = e.id ORDER BY logged_at DESC, id DESC LIMIT 1) as last_minutes,
      (SELECT distance FROM logs WHERE equipment_id = e.id ORDER BY logged_at DESC, id DESC LIMIT 1) as last_distance,
      (SELECT logged_at FROM logs WHERE equipment_id = e.id ORDER BY logged_at DESC, id DESC LIMIT 1) as last_logged_at,
      (SELECT COUNT(*) FROM logs WHERE equipment_id = e.id) as total_logs,
      (SELECT MAX(kg) FROM logs WHERE equipment_id = e.id) as max_kg,
      (SELECT MAX(distance) FROM logs WHERE equipment_id = e.id) as max_distance,
      (SELECT MAX(reps) FROM logs WHERE equipment_id = e.id) as max_reps
    FROM equipment e
    ORDER BY e.category, e.name
  `).all();
  res.json(items);
});

app.post('/api/equipment', (req, res) => {
  const { name, category, track_reps, track_kg, track_minutes, track_distance } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Naam is verplicht' });
  const info = db.prepare(`
    INSERT INTO equipment (name, category, available, track_reps, track_kg, track_minutes, track_distance)
    VALUES (?, ?, 1, ?, ?, ?, ?)
  `).run(
    name.trim(),
    category || 'Overig',
    track_reps ? 1 : 0,
    track_kg ? 1 : 0,
    track_minutes ? 1 : 0,
    track_distance ? 1 : 0
  );
  res.status(201).json({ id: info.lastInsertRowid });
});

app.patch('/api/equipment/:id/toggle', (req, res) => {
  const { available } = req.body;
  db.prepare('UPDATE equipment SET available = ? WHERE id = ?').run(available ? 1 : 0, req.params.id);
  res.json({ success: true });
});

app.delete('/api/equipment/:id', (req, res) => {
  db.prepare('DELETE FROM equipment WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

app.get('/api/equipment/:id/logs', (req, res) => {
  const logs = db.prepare(`
    SELECT * FROM logs WHERE equipment_id = ? ORDER BY logged_at DESC, id DESC LIMIT 100
  `).all(req.params.id);
  res.json(logs);
});

app.post('/api/logs', (req, res) => {
  try {
    const { equipment_id, reps, kg, minutes, distance, notes } = req.body;
    if (!equipment_id) return res.status(400).json({ error: 'equipment_id is verplicht' });

    const numReps = reps !== '' && reps !== undefined && reps !== null ? Number(reps) : null;
    const numKg = kg !== '' && kg !== undefined && kg !== null ? Number(kg) : null;
    const numMin = minutes !== '' && minutes !== undefined && minutes !== null ? Number(minutes) : null;
    const numDist = distance !== '' && distance !== undefined && distance !== null ? Number(distance) : null;

    const prev = db.prepare(`
      SELECT COUNT(*) as cnt, MAX(kg) as max_kg, MAX(reps) as max_reps, MAX(distance) as max_dist
      FROM logs WHERE equipment_id = ?
    `).get(equipment_id);

    let isPr = 0;
    if (prev.cnt > 0) {
      if (numKg !== null && (prev.max_kg === null || numKg > prev.max_kg)) isPr = 1;
      else if (numDist !== null && (prev.max_dist === null || numDist > prev.max_dist)) isPr = 1;
      else if (numKg === null && numDist === null && numReps !== null && (prev.max_reps === null || numReps > prev.max_reps)) isPr = 1;
    }

    const info = db.prepare(`
      INSERT INTO logs (equipment_id, reps, kg, minutes, distance, notes, is_pr)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(equipment_id, numReps, numKg, numMin, numDist, notes || null, isPr);

    res.status(201).json({ id: info.lastInsertRowid, is_pr: isPr });
  } catch (err) {
    console.error('Fout bij opslaan log:', err);
    res.status(500).json({ error: err.message || 'Database fout' });
  }
});

app.delete('/api/logs/:id', (req, res) => {
  db.prepare('DELETE FROM logs WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

app.get('/api/stats', (req, res) => {
  const weekLogs = db.prepare(`SELECT COUNT(*) as c FROM logs WHERE logged_at >= datetime('now', '-7 days')`).get().c;
  const totalVolume = db.prepare(`
    SELECT COALESCE(SUM(COALESCE(reps, 1) * kg), 0) as vol
    FROM logs WHERE kg IS NOT NULL AND logged_at >= datetime('now', '-30 days')
  `).get().vol;
  const prCount = db.prepare(`SELECT COUNT(*) as c FROM logs WHERE is_pr = 1`).get().c;
  const activeEquipment = db.prepare(`SELECT COUNT(*) as c FROM equipment WHERE available = 1`).get().c;
  const totalEquipment = db.prepare(`SELECT COUNT(*) as c FROM equipment`).get().c;

  const heatmapRows = db.prepare(`
    SELECT date(logged_at) as day, COUNT(*) as count
    FROM logs
    WHERE logged_at >= date('now', '-100 days')
    GROUP BY date(logged_at)
    ORDER BY day ASC
  `).all();

  const dayMap = {};
  heatmapRows.forEach(r => { dayMap[r.day] = r.count; });

  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    if (dayMap[key]) streak++;
    else if (i === 0) continue;
    else break;
  }

  const topEquipment = db.prepare(`
    SELECT e.name, e.category, COUNT(l.id) as sets_count,
           COALESCE(SUM(COALESCE(l.reps, 1) * COALESCE(l.kg, 0)), 0) as volume
    FROM equipment e
    LEFT JOIN logs l ON l.equipment_id = e.id AND l.logged_at >= datetime('now', '-30 days')
    WHERE e.available = 1
    GROUP BY e.id
    ORDER BY sets_count DESC, volume DESC
    LIMIT 8
  `).all();

  res.json({
    week_logs: weekLogs,
    total_volume_30d: Math.round(totalVolume),
    pr_count: prCount,
    streak,
    active_equipment: activeEquipment,
    total_equipment: totalEquipment,
    heatmap: dayMap,
    top_equipment: topEquipment
  });
});

app.get('/api/templates', (req, res) => {
  const rows = db.prepare('SELECT * FROM templates ORDER BY name').all();
  res.json(rows.map(r => ({ id: r.id, name: r.name, equipment_ids: JSON.parse(r.equipment_ids || '[]') })));
});

app.post('/api/templates', (req, res) => {
  const { name, equipment_ids } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Naam is verplicht' });
  const info = db.prepare('INSERT INTO templates (name, equipment_ids) VALUES (?, ?)').run(
    name.trim(),
    JSON.stringify(Array.isArray(equipment_ids) ? equipment_ids : [])
  );
  res.status(201).json({ id: info.lastInsertRowid });
});

app.delete('/api/templates/:id', (req, res) => {
  db.prepare('DELETE FROM templates WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

app.get('/api/export/json', (req, res) => {
  const data = {
    exported_at: new Date().toISOString(),
    equipment: db.prepare('SELECT * FROM equipment').all(),
    logs: db.prepare('SELECT * FROM logs ORDER BY logged_at DESC').all(),
    templates: db.prepare('SELECT * FROM templates').all()
  };
  res.setHeader('Content-Disposition', 'attachment; filename="gym-tracker-backup.json"');
  res.setHeader('Content-Type', 'application/json');
  res.send(JSON.stringify(data, null, 2));
});

app.get('/api/export/csv', (req, res) => {
  const rows = db.prepare(`
    SELECT l.id, e.name as equipment, e.category, l.reps, l.kg, l.minutes, l.distance, l.is_pr, l.notes, l.logged_at
    FROM logs l
    JOIN equipment e ON e.id = l.equipment_id
    ORDER BY l.logged_at DESC
  `).all();
  const header = 'ID,Apparaat,Categorie,Reps,KG,Minuten,Afstand_km,PR,Notities,Datum';
  const escapeCsv = (val) => {
    if (val === null || val === undefined) return '';
    const s = String(val).replace(/"/g, '""');
    return /[",\n]/.test(s) ? `"${s}"` : s;
  };
  const lines = rows.map(r => [
    r.id, r.equipment, r.category, r.reps, r.kg, r.minutes, r.distance, r.is_pr ? 'JA' : 'NEE', r.notes, r.logged_at
  ].map(escapeCsv).join(','));
  res.setHeader('Content-Disposition', 'attachment; filename="gym-tracker-logs.csv"');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.send([header, ...lines].join('\n'));
});


// ---- OEFENINGEN (v3.1) ----
db.exec(`
  CREATE TABLE IF NOT EXISTS exercises (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    equipment_name TEXT,
    muscle_group TEXT,
    youtube_url TEXT,
    notes TEXT,
    track_reps INTEGER NOT NULL DEFAULT 1,
    track_kg INTEGER NOT NULL DEFAULT 1,
    track_minutes INTEGER NOT NULL DEFAULT 0,
    track_distance INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS exercise_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exercise_id INTEGER NOT NULL,
    reps REAL,
    kg REAL,
    minutes REAL,
    distance REAL,
    notes TEXT,
    is_pr INTEGER NOT NULL DEFAULT 0,
    logged_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (exercise_id) REFERENCES exercises (id) ON DELETE CASCADE
  );
`);

const defaultExercises = [
  // Dumbbells
  ['Dumbbell Bench Press', 'Dumbbells', 'Borst', 'https://www.youtube.com/results?search_query=dumbbell+bench+press+shorts+tutorial', 'Houd schouderbladen samen.', 1, 1, 0, 0],
  ['Dumbbell Bicep Curl', 'Dumbbells', 'Biceps', 'https://www.youtube.com/results?search_query=dumbbell+bicep+curl+shorts+form', 'Geen momentum uit de onderrug.', 1, 1, 0, 0],
  ['Dumbbell Shoulder Press', 'Dumbbells', 'Schouders', 'https://www.youtube.com/results?search_query=dumbbell+shoulder+press+shorts+form', 'Rug recht, core aanspannen.', 1, 1, 0, 0],
  ['Dumbbell Lateral Raise', 'Dumbbells', 'Schouders', 'https://www.youtube.com/results?search_query=dumbbell+lateral+raise+shorts+form', 'Lichte buiging in ellebogen.', 1, 1, 0, 0],
  ['Dumbbell Row', 'Dumbbells', 'Rug', 'https://www.youtube.com/results?search_query=single+arm+dumbbell+row+shorts+form', 'Trek richting je heup.', 1, 1, 0, 0],
  // Barbell / Halterstang
  ['Barbell Squat', 'Barbell / Halterstang', 'Benen', 'https://www.youtube.com/results?search_query=barbell+squat+shorts+tutorial', 'Knieen in lijn met tenen.', 1, 1, 0, 0],
  ['Barbell Deadlift', 'Barbell / Halterstang', 'Rug & Benen', 'https://www.youtube.com/results?search_query=barbell+deadlift+shorts+form', 'Rug neutraal, stang langs scheenbeen.', 1, 1, 0, 0],
  ['Barbell Overhead Press', 'Barbell / Halterstang', 'Schouders', 'https://www.youtube.com/results?search_query=barbell+overhead+press+shorts+form', 'Knijp billen en buik aan.', 1, 1, 0, 0],
  // Kettlebells
  ['Kettlebell Swing', 'Kettlebells', 'Benen & Rug', 'https://www.youtube.com/results?search_query=kettlebell+swing+shorts+form', 'Explosieve heupbeweging.', 1, 1, 0, 0],
  ['Goblet Squat', 'Kettlebells', 'Benen', 'https://www.youtube.com/results?search_query=kettlebell+goblet+squat+shorts+form', 'Ellebogen tussen de knieen.', 1, 1, 0, 0],
  // Bench Press
  ['Flat Barbell Bench Press', 'Bench Press', 'Borst', 'https://www.youtube.com/results?search_query=bench+press+shorts+form+tutorial', 'Voeten plat, lichte holling onderrug.', 1, 1, 0, 0],
  ['Close-Grip Bench Press', 'Bench Press', 'Triceps & Borst', 'https://www.youtube.com/results?search_query=close+grip+bench+press+shorts+form', 'Ellebogen dicht langs lichaam.', 1, 1, 0, 0],
  // Cable Machine / Pulley
  ['Cable Tricep Pushdown', 'Cable Machine / Pulley', 'Triceps', 'https://www.youtube.com/results?search_query=cable+tricep+pushdown+shorts+form', 'Bovenarmen stil houden.', 1, 1, 0, 0],
  ['Cable Face Pull', 'Cable Machine / Pulley', 'Schouders & Rug', 'https://www.youtube.com/results?search_query=cable+face+pull+shorts+form', 'Trek richting voorhoofd.', 1, 1, 0, 0],
  ['Cable Crossover Fly', 'Cable Machine / Pulley', 'Borst', 'https://www.youtube.com/results?search_query=cable+crossover+fly+shorts+form', 'Knijp borst samen onderin.', 1, 1, 0, 0],
  // Leg Press
  ['Leg Press (Breed)', 'Leg Press', 'Benen', 'https://www.youtube.com/results?search_query=leg+press+shorts+proper+form', 'Knieen niet op slot zetten.', 1, 1, 0, 0],
  ['Leg Press Calf Raise', 'Leg Press', 'Kuiten', 'https://www.youtube.com/results?search_query=leg+press+calf+raise+shorts', 'Volledige stretch onderin.', 1, 1, 0, 0],
  // Lat Pulldown & Seated Cable Row
  ['Wide-Grip Lat Pulldown', 'Lat Pulldown', 'Rug', 'https://www.youtube.com/results?search_query=lat+pulldown+shorts+form', 'Trek naar bovenborst.', 1, 1, 0, 0],
  ['Seated Cable Row (V-Bar)', 'Seated Cable Row', 'Rug', 'https://www.youtube.com/results?search_query=seated+cable+row+shorts+form', 'Borst op, schouders laag.', 1, 1, 0, 0],
  // Cardio
  ['Treadmill Incline Walk', 'Loopband (Treadmill)', 'Cardio', 'https://www.youtube.com/results?search_query=incline+treadmill+walk+shorts+form', 'Niet vasthouden aan beugels.', 0, 0, 1, 1],
  ['Roeimachine 2000m / Intervals', 'Roeimachine', 'Cardio', 'https://www.youtube.com/results?search_query=rowing+machine+proper+form+shorts', 'Benen - rug - armen.', 0, 0, 1, 1],
  ['Hometrainer Zone 2', 'Hometrainer / Fiets', 'Cardio', 'https://www.youtube.com/results?search_query=stationary+bike+setup+form+shorts', 'Constante cadans.', 0, 0, 1, 1]
];

const existingExNames = new Set(db.prepare('SELECT name FROM exercises').all().map(r => r.name));
const insertEx = db.prepare(`
  INSERT INTO exercises (name, equipment_name, muscle_group, youtube_url, notes, track_reps, track_kg, track_minutes, track_distance)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`);
const seedExercises = db.transaction((items) => {
  for (const item of items) {
    if (!existingExNames.has(item[0])) insertEx.run(...item);
  }
});
seedExercises(defaultExercises);

app.get('/api/exercises', (req, res) => {
  const items = db.prepare(`
    SELECT ex.*,
      (SELECT reps FROM exercise_logs WHERE exercise_id = ex.id ORDER BY logged_at DESC, id DESC LIMIT 1) as last_reps,
      (SELECT kg FROM exercise_logs WHERE exercise_id = ex.id ORDER BY logged_at DESC, id DESC LIMIT 1) as last_kg,
      (SELECT minutes FROM exercise_logs WHERE exercise_id = ex.id ORDER BY logged_at DESC, id DESC LIMIT 1) as last_minutes,
      (SELECT distance FROM exercise_logs WHERE exercise_id = ex.id ORDER BY logged_at DESC, id DESC LIMIT 1) as last_distance,
      (SELECT logged_at FROM exercise_logs WHERE exercise_id = ex.id ORDER BY logged_at DESC, id DESC LIMIT 1) as last_logged_at,
      (SELECT COUNT(*) FROM exercise_logs WHERE exercise_id = ex.id) as total_logs,
      (SELECT MAX(kg) FROM exercise_logs WHERE exercise_id = ex.id) as max_kg,
      (SELECT MAX(distance) FROM exercise_logs WHERE exercise_id = ex.id) as max_distance,
      (SELECT MAX(reps) FROM exercise_logs WHERE exercise_id = ex.id) as max_reps
    FROM exercises ex
    ORDER BY ex.equipment_name, ex.name
  `).all();
  res.json(items);
});

app.post('/api/exercises', (req, res) => {
  const { name, equipment_name, muscle_group, youtube_url, notes, track_reps, track_kg, track_minutes, track_distance } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Naam is verplicht' });
  const yt = (youtube_url && youtube_url.trim())
    ? youtube_url.trim()
    : `https://www.youtube.com/results?search_query=${encodeURIComponent(name.trim() + ' exercise tutorial shorts')}`;
  const info = db.prepare(`
    INSERT INTO exercises (name, equipment_name, muscle_group, youtube_url, notes, track_reps, track_kg, track_minutes, track_distance)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    name.trim(),
    equipment_name || '',
    muscle_group || 'Algemeen',
    yt,
    notes || '',
    track_reps ? 1 : 0,
    track_kg ? 1 : 0,
    track_minutes ? 1 : 0,
    track_distance ? 1 : 0
  );
  res.status(201).json({ id: info.lastInsertRowid });
});

app.put('/api/exercises/:id', (req, res) => {
  const { name, equipment_name, muscle_group, youtube_url, notes, track_reps, track_kg, track_minutes, track_distance } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Naam is verplicht' });
  const yt = (youtube_url && youtube_url.trim())
    ? youtube_url.trim()
    : `https://www.youtube.com/results?search_query=${encodeURIComponent(name.trim() + ' exercise tutorial shorts')}`;
  db.prepare(`
    UPDATE exercises
    SET name = ?, equipment_name = ?, muscle_group = ?, youtube_url = ?, notes = ?,
        track_reps = ?, track_kg = ?, track_minutes = ?, track_distance = ?
    WHERE id = ?
  `).run(
    name.trim(),
    equipment_name || '',
    muscle_group || 'Algemeen',
    yt,
    notes || '',
    track_reps ? 1 : 0,
    track_kg ? 1 : 0,
    track_minutes ? 1 : 0,
    track_distance ? 1 : 0,
    req.params.id
  );
  res.json({ success: true });
});

app.delete('/api/exercises/:id', (req, res) => {
  db.prepare('DELETE FROM exercises WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

app.get('/api/exercises/:id/logs', (req, res) => {
  const logs = db.prepare(`
    SELECT * FROM exercise_logs WHERE exercise_id = ? ORDER BY logged_at DESC, id DESC LIMIT 100
  `).all(req.params.id);
  res.json(logs);
});

app.post('/api/exercise-logs', (req, res) => {
  try {
    const { exercise_id, reps, kg, minutes, distance, notes } = req.body;
    if (!exercise_id) return res.status(400).json({ error: 'exercise_id is verplicht' });

    const numReps = reps !== '' && reps !== undefined && reps !== null ? Number(reps) : null;
    const numKg = kg !== '' && kg !== undefined && kg !== null ? Number(kg) : null;
    const numMin = minutes !== '' && minutes !== undefined && minutes !== null ? Number(minutes) : null;
    const numDist = distance !== '' && distance !== undefined && distance !== null ? Number(distance) : null;

    const prev = db.prepare(`
      SELECT COUNT(*) as cnt, MAX(kg) as max_kg, MAX(reps) as max_reps, MAX(distance) as max_dist
      FROM exercise_logs WHERE exercise_id = ?
    `).get(exercise_id);

    let isPr = 0;
    if (prev.cnt > 0) {
      if (numKg !== null && (prev.max_kg === null || numKg > prev.max_kg)) isPr = 1;
      else if (numDist !== null && (prev.max_dist === null || numDist > prev.max_dist)) isPr = 1;
      else if (numKg === null && numDist === null && numReps !== null && (prev.max_reps === null || numReps > prev.max_reps)) isPr = 1;
    }

    const info = db.prepare(`
      INSERT INTO exercise_logs (exercise_id, reps, kg, minutes, distance, notes, is_pr)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(exercise_id, numReps, numKg, numMin, numDist, notes || null, isPr);

    res.status(201).json({ id: info.lastInsertRowid, is_pr: isPr });
  } catch (err) {
    console.error('Fout bij opslaan exercise log:', err);
    res.status(500).json({ error: err.message || 'Database fout' });
  }
});

app.delete('/api/exercise-logs/:id', (req, res) => {
  db.prepare('DELETE FROM exercise_logs WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`Gym Tracker v3.1 draait op http://localhost:${PORT}`);
});
