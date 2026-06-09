import { useState } from "react";
import {
  Sparkles, Instagram, Facebook, Linkedin, Send, Copy, Check,
  Clock, Hash, Image as ImageIcon, Lightbulb, Calendar, Loader2, Wand2,
} from "lucide-react";
import { marketingAPI } from "../services/api";

// ─── Platform options ───
const PLATFORMS = [
  { id: "instagram", label: "Instagram", icon: Instagram, color: "#e1306c" },
  { id: "facebook", label: "Facebook", icon: Facebook, color: "#1877f2" },
  { id: "linkedin", label: "LinkedIn", icon: Linkedin, color: "#0a66c2" },
  { id: "tiktok", label: "TikTok", icon: Send, color: "#000000" },
];

// ─── Tone tabs ───
const TONES = [
  { id: "professional", label: "Professional", emoji: "💼" },
  { id: "fun", label: "Fun", emoji: "🎉" },
  { id: "storytelling", label: "Storytelling", emoji: "📖" },
];

// ─── Copyable text block ───
function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button onClick={copy} className="text-slate-500 hover:text-sky-400 transition-colors p-1.5">
      {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
    </button>
  );
}

// ─────────────────────────────────────────────
// MAIN MARKETING PAGE
// ─────────────────────────────────────────────
export default function Marketing() {
  const [brief, setBrief] = useState("");
  const [platform, setPlatform] = useState("instagram");
  const [sector, setSector] = useState("");
  const [autoSchedule, setAutoSchedule] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [activeTone, setActiveTone] = useState("professional");
  const [error, setError] = useState(null);

  const generate = async () => {
    if (!brief.trim() || loading) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await marketingAPI.generate(brief, platform, sector, autoSchedule);
      setResult(data);
      setActiveTone("professional");
    } catch (err) {
      setError("Generation failed. Make sure the LLM service is running on port 8000.");
    } finally {
      setLoading(false);
    }
  };

  const examplePrompts = [
    "Promote our new sourdough bread on Instagram",
    "Launch a summer sale for our cosmetics line",
    "Announce a new web design service for restaurants",
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white font-display flex items-center gap-2">
          <Wand2 size={22} className="text-purple-400" />
          Marketing AI Assistant
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Describe your product or campaign — get captions, hashtags, a visual brief, and the best time to post.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ── Input panel ── */}
        <div className="space-y-4">
          <div className="bg-[#1e293b] rounded-xl p-5 border border-[#334155] space-y-4">
            {/* Brief input */}
            <div>
              <label className="text-slate-300 text-sm font-medium mb-2 block">What do you want to promote?</label>
              <textarea
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                placeholder="e.g. Promote our new sourdough bread on Instagram"
                rows={3}
                className="w-full bg-[#0f172a] border border-[#334155] text-white placeholder-slate-600 rounded-lg px-3 py-2.5 text-sm resize-none focus:outline-none focus:border-purple-500/50 transition-colors"
              />
              {/* Example chips */}
              <div className="flex flex-wrap gap-2 mt-2">
                {examplePrompts.map((ex, i) => (
                  <button
                    key={i}
                    onClick={() => setBrief(ex)}
                    className="text-xs text-slate-400 bg-[#0f172a] border border-[#334155] rounded-full px-2.5 py-1 hover:border-purple-500/50 hover:text-purple-300 transition-all"
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>

            {/* Platform selector */}
            <div>
              <label className="text-slate-300 text-sm font-medium mb-2 block">Platform</label>
              <div className="grid grid-cols-4 gap-2">
                {PLATFORMS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setPlatform(id)}
                    className={`flex flex-col items-center gap-1.5 py-2.5 rounded-lg border text-xs transition-all ${
                      platform === id
                        ? "bg-purple-500/15 border-purple-500/50 text-purple-300"
                        : "bg-[#0f172a] border-[#334155] text-slate-400 hover:border-[#475569]"
                    }`}
                  >
                    <Icon size={16} />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sector (optional) */}
            <div>
              <label className="text-slate-300 text-sm font-medium mb-2 block">
                Sector <span className="text-slate-600">(optional)</span>
              </label>
              <input
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                placeholder="e.g. bakery, cosmetics, restaurant"
                className="w-full bg-[#0f172a] border border-[#334155] text-white placeholder-slate-600 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-purple-500/50 transition-colors"
              />
            </div>

            {/* Auto-schedule toggle */}
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={autoSchedule}
                onChange={(e) => setAutoSchedule(e.target.checked)}
                className="w-4 h-4 rounded accent-purple-500"
              />
              <span className="text-slate-300 text-sm">Auto-schedule via n8n</span>
              <Calendar size={14} className="text-slate-500" />
            </label>

            {/* Generate button */}
            <button
              onClick={generate}
              disabled={loading || !brief.trim()}
              className="w-full flex items-center justify-center gap-2 py-3 bg-purple-500 text-white rounded-lg font-medium text-sm hover:bg-purple-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              {loading ? "Generating..." : "Generate Content"}
            </button>

            {error && <p className="text-red-400 text-xs text-center">{error}</p>}
          </div>
        </div>

        {/* ── Output panel ── */}
        <div className="space-y-4">
          {!result && !loading && (
            <div className="bg-[#1e293b] rounded-xl border border-[#334155] border-dashed p-10 flex flex-col items-center justify-center text-center h-full min-h-[300px]">
              <div className="w-14 h-14 rounded-2xl bg-purple-500/10 flex items-center justify-center mb-3">
                <Wand2 size={24} className="text-purple-400" />
              </div>
              <p className="text-slate-400 text-sm">Your generated content will appear here</p>
            </div>
          )}

          {loading && (
            <div className="bg-[#1e293b] rounded-xl border border-[#334155] p-5 space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-12 bg-[#334155] rounded-lg animate-pulse" />
              ))}
            </div>
          )}

          {result && !loading && (
            <div className="space-y-4 animate-fade-in">
              {/* Captions with tone tabs */}
              <div className="bg-[#1e293b] rounded-xl border border-[#334155] overflow-hidden">
                <div className="flex border-b border-[#334155]">
                  {TONES.map((tone) => (
                    <button
                      key={tone.id}
                      onClick={() => setActiveTone(tone.id)}
                      className={`flex-1 py-2.5 text-xs font-medium transition-colors ${
                        activeTone === tone.id
                          ? "bg-purple-500/10 text-purple-300 border-b-2 border-purple-500"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {tone.emoji} {tone.label}
                    </button>
                  ))}
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-slate-200 text-sm leading-relaxed whitespace-pre-wrap">
                      {result.captions?.[activeTone] || "—"}
                    </p>
                    <CopyButton text={result.captions?.[activeTone] || ""} />
                  </div>
                </div>
              </div>

              {/* Hashtags */}
              <div className="bg-[#1e293b] rounded-xl border border-[#334155] p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Hash size={14} className="text-sky-400" />
                    <span className="text-white text-sm font-medium">Hashtags</span>
                  </div>
                  <CopyButton text={(result.hashtags || []).join(" ")} />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(result.hashtags || []).map((tag, i) => (
                    <span key={i} className="text-xs text-sky-300 bg-sky-500/10 border border-sky-500/20 rounded-full px-2.5 py-1">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Best time + visual brief */}
              <div className="grid grid-cols-1 gap-4">
                <div className="bg-[#1e293b] rounded-xl border border-[#334155] p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock size={14} className="text-green-400" />
                    <span className="text-white text-sm font-medium">Best Time to Post</span>
                  </div>
                  <p className="text-slate-300 text-sm">{result.best_time}</p>
                </div>

                <div className="bg-[#1e293b] rounded-xl border border-[#334155] p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <ImageIcon size={14} className="text-purple-400" />
                      <span className="text-white text-sm font-medium">Visual Brief</span>
                    </div>
                    <CopyButton text={result.visual_brief || ""} />
                  </div>
                  <p className="text-slate-300 text-sm leading-relaxed">{result.visual_brief}</p>
                  <p className="text-slate-600 text-xs mt-2 italic">
                    💡 Use this as a prompt for DALL·E / Midjourney / Stable Diffusion, or as a brief for your designer.
                  </p>
                </div>

                {/* Platform tips */}
                {result.platform_tips?.length > 0 && (
                  <div className="bg-[#1e293b] rounded-xl border border-[#334155] p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Lightbulb size={14} className="text-yellow-400" />
                      <span className="text-white text-sm font-medium">Platform Tips</span>
                    </div>
                    <ul className="space-y-1.5">
                      {result.platform_tips.map((tip, i) => (
                        <li key={i} className="text-slate-300 text-sm flex gap-2">
                          <span className="text-yellow-400">•</span> {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Schedule confirmation */}
                {result.schedule_result && (
                  <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-3 flex items-center gap-2">
                    <Check size={14} className="text-green-400" />
                    <p className="text-green-300 text-sm">
                      Post {result.schedule_result.status} via n8n
                      {result.schedule_result.note && ` (${result.schedule_result.note})`}
                    </p>
                  </div>
                )}

                {/* RAG indicator */}
                {result.used_context && (
                  <p className="text-slate-600 text-xs flex items-center gap-1.5">
                    <Sparkles size={11} /> Grounded in brand voice & local knowledge (RAG)
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
