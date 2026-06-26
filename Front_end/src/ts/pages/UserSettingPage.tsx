import React from "react";
import { Bell, BookOpen, Menu } from "lucide-react";
import * as api from "../api";
import UserMenu from "../components/UserMenu";

type SettingTab = "account" | "notice";

type SettingRow = {
  label: string;
  value: React.ReactNode;
};

const defaultAvatar = "/assets/teacher-avatar.png";

export default function UserSettingPage() {
  const [activeTab, setActiveTab] = React.useState<SettingTab>("account");
  const [user, setUser] = React.useState<api.User | null>(() => api.getAuthUser());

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
          {loginContact.actions.length > 0 && (
            <span className="usp-row-actions">
              {loginContact.actions.map((action) => (
                <button type="button" key={action}>{action}</button>
              ))}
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
          <button type="button">修改密码</button>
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
              <SettingSection title="基础信息" action="编辑" rows={profileRows} />
              <SettingSection title="第三方账号绑定" rows={bindRows} />
            </div>
          ) : (
            <div className="usp-tab-panel" role="tabpanel">
              <NoticeSection />
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function SettingSection({ title, action, rows }: { title: string; action?: string; rows: SettingRow[] }) {
  return (
    <section className="usp-section">
      <div className="usp-section-title">
        <h2>{title}</h2>
        {action && <button type="button">{action}</button>}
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
  window.location.hash = role === "teacher" ? "#/teacher-dashboard" : "#/student-dashboard";
}
