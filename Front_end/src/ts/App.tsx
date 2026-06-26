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

export default function App() {
  const path = window.location.pathname;
  const getHash = () => window.location.hash;
  const [hash, setHash] = React.useState(getHash);
  const authRole = api.getAuthUser()?.role;
  const isAuthenticatedRole = authRole === "teacher" || authRole === "student";
  const hashTeacherDashboard = hash === "#/teacher-dashboard" || path === "/teacher-dashboard";
  const hashStudentDashboard = hash === "#/student-dashboard" || path === "/student-dashboard";
  const hashUserSetting = hash === "#/main/UserSetting" || path === "/main/UserSetting";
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

  let page: React.ReactNode;

  if (path === "/regist" || hash === "#/regist") {
    page = <RegisterPage />;
  } else if (hash && hash.startsWith("#/teacher-course/")) {
    page = <TeacherCourseDetail />;
  } else if (hash && hash.startsWith("#/course/")) {
    page = <StudentCourseDetail />;
  } else if (hashUserSetting) {
    page = <UserSettingPage />;
  } else if (hashTeacherDashboard || hashStudentDashboard) {
    page = resolvedDashboardRole === "teacher" ? <TeacherDashboard /> : <StudentDashboard />;
  } else if (path === "/login" || hash === "#/login") {
    page = <LoginPage />;
  } else {
    page = <HomePage />;
  }

  return (
    <>
      {page}
      <TargetCursor
        targetSelector="button, a, input, textarea, .td-home-course-card, .teacher-course-card-row, .td-card-link-overlay, .ai-suggestion-chip, .usp-form-card li, .usp-notice-card li"
        spinDuration={3}
        hideDefaultCursor={true}
        parallaxOn={true}
        cursorColor="#4f7cff"
        cursorColorOnTarget="#6c5ce7"
      />
    </>
  );
}
