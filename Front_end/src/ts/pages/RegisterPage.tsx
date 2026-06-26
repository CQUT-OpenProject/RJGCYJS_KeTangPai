import React from "react";
import * as api from "../api";

export default function RegisterPage() {
  const [showPw, setShowPw] = React.useState(false);
  const [showPw2, setShowPw2] = React.useState(false);
  const [role, setRole] = React.useState("teacher");

  return (
    <main className="login-page">
      <a className="login-logo" href="/" aria-label="课堂派首页">
        <img src="/assets/logo_blue.png" alt="课堂派" />
      </a>
      <div className="login-stage regist-stage">
        <div className="login-art" aria-hidden="true">
          <img src="/assets/login-bg.png" alt="" />
        </div>
        <section className="login-panel regist-panel" aria-label="注册">
          <h1>注册账号</h1>
          <form className="login-form">
            <input aria-label="账号" placeholder="请输入邮箱/手机号" />

            <div className="pw-input-wrapper">
              <input
                aria-label="密码"
                type={showPw ? "text" : "password"}
                placeholder="请输入密码"
              />
              <button
                type="button"
                className="pw-toggle"
                onClick={() => setShowPw(!showPw)}
                title={showPw ? "隐藏密码" : "显示密码"}
              >
                {showPw ? "?" : "?"}
              </button>
            </div>

            <div className="pw-input-wrapper">
              <input
                aria-label="确认密码"
                type={showPw2 ? "text" : "password"}
                placeholder="请再次输入密码确认"
              />
              <button
                type="button"
                className="pw-toggle"
                onClick={() => setShowPw2(!showPw2)}
                title={showPw2 ? "隐藏密码" : "显示密码"}
              >
                {showPw2 ? "?" : "?"}
              </button>
            </div>

            <div className="identity-selector">
              <p>选择身份</p>
              <label className="identity-option">
                <input
                  type="radio"
                  name="role"
                  value="teacher"
                  checked={role === "teacher"}
                  onChange={() => setRole("teacher")}
                />
                老师
              </label>
              <label className="identity-option">
                <input
                  type="radio"
                  name="role"
                  value="student"
                  checked={role === "student"}
                  onChange={() => setRole("student")}
                />
                学生
              </label>
            </div>

            <input aria-label="姓名" placeholder="请输入姓名" />
            <input aria-label="学校/机构" placeholder="请输入学校/机构" />

            <div className="captcha-row">
              <input aria-label="验证码" placeholder="请输入计算结果" />
              <button type="button" onClick={() => {
                const phoneEl = document.querySelector('input[aria-label="账号"]') as HTMLInputElement;
                api.sendSms(phoneEl?.value || "", "register").catch(() => {});
              }}>获取验证码</button>
            </div>

            <button
              className="login-submit"
              type="button"
              onClick={async () => {
                const account = (document.querySelector('input[aria-label="账号"]') as HTMLInputElement)?.value || "";
                const password = (document.querySelector('input[aria-label="密码"]') as HTMLInputElement)?.value || "";
                const name = (document.querySelector('input[aria-label="姓名"]') as HTMLInputElement)?.value || "";
                const school = (document.querySelector('input[aria-label="学校/机构"]') as HTMLInputElement)?.value || "";
                const code = (document.querySelector('input[aria-label="验证码"]') as HTMLInputElement)?.value || "";
                try {
                  await api.register({ account, password, role: role as "teacher" | "student", name, school, code });
                  window.location.hash = "#/login";
                } catch {
                  window.location.hash = "#/login";
                }
              }}
            >
              注册
            </button>
          </form>
          <p className="login-register">已有账号？ <a href="/#/login">去登录</a></p>
          <div className="social-login-row">
            <span title="微信登录" onClick={() => api.login({ loginType: "wechat" }).catch(() => {})}></span>
            <span title="QQ登录" onClick={() => api.login({ loginType: "wechat" }).catch(() => {})}></span>
            <span title="微博登录" onClick={() => api.login({ loginType: "wechat" }).catch(() => {})}></span>
          </div>
        </section>
      </div>
    </main>
  );
}
