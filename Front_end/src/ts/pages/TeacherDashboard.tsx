/** 教师工作台 — 课程卡片管理（创建/置顶/归档）、作业布置与学情概览 */
import React from "react";
import {
  Boxes,
  ChevronDown,
  FileUp,
  FileText,
  GraduationCap,
  MessageCircle,
  MoreHorizontal,
  PenLine,
  Plus,
  Search,
  Trash2,
  UsersRound,
  X,
} from "lucide-react";
import * as api from "../api";
import AiAssistant from "../components/AiAssistant";
import ArchivedCoursesDialog, { type ArchiveCourseTab } from "../components/ArchivedCoursesDialog";
import { normalizeRichEditorContent, RichAssignmentEditor } from "../components/CourseAssignmentPanel";
import CourseEmptyState from "../components/CourseEmptyState";
import { getErrorMessage } from "../utils/authForms";

interface TeacherDashboardProps {
  showAiAssistant?: boolean;
}

/** 教师课程页签 */
type TeacherCourseTab = "teach" | "assist" | "learn";
/** 课程卡片所属区域 */
type CourseCardScope = "pinned" | "list";
/** 课程菜单状态（创建/加课码/设置） */
type TeacherCourseMenuState =
  | { type: "code"; courseId: string; scope: CourseCardScope }
  | { type: "settings"; courseId: string; scope: CourseCardScope };
/** 教师工作台菜单状态 */
type TeacherMenuState =
  | { type: "create" }
  | TeacherCourseMenuState
  | null;
/** 加课码操作 */
type CourseCodeAction = "disable" | "reset" | "enable";
/** 学年学期 */
type AcademicTerm = "全年" | "第一学期" | "第二学期";
/** 授课模式 */
type CourseTeachingMode = "online" | "offline" | "hybrid";
/** 审核方式 */
type CourseAuditMode = "auto" | "manual";
/** 报名信息收集字段 */
type CourseRegistrationField = {
  label: string;
  checked: boolean;
};
/** 课程可编辑表单字段 */
type CourseEditableForm = Pick<api.CreateCourseParams, "name" | "classInfo" | "semester"> & {
  academicYear: string;
  term: AcademicTerm;
  teachingMode: CourseTeachingMode;
  hours: string;
  introduction: string;
  location: string;
  registrationEnabled: boolean;
  auditMode: CourseAuditMode;
  autoTag: string;
  verifiedOnly: boolean;
  registrationFields: CourseRegistrationField[];
  customQuestions: string[];
  draftQuestion: string;
};
/** 创建课程表单（含完整字段） */
type CreateCourseForm = CourseEditableForm & {
  type: api.CreateCourseParams["type"];
};
/** 课程设置操作 */
type CourseSettingsAction =
  | "结课"
  | "删除"
  | "编辑"
  | "归档"
  | "复制成新课程"
  | "复制到已有课程"
  | "打包下载"
  | "复制到教研室"
  | "转让";
/** 课程编辑表单 */
type CourseEditForm = CourseEditableForm;
const academicTermOptions: AcademicTerm[] = ["全年", "第一学期", "第二学期"];
const teachingModeOptions: { value: CourseTeachingMode; label: string }[] = [
  { value: "online", label: "线上" },
  { value: "offline", label: "线下" },
  { value: "hybrid", label: "混合" },
];
const auditModeOptions: { value: CourseAuditMode; label: string }[] = [
  { value: "auto", label: "自动审核" },
  { value: "manual", label: "手动审核" },
];
const registrationFieldDefaults = ["姓名", "手机", "学号", "工号", "学校", "公司"];
const courseTagOptions = [{ value: "-1", label: "默认标签" }];
/** 根据加课码停用状态返回对应的菜单选项 */
function getCourseCodeActions(disabled: boolean): { key: CourseCodeAction; label: string }[] {
  if (disabled) {
    return [{ key: "enable", label: "恢复加课码" }];
  }
  return [
    { key: "disable", label: "停用加课码" },
    { key: "reset", label: "重置加课码" },
  ];
}
const courseSettingsActions: CourseSettingsAction[] = [
  "结课",
  "删除",
  "编辑",
  "归档",
  "复制成新课程",
  "复制到已有课程",
  "打包下载",
  "复制到教研室",
  "转让",
];
const teacherArchiveTabs: ArchiveCourseTab[] = [
  { key: "teach", label: "我教的" },
  { key: "learn", label: "我学的" },
  { key: "assist", label: "我协助的" },
];

/** 格式化学年展示文本 */
function formatAcademicYear(startYear: number) {
  return `${startYear}-${startYear + 1}`;
}

/** 获取当前学年起始年份（8月后为秋季新学期） */
function getCurrentAcademicStart(reference = new Date()) {
  const year = reference.getFullYear();
  const month = reference.getMonth() + 1;
  return month >= 8 ? year : year - 1;
}

/** 获取可选学年列表 */
function getAcademicYearOptions(reference = new Date()) {
  const currentStart = getCurrentAcademicStart(reference);
  return [currentStart, currentStart + 1, currentStart + 2, currentStart - 2, currentStart - 1]
    .map(formatAcademicYear);
}

/** 根据月份推断默认学期 */
function getDefaultAcademicTerm(reference = new Date()): AcademicTerm {
  const month = reference.getMonth() + 1;
  if (month >= 8 || month === 1) return "第一学期";
  return "第二学期";
}

/** 拼接学年学期为后端格式 */
function composeSemester(academicYear: string, term: AcademicTerm | "") {
  if (!academicYear || !term) return "";
  return `${academicYear} ${term}`;
}

/** 创建默认报名信息收集字段列表 */
function createRegistrationFields(checked = true): CourseRegistrationField[] {
  return registrationFieldDefaults.map((label) => ({ label, checked }));
}

/** 构建初始创建课程表单 */
function createInitialCourseForm(reference = new Date()): CreateCourseForm {
  const academicYear = getAcademicYearOptions(reference)[0];
  const term = getDefaultAcademicTerm(reference);

  return {
    name: "",
    classInfo: "",
    semester: composeSemester(academicYear, term),
    type: "teacher",
    academicYear,
    term,
    teachingMode: "hybrid",
    hours: "",
    introduction: "",
    location: "",
    registrationEnabled: false,
    auditMode: "auto",
    autoTag: "-1",
    verifiedOnly: false,
    registrationFields: createRegistrationFields(true),
    customQuestions: [],
    draftQuestion: "",
  };
}

/** 拆分学期字符串为学年和学期 */
function splitSemester(semester: string | undefined, reference = new Date()) {
  const normalized = semester?.trim() || "";
  const fallbackYear = getAcademicYearOptions(reference)[0];
  const matchedTerm = academicTermOptions.find((term) => normalized.endsWith(term));
  return {
    academicYear: matchedTerm ? normalized.slice(0, -matchedTerm.length).trim() || fallbackYear : fallbackYear,
    term: matchedTerm || getDefaultAcademicTerm(reference),
  };
}

/** 构建编辑课程表单（从已有课程数据填充） */
function createEditCourseForm(course?: Partial<api.CourseDetail>): CourseEditForm {
  const { academicYear, term } = splitSemester(course?.semester);
  return {
    name: course?.name || "",
    classInfo: course?.classInfo || "",
    semester: composeSemester(academicYear, term),
    academicYear,
    term,
    teachingMode: "online",
    hours: "",
    introduction: course?.description || "",
    location: "",
    registrationEnabled: false,
    auditMode: "auto",
    autoTag: "-1",
    verifiedOnly: false,
    registrationFields: createRegistrationFields(false),
    customQuestions: [],
    draftQuestion: "",
  };
}

const initialEditCourseForm = createEditCourseForm();

/** 教师首页 */
export default function TeacherDashboard({
  showAiAssistant = true,
}: TeacherDashboardProps) {
  const [activeTab, setActiveTab] = React.useState<TeacherCourseTab>("teach");
  const [semesters, setSemesters] = React.useState<Record<string, boolean>>({});
  const [search, setSearch] = React.useState("");
  const [teacherCourses, setTeacherCourses] = React.useState<api.Course[]>([]);
  const [pinnedCourses, setPinnedCourses] = React.useState<api.Course[]>([]);
  const [archivedCourses, setArchivedCourses] = React.useState<api.Course[]>([]);
  const [loadingCourses, setLoadingCourses] = React.useState(false);
  const [courseError, setCourseError] = React.useState("");
  const [openMenu, setOpenMenu] = React.useState<TeacherMenuState>(null);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [createForm, setCreateForm] = React.useState<CreateCourseForm>(() => createInitialCourseForm());
  const [createLoading, setCreateLoading] = React.useState(false);
  const [createError, setCreateError] = React.useState("");
  const [editOpen, setEditOpen] = React.useState(false);
  const [editCourse, setEditCourse] = React.useState<api.Course | null>(null);
  const [editForm, setEditForm] = React.useState<CourseEditForm>(initialEditCourseForm);
  const [editLoading, setEditLoading] = React.useState(false);
  const [editError, setEditError] = React.useState("");
  const [joinOpen, setJoinOpen] = React.useState(false);
  const [joinCode, setJoinCode] = React.useState("");
  const [joinLoading, setJoinLoading] = React.useState(false);
  const [joinError, setJoinError] = React.useState("");
  const [archiveOpen, setArchiveOpen] = React.useState(false);
  const railItems = [
    { icon: <FileText size={18} />, label: "待办" },
    { icon: <MessageCircle size={18} />, label: "私信" },
    { icon: <UsersRound size={18} />, label: "好友" },
    { icon: <GraduationCap size={18} />, label: "客服" },
    { icon: <Boxes size={18} />, label: "公众号" },
    { icon: <PenLine size={18} />, label: "反馈" },
  ];
  const isArchivedView = false;
  const semesterGroups = React.useMemo(() => {
    return teacherCourses.reduce<Record<string, api.Course[]>>((groups, course) => {
      const semester = course.semester || "未设置学期";
      if (!groups[semester]) groups[semester] = [];
      groups[semester].push(course);
      return groups;
    }, {});
  }, [teacherCourses]);
  const hasTeacherCourses = teacherCourses.length > 0;
  const searchPlaceholder = activeTab === "learn" ? "搜索我学的课程" : "搜索我教的课程";

  React.useEffect(() => {
    if (activeTab === "assist") return;

    let active = true;
    const timer = window.setTimeout(() => {
      setLoadingCourses(true);
      setCourseError("");
      const fetchCourses = activeTab === "teach"
        ? api.getTeachingCourses({ page: 1, pageSize: 100, search: search.trim() })
        : api.getLearningCourses({ page: 1, pageSize: 100, search: search.trim() });
      fetchCourses
        .then((res) => {
          if (!active) return;
          setTeacherCourses(res.data.list || []);
          setPinnedCourses(res.data.pinned || []);
          setArchivedCourses(res.data.archived || []);
        })
        .catch((err) => {
          if (!active) return;
          setTeacherCourses([]);
          setPinnedCourses([]);
          setArchivedCourses([]);
          setCourseError(getErrorMessage(err, "课程加载失败，请稍后重试"));
        })
        .finally(() => {
          if (active) setLoadingCourses(false);
        });
    }, 240);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [activeTab, search]);

  /** 更新课程列表（正常列表与置顶列表同步） */
  const updateCourseInList = (updatedCourse: api.Course) => {
    setTeacherCourses((courses) =>
      courses.map((course) => course.id === updatedCourse.id ? updatedCourse : course),
    );
    setPinnedCourses((courses) =>
      courses.map((course) => course.id === updatedCourse.id ? updatedCourse : course),
    );
  };

  /** 移除课程 */
  const removeCourseFromList = (courseId: string) => {
    setTeacherCourses((courses) => courses.filter((course) => course.id !== courseId));
    setPinnedCourses((courses) => courses.filter((course) => course.id !== courseId));
  };

  /** 新增课程 */
  const addCourseToList = (course: api.Course) => {
    setTeacherCourses((courses) => [course, ...courses.filter((item) => item.id !== course.id)]);
    setSemesters((current) => ({ ...current, [course.semester || "未设置学期"]: true }));
  };

  /** 切换课程置顶：在正常列表与置顶列表之间移动 */
  const updateCoursePinned = async (course: api.Course) => {
    const nextPinned = !course.isPinned;
    await api.togglePin(course.id, nextPinned);
    if (nextPinned) {
      setTeacherCourses((courses) => courses.filter((item) => item.id !== course.id));
      setPinnedCourses((courses) => [{ ...course, isPinned: true }, ...courses]);
    } else {
      setPinnedCourses((courses) => courses.filter((item) => item.id !== course.id));
      setTeacherCourses((courses) => [...courses, { ...course, isPinned: false }]);
    }
    setOpenMenu(null);
  };

  /** 归档课程：从正常/置顶列表移入归档列表 */
  const archiveCourse = async (course: api.Course) => {
    const confirmed = window.confirm(`确认归档「${course.name}」吗？归档后可在归档管理中查看和恢复。`);
    if (!confirmed) return;

    await api.archiveCourse(course.id);
    setTeacherCourses((courses) => courses.filter((item) => item.id !== course.id));
    setPinnedCourses((courses) => courses.filter((item) => item.id !== course.id));
    setArchivedCourses((courses) => [{ ...course, isPinned: false }, ...courses]);
  };

  /** 恢复课程：从归档列表移回正常列表 */
  const restoreCourse = async (course: api.Course) => {
    await api.restoreCourse(course.id);
    setArchivedCourses((courses) => courses.filter((item) => item.id !== course.id));
    setTeacherCourses((courses) => [...courses, { ...course, isPinned: false }]);
  };

  /** 打开创建弹窗 */
  const openCreateDialog = () => {
    setCreateForm(createInitialCourseForm());
    setCreateError("");
    setOpenMenu(null);
    setCreateOpen(true);
  };

  /** 关闭创建弹窗 */
  const closeCreateDialog = () => {
    if (createLoading) return;
    setCreateOpen(false);
    setCreateError("");
  };

  /** 打开编辑弹窗 */
  const openEditDialog = (course: api.Course) => {
    setEditCourse(course);
    setEditForm(createEditCourseForm(course));
    setEditError("");
    setOpenMenu(null);
    setEditOpen(true);
    api.getCourseDetail(course.id)
      .then((res) => {
        setEditCourse(res.data);
        setEditForm(createEditCourseForm(res.data));
      })
      .catch(() => {});
  };

  /** 关闭编辑弹窗 */
  const closeEditDialog = () => {
    if (editLoading) return;
    setEditOpen(false);
    setEditCourse(null);
    setEditForm(initialEditCourseForm);
    setEditError("");
  };

  /** 打开加入弹窗 */
  const openJoinDialog = () => {
    setJoinCode("");
    setJoinError("");
    setOpenMenu(null);
    setJoinOpen(true);
  };

  /** 关闭加入弹窗 */
  const closeJoinDialog = () => {
    if (joinLoading) return;
    setJoinOpen(false);
    setJoinCode("");
    setJoinError("");
  };

  /** 更新创建表单 */
  const updateCreateForm = <K extends keyof CreateCourseForm>(key: K, value: CreateCourseForm[K]) => {
    setCreateForm((current) => {
      const next = { ...current, [key]: value };
      if (key === "academicYear" || key === "term") {
        next.semester = composeSemester(next.academicYear, next.term);
      }
      return next;
    });
  };

  /** 更新编辑表单 */
  const updateEditForm = <K extends keyof CourseEditForm>(key: K, value: CourseEditForm[K]) => {
    setEditForm((current) => {
      const next = { ...current, [key]: value };
      if (key === "academicYear" || key === "term") {
        next.semester = composeSemester(next.academicYear, next.term);
      }
      return next;
    });
  };

  /** 提交创建课程 */
  const handleCreateCourse = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = createForm.name.trim();
    const classInfo = createForm.classInfo.trim();
    const semester = composeSemester(createForm.academicYear, createForm.term).trim();

    if (!name) {
      setCreateError("请输入课程名称");
      return;
    }
    if (!classInfo) {
      setCreateError("请输入教学班级");
      return;
    }
    if (!semester) {
      setCreateError("请选择学年和学期");
      return;
    }

    setCreateLoading(true);
    setCreateError("");
    try {
      const description = normalizeRichEditorContent(createForm.introduction).trim();
      const payload: api.CreateCourseParams = {
        name,
        classInfo,
        semester,
        type: "teacher",
      };
      if (description) payload.description = description;
      const res = await api.createCourse(payload);
      setSearch("");
      setCourseError("");
      setTeacherCourses((courses) => [res.data, ...courses.filter((course) => course.id !== res.data.id)]); // 插入列表头部
      setSemesters((current) => ({ ...current, [res.data.semester || "未设置学期"]: true })); // 展开学期
      setCreateOpen(false);
      setCreateForm(createInitialCourseForm());
    } catch (err) {
      setCreateError(getErrorMessage(err, "创建课程失败"));
    } finally {
      setCreateLoading(false);
    }
  };

  /** 提交编辑课程 */
  const handleEditCourse = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editCourse) return;
    const name = editForm.name.trim();
    const classInfo = editForm.classInfo.trim();
    const semester = composeSemester(editForm.academicYear, editForm.term).trim();

    if (!name) {
      setEditError("请输入课程名称");
      return;
    }
    if (!classInfo) {
      setEditError("请输入教学班级");
      return;
    }
    if (!semester) {
      setEditError("请选择学年和学期");
      return;
    }

    setEditLoading(true);
    setEditError("");
    try {
      const description = normalizeRichEditorContent(editForm.introduction).trim();
      const payload: api.UpdateCourseParams = { name, classInfo, semester };
      if (description || editForm.introduction) payload.description = description;
      const res = await api.updateCourse(editCourse.id, payload);
      updateCourseInList(res.data);
      setSemesters((current) => ({ ...current, [res.data.semester || "未设置学期"]: true }));
      setEditOpen(false);
      setEditCourse(null);
      setEditForm(initialEditCourseForm);
    } catch (err) {
      setEditError(getErrorMessage(err, "编辑课程失败"));
    } finally {
      setEditLoading(false);
    }
  };

  /** 更新加课码 */
  const handleJoinCodeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setJoinCode(event.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 6));
    setJoinError("");
  };

  /** 提交加入课程 */
  const handleJoinSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedCode = joinCode.trim().toUpperCase();
    if (!normalizedCode) {
      setJoinError("请输入加课码");
      return;
    }
    if (normalizedCode.length !== 6) {
      setJoinError("请输入 6 位加课码");
      return;
    }

    setJoinLoading(true);
    setJoinError("");
    try {
      await api.joinCourse({ joinCode: normalizedCode });
      setJoinOpen(false);
      setJoinCode("");
      setActiveTab("learn");
    } catch (err) {
      setJoinError(getErrorMessage(err, "加入课程失败"));
    } finally {
      setJoinLoading(false);
    }
  };
  /** 切换创建菜单 */
  const toggleCreateMenu = () => {
    setOpenMenu((current) => current?.type === "create" ? null : { type: "create" });
  };

  /** 切换课程菜单 */
  const toggleCourseMenu = (event: React.MouseEvent, nextMenu: TeacherCourseMenuState) => {
    event.preventDefault();
    event.stopPropagation();
    setOpenMenu((current) => (
      current?.type === nextMenu.type
        && "courseId" in current
        && current.courseId === nextMenu.courseId
        && current.scope === nextMenu.scope
        ? null
        : nextMenu
    ));
  };

  /** 执行邀请码操作 */
  const runCodeAction = (course: api.Course, action: CourseCodeAction) => {
    setOpenMenu(null);
    setCourseError("");
    if (action === "disable") {
      if (isJoinCodeDisabled(course.joinCode)) {
        return;
      }
      const confirmed = window.confirm(`确认停用「${course.name}」的加课码吗？停用后学生将无法通过当前加课码加入课程。`);
      if (!confirmed) return;
      api.disableCourseJoinCode(course.id)
        .then((res) => updateCourseInList(res.data))
        .catch((err) => setCourseError(getErrorMessage(err, "停用加课码失败")));
      return;
    }
    if (action === "enable") {
      if (!isJoinCodeDisabled(course.joinCode)) {
        return;
      }
      const confirmed = window.confirm(`确认恢复「${course.name}」的加课码吗？恢复后将生成新的加课码。`);
      if (!confirmed) return;
      api.resetCourseJoinCode(course.id)
        .then((res) => updateCourseInList(res.data))
        .catch((err) => setCourseError(getErrorMessage(err, "恢复加课码失败")));
      return;
    }
    const confirmed = window.confirm(`确认重置「${course.name}」的加课码吗？旧加课码将立即失效。`);
    if (!confirmed) return;
    api.resetCourseJoinCode(course.id)
      .then((res) => updateCourseInList(res.data))
      .catch((err) => setCourseError(getErrorMessage(err, "重置加课码失败")));
  };

  /** 执行课程动作 */
  const runSettingsAction = (course: api.Course, action: CourseSettingsAction) => {
    setOpenMenu(null);
    if (action === "结课") {
      const confirmed = window.confirm(`确认结课「${course.name}」吗？结课后该课程将从当前教学课程中移除。`);
      if (!confirmed) return;
      api.closeCourse(course.id)
        .then(() => removeCourseFromList(course.id))
        .catch((err) => setCourseError(getErrorMessage(err, "结课失败")));
      return;
    }
    if (action === "删除") {
      const confirmed = window.confirm(`确认删除「${course.name}」吗？删除后课程将不再显示。`);
      if (!confirmed) return;
      api.deleteCourse(course.id)
        .then(() => removeCourseFromList(course.id))
        .catch((err) => setCourseError(getErrorMessage(err, "删除课程失败")));
      return;
    }
    if (action === "编辑") {
      openEditDialog(course);
      return;
    }
    if (action === "归档") {
      archiveCourse(course).catch((err) => setCourseError(getErrorMessage(err, "归档课程失败")));
      return;
    }
    if (action === "复制成新课程") {
      const confirmed = window.confirm(`确认将「${course.name}」复制成新课程吗？课程内容会复制，成员不会复制。`);
      if (!confirmed) return;
      api.copyCourse(course.id)
        .then((res) => {
          setSearch("");
          setCourseError("");
          addCourseToList(res.data);
        })
        .catch((err) => setCourseError(getErrorMessage(err, "复制课程失败")));
      return;
    }
    if (action === "打包下载") {
      api.downloadCoursePackage(course.id).catch((err) => setCourseError(getErrorMessage(err, "打包下载失败")));
      return;
    }
    setCourseError(`${action}功能暂未开放`);
  };

  return (
    <div className="teacher-dashboard teacher-dashboard-home" onMouseDown={() => setOpenMenu(null)}>
      <div className="td-home-shell">
        <main className="td-home-main">
          <div className="td-home-toolbar">
            <div />
            <div className="td-home-create-menu-wrap" onMouseDown={(event) => event.stopPropagation()}>
              <button
                className="td-home-create-btn"
                type="button"
                aria-haspopup="menu"
                aria-expanded={openMenu?.type === "create"}
                onClick={toggleCreateMenu}
              >
                <span className="td-home-create-plus">+</span>
                创建/加入课程
              </button>
              {openMenu?.type === "create" ? (
                <DropdownMenu className="td-home-create-menu" placement="above">
                  <DropdownItem label="创建课程" onSelect={openCreateDialog} />
                  <DropdownItem label="加入课程" onSelect={openJoinDialog} />
                </DropdownMenu>
              ) : null}
            </div>
          </div>

          {pinnedCourses.length > 0 ? (
            <div className="td-home-pinned-region">
              <div className="td-home-semester-head td-home-pinned-head">
                <h2>置顶课程</h2>
              </div>
              <div className="td-home-cards-grid">
                {pinnedCourses.map((course) => (
                  <TeacherCourseCard
                    key={course.id}
                    course={course}
                    menuScope="pinned"
                    isArchivedView={isArchivedView}
                    openMenu={openMenu}
                    onToggleMenu={toggleCourseMenu}
                    onCodeAction={runCodeAction}
                    onSettingsAction={runSettingsAction}
                    onTogglePin={() => updateCoursePinned(course).catch((err) => setCourseError(getErrorMessage(err, "置顶课程失败")))}
                    onRestore={() => restoreCourse(course).catch((err) => setCourseError(getErrorMessage(err, "恢复课程失败")))}
                  />
                ))}
              </div>
            </div>
          ) : null}

          <div className="td-home-tabs">
            <button className={"td-tab-btn" + (activeTab === "teach" ? " active" : "")} onClick={() => setActiveTab("teach")}>我教的</button>
            <button className={"td-tab-btn" + (activeTab === "assist" ? " active" : "")} onClick={() => setActiveTab("assist")}>我协助的</button>
            <button className={"td-tab-btn" + (activeTab === "learn" ? " active" : "")} onClick={() => setActiveTab("learn")}>我学的</button>
            <div className="td-home-tabs-actions">
              <button
                className="td-home-archive-btn"
                type="button"
                onClick={() => {
                  setArchiveOpen(true);
                  setCourseError("");
                }}
              >
                归档管理
              </button>
              <label className="td-home-search">
                <Search size={16} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={searchPlaceholder}
                />
              </label>
            </div>
          </div>

          {activeTab !== "assist" && (
            <>
              {loadingCourses && !hasTeacherCourses ? (
                <div className="td-home-empty-search">课程加载中...</div>
              ) : courseError ? (
                <div className="td-home-empty-search">{courseError}</div>
              ) : !hasTeacherCourses ? (
                search.trim() ? (
                  <div className="td-home-empty-search">没有找到匹配的课程</div>
                ) : (
                  <CourseEmptyState />
                )
              ) : (
                <section className="td-home-semester-board">
                  {Object.entries(semesterGroups).map(([semester, courses]) => {
                    const expanded = semesters[semester] !== false;
                    return (
                      <div className="td-home-course-section" key={semester}>
                        <div className="td-home-semester-head">
                          <h2>{semester}</h2>
                          <div className="td-home-semester-actions">
                            {!isArchivedView ? (
                              <button
                                className="td-home-text-btn"
                                type="button"
                                onClick={() => api.sortCourses(teacherCourses.map((course) => course.id)).catch(() => {})}
                              >
                                课堂排序
                              </button>
                            ) : null}
                            <button
                              className="td-home-text-btn"
                              type="button"
                              onClick={() => setSemesters({ ...semesters, [semester]: !expanded })}
                            >
                              {expanded ? "收起" : "展开"}
                              <span className={"td-home-caret" + (expanded ? " open" : "")} />
                            </button>
                          </div>
                        </div>

                        {expanded && (
                          <div className="td-home-cards-grid">
                            {courses.map((course) => (
                              <TeacherCourseCard
                                key={course.id}
                                course={course}
                                menuScope="list"
                                isArchivedView={isArchivedView}
                                openMenu={openMenu}
                                onToggleMenu={toggleCourseMenu}
                                onCodeAction={runCodeAction}
                                onSettingsAction={runSettingsAction}
                                onTogglePin={() => updateCoursePinned(course).catch((err) => setCourseError(getErrorMessage(err, "置顶课程失败")))}
                                onRestore={() => restoreCourse(course).catch((err) => setCourseError(getErrorMessage(err, "恢复课程失败")))}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </section>
              )}
            </>
          )}

          {activeTab === "assist" && (
            <CourseEmptyState />
          )}
        </main>

        <aside className="td-home-rail">
          {railItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                if (item.label === "待办") api.getTodos().catch(() => {});
                else if (item.label === "私信") api.getMessages().catch(() => {});
                else if (item.label === "好友") api.getFriends().catch(() => {});
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </aside>
      </div>
      {showAiAssistant ? (
        <AiAssistant pageType="teacher-dashboard" pageData={{ activeTab, search, archiveOpen, courses: teacherCourses.map((course) => course.name) }} />
      ) : null}
      <ArchivedCoursesDialog
        open={archiveOpen}
        courses={archivedCourses}
        tabs={teacherArchiveTabs}
        initialTab="teach"
        fallbackTab="teach"
        onClose={() => setArchiveOpen(false)}
        onRestore={restoreCourse}
      />
      {createOpen ? (
        <CreateCourseDialog
          form={createForm}
          loading={createLoading}
          error={createError}
          onChange={updateCreateForm}
          onClose={closeCreateDialog}
          onSubmit={handleCreateCourse}
        />
      ) : null}
      {editOpen ? (
        <EditCourseDialog
          form={editForm}
          loading={editLoading}
          error={editError}
          onChange={updateEditForm}
          onClose={closeEditDialog}
          onSubmit={handleEditCourse}
        />
      ) : null}
      {joinOpen ? (
        <JoinCourseDialog
          joinCode={joinCode}
          loading={joinLoading}
          error={joinError}
          onChange={handleJoinCodeChange}
          onClose={closeJoinDialog}
          onSubmit={handleJoinSubmit}
        />
      ) : null}
    </div>
  );
}

/** 课程卡片 */
function TeacherCourseCard({
  course,
  menuScope,
  isArchivedView,
  openMenu,
  onToggleMenu,
  onCodeAction,
  onSettingsAction,
  onTogglePin,
  onRestore,
}: {
  course: api.Course;
  menuScope: CourseCardScope;
  isArchivedView: boolean;
  openMenu: TeacherMenuState;
  onToggleMenu: (event: React.MouseEvent, nextMenu: TeacherCourseMenuState) => void;
  onCodeAction: (course: api.Course, action: CourseCodeAction) => void;
  onSettingsAction: (course: api.Course, action: CourseSettingsAction) => void;
  onTogglePin: () => void;
  onRestore: () => void;
}) {
  const courseHref = "/#/teacher-course/" + encodeURIComponent(course.id);
  const codeMenuOpen = openMenu?.type === "code" && openMenu.courseId === course.id && openMenu.scope === menuScope;
  const settingsMenuOpen = !isArchivedView
    && openMenu?.type === "settings"
    && openMenu.courseId === course.id
    && openMenu.scope === menuScope;
  const joinCodeText = isJoinCodeDisabled(course.joinCode) ? "已停用" : course.joinCode;

  return (
    <article className={"td-home-course-card" + (course.isPinned ? " pinned" : "")}>
      <a className="td-card-link-overlay" href={courseHref} aria-label={`打开课程 ${course.name}`} />
      <div className="td-home-card-hero">
        <p>{course.semester}</p>
        <h3>{course.name}</h3>
        <div className="td-home-card-code" onMouseDown={(event) => event.stopPropagation()}>
          <button
            className="td-home-card-code-trigger"
            type="button"
            aria-haspopup="menu"
            aria-expanded={codeMenuOpen}
            onClick={(event) => onToggleMenu(event, { type: "code", courseId: course.id, scope: menuScope })}
          >
            <CourseCodeIcon />
            <span>加课码: {joinCodeText}</span>
            <span className={"td-home-card-code-caret" + (codeMenuOpen ? " open" : "")} />
          </button>
          {codeMenuOpen ? (
            <DropdownMenu className="td-home-code-menu" placement="below">
              {getCourseCodeActions(isJoinCodeDisabled(course.joinCode)).map((action) => (
                <DropdownItem
                  key={action.key}
                  label={action.label}
                  onSelect={() => onCodeAction(course, action.key)}
                />
              ))}
            </DropdownMenu>
          ) : null}
        </div>
      </div>
      <div className="td-home-card-footer">
        <span>{isArchivedView ? "已归档" : `成员 ${course.members}人`}</span>
        <div className="td-home-card-footer-actions" onMouseDown={(event) => event.stopPropagation()}>
          {isArchivedView ? (
            <button className="td-home-pin-btn" type="button" onClick={onRestore}>
              <span>恢复</span>
            </button>
          ) : (
            <>
              <button className="td-home-pin-btn" type="button" onClick={onTogglePin}>
                <span className="td-home-pin-icon" aria-hidden="true" />
                <span>{course.isPinned ? "取消置顶" : "置顶"}</span>
              </button>
              <button
                className="td-home-more-btn"
                type="button"
                aria-label="更多操作"
                aria-haspopup="menu"
                aria-expanded={settingsMenuOpen}
                onClick={(event) => onToggleMenu(event, { type: "settings", courseId: course.id, scope: menuScope })}
              >
                <MoreHorizontal size={18} />
              </button>
              {settingsMenuOpen ? (
                <DropdownMenu className="td-home-settings-menu" placement="above">
                  {courseSettingsActions.map((action) => (
                    <DropdownItem
                      key={action}
                      label={action}
                      onSelect={() => onSettingsAction(course, action)}
                    />
                  ))}
                </DropdownMenu>
              ) : null}
            </>
          )}
        </div>
      </div>
    </article>
  );
}

/** 加课码图标 */
function CourseCodeIcon() {
  return (
    <span className="td-home-code-icon" aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}

/** 下拉菜单 */
function DropdownMenu({
  children,
  className,
  placement,
}: {
  children: React.ReactNode;
  className: string;
  placement: "above" | "below";
}) {
  return (
    <ul className={`td-home-dropdown-menu td-home-dropdown-${placement} ${className}`} role="menu">
      {children}
    </ul>
  );
}

/** 下拉项 */
function DropdownItem({ label, onSelect }: { label: string; onSelect: () => void }) {
  return (
    <li role="none">
      <button type="button" role="menuitem" onClick={onSelect}>
        {label}
      </button>
    </li>
  );
}

/** 创建课程弹窗 */
function CreateCourseDialog({
  form,
  loading,
  error,
  onChange,
  onClose,
  onSubmit,
}: {
  form: CreateCourseForm;
  loading: boolean;
  error: string;
  onChange: <K extends keyof CreateCourseForm>(key: K, value: CreateCourseForm[K]) => void;
  onClose: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  const [activeTab, setActiveTab] = React.useState<"basic" | "registration">("basic");
  const [moreOpen, setMoreOpen] = React.useState(false);
  const [openSelect, setOpenSelect] = React.useState<string | null>(null);
  const [addingQuestion, setAddingQuestion] = React.useState(false);
  const academicYearOptions = React.useMemo(() => getAcademicYearOptions(), []);
  const canSubmit = Boolean(form.name.trim() && form.classInfo.trim() && form.academicYear && form.term);

  const updateTextField = <K extends keyof CreateCourseForm>(key: K) => {
    return (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      onChange(key, event.target.value as CreateCourseForm[K]);
    };
  };

  const confirmQuestion = () => {
    const question = form.draftQuestion.trim();
    if (question) {
      onChange("customQuestions", [...form.customQuestions, question]);
    }
    onChange("draftQuestion", "");
    setAddingQuestion(false);
  };

  const cancelQuestion = () => {
    onChange("draftQuestion", "");
    setAddingQuestion(false);
  };

  const toggleRegistrationField = (fieldLabel: string) => {
    onChange("registrationFields", form.registrationFields.map((field) => (
      field.label === fieldLabel ? { ...field, checked: !field.checked } : field
    )));
  };

  const removeRegistrationField = (fieldLabel: string) => {
    onChange("registrationFields", form.registrationFields.filter((field) => field.label !== fieldLabel));
  };

  const removeCustomQuestion = (question: string) => {
    onChange("customQuestions", form.customQuestions.filter((item) => item !== question));
  };

  return (
    <div className="td-join-backdrop ktp-create-backdrop" role="presentation" onMouseDown={(event) => event.stopPropagation()}>
      <section
        className="td-join-dialog td-create-dialog ktp-create-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="td-create-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="td-join-head">
          <h2 id="td-create-title">创建课程</h2>
          <button className="td-join-close" type="button" aria-label="关闭" onClick={onClose} disabled={loading}>
            <X size={18} />
          </button>
        </div>

        <form className="td-create-form" onSubmit={onSubmit}>
          <div className="ktp-create-tabs" role="tablist" aria-label="创建课程设置">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "basic"}
              className={activeTab === "basic" ? "active" : ""}
              onClick={() => setActiveTab("basic")}
            >
              基本信息（必填）
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "registration"}
              className={activeTab === "registration" ? "active" : ""}
              onClick={() => setActiveTab("registration")}
            >
              报名设置
            </button>
          </div>

          {activeTab === "basic" ? (
            <div className="ktp-create-panel" role="tabpanel" aria-label="基本信息（必填）">
              <label className="ktp-create-field">
                <span><b>*</b>课程名称</span>
                <div className="ktp-create-input-wrap">
                  <input
                    value={form.name}
                    onChange={updateTextField("name")}
                    autoFocus
                    maxLength={50}
                    disabled={loading}
                  />
                  <em>{form.name.length}/50</em>
                </div>
              </label>

              <label className="ktp-create-field">
                <span><b>*</b>教学班级</span>
                <div className="ktp-create-input-wrap">
                  <input
                    value={form.classInfo}
                    onChange={updateTextField("classInfo")}
                    maxLength={30}
                    disabled={loading}
                  />
                  <em>{form.classInfo.length}/30</em>
                </div>
              </label>

              <div className="ktp-create-field">
                <span><b>*</b>选择学年 - 学期</span>
                <div className="ktp-semester-row">
                  <KtpCreateSelect
                    value={form.academicYear}
                    placeholder="请选择学年"
                    options={academicYearOptions.map((year) => ({ value: year, label: year }))}
                    open={openSelect === "academicYear"}
                    disabled={loading}
                    onToggle={() => setOpenSelect(openSelect === "academicYear" ? null : "academicYear")}
                    onSelect={(value) => {
                      onChange("academicYear", value);
                      setOpenSelect(null);
                    }}
                  />
                  <KtpCreateSelect
                    value={form.term}
                    placeholder="请选择学期"
                    options={academicTermOptions.map((term) => ({ value: term, label: term }))}
                    open={openSelect === "term"}
                    disabled={loading}
                    onToggle={() => setOpenSelect(openSelect === "term" ? null : "term")}
                    onSelect={(value) => {
                      onChange("term", value);
                      setOpenSelect(null);
                    }}
                  />
                </div>
              </div>

              <button
                className="ktp-create-more-toggle"
                type="button"
                aria-expanded={moreOpen}
                onClick={() => setMoreOpen((current) => !current)}
              >
                <span>更多信息</span>
                <ChevronDown size={16} />
              </button>

              {moreOpen ? (
                <div className="ktp-more-panel">
                  <div className="ktp-inline-setting">
                    <span>授课模式</span>
                    <div className="ktp-radio-group">
                      {teachingModeOptions.map((option) => (
                        <label className="ktp-radio" key={option.value}>
                          <input
                            type="radio"
                            checked={form.teachingMode === option.value}
                            onChange={() => onChange("teachingMode", option.value)}
                            disabled={loading}
                          />
                          <i />
                          <span>{option.label}</span>
                        </label>
                      ))}
                    </div>
                    <label className="ktp-hours-field">
                      <span>学时数</span>
                      <input
                        value={form.hours}
                        onChange={updateTextField("hours")}
                        placeholder="请输入学时"
                        inputMode="numeric"
                        disabled={loading}
                      />
                    </label>
                  </div>

                  <div className="ktp-course-rich-editor" aria-label="课程介绍编辑器">
                    <h3>课程介绍</h3>
                    <RichAssignmentEditor
                      value={form.introduction}
                      onChange={(value) => onChange("introduction", value)}
                      ariaLabel="课程介绍"
                      placeholder="请输入课程介绍"
                      compact
                    />
                  </div>

                  <label className="ktp-create-field ktp-location-field">
                    <span>授课地点</span>
                    <input
                      value={form.location}
                      onChange={updateTextField("location")}
                      disabled={loading}
                    />
                  </label>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="ktp-create-panel ktp-registration-panel" role="tabpanel" aria-label="报名设置">
              <div className="ktp-registration-head">
                <span>报名设置</span>
                <KtpSwitch
                  checked={form.registrationEnabled}
                  disabled={loading}
                  onChange={(checked) => onChange("registrationEnabled", checked)}
                />
              </div>

              {form.registrationEnabled ? (
                <div className="ktp-registration-body">
                  <div className="ktp-registration-row">
                    <span>审核方式</span>
                    <div className="ktp-radio-group">
                      {auditModeOptions.map((option) => (
                        <label className="ktp-radio" key={option.value}>
                          <input
                            type="radio"
                            checked={form.auditMode === option.value}
                            onChange={() => onChange("auditMode", option.value)}
                            disabled={loading}
                          />
                          <i />
                          <span>{option.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {form.auditMode === "auto" ? (
                    <>
                      <div className="ktp-registration-row">
                        <span>审核后自动加入标签</span>
                        <KtpCreateSelect
                          value={form.autoTag}
                          placeholder="请选择"
                          options={[]}
                          emptyText="无数据"
                          open={openSelect === "autoTag"}
                          disabled={loading}
                          onToggle={() => setOpenSelect(openSelect === "autoTag" ? null : "autoTag")}
                          onSelect={(value) => {
                            onChange("autoTag", value);
                            setOpenSelect(null);
                          }}
                        />
                      </div>
                      <div className="ktp-registration-row">
                        <span>仅允许机构后台已认证账号加入</span>
                        <KtpSwitch
                          checked={form.verifiedOnly}
                          disabled={loading}
                          onChange={(checked) => onChange("verifiedOnly", checked)}
                        />
                      </div>
                    </>
                  ) : null}

                  <div className="ktp-registration-collection">
                    <span>报名信息收集</span>
                    <div className="ktp-collection-list">
                      {form.registrationFields.map((field) => (
                        <div className="ktp-collection-item" key={field.label}>
                          <label className="ktp-field-checkbox">
                            <input
                              type="checkbox"
                              checked={field.checked}
                              onChange={() => toggleRegistrationField(field.label)}
                              disabled={loading}
                            />
                            <span className="ktp-checkbox-fake" aria-hidden="true" />
                            <span>{field.label}</span>
                          </label>
                          <button type="button" onClick={() => removeRegistrationField(field.label)} disabled={loading}>
                            <Trash2 size={13} />
                            <span>删除</span>
                          </button>
                        </div>
                      ))}
                      {form.customQuestions.map((question) => (
                        <div className="ktp-collection-item custom" key={question}>
                          <span className="ktp-checkbox-fake disabled" aria-hidden="true" />
                          <span>{question}</span>
                          <button type="button" onClick={() => removeCustomQuestion(question)} disabled={loading}>
                            <Trash2 size={13} />
                            <span>删除</span>
                          </button>
                        </div>
                      ))}
                    </div>

                    {addingQuestion ? (
                      <div className="ktp-question-row">
                        <span className="ktp-checkbox-fake disabled" aria-hidden="true" />
                        <input
                          value={form.draftQuestion}
                          onChange={updateTextField("draftQuestion")}
                          placeholder="请输入需要收集的信息"
                          disabled={loading}
                        />
                        <button type="button" onClick={cancelQuestion} disabled={loading}>取消</button>
                        <button type="button" onClick={confirmQuestion} disabled={loading}>确定</button>
                      </div>
                    ) : null}

                    <button
                      className="ktp-add-question"
                      type="button"
                      onClick={() => {
                        onChange("draftQuestion", "");
                        setAddingQuestion(true);
                      }}
                      disabled={loading || addingQuestion}
                    >
                      <Plus size={15} />
                      <span>添加问题</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {error ? <div className="td-join-error">{error}</div> : null}

          <button className="ktp-import-package" type="button" disabled={loading}>
            <FileUp size={18} />
            <span>导入mbz格式课程包</span>
          </button>

          <div className="td-join-actions td-create-actions">
            <button className="td-join-cancel" type="button" onClick={onClose} disabled={loading}>取消</button>
            <button className="td-join-submit" type="submit" disabled={loading || !canSubmit}>
              {loading ? "创建中..." : "确定"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

/** 自定义下拉选择器 */
function KtpCreateSelect<T extends string>({
  value,
  placeholder,
  options,
  emptyText,
  open,
  disabled,
  onToggle,
  onSelect,
}: {
  value: T | string;
  placeholder: string;
  options: { value: T; label: string }[];
  emptyText?: string;
  open: boolean;
  disabled?: boolean;
  onToggle: () => void;
  onSelect: (value: T) => void;
}) {
  const selected = options.find((option) => option.value === value);
  const displayValue = selected?.label || value || placeholder;

  return (
    <div className="ktp-create-select">
      <button
        className={!value ? "placeholder" : ""}
        type="button"
        aria-expanded={open}
        disabled={disabled}
        onClick={onToggle}
      >
        <span>{displayValue}</span>
        <ChevronDown size={15} />
      </button>
      {open ? (
        <div className="ktp-select-dropdown" role="listbox">
          {options.length > 0 ? options.map((option) => (
            <button
              type="button"
              role="option"
              aria-selected={option.value === value}
              className={option.value === value ? "selected" : ""}
              key={option.value}
              onClick={() => onSelect(option.value)}
            >
              {option.label}
            </button>
          )) : (
            <div className="ktp-select-empty">{emptyText || "无数据"}</div>
          )}
        </div>
      ) : null}
    </div>
  );
}

/** 开关切换控件 */
function KtpSwitch({
  checked,
  disabled,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      className={`ktp-switch${checked ? " checked" : ""}`}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}

/** 编辑课程弹窗 */
function EditCourseDialog({
  form,
  loading,
  error,
  onChange,
  onClose,
  onSubmit,
}: {
  form: CourseEditForm;
  loading: boolean;
  error: string;
  onChange: <K extends keyof CourseEditForm>(key: K, value: CourseEditForm[K]) => void;
  onClose: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  const [activeTab, setActiveTab] = React.useState<"basic" | "registration">("basic");
  const [openSelect, setOpenSelect] = React.useState<string | null>(null);
  const [addingQuestion, setAddingQuestion] = React.useState(false);
  const academicYearOptions = React.useMemo(() => getAcademicYearOptions(), []);
  const canSubmit = Boolean(form.name.trim() && form.classInfo.trim() && form.academicYear && form.term);

  const updateTextField = <K extends keyof CourseEditForm>(key: K) => {
    return (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      onChange(key, event.target.value as CourseEditForm[K]);
    };
  };

  const toggleRegistrationField = (fieldLabel: string) => {
    onChange("registrationFields", form.registrationFields.map((field) => (
      field.label === fieldLabel ? { ...field, checked: !field.checked } : field
    )));
  };

  const removeRegistrationField = (fieldLabel: string) => {
    onChange("registrationFields", form.registrationFields.filter((field) => field.label !== fieldLabel));
  };

  const confirmQuestion = () => {
    const question = form.draftQuestion.trim();
    if (question) onChange("customQuestions", [...form.customQuestions, question]);
    onChange("draftQuestion", "");
    setAddingQuestion(false);
  };

  const cancelQuestion = () => {
    onChange("draftQuestion", "");
    setAddingQuestion(false);
  };

  const removeCustomQuestion = (question: string) => {
    onChange("customQuestions", form.customQuestions.filter((item) => item !== question));
  };

  return (
    <div className="td-join-backdrop ktp-create-backdrop" role="presentation" onMouseDown={(event) => event.stopPropagation()}>
      <section
        className="td-join-dialog td-create-dialog ktp-create-dialog ktp-edit-course-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="td-edit-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="td-join-head">
          <h2 id="td-edit-title">编辑课程</h2>
          <button className="td-join-close" type="button" aria-label="关闭" onClick={onClose} disabled={loading}>
            <X size={18} />
          </button>
        </div>

        <form className="td-create-form ktp-edit-form" onSubmit={onSubmit}>
          <div className="ktp-create-tabs" role="tablist" aria-label="编辑课程设置">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "basic"}
              className={activeTab === "basic" ? "active" : ""}
              onClick={() => setActiveTab("basic")}
            >
              基本信息（必填）
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "registration"}
              className={activeTab === "registration" ? "active" : ""}
              onClick={() => setActiveTab("registration")}
            >
              报名设置
            </button>
          </div>

          {activeTab === "basic" ? (
            <div className="ktp-create-panel ktp-edit-basic-panel" role="tabpanel" aria-label="基本信息（必填）">
              <h3 className="ktp-edit-section-title">基本信息</h3>
              <label className="ktp-create-field">
                <span><b>*</b>课程名称</span>
                <div className="ktp-create-input-wrap">
                  <input
                    value={form.name}
                    onChange={updateTextField("name")}
                    placeholder="请输入课程名称"
                    autoFocus
                    maxLength={50}
                    disabled={loading}
                  />
                  <em>{form.name.length}/50</em>
                </div>
              </label>

              <label className="ktp-create-field">
                <span><b>*</b>教学班级</span>
                <div className="ktp-create-input-wrap">
                  <input
                    value={form.classInfo}
                    onChange={updateTextField("classInfo")}
                    placeholder="请输入教学班级"
                    maxLength={30}
                    disabled={loading}
                  />
                  <em>{form.classInfo.length}/30</em>
                </div>
              </label>

              <div className="ktp-create-field">
                <span><b>*</b>学年-学期</span>
                <div className="ktp-semester-row">
                  <KtpCreateSelect
                    value={form.academicYear}
                    placeholder="请选择学年"
                    options={academicYearOptions.map((year) => ({ value: year, label: year }))}
                    open={openSelect === "academicYear"}
                    disabled={loading}
                    onToggle={() => setOpenSelect(openSelect === "academicYear" ? null : "academicYear")}
                    onSelect={(value) => {
                      onChange("academicYear", value);
                      setOpenSelect(null);
                    }}
                  />
                  <KtpCreateSelect
                    value={form.term}
                    placeholder="请选择学期"
                    options={academicTermOptions.map((term) => ({ value: term, label: term }))}
                    open={openSelect === "term"}
                    disabled={loading}
                    onToggle={() => setOpenSelect(openSelect === "term" ? null : "term")}
                    onSelect={(value) => {
                      onChange("term", value);
                      setOpenSelect(null);
                    }}
                  />
                </div>
              </div>

              <div className="ktp-create-field">
                <span>授课模式</span>
                <KtpCreateSelect
                  value={form.teachingMode}
                  placeholder="请选择授课模式"
                  options={teachingModeOptions}
                  open={openSelect === "teachingMode"}
                  disabled={loading}
                  onToggle={() => setOpenSelect(openSelect === "teachingMode" ? null : "teachingMode")}
                  onSelect={(value) => {
                    onChange("teachingMode", value);
                    setOpenSelect(null);
                  }}
                />
              </div>

              <label className="ktp-create-field ktp-edit-short-field">
                <span>学时数</span>
                <input
                  value={form.hours}
                  onChange={updateTextField("hours")}
                  placeholder="请输入学时数"
                  inputMode="numeric"
                  disabled={loading}
                />
              </label>

              <label className="ktp-create-field ktp-edit-short-field">
                <span>授课地点</span>
                <input
                  value={form.location}
                  onChange={updateTextField("location")}
                  placeholder="请输入授课地点"
                  disabled={loading}
                />
              </label>

              <div className="ktp-course-rich-editor ktp-edit-rich-editor" aria-label="课程介绍编辑器">
                <h3>课程介绍</h3>
                <RichAssignmentEditor
                  value={form.introduction}
                  onChange={(value) => onChange("introduction", value)}
                  ariaLabel="课程介绍"
                  placeholder="请输入课程介绍"
                  compact
                />
              </div>
            </div>
          ) : (
            <div className="ktp-create-panel ktp-registration-panel ktp-edit-registration-panel" role="tabpanel" aria-label="报名设置">
              <h3 className="ktp-edit-section-title">报名设置</h3>
              <div className="ktp-registration-head">
                <span>报名设置</span>
                <KtpSwitch
                  checked={form.registrationEnabled}
                  disabled={loading}
                  onChange={(checked) => onChange("registrationEnabled", checked)}
                />
              </div>

              {form.registrationEnabled ? (
                <div className="ktp-registration-body">
                  <div className="ktp-registration-row">
                    <span>审核方式</span>
                    <div className="ktp-radio-group">
                      {auditModeOptions.map((option) => (
                        <label className="ktp-radio" key={option.value}>
                          <input
                            type="radio"
                            checked={form.auditMode === option.value}
                            onChange={() => onChange("auditMode", option.value)}
                            disabled={loading}
                          />
                          <i />
                          <span>{option.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {form.auditMode === "auto" ? (
                    <div className="ktp-registration-row">
                      <span>审核后自动加入标签</span>
                      <KtpCreateSelect
                        value={form.autoTag}
                        placeholder="请选择"
                        options={courseTagOptions}
                        open={openSelect === "autoTag"}
                        disabled={loading}
                        onToggle={() => setOpenSelect(openSelect === "autoTag" ? null : "autoTag")}
                        onSelect={(value) => {
                          onChange("autoTag", value);
                          setOpenSelect(null);
                        }}
                      />
                    </div>
                  ) : null}

                  <div className="ktp-registration-row">
                    <span>仅允许机构后台已认证账号加入</span>
                    <KtpSwitch
                      checked={form.verifiedOnly}
                      disabled={loading}
                      onChange={(checked) => onChange("verifiedOnly", checked)}
                    />
                  </div>

                  <div className="ktp-registration-collection">
                    <span>报名信息收集</span>
                    <div className="ktp-collection-list">
                      {form.registrationFields.map((field) => (
                        <div className="ktp-collection-item" key={field.label}>
                          <label className="ktp-field-checkbox">
                            <input
                              type="checkbox"
                              checked={field.checked}
                              onChange={() => toggleRegistrationField(field.label)}
                              disabled={loading}
                            />
                            <span className="ktp-checkbox-fake" aria-hidden="true" />
                            <span>{field.label}</span>
                          </label>
                          <button type="button" onClick={() => removeRegistrationField(field.label)} disabled={loading}>
                            <Trash2 size={13} />
                            <span>删除</span>
                          </button>
                        </div>
                      ))}
                      {form.customQuestions.map((question) => (
                        <div className="ktp-collection-item custom" key={question}>
                          <span className="ktp-checkbox-fake disabled" aria-hidden="true" />
                          <span>{question}</span>
                          <button type="button" onClick={() => removeCustomQuestion(question)} disabled={loading}>
                            <Trash2 size={13} />
                            <span>删除</span>
                          </button>
                        </div>
                      ))}
                    </div>

                    {addingQuestion ? (
                      <div className="ktp-question-row">
                        <span className="ktp-checkbox-fake disabled" aria-hidden="true" />
                        <input
                          value={form.draftQuestion}
                          onChange={updateTextField("draftQuestion")}
                          placeholder="请输入需要收集的信息"
                          disabled={loading}
                        />
                        <button type="button" onClick={cancelQuestion} disabled={loading}>取消</button>
                        <button type="button" onClick={confirmQuestion} disabled={loading}>确定</button>
                      </div>
                    ) : null}

                    <button
                      className="ktp-add-question"
                      type="button"
                      onClick={() => {
                        onChange("draftQuestion", "");
                        setAddingQuestion(true);
                      }}
                      disabled={loading || addingQuestion}
                    >
                      <Plus size={15} />
                      <span>添加问题</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {error ? <div className="td-join-error">{error}</div> : null}

          <div className="td-join-actions td-create-actions">
            <button className="td-join-cancel" type="button" onClick={onClose} disabled={loading}>取消</button>
            <button className="td-join-submit" type="submit" disabled={loading || !canSubmit}>
              {loading ? "保存中..." : "保存"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

/** 加入课程弹窗 */
function JoinCourseDialog({
  joinCode,
  loading,
  error,
  onChange,
  onClose,
  onSubmit,
}: {
  joinCode: string;
  loading: boolean;
  error: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onClose: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="td-join-backdrop td-student-join-backdrop" role="presentation" onMouseDown={(event) => event.stopPropagation()}>
      <section
        className="td-join-dialog td-student-join-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="td-teacher-join-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="td-join-head">
          <h2 id="td-teacher-join-title">加入课程</h2>
          <button className="td-join-close" type="button" aria-label="关闭" onClick={onClose} disabled={loading}>
            <X size={32} />
          </button>
        </div>

        <form className="td-join-form td-student-join-form" onSubmit={onSubmit}>
          <div className="td-student-join-field">
            <label htmlFor="td-teacher-join-code">
              <span>*</span>
              加课码
            </label>
            <div>
              <input
                id="td-teacher-join-code"
                value={joinCode}
                onChange={onChange}
                placeholder="请输入课程加课码"
                maxLength={6}
                disabled={loading}
              />
              {error ? <div className="td-join-error td-student-join-error">{error}</div> : null}
            </div>
          </div>

          <div className="td-join-actions td-student-join-actions">
            <button className="td-join-cancel" type="button" onClick={onClose} disabled={loading}>取消</button>
            <button className="td-join-submit" type="submit" disabled={loading}>
              {loading ? "确认中..." : "确认"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

/** 判断加课码停用 */
function isJoinCodeDisabled(joinCode: string) {
  return joinCode.startsWith("~");
}
