import React, { Suspense, lazy } from "react";
import * as api from "../api";
import "../../css/Lanyard.css";

const Lanyard = lazy(() => import("../Lanyard"));

const MODULES = [
  { key: "summarize", label: "页面总结", prompt: "请对当前页面内容进行总结", color: "#4f7cff" },
  { key: "grading", label: "批改作业", prompt: "请帮我批改当前页面的作业", color: "#8b5cf6" },
  { key: "plagiarism", label: "AI查重", prompt: "请对当前页面内容进行查重分析", color: "#10b981" },
  { key: "general", label: "询问其他", prompt: "", color: "#f59e0b" },
] as const;

/** 快捷指令类型 */
type Module = (typeof MODULES)[number];

const LONG_PRESS_MS = 3000;

/**
 * 抓取页面上所有元素（文本+图片+文件链接+表格+表单+嵌入文档），
 * 序列化为文本快照提交给后端API。
 */
async function capturePageContent(): Promise<string> {
  const clone = document.body.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.ai-flip-container, .ai-agent-fab, script, style, noscript').forEach(el => el.remove());

  const parts: string[] = [];

  /* 1. 获取所有文本内容 */
  const text = clone.innerText || clone.textContent || '';
  if (text.trim()) {
    parts.push('=== 页面文本内容 ===');
    parts.push(text.replace(/\s+/g, ' ').trim());
  }

  /* 2. 获取所有图片 */
  const images = clone.querySelectorAll('img');
  if (images.length > 0) {
    const imgList: string[] = [];
    images.forEach((img) => {
      const src = (img as HTMLImageElement).src || '';
      const alt = img.alt || '';
      if (src) imgList.push(`${alt ? `[${alt}] ` : ''}${src}`);
    });
    if (imgList.length > 0) {
      parts.push('\n=== 页面图片 ===');
      parts.push(imgList.join('\n'));
    }
  }

  /* 3. 获取所有文件链接 */
  const links = clone.querySelectorAll('a[href]');
  if (links.length > 0) {
    const fileLinks: string[] = [];
    links.forEach((a) => {
      const href = (a as HTMLAnchorElement).href || '';
      const label = a.textContent?.trim() || '';
      if (href && (
        href.includes('.pdf') || href.includes('.doc') || href.includes('.docx') ||
        href.includes('.xls') || href.includes('.xlsx') || href.includes('.ppt') ||
        href.includes('.pptx') || href.includes('.zip') || href.includes('.rar') ||
        href.includes('.txt') || href.includes('.csv') || href.includes('.jpg') ||
        href.includes('.png') || href.includes('.jpeg') || href.includes('.gif') ||
        href.includes('/download') || href.includes('/file') || href.includes('/upload') ||
        href.includes('/homework')
      )) {
        fileLinks.push(`${label ? `[${label}] ` : ''}${href}`);
      }
    });
    if (fileLinks.length > 0) {
      parts.push('\n=== 页面文件资源 ===');
      parts.push(fileLinks.join('\n'));
    }
  }

  /* 4. 获取所有表格数据 */
  const tables = clone.querySelectorAll('table');
  if (tables.length > 0) {
    parts.push('\n=== 表格数据 ===');
    tables.forEach((table, ti) => {
      parts.push(`表格${ti + 1}:`);
      table.querySelectorAll('tr').forEach(row => {
        const cells = row.querySelectorAll('td, th');
        const rowData = Array.from(cells).map(cell => cell.textContent?.trim() || '').join(' | ');
        if (rowData) parts.push(`  ${rowData}`);
      });
    });
  }

  /* 5. 获取所有表单输入值 */
  const inputs = clone.querySelectorAll('input, textarea, select');
  if (inputs.length > 0) {
    const formValues: string[] = [];
    inputs.forEach((el) => {
      const tag = el.tagName.toLowerCase();
      const name = (el as HTMLInputElement).name || (el as HTMLInputElement).id || '';
      const value = (el as HTMLInputElement).value || '';
      const type = (el as HTMLInputElement).type || '';
      if (value && type !== 'password' && type !== 'hidden') {
        formValues.push(`${tag}[${name || type}]: ${value}`);
      }
    });
    if (formValues.length > 0) {
      parts.push('\n=== 表单数据 ===');
      parts.push(formValues.join('\n'));
    }
  }

  /* 6. 获取 iframe 嵌入文档内容（如作业附件预览） */
  const iframes = document.body.querySelectorAll('iframe');
  if (iframes.length > 0) {
    parts.push('\n=== 嵌入文档/预览 ===');
    for (let i = 0; i < iframes.length; i++) {
      const iframe = iframes[i] as HTMLIFrameElement;
      const src = iframe.src || '';
      const title = iframe.title || '';
      if (!src) continue;

      if (src.startsWith('blob:')) {
        /* 尝试 fetch blob URL 的内容 */
        try {
          const response = await fetch(src);
          const blob = await response.blob();
          const contentType = blob.type || 'unknown';

          if (contentType.startsWith('text/') || contentType.includes('json') || contentType.includes('xml') || contentType.includes('html')) {
            /* 文本类型文件：直接读取内容 */
            const blobText = await blob.text();
            parts.push(`文档${i + 1}: ${title || '预览文件'} (类型: ${contentType})`);
            parts.push(`内容: ${blobText.substring(0, 3000)}`);
          } else {
            /* 二进制文件（doc/pdf/xls等）：记录类型/大小+周边文件名 */
            parts.push(`文档${i + 1}: ${title || '预览文件'} (类型: ${contentType}, 大小: ${blob.size} bytes)`);
            /* 从父容器提取文件名等信息 */
            const parent = iframe.parentElement;
            if (parent) {
              const nearby = parent.textContent?.trim().replace(/\s+/g, ' ') || '';
              if (nearby) parts.push(`  周边文本: ${nearby.substring(0, 300)}`);
            }
          }
        } catch {
          parts.push(`文档${i + 1}: ${title || '预览文件'} (blobURL: ${src}, 内容无法读取)`);
        }
      } else {
        parts.push(`嵌入页面${i + 1}: ${title ? `[${title}] ` : ''}${src}`);
      }
    }
  }

  return parts.join('\n').substring(0, 8000);
}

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
  const [currentModule, setCurrentModule] = React.useState<Module | null>(null);

  /* —— 全局位置拖动（仅顶部横线长按3秒触发）—— */
  const [position, setPosition] = React.useState({ x: 16, y: 64 });
  const [hidden, setHidden] = React.useState<boolean>(() => {
    try {
      return localStorage.getItem("ai-assistant-hidden") === "true";
    } catch {
      return false;
    }
  });

  /* 隐藏状态持久化到 localStorage，页面跳转/刷新后保持 */
  React.useEffect(() => {
    try {
      localStorage.setItem("ai-assistant-hidden", String(hidden));
    } catch {
      /* localStorage 不可用时静默忽略 */
    }
  }, [hidden]);
  const [isDragging, setIsDragging] = React.useState(false);
  const [isLongPressing, setIsLongPressing] = React.useState(false);
  const isDraggingRef = React.useRef(false);
  const longPressTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = React.useRef<number | null>(null);
  const pendingPosRef = React.useRef<{ x: number; y: number } | null>(null);

  /* —— 卡片点击检测（单击翻转 / 双击隐藏）—— */
  const clickTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastClickTimeRef = React.useRef(0);

  /* —— 聊天框缩放（右下角拖拽）—— */
  const [chatSize, setChatSize] = React.useState<{ w: number; h: number } | null>(null);
  const [isResizing, setIsResizing] = React.useState(false);
  const resizeRafRef = React.useRef<number | null>(null);
  const resizePendingRef = React.useRef<{ w: number; h: number } | null>(null);

  /* —— 消息自动滚动到底部 —— */
  const messagesEndRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, loading]);
/******************************************************************************************************* */
  React.useEffect(() => {
    return () => {
      if (clickTimerRef.current) clearTimeout(clickTimerRef.current);
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (resizeRafRef.current !== null) cancelAnimationFrame(resizeRafRef.current);
    };
  }, []);
/********************************************************************************************************* */
  /**
   * 顶部横线：长按3秒后才能拖动整个面板。
   * 长按期间如果有明显移动则取消（避免误触）。
   * 双击横线隐藏面板。
   */
  const beginBarDrag = (event: React.PointerEvent) => {
    event.preventDefault();
    const startX = event.clientX;
    const startY = event.clientY;
    const posX = position.x;
    const posY = position.y;
    let longPressTriggered = false;
    let cancelled = false;

    setIsLongPressing(true);

    longPressTimerRef.current = setTimeout(() => {
      longPressTimerRef.current = null;
      if (cancelled) return;
      longPressTriggered = true;
      isDraggingRef.current = true;
      setIsLongPressing(false);
      setIsDragging(true);
    }, LONG_PRESS_MS);

    const handleMove = (e: PointerEvent) => {
      if (cancelled) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (!longPressTriggered) {
        if (dist > 10) {
          cancelled = true;
          if (longPressTimerRef.current) {
            clearTimeout(longPressTimerRef.current);
            longPressTimerRef.current = null;
          }
          setIsLongPressing(false);
        }
      } else {
        const clampedX = Math.max(-100, Math.min(window.innerWidth - 160, posX + dx));
        const clampedY = Math.max(0, Math.min(window.innerHeight - 60, posY + dy));
        pendingPosRef.current = { x: clampedX, y: clampedY };
        if (rafRef.current === null) {/*节流防卡 */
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
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
      setIsLongPressing(false);

      if (longPressTriggered || isDraggingRef.current) {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
        if (pendingPosRef.current) {
          setPosition(pendingPosRef.current);
          pendingPosRef.current = null;
        }
        isDraggingRef.current = false;
        setIsDragging(false);
        return;
      }

      const now = Date.now();
      if (now - lastClickTimeRef.current < 300) {
        if (clickTimerRef.current) {
          clearTimeout(clickTimerRef.current);
          clickTimerRef.current = null;
        }
        lastClickTimeRef.current = 0;
        setHidden(true);
        return;
      }
      lastClickTimeRef.current = now;
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  };

  /**
   * 卡片正面：仅检测单击/双击，不触发全局拖动。
   * 正常拖动卡片只触发 Lanyard 3D 物理交互。
   */
  const beginCardClick = (event: React.PointerEvent) => {
    const startX = event.clientX;
    const startY = event.clientY;
    let moved = false;

    const handleMove = (e: PointerEvent) => {
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.sqrt(dx * dx + dy * dy) > 5) {
        moved = true;
      }
    };

    const handleUp = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      if (moved) return;

      const now = Date.now();
      if (now - lastClickTimeRef.current < 300) {
        if (clickTimerRef.current) {
          clearTimeout(clickTimerRef.current);//双击隐藏
          clickTimerRef.current = null;
        }
        lastClickTimeRef.current = 0;
        setHidden(true);
        return;
      }
      lastClickTimeRef.current = now;
      clickTimerRef.current = setTimeout(() => {
        clickTimerRef.current = null;//250没来双击就反转卡片
        setFlipped(true);
      }, 250);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  };

  /**
   * 右下角缩放手柄：拖拽调整聊天框宽高。
   */
  const beginResize = (event: React.PointerEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startY = event.clientY;
    const startW = chatSize?.w ?? 260;
    const startH = chatSize?.h ?? 320;

    setIsResizing(true);

    const handleMove = (e: PointerEvent) => {
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const newW = Math.max(260, Math.min(600, startW + dx));
      const newH = Math.max(320, Math.min(800, startH + dy));
      resizePendingRef.current = { w: newW, h: newH };
      if (resizeRafRef.current === null) {
        resizeRafRef.current = requestAnimationFrame(() => {
          resizeRafRef.current = null;
          if (resizePendingRef.current) {
            setChatSize(resizePendingRef.current);
            resizePendingRef.current = null;
          }
        });
      }
    };

    const handleUp = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      if (resizeRafRef.current !== null) {
        cancelAnimationFrame(resizeRafRef.current);
        resizeRafRef.current = null;
      }
      if (resizePendingRef.current) {
        setChatSize(resizePendingRef.current);
        resizePendingRef.current = null;
      }
      setIsResizing(false);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  };

  /** 发送聊天内容 */
  const handleSend = async (text: string, module: string, historyOverride?: api.AiMessage[]) => {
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
    setLoading(true);
    try {
      const res = await api.aiChat({ pageType, pageData, module, message: trimmed, pageSnapshot: await capturePageContent(), history: newHistory });
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.data.reply, timestamp: new Date().toISOString() },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "抱歉，AI 助手暂时不可用，请稍后再试。",
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  /** 处理Enter键发送 */
  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend(input, currentModule?.key || "general");
    }
  };

  /** 触发快捷指令 */
  const handleQuickCmd = (cmd: Module) => {
    setCurrentModule(cmd);
    setViewState("chat");
    setMessages([]);
    if (cmd.prompt) {
      handleSend(cmd.prompt, cmd.key, []);
    }
  };

  /** 关闭/返回上层 */
  const handleBack = () => {
    if (viewState === "chat") {
      setViewState("idle");
      setCurrentModule(null);
      setMessages([]);
      setInput("");
    } else {
      setFlipped(false);
    }
  };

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
      {/* 顶部可拖拽手柄 —— 长按3秒激活 */}
      <div
        className={`ai-drag-bar ${isLongPressing ? "long-pressing" : ""} ${isDragging ? "can-drag" : ""}`}
        onPointerDown={beginBarDrag}
      >
        <span className="ai-drag-bar-handle" />
        <span className="ai-drag-bar-progress" />
      </div>

      <div
        className={`ai-flip-inner ${flipped ? "flipped" : ""} ${isDragging ? "dragging" : ""} ${isResizing ? "resizing" : ""}`}
        style={chatSize ? { width: chatSize.w, height: chatSize.h } : undefined}
      >
        <div className="ai-flip-front" onPointerDown={beginCardClick}>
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
          {/* 右下角缩放手柄 */}
          <div className="ai-resize-handle" onPointerDown={beginResize} />
          <div className="ai-chat-inner">
            <div className="ai-assistant-header">
              <button className="ai-back-btn" onClick={handleBack}>{"<"}</button>
              <span className="ai-chat-title">{currentModule?.label || "AI 智能助手"}</span>
              <span className="ai-drag-hint">长按顶部拖动</span>
            </div>
            {viewState === "idle" ? (
              <div className="ai-idle-body">
                <div className="ai-quick-grid">
                  {MODULES.map((cmd) => (
                    <button key={cmd.key} className="ai-quick-btn" onClick={() => handleQuickCmd(cmd)}>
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
                <div className="ai-assistant-messages">
                  {messages.map((msg, i) => (
                    <div key={i} className={`ai-msg ${msg.role}`}>{msg.content}</div>
                  ))}
                  {loading && (
                    <div className="ai-assistant-loading">
                      AI 思考中<span>.</span><span>.</span><span>.</span>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
                <div className="ai-assistant-input">
                  <textarea
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={currentModule?.key === "general" ? "输入你的问题..." : "继续对话..."}
                    rows={1}
                  />
                  <button onClick={() => handleSend(input, currentModule?.key || "general")} disabled={!input.trim() || loading}>发送</button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
