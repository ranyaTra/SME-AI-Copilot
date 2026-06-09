/**
 * Sales Intelligence Agent Routes
 * Proxies chat messages to the Python LLM microservice,
 * persists conversation history in MongoDB.
 *
 * POST /api/agent/chat      — Send a message to the agent
 * GET  /api/agent/:sessionId — Get conversation history
 * GET  /api/agent/sessions  — List all conversations
 */

const express = require("express");
const router = express.Router();
const axios = require("axios");
const { v4: uuidv4 } = require("uuid");
const Conversation = require("../models/Conversation");

const LLM_SERVICE = process.env.LLM_SERVICE_URL || "http://localhost:8000";

// ─────────────────────────────────────────────
// POST /api/agent/chat
// Main chat endpoint — handles new and ongoing conversations
// ─────────────────────────────────────────────
router.post("/chat", async (req, res) => {
  try {
    const { session_id, message } = req.body;

    if (!message) return res.status(400).json({ error: "message is required" });

    // Get or create conversation
    const sessionId = session_id || uuidv4();
    let conversation = await Conversation.findOne({ sessionId });

    if (!conversation) {
      conversation = new Conversation({ sessionId, messages: [], prospectInfo: {} });
    }

    // Append user message to history
    conversation.messages.push({ role: "user", content: message });

    // Build history array for LLM service (exclude the message we just added)
    const history = conversation.messages
      .slice(0, -1) // All messages before the current one
      .map((m) => ({ role: m.role, content: m.content }));

    // Call Python LLM microservice
    const llmResponse = await axios.post(
      `${LLM_SERVICE}/agent/chat`,
      {
        session_id: sessionId,
        message,
        history,
        prospect_info: conversation.prospectInfo || {},
      },
      { timeout: 90000 } // 90s timeout for LLM inference
    );

    const {
      reply, stage, prospect_info, lead_score,
      generated_pitch, actions, action_results, used_context,
    } = llmResponse.data;

    // Append assistant reply to history
    conversation.messages.push({ role: "assistant", content: reply });

    // Update conversation metadata
    conversation.stage = stage;
    conversation.prospectInfo = prospect_info;
    conversation.leadScore = lead_score;
    if (generated_pitch) conversation.generatedPitch = generated_pitch;

    await conversation.save();

    res.json({
      session_id: sessionId,
      reply,
      stage,
      prospect_info,
      lead_score,
      generated_pitch: generated_pitch || null,
      actions: actions || [],              // actions the agent decided to take
      action_results: action_results || [], // n8n dispatch results
      used_context: used_context || false,  // whether RAG context was used
    });
  } catch (err) {
    console.error("Agent chat error:", err.message);

    // If LLM service is down, return friendly fallback
    if (err.code === "ECONNREFUSED" || err.code === "ETIMEDOUT") {
      return res.status(503).json({
        error: "AI service temporarily unavailable",
        detail: "Make sure the LLM microservice is running on port 8000",
      });
    }
    res.status(500).json({ error: "Chat error", detail: err.message });
  }
});

// ─────────────────────────────────────────────
// GET /api/agent/:sessionId
// Retrieve full conversation history for a session
// ─────────────────────────────────────────────
router.get("/:sessionId", async (req, res) => {
  try {
    const conversation = await Conversation.findOne({ sessionId: req.params.sessionId });
    if (!conversation) return res.status(404).json({ error: "Conversation not found" });
    res.json(conversation);
  } catch (err) {
    res.status(500).json({ error: "Failed to retrieve conversation" });
  }
});

// ─────────────────────────────────────────────
// GET /api/agent/sessions/all
// List all conversations with summary info (for dashboard panel)
// ─────────────────────────────────────────────
router.get("/sessions/all", async (req, res) => {
  try {
    const sessions = await Conversation.find({}, {
      sessionId: 1,
      stage: 1,
      leadScore: 1,
      prospectInfo: 1,
      createdAt: 1,
      updatedAt: 1,
    }).sort({ updatedAt: -1 }).limit(20);

    res.json(sessions);
  } catch (err) {
    res.status(500).json({ error: "Failed to list sessions" });
  }
});

module.exports = router;
