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
} from "lucide-react";
import * as api from "../api";
import AiAssistant from "../components/AiAssistant";
import { teacherCourseData } from "../data/courses";

interface TeacherDashboardProps {
  showAiAssistant?: boolean;
  showAiNavigation?: boolean;
}

export default function TeacherDashboard({
  showAiAssistant = true,
  showAiNavigation = true,
}: TeacherDashboardProps) {
  const [activeTab, setActiveTab] = React.useState("teach");
  const [semesters, setSemesters] = React.useState({ s2025: true });
  const [search, setSearch] = React.useState("");
  const teacherCourses = teacherCourseData;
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
  const searchValue = search.trim().toLowerCase();
  const visibleTeacherCourses = teacherCourses.filter((course) => course.name.toLowerCase().includes(searchValue));
  const emptyTabText = activeTab === "assist" ? "暂无协助课程" : "暂无学习课程";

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
            <button className="td-home-avatar" type="button" aria-label="个人中心" onClick={() => api.getProfile().catch(() => {})}>
              <img src="/assets/teacher-avatar.png" alt="教师头像" />
            </button>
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
              onClick={() => api.createCourse({ name: "", classInfo: "", semester: "", type: "teacher" }).catch(() => {})}
            >
              + 创建/加入课程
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
              <div className="td-home-semester-head">
                <h2>2025-2026 第二学期</h2>
                <div className="td-home-semester-actions">
                  <button className="td-home-text-btn" type="button" onClick={() => api.sortCourses([]).catch(() => {})}>课堂排序</button>
                  <button className="td-home-text-btn" type="button" onClick={() => setSemesters({ ...semesters, s2025: !semesters.s2025 })}>
                    {semesters.s2025 ? "收起" : "展开"}
                    <span className={"td-home-caret" + (semesters.s2025 ? " open" : "")} />
                  </button>
                </div>
              </div>

              {semesters.s2025 && (
                <div className="td-home-cards-grid">
                  {visibleTeacherCourses.map((course, index) => {
                    const courseHref = "/#/teacher-course/" + encodeURIComponent(course.name);
                    return (
                      <article key={index} className="td-home-course-card">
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
                            <button type="button" onClick={() => api.togglePin(course.name, true).catch(() => {})}>置顶</button>
                            <button type="button" aria-label="更多操作" onClick={() => api.archiveCourse(course.name).catch(() => {})}>
                              <MoreHorizontal size={16} />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                  {visibleTeacherCourses.length === 0 && (
                    <div className="td-home-empty-search">没有找到匹配的课程</div>
                  )}
                </div>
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
    </div>
  );
}
