/** 归档课程管理弹窗 — 按角色查看、搜索与恢复已归档课程 */
import React from "react";
import { MoreHorizontal, Search, X } from "lucide-react";
import * as api from "../api";
import { getErrorMessage } from "../utils/authForms";
import "../../css/archive-management.css";

export type ArchiveCourseTabKey = "teach" | "learn" | "assist";

export type ArchiveCourseTab = {
  key: ArchiveCourseTabKey;
  label: string;
};

/** 归档课程弹窗组件属性 */
type ArchivedCoursesDialogProps = {
  open: boolean;
  tabs: ArchiveCourseTab[];
  initialTab: ArchiveCourseTabKey;
  fallbackTab: ArchiveCourseTabKey;
  onClose: () => void;
  onRestore: (course: api.Course) => Promise<void>;
};

/** 课堂派官方风格的归档课程弹窗。 */
export default function ArchivedCoursesDialog({
  open,
  tabs,
  initialTab,
  fallbackTab,
  onClose,
  onRestore,
}: ArchivedCoursesDialogProps) {
  const [activeTab, setActiveTab] = React.useState<ArchiveCourseTabKey>(initialTab);
  const [activeSemester, setActiveSemester] = React.useState("");
  const [courses, setCourses] = React.useState<api.Course[]>([]);
  const [search, setSearch] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [restoreId, setRestoreId] = React.useState("");
  const [openMenuId, setOpenMenuId] = React.useState("");

  React.useEffect(() => {
    if (!open) return;

    let active = true;
    setActiveTab(initialTab);
    setActiveSemester("");
    setSearch("");
    setError("");
    setOpenMenuId("");
    setLoading(true);

    api.getArchivedCourses({ page: 1, pageSize: 200 })
      .then((res) => {
        if (!active) return;
        setCourses(res.data.list || []);
      })
      .catch((err) => {
        if (!active) return;
        setCourses([]);
        setError(getErrorMessage(err, "归档课程加载失败"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, initialTab]);

  const tabCounts = React.useMemo(() => {
    return tabs.reduce<Record<ArchiveCourseTabKey, number>>((counts, tab) => {
      counts[tab.key] = courses.filter((course) => getCourseTab(course, fallbackTab) === tab.key).length;
      return counts;
    }, { teach: 0, learn: 0, assist: 0 });
  }, [courses, fallbackTab, tabs]);

  const visibleCourses = React.useMemo(() => {
    const keyword = normalizeKeyword(search);
    return courses
      .filter((course) => getCourseTab(course, fallbackTab) === activeTab)
      .filter((course) => !keyword || courseContainsKeyword(course, keyword));
  }, [activeTab, courses, fallbackTab, search]);

  const semesterGroups = React.useMemo(() => groupCoursesBySemester(visibleCourses), [visibleCourses]);
  const semesterNames = React.useMemo(() => Object.keys(semesterGroups), [semesterGroups]);
  const semesterKey = semesterNames.join("\u0000");

  React.useEffect(() => {
    if (!open) return;
    setActiveSemester((current) => (
      semesterNames.includes(current) ? current : (semesterNames[0] || "")
    ));
  }, [open, semesterKey, semesterNames]);

  if (!open) return null;

  const selectedCourses = activeSemester ? semesterGroups[activeSemester] || [] : [];
  const showEmpty = !loading && !error && visibleCourses.length === 0;

  const handleRestore = async (course: api.Course) => {
    setRestoreId(course.id);
    setError("");
    try {
      await onRestore(course);
      setCourses((current) => current.filter((item) => item.id !== course.id));
      setOpenMenuId("");
    } catch (err) {
      setError(getErrorMessage(err, "恢复课程失败"));
    } finally {
      setRestoreId("");
    }
  };

  return (
    <div className="ktp-archive-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="ktp-archive-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ktp-archive-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="ktp-archive-header">
          <h2 id="ktp-archive-title">归档课程</h2>
          <button className="ktp-archive-close" type="button" aria-label="关闭" onClick={onClose}>
            <X size={18} />
          </button>
        </header>

        <div className="ktp-archive-body">
          <div className="ktp-archive-tools">
            <div className="ktp-archive-tabs" role="tablist" aria-label="归档课程类型">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  className={tab.key === activeTab ? "active" : ""}
                  type="button"
                  role="tab"
                  aria-selected={tab.key === activeTab}
                  onClick={() => {
                    setActiveTab(tab.key);
                    setOpenMenuId("");
                  }}
                >
                  {tab.label}({tabCounts[tab.key] || 0})
                </button>
              ))}
            </div>

            <label className="ktp-archive-search">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="请输入内容"
              />
              <Search size={16} />
            </label>
          </div>

          {loading ? (
            <div className="ktp-archive-empty">课程加载中...</div>
          ) : error ? (
            <div className="ktp-archive-empty error">{error}</div>
          ) : showEmpty ? (
            <div className="ktp-archive-empty">暂无数据</div>
          ) : (
            <div className="ktp-archive-content">
              <aside className="ktp-archive-semesters" aria-label="归档学期">
                {semesterNames.map((semester) => (
                  <button
                    key={semester}
                    className={semester === activeSemester ? "active" : ""}
                    type="button"
                    onClick={() => setActiveSemester(semester)}
                  >
                    {semester}
                  </button>
                ))}
              </aside>

              <div className="ktp-archive-course-list">
                {selectedCourses.map((course) => (
                  <ArchiveCourseCard
                    key={course.id}
                    course={course}
                    tabKey={getCourseTab(course, fallbackTab)}
                    menuOpen={openMenuId === course.id}
                    restoring={restoreId === course.id}
                    onToggleMenu={() => setOpenMenuId((current) => current === course.id ? "" : course.id)}
                    onRestore={() => handleRestore(course)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        <footer className="ktp-archive-footer">
          <button type="button" onClick={onClose}>确定</button>
        </footer>
      </section>
    </div>
  );
}

/** 归档课程卡片组件 */
function ArchiveCourseCard({
  course,
  tabKey,
  menuOpen,
  restoring,
  onToggleMenu,
  onRestore,
}: {
  course: api.Course;
  tabKey: ArchiveCourseTabKey;
  menuOpen: boolean;
  restoring: boolean;
  onToggleMenu: () => void;
  onRestore: () => void;
}) {
  const tagText = tabKey === "teach" ? "教" : tabKey === "assist" ? "助" : "学";
  const joinCode = isJoinCodeDisabled(course.joinCode) ? "已停用" : course.joinCode;
  const courseKind = course.classInfo?.trim() || "一般";

  return (
    <article className="ktp-archive-course-card">
      <div className="ktp-archive-cover">
        <span className="ktp-archive-cover-tag">{tagText}</span>
        <p>加课码 {joinCode}</p>
      </div>

      <div className="ktp-archive-card-info">
        <div className="ktp-archive-card-head">
          <span title={courseKind}>{courseKind}</span>
          <div className="ktp-archive-card-menu">
            <button
              className="ktp-archive-more"
              type="button"
              aria-label={`管理 ${course.name}`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={onToggleMenu}
            >
              <MoreHorizontal size={18} />
            </button>
            {menuOpen ? (
              <ul className="ktp-archive-menu" role="menu">
                <li role="none">
                  <button type="button" role="menuitem" disabled={restoring} onClick={onRestore}>
                    {restoring ? "恢复中..." : "恢复"}
                  </button>
                </li>
              </ul>
            ) : null}
          </div>
        </div>

        <h3>{course.name}</h3>
        <p className="ktp-archive-card-bottom">成员{course.members}人</p>
      </div>
    </article>
  );
}

/** 按学期分组课程 */
function groupCoursesBySemester(courses: api.Course[]) {
  return courses.reduce<Record<string, api.Course[]>>((groups, course) => {
    const semester = course.semester || "未设置学期";
    if (!groups[semester]) groups[semester] = [];
    groups[semester].push(course);
    return groups;
  }, {});
}

/** 根据课程成员角色判断所属标签 */
function getCourseTab(course: api.Course, fallbackTab: ArchiveCourseTabKey): ArchiveCourseTabKey {
  if (course.memberRole === "teacher") return "teach";
  if (course.memberRole === "student") return "learn";
  if (course.memberRole === "assistant") return "assist";
  if (course.type === "teacher") return "teach";
  if (course.type === "student") return "learn";
  return fallbackTab;
}

/** 检查课程是否包含搜索关键词 */
function courseContainsKeyword(course: api.Course, keyword: string) {
  return [
    course.name,
    course.classInfo,
    course.semester,
    course.joinCode,
    course.instructor,
    course.type,
    course.memberRole || "",
  ].some((item) => normalizeKeyword(item).includes(keyword));
}

/** 规范化搜索关键词 */
function normalizeKeyword(value: string) {
  return value.trim().toLowerCase();
}

/** 判断加课码是否已停用 */
function isJoinCodeDisabled(joinCode: string) {
  return joinCode.startsWith("~");
}
