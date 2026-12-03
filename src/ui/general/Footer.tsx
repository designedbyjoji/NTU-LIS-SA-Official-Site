import { Mail } from "lucide-react";
import imgLissaLogo from "@/imports/general/footer/NTULISSAlogo.svg";
import svgPaths from "@/imports/general/svg-lp3prmbugu";
import { useIsDesktop } from "./shared";
import { useI18n } from "../i18n";
import type { Messages } from "../i18n/locales/zh-TW";

// ── Logo 調整區（可手動修改）─────────────────────────────────
// LOGO_SIZE：logo 顯示寬度（px），高度會等比例縮放
// LOGO_OFFSET_X：水平位移，正值往右、負值往左（px）
// LOGO_OFFSET_Y：垂直位移，正值往下、負值往上（px）
const LOGO_SIZE = 180;
const LOGO_OFFSET_X = -55;
const LOGO_OFFSET_Y = 0;

// ── 右側選單欄微調 ──────────────────────────────────────────────
// ★ 版面：左側品牌區固定寬度 → 右邊四個選單欄「平均分散」排開，
//   第一欄（關於我們）從品牌區右邊 NAV_START_GAP 開始，最後一欄（支持我們）右緣對齊 Header「加入我們」按鈕。
//   欄與欄之間的距離會自動算，不會再擠爆畫面。
// NAV_START_GAP：品牌區和第一欄之間的距離（px）。
//   調小 → 選單區變寬、欄與欄間距變大；調大 → 選單區變窄、間距變小
// NAV_SHIFT_X：選單欄「整體」水平位移（px，負=往左、正=往右）
//   ⚠ 設成 0 才會剛好對齊「加入我們」；改成正值會超出對齊線
const NAV_START_GAP = 140;
const NAV_SHIFT_X = 0;

// ── 其他元素的 XY 位移（px；正 x=往右、正 y=往下）──────────────────────
const DESC_X = -50;        // 左側敘述文字
const DESC_Y = 0;
const SOCIAL_X = -55;      // 三個社群圖示（整排）
const SOCIAL_Y = 0;
const COPYRIGHT_X = -55;   // 底部版權宣告
const COPYRIGHT_Y = 0;
const EMAIL_X = 0;        // 底部 Email（0 ＝ 右緣同樣對齊「加入我們」）
const EMAIL_Y = 0;

// 選單欄：文字來自翻譯檔（i18n/locales/），連結和 Header 一致。
// en 是欄位標題的英文大寫（中英文版都會顯示），zh 只在中文版接在後面。
function getNavCols(t: Messages) {
  return [
    {
      en: "ABOUT",
      zh: t.nav.about,
      links: [
        { label: t.nav.overview, href: "#/overview" },
        { label: t.nav.intro, href: "#/about" },
        { label: t.nav.team, href: "#/current-team" },
        { label: t.nav.presidents, href: "#/presidents" },
      ],
    },
    {
      en: "NEWS",
      zh: t.nav.news,
      links: [
        { label: t.nav.announcements, href: "#/news" },
        { label: t.nav.calendar, href: "#/calendar" },
      ],
    },
    {
      en: "SERVICES",
      zh: t.nav.services,
      links: [
        { label: t.nav.departments, href: "#/services" },
        { label: t.nav.resources, href: "#/resources" },
        { label: t.nav.contact, href: "#/contact" },
      ],
    },
    {
      en: "SUPPORT US",
      zh: t.nav.support,
      links: [
        { label: t.nav.fees, href: "#/fees" },
        { label: t.nav.sponsor, href: "#/sponsor" },
      ],
    },
  ];
}

function ThreadsIcon() {
  return (
    <svg viewBox="0 0 55 64" fill="currentColor" className="w-4 h-4">
      <path d={svgPaths.p3455000} />
    </svg>
  );
}

const SOCIAL_ICONS = [
  {
    label: "Instagram",
    href: "https://www.instagram.com/ntu_lis_sa?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw==",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-4 h-4">
        <rect x="2" y="2" width="20" height="20" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    label: "Facebook",
    href: "https://www.facebook.com/ntulislis",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-4 h-4">
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: "Threads",
    href: "https://www.threads.com/@ntu_lis_sa",
    icon: <ThreadsIcon />,
  },
];

export default function Footer() {
  const { t, lang } = useI18n();
  const NAV_COLS = getNavCols(t);
  const isEn = lang === "en";

  // ★ 手機／平板（< 1024px）：上面這些 X/Y 位移都歸零、選單改成兩欄排列，避免被推出畫面外。
  //   電腦版（≥ 1024px）完全照舊使用上方常數。
  const isDesktop = useIsDesktop();
  const shift = (x: number, y = 0) => (isDesktop ? `translate(${x}px, ${y}px)` : undefined);
  return (
    // ★ 只在電腦版（≥ 1024px）顯示：手機／平板已經有 Header 的選單，Footer 會重複又擠，所以整個隱藏。
    //   想讓手機也顯示，把 className 開頭的「hidden lg:block」刪掉即可。
    <footer className="hidden lg:block relative z-30 bg-[#060606] border-t border-white/8 pt-14 pb-8">
      <style>{`
        @keyframes footerFlow {
          0% {
            background-position: 300% 50%;
          }
          100% {
            background-position: -100% 50%;
          }
        }
        .footer-flow-text {
          background: linear-gradient(90deg, #ff6b6b 0%, #ff8a8a 18%, #2f9ebd 45%, #7dd3fc 72%, #ff6b6b 100%);
          background-size: 200% 200%;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          color: transparent;
          animation: footerFlow 6s linear infinite;
        }
      `}</style>
      {/* ★ 電腦版右內距 lg:pr-6（24px）和 Header 相同 → 右緣對齊「加入我們」按鈕；左內距維持 lg:pl-14 */}
      <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:pl-14 lg:pr-6">
        {/* ★ 電腦版：左邊品牌區（固定 200px，不會被擠）＋ 右邊選單區（佔滿剩下空間，四欄平均分散）
            手機／平板維持原本的格線（Footer 目前在手機版隱藏） */}
        <div
          className="grid grid-cols-2 sm:grid-cols-4 lg:flex lg:items-start gap-y-10 lg:gap-y-8 mb-10"
          style={{ columnGap: isDesktop ? undefined : "24px" }}
        >
          {/* 品牌區和選單的距離改上方常數 NAV_START_GAP；選單整體左右位移改 NAV_SHIFT_X */}
          {/* Brand */}
          <div className="col-span-2 sm:col-span-4 lg:col-span-1 lg:w-[200px] lg:shrink-0">
            {/* 左側 Logo 區塊向右推的距離：md:mr-8 / lg:mr-12；數字越大，Logo 會離右邊選單更遠 */}
            {/* Logo（只保留上傳的 SVG；大小與位移用上方常數調整）*/}
            <div className="mb-5">
              <img
                src={imgLissaLogo}
                alt={t.footer.logoAlt}
                className="object-contain"
                style={{
                  width: `${isDesktop ? LOGO_SIZE : 150}px`,
                  height: "auto",
                  transform: shift(LOGO_OFFSET_X, LOGO_OFFSET_Y),
                }}
              />
            </div>

            <p
              className="text-white/35 leading-relaxed mb-6"
              style={{ fontFamily: "'Noto Sans TC', sans-serif", fontWeight: 500, fontSize: "0.8rem", transform: shift(DESC_X, DESC_Y) }}
            >
              {t.footer.description}
            </p>

            <div className="flex gap-2" style={{ transform: shift(SOCIAL_X, SOCIAL_Y) }}>
              {SOCIAL_ICONS.map(({ label, href, icon }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/6 text-white/45 hover:text-white hover:bg-white/12 transition-all duration-200"
                >
                  {icon}
                </a>
              ))}
            </div>
          </div>

          {/* Nav columns：電腦版包成一個平均分散的選單區；手機／平板用 contents 讓各欄照舊排在格線裡 */}
          <div
            className="contents lg:flex lg:flex-1 lg:justify-between"
            style={{ marginLeft: isDesktop ? `${NAV_START_GAP}px` : undefined }}
          >
          {NAV_COLS.map((col) => (
            <div key={col.en} style={{ transform: shift(NAV_SHIFT_X) }}>
              <p
                className="footer-flow-text text-sm font-bold mb-4 lg:mb-6 whitespace-nowrap"
                style={{
                  fontFamily: "'Ubuntu Sans Mono', monospace",
                  letterSpacing: "0.07em",
                }}
              >
                {isEn ? col.en : col.zh}
              </p>
              <ul className="space-y-3 lg:space-y-4">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-white hover:text-white/50 transition-colors duration-200 lg:whitespace-nowrap"
                      style={{
                        fontFamily: "'Noto Sans TC', sans-serif",
                        fontWeight: 700,
                        fontSize: "0.95rem",
                        letterSpacing: isEn ? "0.02em" : "0.15em",
                      }}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between pt-6 border-t border-white/8 gap-3">
          <p
            className="text-white/25 text-xs"
            style={{ fontFamily: "'Noto Sans TC', sans-serif", fontWeight: 500, transform: shift(COPYRIGHT_X, COPYRIGHT_Y) }}
          >
            {t.footer.copyright}
          </p>
          <div className="flex items-center gap-2 text-white/60" style={{ transform: shift(EMAIL_X, EMAIL_Y) }}>
            <Mail size={13} />
            <span
              className="text-xs"
              style={{ fontFamily: "'Noto Sans TC', sans-serif", fontWeight: 500 }}
            >
              ntulissa1060@gmail.com
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}