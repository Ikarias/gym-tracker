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
    logged_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (equipment_id) REFERENCES equipment (id) ON DELETE CASCADE
  );
`);

// Standaard apparatuur vullen als database leeg is
const count = db.prepare('SELECT COUNT(*) as c FROM equipment').get().c;
if (count === 0) {
  const insert = db.prepare(`
    INSERT INTO equipment (name, category, available, track_reps, track_kg, track_minutes, track_distance)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const defaults = [
    ['Dumbbells', 'Handgereedschap', 1, 1, 1, 0, 0],
    ['Barbell / Halterstang', 'Handgereedschap', 1, 1, 1, 0, 0],
    ['Kettlebells', 'Handgereedschap', 1, 1, 1, 0, 0],
    ['Bench Press', 'Apparaat', 1, 1, 1, 0, 0],
    ['Cable Machine / Pulley', 'Apparaat', 1, 1, 1, 0, 0],
    ['Leg Press', 'Apparaat', 1, 1, 1, 0, 0],
    ['Loopband (Treadmill)', 'Cardio', 1, 0, 0, 1, 1],
    ['Roeimachine', 'Cardio', 1, 0, 0, 1, 1],
    ['Hometrainer / Fiets', 'Cardio', 1, 0, 0, 1, 1],
    ['Springtouw', 'Handgereedschap', 0, 1, 0, 1, 0]
  ];
  const insertMany = db.transaction((items) => {
    for (const item of items) insert.run(...item);
  });
  insertMany(defaults);
}

// --- API Routes ---

app.get('/api/equipment', (req, res) => {
  const items = db.prepare(`
    SELECT e.*,
      (SELECT reps FROM logs WHERE equipment_id = e.id ORDER BY logged_at DESC LIMIT 1) as last_reps,
      (SELECT kg FROM logs WHERE equipment_id = e.id ORDER BY logged_at DESC LIMIT 1) as last_kg,
      (SELECT minutes FROM logs WHERE equipment_id = e.id ORDER BY logged_at DESC LIMIT 1) as last_minutes,
      (SELECT distance FROM logs WHERE equipment_id = e.id ORDER BY logged_at DESC LIMIT 1) as last_distance,
      (SELECT logged_at FROM logs WHERE equipment_id = e.id ORDER BY logged_at DESC LIMIT 1) as last_logged_at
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
    SELECT * FROM logs WHERE equipment_id = ? ORDER BY logged_at DESC LIMIT 50
  `).all(req.params.id);
  res.json(logs);
});

app.post('/api/logs', (req, res) => {
  const { equipment_id, reps, kg, minutes, distance, notes } = req.body;
  if (!equipment_id) return res.status(400).json({ error: 'equipment_id is verplicht' });

  const info = db.prepare(`
    INSERT INTO logs (equipment_id, reps, kg, minutes, distance, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    equipment_id,
    reps !== '' && reps !== undefined ? Number(reps) : null,
    kg !== '' && kg !== undefined ? Number(kg) : null,
    minutes !== '' && minutes !== undefined ? Number(minutes) : null,
    distance !== '' && distance !== undefined ? Number(distance) : null,
    notes || null
  );
  res.status(201).json({ id: info.lastInsertRowid });
});

app.delete('/api/logs/:id', (req, res) => {
  db.prepare('DELETE FROM logs WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`Fitness Tracker draait op http://localhost:${PORT}`);
});
