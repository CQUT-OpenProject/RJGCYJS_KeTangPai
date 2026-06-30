/** Vite 构建配置 — React 插件 + API 代理 + GLB 资源支持 */
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

declare const process: {
  env:
      { VITE_API_PROXY_TARGET?: string }
};

const apiProxyTarget = process.env.VITE_API_PROXY_TARGET || "http://127.0.0.1:8080";

export default defineConfig({
  plugins: [react()],
  assetsInclude: ['**/*.glb'],
  server: {
    proxy: {
      "/api/v1": {
        target: apiProxyTarget,
        changeOrigin: true,
      },
    },
  },
});
