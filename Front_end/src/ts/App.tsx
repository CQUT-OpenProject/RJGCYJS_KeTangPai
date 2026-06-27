import React from "react";
import TargetCursor from "./TargetCursor";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import StudentCourseDetail from "./pages/StudentCourseDetail";
import StudentDashboard from "./pages/StudentDashboard";
import TeacherCourseDetail from "./pages/TeacherCourseDetail";
import TeacherDashboard from "./pages/TeacherDashboard";
import UserSettingPage from "./pages/UserSettingPage";
import * as api from "./api";
import { getUiFeatureConfig, loadUiFeatureConfig, type FeatureConfig } from "./config/uiFeatureConfig";

export default function App() {
  const path = window.location.pathname;
  const getHash = () => window.location.hash;
  const [hash, setHash] = React.useState(getHash);
  const [config, setConfig] = React.useState<FeatureConfig>(getUiFeatureConfig());
  const authRole = api.getAuthUser()?.role;
  const hasAuthToken = Boolean(api.getAuthToken());
  const isAuthenticatedRole = authRole === "teacher" || authRole === "student";
  const hashTeacherDashboard = hash === "#/teacher-dashboard" || path === "/teacher-dashboard";
  const hashStudentDashboard = hash === "#/student-dashboard" || path === "/student-dashboard";
  const hashUserSetting = hash === "#/main/UserSetting" || path === "/main/UserSetting";
  const hashTeacherCourse = hash.startsWith("#/teacher-course/");
  const hashStudentCourse = hash.startsWith("#/course/");
  const isProtectedRoute =
    hashTeacherDashboard || hashStudentDashboard || hashUserSetting || hashTeacherCourse || hashStudentCourse;
  const requestedDashboard = hashTeacherDashboard
    ? "teacher"
    : hashStudentDashboard
      ? "student"
      : null;
  const resolvedDashboardRole: "teacher" | "student" = (isAuthenticatedRole ? authRole : requestedDashboard) || "teacher";

  React.useEffect(() => {
    const onHashChange = () => {
      setHash(getHash());
    };
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("popstate", onHashChange);
    return () => {
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("popstate", onHashChange);
    };
  }, []);

  React.useEffect(() => {
    if (!requestedDashboard) return;
    if (!isAuthenticatedRole) return;

    const targetHash = authRole === "teacher" ? "#/teacher-dashboard" : "#/student-dashboard";
    if (hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }, [hash, requestedDashboard, authRole, isAuthenticatedRole]);

  React.useEffect(() => {
    loadUiFeatureConfig().then(setConfig);
  }, []);

  React.useEffect(() => {
    if (isProtectedRoute && !hasAuthToken) {
      api.redirectToLogin();
    }
  }, [isProtectedRoute, hasAuthToken]);

  const shouldShowStudentDashboardAssistant =
    config.ai.assistant.enabled && config.ai.assistant.pages.studentDashboard;
  const shouldShowTeacherDashboardAssistant =
    config.ai.assistant.enabled && config.ai.assistant.pages.teacherDashboard;
  const shouldShowStudentCourseAssistant =
    config.ai.assistant.enabled && config.ai.assistant.pages.studentCourseDetail;
  const shouldShowTeacherCourseAssistant =
    config.ai.assistant.enabled && config.ai.assistant.pages.teacherCourseDetail;
  const shouldShowHomeFeatureCards = config.ai.assistant.showHomeFeatureCards;
  const shouldShowTeacherAiNavigation =
    config.ai.assistant.enabled && config.ai.assistant.showTeacherNavigation;
  const shouldEnableTargetCursor =
    config.cursor.enabled && (config.cursor.showPointer || config.cursor.showTargetFrame);

  let page: React.ReactNode;

  if (isProtectedRoute && !hasAuthToken) {
    page = <LoginPage />;
  } else if (path === "/regist" || hash === "#/regist") {
    page = <RegisterPage />;
  } else if (hashTeacherCourse) {
    page = <TeacherCourseDetail showAiAssistant={shouldShowTeacherCourseAssistant} />;
  } else if (hashStudentCourse) {
    page = <StudentCourseDetail showAiAssistant={shouldShowStudentCourseAssistant} />;
  } else if (hashUserSetting) {
    page = <UserSettingPage />;
  } else if (hashTeacherDashboard || hashStudentDashboard) {
    page =
      resolvedDashboardRole === "teacher" ? (
        <TeacherDashboard
          showAiAssistant={shouldShowTeacherDashboardAssistant}
          showAiNavigation={shouldShowTeacherAiNavigation}
        />
      ) : (
        <StudentDashboard showAiAssistant={shouldShowStudentDashboardAssistant} />
      );
  } else if (path === "/login" || hash === "#/login") {
    page = <LoginPage />;
  } else {
    page = <HomePage showAiFeatureCards={shouldShowHomeFeatureCards} />;
  }

  return (
    <>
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
