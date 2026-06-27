import "../../css/course-empty-state.css";

interface CourseEmptyStateProps {
  text?: string;
  className?: string;
}

export default function CourseEmptyState({
  text = "暂无课程",
  className = "",
}: CourseEmptyStateProps) {
  return (
    <div className={["ktp-course-empty", className].filter(Boolean).join(" ")}>
      <img className="ktp-course-empty__image" src="/assets/course-empty.png" alt="" />
      <p className="ktp-course-empty__text">{text}</p>
    </div>
  );
}
