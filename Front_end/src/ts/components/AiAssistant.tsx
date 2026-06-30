import React, { Suspense, lazy } from "react";
import * as api from "../api";

const Lanyard = lazy(() => import("../Lanyard"));

const QUICK_COMMANDS = [
  { label: "批改作业", prompt: "请帮我批改作业", color: "#4f7cff" },
  { label: "全班检查", prompt: "请帮我进行全班检查", color: "#8b5cf6" },
  { label: "学情分析", prompt: "请帮我做学情分析", color: "#10b981" },
  { label: "询问其他", prompt: "请帮我解答问题", color: "#f59e0b" },
];

/** 快捷指令类型 */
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

  /* —— 全屏拖动 + 双击隐藏 —— */
  const [position, setPosition] = React.useState({ x: 16, y: 64 });
  const [hidden, setHidden] = React.useState(false);
  const [isDragging, setIsDragging] = React.useState(false);
  const dragStateRef = React.useRef<{ startX: number; startY: number; posX: number; posY: number } | null>(null);
  const isDraggingRef = React.useRef(false);
  const clickTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastClickTimeRef = React.useRef(0);
  const rafRef = React.useRef<number | null>(null);
  const pendingPosRef = React.useRef<{ x: number; y: number } | null>(null);

  React.useEffect(() => {
    return () => {
      if (clickTimerRef.current) clearTimeout(clickTimerRef.current);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  /**
   * 开始拖动，同时区分「拖动 / 单击翻转 / 双击隐藏」。
   * @param isHeader 是否从聊天面板头部发起（头部仅支持拖动 + 双击隐藏，不支持翻转）
   */
  const beginDrag = (event: React.PointerEvent, isHeader = false) => {
    dragStateRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      posX: position.x,
      posY: position.y,
    };
    isDraggingRef.current = false;

    const handleMove = (e: PointerEvent) => {
      if (!dragStateRef.current) return;
      const dx = e.clientX - dragStateRef.current.startX;
      const dy = e.clientY - dragStateRef.current.startY;
      if (!isDraggingRef.current && Math.sqrt(dx * dx + dy * dy) > 5) {
        isDraggingRef.current = true;
        setIsDragging(true);
      }
      if (isDraggingRef.current) {
        const clampedX = Math.max(-100, Math.min(window.innerWidth - 160, dragStateRef.current.posX + dx));
        const clampedY = Math.max(0, Math.min(window.innerHeight - 60, dragStateRef.current.posY + dy));
        /* 用 rAF 批量更新，每帧最多一次 setPosition，避免高频重渲染 */
        pendingPosRef.current = { x: clampedX, y: clampedY };
        if (rafRef.current === null) {
          rafRef.current = requestAnimationFrame(() => {
            rafRef.current = null;
            if (pendingPosRef.current) {
              setPosition(pendingPosRef.current);
              pendingPosRef.current = null;
            }
          });
        }
      }
    };

    const handleUp = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      /* 取消待执行的 rAF，并立即刷新最终位置 */
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (pendingPosRef.current) {
        setPosition(pendingPosRef.current);
        pendingPosRef.current = null;
      }
      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        setIsDragging(false);
        dragStateRef.current = null;
        return;
      }
      dragStateRef.current = null;

      const now = Date.now();
      if (now - lastClickTimeRef.current < 300) {
        /* 双击 → 隐藏 */
        if (clickTimerRef.current) {
          clearTimeout(clickTimerRef.current);
          clickTimerRef.current = null;
        }
        lastClickTimeRef.current = 0;
        setHidden(true);
        return;
      }

      lastClickTimeRef.current = now;

      if (!isHeader) {
        /* 正面单击 → 延迟翻转（等待可能的双击） */
        clickTimerRef.current = setTimeout(() => {
          clickTimerRef.current = null;
          setFlipped(true);
        }, 250);
      }
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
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

  /* 隐藏态：浮动小按钮，点击恢复 */
  if (hidden) {
    return (
      <button
        className="ai-agent-fab"
        onClick={() => setHidden(false)}
        title="显示 AI 助手"
        aria-label="显示 AI 助手"
      >
        <span className="ai-agent-fab-text">AI</span>
      </button>
    );
  }

  return (
    <div
      className="ai-flip-container"
      style={{
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
        willChange: isDragging ? "transform" : "auto",
      }}
    >
      <div className={`ai-flip-inner ${flipped ? "flipped" : ""} ${isDragging ? "dragging" : ""}`}>
        <div className="ai-flip-front" onPointerDown={(e) => beginDrag(e, false)}>
          <Suspense fallback={<div style={{ padding: 20, textAlign: "center", color: "#999" }}>加载中...</div>}>
            <Lanyard
              position={[0, 0, 2.5]}
              gravity={[0, -40, 0]}
              fov={32}
              frontImage="/assets/ai-assistant.png"
              imageFit="contain"
              lanyardWidth={6}
              paused={isDragging}
            />
          </Suspense>
        </div>
        <div className="ai-flip-back">
          <div className="ai-chat-inner">
            <div className="ai-assistant-header" onPointerDown={(e) => beginDrag(e, true)}>
              <button className="ai-back-btn" onClick={handleBack}>{"<"}</button>
              <span className="ai-chat-title">{currentCmd || "AI 智能助手"}</span>
              <span className="ai-drag-hint">双击隐藏</span>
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
