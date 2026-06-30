/** 应用入口 — 挂载 React 根组件，集中导入全局样式 */
import ReactDOM from "react-dom/client";
import App from "./App";
import "../css/styles.css";
import "../css/student-dashboard-styles.css";
import "../css/homework-detail.css";
import "../css/course-material.css";
import "../css/assignment-rich-editor.css";
import "../css/global-top-navigation.css";
import "../css/teacher-course-detail-fixes.css";
import "../css/teacher-member-page.css";

ReactDOM.createRoot(document.getElementById("root")!).render(<App />);
