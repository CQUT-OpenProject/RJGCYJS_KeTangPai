import React from "react";
import ReactDOM from "react-dom/client";
import {
  ArrowRight,
  BookOpenCheck,
  Boxes,
  Building2,
  Bell,
  CalendarDays,
  CirclePlay,
  Check,
  ClipboardCheck,
  Download,
  Eye,
  FileText,
  GraduationCap,
  HelpCircle,
  Layers3,
  ListTree,
  MessageCircle,
  MoreHorizontal,
  Newspaper,
  PenLine,
  Plus,
  Presentation,
  Settings,
  Search,
  Share2,
  Sparkles,
  Trophy,
  UsersRound,
  Video,
} from "lucide-react";
import "./styles.css";
import "./student-dashboard-styles.css";
import * as api from "./ts/api";
import TargetCursor from "./TargetCursor";
import "./TargetCursor.css";
import { Suspense, lazy } from "react";
const Lanyard = lazy(() => import("./ts/Lanyard"));
import "./Lanyard.css";

type Product = {
  chip: string;
  name: string;
  tagline: string;
  desc: string[];
  tags: string[];
  color: string;
  featured?: boolean;
};

type Card = {
  icon: React.ReactNode;
  title: string;
  detail: string;
};

type CourseRecord = {
  semester: string;
  name: string;
  classInfo: string;
  joinCode: string;
  instructor: string;
  type?: "mixed" | "student" | "teacher";
  members?: number;
};

const products: Product[] = [
  {
    chip: "课堂",
    name: "课堂派",
    tagline: "在线教学 · 作业考试 · 课堂互动",
    desc: ["全流程课堂管理工具，覆盖课前、课中、课后。", "作业查重、批阅、成绩统计一站完成。", "互动讨论与学习数据同步沉淀。"],
    tags: ["作业", "考试", "互动"],
    color: "#2563eb",
  },
  {
    chip: "AI",
    name: "AI 助教",
    tagline: "智能批改 · 智能出题 · 学情分析",
    desc: ["结合课程资源构建教学智能体。", "自动生成试题、讲义和学习建议。", "辅助教师提升备课和反馈效率。"],
    tags: ["AI批改", "AI出题", "分析"],
    color: "#7c3aed",
  },
  {
    chip: "知识库",
    name: "多模态知识库",
    tagline: "资源汇聚 · 知识建模 · 精准测评",
    desc: ["统一汇聚多模态教学资源。", "构建体系化知识点和能力图谱。", "测试结果映射掌握程度。"],
    tags: ["多模态", "知识点", "测评"],
    color: "#059669",
  },
  {
    chip: "一体机",
    name: "课堂派教学服务平台一体机",
    tagline: "私有交付 · 极致算力 · 极简运维",
    desc: ["软硬一体交付，开箱即用。", "本地化高性能算力引擎，核心数据更安全。", "极简架构支持高并发教学场景。"],
    tags: ["一体机", "私有部署", "高性能"],
    color: "#0f172a",
    featured: true,
  },
];

const blendCards: Card[] = [
  { icon: <PenLine />, title: "作业", detail: "81 种文档格式作业在线展示和批阅，实时查重，精准对比，自动管理成绩。" },
  { icon: <FileText />, title: "考试/练习", detail: "单选、多选、填空、简答等题型，支持题库随机抽题、限时考试和防作弊模式。" },
  { icon: <BookOpenCheck />, title: "课件资料", detail: "课件、资料、话题、公告等教学内容统一管理，提升备课效率。" },
  { icon: <MessageCircle />, title: "课中互动", detail: "支持发言、弹幕、抢答、提问、讨论、黑板、画笔标注课堂要点。" },
  { icon: <GraduationCap />, title: "考勤签到", detail: "二维码、数字口令、GPS 等多种考勤形式，签到数据自动生成并导出。" },
  { icon: <UsersRound />, title: "成绩管理", detail: "汇总互动数据、平时成绩和期末成绩，形成可追踪的学习档案。" },
  { icon: <Sparkles />, title: "学情分析", detail: "从作业、测试和课堂互动中呈现学生掌握情况，辅助精准教学。" },
  { icon: <Layers3 />, title: "教学归档", detail: "教学活动、资料与数据持续沉淀，支持课程复用和质量建设。" },
];

const wisdomCards: Card[] = [
  { icon: <Sparkles />, title: "AI 智能体", detail: "面向教学场景定制 AI 助教、AI 批改、AI 出题等应用。" },
  { icon: <Boxes />, title: "知识图谱", detail: "把课程内容转化为结构化知识关系，连接资源、题目与能力点。" },
  { icon: <BookOpenCheck />, title: "智慧课程", detail: "沉浸式课程门户呈现课程建设成果、团队、教材与学习数据。" },
  { icon: <GraduationCap />, title: "教学数据", detail: "以数据驱动课程改进，支撑个性化学习路径和质量评价。" },
];

const mechanismFeatures = [
  ["机构空间", "面向院校和机构统一开课、统一管理。"],
  ["本地化部署", "支持私有化部署，满足数据安全和内网教学场景。"],
  ["教学运营", "提供课程、教师、学生、数据的系统化运营能力。"],
  ["服务支持", "从上线交付到日常运维提供持续服务。"],
];

const news = [
  {
    title: "爱课互动携手麒麟软件启动教育生态5.0计划",
    img: "/assets/news-ecosystem.jpeg",
    date: "2025-12-09",
    text: "围绕教育数字化生态建设，持续探索国产化教育技术服务。",
  },
  {
    title: "课堂派再次喜获“国家级优秀案例”荣誉",
    img: "/assets/news-case.png",
    date: "2025-11-17",
    text: "课堂派凭借产品能力和应用成效再次获得行业认可。",
  },
  {
    title: "国家级典型解决方案：课堂派成功入围工信部信创解决方案",
    img: "/assets/news-solution.png",
    date: "2025-03-31",
    text: "以稳定、安全、可信的产品体系助力教育场景数字化升级。",
  },
];

function App() {
  const path = window.location.pathname;
  const getHash = () => window.location.hash;
  const [hash, setHash] = React.useState(getHash);

  React.useEffect(() => {
    const onHashChange = () => { setHash(getHash()); };
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("popstate", onHashChange);
    return () => {
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("popstate", onHashChange);
    };
  }, []);

  let page: React.ReactNode;

  if (path === "/regist" || hash === "#/regist") {
    page = <RegisterPage />;
  } else if (hash && hash.startsWith("#/teacher-course/")) {
    page = <TeacherCourseDetail />;
  } else if (hash && hash.startsWith("#/course/")) {
    page = <StudentCourseDetail />;
  } else if (path === "/teacher-dashboard" || hash === "#/teacher-dashboard") {
    page = <TeacherDashboard />;
  } else if (path === "/student-dashboard" || hash === "#/student-dashboard") {
    page = <StudentDashboard />;
  } else if (path === "/login" || hash === "#/login") {
    page = <LoginPage />;
  } else {
    page = (
      <div className="site-shell">
        <Header />
        <main className="official-website">
          <BackgroundDecor />
          <Hero />
          <Products />
          <Blend />
          <Wisdom />
          <Mechanism />
          <News />
          <CTA />
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <>
      {page}
      <TargetCursor
        targetSelector="button, a, input, textarea, .td-home-course-card, .teacher-course-card-row, .td-card-link-overlay, .ai-suggestion-chip"
        spinDuration={3}
        hideDefaultCursor={true}
        parallaxOn={true}
        cursorColor="#4f7cff"
        cursorColorOnTarget="#6c5ce7"
      />
    </>
  );
}

function Header() {
  return (
    <header className="portal-header">
      <a className="logo" href="#top" aria-label="课堂派">
        <img src="/assets/logo_blue.png" alt="课堂派" />
      </a>
      <nav>
        {["首页", "产品矩阵", "解决方案", "渠道合作", "会员权益", "帮助中心"].map((item) => (
          <a key={item} href={`#${item}`}>
            {item}
          </a>
        ))}
      </nav>
      <div className="header-actions">
        <a className="ghost-button" href="/login">登录</a>
        <a className="register-button" href="/#/regist">注册</a>
      </div>
    </header>
  );
}

function BackgroundDecor() {
  return (
    <div className="bg-decoration" aria-hidden="true">
      <div className="grid-pattern" />
      <div className="glow-orb glow-orb-1" />
      <div className="glow-orb glow-orb-2" />
      <div className="glow-orb glow-orb-3" />
      <div className="glow-orb glow-orb-4" />
    </div>
  );
}

function Hero() {
  return (
    <section className="hero-section" id="top">
      <div className="hero-badge"><span /> SIMPLE & POWERFUL CLASSROOM</div>
      <h1>
        <span>课堂派</span>
        <strong>简单好用的互动课堂管理工具</strong>
      </h1>
      <p>让教学更简单，让课堂更精彩<br />覆盖课前、课中、课后的智慧教学服务平台</p>
      <div className="hero-actions">
        <button className="btn-primary" onClick={() => { window.location.hash = "#/login"; }}>立即体验 <ArrowRight size={20} /></button>
        <button className="btn-secondary" onClick={() => { document.getElementById("产品矩阵")?.scrollIntoView({ behavior: "smooth" }); }}>了解更多</button>
      </div>
      <div className="stats-container">
        {[
          ["6000+", "合作院校"],
          ["3000万+", "师生用户"],
          ["8000万+", "教学活动"],
          ["20万+", "课程资源"],
        ].map(([value, label]) => (
          <div className="stat-item" key={label}>
            <span className="stat-value">{value}</span>
            <span className="stat-label">{label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function SectionHeader({ badge, title, desc, icon }: { badge: string; title: string; desc: string; icon: React.ReactNode }) {
  return (
    <div className="section-header">
      <div className="section-badge">{icon}<span>{badge}</span></div>
      <h2>{title}</h2>
      <p>{desc}</p>
    </div>
  );
}

function Products() {
  return (
    <section className="products-section" id="产品矩阵">
      <SectionHeader badge="PRODUCT MATRIX" title="产品矩阵" desc="面向不同教学场景，提供完整的数字化教学产品与解决方案" icon={<Boxes size={16} />} />
      <div className="products-grid">
        {products.map((item) => (
          <article className={`product-card ${item.featured ? "featured" : ""}`} style={{ "--accent": item.color } as React.CSSProperties} key={item.name}>
            <div className="card-header">
              <div className="icon-wrapper"><Boxes /></div>
              <span className="chip">{item.chip}</span>
            </div>
            <div className="card-content">
              <h3>{item.name}</h3>
              <p className="tagline">{item.tagline}</p>
              <div className="features">
                {item.desc.map((text) => <p key={text}><span />{text}</p>)}
              </div>
            </div>
            <div className="card-footer">
              <div>{item.tags.map((tag) => <span className="tech-tag" key={tag}>{tag}</span>)}</div>
              <button onClick={() => api.getProducts().catch(() => {})}>了解详情 <ArrowRight size={16} /></button>
            </div>
          </article>
        ))}
      </div>
      <button className="view-all" onClick={() => api.getProducts().catch(() => {})}>查看全部产品与解决方案 <ArrowRight size={20} /></button>
    </section>
  );
}

function Blend() {
  return (
    <section className="blend-section">
      <SectionHeader badge="FULL PROCESS" title="混合教学全过程管理" desc="课前、课中、课后，线上线下，教学场景全过程管理" icon={<Layers3 size={16} />} />
      <div className="blend-grid">
        {blendCards.map((item) => <FeatureCard key={item.title} item={item} />)}
      </div>
    </section>
  );
}

function Wisdom() {
  return (
    <section className="wisdom-section">
      <SectionHeader badge="SMART PLATFORM" title="智慧教学平台" desc="AI 能力与课程资源深度结合，构建更智能的教学新体验" icon={<Sparkles size={16} />} />
      <div className="wisdom-grid">
        {wisdomCards.map((item) => <FeatureCard key={item.title} item={item} />)}
      </div>
      <div className="wisdom-actions">
        <button className="btn-secondary" onClick={() => { document.getElementById("产品矩阵")?.scrollIntoView({ behavior: "smooth" }); }}>了解详细</button>
        <button className="btn-primary" onClick={() => { window.location.hash = "#/regist"; }}>立即注册</button>
      </div>
    </section>
  );
}

function FeatureCard({ item }: { item: Card }) {
  return (
    <article className="feature-card">
      <div className="card-glow" />
      <div className="feature-icon">{item.icon}</div>
      <h3>{item.title}</h3>
      <p>{item.detail}</p>
      <div className="card-shine" />
    </article>
  );
}

function Mechanism() {
  return (
    <section className="mechanism-section" id="解决方案">
      <div className="mechanism-visual">
        <img src="/assets/mecShow.png" alt="机构版展示" />
      </div>
      <div className="mechanism-info">
        <div className="section-badge light"><Building2 size={16} /><span>ENTERPRISE</span></div>
        <h2>机构版解决方案</h2>
        <p>为院校和机构提供专属教学平台、管理空间与本地化部署服务。</p>
        <ul>
          {mechanismFeatures.map(([title, detail]) => (
            <li key={title}>
              <span><Check size={17} /></span>
              <div><strong>{title}</strong><p>{detail}</p></div>
            </li>
          ))}
        </ul>
        <div className="mechanism-actions">
          <button className="btn-secondary" onClick={() => { window.location.hash = "#/regist"; }}>了解详细</button>
          <button className="btn-primary" onClick={() => { window.location.hash = "#/regist"; }}>申请试用</button>
        </div>
      </div>
    </section>
  );
}

function News() {
  return (
    <section className="news-section" id="帮助中心">
      <SectionHeader badge="NEWS UPDATES" title="新闻动态" desc="了解课堂派最新产品动态与行业实践" icon={<Newspaper size={16} />} />
      <div className="news-grid">
        {news.map((item) => (
          <article className="news-card" key={item.title}>
            <div className="news-image">
              <img src={item.img} alt={item.title} />
              <span>{item.date}</span>
            </div>
            <div className="news-content">
              <h3>{item.title}</h3>
              <p>{item.text}</p>
              <button onClick={() => api.getNewsDetail(item.title).catch(() => {})}>查看详情 <ArrowRight size={16} /></button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="cta-section">
      <div className="cta-content">
        <div className="cta-icon"><Layers3 /></div>
        <h2>开启智慧教学新体验</h2>
        <p>课堂派帮助教师高效管理课堂，帮助学校沉淀高质量教学数据。</p>
        <div>
          <button className="glass-button" onClick={() => { window.location.href = "mailto:service@ketangpai.com"; }}>联系课堂派</button>
          <a className="glow-button" href="/#/regist">免费注册 <ArrowRight size={18} /></a>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="portal-footer">
      <div className="footer-main">
        <div>
          <img src="/assets/logo_blue.png" alt="课堂派" />
          <div className="footer-links">
            {["关于我们", "服务条款", "产品动态", "浏览器下载", "语言"].map((item) => <a key={item} href="#" onClick={(e) => { e.preventDefault(); api.getProducts().catch(() => {}); }}>{item}</a>)}
          </div>
        </div>
        <div className="contact">
          <strong>联系我们</strong>
          <p>客服时间：周一至周五 9:00-18:00</p>
          <p>电话：400-008-1078</p>
          <p>邮箱：service@ketangpai.com</p>
        </div>
        <div className="qr">
          <img src="/assets/paipaikefu.png" alt="客服派派" />
          <span>客服派派</span>
        </div>
        <div className="qr">
          <img src="/assets/portalQRcode.png" alt="扫码移动教学" />
          <span>扫码移动教学</span>
        </div>
      </div>
      <div className="copyright">Copyright ? ketangpai.com</div>
    </footer>
  );
}

function LoginPage() {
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
      <button className="login-submit" type="button" onClick={async () => {
        const account = (document.querySelector('input[aria-label="账号"]') as HTMLInputElement)?.value || "";
        const password = (document.querySelector('input[aria-label="密码"]') as HTMLInputElement)?.value || "";
        try {
          const res = await api.login({ loginType: "account", account, password });
          const role = res.data.user.role;
          window.location.hash = role === "teacher" ? "#/teacher-dashboard" : "#/student-dashboard";
        } catch {
          if (account === "1" && password === "1") { window.location.hash = "#/student-dashboard"; } else if (account === "2" && password === "2") { window.location.hash = "#/teacher-dashboard"; } else { window.location.hash = "#/student-dashboard"; }
        }
      }}>登录</button>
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
      <button className="login-submit" type="button" onClick={async () => {
        const phone = (document.querySelector('input[aria-label="手机号"]') as HTMLInputElement)?.value || "";
        const code = (document.querySelector('input[aria-label="验证码"]') as HTMLInputElement)?.value || "";
        try {
          const res = await api.login({ loginType: "sms", phone, code });
          const role = res.data.user.role;
          window.location.hash = role === "teacher" ? "#/teacher-dashboard" : "#/student-dashboard";
        } catch {
          window.location.hash = "#/student-dashboard";
        }
      }}>登录</button>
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


function RegisterPage() {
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
              <button type="button" className="pw-toggle" onClick={() => setShowPw(!showPw)} title={showPw ? "隐藏密码" : "显示密码"}>
                {showPw ? "?" : "?"}
              </button>
            </div>

            <div className="pw-input-wrapper">
              <input
                aria-label="确认密码"
                type={showPw2 ? "text" : "password"}
                placeholder="请再次输入密码确认"
              />
              <button type="button" className="pw-toggle" onClick={() => setShowPw2(!showPw2)} title={showPw2 ? "隐藏密码" : "显示密码"}>
                {showPw2 ? "?" : "?"}
              </button>
            </div>

            <div className="identity-selector">
              <p>选择身份</p>
              <label className="identity-option">
                <input type="radio" name="role" value="teacher" checked={role === "teacher"} onChange={() => setRole("teacher")} />
                老师
              </label>
              <label className="identity-option">
                <input type="radio" name="role" value="student" checked={role === "student"} onChange={() => setRole("student")} />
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

            <button className="login-submit" type="button" onClick={async () => {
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
            }}>注册</button>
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



// Global course data store for routing
const teacherCourseData: CourseRecord[] = [
  { semester: "2025-2026 第二学期", name: "熟悉 互动课堂", classInfo: "互动课堂实践课程", joinCode: "Y3ER74", instructor: "邢欣来", members: 20, type: "teacher" },
];

var courseData: CourseRecord[] = [
  { semester: "2025-2026 第二学期", name: "高级Java开发技术", classInfo: "124230201-02", joinCode: "URFBKM", instructor: "邢欣来", type: "mixed" },
  { semester: "2025-2026 第二学期", name: "计算机组成原理", classInfo: "软件工程24级一二班", joinCode: "92REA5", instructor: "蒋鑫", type: "student" },
  { semester: "2024-2025 第一学期", name: "软件工程", classInfo: "124230201-02", joinCode: "EHNCA2", instructor: "陈艳", type: "student" },
  { semester: "2024-2025 第一学期", name: "软件工程专业导论", classInfo: "124230201/02/03/04", joinCode: "7FB4V5", instructor: "张金荣", type: "student" },
  { semester: "2024-2025 第一学期", name: "计算机技能训练", classInfo: "124230201,02,03,04", joinCode: "U4UTJN", instructor: "张金荣", type: "student" },
  { semester: "2024-2025 第一学期", name: "程序设计基础（C语言）", classInfo: "124230201,02,03,04", joinCode: "9K57Y9", instructor: "张金荣", type: "student" },
];




// ===================== AI 辅助组件（3D 翻转卡片模式）=====================
const QUICK_COMMANDS = [
  { label: "批改作业", prompt: "请帮我批改作业", color: "#4f7cff" },
  { label: "全班检查", prompt: "请帮我进行全班检查", color: "#8b5cf6" },
  { label: "学情分析", prompt: "请帮我做学情分析", color: "#10b981" },
  { label: "询问其他", prompt: "请帮我解答问题", color: "#f59e0b" },
];

function AiAssistant({ pageType, pageData }: { pageType: string; pageData: Record<string, unknown> }) {
  const [flipped, setFlipped] = React.useState(false);
  const [viewState, setViewState] = React.useState<"idle" | "chat">("idle");
  const [input, setInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [messages, setMessages] = React.useState<api.AiMessage[]>([]);
  const [expanded, setExpanded] = React.useState(false);
  const [currentCmd, setCurrentCmd] = React.useState("");
  const pointerDownRef = React.useRef<{ x: number; y: number } | null>(null);

  const handlePointerDown = (e: React.PointerEvent) => {
    pointerDownRef.current = { x: e.clientX, y: e.clientY };
  };
  const handlePointerUp = (e: React.PointerEvent) => {
    if (!pointerDownRef.current) return;
    const dx = e.clientX - pointerDownRef.current.x;
    const dy = e.clientY - pointerDownRef.current.y;
    if (Math.sqrt(dx * dx + dy * dy) < 5 && !flipped) setFlipped(true);
    pointerDownRef.current = null;
  };

  const handleSend = async (text: string, historyOverride?: api.AiMessage[]) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    const userMsg: api.AiMessage = { role: "user", content: trimmed, timestamp: new Date().toISOString() };
    const base = historyOverride !== undefined ? historyOverride : messages;
    const newHistory = [...base, userMsg];
    setMessages(newHistory);
    setInput("");
    setLoading(true);
    setExpanded(false);
    try {
      const res = await api.aiChat({ pageType, pageData, message: trimmed, history: newHistory });
      setMessages((prev) => [...prev, { role: "assistant", content: res.data.reply, timestamp: new Date().toISOString() }]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: "抱歉，AI 助手暂时不可用，请稍后再试。", timestamp: new Date().toISOString() }]);
    } finally { setLoading(false); }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(input); }
  };

  const handleQuickCmd = (cmd: typeof QUICK_COMMANDS[number]) => {
    setCurrentCmd(cmd.label);
    setViewState("chat");
    setMessages([]);
    setExpanded(false);
    handleSend(cmd.prompt, []);
  };

  const handleBack = () => {
    if (viewState === "chat") {
      setViewState("idle");
      setCurrentCmd("");
      setMessages([]);
      setInput("");
    } else {
      setFlipped(false);
    }
  };

  const lastReply = messages.length > 0 && messages[messages.length - 1].role === "assistant"
    ? messages[messages.length - 1].content : "";
  const needsExpand = lastReply.length > 80;

  return (
    <div className="ai-flip-container">
      <div className={`ai-flip-inner ${flipped ? "flipped" : ""}`}>
        <div className="ai-flip-front" onPointerDown={handlePointerDown} onPointerUp={handlePointerUp}>
          <Suspense fallback={<div style={{ padding: 20, textAlign: "center", color: "#999" }}>加载中…</div>}>
            <Lanyard position={[0, 0, 2.5]} gravity={[0, -40, 0]} fov={32} frontImage="/assets/ai-assistant.png" imageFit="contain" lanyardWidth={6} />
          </Suspense>
        </div>
        <div className="ai-flip-back">
          <div className="ai-chat-inner">
            <div className="ai-assistant-header">
              <button className="ai-back-btn" onClick={handleBack}>←</button>
              <span className="ai-chat-title">{currentCmd || "AI 智能助手"}</span>
            </div>
            {viewState === "idle" ? (
              <div className="ai-idle-body">
                <div className="ai-quick-grid">
                  {QUICK_COMMANDS.map((cmd) => (
                    <button key={cmd.label} className="ai-quick-btn" onClick={() => handleQuickCmd(cmd)}>
                      <span className="ai-quick-back" style={{ background: `linear-gradient(135deg, ${cmd.color}, ${cmd.color}dd)` }}></span>
                      <span className="ai-quick-front">
                        <span className="ai-quick-text">{cmd.label}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="ai-chat-body">
                  {lastReply && !loading && (
                    <div className="ai-reply-card">
                      <div className={`ai-reply-content ${expanded ? "expanded" : ""}`}>{lastReply}</div>
                      {needsExpand && (
                        <button className="ai-expand-btn" onClick={() => setExpanded(!expanded)}>
                          {expanded ? "收起 ↑" : "展开 ↓"}
                        </button>
                      )}
                    </div>
                  )}
                  {loading && <div className="ai-assistant-loading">AI 思考中<span>.</span><span>.</span><span>.</span></div>}
                </div>
                <div className="ai-assistant-input">
                  <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown}
                    placeholder="继续对话…" rows={1} />
                  <button onClick={() => handleSend(input)} disabled={!input.trim() || loading}>发送</button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StudentCourseDetail() {
  const hash = window.location.hash;
  const courseName = decodeURIComponent(hash.replace("#/course/", ""));
  const course = courseData.find((c: any) => c.name === courseName);
  const [activeTab, setActiveTab] = React.useState("课程学习");
  const [contentMode, setContentMode] = React.useState("目录");

  if (!course) {
    return (
      <div className="teacher-course-detail-page">
        <div className="teacher-course-shell">
          <div style={{ padding: 60, textAlign: "center" }}>
            <h2>课程未找到</h2>
            <a href="/#/student-dashboard">返回课程列表</a>
          </div>
        </div>
      </div>
    );
  }

  const primaryTabs = ["课程学习", "学情分析", "成绩管理", "课程介绍", "知识图谱"];
  const topActions = [
    { label: "课程容量", icon: <UsersRound size={15} /> },
    { label: "课程设置", icon: <Settings size={15} /> },
    { label: "打包下载", icon: <Download size={15} /> },
  ];
  const toolbarActions = [
    { label: "教学日历", icon: <CalendarDays size={15} />, tone: "warning" },
    { label: "编辑排序", icon: <ListTree size={15} />, tone: "plain" },
  ];
  const activityRows = Array.from({ length: 4 }, (_, index) => ({
    title: `${course.name} 学习活动 ${index + 1}`,
    meta: index % 2 === 0 ? "暂无学习内容" : "等待教师发布内容",
    detail: index % 2 === 0 ? "可查看课件、作业、资料与互动活动" : "支持学习计划与章节浏览",
  }));

  return (
    <div className="teacher-course-detail-page">
      <div className="teacher-course-shell">
        <header className="teacher-course-hero">
          <div className="teacher-course-hero-top">
            <div className="teacher-course-hero-meta">
              <div className="teacher-course-hero-title">
                <h1>{course.name}</h1>
                <span>{course.classInfo}</span>
              </div>
              <div className="teacher-course-hero-stats">
                <span>加课码 {course.joinCode}</span>
                <span>学期 {course.semester}</span>
                <span>负责人 {course.instructor}</span>
              </div>
            </div>

            <div className="teacher-course-hero-actions">
              <div className="teacher-course-top-actions">
                {topActions.map((action) => (
                  <button key={action.label} type="button" className="teacher-course-text-action" onClick={() => {
                    if (action.label === "打包下载") api.downloadCoursePackage(course.name).catch(() => {});
                    else if (action.label === "课程设置") api.updateCourse(course.name, {}).catch(() => {});
                    else api.getCourseDetail(course.name).catch(() => {});
                  }}>
                    {action.icon}
                    <span>{action.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="teacher-course-tabs">
            {primaryTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                className={tab === activeTab ? "active" : ""}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
        </header>

        <main className="teacher-course-main">
          <div className="teacher-course-customize">
            <PenLine size={14} />
            <span>定制</span>
          </div>

          <div className="teacher-course-toolbar">
            <div className="teacher-course-toolbar-left">
              <span className="teacher-course-activity-count">0个活动</span>
            </div>

            <div className="teacher-course-toolbar-center">
              {["目录", "学习计划"].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={mode === contentMode ? "active" : ""}
                  onClick={() => setContentMode(mode)}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div className="teacher-course-toolbar-right">
              {toolbarActions.map((action) => (
                <button key={action.label} type="button" className={`teacher-course-toolbar-btn ${action.tone}`} onClick={() => {
                  if (action.label === "教学日历") api.getCourseCalendar(course.name).catch(() => {});
                  else api.sortCourses([]).catch(() => {});
                }}>
                  {action.icon}
                  <span>{action.label}</span>
                </button>
              ))}
            </div>
          </div>

          <section className="teacher-course-list">
            <div className="teacher-course-list-header" />
            {activityRows.map((item) => (
              <article key={item.title} className="teacher-course-card-row">
                <div className="teacher-course-card-avatar" />
                <div className="teacher-course-card-copy">
                  <div className="teacher-course-card-line title">{item.title}</div>
                  <div className="teacher-course-card-line meta">{item.meta}</div>
                  <div className="teacher-course-card-line detail">{item.detail}</div>
                </div>
              </article>
            ))}
          </section>
        </main>
      </div>
      <AiAssistant pageType="student-course-detail" pageData={{ courseName: course.name, classInfo: course.classInfo, joinCode: course.joinCode, instructor: course.instructor, activeTab, contentMode }} />
    </div>
  );
}

function TeacherCourseDetail() {
  const hash = window.location.hash;
  const courseName = decodeURIComponent(hash.replace("#/teacher-course/", ""));
  const course = teacherCourseData.find((item) => item.name === courseName) ?? teacherCourseData[0];
  const [activeTab, setActiveTab] = React.useState("课程教学");
  const [contentMode, setContentMode] = React.useState("目录");

  const primaryTabs = ["课程教学", "学情分析", "成绩管理", "课程达成度"];
  const topActions = [
    { label: "课程容量", icon: <UsersRound size={15} /> },
    { label: "课程设置", icon: <Settings size={15} /> },
    { label: "课堂评价", icon: <ClipboardCheck size={15} /> },
    { label: "打包下载", icon: <Download size={15} /> },
    { label: "成员管理", icon: <UsersRound size={15} /> },
    { label: "更换皮肤", icon: <Sparkles size={15} /> },
  ];
  const quickActions = [
    { label: "学生视角", icon: <Eye size={15} /> },
    { label: "分享 & 评审", icon: <Share2 size={15} /> },
  ];
  const toolbarActions = [
    { label: "教学日历", icon: <CalendarDays size={15} />, tone: "warning" },
    { label: "编辑排序", icon: <ListTree size={15} />, tone: "plain" },
    { label: "添加章节", icon: <Plus size={15} />, tone: "primary" },
    { label: "添加内容", icon: <Plus size={15} />, tone: "success" },
  ];
  const floatingTools = [
    { label: "考勤", icon: <CalendarDays size={16} /> },
    { label: "表现", icon: <Trophy size={16} /> },
    { label: "提问", icon: <HelpCircle size={16} /> },
    { label: "抢答", icon: <Presentation size={16} /> },
    { label: "黑板", icon: <FileText size={16} /> },
    { label: "直播", icon: <Video size={16} /> },
    { label: "录屏", icon: <CirclePlay size={16} /> },
  ];
  const activityRows = Array.from({ length: 8 }, (_, index) => ({
    title: `${course.name} 课堂活动 ${index + 1}`,
    meta: index % 2 === 0 ? "暂无学生提交内容" : "等待教师发布内容",
    detail: index % 2 === 0 ? "可添加课件、作业、资料与互动活动" : "支持教学计划与章节导入",
  }));

  return (
    <div className="teacher-course-detail-page">
      <div className="teacher-course-shell">
        <header className="teacher-course-hero">
          <div className="teacher-course-hero-top">
            <div className="teacher-course-hero-meta">
              <div className="teacher-course-hero-title">
                <h1>{course.name}</h1>
                <span>{course.classInfo}</span>
              </div>
              <div className="teacher-course-hero-stats">
                <span>加课码 {course.joinCode}</span>
                <span>已停用</span>
                <span>已有人加入</span>
                <span>学时数</span>
              </div>
            </div>

            <div className="teacher-course-hero-actions">
              <div className="teacher-course-top-actions">
                {topActions.map((action) => (
                  <button key={action.label} type="button" className="teacher-course-text-action" onClick={() => {
                    if (action.label === "打包下载") api.downloadCoursePackage(course.name).catch(() => {});
                    else if (action.label === "成员管理") api.getCourseMembers(course.name).catch(() => {});
                    else if (action.label === "课程设置") api.updateCourse(course.name, {}).catch(() => {});
                    else api.getCourseDetail(course.name).catch(() => {});
                  }}>
                    {action.icon}
                    <span>{action.label}</span>
                  </button>
                ))}
              </div>

              <div className="teacher-course-hero-cta">
                {quickActions.map((action) => (
                  <button key={action.label} type="button" className="teacher-course-inline-action" onClick={() => {
                    if (action.label === "学生视角") api.getCourseDetail(course.name).catch(() => {});
                    else api.getCourseMembers(course.name).catch(() => {});
                  }}>
                    {action.icon}
                    <span>{action.label}</span>
                  </button>
                ))}
                <button type="button" className="teacher-course-start-btn" onClick={() => api.startClass(course.name).catch(() => {})}>
                  <CirclePlay size={16} />
                  <span>开始上课</span>
                </button>
              </div>
            </div>
          </div>

          <div className="teacher-course-tabs">
            {primaryTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                className={tab === activeTab ? "active" : ""}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
        </header>

        <main className="teacher-course-main">
          <div className="teacher-course-customize">
            <PenLine size={14} />
            <span>定制</span>
          </div>

          <div className="teacher-course-toolbar">
            <div className="teacher-course-toolbar-left">
              <span className="teacher-course-activity-count">0个活动</span>
            </div>

            <div className="teacher-course-toolbar-center">
              {["目录", "教学计划"].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={mode === contentMode ? "active" : ""}
                  onClick={() => setContentMode(mode)}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div className="teacher-course-toolbar-right">
              {toolbarActions.map((action) => (
                <button key={action.label} type="button" className={`teacher-course-toolbar-btn ${action.tone}`} onClick={() => {
                  if (action.label === "教学日历") api.getCourseCalendar(course.name).catch(() => {});
                  else if (action.label === "添加章节") api.addChapter(course.name, "").catch(() => {});
                  else if (action.label === "添加内容") api.addContent(course.name, "", "", "courseware").catch(() => {});
                  else api.sortCourses([]).catch(() => {});
                }}>
                  {action.icon}
                  <span>{action.label}</span>
                </button>
              ))}
            </div>
          </div>

          <section className="teacher-course-list">
            <div className="teacher-course-list-header" />
            {activityRows.map((item) => (
              <article key={item.title} className="teacher-course-card-row">
                <div className="teacher-course-card-avatar" />
                <div className="teacher-course-card-copy">
                  <div className="teacher-course-card-line title">{item.title}</div>
                  <div className="teacher-course-card-line meta">{item.meta}</div>
                  <div className="teacher-course-card-line detail">{item.detail}</div>
                </div>
              </article>
            ))}
          </section>
        </main>

        <aside className="teacher-course-floating-tools" aria-label="课堂快捷工具">
          {floatingTools.map((tool) => (
            <button key={tool.label} type="button" onClick={() => {
              if (tool.label === "考勤") api.takeAttendance(course.name, "qrcode").catch(() => {});
              else if (tool.label === "提问") api.askQuestion(course.name, "").catch(() => {});
              else if (tool.label === "抢答") api.rushAnswer(course.name, "").catch(() => {});
              else if (tool.label === "黑板") api.getBlackboard(course.name).catch(() => {});
              else if (tool.label === "直播") api.startLive(course.name).catch(() => {});
              else if (tool.label === "录屏") api.startRecord(course.name).catch(() => {});
              else api.getAnalytics(course.name).catch(() => {});
            }}>
              {tool.icon}
              <span>{tool.label}</span>
            </button>
          ))}
        </aside>
      </div>
      <AiAssistant pageType="teacher-course-detail" pageData={{ courseName: course.name, classInfo: course.classInfo, joinCode: course.joinCode, instructor: course.instructor, activeTab, contentMode }} />
    </div>
  );
}



function TeacherDashboard() {
  const [activeTab, setActiveTab] = React.useState("teach");
  const [semesters, setSemesters] = React.useState({ s2025: true });
  const [search, setSearch] = React.useState("");
  const teacherCourses = teacherCourseData;
  const menuItems = [
    { label: "我的课堂", active: true },
    { label: "备课区" },
    { label: "虚拟教研室" },
    { label: "智能体（AI）" },
    { label: "Ai学情分析" },
    { label: "知识图谱" },
    { label: "多模态知识库" },
  ];
  const railItems = [
    { icon: <FileText size={18} />, label: "待办" },
    { icon: <MessageCircle size={18} />, label: "私信" },
    { icon: <UsersRound size={18} />, label: "好友" },
    { icon: <GraduationCap size={18} />, label: "客服" },
    { icon: <Boxes size={18} />, label: "公众号" },
    { icon: <PenLine size={18} />, label: "反馈" },
  ];
  const searchValue = search.trim().toLowerCase();
  const visibleTeacherCourses = teacherCourses.filter((course) => course.name.toLowerCase().includes(searchValue));
  const emptyTabText = activeTab === "assist" ? "暂无协助课程" : "暂无学习课程";

  return (
    <div className="teacher-dashboard teacher-dashboard-home">
      <header className="td-home-header">
        <div className="td-home-header-inner">
          <a className="td-home-logo" href="/">
            <img src="/assets/logo_blue.png" alt="课堂派" />
          </a>
          <div className="td-home-supervise">督导视角</div>
          <nav className="td-home-nav">
            {menuItems.map((item) => (
              <a key={item.label} className={item.active ? "active" : ""} href="#">{item.label}</a>
            ))}
          </nav>
          <div className="td-home-actions">
            <button className="td-home-icon-btn" type="button" onClick={() => api.getProfile().catch(() => {})}>
              <MoreHorizontal size={20} />
              <span>更多</span>
            </button>
            <button className="td-home-icon-circle" type="button" aria-label="通知" onClick={() => api.getNotifications().catch(() => {})}>
              <Bell size={18} />
            </button>
            <button className="td-home-avatar" type="button" aria-label="个人中心" onClick={() => api.getProfile().catch(() => {})}>
              <img src="/assets/teacher-avatar.png" alt="教师头像" />
            </button>
          </div>
        </div>
      </header>

      <div className="td-home-shell">
        <main className="td-home-main">
          <div className="td-home-toolbar">
            <div />
            <button className="td-home-create-btn" type="button" onClick={() => api.createCourse({ name: "", classInfo: "", semester: "", type: "teacher" }).catch(() => {})}>+ 创建/加入课程</button>
          </div>

          <div className="td-home-tabs">
            <button className={"td-tab-btn" + (activeTab === "teach" ? " active" : "")} onClick={() => setActiveTab("teach")}>我教的</button>
            <button className={"td-tab-btn" + (activeTab === "assist" ? " active" : "")} onClick={() => setActiveTab("assist")}>我协助的</button>
            <button className={"td-tab-btn" + (activeTab === "learn" ? " active" : "")} onClick={() => setActiveTab("learn")}>我学的</button>
            <div className="td-home-tabs-actions">
              <button className="td-home-archive-btn" type="button" onClick={() => api.getArchivedCourses().catch(() => {})}>归档管理</button>
              <label className="td-home-search">
                <Search size={16} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="搜索我教的课程"
                />
              </label>
            </div>
          </div>

          {activeTab === "teach" && (
            <section className="td-home-semester-board">
              <div className="td-home-semester-head">
                <h2>2025-2026 第二学期</h2>
                <div className="td-home-semester-actions">
                  <button className="td-home-text-btn" type="button" onClick={() => api.sortCourses([]).catch(() => {})}>课堂排序</button>
                  <button className="td-home-text-btn" type="button" onClick={() => setSemesters({ ...semesters, s2025: !semesters.s2025 })}>
                    {semesters.s2025 ? "收起" : "展开"}
                    <span className={"td-home-caret" + (semesters.s2025 ? " open" : "")} />
                  </button>
                </div>
              </div>

              {semesters.s2025 && (
                <div className="td-home-cards-grid">
                  {visibleTeacherCourses.map((c, i) => {
                    const courseHref = "/#/teacher-course/" + encodeURIComponent(c.name);
                    return (
                      <article key={i} className="td-home-course-card">
                        <a className="td-card-link-overlay" href={courseHref} aria-label={`打开课程 ${c.name}`} />
                        <div className="td-home-card-hero">
                          <p>{c.semester}</p>
                          <h3>{c.name}</h3>
                          <div className="td-home-card-code">
                            <span>加课码: {c.joinCode}</span>
                            <button type="button" onClick={() => { navigator.clipboard?.writeText(c.joinCode); }}>▼</button>
                          </div>
                        </div>
                        <div className="td-home-card-footer">
                          <span>成员 {c.members}人</span>
                          <div className="td-home-card-footer-actions">
                            <button type="button" onClick={() => api.togglePin(c.name, true).catch(() => {})}>置顶</button>
                            <button type="button" aria-label="更多操作" onClick={() => api.archiveCourse(c.name).catch(() => {})}>
                              <MoreHorizontal size={16} />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                  {visibleTeacherCourses.length === 0 && (
                    <div className="td-home-empty-search">没有找到匹配的课程</div>
                  )}
                </div>
              )}
            </section>
          )}

          {activeTab !== "teach" && (
            <div className="td-home-mobile-grid">
              {Array.from({ length: 8 }, (_, index) => (
                <div key={index} className="td-home-mobile-placeholder">
                  <div className="td-home-mobile-placeholder-top" />
                  <div className="td-home-mobile-placeholder-bottom" />
                </div>
              ))}
              <div className="td-home-empty-state">
                <img src="/assets/task.png" alt="" />
                <p>{emptyTabText}</p>
              </div>
            </div>
          )}
        </main>

        <aside className="td-home-rail">
          {railItems.map((item) => (
            <button key={item.label} type="button" onClick={() => {
              if (item.label === "待办") api.getTodos().catch(() => {});
              else if (item.label === "私信") api.getMessages().catch(() => {});
              else if (item.label === "好友") api.getFriends().catch(() => {});
              else if (item.label === "反馈") api.submitFeedback("").catch(() => {});
            }}>
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </aside>
      </div>
      <AiAssistant pageType="teacher-dashboard" pageData={{ activeTab, search, courses: teacherCourses.map(c => c.name) }} />
    </div>
  );
}
function StudentDashboard() {
  const [activeTab, setActiveTab] = React.useState("learn");
  const [semesters, setSemesters] = React.useState({ s2025: true, s2024: false });
  const [search, setSearch] = React.useState("");

  const pinnedCourses: CourseRecord[] = [
    { semester: "2025-2026 第二学期", name: "高级Java开发技术", classInfo: "124230201-02", joinCode: "URFBKM", instructor: "邢欣来", type: "mixed" },
    { semester: "2025-2026 第二学期", name: "计算机组成原理", classInfo: "软件工程24级一二班", joinCode: "92REA5", instructor: "蒋鑫", type: "student" },
    { semester: "2024-2025 第一学期", name: "软件工程", classInfo: "124230201-02", joinCode: "EHNCA2", instructor: "陈艳", type: "student" },
    { semester: "2024-2025 第一学期", name: "软件工程专业导论", classInfo: "124230201/02/03/04", joinCode: "7FB4V5", instructor: "张金荣", type: "student" },
    { semester: "2024-2025 第一学期", name: "计算机技能训练", classInfo: "124230201,02,03,04", joinCode: "U4UTJN", instructor: "张金荣", type: "student" },
    { semester: "2024-2025 第一学期", name: "程序设计基础（C语言）", classInfo: "124230201,02,03,04", joinCode: "9K57Y9", instructor: "张金荣", type: "student" },
  ];

  React.useEffect(() => { courseData = [...pinnedCourses]; }, []);

  const menuItems = [
    { label: "我的课堂", active: true },
  ];
  const railItems = [
    { icon: <FileText size={18} />, label: "待办" },
    { icon: <MessageCircle size={18} />, label: "私信" },
    { icon: <UsersRound size={18} />, label: "好友" },
    { icon: <GraduationCap size={18} />, label: "客服" },
    { icon: <Boxes size={18} />, label: "公众号" },
    { icon: <PenLine size={18} />, label: "反馈" },
  ];

  const searchValue = search.trim().toLowerCase();
  const visibleCourses = pinnedCourses.filter((course) => course.name.toLowerCase().includes(searchValue));
  const semesterGroups: Record<string, CourseRecord[]> = {};
  for (const c of visibleCourses) {
    if (!semesterGroups[c.semester]) semesterGroups[c.semester] = [];
    semesterGroups[c.semester].push(c);
  }
  const emptyTabText = activeTab === "assist" ? "暂无协助课程" : "暂无学习课程";

  return (
    <div className="teacher-dashboard teacher-dashboard-home">
      <header className="td-home-header">
        <div className="td-home-header-inner">
          <a className="td-home-logo" href="/">
            <img src="/assets/logo_blue.png" alt="课堂派" />
          </a>
          <div className="td-home-supervise">学生视角</div>
          <nav className="td-home-nav">
            {menuItems.map((item) => (
              <a key={item.label} className={item.active ? "active" : ""} href="#">{item.label}</a>
            ))}
          </nav>
          <div className="td-home-actions">
            <button className="td-home-icon-btn" type="button" onClick={() => api.getProfile().catch(() => {})}>
              <MoreHorizontal size={20} />
              <span>更多</span>
            </button>
            <button className="td-home-icon-circle" type="button" aria-label="通知" onClick={() => api.getNotifications().catch(() => {})}>
              <Bell size={18} />
            </button>
            <button className="td-home-avatar" type="button" aria-label="个人中心" onClick={() => api.getProfile().catch(() => {})}>
              <img src="/assets/teacher-avatar.png" alt="学生头像" />
            </button>
          </div>
        </div>
      </header>

      <div className="td-home-shell">
        <main className="td-home-main">
          <div className="td-home-toolbar">
            <div />
            <button className="td-home-create-btn" type="button" onClick={() => api.joinCourse({ joinCode: "" }).catch(() => {})}>+ 加入课程</button>
          </div>

          <div className="td-home-tabs">
            <button className={"td-tab-btn" + (activeTab === "learn" ? " active" : "")} onClick={() => setActiveTab("learn")}>我学的</button>
            <button className={"td-tab-btn" + (activeTab === "assist" ? " active" : "")} onClick={() => setActiveTab("assist")}>我协助的</button>
            <button className={"td-tab-btn" + (activeTab === "teach" ? " active" : "")} onClick={() => setActiveTab("teach")}>我教的</button>
            <div className="td-home-tabs-actions">
              <button className="td-home-archive-btn" type="button" onClick={() => api.getArchivedCourses().catch(() => {})}>归档管理</button>
              <label className="td-home-search">
                <Search size={16} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="搜索我学的课程"
                />
              </label>
            </div>
          </div>

          {activeTab === "learn" && Object.keys(semesterGroups).map((semester) => {
            const semKey = semester.includes("2025") ? "s2025" : "s2024";
            return (
              <section key={semester} className="td-home-semester-board">
                <div className="td-home-semester-head">
                  <h2>{semester}</h2>
                  <div className="td-home-semester-actions">
                    <button className="td-home-text-btn" type="button" onClick={() => api.sortCourses([]).catch(() => {})}>课堂排序</button>
                    <button className="td-home-text-btn" type="button" onClick={() => setSemesters({ ...semesters, [semKey]: !semesters[semKey] })}>
                      {semesters[semKey] ? "收起" : "展开"}
                      <span className={"td-home-caret" + (semesters[semKey] ? " open" : "")} />
                    </button>
                  </div>
                </div>

                {semesters[semKey] && (
                  <div className="td-home-cards-grid">
                    {semesterGroups[semester].map((c, i) => {
                      const courseHref = "/#/course/" + encodeURIComponent(c.name);
                      return (
                        <article key={i} className="td-home-course-card">
                          <a className="td-card-link-overlay" href={courseHref} aria-label={`打开课程 ${c.name}`} />
                          <div className="td-home-card-hero">
                            <p>{c.semester}</p>
                            <h3>{c.name}</h3>
                            <div className="td-home-card-code">
                              <span>加课码: {c.joinCode}</span>
                              <button type="button" onClick={() => { navigator.clipboard?.writeText(c.joinCode); }}>▼</button>
                            </div>
                          </div>
                          <div className="td-home-card-footer">
                            <span>负责人 {c.instructor}</span>
                            <div className="td-home-card-footer-actions">
                              <button type="button" onClick={() => api.togglePin(c.name, true).catch(() => {})}>置顶</button>
                              <button type="button" aria-label="更多操作" onClick={() => api.archiveCourse(c.name).catch(() => {})}>
                                <MoreHorizontal size={16} />
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                    {semesterGroups[semester].length === 0 && (
                      <div className="td-home-empty-search">没有找到匹配的课程</div>
                    )}
                  </div>
                )}
              </section>
            );
          })}

          {activeTab !== "learn" && (
            <div className="td-home-mobile-grid">
              {Array.from({ length: 8 }, (_, index) => (
                <div key={index} className="td-home-mobile-placeholder">
                  <div className="td-home-mobile-placeholder-top" />
                  <div className="td-home-mobile-placeholder-bottom" />
                </div>
              ))}
              <div className="td-home-empty-state">
                <img src="/assets/task.png" alt="" />
                <p>{emptyTabText}</p>
              </div>
            </div>
          )}
        </main>

        <aside className="td-home-rail">
          {railItems.map((item) => (
            <button key={item.label} type="button" onClick={() => {
              if (item.label === "待办") api.getTodos().catch(() => {});
              else if (item.label === "私信") api.getMessages().catch(() => {});
              else if (item.label === "好友") api.getFriends().catch(() => {});
              else if (item.label === "反馈") api.submitFeedback("").catch(() => {});
            }}>
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </aside>
      </div>
      <AiAssistant pageType="student-dashboard" pageData={{ activeTab, search, courses: pinnedCourses.map(c => c.name) }} />
    </div>
  );
}
ReactDOM.createRoot(document.getElementById("root")!).render(<App />);
