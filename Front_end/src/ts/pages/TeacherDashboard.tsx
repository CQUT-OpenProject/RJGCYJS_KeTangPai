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

const initialCreateCourseForm: api.CreateCourseParams = {
  name: "",
  classInfo: "",
  semester: "2025-2026 第二学期",
  type: "teacher",
};

export default function TeacherDashboard({
  showAiAssistant = true,
  showAiNavigation = true,
}: TeacherDashboardProps) {
  const [activeTab, setActiveTab] = React.useState("teach");
  const [semesters, setSemesters] = React.useState<Record<string, boolean>>({});
  const [search, setSearch] = React.useState("");
  const [teacherCourses, setTeacherCourses] = React.useState<api.Course[]>([]);
  const [loadingCourses, setLoadingCourses] = React.useState(false);
  const [courseError, setCourseError] = React.useState("");
  const [createOpen, setCreateOpen] = React.useState(false);
  const [createForm, setCreateForm] = React.useState<api.CreateCourseParams>(initialCreateCourseForm);
  const [createLoading, setCreateLoading] = React.useState(false);
  const [createError, setCreateError] = React.useState("");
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
  const semesterGroups = React.useMemo(() => {
    return teacherCourses.reduce<Record<string, api.Course[]>>((groups, course) => {
      const semester = course.semester || "未设置学期";
      if (!groups[semester]) groups[semester] = [];
      groups[semester].push(course);
      return groups;
    }, {});
  }, [teacherCourses]);
  const hasTeacherCourses = teacherCourses.length > 0;

  React.useEffect(() => {
    if (activeTab !== "teach") return;

    let active = true;
    const timer = window.setTimeout(() => {
      setLoadingCourses(true);
      setCourseError("");
      api.getTeachingCourses({ page: 1, pageSize: 100, search: search.trim() })
        .then((res) => {
          if (!active) return;
          setTeacherCourses(res.data.list);
        })
        .catch((err) => {
          if (!active) return;
          setTeacherCourses([]);
          setCourseError(err instanceof api.ApiRequestError ? err.message : "课程加载失败，请稍后重试");
        })
        .finally(() => {
          if (active) setLoadingCourses(false);
        });
    }, 240);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [activeTab, search]);

  const updateCoursePinned = async (course: api.Course) => {
    const nextPinned = !course.isPinned;
    await api.togglePin(course.id, nextPinned);
    setTeacherCourses((courses) =>
      courses.map((item) => item.id === course.id ? { ...item, isPinned: nextPinned } : item),
    );
  };

  const archiveCourse = async (course: api.Course) => {
    await api.archiveCourse(course.id);
    setTeacherCourses((courses) => courses.filter((item) => item.id !== course.id));
  };

  const openCreateDialog = () => {
    setCreateForm(initialCreateCourseForm);
    setCreateError("");
    setCreateOpen(true);
  };

  const closeCreateDialog = () => {
    if (createLoading) return;
    setCreateOpen(false);
    setCreateError("");
  };

  const updateCreateForm = <K extends keyof api.CreateCourseParams>(key: K, value: api.CreateCourseParams[K]) => {
    setCreateForm((current) => ({ ...current, [key]: value }));
  };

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

  return (
    <div className="teacher-dashboard teacher-dashboard-home">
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
            <button
              className="td-home-create-btn"
              type="button"
              onClick={openCreateDialog}
            >
              + 创建课程
            </button>
          </div>

          <div className="td-home-tabs">
            <button className={"td-tab-btn" + (activeTab === "teach" ? " active" : "")} onClick={() => setActiveTab("teach")}>我教的</button>
            <button className={"td-tab-btn" + (activeTab === "assist" ? " active" : "")} onClick={() => setActiveTab("assist")}>我协助的</button>
            <button className={"td-tab-btn" + (activeTab === "learn" ? " active" : "")} onClick={() => setActiveTab("learn")}>我学的</button>
            <div className="td-home-tabs-actions">
              <button className="td-home-archive-btn" type="button" onClick={() => api.getArchivedCourses().catch(() => {})}>归档管理</button>
              <label className="td-home-search">
                <Search size={16} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="搜索我教的课程"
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
                <div className="td-home-empty-search">{search.trim() ? "没有找到匹配的课程" : "暂无我教的课程"}</div>
              ) : (
                Object.entries(semesterGroups).map(([semester, courses]) => {
                  const expanded = semesters[semester] !== false;
                  return (
                    <React.Fragment key={semester}>
                      <div className="td-home-semester-head">
                        <h2>{semester}</h2>
                        <div className="td-home-semester-actions">
                          <button
                            className="td-home-text-btn"
                            type="button"
                            onClick={() => api.sortCourses(teacherCourses.map((course) => course.id)).catch(() => {})}
                          >
                            课堂排序
                          </button>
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
                          {courses.map((course) => {
                            const courseHref = "/#/teacher-course/" + encodeURIComponent(course.name);
                            return (
                              <article key={course.id} className="td-home-course-card">
                                <a className="td-card-link-overlay" href={courseHref} aria-label={`打开课程 ${course.name}`} />
                                <div className="td-home-card-hero">
                                  <p>{course.semester}</p>
                                  <h3>{course.name}</h3>
                                  <div className="td-home-card-code">
                                    <span>加课码: {course.joinCode}</span>
                                    <button type="button" onClick={() => { navigator.clipboard?.writeText(course.joinCode); }}>▼</button>
                                  </div>
                                </div>
                                <div className="td-home-card-footer">
                                  <span>成员 {course.members}人</span>
                                  <div className="td-home-card-footer-actions">
                                    <button type="button" onClick={() => updateCoursePinned(course).catch(() => {})}>
                                      {course.isPinned ? "取消置顶" : "置顶"}
                                    </button>
                                    <button type="button" aria-label="更多操作" onClick={() => archiveCourse(course).catch(() => {})}>
                                      <MoreHorizontal size={16} />
                                    </button>
                                  </div>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      )}
                    </React.Fragment>
                  );
                })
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
    </div>
  );
}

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
