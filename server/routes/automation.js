/**
 * Automation Routes
 * Thin proxy that lets the frontend manually trigger n8n actions
 * (e.g. a "Book a meeting" button, "Send summary" button) and
 * keeps a log of dispatched automations.
 *
 * POST /api/automation/dispatch — Fire an action through the LLM service → n8n
 * GET  /api/automation/log      — Recent automation events
 */

const express = require("express");
const router = express.Router();
const axios = require("axios");
const mongoose = require("mongoose");

const LLM_SERVICE = process.env.LLM_SERVICE_URL || "http://localhost:8000";

// ─── Automation log schema ───
const automationLogSchema = new mongoose.Schema(
  {
    action: String,
    payload: Object,
    result: Object,
  },
  { timestamps: true }
);
const AutomationLog = mongoose.models.AutomationLog || mongoose.model("AutomationLog", automationLogSchema);

// POST /api/automation/dispatch
router.post("/dispatch", async (req, res) => {
  try {
    const { action, payload = {} } = req.body;
    if (!action) return res.status(400).json({ error: "action is required" });

    const response = await axios.post(
      `${LLM_SERVICE}/automation/dispatch`,
      { action, payload },
      { timeout: 20000 }
    );

    // Log it
    await AutomationLog.create({ action, payload, result: response.data });

    res.json(response.data);
  } catch (err) {
    console.error("Automation error:", err.message);
    res.status(500).json({ error: "Automation dispatch failed", detail: err.message });
  }
});

// GET /api/automation/log
router.get("/log", async (req, res) => {
  try {
    const logs = await AutomationLog.find({}).sort({ createdAt: -1 }).limit(20);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch automation log" });
  }
});

module.exports = router;
