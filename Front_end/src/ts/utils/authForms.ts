import * as api from "../api";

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
