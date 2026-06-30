/** 教师课程详情页 — 课程资料管理、章节编辑与教学工具入口 */
import React from "react";
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  CirclePlay,
  ClipboardCheck,
  Download,
  Eye,
  FileText,
  HelpCircle,
  Image,
  Link,
  ListTree,
  MoreHorizontal,
  Paperclip,
  PenLine,
  Plus,
  Presentation,
  Sigma,
  Settings,
  Share2,
  Sparkles,
  Table2,
  Trophy,
  UsersRound,
  Video,
  X,
} from "lucide-react";
import * as api from "../api";
import AiAssistant from "../components/AiAssistant";
import CourseAssignmentPanel from "../components/CourseAssignmentPanel";
import CourseMaterialPanel from "../components/CourseMaterialPanel";
import { getCurrentRouteHash, navigateToHash } from "../utils/navigation";

/** 教师课程详情页组件属性 */
interface TeacherCourseDetailProps {
  showAiAssistant?: boolean;
}

/** 教学内容展示模式 */
type ContentMode = "目录" | "教学计划";
/** 教学功能标签页 */
type TeachingTab = "目录" | "互动课件" | "作业" | "测试" | "资料" | "腾讯会议" | "公告" | "话题" | "互动答题" | "案例学习（AI）";
/** 添加章节操作类型 */
type AddChapterAction = "新建章节" | "从其他课程导入（仅章节结构）" | "从其他课程导入（包含所有内容）" | "批量导入";

const primaryTabs = ["课程教学", "学情分析", "成绩管理", "课程达成度", "知识图谱"];
const teachingTabs: TeachingTab[] = ["目录", "互动课件", "作业", "测试", "资料", "腾讯会议", "公告", "话题", "互动答题", "案例学习（AI）"];
const addChapterActions: AddChapterAction[] = ["新建章节", "从其他课程导入（仅章节结构）", "从其他课程导入（包含所有内容）", "批量导入"];
const templateCards = [
  { title: "通用章节模板", source: "系统模板", items: ["第一章", "第1节", "第2节", "第3节", "第二章", "第1节", "第2节", "第3节", "第三章", "第1节", "第2节", "第3节"], count: 4008 },
  { title: "通用课时模板", source: "系统模板", items: ["第一周", "第1课时", "第2课时", "第3课时", "第二周", "第1课时", "第2课时", "第3课时", "第三周", "第1课时", "第2课时", "第3课时"], count: 1619 },
];

// 课程详情入口
export default function TeacherCourseDetail({ showAiAssistant = true }: TeacherCourseDetailProps) {
  // 课程路由参数
  const hash = getCurrentRouteHash(window.location.pathname, window.location.hash);
  const courseKey = getTeacherCourseKey(hash);
  const [activeTab, setActiveTab] = React.useState("课程教学");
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
  const [contentNotice, setContentNotice] = React.useState("");
  const [chapterMenuOpen, setChapterMenuOpen] = React.useState(false);
  const [topicDialogOpen, setTopicDialogOpen] = React.useState(false);

  /** 加载课程章节活动及课程内容 */
  const loadCourseContent = React.useCallback((nextCourseKey: string) => {
    setContentLoading(true);
    setContentError("");
    return Promise.all([
      api.getCourseChapters(nextCourseKey),
      api.getCourseActivities(nextCourseKey),
    ])
      .then(([chapterRes, activityRes]) => {
        setChapters(chapterRes.data || []);
        setActivities(activityRes.data || []);
      })
      .catch((err) => setContentError(getErrorMessage(err, "课程内容加载失败")))
      .finally(() => setContentLoading(false));
  }, []);

  React.useEffect(() => {
    if (!contentNotice) return;

    const timer = window.setTimeout(() => {
      setContentNotice("");
    }, 2400);

    return () => window.clearTimeout(timer);
  }, [contentNotice]);

  React.useEffect(() => {
    setTeachingTab(getInitialTeachingTab(hash));
  }, [hash]);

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
    setContentNotice("");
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

  if (loading) {
    return <CourseState text="课程加载中..." />;
  }

  if (!course || error) {
    return <CourseState text={error || "课程未找到"} backHref="/#/teacher-dashboard" />;
  }

  const memberCount = members.length || course.members || 0;
  const studentCount = members.filter((member) => member.role === "student").length;
  const visibleActivities = getVisibleActivities(activities, teachingTab);
  const catalogActivities = getCatalogActivities(activities);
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
  const floatingTools = [
    { label: "考勤", icon: <CalendarDays size={16} /> },
    { label: "表现", icon: <Trophy size={16} /> },
    { label: "提问", icon: <HelpCircle size={16} /> },
    { label: "抢答", icon: <Presentation size={16} /> },
    { label: "黑板", icon: <FileText size={16} /> },
    { label: "直播", icon: <Video size={16} /> },
    { label: "录屏", icon: <CirclePlay size={16} /> },
  ];

  /** 显示非阻断提示 */
  const showContentNotice = (message: string) => {
    setContentNotice(message);
  };

  /** 统一格式化的操作错误提示 */
  const showActionNotice = (error: unknown, fallback: string) => {
    const message = getErrorMessage(error, fallback);
    setContentNotice(message.startsWith("API_NOT_IMPLEMENTED:") ? fallback : message);
  };

  /** 处理顶部操作按钮点击 */
  const runTopAction = (label: string) => {
    if (label === "打包下载") {
      api.downloadCoursePackage(course.id).catch((err) => showActionNotice(err, "打包下载功能暂未开放"));
      return;
    }
    if (label === "成员管理" || label === "课程容量") {
      api.getCourseMembers(course.id)
        .then((res) => setMembers(res.data || []))
        .catch((err) => showActionNotice(err, "成员加载失败"));
      return;
    }
    if (label === "课程设置") {
      api.updateCourse(course.id, {}).catch((err) => showActionNotice(err, "课程设置暂不可用"));
      return;
    }
    setContentNotice(`${label}功能暂未开放`);
  };

  /** 处理添加章节菜单操作 */
  const runAddChapterAction = (action: AddChapterAction) => {
    setChapterMenuOpen(false);
    if (action !== "新建章节") {
      setContentNotice(`${action}暂未开放`);
      return;
    }
    const title = window.prompt("请输入章节名称", `第${chapters.length + 1}章`);
    const normalizedTitle = title?.trim();
    if (!normalizedTitle) return;
    api.addChapter(course.id, normalizedTitle)
      .then(() => loadCourseContent(course.id))
      .catch((err) => setContentError(getErrorMessage(err, "添加章节失败")));
  };

  /** 新增课程内容（话题、课件等） */
  const addContent = () => {
    if (teachingTab === "话题") {
      setTopicDialogOpen(true);
      return;
    }
    const title = window.prompt("请输入内容标题", "课程内容");
    const normalizedTitle = title?.trim();
    if (!normalizedTitle) return;
    api.addContent(course.id, chapters[0]?.id || "", normalizedTitle, "courseware", "可在课程内容中继续完善。")
      .then(() => loadCourseContent(course.id))
      .catch((err) => setContentError(getErrorMessage(err, "添加内容失败")));
  };

  return (
    <div className="teacher-course-detail-page" onMouseDown={() => setChapterMenuOpen(false)}>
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
                <a className="teacher-course-member-link" href={getTeacherMemberHref(course.id)}>已有{memberCount}人加入</a>
                <span>负责人 {course.instructor}</span>
                <span>{course.semester}</span>
              </div>
            </div>

            <div className="teacher-course-hero-actions">
              <div className="teacher-course-top-actions">
                {topActions.map((action) => (
                  <button key={action.label} type="button" className="teacher-course-text-action" onClick={() => runTopAction(action.label)}>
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
                      if (action.label === "学生视角") {
                        navigateToHash(`#/course/${encodeURIComponent(course.id)}`);
                        return;
                      }
                      setContentNotice(`${action.label}功能暂未开放`);
                    }}
                  >
                    {action.icon}
                    <span>{action.label}</span>
                  </button>
                ))}
                <button
                  type="button"
                  className="teacher-course-start-btn"
                  onClick={() => api.startClass(course.id).catch((err) => showActionNotice(err, "开始上课功能暂未开放"))}
                >
                  <CirclePlay size={16} />
                  <span>开始上课</span>
                </button>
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
          {activeTab === "课程教学" ? (
            <>
              <div className="teacher-course-subtabs-row">
                <div className="teacher-course-subtabs" role="tablist" aria-label="课程教学菜单">
                  {teachingTabs.map((tab) => (
                    <button key={tab} type="button" className={tab === teachingTab ? "active" : ""} onClick={() => setTeachingTab(tab)}>
                      {tab}
                    </button>
                  ))}
                </div>
                <button className="teacher-course-customize" type="button" onClick={() => setContentNotice("定制功能暂未开放")}>
                  <PenLine size={14} />
                  <span>定制</span>
                </button>
              </div>

              {teachingTab !== "作业" && teachingTab !== "资料" ? (
                <div className="teacher-course-toolbar">
                  <div className="teacher-course-toolbar-left">
                    <span className="teacher-course-activity-count">共{chapters.length}个章节</span>
                    <span className="teacher-course-activity-count">{visibleActivities.length}个活动</span>
                  </div>

                  <div className="teacher-course-toolbar-center">
                    {(["目录", "教学计划"] as ContentMode[]).map((mode) => (
                      <button key={mode} type="button" className={mode === contentMode ? "active" : ""} onClick={() => setContentMode(mode)}>
                        {mode}
                      </button>
                    ))}
                  </div>

                  <div className="teacher-course-toolbar-right">
                    <button className="teacher-course-toolbar-btn warning" type="button" onClick={() => api.getCourseCalendar(course.id).catch((err) => showActionNotice(err, "教学日历功能暂未开放"))}>
                      <CalendarDays size={15} />
                      <span>教学日历</span>
                    </button>
                    <button className="teacher-course-toolbar-btn plain" type="button" onClick={() => api.sortCourses([course.id]).catch((err) => showActionNotice(err, "编辑排序功能暂未开放"))}>
                      <ListTree size={15} />
                      <span>编辑排序</span>
                    </button>
                    <div className="teacher-course-add-menu-wrap" onMouseDown={(event) => event.stopPropagation()}>
                      <button className="teacher-course-toolbar-btn primary" type="button" aria-haspopup="menu" aria-expanded={chapterMenuOpen} onClick={() => setChapterMenuOpen((open) => !open)}>
                        <Plus size={15} />
                        <span>添加章节</span>
                        <ChevronDown size={14} />
                      </button>
                      {chapterMenuOpen ? (
                        <div className="teacher-course-add-menu" role="menu">
                          {addChapterActions.map((action) => (
                            <button key={action} type="button" role="menuitem" onClick={() => runAddChapterAction(action)}>
                              {action}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                    <button className="teacher-course-toolbar-btn success" type="button" onClick={addContent}>
                      <Plus size={15} />
                      <span>{teachingTab === "话题" ? "添加话题" : "添加内容"}</span>
                    </button>
                  </div>
                </div>
              ) : null}

              {contentNotice ? (
                <div className="teacher-course-notice" role="status">
                  <span>{contentNotice}</span>
                  <button type="button" onClick={() => setContentNotice("")}>关闭</button>
                </div>
              ) : null}

              <TeachingContent
                role="teacher"
                contentMode={contentMode}
                activeTab={teachingTab}
                course={course}
                chapters={chapters}
                activities={visibleActivities}
                allActivities={catalogActivities}
                memberCount={memberCount}
                studentCount={studentCount}
                loading={contentLoading}
                error={contentError}
                onNotice={showContentNotice}
                onContentChanged={() => loadCourseContent(course.id)}
              />
              {topicDialogOpen ? (
                <CreateTopicDialog
                  onClose={() => setTopicDialogOpen(false)}
                  onSubmit={async (payload) => {
                    await api.addContent(course.id, {
                      chapterId: "",
                      title: payload.title,
                      type: "topic",
                      content: payload.content,
                    });
                    setTopicDialogOpen(false);
                    setContentNotice("话题已发布");
                    await loadCourseContent(course.id);
                  }}
                  onNotice={showContentNotice}
                />
              ) : null}
            </>
          ) : (
            <ModulePlaceholder title={activeTab} />
          )}
        </main>

        <aside className="teacher-course-floating-tools" aria-label="课堂快捷工具">
          {floatingTools.map((tool) => (
            <button
              key={tool.label}
              type="button"
              onClick={() => {
                if (tool.label === "考勤") api.takeAttendance(course.id, "qrcode").catch((err) => showActionNotice(err, "考勤功能暂未开放"));
                else if (tool.label === "提问") api.askQuestion(course.id, "").catch((err) => showActionNotice(err, "提问功能暂未开放"));
                else if (tool.label === "抢答") api.rushAnswer(course.id, "").catch((err) => showActionNotice(err, "抢答功能暂未开放"));
                else if (tool.label === "黑板") api.getBlackboard(course.id).catch((err) => showActionNotice(err, "黑板功能暂未开放"));
                else if (tool.label === "直播") api.startLive(course.id).catch((err) => showActionNotice(err, "直播功能暂未开放"));
                else if (tool.label === "录屏") api.startRecord(course.id).catch((err) => showActionNotice(err, "录屏功能暂未开放"));
                else api.getAnalytics(course.id).catch((err) => showActionNotice(err, "表现数据功能暂未开放"));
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

/** 课程加载状态展示 */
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

/** 渲染教学主内容区 */
function TeachingContent({
  role,
  contentMode,
  activeTab,
  course,
  chapters,
  activities,
  allActivities,
  memberCount,
  studentCount,
  loading,
  error,
  onNotice,
  onContentChanged,
}: {
  role: "teacher" | "student";
  contentMode: string;
  activeTab: TeachingTab;
  course: api.CourseDetail;
  chapters: api.Chapter[];
  activities: api.Activity[];
  allActivities: api.Activity[];
  memberCount: number;
  studentCount: number;
  loading: boolean;
  error: string;
  onNotice: (message: string) => void;
  onContentChanged: () => Promise<void>;
}) {
  if (loading) return <section className="teacher-course-list"><div className="teacher-course-empty-state">课程内容加载中...</div></section>;
  if (error) return <section className="teacher-course-list"><div className="teacher-course-empty-state">{error}</div></section>;
  if (activeTab === "作业") {
    return (
      <CourseAssignmentPanel
        activities={activities}
        courseId={course.id}
        memberCount={memberCount}
        onNotice={onNotice}
        onCreateAssignment={async (payload) => {
          const result = await api.addContent(course.id, {
            chapterId: chapters[0]?.id || "",
            title: payload.title,
            type: "homework",
            content: payload.content,
            deadline: payload.deadline,
            assignmentType: payload.assignmentType,
            totalScore: payload.totalScore,
            status: payload.status,
          });
          const homeworkId = result.data.id;
          for (const file of payload.attachments || []) {
            await api.uploadHomeworkContentAttachment(course.id, homeworkId, file);
          }
          await onContentChanged();
        }}
      />
    );
  }
  if (activeTab === "话题") {
    return (
      <TopicListPanel
        role={role}
        courseId={course.id}
        topics={activities}
        onNotice={onNotice}
      />
    );
  }
  if (activeTab === "资料") {
    return (
      <CourseMaterialPanel
        role="teacher"
        courseId={course.id}
        chapters={chapters}
        activities={activities}
        studentCount={studentCount}
        onNotice={onNotice}
        onContentChanged={onContentChanged}
      />
    );
  }
  if (contentMode === "教学计划") {
    return (
      <section className="teacher-course-plan">
        <h3>{course.schedule || "暂未填写教学计划"}</h3>
        <p>{course.description || "教师可在课程设置中补充教学目标、章节安排和学习要求。"}</p>
      </section>
    );
  }

  if (activeTab !== "目录") {
    return (
      <section className="teacher-course-list">
        {activities.length === 0 ? (
          <div className="teacher-course-empty-state">暂无{activeTab}内容</div>
        ) : (
          activities.map((item) => <ActivityRow key={item.id} activity={item} />)
        )}
      </section>
    );
  }

  if (chapters.length === 0 && allActivities.length === 0) {
    return (
      <section className="teacher-course-list">
        <div className="teacher-course-empty-state">暂未创建章节，试试引用以下优秀的章节目录吧~</div>
        {role === "teacher" ? (
          <div className="teacher-course-template-grid">
            {templateCards.map((template) => (
              <article key={template.title} className="teacher-course-template-card">
                <span>来源：{template.source}</span>
                <div className="teacher-course-template-outline">
                  {template.items.map((item, index) => <p key={`${template.title}-${item}-${index}`}>{item}</p>)}
                </div>
                <h4>{template.title}</h4>
                <footer>
                  <span>课堂派</span>
                  <span>{template.count} 引用</span>
                </footer>
              </article>
            ))}
          </div>
        ) : null}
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
              allActivities.filter((activity) => activity.chapterId === chapter.id).map((activity) => <ActivityRow key={activity.id} activity={activity} compact />)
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
            {unassignedActivities.map((activity) => <ActivityRow key={activity.id} activity={activity} compact />)}
          </div>
        </article>
      ) : null}
    </section>
  );
}

/** 活动项卡片 */
function ActivityRow({ activity, compact = false }: { activity: api.Activity; compact?: boolean }) {
  return (
    <article className={"teacher-course-card-row teacher-course-activity-row" + (compact ? " compact" : "")}>
      <div className={`teacher-course-card-avatar activity-${activity.type}`}>
        <FileText size={18} />
      </div>
      <div className="teacher-course-card-copy">
        <div className="teacher-course-activity-title">{activity.title}</div>
        <div className="teacher-course-activity-meta">
          {getActivityTypeLabel(activity.type)}
          {activity.createdAt ? ` · ${formatDateTime(activity.createdAt)}` : ""}
        </div>
        {activity.content ? <div className="teacher-course-activity-detail">{activity.content}</div> : null}
      </div>
    </article>
  );
}

/** 话题列表面板 */
function TopicListPanel({
  role,
  courseId,
  topics,
  onNotice,
}: {
  role: "teacher" | "student";
  courseId: string;
  topics: api.Activity[];
  onNotice: (message: string) => void;
}) {
  const [openMenuId, setOpenMenuId] = React.useState("");

  if (topics.length === 0) {
    return (
      <section className="ktp-topic-panel">
        <div className="teacher-course-empty-state">暂无数据</div>
      </section>
    );
  }

  return (
    <section className="ktp-topic-panel" aria-label="话题列表">
      <ul className="ktp-topic-list">
        {topics.map((topic) => (
          <li key={topic.id} className="ktp-topic-item">
            <a className="ktp-topic-kind" href={buildTopicHref(courseId, topic.id)}>
              <FileText size={24} />
              <span>话题</span>
            </a>
            <div className="ktp-topic-info">
              <a href={buildTopicHref(courseId, topic.id)}>{topic.title}</a>
              <span>未参与</span>
            </div>
            {role === "teacher" ? (
              <div className="ktp-topic-more">
                <button type="button" onClick={() => setOpenMenuId(openMenuId === topic.id ? "" : topic.id)}>
                  <MoreHorizontal size={18} />
                  <span>更多</span>
                </button>
                {openMenuId === topic.id ? (
                  <div className="ktp-topic-menu" role="menu">
                    <button type="button" role="menuitem" onClick={() => onNotice("删除功能暂未开放")}>
                      删除
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 新建话题弹窗 */
function CreateTopicDialog({
  onClose,
  onSubmit,
  onNotice,
}: {
  onClose: () => void;
  onSubmit: (payload: { title: string; content: string }) => Promise<void>;
  onNotice: (message: string) => void;
}) {
  const [title, setTitle] = React.useState("");
  const [content, setContent] = React.useState("");
  const [openTool, setOpenTool] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const submit = async () => {
    const normalizedTitle = title.trim();
    if (!normalizedTitle) {
      onNotice("请输入话题标题");
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({ title: normalizedTitle, content: content.trim() });
    } catch (error) {
      onNotice(getErrorMessage(error, "话题发布失败"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ktp-topic-modal-overlay" role="presentation">
      <div className="ktp-topic-modal" role="dialog" aria-modal="true" aria-label="添加话题">
        <header>
          <h3>添加话题</h3>
          <button type="button" aria-label="关闭" onClick={onClose}>
            <X size={18} />
          </button>
        </header>
        <div className="ktp-topic-modal-body">
          <label className="ktp-topic-title-field">
            <span><em>*</em>话题标题</span>
            <input
              value={title}
              maxLength={75}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="请输入话题标题"
            />
            <strong>{title.length}/75</strong>
          </label>
          <div className="ktp-topic-editor">
            <div className="ktp-topic-editor-toolbar" aria-label="话题编辑器工具栏">
              <button type="button" onClick={() => setContent("")}>清除格式</button>
              <button type="button" onClick={() => setOpenTool(openTool === "textColor" ? "" : "textColor")}>文字颜色</button>
              <button type="button" onClick={() => setOpenTool(openTool === "bgColor" ? "" : "bgColor")}>背景色</button>
              <button type="button"><strong>B</strong></button>
              <button type="button"><em>I</em></button>
              <button type="button"><u>U</u></button>
              <button type="button" onClick={() => setOpenTool(openTool === "link" ? "" : "link")}><Link size={15} /></button>
              <button type="button" onClick={() => setOpenTool(openTool === "table" ? "" : "table")}><Table2 size={15} /></button>
              <button type="button" onClick={() => setOpenTool(openTool === "image" ? "" : "image")}><Image size={15} /></button>
              <button type="button" onClick={() => setOpenTool(openTool === "file" ? "" : "file")}><Paperclip size={15} />附件</button>
              <button type="button" onClick={() => setOpenTool(openTool === "formula" ? "" : "formula")}><Sigma size={15} />公式</button>
            </div>
            {openTool ? <TopicToolPopover tool={openTool} /> : null}
            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="编辑话题内容"
            />
          </div>
        </div>
        <footer>
          <button type="button" onClick={onClose}>取消</button>
          <button type="button" className="primary" onClick={submit} disabled={submitting}>
            {submitting ? "发布中..." : "确定"}
          </button>
        </footer>
      </div>
    </div>
  );
}

/** 话题编辑器工具弹出面板 */
function TopicToolPopover({ tool }: { tool: string }) {
  if (tool === "table") {
    return <div className="ktp-topic-tool-popover">表格<br />单元格<br />行<br />列<br />表格属性<br />删除表格</div>;
  }
  if (tool === "link") {
    return <div className="ktp-topic-tool-popover wide">插入/编辑链接<br /><input placeholder="地址" /><input placeholder="显示文字" /><button type="button">保存</button></div>;
  }
  if (tool === "formula") {
    return <div className="ktp-topic-tool-popover formula">数学公式编辑器<br />基础　希腊字母　函数　模板<br />+ − × ÷ ± ∓ · ∗ = ≠ ≈ ≤ ≥<br /><textarea defaultValue="x=(-b±√(b²-4ac))/(2a)" /><button type="button">插入公式</button></div>;
  }
  if (tool === "file") {
    return <div className="ktp-topic-tool-popover">上传附件<br />从资料库选择<br />从云盘选择</div>;
  }
  if (tool === "image") {
    return <div className="ktp-topic-tool-popover">插入/编辑图片<br />图片地址<br />上传图片</div>;
  }
  return <div className="ktp-topic-tool-popover color-grid">{["#202124", "#4285f4", "#34a853", "#fbbc04", "#ea4335", "#ffffff"].map((color) => <i key={color} style={{ background: color }} />)}</div>;
}

/** 模块占位内容 */
function ModulePlaceholder({ title }: { title: string }) {
  return (
    <section className="teacher-course-list">
      <div className="teacher-course-empty-state">{title}模块正在接入课程数据</div>
    </section>
  );
}

/** 按标签过滤活动 */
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

/** 课程目录只展示章节相关活动，作业和资料走各自菜单 */
function getCatalogActivities(activities: api.Activity[]) {
  return activities.filter((activity) => activity.type !== "homework" && activity.type !== "material");
}

/** 映射活动类型标签 */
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

/** 构建话题详情页跳转链接 */
function buildTopicHref(courseId: string, topicId: string) {
  const params = new URLSearchParams({
    courseid: courseId,
    courserole: "0",
    topicId,
  });
  return `/#/topic?${params.toString()}`;
}

/** 格式化日期时间 */
function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  const pad = (num: number) => String(num).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 标准化加课码显示 */
function formatJoinCode(joinCode: string) {
  return joinCode?.startsWith("~") ? "已停用" : joinCode;
}

/** 兼容本地路由和课堂派官方风格路由，提取课程 key */
function getTeacherCourseKey(routeHash: string) {
  if (routeHash.startsWith("#/teacher-course/")) {
    return decodeURIComponent(routeHash.replace("#/teacher-course/", "").split("?")[0]);
  }

  if (routeHash.startsWith("#/main/classDetail")) {
    const queryIndex = routeHash.indexOf("?");
    if (queryIndex < 0) return "";

    const params = new URLSearchParams(routeHash.slice(queryIndex + 1));
    return params.get("courseid") || params.get("courseId") || "";
  }

  return "";
}

/** 根据路由 hash 解析初始教学标签页 */
function getInitialTeachingTab(routeHash: string): TeachingTab {
  if (!routeHash.startsWith("#/main/classDetail")) return "目录";
  const queryIndex = routeHash.indexOf("?");
  if (queryIndex < 0) return "目录";

  const params = new URLSearchParams(routeHash.slice(queryIndex + 1));
  if (params.get("submodulename") === "5" || params.get("modulename") === "Topic") return "话题";
  if (params.get("submodulename") === "2,8") return "资料";
  return "目录";
}

/** 成员页官方风格地址 */
function getTeacherMemberHref(courseId: string) {
  return `/#/main/member?courseid=${encodeURIComponent(courseId)}&courserole=0`;
}

/** 统一错误提示格式化 */
function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof api.ApiRequestError) return error.message || fallback;
  if (error instanceof Error) return error.message || fallback;
  return fallback;
}
