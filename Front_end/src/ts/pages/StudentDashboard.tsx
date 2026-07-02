/** 学生工作台 — 课程卡片浏览（加课/退课/归档）与学习入口 */
import React from "react";
import {
  Boxes,
  FileText,
  GraduationCap,
  MessageCircle,
  MoreHorizontal,
  PenLine,
  Plus,
  Search,
  UsersRound,
  X,
} from "lucide-react";
import * as api from "../api";
import AiAssistant from "../components/AiAssistant";
import ArchivedCoursesDialog, { type ArchiveCourseTab } from "../components/ArchivedCoursesDialog";
import CourseEmptyState from "../components/CourseEmptyState";

/** 学生课程页签 */
type StudentCourseTab = "learn" | "assist";
/** 课程卡片所属区域 */
type CourseCardScope = "pinned" | "list";
/** 学生工作台菜单状态 */
type StudentMenuState = { courseId: string; scope: CourseCardScope } | null;
/** 学生课程操作 */
type StudentCourseAction = "退课" | "归档";

interface StudentDashboardProps {
  showAiAssistant?: boolean;
}

const studentCourseActions: StudentCourseAction[] = ["退课", "归档"];
const studentArchiveTabs: ArchiveCourseTab[] = [
  { key: "learn", label: "我学的" },
  { key: "assist", label: "我协助的" },
];

/** 学生首页 */
export default function StudentDashboard({ showAiAssistant = true }: StudentDashboardProps) {
  const [activeTab, setActiveTab] = React.useState<StudentCourseTab>("learn");
  const [semesters, setSemesters] = React.useState<Record<string, boolean>>({});
  const [search, setSearch] = React.useState("");
  const [courses, setCourses] = React.useState<api.Course[]>([]);
  const [pinnedCourses, setPinnedCourses] = React.useState<api.Course[]>([]);
  const [archivedCourses, setArchivedCourses] = React.useState<api.Course[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [joinOpen, setJoinOpen] = React.useState(false);
  const [joinCode, setJoinCode] = React.useState("");
  const [joinLoading, setJoinLoading] = React.useState(false);
  const [joinError, setJoinError] = React.useState("");
  const [openMenu, setOpenMenu] = React.useState<StudentMenuState>(null);
  const [archiveOpen, setArchiveOpen] = React.useState(false);

  const railItems = [
    { icon: <FileText size={18} />, label: "待办" },
    { icon: <MessageCircle size={18} />, label: "私信" },
    { icon: <UsersRound size={18} />, label: "好友" },
    { icon: <GraduationCap size={18} />, label: "客服" },
    { icon: <Boxes size={18} />, label: "公众号" },
    { icon: <PenLine size={18} />, label: "反馈" },
  ];

  React.useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");
    setOpenMenu(null);

    // "我协助的"功能暂未接入，保留占位
    if (activeTab === "assist") {
      setCourses([]);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    api.getLearningCourses({ page: 1, pageSize: 100 })
      .then((res) => {
        if (!active) return;
        setCourses(res.data.list || []);
        setPinnedCourses(res.data.pinned || []);
        setArchivedCourses(res.data.archived || []);
      })
      .catch((err) => {
        if (!active) return;
        setCourses([]);
        setPinnedCourses([]);
        setArchivedCourses([]);
        setError(getErrorMessage(err, "课程加载失败"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeTab]);

  const searchValue = search.trim().toLowerCase();
  const visibleCourses = courses.filter((course) => course.name.toLowerCase().includes(searchValue));
  const visiblePinnedCourses = pinnedCourses.filter((course) => course.name.toLowerCase().includes(searchValue));
  const isArchivedView = false;
  const semesterGroups: Record<string, api.Course[]> = {};
  for (const course of visibleCourses) {
    if (!semesterGroups[course.semester]) semesterGroups[course.semester] = [];
    semesterGroups[course.semester].push(course);
  }
  const semesterNames = Object.keys(semesterGroups);
  const searchPlaceholder = activeTab === "assist" ? "搜索我协助的课程" : "搜索我学的课程";

  /** 打开加入弹窗 */
  const openJoinDialog = () => {
    setJoinCode("");
    setJoinError("");
    setOpenMenu(null);
    setJoinOpen(true);
  };

  /** 关闭加入弹窗 */
  const closeJoinDialog = () => {
    if (joinLoading) return;
    setJoinOpen(false);
    setJoinCode("");
    setJoinError("");
  };

  /** 更新加课码 */
  const handleJoinCodeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setJoinCode(event.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 6));
    setJoinError("");
  };

  /** 提交加入课程 */
  const handleJoinSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedCode = joinCode.trim().toUpperCase();
    if (!normalizedCode) {
      setJoinError("请输入加课码");
      return;
    }
    if (normalizedCode.length !== 6) {
      setJoinError("请输入 6 位加课码");
      return;
    }

    setJoinLoading(true);
    setJoinError("");

    try {
      const res = await api.joinCourse({ joinCode: normalizedCode });
      const joinedCourse = res.data.course;
      setCourses((prev) => {
        if (prev.some((course) => course.id === joinedCourse.id)) return prev;
        return [joinedCourse, ...prev];
      });
      setSemesters((prev) => ({ ...prev, [joinedCourse.semester]: true }));
      setError("");
      setLoading(false);
      setActiveTab("learn");
      setSearch("");
      setJoinOpen(false);
      setJoinCode("");
    } catch (err) {
      setJoinError(getErrorMessage(err, "加入课程失败"));
    } finally {
      setJoinLoading(false);
    }
  };

  /** 恢复归档课程：从归档列表移回正常列表 */
  const restoreStudentCourse = async (course: api.Course) => {
    try {
      await api.restoreCourse(course.id);
      setArchivedCourses((prev) => prev.filter((item) => item.id !== course.id));
      setCourses((prev) => [...prev, { ...course, isPinned: false }]);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err, "恢复课程失败"));
    }
  };

  /** 从列表移除课程 */
  const removeCourseFromList = (courseId: string) => {
    setCourses((prev) => prev.filter((course) => course.id !== courseId));
    setPinnedCourses((prev) => prev.filter((course) => course.id !== courseId));
  };

  /** 切换课程置顶：在正常列表与置顶列表之间移动 */
  const updateCoursePinned = async (course: api.Course) => {
    const nextPinned = !course.isPinned;
    await api.togglePin(course.id, nextPinned);
    if (nextPinned) {
      setCourses((prev) => prev.filter((item) => item.id !== course.id));
      setPinnedCourses((prev) => [{ ...course, isPinned: true }, ...prev]);
    } else {
      setPinnedCourses((prev) => prev.filter((item) => item.id !== course.id));
      setCourses((prev) => [...prev, { ...course, isPinned: false }]);
    }
    setOpenMenu(null);
    setError("");
  };

  /** 切换课程菜单 */
  const toggleCourseMenu = (event: React.MouseEvent, courseId: string, scope: CourseCardScope) => {
    event.preventDefault();
    event.stopPropagation();
    setOpenMenu((current) => current?.courseId === courseId && current.scope === scope ? null : { courseId, scope });
  };

  /** 退课 */
  const leaveCourse = async (course: api.Course) => {
    const confirmed = window.confirm(`确认退出「${course.name}」吗？退课后该课程将从当前列表中移除。`);
    if (!confirmed) return;

    try {
      await api.leaveCourse(course.id);
      removeCourseFromList(course.id);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err, "退课失败"));
    }
  };

  /** 归档课程：从正常/置顶列表移入归档列表 */
  const archiveStudentCourse = async (course: api.Course) => {
    const confirmed = window.confirm(`确认归档「${course.name}」吗？归档后可在归档管理中查看。`);
    if (!confirmed) return;

    try {
      await api.archiveCourse(course.id);
      setCourses((prev) => prev.filter((item) => item.id !== course.id));
      setPinnedCourses((prev) => prev.filter((item) => item.id !== course.id));
      setArchivedCourses((prev) => [{ ...course, isPinned: false }, ...prev]);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err, "归档课程失败"));
    }
  };

  /** 执行课程菜单动作 */
  const runCourseAction = (course: api.Course, action: StudentCourseAction) => {
    setOpenMenu(null);
    if (action === "退课") {
      leaveCourse(course);
      return;
    }
    archiveStudentCourse(course);
  };

  return (
    <div className="teacher-dashboard teacher-dashboard-home student-dashboard-home" onMouseDown={() => setOpenMenu(null)}>
      <div className="td-home-shell">
        <main className="td-home-main">
          <div className="td-home-toolbar">
            <div />
            <button className="td-home-create-btn" type="button" onClick={openJoinDialog}>
              <Plus size={16} />
              <span>加入课程</span>
            </button>
          </div>

          {visiblePinnedCourses.length > 0 ? (
            <div className="td-home-pinned-region student-home-pinned-region">
              <div className="td-home-semester-head td-home-pinned-head">
                <h2>置顶课程</h2>
              </div>
              <div className="td-home-cards-grid">
                {visiblePinnedCourses.map((course) => (
                  <StudentCourseCard
                    key={course.id}
                    course={course}
                    menuScope="pinned"
                    isArchivedView={isArchivedView}
                    openMenu={openMenu}
                    onToggleMenu={toggleCourseMenu}
                    onRunAction={runCourseAction}
                    onTogglePin={() => updateCoursePinned(course).catch((err) => setError(getErrorMessage(err, "置顶课程失败")))}
                    onRestore={() => restoreStudentCourse(course)}
                  />
                ))}
              </div>
            </div>
          ) : null}

          <div className="td-home-tabs">
            <button className={"td-tab-btn" + (activeTab === "learn" ? " active" : "")} onClick={() => setActiveTab("learn")}>我学的</button>
            <button className={"td-tab-btn" + (activeTab === "assist" ? " active" : "")} onClick={() => setActiveTab("assist")}>我协助的</button>
            <div className="td-home-tabs-actions">
              <button
                className="td-home-archive-btn"
                type="button"
                onClick={() => {
                  setArchiveOpen(true);
                  setError("");
                }}
              >
                归档管理
              </button>
              <label className="td-home-search">
                <Search size={16} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={searchPlaceholder}
                />
              </label>
            </div>
          </div>

          {loading && (
            <div className="td-home-empty-state td-home-load-state">
              <p>课程加载中...</p>
            </div>
          )}

          {!loading && error && (
            <div className="td-home-empty-state td-home-load-state">
              <p>{error}</p>
            </div>
          )}

          {!loading && !error && semesterNames.length === 0 && (
            searchValue ? (
              <div className="td-home-empty-search">没有找到匹配的课程</div>
            ) : (
              <CourseEmptyState />
            )
          )}

          {!loading && !error && semesterNames.map((semester) => {
            const isOpen = semesters[semester] ?? true;
            return (
              <section key={semester} className="td-home-semester-board">
                <div className="td-home-semester-head">
                  <h2>{semester}</h2>
                  <div className="td-home-semester-actions">
                    {!isArchivedView ? (
                      <button className="td-home-text-btn" type="button" onClick={() => api.sortCourses(visibleCourses.map((course) => course.id)).catch(() => {})}>课堂排序</button>
                    ) : null}
                    <button className="td-home-text-btn" type="button" onClick={() => setSemesters({ ...semesters, [semester]: !isOpen })}>
                      {isOpen ? "收起" : "展开"}
                      <span className={"td-home-caret" + (isOpen ? " open" : "")} />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="td-home-cards-grid">
                    {semesterGroups[semester].map((course) => {
                      return (
                        <StudentCourseCard
                          key={course.id}
                          course={course}
                          menuScope="list"
                          isArchivedView={isArchivedView}
                          openMenu={openMenu}
                          onToggleMenu={toggleCourseMenu}
                          onRunAction={runCourseAction}
                          onTogglePin={() => updateCoursePinned(course).catch((err) => setError(getErrorMessage(err, "置顶课程失败")))}
                          onRestore={() => restoreStudentCourse(course)}
                        />
                      );
                    })}
                    {semesterGroups[semester].length === 0 && (
                      <div className="td-home-empty-search">没有找到匹配的课程</div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </main>

        <aside className="td-home-rail">
          {railItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                if (item.label === "待办") api.getTodos().catch(() => {});
                else if (item.label === "私信") api.getMessages().catch(() => {});
                else if (item.label === "好友") api.getFriends().catch(() => {});
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </aside>
      </div>
      {showAiAssistant ? (
        <AiAssistant pageType="student-dashboard" pageData={{ activeTab, search, archiveOpen, courses: courses.map((course) => course.name) }} />
      ) : null}
      <ArchivedCoursesDialog
        open={archiveOpen}
        courses={archivedCourses}
        tabs={studentArchiveTabs}
        initialTab="learn"
        fallbackTab="learn"
        onClose={() => setArchiveOpen(false)}
        onRestore={restoreStudentCourse}
      />
      {joinOpen ? (
        <JoinCourseDialog
          joinCode={joinCode}
          loading={joinLoading}
          error={joinError}
          onChange={handleJoinCodeChange}
          onClose={closeJoinDialog}
          onSubmit={handleJoinSubmit}
        />
      ) : null}
    </div>
  );
}

/** 学生课程卡片 */
function StudentCourseCard({
  course,
  menuScope,
  isArchivedView,
  openMenu,
  onToggleMenu,
  onRunAction,
  onTogglePin,
  onRestore,
}: {
  course: api.Course;
  menuScope: CourseCardScope;
  isArchivedView: boolean;
  openMenu: StudentMenuState;
  onToggleMenu: (event: React.MouseEvent, courseId: string, scope: CourseCardScope) => void;
  onRunAction: (course: api.Course, action: StudentCourseAction) => void;
  onTogglePin: () => void;
  onRestore: () => void;
}) {
  const courseHref = "/#/course/" + encodeURIComponent(course.id);
  const settingsMenuOpen = openMenu?.courseId === course.id && openMenu.scope === menuScope;

  return (
    <article className={"td-home-course-card student-home-course-card" + (course.isPinned ? " pinned" : "")}>
      <a className="td-card-link-overlay" href={courseHref} aria-label={`打开课程 ${course.name}`} />
      <div className="td-home-card-hero">
        <p>{course.semester}</p>
        <h3>{course.name}</h3>
        <div className="td-home-card-code student-home-card-code">
          <CourseCodeIcon />
          <span>加课码: {course.joinCode}</span>
        </div>
      </div>
      <div className="td-home-card-footer student-home-card-footer">
        <span className="student-home-owner">{isArchivedView ? "已归档" : `负责人 ${course.instructor}`}</span>
        <div className="td-home-card-footer-actions" onMouseDown={(event) => event.stopPropagation()}>
          {isArchivedView ? (
            <button className="td-home-pin-btn" type="button" onClick={onRestore}>
              <span>恢复</span>
            </button>
          ) : (
            <>
              <button className="td-home-pin-btn" type="button" onClick={onTogglePin}>
                <span className="td-home-pin-icon" aria-hidden="true" />
                <span>{course.isPinned ? "取消置顶" : "置顶"}</span>
              </button>
              <button
                className="td-home-more-btn"
                type="button"
                aria-label="更多操作"
                aria-haspopup="menu"
                aria-expanded={settingsMenuOpen}
                onClick={(event) => onToggleMenu(event, course.id, menuScope)}
              >
                <MoreHorizontal size={18} />
              </button>
              {settingsMenuOpen ? (
                <DropdownMenu className="student-home-settings-menu" placement="above">
                  {studentCourseActions.map((action) => (
                    <DropdownItem key={action} label={action} onSelect={() => onRunAction(course, action)} />
                  ))}
                </DropdownMenu>
              ) : null}
            </>
          )}
        </div>
      </div>
    </article>
  );
}

/** 加课码图标 */
function CourseCodeIcon() {
  return (
    <span className="td-home-code-icon" aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}

/** 下拉菜单 */
function DropdownMenu({
  children,
  className,
  placement,
}: {
  children: React.ReactNode;
  className: string;
  placement: "above" | "below";
}) {
  return (
    <ul className={`td-home-dropdown-menu td-home-dropdown-${placement} ${className}`} role="menu">
      {children}
    </ul>
  );
}

/** 下拉项 */
function DropdownItem({ label, onSelect }: { label: string; onSelect: () => void }) {
  return (
    <li role="none">
      <button type="button" role="menuitem" onClick={onSelect}>
        {label}
      </button>
    </li>
  );
}

/** 加入课程弹窗 */
function JoinCourseDialog({
  joinCode,
  loading,
  error,
  onChange,
  onClose,
  onSubmit,
}: {
  joinCode: string;
  loading: boolean;
  error: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onClose: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="td-join-backdrop td-student-join-backdrop" role="presentation" onMouseDown={(event) => event.stopPropagation()}>
      <section
        className="td-join-dialog td-student-join-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="td-join-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="td-join-head">
          <h2 id="td-join-title">加入课程</h2>
          <button className="td-join-close" type="button" aria-label="关闭" onClick={onClose} disabled={loading}>
            <X size={32} />
          </button>
        </div>

        <form className="td-join-form td-student-join-form" onSubmit={onSubmit}>
          <div className="td-student-join-field">
            <label htmlFor="td-join-code">
              <span>*</span>
              加课码
            </label>
            <div>
              <input
                id="td-join-code"
                value={joinCode}
                onChange={onChange}
                placeholder="请输入课程加课码"
                maxLength={6}
                disabled={loading}
              />
              {error ? <div className="td-join-error td-student-join-error">{error}</div> : null}
            </div>
          </div>

          <div className="td-join-actions td-student-join-actions">
            <button className="td-join-cancel" type="button" onClick={onClose} disabled={loading}>取消</button>
            <button className="td-join-submit" type="submit" disabled={loading}>
              {loading ? "确认中..." : "确认"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

/** 解析错误消息 */
function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof api.ApiRequestError) return error.message || fallback;
  if (error instanceof Error) return error.message || fallback;
  return fallback;
}

