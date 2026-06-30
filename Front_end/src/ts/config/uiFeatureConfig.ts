/** 远程 UI 功能配置加载器 — 从 JSON 读取 AI 助手、光标特效等功能的页面级开关 */
interface UiConfigObject {
  [key: string]: unknown;
}

export interface CursorConfig {
  enabled: boolean;
  showPointer: boolean;
  showTargetFrame: boolean;
  targetSelector: string;
  spinDuration: number;
  hoverDuration: number;
  hideDefaultCursor: boolean;
  parallaxOn: boolean;
  cursorColor: string;
  cursorColorOnTarget: string;
}

export interface AiAssistantPageConfig {
  studentDashboard: boolean;
  teacherDashboard: boolean;
  studentCourseDetail: boolean;
  teacherCourseDetail: boolean;
  studentHomeworkDetail: boolean;
  teacherHomeworkDetail: boolean;
  teacherMemberPage: boolean;
  materialStudyPage: boolean;
  topicDetailPage: boolean;
  userSettingPage: boolean;
}

export interface AiConfig {
  enabled: boolean;
  pages: AiAssistantPageConfig;
  showHomeFeatureCards: boolean;
  showTeacherNavigation: boolean;
}

export interface FeatureConfig {
  cursor: CursorConfig;
  ai: {
    assistant: AiConfig;
  };
}

const DEFAULT_CONFIG: FeatureConfig = {
  cursor: {
    enabled: true,
    showPointer: true,
    showTargetFrame: true,
    targetSelector: "button, a, input, textarea, .td-home-course-card, .teacher-course-card-row, .td-card-link-overlay, .ai-suggestion-chip, .usp-form-card li, .usp-notice-card li",
    spinDuration: 3,
    hoverDuration: 0.2,
    hideDefaultCursor: true,
    parallaxOn: true,
    cursorColor: "#4f7cff",
    cursorColorOnTarget: "#6c5ce7",
  },
  ai: {
    assistant: {
      enabled: true,
      pages: {
        studentDashboard: true,
        teacherDashboard: true,
        studentCourseDetail: true,
        teacherCourseDetail: true,
        studentHomeworkDetail: true,
        teacherHomeworkDetail: true,
        teacherMemberPage: true,
        materialStudyPage: true,
        topicDetailPage: true,
        userSettingPage: true,
      },
      showHomeFeatureCards: true,
      showTeacherNavigation: true,
    },
  },
};

const CONFIG_PATH = "/config/ui-feature-config.json";

let configCache = DEFAULT_CONFIG;
let loadPromise: Promise<FeatureConfig> | null = null;

/** 对象类型判断 */
const isObject = (value: unknown): value is UiConfigObject => {
  return typeof value === "object" && value !== null;
};

/** 布尔值转换 */
const toBoolean = (value: unknown, fallback: boolean): boolean => {
  return typeof value === "boolean" ? value : fallback;
};

/** 数字值转换 */
const toNumber = (value: unknown, fallback: number): number => {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
};

/** 字符串转换 */
const toString = (value: unknown, fallback: string): string => {
  return typeof value === "string" && value.trim().length > 0 ? value : fallback;
};

/** 读取对象字段 */
const getObject = (value: unknown): UiConfigObject => {
  return isObject(value) ? value : {};
};

/** 合并配置参数 */
const normalizeConfig = (raw: unknown): FeatureConfig => {
  const root = getObject(raw);
  const ui = getObject(root.ui);
  const cursor = getObject(ui.cursor);
  const ai = getObject(ui.ai);
  const assistant = getObject(ai.assistant);
  const pages = getObject(assistant.pages);

  return {
    cursor: {
      ...DEFAULT_CONFIG.cursor,
      enabled: toBoolean(cursor.enabled, DEFAULT_CONFIG.cursor.enabled),
      showPointer: toBoolean(cursor.showPointer, DEFAULT_CONFIG.cursor.showPointer),
      showTargetFrame: toBoolean(cursor.showTargetFrame, DEFAULT_CONFIG.cursor.showTargetFrame),
      targetSelector: toString(cursor.targetSelector, DEFAULT_CONFIG.cursor.targetSelector),
      spinDuration: toNumber(cursor.spinDuration, DEFAULT_CONFIG.cursor.spinDuration),
      hoverDuration: toNumber(cursor.hoverDuration, DEFAULT_CONFIG.cursor.hoverDuration),
      hideDefaultCursor: toBoolean(cursor.hideDefaultCursor, DEFAULT_CONFIG.cursor.hideDefaultCursor),
      parallaxOn: toBoolean(cursor.parallaxOn, DEFAULT_CONFIG.cursor.parallaxOn),
      cursorColor: toString(cursor.cursorColor, DEFAULT_CONFIG.cursor.cursorColor),
      cursorColorOnTarget: toString(cursor.cursorColorOnTarget, DEFAULT_CONFIG.cursor.cursorColorOnTarget),
    },
    ai: {
      assistant: {
        enabled: toBoolean(assistant.enabled, DEFAULT_CONFIG.ai.assistant.enabled),
        pages: {
          studentDashboard: toBoolean(pages.studentDashboard, DEFAULT_CONFIG.ai.assistant.pages.studentDashboard),
          teacherDashboard: toBoolean(pages.teacherDashboard, DEFAULT_CONFIG.ai.assistant.pages.teacherDashboard),
          studentCourseDetail: toBoolean(pages.studentCourseDetail, DEFAULT_CONFIG.ai.assistant.pages.studentCourseDetail),
          teacherCourseDetail: toBoolean(pages.teacherCourseDetail, DEFAULT_CONFIG.ai.assistant.pages.teacherCourseDetail),
          studentHomeworkDetail: toBoolean(
            pages.studentHomeworkDetail,
            DEFAULT_CONFIG.ai.assistant.pages.studentHomeworkDetail,
          ),
          teacherHomeworkDetail: toBoolean(
            pages.teacherHomeworkDetail,
            DEFAULT_CONFIG.ai.assistant.pages.teacherHomeworkDetail,
          ),
          teacherMemberPage: toBoolean(
            pages.teacherMemberPage,
            DEFAULT_CONFIG.ai.assistant.pages.teacherMemberPage,
          ),
          materialStudyPage: toBoolean(
            pages.materialStudyPage,
            DEFAULT_CONFIG.ai.assistant.pages.materialStudyPage,
          ),
          topicDetailPage: toBoolean(
            pages.topicDetailPage,
            DEFAULT_CONFIG.ai.assistant.pages.topicDetailPage,
          ),
          userSettingPage: toBoolean(
            pages.userSettingPage,
            DEFAULT_CONFIG.ai.assistant.pages.userSettingPage,
          ),
        },
        showHomeFeatureCards: toBoolean(
          assistant.showHomeFeatureCards,
          DEFAULT_CONFIG.ai.assistant.showHomeFeatureCards,
        ),
        showTeacherNavigation: toBoolean(
          assistant.showTeacherNavigation,
          DEFAULT_CONFIG.ai.assistant.showTeacherNavigation,
        ),
      },
    },
  };
};

/** 获取当前配置 */
export const getUiFeatureConfig = (): FeatureConfig => {
  return configCache;
};

/** 加载远端配置 */
export const loadUiFeatureConfig = async (): Promise<FeatureConfig> => {
  if (!loadPromise) {
    loadPromise = fetch(CONFIG_PATH, { cache: "no-store" })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`fetch config failed: ${response.status}`);
        }
        return response.json() as Promise<unknown>;
      })
      .then((raw) => {
        configCache = normalizeConfig(raw);
        return configCache;
      })
      .catch(() => DEFAULT_CONFIG);
  }

  return loadPromise;
};
