const mongoose = require("mongoose");

/**
 * Conversation Schema
 * Stores full chat history between a prospect and the Sales Intelligence Agent
 */
const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ["user", "assistant"], required: true },
  content: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
});

const conversationSchema = new mongoose.Schema(
  {
    // Linked to a client if the lead was converted
    client: { type: mongoose.Schema.Types.ObjectId, ref: "Client", default: null },
    // Session ID for anonymous prospects
    sessionId: { type: String, required: true, unique: true },
    // Prospect info extracted by the agent during conversation
    prospectInfo: {
      name: { type: String },
      company: { type: String },
      sector: { type: String },
      budget: { type: String },
      needs: [{ type: String }],
      email: { type: String },
    },
    messages: [messageSchema],
    // AI-generated pitch created at end of conversation
    generatedPitch: { type: String },
    // Current qualification stage
    stage: {
      type: String,
      enum: ["greeting", "discovery", "qualification", "pitch", "closing", "completed"],
      default: "greeting",
    },
    // Lead score 0–100 assigned by AI
    leadScore: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Conversation", conversationSchema);
