/** 教师作业批改详情页 — 查看/批阅学生提交、AI 辅助评阅 */
import React from "react";
import {
  Check,
  ChevronDown,
  Circle,
  Download,
  FileText,
  Highlighter,
  HelpCircle,
  MessageSquare,
  MoreHorizontal,
  MousePointer2,
  PenLine,
  RotateCw,
  Search,
  Share2,
  Sparkles,
  Square,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import * as api from "../api";
import AiAssistant from "../components/AiAssistant";
import { getCurrentRouteHash } from "../utils/navigation";

/** 批阅状态筛选项 */
type ReviewFilter = "all" | "unreviewed" | "reviewed" | "unsubmitted";
/** 详情页标签类型 */
type DetailTab = "detail" | "ai" | "review";

/** 作业详情页加载状态 */
type HomeworkPageState = {
  loading: boolean;
  error: string;
  detail: api.HomeworkDetail | null;
  fallbackMode: boolean;
  todo: string;
};

const initialState: HomeworkPageState = {
  loading: true,
  error: "",
  detail: null,
  fallbackMode: false,
  todo: "",
};

const statusFilters: Array<{ key: ReviewFilter; label: string }> = [
  { key: "all", label: "全部" },
  { key: "unreviewed", label: "未批" },
  { key: "reviewed", label: "已批" },
  { key: "unsubmitted", label: "未交" },
];

const submitStatusOptions = ["不限", "按时交", "超时交", "未交"];
const similarityOptions = ["不限", "0-50%", "50%-70%", "70%-90%", "90%以上"];
const shareStatusOptions = ["不限", "已分享", "未分享"];
const memberGroupOptions = ["不限", "默认分组"];

/** 教师作业详情页组件属性 */
interface TeacherHomeworkDetailProps {
  showAiAssistant?: boolean;
}

export default function TeacherHomeworkDetail({
  showAiAssistant = true,
}: TeacherHomeworkDetailProps) {
  const route = getHomeworkRouteParams();
  const [state, setState] = React.useState<HomeworkPageState>(initialState);
  const [activeTab, setActiveTab] = React.useState<DetailTab>(route.tabIndex === "review" ? "review" : "detail");
  const [reviewFilter, setReviewFilter] = React.useState<ReviewFilter>("all");
  const [search, setSearch] = React.useState("");
  const [submitStatus, setSubmitStatus] = React.useState("不限");
  const [similarity, setSimilarity] = React.useState("不限");
  const [shareStatus, setShareStatus] = React.useState("不限");
  const [memberGroup, setMemberGroup] = React.useState("不限");
  const [wordMin, setWordMin] = React.useState("");
  const [wordMax, setWordMax] = React.useState("");
  const [hideScore, setHideScore] = React.useState(true);
  const [notice, setNotice] = React.useState("");
  const [reviewTarget, setReviewTarget] = React.useState<api.HomeworkSubmission | null>(null);

  React.useEffect(() => {
    setActiveTab(route.tabIndex === "review" ? "review" : "detail");
  }, [route.tabIndex]);

  React.useEffect(() => {
    let active = true;

    if (!route.courseId || !route.homeworkId) {
      setState({
        loading: false,
        error: "作业参数缺失",
        detail: null,
        fallbackMode: false,
        todo: "",
      });
      return () => {
        active = false;
      };
    }

    setState(initialState);
    setNotice("");

    api.getHomeworkDetail(route.courseId, route.homeworkId)
      .then((res) => {
        if (!active) return;
        setState({
          loading: false,
          error: "",
          detail: normalizeHomeworkDetail(res.data),
          fallbackMode: false,
          todo: "",
        });
      })
      .catch(async () => {
        try {
          const fallback = await loadFallbackHomeworkDetail(route.courseId, route.homeworkId);
          if (!active) return;
          setState({
            loading: false,
            error: "",
            detail: fallback.detail,
            fallbackMode: true,
            todo: fallback.todo,
          });
        } catch (error) {
          if (!active) return;
          setState({
            loading: false,
            error: getErrorMessage(error, "作业详情加载失败"),
            detail: null,
            fallbackMode: false,
            todo: "",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [route.courseId, route.homeworkId]);

  const detail = state.detail;
  const course = detail?.course || null;
  const activity = detail?.activity || null;
  const stats = React.useMemo(() => buildReviewStats(detail), [detail]);
  const visibleRows = React.useMemo(
    () => filterRows(detail?.submissions || [], reviewFilter, search, submitStatus, similarity, wordMin, wordMax),
    [detail?.submissions, reviewFilter, search, submitStatus, similarity, wordMin, wordMax],
  );

  const courseHref = route.courseId ? `/#/teacher-course/${encodeURIComponent(route.courseId)}` : "/#/teacher-dashboard";
  const title = activity?.title || "作业详情";
  const deadline = getHomeworkDeadline(activity);
  const assignmentType = activity?.assignmentType || "--";
  const totalScore = getHomeworkTotalScore(detail);
  const checkMode = readString(activity, ["checkMode", "checkName", "plagiarismCheck"]) || "TODO: 查重接口";

  /** 显示待处理提示 */
  const showTodoNotice = (message: string) => {
    setNotice(message);
  };

  const updateReviewedSubmission = (submission: api.HomeworkSubmission) => {
    setState((current) => {
      if (!current.detail) return current;
      const submissions = current.detail.submissions.map((row) => (row.id === submission.id ? submission : row));
      return {
        ...current,
        detail: {
          ...current.detail,
          stats: buildStatsFromRows(submissions, current.detail.stats?.total),
          submissions,
        },
      };
    });
    setReviewTarget(null);
    setNotice("批阅结果已保存");
  };

  return (
    <div className="homework-detail-page">
      <main className="homework-detail-scroll">
        <div className="homework-detail-workbench">
          <div className="homework-detail-tabs" role="tablist" aria-label="作业详情菜单">
            <button type="button" className={activeTab === "detail" ? "active" : ""} onClick={() => setActiveTab("detail")}>
              详情
            </button>
            <button type="button" className={activeTab === "ai" ? "active" : ""} onClick={() => setActiveTab("ai")}>
              AI批阅设置
            </button>
            <button type="button" className={activeTab === "review" ? "active" : ""} onClick={() => setActiveTab("review")}>
              批阅
            </button>
          </div>

          {notice ? (
            <div className="homework-detail-notice" role="alert">
              <span>{notice}</span>
              <button type="button" onClick={() => setNotice("")}>关闭</button>
            </div>
          ) : null}

          {state.loading ? (
            <HomeworkDetailState text="作业详情加载中..." />
          ) : state.error || !detail || !activity ? (
            <HomeworkDetailState text={state.error || "作业未找到"} href={courseHref} />
          ) : activeTab !== "review" ? (
            <HomeworkTodoPanel
              tab={activeTab}
              title={title}
              content={activity.content}
              onNotice={showTodoNotice}
            />
          ) : (
            <section className="homework-detail-review" aria-label="作业批阅列表">
              <header className="homework-detail-summary">
                <div className="homework-detail-summary-main">
                  <div className="homework-detail-title-row">
                    <h1>{title}</h1>
                    <button type="button" onClick={() => showTodoNotice("TODO: 编辑作业接口未接入")}>编辑</button>
                  </div>
                  <div className="homework-detail-meta-row">
                    <span>截至: {deadline || "--"}</span>
                    <span>{assignmentType}</span>
                    <span>{formatScoreChip(totalScore)}</span>
                    <span>{checkMode}</span>
                  </div>
                </div>
                <div className="homework-detail-summary-actions">
                  <label className="homework-detail-switch">
                    <input
                      type="checkbox"
                      checked={hideScore}
                      onChange={(event) => setHideScore(event.target.checked)}
                    />
                    <span aria-hidden="true" />
                    <em>对学生隐藏成绩</em>
                  </label>
                  <button type="button" className="homework-detail-report-btn" onClick={() => showTodoNotice("TODO: 下载作业报表接口未接入")}>
                    <Download size={15} />
                    <span>下载作业报表</span>
                  </button>
                </div>
              </header>

              {state.fallbackMode ? (
                <div className="homework-detail-todo">
                  {state.todo || "TODO: 当前使用课程活动与成员接口降级展示，提交状态和批阅明细等待后端接口接入。"}
                </div>
              ) : null}

              <section className="homework-detail-filter-block">
                <div className="homework-detail-filter-top">
                  <div className="homework-detail-status-pills" role="tablist" aria-label="批阅状态筛选">
                    {statusFilters.map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        className={reviewFilter === item.key ? "active" : ""}
                        onClick={() => setReviewFilter(item.key)}
                      >
                        {item.label} ({formatCount(stats[item.key])})
                      </button>
                    ))}
                  </div>
                  <label className="homework-detail-search">
                    <input
                      type="search"
                      placeholder="学生姓名搜索"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />
                    <Search size={17} />
                  </label>
                </div>

                <div className="homework-detail-filter-grid">
                  <FilterSelect label="提交状态" value={submitStatus} options={submitStatusOptions} onChange={setSubmitStatus} />
                  <FilterSelect label="相似度" value={similarity} options={similarityOptions} onChange={setSimilarity} />
                  <FilterSelect label="分享状态" value={shareStatus} options={shareStatusOptions} onChange={setShareStatus} />
                  <FilterSelect label="按成员分组" value={memberGroup} options={memberGroupOptions} onChange={setMemberGroup} />
                  <label className="homework-detail-word-range">
                    <span>作业字数</span>
                    <input inputMode="numeric" placeholder="字数" value={wordMin} onChange={(event) => setWordMin(event.target.value)} />
                    <i>-</i>
                    <input inputMode="numeric" placeholder="字数" value={wordMax} onChange={(event) => setWordMax(event.target.value)} />
                  </label>
                </div>
              </section>

              <section className="homework-detail-batchbar">
                <div className="homework-detail-batch-left">
                  <ActionButton label="批量给分" menu onClick={() => showTodoNotice("TODO: 批量给分接口未接入")} />
                  <ActionButton label="打回作业" onClick={() => showTodoNotice("TODO: 打回作业接口未接入")} />
                  <ActionButton label="下载" menu onClick={() => showTodoNotice("TODO: 下载作业接口未接入")} />
                  <ActionButton label="AI重阅" menu onClick={() => showTodoNotice("TODO: AI重阅接口未接入")} />
                  <button className="homework-detail-action disabled" type="button" disabled>变更为已交</button>
                </div>
                <div className="homework-detail-batch-right">
                  <ActionButton label="更多工具" menu onClick={() => showTodoNotice("TODO: 更多工具接口未接入")} />
                  <button className="homework-detail-primary-action" type="button" onClick={() => showTodoNotice("TODO: 一键催交接口未接入")}>
                    一键催交
                  </button>
                </div>
              </section>

              <HomeworkReviewTable
                rows={visibleRows}
                totalScore={totalScore}
                onNotice={showTodoNotice}
                onReview={setReviewTarget}
              />
              {reviewTarget ? (
                <HomeworkReviewModal
                  courseId={route.courseId}
                  homeworkId={route.homeworkId}
                  row={reviewTarget}
                  totalScore={totalScore}
                  onClose={() => setReviewTarget(null)}
                  onNotice={showTodoNotice}
                  onReviewed={updateReviewedSubmission}
                />
              ) : null}
            </section>
          )}
        </div>
      </main>
      {showAiAssistant ? (
        <AiAssistant
          pageType="teacher-homework-detail"
          pageData={{
            activeTab,
            reviewFilter,
            search,
            courseId: route.courseId,
            homeworkId: route.homeworkId,
            courseName: course?.name || "",
            homeworkTitle: title,
            totalScore: totalScore ?? "",
            visibleSubmissionCount: visibleRows.length,
            reviewedCount: stats.reviewed ?? "",
            unreviewedCount: stats.unreviewed ?? "",
            unsubmittedCount: stats.unsubmitted ?? "",
            fallbackMode: state.fallbackMode,
          }}
        />
      ) : null}
    </div>
  );
}

/** 作业状态占位页 */
function HomeworkDetailState({ text, href }: { text: string; href?: string }) {
  return (
    <section className="homework-detail-state">
      <FileText size={36} />
      <h2>{text}</h2>
      {href ? <a href={href}>返回课程</a> : null}
    </section>
  );
}

/** 作业详情面板（详情/AI 批阅设置） */
function HomeworkTodoPanel({
  tab,
  title,
  content,
  onNotice,
}: {
  tab: DetailTab;
  title: string;
  content: string;
  onNotice: (message: string) => void;
}) {
  const tabTitle = tab === "ai" ? "AI批阅设置" : "作业详情";

  return (
    <section className="homework-detail-placeholder-panel">
      <header>
        <Sparkles size={22} />
        <div>
          <h1>{tabTitle}</h1>
          <p>{title}</p>
        </div>
      </header>
      <div className="homework-detail-placeholder-body">
        {content ? <p>{content}</p> : <p>TODO: 该标签页的官方字段和后端接口仍需补齐。</p>}
        <button type="button" onClick={() => onNotice(`TODO: ${tabTitle}接口未接入`)}>
          查看接口 TODO
        </button>
      </div>
    </section>
  );
}

/** 状态筛选下拉选择器 */
function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="homework-detail-filter-select">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
      <ChevronDown size={16} aria-hidden="true" />
    </label>
  );
}

/** 通用动作按钮 */
function ActionButton({ label, menu = false, onClick }: { label: string; menu?: boolean; onClick: () => void }) {
  return (
    <button className="homework-detail-action" type="button" onClick={onClick}>
      <span>{label}</span>
      {menu ? <ChevronDown size={15} /> : null}
    </button>
  );
}

/** 批阅列表表格 */
function HomeworkReviewTable({
  rows,
  totalScore,
  onNotice,
  onReview,
}: {
  rows: api.HomeworkSubmission[];
  totalScore?: number;
  onNotice: (message: string) => void;
  onReview: (row: api.HomeworkSubmission) => void;
}) {
  return (
    <div className="homework-detail-table-wrap">
      <table className="homework-detail-table">
        <thead>
          <tr>
            <th className="checkbox-col"><input type="checkbox" aria-label="选择全部学生" /></th>
            <th>姓名/学号</th>
            <th>所属标签</th>
            <th>相似度</th>
            <th>提交状态</th>
            <th>字数</th>
            <th>批阅次数</th>
            <th>成绩</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td className="homework-detail-empty-row" colSpan={9}>
                暂无匹配的批阅数据
              </td>
            </tr>
          ) : (
            rows.map((row) => {
              const bucket = getStatusBucket(row.status);
              const rowTotalScore = row.totalScore ?? totalScore;
              return (
                <tr key={row.id || `${row.homeworkId}-${row.studentId}`}>
                  <td className="checkbox-col"><input type="checkbox" aria-label={`选择${row.studentName}`} /></td>
                  <td>
                    <div className="homework-detail-student">
                      <strong>{row.studentName || "--"}</strong>
                      <span>{row.studentNo || row.studentId || "--"}</span>
                    </div>
                  </td>
                  <td>{row.tag || row.groupName || "--"}</td>
                  <td>{formatSimilarity(row.similarity)}</td>
                  <td>{formatSubmitState(row)}</td>
                  <td>{formatOptionalNumber(row.wordCount)}</td>
                  <td>{formatOptionalNumber(row.reviewCount)}</td>
                  <td>
                    <div className="homework-detail-score">
                      <span>{row.score ?? ""}</span>
                      <em>/{rowTotalScore ?? "--"}</em>
                    </div>
                  </td>
                  <td>
                    <div className="homework-detail-row-actions">
                      <button
                        type="button"
                        onClick={() => (bucket === "unsubmitted" ? onNotice("TODO: 催交接口未接入") : onReview(row))}
                      >
                        {bucket === "unsubmitted" ? "催交" : "进入批阅"}
                      </button>
                      <button type="button" aria-label={`${row.studentName}更多操作`} onClick={() => onNotice("TODO: 行更多操作接口未接入")}>
                        <MoreHorizontal size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

/** 作业批阅模态弹窗 */
function HomeworkReviewModal({
  courseId,
  homeworkId,
  row,
  totalScore,
  onClose,
  onNotice,
  onReviewed,
}: {
  courseId: string;
  homeworkId: string;
  row: api.HomeworkSubmission;
  totalScore?: number;
  onClose: () => void;
  onNotice: (message: string) => void;
  onReviewed: (submission: api.HomeworkSubmission) => void;
}) {
  const maxScore = row.totalScore ?? totalScore ?? 100;
  const attachments = React.useMemo(() => row.attachments || [], [row.attachments]);
  const [selectedAttachmentId, setSelectedAttachmentId] = React.useState(attachments[0]?.id || "");
  const [previewText, setPreviewText] = React.useState("");
  const [previewImageUrl, setPreviewImageUrl] = React.useState("");
  const [previewKind, setPreviewKind] = React.useState<"text" | "image" | "pdf" | "other">("other");
  const [previewLoading, setPreviewLoading] = React.useState(false);
  const [score, setScore] = React.useState(row.score == null ? "" : String(row.score));
  const [feedback, setFeedback] = React.useState(row.feedback || "");
  const [saving, setSaving] = React.useState(false);
  const [fileMenuOpen, setFileMenuOpen] = React.useState(false);
  const [downloadMenuOpen, setDownloadMenuOpen] = React.useState(false);
  const [shareOpen, setShareOpen] = React.useState(false);
  const [returnOpen, setReturnOpen] = React.useState(false);
  const [shareReviewedOnly, setShareReviewedOnly] = React.useState(true);
  const [shareAnonymous, setShareAnonymous] = React.useState(true);
  const [returnReason, setReturnReason] = React.useState("");
  const [returning, setReturning] = React.useState(false);
  const [activeTool, setActiveTool] = React.useState("pen");
  const [textMark, setTextMark] = React.useState("高亮");
  const [textMarkOpen, setTextMarkOpen] = React.useState(false);
  const [continuous, setContinuous] = React.useState(false);
  const [markedReviewed, setMarkedReviewed] = React.useState(getStatusBucket(row.status) === "reviewed");

  const selectedAttachment = attachments.find((attachment) => attachment.id === selectedAttachmentId) || attachments[0] || null;

  React.useEffect(() => {
    setSelectedAttachmentId((current) => (
      attachments.some((attachment) => attachment.id === current) ? current : attachments[0]?.id || ""
    ));
  }, [attachments]);

  React.useEffect(() => {
    let cancelled = false;
    let objectUrl = "";

    if (!selectedAttachment?.previewUrl || !selectedAttachment.previewable) {
      setPreviewText("");
      setPreviewImageUrl("");
      setPreviewKind("other");
      return () => {};
    }

    const kind = selectedAttachment.fileKind || "other";
    setPreviewLoading(true);

    if (kind === "doc" || kind === "docx") {
      /* Word文档：后端返回HTML，从<pre>标签提取文本直接展示在DOM中 */
      api.getHomeworkAttachmentText(selectedAttachment.previewUrl)
        .then((html) => {
          if (cancelled) return;
          const match = html.match(/<pre>([\s\S]*?)<\/pre>/);
          const text = match ? match[1].trim() : html.replace(/<[^>]+>/g, "").trim();
          setPreviewText(text || "该文档暂无可提取文本");
          setPreviewKind("text");
        })
        .catch((error) => {
          if (!cancelled) onNotice(getErrorMessage(error, "附件预览加载失败"));
        })
        .finally(() => {
          if (!cancelled) setPreviewLoading(false);
        });
    } else if (kind === "text") {
      /* 文本文件：直接获取文本内容展示在DOM中 */
      api.getHomeworkAttachmentText(selectedAttachment.previewUrl)
        .then((text) => {
          if (cancelled) return;
          setPreviewText(text);
          setPreviewKind("text");
        })
        .catch((error) => {
          if (!cancelled) onNotice(getErrorMessage(error, "附件预览加载失败"));
        })
        .finally(() => {
          if (!cancelled) setPreviewLoading(false);
        });
    } else if (kind === "image") {
      /* 图片：获取blob URL，用<img>展示（alt和src可被抓取） */
      api.getHomeworkAttachmentBlob(selectedAttachment.previewUrl)
        .then((blob) => {
          if (cancelled) return;
          objectUrl = URL.createObjectURL(blob);
          setPreviewImageUrl(objectUrl);
          setPreviewKind("image");
        })
        .catch((error) => {
          if (!cancelled) onNotice(getErrorMessage(error, "附件预览加载失败"));
        })
        .finally(() => {
          if (!cancelled) setPreviewLoading(false);
        });
    } else if (kind === "pdf") {
      setPreviewKind("pdf");
      setPreviewLoading(false);
    } else {
      setPreviewKind("other");
      setPreviewLoading(false);
    }

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [selectedAttachment?.previewUrl, selectedAttachment?.previewable, selectedAttachment?.fileKind, onNotice]);

  const downloadAttachment = async (attachment: api.HomeworkAttachment) => {
    try {
      const blob = await api.getHomeworkAttachmentBlob(attachment.downloadUrl);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = attachment.fileName || "homework-file";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 500);
    } catch (error) {
      onNotice(getErrorMessage(error, "附件下载失败"));
    }
  };

  const downloadAllAttachments = async () => {
    const downloadable = attachments.filter((attachment) => attachment.downloadable);
    if (downloadable.length === 0) {
      onNotice("暂无可下载文件");
      return;
    }
    for (const attachment of downloadable) {
      await downloadAttachment(attachment);
    }
  };

  const saveReview = async () => {
    const scoreText = score.trim();
    const normalizedScore = scoreText ? Number(scoreText) : undefined;
    if (scoreText && Number.isNaN(normalizedScore)) {
      onNotice("请输入有效分数");
      return;
    }
    if (normalizedScore === undefined && !markedReviewed) {
      onNotice("请输入分数或勾选成绩标为已阅");
      return;
    }
    setSaving(true);
    try {
      const result = await api.reviewHomeworkSubmission(courseId, homeworkId, row.id, {
        score: normalizedScore,
        totalScore: normalizedScore === undefined ? undefined : maxScore,
        feedback,
      });
      onReviewed(result.data);
    } catch (error) {
      onNotice(getErrorMessage(error, "保存批阅失败"));
    } finally {
      setSaving(false);
    }
  };

  const returnHomework = async () => {
    setReturning(true);
    try {
      const result = await api.returnHomeworkSubmission(courseId, homeworkId, row.id, {
        feedback: returnReason.trim() || undefined,
      });
      setReturnOpen(false);
      onReviewed(result.data);
      onNotice("作业已打回，学生重新提交后可继续批阅");
    } catch (error) {
      onNotice(getErrorMessage(error, "打回作业失败"));
    } finally {
      setReturning(false);
    }
  };

  return (
    <div className="homework-review-modal-overlay" role="dialog" aria-modal="true" aria-label={`${row.studentName}作业批阅`}>
      <div className="ktp-review-workspace">
        <header className="ktp-review-header">
          <div className="ktp-review-header-left">
            <p>{row.studentName || "学生作业"}</p>
            <div className="ktp-review-file-select">
              <button type="button" onClick={() => setFileMenuOpen((open) => !open)}>
                <span>{selectedAttachment?.fileName || "暂无文件"}</span>
                <ChevronDown size={17} />
              </button>
              <em>1/1</em>
              {fileMenuOpen ? (
                <div className="ktp-review-file-menu">
                  {attachments.length === 0 ? (
                    <span>暂无文件</span>
                  ) : attachments.map((attachment) => (
                    <button
                      key={attachment.id}
                      type="button"
                      onClick={() => {
                        setSelectedAttachmentId(attachment.id);
                        setFileMenuOpen(false);
                      }}
                    >
                      {attachment.fileName}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <div className="ktp-review-header-center">
            <button type="button" aria-label="分享作业" onClick={() => setShareOpen(true)}>
              <Share2 size={22} />
            </button>
            <button type="button" aria-label="私信" onClick={() => onNotice("私信接口暂未接入")}>
              <MessageSquare size={21} />
            </button>
            <div className="ktp-review-download-wrap">
              <button type="button" aria-label="下载" onClick={() => setDownloadMenuOpen((open) => !open)}>
                <Download size={22} />
              </button>
              {downloadMenuOpen ? (
                <div className="ktp-review-download-menu">
                  <button type="button" onClick={() => selectedAttachment && downloadAttachment(selectedAttachment)}>下载当前文件</button>
                  <button type="button" onClick={downloadAllAttachments}>下载所有文件</button>
                  <button type="button" onClick={() => onNotice("下载所有文件批注接口暂未接入")}>
                    下载所有文件批注 <strong>VIP</strong>
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          <div className="ktp-review-header-right">
            <button type="button" className="ktp-review-return-btn" onClick={() => setReturnOpen(true)}>
              打回作业
            </button>
            <label className="ktp-review-score-input">
              <span>成绩：</span>
              <input
                type="number"
                min="0"
                max={maxScore}
                step="0.5"
                value={score}
                onChange={(event) => setScore(event.target.value)}
              />
            </label>
            <div className="ktp-review-student-nav">
              <button type="button" disabled>〈</button>
              <button type="button" disabled>〉</button>
            </div>
            <button type="button" className="ktp-review-close" aria-label="关闭批阅页" onClick={onClose}>
              <X size={22} />
            </button>
          </div>
        </header>

        <main className="ktp-review-main">
          <section className="ktp-review-canvas" aria-label="学生文件预览">
            <div className="ktp-review-paper">
              {previewLoading ? (
                <p className="ktp-review-loading">附件预览加载中...</p>
              ) : previewKind === "text" && previewText ? (
                <div className="ktp-review-text-content" data-filename={selectedAttachment?.fileName || ""}>
                  <h3 className="ktp-review-text-title">{selectedAttachment?.fileName || "作业内容"}</h3>
                  <pre className="ktp-review-text-pre">{previewText}</pre>
                </div>
              ) : previewKind === "image" && previewImageUrl ? (
                <img
                  src={previewImageUrl}
                  alt={selectedAttachment?.fileName || "作业图片"}
                  className="ktp-review-image"
                />
              ) : previewKind === "pdf" ? (
                <div className="ktp-review-download-only">
                  <FileText size={148} />
                  <div>
                    <p>PDF 文档，请下载查看完整内容</p>
                    {selectedAttachment ? (
                      <button type="button" onClick={() => downloadAttachment(selectedAttachment)}>
                        下载 {selectedAttachment.fileName}
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div className="ktp-review-download-only">
                  <FileText size={148} />
                  {selectedAttachment ? (
                    <div>
                      <button type="button" onClick={() => downloadAttachment(selectedAttachment)}>
                        {selectedAttachment.fileName}
                      </button>
                      <span>{formatFileSize(selectedAttachment.sizeBytes)}</span>
                    </div>
                  ) : (
                    <p>该学生暂无作业附件。</p>
                  )}
                </div>
              )}
            </div>
          </section>

          <aside className="ktp-review-side">
            <div className="ktp-review-side-status">
              <p>提交状态：{formatSubmitState(row)}</p>
              <p>查重： {formatSimilarity(row.similarity)}</p>
            </div>
            <div className="ktp-review-side-score">
              <span>成绩</span>
              <div className="ktp-review-side-score-row">
                <input
                  type="number"
                  min="0"
                  max={maxScore}
                  step="0.5"
                  value={score}
                  onChange={(event) => setScore(event.target.value)}
                  placeholder="输入分数"
                />
                <em>/ {maxScore}</em>
              </div>
            </div>
            <button
              type="button"
              className={markedReviewed ? "active" : ""}
              onClick={() => setMarkedReviewed((value) => !value)}
            >
              成绩标为已阅
            </button>
            <label className="ktp-review-feedback">
              <span>老师评语（选填）</span>
              <textarea
                value={feedback}
                onChange={(event) => setFeedback(event.target.value)}
                placeholder="请输入老师评语..."
              />
            </label>
            <button type="button" className="ktp-review-save" onClick={saveReview} disabled={saving}>
              {saving ? "保存中..." : "保存批阅"}
            </button>
          </aside>
        </main>

        <footer className="ktp-review-footer">
          <nav className="ktp-review-tools" aria-label="批注工具">
            {[
              ["arrow", "箭头"],
              ["check", "打钩"],
              ["cross", "打叉"],
              ["half", "对一半"],
              ["doubt", "疑问"],
              ["pen", "涂写"],
              ["rect", "矩形"],
              ["ellipse", "椭圆"],
              ["comment", "批注"],
            ].map(([key, label], index) => (
              <React.Fragment key={key}>
                {index === 6 ? <span className="ktp-review-separator">|</span> : null}
                <button
                  type="button"
                  className={activeTool === key ? "active" : ""}
                  title={label}
                  onClick={() => setActiveTool(key)}
                >
                  {renderReviewToolIcon(key)}
                </button>
              </React.Fragment>
            ))}
            <span className="ktp-review-separator">|</span>
            <button
              type="button"
              className={activeTool === "mark" ? "active" : ""}
              title={textMark}
              onClick={() => setActiveTool("mark")}
            >
              <Highlighter size={18} />
            </button>
            <span className="ktp-review-mark-wrap">
              <button type="button" className="ktp-review-mark-arrow" aria-label="展开文本标注菜单" onClick={() => setTextMarkOpen((open) => !open)}>
                <ChevronDown size={14} />
              </button>
              {textMarkOpen ? (
                <span className="ktp-review-mark-menu">
                  {["下划线", "删除线", "高亮"].map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={textMark === item ? "active" : ""}
                      onClick={() => {
                        setTextMark(item);
                        setActiveTool("mark");
                        setTextMarkOpen(false);
                      }}
                    >
                      {item}
                    </button>
                  ))}
                </span>
              ) : null}
            </span>
            <span className="ktp-review-separator">|</span>
            <label className="ktp-review-continuous">
              <span>连续批注</span>
              <input type="checkbox" checked={continuous} onChange={(event) => setContinuous(event.target.checked)} />
              <i aria-hidden="true" />
            </label>
          </nav>
          <label className="ktp-review-page-jump">
            <input value="1" readOnly />
            <span>/1</span>
          </label>
          <div className="ktp-review-zoom">
            <button type="button" aria-label="缩小" onClick={() => onNotice("缩放预览由浏览器处理")}>
              <ZoomOut size={15} />
            </button>
            <span />
            <button type="button" aria-label="放大" onClick={() => onNotice("缩放预览由浏览器处理")}>
              <ZoomIn size={15} />
            </button>
          </div>
        </footer>

        {shareOpen ? (
          <div className="ktp-review-dialog-layer">
            <section className="ktp-review-dialog share" aria-label="分享作业">
              <h3>确定要分享该生作业吗？</h3>
              <label>
                <input type="checkbox" checked={shareReviewedOnly} onChange={(event) => setShareReviewedOnly(event.target.checked)} />
                <span>已批阅的同学才能看见，防止抄袭。</span>
              </label>
              <label>
                <input type="checkbox" checked={shareAnonymous} onChange={(event) => setShareAnonymous(event.target.checked)} />
                <span>匿名分享，显示该生名字为『***学生』</span>
              </label>
              <input type="text" placeholder="分享理由（选填）..." />
              <footer>
                <button type="button" onClick={() => setShareOpen(false)}>取消</button>
                <button type="button" className="primary" onClick={() => onNotice("分享作业接口暂未接入")}>分享</button>
              </footer>
            </section>
          </div>
        ) : null}

        {returnOpen ? (
          <div className="ktp-review-dialog-layer">
            <section className="ktp-review-dialog return" aria-label="打回作业">
              <h3>确定要打回作业？</h3>
              <p>该学生需要重新提交作业以便批阅成绩</p>
              <input
                type="text"
                value={returnReason}
                onChange={(event) => setReturnReason(event.target.value)}
                placeholder="打回作业理由（选填）..."
              />
              <footer>
                <button type="button" onClick={() => setReturnOpen(false)}>取消</button>
                <button type="button" className="primary" onClick={returnHomework} disabled={returning}>
                  {returning ? "打回中..." : "确定"}
                </button>
              </footer>
            </section>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** 渲染批注工具图标 */
function renderReviewToolIcon(tool: string) {
  if (tool === "arrow") return <MousePointer2 size={18} />;
  if (tool === "check") return <Check size={18} />;
  if (tool === "cross") return <X size={18} />;
  if (tool === "half") return <RotateCw size={18} />;
  if (tool === "doubt") return <HelpCircle size={18} />;
  if (tool === "pen") return <PenLine size={18} />;
  if (tool === "rect") return <Square size={18} />;
  if (tool === "ellipse") return <Circle size={18} />;
  return <MessageSquare size={18} />;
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
    courseRole: params.get("courserole") || params.get("courseRole") || "",
    type: params.get("type") || "",
    tabIndex: params.get("tabIndex") || "",
  };
}

/** 降级加载作业详情（通过课程活动与成员接口拼凑数据） */
async function loadFallbackHomeworkDetail(courseId: string, homeworkId: string) {
  const [courseResult, activitiesResult, membersResult] = await Promise.allSettled([
    api.getCourseDetail(courseId),
    api.getCourseActivities(courseId),
    api.getCourseMembers(courseId),
  ]);

  if (courseResult.status !== "fulfilled") {
    throw courseResult.reason;
  }

  const course = courseResult.value.data;
  const activities = activitiesResult.status === "fulfilled" ? activitiesResult.value.data || [] : [];
  const members = membersResult.status === "fulfilled" ? membersResult.value.data || [] : [];
  const activity = findHomeworkActivity(activities, homeworkId);

  if (!activity) {
    throw new Error("未从课程活动接口找到该作业");
  }

  const studentMembers = members.filter((member) => member.role === "student");
  const submissions = studentMembers.map((member) => ({
    id: `${homeworkId}:${member.id}`,
    homeworkId,
    studentId: member.id,
    studentName: member.name,
    avatar: member.avatar,
    status: "unknown",
  }));

  const stats = buildFallbackStats(activity, studentMembers.length || course.members);

  return {
    detail: normalizeHomeworkDetail({
      course,
      activity,
      stats,
      submissions,
    }),
    todo: "TODO: 后端尚未提供作业提交/批阅明细接口，当前由课程活动和成员接口降级展示；提交状态、分数、字数、相似度等待 /courses/:courseId/homeworks/:homeworkId 接入。",
  };
}

/** 标准化作业详情数据结构 */
function normalizeHomeworkDetail(detail: api.HomeworkDetail): api.HomeworkDetail {
  return {
    ...detail,
    submissions: detail.submissions || [],
  };
}

/** 从活动列表中查找作业活动 */
function findHomeworkActivity(activities: api.Activity[], homeworkId: string) {
  if (homeworkId) return activities.find((activity) => activity.id === homeworkId && activity.type === "homework") || null;
  return activities.find((activity) => activity.type === "homework") || null;
}

/** 基于活动统计字段构建回退统计数据 */
function buildFallbackStats(activity: api.Activity, memberCount: number): api.HomeworkDetailStats {
  const reviewed = activity.gradedCount;
  const unreviewed = activity.ungradedCount;
  const unsubmitted = activity.unsubmittedCount;
  const knownTotal = [reviewed, unreviewed, unsubmitted].every((value) => typeof value === "number")
    ? Number(reviewed) + Number(unreviewed) + Number(unsubmitted)
    : undefined;

  return {
    total: knownTotal ?? (memberCount > 0 ? memberCount : undefined),
    reviewed,
    unreviewed,
    unsubmitted,
  };
}

/** 汇总批阅统计数据 */
function buildReviewStats(detail: api.HomeworkDetail | null): Record<ReviewFilter, number | undefined> {
  if (!detail) return { all: undefined, reviewed: undefined, unreviewed: undefined, unsubmitted: undefined };

  const stats = detail.stats || {};
  const rows = detail.submissions || [];
  const knownRows = rows.filter((row) => getStatusBucket(row.status) !== "unknown");
  const computed = knownRows.length > 0 ? {
    reviewed: knownRows.filter((row) => getStatusBucket(row.status) === "reviewed").length,
    unreviewed: knownRows.filter((row) => getStatusBucket(row.status) === "unreviewed").length,
    unsubmitted: knownRows.filter((row) => getStatusBucket(row.status) === "unsubmitted").length,
  } : { reviewed: undefined, unreviewed: undefined, unsubmitted: undefined };

  const reviewed = stats.reviewed ?? detail.activity.gradedCount ?? computed.reviewed;
  const unreviewed = stats.unreviewed ?? detail.activity.ungradedCount ?? computed.unreviewed;
  const unsubmitted = stats.unsubmitted ?? detail.activity.unsubmittedCount ?? computed.unsubmitted;
  const sum = [reviewed, unreviewed, unsubmitted].every((value) => typeof value === "number")
    ? Number(reviewed) + Number(unreviewed) + Number(unsubmitted)
    : undefined;
  const all = stats.total ?? sum ?? (rows.length > 0 ? rows.length : undefined);

  return { all, reviewed, unreviewed, unsubmitted };
}

/** 基于提交行重新计算统计数据 */
function buildStatsFromRows(rows: api.HomeworkSubmission[], total?: number): api.HomeworkDetailStats {
  const reviewed = rows.filter((row) => getStatusBucket(row.status) === "reviewed").length;
  const unreviewed = rows.filter((row) => getStatusBucket(row.status) === "unreviewed").length;
  const unsubmitted = rows.filter((row) => getStatusBucket(row.status) === "unsubmitted").length;
  return {
    total: total ?? rows.length,
    reviewed,
    unreviewed,
    unsubmitted,
    submitted: reviewed + unreviewed,
  };
}

/** 过滤批阅列表记录 */
function filterRows(
  rows: api.HomeworkSubmission[],
  filter: ReviewFilter,
  search: string,
  submitStatus: string,
  similarity: string,
  wordMin: string,
  wordMax: string,
) {
  const query = search.trim().toLowerCase();
  const min = parseNumber(wordMin);
  const max = parseNumber(wordMax);

  return rows.filter((row) => {
    const bucket = getStatusBucket(row.status);
    if (filter !== "all" && bucket !== filter) return false;
    if (query) {
      const name = `${row.studentName || ""} ${row.studentNo || ""} ${row.studentId || ""}`.toLowerCase();
      if (!name.includes(query)) return false;
    }
    if (submitStatus !== "不限" && !formatSubmitState(row).includes(submitStatus.replace("交", ""))) return false;
    if (similarity !== "不限" && !matchSimilarity(row.similarity, similarity)) return false;
    if (typeof min === "number" && (typeof row.wordCount !== "number" || row.wordCount < min)) return false;
    if (typeof max === "number" && (typeof row.wordCount !== "number" || row.wordCount > max)) return false;
    return true;
  });
}

/** 映射批阅状态到分组 */
function getStatusBucket(status: string | undefined): ReviewFilter | "unknown" {
  const value = (status || "").toLowerCase();
  if (["reviewed", "graded", "已批", "已批完"].includes(value)) return "reviewed";
  if (["submitted", "unreviewed", "pending_review", "未批", "未批完", "提交"].includes(value)) return "unreviewed";
  if (["draft", "unsubmitted", "missing", "未交"].includes(value)) return "unsubmitted";
  if (["returned", "late", "被打回", "超时交"].includes(value)) return "unreviewed";
  return "unknown";
}

/** 解析提交状态文本 */
function formatSubmitState(row: api.HomeworkSubmission) {
  const bucket = getStatusBucket(row.status);
  const status = (row.status || "").toLowerCase();
  if (bucket === "unsubmitted") return "未交";
  if (status === "returned" || status === "被打回") return "已打回";
  if (bucket === "reviewed") return "已批";
  if (row.submittedAt) return `${formatShortDateTime(row.submittedAt)} 提交`;
  if (bucket === "unreviewed") return "提交";
  return "--";
}

/** 格式化相似度数值 */
function formatSimilarity(value: api.HomeworkSubmission["similarity"]) {
  if (typeof value === "number") return `${value}%`;
  if (typeof value === "string" && value.trim()) return value;
  return "--";
}

/** 匹配相似度区间范围 */
function matchSimilarity(value: api.HomeworkSubmission["similarity"], range: string) {
  const numeric = typeof value === "number" ? value : Number(String(value || "").replace("%", ""));
  if (Number.isNaN(numeric)) return false;
  if (range === "0-50%") return numeric >= 0 && numeric < 50;
  if (range === "50%-70%") return numeric >= 50 && numeric < 70;
  if (range === "70%-90%") return numeric >= 70 && numeric < 90;
  if (range === "90%以上") return numeric >= 90;
  return true;
}

/** 读取作业截止时间 */
function getHomeworkDeadline(activity: api.Activity | null) {
  if (!activity) return "";
  return formatDateTime(activity.deadline || activity.dueAt || activity.endTime || "");
}

/** 读取作业总分 */
function getHomeworkTotalScore(detail: api.HomeworkDetail | null) {
  if (!detail) return undefined;
  const activityScore = readNumber(detail.activity, ["totalScore", "score", "fullScore"]);
  if (typeof activityScore === "number") return activityScore;
  return detail.submissions.find((row) => typeof row.totalScore === "number")?.totalScore;
}

/** 分数标签格式化 */
function formatScoreChip(score?: number) {
  return typeof score === "number" ? `${score}分` : "--分";
}

/** 数量值格式化 */
function formatCount(value?: number) {
  return typeof value === "number" ? String(value) : "--";
}

/** 可选数值格式化 */
function formatOptionalNumber(value?: number) {
  return typeof value === "number" ? String(value) : "--";
}

/** 文件大小可读格式化 */
function formatFileSize(value?: number) {
  if (typeof value !== "number") return "";
  if (value < 1024) return `${value}B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)}KB`;
  return `${(value / 1024 / 1024).toFixed(1)}MB`;
}

/** 完整日期时间格式化 */
function formatDateTime(value: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (num: number) => String(num).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 简化日期时间格式化 */
function formatShortDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (num: number) => String(num).padStart(2, "0");
  return `${String(date.getFullYear()).slice(2)}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 字符串转可解析数值 */
function parseNumber(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const number = Number(trimmed);
  return Number.isNaN(number) ? undefined : number;
}

/** 读取字符串字段（按优先级键名查找） */
function readString(source: unknown, keys: string[]) {
  const value = readRecordValue(source, keys);
  return typeof value === "string" && value.trim() ? value.trim() : "";
}

/** 读取数字字段（按优先级键名查找） */
function readNumber(source: unknown, keys: string[]) {
  const value = readRecordValue(source, keys);
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim()) {
    const number = Number(value);
    return Number.isNaN(number) ? undefined : number;
  }
  return undefined;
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
