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
import { studentCourseData } from "../data/courses";
import type { CourseRecord } from "../types/course";

type StudentSemesterKey = "s2025" | "s2024";

interface StudentDashboardProps {
  showAiAssistant?: boolean;
}

export default function StudentDashboard({ showAiAssistant = true }: StudentDashboardProps) {
  const [activeTab, setActiveTab] = React.useState("learn");
  const [semesters, setSemesters] = React.useState<Record<StudentSemesterKey, boolean>>({ s2025: true, s2024: false });
  const [search, setSearch] = React.useState("");

  const pinnedCourses: CourseRecord[] = studentCourseData;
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

  const searchValue = search.trim().toLowerCase();
  const visibleCourses = pinnedCourses.filter((course) => course.name.toLowerCase().includes(searchValue));
  const semesterGroups: Record<string, CourseRecord[]> = {};
  for (const course of visibleCourses) {
    if (!semesterGroups[course.semester]) semesterGroups[course.semester] = [];
    semesterGroups[course.semester].push(course);
  }
  const emptyTabText = activeTab === "assist" ? "暂无协助课程" : "暂无学习课程";

  return (
    <div className="teacher-dashboard teacher-dashboard-home">
      <header className="td-home-header">
        <div className="td-home-header-inner">
          <a className="td-home-logo" href="/">
            <img src="/assets/logo_blue.png" alt="课堂派" />
          </a>
          <div className="td-home-supervise">学生视角</div>
          <nav className="td-home-nav">
            {menuItems.map((item) => (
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
              <img src="/assets/teacher-avatar.png" alt="学生头像" />
            </button>
          </div>
        </div>
      </header>

      <div className="td-home-shell">
        <main className="td-home-main">
          <div className="td-home-toolbar">
            <div />
            <button className="td-home-create-btn" type="button" onClick={() => api.joinCourse({ joinCode: "" }).catch(() => {})}>+ 加入课程</button>
          </div>

          <div className="td-home-tabs">
            <button className={"td-tab-btn" + (activeTab === "learn" ? " active" : "")} onClick={() => setActiveTab("learn")}>我学的</button>
            <button className={"td-tab-btn" + (activeTab === "assist" ? " active" : "")} onClick={() => setActiveTab("assist")}>我协助的</button>
            <button className={"td-tab-btn" + (activeTab === "teach" ? " active" : "")} onClick={() => setActiveTab("teach")}>我教的</button>
            <div className="td-home-tabs-actions">
              <button className="td-home-archive-btn" type="button" onClick={() => api.getArchivedCourses().catch(() => {})}>归档管理</button>
              <label className="td-home-search">
                <Search size={16} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="搜索我学的课程"
                />
              </label>
            </div>
          </div>

          {activeTab === "learn" && Object.keys(semesterGroups).map((semester) => {
            const semKey: StudentSemesterKey = semester.includes("2025") ? "s2025" : "s2024";
            return (
              <section key={semester} className="td-home-semester-board">
                <div className="td-home-semester-head">
                  <h2>{semester}</h2>
                  <div className="td-home-semester-actions">
                    <button className="td-home-text-btn" type="button" onClick={() => api.sortCourses([]).catch(() => {})}>课堂排序</button>
                    <button className="td-home-text-btn" type="button" onClick={() => setSemesters({ ...semesters, [semKey]: !semesters[semKey] })}>
                      {semesters[semKey] ? "收起" : "展开"}
                      <span className={"td-home-caret" + (semesters[semKey] ? " open" : "")} />
                    </button>
                  </div>
                </div>

                {semesters[semKey] && (
                  <div className="td-home-cards-grid">
                    {semesterGroups[semester].map((course, index) => {
                      const courseHref = "/#/course/" + encodeURIComponent(course.name);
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
                            <span>负责人 {course.instructor}</span>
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
                    {semesterGroups[semester].length === 0 && (
                      <div className="td-home-empty-search">没有找到匹配的课程</div>
                    )}
                  </div>
                )}
              </section>
            );
          })}

          {activeTab !== "learn" && (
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
        <AiAssistant pageType="student-dashboard" pageData={{ activeTab, search, courses: pinnedCourses.map((course) => course.name) }} />
      ) : null}
    </div>
  );
}
