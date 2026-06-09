/**
 * Smart Business Suite — Node.js Backend
 * Express server connecting MongoDB, proxying to the Python LLM microservice,
 * and exposing REST APIs to the React frontend.
 */

require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const morgan = require("morgan");

// Route imports
const analyticsRoutes = require("./routes/analytics");
const agentRoutes = require("./routes/agent");
const clientRoutes = require("./routes/clients");
const marketingRoutes = require("./routes/marketing");
const automationRoutes = require("./routes/automation");

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/smart-business-suite";

// ─────────────────────────────────────────────
// MIDDLEWARE
// ─────────────────────────────────────────────
app.use(cors({
  origin: ["http://localhost:5173", "http://localhost:3000"],
  credentials: true,
}));
app.use(express.json());
app.use(morgan("dev")); // HTTP request logging

// ─────────────────────────────────────────────
// DATABASE CONNECTION
// ─────────────────────────────────────────────
mongoose
  .connect(MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err.message);
    process.exit(1);
  });

// ─────────────────────────────────────────────
// ROUTES
// ─────────────────────────────────────────────
app.use("/api/analytics", analyticsRoutes);   // Dashboard KPIs (Pillar 01)
app.use("/api/agent", agentRoutes);           // Sales Intelligence Agent (Pillar 02)
app.use("/api/clients", clientRoutes);        // Client CRUD
app.use("/api/marketing", marketingRoutes);   // Marketing AI Assistant (Pillar 03)
app.use("/api/automation", automationRoutes); // n8n automation dispatch

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "node-backend", timestamp: new Date() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Server error:", err.stack);
  res.status(500).json({ error: "Internal server error", detail: err.message });
});

// ─────────────────────────────────────────────
// START SERVER
// ─────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Node backend running on http://localhost:${PORT}`);
  console.log(`🤖 LLM microservice expected at http://localhost:8000`);
});
