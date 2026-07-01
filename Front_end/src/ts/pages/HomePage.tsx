/** 首页/着陆页 — 产品介绍、功能展示与注册引导 */
import React from "react";
import {
  ArrowRight,
  BookOpenCheck,
  Boxes,
  Building2,
  Check,
  FileText,
  GraduationCap,
  Layers3,
  MessageCircle,
  Newspaper,
  PenLine,
  Sparkles,
  UsersRound,
} from "lucide-react";
import * as api from "../api";
import { getRouteHref, navigateToHash } from "../utils/navigation";

/** 产品信息 */
type Product = {
  chip: string;
  name: string;
  tagline: string;
  desc: string[];
  tags: string[];
  color: string;
  featured?: boolean;
};

/** 功能卡片数据 */
type Card = {
  icon: React.ReactNode;
  title: string;
  detail: string;
};

interface HomePageProps {
    showAiFeatureCards?: boolean;
}

/** 首页认证状态 */
type HomeAuthState =
  | { status: "anonymous"; user: null } // 未登录
  | { status: "checking"; user: null } // 中间状态
  | { status: "authenticated"; user: api.User }; // 已认证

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

/** 获取展示产品 */
const getVisibleProducts = (showAiFeatureCards: boolean): Product[] => {
  if (showAiFeatureCards) return products;
  return products.filter((item) => item.chip !== "AI");
};

/** 获取智慧卡片 */
const getVisibleWisdomCards = (showAiFeatureCards: boolean): Card[] => {
  if (showAiFeatureCards) return wisdomCards;
  return wisdomCards.filter((item) => item.title !== "AI 智能体");
};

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

/** 解析登录状态 */
function useVerifiedAuthState(): HomeAuthState {
  const [authState, setAuthState] = React.useState<HomeAuthState>(() =>
    api.getAuthToken() ? { status: "checking", user: null } : { status: "anonymous", user: null },
  );

  React.useEffect(() => {
    let active = true;
    const token = api.getAuthToken();

    if (!token) {
      setAuthState({ status: "anonymous", user: null });
      return () => {
        active = false;
      };
    }

    setAuthState({ status: "checking", user: null });

    api.getProfile()
      .then((res) => {
        if (!active) return;
        api.updateAuthUser(res.data);
        setAuthState({ status: "authenticated", user: res.data });
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof api.ApiRequestError && (err.code === 401 || err.status === 401)) {
          api.clearAuthSession();
        }
        setAuthState({ status: "anonymous", user: null });
      });

    return () => {
      active = false;
    };
  }, []);

  return authState;
}

/** 获取课堂入口 */
function getClassroomHash(user: api.User) {
  return user.role === "teacher" ? "#/teacher-dashboard" : "#/student-dashboard";
}

/** 课堂首页链接 */
function getClassroomHref(user: api.User) {
  return getRouteHref(getClassroomHash(user));
}

/** 跳转课堂 */
function goToClassroom(user: api.User) {
  navigateToHash(getClassroomHash(user));
}

/** 按权限跳转 */
function handleAuthAwareRoute(authState: HomeAuthState, anonymousHash: string) {
  if (authState.status === "checking") return;
  if (authState.status === "authenticated") {
    goToClassroom(authState.user);
    return;
  }
  navigateToHash(anonymousHash);
}

/** 获取按钮文案 */
function getAuthAwareLabel(authState: HomeAuthState, anonymousLabel: string) {
  if (authState.status === "checking") return "验证中...";
  if (authState.status === "authenticated") return "进入课堂";
  return anonymousLabel;
}

/** 顶部导航 */
function Header({ authState }: { authState: HomeAuthState }) {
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
                {authState.status === "authenticated" ? (
                    <a className="register-button" href={getClassroomHref(authState.user)}>进入课堂</a>
                ) : authState.status === "checking" ? (
                    <button className="register-button auth-check-button" type="button" disabled>验证中...</button>
                ) : (
                    <>
                        <a className="ghost-button" href="/#/login">登录</a>
                        <a className="register-button" href="/#/regist">注册</a>
                    </>
                )}
            </div>
        </header>
    );
}

/** 首页入口 */
export default function HomePage({ showAiFeatureCards = true }: HomePageProps) {
    const authState = useVerifiedAuthState();
    const visibleProducts = React.useMemo(() => getVisibleProducts(showAiFeatureCards), [showAiFeatureCards]);
    const visibleWisdomCards = React.useMemo(() => getVisibleWisdomCards(showAiFeatureCards), [showAiFeatureCards]);

    return (
        <div className="site-shell">
            <Header authState={authState} />
            <main className="official-website">
                <BackgroundDecor />                       {/* 背景装饰 —— 底部网格 */}
                <Hero authState={authState} />            {/* 英雄区域 —— 首页开始的那一部分 */}
                <Products products={visibleProducts} />   {/* 产品矩阵 */}
                <Blend />
                <Wisdom authState={authState} wisdomCards={visibleWisdomCards} />
                <Mechanism authState={authState} />
                <News />
                <CTA authState={authState} />
            </main>
            <Footer />
        </div>
    );
}

/** 认证感知按钮 */
function AuthAwareButton({
  authState,        // 登录状态
  anonymousLabel,   // 按钮占位文本
  anonymousHash,    // 目标网关
  className,        // 目标按钮的class
  arrowSize,        // 按钮尺寸
}: {
  authState: HomeAuthState;
  anonymousLabel: string;
  anonymousHash: string;
  className: string;
  arrowSize?: number;
}) {
  const isChecking = authState.status === "checking";

  return (
    <button
      className={className}
      type="button"
      disabled={isChecking}
      onClick={() => handleAuthAwareRoute(authState, anonymousHash)}
    >
      {getAuthAwareLabel(authState, anonymousLabel)}
      {arrowSize && !isChecking ? <ArrowRight size={arrowSize} /> : null}
    </button>
  );
}

/** 背景装饰 —— 底部网格*/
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

/** 英雄区域 */
function Hero({ authState }: { authState: HomeAuthState }) {
  return (
    <section className="hero-section" id="top">
      <div className="hero-badge"><span /> SIMPLE & POWERFUL CLASSROOM</div>
      <h1>
        <span>课堂派</span>
        <strong>简单好用的互动课堂管理工具</strong>
      </h1>
      <p>让教学更简单，让课堂更精彩<br />覆盖课前、课中、课后的智慧教学服务平台</p>
      <div className="hero-actions">
        <AuthAwareButton
          authState={authState}
          anonymousLabel="立即体验"
          anonymousHash="#/login"
          className="btn-primary"
          arrowSize={20}
        />
        <button
          className="btn-secondary"
          onClick={() => { document.getElementById("产品矩阵")?.scrollIntoView({ behavior: "smooth" }); }}
        >
          了解更多
        </button>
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

/** 章节头部 */
function SectionHeader({ badge, title, desc, icon }: { badge: string; title: string; desc: string; icon: React.ReactNode }) {
  return (
    <div className="section-header">
      <div className="section-badge">{icon}<span>{badge}</span></div>
      <h2>{title}</h2>
      <p>{desc}</p>
    </div>
  );
}

/** 产品矩阵 */
function Products({ products: homeProducts }: { products: Product[] }) {
  return (
    <section className="products-section" id="产品矩阵">
      <SectionHeader
        badge="PRODUCT MATRIX"
        title="产品矩阵"
        desc="面向不同教学场景，提供完整的数字化教学产品与解决方案"
        icon={<Boxes size={16} />}
      />
      <div className="products-grid">
        {homeProducts.map((item) => (
          <article
            className={`product-card ${item.featured ? "featured" : ""}`}
            style={{ "--accent": item.color } as React.CSSProperties}
            key={item.name}
          >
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
      <button className="view-all" onClick={() => api.getProducts().catch(() => {})}>
        查看全部产品与解决方案 <ArrowRight size={20} />
      </button>
    </section>
  );
}

/** 混合教学区 */
function Blend() {
  return (
    <section className="blend-section">
      <SectionHeader
        badge="FULL PROCESS"
        title="混合教学全过程管理"
        desc="课前、课中、课后，线上线下，教学场景全过程管理"
        icon={<Layers3 size={16} />}
      />
      <div className="blend-grid">
        {blendCards.map((item) => <FeatureCard key={item.title} item={item} />)}
      </div>
    </section>
  );
}

/** 智慧教学 */
function Wisdom({ authState, wisdomCards }: { authState: HomeAuthState; wisdomCards: Card[] }) {
  return (
    <section className="wisdom-section">
      <SectionHeader
        badge="SMART PLATFORM"
        title="智慧教学平台"
        desc="AI 能力与课程资源深度结合，构建更智能的教学新体验"
        icon={<Sparkles size={16} />}
      />
      <div className="wisdom-grid">
        {wisdomCards.map((item) => <FeatureCard key={item.title} item={item} />)}
      </div>
      <div className="wisdom-actions">
        <button
          className="btn-secondary"
          onClick={() => { document.getElementById("产品矩阵")?.scrollIntoView({ behavior: "smooth" }); }}
        >
          了解详细
        </button>
        <AuthAwareButton
          authState={authState}
          anonymousLabel="立即注册"
          anonymousHash="#/regist"
          className="btn-primary"
        />
      </div>
    </section>
  );
}

/** 功能卡片 */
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

/** 机构方案 */
function Mechanism({ authState }: { authState: HomeAuthState }) {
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
          <button className="btn-secondary" onClick={() => { navigateToHash("#/regist"); }}>了解详细</button>
          <AuthAwareButton
            authState={authState}
            anonymousLabel="申请试用"
            anonymousHash="#/regist"
            className="btn-primary"
          />
        </div>
      </div>
    </section>
  );
}

/** 新闻列表 */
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

/** 行动召唤 */
function CTA({ authState }: { authState: HomeAuthState }) {
  return (
    <section className="cta-section">
      <div className="cta-content">
        <div className="cta-icon"><Layers3 /></div>
        <h2>开启智慧教学新体验</h2>
        <p>课堂派帮助教师高效管理课堂，帮助学校沉淀高质量教学数据。</p>
        <div>
          <button className="glass-button" onClick={() => { window.location.href = "mailto:service@ketangpai.com"; }}>联系课堂派</button>
          <AuthAwareButton
            authState={authState}
            anonymousLabel="免费注册"
            anonymousHash="#/regist"
            className="glow-button"
            arrowSize={18}
          />
        </div>
      </div>
    </section>
  );
}

/** 页脚 */
function Footer() {
  return (
    <footer className="portal-footer">
      <div className="footer-main">
        <div>
          <img src="/assets/logo_blue.png" alt="课堂派" />
          <div className="footer-links">
            {["关于我们", "服务条款", "产品动态", "浏览器下载", "语言"].map((item) => (
              <a
                key={item}
                href="#"
                onClick={(event) => {
                  event.preventDefault();
                  api.getProducts().catch(() => {});
                }}
              >
                {item}
              </a>
            ))}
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
