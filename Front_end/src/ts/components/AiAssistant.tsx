import React, { Suspense, lazy } from "react";
import * as api from "../api";

const Lanyard = lazy(() => import("../Lanyard"));

const QUICK_COMMANDS = [
  { label: "批改作业", prompt: "请帮我批改作业", color: "#4f7cff" },
  { label: "全班检查", prompt: "请帮我进行全班检查", color: "#8b5cf6" },
  { label: "学情分析", prompt: "请帮我做学情分析", color: "#10b981" },
  { label: "询问其他", prompt: "请帮我解答问题", color: "#f59e0b" },
];

type QuickCommand = (typeof QUICK_COMMANDS)[number];

/** AI助手 */
export default function AiAssistant({
  pageType,
  pageData,
}: {
  pageType: string;
  pageData: Record<string, unknown>;
}) {
  const [flipped, setFlipped] = React.useState(false);
  const [viewState, setViewState] = React.useState<"idle" | "chat">("idle");
  const [input, setInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [messages, setMessages] = React.useState<api.AiMessage[]>([]);
  const [suggestions, setSuggestions] = React.useState<string[]>([]);
  const [expanded, setExpanded] = React.useState(false);
  const [currentCmd, setCurrentCmd] = React.useState("");
  const pointerDownRef = React.useRef<{ x: number; y: number } | null>(null);

  /** 记录指针按下点 */
  const handlePointerDown = (event: React.PointerEvent) => {
    pointerDownRef.current = { x: event.clientX, y: event.clientY };
  };

  /** 点击抬起后触发翻转 */
  const handlePointerUp = (event: React.PointerEvent) => {
    if (!pointerDownRef.current) return;
    const dx = event.clientX - pointerDownRef.current.x;
    const dy = event.clientY - pointerDownRef.current.y;
    if (Math.sqrt(dx * dx + dy * dy) < 5 && !flipped) setFlipped(true);
    pointerDownRef.current = null;
  };

  /** 发送聊天内容 */
  const handleSend = async (text: string, historyOverride?: api.AiMessage[]) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    const userMsg: api.AiMessage = {
      role: "user",
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    const base = historyOverride !== undefined ? historyOverride : messages;
    const newHistory = [...base, userMsg];
    setMessages(newHistory);
    setInput("");
    setSuggestions([]);
    setLoading(true);
    setExpanded(false);
    try {
      const res = await api.aiChat({ pageType, pageData, message: trimmed, history: newHistory });
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.data.reply, timestamp: new Date().toISOString() },
      ]);
      setSuggestions(res.data.suggestions || []);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "抱歉，AI 助手暂时不可用，请稍后再试。",
          timestamp: new Date().toISOString(),
        },
      ]);
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  };

  /** 处理Enter键发送 */
  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend(input);
    }
  };

  /** 触发快捷指令 */
  const handleQuickCmd = (cmd: QuickCommand) => {
    setCurrentCmd(cmd.label);
    setViewState("chat");
    setMessages([]);
    setExpanded(false);
    handleSend(cmd.prompt, []);
  };

  /** 关闭/返回上层 */
  const handleBack = () => {
    if (viewState === "chat") {
      setViewState("idle");
      setCurrentCmd("");
      setMessages([]);
      setSuggestions([]);
      setInput("");
    } else {
      setFlipped(false);
    }
  };

  const lastReply =
    messages.length > 0 && messages[messages.length - 1].role === "assistant"
      ? messages[messages.length - 1].content
      : "";
  const needsExpand = lastReply.length > 80;

  return (
    <div className="ai-flip-container">
      <div className={`ai-flip-inner ${flipped ? "flipped" : ""}`}>
        <div className="ai-flip-front" onPointerDown={handlePointerDown} onPointerUp={handlePointerUp}>
          <Suspense fallback={<div style={{ padding: 20, textAlign: "center", color: "#999" }}>加载中...</div>}>
            <Lanyard
              position={[0, 0, 2.5]}
              gravity={[0, -40, 0]}
              fov={32}
              frontImage="/assets/ai-assistant.png"
              imageFit="contain"
              lanyardWidth={6}
            />
          </Suspense>
        </div>
        <div className="ai-flip-back">
          <div className="ai-chat-inner">
            <div className="ai-assistant-header">
              <button className="ai-back-btn" onClick={handleBack}>{"<"}</button>
              <span className="ai-chat-title">{currentCmd || "AI 智能助手"}</span>
            </div>
            {viewState === "idle" ? (
              <div className="ai-idle-body">
                <div className="ai-quick-grid">
                  {QUICK_COMMANDS.map((cmd) => (
                    <button key={cmd.label} className="ai-quick-btn" onClick={() => handleQuickCmd(cmd)}>
                      <span
                        className="ai-quick-back"
                        style={{ background: `linear-gradient(135deg, ${cmd.color}, ${cmd.color}dd)` }}
                      />
                      <span className="ai-quick-front">
                        <span className="ai-quick-text">{cmd.label}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="ai-chat-body">
                  {lastReply && !loading && (
                    <div className="ai-reply-card">
                      <div className={`ai-reply-content ${expanded ? "expanded" : ""}`}>{lastReply}</div>
                      {needsExpand && (
                        <button className="ai-expand-btn" onClick={() => setExpanded(!expanded)}>
                          {expanded ? "收起 ↑" : "展开 ↓"}
                        </button>
                      )}
                      {suggestions.length > 0 && (
                        <div className="ai-assistant-suggestions ai-compact-suggestions">
                          {suggestions.map((suggestion) => (
                            <button key={suggestion} className="ai-suggestion-chip" type="button" onClick={() => handleSend(suggestion)}>
                              {suggestion}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  {loading && (
                    <div className="ai-assistant-loading">
                      AI 思考中<span>.</span><span>.</span><span>.</span>
                    </div>
                  )}
                </div>
                <div className="ai-assistant-input">
                  <textarea
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="继续对话..."
                    rows={1}
                  />
                  <button onClick={() => handleSend(input)} disabled={!input.trim() || loading}>发送</button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
