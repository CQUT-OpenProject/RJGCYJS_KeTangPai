import React from "react";
import {
  Bell,
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Menu,
} from "lucide-react";
import * as api from "../api";
import UserMenu from "../components/UserMenu";
import { getErrorMessage } from "../utils/authForms";
import { navigateToHash } from "../utils/navigation";

type SettingTab = "account" | "notice";
type DialogType = "phone" | "unbindPhone" | "password" | null;
type ProfileMenu = "educationLevel" | "major" | "grade" | null;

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
const defaultProfileDetails = {
  studentNo: "",
  department: "",
  educationLevel: "",
  major: "",
  className: "",
  grade: "",
  enrollmentDate: "",
};
const educationOptions = ["高等教育", "高职教育", "中等教育", "其它"];
const majorOptions: string[] = [];
const gradeOptions = ["1年级", "2年级", "3年级", "4年级", "5年级", "6年级"];
const weekDays = ["日", "一", "二", "三", "四", "五", "六"];

type ProfileDetails = typeof defaultProfileDetails;
type ProfileForm = ProfileDetails & {
  name: string;
  school: string;
};

/** 用户设置页 */
export default function UserSettingPage() {
  const [activeTab, setActiveTab] = React.useState<SettingTab>("account");
  const [user, setUser] = React.useState<api.User | null>(() => api.getAuthUser());
  const [dialog, setDialog] = React.useState<DialogType>(null);
  const [saving, setSaving] = React.useState(false);
  const [sendingCode, setSendingCode] = React.useState(false);
  const [formError, setFormError] = React.useState("");
  const [formMessage, setFormMessage] = React.useState("");
  const [profileEditing, setProfileEditing] = React.useState(false);
  const [profileMenu, setProfileMenu] = React.useState<ProfileMenu>(null);
  const [datePickerOpen, setDatePickerOpen] = React.useState(false);
  const [calendarMonth, setCalendarMonth] = React.useState(() => firstDayOfMonth(new Date()));
  const [profileDetails, setProfileDetails] = React.useState<ProfileDetails>(defaultProfileDetails);
  const [phoneForm, setPhoneForm] = React.useState({ phone: "", code: "", currentPassword: "" });
  const [passwordForm, setPasswordForm] = React.useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [profileForm, setProfileForm] = React.useState<ProfileForm>(() => createProfileForm(api.getAuthUser(), defaultProfileDetails));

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
  /** 打开弹窗 */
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
  };
  /** 关闭弹窗 */
  const closeDialog = () => {
    if (saving || sendingCode) return;
    setDialog(null);
    setFormError("");
    setFormMessage("");
  };
  /** 保存后关闭 */
  const closeAfterSuccess = () => {
    setDialog(null);
    setFormError("");
    setFormMessage("");
  };
  /** 写入用户信息 */
  const applyUser = (nextUser: api.User) => {
    setUser(nextUser);
    api.updateAuthUser(nextUser);
  };
  /** 进入编辑模式 */
  const openProfileEditor = () => {
    setProfileForm(createProfileForm(user, profileDetails));
    setProfileEditing(true);
    setProfileMenu(null);
    setDatePickerOpen(false);
    setFormError("");
    setFormMessage("");
  };
  /** 取消编辑 */
  const cancelProfileEditor = () => {
    if (saving) return;
    setProfileEditing(false);
    setProfileMenu(null);
    setDatePickerOpen(false);
    setFormError("");
    setFormMessage("");
  };
  /** 更新表单字段 */
  const updateProfileField = (field: keyof ProfileForm, value: string) => {
    setProfileForm((form) => ({ ...form, [field]: value }));
  };
  /** 切换菜单 */
  const toggleProfileMenu = (menu: ProfileMenu) => {
    setDatePickerOpen(false);
    setProfileMenu((current) => (current === menu ? null : menu));
  };
  /** 切换日历 */
  const toggleDatePicker = () => {
    setProfileMenu(null);
    setDatePickerOpen((open) => !open);
  };
  /** 发送验证码 */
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
  /** 提交手机号 */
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
  /** 提交解绑 */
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
  /** 提交密码修改 */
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
  /** 提交资料保存 */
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
      setProfileDetails({
        studentNo: profileForm.studentNo.trim(),
        department: profileForm.department.trim(),
        educationLevel: profileForm.educationLevel.trim(),
        major: profileForm.major.trim(),
        className: profileForm.className.trim(),
        grade: profileForm.grade.trim(),
        enrollmentDate: profileForm.enrollmentDate.trim(),
      });
      setProfileEditing(false);
      setProfileMenu(null);
      setDatePickerOpen(false);
      closeAfterSuccess();
    } catch (err) {
      setFormError(getErrorMessage(err, "基础信息保存失败"));
    } finally {
      setSaving(false);
    }
  };
  const phone = textValue(user?.phone);
  const email = textValue(user?.email);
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
      label: "手机号",
      value: (
        <span className="usp-row-value-inline">
          {phone ? <span>{phone}</span> : <IncompleteValue />}
          <span className="usp-row-actions">
            <button type="button" onClick={() => openDialog("phone")}>
              {phone ? "更换手机号" : "立即绑定"}
            </button>
            {phone && <button type="button" onClick={() => openDialog("unbindPhone")}>解绑</button>}
          </span>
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
    { label: "姓名", value: displayValue(userName) },
    { label: roleText === "教师" ? "教工号" : "学号", value: displayValue(profileDetails.studentNo) },
    { label: "学校", value: displayValue(textValue(user?.school)) },
    { label: "院系", value: displayValue(profileDetails.department) },
    { label: "专业", value: displayValue(profileDetails.major) },
    { label: "班级", value: displayValue(profileDetails.className) },
    { label: "年级", value: displayValue(profileDetails.grade) },
    { label: "入学时间", value: displayValue(profileDetails.enrollmentDate) },
  ];
  const bindRows: SettingRow[] = [
    {
      label: "邮箱绑定",
      value: (
        <span className="usp-row-value-inline">
          {email ? <span>{email}</span> : <IncompleteValue />}
          <button type="button">{email ? "解绑" : "立即绑定"}</button>
        </span>
      ),
    },
    {
      label: "微信绑定",
      value: (
        <span className="usp-row-value-inline">
          <IncompleteValue />
          <button type="button">立即绑定</button>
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
              <ProfileSettingSection
                rows={profileRows}
                editing={profileEditing}
                saving={saving}
                error={formError}
                form={profileForm}
                activeMenu={profileMenu}
                datePickerOpen={datePickerOpen}
                calendarMonth={calendarMonth}
                onEdit={openProfileEditor}
                onCancel={cancelProfileEditor}
                onSubmit={submitProfile}
                onFieldChange={updateProfileField}
                onToggleMenu={toggleProfileMenu}
                onToggleDatePicker={toggleDatePicker}
                onCalendarMonthChange={setCalendarMonth}
                onDateSelect={(date) => {
                  updateProfileField("enrollmentDate", formatDate(date));
                  setDatePickerOpen(false);
                }}
              />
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
    </main>
  );
}

/** 设置分组 */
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

/** 资料设置区 */
function ProfileSettingSection({
  rows,
  editing,
  saving,
  error,
  form,
  activeMenu,
  datePickerOpen,
  calendarMonth,
  onEdit,
  onCancel,
  onSubmit,
  onFieldChange,
  onToggleMenu,
  onToggleDatePicker,
  onCalendarMonthChange,
  onDateSelect,
}: {
  rows: SettingRow[];
  editing: boolean;
  saving: boolean;
  error: string;
  form: ProfileForm;
  activeMenu: ProfileMenu;
  datePickerOpen: boolean;
  calendarMonth: Date;
  onEdit: () => void;
  onCancel: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onFieldChange: (field: keyof ProfileForm, value: string) => void;
  onToggleMenu: (menu: ProfileMenu) => void;
  onToggleDatePicker: () => void;
  onCalendarMonthChange: (date: Date) => void;
  onDateSelect: (date: Date) => void;
}) {
  const selectedDate = parseDate(form.enrollmentDate);

  return (
    <section className="usp-section usp-profile-section">
      <form className="usp-section-form" onSubmit={onSubmit}>
        <div className="usp-section-title">
          <h2>基础信息</h2>
          {editing ? (
            <span className="usp-title-actions">
              <button className="usp-title-btn" type="button" disabled={saving} onClick={onCancel}>
                取消
              </button>
              <button className="usp-title-btn primary" type="submit" disabled={saving}>
                保存
              </button>
            </span>
          ) : (
            <button type="button" onClick={onEdit}>编辑</button>
          )}
        </div>
        {editing && error ? <p className="usp-inline-error" role="alert">{error}</p> : null}
        <ul className="usp-form-card">
          {editing ? (
            <>
              <ProfileEditRow label="姓名">
                <ProfileTextField
                  id="usp-profile-name"
                  value={form.name}
                  maxLength={8}
                  placeholder="请输入内容"
                  disabled={saving}
                  onChange={(value) => onFieldChange("name", value)}
                />
              </ProfileEditRow>
              <ProfileEditRow label="学号">
                <ProfileTextField
                  id="usp-profile-student-no"
                  value={form.studentNo}
                  maxLength={20}
                  placeholder="请输入内容"
                  disabled={saving}
                  onChange={(value) => onFieldChange("studentNo", value)}
                />
              </ProfileEditRow>
              <ProfileEditRow label="学校">
                <ProfileTextField
                  id="usp-profile-school"
                  value={form.school}
                  placeholder="请输入内容"
                  disabled={saving}
                  onChange={(value) => onFieldChange("school", value)}
                />
              </ProfileEditRow>
              <ProfileEditRow label="院系">
                <ProfileTextField
                  id="usp-profile-department"
                  value={form.department}
                  placeholder="请输入内容"
                  disabled={saving}
                  onChange={(value) => onFieldChange("department", value)}
                />
              </ProfileEditRow>
              <ProfileEditRow label="专业">
                <span className="usp-major-controls">
                  <ProfileSelect
                    value={form.educationLevel}
                    options={educationOptions}
                    open={activeMenu === "educationLevel"}
                    disabled={saving}
                    onToggle={() => onToggleMenu("educationLevel")}
                    onSelect={(value) => {
                      onFieldChange("educationLevel", value);
                      onToggleMenu(null);
                    }}
                  />
                  <ProfileSelect
                    value={form.major}
                    options={majorOptions}
                    open={activeMenu === "major"}
                    disabled={saving}
                    onToggle={() => onToggleMenu("major")}
                    onSelect={(value) => {
                      onFieldChange("major", value);
                      onToggleMenu(null);
                    }}
                  />
                </span>
              </ProfileEditRow>
              <ProfileEditRow label="班级">
                <ProfileTextField
                  id="usp-profile-class"
                  value={form.className}
                  placeholder="请输入内容"
                  disabled={saving}
                  onChange={(value) => onFieldChange("className", value)}
                />
              </ProfileEditRow>
              <ProfileEditRow label="年级">
                <ProfileSelect
                  value={form.grade}
                  options={gradeOptions}
                  open={activeMenu === "grade"}
                  disabled={saving}
                  onToggle={() => onToggleMenu("grade")}
                  onSelect={(value) => {
                    onFieldChange("grade", value);
                    onToggleMenu(null);
                  }}
                />
              </ProfileEditRow>
              <ProfileEditRow label="入学时间">
                <span className="usp-field-control">
                  <button
                    className={"usp-date-control" + (form.enrollmentDate ? "" : " placeholder")}
                    type="button"
                    disabled={saving}
                    aria-expanded={datePickerOpen}
                    onClick={onToggleDatePicker}
                  >
                    <span>{form.enrollmentDate || "选择日期"}</span>
                    <CalendarDays size={16} />
                  </button>
                  {datePickerOpen ? (
                    <DatePickerPanel
                      month={calendarMonth}
                      selectedDate={selectedDate}
                      onMonthChange={onCalendarMonthChange}
                      onSelect={onDateSelect}
                    />
                  ) : null}
                </span>
              </ProfileEditRow>
            </>
          ) : (
            rows.map((row) => (
              <li key={row.label}>
                <label>{row.label}</label>
                <p>{row.value}</p>
              </li>
            ))
          )}
        </ul>
      </form>
    </section>
  );
}

/** 行内容包装 */
function ProfileEditRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <li>
      <label>{label}</label>
      <p className="usp-input-cell">{children}</p>
    </li>
  );
}

/** 输入文本框 */
function ProfileTextField({
  id,
  value,
  placeholder,
  maxLength,
  disabled,
  onChange,
}: {
  id: string;
  value: string;
  placeholder: string;
  maxLength?: number;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const nextValue = maxLength ? value.slice(0, maxLength) : value;

  return (
    <span className={"usp-field-control" + (maxLength ? " has-count" : "")}>
      <input
        id={id}
        value={nextValue}
        maxLength={maxLength}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(event) => onChange(maxLength ? event.target.value.slice(0, maxLength) : event.target.value)}
      />
      {maxLength ? <span className="usp-input-count">{nextValue.length}/{maxLength}</span> : null}
    </span>
  );
}

/** 下拉选择器 */
function ProfileSelect({
  value,
  options,
  open,
  disabled,
  onToggle,
  onSelect,
}: {
  value: string;
  options: string[];
  open: boolean;
  disabled: boolean;
  onToggle: () => void;
  onSelect: (value: string) => void;
}) {
  return (
    <span className="usp-field-control select">
      <button
        className={"usp-select-control" + (value ? "" : " placeholder")}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={onToggle}
      >
        <span>{value || "请选择"}</span>
        <ChevronDown size={16} />
      </button>
      {open ? (
        <span className="usp-select-dropdown" role="listbox">
          {options.length ? (
            options.map((option) => (
              <button
                className={option === value ? "selected" : ""}
                type="button"
                role="option"
                aria-selected={option === value}
                key={option}
                onClick={() => onSelect(option)}
              >
                {option}
              </button>
            ))
          ) : (
            <span className="usp-select-empty">无数据</span>
          )}
        </span>
      ) : null}
    </span>
  );
}

/** 日期选择面板 */
function DatePickerPanel({
  month,
  selectedDate,
  onMonthChange,
  onSelect,
}: {
  month: Date;
  selectedDate: Date | null;
  onMonthChange: (date: Date) => void;
  onSelect: (date: Date) => void;
}) {
  const cells = getCalendarCells(month);

  return (
    <span className="usp-date-panel">
      <span className="usp-date-header">
        <button type="button" aria-label="上一年" onClick={() => onMonthChange(addYears(month, -1))}>
          <ChevronsLeft size={14} />
        </button>
        <button type="button" aria-label="上一月" onClick={() => onMonthChange(addMonths(month, -1))}>
          <ChevronLeft size={14} />
        </button>
        <span className="usp-date-current">
          <span>{month.getFullYear()} 年</span>
          <span>{month.getMonth() + 1} 月</span>
        </span>
        <button type="button" aria-label="下一月" onClick={() => onMonthChange(addMonths(month, 1))}>
          <ChevronRight size={14} />
        </button>
        <button type="button" aria-label="下一年" onClick={() => onMonthChange(addYears(month, 1))}>
          <ChevronsRight size={14} />
        </button>
      </span>
      <span className="usp-date-grid">
        {weekDays.map((day) => <span className="usp-date-week" key={day}>{day}</span>)}
        {cells.map((cell) => {
          const className = [
            "usp-date-cell",
            isSameMonth(cell, month) ? "" : "muted",
            isSameDay(cell, new Date()) ? "today" : "",
            selectedDate && isSameDay(cell, selectedDate) ? "selected" : "",
          ].filter(Boolean).join(" ");

          return (
            <button className={className} type="button" key={cell.toISOString()} onClick={() => onSelect(cell)}>
              <span>{cell.getDate()}</span>
            </button>
          );
        })}
      </span>
    </span>
  );
}

/** 弹窗容器 */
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

/** 对话状态 */
function DialogStatus({ error, message }: { error: string; message: string }) {
  if (error) return <p className="usp-dialog-error" role="alert">{error}</p>;
  if (message) return <p className="usp-dialog-message">{message}</p>;
  return null;
}

/** 对话按钮区 */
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

/** 通知设置 */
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

/** 通知条目 */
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

/** 安全读取字符串 */
function textValue(value?: string | null) {
  return value?.trim() || "";
}

/** 空值展示 */
function displayValue(value: string) {
  return value ? value : <IncompleteValue />;
}

/** 不完整标记 */
function IncompleteValue() {
  return (
    <span className="usp-incomplete">
      <span className="usp-warning-dot">!</span>
      <span>未完善</span>
    </span>
  );
}

/** 初始化资料表 */
function createProfileForm(user: api.User | null, details: ProfileDetails): ProfileForm {
  return {
    name: textValue(user?.name),
    school: textValue(user?.school),
    studentNo: details.studentNo,
    department: details.department,
    educationLevel: details.educationLevel || educationOptions[0],
    major: details.major,
    className: details.className,
    grade: details.grade,
    enrollmentDate: details.enrollmentDate,
  };
}

/** 月初日期 */
function firstDayOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

/** 月份偏移 */
function addMonths(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

/** 年份偏移 */
function addYears(date: Date, amount: number) {
  return new Date(date.getFullYear() + amount, date.getMonth(), 1);
}

/** 生成日历格 */
function getCalendarCells(month: Date) {
  const first = firstDayOfMonth(month);
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay());

  return Array.from({ length: 42 }, (_, index) => (
    new Date(start.getFullYear(), start.getMonth(), start.getDate() + index)
  ));
}

/** 格式化日期 */
function formatDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** 解析日期 */
function parseDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

/** 判断同月 */
function isSameMonth(left: Date, right: Date) {
  return left.getFullYear() === right.getFullYear() && left.getMonth() === right.getMonth();
}

/** 判断同日 */
function isSameDay(left: Date, right: Date) {
  return isSameMonth(left, right) && left.getDate() === right.getDate();
}

/** 角色文案 */
function getRoleText(role?: api.User["role"]) {
  if (role === "teacher") return "教师";
  if (role === "student") return "学生";
  return "";
}

/** 跳转控制台 */
function goDashboard(role?: api.User["role"]) {
  navigateToHash(role === "teacher" ? "#/teacher-dashboard" : "#/student-dashboard");
}
