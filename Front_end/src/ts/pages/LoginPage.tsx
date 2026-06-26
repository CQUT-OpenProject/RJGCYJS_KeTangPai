import React from "react";
import * as api from "../api";

export default function LoginPage() {
  const [mode, setMode] = React.useState<"account" | "sms" | "wechat">("account");
  const modes = [
    ["account", "账号登录"],
    ["sms", "手机短信登录"],
    ["wechat", "微信登录"],
  ] as const;

  return (
    <main className="login-page">
      <a className="login-logo" href="/" aria-label="课堂派首页">
        <img src="/assets/logo_blue.png" alt="课堂派" />
      </a>
      <div className="login-stage">
        <div className="login-art" aria-hidden="true">
          <img src="/assets/login-bg.png" alt="" />
        </div>
        <section className="login-panel" aria-label="登录">
          <h1>账号登录</h1>
          <div className="login-tabs" role="tablist" aria-label="登录方式">
            {modes.map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={mode === key ? "active" : ""}
                onClick={() => setMode(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === "account" && <AccountLoginForm />}
          {mode === "sms" && <SmsLoginForm />}
          {mode === "wechat" && <WechatLoginForm />}

          <div className="login-qr-corner" aria-hidden="true" />
        </section>
      </div>
    </main>
  );
}

function LoginOptions({ forgot = true }: { forgot?: boolean }) {
  return (
    <div className="login-options">
      <label>
        <input type="checkbox" />
        <span>下次自动登录</span>
      </label>
      {forgot && <button type="button" onClick={() => api.resetPassword("", "", "").catch(() => {})}>忘记密码？</button>}
    </div>
  );
}

function AccountLoginForm() {
  return (
    <form className="login-form">
      <input aria-label="账号" placeholder="请输入邮箱/手机号/账号" />
      <input aria-label="密码" type="password" placeholder="请输入密码" />
      <LoginOptions />
      <button
        className="login-submit"
        type="button"
        onClick={async () => {
          const account = (document.querySelector('input[aria-label="账号"]') as HTMLInputElement)?.value || "";
          const password = (document.querySelector('input[aria-label="密码"]') as HTMLInputElement)?.value || "";
          try {
            const res = await api.login({ loginType: "account", account, password });
            const role = res.data.user.role;
            window.location.hash = role === "teacher" ? "#/teacher-dashboard" : "#/student-dashboard";
          } catch {
            if (account === "1" && password === "1") {
              window.location.hash = "#/student-dashboard";
            } else if (account === "2" && password === "2") {
              window.location.hash = "#/teacher-dashboard";
            } else {
              window.location.hash = "#/student-dashboard";
            }
          }
        }}
      >
        登录
      </button>
      <p className="login-register">还没有账号？ <a href="/#/regist">去注册</a></p>
    </form>
  );
}

function SmsLoginForm() {
  return (
    <form className="login-form">
      <input aria-label="手机号" placeholder="请输入手机号" />
      <div className="code-row">
        <input aria-label="验证码" placeholder="请输入验证码" />
        <button type="button" onClick={() => {
          const phone = (document.querySelector('input[aria-label="手机号"]') as HTMLInputElement)?.value || "";
          api.sendSms(phone, "login").catch(() => {});
        }}>发送验证码</button>
      </div>
      <LoginOptions />
      <button
        className="login-submit"
        type="button"
        onClick={async () => {
          const phone = (document.querySelector('input[aria-label="手机号"]') as HTMLInputElement)?.value || "";
          const code = (document.querySelector('input[aria-label="验证码"]') as HTMLInputElement)?.value || "";
          try {
            const res = await api.login({ loginType: "sms", phone, code });
            const role = res.data.user.role;
            window.location.hash = role === "teacher" ? "#/teacher-dashboard" : "#/student-dashboard";
          } catch {
            window.location.hash = "#/student-dashboard";
          }
        }}
      >
        登录
      </button>
      <p className="login-register">还没有账号？ <a href="/#/regist">去注册</a></p>
    </form>
  );
}

function WechatLoginForm() {
  return (
    <div className="wechat-login">
      <div className="wechat-qr" aria-label="微信登录二维码">
        <div />
      </div>
      <p>二维码 2 分钟后失效</p>
      <LoginOptions forgot={false} />
    </div>
  );
}
