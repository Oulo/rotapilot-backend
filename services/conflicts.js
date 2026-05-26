export function hasConflict(staff, shift) {
  if (!staff.assignedShifts) return false;

  return staff.assignedShifts.some(s =>
    s.day === shift.day &&
    s.time === shift.time
  );
}