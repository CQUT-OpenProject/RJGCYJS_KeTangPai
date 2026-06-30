/** 表单验证与错误处理 — 账号格式校验、后端错误信息提取 */
import * as api from "../api";

const EMAIL_REGEXP = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEXP = /^1[3-9]\d{9}$/;
const DIGIT_REGEXP = /^\d+$/;

/** 获取友好错误 */
export function getErrorMessage(error: unknown, fallback = "操作失败，请稍后再试") {
  if (error instanceof api.ApiRequestError) {
    return error.message || fallback;
  }
  if (error instanceof TypeError) {
    return "无法连接后端服务，请确认后端已启动";
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}

/** 校验账号输入 */
export function validateAccountInput(value: string): { valid: boolean; message: string } {
  const account = value.trim();
  if (!account) {
    return { valid: false, message: "请输入账号" };
  }
  if (account.includes("@")) {
    return EMAIL_REGEXP.test(account)
      ? { valid: true, message: "" }
      : { valid: false, message: "邮箱格式不正确" };
  }
  if (DIGIT_REGEXP.test(account)) {
    return PHONE_REGEXP.test(account)
      ? { valid: true, message: "" }
      : { valid: false, message: "手机号需为11位" };
  }
  return { valid: true, message: "" };
}
