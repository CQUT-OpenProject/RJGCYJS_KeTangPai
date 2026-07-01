import React from "react";
import { Eye, EyeOff } from "lucide-react";
import * as api from "../api";
import ImageCaptchaField from "../components/ImageCaptchaField";
import { useImageCaptcha } from "../hooks/useImageCaptcha";
import { getErrorMessage, validateAccountInput } from "../utils/authForms";
import { navigateToHash } from "../utils/navigation";

/** 登录方式类型 */
type LoginMode = "account" | "wechat";

const modes: Array<[LoginMode, string]> = [
  ["account", "账号登录"],
  ["wechat", "微信登录"],
];

/** 登录页 */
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
        <section className="login-panel" data-login-mode={mode} aria-label="登录">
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
          {mode === "wechat" && <WechatLoginForm />}

          <div className="login-qr-corner" aria-hidden="true" />
        </section>
      </div>
    </main>
  );
}

/** 登录选项区 */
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

/** 账号登录表单 */
function AccountLoginForm() {
  const [account, setAccount] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [captchaCode, setCaptchaCode] = React.useState("");
  const [remember, setRemember] = React.useState(true);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const captcha = useImageCaptcha();

  /** 提交登录 */
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedAccount = account.trim();
    const trimmedCaptchaCode = captchaCode.trim();
    const accountValidation = validateAccountInput(trimmedAccount);
    if (!trimmedAccount) {
      setError("请输入账号");
      return;
    }
    if (!accountValidation.valid) {
      setError(accountValidation.message);
      return;
    }
    if (!password) {
      setError("请输入密码");
      return;
    }
    if (!captcha.captcha?.captchaId || !trimmedCaptchaCode) {
      setError("请输入图形验证码");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await api.login({
        loginType: "account",
        account: trimmedAccount,
        password,
        captchaId: captcha.captcha.captchaId,
        captchaCode: trimmedCaptchaCode,
      });
      api.setAuthSession(res.data, remember);
      redirectByRole(res.data.user.role);
    } catch (err) {
      setError(getErrorMessage(err));
      setCaptchaCode("");
      captcha.refresh();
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
        placeholder="请输入邮箱/手机号"
      />
      <div className="pw-input-wrapper">
        <input
          aria-label="密码"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          value={password}
          disabled={loading}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="请输入密码"
        />
        <button
          type="button"
          className="pw-toggle"
          disabled={loading}
          onClick={() => setShowPassword(!showPassword)}
          title={showPassword ? "隐藏密码" : "显示密码"}
          aria-label={showPassword ? "隐藏密码" : "显示密码"}
        >
          {showPassword ? <Eye size={16} /> : <EyeOff size={16} />}
        </button>
      </div>
      <ImageCaptchaField
        value={captchaCode}
        disabled={loading}
        captcha={captcha.captcha}
        loading={captcha.loading}
        onChange={setCaptchaCode}
        onRefresh={() => {
          setCaptchaCode("");
          captcha.refresh();
        }}
      />
      <LoginOptions
        remember={remember}
        disabled={loading}
        onRememberChange={setRemember}
        onForgot={() => setError("请联系管理员重置密码")}
      />
      {error && <p className="login-error" role="alert">{error}</p>}
      {captcha.error && <p className="login-error" role="alert">{captcha.error}</p>}
      <button className="login-submit" type="submit" disabled={loading}>
        {loading ? "登录中..." : "登录"}
      </button>
      <p className="login-register">还没有账号？ <a href="/#/regist">去注册</a></p>
    </form>
  );
}

/** 微信登录表单 */
function WechatLoginForm() {
    // 该方法只是一个占位符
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

/** 按角色跳转 */
function redirectByRole(role: api.User["role"]) {
  navigateToHash(normalizeDashboardHash(role));
}

/** 计算首页路由 */
function normalizeDashboardHash(role: api.User["role"] | string | undefined): "#/teacher-dashboard" | "#/student-dashboard" {
  return role?.toString().toLowerCase() === "teacher" ? "#/teacher-dashboard" : "#/student-dashboard";
}
