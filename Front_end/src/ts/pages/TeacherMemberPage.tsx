import React from "react";
import { ChevronDown, Search } from "lucide-react";
import * as api from "../api";
import { getCurrentRouteHash } from "../utils/navigation";

type MemberPanelKey = "teaching" | "students" | "default";
type MemberTabKey = "all" | "groups";

const fallbackMembers: api.Member[] = [
  {
    id: "ktp23632806",
    name: "test",
    role: "teacher",
    avatar: "http://assets.ketangpai.com//Public/Common/img/40/37.png",
    joinedAt: "",
  },
];

export default function TeacherMemberPage() {
  const routeHash = getCurrentRouteHash(window.location.pathname, window.location.hash);
  const courseId = getMemberCourseId(routeHash);
  const [course, setCourse] = React.useState<api.CourseDetail | null>(null);
  const [members, setMembers] = React.useState<api.Member[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [activeTab, setActiveTab] = React.useState<MemberTabKey>("all");
  const [activePanel, setActivePanel] = React.useState<MemberPanelKey>("teaching");
  const [search, setSearch] = React.useState("");

  React.useEffect(() => {
    let active = true;

    if (!courseId) {
      setCourse(null);
      setMembers([]);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    Promise.allSettled([
      api.getCourseDetail(courseId),
      api.getCourseMembers(courseId),
    ])
      .then(([courseResult, membersResult]) => {
        if (!active) return;

        setCourse(
          courseResult.status === "fulfilled"
            ? courseResult.value.data
            : createFallbackCourse(courseId),
        );
        setMembers(
          membersResult.status === "fulfilled" && membersResult.value.data.length > 0
            ? membersResult.value.data
            : fallbackMembers,
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [courseId]);

  const normalizedMembers = members.length > 0 ? members : fallbackMembers;
  const teachingMembers = normalizedMembers.filter((member) => member.role !== "student");
  const studentMembers = normalizedMembers.filter((member) => member.role === "student");
  const effectiveTeachingMembers = teachingMembers.length > 0 ? teachingMembers : normalizedMembers.slice(0, 1);
  const selectedMembers = getSelectedMembers(activePanel, effectiveTeachingMembers, studentMembers);
  const filteredMembers = filterMembers(selectedMembers, search);
  const studentCount = studentMembers.length || Math.max(0, normalizedMembers.length - effectiveTeachingMembers.length);
  const totalCount = normalizedMembers.length || course?.members || 0;
  const tableTitle = activePanel === "teaching" ? "教师团队" : activePanel === "students" ? "全部学生" : "默认标签";
  const tableCount = activePanel === "teaching" ? effectiveTeachingMembers.length : studentCount;

  if (loading) {
    return <TeacherMemberState text="成员加载中..." />;
  }

  if (!courseId) {
    return <TeacherMemberState text="课程参数缺失" />;
  }

  return (
    <div className="teacher-member-page">
      <main className="teacher-member-shell">
        <div className="teacher-member-view-header">
          <div />
          <label className="teacher-member-search">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="搜索姓名、学号"
              aria-label="搜索姓名、学号"
            />
            <Search size={20} />
          </label>
        </div>

        <section className="teacher-member-layout" aria-label="课程成员">
          <aside className="teacher-member-side">
            <div className="teacher-member-tabs" role="tablist" aria-label="成员视图">
              <button
                type="button"
                className={activeTab === "all" ? "active" : ""}
                onClick={() => {
                  setActiveTab("all");
                  setActivePanel("teaching");
                }}
              >
                全部成员
              </button>
              <button
                type="button"
                className={activeTab === "groups" ? "active" : ""}
                onClick={() => {
                  setActiveTab("groups");
                  setActivePanel("default");
                }}
              >
                学生分组
              </button>
            </div>

            {activeTab === "all" ? (
              <div className="teacher-member-group-list">
                <button
                  type="button"
                  className={activePanel === "teaching" ? "active" : ""}
                  onClick={() => setActivePanel("teaching")}
                >
                  教学团队 ({effectiveTeachingMembers.length})
                </button>
                <button
                  type="button"
                  className="teacher-member-fold"
                  onClick={() => setActivePanel("students")}
                >
                  <span className="teacher-member-caret" />
                  <strong>全部学生（{studentCount || totalCount}）</strong>
                </button>
                <button
                  type="button"
                  className={"teacher-member-tag" + (activePanel === "default" ? " active" : "")}
                  onClick={() => setActivePanel("default")}
                >
                  默认标签 ({studentCount || totalCount})
                </button>
              </div>
            ) : (
              <div className="teacher-member-group-list">
                <button
                  type="button"
                  className="teacher-member-fold active"
                  onClick={() => setActivePanel("default")}
                >
                  <span className="teacher-member-caret" />
                  <strong>默认分组（{studentCount || totalCount}）</strong>
                </button>
              </div>
            )}
          </aside>

          <section className="teacher-member-table-card">
            <header className="teacher-member-table-head">
              <div>
                <h1>{tableTitle}</h1>
                <span>共 {tableCount || filteredMembers.length} 人</span>
              </div>
            </header>

            <div className="teacher-member-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>
                      <span>全部成员</span>
                      <span className="teacher-member-sort" aria-hidden="true" />
                    </th>
                    <th>账号</th>
                    <th>身份</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMembers.length > 0 ? (
                    filteredMembers.map((member) => (
                      <tr key={member.id}>
                        <td>
                          <span className="teacher-member-user">
                            <img src={member.avatar || "/assets/teacher-avatar.png"} alt="" />
                            <span>{member.name || "未命名成员"}</span>
                          </span>
                        </td>
                        <td>{formatAccount(member)}</td>
                        <td>{formatRole(member.role)}</td>
                        <td />
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4}>
                        <span className="teacher-member-empty">暂无成员</span>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <footer className="teacher-member-pagination">
              <span>共 {filteredMembers.length} 条</span>
              <button type="button" className="teacher-member-page-size">
                <span>50条/页</span>
                <ChevronDown size={15} />
              </button>
              <button type="button" aria-label="上一页" className="teacher-member-page-arrow disabled">
                ‹
              </button>
              <button type="button" className="teacher-member-page-current">1</button>
            </footer>
          </section>
        </section>
      </main>
    </div>
  );
}

function TeacherMemberState({ text }: { text: string }) {
  return (
    <div className="teacher-member-page">
      <main className="teacher-member-shell">
        <section className="teacher-member-state">{text}</section>
      </main>
    </div>
  );
}

function getMemberCourseId(routeHash: string) {
  const queryIndex = routeHash.indexOf("?");
  if (queryIndex < 0) return "";

  const params = new URLSearchParams(routeHash.slice(queryIndex + 1));
  return params.get("courseid") || params.get("courseId") || "";
}

function getSelectedMembers(
  activePanel: MemberPanelKey,
  teachingMembers: api.Member[],
  studentMembers: api.Member[],
) {
  if (activePanel === "teaching") return teachingMembers;
  return studentMembers.length > 0 ? studentMembers : teachingMembers;
}

function filterMembers(members: api.Member[], search: string) {
  const keyword = search.trim().toLowerCase();
  if (!keyword) return members;

  return members.filter((member) => {
    const account = formatAccount(member).toLowerCase();
    return member.name.toLowerCase().includes(keyword) || account.includes(keyword);
  });
}

function formatRole(role: api.Member["role"]) {
  if (role === "teacher") return "管理员";
  if (role === "assistant") return "助教";
  return "学生";
}

function formatAccount(member: api.Member) {
  if (/^ktp/i.test(member.id)) return member.id;

  const digits = member.id.replace(/\D/g, "").slice(0, 8);
  if (digits) return `ktp${digits}`;

  return member.id.slice(0, 12) || "ktp00000000";
}

function createFallbackCourse(courseId: string): api.CourseDetail {
  return {
    id: courseId,
    name: "测试用课程",
    classInfo: "一般",
    joinCode: "QXYGL4",
    instructor: "test",
    instructorId: "ktp23632806",
    semester: "2025-2026 第二学期",
    type: "teacher",
    status: "active",
    members: 1,
    isPinned: false,
    description: "",
    schedule: "",
  };
}
