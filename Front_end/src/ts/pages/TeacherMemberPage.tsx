/** 课程成员管理页 — 教学班/学生列表查看、搜索与标签管理 */
import React from "react";
import { ChevronDown, Search, X } from "lucide-react";
import * as api from "../api";
import AiAssistant from "../components/AiAssistant";
import { getCurrentRouteHash } from "../utils/navigation";

/** 成员面板类型键 */
type MemberPanelKey = "teaching" | "students" | "search";
/** 教师成员表格显示模式 */
type TeacherMemberTableMode = "teaching" | "students" | "search";
/** 排序方向 */
type SortDirection = "none" | "ascending" | "descending";

const pageSizeOptions = [50, 100, 150, 200];
const defaultStudentTag = "默认标签";

/** 教师成员页组件属性 */
interface TeacherMemberPageProps {
  showAiAssistant?: boolean;
}

export default function TeacherMemberPage({
  showAiAssistant = true,
}: TeacherMemberPageProps) {
  const routeHash = getCurrentRouteHash(window.location.pathname, window.location.hash);
  const courseId = getMemberCourseId(routeHash);
  const [course, setCourse] = React.useState<api.CourseDetail | null>(null);
  const [members, setMembers] = React.useState<api.Member[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState("");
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
  const selectedRows = React.useMemo(
    () => getPanelRows(activePanel, committedSearch, teachingMembers, studentMembers),
    [activePanel, committedSearch, studentMembers, teachingMembers],
  );
  const visibleRows = React.useMemo(
    () => sortMembers(selectedRows, sortDirection),
    [selectedRows, sortDirection],
  );
  const totalRows = visibleRows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedRows = visibleRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const viewMeta = getViewMeta(activePanel, totalRows);
  const tableMode = getTableMode(activePanel);

  React.useEffect(() => {
    setPage(1);
  }, [activePanel, committedSearch, pageSize]);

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
            runSearch(searchInput, setActivePanel, setCommittedSearch);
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
          <aside className="teacher-member-side" aria-label="成员筛选">
            <div className="teacher-member-group-list" aria-label="成员分类">
              <button
                type="button"
                className={"teacher-member-menu-item" + (activePanel === "teaching" ? " active" : "")}
                onClick={() => selectPanel("teaching", setActivePanel, setCommittedSearch)}
              >
                全部教师（{teachingMembers.length}）
              </button>
              <button
                type="button"
                className={"teacher-member-menu-item" + (activePanel === "students" ? " active" : "")}
                onClick={() => selectPanel("students", setActivePanel, setCommittedSearch)}
              >
                全部学生（{studentMembers.length}）
              </button>
            </div>
          </aside>

          <section className={"teacher-member-table-card mode-" + tableMode}>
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
                          暂无成员
                        </span>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <footer className="teacher-member-pagination">
              <span>共 {totalRows} 条</span>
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
      {showAiAssistant ? (
        <AiAssistant
          pageType="teacher-member-page"
          pageData={{
            courseId,
            courseName: course?.name || "",
            activePanel,
            search: committedSearch,
            teacherCount: teachingMembers.length,
            studentCount: studentMembers.length,
            totalRows,
            currentPage,
            pageSize,
            privateMessageOpen: Boolean(messageMember),
            visibleMembers: pagedRows
              .slice(0, 10)
              .map((member) => member.name || member.account || member.id),
          }}
        />
      ) : null}
    </div>
  );
}

/** 成员行组件（教学班/学生模式切换） */
function TeacherMemberRow({
  member,
  onMessage,
  tableMode,
}: {
  member: api.Member;
  onMessage: () => void;
  tableMode: TeacherMemberTableMode;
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

/** 成员身份标识组件（头像+姓名+标签） */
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

/** 私信弹窗 */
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

/** 成员页加载/错误状态视图 */
function TeacherMemberState({ text }: { text: string }) {
  return (
    <div className="teacher-member-page">
      <main className="teacher-member-shell">
        <section className="teacher-member-state">{text}</section>
      </main>
    </div>
  );
}

/** 从路由 hash 中提取课程 ID */
function getMemberCourseId(routeHash: string) {
  const queryIndex = routeHash.indexOf("?");
  if (queryIndex < 0) return "";

  const params = new URLSearchParams(routeHash.slice(queryIndex + 1));
  return params.get("courseid") || params.get("courseId") || "";
}

/** 切换成员面板并清除搜索状态 */
function selectPanel(
  panel: MemberPanelKey,
  setActivePanel: React.Dispatch<React.SetStateAction<MemberPanelKey>>,
  setCommittedSearch: React.Dispatch<React.SetStateAction<string>>,
) {
  setActivePanel(panel);
  setCommittedSearch("");
}

/** 执行成员搜索 */
function runSearch(
  value: string,
  setActivePanel: React.Dispatch<React.SetStateAction<MemberPanelKey>>,
  setCommittedSearch: React.Dispatch<React.SetStateAction<string>>,
) {
  const keyword = value.trim();
  if (!keyword) {
    setCommittedSearch("");
    setActivePanel("students");
    return;
  }

  setActivePanel("search");
  setCommittedSearch(keyword);
}

/** 根据激活面板和搜索关键词获取行数据 */
function getPanelRows(
  activePanel: MemberPanelKey,
  search: string,
  teachingMembers: api.Member[],
  studentMembers: api.Member[],
) {
  if (activePanel === "teaching") return teachingMembers;
  if (activePanel === "students") return studentMembers;
  if (activePanel === "search") return filterMembers(studentMembers, search);

  return studentMembers;
}

/** 获取当前视图的标题与计数 */
function getViewMeta(activePanel: MemberPanelKey, count: number) {
  if (activePanel === "teaching") return { title: "教师团队", count };
  if (activePanel === "students") return { title: "全部学生", count };
  if (activePanel === "search") return { title: "搜索结果", count };
  return { title: "全部学生", count };
}

/** 获取表格显示模式 */
function getTableMode(activePanel: MemberPanelKey): TeacherMemberTableMode {
  if (activePanel === "teaching") return "teaching";
  if (activePanel === "search") return "search";
  return "students";
}

/** 根据表格模式获取列数 */
function getColumnCount(tableMode: TeacherMemberTableMode) {
  if (tableMode === "teaching") return 4;
  if (tableMode === "search") return 6;
  return 5;
}

/** 按搜索关键词过滤成员列表 */
function filterMembers(members: api.Member[], search: string) {
  const keyword = search.trim().toLowerCase();
  if (!keyword) return members;

  return members.filter((member) => getSearchText(member).includes(keyword));
}

/** 按姓名排序成员列表 */
function sortMembers(members: api.Member[], direction: SortDirection) {
  if (direction === "none") return members;

  return [...members].sort((a, b) => {
    const result = getMemberName(a).localeCompare(getMemberName(b), "zh-Hans-CN");
    return direction === "ascending" ? result : -result;
  });
}

/** 获取下一个排序方向 */
function nextSortDirection(direction: SortDirection): SortDirection {
  if (direction === "none") return "ascending";
  if (direction === "ascending") return "descending";
  return "none";
}

/** 拼接成员搜索文本 */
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

/** 获取成员显示名称 */
function getMemberName(member: api.Member) {
  return member.name || member.account || member.id || "";
}

/** 获取学生标签 */
function getStudentTag(member: api.Member) {
  return member.tag || defaultStudentTag;
}

/** 角色中文映射 */
function formatRole(role: api.Member["role"]) {
  if (role === "teacher") return "管理员";
  if (role === "assistant") return "助教";
  return "学生";
}

/** 格式化账号显示 */
function formatAccount(member: api.Member) {
  return member.account || member.id || "--";
}

/** 格式化学号显示 */
function formatStudentNo(member: api.Member) {
  return member.studentNo || member.account || member.id || "--";
}

/** 格式化加入时间 */
function formatJoinedAt(value?: string) {
  if (!value) return "--";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 统一异常提示格式化 */
function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof api.ApiRequestError) return error.message || fallback;
  if (error instanceof Error) return error.message || fallback;
  return fallback;
}
