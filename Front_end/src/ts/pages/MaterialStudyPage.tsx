import React from "react";
import { ArrowLeft, CheckCircle2, Download, ExternalLink, FileText, Send } from "lucide-react";
import * as api from "../api";

type PreviewState = {
  url?: string;
  text?: string;
  error?: string;
};

export default function MaterialStudyPage() {
  const route = readMaterialStudyRoute();
  const [course, setCourse] = React.useState<api.CourseDetail | null>(null);
  const [activity, setActivity] = React.useState<api.Activity | null>(null);
  const [comments, setComments] = React.useState<api.TopicComment[]>([]);
  const [comment, setComment] = React.useState("");
  const [preview, setPreview] = React.useState<PreviewState>({});
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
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
        setActivity(found);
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
  const fileKind = content.fileKind || fileKindFromName(content.fileName || activity?.title || "");
  const isCompleted = materialStudyStatus(content) === "completed";

  React.useEffect(() => {
    if (!activity || content.source !== "file") {
      setPreview({});
      return undefined;
    }
    let objectUrl = "";
    let active = true;
    setPreview({});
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
  }, [activity?.id, route.courseId, content.source, fileKind]);

  const download = async () => {
    if (!activity) return;
    if (content.source === "link" && content.url) {
      window.open(content.url, "_blank", "noopener,noreferrer");
      return;
    }
    try {
      const blob = await api.getMaterialFileBlob(route.courseId, activity.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = content.fileName || activity.title;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(getErrorMessage(err, "下载资料失败"));
    }
  };

  const completeStudy = async () => {
    if (!activity) return;
    await api.markMaterialStudy(route.courseId, activity.id, "completed");
    const userId = api.getAuthUser()?.id || "";
    const nextContent = {
      ...content,
      studyRecords: {
        ...(content.studyRecords || {}),
        [userId]: { status: "completed", updatedAt: new Date().toISOString(), completedAt: new Date().toISOString() },
      },
    };
    setActivity({ ...activity, content: JSON.stringify(nextContent) });
  };

  const submitComment = async () => {
    const value = comment.trim();
    if (!value || !activity) return;
    setSubmitting(true);
    try {
      const res = await api.addMaterialComment(route.courseId, activity.id, { content: value, realName: true });
      setComments((items) => [...items, res.data]);
      setComment("");
    } catch (err) {
      setError(getErrorMessage(err, "评论发送失败"));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="ktp-material-study-state">资料加载中...</div>;
  if (error || !course || !activity) return <div className="ktp-material-study-state">{error || "资料不存在"}</div>;

  return (
    <div className="ktp-material-study-page">
      <header className="ktp-material-study-header">
        <button type="button" onClick={() => window.history.back()} aria-label="返回">
          <ArrowLeft size={24} />
        </button>
        <p>{activity.title}</p>
        {content.source === "file" ? (
          <button type="button" className="ktp-material-study-download" onClick={download}>
            <Download size={15} />
            下载资料
          </button>
        ) : (
          <button type="button" className="ktp-material-study-download" onClick={download}>
            <ExternalLink size={15} />
            打开外链
          </button>
        )}
      </header>

      <main className="ktp-material-study-main">
        <section className="ktp-material-study-preview" onDoubleClick={download}>
          <MaterialPreview activity={activity} content={content} fileKind={fileKind} preview={preview} />
        </section>

        <aside className="ktp-material-study-comments">
          <p>评论</p>
          {comments.length === 0 ? (
            <div className="ktp-material-study-empty">还没有评论，占个楼</div>
          ) : (
            <ul>
              {comments.map((item) => (
                <li key={item.id}>
                  <strong>{item.userName}</strong>
                  <span>{formatDateTime(item.createdAt)}</span>
                  <p>{item.content}</p>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </main>

      <footer className="ktp-material-study-footer">
        <button type="button" className="ktp-material-question">有疑问</button>
        <button type="button" className="ktp-material-progress" onClick={completeStudy}>
          <CheckCircle2 size={15} />
          {isCompleted ? "学习进度 1/1" : "标记完成"}
        </button>
        <textarea value={comment} placeholder="发表评论" onChange={(event) => setComment(event.target.value)} />
        <button type="button" className="ktp-material-send" disabled={!comment.trim() || submitting} onClick={submitComment}>
          <Send size={15} />
          发送
        </button>
      </footer>
    </div>
  );
}

function MaterialPreview({ activity, content, fileKind, preview }: {
  activity: api.Activity;
  content: api.MaterialContent;
  fileKind: string;
  preview: PreviewState;
}) {
  if (content.source === "link") {
    return (
      <div className="ktp-material-study-card">
        <ExternalLink size={36} />
        <h1>{activity.title}</h1>
        <a href={content.url} target="_blank" rel="noreferrer">{content.url}</a>
      </div>
    );
  }
  if (preview.error) return <div className="ktp-material-study-card">{preview.error}</div>;
  if (preview.text) return <pre className="ktp-material-text-preview">{preview.text}</pre>;
  if (preview.url && fileKind === "image") return <img src={preview.url} alt={activity.title} />;
  if (preview.url && fileKind === "pdf") return <iframe src={preview.url} title={activity.title} />;
  return (
    <div className="ktp-material-study-card">
      <FileText size={44} />
      <h1>{content.fileName || activity.title}</h1>
      <p>该格式暂不支持在线预览，可下载后查看。</p>
    </div>
  );
}

function readMaterialStudyRoute() {
  const hash = window.location.hash;
  const query = hash.includes("?") ? hash.slice(hash.indexOf("?") + 1) : "";
  const params = new URLSearchParams(query);
  return {
    courseId: params.get("courseid") || params.get("courseId") || "",
    materialId: params.get("interactid") || params.get("materialId") || "",
  };
}

function parseMaterialContent(value: string): api.MaterialContent {
  try {
    const parsed = JSON.parse(value || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function materialStudyStatus(content: api.MaterialContent) {
  const userId = api.getAuthUser()?.id || "";
  return userId ? content.studyRecords?.[userId]?.status || "" : "";
}

function fileKindFromName(name: string) {
  const lower = name.toLowerCase();
  if (/\.(png|jpe?g|gif|webp|bmp)$/.test(lower)) return "image";
  if (lower.endsWith(".pdf")) return "pdf";
  if (lower.endsWith(".txt")) return "text";
  return "file";
}

function formatDateTime(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (num: number) => String(num).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof api.ApiRequestError) return error.message || fallback;
  if (error instanceof Error) return error.message || fallback;
  return fallback;
}
