/** 全局顶部导航栏 — 登录后的页面导航、用户菜单与消息入口 */
import React from "react";
import { Bell, BookOpenCheck, ChevronRight, MoreHorizontal } from "lucide-react";
import * as api from "../api";
import { getRouteHref } from "../utils/navigation";
import UserMenu from "./UserMenu";

/** 全局顶部导航栏组件属性 */
type GlobalTopNavigationProps = {
  routeHash: string;
  role?: api.User["role"];
  showTeacherAiNavigation?: boolean;
  user?: api.User | null;
};

/** 导航栏菜单项 */
type NavItem = {
  label: string;
  href?: string;
  active?: boolean;
};

const teacherNavItems: NavItem[] = [
  { label: "我的课堂", href: "#/teacher-dashboard", active: true },
  { label: "备课区" },
  { label: "虚拟教研室" },
  { label: "智能体（AI）" },
  { label: "Ai学情分析" },
  { label: "知识图谱" },
  { label: "多模态知识库" },
];

const studentNavItems: NavItem[] = [
  { label: "我的课堂", href: "#/student-dashboard", active: true },
];

const hiddenTeacherAiLabels = ["智能体（AI）", "Ai学情分析", "知识图谱", "多模态知识库"];

/** 全局顶部导航 */
export default function GlobalTopNavigation({
  routeHash,
  role,
  showTeacherAiNavigation = true,
  user,
}: GlobalTopNavigationProps) {
  const mode = getNavigationMode(routeHash, role);
  const avatar = user?.avatar || "/assets/teacher-avatar.png";
  const avatarAlt = user?.name ? `${user.name}头像` : "用户头像";
  const navItems = getNavItems(mode, routeHash, showTeacherAiNavigation, role);
  const showPaperCheck = mode === "student-dashboard";
  const isBreadcrumb = mode !== "teacher-dashboard" && mode !== "student-dashboard";

  return (
    <header className="ktp-global-topbar">
      <div className="ktp-global-topbar-inner">
        <a className="ktp-global-logo" href="/" aria-label="课堂派首页">
          <img src="/assets/logo_blue.png" alt="课堂派" />
        </a>

        {isBreadcrumb ? (
          <BreadcrumbNav items={navItems} />
        ) : (
          <DashboardNav items={navItems} />
        )}

        <div className="ktp-global-actions">
          {showPaperCheck ? (
            <button className="ktp-paper-check" type="button" onClick={() => api.getProfile().catch(() => {})}>
              <BookOpenCheck size={26} />
              <span>论文查重</span>
              <em>Hot</em>
            </button>
          ) : null}
          <button className="ktp-more-action" type="button" onClick={() => api.getProfile().catch(() => {})}>
            <MoreHorizontal size={22} />
            <span>更多</span>
          </button>
          <button className="ktp-bell-action" type="button" aria-label="通知" onClick={() => api.getNotifications().catch(() => {})}>
            <Bell size={22} />
          </button>
          <UserMenu avatarSrc={avatar} avatarAlt={avatarAlt} />
        </div>
      </div>
    </header>
  );
}

/** 主页面导航 */
function DashboardNav({ items }: { items: NavItem[] }) {
  return (
    <nav className="ktp-global-nav" aria-label="主导航">
      {items.map((item) => (
        <a
          key={item.label}
          className={item.active ? "active" : ""}
          href={item.href ? getRouteHref(item.href) : "#"}
          onClick={(event) => {
            if (!item.href) event.preventDefault();
          }}
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}

/** 详情页路径导航 */
function BreadcrumbNav({ items }: { items: NavItem[] }) {
  return (
    <nav className="ktp-global-breadcrumb" aria-label="页面路径">
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <React.Fragment key={`${item.label}-${index}`}>
            {item.href && !isLast ? (
              <a href={getRouteHref(item.href)}>{item.label}</a>
            ) : (
              <span aria-current={isLast ? "page" : undefined}>{item.label}</span>
            )}
            {!isLast ? <ChevronRight size={19} aria-hidden="true" /> : null}
          </React.Fragment>
        );
      })}
    </nav>
  );
}

/** 顶栏模式 */
function getNavigationMode(routeHash: string, role?: api.User["role"]) {
  if (routeHash === "#/teacher-dashboard") return "teacher-dashboard";
  if (routeHash === "#/student-dashboard") return "student-dashboard";
  if (routeHash.startsWith("#/course/")) return "student-course";
  if (routeHash.startsWith("#/teacher-course/")) return "teacher-course";
  if (routeHash.startsWith("#/main/classDetail")) return getOfficialCourseRouteRole(routeHash) === "0" ? "student-course" : "teacher-course";
  if (routeHash.startsWith("#/resource_detail")) return "resource-detail";
  if (routeHash.startsWith("#/main/member")) return "teacher-member";
  if (routeHash.startsWith("#/homework")) return "homework";
  if (routeHash === "#/main/UserSetting") return "setting";
  return role === "student" ? "student-dashboard" : "teacher-dashboard";
}

/** 顶栏条目 */
function getNavItems(
  mode: string,
  routeHash: string,
  showTeacherAiNavigation: boolean,
  role?: api.User["role"],
): NavItem[] {
  if (mode === "teacher-dashboard") {
    return showTeacherAiNavigation
      ? teacherNavItems
      : teacherNavItems.filter((item) => !hiddenTeacherAiLabels.includes(item.label));
  }

  if (mode === "student-dashboard") return studentNavItems;

  if (mode === "student-course") {
    return [
      { label: "我的课堂", href: "#/student-dashboard" },
      { label: "课程内容" },
    ];
  }

  if (mode === "resource-detail") {
    const courseId = getOfficialRouteCourseId(routeHash);
    return [
      { label: "我的课堂", href: "#/student-dashboard" },
      {
        label: "课程内容",
        href: courseId ? `#/main/classDetail?courseid=${encodeURIComponent(courseId)}&courserole=0&modulename=CourseContent&submodulename=2,8` : undefined,
      },
      { label: "资料详情" },
    ];
  }

  if (mode === "homework") {
    const { courseId, courseRole } = getHomeworkRouteMeta(routeHash);
    const isStudentHomework = courseRole === "0" || (!courseRole && role === "student");
    const dashboardHref = isStudentHomework ? "#/student-dashboard" : "#/teacher-dashboard";
    const courseHref = courseId
      ? isStudentHomework
        ? `#/course/${encodeURIComponent(courseId)}`
        : `#/teacher-course/${encodeURIComponent(courseId)}`
      : dashboardHref;

    return [
      { label: "我的课堂", href: dashboardHref },
      { label: "课程内容", href: courseHref },
      { label: "作业详情" },
    ];
  }

  if (mode === "teacher-member") {
    const courseId = getOfficialRouteCourseId(routeHash);
    return [
      { label: "我的课堂", href: "#/teacher-dashboard" },
      {
        label: "课程内容",
        href: courseId ? `#/main/classDetail?courseid=${encodeURIComponent(courseId)}&courserole=0&submodulename=0` : undefined,
      },
      { label: "成员" },
    ];
  }

  if (mode === "setting") {
    return [
      { label: "我的课堂", href: role === "student" ? "#/student-dashboard" : "#/teacher-dashboard" },
      { label: "个人设置" },
    ];
  }

  return [
    { label: "我的课堂", href: "#/teacher-dashboard" },
    { label: "课程内容" },
  ];
}

/** 课堂派官方课程路由角色 */
function getOfficialCourseRouteRole(routeHash: string) {
  const queryIndex = routeHash.indexOf("?");
  if (queryIndex < 0) return "";

  const params = new URLSearchParams(routeHash.slice(queryIndex + 1));
  return params.get("courserole") || params.get("courseRole") || "";
}

/** 从课堂派官方风格路由读取课程ID */
function getOfficialRouteCourseId(routeHash: string) {
  const queryIndex = routeHash.indexOf("?");
  if (queryIndex < 0) return "";

  const params = new URLSearchParams(routeHash.slice(queryIndex + 1));
  return params.get("courseid") || params.get("courseId") || "";
}

/** 从作业路由读取课程元信息 */
function getHomeworkRouteMeta(routeHash: string) {
  const queryIndex = routeHash.indexOf("?");
  if (queryIndex < 0) return { courseId: "", courseRole: "" };

  const params = new URLSearchParams(routeHash.slice(queryIndex + 1));
  return {
    courseId: params.get("courseid") || params.get("courseId") || "",
    courseRole: params.get("courserole") || params.get("courseRole") || "",
  };
}
