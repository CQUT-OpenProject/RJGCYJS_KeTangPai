/** Hash 路由导航工具 — 路由规范化、跳转与当前路由解析 */

/**
 * 规范路由哈希
 * 自动在hash的前方补全"#/"
*/
export function normalizeRouteHash(route: string) {
  const value = route.trim();
  if (!value) return "#/";
  if (value.startsWith("#/")) return value;
  if (value.startsWith("/")) return `#${value}`;
  if (value.startsWith("#")) return `#/${value.slice(1).replace(/^\/+/, "")}`;
  return `#/${value.replace(/^\/+/, "")}`;
}

/** 获取路由链接 */
export function getRouteHref(route: string) {
  return `/${normalizeRouteHash(route)}`;
}

/**
 * 从hash中获取路由
*/
export function getHashRoute(hash: string) {
  return hash.startsWith("#/") ? hash : "";
}

/**
 * 当无法从哈希中获取路由的时候的兜底逻辑，直接从URL路径尝试获取路由
*/
export function getPathRouteHash(pathname: string) {
  const path = pathname.replace(/\/+$/, "") || "/";

  if (path === "/login") return "#/login";
  if (path === "/regist") return "#/regist";
  if (path === "/teacher-dashboard") return "#/teacher-dashboard";
  if (path === "/student-dashboard") return "#/student-dashboard";
  if (path === "/main/UserSetting") return "#/main/UserSetting";
  if (path === "/homework") return "#/homework";
  if (path.startsWith("/teacher-course/")) return `#${path}`;
  if (path.startsWith("/course/")) return `#${path}`;

  return "";
}

/** 获取当前路由 */
export function getCurrentRouteHash(pathname: string, hash: string) {
  return getHashRoute(hash) || getPathRouteHash(pathname);
}

/**
 * 将整个浏览器地址统一为哈希路由格式，用于跳转
 * 这个方法是AI加的，用于兜底。虽然应该用不到这里的兜底逻辑但是ai这么做应该有他的道理......
*/
export function canonicalizeRouteUrl(pathname: string, hash: string) {
  const routeHash = getCurrentRouteHash(pathname, hash);
  if (!routeHash) return false;

  const target = getRouteHref(routeHash);
  if (`${pathname}${hash}` === target) return false;

  window.history.replaceState(null, "", target);
  return true;
}

/** 跳转路由哈希 */
export function navigateToHash(route: string, options: { replace?: boolean } = {}) {
  const target = getRouteHref(route);
  if (`${window.location.pathname}${window.location.hash}` === target) return;

  if (options.replace) {
    window.history.replaceState(null, "", target);
  } else {
    window.history.pushState(null, "", target);
  }
  window.dispatchEvent(new PopStateEvent("popstate"));
}
