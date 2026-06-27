import React from "react";
import {
  Bell,
  Boxes,
  FileText,
  GraduationCap,
  MessageCircle,
  MoreHorizontal,
  PenLine,
  Search,
  UsersRound,
  X,
} from "lucide-react";
import * as api from "../api";
import AiAssistant from "../components/AiAssistant";
import UserMenu from "../components/UserMenu";
import { getErrorMessage } from "../utils/authForms";

interface TeacherDashboardProps {
  showAiAssistant?: boolean;
  showAiNavigation?: boolean;
}

type TeacherCourseTab = "teach" | "assist" | "learn";
type TeacherCourseView = "active" | "archived";
type TeacherMenuState =
  | { type: "create" }
  | { type: "code"; courseId: string }
  | { type: "settings"; courseId: string }
  | null;
type CourseCodeAction = "disable" | "reset";
type CourseSettingsAction =
  | "结课"
  | "删除"
  | "编辑"
  | "归档"
  | "复制成新课程"
  | "复制到已有课程"
  | "打包下载"
  | "复制到教研室"
  | "转让";
type CourseEditForm = Pick<api.CreateCourseParams, "name" | "classInfo" | "semester">;

const initialCreateCourseForm: api.CreateCourseParams = {
  name: "",
  classInfo: "",
  semester: "2025-2026 第二学期",
  type: "teacher",
};
const initialEditCourseForm: CourseEditForm = {
  name: "",
  classInfo: "",
  semester: "",
};
const courseCodeActions: { key: CourseCodeAction; label: string }[] = [
  { key: "disable", label: "停用" },
  { key: "reset", label: "重置" },
];
const courseSettingsActions: CourseSettingsAction[] = [
  "结课",
  "删除",
  "编辑",
  "归档",
  "复制成新课程",
  "复制到已有课程",
  "打包下载",
  "复制到教研室",
  "转让",
];

/** 教师首页 */
export default function TeacherDashboard({
  showAiAssistant = true,
  showAiNavigation = true,
}: TeacherDashboardProps) {
  const [activeTab, setActiveTab] = React.useState<TeacherCourseTab>("teach");
  const [courseView, setCourseView] = React.useState<TeacherCourseView>("active");
  const [semesters, setSemesters] = React.useState<Record<string, boolean>>({});
  const [search, setSearch] = React.useState("");
  const [teacherCourses, setTeacherCourses] = React.useState<api.Course[]>([]);
  const [loadingCourses, setLoadingCourses] = React.useState(false);
  const [courseError, setCourseError] = React.useState("");
  const [openMenu, setOpenMenu] = React.useState<TeacherMenuState>(null);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [createForm, setCreateForm] = React.useState<api.CreateCourseParams>(initialCreateCourseForm);
  const [createLoading, setCreateLoading] = React.useState(false);
  const [createError, setCreateError] = React.useState("");
  const [editOpen, setEditOpen] = React.useState(false);
  const [editCourse, setEditCourse] = React.useState<api.Course | null>(null);
  const [editForm, setEditForm] = React.useState<CourseEditForm>(initialEditCourseForm);
  const [editLoading, setEditLoading] = React.useState(false);
  const [editError, setEditError] = React.useState("");
  const [joinOpen, setJoinOpen] = React.useState(false);
  const [joinCode, setJoinCode] = React.useState("");
  const [joinLoading, setJoinLoading] = React.useState(false);
  const [joinError, setJoinError] = React.useState("");
  const menuItems = [
    { label: "我的课堂", active: true },
    { label: "备课区" },
    { label: "虚拟教研室" },
    { label: "智能体（AI）" },
    { label: "Ai学情分析" },
    { label: "知识图谱" },
    { label: "多模态知识库" },
  ];
  const visibleMenuItems = showAiNavigation
    ? menuItems
    : menuItems.filter((item) => !["智能体（AI）", "Ai学情分析", "知识图谱", "多模态知识库"].includes(item.label));
  const railItems = [
    { icon: <FileText size={18} />, label: "待办" },
    { icon: <MessageCircle size={18} />, label: "私信" },
    { icon: <UsersRound size={18} />, label: "好友" },
    { icon: <GraduationCap size={18} />, label: "客服" },
    { icon: <Boxes size={18} />, label: "公众号" },
    { icon: <PenLine size={18} />, label: "反馈" },
  ];
  const emptyTabText = activeTab === "assist" ? "暂无协助课程" : "暂无学习课程";
  const isArchivedView = courseView === "archived";
  const pinnedCourses = React.useMemo(
    () => isArchivedView ? [] : teacherCourses.filter((course) => course.isPinned),
    [isArchivedView, teacherCourses],
  );
  const semesterGroups = React.useMemo(() => {
    return teacherCourses.reduce<Record<string, api.Course[]>>((groups, course) => {
      const semester = course.semester || "未设置学期";
      if (!groups[semester]) groups[semester] = [];
      groups[semester].push(course);
      return groups;
    }, {});
  }, [teacherCourses]);
  const hasTeacherCourses = teacherCourses.length > 0;
  const searchPlaceholder = isArchivedView ? "搜索已归档课程" : "搜索我教的课程";
  const emptyTeachText = isArchivedView ? "暂无归档课程" : "暂无我教的课程";

  React.useEffect(() => {
    if (activeTab !== "teach") return;

    let active = true;
    const timer = window.setTimeout(() => {
      const courseLoader = isArchivedView ? api.getArchivedCourses : api.getTeachingCourses;

      setLoadingCourses(true);
      setCourseError("");
      courseLoader({ page: 1, pageSize: 100, search: search.trim() })
        .then((res) => {
          if (!active) return;
          setTeacherCourses(res.data.list || []);
        })
        .catch((err) => {
          if (!active) return;
          setTeacherCourses([]);
          setCourseError(getErrorMessage(err, "课程加载失败，请稍后重试"));
        })
        .finally(() => {
          if (active) setLoadingCourses(false);
        });
    }, 240);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [activeTab, search, isArchivedView]);

  /** 更新课程列表 */
  const updateCourseInList = (updatedCourse: api.Course) => {
    setTeacherCourses((courses) =>
      sortCoursesByPinned(courses.map((course) => course.id === updatedCourse.id ? updatedCourse : course)),
    );
  };

  /** 移除课程 */
  const removeCourseFromList = (courseId: string) => {
    setTeacherCourses((courses) => courses.filter((course) => course.id !== courseId));
  };

  /** 新增课程 */
  const addCourseToList = (course: api.Course) => {
    setTeacherCourses((courses) => sortCoursesByPinned([course, ...courses.filter((item) => item.id !== course.id)]));
    setSemesters((current) => ({ ...current, [course.semester || "未设置学期"]: true }));
  };

  /** 切换课程置顶 */
  const updateCoursePinned = async (course: api.Course) => {
    const nextPinned = !course.isPinned;
    await api.togglePin(course.id, nextPinned);
    setTeacherCourses((courses) =>
      sortCoursesByPinned(courses.map((item) => item.id === course.id ? { ...item, isPinned: nextPinned } : item)),
    );
    setOpenMenu(null);
  };

  /** 归档课程 */
  const archiveCourse = async (course: api.Course) => {
    const confirmed = window.confirm(`确认归档「${course.name}」吗？归档后可在归档管理中查看和恢复。`);
    if (!confirmed) return;

    await api.archiveCourse(course.id);
    setTeacherCourses((courses) => courses.filter((item) => item.id !== course.id));
  };

  /** 恢复课程 */
  const restoreCourse = async (course: api.Course) => {
    await api.updateCourse(course.id, { status: "active" });
    setTeacherCourses((courses) => courses.filter((item) => item.id !== course.id));
  };

  /** 打开创建弹窗 */
  const openCreateDialog = () => {
    setCreateForm(initialCreateCourseForm);
    setCreateError("");
    setOpenMenu(null);
    setCreateOpen(true);
  };

  /** 关闭创建弹窗 */
  const closeCreateDialog = () => {
    if (createLoading) return;
    setCreateOpen(false);
    setCreateError("");
  };

  /** 打开编辑弹窗 */
  const openEditDialog = (course: api.Course) => {
    setEditCourse(course);
    setEditForm({
      name: course.name,
      classInfo: course.classInfo || "",
      semester: course.semester || "",
    });
    setEditError("");
    setOpenMenu(null);
    setEditOpen(true);
  };

  /** 关闭编辑弹窗 */
  const closeEditDialog = () => {
    if (editLoading) return;
    setEditOpen(false);
    setEditCourse(null);
    setEditForm(initialEditCourseForm);
    setEditError("");
  };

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

  /** 更新创建表单 */
  const updateCreateForm = <K extends keyof api.CreateCourseParams>(key: K, value: api.CreateCourseParams[K]) => {
    setCreateForm((current) => ({ ...current, [key]: value }));
  };

  /** 更新编辑表单 */
  const updateEditForm = <K extends keyof CourseEditForm>(key: K, value: CourseEditForm[K]) => {
    setEditForm((current) => ({ ...current, [key]: value }));
  };

  /** 提交创建课程 */
  const handleCreateCourse = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = createForm.name.trim();
    const classInfo = createForm.classInfo.trim();
    const semester = createForm.semester.trim();

    if (!name) {
      setCreateError("请输入课程名称");
      return;
    }
    if (!semester) {
      setCreateError("请输入学期");
      return;
    }

    setCreateLoading(true);
    setCreateError("");
    try {
      const res = await api.createCourse({
        name,
        classInfo,
        semester,
        type: "teacher",
      });
      setCourseView("active");
      setSearch("");
      setCourseError("");
      setTeacherCourses((courses) => [res.data, ...courses.filter((course) => course.id !== res.data.id)]);
      setSemesters((current) => ({ ...current, [res.data.semester || "未设置学期"]: true }));
      setCreateOpen(false);
      setCreateForm(initialCreateCourseForm);
    } catch (err) {
      setCreateError(getErrorMessage(err, "创建课程失败"));
    } finally {
      setCreateLoading(false);
    }
  };

  /** 提交编辑课程 */
  const handleEditCourse = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editCourse) return;
    const name = editForm.name.trim();
    const classInfo = editForm.classInfo.trim();
    const semester = editForm.semester.trim();

    if (!name) {
      setEditError("请输入课程名称");
      return;
    }
    if (!semester) {
      setEditError("请输入学期");
      return;
    }

    setEditLoading(true);
    setEditError("");
    try {
      const res = await api.updateCourse(editCourse.id, { name, classInfo, semester });
      updateCourseInList(res.data);
      setSemesters((current) => ({ ...current, [res.data.semester || "未设置学期"]: true }));
      setEditOpen(false);
      setEditCourse(null);
      setEditForm(initialEditCourseForm);
    } catch (err) {
      setEditError(getErrorMessage(err, "编辑课程失败"));
    } finally {
      setEditLoading(false);
    }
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
      await api.joinCourse({ joinCode: normalizedCode });
      setJoinOpen(false);
      setJoinCode("");
      setActiveTab("learn");
    } catch (err) {
      setJoinError(getErrorMessage(err, "加入课程失败"));
    } finally {
      setJoinLoading(false);
    }
  };
  /** 切换创建菜单 */
  const toggleCreateMenu = () => {
    setOpenMenu((current) => current?.type === "create" ? null : { type: "create" });
  };
  /** 切换课程菜单 */
  const toggleCourseMenu = (event: React.MouseEvent, nextMenu: Exclude<TeacherMenuState, null>) => {
    event.preventDefault();
    event.stopPropagation();
    setOpenMenu((current) => (
      current?.type === nextMenu.type && "courseId" in current && "courseId" in nextMenu && current.courseId === nextMenu.courseId
        ? null
        : nextMenu
    ));
  };
  /** 执行邀请码操作 */
  const runCodeAction = (course: api.Course, action: CourseCodeAction) => {
    setOpenMenu(null);
    if (action === "disable") {
      if (isJoinCodeDisabled(course.joinCode)) {
        setCourseError("该课程加课码已停用");
        return;
      }
      const confirmed = window.confirm(`确认停用「${course.name}」的加课码吗？停用后学生将无法通过当前加课码加入课程。`);
      if (!confirmed) return;
      api.disableCourseJoinCode(course.id)
        .then((res) => updateCourseInList(res.data))
        .catch((err) => setCourseError(getErrorMessage(err, "停用加课码失败")));
      return;
    }
    const confirmed = window.confirm(`确认重置「${course.name}」的加课码吗？旧加课码将立即失效。`);
    if (!confirmed) return;
    api.resetCourseJoinCode(course.id)
      .then((res) => updateCourseInList(res.data))
      .catch((err) => setCourseError(getErrorMessage(err, "重置加课码失败")));
  };

  /** 执行课程动作 */
  const runSettingsAction = (course: api.Course, action: CourseSettingsAction) => {
    setOpenMenu(null);
    if (action === "结课") {
      const confirmed = window.confirm(`确认结课「${course.name}」吗？结课后该课程将从当前教学课程中移除。`);
      if (!confirmed) return;
      api.closeCourse(course.id)
        .then(() => removeCourseFromList(course.id))
        .catch((err) => setCourseError(getErrorMessage(err, "结课失败")));
      return;
    }
    if (action === "删除") {
      const confirmed = window.confirm(`确认删除「${course.name}」吗？删除后课程将不再显示。`);
      if (!confirmed) return;
      api.deleteCourse(course.id)
        .then(() => removeCourseFromList(course.id))
        .catch((err) => setCourseError(getErrorMessage(err, "删除课程失败")));
      return;
    }
    if (action === "编辑") {
      openEditDialog(course);
      return;
    }
    if (action === "归档") {
      archiveCourse(course).catch((err) => setCourseError(getErrorMessage(err, "归档课程失败")));
      return;
    }
    if (action === "复制成新课程") {
      const confirmed = window.confirm(`确认将「${course.name}」复制成新课程吗？课程内容会复制，成员不会复制。`);
      if (!confirmed) return;
      api.copyCourse(course.id)
        .then((res) => {
          setCourseView("active");
          setSearch("");
          setCourseError("");
          addCourseToList(res.data);
        })
        .catch((err) => setCourseError(getErrorMessage(err, "复制课程失败")));
      return;
    }
    if (action === "打包下载") {
      api.downloadCoursePackage(course.id).catch((err) => setCourseError(getErrorMessage(err, "打包下载失败")));
      return;
    }
    setCourseError(`${action}功能暂未开放`);
  };

  return (
    <div className="teacher-dashboard teacher-dashboard-home" onMouseDown={() => setOpenMenu(null)}>
      <header className="td-home-header">
        <div className="td-home-header-inner">
          <a className="td-home-logo" href="/">
            <img src="/assets/logo_blue.png" alt="课堂派" />
          </a>
          <div className="td-home-supervise">督导视角</div>
          <nav className="td-home-nav">
            {visibleMenuItems.map((item) => (
              <a key={item.label} className={item.active ? "active" : ""} href="#">{item.label}</a>
            ))}
          </nav>
          <div className="td-home-actions">
            <button className="td-home-icon-btn" type="button" onClick={() => api.getProfile().catch(() => {})}>
              <MoreHorizontal size={20} />
              <span>更多</span>
            </button>
            <button className="td-home-icon-circle" type="button" aria-label="通知" onClick={() => api.getNotifications().catch(() => {})}>
              <Bell size={18} />
            </button>
            <UserMenu avatarSrc="/assets/teacher-avatar.png" avatarAlt="教师头像" />
          </div>
        </div>
      </header>

      <div className="td-home-shell">
        <main className="td-home-main">
          <div className="td-home-toolbar">
            <div />
            <div className="td-home-create-menu-wrap" onMouseDown={(event) => event.stopPropagation()}>
              <button
                className="td-home-create-btn"
                type="button"
                aria-haspopup="menu"
                aria-expanded={openMenu?.type === "create"}
                onClick={toggleCreateMenu}
              >
                <span className="td-home-create-plus">+</span>
                创建/加入课程
              </button>
              {openMenu?.type === "create" ? (
                <DropdownMenu className="td-home-create-menu" placement="above">
                  <DropdownItem label="创建课程" onSelect={openCreateDialog} />
                  <DropdownItem label="加入课程" onSelect={openJoinDialog} />
                </DropdownMenu>
              ) : null}
            </div>
          </div>

          {pinnedCourses.length > 0 ? (
            <div className="td-home-pinned-region">
              <div className="td-home-semester-head td-home-pinned-head">
                <h2>置顶课程</h2>
              </div>
              <div className="td-home-cards-grid">
                {pinnedCourses.map((course) => (
                  <TeacherCourseCard
                    key={course.id}
                    course={course}
                    isArchivedView={isArchivedView}
                    openMenu={openMenu}
                    onToggleMenu={toggleCourseMenu}
                    onCodeAction={runCodeAction}
                    onSettingsAction={runSettingsAction}
                    onTogglePin={() => updateCoursePinned(course).catch((err) => setCourseError(getErrorMessage(err, "置顶课程失败")))}
                    onRestore={() => restoreCourse(course).catch((err) => setCourseError(getErrorMessage(err, "恢复课程失败")))}
                  />
                ))}
              </div>
            </div>
          ) : null}

          <div className="td-home-tabs">
            <button className={"td-tab-btn" + (activeTab === "teach" ? " active" : "")} onClick={() => { setActiveTab("teach"); setCourseView("active"); }}>我教的</button>
            <button className={"td-tab-btn" + (activeTab === "assist" ? " active" : "")} onClick={() => { setActiveTab("assist"); setCourseView("active"); }}>我协助的</button>
            <button className={"td-tab-btn" + (activeTab === "learn" ? " active" : "")} onClick={() => { setActiveTab("learn"); setCourseView("active"); }}>我学的</button>
            <div className="td-home-tabs-actions">
              <button
                className={"td-home-archive-btn" + (isArchivedView ? " active" : "")}
                type="button"
                onClick={() => {
                  setActiveTab("teach");
                  setCourseView(isArchivedView ? "active" : "archived");
                  setSearch("");
                  setCourseError("");
                }}
              >
                {isArchivedView ? "返回我教的" : "归档管理"}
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

          {activeTab === "teach" && (
            <section className="td-home-semester-board">
              {loadingCourses && !hasTeacherCourses ? (
                <div className="td-home-empty-search">课程加载中...</div>
              ) : courseError ? (
                <div className="td-home-empty-search">{courseError}</div>
              ) : !hasTeacherCourses ? (
                <div className="td-home-empty-search">{search.trim() ? "没有找到匹配的课程" : emptyTeachText}</div>
              ) : (
                <>
                  {Object.entries(semesterGroups).map(([semester, courses]) => {
                    const expanded = semesters[semester] !== false;
                    return (
                      <div className="td-home-course-section" key={semester}>
                        <div className="td-home-semester-head">
                          <h2>{semester}</h2>
                          <div className="td-home-semester-actions">
                            {!isArchivedView ? (
                              <button
                                className="td-home-text-btn"
                                type="button"
                                onClick={() => api.sortCourses(teacherCourses.map((course) => course.id)).catch(() => {})}
                              >
                                课堂排序
                              </button>
                            ) : null}
                            <button
                              className="td-home-text-btn"
                              type="button"
                              onClick={() => setSemesters({ ...semesters, [semester]: !expanded })}
                            >
                              {expanded ? "收起" : "展开"}
                              <span className={"td-home-caret" + (expanded ? " open" : "")} />
                            </button>
                          </div>
                        </div>

                        {expanded && (
                          <div className="td-home-cards-grid">
                            {courses.map((course) => (
                              <TeacherCourseCard
                                key={course.id}
                                course={course}
                                isArchivedView={isArchivedView}
                                openMenu={openMenu}
                                onToggleMenu={toggleCourseMenu}
                                onCodeAction={runCodeAction}
                                onSettingsAction={runSettingsAction}
                                onTogglePin={() => updateCoursePinned(course).catch((err) => setCourseError(getErrorMessage(err, "置顶课程失败")))}
                                onRestore={() => restoreCourse(course).catch((err) => setCourseError(getErrorMessage(err, "恢复课程失败")))}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </>
              )}
            </section>
          )}

          {activeTab !== "teach" && (
            <div className="td-home-mobile-grid">
              {Array.from({ length: 8 }, (_, index) => (
                <div key={index} className="td-home-mobile-placeholder">
                  <div className="td-home-mobile-placeholder-top" />
                  <div className="td-home-mobile-placeholder-bottom" />
                </div>
              ))}
              <div className="td-home-empty-state">
                <img src="/assets/task.png" alt="" />
                <p>{emptyTabText}</p>
              </div>
            </div>
          )}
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
                else if (item.label === "反馈") api.submitFeedback("").catch(() => {});
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </aside>
      </div>
      {showAiAssistant ? (
        <AiAssistant pageType="teacher-dashboard" pageData={{ activeTab, search, courses: teacherCourses.map((course) => course.name) }} />
      ) : null}
      {createOpen ? (
        <CreateCourseDialog
          form={createForm}
          loading={createLoading}
          error={createError}
          onChange={updateCreateForm}
          onClose={closeCreateDialog}
          onSubmit={handleCreateCourse}
        />
      ) : null}
      {editOpen ? (
        <EditCourseDialog
          form={editForm}
          loading={editLoading}
          error={editError}
          onChange={updateEditForm}
          onClose={closeEditDialog}
          onSubmit={handleEditCourse}
        />
      ) : null}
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

/** 课程卡片 */
function TeacherCourseCard({
  course,
  isArchivedView,
  openMenu,
  onToggleMenu,
  onCodeAction,
  onSettingsAction,
  onTogglePin,
  onRestore,
}: {
  course: api.Course;
  isArchivedView: boolean;
  openMenu: TeacherMenuState;
  onToggleMenu: (event: React.MouseEvent, nextMenu: Exclude<TeacherMenuState, null>) => void;
  onCodeAction: (course: api.Course, action: CourseCodeAction) => void;
  onSettingsAction: (course: api.Course, action: CourseSettingsAction) => void;
  onTogglePin: () => void;
  onRestore: () => void;
}) {
  const courseHref = "/#/teacher-course/" + encodeURIComponent(course.id);
  const codeMenuOpen = openMenu?.type === "code" && openMenu.courseId === course.id;
  const settingsMenuOpen = !isArchivedView && openMenu?.type === "settings" && openMenu.courseId === course.id;
  const joinCodeText = isJoinCodeDisabled(course.joinCode) ? "已停用" : course.joinCode;

  return (
    <article className={"td-home-course-card" + (course.isPinned ? " pinned" : "")}>
      <a className="td-card-link-overlay" href={courseHref} aria-label={`打开课程 ${course.name}`} />
      <div className="td-home-card-hero">
        <p>{course.semester}</p>
        <h3>{course.name}</h3>
        <div className="td-home-card-code" onMouseDown={(event) => event.stopPropagation()}>
          <button
            className="td-home-card-code-trigger"
            type="button"
            aria-haspopup="menu"
            aria-expanded={codeMenuOpen}
            onClick={(event) => onToggleMenu(event, { type: "code", courseId: course.id })}
          >
            <CourseCodeIcon />
            <span>加课码: {joinCodeText}</span>
            <span className={"td-home-card-code-caret" + (codeMenuOpen ? " open" : "")} />
          </button>
          {codeMenuOpen ? (
            <DropdownMenu className="td-home-code-menu" placement="below">
              {courseCodeActions.map((action) => (
                <DropdownItem
                  key={action.key}
                  label={action.label}
                  onSelect={() => onCodeAction(course, action.key)}
                />
              ))}
            </DropdownMenu>
          ) : null}
        </div>
      </div>
      <div className="td-home-card-footer">
        <span>{isArchivedView ? "已归档" : `成员 ${course.members}人`}</span>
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
                onClick={(event) => onToggleMenu(event, { type: "settings", courseId: course.id })}
              >
                <MoreHorizontal size={18} />
              </button>
              {settingsMenuOpen ? (
                <DropdownMenu className="td-home-settings-menu" placement="above">
                  {courseSettingsActions.map((action) => (
                    <DropdownItem
                      key={action}
                      label={action}
                      onSelect={() => onSettingsAction(course, action)}
                    />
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

/** 创建课程弹窗 */
function CreateCourseDialog({
  form,
  loading,
  error,
  onChange,
  onClose,
  onSubmit,
}: {
  form: api.CreateCourseParams;
  loading: boolean;
  error: string;
  onChange: <K extends keyof api.CreateCourseParams>(key: K, value: api.CreateCourseParams[K]) => void;
  onClose: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="td-join-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="td-join-dialog td-create-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="td-create-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="td-join-head">
          <h2 id="td-create-title">创建课程</h2>
          <button className="td-join-close" type="button" aria-label="关闭" onClick={onClose} disabled={loading}>
            <X size={18} />
          </button>
        </div>

        <form className="td-join-form" onSubmit={onSubmit}>
          <label className="td-join-field">
            <span>课程名称</span>
            <input
              value={form.name}
              onChange={(event) => onChange("name", event.target.value)}
              placeholder="请输入课程名称"
              autoFocus
              maxLength={120}
              disabled={loading}
            />
          </label>

          <label className="td-join-field">
            <span>班级信息</span>
            <input
              value={form.classInfo}
              onChange={(event) => onChange("classInfo", event.target.value)}
              placeholder="请输入班级或课程说明"
              maxLength={160}
              disabled={loading}
            />
          </label>

          <label className="td-join-field">
            <span>学期</span>
            <input
              value={form.semester}
              onChange={(event) => onChange("semester", event.target.value)}
              placeholder="例如：2025-2026 第二学期"
              maxLength={80}
              disabled={loading}
            />
          </label>

          {error ? <div className="td-join-error">{error}</div> : null}

          <div className="td-join-actions">
            <button className="td-join-cancel" type="button" onClick={onClose} disabled={loading}>取消</button>
            <button className="td-join-submit" type="submit" disabled={loading || !form.name.trim() || !form.semester.trim()}>
              {loading ? "创建中..." : "创建课程"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

/** 编辑课程弹窗 */
function EditCourseDialog({
  form,
  loading,
  error,
  onChange,
  onClose,
  onSubmit,
}: {
  form: CourseEditForm;
  loading: boolean;
  error: string;
  onChange: <K extends keyof CourseEditForm>(key: K, value: CourseEditForm[K]) => void;
  onClose: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="td-join-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="td-join-dialog td-create-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="td-edit-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="td-join-head">
          <h2 id="td-edit-title">编辑课程</h2>
          <button className="td-join-close" type="button" aria-label="关闭" onClick={onClose} disabled={loading}>
            <X size={18} />
          </button>
        </div>

        <form className="td-join-form" onSubmit={onSubmit}>
          <label className="td-join-field">
            <span>课程名称</span>
            <input
              value={form.name}
              onChange={(event) => onChange("name", event.target.value)}
              placeholder="请输入课程名称"
              autoFocus
              maxLength={120}
              disabled={loading}
            />
          </label>

          <label className="td-join-field">
            <span>班级信息</span>
            <input
              value={form.classInfo}
              onChange={(event) => onChange("classInfo", event.target.value)}
              placeholder="请输入班级或课程说明"
              maxLength={160}
              disabled={loading}
            />
          </label>

          <label className="td-join-field">
            <span>学期</span>
            <input
              value={form.semester}
              onChange={(event) => onChange("semester", event.target.value)}
              placeholder="例如：2025-2026 第二学期"
              maxLength={80}
              disabled={loading}
            />
          </label>

          {error ? <div className="td-join-error">{error}</div> : null}

          <div className="td-join-actions">
            <button className="td-join-cancel" type="button" onClick={onClose} disabled={loading}>取消</button>
            <button className="td-join-submit" type="submit" disabled={loading || !form.name.trim() || !form.semester.trim()}>
              {loading ? "保存中..." : "保存"}
            </button>
          </div>
        </form>
      </section>
    </div>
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
    <div className="td-join-backdrop td-student-join-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="td-join-dialog td-student-join-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="td-teacher-join-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="td-join-head">
          <h2 id="td-teacher-join-title">加入课程</h2>
          <button className="td-join-close" type="button" aria-label="关闭" onClick={onClose} disabled={loading}>
            <X size={32} />
          </button>
        </div>

        <form className="td-join-form td-student-join-form" onSubmit={onSubmit}>
          <div className="td-student-join-field">
            <label htmlFor="td-teacher-join-code">
              <span>*</span>
              加课码
            </label>
            <div>
              <input
                id="td-teacher-join-code"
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

/** 课程置顶排序 */
function sortCoursesByPinned(courses: api.Course[]) {
  return [...courses].sort((left, right) => Number(right.isPinned) - Number(left.isPinned));
}

/** 判断加课码停用 */
function isJoinCodeDisabled(joinCode: string) {
  return joinCode.startsWith("~");
}
