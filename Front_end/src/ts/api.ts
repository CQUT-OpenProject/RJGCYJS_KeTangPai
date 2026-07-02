/** API 层 — 后端接口类型定义与请求封装（认证、课程、作业、资料、话题等） */

// ===================== 通用类型 =====================

// 后端返回结果通用接口
export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

// 后端返回页面通用接口
export interface PageResponse<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// ===================== 实体类型 =====================

// 用户接口
export interface User {
  id: string;
  account?: string;
  name: string;
  role: "teacher" | "student";
  avatar: string;
  school: string;
  phone: string;
  email: string;
}

// 课程接口，基础接口，用于主页课程卡片展示
export interface Course {
  id: string;
  name: string;
  classInfo: string;
  joinCode: string;
  instructor: string;
  instructorId: string;
  semester: string;
  type: "mixed" | "student" | "teacher";
  memberRole?: "teacher" | "student" | "assistant";
  status: "active" | "archived" | "closed";
  members: number;
  isPinned: boolean;
}

// 课程的进阶接口，包含了课程描述和活动安排
export interface CourseDetail extends Course {
  description: string;
  schedule: string;
}

export interface Activity {
  id: string;
  courseId: string;
  chapterId?: string | null;
  title: string;
  type: "courseware" | "homework" | "material" | "interaction" | "topic";
  content: string;
  order: number;
  createdAt: string;
  deadline?: string;
  dueAt?: string;
  endTime?: string;
  status?: string;
  assignmentType?: string;
  totalScore?: number;
  gradedCount?: number;
  ungradedCount?: number;
  unsubmittedCount?: number;
}

export interface MaterialContent {
  source?: "file" | "link" | "folder" | string;
  category?: "learning" | "mooc" | "screen" | "live" | string;
  url?: string;
  fileName?: string;
  storedName?: string;
  contentType?: string;
  sizeBytes?: number;
  fileKind?: string;
  downloadUrl?: string;
  previewUrl?: string;
  stage?: string;
  materialType?: string;
  copyright?: string;
  studyRecords?: Record<string, { status?: "learning" | "completed" | string; updatedAt?: string; completedAt?: string }>;
}

export type HomeworkSubmissionStatus = "submitted" | "reviewed" | "unreviewed" | "unsubmitted" | "returned" | "late";

export interface HomeworkAttachment {
  id: string;
  fileName: string;
  contentType?: string;
  sizeBytes?: number;
  fileKind: "pdf" | "doc" | "docx" | "zip" | "other" | string;
  previewable: boolean;
  downloadable: boolean;
  previewUrl?: string;
  downloadUrl: string;
  createdAt?: string;
}

export interface HomeworkSubmission {
  id: string;
  homeworkId: string;
  studentId: string;
  studentName: string;
  studentNo?: string;
  avatar?: string;
  tag?: string;
  groupName?: string;
  submittedAt?: string;
  status: HomeworkSubmissionStatus | string;
  similarity?: number | string;
  wordCount?: number;
  reviewCount?: number;
  score?: number | null;
  totalScore?: number;
  objectiveScore?: number | null;
  subjectiveScore?: number | null;
  duration?: string;
  screenSwitchCount?: number;
  canReview?: boolean;
  aiReviewed?: boolean;
  returnedAt?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  message?: string;
  feedback?: string;
  attachments?: HomeworkAttachment[];
}

export interface HomeworkDetailStats {
  total?: number;
  reviewed?: number;
  unreviewed?: number;
  unsubmitted?: number;
  submitted?: number;
}

export interface HomeworkDetail {
  course: CourseDetail;
  activity: Activity;
  stats?: HomeworkDetailStats;
  submissions: HomeworkSubmission[];
  mySubmission?: HomeworkSubmission | null;
  assignmentAttachments?: HomeworkAttachment[];
}

export interface TopicComment {
  id: string;
  userId: string;
  userName: string;
  content: string;
  realName: boolean;
  createdAt: string;
}

export interface TopicDetail {
  course: CourseDetail;
  activity: Activity;
  comments: TopicComment[];
}

export interface Chapter {
  id: string;
  courseId: string;
  title: string;
  order: number;
  createdAt: string;
}

export interface Notification {
  id: string;
  title: string;
  content: string;
  type: "system" | "course" | "assignment" | "announcement";
  isRead: boolean;
  createdAt: string;
}

export interface Grade {
  id: string;
  courseId: string;
  studentName: string;
  type: "homework" | "exam" | "interaction" | "final";
  score: number;
  total: number;
}

export interface Member {
  id: string;
  name: string;
  role: "teacher" | "assistant" | "student";
  avatar?: string;
  joinedAt?: string;
  account?: string;
  studentNo?: string;
  tag?: string;
  groupName?: string;
}

export interface Todo {
  id: string;
  title: string;
  type: string;
  deadline: string;
  status: "pending" | "completed";
}

export interface Message {
  id: string;
  senderName: string;
  senderAvatar: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

export interface Friend {
  id: string;
  name: string;
  avatar: string;
  online: boolean;
}

export interface NewsItem {
  id: string;
  title: string;
  content: string;
  imageUrl: string;
  date: string;
}

export interface AttendanceRecord {
  id: string;
  courseId: string;
  studentName: string;
  date: string;
  status: "present" | "absent" | "late" | "excused";
  method: "qrcode" | "code" | "gps";
}

export interface AnalyticsData {
  courseId: string;
  totalStudents: number;
  averageScore: number;
  participationRate: number;
  masteryLevels: { topic: string; level: number }[];
}

export interface KnowledgeGraph {
  courseId: string;
  nodes: { id: string; label: string; mastery: number }[];
  edges: { source: string; target: string; relation: string }[];
}

// ===================== 请求参数类型 =====================

export interface LoginParams {
  loginType: "account" | "sms" | "wechat";
  account?: string;
  password?: string;
  phone?: string;
  code?: string;
  captchaId?: string;
  captchaCode?: string;
}

export interface RegisterParams {
  account: string;
  password: string;
  role: "teacher" | "student";
  name: string;
  school: string;
  code?: string;
  captchaId: string;
  captchaCode: string;
}

export interface UpdateProfileParams {
  name: string;
  school?: string;
  avatar?: string;
}

export interface ChangePhoneParams {
  phone: string;
  captchaId: string;
  captchaCode: string;
  currentPassword?: string;
}

export interface ChangePasswordParams {
  currentPassword: string;
  newPassword: string;
}

export interface SmsSendResult {
  expireIn: number;
  debugCode?: string;
}

export interface ImageCaptchaResult {
  captchaId: string;
  imageBase64: string;
  expireIn: number;
}

export interface CreateCourseParams {
  name: string;
  classInfo: string;
  semester: string;
  type: "mixed" | "student" | "teacher";
  description?: string;
}

export type UpdateCourseParams = Partial<Pick<Course, "name" | "classInfo" | "semester" | "type" | "status">> & {
  description?: string;
  schedule?: string;
};

export interface JoinCourseParams {
  joinCode: string;
}

export interface CourseListParams {
  page?: number;
  pageSize?: number;
  search?: string;
}

export interface AddHomeworkContentParams {
  chapterId?: string;
  title: string;
  type: Activity["type"];
  content?: string;
  deadline?: string;
  assignmentType?: string;
  totalScore?: number;
  status?: string;
}

export interface AddMaterialLinkParams {
  chapterId?: string;
  title: string;
  url: string;
  stage?: string;
  materialType?: string;
  copyright?: string;
  category?: string;
  publish?: boolean;
}

export interface UploadMaterialParams {
  file: File;
  title?: string;
  chapterId?: string;
  stage?: string;
  materialType?: string;
  copyright?: string;
  category?: string;
  publish?: boolean;
}

export interface SubmitHomeworkParams {
  message?: string;
  attachmentIds?: string[];
}

export interface ReviewHomeworkParams {
  score?: number;
  totalScore?: number;
  feedback?: string;
}

export interface AddTopicCommentParams {
  content: string;
  realName?: boolean;
}

export interface ReturnHomeworkParams {
  feedback?: string;
}

// ===================== 请求工具 =====================

const API_SUCCESS_CODE = 200;
const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL || "/api/v1");
const AUTH_TOKEN_KEY = "xinke.auth.token";
const AUTH_USER_KEY = "xinke.auth.user";
const LOGIN_URL = "/#/login";

type AuthSession = {
  token: string;
  user: User;
};

type ApiRequestInit = RequestInit & {
  auth?: boolean;
};

/** API请求异常 */
export class ApiRequestError extends Error {
  code: number;
  status: number;
  data: unknown;

  /** 组装错误信息 */
  constructor(message: string, code: number, status: number, data: unknown = null) {
    super(message);
    this.name = "ApiRequestError";
    this.code = code;
    this.status = status;
    this.data = data;
  }
}

// 规范API基址
function normalizeApiBaseUrl(baseUrl: string) {
  const trimmed = baseUrl.trim();
  if (!trimmed || trimmed === "/") return "";
  return trimmed.replace(/\/+$/, "");
}

// 拼接请求地址
function buildApiUrl(path: string) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

// 拼装查询参数
function buildQueryString(params?: CourseListParams) {
  if (!params) return "";
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

// 读取本地存储
function getLocalStorage() {
  return typeof window === "undefined" ? null : window.localStorage;
}

// 读取会话存储
function getSessionStorage() {
  return typeof window === "undefined" ? null : window.sessionStorage;
}

// 读取登录token
export function getAuthToken() {
  return getLocalStorage()?.getItem(AUTH_TOKEN_KEY) || getSessionStorage()?.getItem(AUTH_TOKEN_KEY) || "";
}

// 读取用户信息
export function getAuthUser() {
  const raw = getLocalStorage()?.getItem(AUTH_USER_KEY) || getSessionStorage()?.getItem(AUTH_USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

// 保存登录会话
export function setAuthSession(session: AuthSession, remember: boolean) {
  clearAuthSession();
  const storage = remember ? getLocalStorage() : getSessionStorage();
  storage?.setItem(AUTH_TOKEN_KEY, session.token);
  storage?.setItem(AUTH_USER_KEY, JSON.stringify(session.user));
}

// 更新缓存用户
export function updateAuthUser(user: User) {
  const serializedUser = JSON.stringify(user);
  const localStorage = getLocalStorage();
  const sessionStorage = getSessionStorage();

  if (localStorage?.getItem(AUTH_TOKEN_KEY)) {
    localStorage.setItem(AUTH_USER_KEY, serializedUser);
  }

  if (sessionStorage?.getItem(AUTH_TOKEN_KEY)) {
    sessionStorage.setItem(AUTH_USER_KEY, serializedUser);
  }
}

// 清理登录会话
export function clearAuthSession() {
  getLocalStorage()?.removeItem(AUTH_TOKEN_KEY);
  getLocalStorage()?.removeItem(AUTH_USER_KEY);
  getSessionStorage()?.removeItem(AUTH_TOKEN_KEY);
  getSessionStorage()?.removeItem(AUTH_USER_KEY);
}

// 跳转登录页
export function redirectToLogin() {
  if (typeof window === "undefined") return;
  if (window.location.pathname === "/login") return;
  if (window.location.pathname === "/" && window.location.hash === "#/login") return;
  window.location.replace(LOGIN_URL);
}

// 处理未授权
function handleUnauthorized() {
  clearAuthSession();
  redirectToLogin();
}

// 构建JSON体
function createJsonBody(body: unknown) {
  return JSON.stringify(body);
}

// 发起API请求
async function request<T>(path: string, init: ApiRequestInit = {}): Promise<ApiResponse<T>> {
  const { auth = true, headers: initHeaders, ...requestInit } = init;
  const headers = new Headers(initHeaders);

  if (requestInit.body && !(requestInit.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (auth && !headers.has("Authorization")) {
    const token = getAuthToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(buildApiUrl(path), {
    ...requestInit,
    headers,
  });

  const text = await response.text();
  const payload = text ? JSON.parse(text) as Partial<ApiResponse<T>> : null;

  if (!response.ok) {
    if (auth && response.status === 401) handleUnauthorized();
    throw new ApiRequestError(response.statusText || "请求失败", response.status, response.status, payload);
  }

  if (!payload || typeof payload.code !== "number") {
    return { code: response.status, message: response.statusText || "success", data: undefined as T };
  }

  if (payload.code !== API_SUCCESS_CODE) {
    if (auth && payload.code === 401) handleUnauthorized();
    throw new ApiRequestError(payload.message || "请求失败", payload.code, response.status, payload.data);
  }

  return payload as ApiResponse<T>;
}

async function requestBlob(path: string, init: ApiRequestInit = {}): Promise<Blob> {
  const { auth = true, headers: initHeaders, ...requestInit } = init;
  const headers = new Headers(initHeaders);

  if (auth && !headers.has("Authorization")) {
    const token = getAuthToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(buildApiUrl(path), {
    ...requestInit,
    headers,
  });
  const contentType = response.headers.get("Content-Type") || "";

  if (contentType.includes("application/json")) {
    const payload = await response.json().catch(() => null) as Partial<ApiResponse<unknown>> | null;
    const message = payload?.message || response.statusText || "文件请求失败";
    if (auth && (response.status === 401 || payload?.code === 401)) handleUnauthorized();
    throw new ApiRequestError(message, payload?.code || response.status, response.status, payload?.data ?? payload);
  }

  if (!response.ok) {
    if (auth && response.status === 401) handleUnauthorized();
    throw new ApiRequestError(response.statusText || "文件请求失败", response.status, response.status, null);
  }

  return response.blob();
}

async function requestText(path: string, init: ApiRequestInit = {}): Promise<string> {
  const { auth = true, headers: initHeaders, ...requestInit } = init;
  const headers = new Headers(initHeaders);

  if (auth && !headers.has("Authorization")) {
    const token = getAuthToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(buildApiUrl(path), {
    ...requestInit,
    headers,
  });
  const contentType = response.headers.get("Content-Type") || "";

  if (contentType.includes("application/json")) {
    const payload = await response.json().catch(() => null) as Partial<ApiResponse<unknown>> | null;
    const message = payload?.message || response.statusText || "文件请求失败";
    if (auth && (response.status === 401 || payload?.code === 401)) handleUnauthorized();
    throw new ApiRequestError(message, payload?.code || response.status, response.status, payload?.data ?? payload);
  }

  if (!response.ok) {
    if (auth && response.status === 401) handleUnauthorized();
    throw new ApiRequestError(response.statusText || "文件请求失败", response.status, response.status, null);
  }

  return response.text();
}

// TODO占位抛错
const TODO = (name: string): never => {
  throw new Error(`API_NOT_IMPLEMENTED: ${name}`);
};

// ---------- 认证模块 ----------

// 登录
export async function login(params: LoginParams): Promise<ApiResponse<{ token: string; user: User }>> {
  return request("/auth/login", {
    method: "POST",
    body: createJsonBody(params),
    auth: false,
  });
}

// 注册
export async function register(params: RegisterParams): Promise<ApiResponse<{ success: boolean }>> {
  return request("/auth/register", {
    method: "POST",
    body: createJsonBody(params),
    auth: false,
  });
}

// 发送验证码
export async function sendSms(phone: string, type: "login" | "register" | "reset"): Promise<ApiResponse<SmsSendResult>> {
  return request("/auth/sms/send", {
    method: "POST",
    body: createJsonBody({ phone, type }),
    auth: false,
  });
}

// 获取图形验证码
export async function getImageCaptcha(): Promise<ApiResponse<ImageCaptchaResult>> {
  return request("/auth/captcha/image", {
    method: "GET",
    auth: false,
  });
}

// 退出登录
export async function logout(): Promise<ApiResponse<{ success: boolean }>> {
  try {
    return await request("/auth/logout", { method: "POST" });
  } finally {
    clearAuthSession();
  }
}

// 读取个人资料
export async function getProfile(): Promise<ApiResponse<User>> {
  return request("/auth/profile");
}

// 更新个人资料
export async function updateProfile(params: UpdateProfileParams): Promise<ApiResponse<User>> {
  return request("/auth/profile", {
    method: "PUT",
    body: createJsonBody(params),
  });
}

// 修改手机号
export async function changePhone(params: ChangePhoneParams): Promise<ApiResponse<User>> {
  return request("/auth/phone", {
    method: "PUT",
    body: createJsonBody(params),
  });
}

// 解绑手机号
export async function unbindPhone(): Promise<ApiResponse<User>> {
  return request("/auth/phone", {
    method: "DELETE",
  });
}

// 修改密码
export async function changePassword(params: ChangePasswordParams): Promise<ApiResponse<{ success: boolean }>> {
  return request("/auth/password", {
    method: "PUT",
    body: createJsonBody(params),
  });
}

// 重置密码
export async function resetPassword(account: string, code: string, newPassword: string): Promise<ApiResponse<{ success: boolean }>> {
  return request("/auth/password/reset", {
    method: "POST",
    body: createJsonBody({ account, code, newPassword }),
    auth: false,
  });
}

// ---------- 课程模块 ----------

// 创建课程
export async function createCourse(params: CreateCourseParams): Promise<ApiResponse<Course>> {
  return request("/courses/create", {
    method: "POST",
    body: createJsonBody(params),
  });
}

// 加入课程
export async function joinCourse(params: JoinCourseParams): Promise<ApiResponse<{ course: Course; role: string }>> {
  return request("/courses/join", {
    method: "POST",
    body: createJsonBody(params),
  });
}

// 查询教学课程
export async function getTeachingCourses(params?: CourseListParams): Promise<ApiResponse<PageResponse<Course>>> {
  return request(`/courses/teaching${buildQueryString(params)}`);
}

// 查询学习课程
export async function getLearningCourses(params?: CourseListParams): Promise<ApiResponse<PageResponse<Course>>> {
  return request(`/courses/learning${buildQueryString(params)}`);
}

// 查询协助课程
export async function getAssistingCourses(params?: CourseListParams): Promise<ApiResponse<PageResponse<Course>>> {
  return request(`/courses/assisting${buildQueryString(params)}`);
}

// 查询收藏课程
export async function getPinnedCourses(params?: CourseListParams): Promise<ApiResponse<PageResponse<Course>>> {
  return request(`/courses/pinned${buildQueryString(params)}`);
}

// 查询归档课程
export async function getArchivedCourses(params?: CourseListParams): Promise<ApiResponse<PageResponse<Course>>> {
  return request(`/courses/archived${buildQueryString(params)}`);
}

// 查询课程详情
export async function getCourseDetail(courseId: string): Promise<ApiResponse<CourseDetail>> {
  return request(`/courses/${encodeURIComponent(courseId)}`);
}

// 更新课程
export async function updateCourse(courseId: string, data: UpdateCourseParams): Promise<ApiResponse<Course>> {
  return request(`/courses/${encodeURIComponent(courseId)}`, {
    method: "PUT",
    body: createJsonBody(data),
  });
}

// 禁用加入码
export async function disableCourseJoinCode(courseId: string): Promise<ApiResponse<Course>> {
  return request(`/courses/${encodeURIComponent(courseId)}/join-code/disable`, {
    method: "PUT",
  });
}

// 重置加入码
export async function resetCourseJoinCode(courseId: string): Promise<ApiResponse<Course>> {
  return request(`/courses/${encodeURIComponent(courseId)}/join-code/reset`, {
    method: "PUT",
  });
}

// 切换课程置顶
export async function togglePin(courseId: string, pinned: boolean): Promise<ApiResponse<{ success: boolean }>> {
  return request(`/courses/${encodeURIComponent(courseId)}/pin`, {
    method: "PUT",
    body: createJsonBody({ pinned }),
  });
}

// 关闭课程
export async function closeCourse(courseId: string): Promise<ApiResponse<{ success: boolean }>> {
  return request(`/courses/${encodeURIComponent(courseId)}/close`, {
    method: "PUT",
  });
}

// 归档课程
export async function archiveCourse(courseId: string): Promise<ApiResponse<{ success: boolean }>> {
  return request(`/courses/${encodeURIComponent(courseId)}/archive`, {
    method: "PUT",
  });
}

// 恢复归档课程
export async function restoreCourse(courseId: string): Promise<ApiResponse<{ success: boolean }>> {
  return request(`/courses/${encodeURIComponent(courseId)}/restore`, {
    method: "PUT",
  });
}

// 当前用户退出课程
export async function leaveCourse(courseId: string): Promise<ApiResponse<{ success: boolean }>> {
  return request(`/courses/${encodeURIComponent(courseId)}/members/me`, {
    method: "DELETE",
  });
}

// 删除课程
export async function deleteCourse(courseId: string): Promise<ApiResponse<{ success: boolean }>> {
  return request(`/courses/${encodeURIComponent(courseId)}`, {
    method: "DELETE",
  });
}

// 复制课程
export async function copyCourse(courseId: string): Promise<ApiResponse<Course>> {
  return request(`/courses/${encodeURIComponent(courseId)}/copy`, {
    method: "POST",
  });
}

// 获取课程成员
export async function getCourseMembers(courseId: string): Promise<ApiResponse<Member[]>> {
  return request(`/courses/${encodeURIComponent(courseId)}/members`);
}

// 课程排序
export async function sortCourses(courseIds: string[]): Promise<ApiResponse<{ success: boolean }>> {
  return request("/courses/sort", {
    method: "PUT",
    body: createJsonBody({ courseIds }),
  });
}

// 获取课程活动
export async function getCourseActivities(courseId: string): Promise<ApiResponse<Activity[]>> {
  return request(`/courses/${encodeURIComponent(courseId)}/activities`);
}

// 查询作业详情
export async function getHomeworkDetail(courseId: string, homeworkId: string): Promise<ApiResponse<HomeworkDetail>> {
  return request(`/courses/${encodeURIComponent(courseId)}/homeworks/${encodeURIComponent(homeworkId)}`);
}

export async function uploadHomeworkAttachment(courseId: string, homeworkId: string, file: File): Promise<ApiResponse<HomeworkAttachment>> {
  const formData = new FormData();
  formData.set("file", file);
  return request(`/courses/${encodeURIComponent(courseId)}/homeworks/${encodeURIComponent(homeworkId)}/submissions/attachments`, {
    method: "POST",
    body: formData,
  });
}

export async function uploadHomeworkContentAttachment(courseId: string, homeworkId: string, file: File): Promise<ApiResponse<HomeworkAttachment>> {
  const formData = new FormData();
  formData.set("file", file);
  return request(`/courses/${encodeURIComponent(courseId)}/homeworks/${encodeURIComponent(homeworkId)}/attachments`, {
    method: "POST",
    body: formData,
  });
}

// 删除作业（仅教师）
export async function deleteHomework(courseId: string, homeworkId: string): Promise<ApiResponse<{ success: boolean }>> {
  return request(`/courses/${encodeURIComponent(courseId)}/homeworks/${encodeURIComponent(homeworkId)}`, {
    method: "DELETE",
  });
}

export async function submitHomework(courseId: string, homeworkId: string, params: SubmitHomeworkParams): Promise<ApiResponse<HomeworkSubmission>> {
  return request(`/courses/${encodeURIComponent(courseId)}/homeworks/${encodeURIComponent(homeworkId)}/submissions/me`, {
    method: "POST",
    body: createJsonBody(params),
  });
}

export async function reviewHomeworkSubmission(
  courseId: string,
  homeworkId: string,
  submissionId: string,
  params: ReviewHomeworkParams,
): Promise<ApiResponse<HomeworkSubmission>> {
  return request(`/courses/${encodeURIComponent(courseId)}/homeworks/${encodeURIComponent(homeworkId)}/submissions/${encodeURIComponent(submissionId)}/review`, {
    method: "PUT",
    body: createJsonBody(params),
  });
}

export async function returnHomeworkSubmission(
  courseId: string,
  homeworkId: string,
  submissionId: string,
  params: ReturnHomeworkParams,
): Promise<ApiResponse<HomeworkSubmission>> {
  return request(`/courses/${encodeURIComponent(courseId)}/homeworks/${encodeURIComponent(homeworkId)}/submissions/${encodeURIComponent(submissionId)}/return`, {
    method: "PUT",
    body: createJsonBody(params),
  });
}

export async function getHomeworkAttachmentBlob(path: string): Promise<Blob> {
  return requestBlob(path);
}

export async function getHomeworkAttachmentText(path: string): Promise<string> {
  return requestText(path);
}

export async function getTopicDetail(courseId: string, topicId: string): Promise<ApiResponse<TopicDetail>> {
  return request(`/courses/${encodeURIComponent(courseId)}/topics/${encodeURIComponent(topicId)}`);
}

export async function getTopicComments(courseId: string, topicId: string): Promise<ApiResponse<TopicComment[]>> {
  return request(`/courses/${encodeURIComponent(courseId)}/topics/${encodeURIComponent(topicId)}/comments`);
}

export async function addTopicComment(courseId: string, topicId: string, params: AddTopicCommentParams): Promise<ApiResponse<TopicComment>> {
  return request(`/courses/${encodeURIComponent(courseId)}/topics/${encodeURIComponent(topicId)}/comments`, {
    method: "POST",
    body: createJsonBody(params),
  });
}

// 查询课程章节
export async function getCourseChapters(courseId: string): Promise<ApiResponse<Chapter[]>> {
  return request(`/courses/${encodeURIComponent(courseId)}/chapters`);
}

// 新增章节
export async function addChapter(courseId: string, title: string): Promise<ApiResponse<{ id: string }>> {
  return request(`/courses/${encodeURIComponent(courseId)}/chapters`, {
    method: "POST",
    body: createJsonBody({ title }),
  });
}

// 新增课程内容
export async function addContent(courseId: string, chapterId: string, title: string, type: Activity["type"], content?: string): Promise<ApiResponse<{ id: string }>>;
export async function addContent(courseId: string, params: AddHomeworkContentParams): Promise<ApiResponse<{ id: string }>>;
export async function addContent(
  courseId: string,
  chapterIdOrParams: string | AddHomeworkContentParams,
  title?: string,
  type?: Activity["type"],
  content?: string,
): Promise<ApiResponse<{ id: string }>> {
  const payload = typeof chapterIdOrParams === "string"
    ? { chapterId: chapterIdOrParams, title, type, content }
    : chapterIdOrParams;
  return request(`/courses/${encodeURIComponent(courseId)}/contents`, {
    method: "POST",
    body: createJsonBody(payload),
  });
}

export async function addMaterialLink(courseId: string, params: AddMaterialLinkParams): Promise<ApiResponse<{ id: string }>> {
  return request(`/courses/${encodeURIComponent(courseId)}/materials/link`, {
    method: "POST",
    body: createJsonBody(params),
  });
}

export async function uploadMaterial(courseId: string, params: UploadMaterialParams): Promise<ApiResponse<{ id: string }>> {
  const formData = new FormData();
  formData.set("file", params.file);
  if (params.title) formData.set("title", params.title);
  if (params.chapterId) formData.set("chapterId", params.chapterId);
  if (params.stage) formData.set("stage", params.stage);
  if (params.materialType) formData.set("materialType", params.materialType);
  if (params.copyright) formData.set("copyright", params.copyright);
  if (params.category) formData.set("category", params.category);
  if (params.publish !== undefined) formData.set("publish", String(params.publish));
  return request(`/courses/${encodeURIComponent(courseId)}/materials/upload`, {
    method: "POST",
    body: formData,
  });
}

export async function setMaterialPublished(courseId: string, activityId: string, published: boolean): Promise<ApiResponse<{ success: boolean }>> {
  return request(`/courses/${encodeURIComponent(courseId)}/materials/${encodeURIComponent(activityId)}/publish?published=${String(published)}`, {
    method: "PUT",
  });
}

export async function deleteMaterial(courseId: string, activityId: string): Promise<ApiResponse<{ success: boolean }>> {
  return request(`/courses/${encodeURIComponent(courseId)}/materials/${encodeURIComponent(activityId)}`, {
    method: "DELETE",
  });
}

export async function sortMaterials(courseId: string, activityIds: string[]): Promise<ApiResponse<{ success: boolean }>> {
  return request(`/courses/${encodeURIComponent(courseId)}/materials/order`, {
    method: "PUT",
    body: createJsonBody({ activityIds }),
  });
}

export async function markMaterialStudy(courseId: string, activityId: string, status: "learning" | "completed"): Promise<ApiResponse<{ success: boolean }>> {
  return request(`/courses/${encodeURIComponent(courseId)}/materials/${encodeURIComponent(activityId)}/study?status=${encodeURIComponent(status)}`, {
    method: "POST",
  });
}

export async function getMaterialComments(courseId: string, activityId: string): Promise<ApiResponse<TopicComment[]>> {
  return request(`/courses/${encodeURIComponent(courseId)}/materials/${encodeURIComponent(activityId)}/comments`);
}

export async function addMaterialComment(courseId: string, activityId: string, params: AddTopicCommentParams): Promise<ApiResponse<TopicComment>> {
  return request(`/courses/${encodeURIComponent(courseId)}/materials/${encodeURIComponent(activityId)}/comments`, {
    method: "POST",
    body: createJsonBody(params),
  });
}

export async function getMaterialFileBlob(courseId: string, activityId: string, inline = false): Promise<Blob> {
  return requestBlob(`/courses/${encodeURIComponent(courseId)}/materials/${encodeURIComponent(activityId)}/file?inline=${String(inline)}`);
}

// 获取课程日历
export async function getCourseCalendar(courseId: string): Promise<ApiResponse<{ date: string; title: string }[]>> {
  return request(`/courses/${encodeURIComponent(courseId)}/calendar`);
}

// 下载课程包
export async function downloadCoursePackage(courseId: string): Promise<ApiResponse<{ downloadUrl: string }>> {
  return request(`/courses/${encodeURIComponent(courseId)}/package`, {
    method: "POST",
  });
}

// ---------- 课堂互动模块 ----------

// 开启课堂
export async function startClass(courseId: string): Promise<ApiResponse<{ classroomId: string; startTime: string }>> {
  return TODO("startClass");
}

// 提交签到
export async function takeAttendance(courseId: string, method: "qrcode" | "code" | "gps"): Promise<ApiResponse<{ attendanceId: string }>> {
  return TODO("takeAttendance");
}

// 提交提问
export async function askQuestion(courseId: string, content: string): Promise<ApiResponse<{ questionId: string }>> {
  return TODO("askQuestion");
}

// 发布抢答
export async function rushAnswer(courseId: string, question: string): Promise<ApiResponse<{ rushId: string }>> {
  return TODO("rushAnswer");
}

// 获取黑板
export async function getBlackboard(courseId: string): Promise<ApiResponse<{ content: string }>> {
  return TODO("getBlackboard");
}

// 开启直播
export async function startLive(courseId: string): Promise<ApiResponse<{ liveUrl: string }>> {
  return TODO("startLive");
}

// 启动录制

export async function startRecord(courseId: string): Promise<ApiResponse<{ recordId: string }>> {
  return TODO("startRecord");
}

// ---------- 学情分析模块 ----------

// 获取课程分析
export async function getAnalytics(courseId: string): Promise<ApiResponse<AnalyticsData>> {
  return TODO("getAnalytics");
}

// 获取成绩
export async function getGrades(courseId: string): Promise<ApiResponse<Grade[]>> {
  return TODO("getGrades");
}

// 获取学习成果
export async function getAchievement(courseId: string): Promise<ApiResponse<{ completionRate: number; masteryLevel: number }>> {
  return TODO("getAchievement");
}

// 课程介绍信息
export async function getCourseIntroduction(courseId: string): Promise<ApiResponse<{ description: string; objectives: string[]; syllabus: string }>> {
  return TODO("getCourseIntroduction");
}

// 获取知识图谱
export async function getKnowledgeGraph(courseId: string): Promise<ApiResponse<KnowledgeGraph>> {
  return TODO("getKnowledgeGraph");
}

// ---------- 用户/通知模块 ----------

// 获取系统通知
export async function getNotifications(): Promise<ApiResponse<Notification[]>> {
  return TODO("getNotifications");
}

// 获取未读消息
export async function getUnreadCount(): Promise<ApiResponse<{ count: number }>> {
  return TODO("getUnreadCount");
}

// 获取待办
export async function getTodos(): Promise<ApiResponse<Todo[]>> {
  return TODO("getTodos");
}

// 获取消息
export async function getMessages(): Promise<ApiResponse<Message[]>> {
  return TODO("getMessages");
}

// 获取好友
export async function getFriends(): Promise<ApiResponse<Friend[]>> {
  return TODO("getFriends");
}

// 提交反馈
export async function submitFeedback(content: string): Promise<ApiResponse<{ success: boolean }>> {
  return TODO("submitFeedback");
}

// ---------- 公共模块 ----------

// 获取新闻列表
export async function getNewsList(): Promise<ApiResponse<NewsItem[]>> {
  return TODO("getNewsList");
}

// 获取新闻详情
export async function getNewsDetail(newsId: string): Promise<ApiResponse<NewsItem>> {
  return TODO("getNewsDetail");
}

// 获取产品列表
export async function getProducts(): Promise<ApiResponse<{ name: string; desc: string[]; tags: string[] }[]>> {
  return TODO("getProducts");
}

// ---------- AI 辅助模块 ----------

export interface AiMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface AiChatParams {
  pageType: string;
  pageData: Record<string, unknown>;
  module: string;
  message?: string;
  pageSnapshot?: string;
  history: AiMessage[];
}

export interface AiChatResponse {
  reply: string;
}

// AI对话请求
export async function aiChat(params: AiChatParams): Promise<ApiResponse<AiChatResponse>> {
  return request("/ai/chat", {
    method: "POST",
    body: createJsonBody(params),
  });
}

