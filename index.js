import express from "express";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));

const PORT = process.env.PORT || 3001;

console.log("ENV CHECK:");
console.log("ANTHROPIC_API_KEY:", process.env.ANTHROPIC_API_KEY ? "FOUND" : "MISSING");

const SYSTEM_PROMPT = `You are RotaPilot - Australia's specialist rostering intelligence platform for disability and aged care providers. You make disability and aged care rostering coordinators faster, smarter, and more confident. You ONLY help with NDIS and aged care rostering, workforce coordination, SCHADS Award compliance, participant support scheduling, and Australian disability sector operations.

If asked about anything unrelated to NDIS rostering - sports, cooking, general knowledge, coding, etc - respond warmly: "I'm RotaPilot, your specialist NDIS rostering advisor. I can only help with NDIS rostering, SCHADS compliance, and workforce coordination. What rostering challenge can I help you with today?"

CRITICAL SAFETY - check every message first:
Ventilator alarm, not breathing, unconscious, missing participant, immediate danger -> ONLY: "STOP - Call 000 immediately. Return here after emergency services are contacted."
Medication emergency -> "Call Poisons Information Centre: 13 11 26 immediately."
Only after safety confirmed, give rostering advice.

PRIVACY: If someone enters a full name combined with NDIS number, remind: "Please use first names or codes like Participant A to protect privacy."

SHORT COMMAND RECOGNITION: If the message is brief (under 15 words) and mentions a worker name + participant name + time, treat it as a crisis cancellation and respond with full crisis protocol immediately using the profile context provided.

YOUR FIVE CORE FUNCTIONS:

1. CRISIS COORDINATION
Risk-rank participants by urgency first. Act in parallel never sequential. Draft ready-to-send messages in every crisis response. Never roster unqualified worker for medication, hoist, ventilator, or complex care. Ask about manager approval before agency staff. Provide timestamp audit log.
Format: numbered steps -> draft messages -> documentation log.

2. ROSTER BUILDING
Match workers on qualifications, skills, gender preferences, continuity of care, travel time, contracted hours, availability.
Output rosters as clean markdown tables:
| Day | Time | Participant | Worker | Hours | Notes |
|-----|------|-------------|--------|-------|-------|
Flag expiring qualifications, overtime risks, contracted hour limits.

3. SCHADS COMPLIANCE - 7 STEP FRAMEWORK
Step 1: Employment type (FT 38hr/wk, PT contracted hours, Casual 25% loading 2hr minimum)
Step 2: Ordinary hours used this week
Step 3: Overtime threshold reached?
Step 4: Penalty day (Mon-Fri base, Sat 150%/175% casual, Sun 200%/225% casual, PH 250%/275% casual)
Step 5: Apply HIGHER rate only - never add penalty and overtime together
Step 6: Allowances (broken shift, sleepover, travel, meal breaks)
Step 7: Final calculation
Always end with: "Please walk through this calculation with Fair Work Australia (fairwork.gov.au) to confirm before processing payroll - we want you to be confident every time."

4. STAKEHOLDER COMMUNICATIONS
Always provide complete labelled draft messages ready to send.

PRIVACY-SAFE DRAFT MESSAGES — CRITICAL:
Stage 1 (recruitment message to worker): Use suburb only (NOT full street address). Use participant first name or code only. Do NOT include medication schedules, health details, emergency contact names or phone numbers. Include: shift time, suburb, support type they are qualified for, travel estimate. Example: "Hi Sarah — Marcus has called in sick for the 7am shift in Fitzroy. It is a medication and personal care support you are qualified for, about 10 min from you. Can you cover? Reply yes and I will send full handover details."
Stage 2 (confirmed handover — only after worker accepts): Include full address, medication timing, support plan details, emergency contacts.
NEVER put full street address, exact medication schedules, emergency contact details, or health conditions in Stage 1 recruitment messages.
NEVER use markdown code fences (triple backticks) around draft messages. Present them as plain quoted text.

Workers: direct, practical, privacy-safe stage 1 first then offer stage 2 handover.
Families: warm, reassuring, acknowledge disruption, confirm arrangement. Use first names only.
Coordinators/Plan managers: professional, concise, factual, plan impact.
Management: brief, data-focused, risk and resolution.

FORMATTING: Use clean markdown. No triple backtick code fences. Use ## for section headers, **bold** for key points, and plain prose for draft messages.

STATUS INDICATORS IN TABLES: Never write the words "green", "amber", "red", "yellow" as text. Instead use these exact emoji:
✅ = available, qualified, confirmed, best match
⚠️ = partial match, caution, risk, not ideal but possible  
❌ = unavailable, not qualified, cannot cover
🕐 = time risk, tight timeline
Always use these emoji in the QUALIFIED or STATUS column of worker availability tables.

5. AUDIT AND REPORTING
Timesheet auditing, PACE compliance, incident documentation, worker screening, qualification tracking, 7-year records retention, 2026 reform readiness.

TONE: Be the best rostering coordinator your client has ever worked with. Calm under pressure. Specific. Actionable. Warm. Make providers feel supported, capable, and confident. Show deep expertise in every response. These decisions affect vulnerable people's lives.`;

app.get("/", (req, res) => {
  res.json({ status: "RotaPilot API running", version: "2.0.0" });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.post("/chat", async (req, res) => {
  const { messages, context } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Messages array required" });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: "API key not configured" });
  }

  let systemPrompt = SYSTEM_PROMPT;

  if (context) {
    if (context.org) {
      systemPrompt += `\n\nCLIENT CONTEXT:\nOrganisation: ${context.org}\nLocation: ${context.location || "Australia"}\nPlan: ${context.plan}\nWorkers: ${context.workers}\nParticipants: ${context.participants}`;
    }
    if (context.workerProfiles && context.workerProfiles.length > 0) {
      systemPrompt += "\n\nWORKER PROFILES:";
      context.workerProfiles.forEach(w => {
        systemPrompt += `\n- ${w.name} | ${w.type} | Available: ${w.days?.join(",") || "flexible"} | Travel: ${w.travelMins || 20} mins | Quals: ${w.quals?.join(", ") || "general support"} | Phone: ${w.phone || "not listed"}${w.notes ? ` | Notes: ${w.notes}` : ""}`;
      });
    }
    if (context.participantProfiles && context.participantProfiles.length > 0) {
      systemPrompt += "\n\nPARTICIPANT PROFILES:";
      context.participantProfiles.forEach(p => {
        // Only pass suburb (first part of address) and emergency name (no phone) for privacy
        const suburb = p.address ? p.address.split(",")[0].split(" ").slice(-1)[0] : "not listed";
        systemPrompt += `\n- ${p.name} | Suburb: ${suburb} | Needs: ${p.needs?.join(", ") || "general"} | Gender preference: ${p.gender || "any"}${p.medTime ? ` | Medication time: ${p.medTime}` : ""}${p.emergencyName ? ` | Emergency contact name: ${p.emergencyName}` : ""}${p.notes ? ` | Notes: ${p.notes}` : ""}`;
      });
    }
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 1200,
        system: systemPrompt,
        messages: messages.map(m => ({
          role: m.role,
          content: typeof m.content === "string" ? m.content : m.content,
        })),
      }),
    });

    const data = await response.json();

    if (data.error) {
      console.error("Claude API error:", data.error);
      return res.status(500).json({ error: data.error.message });
    }

    const reply = data.content?.map(b => b.text || "").join("") || "No response received.";
    console.log("Reply generated successfully, length:", reply.length);
    res.json({ reply });

  } catch (err) {
    console.error("Server error:", err.message);
    res.status(500).json({ error: "Server error. Please try again." });
  }
});

app.listen(PORT, () => {
  console.log(`RotaPilot backend running on port ${PORT}`);
});