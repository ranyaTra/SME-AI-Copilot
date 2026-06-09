/**
 * Marketing AI Assistant Routes (Pillar 03)
 * Proxies content-generation requests to the Python LLM service and
 * optionally persists generated campaigns.
 *
 * POST /api/marketing/generate  — Generate a content package
 * GET  /api/marketing/history   — List previously generated campaigns
 */

const express = require("express");
const router = express.Router();
const axios = require("axios");
const mongoose = require("mongoose");

const LLM_SERVICE = process.env.LLM_SERVICE_URL || "http://localhost:8000";

// ─── Lightweight Campaign schema (defined inline to keep it simple) ───
const campaignSchema = new mongoose.Schema(
  {
    brief: String,
    platform: String,
    sector: String,
    content: Object,        // full generated package
    scheduled: { type: Boolean, default: false },
  },
  { timestamps: true }
);
const Campaign = mongoose.models.Campaign || mongoose.model("Campaign", campaignSchema);

// ─────────────────────────────────────────────
// POST /api/marketing/generate
// ─────────────────────────────────────────────
router.post("/generate", async (req, res) => {
  try {
    const { brief, platform = "instagram", sector = "", auto_schedule = false } = req.body;
    if (!brief) return res.status(400).json({ error: "brief is required" });

    // Call Python marketing assistant
    const response = await axios.post(
      `${LLM_SERVICE}/marketing/generate`,
      { brief, platform, sector, auto_schedule },
      { timeout: 90000 }
    );

    const content = response.data;

    // Persist the generated campaign for the history panel
    const campaign = await Campaign.create({
      brief,
      platform,
      sector,
      content,
      scheduled: auto_schedule,
    });

    res.json({ id: campaign._id, ...content });
  } catch (err) {
    console.error("Marketing error:", err.message);
    if (err.code === "ECONNREFUSED" || err.code === "ETIMEDOUT") {
      return res.status(503).json({ error: "AI service unavailable. Is the LLM microservice running on port 8000?" });
    }
    res.status(500).json({ error: "Marketing generation failed", detail: err.message });
  }
});

// ─────────────────────────────────────────────
// GET /api/marketing/history
// ─────────────────────────────────────────────
router.get("/history", async (req, res) => {
  try {
    const campaigns = await Campaign.find({}).sort({ createdAt: -1 }).limit(10);
    res.json(campaigns);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch campaign history" });
  }
});

module.exports = router;
