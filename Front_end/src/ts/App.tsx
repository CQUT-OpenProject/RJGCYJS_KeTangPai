import React from "react";
import TargetCursor from "./TargetCursor";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import StudentCourseDetail from "./pages/StudentCourseDetail";
import StudentDashboard from "./pages/StudentDashboard";
import TeacherCourseDetail from "./pages/TeacherCourseDetail";
import TeacherDashboard from "./pages/TeacherDashboard";

export default function App() {
  const path = window.location.pathname;
  const getHash = () => window.location.hash;
  const [hash, setHash] = React.useState(getHash);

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

  let page: React.ReactNode;

  if (path === "/regist" || hash === "#/regist") {
    page = <RegisterPage />;
  } else if (hash && hash.startsWith("#/teacher-course/")) {
    page = <TeacherCourseDetail />;
  } else if (hash && hash.startsWith("#/course/")) {
    page = <StudentCourseDetail />;
  } else if (path === "/teacher-dashboard" || hash === "#/teacher-dashboard") {
    page = <TeacherDashboard />;
  } else if (path === "/student-dashboard" || hash === "#/student-dashboard") {
    page = <StudentDashboard />;
  } else if (path === "/login" || hash === "#/login") {
    page = <LoginPage />;
  } else {
    page = <HomePage />;
  }

  return (
    <>
      {page}
      <TargetCursor
        targetSelector="button, a, input, textarea, .td-home-course-card, .teacher-course-card-row, .td-card-link-overlay, .ai-suggestion-chip"
        spinDuration={3}
        hideDefaultCursor={true}
        parallaxOn={true}
        cursorColor="#4f7cff"
        cursorColorOnTarget="#6c5ce7"
      />
    </>
  );
}
