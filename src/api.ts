/**
 * api.ts — API 类型定义 + 函数桩
 *
 * 所有函数当前为桩，抛出 "TODO" 错误。
 * 后端实现后，将 throw 替换为真实 fetch/axios 调用即可。
 */

// ===================== 通用类型 =====================

export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

// ===================== 实体类型 =====================

export interface User {
  id: string;
  name: string;
  role: "teacher" | "student";
  avatar: string;
  school: string;
  phone: string;
  email: string;
}

export interface Course {
  id: string;
  name: string;
  classInfo: string;
  joinCode: string;
  instructor: string;
  instructorId: string;
  semester: string;
  type: "mixed" | "student" | "teacher";
  status: "active" | "archived";
  members: number;
  isPinned: boolean;
}

export interface CourseDetail extends Course {
  description: string;
  schedule: string;
}

export interface Activity {
  id: string;
  courseId: string;
  title: string;
  type: "courseware" | "homework" | "material" | "interaction";
  content: string;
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
  avatar: string;
  joinedAt: string;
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
}

export interface RegisterParams {
  account: string;
  password: string;
  role: "teacher" | "student";
  name: string;
  school: string;
  code: string;
}

export interface CreateCourseParams {
  name: string;
  classInfo: string;
  semester: string;
  type: "mixed" | "student" | "teacher";
}

export interface JoinCourseParams {
  joinCode: string;
}

// ===================== API 函数桩 =====================

const TODO = (name: string): never => {
  throw new Error(`API_NOT_IMPLEMENTED: ${name}`);
};

// ---------- 认证模块 ----------

export async function login(params: LoginParams): Promise<ApiResponse<{ token: string; user: User }>> {
  return TODO("login");
}

export async function register(params: RegisterParams): Promise<ApiResponse<{ success: boolean }>> {
  return TODO("register");
}

export async function sendSms(phone: string, type: "login" | "register" | "reset"): Promise<ApiResponse<{ expireIn: number }>> {
  return TODO("sendSms");
}

export async function logout(): Promise<ApiResponse<{ success: boolean }>> {
  return TODO("logout");
}

export async function getProfile(): Promise<ApiResponse<User>> {
  return TODO("getProfile");
}

export async function resetPassword(account: string, code: string, newPassword: string): Promise<ApiResponse<{ success: boolean }>> {
  return TODO("resetPassword");
}

// ---------- 课程模块 ----------

export async function createCourse(params: CreateCourseParams): Promise<ApiResponse<Course>> {
  return TODO("createCourse");
}

export async function joinCourse(params: JoinCourseParams): Promise<ApiResponse<{ course: Course; role: string }>> {
  return TODO("joinCourse");
}

export async function getTeachingCourses(): Promise<ApiResponse<Course[]>> {
  return TODO("getTeachingCourses");
}

export async function getLearningCourses(): Promise<ApiResponse<Course[]>> {
  return TODO("getLearningCourses");
}

export async function getAssistingCourses(): Promise<ApiResponse<Course[]>> {
  return TODO("getAssistingCourses");
}

export async function getPinnedCourses(): Promise<ApiResponse<Course[]>> {
  return TODO("getPinnedCourses");
}

export async function getArchivedCourses(): Promise<ApiResponse<Course[]>> {
  return TODO("getArchivedCourses");
}

export async function getCourseDetail(courseId: string): Promise<ApiResponse<CourseDetail>> {
  return TODO("getCourseDetail");
}

export async function updateCourse(courseId: string, data: Partial<Course>): Promise<ApiResponse<Course>> {
  return TODO("updateCourse");
}

export async function togglePin(courseId: string, pinned: boolean): Promise<ApiResponse<{ success: boolean }>> {
  return TODO("togglePin");
}

export async function archiveCourse(courseId: string): Promise<ApiResponse<{ success: boolean }>> {
  return TODO("archiveCourse");
}

export async function getCourseMembers(courseId: string): Promise<ApiResponse<Member[]>> {
  return TODO("getCourseMembers");
}

export async function sortCourses(courseIds: string[]): Promise<ApiResponse<{ success: boolean }>> {
  return TODO("sortCourses");
}

export async function getCourseActivities(courseId: string): Promise<ApiResponse<Activity[]>> {
  return TODO("getCourseActivities");
}

export async function addChapter(courseId: string, title: string): Promise<ApiResponse<{ id: string }>> {
  return TODO("addChapter");
}

export async function addContent(courseId: string, chapterId: string, title: string, type: Activity["type"]): Promise<ApiResponse<{ id: string }>> {
  return TODO("addContent");
}

export async function getCourseCalendar(courseId: string): Promise<ApiResponse<{ date: string; title: string }[]>> {
  return TODO("getCourseCalendar");
}

export async function downloadCoursePackage(courseId: string): Promise<ApiResponse<{ downloadUrl: string }>> {
  return TODO("downloadCoursePackage");
}

// ---------- 课堂互动模块 ----------

export async function startClass(courseId: string): Promise<ApiResponse<{ classroomId: string; startTime: string }>> {
  return TODO("startClass");
}

export async function takeAttendance(courseId: string, method: "qrcode" | "code" | "gps"): Promise<ApiResponse<{ attendanceId: string }>> {
  return TODO("takeAttendance");
}

export async function askQuestion(courseId: string, content: string): Promise<ApiResponse<{ questionId: string }>> {
  return TODO("askQuestion");
}

export async function rushAnswer(courseId: string, question: string): Promise<ApiResponse<{ rushId: string }>> {
  return TODO("rushAnswer");
}

export async function getBlackboard(courseId: string): Promise<ApiResponse<{ content: string }>> {
  return TODO("getBlackboard");
}

export async function startLive(courseId: string): Promise<ApiResponse<{ liveUrl: string }>> {
  return TODO("startLive");
}

export async function startRecord(courseId: string): Promise<ApiResponse<{ recordId: string }>> {
  return TODO("startRecord");
}

// ---------- 学情分析模块 ----------

export async function getAnalytics(courseId: string): Promise<ApiResponse<AnalyticsData>> {
  return TODO("getAnalytics");
}

export async function getGrades(courseId: string): Promise<ApiResponse<Grade[]>> {
  return TODO("getGrades");
}

export async function getAchievement(courseId: string): Promise<ApiResponse<{ completionRate: number; masteryLevel: number }>> {
  return TODO("getAchievement");
}

export async function getCourseIntroduction(courseId: string): Promise<ApiResponse<{ description: string; objectives: string[]; syllabus: string }>> {
  return TODO("getCourseIntroduction");
}

export async function getKnowledgeGraph(courseId: string): Promise<ApiResponse<KnowledgeGraph>> {
  return TODO("getKnowledgeGraph");
}

// ---------- 用户/通知模块 ----------

export async function getNotifications(): Promise<ApiResponse<Notification[]>> {
  return TODO("getNotifications");
}

export async function getUnreadCount(): Promise<ApiResponse<{ count: number }>> {
  return TODO("getUnreadCount");
}

export async function getTodos(): Promise<ApiResponse<Todo[]>> {
  return TODO("getTodos");
}

export async function getMessages(): Promise<ApiResponse<Message[]>> {
  return TODO("getMessages");
}

export async function getFriends(): Promise<ApiResponse<Friend[]>> {
  return TODO("getFriends");
}

export async function submitFeedback(content: string): Promise<ApiResponse<{ success: boolean }>> {
  return TODO("submitFeedback");
}

// ---------- 公共模块 ----------

export async function getNewsList(): Promise<ApiResponse<NewsItem[]>> {
  return TODO("getNewsList");
}

export async function getNewsDetail(newsId: string): Promise<ApiResponse<NewsItem>> {
  return TODO("getNewsDetail");
}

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
  message: string;
  history: AiMessage[];
}

export interface AiChatResponse {
  reply: string;
  suggestions: string[];
}

export async function aiChat(params: AiChatParams): Promise<ApiResponse<AiChatResponse>> {
  return TODO("aiChat");
}
