import React from "react";
import { ChevronDown, Download, FileText, ListTree, Plus, X } from "lucide-react";
import type { Activity } from "../api";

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

export interface AssignmentCreatePayload {
  title: string;
  content: string;
  deadline?: string;
  assignmentType?: string;
  totalScore?: number;
  status?: string;
}

interface CourseAssignmentPanelProps {
  activities: Activity[];
  courseId?: string;
  memberCount: number;
  onNotice?: (message: string) => void;
  onCreateAssignment?: (payload: AssignmentCreatePayload) => Promise<void>;
}

type DropdownName = "sort" | "download" | null;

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
const editorToolbarItems = ["A", "笔", "B", "I", "U", "{}", "全屏", "左", "中", "右", "H2", "H3", "引用", "表格", "图片", "链接", "上传", "附件", "公式"];
const referenceToolbarItems = ["A", "B", "I", "U", "H2", "H3", "图片", "附件", "公式"];

// 作业面板主入口
export default function CourseAssignmentPanel({ activities, courseId, memberCount, onNotice, onCreateAssignment }: CourseAssignmentPanelProps) {
  const [openDropdown, setOpenDropdown] = React.useState<DropdownName>(null);
  const [openRowMenu, setOpenRowMenu] = React.useState<string | null>(null);
  const [batchMode, setBatchMode] = React.useState(false);
  const [modalOpen, setModalOpen] = React.useState(false);

  const assignments = React.useMemo(
    () => buildAssignments(activities, memberCount),
    [activities, memberCount],
  );

  // 关闭下拉菜单
  const closeMenus = () => {
    setOpenDropdown(null);
    setOpenRowMenu(null);
  };

  // 提示消息通道
  const showNotice = (message: string) => {
    onNotice?.(message);
    closeMenus();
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
                      {rowMenuOptions.map((option) => (
                        <button key={option} type="button" role="menuitem" onClick={() => showNotice(`${option}作业功能暂未开放`)}>
                          {option}
                        </button>
                      ))}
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

// 作业弹窗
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
  const [deadline, setDeadline] = React.useState("");
  const [totalScore, setTotalScore] = React.useState("100");
  const [publishNow, setPublishNow] = React.useState(false);
  const [referenceOpen, setReferenceOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const selectedTypeMeta = assignmentTypes.find((type) => type.label === selectedType) || assignmentTypes[0];

  // 提交作业创建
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
    setSubmitting(true);
    try {
      await onCreateAssignment({
        title: normalizedTitle,
        content: content.trim(),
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
    <div className="ktp-assignment-modal-overlay" role="dialog" aria-modal="true" aria-label="添加作业">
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
            <p>支持富文本、图片、公式与附件</p>
            <div className="ktp-assignment-editor">
              <div className="ktp-assignment-editor-toolbar">
                {editorToolbarItems.map((item) => (
                  <button key={item} type="button">{item}</button>
                ))}
              </div>
              <div
                className="ktp-assignment-editor-canvas"
                contentEditable
                suppressContentEditableWarning
                aria-label="作业内容编辑器"
                onInput={(event) => setContent(event.currentTarget.innerText)}
              />
            </div>
          </section>

          <button type="button" className="ktp-assignment-collapse-row" onClick={() => setReferenceOpen((open) => !open)}>
            <span>参考答案设置</span>
            <ChevronDown size={16} />
          </button>
          {referenceOpen ? (
            <section className="ktp-assignment-modal-section content-section">
              <h4><span>答</span>参考答案</h4>
              <p>支持富文本、图片、公式与附件</p>
              <div className="ktp-assignment-editor small-editor">
                <div className="ktp-assignment-editor-toolbar">
                  {referenceToolbarItems.map((item) => (
                    <button key={item} type="button">{item}</button>
                  ))}
                </div>
                <div className="ktp-assignment-editor-canvas" contentEditable suppressContentEditableWarning aria-label="参考答案编辑器" />
              </div>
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

// 构建作业列表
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
      content: activity.content || "",
    };
  });
}

// 格式化课程时间
function formatOfficialDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value || "未设置";

  const pad = (num: number) => String(num).padStart(2, "0");
  return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// 构建作业链接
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
