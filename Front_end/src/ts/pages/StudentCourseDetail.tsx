import React from "react";
import {
  BookOpen,
  CalendarDays,
  Download,
  FileText,
  PenLine,
  UsersRound,
} from "lucide-react";
import * as api from "../api";
import AiAssistant from "../components/AiAssistant";
import CourseMaterialPanel from "../components/CourseMaterialPanel";
import { getCurrentRouteHash } from "../utils/navigation";

interface StudentCourseDetailProps {
  showAiAssistant?: boolean;
}

/** 内容模式 */
type ContentMode = "目录" | "学习计划";
/** 教学页签 */
type TeachingTab = "目录" | "互动课件" | "作业" | "测试" | "资料" | "腾讯会议" | "公告" | "话题" | "互动答题" | "案例学习（AI）";

const primaryTabs = ["课程学习", "学情分析", "成绩管理", "课程介绍", "知识图谱"];
const teachingTabs: TeachingTab[] = ["目录", "互动课件", "作业", "测试", "资料", "腾讯会议", "公告", "话题", "互动答题", "案例学习（AI）"];

// 学生课程详情
export default function StudentCourseDetail({ showAiAssistant = true }: StudentCourseDetailProps) {
  // 课程路由参数
  const hash = getCurrentRouteHash(window.location.pathname, window.location.hash);
  const courseKey = getStudentCourseKey(hash);
  const [activeTab, setActiveTab] = React.useState("课程学习");
  const [teachingTab, setTeachingTab] = React.useState<TeachingTab>(() => getInitialTeachingTab(hash));
  const [contentMode, setContentMode] = React.useState<ContentMode>("目录");
  const [course, setCourse] = React.useState<api.CourseDetail | null>(null);
  const [members, setMembers] = React.useState<api.Member[]>([]);
  const [chapters, setChapters] = React.useState<api.Chapter[]>([]);
  const [activities, setActivities] = React.useState<api.Activity[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [contentLoading, setContentLoading] = React.useState(true);
  const [contentError, setContentError] = React.useState("");

  React.useEffect(() => {
    let active = true;

    if (!courseKey) {
      setCourse(null);
      setMembers([]);
      setChapters([]);
      setActivities([]);
      setError("课程参数缺失");
      setLoading(false);
      setContentLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setError("");
    setCourse(null);
    setMembers([]);
    setChapters([]);
    setActivities([]);
    setContentError("");
    setContentLoading(true);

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

    api.getCourseMembers(courseKey)
      .then((res) => {
        if (active) setMembers(res.data || []);
      })
      .catch(() => {
        if (active) setMembers([]);
      });

    Promise.all([
      api.getCourseChapters(courseKey),
      api.getCourseActivities(courseKey),
    ])
      .then(([chapterRes, activityRes]) => {
        if (!active) return;
        setChapters(chapterRes.data || []);
        setActivities(activityRes.data || []);
      })
      .catch((err) => {
        if (active) setContentError(getErrorMessage(err, "课程内容加载失败"));
      })
      .finally(() => {
        if (active) setContentLoading(false);
      });

    return () => {
      active = false;
    };
  }, [courseKey]);

  React.useEffect(() => {
    setTeachingTab(getInitialTeachingTab(hash));
  }, [hash]);

  if (loading) {
    return <CourseState text="课程加载中..." />;
  }

  if (!course || error) {
    return <CourseState text={error || "课程未找到"} backHref="/#/student-dashboard" />;
  }

  const memberCount = members.length || course.members || 0;
  const visibleActivities = getVisibleActivities(activities, teachingTab);
  const catalogActivities = getCatalogActivities(activities);
  const topActions = [
    { label: "课程容量", icon: <UsersRound size={15} /> },
    { label: "打包下载", icon: <Download size={15} /> },
  ];

  return (
    <div className="teacher-course-detail-page student-course-detail-page">
      <div className="teacher-course-shell">
        <header className="teacher-course-hero">
          <div className="teacher-course-hero-top">
            <div className="teacher-course-hero-meta">
              <div className="teacher-course-hero-title">
                <h1>{course.name}</h1>
                <span>{course.classInfo || course.semester}</span>
              </div>
              <div className="teacher-course-hero-stats">
                <span>加课码 {formatJoinCode(course.joinCode)}</span>
                <span>已有{memberCount}人加入</span>
                <span>负责人 {course.instructor}</span>
                <span>{course.semester}</span>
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
                      if (action.label === "打包下载") api.downloadCoursePackage(course.id).catch((err) => setContentError(getErrorMessage(err, "打包下载失败")));
                      else api.getCourseMembers(course.id).then((res) => setMembers(res.data || [])).catch((err) => setContentError(getErrorMessage(err, "成员加载失败")));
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
              <button key={tab} type="button" className={tab === activeTab ? "active" : ""} onClick={() => setActiveTab(tab)}>
                {tab}
              </button>
            ))}
          </div>
        </header>

        <main className="teacher-course-main">
          {activeTab === "课程学习" ? (
            <>
              <div className="teacher-course-subtabs-row">
                <div className="teacher-course-subtabs" role="tablist" aria-label="课程学习菜单">
                  {teachingTabs.map((tab) => (
                    <button key={tab} type="button" className={tab === teachingTab ? "active" : ""} onClick={() => setTeachingTab(tab)}>
                      {tab}
                    </button>
                  ))}
                </div>
                <button className="teacher-course-customize" type="button" onClick={() => setContentError("定制功能暂未开放")}>
                  <PenLine size={14} />
                  <span>定制</span>
                </button>
              </div>

              {teachingTab !== "资料" ? (
                <div className="teacher-course-toolbar">
                  <div className="teacher-course-toolbar-left">
                    <span className="teacher-course-activity-count">共{chapters.length}个章节</span>
                    <span className="teacher-course-activity-count">{visibleActivities.length}个活动</span>
                  </div>

                  <div className="teacher-course-toolbar-center">
                    {(["目录", "学习计划"] as ContentMode[]).map((mode) => (
                      <button key={mode} type="button" className={mode === contentMode ? "active" : ""} onClick={() => setContentMode(mode)}>
                        {mode}
                      </button>
                    ))}
                  </div>

                  <div className="teacher-course-toolbar-right">
                    <button className="teacher-course-toolbar-btn warning" type="button" onClick={() => api.getCourseCalendar(course.id).catch((err) => setContentError(getErrorMessage(err, "教学日历功能暂未开放")))}>
                      <CalendarDays size={15} />
                      <span>教学日历</span>
                    </button>
                  </div>
                </div>
              ) : null}

              <TeachingContent
                contentMode={contentMode}
                activeTab={teachingTab}
                course={course}
                chapters={chapters}
                activities={visibleActivities}
                allActivities={catalogActivities}
                loading={contentLoading}
                error={contentError}
              />
            </>
          ) : (
            <ModulePlaceholder title={activeTab} />
          )}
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
            memberCount,
            activeTab,
            teachingTab,
            contentMode,
            chapters: chapters.map((item) => item.title),
            activities: activities.map((item) => item.title),
          }}
        />
      ) : null}
    </div>
  );
}

// 课程状态页
/** 课程加载状态占位 */
function CourseState({ text, backHref }: { text: string; backHref?: string }) {
  return (
    <div className="teacher-course-detail-page">
      <div className="teacher-course-shell">
        <div className="teacher-course-state">
          <h2>{text}</h2>
          {backHref ? <a href={backHref}>返回课程列表</a> : null}
        </div>
      </div>
    </div>
  );
}

// 渲染课程学习区
/** 教学目录内容区 */
function TeachingContent({
  contentMode,
  activeTab,
  course,
  chapters,
  activities,
  allActivities,
  loading,
  error,
}: {
  contentMode: string;
  activeTab: TeachingTab;
  course: api.CourseDetail;
  chapters: api.Chapter[];
  activities: api.Activity[];
  allActivities: api.Activity[];
  loading: boolean;
  error: string;
}) {
  if (loading) return <section className="teacher-course-list"><div className="teacher-course-empty-state">课程内容加载中...</div></section>;
  if (error) return <section className="teacher-course-list"><div className="teacher-course-empty-state">{error}</div></section>;
  if (activeTab === "资料") {
    return (
      <CourseMaterialPanel
        role="student"
        courseId={course.id}
        chapters={chapters}
        activities={activities}
        onNotice={() => undefined}
      />
    );
  }
  if (contentMode === "学习计划") {
    return (
      <section className="teacher-course-plan">
        <h3>{course.schedule || "暂未发布学习计划"}</h3>
        <p>{course.description || "教师发布课程计划后，你可以在这里查看学习安排和课程要求。"}</p>
      </section>
    );
  }

  if (activeTab !== "目录") {
    return (
      <section className="teacher-course-list">
        {activities.length === 0 ? (
          <div className="teacher-course-empty-state">暂无{activeTab}内容</div>
        ) : (
          activities.map((item) => <ActivityRow key={item.id} activity={item} courseId={course.id} />)
        )}
      </section>
    );
  }

  if (chapters.length === 0 && allActivities.length === 0) {
    return (
      <section className="teacher-course-list">
        <div className="teacher-course-empty-state">暂无课程内容</div>
      </section>
    );
  }

  const unassignedActivities = allActivities.filter((activity) => !activity.chapterId);
  return (
    <section className="teacher-course-catalog-board">
      {chapters.map((chapter) => (
        <article key={chapter.id} className="teacher-course-chapter-card">
          <header>
            <BookOpen size={18} />
            <div>
              <h3>{chapter.title}</h3>
              <span>{formatDateTime(chapter.createdAt)}</span>
            </div>
          </header>
          <div className="teacher-course-chapter-activities">
            {allActivities.filter((activity) => activity.chapterId === chapter.id).length === 0 ? (
              <p>本章节暂无内容</p>
            ) : (
                allActivities.filter((activity) => activity.chapterId === chapter.id).map((activity) => <ActivityRow key={activity.id} activity={activity} courseId={course.id} compact />)
            )}
          </div>
        </article>
      ))}
      {unassignedActivities.length > 0 ? (
        <article className="teacher-course-chapter-card">
          <header>
            <BookOpen size={18} />
            <div>
              <h3>未分章节</h3>
              <span>{unassignedActivities.length}个活动</span>
            </div>
          </header>
          <div className="teacher-course-chapter-activities">
            {unassignedActivities.map((activity) => <ActivityRow key={activity.id} activity={activity} courseId={course.id} compact />)}
          </div>
        </article>
      ) : null}
    </section>
  );
}

// 活动内容卡片
/** 活动列表单项 */
function ActivityRow({ activity, courseId, compact = false }: { activity: api.Activity; courseId: string; compact?: boolean }) {
  const homeworkHref = activity.type === "homework" ? buildStudentHomeworkHref(courseId, activity.id) : "";
  const topicHref = activity.type === "topic" ? buildTopicHref(courseId, activity.id) : "";
  const targetHref = homeworkHref || topicHref;
  const openHomework = () => {
    if (targetHref) window.location.href = targetHref;
  };

  return (
    <article
      className={"teacher-course-card-row teacher-course-activity-row" + (compact ? " compact" : "") + (targetHref ? " student-homework-link-row" : "")}
      role={targetHref ? "link" : undefined}
      tabIndex={targetHref ? 0 : undefined}
      onClick={openHomework}
      onKeyDown={(event) => {
        if (!targetHref) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openHomework();
        }
      }}
    >
      <div className={`teacher-course-card-avatar activity-${activity.type}`}>
        <FileText size={18} />
      </div>
      <div className="teacher-course-card-copy">
        <div className="teacher-course-activity-title">
          {targetHref ? (
            <a
              className="student-homework-title-link"
              href={targetHref}
              onClick={(event) => event.stopPropagation()}
            >
              {activity.title}
            </a>
          ) : (
            activity.title
          )}
        </div>
        <div className="teacher-course-activity-meta">
          {getActivityTypeLabel(activity.type)}
          {activity.createdAt ? ` · ${formatDateTime(activity.createdAt)}` : ""}
        </div>
        {activity.content ? <div className="teacher-course-activity-detail">{plainTextFromHtml(activity.content)}</div> : null}
      </div>
    </article>
  );
}

// 构建学生作业详情链接
/** 构建学生作业链接 */
function buildStudentHomeworkHref(courseId: string, homeworkId: string) {
  const params = new URLSearchParams({
    courseid: courseId,
    courserole: "0",
    homeworkId,
    type: "2",
  });
  return `/#/homework?${params.toString()}`;
}

/** 构建话题链接 */
function buildTopicHref(courseId: string, topicId: string) {
  const params = new URLSearchParams({
    courseid: courseId,
    courserole: "0",
    topicId,
  });
  return `/#/topic?${params.toString()}`;
}

/** 模块占位提示 */
function ModulePlaceholder({ title }: { title: string }) {
  return (
    <section className="teacher-course-list">
      <div className="teacher-course-empty-state">{title}模块正在接入课程数据</div>
    </section>
  );
}

/** 按标签筛活动 */
function getVisibleActivities(activities: api.Activity[], tab: TeachingTab) {
  if (tab === "目录") return getCatalogActivities(activities);

  const typeMap: Partial<Record<TeachingTab, api.Activity["type"]>> = {
    "互动课件": "courseware",
    "作业": "homework",
    "资料": "material",
    "话题": "topic",
    "互动答题": "interaction",
  };
  const type = typeMap[tab];
  if (!type) return [];
  return activities.filter((activity) => activity.type === type);
}

/** 目录只展示章节相关活动 */
function getCatalogActivities(activities: api.Activity[]) {
  return activities.filter((activity) => activity.type !== "homework" && activity.type !== "material");
}

/** 活动类型标签映射 */
function getActivityTypeLabel(type: api.Activity["type"]) {
  const labels: Record<api.Activity["type"], string> = {
    courseware: "互动课件",
    homework: "作业",
    material: "资料",
    interaction: "互动答题",
    topic: "话题",
  };
  return labels[type] || type;
}

/** 从路由解析课程ID */
function getStudentCourseKey(routeHash: string) {
  if (routeHash.startsWith("#/course/")) {
    return decodeURIComponent(routeHash.replace("#/course/", "").split("?")[0]);
  }
  if (routeHash.startsWith("#/main/classDetail")) {
    const queryIndex = routeHash.indexOf("?");
    if (queryIndex < 0) return "";
    const params = new URLSearchParams(routeHash.slice(queryIndex + 1));
    return params.get("courseid") || params.get("courseId") || "";
  }
  return "";
}

/** 从路由参数获取初始教学页签 */
function getInitialTeachingTab(routeHash: string): TeachingTab {
  if (!routeHash.startsWith("#/main/classDetail")) return "目录";
  const queryIndex = routeHash.indexOf("?");
  if (queryIndex < 0) return "目录";
  const params = new URLSearchParams(routeHash.slice(queryIndex + 1));
  if (params.get("submodulename") === "5" || params.get("modulename") === "Topic") return "话题";
  if (params.get("submodulename") === "2,8") return "资料";
  return "目录";
}

/** 格式化日期时间为 YYYY-MM-DD HH:mm */
function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  const pad = (num: number) => String(num).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 标准化加课码展示 */
function formatJoinCode(joinCode: string) {
  return joinCode?.startsWith("~") ? "已停用" : joinCode;
}

/** 统一错误文本提取 */
function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof api.ApiRequestError) return error.message || fallback;
  if (error instanceof Error) return error.message || fallback;
  return fallback;
}

/** 从 HTML 提取纯文本 */
function plainTextFromHtml(value: string) {
  if (!value) return "";
  if (typeof document === "undefined") {
    return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  }
  const template = document.createElement("template");
  template.innerHTML = value;
  return (template.content.textContent || "").replace(/\s+/g, " ").trim();
}
