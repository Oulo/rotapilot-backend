import { db } from "./database.js";

// ─────────────────────────────
// SAVE ASSIGNMENT
// ─────────────────────────────
export function saveAssignment({ shiftId, staffName, status }) {
  return db.prepare(`
    INSERT INTO roster (shiftId, staffName, status)
    VALUES (?, ?, ?)
  `).run(shiftId, staffName, status);
}

// ─────────────────────────────
// SAVE UNFILLED SHIFT
// ─────────────────────────────
export function saveUnfilled(shiftId, reason, details) {
  return db.prepare(`
    INSERT INTO unfilled_shifts (shiftId, reason, details)
    VALUES (?, ?, ?)
  `).run(shiftId, reason, JSON.stringify(details));
}

// ─────────────────────────────
// GET FULL ROSTER
// ─────────────────────────────
export function getRoster() {
  return db.prepare(`
    SELECT * FROM roster
    ORDER BY timestamp DESC
  `).all();
}