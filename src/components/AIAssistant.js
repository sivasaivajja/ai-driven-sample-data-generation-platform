import React, { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Sparkles, Loader } from "lucide-react";
import { answerBusinessQuestion } from "../utils/dashboardGenerator";

const SUGGESTIONS = [
  "What are the top performing segments?",
  "Explain the revenue trend",
  "Which category needs attention?",
  "Summarize key insights",
  "What anomalies do you see?",
  "Compare this quarter vs last",
];

export default function AIAssistant({ analysis, dashboardConfig, onGenerateChart }) {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: `Hi! I'm your AI analytics assistant powered by Groq. I can answer questions about your ${dashboardConfig?.domain || "dataset"}, explain insights, generate charts from prompts, detect anomalies, and much more. Ask me anything!`,
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async (text) => {
    const q = text || input.trim();
    if (!q || loading) return;
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: q, timestamp: new Date() }]);
    setLoading(true);

    try {
      if (!analysis) {
        setMessages(prev => [...prev, {
          role: "assistant",
          content: "Please upload a dataset first so I can analyze it and answer your questions!",
          timestamp: new Date(),
        }]);
        setLoading(false);
        return;
      }

      const result = await answerBusinessQuestion(q, analysis, dashboardConfig);
      const msg = [
        result.answer,
        result.keyMetric && `📊 Key metric: **${result.keyMetric}**`,
        result.recommendation && `💡 Recommendation: ${result.recommendation}`,
      ].filter(Boolean).join("\n\n");

      setMessages(prev => [...prev, {
        role: "assistant",
        content: msg,
        confidence: result.confidence,
        timestamp: new Date(),
      }]);
    } catch (e) {
      setMessages(prev => [...prev, {
        role: "assistant",
        content: `Error: ${e.message}. Make sure your Groq API key is set correctly.`,
        timestamp: new Date(),
        error: true,
      }]);
    } finally {
      setLoading(false);
    }
  };

  const formatContent = (text) => {
    return text.split("\n\n").map((para, i) => (
      <p key={i} style={{ margin: "0 0 8px", lineHeight: 1.6 }}>
        {para.split("**").map((part, j) =>
          j % 2 === 1 ? <strong key={j} style={{ color: "#63ffb4" }}>{part}</strong> : part
        )}
      </p>
    ));
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", background: "#0d0d18", borderLeft: "1px solid rgba(255,255,255,0.07)" }}>
      {/* Header */}
      <div style={{ padding: "18px 20px 14px", borderBottom: "1px solid rgba(255,255,255,0.07)", background: "rgba(99,255,180,0.04)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
          <div style={{ width: "32px", height: "32px", borderRadius: "10px", background: "linear-gradient(135deg, #63ffb4, #78c8ff)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Bot size={18} color="#0a0a0f" />
          </div>
          <div>
            <div style={{ fontSize: "14px", fontWeight: 700, color: "#f0f4ff", fontFamily: "'Syne', sans-serif" }}>AI Assistant</div>
            <div style={{ fontSize: "10px", color: "#63ffb4", fontFamily: "'DM Sans', sans-serif" }}>Powered by Groq Compound</div>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
        {messages.map((msg, i) => (
          <div key={i} style={{ display: "flex", gap: "8px", flexDirection: msg.role === "user" ? "row-reverse" : "row" }}>
            <div style={{
              width: "28px", height: "28px", borderRadius: "8px", flexShrink: 0,
              background: msg.role === "user" ? "rgba(120,200,255,0.15)" : "rgba(99,255,180,0.12)",
              border: `1px solid ${msg.role === "user" ? "rgba(120,200,255,0.25)" : "rgba(99,255,180,0.2)"}`,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              {msg.role === "user" ? <User size={13} color="#78c8ff" /> : <Sparkles size={13} color="#63ffb4" />}
            </div>
            <div style={{
              maxWidth: "78%",
              background: msg.role === "user" ? "rgba(120,200,255,0.08)" : "rgba(255,255,255,0.04)",
              border: `1px solid ${msg.role === "user" ? "rgba(120,200,255,0.15)" : "rgba(255,255,255,0.08)"}`,
              borderRadius: msg.role === "user" ? "14px 4px 14px 14px" : "4px 14px 14px 14px",
              padding: "10px 14px",
              fontSize: "12.5px",
              color: msg.error ? "#ff7878" : "#c8d4f0",
              fontFamily: "'DM Sans', sans-serif",
              lineHeight: 1.5,
            }}>
              {formatContent(msg.content)}
              {msg.confidence && (
                <div style={{ fontSize: "10px", color: "#607090", marginTop: "6px" }}>
                  Confidence: <span style={{ color: msg.confidence === "high" ? "#63ffb4" : msg.confidence === "medium" ? "#ffc850" : "#ff7878" }}>{msg.confidence}</span>
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ display: "flex", gap: "8px" }}>
            <div style={{ width: "28px", height: "28px", borderRadius: "8px", background: "rgba(99,255,180,0.12)", border: "1px solid rgba(99,255,180,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Sparkles size={13} color="#63ffb4" />
            </div>
            <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "4px 14px 14px 14px", padding: "12px 16px", display: "flex", gap: "5px", alignItems: "center" }}>
              {[0, 1, 2].map(i => (
                <div key={i} style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#63ffb4", animation: "pulse 1.2s ease infinite", animationDelay: `${i * 0.2}s` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggestions */}
      {messages.length <= 2 && (
        <div style={{ padding: "0 16px 8px", display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {SUGGESTIONS.map((s, i) => (
            <button key={i} onClick={() => send(s)} style={{
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "8px",
              padding: "5px 10px",
              fontSize: "11px",
              color: "#a0a8c0",
              cursor: "pointer",
              fontFamily: "'DM Sans', sans-serif",
              transition: "all 0.15s",
            }}
              onMouseEnter={e => { e.target.style.background = "rgba(99,255,180,0.08)"; e.target.style.color = "#63ffb4"; e.target.style.borderColor = "rgba(99,255,180,0.2)"; }}
              onMouseLeave={e => { e.target.style.background = "rgba(255,255,255,0.04)"; e.target.style.color = "#a0a8c0"; e.target.style.borderColor = "rgba(255,255,255,0.1)"; }}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div style={{ padding: "12px 16px", borderTop: "1px solid rgba(255,255,255,0.07)", display: "flex", gap: "8px" }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
          placeholder="Ask about your data..."
          style={{
            flex: 1,
            background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "10px",
            padding: "10px 14px",
            color: "#e0e8ff",
            fontSize: "13px",
            fontFamily: "'DM Sans', sans-serif",
            outline: "none",
          }}
        />
        <button
          onClick={() => send()}
          disabled={loading || !input.trim()}
          style={{
            width: "40px", height: "40px",
            background: loading || !input.trim() ? "rgba(99,255,180,0.1)" : "linear-gradient(135deg, #63ffb4, #78c8ff)",
            border: "none", borderRadius: "10px",
            cursor: loading || !input.trim() ? "not-allowed" : "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            flexShrink: 0,
          }}
        >
          {loading ? <Loader size={16} color="#63ffb4" style={{ animation: "spin 1s linear infinite" }} /> : <Send size={16} color="#0a0a0f" />}
        </button>
      </div>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:0.3;transform:scale(0.8)} 50%{opacity:1;transform:scale(1)} }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
