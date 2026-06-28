import React from "react";
import {
  CheckCircle2,
  ChevronDown,
  Download,
  ExternalLink,
  FileText,
  Folder,
  FolderPlus,
  GripVertical,
  Link2,
  MoreHorizontal,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import * as api from "../api";

type MaterialCategory = "learning" | "mooc" | "screen" | "live";
type DraftSource = "file" | "link";

interface CourseMaterialPanelProps {
  role: "teacher" | "student";
  courseId: string;
  chapters: api.Chapter[];
  activities: api.Activity[];
  studentCount?: number;
  onNotice: (message: string) => void;
  onContentChanged?: () => Promise<void>;
}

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
}

const materialTabs: { key: MaterialCategory; label: string; addLabel: string }[] = [
  { key: "learning", label: "学习资料", addLabel: "添加资料" },
  { key: "mooc", label: "慕课资料", addLabel: "添加慕课资料" },
  { key: "screen", label: "录屏录像", addLabel: "添加资料" },
  { key: "live", label: "直播录像", addLabel: "添加资料" },
];
const sourceTabs = ["从备课区选择", "从课程选择", "从教研选择"];
const stages = ["课前", "课中", "课后", "期中", "期末"];
const materialTypes = ["案例", "录像", "实验实践", "文献论文", "教案", "教学设计", "媒体素材"];
const copyrights = [
  "不使用",
  "署名(CC-BY)",
  "署名-相同方式共享(CC-BY-SA)",
  "署名-非商业(CC-BY-NC)",
  "署名-禁止演绎(CC-BY-ND)",
  "署名-非商业-禁止演绎(CC-BY-NC-ND)",
  "署名-非商业-相同方式共享(CC-BY-NC-SA)",
];

export default function CourseMaterialPanel({ role, courseId, chapters, activities, studentCount = 0, onNotice, onContentChanged }: CourseMaterialPanelProps) {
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
  const [sortMode, setSortMode] = React.useState(false);
  const [sortingIds, setSortingIds] = React.useState<string[]>([]);
  const [draggingId, setDraggingId] = React.useState("");
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const canTeach = role === "teacher";
  const materialActivities = activities.filter((activity) => activity.type === "material" && (canTeach || activity.status === "published"));
  const rows = materialActivities.filter((activity) => materialCategory(activity) === category);
  const rowsById = new Map(rows.map((item) => [item.id, item]));
  const sortedRows = sortingIds.map((id) => rowsById.get(id)).filter(Boolean) as api.Activity[];
  const orderedRows = sortMode ? [...sortedRows, ...rows.filter((item) => !sortingIds.includes(item.id))] : rows;
  const rowIdsKey = rows.map((item) => item.id).join("|");
  const selectedRows = rows.filter((item) => selectedIds.includes(item.id));
  const currentTab = materialTabs.find((tab) => tab.key === category) || materialTabs[0];

  React.useEffect(() => {
    setSelectedIds([]);
    setSortMode(false);
    setSortingIds([]);
  }, [category, courseId]);

  React.useEffect(() => {
    if (!sortMode) setSortingIds(rows.map((item) => item.id));
  }, [rowIdsKey, sortMode]);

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

  const saveSort = async (nextIds = sortingIds) => {
    try {
      await api.sortMaterials(courseId, nextIds);
      setSortMode(false);
      setDraggingId("");
      await refresh();
      onNotice("排序已保存");
    } catch (error) {
      showError(error, "排序保存失败");
    }
  };

  const moveSortedRow = (id: string, offset: number) => {
    setSortingIds((ids) => {
      const index = ids.indexOf(id);
      const nextIndex = index + offset;
      if (index < 0 || nextIndex < 0 || nextIndex >= ids.length) return ids;
      const next = [...ids];
      const [item] = next.splice(index, 1);
      next.splice(nextIndex, 0, item);
      return next;
    });
  };

  const dropSortedRow = (targetId: string) => {
    if (!draggingId || draggingId === targetId) return;
    setSortingIds((ids) => {
      const from = ids.indexOf(draggingId);
      const to = ids.indexOf(targetId);
      if (from < 0 || to < 0) return ids;
      const next = [...ids];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
    setDraggingId("");
  };

  return (
    <section className="ktp-material-panel" onMouseDown={() => setRowMenuId("")}>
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
          <div className="ktp-material-batchbar">
            <label>
              <input type="checkbox" checked={rows.length > 0 && selectedRows.length === rows.length} onChange={(event) => setSelectedIds(event.target.checked ? rows.map((item) => item.id) : [])} />
              <span>全选</span>
            </label>
            <button type="button" disabled={selectedRows.length === 0} onClick={async () => { for (const item of selectedRows) await setPublished(item, true); }}>批量发布</button>
            <button type="button" disabled={selectedRows.length === 0} onClick={() => deleteRows(selectedRows)}>批量删除</button>
            <button type="button" disabled={selectedRows.length === 0} onClick={() => onNotice("批量编辑功能暂未开放")}>批量编辑</button>
            <button type="button" disabled={selectedRows.length === 0} onClick={() => onNotice("移动到章节功能暂未开放")}>移动到章节</button>
            <button type="button" disabled={selectedRows.length === 0} onClick={() => onNotice("移动到文件夹功能暂未开放")}>移动到文件夹</button>
            <button type="button" onClick={() => { setSortMode(true); setBatchMode(false); }}>排序</button>
            <button type="button" className="plain" onClick={() => { setBatchMode(false); setSelectedIds([]); }}>退出批量操作</button>
          </div>
        ) : (
          <div className="ktp-material-toolbar">
            <button type="button" className={sortMode ? "active" : ""} onClick={() => sortMode ? saveSort() : setSortMode(true)}>
              {sortMode ? "完成排序" : "排序"}
            </button>
            {sortMode ? (
              <button type="button" onClick={() => { setSortMode(false); setSortingIds(rows.map((item) => item.id)); }}>取消</button>
            ) : (
              <button type="button" onClick={() => { setBatchMode(true); setSelectedIds([]); }}>批量操作</button>
            )}
          </div>
        )
      ) : null}

      <div className="ktp-material-breadcrumb">全部学习资料 <ChevronDown size={14} /></div>

      {rows.length === 0 ? (
        <p className="ktp-material-empty">暂无数据</p>
      ) : (
        <div className="ktp-material-list">
          {orderedRows.map((activity, index) => (
            <MaterialRow
              key={activity.id}
              activity={activity}
              role={role}
              courseId={courseId}
              studentCount={studentCount}
              checked={selectedIds.includes(activity.id)}
              batchMode={batchMode}
              sortMode={sortMode}
              isDragging={draggingId === activity.id}
              canMoveUp={index > 0}
              canMoveDown={index < orderedRows.length - 1}
              menuOpen={rowMenuId === activity.id}
              onCheck={(checked) => toggleSelected(activity.id, checked)}
              onMenu={() => setRowMenuId(rowMenuId === activity.id ? "" : activity.id)}
              onMoveUp={() => moveSortedRow(activity.id, -1)}
              onMoveDown={() => moveSortedRow(activity.id, 1)}
              onDragStart={() => setDraggingId(activity.id)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => dropSortedRow(activity.id)}
              onDownload={() => download(activity)}
              onPublish={() => setPublished(activity, true)}
              onUnpublish={() => setPublished(activity, false)}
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

function MaterialRow({
  activity,
  role,
  courseId,
  studentCount,
  checked,
  batchMode,
  sortMode,
  isDragging,
  canMoveUp,
  canMoveDown,
  menuOpen,
  onCheck,
  onMenu,
  onMoveUp,
  onMoveDown,
  onDragStart,
  onDragOver,
  onDrop,
  onDownload,
  onPublish,
  onUnpublish,
  onDelete,
  onNotice,
}: {
  activity: api.Activity;
  role: "teacher" | "student";
  courseId: string;
  studentCount: number;
  checked: boolean;
  batchMode: boolean;
  sortMode: boolean;
  isDragging: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  menuOpen: boolean;
  onCheck: (checked: boolean) => void;
  onMenu: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDragStart: () => void;
  onDragOver: (event: React.DragEvent<HTMLElement>) => void;
  onDrop: () => void;
  onDownload: () => void;
  onPublish: () => void;
  onUnpublish: () => void;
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
  const studyHref = buildMaterialStudyHref(courseId, activity, content);
  return (
    <article
      className={"ktp-material-row" + (sortMode ? " sorting" : "") + (isDragging ? " dragging" : "")}
      draggable={sortMode}
      onDragStart={sortMode ? onDragStart : undefined}
      onDragOver={sortMode ? onDragOver : undefined}
      onDrop={sortMode ? onDrop : undefined}
      onMouseDown={(event) => event.stopPropagation()}
    >
      {sortMode ? (
        <div className="ktp-material-sort-tools">
          <GripVertical size={18} />
          <button type="button" disabled={!canMoveUp} onClick={onMoveUp}>↑</button>
          <button type="button" disabled={!canMoveDown} onClick={onMoveDown}>↓</button>
        </div>
      ) : null}
      {batchMode ? <input type="checkbox" checked={checked} onChange={(event) => onCheck(event.target.checked)} /> : null}
      <div className={`ktp-material-kind ${isFolder ? "folder" : isLink ? "link" : ""}`}>
        {isFolder ? <Folder size={20} /> : isLink ? <Link2 size={20} /> : <FileText size={20} />}
        <span>{isFolder ? "文件夹" : isLink ? "外链" : "资料"}</span>
      </div>
      <div className="ktp-material-copy">
        <span>{isFolder ? "文件夹" : isLink ? "外链" : "资料"}</span>
        {role === "student" && !isFolder ? <h6><a href={studyHref}>{activity.title}</a></h6> : <h6>{activity.title}</h6>}
        <p>{materialMeta(activity, content)}</p>
      </div>
      {role === "teacher" && !isPublished ? <strong>未发布</strong> : null}
      {role === "teacher" ? (
        <>
          {isPublished ? (
            <div className="ktp-material-study-stats" aria-label="学生学习状况">
              <span><b>{stats.completed}</b><i>已完成</i></span>
              <span><b>{stats.learning}</b><i>学习中</i></span>
              <span><b>{stats.unlearned}</b><i>未学习</i></span>
            </div>
          ) : (
            <button type="button" className="ktp-material-row-action publish" onClick={onPublish}>
              <CheckCircle2 size={15} />
              发布
            </button>
          )}
          <div className="ktp-material-row-menu">
            <button type="button" className="ktp-material-icon-btn" onClick={onMenu}><MoreHorizontal size={18} /></button>
            {menuOpen ? (
              <div className="ktp-material-dropdown">
                <button type="button" onClick={onDownload}><Download size={14} />{content.source === "link" ? "打开外链" : "下载资料"}</button>
                <button type="button" onClick={() => onNotice("移动到章节功能暂未开放")}><Folder size={14} />移动到章节</button>
                <button type="button" onClick={() => onNotice("移动到文件夹功能暂未开放")}><FolderPlus size={14} />移动到文件夹</button>
                <button type="button" onClick={() => onNotice("保存到备课区功能暂未开放")}><Save size={14} />保存到备课区</button>
                {isPublished ? <button type="button" onClick={onUnpublish}>取消发布</button> : null}
                <button type="button" onClick={() => onNotice("编辑资料功能暂未开放")}>编辑</button>
                <button type="button" className="danger" onClick={onDelete}><Trash2 size={14} />删除</button>
              </div>
            ) : null}
          </div>
        </>
      ) : (
        <>
          <p className={"ktp-material-student-state" + (completed ? " done" : "")}>{completed ? "已完成" : studyStatus === "learning" ? "学习中" : "待学习"}</p>
          {isFolder ? (
            <button type="button" className="ktp-material-row-action" onClick={() => onNotice("该文件夹暂无下级资料")}><Folder size={15} />打开</button>
          ) : (
            <a className={"ktp-material-row-action" + (completed ? " review" : "")} href={studyHref}>
              {isLink ? <ExternalLink size={15} /> : <Download size={15} />}
              {completed ? "学习回顾" : "开始学习"}
            </a>
          )}
        </>
      )}
    </article>
  );
}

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
        <footer><button type="button" onClick={onCancel}>取消</button><button type="button" className="primary" onClick={onSubmit}>确定</button></footer>
      </div>
    </div>
  );
}

function parseMaterialContent(value: string): api.MaterialContent {
  try {
    const parsed = JSON.parse(value || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function materialCategory(activity: api.Activity): MaterialCategory {
  const content = parseMaterialContent(activity.content);
  if (content.category === "mooc" || content.category === "screen" || content.category === "live") return content.category;
  return "learning";
}

function materialMeta(activity: api.Activity, content: api.MaterialContent) {
  const bits = [content.materialType || materialSourceLabel(content.source), content.stage, formatSize(content.sizeBytes), activity.createdAt ? formatDateTime(activity.createdAt) : ""].filter(Boolean);
  return bits.join(" · ");
}

function materialSourceLabel(source?: string) {
  if (source === "link") return "外链";
  if (source === "folder") return "文件夹";
  return "资料";
}

function materialStudyStatus(content: api.MaterialContent) {
  const userId = api.getAuthUser()?.id || "";
  return userId ? content.studyRecords?.[userId]?.status || "" : "";
}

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

function buildMaterialStudyHref(courseId: string, activity: api.Activity, content: api.MaterialContent) {
  const params = new URLSearchParams({
    interactid: activity.id,
    courseid: courseId,
    filename: content.fileName || activity.title,
    courserole: "0",
  });
  return `/#/coursewareStudy?${params.toString()}`;
}

function formatSize(size?: number) {
  if (!size) return "";
  if (size < 1024) return `${size}B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)}KB`;
  return `${(size / 1024 / 1024).toFixed(1)}MB`;
}

function fileExt(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(index + 1).toUpperCase() : "";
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
