/**
 * API Service — centralizes all HTTP calls to the backend
 * Using Vite proxy: all /api calls → Node backend at :5000
 */

import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  timeout: 90000, // 90s for LLM calls
  headers: { "Content-Type": "application/json" },
});

// ─────────────────────────────────────────────
// ANALYTICS
// ─────────────────────────────────────────────
export const analyticsAPI = {
  /** Full KPI snapshot for the dashboard */
  getKPIs: () => api.get("/analytics/kpis").then((r) => r.data),

  /** Monthly revenue for the last 6 months */
  getRevenue: () => api.get("/analytics/revenue").then((r) => r.data),

  /** Revenue breakdown by service type */
  getServices: () => api.get("/analytics/services").then((r) => r.data),

  /** Client status distribution */
  getClientDistribution: () => api.get("/analytics/clients").then((r) => r.data),

  /** AI-generated insights from KPI snapshot */
  getInsights: (kpis) => api.post("/analytics/insights", { kpis }).then((r) => r.data),
};

// ─────────────────────────────────────────────
// SALES AGENT
// ─────────────────────────────────────────────
export const agentAPI = {
  /** Send a message to the sales agent */
  chat: (sessionId, message) =>
    api.post("/agent/chat", { session_id: sessionId, message }).then((r) => r.data),

  /** Get conversation by session ID */
  getConversation: (sessionId) => api.get(`/agent/${sessionId}`).then((r) => r.data),

  /** List recent conversations */
  getSessions: () => api.get("/agent/sessions/all").then((r) => r.data),
};

// ─────────────────────────────────────────────
// CLIENTS
// ─────────────────────────────────────────────
export const clientsAPI = {
  getAll: (params) => api.get("/clients", { params }).then((r) => r.data),
  getAtRisk: () => api.get("/clients/at-risk").then((r) => r.data),
  getOne: (id) => api.get(`/clients/${id}`).then((r) => r.data),
};

// ─────────────────────────────────────────────
// MARKETING (Pillar 03)
// ─────────────────────────────────────────────
export const marketingAPI = {
  /** Generate a full content package from a brief */
  generate: (brief, platform, sector, autoSchedule = false) =>
    api.post("/marketing/generate", { brief, platform, sector, auto_schedule: autoSchedule }).then((r) => r.data),

  /** Recent generated campaigns */
  getHistory: () => api.get("/marketing/history").then((r) => r.data),
};

// ─────────────────────────────────────────────
// AUTOMATION (n8n)
// ─────────────────────────────────────────────
export const automationAPI = {
  /** Manually fire an n8n action */
  dispatch: (action, payload) => api.post("/automation/dispatch", { action, payload }).then((r) => r.data),

  /** Recent automation events */
  getLog: () => api.get("/automation/log").then((r) => r.data),
};

export default api;
