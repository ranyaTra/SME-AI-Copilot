import { useEffect, useState, useCallback } from "react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import {
  TrendingUp, TrendingDown, Users, AlertTriangle,
  Zap, RefreshCw, ArrowUpRight, ArrowDownRight, DollarSign,
  FolderOpen, Target, Sparkles,
} from "lucide-react";
import { analyticsAPI, clientsAPI } from "../services/api";

// ─── Color palette for charts ───
const CHART_COLORS = ["#0ea5e9", "#a855f7", "#22c55e", "#f59e0b", "#ef4444", "#06b6d4", "#ec4899"];

// ─── KPI Card component ───
function KPICard({ label, value, unit = "", trend, trendLabel, icon: Icon, color = "sky", loading }) {
  const colorMap = {
    sky: { bg: "bg-sky-500/10", text: "text-sky-400", icon: "text-sky-500" },
    green: { bg: "bg-green-500/10", text: "text-green-400", icon: "text-green-500" },
    red: { bg: "bg-red-500/10", text: "text-red-400", icon: "text-red-500" },
    yellow: { bg: "bg-yellow-500/10", text: "text-yellow-400", icon: "text-yellow-500" },
    purple: { bg: "bg-purple-500/10", text: "text-purple-400", icon: "text-purple-500" },
  };
  const c = colorMap[color] || colorMap.sky;

  return (
    <div className="bg-[#1e293b] rounded-xl p-5 border border-[#334155] animate-fade-in hover:border-[#475569] transition-colors">
      <div className="flex items-start justify-between mb-4">
        <div className={`${c.bg} p-2 rounded-lg`}>
          <Icon size={18} className={c.icon} />
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 text-xs font-medium ${trend >= 0 ? "text-green-400" : "text-red-400"}`}>
            {trend >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      {loading ? (
        <div className="h-8 w-24 bg-[#334155] rounded animate-pulse mb-1" />
      ) : (
        <p className="text-2xl font-bold text-white font-display">
          {value?.toLocaleString()}{unit}
        </p>
      )}
      <p className="text-slate-400 text-sm mt-1">{label}</p>
      {trendLabel && <p className="text-slate-600 text-xs mt-1">{trendLabel}</p>}
    </div>
  );
}

// ─── Insight card component ───
function InsightCard({ text, type = "insight" }) {
  const config = {
    insight: { border: "border-sky-500/30", bg: "bg-sky-500/5", dot: "bg-sky-400" },
    recommendation: { border: "border-green-500/30", bg: "bg-green-500/5", dot: "bg-green-400" },
    alert: { border: "border-red-500/30", bg: "bg-red-500/5", dot: "bg-red-400" },
  };
  const s = config[type];
  return (
    <div className={`${s.bg} ${s.border} border rounded-lg px-4 py-3 flex gap-3 items-start`}>
      <div className={`w-1.5 h-1.5 ${s.dot} rounded-full mt-1.5 shrink-0`} />
      <p className="text-slate-300 text-sm leading-relaxed">{text}</p>
    </div>
  );
}

// ─── Custom recharts tooltip ───
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#1e293b] border border-[#334155] rounded-lg px-3 py-2 text-xs">
      <p className="text-slate-400 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="font-medium">
          {p.name}: {p.value?.toLocaleString()} TND
        </p>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN DASHBOARD PAGE
// ─────────────────────────────────────────────
export default function Dashboard() {
  const [kpis, setKpis] = useState(null);
  const [revenue, setRevenue] = useState([]);
  const [services, setServices] = useState([]);
  const [clientDist, setClientDist] = useState([]);
  const [atRisk, setAtRisk] = useState([]);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [kpiData, revenueData, servicesData, clientData, atRiskData] = await Promise.all([
        analyticsAPI.getKPIs(),
        analyticsAPI.getRevenue(),
        analyticsAPI.getServices(),
        analyticsAPI.getClientDistribution(),
        clientsAPI.getAtRisk(),
      ]);
      setKpis(kpiData);
      setRevenue(revenueData);
      setServices(servicesData);
      setClientDist(clientData);
      setAtRisk(atRiskData);
      setLastRefresh(new Date());
    } catch (err) {
      console.error("Dashboard load error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadInsights = useCallback(async () => {
    if (!kpis) return;
    setInsightsLoading(true);
    try {
      const data = await analyticsAPI.getInsights(kpis);
      setInsights(data);
    } catch (err) {
      console.error("Insights error:", err);
    } finally {
      setInsightsLoading(false);
    }
  }, [kpis]);

  useEffect(() => { loadData(); }, [loadData]);

  // Client status label map for the pie chart
  const statusLabels = { active: "Active", vip: "VIP", lead: "Lead", prospect: "Prospect", churned: "Churned" };
  const statusColors = { active: "#0ea5e9", vip: "#a855f7", lead: "#f59e0b", prospect: "#06b6d4", churned: "#ef4444" };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white font-display">Analytics Dashboard</h1>
          <p className="text-slate-400 text-sm mt-1">
            PixelCraft Agency · Last updated {lastRefresh.toLocaleTimeString("fr-TN")}
          </p>
        </div>
        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-[#1e293b] border border-[#334155] text-slate-300 rounded-lg text-sm hover:border-sky-500/50 hover:text-white transition-all"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          label="Revenue This Month"
          value={kpis?.currentMonthRevenue}
          unit=" TND"
          trend={kpis?.revenueGrowth}
          trendLabel={`vs last month (${kpis?.lastMonthRevenue?.toLocaleString()} TND)`}
          icon={DollarSign}
          color="sky"
          loading={loading}
        />
        <KPICard
          label="Active Clients"
          value={kpis ? kpis.activeClients + kpis.vipClients : null}
          trendLabel={`${kpis?.vipClients} VIP · ${kpis?.activeClients} regular`}
          icon={Users}
          color="green"
          loading={loading}
        />
        <KPICard
          label="Pipeline Value"
          value={kpis?.pipelineValue}
          unit=" TND"
          trendLabel={`${kpis?.activeProjects} active projects`}
          icon={FolderOpen}
          color="purple"
          loading={loading}
        />
        <KPICard
          label="Conversion Rate"
          value={kpis?.conversionRate}
          unit="%"
          trendLabel={`${kpis?.leads} leads · ${kpis?.prospects} prospects`}
          icon={Target}
          color="yellow"
          loading={loading}
        />
      </div>

      {/* At-Risk Alert Banner */}
      {atRisk.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex items-start gap-3 animate-fade-in">
          <AlertTriangle size={18} className="text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-amber-300 font-medium text-sm">
              {atRisk.length} client{atRisk.length > 1 ? "s" : ""} at churn risk
            </p>
            <p className="text-amber-400/70 text-xs mt-0.5">
              {atRisk.map((c) => `${c.name} (${c.daysSinceLastOrder}d)`).join(" · ")}
            </p>
          </div>
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Revenue trend — takes 2 cols */}
        <div className="lg:col-span-2 bg-[#1e293b] rounded-xl p-5 border border-[#334155]">
          <h2 className="text-white font-semibold text-sm font-display mb-4">Revenue Trend — Last 6 Months</h2>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={revenue}>
              <defs>
                <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#0ea5e9" fill="url(#revenueGrad)" strokeWidth={2} dot={{ fill: "#0ea5e9", r: 3 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Client distribution pie */}
        <div className="bg-[#1e293b] rounded-xl p-5 border border-[#334155]">
          <h2 className="text-white font-semibold text-sm font-display mb-4">Client Status</h2>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={clientDist} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3}>
                {clientDist.map((entry, i) => (
                  <Cell key={i} fill={statusColors[entry.status] || CHART_COLORS[i]} />
                ))}
              </Pie>
              <Tooltip formatter={(v, n) => [v, statusLabels[n] || n]} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1 mt-2">
            {clientDist.map((d, i) => (
              <div key={i} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ background: statusColors[d.status] || CHART_COLORS[i] }} />
                  <span className="text-slate-400">{statusLabels[d.status] || d.status}</span>
                </div>
                <span className="text-slate-300 font-medium">{d.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Services Revenue Bar Chart */}
      <div className="bg-[#1e293b] rounded-xl p-5 border border-[#334155]">
        <h2 className="text-white font-semibold text-sm font-display mb-4">Revenue by Service</h2>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={services} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" />
            <YAxis type="category" dataKey="service" width={120} tick={{ fontSize: 11 }} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="revenue" name="Revenue" radius={[0, 4, 4, 0]}>
              {services.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* AI Insights Panel */}
      <div className="bg-[#1e293b] rounded-xl p-5 border border-[#334155]">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-sky-400" />
            <h2 className="text-white font-semibold text-sm font-display">AI-Generated Insights</h2>
          </div>
          <button
            onClick={loadInsights}
            disabled={insightsLoading || loading}
            className="flex items-center gap-2 px-3 py-1.5 bg-sky-500/10 border border-sky-500/30 text-sky-400 rounded-lg text-xs hover:bg-sky-500/20 transition-all disabled:opacity-50"
          >
            <Zap size={12} className={insightsLoading ? "animate-pulse" : ""} />
            {insightsLoading ? "Analyzing..." : "Generate Insights"}
          </button>
        </div>

        {!insights && !insightsLoading && (
          <p className="text-slate-500 text-sm text-center py-6">
            Click "Generate Insights" to get AI-powered analysis of your KPIs
          </p>
        )}

        {insightsLoading && (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => <div key={i} className="h-10 bg-[#334155] rounded-lg animate-pulse" />)}
          </div>
        )}

        {insights && !insightsLoading && (
          <div className="space-y-4">
            {insights.alerts?.length > 0 && (
              <div>
                <p className="text-red-400 text-xs font-medium uppercase tracking-wide mb-2">🚨 Alerts</p>
                <div className="space-y-2">
                  {insights.alerts.map((t, i) => <InsightCard key={i} text={t} type="alert" />)}
                </div>
              </div>
            )}
            {insights.insights?.length > 0 && (
              <div>
                <p className="text-sky-400 text-xs font-medium uppercase tracking-wide mb-2">💡 Insights</p>
                <div className="space-y-2">
                  {insights.insights.map((t, i) => <InsightCard key={i} text={t} type="insight" />)}
                </div>
              </div>
            )}
            {insights.recommendations?.length > 0 && (
              <div>
                <p className="text-green-400 text-xs font-medium uppercase tracking-wide mb-2">✅ Recommendations</p>
                <div className="space-y-2">
                  {insights.recommendations.map((t, i) => <InsightCard key={i} text={t} type="recommendation" />)}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
