/** 课件资料管理面板 — 资料上传、文件夹组织与下载操作 */
import React from "react";
import {
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  FileText,
  Folder,
  FolderPlus,
  Link2,
  MoreHorizontal,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import * as api from "../api";

/** 资料分类类型 */
type MaterialCategory = "learning" | "mooc" | "screen" | "live";
/** 资料草稿来源类型 */
type DraftSource = "file" | "link";
/** 排序选项 */
type SortOption = "timeAsc" | "timeDesc" | "nameAsc" | "nameDesc";

/** 课件资料管理面板组件属性 */
interface CourseMaterialPanelProps {
  role: "teacher" | "student";
  courseId: string;
  chapters: api.Chapter[];
  activities: api.Activity[];
  studentCount?: number;
  onNotice: (message: string) => void;
  onContentChanged?: () => Promise<void>;
}

/** 资料创建草稿数据 */
interface MaterialDraft {
  source: DraftSource;
  title: string;
  url: string;
  file: File | null;
  stage: string;
  materialType: string;
  copyright: string;
  chapterId: string;
  category: MaterialCategory;
  publish: boolean;
  tag: string;
  publishAt: string;
  deadline: string;
  totalScore: string;
}

const materialTabs: { key: MaterialCategory; label: string; addLabel: string }[] = [
  { key: "learning", label: "学习资料", addLabel: "添加资料" },
  { key: "mooc", label: "慕课资料", addLabel: "添加慕课资料" },
  { key: "screen", label: "录屏录像", addLabel: "添加资料" },
  { key: "live", label: "直播录像", addLabel: "添加资料" },
];

const sourceTabs = ["从备课区选择", "从课程选择", "从教研选择"];
const stages = ["课前", "课中", "课后", "期中", "期末", "新增"];
const materialTypes = ["案例", "录像", "实验实践", "文献", "论文", "教案", "教学设计", "媒体素材", "新增"];
const copyrights = [
  "不使用",
  "署名(CC-BY)",
  "署名-相同方式共享(CC-BY-SA)",
  "署名-非商业(CC-BY-NC)",
  "署名-禁止演绎(CC-BY-ND)",
  "署名-非商业-禁止演绎(CC-BY-NC-ND)",
  "署名-非商业-相同方式共享(CC-BY-NC-SA)",
];

const sortOptions: { key: SortOption; label: string }[] = [
  { key: "timeAsc", label: "按添加时间升序" },
  { key: "timeDesc", label: "按添加时间降序" },
  { key: "nameAsc", label: "按名称升序" },
  { key: "nameDesc", label: "按名称降序" },
];

export default function CourseMaterialPanel({
  role,
  courseId,
  chapters,
  activities,
  studentCount = 0,
  onNotice,
  onContentChanged,
}: CourseMaterialPanelProps) {
  const [category, setCategory] = React.useState<MaterialCategory>("learning");
  const [sourceOpen, setSourceOpen] = React.useState(false);
  const [sourceTab, setSourceTab] = React.useState(sourceTabs[0]);
  const [linkOpen, setLinkOpen] = React.useState(false);
  const [linkValue, setLinkValue] = React.useState("");
  const [draft, setDraft] = React.useState<MaterialDraft | null>(null);
  const [folderOpen, setFolderOpen] = React.useState(false);
  const [folderName, setFolderName] = React.useState("");
  const [topMoreOpen, setTopMoreOpen] = React.useState(false);
  const [rowMenuId, setRowMenuId] = React.useState("");
  const [batchMode, setBatchMode] = React.useState(false);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [sortOpen, setSortOpen] = React.useState(false);
  const [batchSortOpen, setBatchSortOpen] = React.useState(false);
  const [activeSort, setActiveSort] = React.useState<SortOption>("timeAsc");
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const canTeach = role === "teacher";
  const materialActivities = activities.filter((activity) => activity.type === "material" && (canTeach || activity.status === "published"));
  const rows = materialActivities.filter((activity) => materialCategory(activity) === category);
  const orderedRows = React.useMemo(() => sortRows(rows, activeSort), [rows, activeSort]);
  const selectedRows = rows.filter((item) => selectedIds.includes(item.id));
  const currentTab = materialTabs.find((tab) => tab.key === category) || materialTabs[0];

  React.useEffect(() => {
    setSelectedIds([]);
    setRowMenuId("");
    setTopMoreOpen(false);
    setSortOpen(false);
    setBatchSortOpen(false);
  }, [category, courseId]);

  const refresh = async () => {
    await onContentChanged?.();
    setSelectedIds([]);
  };

  const showError = (error: unknown, fallback: string) => {
    onNotice(getErrorMessage(error, fallback));
  };

  const startFileDraft = (file: File) => {
    setSourceOpen(false);
    setDraft({
      source: "file",
      title: file.name,
      url: "",
      file,
      stage: "",
      materialType: "",
      copyright: "不使用",
      chapterId: "",
      category,
      publish: false,
      tag: fileExt(file.name) || "资料",
      publishAt: "",
      deadline: "",
      totalScore: "",
    });
  };

  const startLinkDraft = () => {
    const url = linkValue.trim();
    if (!url) return;
    setLinkOpen(false);
    setSourceOpen(false);
    setDraft({
      source: "link",
      title: url,
      url,
      file: null,
      stage: "",
      materialType: "",
      copyright: "不使用",
      chapterId: "",
      category,
      publish: false,
      tag: "外链",
      publishAt: "",
      deadline: "",
      totalScore: "",
    });
  };

  const submitDraft = async () => {
    if (!draft?.title.trim()) {
      onNotice("请输入资料标题");
      return;
    }
    try {
      if (draft.source === "file" && draft.file) {
        await api.uploadMaterial(courseId, {
          file: draft.file,
          title: draft.title.trim(),
          chapterId: draft.chapterId,
          stage: draft.stage,
          materialType: draft.materialType,
          copyright: draft.copyright,
          category: draft.category,
          publish: draft.publish,
        });
      } else {
        await api.addMaterialLink(courseId, {
          title: draft.title.trim(),
          url: draft.url,
          chapterId: draft.chapterId,
          stage: draft.stage,
          materialType: draft.materialType,
          copyright: draft.copyright,
          category: draft.category,
          publish: draft.publish,
        });
      }
      setDraft(null);
      await refresh();
      onNotice("资料已添加");
    } catch (error) {
      showError(error, "添加资料失败");
    }
  };

  const submitFolder = async () => {
    const title = folderName.trim();
    if (!title) return;
    try {
      await api.addContent(courseId, {
        title,
        type: "material",
        content: JSON.stringify({ source: "folder", category }),
        status: "published",
      });
      setFolderName("");
      setFolderOpen(false);
      await refresh();
      onNotice("文件夹已创建");
    } catch (error) {
      showError(error, "创建文件夹失败");
    }
  };

  const setPublished = async (activity: api.Activity, published: boolean) => {
    try {
      await api.setMaterialPublished(courseId, activity.id, published);
      await refresh();
      onNotice(published ? "资料已发布" : "资料已设为未发布");
    } catch (error) {
      showError(error, "资料状态更新失败");
    }
  };

  const deleteRows = async (targets: api.Activity[]) => {
    if (targets.length === 0) return;
    if (!window.confirm(`确定删除${targets.length > 1 ? `${targets.length}个` : ""}资料吗？`)) return;
    try {
      for (const item of targets) {
        await api.deleteMaterial(courseId, item.id);
      }
      setRowMenuId("");
      setBatchMode(false);
      await refresh();
      onNotice("资料已删除");
    } catch (error) {
      showError(error, "删除资料失败");
    }
  };

  const download = async (activity: api.Activity) => {
    const content = parseMaterialContent(activity.content);
    if (content.source === "link" && content.url) {
      window.open(content.url, "_blank", "noopener,noreferrer");
      return;
    }
    if (content.source !== "file") {
      onNotice("该资料暂无可下载文件");
      return;
    }
    try {
      const blob = await api.getMaterialFileBlob(courseId, activity.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = content.fileName || activity.title;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      showError(error, "下载资料失败");
    }
  };

  const toggleSelected = (id: string, checked: boolean) => {
    setSelectedIds((ids) => checked ? [...new Set([...ids, id])] : ids.filter((item) => item !== id));
  };

  const applySort = async (option: SortOption) => {
    const nextRows = sortRows(rows, option);
    setActiveSort(option);
    setSortOpen(false);
    setBatchSortOpen(false);
    try {
      await api.sortMaterials(courseId, nextRows.map((item) => item.id));
      await refresh();
      onNotice("排序已保存");
    } catch (error) {
      showError(error, "排序保存失败");
    }
  };

  return (
    <section className={`ktp-material-panel ${canTeach ? "teacher" : "student"}`} onMouseDown={() => setRowMenuId("")}>
      <header className="ktp-material-head">
        <h3>共{rows.length}个活动</h3>
        {canTeach ? (
          <div className="ktp-material-actions" onMouseDown={(event) => event.stopPropagation()}>
            {category === "learning" ? (
              <button type="button" className="ktp-material-btn outline" onClick={() => setFolderOpen(true)}>
                <FolderPlus size={15} />
                <span>新建文件夹</span>
              </button>
            ) : null}
            <button type="button" className="ktp-material-btn success" onClick={() => setSourceOpen(true)}>
              <Plus size={15} />
              <span>{currentTab.addLabel}</span>
            </button>
            <div className="ktp-material-more-wrap">
              <button type="button" className="ktp-material-icon-btn" aria-label="更多" onClick={() => setTopMoreOpen((open) => !open)}>
                <MoreHorizontal size={18} />
              </button>
              {topMoreOpen ? (
                <div className="ktp-material-dropdown small">
                  <button type="button" onClick={() => onNotice("解冻所有文件功能暂未开放")}>解冻所有文件</button>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </header>

      <div className="ktp-material-tabs" role="tablist" aria-label="资料类型">
        {materialTabs.map((tab) => (
          <button key={tab.key} type="button" className={tab.key === category ? "active" : ""} onClick={() => setCategory(tab.key)}>
            {tab.label}
          </button>
        ))}
      </div>

      {canTeach ? (
        batchMode ? (
          <div className="ktp-material-batchbar" onMouseDown={(event) => event.stopPropagation()}>
            <label>
              <input type="checkbox" checked={rows.length > 0 && selectedRows.length === rows.length} onChange={(event) => setSelectedIds(event.target.checked ? rows.map((item) => item.id) : [])} />
              <span>全选</span>
            </label>
            <button type="button" disabled={selectedRows.length === 0} onClick={async () => { for (const item of selectedRows) await setPublished(item, true); }}>批量发布</button>
            <button type="button" disabled={selectedRows.length === 0} onClick={() => deleteRows(selectedRows)}>批量删除</button>
            <button type="button" disabled={selectedRows.length === 0} onClick={() => onNotice("批量编辑功能暂未开放")}>批量编辑</button>
            <button type="button" disabled={selectedRows.length === 0} onClick={() => onNotice("移动到章节功能暂未开放")}>移动到章节</button>
            <button type="button" disabled={selectedRows.length === 0} onClick={() => onNotice("移动到文件夹功能暂未开放")}>移动到文件夹</button>
            <SortControl activeSort={activeSort} open={batchSortOpen} setOpen={setBatchSortOpen} onPick={applySort} compact />
            <button type="button" className="plain" onClick={() => { setBatchMode(false); setSelectedIds([]); }}>退出批量操作</button>
          </div>
        ) : (
          <div className="ktp-material-toolbar" onMouseDown={(event) => event.stopPropagation()}>
            <SortControl activeSort={activeSort} open={sortOpen} setOpen={setSortOpen} onPick={applySort} />
            <button type="button" onClick={() => { setBatchMode(true); setSelectedIds([]); }}>批量操作</button>
          </div>
        )
      ) : null}

      <div className="ktp-material-breadcrumb">全部学习资料 <ChevronDown size={14} /></div>

      {rows.length === 0 ? (
        <p className="ktp-material-empty">暂无数据</p>
      ) : (
        <div className="ktp-material-list">
          {orderedRows.map((activity) => (
            <MaterialRow
              key={activity.id}
              activity={activity}
              role={role}
              courseId={courseId}
              studentCount={studentCount}
              checked={selectedIds.includes(activity.id)}
              batchMode={batchMode}
              menuOpen={rowMenuId === activity.id}
              onCheck={(checked) => toggleSelected(activity.id, checked)}
              onMenu={() => setRowMenuId(rowMenuId === activity.id ? "" : activity.id)}
              onDownload={() => download(activity)}
              onPublish={() => setPublished(activity, true)}
              onDelete={() => deleteRows([activity])}
              onNotice={onNotice}
            />
          ))}
        </div>
      )}

      {sourceOpen ? (
        <div className="ktp-material-modal-mask" role="presentation">
          <div className="ktp-material-source-modal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            <header>
              <h4>选择资料文件</h4>
              <button type="button" onClick={() => setSourceOpen(false)}>×</button>
            </header>
            <div className="ktp-material-source-tabs">
              {sourceTabs.map((tab) => <button key={tab} type="button" className={tab === sourceTab ? "active" : ""} onClick={() => setSourceTab(tab)}>{tab}</button>)}
            </div>
            <div className="ktp-material-source-body">
              {sourceTab === sourceTabs[0] ? (
                <>
                  <aside>我的备课区</aside>
                  <main>
                    <div className="ktp-material-source-table-head"><span>文件名</span><span>编辑时间</span></div>
                    <p>暂无数据</p>
                  </main>
                </>
              ) : (
                <main className="wide">
                  {materialActivities.length === 0 ? <p>暂无数据</p> : materialActivities.slice(0, 6).map((item) => <label key={item.id}><input type="checkbox" />{item.title}<span>{formatDateTime(item.createdAt)}</span></label>)}
                </main>
              )}
            </div>
            <footer>
              <input ref={fileInputRef} type="file" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) startFileDraft(file); event.currentTarget.value = ""; }} />
              <button type="button" className="link-action" onClick={() => fileInputRef.current?.click()}><Upload size={16} />本地上传文件</button>
              <button type="button" className="link-action" onClick={() => setLinkOpen(true)}><Link2 size={16} />添加外链素材</button>
              <span />
              <button type="button" onClick={() => setSourceOpen(false)}>取消</button>
              <button type="button" className="primary" onClick={() => onNotice("请选择资料后再确定")}>确定</button>
            </footer>
          </div>
        </div>
      ) : null}

      {linkOpen ? (
        <div className="ktp-material-message-mask">
          <div className="ktp-material-message" role="dialog" aria-modal="true">
            <header><h4>添加外链素材</h4><button type="button" onClick={() => setLinkOpen(false)}>×</button></header>
            <p>请输入链接</p>
            <input autoFocus value={linkValue} onChange={(event) => setLinkValue(event.target.value)} />
            <footer><button type="button" onClick={() => setLinkOpen(false)}>取消</button><button type="button" className="primary" onClick={startLinkDraft}>确定</button></footer>
          </div>
        </div>
      ) : null}

      {draft ? (
        <MaterialConfigDialog draft={draft} chapters={chapters} setDraft={setDraft} onCancel={() => setDraft(null)} onSubmit={submitDraft} />
      ) : null}

      {folderOpen ? (
        <div className="ktp-material-modal-mask" role="presentation">
          <div className="ktp-material-folder-dialog" role="dialog" aria-modal="true">
            <header><h4>新建文件夹</h4><button type="button" onClick={() => setFolderOpen(false)}>×</button></header>
            <input autoFocus placeholder="请输入文件夹名称... " value={folderName} maxLength={50} onChange={(event) => setFolderName(event.target.value)} />
            <div className="ktp-material-counter">{folderName.length}/50</div>
            <footer><button type="button" onClick={() => setFolderOpen(false)}>取消</button><button type="button" className="primary" onClick={submitFolder}>确定</button></footer>
          </div>
        </div>
      ) : null}
    </section>
  );
}

/** 排序控件 */
function SortControl({
  activeSort,
  open,
  setOpen,
  onPick,
  compact = false,
}: {
  activeSort: SortOption;
  open: boolean;
  setOpen: (open: boolean) => void;
  onPick: (option: SortOption) => void;
  compact?: boolean;
}) {
  return (
    <div className={`ktp-material-sort-wrap ${compact ? "compact" : ""}`} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" className="ktp-material-sort-trigger" onFocus={() => setOpen(true)}>
        排序
      </button>
      {open ? (
        <div className="ktp-material-sort-dropdown">
          {sortOptions.map((option) => (
            <button key={option.key} type="button" onClick={() => onPick(option.key)}>
              <span className="ktp-material-sort-check">{activeSort === option.key ? <Check size={14} /> : null}</span>
              {option.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** 资料行组件 */
function MaterialRow({
  activity,
  role,
  courseId,
  studentCount,
  checked,
  batchMode,
  menuOpen,
  onCheck,
  onMenu,
  onDownload,
  onPublish,
  onDelete,
  onNotice,
}: {
  activity: api.Activity;
  role: "teacher" | "student";
  courseId: string;
  studentCount: number;
  checked: boolean;
  batchMode: boolean;
  menuOpen: boolean;
  onCheck: (checked: boolean) => void;
  onMenu: () => void;
  onDownload: () => void;
  onPublish: () => void;
  onDelete: () => void;
  onNotice: (message: string) => void;
}) {
  const content = parseMaterialContent(activity.content);
  const isFolder = content.source === "folder";
  const isPublished = activity.status === "published";
  const isLink = content.source === "link";
  const stats = materialStudyStats(content, studentCount);
  const studyStatus = materialStudyStatus(content);
  const completed = studyStatus === "completed";
  const learning = studyStatus === "learning";
  const studyHref = buildMaterialStudyHref(courseId, activity);
  const studentLabel = completed ? "学习回顾" : learning ? "继续学习" : "开始学习";

  return (
    <article className={`ktp-material-row ${role === "student" ? "student-row" : "teacher-row"} ${batchMode ? "batch-row" : ""}`} onMouseDown={(event) => event.stopPropagation()}>
      {batchMode ? (
        <label className="ktp-material-row-check">
          <input type="checkbox" checked={checked} onChange={(event) => onCheck(event.target.checked)} />
        </label>
      ) : null}
      <div className={`ktp-material-kind ${isFolder ? "folder" : isLink ? "link" : ""}`}>
        {isFolder ? <Folder size={20} /> : isLink ? <Link2 size={20} /> : <FileText size={20} />}
        <span>{isFolder ? "文件夹" : isLink ? "外链" : fileExt(content.fileName || activity.title) || "资料"}</span>
      </div>
      <div className="ktp-material-copy">
        <span>{isFolder ? "文件夹" : isLink ? "外链" : "资料"}</span>
        {role === "student" && !isFolder ? <h6><a href={studyHref}>{activity.title}</a></h6> : <h6>{activity.title}</h6>}
        <p>{materialMeta(activity, content)}</p>
      </div>

      {role === "teacher" ? (
        <>
          {isPublished ? (
            <div className="ktp-material-study-stats" aria-label="学生学习状况">
              <span><b>{stats.completed}</b><i>已完成</i></span>
              <span><b>{stats.learning}</b><i>学习中</i></span>
              <span><b>{stats.unlearned}</b><i>未学习</i></span>
            </div>
          ) : (
            <div className="ktp-material-publish-cell">
              <strong>未发布</strong>
              <button type="button" className="ktp-material-row-action publish" onClick={onPublish}>发布</button>
            </div>
          )}
          <div className="ktp-material-row-menu">
            <button type="button" className="ktp-material-icon-btn" aria-label="更多操作" onClick={onMenu}><MoreHorizontal size={18} /></button>
            {menuOpen ? (
              <div className="ktp-material-dropdown">
                <button type="button" onClick={onDownload}>{content.source === "link" ? "打开外链" : "下载资料"}</button>
                <button type="button" onClick={() => onNotice("移动到章节功能暂未开放")}>移动到章节</button>
                <button type="button" onClick={() => onNotice("移动到文件夹功能暂未开放")}>移动到文件夹</button>
                <button type="button" onClick={() => onNotice("保存到备课区功能暂未开放")}>保存到备课区</button>
                <button type="button" onClick={() => onNotice("编辑资料功能暂未开放")}>编辑</button>
                <button type="button" className="danger" onClick={onDelete}>删除</button>
              </div>
            ) : null}
          </div>
        </>
      ) : (
        <>
          <p className={`ktp-material-student-state ${completed ? "done" : learning ? "learning" : ""}`}>{completed ? "已完成" : learning ? "学习中" : "待学习"}</p>
          {isFolder ? (
            <button type="button" className="ktp-material-row-action student-start" onClick={() => onNotice("该文件夹暂无下级资料")}>打开</button>
          ) : (
            <a className={`ktp-material-row-action student-start ${completed ? "review" : ""}`} href={studyHref}>
              {studentLabel}
            </a>
          )}
        </>
      )}
    </article>
  );
}

/** 资料配置弹窗 */
function MaterialConfigDialog({ draft, chapters, setDraft, onCancel, onSubmit }: {
  draft: MaterialDraft;
  chapters: api.Chapter[];
  setDraft: React.Dispatch<React.SetStateAction<MaterialDraft | null>>;
  onCancel: () => void;
  onSubmit: () => void;
}) {
  const update = (patch: Partial<MaterialDraft>) => setDraft((current) => current ? { ...current, ...patch } : current);
  return (
    <div className="ktp-material-modal-mask">
      <div className="ktp-material-config-dialog" role="dialog" aria-modal="true">
        <header><h4>添加资料</h4><button type="button" onClick={onCancel}>×</button></header>
        <label className="required"><span>资料标题</span><input value={draft.title} placeholder="请输入资料标题" onChange={(event) => update({ title: event.target.value })} /></label>
        <div className="ktp-material-picked">
          <h3>{draft.source === "file" ? draft.file?.name : draft.url}</h3>
          <button type="button" onClick={onCancel}>更换资料</button>
        </div>
        <div className="ktp-material-config-grid">
          <label><span>活动类型标签</span><input value={draft.tag} maxLength={10} placeholder="请输入活动名称标签" onChange={(event) => update({ tag: event.target.value })} /><small>{draft.tag.length}/10</small></label>
          <label><span>知识共享协议</span><select value={draft.copyright} onChange={(event) => update({ copyright: event.target.value })}>{copyrights.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label><span>应用环节</span><select value={draft.stage} onChange={(event) => update({ stage: event.target.value })}><option value="">请选择</option>{stages.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label><span>所属章节</span><select value={draft.chapterId} onChange={(event) => update({ chapterId: event.target.value })}><option value="">请选择</option>{chapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{chapter.title}</option>)}</select></label>
          <label><span>类型</span><select value={draft.materialType} onChange={(event) => update({ materialType: event.target.value })}><option value="">请选择</option>{materialTypes.map((item) => <option key={item}>{item}</option>)}</select></label>
        </div>
        <label className="ktp-assignment-publish-switch ktp-material-publish-switch">
          <input type="checkbox" checked={draft.publish} onChange={(event) => update({ publish: event.target.checked })} />
          <i />
          <span>是否立即发布</span>
        </label>
        {draft.publish ? (
          <div className="ktp-material-publish-options">
            <label><span>发布时间</span><input type="datetime-local" value={draft.publishAt} onChange={(event) => update({ publishAt: event.target.value })} /></label>
            <label><span>截止时间</span><input type="datetime-local" value={draft.deadline} onChange={(event) => update({ deadline: event.target.value })} /></label>
            <label><span>总分</span><input value={draft.totalScore} placeholder="请输入总分" onChange={(event) => update({ totalScore: event.target.value })} /></label>
          </div>
        ) : null}
        <footer><button type="button" onClick={onCancel}>取消</button><button type="button" className="primary" onClick={onSubmit}>确定</button></footer>
      </div>
    </div>
  );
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

/** 根据资料内容判断所属分类 */
function materialCategory(activity: api.Activity): MaterialCategory {
  const content = parseMaterialContent(activity.content);
  if (content.category === "mooc" || content.category === "screen" || content.category === "live") return content.category;
  return "learning";
}

/** 按选项排序资料行 */
function sortRows(rows: api.Activity[], option: SortOption) {
  return [...rows].sort((a, b) => {
    if (option === "nameAsc" || option === "nameDesc") {
      const result = a.title.localeCompare(b.title, "zh-Hans-CN", { sensitivity: "base", numeric: true });
      return option === "nameAsc" ? result : -result;
    }
    const aTime = new Date(a.createdAt || "").getTime() || 0;
    const bTime = new Date(b.createdAt || "").getTime() || 0;
    return option === "timeAsc" ? aTime - bTime : bTime - aTime;
  });
}

/** 拼接资料元信息 */
function materialMeta(activity: api.Activity, content: api.MaterialContent) {
  const bits = [
    content.materialType || materialSourceLabel(content.source),
    content.stage,
    formatSize(content.sizeBytes),
    activity.createdAt ? formatDateTime(activity.createdAt) : "",
  ].filter(Boolean);
  return bits.join(" · ");
}

/** 资料来源标签映射 */
function materialSourceLabel(source?: string) {
  if (source === "link") return "外链";
  if (source === "folder") return "文件夹";
  return "资料";
}

/** 获取当前用户的学习状态 */
function materialStudyStatus(content: api.MaterialContent) {
  const userId = api.getAuthUser()?.id || "";
  return userId ? content.studyRecords?.[userId]?.status || "" : "";
}

/** 统计学生学习完成情况 */
function materialStudyStats(content: api.MaterialContent, studentCount: number) {
  const records = Object.values(content.studyRecords || {});
  const completed = records.filter((record) => record?.status === "completed").length;
  const learning = records.filter((record) => record?.status === "learning").length;
  return {
    completed,
    learning,
    unlearned: Math.max(0, studentCount - completed - learning),
  };
}

/** 构建资料学习页跳转链接 */
function buildMaterialStudyHref(courseId: string, activity: api.Activity) {
  const params = new URLSearchParams({
    courseid: courseId,
    id: activity.id,
    courserole: "0",
    type: "2",
  });
  return `/#/resource_detail?${params.toString()}`;
}

/** 文件大小可读格式化 */
function formatSize(size?: number) {
  if (!size) return "";
  if (size < 1024) return `${size}B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(2)}KB`;
  return `${(size / 1024 / 1024).toFixed(2)}MB`;
}

/** 提取文件名后缀 */
function fileExt(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(index + 1).toUpperCase() : "";
}

/** 完整日期时间格式化 */
function formatDateTime(value?: string) {
  if (!value) return "";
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
