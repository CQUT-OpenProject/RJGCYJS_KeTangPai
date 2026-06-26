import React from "react";
import { Bell, BookOpen, Menu, Search } from "lucide-react";
import * as api from "../api";
import UserMenu from "../components/UserMenu";

type SettingTab = "account" | "notice";

type SettingRow = {
  label: string;
  value: React.ReactNode;
};

const fallbackUser: api.User = {
  id: "ktp21849547",
  name: "课堂派用户",
  role: "student",
  avatar: "/assets/teacher-avatar.png",
  school: "未完善",
  phone: "",
  email: "",
};

export default function UserSettingPage() {
  const [activeTab, setActiveTab] = React.useState<SettingTab>("account");
  const [user, setUser] = React.useState<api.User>(() => api.getAuthUser() || fallbackUser);

  React.useEffect(() => {
    api.getProfile()
      .then((res) => {
        setUser(res.data);
        api.updateAuthUser(res.data);
      })
      .catch(() => {});
  }, []);

  const userName = user.name || "课堂派用户";
  const avatar = user.avatar || "/assets/teacher-avatar.png";
  const roleText = user.role === "teacher" ? "教师" : "学生";
  const accountRows: SettingRow[] = [
    { label: "账号", value: user.id || "未完善" },
    {
      label: "所属角色",
      value: (
        <span className="usp-row-value-inline">
          <span>{roleText}</span>
          <button type="button">去设置</button>
        </span>
      ),
    },
    {
      label: "手机号",
      value: (
        <span className="usp-row-value-inline">
          <span>{user.phone || "未完善"}</span>
          <span className="usp-row-actions">
            <button type="button">更换手机号</button>
            <button type="button">解绑</button>
          </span>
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
    { label: roleText === "学生" ? "学号" : "教工号", value: "未完善" },
    { label: "学校", value: user.school || "未完善" },
    { label: "院系", value: <Incomplete /> },
    { label: "专业", value: <Incomplete /> },
    { label: "班级", value: <Incomplete /> },
    { label: "年级", value: "0" },
    { label: "入学时间", value: <Incomplete /> },
  ];
  const bindRows: SettingRow[] = [
    {
      label: "邮箱绑定",
      value: (
        <span className="usp-row-value-inline">
          <span>{user.email || <Incomplete />}</span>
          {!user.email && <button type="button">立即绑定</button>}
        </span>
      ),
    },
    {
      label: "微信绑定",
      value: (
        <span className="usp-row-value-inline">
          <span>已绑定</span>
          <button type="button">解绑</button>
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
          <button className="usp-breadcrumb" type="button" onClick={() => goDashboard(user.role)}>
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
            <h1>{userName}</h1>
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

function Incomplete() {
  return (
    <span className="usp-incomplete">
      <Search size={14} />
      未完善
    </span>
  );
}

function goDashboard(role: api.User["role"]) {
  window.location.hash = role === "teacher" ? "#/teacher-dashboard" : "#/student-dashboard";
}
