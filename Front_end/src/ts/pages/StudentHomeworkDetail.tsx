/** 学生作业提交详情页 — 查看作业要求、上传附件与提交答案 */
import React from "react";
import { Download, Eye, FileText, Paperclip, Send, Upload } from "lucide-react";
import * as api from "../api";
import AiAssistant from "../components/AiAssistant";
import { getCurrentRouteHash } from "../utils/navigation";

/** 学生作业页标签类型 */
type StudentHomeworkTab = "detail" | "submit";

/** 学生作业页加载状态 */
type StudentHomeworkState = {
  loading: boolean;
  error: string;
  detail: api.HomeworkDetail | null;
  fallbackMode: boolean;
};

const initialState: StudentHomeworkState = {
  loading: true,
  error: "",
  detail: null,
  fallbackMode: false,
};

/** 学生作业详情页组件属性 */
interface StudentHomeworkDetailProps {
  showAiAssistant?: boolean;
}

export default function StudentHomeworkDetail({
  showAiAssistant = true,
}: StudentHomeworkDetailProps) {
  const route = getHomeworkRouteParams();
  const [state, setState] = React.useState<StudentHomeworkState>(initialState);
  const [activeTab, setActiveTab] = React.useState<StudentHomeworkTab>("detail");
  const [realName, setRealName] = React.useState(true);
  const [comment, setComment] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [submitNote, setSubmitNote] = React.useState("");

  React.useEffect(() => {
    let active = true;

    if (!route.courseId || !route.homeworkId) {
      setState({
        loading: false,
        error: "作业参数缺失",
        detail: null,
        fallbackMode: false,
      });
      return () => {
        active = false;
      };
    }

    if (import.meta.env.DEV && api.getAuthToken() === "codex-dev-token") {
      setState({
        loading: false,
        error: "",
        detail: buildDemoHomeworkDetail(route.courseId, route.homeworkId),
        fallbackMode: true,
      });
      return () => {
        active = false;
      };
    }

    setState(initialState);
    setMessage("");

    loadRemoteHomeworkDetail(route.courseId, route.homeworkId)
      .then((detail) => {
        if (!active) return;
        setState({
          loading: false,
          error: "",
          detail,
          fallbackMode: false,
        });
      })
      .catch(async () => {
        try {
          const fallback = await loadFallbackHomeworkDetail(route.courseId, route.homeworkId);
          if (!active) return;
          setState({
            loading: false,
            error: "",
            detail: fallback,
            fallbackMode: true,
          });
        } catch (error) {
          if (!active) return;
          if (import.meta.env.DEV) {
            setState({
              loading: false,
              error: "",
              detail: buildDemoHomeworkDetail(route.courseId, route.homeworkId),
              fallbackMode: true,
            });
            return;
          }
          setState({
            loading: false,
            error: getErrorMessage(error, "作业详情加载失败"),
            detail: null,
            fallbackMode: false,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [route.courseId, route.homeworkId]);

  React.useEffect(() => {
    if (!route.courseId || !route.homeworkId) return;
    if (import.meta.env.DEV && api.getAuthToken() === "codex-dev-token") return;
    if (state.fallbackMode) return;

    let cancelled = false;
    const refresh = async () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      try {
        const nextDetail = await loadRemoteHomeworkDetail(route.courseId, route.homeworkId);
        if (cancelled) return;
        setState((current) => (
          current.detail
            ? { ...current, detail: nextDetail, loading: false, error: "", fallbackMode: false }
            : current
        ));
      } catch {
        // 静默刷新失败时保留学生正在看的作业内容。
      }
    };
    const refreshWhenVisible = () => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        void refresh();
      }
    };

    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    const timer = window.setInterval(refresh, 15000);

    return () => {
      cancelled = true;
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      window.clearInterval(timer);
    };
  }, [route.courseId, route.homeworkId, state.fallbackMode]);

  const updateMySubmission = React.useCallback((submission: api.HomeworkSubmission) => {
    setState((current) => {
      if (!current.detail) return current;
      const rows = current.detail.submissions || [];
      const matched = rows.some((row) => row.id === submission.id || row.studentId === submission.studentId);
      const submissions = matched
        ? rows.map((row) => (row.id === submission.id || row.studentId === submission.studentId ? submission : row))
        : [...rows, submission];
      return {
        ...current,
        detail: {
          ...current.detail,
          mySubmission: submission,
          submissions,
        },
      };
    });
  }, []);

  const detail = state.detail;
  const activity = detail?.activity || null;
  const courseHref = route.courseId ? `/#/course/${encodeURIComponent(route.courseId)}` : "/#/student-dashboard";

  const title = activity?.title || "作业详情";
  const meta = buildHomeworkMeta(activity);

  const showNotice = (nextMessage: string) => {
    setMessage(nextMessage);
    window.setTimeout(() => {
      setMessage((current) => (current === nextMessage ? "" : current));
    }, 2200);
  };

  return (
    <div className="student-homework-page">
      <main className="student-homework-view">
        <div className={`student-homework-workbench${activeTab === "submit" ? " submit-mode" : ""}`}>
          <div className="student-homework-tabs" role="tablist" aria-label="学生作业详情菜单">
            <button
              type="button"
              className={activeTab === "detail" ? "active" : ""}
              aria-selected={activeTab === "detail"}
              onClick={() => setActiveTab("detail")}
            >
              详情
            </button>
            <button
              type="button"
              className={activeTab === "submit" ? "active" : ""}
              aria-selected={activeTab === "submit"}
              onClick={() => setActiveTab("submit")}
            >
              提交作业
            </button>
          </div>

          {message ? <div className="student-homework-toast" role="status">{message}</div> : null}

          {state.loading ? (
            <StudentHomeworkStateView text="作业详情加载中..." />
          ) : state.error || !detail || !activity ? (
            <StudentHomeworkStateView text={state.error || "作业未找到"} href={courseHref} />
          ) : activeTab === "detail" ? (
            <StudentHomeworkDetailPanel
              title={title}
              content={activity.content}
              assignmentAttachments={detail.assignmentAttachments || []}
              mySubmission={detail.mySubmission}
              meta={meta}
              fallbackMode={state.fallbackMode}
              comment={comment}
              realName={realName}
              onCommentChange={setComment}
              onRealNameChange={setRealName}
              onNotice={showNotice}
            />
          ) : (
            <StudentHomeworkSubmitPanel
              courseId={route.courseId}
              homeworkId={route.homeworkId}
              title={title}
              meta={meta}
              submitNote={submitNote}
              mySubmission={detail.mySubmission}
              onSubmitNoteChange={setSubmitNote}
              onSubmitted={updateMySubmission}
              onNotice={showNotice}
            />
          )}
        </div>
      </main>
      {showAiAssistant ? (
        <AiAssistant
          pageType="student-homework-detail"
          pageData={{
            activeTab,
            courseId: route.courseId,
            homeworkId: route.homeworkId,
            courseName: detail?.course?.name || "",
            homeworkTitle: title,
            submissionStatus: getStudentSubmissionState(detail?.mySubmission),
            assignmentAttachmentCount: detail?.assignmentAttachments?.length ?? 0,
            submissionAttachmentCount: detail?.mySubmission?.attachments?.length ?? 0,
            fallbackMode: state.fallbackMode,
          }}
        />
      ) : null}
    </div>
  );
}

/** 学生作业状态占位视图 */
function StudentHomeworkStateView({ text, href }: { text: string; href?: string }) {
  return (
    <section className="student-homework-state">
      <FileText size={34} />
      <h1>{text}</h1>
      {href ? <a href={href}>返回课程内容</a> : null}
    </section>
  );
}

/** 学生作业详情面板（查看作业要求、附件、评论） */
function StudentHomeworkDetailPanel({
  title,
  content,
  assignmentAttachments,
  mySubmission,
  meta,
  fallbackMode,
  comment,
  realName,
  onCommentChange,
  onRealNameChange,
  onNotice,
}: {
  title: string;
  content: string;
  assignmentAttachments: api.HomeworkAttachment[];
  mySubmission?: api.HomeworkSubmission | null;
  meta: string[];
  fallbackMode: boolean;
  comment: string;
  realName: boolean;
  onCommentChange: (value: string) => void;
  onRealNameChange: (value: boolean) => void;
  onNotice: (message: string) => void;
}) {
  return (
    <section className="student-homework-panel" aria-label="作业详情">
      <HomeworkSummary title={title} meta={meta} />
      <StudentHomeworkReviewStatus submission={mySubmission} />

      <article className="student-homework-richtext">
        <div
          className="student-homework-content"
          dangerouslySetInnerHTML={{ __html: sanitizeHomeworkHtml(content) }}
        />
        <HomeworkContentAttachmentList attachments={assignmentAttachments} onNotice={onNotice} />
        <div className="student-homework-license">
          <span>知识共享协议:</span>
        </div>
      </article>

      {fallbackMode ? (
        <div className="student-homework-inline-tip">
          当前使用课程活动数据展示，提交记录和评论接口待后端接入。
        </div>
      ) : null}

      <section className="student-homework-comment-box" aria-label="发表评论">
        <div className="student-homework-comment-avatar">
          <img src="/assets/teacher-avatar.png" alt="" />
        </div>
        <textarea
          value={comment}
          onChange={(event) => onCommentChange(event.target.value)}
          placeholder="说点什么吧"
        />
        <footer>
          <label>
            <input
              type="checkbox"
              checked={realName}
              onChange={(event) => onRealNameChange(event.target.checked)}
            />
            <span>实名发表</span>
          </label>
          <button type="button" className="text" onClick={() => onNotice("添加附件接口暂未接入")}>
            <Paperclip size={16} />
            添加附件
          </button>
          <button type="button" className="primary" onClick={() => onNotice("发表评论接口暂未接入")}>
            <Send size={15} />
            发表评论
          </button>
        </footer>
      </section>

      <section className="student-homework-comments" aria-label="全部评论">
        <h2>
          全部评论
          <span>共0条</span>
        </h2>
        <div className="student-homework-empty-comments">暂无数据</div>
      </section>
    </section>
  );
}

/** 作业内容附件列表（预览/下载） */
function HomeworkContentAttachmentList({
  attachments,
  onNotice,
}: {
  attachments: api.HomeworkAttachment[];
  onNotice: (message: string) => void;
}) {
  if (attachments.length === 0) return null;

  const openBlob = async (attachment: api.HomeworkAttachment, mode: "preview" | "download") => {
    const path = mode === "preview" && attachment.previewUrl ? attachment.previewUrl : attachment.downloadUrl;
    if (!path) return;
    try {
      const blob = await api.getHomeworkAttachmentBlob(path);
      const url = URL.createObjectURL(blob);
      if (mode === "download") {
        const link = document.createElement("a");
        link.href = url;
        link.download = attachment.fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        return;
      }
      window.open(url, "_blank", "noopener,noreferrer");
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) {
      onNotice(getErrorMessage(error, mode === "preview" ? "附件预览失败" : "附件下载失败"));
    }
  };

  return (
    <section className="student-homework-content-attachments" aria-label="作业内容附件">
      <h2>作业内容附件</h2>
      <ul>
        {attachments.map((attachment) => (
          <li key={attachment.id}>
            <FileText size={17} />
            <div>
              <strong>{attachment.fileName}</strong>
              <span>{formatFileKind(attachment.fileKind)} {formatFileSize(attachment.sizeBytes)}</span>
            </div>
            {attachment.previewable && attachment.previewUrl ? (
              <button type="button" onClick={() => openBlob(attachment, "preview")}>
                <Eye size={15} />
                预览
              </button>
            ) : null}
            <button type="button" onClick={() => openBlob(attachment, "download")}>
              <Download size={15} />
              下载
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 学生作业提交面板（上传附件、确认提交） */
function StudentHomeworkSubmitPanel({
  courseId,
  homeworkId,
  title,
  meta,
  submitNote,
  mySubmission,
  onSubmitNoteChange,
  onSubmitted,
  onNotice,
}: {
  courseId: string;
  homeworkId: string;
  title: string;
  meta: string[];
  submitNote: string;
  mySubmission?: api.HomeworkSubmission | null;
  onSubmitNoteChange: (value: string) => void;
  onSubmitted: (submission: api.HomeworkSubmission) => void;
  onNotice: (message: string) => void;
}) {
  const submitMeta = meta.filter((item) => item !== "课前" && item !== "允许超时提交");
  const submissionState = getStudentSubmissionState(mySubmission);
  const canEditSubmission = submissionState !== "reviewed";
  const [attachments, setAttachments] = React.useState<api.HomeworkAttachment[]>(mySubmission?.attachments || []);
  const [uploading, setUploading] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    setAttachments(mySubmission?.attachments || []);
  }, [mySubmission?.id, mySubmission?.attachments]);

  const uploadFiles = async (files: FileList | null) => {
    if (!canEditSubmission) {
      onNotice("作业已批阅，无法再次提交");
      return;
    }
    const selectedFiles = Array.from(files || []);
    if (selectedFiles.length === 0) return;
    setUploading(true);
    try {
      const uploaded: api.HomeworkAttachment[] = [];
      for (const file of selectedFiles) {
        const result = await api.uploadHomeworkAttachment(courseId, homeworkId, file);
        uploaded.push(result.data);
      }
      setAttachments((current) => [...current, ...uploaded]);
      onNotice(`已上传${uploaded.length}个作业文件`);
    } catch (error) {
      onNotice(getErrorMessage(error, "文件上传失败"));
    } finally {
      setUploading(false);
    }
  };

  const downloadAttachment = async (attachment: api.HomeworkAttachment) => {
    try {
      const blob = await api.getHomeworkAttachmentBlob(attachment.downloadUrl);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = attachment.fileName || "homework-file";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      onNotice(getErrorMessage(error, "附件下载失败"));
    }
  };

  const confirmSubmit = async () => {
    if (!canEditSubmission) {
      onNotice("作业已批阅，无法再次提交");
      return;
    }
    if (attachments.length === 0) {
      onNotice("请先上传作业附件");
      return;
    }
    setSubmitting(true);
    try {
      const result = await api.submitHomework(courseId, homeworkId, {
        message: submitNote,
        attachmentIds: attachments.map((item) => item.id),
      });
      setAttachments(result.data.attachments || attachments);
      onSubmitted(result.data);
      onNotice(submissionState === "returned" ? "作业已重新提交，等待老师批阅" : "作业已提交，等待老师批阅");
    } catch (error) {
      onNotice(getErrorMessage(error, "确认提交失败"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="student-homework-panel submit" aria-label="提交作业">
      <HomeworkSummary
        title={title}
        meta={submitMeta}
        action={(
          <button
            type="button"
            className="student-homework-summary-action"
            onClick={() => onNotice("查看提交名单接口暂未接入")}
          >
            <Eye size={16} />
            查看谁交了
          </button>
        )}
      />
      <StudentHomeworkReviewStatus submission={mySubmission} />

      <section className="student-homework-submit-content">
        <header>
          <h2>提交内容</h2>
          <button type="button" onClick={confirmSubmit} disabled={uploading || submitting || !canEditSubmission}>
            {buildSubmitButtonText(submitting, submissionState)}
          </button>
        </header>

        <div className="student-homework-upload-card">
          <h3>作业附件</h3>
          <label className={`student-homework-upload-area${canEditSubmission ? "" : " disabled"}`}>
            <input
              type="file"
              disabled={!canEditSubmission}
              accept=".png,.jpg,.jpeg,.gif,.webp,.bmp,.txt,.doc,.docx,.pdf,.zip,image/png,image/jpeg,image/gif,image/webp,image/bmp,text/plain,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/zip"
              multiple
              onChange={(event) => uploadFiles(event.target.files)}
            />
            <Upload size={44} />
            <strong>{uploading ? "正在上传作业文件" : "点击上传添加作业文件"}</strong>
            <span>支持图片、txt、doc、docx、pdf、zip格式</span>
          </label>

          {attachments.length > 0 ? (
            <ul className="student-homework-upload-list" aria-label="已上传作业附件">
              {attachments.map((attachment) => (
                <li key={attachment.id}>
                  <FileText size={16} />
                  <span>{attachment.fileName}</span>
                  <em>{formatFileSize(attachment.sizeBytes)}</em>
                  {attachment.downloadable ? (
                    <button type="button" onClick={() => downloadAttachment(attachment)} aria-label={`下载${attachment.fileName}`}>
                      <Download size={14} />
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}

          <label className="student-homework-message-field">
            <span>
              作业留言
              <em>选填</em>
            </span>
            <textarea
              value={submitNote}
              onChange={(event) => onSubmitNoteChange(event.target.value)}
              placeholder="作业以附件形式提交，留言仅作备注使用哦！"
            />
          </label>
        </div>
      </section>
    </section>
  );
}

/** 学生作业批阅状态展示 */
function StudentHomeworkReviewStatus({ submission }: { submission?: api.HomeworkSubmission | null }) {
  const state = getStudentSubmissionState(submission);
  if (!submission || state === "unsubmitted") return null;

  const scoreText = formatReviewScore(submission);
  const feedback = submission.feedback?.trim();
  const reviewedAt = formatCompactDateTime(submission.reviewedAt || submission.returnedAt || "");
  const submittedAt = formatCompactDateTime(submission.submittedAt || "");
  const copy = buildStudentSubmissionCopy(state, scoreText, feedback, reviewedAt, submittedAt);

  return (
    <section className={`student-homework-review-status ${state}`} aria-live="polite">
      <strong>{copy.title}</strong>
      <span>{copy.detail}</span>
      {copy.meta ? <em>{copy.meta}</em> : null}
    </section>
  );
}

/** 作业摘要信息头部 */
function HomeworkSummary({ title, meta, action }: { title: string; meta: string[]; action?: React.ReactNode }) {
  return (
    <header className="student-homework-summary">
      <div className="student-homework-type-mark">
        <div>
          <FileText size={21} />
        </div>
        <span>作业</span>
      </div>
      <div className="student-homework-summary-main">
        <h1>{title}</h1>
        <div className="student-homework-meta">
          {meta.map((item, index) => (
            <span key={`${item}-${index}`}>{item}</span>
          ))}
        </div>
      </div>
      {action ? <div className="student-homework-summary-action-wrap">{action}</div> : null}
    </header>
  );
}

/** 解析作业路由参数 */
function getHomeworkRouteParams() {
  const routeHash = getCurrentRouteHash(window.location.pathname, window.location.hash);
  const queryIndex = routeHash.indexOf("?");
  const query = queryIndex >= 0 ? routeHash.slice(queryIndex + 1) : "";
  const params = new URLSearchParams(query);

  return {
    courseId: params.get("courseid") || params.get("courseId") || "",
    homeworkId: params.get("homeworkId") || params.get("homeworkid") || "",
  };
}

/** 加载远程作业详情 */
async function loadRemoteHomeworkDetail(courseId: string, homeworkId: string) {
  const res = await api.getHomeworkDetail(courseId, homeworkId);
  return normalizeHomeworkDetail(res.data);
}

/** 降级加载作业详情（通过课程活动接口拼凑数据） */
async function loadFallbackHomeworkDetail(courseId: string, homeworkId: string) {
  const [courseResult, activitiesResult] = await Promise.all([
    api.getCourseDetail(courseId),
    api.getCourseActivities(courseId),
  ]);
  const activity = activitiesResult.data.find((item) => item.id === homeworkId && item.type === "homework")
    || activitiesResult.data.find((item) => item.type === "homework");

  if (!activity) {
    throw new Error("未从课程活动接口找到该作业");
  }

  return normalizeHomeworkDetail({
    course: courseResult.data,
    activity,
    stats: {},
    submissions: [],
  });
}

/** 标准化作业详情数据结构 */
function normalizeHomeworkDetail(detail: api.HomeworkDetail): api.HomeworkDetail {
  return {
    ...detail,
    submissions: detail.submissions || [],
    assignmentAttachments: detail.assignmentAttachments || [],
  };
}

/** 学生作业提交状态 */
type StudentSubmissionState = "draft" | "submitted" | "reviewed" | "returned" | "unsubmitted" | "unknown";

/** 获取学生提交状态枚举 */
function getStudentSubmissionState(submission?: api.HomeworkSubmission | null): StudentSubmissionState {
  if (!submission) return "unsubmitted";
  const status = (submission.status || "").toLowerCase();
  if (["returned", "被打回", "已打回"].includes(status)) return "returned";
  if (["reviewed", "graded", "已批", "已批阅", "已打分"].includes(status)) return "reviewed";
  if (["submitted", "unreviewed", "pending_review", "late", "提交", "未批", "超时交"].includes(status)) return "submitted";
  if (["draft", "草稿"].includes(status)) return "draft";
  if (["unsubmitted", "missing", "未交"].includes(status)) return "unsubmitted";
  if (submission.reviewedAt || typeof submission.score === "number") return "reviewed";
  if (submission.submittedAt) return "submitted";
  return "unknown";
}

/** 构建学生提交状态展示文案 */
function buildStudentSubmissionCopy(
  state: StudentSubmissionState,
  scoreText: string,
  feedback: string | undefined,
  reviewedAt: string,
  submittedAt: string,
) {
  if (state === "returned") {
    return {
      title: "作业已被打回",
      detail: feedback ? `打回理由：${feedback}` : "请按老师要求修改后重新提交。",
      meta: reviewedAt ? `${reviewedAt} 打回` : "",
    };
  }
  if (state === "reviewed") {
    return {
      title: scoreText ? `老师已批阅：${scoreText}` : "老师已批阅",
      detail: feedback ? `老师评语：${feedback}` : "本次作业已完成批阅。",
      meta: reviewedAt ? `${reviewedAt} 批阅` : "",
    };
  }
  if (state === "submitted") {
    return {
      title: "作业已提交，等待老师批阅",
      detail: submittedAt ? `${submittedAt} 提交成功。` : "提交成功后老师会在这里反馈批阅结果。",
      meta: "",
    };
  }
  if (state === "draft") {
    return {
      title: "已上传作业，尚未确认提交",
      detail: "确认提交后老师才能批阅。",
      meta: "",
    };
  }
  return {
    title: "作业状态已更新",
    detail: "请留意老师后续批阅反馈。",
    meta: "",
  };
}

/** 格式化批阅分数 */
function formatReviewScore(submission: api.HomeworkSubmission) {
  if (typeof submission.score !== "number") return "";
  const total = typeof submission.totalScore === "number" ? submission.totalScore : 100;
  return `${submission.score}/${total}分`;
}

/** 根据状态返回提交按钮文本 */
function buildSubmitButtonText(submitting: boolean, state: StudentSubmissionState) {
  if (submitting) return "提交中...";
  if (state === "returned") return "重新提交";
  if (state === "reviewed") return "已批阅";
  return "确认提交";
}

/** 构建开发者演示用作业详情数据 */
function buildDemoHomeworkDetail(courseId: string, homeworkId: string): api.HomeworkDetail {
  return {
    course: {
      id: courseId,
      name: "课堂派课程",
      classInfo: "",
      joinCode: "",
      instructor: "",
      instructorId: "",
      semester: "",
      type: "student",
      status: "active",
      members: 0,
      isPinned: false,
      description: "",
      schedule: "",
    },
    activity: {
      id: homeworkId,
      courseId,
      title: "cwshiyong",
      type: "homework",
      content: "hello_world",
      order: 0,
      createdAt: "2026-06-27T20:46:00+08:00",
      deadline: "2026-06-30T00:00:00+08:00",
      assignmentType: "个人作业",
    },
    stats: {},
    submissions: [],
    assignmentAttachments: [],
  };
}

/** 构建作业元信息数组 */
function buildHomeworkMeta(activity: api.Activity | null) {
  if (!activity) return ["个人作业", "提交时间未设置", "100分", "查重"];

  const range = buildSubmitRange(activity);
  return [
    activity.assignmentType || "个人作业",
    range,
    readString(activity, ["stage", "applicationStage", "lessonStage"]) || "课前",
    formatScore(readNumber(activity, ["totalScore", "score", "fullScore"])),
    readString(activity, ["checkMode", "checkName", "plagiarismCheck"]) || "查重",
    readBoolean(activity, ["allowLateSubmit", "allowOverdue", "lateSubmission"]) === false ? "" : "允许超时提交",
  ].filter(Boolean);
}

/** 构建作业提交时间范围文案 */
function buildSubmitRange(activity: api.Activity) {
  const start = formatCompactDateTime(readString(activity, ["startTime", "beginTime", "createdAt"]));
  const end = formatCompactDateTime(activity.deadline || activity.dueAt || activity.endTime || "");
  if (start && end) return `提交起止时间： ${start}~${end}`;
  if (end) return `提交截止时间： ${end}`;
  return "提交时间未设置";
}

/** 分数格式化 */
function formatScore(score?: number) {
  return typeof score === "number" ? `${score}分` : "100分";
}

/** 精简日期时间格式化 */
function formatCompactDateTime(value: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (num: number) => String(num).padStart(2, "0");
  return `${String(date.getFullYear()).slice(2)}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 文件大小可读格式化 */
function formatFileSize(value?: number) {
  if (typeof value !== "number") return "";
  if (value < 1024) return `${value}B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)}KB`;
  return `${(value / 1024 / 1024).toFixed(1)}MB`;
}

/** 文件类型中文映射 */
function formatFileKind(value?: string) {
  const labels: Record<string, string> = {
    image: "图片",
    text: "文本",
    pdf: "PDF",
    doc: "Word",
    docx: "Word",
    zip: "压缩包",
    other: "附件",
  };
  return labels[value || ""] || "附件";
}

/** 安全清理作业富文本内容 */
function sanitizeHomeworkHtml(content: string) {
  const fallback = "<p>暂无作业说明</p>";
  if (!content?.trim()) return fallback;
  if (typeof document === "undefined") return content;

  const template = document.createElement("template");
  template.innerHTML = content;
  template.content.querySelectorAll("script,style,iframe,object,embed").forEach((node) => node.remove());
  template.content.querySelectorAll("*").forEach((element) => {
    Array.from(element.attributes).forEach((attribute) => {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim().toLowerCase();
      if (name.startsWith("on")) element.removeAttribute(attribute.name);
      if ((name === "href" || name === "src") && value.startsWith("javascript:")) {
        element.removeAttribute(attribute.name);
      }
      if (name === "src" && value.startsWith("blob:")) {
        element.removeAttribute(attribute.name);
      }
    });
  });

  return template.innerHTML || fallback;
}

/** 按优先键名读取字符串字段 */
function readString(source: unknown, keys: string[]) {
  const value = readRecordValue(source, keys);
  return typeof value === "string" && value.trim() ? value.trim() : "";
}

/** 按优先键名读取数字字段 */
function readNumber(source: unknown, keys: string[]) {
  const value = readRecordValue(source, keys);
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim()) {
    const number = Number(value);
    return Number.isNaN(number) ? undefined : number;
  }
  return undefined;
}

/** 按优先键名读取布尔字段 */
function readBoolean(source: unknown, keys: string[]) {
  const value = readRecordValue(source, keys);
  return typeof value === "boolean" ? value : undefined;
}

/** 按优先键名从对象中读取值 */
function readRecordValue(source: unknown, keys: string[]) {
  if (!source || typeof source !== "object") return undefined;
  const record = source as Record<string, unknown>;
  for (const key of keys) {
    if (record[key] !== undefined && record[key] !== null) return record[key];
  }
  return undefined;
}

/** 统一异常提示格式化 */
function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof api.ApiRequestError) return error.message || fallback;
  if (error instanceof Error) return error.message || fallback;
  return fallback;
}
