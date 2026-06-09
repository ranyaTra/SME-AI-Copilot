/**
 * Analytics Routes
 * Aggregates KPI data from MongoDB and fetches AI insights from the LLM service.
 * 
 * GET  /api/analytics/kpis         — Full dashboard KPI snapshot
 * GET  /api/analytics/revenue      — Monthly revenue chart data
 * GET  /api/analytics/clients      — Client status breakdown
 * GET  /api/analytics/services     — Revenue by service type
 * POST /api/analytics/insights     — Trigger AI insight generation
 */

const express = require("express");
const router = express.Router();
const axios = require("axios");
const Client = require("../models/Client");
const Project = require("../models/Project");

const LLM_SERVICE = process.env.LLM_SERVICE_URL || "http://localhost:8000";

// ─────────────────────────────────────────────
// GET /api/analytics/kpis
// Main dashboard snapshot — all key metrics in one call
// ─────────────────────────────────────────────
router.get("/kpis", async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    // Parallel aggregation queries for performance
    const [
      activeClients,
      churnedClients,
      leads,
      prospects,
      vipClients,
      currentMonthRevenue,
      lastMonthRevenue,
      activeProjects,
      atRiskClients,
    ] = await Promise.all([
      Client.countDocuments({ status: "active" }),
      Client.countDocuments({ status: "churned" }),
      Client.countDocuments({ status: "lead" }),
      Client.countDocuments({ status: "prospect" }),
      Client.countDocuments({ status: "vip" }),

      // Current month completed project revenue
      Project.aggregate([
        { $match: { status: "completed", updatedAt: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: "$value" } } },
      ]),

      // Last month completed project revenue
      Project.aggregate([
        { $match: { status: "completed", updatedAt: { $gte: startOfLastMonth, $lte: endOfLastMonth } } },
        { $group: { _id: null, total: { $sum: "$value" } } },
      ]),

      // Active projects count
      Project.countDocuments({ status: "in-progress" }),

      // At-risk: active clients not contacted in 30+ days
      Client.countDocuments({
        status: { $in: ["active", "vip"] },
        daysSinceLastOrder: { $gte: 30 },
      }),
    ]);

    const currentRevenue = currentMonthRevenue[0]?.total || 0;
    const prevRevenue = lastMonthRevenue[0]?.total || 0;
    const revenueGrowth = prevRevenue > 0
      ? (((currentRevenue - prevRevenue) / prevRevenue) * 100).toFixed(1)
      : 0;

    // Total pipeline value (proposals not yet won)
    const pipelineAgg = await Project.aggregate([
      { $match: { status: "proposal" } },
      { $group: { _id: null, total: { $sum: "$value" } } },
    ]);
    const pipelineValue = pipelineAgg[0]?.total || 0;

    // Average project value
    const avgValueAgg = await Project.aggregate([
      { $match: { status: { $in: ["completed", "in-progress"] } } },
      { $group: { _id: null, avg: { $avg: "$value" } } },
    ]);
    const avgProjectValue = Math.round(avgValueAgg[0]?.avg || 0);

    // Conversion rate: (active+vip) / (active+vip+leads+prospects) * 100
    const totalInPipeline = activeClients + vipClients + leads + prospects;
    const conversionRate = totalInPipeline > 0
      ? (((activeClients + vipClients) / totalInPipeline) * 100).toFixed(1)
      : 0;

    res.json({
      // Client metrics
      activeClients,
      vipClients,
      churnedClients,
      leads,
      prospects,
      atRiskClients,
      conversionRate: parseFloat(conversionRate),

      // Revenue metrics
      currentMonthRevenue: currentRevenue,
      lastMonthRevenue: prevRevenue,
      revenueGrowth: parseFloat(revenueGrowth),
      pipelineValue,
      avgProjectValue,

      // Project metrics
      activeProjects,

      // Meta
      generatedAt: new Date(),
    });
  } catch (err) {
    console.error("KPI error:", err);
    res.status(500).json({ error: "Failed to compute KPIs" });
  }
});

// ─────────────────────────────────────────────
// GET /api/analytics/revenue
// Monthly revenue for the last 6 months — for the line/bar chart
// ─────────────────────────────────────────────
router.get("/revenue", async (req, res) => {
  try {
    const months = [];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);

      const result = await Project.aggregate([
        { $match: { status: "completed", updatedAt: { $gte: start, $lte: end } } },
        { $group: { _id: null, revenue: { $sum: "$value" } } },
      ]);

      months.push({
        month: start.toLocaleString("fr-TN", { month: "short" }),
        revenue: result[0]?.revenue || 0,
        // Count of completed projects that month
        projects: await Project.countDocuments({ status: "completed", updatedAt: { $gte: start, $lte: end } }),
      });
    }

    res.json(months);
  } catch (err) {
    res.status(500).json({ error: "Failed to get revenue data" });
  }
});

// ─────────────────────────────────────────────
// GET /api/analytics/services
// Revenue breakdown by service type — for the pie/donut chart
// ─────────────────────────────────────────────
router.get("/services", async (req, res) => {
  try {
    const data = await Project.aggregate([
      { $match: { status: { $in: ["completed", "in-progress"] } } },
      { $group: { _id: "$service", revenue: { $sum: "$value" }, count: { $sum: 1 } } },
      { $sort: { revenue: -1 } },
    ]);

    const serviceLabels = {
      "web-dev": "Web Development",
      "seo": "SEO",
      "social-media": "Social Media",
      "ads": "Paid Ads",
      "branding": "Branding",
      "email-marketing": "Email Marketing",
      "analytics": "Analytics",
    };

    res.json(data.map((d) => ({
      service: serviceLabels[d._id] || d._id,
      revenue: d.revenue,
      count: d.count,
    })));
  } catch (err) {
    res.status(500).json({ error: "Failed to get service breakdown" });
  }
});

// ─────────────────────────────────────────────
// GET /api/analytics/clients
// Client status distribution — for the status chart
// ─────────────────────────────────────────────
router.get("/clients", async (req, res) => {
  try {
    const data = await Client.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    res.json(data.map((d) => ({ status: d._id, count: d.count })));
  } catch (err) {
    res.status(500).json({ error: "Failed to get client distribution" });
  }
});

// ─────────────────────────────────────────────
// POST /api/analytics/insights
// Proxy to Python LLM service to generate AI insights
// ─────────────────────────────────────────────
router.post("/insights", async (req, res) => {
  try {
    const { kpis } = req.body;
    if (!kpis) return res.status(400).json({ error: "kpis required in body" });

    const response = await axios.post(`${LLM_SERVICE}/insights`, { kpis }, { timeout: 180000 });
    res.json(response.data);
  } catch (err) {
    console.error("LLM insights error:", err.message);
    res.status(500).json({ error: "Failed to generate insights from LLM service" });
  }
});

module.exports = router;
