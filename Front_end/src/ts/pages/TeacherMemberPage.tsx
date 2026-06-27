import React from "react";
import { ChevronDown, Search, X } from "lucide-react";
import * as api from "../api";
import { getCurrentRouteHash } from "../utils/navigation";

type MemberPanelKey = "teaching" | "students" | "search" | `tag:${string}`;
type MemberTabKey = "all" | "groups";
type SortDirection = "none" | "ascending" | "descending";

const pageSizeOptions = [50, 100, 150, 200];
const defaultStudentTag = "默认标签";

export default function TeacherMemberPage() {
  const routeHash = getCurrentRouteHash(window.location.pathname, window.location.hash);
  const courseId = getMemberCourseId(routeHash);
  const [course, setCourse] = React.useState<api.CourseDetail | null>(null);
  const [members, setMembers] = React.useState<api.Member[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState("");
  const [activeTab, setActiveTab] = React.useState<MemberTabKey>("all");
  const [activePanel, setActivePanel] = React.useState<MemberPanelKey>("teaching");
  const [searchInput, setSearchInput] = React.useState("");
  const [committedSearch, setCommittedSearch] = React.useState("");
  const [sortDirection, setSortDirection] = React.useState<SortDirection>("none");
  const [pageSize, setPageSize] = React.useState(50);
  const [page, setPage] = React.useState(1);
  const [pageSizeOpen, setPageSizeOpen] = React.useState(false);
  const [messageMember, setMessageMember] = React.useState<api.Member | null>(null);

  React.useEffect(() => {
    let active = true;

    if (!courseId) {
      setCourse(null);
      setMembers([]);
      setLoadError("");
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setLoadError("");
    Promise.allSettled([api.getCourseDetail(courseId), api.getCourseMembers(courseId)])
      .then(([courseResult, membersResult]) => {
        if (!active) return;

        setCourse(courseResult.status === "fulfilled" ? courseResult.value.data : null);
        if (membersResult.status === "fulfilled") {
          setMembers(membersResult.value.data);
        } else {
          setMembers([]);
          setLoadError(getErrorMessage(membersResult.reason, "成员加载失败"));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [courseId]);

  const teachingMembers = React.useMemo(
    () => members.filter((member) => member.role !== "student"),
    [members],
  );
  const studentMembers = React.useMemo(
    () => members.filter((member) => member.role === "student"),
    [members],
  );
  const studentTags = React.useMemo(() => buildStudentTags(studentMembers), [studentMembers]);
  const selectedRows = React.useMemo(
    () => getPanelRows(activeTab, activePanel, committedSearch, teachingMembers, studentMembers),
    [activePanel, activeTab, committedSearch, studentMembers, teachingMembers],
  );
  const visibleRows = React.useMemo(
    () => sortMembers(selectedRows, sortDirection),
    [selectedRows, sortDirection],
  );
  const totalRows = visibleRows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedRows = visibleRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const viewMeta = getViewMeta(activeTab, activePanel, committedSearch, totalRows);
  const tableMode = getTableMode(activeTab, activePanel);
  const showPageSize = activeTab !== "groups";

  React.useEffect(() => {
    setPage(1);
  }, [activePanel, activeTab, committedSearch, pageSize]);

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
          <form className="teacher-member-search" onSubmit={(event) => {
            event.preventDefault();
            runSearch(searchInput, studentMembers, setActiveTab, setActivePanel, setCommittedSearch);
          }}>
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="搜索姓名、学号"
              aria-label="搜索姓名、学号"
            />
            <button type="submit" aria-label="搜索成员">
              <Search size={20} />
            </button>
          </form>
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
                  setCommittedSearch("");
                }}
              >
                全部成员
              </button>
              <button
                type="button"
                className={activeTab === "groups" ? "active" : ""}
                onClick={() => {
                  setActiveTab("groups");
                  setActivePanel("students");
                  setCommittedSearch("");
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
                  onClick={() => selectPanel("teaching", setActiveTab, setActivePanel, setCommittedSearch)}
                >
                  教学团队 ({teachingMembers.length})
                </button>
                <button
                  type="button"
                  className={"teacher-member-fold" + (activePanel === "students" ? " active" : "")}
                  onClick={() => selectPanel("students", setActiveTab, setActivePanel, setCommittedSearch)}
                >
                  <span className="teacher-member-caret" />
                  <strong>全部学生（{studentMembers.length}）</strong>
                </button>
                {studentTags.map((tag) => (
                  <button
                    type="button"
                    key={tag.name}
                    className={"teacher-member-tag" + (activePanel === `tag:${tag.name}` ? " active" : "")}
                    onClick={() => selectPanel(`tag:${tag.name}` as MemberPanelKey, setActiveTab, setActivePanel, setCommittedSearch)}
                  >
                    {tag.name} ({tag.count})
                  </button>
                ))}
              </div>
            ) : (
              <div className="teacher-member-group-list teacher-member-group-list-empty" />
            )}
          </aside>

          <section className={"teacher-member-table-card mode-" + tableMode}>
            {activeTab !== "groups" && (
              <header className="teacher-member-table-head">
                <div>
                  <h1>{viewMeta.title}</h1>
                  <span>共 {viewMeta.count} 人</span>
                </div>
                {committedSearch && (
                  <button
                    type="button"
                    className="teacher-member-clear-search"
                    onClick={() => {
                      setCommittedSearch("");
                      setActivePanel("students");
                    }}
                  >
                    <X size={14} />
                    <span>清除搜索</span>
                  </button>
                )}
              </header>
            )}

            {loadError && <div className="teacher-member-error">{loadError}</div>}

            <div className="teacher-member-table-wrap">
              <table className={"teacher-member-table mode-" + tableMode}>
                <thead>
                  <tr>
                    <th>
                      <button
                        type="button"
                        className="teacher-member-sort-button"
                        onClick={() => setSortDirection(nextSortDirection(sortDirection))}
                      >
                        <span>全部成员</span>
                        <span className={"teacher-member-sort " + sortDirection} aria-hidden="true" />
                      </button>
                    </th>
                    {tableMode === "teaching" ? (
                      <>
                        <th>账号</th>
                        <th>身份</th>
                        <th>操作</th>
                      </>
                    ) : tableMode === "groups" ? (
                      <>
                        <th>学号</th>
                        <th>账号</th>
                        <th>身份</th>
                        <th>加入时间</th>
                      </>
                    ) : (
                      <>
                        <th>学号</th>
                        <th>账号</th>
                        {tableMode === "search" && <th>小组</th>}
                        <th>加入时间</th>
                        <th>操作</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {pagedRows.length > 0 ? (
                    pagedRows.map((member) => (
                      <TeacherMemberRow
                        key={`${member.id}-${tableMode}`}
                        member={member}
                        tableMode={tableMode}
                        onMessage={() => setMessageMember(member)}
                      />
                    ))
                  ) : (
                    <tr>
                      <td colSpan={getColumnCount(tableMode)}>
                        <span className="teacher-member-empty">
                          {activeTab === "groups" ? "暂无分组信息" : "暂无成员"}
                        </span>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <footer className="teacher-member-pagination">
              <span>共 {totalRows} 条</span>
              {showPageSize && (
                <span className="teacher-member-page-size-wrap">
                  <button
                    type="button"
                    className={"teacher-member-page-size" + (pageSizeOpen ? " open" : "")}
                    onClick={() => setPageSizeOpen((open) => !open)}
                  >
                    <span>{pageSize}条/页</span>
                    <ChevronDown size={15} />
                  </button>
                  {pageSizeOpen && (
                    <span className="teacher-member-page-size-menu">
                      {pageSizeOptions.map((option) => (
                        <button
                          type="button"
                          key={option}
                          className={option === pageSize ? "active" : ""}
                          onClick={() => {
                            setPageSize(option);
                            setPageSizeOpen(false);
                          }}
                        >
                          {option}条/页
                        </button>
                      ))}
                    </span>
                  )}
                </span>
              )}
              <button
                type="button"
                aria-label="上一页"
                className={"teacher-member-page-arrow" + (currentPage <= 1 ? " disabled" : "")}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={currentPage <= 1}
              >
                ‹
              </button>
              <button type="button" className="teacher-member-page-current">{currentPage}</button>
              <button
                type="button"
                aria-label="下一页"
                className={"teacher-member-page-arrow" + (currentPage >= totalPages ? " disabled" : "")}
                onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                disabled={currentPage >= totalPages}
              >
                ›
              </button>
            </footer>
          </section>
        </section>
      </main>

      {messageMember && (
        <PrivateMessageDialog
          courseName={course?.name || ""}
          member={messageMember}
          onClose={() => setMessageMember(null)}
        />
      )}
    </div>
  );
}

function TeacherMemberRow({
  member,
  onMessage,
  tableMode,
}: {
  member: api.Member;
  onMessage: () => void;
  tableMode: "teaching" | "students" | "search" | "groups";
}) {
  if (tableMode === "teaching") {
    return (
      <tr>
        <td><MemberIdentity member={member} /></td>
        <td>{formatAccount(member)}</td>
        <td>{formatRole(member.role)}</td>
        <td />
      </tr>
    );
  }

  if (tableMode === "groups") {
    return (
      <tr>
        <td><MemberIdentity member={member} compactTag /></td>
        <td>{formatStudentNo(member)}</td>
        <td>{formatAccount(member)}</td>
        <td>{formatRole(member.role)}</td>
        <td>{formatJoinedAt(member.joinedAt)}</td>
      </tr>
    );
  }

  return (
    <tr>
      <td><MemberIdentity member={member} showTag /></td>
      <td>{formatStudentNo(member)}</td>
      <td>{formatAccount(member)}</td>
      {tableMode === "search" && <td>{member.groupName || ""}</td>}
      <td>{formatJoinedAt(member.joinedAt)}</td>
      <td>
        <button type="button" className="teacher-member-private-action" onClick={onMessage}>
          私信
        </button>
      </td>
    </tr>
  );
}

function MemberIdentity({
  compactTag = false,
  member,
  showTag = false,
}: {
  compactTag?: boolean;
  member: api.Member;
  showTag?: boolean;
}) {
  const tag = getStudentTag(member);

  return (
    <span className={"teacher-member-user" + (showTag || compactTag ? " with-tag" : "")}>
      <img src={member.avatar || "/assets/teacher-avatar.png"} alt="" />
      <span>
        <strong>{member.name || "未命名成员"}</strong>
        {(showTag || compactTag) && <em>{tag}</em>}
      </span>
    </span>
  );
}

function PrivateMessageDialog({
  courseName,
  member,
  onClose,
}: {
  courseName: string;
  member: api.Member;
  onClose: () => void;
}) {
  return (
    <div className="teacher-member-message-layer" role="dialog" aria-modal="true" aria-label="私信">
      <section className="teacher-member-message-dialog">
        <header>
          <div>
            <button type="button" className="active">会话</button>
            <button type="button">好友</button>
          </div>
          <button type="button" aria-label="关闭私信" onClick={onClose}>×</button>
        </header>
        <main>
          <div className="teacher-member-message-contact">
            <img src={member.avatar || "/assets/teacher-avatar.png"} alt="" />
            <span>
              <strong>{member.name || "未命名成员"}</strong>
              <em>{courseName || "当前课程"}</em>
            </span>
          </div>
          <button type="button" className="teacher-member-old-message">查看旧版聊天记录</button>
        </main>
        <footer>
          <input aria-label="私信内容" />
          <button type="button">发送</button>
        </footer>
      </section>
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

function selectPanel(
  panel: MemberPanelKey,
  setActiveTab: React.Dispatch<React.SetStateAction<MemberTabKey>>,
  setActivePanel: React.Dispatch<React.SetStateAction<MemberPanelKey>>,
  setCommittedSearch: React.Dispatch<React.SetStateAction<string>>,
) {
  setActiveTab("all");
  setActivePanel(panel);
  setCommittedSearch("");
}

function runSearch(
  value: string,
  studentMembers: api.Member[],
  setActiveTab: React.Dispatch<React.SetStateAction<MemberTabKey>>,
  setActivePanel: React.Dispatch<React.SetStateAction<MemberPanelKey>>,
  setCommittedSearch: React.Dispatch<React.SetStateAction<string>>,
) {
  const keyword = value.trim();
  if (!keyword) {
    setCommittedSearch("");
    setActivePanel("students");
    return;
  }

  setActiveTab("all");
  setActivePanel("search");
  setCommittedSearch(keyword);

  if (studentMembers.length === 0) {
    setActivePanel("search");
  }
}

function getPanelRows(
  activeTab: MemberTabKey,
  activePanel: MemberPanelKey,
  search: string,
  teachingMembers: api.Member[],
  studentMembers: api.Member[],
) {
  if (activeTab === "groups") {
    return studentMembers.filter((member) => Boolean(member.groupName));
  }

  if (activePanel === "teaching") return teachingMembers;
  if (activePanel === "students") return studentMembers;
  if (activePanel === "search") return filterMembers(studentMembers, search);
  if (activePanel.startsWith("tag:")) {
    const tag = activePanel.slice(4);
    return studentMembers.filter((member) => getStudentTag(member) === tag);
  }

  return studentMembers;
}

function getViewMeta(activeTab: MemberTabKey, activePanel: MemberPanelKey, keyword: string, count: number) {
  if (activeTab === "groups") return { title: "", count };
  if (activePanel === "teaching") return { title: "教师团队", count };
  if (activePanel === "students") return { title: "全部学生", count };
  if (activePanel === "search") return { title: "搜索结果", count };
  if (activePanel.startsWith("tag:")) return { title: activePanel.slice(4), count };
  return { title: keyword ? "搜索结果" : "全部学生", count };
}

function getTableMode(activeTab: MemberTabKey, activePanel: MemberPanelKey): "teaching" | "students" | "search" | "groups" {
  if (activeTab === "groups") return "groups";
  if (activePanel === "teaching") return "teaching";
  if (activePanel === "search") return "search";
  return "students";
}

function getColumnCount(tableMode: "teaching" | "students" | "search" | "groups") {
  if (tableMode === "teaching") return 4;
  if (tableMode === "search") return 6;
  return 5;
}

function buildStudentTags(studentMembers: api.Member[]) {
  const counts = studentMembers.reduce<Record<string, number>>((acc, member) => {
    const tag = getStudentTag(member);
    acc[tag] = (acc[tag] || 0) + 1;
    return acc;
  }, {});

  if (Object.keys(counts).length === 0) counts[defaultStudentTag] = 0;

  return Object.entries(counts).map(([name, count]) => ({ name, count }));
}

function filterMembers(members: api.Member[], search: string) {
  const keyword = search.trim().toLowerCase();
  if (!keyword) return members;

  return members.filter((member) => getSearchText(member).includes(keyword));
}

function sortMembers(members: api.Member[], direction: SortDirection) {
  if (direction === "none") return members;

  return [...members].sort((a, b) => {
    const result = getMemberName(a).localeCompare(getMemberName(b), "zh-Hans-CN");
    return direction === "ascending" ? result : -result;
  });
}

function nextSortDirection(direction: SortDirection): SortDirection {
  if (direction === "none") return "ascending";
  if (direction === "ascending") return "descending";
  return "none";
}

function getSearchText(member: api.Member) {
  return [
    member.name,
    member.account,
    member.studentNo,
    member.id,
    member.tag,
    member.groupName,
  ].filter(Boolean).join(" ").toLowerCase();
}

function getMemberName(member: api.Member) {
  return member.name || member.account || member.id || "";
}

function getStudentTag(member: api.Member) {
  return member.tag || defaultStudentTag;
}

function formatRole(role: api.Member["role"]) {
  if (role === "teacher") return "管理员";
  if (role === "assistant") return "助教";
  return "学生";
}

function formatAccount(member: api.Member) {
  return member.account || member.id || "--";
}

function formatStudentNo(member: api.Member) {
  return member.studentNo || member.account || member.id || "--";
}

function formatJoinedAt(value?: string) {
  if (!value) return "--";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof api.ApiRequestError) return error.message || fallback;
  if (error instanceof Error) return error.message || fallback;
  return fallback;
}
