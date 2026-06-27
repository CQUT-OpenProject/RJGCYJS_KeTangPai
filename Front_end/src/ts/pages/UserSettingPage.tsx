import React from "react";
import { Bell, BookOpen, Menu } from "lucide-react";
import * as api from "../api";
import UserMenu from "../components/UserMenu";
import { getErrorMessage } from "../utils/authForms";
import { navigateToHash } from "../utils/navigation";

type SettingTab = "account" | "notice";
type DialogType = "phone" | "unbindPhone" | "password" | "profile" | null;

type SettingRow = {
  label: string;
  value: React.ReactNode;
};

type SettingAction = {
  label: string;
  onClick: () => void;
};

const defaultAvatar = "/assets/teacher-avatar.png";
const phoneRegExp = /^1[3-9]\d{9}$/;

export default function UserSettingPage() {
  const [activeTab, setActiveTab] = React.useState<SettingTab>("account");
  const [user, setUser] = React.useState<api.User | null>(() => api.getAuthUser());
  const [dialog, setDialog] = React.useState<DialogType>(null);
  const [saving, setSaving] = React.useState(false);
  const [sendingCode, setSendingCode] = React.useState(false);
  const [formError, setFormError] = React.useState("");
  const [formMessage, setFormMessage] = React.useState("");
  const [phoneForm, setPhoneForm] = React.useState({ phone: "", code: "", currentPassword: "" });
  const [passwordForm, setPasswordForm] = React.useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [profileForm, setProfileForm] = React.useState({ name: "", school: "" });

  React.useEffect(() => {
    let ignore = false;

    api.getProfile()
      .then((res) => {
        if (ignore) return;
        setUser(res.data);
        api.updateAuthUser(res.data);
      })
      .catch(() => {});

    return () => {
      ignore = true;
    };
  }, []);

  const account = textValue(user?.account) || textValue(user?.id);
  const userName = textValue(user?.name);
  const profileName = userName || account;
  const avatar = textValue(user?.avatar) || defaultAvatar;
  const roleText = getRoleText(user?.role);
  const loginContact = getLoginContact(user);
  const isPhoneContact = loginContact.label === "手机号";
  const openDialog = (nextDialog: Exclude<DialogType, null>) => {
    setFormError("");
    setFormMessage("");
    setDialog(nextDialog);

    if (nextDialog === "phone") {
      setPhoneForm({ phone: "", code: "", currentPassword: "" });
    }
    if (nextDialog === "password") {
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    }
    if (nextDialog === "profile") {
      setProfileForm({ name: userName, school: textValue(user?.school) });
    }
  };
  const closeDialog = () => {
    if (saving || sendingCode) return;
    setDialog(null);
    setFormError("");
    setFormMessage("");
  };
  const closeAfterSuccess = () => {
    setDialog(null);
    setFormError("");
    setFormMessage("");
  };
  const applyUser = (nextUser: api.User) => {
    setUser(nextUser);
    api.updateAuthUser(nextUser);
  };
  const sendPhoneCode = async () => {
    const phone = phoneForm.phone.trim();
    if (!phoneRegExp.test(phone)) {
      setFormError("请输入正确的手机号");
      return;
    }

    setSendingCode(true);
    setFormError("");
    setFormMessage("");
    try {
      const res = await api.sendSms(phone, "reset");
      setFormMessage(res.data.debugCode ? `验证码已发送：${res.data.debugCode}` : "验证码已发送");
    } catch (err) {
      setFormError(getErrorMessage(err, "验证码发送失败"));
    } finally {
      setSendingCode(false);
    }
  };
  const submitPhone = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const phone = phoneForm.phone.trim();
    const code = phoneForm.code.trim();
    const currentPassword = phoneForm.currentPassword.trim();
    if (!phoneRegExp.test(phone)) {
      setFormError("请输入正确的手机号");
      return;
    }
    if (!code) {
      setFormError("请输入验证码");
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      const res = await api.changePhone({ phone, code, currentPassword: currentPassword || undefined });
      applyUser(res.data);
      closeAfterSuccess();
    } catch (err) {
      setFormError(getErrorMessage(err, "手机号更新失败"));
    } finally {
      setSaving(false);
    }
  };
  const submitUnbindPhone = async () => {
    setSaving(true);
    setFormError("");
    try {
      const res = await api.unbindPhone();
      applyUser(res.data);
      closeAfterSuccess();
    } catch (err) {
      setFormError(getErrorMessage(err, "手机号解绑失败"));
    } finally {
      setSaving(false);
    }
  };
  const submitPassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const currentPassword = passwordForm.currentPassword;
    const newPassword = passwordForm.newPassword;
    const confirmPassword = passwordForm.confirmPassword;
    if (!currentPassword || !newPassword) {
      setFormError("请输入当前密码和新密码");
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError("两次输入的新密码不一致");
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      await api.changePassword({ currentPassword, newPassword });
      closeAfterSuccess();
    } catch (err) {
      setFormError(getErrorMessage(err, "密码修改失败"));
    } finally {
      setSaving(false);
    }
  };
  const submitProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = profileForm.name.trim();
    const school = profileForm.school.trim();
    if (!name) {
      setFormError("请输入姓名");
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      const res = await api.updateProfile({ name, school });
      applyUser(res.data);
      closeAfterSuccess();
    } catch (err) {
      setFormError(getErrorMessage(err, "基础信息保存失败"));
    } finally {
      setSaving(false);
    }
  };
  const accountRows: SettingRow[] = [
    { label: "账号", value: account },
    {
      label: "所属角色",
      value: (
        <span className="usp-row-value-inline">
          <span>{roleText}</span>
          {roleText && <button type="button">去设置</button>}
        </span>
      ),
    },
    {
      label: loginContact.label,
      value: (
        <span className="usp-row-value-inline">
          <span>{loginContact.value}</span>
          {isPhoneContact && (
            <span className="usp-row-actions">
              <button type="button" onClick={() => openDialog("phone")}>
                {loginContact.value ? "更换手机号" : "绑定手机号"}
              </button>
              {loginContact.value && <button type="button" onClick={() => openDialog("unbindPhone")}>解绑</button>}
            </span>
          )}
        </span>
      ),
    },
    {
      label: "密码",
      value: (
        <span className="usp-row-value-inline">
          <span>******</span>
          <button type="button" onClick={() => openDialog("password")}>修改密码</button>
        </span>
      ),
    },
  ];
  const profileRows: SettingRow[] = [
    { label: "姓名", value: userName },
    { label: roleText === "教师" ? "教工号" : "学号", value: "" },
    { label: "学校", value: textValue(user?.school) },
    { label: "院系", value: "" },
    { label: "专业", value: "" },
    { label: "班级", value: "" },
    { label: "年级", value: "" },
    { label: "入学时间", value: "" },
  ];
  const bindRows: SettingRow[] = [
    {
      label: "邮箱绑定",
      value: (
        <span className="usp-row-value-inline">
          <span>{textValue(user?.email)}</span>
          {!textValue(user?.email) && <button type="button">立即绑定</button>}
        </span>
      ),
    },
    {
      label: "微信绑定",
      value: (
        <span className="usp-row-value-inline">
          <span />
        </span>
      ),
    },
  ];

  return (
    <main className="user-setting-page">
      <header className="usp-header">
        <div className="usp-header-left">
          <button className="usp-menu-btn" type="button" aria-label="展开课程菜单">
            <Menu size={22} />
          </button>
          <button className="usp-breadcrumb" type="button" onClick={() => goDashboard(user?.role)}>
            我的课堂
          </button>
        </div>
        <div className="usp-header-right">
          <button className="usp-paper-btn" type="button">
            <BookOpen size={25} />
            <span>论文查重</span>
            <sup>Hot</sup>
          </button>
          <button className="usp-header-icon" type="button" aria-label="通知">
            <Bell size={22} />
          </button>
          <UserMenu avatarSrc={avatar} avatarAlt="用户头像" />
        </div>
      </header>

      <section className="usp-shell">
        <div className="usp-profile-head">
          <span className="usp-profile-avatar">
            <img src={avatar} alt="用户头像" />
          </span>
          <div className="usp-profile-meta">
            <h1>{profileName}</h1>
            <button type="button">开通课堂派VIP</button>
          </div>
        </div>

        <div className="usp-tabs">
          <div className="usp-tab-list" role="tablist" aria-label="用户设置">
            <button
              className={activeTab === "account" ? "active" : ""}
              type="button"
              role="tab"
              aria-selected={activeTab === "account"}
              onClick={() => setActiveTab("account")}
            >
              账户信息
            </button>
            <button
              className={activeTab === "notice" ? "active" : ""}
              type="button"
              role="tab"
              aria-selected={activeTab === "notice"}
              onClick={() => setActiveTab("notice")}
            >
              通知设置
            </button>
          </div>

          {activeTab === "account" ? (
            <div className="usp-tab-panel" role="tabpanel">
              <SettingSection title="账号设置" rows={accountRows} />
              <SettingSection title="基础信息" action={{ label: "编辑", onClick: () => openDialog("profile") }} rows={profileRows} />
              <SettingSection title="第三方账号绑定" rows={bindRows} />
            </div>
          ) : (
            <div className="usp-tab-panel" role="tabpanel">
              <NoticeSection />
            </div>
          )}
        </div>
      </section>

      {dialog === "phone" && (
        <SettingDialog title="更换手机号" onClose={closeDialog}>
          <form className="usp-dialog-form" onSubmit={submitPhone}>
            <label>
              <span>新手机号</span>
              <input
                value={phoneForm.phone}
                disabled={saving || sendingCode}
                onChange={(event) => setPhoneForm((form) => ({ ...form, phone: event.target.value }))}
                placeholder="请输入新手机号"
              />
            </label>
            <label>
              <span>验证码</span>
              <div className="usp-code-row">
                <input
                  value={phoneForm.code}
                  disabled={saving}
                  onChange={(event) => setPhoneForm((form) => ({ ...form, code: event.target.value }))}
                  placeholder="请输入验证码"
                />
                <button type="button" disabled={saving || sendingCode} onClick={sendPhoneCode}>
                  {sendingCode ? "发送中..." : "获取验证码"}
                </button>
              </div>
            </label>
            <label>
              <span>当前密码</span>
              <input
                type="password"
                value={phoneForm.currentPassword}
                disabled={saving}
                onChange={(event) => setPhoneForm((form) => ({ ...form, currentPassword: event.target.value }))}
                placeholder="手机号为登录账号时必填"
              />
            </label>
            <DialogStatus error={formError} message={formMessage} />
            <DialogActions saving={saving} onCancel={closeDialog} submitLabel="保存" />
          </form>
        </SettingDialog>
      )}

      {dialog === "unbindPhone" && (
        <SettingDialog title="解绑手机号" onClose={closeDialog}>
          <div className="usp-dialog-form">
            <p className="usp-dialog-copy">解绑后该手机号将不再作为已绑定手机号显示。当前手机号作为登录账号时，需要先更换手机号。</p>
            <DialogStatus error={formError} message={formMessage} />
            <div className="usp-dialog-actions">
              <button type="button" disabled={saving} onClick={closeDialog}>取消</button>
              <button type="button" disabled={saving} onClick={submitUnbindPhone}>
                {saving ? "处理中..." : "确认解绑"}
              </button>
            </div>
          </div>
        </SettingDialog>
      )}

      {dialog === "password" && (
        <SettingDialog title="修改密码" onClose={closeDialog}>
          <form className="usp-dialog-form" onSubmit={submitPassword}>
            <label>
              <span>当前密码</span>
              <input
                type="password"
                value={passwordForm.currentPassword}
                disabled={saving}
                onChange={(event) => setPasswordForm((form) => ({ ...form, currentPassword: event.target.value }))}
                placeholder="请输入当前密码"
              />
            </label>
            <label>
              <span>新密码</span>
              <input
                type="password"
                value={passwordForm.newPassword}
                disabled={saving}
                onChange={(event) => setPasswordForm((form) => ({ ...form, newPassword: event.target.value }))}
                placeholder="请输入新密码"
              />
            </label>
            <label>
              <span>确认新密码</span>
              <input
                type="password"
                value={passwordForm.confirmPassword}
                disabled={saving}
                onChange={(event) => setPasswordForm((form) => ({ ...form, confirmPassword: event.target.value }))}
                placeholder="请再次输入新密码"
              />
            </label>
            <DialogStatus error={formError} message={formMessage} />
            <DialogActions saving={saving} onCancel={closeDialog} submitLabel="保存" />
          </form>
        </SettingDialog>
      )}

      {dialog === "profile" && (
        <SettingDialog title="编辑基础信息" onClose={closeDialog}>
          <form className="usp-dialog-form" onSubmit={submitProfile}>
            <label>
              <span>姓名</span>
              <input
                value={profileForm.name}
                disabled={saving}
                onChange={(event) => setProfileForm((form) => ({ ...form, name: event.target.value }))}
                placeholder="请输入姓名"
              />
            </label>
            <label>
              <span>学校</span>
              <input
                value={profileForm.school}
                disabled={saving}
                onChange={(event) => setProfileForm((form) => ({ ...form, school: event.target.value }))}
                placeholder="请输入学校"
              />
            </label>
            <DialogStatus error={formError} message={formMessage} />
            <DialogActions saving={saving} onCancel={closeDialog} submitLabel="保存" />
          </form>
        </SettingDialog>
      )}
    </main>
  );
}

function SettingSection({ title, action, rows }: { title: string; action?: SettingAction; rows: SettingRow[] }) {
  return (
    <section className="usp-section">
      <div className="usp-section-title">
        <h2>{title}</h2>
        {action && <button type="button" onClick={action.onClick}>{action.label}</button>}
      </div>
      <ul className="usp-form-card">
        {rows.map((row) => (
          <li key={row.label}>
            <label>{row.label}</label>
            <p>{row.value}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SettingDialog({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="usp-dialog-backdrop" role="presentation">
      <section className="usp-dialog" role="dialog" aria-modal="true" aria-label={title}>
        <header>
          <h2>{title}</h2>
          <button type="button" aria-label="关闭" onClick={onClose}>×</button>
        </header>
        {children}
      </section>
    </div>
  );
}

function DialogStatus({ error, message }: { error: string; message: string }) {
  if (error) return <p className="usp-dialog-error" role="alert">{error}</p>;
  if (message) return <p className="usp-dialog-message">{message}</p>;
  return null;
}

function DialogActions({
  saving,
  onCancel,
  submitLabel,
}: {
  saving: boolean;
  onCancel: () => void;
  submitLabel: string;
}) {
  return (
    <div className="usp-dialog-actions">
      <button type="button" disabled={saving} onClick={onCancel}>取消</button>
      <button type="submit" disabled={saving}>{saving ? "保存中..." : submitLabel}</button>
    </div>
  );
}

function NoticeSection() {
  return (
    <section className="usp-section">
      <div className="usp-section-title">
        <h2>消息推送</h2>
      </div>
      <ul className="usp-notice-card">
        <NoticeRow title="作业到期" desc="作业到截止日期接收消息推送" />
        <NoticeRow title="课堂私信" desc="有老师/同学私信后接受消息推送" />
        <NoticeRow title="话题题型" desc="有老师/同学发起话题后接受消息推送" />
      </ul>
    </section>
  );
}

function NoticeRow({ title, desc }: { title: string; desc: string }) {
  const [checked, setChecked] = React.useState(true);

  return (
    <li>
      <label>{title}</label>
      <div>
        <span>{desc}</span>
        <button
          className={"usp-switch" + (checked ? " checked" : "")}
          type="button"
          role="switch"
          aria-checked={checked}
          onClick={() => setChecked((value) => !value)}
        >
          <span />
        </button>
      </div>
    </li>
  );
}

function textValue(value?: string | null) {
  return value?.trim() || "";
}

function getRoleText(role?: api.User["role"]) {
  if (role === "teacher") return "教师";
  if (role === "student") return "学生";
  return "";
}

function getLoginContact(user: api.User | null): { label: string; value: string; actions: string[] } {
  const account = textValue(user?.account);
  const phone = textValue(user?.phone);
  const email = textValue(user?.email);
  const accountIsEmail = isEmail(account);
  const accountIsPhone = isPhone(account);

  if (accountIsEmail || (!phone && email)) {
    const value = email || (accountIsEmail ? account : "");
    return {
      label: "邮箱",
      value,
      actions: value ? ["更换邮箱", "解绑"] : [],
    };
  }

  const value = phone || (accountIsPhone ? account : "");
  return {
    label: "手机号",
    value,
    actions: value ? ["更换手机号", "解绑"] : [],
  };
}

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isPhone(value: string) {
  return /^1[3-9]\d{9}$/.test(value);
}

function goDashboard(role?: api.User["role"]) {
  navigateToHash(role === "teacher" ? "#/teacher-dashboard" : "#/student-dashboard");
}
