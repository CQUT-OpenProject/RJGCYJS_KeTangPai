/** 根组件 — Hash 路由分发、认证守卫与远程功能开关 */
import React from "react";
import TargetCursor from "./TargetCursor";
import GlobalTopNavigation from "./components/GlobalTopNavigation";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import StudentCourseDetail from "./pages/StudentCourseDetail";
import StudentDashboard from "./pages/StudentDashboard";
import StudentHomeworkDetail from "./pages/StudentHomeworkDetail";
import TeacherCourseDetail from "./pages/TeacherCourseDetail";
import TeacherDashboard from "./pages/TeacherDashboard";
import TeacherHomeworkDetail from "./pages/TeacherHomeworkDetail";
import TeacherMemberPage from "./pages/TeacherMemberPage";
import MaterialStudyPage from "./pages/MaterialStudyPage";
import TopicDetailPage from "./pages/TopicDetailPage";
import UserSettingPage from "./pages/UserSettingPage";
import * as api from "./api";
import { getUiFeatureConfig, loadUiFeatureConfig, type FeatureConfig } from "./config/uiFeatureConfig";
import { canonicalizeRouteUrl, getCurrentRouteHash, navigateToHash } from "./utils/navigation";

// 读取当前地址
const readLocation = () => ({
  path: window.location.pathname,
  hash: window.location.hash,
});

// 应用路由入口
export default function App() {
  // 状态初始化
  const [location, setLocation] = React.useState(readLocation); //初始化location
  const [config, setConfig] = React.useState<FeatureConfig>(getUiFeatureConfig());
  const { path, hash } = location;
  const routeHash = getCurrentRouteHash(path, hash); // 获取hash路由

  // 获取当前登录用户信息
  const authUser = api.getAuthUser();
  const authRole = authUser?.role;
  const hasAuthToken = Boolean(api.getAuthToken());
  const isAuthenticatedRole = authRole === "teacher" || authRole === "student";

  // 路由匹配
  const hashTeacherDashboard = routeHash === "#/teacher-dashboard";
  const hashStudentDashboard = routeHash === "#/student-dashboard";
  const hashUserSetting = routeHash === "#/main/UserSetting";
  const hashTeacherCourse = routeHash.startsWith("#/teacher-course/");
  const officialCourseRole = getOfficialCourseRouteRole(routeHash);
  const hashOfficialCourse = routeHash.startsWith("#/main/classDetail");
  const hashTeacherOfficialCourse = hashOfficialCourse && officialCourseRole !== "0";
  const hashStudentOfficialCourse = hashOfficialCourse && officialCourseRole === "0";
  const hashTeacherMember = routeHash.startsWith("#/main/member");
  const hashStudentCourse = routeHash.startsWith("#/course/");
  const hashTeacherHomework = routeHash.startsWith("#/homework");
  const hashTopic = routeHash.startsWith("#/topic");
  const hashLegacyMaterialStudy = routeHash.startsWith("#/coursewareStudy");
  const hashMaterialStudy = hashLegacyMaterialStudy || routeHash.startsWith("#/resource_detail");
  const homeworkRole = getHomeworkRouteRole(routeHash);
  const shouldShowStudentHomework = hashTeacherHomework && (homeworkRole === "0" || (!homeworkRole && authRole === "student"));
  // 被保护的路由列表，需要登录才能正常访问
  const isProtectedRoute =
    hashTeacherDashboard ||
    hashStudentDashboard ||
    hashUserSetting ||
    hashTeacherCourse ||
    hashTeacherOfficialCourse ||
    hashStudentOfficialCourse ||
    hashTeacherMember ||
    hashStudentCourse ||
    hashTeacherHomework ||
    hashTopic ||
    hashMaterialStudy;
  const requestedDashboard = hashTeacherDashboard
    ? "teacher"
    : hashStudentDashboard
      ? "student"
      : null;
  const resolvedDashboardRole: "teacher" | "student" = (isAuthenticatedRole ? authRole : requestedDashboard) || "teacher";

//  -----------------------------------------------------------
  React.useEffect(() => {
    const syncLocation = () => {
      setLocation(readLocation());
    };
    window.addEventListener("hashchange", syncLocation);
    window.addEventListener("popstate", syncLocation);
    return () => {
      window.removeEventListener("hashchange", syncLocation);
      window.removeEventListener("popstate", syncLocation);
    };
  }, []);

  React.useEffect(() => {
    if (canonicalizeRouteUrl(path, hash)) {
      setLocation(readLocation());
    }
  }, [path, hash]);

  React.useEffect(() => {
    if (!requestedDashboard) return;
    if (!isAuthenticatedRole) return;

    const targetHash = authRole === "teacher" ? "#/teacher-dashboard" : "#/student-dashboard";
    if (routeHash !== targetHash) {
      navigateToHash(targetHash, { replace: true });
    }
  }, [routeHash, requestedDashboard, authRole, isAuthenticatedRole]);

  React.useEffect(() => {
    loadUiFeatureConfig().then(setConfig);
  }, []);

  React.useEffect(() => {
    if (isProtectedRoute && !hasAuthToken) {
      api.redirectToLogin();
    }
  }, [isProtectedRoute, hasAuthToken]);

// --------------------------------------------------------------

  // ai开关
  const shouldShowStudentDashboardAssistant =
    config.ai.assistant.enabled && config.ai.assistant.pages.studentDashboard;
  const shouldShowTeacherDashboardAssistant =
    config.ai.assistant.enabled && config.ai.assistant.pages.teacherDashboard;
  const shouldShowStudentCourseAssistant =
    config.ai.assistant.enabled && config.ai.assistant.pages.studentCourseDetail;
  const shouldShowTeacherCourseAssistant =
    config.ai.assistant.enabled && config.ai.assistant.pages.teacherCourseDetail;
  const shouldShowStudentHomeworkAssistant =
    config.ai.assistant.enabled && config.ai.assistant.pages.studentHomeworkDetail;
  const shouldShowTeacherHomeworkAssistant =
    config.ai.assistant.enabled && config.ai.assistant.pages.teacherHomeworkDetail;
  const shouldShowTeacherMemberAssistant =
    config.ai.assistant.enabled && config.ai.assistant.pages.teacherMemberPage;
  const shouldShowMaterialStudyAssistant =
    config.ai.assistant.enabled && config.ai.assistant.pages.materialStudyPage;
  const shouldShowTopicDetailAssistant =
    config.ai.assistant.enabled && config.ai.assistant.pages.topicDetailPage;
  const shouldShowUserSettingAssistant =
    config.ai.assistant.enabled && config.ai.assistant.pages.userSettingPage;
  const shouldShowHomeFeatureCards = config.ai.assistant.showHomeFeatureCards;
  const shouldShowTeacherAiNavigation =
    config.ai.assistant.enabled && config.ai.assistant.showTeacherNavigation;
  const shouldEnableTargetCursor =
    config.cursor.enabled && (config.cursor.showPointer || config.cursor.showTargetFrame);
  // 顶部导航栏
  const shouldShowGlobalTopNavigation =
    hasAuthToken &&
    Boolean(routeHash) &&
    routeHash !== "#/login" &&
    routeHash !== "#/regist" &&
    !hashLegacyMaterialStudy;

// ---------------------路由分发跳转----------------------

  let page: React.ReactNode;

  if (isProtectedRoute && !hasAuthToken) {
    page = <LoginPage />;
  } else if (routeHash === "#/regist") {
    page = <RegisterPage />;
  } else if (hashTeacherMember) {
    page = <TeacherMemberPage showAiAssistant={shouldShowTeacherMemberAssistant} />;
  } else if (hashMaterialStudy) {
    page = <MaterialStudyPage showAiAssistant={shouldShowMaterialStudyAssistant} />;
  } else if (hashTopic) {
    page = <TopicDetailPage showAiAssistant={shouldShowTopicDetailAssistant} />;
  } else if (hashTeacherCourse || (hashTeacherOfficialCourse && authRole !== "student")) {
    page = <TeacherCourseDetail showAiAssistant={shouldShowTeacherCourseAssistant} />;
  } else if (hashTeacherOfficialCourse || hashStudentOfficialCourse || hashStudentCourse) {
    page = <StudentCourseDetail showAiAssistant={shouldShowStudentCourseAssistant} />;
  } else if (hashTeacherHomework) {
    if (shouldShowStudentHomework) {
      page = <StudentHomeworkDetail showAiAssistant={shouldShowStudentHomeworkAssistant} />;
    } else {
      page = <TeacherHomeworkDetail showAiAssistant={shouldShowTeacherHomeworkAssistant} />;
    }
  } else if (hashUserSetting) {
    page = <UserSettingPage showAiAssistant={shouldShowUserSettingAssistant} />;
  } else if (hashTeacherDashboard || hashStudentDashboard) {
    page =
      resolvedDashboardRole === "teacher" ? (
        <TeacherDashboard
          showAiAssistant={shouldShowTeacherDashboardAssistant}
        />
      ) : (
        <StudentDashboard showAiAssistant={shouldShowStudentDashboardAssistant} />
      );
  } else if (routeHash === "#/login") {
    page = <LoginPage />;
  } else {
    page = <HomePage showAiFeatureCards={shouldShowHomeFeatureCards} />;
  }

// ---------------------- TS输出渲染的页面 ---------------------
  return (
      <>
        {shouldShowGlobalTopNavigation ? (
            <GlobalTopNavigation
                routeHash={routeHash}
                role={resolvedDashboardRole}
                showTeacherAiNavigation={shouldShowTeacherAiNavigation}
                user={authUser}
            />
        ) : null}
        {page}
        {shouldEnableTargetCursor ? (
            <TargetCursor
                showPointer={config.cursor.showPointer}
                showTargetFrame={config.cursor.showTargetFrame}
                targetSelector={config.cursor.targetSelector}
                spinDuration={config.cursor.spinDuration}
                hoverDuration={config.cursor.hoverDuration}
                hideDefaultCursor={config.cursor.hideDefaultCursor}
                parallaxOn={config.cursor.parallaxOn}
                cursorColor={config.cursor.cursorColor}
                cursorColorOnTarget={config.cursor.cursorColorOnTarget}
            />
        ) : null}
      </>
  );
}

/**
 * 从作业路由中获取courserole值
 * 返回的值用来渲染对应的页面，老师和学生的页面不一样
 */
function getHomeworkRouteRole(routeHash: string) {
  if (!routeHash.startsWith("#/homework")) return "";

  const queryIndex = routeHash.indexOf("?");
  if (queryIndex < 0) return "";

  const params = new URLSearchParams(routeHash.slice(queryIndex + 1)); // 解析查询参数
  return params.get("courserole") || params.get("courseRole") || "";
}


/**
 * 从课程路由中获取courserole值
 * 返回的值用来渲染对应的页面，老师和学生的页面不一样
 */
function getOfficialCourseRouteRole(routeHash: string) {
  if (!routeHash.startsWith("#/main/classDetail")) return "";

  const queryIndex = routeHash.indexOf("?");
  if (queryIndex < 0) return "";

  const params = new URLSearchParams(routeHash.slice(queryIndex + 1));
  return params.get("courserole") || params.get("courseRole") || "";
}
