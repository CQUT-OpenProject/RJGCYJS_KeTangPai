/** 话题讨论详情页 — 话题内容展示与回复提交 */
import React from "react";
import { FileText, Paperclip, Send } from "lucide-react";
import * as api from "../api";
import AiAssistant from "../components/AiAssistant";
import { getCurrentRouteHash } from "../utils/navigation";

/** 话题详情加载状态 */
type TopicState = {
  loading: boolean;
  error: string;
  detail: api.TopicDetail | null;
};

const initialState: TopicState = {
  loading: true,
  error: "",
  detail: null,
};

/** 话题详情页组件属性 */
interface TopicDetailPageProps {
  showAiAssistant?: boolean;
}

export default function TopicDetailPage({
  showAiAssistant = true,
}: TopicDetailPageProps) {
  const route = getTopicRouteParams();
  const [state, setState] = React.useState<TopicState>(initialState);
  const [comment, setComment] = React.useState("");
  const [realName, setRealName] = React.useState(true);
  const [message, setMessage] = React.useState("");

  const loadTopic = React.useCallback(() => {
    if (!route.courseId || !route.topicId) {
      setState({ loading: false, error: "话题参数缺失", detail: null });
      return;
    }

    setState(initialState);
    api.getTopicDetail(route.courseId, route.topicId)
      .then((res) => {
        setState({
          loading: false,
          error: "",
          detail: { ...res.data, comments: res.data.comments || [] },
        });
      })
      .catch((error) => {
        setState({
          loading: false,
          error: getErrorMessage(error, "话题详情加载失败"),
          detail: null,
        });
      });
  }, [route.courseId, route.topicId]);

  React.useEffect(() => {
    loadTopic();
  }, [loadTopic]);

  const showNotice = (nextMessage: string) => {
    setMessage(nextMessage);
    window.setTimeout(() => {
      setMessage((current) => (current === nextMessage ? "" : current));
    }, 2200);
  };

  const submitComment = async () => {
    const content = comment.trim();
    if (!content) {
      showNotice("请输入评论内容");
      return;
    }
    try {
      await api.addTopicComment(route.courseId, route.topicId, { content, realName });
      setComment("");
      showNotice("评论已发表");
      loadTopic();
    } catch (error) {
      showNotice(getErrorMessage(error, "评论发表失败"));
    }
  };

  const courseHref = route.courseId
    ? `/#/main/classDetail?courseid=${encodeURIComponent(route.courseId)}&courserole=0&modulename=CourseContent&submodulename=5`
    : "/#/student-dashboard";

  return (
    <div className="student-homework-page topic-detail-page">
      <main className="student-homework-view">
        <div className="student-homework-workbench">
          <div className="student-homework-tabs" role="tablist" aria-label="话题详情菜单">
            <button type="button" className="active" aria-selected="true">
              详情
            </button>
          </div>

          {message ? <div className="student-homework-toast" role="status">{message}</div> : null}

          {state.loading ? (
            <TopicStateView text="话题详情加载中..." />
          ) : state.error || !state.detail ? (
            <TopicStateView text={state.error || "话题未找到"} href={courseHref} />
          ) : (
            <section className="student-homework-panel" aria-label="话题详情">
              <TopicSummary title={state.detail.activity.title} createdAt={state.detail.activity.createdAt} />

              <article className="student-homework-richtext">
                <div
                  className="student-homework-content"
                  dangerouslySetInnerHTML={{ __html: sanitizeTopicHtml(state.detail.activity.content) }}
                />
                <div className="student-homework-license">
                  <span>知识共享协议:</span>
                </div>
              </article>

              <section className="student-homework-comment-box" aria-label="发表评论">
                <div className="student-homework-comment-avatar">
                  <img src="/assets/teacher-avatar.png" alt="" />
                </div>
                <textarea
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder="说点什么吧"
                />
                <footer>
                  <label>
                    <input
                      type="checkbox"
                      checked={realName}
                      onChange={(event) => setRealName(event.target.checked)}
                    />
                    <span>实名发表</span>
                  </label>
                  <button type="button" className="text" onClick={() => showNotice("话题附件暂未接入")}>
                    <Paperclip size={16} />
                    添加附件
                  </button>
                  <button type="button" className="primary" onClick={submitComment}>
                    <Send size={15} />
                    发表评论
                  </button>
                </footer>
              </section>

              <section className="student-homework-comments" aria-label="全部评论">
                <h2>
                  全部评论
                  <span>共{state.detail.comments.length}条</span>
                </h2>
                {state.detail.comments.length === 0 ? (
                  <div className="student-homework-empty-comments">暂无数据</div>
                ) : (
                  <ul className="topic-comment-list">
                    {state.detail.comments.map((item) => (
                      <li key={item.id}>
                        <img src="/assets/teacher-avatar.png" alt="" />
                        <div>
                          <strong>{item.userName}</strong>
                          <p>{item.content}</p>
                          <span>{formatDateTime(item.createdAt)}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </section>
          )}
        </div>
      </main>
      {showAiAssistant ? (
        <AiAssistant
          pageType="topic-detail-page"
          pageData={{
            courseId: route.courseId,
            topicId: route.topicId,
            topicTitle: state.detail?.activity.title || "",
            commentCount: state.detail?.comments.length ?? 0,
            realName,
          }}
        />
      ) : null}
    </div>
  );
}

/** 话题状态占位视图 */
function TopicStateView({ text, href }: { text: string; href?: string }) {
  return (
    <section className="student-homework-state">
      <FileText size={34} />
      <h1>{text}</h1>
      {href ? <a href={href}>返回话题列表</a> : null}
    </section>
  );
}

/** 话题摘要头部 */
function TopicSummary({ title, createdAt }: { title: string; createdAt: string }) {
  return (
    <header className="student-homework-summary">
      <div className="student-homework-type-mark topic-type-mark">
        <div>
          <FileText size={21} />
        </div>
        <span>话题</span>
      </div>
      <div className="student-homework-summary-main">
        <h1>{title}</h1>
        <div className="student-homework-meta">
          <span>未参与</span>
          <span>{formatDateTime(createdAt)}</span>
        </div>
      </div>
    </header>
  );
}

/** 解析话题路由参数 */
function getTopicRouteParams() {
  const routeHash = getCurrentRouteHash(window.location.pathname, window.location.hash);
  const queryIndex = routeHash.indexOf("?");
  const query = queryIndex >= 0 ? routeHash.slice(queryIndex + 1) : "";
  const params = new URLSearchParams(query);

  return {
    courseId: params.get("courseid") || params.get("courseId") || "",
    topicId: params.get("topicId") || params.get("topicid") || "",
  };
}

/** 安全清理话题富文本内容 */
function sanitizeTopicHtml(content: string) {
  if (!content?.trim()) return "<p>暂无话题内容</p>";
  if (typeof document === "undefined") return content;

  const looksLikeHtml = /<\/?[a-z][\s\S]*>/i.test(content);
  const template = document.createElement("template");
  template.innerHTML = looksLikeHtml ? content : `<p>${escapeHtml(content).replace(/\n/g, "<br>")}</p>`;
  template.content.querySelectorAll("script,style,iframe,object,embed").forEach((node) => node.remove());
  template.content.querySelectorAll("*").forEach((element) => {
    Array.from(element.attributes).forEach((attribute) => {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim().toLowerCase();
      if (name.startsWith("on")) element.removeAttribute(attribute.name);
      if ((name === "href" || name === "src") && value.startsWith("javascript:")) {
        element.removeAttribute(attribute.name);
      }
    });
  });

  return template.innerHTML || "<p>暂无话题内容</p>";
}

/** HTML 特殊字符转义 */
function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** 完整日期时间格式化 */
function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (num: number) => String(num).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 统一异常提示格式化 */
function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof api.ApiRequestError) return error.message || fallback;
  if (error instanceof Error) return error.message || fallback;
  return fallback;
}
