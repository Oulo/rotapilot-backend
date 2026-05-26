import Database from "better-sqlite3";

export const db = new Database("roster.db");

// ─────────────────────────────
// STAFF
// ─────────────────────────────
db.exec(`
CREATE TABLE IF NOT EXISTS staff (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE,
  skills TEXT,
  maxHours INTEGER,
  assignedHours INTEGER DEFAULT 0,
  availability TEXT,
  assignedShifts TEXT DEFAULT '[]'
);
`);

// ─────────────────────────────
// SHIFTS
// ─────────────────────────────
db.exec(`
CREATE TABLE IF NOT EXISTS shifts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  skillRequired TEXT,
  day TEXT,
  time TEXT,
  hours INTEGER,
  status TEXT DEFAULT 'open'
);
`);

// ─────────────────────────────
// ROSTER
// ─────────────────────────────
db.exec(`
CREATE TABLE IF NOT EXISTS roster (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shiftId INTEGER,
  staffName TEXT,
  status TEXT,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
);
`);

// ─────────────────────────────
// UNFILLED SHIFTS
// ─────────────────────────────
db.exec(`
CREATE TABLE IF NOT EXISTS unfilled_shifts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shiftId INTEGER,
  reason TEXT,
  details TEXT,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
);
`);

// ─────────────────────────────
// AUDIT LOG
// ─────────────────────────────
db.exec(`
CREATE TABLE IF NOT EXISTS shift_audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shiftId INTEGER,
  staffName TEXT,
  action TEXT,
  reason TEXT,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
);
`);