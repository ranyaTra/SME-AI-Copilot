import { useState, useRef, useEffect, useCallback } from "react";
import { Send, Bot, User, Zap, RefreshCw, ChevronDown, Award, Clock, Sparkles, Workflow, CheckCircle2 } from "lucide-react";
import { agentAPI } from "../services/api";
import { v4 as uuidv4 } from "uuid"; // install: already in package.json via uuid

// ─── Stage badge colors ───
const stageBadge = {
  greeting:      { bg: "bg-slate-700", text: "text-slate-300", label: "Greeting" },
  discovery:     { bg: "bg-sky-500/20", text: "text-sky-300", label: "Discovery" },
  qualification: { bg: "bg-yellow-500/20", text: "text-yellow-300", label: "Qualification" },
  pitch:         { bg: "bg-purple-500/20", text: "text-purple-300", label: "Pitch" },
  closing:       { bg: "bg-green-500/20", text: "text-green-300", label: "Closing" },
  completed:     { bg: "bg-green-500/30", text: "text-green-200", label: "Completed" },
};

// ─── Lead score bar ───
function LeadScore({ score }) {
  const color = score >= 70 ? "#22c55e" : score >= 40 ? "#f59e0b" : "#64748b";
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-slate-400">Lead Score</span>
        <span className="font-medium" style={{ color }}>{score}/100</span>
      </div>
      <div className="h-1.5 bg-[#334155] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${score}%`, background: color }}
        />
      </div>
    </div>
  );
}

// ─── Single chat message bubble ───
function Message({ role, content, isNew }) {
  const isUser = role === "user";
  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""} ${isNew ? "animate-slide-up" : ""}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${isUser ? "bg-sky-500/20" : "bg-purple-500/20"}`}>
        {isUser ? <User size={14} className="text-sky-400" /> : <Bot size={14} className="text-purple-400" />}
      </div>
      <div className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
        isUser
          ? "bg-sky-500 text-white rounded-tr-sm"
          : "bg-[#1e293b] text-slate-200 border border-[#334155] rounded-tl-sm"
      }`}>
        {content}
      </div>
    </div>
  );
}

// ─── Typing indicator ───
function TypingIndicator() {
  return (
    <div className="flex gap-3 animate-fade-in">
      <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center">
        <Bot size={14} className="text-purple-400" />
      </div>
      <div className="bg-[#1e293b] border border-[#334155] rounded-2xl rounded-tl-sm px-4 py-3">
        <div className="flex gap-1 items-center h-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN AGENT PAGE
// ─────────────────────────────────────────────
export default function Agent() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => uuidv4());
  const [stage, setStage] = useState("greeting");
  const [leadScore, setLeadScore] = useState(0);
  const [prospectInfo, setProspectInfo] = useState({});
  const [pitch, setPitch] = useState(null);
  const [started, setStarted] = useState(false);
  const [actions, setActions] = useState([]);        // automation actions fired
  const [usedContext, setUsedContext] = useState(false); // RAG indicator
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = useCallback(async (text) => {
    if (!text.trim() || loading) return;

    const userMsg = { role: "user", content: text, isNew: true };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    setStarted(true);

    try {
      const data = await agentAPI.chat(sessionId, text);

      setMessages((prev) => [...prev, { role: "assistant", content: data.reply, isNew: true }]);
      setStage(data.stage);
      setLeadScore(data.lead_score);
      setProspectInfo(data.prospect_info);
      setUsedContext(data.used_context);
      if (data.generated_pitch) setPitch(data.generated_pitch);
      // Accumulate any automation actions the agent fired this turn
      if (data.action_results?.length) {
        setActions((prev) => [...prev, ...data.action_results]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "⚠️ The AI service is unavailable. Make sure the LLM microservice is running on port 8000.",
          isNew: true,
        },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }, [loading, sessionId]);

  const startConversation = () => {
    sendMessage("Hello, I'm interested in your digital services.");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const stageBadgeData = stageBadge[stage] || stageBadge.greeting;

  return (
    <div className="flex h-full">
      {/* ── Chat panel ── */}
      <div className="flex-1 flex flex-col">
        {/* Chat header */}
        <div className="px-6 py-4 border-b border-[#1e293b] flex items-center justify-between bg-[#0a1628]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-purple-500/20 flex items-center justify-center">
              <Bot size={16} className="text-purple-400" />
            </div>
            <div>
              <p className="text-white font-semibold text-sm font-display">Nova</p>
              <p className="text-slate-500 text-xs">Sales Intelligence Agent · PixelCraft</p>
            </div>
          </div>
          <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${stageBadgeData.bg} ${stageBadgeData.text}`}>
            {stageBadgeData.label}
          </span>
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {!started && (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-4 animate-fade-in">
              <div className="w-16 h-16 rounded-2xl bg-purple-500/10 flex items-center justify-center">
                <Bot size={28} className="text-purple-400" />
              </div>
              <div>
                <h2 className="text-white font-display font-semibold text-lg">Meet Nova</h2>
                <p className="text-slate-400 text-sm mt-1 max-w-xs">
                  AI-powered sales agent that qualifies leads, detects needs, and generates personalized pitches.
                </p>
              </div>
              <button
                onClick={startConversation}
                className="flex items-center gap-2 px-5 py-2.5 bg-purple-500 text-white rounded-xl text-sm font-medium hover:bg-purple-600 transition-colors"
              >
                <Zap size={14} />
                Start a Demo Conversation
              </button>
              <p className="text-slate-600 text-xs">Or type a message below</p>
            </div>
          )}

          {messages.map((msg, i) => (
            <Message key={i} role={msg.role} content={msg.content} isNew={msg.isNew && i === messages.length - 1} />
          ))}
          {loading && <TypingIndicator />}
          <div ref={bottomRef} />
        </div>

        {/* Input area */}
        <div className="px-6 py-4 border-t border-[#1e293b] bg-[#0a1628]">
          <div className="flex gap-3">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message... (Enter to send)"
              rows={1}
              className="flex-1 bg-[#1e293b] border border-[#334155] text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:border-sky-500/50 transition-colors"
              style={{ minHeight: "44px", maxHeight: "120px" }}
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={loading || !input.trim()}
              className="px-4 py-3 bg-sky-500 text-white rounded-xl hover:bg-sky-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Sidebar: lead qualification panel ── */}
      <div className="w-72 border-l border-[#1e293b] bg-[#0a1628] p-5 space-y-5 overflow-y-auto hidden lg:block">
        <h3 className="text-white font-display font-semibold text-sm">Lead Profile</h3>

        {/* Lead score */}
        <LeadScore score={leadScore} />

        {/* Stage progress */}
        <div>
          <p className="text-slate-400 text-xs mb-2">Conversation Stage</p>
          <div className="space-y-1.5">
            {Object.entries(stageBadge).filter(([k]) => k !== "completed").map(([key, val]) => {
              const stages = ["greeting", "discovery", "qualification", "pitch", "closing"];
              const currentIdx = stages.indexOf(stage);
              const thisIdx = stages.indexOf(key);
              const isDone = thisIdx < currentIdx;
              const isCurrent = thisIdx === currentIdx;
              return (
                <div key={key} className="flex items-center gap-2 text-xs">
                  <div className={`w-1.5 h-1.5 rounded-full ${isDone ? "bg-green-400" : isCurrent ? "bg-sky-400" : "bg-[#334155]"}`} />
                  <span className={isDone ? "text-green-400" : isCurrent ? "text-sky-300" : "text-slate-600"}>
                    {val.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Extracted info */}
        <div>
          <p className="text-slate-400 text-xs mb-2">Extracted Info</p>
          <div className="space-y-2">
            {[
              ["Name", prospectInfo.name],
              ["Company", prospectInfo.company],
              ["Sector", prospectInfo.sector],
              ["Budget", prospectInfo.budget],
              ["Email", prospectInfo.email],
            ].map(([label, val]) => (
              <div key={label} className="flex justify-between text-xs">
                <span className="text-slate-500">{label}</span>
                <span className={`font-medium max-w-[60%] text-right truncate ${val ? "text-slate-200" : "text-slate-700"}`}>
                  {val || "—"}
                </span>
              </div>
            ))}
            {prospectInfo.needs?.length > 0 && (
              <div className="text-xs">
                <span className="text-slate-500">Needs</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {prospectInfo.needs.map((n, i) => (
                    <span key={i} className="bg-[#1e293b] text-slate-300 border border-[#334155] px-2 py-0.5 rounded-full text-xs">
                      {n}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Generated pitch */}
        {pitch && (
          <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-3 space-y-2">
            <div className="flex items-center gap-2">
              <Award size={12} className="text-green-400" />
              <p className="text-green-300 text-xs font-medium">Generated Pitch</p>
            </div>
            <p className="text-slate-300 text-xs leading-relaxed">{pitch}</p>
          </div>
        )}

        {/* Automation actions fired (n8n) */}
        {actions.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Workflow size={12} className="text-sky-400" />
              <p className="text-slate-400 text-xs">Automations Triggered</p>
            </div>
            {actions.map((act, i) => (
              <div key={i} className="bg-sky-500/10 border border-sky-500/20 rounded-lg px-3 py-2 flex items-center gap-2">
                <CheckCircle2 size={12} className={act.ok ? "text-green-400" : "text-amber-400"} />
                <div className="flex-1 min-w-0">
                  <p className="text-sky-300 text-xs font-medium truncate">{act.action}</p>
                  <p className="text-slate-500 text-xs">{act.status}{act.note ? ` · ${act.note}` : ""}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* RAG grounding indicator */}
        {usedContext && (
          <div className="flex items-center gap-1.5 text-slate-600 text-xs pt-1">
            <Sparkles size={11} />
            Answers grounded in agency knowledge (RAG)
          </div>
        )}
      </div>
    </div>
  );
}
