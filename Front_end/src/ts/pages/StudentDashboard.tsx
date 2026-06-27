import React from "react";
import {
  Bell,
  BookOpenCheck,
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
import UserMenu from "../components/UserMenu";

type StudentCourseTab = "learn" | "assist";

interface StudentDashboardProps {
  showAiAssistant?: boolean;
}

/** 学生首页 */
export default function StudentDashboard({ showAiAssistant = true }: StudentDashboardProps) {
  const [activeTab, setActiveTab] = React.useState<StudentCourseTab>("learn");
  const [semesters, setSemesters] = React.useState<Record<string, boolean>>({});
  const [search, setSearch] = React.useState("");
  const [courses, setCourses] = React.useState<api.Course[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [joinOpen, setJoinOpen] = React.useState(false);
  const [joinCode, setJoinCode] = React.useState("");
  const [joinLoading, setJoinLoading] = React.useState(false);
  const [joinError, setJoinError] = React.useState("");

  const menuItems = [
    { label: "我的课堂", active: true },
  ];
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

    const courseLoader = activeTab === "learn" ? api.getLearningCourses : api.getAssistingCourses;

    setLoading(true);
    setError("");

    courseLoader({ page: 1, pageSize: 100 })
      .then((res) => {
        if (!active) return;
        setCourses(res.data.list || []);
      })
      .catch((err) => {
        if (!active) return;
        setCourses([]);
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

  return (
    <div className="teacher-dashboard teacher-dashboard-home student-dashboard-home">
      <header className="td-home-header">
        <div className="td-home-header-inner">
          <a className="td-home-logo" href="/">
            <img src="/assets/logo_blue.png" alt="课堂派" />
          </a>
          <nav className="td-home-nav">
            {menuItems.map((item) => (
              <a key={item.label} className={item.active ? "active" : ""} href="#">{item.label}</a>
            ))}
          </nav>
          <div className="td-home-actions">
            <button className="td-home-paper-check" type="button" onClick={() => api.getProfile().catch(() => {})}>
              <BookOpenCheck size={28} />
              <span>论文查重</span>
              <em>Hot</em>
            </button>
            <button className="td-home-icon-circle" type="button" aria-label="通知" onClick={() => api.getNotifications().catch(() => {})}>
              <Bell size={18} />
            </button>
            <UserMenu avatarSrc="/assets/teacher-avatar.png" avatarAlt="学生头像" />
          </div>
        </div>
      </header>

      <div className="td-home-shell">
        <main className="td-home-main">
          <div className="td-home-toolbar">
            <div />
            <button className="td-home-create-btn" type="button" onClick={openJoinDialog}>
              <Plus size={16} />
              <span>加入课程</span>
            </button>
          </div>

          <div className="td-home-tabs">
            <button className={"td-tab-btn" + (activeTab === "learn" ? " active" : "")} onClick={() => setActiveTab("learn")}>我学的</button>
            <button className={"td-tab-btn" + (activeTab === "assist" ? " active" : "")} onClick={() => setActiveTab("assist")}>我协助的</button>
            <div className="td-home-tabs-actions">
              <button className="td-home-archive-btn" type="button" onClick={() => api.getArchivedCourses().catch(() => {})}>归档管理</button>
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
            <div className="td-home-empty-state td-home-load-state">
              <img src="/assets/course-empty.png" alt="" />
              <p>{searchValue ? "没有找到匹配的课程" : "暂无课程"}</p>
            </div>
          )}

          {!loading && !error && semesterNames.map((semester) => {
            const isOpen = semesters[semester] ?? true;
            return (
              <section key={semester} className="td-home-semester-board">
                <div className="td-home-semester-head">
                  <h2>{semester}</h2>
                  <div className="td-home-semester-actions">
                    <button className="td-home-text-btn" type="button" onClick={() => api.sortCourses(visibleCourses.map((course) => course.id)).catch(() => {})}>课堂排序</button>
                    <button className="td-home-text-btn" type="button" onClick={() => setSemesters({ ...semesters, [semester]: !isOpen })}>
                      {isOpen ? "收起" : "展开"}
                      <span className={"td-home-caret" + (isOpen ? " open" : "")} />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="td-home-cards-grid">
                    {semesterGroups[semester].map((course) => {
                      const courseHref = "/#/course/" + encodeURIComponent(course.id);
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
                            <span>负责人 {course.instructor}</span>
                            <div className="td-home-card-footer-actions">
                              <button
                                type="button"
                                onClick={() => {
                                  api.togglePin(course.id, !course.isPinned)
                                    .then(() => {
                                      setCourses((prev) => prev.map((item) => (
                                        item.id === course.id ? { ...item, isPinned: !item.isPinned } : item
                                      )));
                                    })
                                    .catch(() => {});
                                }}
                              >
                                {course.isPinned ? "取消置顶" : "置顶"}
                              </button>
                              <button type="button" aria-label="更多操作" onClick={() => api.getCourseDetail(course.id).catch(() => {})}>
                                <MoreHorizontal size={16} />
                              </button>
                            </div>
                          </div>
                        </article>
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
        <AiAssistant pageType="student-dashboard" pageData={{ activeTab, search, courses: courses.map((course) => course.name) }} />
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
