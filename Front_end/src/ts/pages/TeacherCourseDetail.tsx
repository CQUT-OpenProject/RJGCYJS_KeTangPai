import React from "react";
import {
  CalendarDays,
  CirclePlay,
  ClipboardCheck,
  Download,
  Eye,
  FileText,
  HelpCircle,
  ListTree,
  PenLine,
  Plus,
  Presentation,
  Settings,
  Share2,
  Sparkles,
  Trophy,
  UsersRound,
  Video,
} from "lucide-react";
import * as api from "../api";
import AiAssistant from "../components/AiAssistant";
import { teacherCourseData } from "../data/courses";
import { getCurrentRouteHash } from "../utils/navigation";

interface TeacherCourseDetailProps {
  showAiAssistant?: boolean;
}

export default function TeacherCourseDetail({ showAiAssistant = true }: TeacherCourseDetailProps) {
  const hash = getCurrentRouteHash(window.location.pathname, window.location.hash);
  const courseName = decodeURIComponent(hash.replace("#/teacher-course/", ""));
  const course = teacherCourseData.find((item) => item.name === courseName) ?? teacherCourseData[0];
  const [activeTab, setActiveTab] = React.useState("课程教学");
  const [contentMode, setContentMode] = React.useState("目录");

  const primaryTabs = ["课程教学", "学情分析", "成绩管理", "课程达成度"];
  const topActions = [
    { label: "课程容量", icon: <UsersRound size={15} /> },
    { label: "课程设置", icon: <Settings size={15} /> },
    { label: "课堂评价", icon: <ClipboardCheck size={15} /> },
    { label: "打包下载", icon: <Download size={15} /> },
    { label: "成员管理", icon: <UsersRound size={15} /> },
    { label: "更换皮肤", icon: <Sparkles size={15} /> },
  ];
  const quickActions = [
    { label: "学生视角", icon: <Eye size={15} /> },
    { label: "分享 & 评审", icon: <Share2 size={15} /> },
  ];
  const toolbarActions = [
    { label: "教学日历", icon: <CalendarDays size={15} />, tone: "warning" },
    { label: "编辑排序", icon: <ListTree size={15} />, tone: "plain" },
    { label: "添加章节", icon: <Plus size={15} />, tone: "primary" },
    { label: "添加内容", icon: <Plus size={15} />, tone: "success" },
  ];
  const floatingTools = [
    { label: "考勤", icon: <CalendarDays size={16} /> },
    { label: "表现", icon: <Trophy size={16} /> },
    { label: "提问", icon: <HelpCircle size={16} /> },
    { label: "抢答", icon: <Presentation size={16} /> },
    { label: "黑板", icon: <FileText size={16} /> },
    { label: "直播", icon: <Video size={16} /> },
    { label: "录屏", icon: <CirclePlay size={16} /> },
  ];
  const activityRows = Array.from({ length: 8 }, (_, index) => ({
    title: `${course.name} 课堂活动 ${index + 1}`,
    meta: index % 2 === 0 ? "暂无学生提交内容" : "等待教师发布内容",
    detail: index % 2 === 0 ? "可添加课件、作业、资料与互动活动" : "支持教学计划与章节导入",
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
                <span>已停用</span>
                <span>已有人加入</span>
                <span>学时数</span>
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
                      else if (action.label === "成员管理") api.getCourseMembers(course.name).catch(() => {});
                      else if (action.label === "课程设置") api.updateCourse(course.name, {}).catch(() => {});
                      else api.getCourseDetail(course.name).catch(() => {});
                    }}
                  >
                    {action.icon}
                    <span>{action.label}</span>
                  </button>
                ))}
              </div>

              <div className="teacher-course-hero-cta">
                {quickActions.map((action) => (
                  <button
                    key={action.label}
                    type="button"
                    className="teacher-course-inline-action"
                    onClick={() => {
                      if (action.label === "学生视角") api.getCourseDetail(course.name).catch(() => {});
                      else api.getCourseMembers(course.name).catch(() => {});
                    }}
                  >
                    {action.icon}
                    <span>{action.label}</span>
                  </button>
                ))}
                <button type="button" className="teacher-course-start-btn" onClick={() => api.startClass(course.name).catch(() => {})}>
                  <CirclePlay size={16} />
                  <span>开始上课</span>
                </button>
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
              {["目录", "教学计划"].map((mode) => (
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
                    else if (action.label === "添加章节") api.addChapter(course.name, "").catch(() => {});
                    else if (action.label === "添加内容") api.addContent(course.name, "", "", "courseware").catch(() => {});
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

        <aside className="teacher-course-floating-tools" aria-label="课堂快捷工具">
          {floatingTools.map((tool) => (
            <button
              key={tool.label}
              type="button"
              onClick={() => {
                if (tool.label === "考勤") api.takeAttendance(course.name, "qrcode").catch(() => {});
                else if (tool.label === "提问") api.askQuestion(course.name, "").catch(() => {});
                else if (tool.label === "抢答") api.rushAnswer(course.name, "").catch(() => {});
                else if (tool.label === "黑板") api.getBlackboard(course.name).catch(() => {});
                else if (tool.label === "直播") api.startLive(course.name).catch(() => {});
                else if (tool.label === "录屏") api.startRecord(course.name).catch(() => {});
                else api.getAnalytics(course.name).catch(() => {});
              }}
            >
              {tool.icon}
              <span>{tool.label}</span>
            </button>
          ))}
        </aside>
      </div>
      {showAiAssistant ? (
        <AiAssistant
          pageType="teacher-course-detail"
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
