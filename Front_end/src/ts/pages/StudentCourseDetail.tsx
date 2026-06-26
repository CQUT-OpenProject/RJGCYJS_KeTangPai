import React from "react";
import {
  CalendarDays,
  Download,
  ListTree,
  PenLine,
  Settings,
  UsersRound,
} from "lucide-react";
import * as api from "../api";
import AiAssistant from "../components/AiAssistant";
import { studentCourseData } from "../data/courses";

interface StudentCourseDetailProps {
  showAiAssistant?: boolean;
}

export default function StudentCourseDetail({ showAiAssistant = true }: StudentCourseDetailProps) {
  const hash = window.location.hash;
  const courseName = decodeURIComponent(hash.replace("#/course/", ""));
  const course = studentCourseData.find((item) => item.name === courseName);
  const [activeTab, setActiveTab] = React.useState("课程学习");
  const [contentMode, setContentMode] = React.useState("目录");

  if (!course) {
    return (
      <div className="teacher-course-detail-page">
        <div className="teacher-course-shell">
          <div style={{ padding: 60, textAlign: "center" }}>
            <h2>课程未找到</h2>
            <a href="/#/student-dashboard">返回课程列表</a>
          </div>
        </div>
      </div>
    );
  }

  const primaryTabs = ["课程学习", "学情分析", "成绩管理", "课程介绍", "知识图谱"];
  const topActions = [
    { label: "课程容量", icon: <UsersRound size={15} /> },
    { label: "课程设置", icon: <Settings size={15} /> },
    { label: "打包下载", icon: <Download size={15} /> },
  ];
  const toolbarActions = [
    { label: "教学日历", icon: <CalendarDays size={15} />, tone: "warning" },
    { label: "编辑排序", icon: <ListTree size={15} />, tone: "plain" },
  ];
  const activityRows = Array.from({ length: 4 }, (_, index) => ({
    title: `${course.name} 学习活动 ${index + 1}`,
    meta: index % 2 === 0 ? "暂无学习内容" : "等待教师发布内容",
    detail: index % 2 === 0 ? "可查看课件、作业、资料与互动活动" : "支持学习计划与章节浏览",
  }));

  return (
    <div className="teacher-course-detail-page">
      <div className="teacher-course-shell">
        <header className="teacher-course-hero">
          <div className="teacher-course-hero-top">
            <div className="teacher-course-hero-meta">
              <div className="teacher-course-hero-title">
                <h1>{course.name}</h1>
                <span>{course.classInfo}</span>
              </div>
              <div className="teacher-course-hero-stats">
                <span>加课码 {course.joinCode}</span>
                <span>学期 {course.semester}</span>
                <span>负责人 {course.instructor}</span>
              </div>
            </div>

            <div className="teacher-course-hero-actions">
              <div className="teacher-course-top-actions">
                {topActions.map((action) => (
                  <button
                    key={action.label}
                    type="button"
                    className="teacher-course-text-action"
                    onClick={() => {
                      if (action.label === "打包下载") api.downloadCoursePackage(course.name).catch(() => {});
                      else if (action.label === "课程设置") api.updateCourse(course.name, {}).catch(() => {});
                      else api.getCourseDetail(course.name).catch(() => {});
                    }}
                  >
                    {action.icon}
                    <span>{action.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="teacher-course-tabs">
            {primaryTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                className={tab === activeTab ? "active" : ""}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
        </header>

        <main className="teacher-course-main">
          <div className="teacher-course-customize">
            <PenLine size={14} />
            <span>定制</span>
          </div>

          <div className="teacher-course-toolbar">
            <div className="teacher-course-toolbar-left">
              <span className="teacher-course-activity-count">0个活动</span>
            </div>

            <div className="teacher-course-toolbar-center">
              {["目录", "学习计划"].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={mode === contentMode ? "active" : ""}
                  onClick={() => setContentMode(mode)}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div className="teacher-course-toolbar-right">
              {toolbarActions.map((action) => (
                <button
                  key={action.label}
                  type="button"
                  className={`teacher-course-toolbar-btn ${action.tone}`}
                  onClick={() => {
                    if (action.label === "教学日历") api.getCourseCalendar(course.name).catch(() => {});
                    else api.sortCourses([]).catch(() => {});
                  }}
                >
                  {action.icon}
                  <span>{action.label}</span>
                </button>
              ))}
            </div>
          </div>

          <section className="teacher-course-list">
            <div className="teacher-course-list-header" />
            {activityRows.map((item) => (
              <article key={item.title} className="teacher-course-card-row">
                <div className="teacher-course-card-avatar" />
                <div className="teacher-course-card-copy">
                  <div className="teacher-course-card-line title">{item.title}</div>
                  <div className="teacher-course-card-line meta">{item.meta}</div>
                  <div className="teacher-course-card-line detail">{item.detail}</div>
                </div>
              </article>
            ))}
          </section>
        </main>
      </div>
      {showAiAssistant ? (
        <AiAssistant
          pageType="student-course-detail"
          pageData={{
            courseName: course.name,
            classInfo: course.classInfo,
            joinCode: course.joinCode,
            instructor: course.instructor,
            activeTab,
            contentMode,
          }}
        />
      ) : null}
    </div>
  );
}
