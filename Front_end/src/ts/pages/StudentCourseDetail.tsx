import React from "react";
import {
  CalendarDays,
  Download,
  FileText,
  ListTree,
  PenLine,
  Settings,
  UsersRound,
} from "lucide-react";
import * as api from "../api";
import AiAssistant from "../components/AiAssistant";
import { getCurrentRouteHash } from "../utils/navigation";

interface StudentCourseDetailProps {
  showAiAssistant?: boolean;
}

export default function StudentCourseDetail({ showAiAssistant = true }: StudentCourseDetailProps) {
  const hash = getCurrentRouteHash(window.location.pathname, window.location.hash);
  const courseKey = decodeURIComponent(hash.replace("#/course/", ""));
  const [activeTab, setActiveTab] = React.useState("课程学习");
  const [contentMode, setContentMode] = React.useState("目录");
  const [course, setCourse] = React.useState<api.CourseDetail | null>(null);
  const [activities, setActivities] = React.useState<api.Activity[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [activitiesLoading, setActivitiesLoading] = React.useState(true);
  const [activitiesError, setActivitiesError] = React.useState("");

  React.useEffect(() => {
    let active = true;

    if (!courseKey) {
      setCourse(null);
      setActivities([]);
      setError("课程参数缺失");
      setLoading(false);
      setActivitiesLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setError("");
    setCourse(null);
    setActivities([]);
    setActivitiesError("");
    setActivitiesLoading(true);

    api.getCourseDetail(courseKey)
      .then((res) => {
        if (active) setCourse(res.data);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, "课程加载失败"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    api.getCourseActivities(courseKey)
      .then((res) => {
        if (active) setActivities(res.data || []);
      })
      .catch((err) => {
        if (active) setActivitiesError(getErrorMessage(err, "课程活动加载失败"));
      })
      .finally(() => {
        if (active) setActivitiesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [courseKey]);

  if (loading) {
    return (
      <div className="teacher-course-detail-page">
        <div className="teacher-course-shell">
          <div className="teacher-course-state">
            <h2>课程加载中...</h2>
          </div>
        </div>
      </div>
    );
  }

  if (!course || error) {
    return (
      <div className="teacher-course-detail-page">
        <div className="teacher-course-shell">
          <div className="teacher-course-state">
            <h2>{error || "课程未找到"}</h2>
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
                      if (action.label === "打包下载") api.downloadCoursePackage(course.id).catch(() => {});
                      else if (action.label === "课程容量") api.getCourseMembers(course.id).catch(() => {});
                      else api.getCourseDetail(course.id).catch(() => {});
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
              <span className="teacher-course-activity-count">
                {activitiesLoading ? "活动加载中" : `${activities.length}个活动`}
              </span>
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
                    if (action.label === "教学日历") api.getCourseCalendar(course.id).catch(() => {});
                    else api.sortCourses([course.id]).catch(() => {});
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
            {activitiesLoading && (
              <div className="teacher-course-empty-state">课程活动加载中...</div>
            )}
            {!activitiesLoading && activitiesError && (
              <div className="teacher-course-empty-state">{activitiesError}</div>
            )}
            {!activitiesLoading && !activitiesError && activities.length === 0 && (
              <div className="teacher-course-empty-state">暂无课程活动</div>
            )}
            {!activitiesLoading && !activitiesError && activities.map((item) => (
              <article key={item.id} className="teacher-course-card-row teacher-course-activity-row">
                <div className={`teacher-course-card-avatar activity-${item.type}`}>
                  <FileText size={18} />
                </div>
                <div className="teacher-course-card-copy">
                  <div className="teacher-course-activity-title">{item.title}</div>
                  <div className="teacher-course-activity-meta">
                    {getActivityTypeLabel(item.type)}
                    {item.createdAt ? ` · ${formatDateTime(item.createdAt)}` : ""}
                  </div>
                  {item.content ? <div className="teacher-course-activity-detail">{item.content}</div> : null}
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
            activities: activities.map((item) => item.title),
          }}
        />
      ) : null}
    </div>
  );
}

function getActivityTypeLabel(type: api.Activity["type"]) {
  const labels: Record<api.Activity["type"], string> = {
    courseware: "课件",
    homework: "作业",
    material: "资料",
    interaction: "互动",
  };
  return labels[type] || type;
}

function formatDateTime(value: string) {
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
