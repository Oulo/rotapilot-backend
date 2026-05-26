import { io } from "../index.js";
import { db } from "../db/database.js";
import { assignStaffToShift } from "./rosteringEngine.js";

export function processShift(staffList, shift, staffName = null) {
  const result = assignStaffToShift(staffList, shift, staffName);

  if (result.status !== "assigned") {
    db.prepare(`
      INSERT INTO unfilled_shifts (shiftId, reason, details)
      VALUES (?, ?, ?)
    `).run(shift.id, result.reason || "declined", JSON.stringify(result));

    io.emit("shift-updated", {
      shiftId: shift.id,
      status: "unfilled",
      data: result
    });

    return result;
  }

  db.prepare(`
    INSERT INTO roster (shiftId, staffName, status)
    VALUES (?, ?, 'assigned')
  `).run(shift.id, result.staffName);

  db.prepare(`
    UPDATE shifts SET status = 'assigned' WHERE id = ?
  `).run(shift.id);

  io.emit("shift-updated", {
    shiftId: shift.id,
    status: "assigned",
    staffName: result.staffName
  });

  return result;
}