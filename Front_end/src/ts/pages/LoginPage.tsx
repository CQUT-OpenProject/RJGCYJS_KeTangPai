import React from "react";
import * as api from "../api";

type LoginMode = "account" | "sms" | "wechat";

const modes: Array<[LoginMode, string]> = [
  ["account", "账号登录"],
  ["sms", "手机短信登录"],
  ["wechat", "微信登录"],
];

export default function LoginPage() {
  const [mode, setMode] = React.useState<LoginMode>("account");
  const title = modes.find(([key]) => key === mode)?.[1] || "账号登录";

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
          <h1>{title}</h1>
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

function LoginOptions({
  forgot = true,
  remember,
  disabled,
  onRememberChange,
  onForgot,
}: {
  forgot?: boolean;
  remember: boolean;
  disabled?: boolean;
  onRememberChange: (checked: boolean) => void;
  onForgot?: () => void;
}) {
  return (
    <div className="login-options">
      <label>
        <input
          type="checkbox"
          checked={remember}
          disabled={disabled}
          onChange={(event) => onRememberChange(event.target.checked)}
        />
        <span>下次自动登录</span>
      </label>
      {forgot && <button type="button" disabled={disabled} onClick={onForgot}>忘记密码？</button>}
    </div>
  );
}

function AccountLoginForm() {
  const [account, setAccount] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [remember, setRemember] = React.useState(true);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedAccount = account.trim();
    if (!trimmedAccount || !password) {
      setError("请输入账号和密码");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await api.login({ loginType: "account", account: trimmedAccount, password });
      api.setAuthSession(res.data, remember);
      redirectByRole(res.data.user.role);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <input
        aria-label="账号"
        autoComplete="username"
        value={account}
        disabled={loading}
        onChange={(event) => setAccount(event.target.value)}
        placeholder="请输入邮箱/手机号/账号"
      />
      <input
        aria-label="密码"
        type="password"
        autoComplete="current-password"
        value={password}
        disabled={loading}
        onChange={(event) => setPassword(event.target.value)}
        placeholder="请输入密码"
      />
      <LoginOptions
        remember={remember}
        disabled={loading}
        onRememberChange={setRemember}
        onForgot={() => setError("请使用短信验证码登录，或联系管理员重置密码")}
      />
      {error && <p className="login-error" role="alert">{error}</p>}
      <button className="login-submit" type="submit" disabled={loading}>
        {loading ? "登录中..." : "登录"}
      </button>
      <p className="login-register">还没有账号？ <a href="/#/regist">去注册</a></p>
    </form>
  );
}

function SmsLoginForm() {
  const [phone, setPhone] = React.useState("");
  const [code, setCode] = React.useState("");
  const [remember, setRemember] = React.useState(true);
  const [loading, setLoading] = React.useState(false);
  const [smsLoading, setSmsLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  const handleSendSms = async () => {
    const trimmedPhone = phone.trim();
    if (!trimmedPhone) {
      setError("请输入手机号");
      return;
    }

    setSmsLoading(true);
    setError("");
    setNotice("");
    try {
      const res = await api.sendSms(trimmedPhone, "login");
      setNotice(`验证码已发送，${res.data.expireIn} 秒内有效`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSmsLoading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedPhone = phone.trim();
    const trimmedCode = code.trim();
    if (!trimmedPhone || !trimmedCode) {
      setError("请输入手机号和验证码");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await api.login({ loginType: "sms", phone: trimmedPhone, code: trimmedCode });
      api.setAuthSession(res.data, remember);
      redirectByRole(res.data.user.role);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <input
        aria-label="手机号"
        autoComplete="tel"
        value={phone}
        disabled={loading}
        onChange={(event) => setPhone(event.target.value)}
        placeholder="请输入手机号"
      />
      <div className="code-row">
        <input
          aria-label="验证码"
          value={code}
          disabled={loading}
          onChange={(event) => setCode(event.target.value)}
          placeholder="请输入验证码"
        />
        <button type="button" disabled={loading || smsLoading} onClick={handleSendSms}>
          {smsLoading ? "发送中" : "发送验证码"}
        </button>
      </div>
      <LoginOptions
        remember={remember}
        disabled={loading}
        onRememberChange={setRemember}
        onForgot={() => setNotice("短信登录使用后端验证码接口，默认开发验证码请以服务端配置为准")}
      />
      {error && <p className="login-error" role="alert">{error}</p>}
      {notice && <p className="login-notice">{notice}</p>}
      <button className="login-submit" type="submit" disabled={loading}>
        {loading ? "登录中..." : "登录"}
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
      <p className="login-notice">第三方登录需要后端绑定账号后启用</p>
      <LoginOptions
        forgot={false}
        remember={true}
        disabled={true}
        onRememberChange={() => {}}
      />
    </div>
  );
}

function redirectByRole(role: api.User["role"]) {
  window.location.hash = role === "teacher" ? "#/teacher-dashboard" : "#/student-dashboard";
}

function getErrorMessage(error: unknown) {
  if (error instanceof api.ApiRequestError) {
    return error.message || "登录失败";
  }
  if (error instanceof TypeError) {
    return "无法连接后端服务，请确认后端已启动";
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "登录失败，请稍后再试";
}
