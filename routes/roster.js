import express from "express";
import { db } from "../db.js";
import { assignStaffToShift } from "../services/rosteringEngine.js";

const router = express.Router();

// GET ROSTER
router.get("/generate", async (req, res) => {
  const staff = (await db.query("SELECT * FROM staff")).rows;
  const shifts = (await db.query("SELECT * FROM shifts")).rows;

  res.json({
    staff,
    roster: shifts
  });
});

// ASSIGN SHIFT
router.post("/assign", async (req, res) => {
  const { shiftId, staffName } = req.body;

  const shiftRes = await db.query(
    "SELECT * FROM shifts WHERE id = $1",
    [shiftId]
  );

  const staffRes = await db.query(
    "SELECT * FROM staff"
  );

  const shift = shiftRes.rows[0];
  const staffList = staffRes.rows;

  const result = assignStaffToShift(
    staffList,
    shift,
    staffName
  );

  if (result.status === "assigned") {
    await db.query(
      `INSERT INTO roster (shiftId, staffName, status)
       VALUES ($1, $2, $3)`,
      [shiftId, staffName, "assigned"]
    );
  }

  res.json(result);
});

export default router;