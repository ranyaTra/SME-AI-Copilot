const mongoose = require("mongoose");

/**
 * Client Schema
 * Represents an SME client of the digital agency
 */
const clientSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    company: { type: String, required: true },
    sector: {
      type: String,
      enum: ["e-commerce", "restaurant", "healthcare", "real-estate", "education", "retail", "tech-startup"],
      required: true,
    },
    email: { type: String, required: true },
    phone: { type: String },
    status: {
      type: String,
      enum: ["lead", "prospect", "active", "churned", "vip"],
      default: "lead",
    },
    // Monthly budget in TND
    budget: { type: Number, default: 0 },
    // Services they are subscribed to
    services: [
      {
        type: String,
        enum: ["web-dev", "seo", "social-media", "ads", "branding", "email-marketing", "analytics"],
      },
    ],
    // Lead source
    source: {
      type: String,
      enum: ["website", "referral", "cold-outreach", "social-media", "event"],
      default: "website",
    },
    // Last interaction date
    lastContact: { type: Date, default: Date.now },
    // Notes from sales agent
    notes: { type: String },
    // AI-generated profile summary
    aiProfile: { type: String },
    // Number of days since last order (for churn detection)
    daysSinceLastOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Client", clientSchema);
