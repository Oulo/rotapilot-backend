export function assignStaffToShift(staffList, shift, staffName = null) {
  if (!Array.isArray(staffList) || !shift) {
    return { status: "error", reason: "invalid_input" };
  }

  let selected;

  // ─────────────────────────────
  // MANUAL MODE
  // ─────────────────────────────
  if (staffName) {
    selected = staffList.find(s => s.name === staffName);

    if (!selected) {
      return {
        status: "declined",
        shiftId: shift.id,
        staffName,
        reasons: ["staff_not_found"]
      };
    }
  }

  // ─────────────────────────────
  // AUTO MODE
  // ─────────────────────────────
  if (!staffName) {
    const ranked = staffList.map(staff => {
      const hasSkill = staff.skills?.includes(shift.skillRequired);
      const isAvailable = staff.availability?.includes(
        `${shift.day}_${shift.time}`
      );
      const hasCapacity =
        (staff.assignedHours || 0) + shift.hours <= staff.maxHours;

      const reasons = [];
      if (!hasSkill) reasons.push("unqualified");
      if (!isAvailable) reasons.push("unavailable");
      if (!hasCapacity) reasons.push("exceeds_hours_limit");

      const valid = reasons.length === 0;

      let score = 0;
      if (hasSkill) score += 5;
      if (isAvailable) score += 3;
      if (hasCapacity) score += 2;

      return { staff, valid, score, reasons };
    });

    const valid = ranked
      .filter(r => r.valid)
      .sort((a, b) => b.score - a.score);

    if (!valid.length) {
      return {
        status: "declined",
        shiftId: shift.id,
        reason: "no_qualified_staff_available",
        declines: ranked.map(r => ({
          staffName: r.staff.name,
          status: "declined",
          reasons: r.reasons
        }))
      };
    }

    selected = valid[0].staff;
  }

  // ─────────────────────────────
  // CONFLICT CHECK
  // ─────────────────────────────
  const assigned = selected.assignedShifts || [];

  const conflict = assigned.some(
    s => s.day === shift.day && s.time === shift.time
  );

  if (conflict) {
    return {
      status: "declined",
      shiftId: shift.id,
      staffName: selected.name,
      reasons: ["shift_conflict"]
    };
  }

  // ─────────────────────────────
  // FINAL VALIDATION
  // ─────────────────────────────
  const hasSkill = selected.skills?.includes(shift.skillRequired);
  const isAvailable = selected.availability?.includes(
    `${shift.day}_${shift.time}`
  );
  const hasCapacity =
    (selected.assignedHours || 0) + shift.hours <= selected.maxHours;

  const reasons = [];
  if (!hasSkill) reasons.push("unqualified");
  if (!isAvailable) reasons.push("unavailable");
  if (!hasCapacity) reasons.push("exceeds_hours_limit");

  if (reasons.length) {
    return {
      status: "declined",
      shiftId: shift.id,
      staffName: selected.name,
      reasons
    };
  }

  // ─────────────────────────────
  // SUCCESS
  // ─────────────────────────────
  return {
    status: "assigned",
    shiftId: shift.id,
    staffName: selected.name,
    hours: shift.hours
  };
}