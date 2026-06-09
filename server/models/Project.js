const mongoose = require("mongoose");

/**
 * Project Schema
 * Represents a billable project or retainer for a client
 */
const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: "Client", required: true },
    service: {
      type: String,
      enum: ["web-dev", "seo", "social-media", "ads", "branding", "email-marketing", "analytics"],
    },
    status: {
      type: String,
      enum: ["proposal", "in-progress", "completed", "cancelled"],
      default: "proposal",
    },
    // Revenue in TND
    value: { type: Number, required: true },
    // Project type: one-time or monthly retainer
    type: { type: String, enum: ["one-time", "retainer"], default: "one-time" },
    startDate: { type: Date },
    endDate: { type: Date },
    // Completion percentage 0–100
    progress: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Project", projectSchema);
