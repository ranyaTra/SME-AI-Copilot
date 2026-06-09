/**
 * Clients Routes — CRUD + filtering
 * GET    /api/clients          — List clients (with filters)
 * GET    /api/clients/:id      — Get single client
 * POST   /api/clients          — Create client
 * PUT    /api/clients/:id      — Update client
 * GET    /api/clients/at-risk  — Clients at churn risk
 */

const express = require("express");
const router = express.Router();
const Client = require("../models/Client");

// List clients with optional status filter
router.get("/", async (req, res) => {
  try {
    const { status, sector, limit = 50 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (sector) filter.sector = sector;

    const clients = await Client.find(filter)
      .sort({ lastContact: -1 })
      .limit(parseInt(limit));

    res.json(clients);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch clients" });
  }
});

// At-risk clients (30+ days no contact, active/vip)
router.get("/at-risk", async (req, res) => {
  try {
    const clients = await Client.find({
      status: { $in: ["active", "vip"] },
      daysSinceLastOrder: { $gte: 30 },
    }).sort({ daysSinceLastOrder: -1 });

    res.json(clients);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch at-risk clients" });
  }
});

// Get single client
router.get("/:id", async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) return res.status(404).json({ error: "Client not found" });
    res.json(client);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch client" });
  }
});

// Create client
router.post("/", async (req, res) => {
  try {
    const client = new Client(req.body);
    await client.save();
    res.status(201).json(client);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update client
router.put("/:id", async (req, res) => {
  try {
    const client = await Client.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!client) return res.status(404).json({ error: "Client not found" });
    res.json(client);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
