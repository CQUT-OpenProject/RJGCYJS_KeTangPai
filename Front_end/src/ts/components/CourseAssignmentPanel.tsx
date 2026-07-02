/** 作业布置编辑器面板 — 富文本编辑、附件上传与作业发布 */
import React from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  Code2,
  Download,
  FileText,
  FileUp,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  ListTree,
  Maximize2,
  Palette,
  Plus,
  Quote,
  Sigma,
  Table2,
  Type,
  Underline,
  X,
} from "lucide-react";
import type { Activity } from "../api";

/** 包含作业特有属性的活动类型 */
type AssignmentActivity = Activity & {
  deadline?: string;
  dueAt?: string;
  endTime?: string;
  status?: string;
  assignmentType?: string;
  gradedCount?: number;
  ungradedCount?: number;
  unsubmittedCount?: number;
};

/** 作业创建请求参数 */
export interface AssignmentCreatePayload {
  title: string;
  content: string;
  attachments?: File[];
  deadline?: string;
  assignmentType?: string;
  totalScore?: number;
  status?: string;
}

/** 作业面板组件属性 */
interface CourseAssignmentPanelProps {
  activities: Activity[];
  courseId?: string;
  memberCount: number;
  onNotice?: (message: string) => void;
  onCreateAssignment?: (payload: AssignmentCreatePayload) => Promise<void>;
  onDeleteAssignment?: (assignmentId: string) => Promise<void>;
}

/** 下拉菜单名称 */
type DropdownName = "sort" | "download" | null;

/** 作业列表视图数据 */
interface AssignmentView {
  id: string;
  title: string;
  status: string;
  deadline: string;
  assignmentType: string;
  gradedCount: number;
  ungradedCount: number;
  unsubmittedCount: number;
  content: string;
}

/** 作业附件草稿 */
interface AssignmentAttachmentDraft {
  id: string;
  file: File;
  previewUrl?: string;
  isImage: boolean;
}

/** 富文本编辑器下拉菜单名称 */
type RichDropdownName = "foreColor" | "backColor" | "fontSize" | "table" | null;

const sortOptions = ["按添加时间升序", "按添加时间降序", "按名称升序", "按名称降序"];
const rowMenuOptions = ["编辑", "移动到章节", "保存到备课区", "删除"];
const assignmentTypes = [
  { label: "个人作业", help: "学生个人独立完成并提交" },
  { label: "小组作业", help: "学生以小组为单位完成并提交" },
  { label: "评审型作业", help: "学生提交后进行互评", vip: true },
  { label: "AI编程作业", help: "支持编程题发布与在线评测" },
  { label: "AI写作作业", help: "支持写作训练与AI辅助批阅" },
  { label: "高级问题作业", help: "支持复杂题型组合发布" },
];
const richColorPalette = [
  { label: "浅绿色", value: "#bfedd2" },
  { label: "浅黄色", value: "#fbeeb8" },
  { label: "浅红色", value: "#f8cac6" },
  { label: "浅紫色", value: "#eccafa" },
  { label: "浅蓝色", value: "#c2e0f4" },
  { label: "绿色", value: "#2dc26b" },
  { label: "黄色", value: "#f1c40f" },
  { label: "红色", value: "#e03e2d" },
  { label: "紫色", value: "#b96ad9" },
  { label: "蓝色", value: "#3598db" },
  { label: "深蓝绿色", value: "#169179" },
  { label: "橙色", value: "#e67e23" },
  { label: "深红色", value: "#ba372a" },
  { label: "深紫色", value: "#843fa1" },
  { label: "深蓝色", value: "#236fa1" },
  { label: "浅灰色", value: "#ecf0f1" },
  { label: "中灰色", value: "#ced4d9" },
  { label: "灰色", value: "#95a5a6" },
  { label: "深灰色", value: "#7e8c8d" },
  { label: "海军蓝", value: "#34495e" },
  { label: "黑色", value: "#000000" },
  { label: "白色", value: "#ffffff" },
];
const fontSizeOptions = ["12px", "14px", "16px", "18px", "24px", "32px"];
const tableOptions = [
  { label: "2 x 2", rows: 2, cols: 2 },
  { label: "3 x 3", rows: 3, cols: 3 },
  { label: "4 x 4", rows: 4, cols: 4 },
];
const MAX_ASSIGNMENT_SCORE = 9999;

/** 作业面板主入口 */
export default function CourseAssignmentPanel({ activities, courseId, memberCount, onNotice, onCreateAssignment, onDeleteAssignment }: CourseAssignmentPanelProps) {
  const [openDropdown, setOpenDropdown] = React.useState<DropdownName>(null);
  const [openRowMenu, setOpenRowMenu] = React.useState<string | null>(null);
  const [batchMode, setBatchMode] = React.useState(false);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const assignments = React.useMemo(
    () => buildAssignments(activities, memberCount),
    [activities, memberCount],
  );

  /** 关闭下拉菜单 */
  const closeMenus = () => {
    setOpenDropdown(null);
    setOpenRowMenu(null);
  };

  /** 提示消息通道 */
  const showNotice = (message: string) => {
    onNotice?.(message);
    closeMenus();
  };

  /** 删除作业 */
  const handleDeleteAssignment = async (assignmentId: string, title: string) => {
    if (!onDeleteAssignment) {
      showNotice("删除作业接口暂未接入");
      return;
    }
    if (!window.confirm(`确定要删除作业「${title}」吗？删除后不可恢复。`)) {
      closeMenus();
      return;
    }
    setDeletingId(assignmentId);
    try {
      await onDeleteAssignment(assignmentId);
      showNotice("作业已删除");
    } catch (error) {
      onNotice?.(error instanceof Error ? error.message : "删除作业失败");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="ktp-assignment-panel" onMouseDown={closeMenus}>
      <header className="ktp-assignment-head">
        <h3>共{assignments.length}个活动</h3>
        <div className="ktp-assignment-actions" onMouseDown={(event) => event.stopPropagation()}>
          <div className="ktp-assignment-dropdown">
            <button
              type="button"
              className="ktp-assignment-text-btn"
              aria-haspopup="menu"
              aria-expanded={openDropdown === "sort"}
              onClick={() => setOpenDropdown((current) => current === "sort" ? null : "sort")}
            >
              <ListTree size={15} />
              <span>排序</span>
            </button>
            {openDropdown === "sort" ? (
              <div className="ktp-assignment-menu sort-menu" role="menu">
                {sortOptions.map((option) => (
                  <button key={option} type="button" role="menuitem" onClick={() => showNotice(`${option}已应用`)}>
                    {option}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <button type="button" className={"ktp-assignment-batch-btn" + (batchMode ? " active" : "")} onClick={() => setBatchMode((enabled) => !enabled)}>
            <span className="ktp-assignment-check-mark">✓</span>
            <span>批量操作</span>
          </button>

          <div className="ktp-assignment-dropdown">
            <button
              type="button"
              className="ktp-assignment-download-btn"
              aria-haspopup="menu"
              aria-expanded={openDropdown === "download"}
              onClick={() => setOpenDropdown((current) => current === "download" ? null : "download")}
            >
              <Download size={15} />
              <span>下载所有作业</span>
              <ChevronDown size={14} />
            </button>
            {openDropdown === "download" ? (
              <div className="ktp-assignment-menu download-menu" role="menu">
                <button type="button" role="menuitem" onClick={() => showNotice("下载所有作业内容需要开通VIP")}>
                  下载所有作业内容<span>VIP</span>
                </button>
                <button type="button" role="menuitem" onClick={() => showNotice("下载所有作业内容（含批注）需要开通VIP")}>
                  下载所有作业内容（含批注）<span>VIP</span>
                </button>
              </div>
            ) : null}
          </div>

          <button type="button" className="ktp-assignment-add-btn" onClick={() => setModalOpen(true)}>
            <Plus size={16} />
            <span>添加作业</span>
          </button>
          <button type="button" className="ktp-assignment-thaw-btn" onClick={() => showNotice("解冻所有作业功能暂未开放")}>
            解冻所有作业
          </button>
        </div>
      </header>

      <div className="ktp-assignment-content-scroll">
        {batchMode ? (
          <div className="ktp-assignment-batch-bar">
            <span>已进入批量操作模式</span>
            <button type="button" onClick={() => showNotice("批量发布作业功能暂未开放")}>批量发布作业</button>
            <button type="button" onClick={() => setBatchMode(false)}>取消</button>
          </div>
        ) : null}

        {assignments.length === 0 ? (
          <div className="ktp-assignment-empty">暂无作业内容</div>
        ) : (
          <ul className="ktp-assignment-list">
            {assignments.map((assignment) => (
              <li key={assignment.id} className="ktp-assignment-item">
                {batchMode ? <label className="ktp-assignment-checkbox"><input type="checkbox" aria-label={`选择${assignment.title}`} /></label> : null}
                <div className="ktp-assignment-kind">
                  <div className="ktp-assignment-kind-icon">
                    <FileText size={24} />
                  </div>
                  <span>作业</span>
                </div>

                <div className="ktp-assignment-info">
                  <h4>
                    {courseId ? (
                      <a className="ktp-assignment-title-link" href={buildHomeworkHref(courseId, assignment.id)}>
                        {assignment.title}
                      </a>
                    ) : (
                      assignment.title
                    )}
                  </h4>
                  <div className="ktp-assignment-meta">
                    <span>{assignment.status}</span>
                    <i />
                    <span>提交截止时间：{assignment.deadline}</span>
                    <i />
                    <span>{assignment.assignmentType}</span>
                  </div>
                  {assignment.content ? <p>{assignment.content}</p> : null}
                </div>

                <div className="ktp-assignment-stats">
                  <button type="button" onClick={() => showNotice("已批完名单暂未开放")}>
                    <strong>{assignment.gradedCount}</strong>
                    <span>已批完</span>
                  </button>
                  <button type="button" onClick={() => showNotice("未批完名单暂未开放")}>
                    <strong>{assignment.ungradedCount}</strong>
                    <span>未批完</span>
                  </button>
                  <button type="button" onClick={() => showNotice("未交名单暂未开放")}>
                    <strong>{assignment.unsubmittedCount}</strong>
                    <span>未交</span>
                  </button>
                </div>

                <div className="ktp-assignment-row-more" onMouseDown={(event) => event.stopPropagation()}>
                  <button type="button" onClick={() => setOpenRowMenu((current) => current === assignment.id ? null : assignment.id)}>
                    更多
                  </button>
                  {openRowMenu === assignment.id ? (
                    <div className="ktp-assignment-menu row-menu" role="menu">
                      {rowMenuOptions.map((option) => {
                        if (option === "编辑") {
                          return (
                            <button
                              key={option}
                              type="button"
                              role="menuitem"
                              disabled={deletingId === assignment.id}
                              onClick={() => handleDeleteAssignment(assignment.id, assignment.title)}
                            >
                              {deletingId === assignment.id ? "删除中..." : option}
                            </button>
                          );
                        }
                        return (
                          <button key={option} type="button" role="menuitem" onClick={() => showNotice(`${option}作业功能暂未开放`)}>
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {modalOpen ? (
        <AssignmentEditModal
          onClose={() => setModalOpen(false)}
          onNotice={onNotice}
          onCreateAssignment={onCreateAssignment}
        />
      ) : null}
    </section>
  );
}

/** 作业编辑弹窗 */
function AssignmentEditModal({
  onClose,
  onNotice,
  onCreateAssignment,
}: {
  onClose: () => void;
  onNotice?: (message: string) => void;
  onCreateAssignment?: (payload: AssignmentCreatePayload) => Promise<void>;
}) {
  const [selectedType, setSelectedType] = React.useState("个人作业");
  const [title, setTitle] = React.useState("");
  const [content, setContent] = React.useState("");
  const [referenceContent, setReferenceContent] = React.useState("");
  const [attachments, setAttachments] = React.useState<AssignmentAttachmentDraft[]>([]);
  const [deadline, setDeadline] = React.useState("");
  const [totalScore, setTotalScore] = React.useState("100");
  const [publishNow, setPublishNow] = React.useState(false);
  const [referenceOpen, setReferenceOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const selectedTypeMeta = assignmentTypes.find((type) => type.label === selectedType) || assignmentTypes[0];

  /** 提交作业创建 */
  const confirm = async () => {
    const normalizedTitle = title.trim();
    if (!normalizedTitle) {
      onNotice?.("请输入作业标题");
      return;
    }
    if (!onCreateAssignment) {
      onNotice?.("添加作业接口暂未接入");
      return;
    }
    const normalizedTotalScore = Number(totalScore);
    if (Number.isNaN(normalizedTotalScore) || normalizedTotalScore <= 0) {
      onNotice?.("请输入有效的作业满分");
      return;
    }
    if (normalizedTotalScore > MAX_ASSIGNMENT_SCORE) {
      onNotice?.(`作业满分不能超过${MAX_ASSIGNMENT_SCORE}`);
      return;
    }
    setSubmitting(true);
    try {
      const contentForSubmit = normalizeRichEditorContent(content, attachments);
      await onCreateAssignment({
        title: normalizedTitle,
        content: contentForSubmit.trim(),
        attachments: attachments.map((item) => item.file),
        deadline: deadline || undefined,
        assignmentType: selectedType,
        totalScore: normalizedTotalScore,
        status: publishNow ? "进行中" : "未发布",
      });
      onNotice?.("作业已添加");
      onClose();
    } catch (error) {
      onNotice?.(error instanceof Error ? error.message : "添加作业失败");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="ktp-assignment-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="添加作业"
      onMouseDown={(event) => event.stopPropagation()}
    >
      <div className="ktp-assignment-modal">
        <header className="ktp-assignment-modal-header">
          <h3>添加作业</h3>
          <button type="button" aria-label="关闭" onClick={onClose}><X size={20} /></button>
        </header>

        <div className="ktp-assignment-modal-body">
          <button type="button" className="ktp-assignment-import-btn" onClick={() => onNotice?.("导入作业功能暂未开放")}>
            <span className="ktp-assignment-import-icon">↗</span>
            导入作业
          </button>

          <section className="ktp-assignment-modal-section">
            <h4><span>1</span>基本信息</h4>
            <label className="ktp-assignment-field-label">*作业类型</label>
            <div className="ktp-assignment-type-chips">
              {assignmentTypes.map((type) => (
                <button
                  key={type.label}
                  type="button"
                  className={(selectedType === type.label ? "active" : "") + (type.vip ? " vip disabled" : "")}
                  disabled={Boolean(type.vip)}
                  onClick={() => setSelectedType(type.label)}
                >
                  {type.label}{type.vip ? <em>VIP</em> : null}
                </button>
              ))}
            </div>
            <p className="ktp-assignment-type-help">{selectedTypeMeta.help}</p>

            <label className="ktp-assignment-field-label">*作业标题</label>
            <div className="ktp-assignment-title-input">
              <input type="text" placeholder="作业标题" maxLength={70} value={title} onChange={(event) => setTitle(event.target.value)} />
              <span>{title.length}/70</span>
            </div>
          </section>

          <section className="ktp-assignment-modal-section content-section">
            <h4><span>2</span>作业内容</h4>
            <RichAssignmentEditor
              value={content}
              onChange={setContent}
              attachments={attachments}
              onAttachmentsChange={setAttachments}
              ariaLabel="作业内容编辑器"
            />
          </section>

          <button type="button" className="ktp-assignment-collapse-row" onClick={() => setReferenceOpen((open) => !open)}>
            <span>参考答案设置</span>
            <ChevronDown size={16} />
          </button>
          {referenceOpen ? (
            <section className="ktp-assignment-modal-section content-section">
              <h4><span>答</span>参考答案</h4>
              <RichAssignmentEditor
                value={referenceContent}
                onChange={setReferenceContent}
                ariaLabel="参考答案编辑器"
                compact
              />
            </section>
          ) : null}

          <section className="ktp-assignment-modal-section compact-section">
            <h4><span>3</span>标签与版权</h4>
            <div className="ktp-assignment-copyright-grid">
              <div className="ktp-assignment-copyright-field">
                <span>活动类型标签</span>
                <div className="ktp-assignment-tag-input">
                  <input type="text" value="作业" readOnly />
                  <em>2/10</em>
                </div>
                <button type="button" aria-label="活动类型标签说明" onClick={() => onNotice?.("活动类型标签用于课程活动检索")}>?</button>
              </div>
              <div className="ktp-assignment-copyright-field">
                <span>知识共享协议</span>
                <select defaultValue="none">
                  <option value="none">不使用</option>
                  <option value="cc-by">署名(CC-BY)</option>
                  <option value="cc-by-sa">署名-相同方式共享(CC-BY-SA)</option>
                  <option value="cc-by-nc">署名-非商业(CC-BY-NC)</option>
                  <option value="cc-by-nd">署名-禁止演绎(CC-BY-ND)</option>
                  <option value="cc-by-nc-nd">署名-非商业-禁止演绎(CC-BY-NC-ND)</option>
                  <option value="cc-by-nc-sa">署名-非商业-相同方式共享(CC-BY-NC-SA)</option>
                </select>
                <button type="button" aria-label="知识共享协议说明" onClick={() => onNotice?.("知识共享协议用于控制作业内容复用方式")}>?</button>
              </div>
            </div>
          </section>

          <section className="ktp-assignment-modal-section compact-section publish-section">
            <h4><span>4</span>发布设置</h4>
            <div className="ktp-assignment-publish-options">
              <div className="ktp-assignment-publish-row">
                <label>
                  <span>提交截止时间</span>
                  <input
                    type="datetime-local"
                    aria-label="提交截止时间"
                    value={deadline}
                    onChange={(event) => setDeadline(event.target.value)}
                  />
                </label>
                <label>
                  <span>作业满分</span>
                  <input
                    type="number"
                    min="1"
                    max={MAX_ASSIGNMENT_SCORE}
                    step="1"
                    aria-label="作业满分"
                    value={totalScore}
                    onChange={(event) => setTotalScore(event.target.value)}
                  />
                </label>
              </div>
              <label className="ktp-assignment-publish-switch">
                <input
                  type="checkbox"
                  checked={publishNow}
                  onChange={(event) => setPublishNow(event.target.checked)}
                />
                <i aria-hidden="true" />
                <span>是否立即发布</span>
              </label>
            </div>
          </section>
        </div>

        <footer className="ktp-assignment-modal-footer">
          <button type="button" onClick={onClose} disabled={submitting}>取消</button>
          <button type="button" className="primary" onClick={confirm} disabled={submitting}>{submitting ? "发布中..." : "确认"}</button>
        </footer>
      </div>
    </div>
  );
}

/** 富文本作业编辑器组件属性 */
interface RichAssignmentEditorProps {
  value: string;
  onChange: (value: string) => void;
  attachments?: AssignmentAttachmentDraft[];
  onAttachmentsChange?: React.Dispatch<React.SetStateAction<AssignmentAttachmentDraft[]>>;
  ariaLabel: string;
  compact?: boolean;
  placeholder?: string;
}

export function RichAssignmentEditor({
  value,
  onChange,
  attachments = [],
  onAttachmentsChange,
  ariaLabel,
  compact = false,
  placeholder = "请输入作业内容",
}: RichAssignmentEditorProps) {
  const editorRef = React.useRef<HTMLDivElement | null>(null);
  const imageInputRef = React.useRef<HTMLInputElement | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const selectionRef = React.useRef<Range | null>(null);
  const initializedRef = React.useRef(false);
  const [dropdown, setDropdown] = React.useState<RichDropdownName>(null);
  const [fullscreen, setFullscreen] = React.useState(false);
  const canAttach = Boolean(onAttachmentsChange);

  React.useEffect(() => {
    if (initializedRef.current || !editorRef.current) return;
    editorRef.current.innerHTML = value || "";
    initializedRef.current = true;
  }, [value]);

  const syncContent = () => {
    onChange(editorRef.current?.innerHTML || "");
  };

  const saveSelection = () => {
    if (typeof window === "undefined") return;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || !editorRef.current) return;
    const anchor = selection.anchorNode;
    if (anchor && editorRef.current.contains(anchor)) {
      selectionRef.current = selection.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    editorRef.current?.focus();
    if (typeof window === "undefined" || !selectionRef.current) return;
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(selectionRef.current);
  };

  const runCommand = (command: string, commandValue?: string) => {
    restoreSelection();
    document.execCommand(command, false, commandValue);
    syncContent();
    saveSelection();
  };

  const insertHtml = (html: string) => {
    restoreSelection();
    document.execCommand("insertHTML", false, html);
    syncContent();
    saveSelection();
  };

  const applyColor = (command: "foreColor" | "hiliteColor", color: string) => {
    if (color) runCommand(command, color);
    else runCommand("removeFormat");
    setDropdown(null);
  };

  const applyFontSize = (size: string) => {
    restoreSelection();
    document.execCommand("fontSize", false, "7");
    editorRef.current?.querySelectorAll('font[size="7"]').forEach((node) => {
      const span = document.createElement("span");
      span.style.fontSize = size;
      span.innerHTML = node.innerHTML;
      node.replaceWith(span);
    });
    syncContent();
    saveSelection();
    setDropdown(null);
  };

  const insertCode = () => {
    const language = window.prompt("代码语言", "JavaScript")?.trim() || "text";
    const code = window.prompt("请输入代码示例", "");
    if (!code) return;
    insertHtml(`<pre class="ktp-rich-code" data-language="${escapeAttribute(language)}"><code>${escapeHtml(code)}</code></pre><p><br></p>`);
  };

  const insertLink = () => {
    const url = normalizeEditorUrl(window.prompt("请输入链接地址", "https://") || "");
    if (!url) return;
    const selectedText = typeof window === "undefined" ? "" : window.getSelection()?.toString().trim();
    if (selectedText) {
      runCommand("createLink", url);
      editorRef.current?.querySelectorAll(`a[href="${cssAttributeValue(url)}"]`).forEach((link) => {
        link.setAttribute("target", "_blank");
        link.setAttribute("rel", "noreferrer");
      });
      syncContent();
      return;
    }
    insertHtml(`<a href="${escapeAttribute(url)}" target="_blank" rel="noreferrer">${escapeHtml(url)}</a>`);
  };

  const insertFormula = () => {
    const latex = window.prompt("请输入 LaTeX 公式", "\\frac{a}{b}");
    if (!latex?.trim()) return;
    insertHtml(`<span class="ktp-rich-formula" data-latex="${escapeAttribute(latex.trim())}">${escapeHtml(latex.trim())}</span>`);
  };

  const insertTable = (rows: number, cols: number) => {
    const body = Array.from({ length: rows }, () => (
      `<tr>${Array.from({ length: cols }, () => "<td><br></td>").join("")}</tr>`
    )).join("");
    insertHtml(`<table class="ktp-rich-content-table"><tbody>${body}</tbody></table><p><br></p>`);
    setDropdown(null);
  };

  const addLocalFiles = (fileList: FileList | null, inlineImages: boolean) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    const drafts = files.map((file) => {
      const isImage = isImageFile(file);
      return {
        id: createDraftId(),
        file,
        isImage,
        previewUrl: isImage ? URL.createObjectURL(file) : undefined,
      };
    });
    onAttachmentsChange?.((current) => [...current, ...drafts]);
    if (inlineImages) {
      drafts.filter((item) => item.isImage && item.previewUrl).forEach((item) => {
        insertHtml(
          `<figure class="ktp-rich-inline-image" data-local-attachment-id="${escapeAttribute(item.id)}">`
          + `<img src="${escapeAttribute(item.previewUrl || "")}" alt="${escapeAttribute(item.file.name)}">`
          + `<figcaption>${escapeHtml(item.file.name)}</figcaption></figure><p><br></p>`,
        );
      });
    }
  };

  const removeAttachment = (attachmentId: string) => {
    const attachment = attachments.find((item) => item.id === attachmentId);
    if (attachment?.previewUrl) URL.revokeObjectURL(attachment.previewUrl);
    onAttachmentsChange?.((current) => current.filter((item) => item.id !== attachmentId));
    editorRef.current?.querySelectorAll("[data-local-attachment-id]").forEach((node) => {
      if ((node as HTMLElement).dataset.localAttachmentId === attachmentId) node.remove();
    });
    syncContent();
  };

  const toggleDropdown = (nextDropdown: RichDropdownName) => {
    setDropdown((current) => (current === nextDropdown ? null : nextDropdown));
  };

  const toolbarMouseDown = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div className={"ktp-rich-editor" + (compact ? " compact" : "") + (fullscreen ? " fullscreen" : "")} onMouseDown={(event) => event.stopPropagation()}>
      <div className="ktp-rich-editor-toolbar" onMouseDown={toolbarMouseDown}>
        <div className="ktp-rich-toolbar-group">
          <div className="ktp-rich-dropdown">
            <button type="button" title="文字颜色" onClick={() => toggleDropdown("foreColor")}>
              <Palette size={16} />
              <ChevronDown size={12} />
            </button>
            {dropdown === "foreColor" ? <ColorDropdown onPick={(color) => applyColor("foreColor", color)} /> : null}
          </div>
          <div className="ktp-rich-dropdown">
            <button type="button" title="背景色" onClick={() => toggleDropdown("backColor")}>
              <span className="ktp-rich-fill-mark">A</span>
              <ChevronDown size={12} />
            </button>
            {dropdown === "backColor" ? <ColorDropdown onPick={(color) => applyColor("hiliteColor", color)} /> : null}
          </div>
          <div className="ktp-rich-dropdown">
            <button type="button" className="ktp-rich-text-button" title="字号" onClick={() => toggleDropdown("fontSize")}>
              <Type size={16} />
              <span>字号</span>
              <ChevronDown size={12} />
            </button>
            {dropdown === "fontSize" ? (
              <div className="ktp-rich-menu ktp-rich-font-menu" role="menu">
                {fontSizeOptions.map((size) => (
                  <button key={size} type="button" role="menuitem" onClick={() => applyFontSize(size)}>{size}</button>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <div className="ktp-rich-toolbar-group">
          <button type="button" title="粗体" onClick={() => runCommand("bold")}><Bold size={16} /></button>
          <button type="button" title="斜体" onClick={() => runCommand("italic")}><Italic size={16} /></button>
          <button type="button" title="下划线" onClick={() => runCommand("underline")}><Underline size={16} /></button>
          <button type="button" title="插入/编辑代码示例" onClick={insertCode}><Code2 size={16} /></button>
          <button type="button" title="全屏" onClick={() => setFullscreen((enabled) => !enabled)}><Maximize2 size={16} /></button>
        </div>

        <div className="ktp-rich-toolbar-group">
          <button type="button" title="左边对齐" onClick={() => runCommand("justifyLeft")}><AlignLeft size={16} /></button>
          <button type="button" title="中间对齐" onClick={() => runCommand("justifyCenter")}><AlignCenter size={16} /></button>
          <button type="button" title="右边对齐" onClick={() => runCommand("justifyRight")}><AlignRight size={16} /></button>
          <button type="button" title="标题2" onClick={() => runCommand("formatBlock", "h2")}><span className="ktp-rich-heading">H2</span></button>
          <button type="button" title="标题3" onClick={() => runCommand("formatBlock", "h3")}><span className="ktp-rich-heading">H3</span></button>
          <button type="button" title="引文区块" onClick={() => runCommand("formatBlock", "blockquote")}><Quote size={16} /></button>
        </div>

        <div className="ktp-rich-toolbar-group">
          <div className="ktp-rich-dropdown">
            <button type="button" title="表格" onClick={() => toggleDropdown("table")}><Table2 size={16} /></button>
            {dropdown === "table" ? (
              <div className="ktp-rich-menu ktp-rich-table-menu" role="menu">
                {tableOptions.map((option) => (
                  <button key={option.label} type="button" role="menuitem" onClick={() => insertTable(option.rows, option.cols)}>{option.label}</button>
                ))}
              </div>
            ) : null}
          </div>
          {canAttach ? <button type="button" title="插入/编辑图片" onClick={() => imageInputRef.current?.click()}><ImageIcon size={16} /></button> : null}
          <button type="button" title="插入/编辑链接" onClick={insertLink}><LinkIcon size={16} /></button>
          {canAttach ? <button type="button" title="附件" onClick={() => fileInputRef.current?.click()}><FileUp size={16} /></button> : null}
          <button type="button" title="插入数学公式" onClick={insertFormula}><Sigma size={16} /></button>
        </div>
      </div>

      <div
        ref={editorRef}
        className="ktp-rich-editor-canvas"
        contentEditable
        suppressContentEditableWarning
        aria-label={ariaLabel}
        data-placeholder={placeholder}
        onInput={syncContent}
        onKeyUp={saveSelection}
        onMouseUp={saveSelection}
        onBlur={saveSelection}
      />

      {canAttach ? (
        <>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp,image/bmp"
            multiple
            hidden
            onChange={(event) => {
              addLocalFiles(event.currentTarget.files, true);
              event.currentTarget.value = "";
            }}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept=".png,.jpg,.jpeg,.gif,.webp,.bmp,.txt,.pdf,.doc,.docx,.zip,image/png,image/jpeg,image/gif,image/webp,image/bmp,text/plain,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/zip"
            multiple
            hidden
            onChange={(event) => {
              addLocalFiles(event.currentTarget.files, false);
              event.currentTarget.value = "";
            }}
          />
          {attachments.length > 0 ? (
            <ul className="ktp-rich-attachment-list" aria-label="作业内容附件">
              {attachments.map((attachment) => (
                <li key={attachment.id}>
                  {attachment.previewUrl ? <img src={attachment.previewUrl} alt="" /> : <FileText size={18} />}
                  <span>{attachment.file.name}</span>
                  <em>{formatDraftFileSize(attachment.file.size)}</em>
                  <button type="button" aria-label={`移除${attachment.file.name}`} onClick={() => removeAttachment(attachment.id)}><X size={14} /></button>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

/** 颜色选择下拉面板 */
function ColorDropdown({ onPick }: { onPick: (color: string) => void }) {
  return (
    <div className="ktp-rich-menu ktp-rich-color-menu" role="menu">
      <div className="ktp-rich-color-grid">
        {richColorPalette.map((color) => (
          <button
            key={color.label}
            type="button"
            role="menuitem"
            aria-label={color.label}
            title={color.label}
            style={{ backgroundColor: color.value }}
            onClick={() => onPick(color.value)}
          />
        ))}
      </div>
      <button type="button" className="ktp-rich-color-clear" role="menuitem" onClick={() => onPick("")}>移除颜色</button>
    </div>
  );
}

/** 构建作业列表视图数据 */
function buildAssignments(activities: Activity[], memberCount: number): AssignmentView[] {
  const homeworkActivities = activities.filter((activity) => activity.type === "homework");

  return homeworkActivities.map((activity, index) => {
    const assignment = activity as AssignmentActivity;
    const total = memberCount > 0 ? memberCount : 20;
    const defaultGraded = 0;
    const defaultUngraded = 0;
    const defaultUnsubmitted = total;

    return {
      id: activity.id,
      title: activity.title || `作业${index + 1}`,
      status: assignment.status || "进行中",
      deadline: assignment.deadline || assignment.dueAt || assignment.endTime || formatOfficialDateTime(activity.createdAt),
      assignmentType: assignment.assignmentType || "个人作业",
      gradedCount: assignment.gradedCount ?? defaultGraded,
      ungradedCount: assignment.ungradedCount ?? defaultUngraded,
      unsubmittedCount: assignment.unsubmittedCount ?? defaultUnsubmitted,
      content: plainTextFromHtml(activity.content || ""),
    };
  });
}

/** 标准化富文本内容（清理脚本、内联图片转引用） */
export function normalizeRichEditorContent(html: string, attachments: { id: string; file: File }[] = []) {
  const trimmed = html.trim();
  if (!trimmed || typeof document === "undefined") return trimmed;

  const template = document.createElement("template");
  template.innerHTML = trimmed;
  const attachmentNames = new Map(attachments.map((item) => [item.id, item.file.name]));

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

  template.content.querySelectorAll("img").forEach((image) => {
    const source = image.getAttribute("src") || "";
    if (!source.startsWith("blob:") && !source.startsWith("data:")) return;
    const host = image.closest("[data-local-attachment-id]") || image;
    const attachmentId = (host as HTMLElement).dataset.localAttachmentId || "";
    const fileName = attachmentNames.get(attachmentId) || image.getAttribute("alt") || "图片";
    const marker = document.createElement("p");
    marker.className = "ktp-rich-file-reference";
    marker.textContent = `图片附件：${fileName}`;
    host.replaceWith(marker);
  });

  return template.innerHTML;
}

/** 从 HTML 提取纯文本 */
function plainTextFromHtml(value: string) {
  if (!value) return "";
  if (typeof document === "undefined") {
    return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  }
  const template = document.createElement("template");
  template.innerHTML = value;
  return (template.content.textContent || "").replace(/\s+/g, " ").trim();
}

/** 生成唯一草稿 ID */
function createDraftId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `draft-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/** 判断文件是否为图片 */
function isImageFile(file: File) {
  if (file.type.startsWith("image/")) return true;
  return /\.(png|jpe?g|gif|webp|bmp)$/i.test(file.name);
}

/** 规范化编辑器输入的 URL */
function normalizeEditorUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed || /^javascript:/i.test(trimmed)) return "";
  if (/^(https?:|mailto:|\/|#)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/** HTML 特殊字符转义 */
function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** HTML 属性值转义 */
function escapeAttribute(value: string) {
  return escapeHtml(value).replace(/`/g, "&#96;");
}

/** CSS 属性值转义 */
function cssAttributeValue(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

/** 草稿文件大小可读格式化 */
function formatDraftFileSize(value: number) {
  if (value < 1024) return `${value}B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)}KB`;
  return `${(value / 1024 / 1024).toFixed(1)}MB`;
}

/** 格式化课程日期时间 */
function formatOfficialDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value || "未设置";

  const pad = (num: number) => String(num).padStart(2, "0");
  return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 构建作业详情页跳转链接 */
function buildHomeworkHref(courseId: string, homeworkId: string) {
  const params = new URLSearchParams({
    courseid: courseId,
    courserole: "1",
    homeworkId,
    type: "3",
    tabIndex: "review",
  });
  return `/#/homework?${params.toString()}`;
}
