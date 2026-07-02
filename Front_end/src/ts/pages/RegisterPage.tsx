import React from "react";
import { Eye, EyeOff } from "lucide-react";
import * as api from "../api";
import ImageCaptchaField from "../components/ImageCaptchaField";
import { useImageCaptcha } from "../hooks/useImageCaptcha";
import { getErrorMessage, validateAccountInput } from "../utils/authForms";
import { navigateToHash } from "../utils/navigation";

/** 注册身份 */
type RegisterRole = "teacher" | "student";

/** 注册表单字段 */
type RegisterForm = {
  account: string;
  password: string;
  confirmPassword: string;
  role: RegisterRole;
  name: string;
  school: string;
  captchaCode: string;
};

const initialForm: RegisterForm = {
  account: "",
  password: "",
  confirmPassword: "",
  role: "teacher",
  name: "",
  school: "",
  captchaCode: "",
};

/** 注册页 */
export default function RegisterPage() {
  const [showPw, setShowPw] = React.useState(false);
  const [showPw2, setShowPw2] = React.useState(false);
  const [form, setForm] = React.useState<RegisterForm>(initialForm);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const captcha = useImageCaptcha();

  /** 更新表单字段 */
  const updateForm = <K extends keyof RegisterForm>(key: K, value: RegisterForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  /** 提交注册信息 */
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const account = form.account.trim();
    const name = form.name.trim();
    const school = form.school.trim();
    const captchaCode = form.captchaCode.trim();

    if (!account) {
      setError("请输入账号");
      return;
    }
    const accountValidation = validateAccountInput(account);
    if (!accountValidation.valid) {
      setError(accountValidation.message);
      return;
    }
    if (!form.password || !form.confirmPassword) {
      setError("请输入密码并确认");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("两次输入的密码不一致");
      return;
    }
    if (!name || !school) {
      setError("请完整填写姓名和学校");
      return;
    }
    if (!captcha.captcha?.captchaId || !captchaCode) {
      setError("请输入图形验证码");
      return;
    }

    setLoading(true);
    setError("");
    try {
      await api.register({
        account,
        password: form.password,
        role: form.role,
        name,
        school,
        captchaId: captcha.captcha.captchaId,
        captchaCode,
      });
      navigateToHash("#/login");
    } catch (err) {
      setError(getErrorMessage(err, "注册失败"));
      updateForm("captchaCode", "");
      captcha.refresh();
    } finally {
      setLoading(false);
    }
  };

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
          <form className="login-form" onSubmit={handleSubmit}>
            <input
              aria-label="账号"
              autoComplete="username"
              value={form.account}
              disabled={loading}
              onChange={(event) => updateForm("account", event.target.value)}
              placeholder="请输入邮箱/手机号/账号"
            />

            <div className="pw-input-wrapper">
              <input
                aria-label="密码"
                type={showPw ? "text" : "password"}
                autoComplete="new-password"
                value={form.password}
                disabled={loading}
                onChange={(event) => updateForm("password", event.target.value)}
                placeholder="请输入密码"
              />
              <button
                type="button"
                className="pw-toggle"
                disabled={loading}
                onClick={() => setShowPw(!showPw)}
                title={showPw ? "隐藏密码" : "显示密码"}
                aria-label={showPw ? "隐藏密码" : "显示密码"}
              >
                {showPw ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>
            </div>

            <div className="pw-input-wrapper">
              <input
                aria-label="确认密码"
                type={showPw2 ? "text" : "password"}
                autoComplete="new-password"
                value={form.confirmPassword}
                disabled={loading}
                onChange={(event) => updateForm("confirmPassword", event.target.value)}
                placeholder="请再次输入密码确认"
              />
              <button
                type="button"
                className="pw-toggle"
                disabled={loading}
                onClick={() => setShowPw2(!showPw2)}
                title={showPw2 ? "隐藏密码" : "显示密码"}
                aria-label={showPw2 ? "隐藏密码" : "显示密码"}
              >
                {showPw2 ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>
            </div>

            <div className="identity-selector">
              <p>选择身份</p>
              <label className="identity-option">
                <input
                  type="radio"
                  name="role"
                  value="teacher"
                  checked={form.role === "teacher"}
                  disabled={loading}
                  onChange={() => updateForm("role", "teacher")}
                />
                老师
              </label>
              <label className="identity-option">
                <input
                  type="radio"
                  name="role"
                  value="student"
                  checked={form.role === "student"}
                  disabled={loading}
                  onChange={() => updateForm("role", "student")}
                />
                学生
              </label>
            </div>

            <input
              aria-label="姓名"
              value={form.name}
              disabled={loading}
              onChange={(event) => updateForm("name", event.target.value)}
              placeholder="请输入姓名"
            />
            <input
              aria-label="学校/机构"
              value={form.school}
              disabled={loading}
              onChange={(event) => updateForm("school", event.target.value)}
              placeholder="请输入学校/机构"
            />

            <div className="captcha-row">
              <ImageCaptchaField
                value={form.captchaCode}
                disabled={loading}
                captcha={captcha.captcha}
                loading={captcha.loading}
                onChange={(value) => updateForm("captchaCode", value)}
                onRefresh={() => {
                  updateForm("captchaCode", "");
                  captcha.refresh();
                }}
              />
            </div>

            {error && <p className="login-error" role="alert">{error}</p>}
            {captcha.error && <p className="login-error" role="alert">{captcha.error}</p>}

            <button className="login-submit" type="submit" disabled={loading}>
              {loading ? "注册中..." : "注册"}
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
