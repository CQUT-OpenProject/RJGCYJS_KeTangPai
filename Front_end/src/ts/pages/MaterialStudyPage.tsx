/** 课件/资料学习页 — 文档预览、分页导航与附件下载 */
import React from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Paperclip,
  Send,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import * as api from "../api";
import AiAssistant from "../components/AiAssistant";

/** 资料预览状态 */
type PreviewState = {
  loading?: boolean;
  url?: string;
  text?: string;
  error?: string;
};

/** 讨论区标签类型 */
type DetailTab = "comments" | "questions";

/** 资料学习页组件属性 */
interface MaterialStudyPageProps {
  showAiAssistant?: boolean;
}

export default function MaterialStudyPage({
  showAiAssistant = true,
}: MaterialStudyPageProps) {
  const route = readMaterialStudyRoute();
  const [course, setCourse] = React.useState<api.CourseDetail | null>(null);
  const [activity, setActivity] = React.useState<api.Activity | null>(null);
  const [comments, setComments] = React.useState<api.TopicComment[]>([]);
  const [activeTab, setActiveTab] = React.useState<DetailTab>("comments");
  const [comment, setComment] = React.useState("");
  const [realName, setRealName] = React.useState(true);
  const [attachmentNames, setAttachmentNames] = React.useState<string[]>([]);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [preview, setPreview] = React.useState<PreviewState>({});
  const [zoom, setZoom] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const attachmentInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setPreviewOpen(false);
    setPreview({});

    if (!route.courseId || !route.materialId) {
      setError("资料链接缺少课程或资料参数");
      setLoading(false);
      return () => {
        active = false;
      };
    }

    Promise.all([
      api.getCourseDetail(route.courseId),
      api.getCourseActivities(route.courseId),
      api.getMaterialComments(route.courseId, route.materialId).catch(() => ({ data: [] as api.TopicComment[] })),
    ])
      .then(([courseRes, activityRes, commentRes]) => {
        if (!active) return;
        const found = (activityRes.data || []).find((item) => item.id === route.materialId && item.type === "material") || null;
        if (!found) {
          setError("资料不存在或未发布");
          return;
        }
        setCourse(courseRes.data);
        setActivity(withStudyStatus(found, "learning"));
        setComments(commentRes.data || []);
        api.markMaterialStudy(route.courseId, route.materialId, "learning").catch(() => undefined);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, "资料加载失败"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [route.courseId, route.materialId]);

  const content = parseMaterialContent(activity?.content || "{}");
  const fileName = content.fileName || activity?.title || "资料文件";
  const fileKind = content.fileKind || fileKindFromName(fileName);
  const isLink = content.source === "link";
  const isFile = content.source === "file";

  React.useEffect(() => {
    if (!previewOpen || !activity || !isFile) {
      setPreview({});
      return undefined;
    }

    let objectUrl = "";
    let active = true;
    setPreview({ loading: true });
    api.getMaterialFileBlob(route.courseId, activity.id, true)
      .then(async (blob) => {
        if (!active) return;
        if (fileKind === "text") {
          setPreview({ text: await blob.text() });
          return;
        }
        objectUrl = URL.createObjectURL(blob);
        setPreview({ url: objectUrl });
      })
      .catch((err) => {
        if (active) setPreview({ error: getErrorMessage(err, "预览暂不可用") });
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [previewOpen, activity?.id, route.courseId, isFile, fileKind]);

  const updateStudyStatus = async (status: "learning" | "completed") => {
    if (!activity) return;
    try {
      await api.markMaterialStudy(route.courseId, activity.id, status);
      setActivity((current) => current ? withStudyStatus(current, status) : current);
    } catch (err) {
      setError(getErrorMessage(err, "学习状态更新失败"));
    }
  };

  const openMaterial = async () => {
    if (!activity) return;
    if (isLink && content.url) {
      window.open(content.url, "_blank", "noopener,noreferrer");
      await updateStudyStatus("completed");
      return;
    }
    setPreviewOpen(true);
    setZoom(1);
    await updateStudyStatus("completed");
  };

  const download = async () => {
    if (!activity) return;
    if (isLink && content.url) {
      window.open(content.url, "_blank", "noopener,noreferrer");
      await updateStudyStatus("completed");
      return;
    }
    try {
      const blob = await api.getMaterialFileBlob(route.courseId, activity.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
      await updateStudyStatus("completed");
    } catch (err) {
      setError(getErrorMessage(err, "下载资料失败"));
    }
  };

  const submitComment = async () => {
    const value = comment.trim();
    if (!value || !activity) return;
    setSubmitting(true);
    try {
      const res = await api.addMaterialComment(route.courseId, activity.id, { content: value, realName });
      setComments((items) => [...items, res.data]);
      setComment("");
      setAttachmentNames([]);
    } catch (err) {
      setError(getErrorMessage(err, "评论发送失败"));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="ktp-resource-state">资料加载中...</div>;
  if (error || !course || !activity) return <div className="ktp-resource-state">{error || "资料不存在"}</div>;

  return (
    <div className="ktp-resource-page">
      <main className="ktp-resource-main">
        <section className="ktp-resource-card">
          <span className="ktp-resource-corner">资料</span>
          <h1>{activity.title}</h1>
          <div className="ktp-resource-author">
            <Avatar name={course.instructor || api.getAuthUser()?.name || "教师"} />
            <span>{course.instructor || "教师"}</span>
            <i>{formatDateTime(activity.createdAt)}</i>
          </div>
          <div className="ktp-resource-meta">
            <span>{content.stage || "课前"}</span>
            <span>发布时间: {formatShortDate(activity.createdAt)}</span>
            <span>{activity.deadline || activity.dueAt || activity.endTime ? `截止: ${formatShortDate(activity.deadline || activity.dueAt || activity.endTime)}` : "不限制"}</span>
            <span>{formatSize(content.sizeBytes) || "未知大小"}</span>
          </div>

          <div
            className="ktp-resource-file-card"
            role="button"
            tabIndex={0}
            onClick={openMaterial}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openMaterial();
              }
            }}
          >
            <FileText size={34} />
            <span>
              <strong>{fileName}</strong>
              <small>{isLink ? content.url : formatSize(content.sizeBytes) || "文件资料"}</small>
            </span>
            <button type="button" onClick={(event) => { event.stopPropagation(); download(); }}>
              {isLink ? <ExternalLink size={15} /> : <Download size={15} />}
              {isLink ? "打开" : "下载"}
            </button>
          </div>

          <div className="ktp-resource-copyright">
            <span>知识共享协议:</span>
            <i>cc</i>
            <i>i</i>
            <em>{content.copyright || "不使用"}</em>
          </div>
        </section>

        <section className="ktp-resource-discussion">
          <div className="ktp-resource-tabs">
            <button type="button" className={activeTab === "comments" ? "active" : ""} onClick={() => setActiveTab("comments")}>评论</button>
            <button type="button" className={activeTab === "questions" ? "active" : ""} onClick={() => setActiveTab("questions")}>疑问 (0)</button>
          </div>

          {activeTab === "comments" ? (
            <>
              <div className="ktp-resource-comment-box">
                <textarea value={comment} placeholder="说点什么吧" onChange={(event) => setComment(event.target.value)} />
                {attachmentNames.length > 0 ? (
                  <div className="ktp-resource-attachments">
                    {attachmentNames.map((name) => <span key={name}>{name}</span>)}
                  </div>
                ) : null}
                <div className="ktp-resource-comment-actions">
                  <label><input type="checkbox" checked={realName} onChange={(event) => setRealName(event.target.checked)} />实名发表</label>
                  <input
                    ref={attachmentInputRef}
                    type="file"
                    multiple
                    hidden
                    onChange={(event) => setAttachmentNames(Array.from(event.target.files || []).map((file) => file.name))}
                  />
                  <button type="button" className="attach" onClick={() => attachmentInputRef.current?.click()}>
                    <Paperclip size={15} />
                    添加附件
                  </button>
                  <button type="button" className="submit" disabled={!comment.trim() || submitting} onClick={submitComment}>
                    <Send size={15} />
                    发表评论
                  </button>
                </div>
              </div>

              <div className="ktp-resource-list-title">全部评论 共{comments.length}条</div>
              {comments.length === 0 ? (
                <div className="ktp-resource-empty">暂无数据</div>
              ) : (
                <ul className="ktp-resource-comment-list">
                  {comments.map((item) => (
                    <li key={item.id}>
                      <Avatar name={item.userName} />
                      <div>
                        <strong>{item.userName}</strong>
                        <time>{formatDateTime(item.createdAt)}</time>
                        <p>{item.content}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <>
              <div className="ktp-resource-list-title">当前疑问 共0条</div>
              <div className="ktp-resource-empty">暂无数据</div>
            </>
          )}
        </section>
      </main>

      {previewOpen ? (
        <ResourcePreviewOverlay
          activity={activity}
          content={content}
          fileKind={fileKind}
          fileName={fileName}
          preview={preview}
          zoom={zoom}
          setZoom={setZoom}
          onDownload={download}
          onClose={() => setPreviewOpen(false)}
        />
      ) : null}
      {showAiAssistant && !previewOpen ? (
        <AiAssistant
          pageType="material-study-page"
          pageData={{
            courseId: route.courseId,
            materialId: route.materialId,
            courseName: course?.name || "",
            materialTitle: activity?.title || "",
            activeTab,
            fileName,
            fileKind,
            commentCount: comments.length,
            previewOpen,
            materialSource: content.source || "",
          }}
        />
      ) : null}
    </div>
  );
}

/** 资料预览弹窗遮罩层 */
function ResourcePreviewOverlay({
  activity,
  content,
  fileKind,
  fileName,
  preview,
  zoom,
  setZoom,
  onDownload,
  onClose,
}: {
  activity: api.Activity;
  content: api.MaterialContent;
  fileKind: string;
  fileName: string;
  preview: PreviewState;
  zoom: number;
  setZoom: React.Dispatch<React.SetStateAction<number>>;
  onDownload: () => void;
  onClose: () => void;
}) {
  const nextZoom = (offset: number) => setZoom((value) => Math.min(1.8, Math.max(0.6, Number((value + offset).toFixed(2)))));
  return (
    <div className="ktp-resource-preview">
      <header>
        <div className="ktp-resource-preview-file">
          <span>{fileName}</span>
          <button type="button" onClick={onDownload}><Download size={15} />下载</button>
        </div>
        <div className="ktp-resource-preview-switch">
          <button type="button" aria-label="上一个文件"><ChevronLeft size={18} /></button>
          <span>上下切换文件</span>
          <button type="button" aria-label="下一个文件"><ChevronRight size={18} /></button>
        </div>
        <button type="button" className="ktp-resource-preview-close" onClick={onClose} aria-label="关闭"><X size={22} /></button>
      </header>

      <div className="ktp-resource-preview-toolbar">
        <button type="button" onClick={() => nextZoom(0.1)} aria-label="放大"><ZoomIn size={18} /></button>
        <button type="button" onClick={() => nextZoom(-0.1)} aria-label="缩小"><ZoomOut size={18} /></button>
        <span>1 / 1</span>
        <button type="button" aria-label="上一页"><ArrowUp size={18} /></button>
        <button type="button" aria-label="下一页"><ArrowDown size={18} /></button>
      </div>

      <main>
        <PreviewBody activity={activity} content={content} fileKind={fileKind} fileName={fileName} preview={preview} zoom={zoom} />
      </main>
    </div>
  );
}

/** 资料预览内容区域（支持图片/PDF/文本/文档） */
function PreviewBody({
  activity,
  content,
  fileKind,
  fileName,
  preview,
  zoom,
}: {
  activity: api.Activity;
  content: api.MaterialContent;
  fileKind: string;
  fileName: string;
  preview: PreviewState;
  zoom: number;
}) {
  if (preview.loading) return <div className="ktp-resource-preview-state">预览加载中...</div>;
  if (preview.error) return <div className="ktp-resource-preview-state">{preview.error}</div>;
  if (preview.text) return <pre className="ktp-resource-text-preview" style={{ transform: `scale(${zoom})` }}>{preview.text}</pre>;
  if (preview.url && fileKind === "image") return <img src={preview.url} alt={activity.title} style={{ transform: `scale(${zoom})` }} />;
  if (preview.url && fileKind === "pdf") return <iframe src={preview.url} title={activity.title} style={{ transform: `scale(${zoom})` }} />;

  return (
    <div className="ktp-resource-doc-preview" style={{ transform: `scale(${zoom})` }}>
      <article>
        <h2>{fileName}</h2>
        <p>{content.materialType || "支持多种格式的在线预览"}</p>
        <p>当前格式以文档预览页展示，文件下载功能已接入本地资料接口。</p>
      </article>
    </div>
  );
}

/** 用户头像缩写组件 */
function Avatar({ name }: { name: string }) {
  return <span className="ktp-resource-avatar">{(name || "用").slice(0, 1).toUpperCase()}</span>;
}

/** 解析资料学习页路由参数 */
function readMaterialStudyRoute() {
  const hash = window.location.hash;
  const query = hash.includes("?") ? hash.slice(hash.indexOf("?") + 1) : "";
  const params = new URLSearchParams(query);
  return {
    courseId: params.get("courseid") || params.get("courseId") || "",
    materialId: params.get("id") || params.get("interactid") || params.get("materialId") || "",
  };
}

/** 将学习状态写入活动记录的 content JSON 中 */
function withStudyStatus(activity: api.Activity, status: "learning" | "completed") {
  const userId = api.getAuthUser()?.id || "";
  if (!userId) return activity;
  const content = parseMaterialContent(activity.content);
  const nextContent = {
    ...content,
    studyRecords: {
      ...(content.studyRecords || {}),
      [userId]: {
        ...(content.studyRecords?.[userId] || {}),
        status,
        updatedAt: new Date().toISOString(),
        completedAt: status === "completed" ? new Date().toISOString() : content.studyRecords?.[userId]?.completedAt,
      },
    },
  };
  return { ...activity, content: JSON.stringify(nextContent) };
}

/** 安全解析资料内容 JSON */
function parseMaterialContent(value: string): api.MaterialContent {
  try {
    const parsed = JSON.parse(value || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

/** 根据文件名后缀判断文件类型 */
function fileKindFromName(name: string) {
  const lower = name.toLowerCase();
  if (/\.(png|jpe?g|gif|webp|bmp)$/.test(lower)) return "image";
  if (lower.endsWith(".pdf")) return "pdf";
  if (lower.endsWith(".txt")) return "text";
  return "file";
}

/** 文件大小可读格式化 */
function formatSize(size?: number) {
  if (!size) return "";
  if (size < 1024) return `${size}B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(2)}KB`;
  return `${(size / 1024 / 1024).toFixed(2)}MB`;
}

/** 完整日期时间格式化 */
function formatDateTime(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (num: number) => String(num).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 精简日期格式化 */
function formatShortDate(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (num: number) => String(num).padStart(2, "0");
  return `${String(date.getFullYear()).slice(2)}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 统一异常提示格式化 */
function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof api.ApiRequestError) return error.message || fallback;
  if (error instanceof Error) return error.message || fallback;
  return fallback;
}
