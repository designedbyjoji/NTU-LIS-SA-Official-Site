import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, ArrowRight, ArrowLeft } from "lucide-react";
import { Reveal, useIsDesktop } from "../general/shared";
import { navigate } from "../general/routing";
import { DEPARTMENTS, deptHashtags } from "./departments";
import { svcImg, localizeDept, type Head } from "./deptShared";
// ★ 服務清單改由「單一資料來源」servicesData.ts 提供（與 Services 頁共用同一份）：
//   部門頁輪播用 servicesByDept(slug) 撈該部門的所有業務，不再從各部資料檔的 services 讀。
import { servicesByDept, localizeService, type Dept, type ServiceCell } from "../services/servicesData";
import { defineText, useI18n } from "../i18n";

/**
 * 部門獨立頁（共用渲染元件）
 * ─────────────────────────────────────────────────────────────
 * 進入方式：現任團隊（首頁 CURRENT TEAM）點該部門格子 → #/dept/<slug>
 * 版面：Header（全域）→ 回上頁 → 上半（左：簡介＋加入鈕／右：服務輪播）
 *        → 團隊成員（幹部卡）→ 部員名單＋加入區塊 → Footer（全域）
 *
 * ★ 各部門的資料集中在 departments.ts（slug → 資料，含英文欄位）。本檔只負責「怎麼呈現」。
 */

// ── 畫面文字（中英兩份；英文那份結構要和中文一樣）──────────────────────────
const TEXT = defineText({
  zh: {
    serviceHint: "深入了解",
    prevService: "上一項服務",
    nextService: "下一項服務",
    enterService: "進入服務頁面",
    imgPlaceholder: "服務圖片",
    photoPending: "照片待補",
    notFound: "此部門頁面尚未建立。",
    back: "回上頁",
    switchDept: "切換部門",
    teamMembers: "團隊成員",
    membersLabel: "-部員  MEMBERS-",
    headSuffix: " HEAD", // 職稱後面接的英文（例：-部長 HEAD-）
    becomePre: "成為",
    becomePost: "的一員",
    join: "加入我們",
  },
  en: {
    serviceHint: "Learn more",
    prevService: "Previous service",
    nextService: "Next service",
    enterService: "open service page",
    imgPlaceholder: "Service image",
    photoPending: "Photo coming soon",
    notFound: "This department page isn't ready yet.",
    back: "Back",
    switchDept: "Switch department",
    teamMembers: "Our Team",
    membersLabel: "-MEMBERS-",
    headSuffix: "",
    becomePre: "Become part of",
    becomePost: "",
    join: "Join Us",
  },
});

// ── 字型（與全站一致）──
const zhDisplay = "'Chiron Hei HK Text', 'Noto Sans TC', sans-serif";
const zhFont = "'Noto Sans TC', sans-serif";
const monoFont = "'Ubuntu Sans Mono', monospace";

// 幹部照片底部漸層（與歷屆會長一致：下緣淡出、漂浮）
const PHOTO_FADE = "linear-gradient(to bottom, #000 74%, transparent 100%)";

// ══════════════════════════════════════════════════════════════
// ★ 可調整常數區（改這裡就能微調版面，不用動下面的結構）
// ══════════════════════════════════════════════════════════════

// ① 幹部卡三個文字元素的位置微調（px；正 x = 右移、正 y = 下移）
//    只影響位置、不改字級；三張卡會一起套用。
const HEAD_POS = {
  name:  { x: 0, y: 0 }, // 姓名（如 林榮恩）
  cls:   { x: 5, y: 0 }, // 系級膠囊（如 B14）
  title: { x: 0, y: 12 }, // 職稱（如 -部長 HEAD-）
};

// ② 部門簡介底下的 Hashtag 外觀（文字內容在 departments.ts 的 DEPT_HASHTAGS / DEPT_HASHTAGS_EN）
const HASHTAG = {
  x: 0,      // 整排水平位移（px）
  y: 0,      // 整排垂直位移（px）
  size: 15,  // 字級（px）
  gap: 12,   // 標籤之間的間距（px）
  padX: 14,  // 標籤左右內距（px）
  padY: 6,   // 標籤上下內距（px）
  radius: 6, // 圓角（px）
};

// ⑦ 「回上頁」旁邊的部門切換膠囊（一顆圓點＝一個部門，顏色取自 departments.ts 的 color）
//    平常只顯示「目前所在部門」一顆；電腦滑鼠移上去（手機點一下）才展開全部部門。
//    展開後：目前部門＝不透明；其他部門＝dimOpacity。點圓點直接切換到該部門頁。
//    圓點順序＝departments.ts 裡 DEPARTMENTS 的書寫順序。
const DEPT_PILL = {
  gap: 16,          // 「回上頁」按鈕與膠囊之間的距離（px）
  dot:     { desktop: 20, mobile: 18 }, // 圓點直徑（px）
  dotGap:  { desktop: 14, mobile: 12 }, // 圓點之間的距離（px）
  padX:    { desktop: 16, mobile: 14 }, // 膠囊左右內距（px；實際留白會再加上 dotGap 的一半）
  bg: "rgba(255,255,255,0.1)",          // 膠囊底色
  dimOpacity: 0.3,   // 未選中的部門透明度（0~1）
  hoverOpacity: 0.7, // 滑鼠移到未選中的圓點時的透明度（0~1）
  speed: 0.35,       // 展開／收合的動畫秒數（越大越慢）
};

// ③ 背景「超大草寫部門名稱」SVG（放 imports/about-us/members/<slug>-name.svg，例：gen-name.svg）
//    整頁只有一個，固定在畫面正中央，捲動時不會移動。
//    x/y = 相對畫面中心的微調（px）；width = 大小（px）。
const NAME_BG = {
  x: 0,         // 相對畫面中心的水平微調（px，正 = 右）
  y: 0,         // 相對畫面中心的垂直微調（px，正 = 下）
  width: 800,  // 寬度（px，越大字越大）
  opacity: 0.2, // 透明度（0~1）
};

// ④ 服務圖片的「全域預設」顯示方式
//    素材長寬比不一（橫幅 logo vs 直式照片）時，靠這裡定調；
//    服務圖片目前統一使用下方全域顯示設定。
const SERVICE_IMG = {
  fit: "contain" as "contain" | "cover", // 預設完整顯示（logo 適用）；照片那張可自己設 fit:"cover" 填滿裁切
  pos: "center",                          // object-position。原本是靠上(object-top)，橫圖會飄在頂端 → 改置中
  scale: 1,                               // 縮放倍率，1 = 原樣。個別圖太小可在該張設 scale:1.15 之類（會被框裁切，故已開 overflow-hidden）
  fadeOnCover: true,                      // 底部漸層：只有 cover（照片）預設套用；contain（logo）不套，避免字下緣被削掉
};

// ⑤ 幹部照片「頭頂自動對齊」
//    程式會自動找出去背照片（透明背景 PNG）裡人物的頭頂，讓每張卡的頭頂都切齊在同一條線，
//    不管原圖上方留了多少空白、照片是全身還是半身。
//    個別照片想再微調：到 departments.ts 該幹部加 photo: { y, zoom }（說明見 deptShared.tsx）。
const HEAD_PHOTO = {
  top: 24,         // 頭頂距離照片框上緣幾 px（所有幹部共用；越大＝人越往下）
  threshold: 0.1,  // 偵測靈敏度：某一列「有內容的寬度」超過整張寬度的 10% 才算頭頂。
                   // 這樣幾根翹起來的頭髮（如林榮恩那撮）不會被當成頭頂。一般不用改。
};

// ⑥ 幹部「姓名＋系級」那一列的寬度
//    姓名一律不換行，系級膠囊永遠緊貼在名字右邊。
//    名字太長（如英文名 Ya-Wen, Chuang）時：
//      1. 先允許這一列比照片框寬一點（往兩側的卡片間距延伸）；
//      2. 還是放不下，才自動把姓名字級縮小到剛好放得下。
//    手機上也會自動避免超出螢幕。
const NAME_ROW = {
  maxWidth: 1.15, // 這一列最多可以是照片框寬度的幾倍（1 = 不超出框；1.15 = 可多 15%）
  minScale: 0.6,  // 姓名最多縮小到原本的 60%（避免縮到看不清楚）
  screenPad: 16,  // 手機上和螢幕左右邊緣至少保留幾 px
};

// 讀取 imports/about-us/members/ 底下所有「<縮寫>-name.svg」（Vite）。
// 若原始碼不在 /src 底下、或用其他打包工具，改下面這行的路徑字串即可；
// 舊版 Vite 請把 `query:"?url", import:"default"` 換成 `as:"url"`。
const NAME_SVG_FILES = import.meta.glob("/src/imports/about-us/members/*-name.svg", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

function nameSvgFor(slug: string): string | undefined {
  const hit = Object.keys(NAME_SVG_FILES).find((p) => p.endsWith(`/${slug}-name.svg`));
  return hit ? NAME_SVG_FILES[hit] : undefined;
}

// 部門名稱統一用「紅→藍漸層文字」（取代原本各部門色，讓全站調性一致）。
// 想改漸層方向或顏色，改這裡的 linear-gradient 即可，套用處會一起變。
const GRAD_TEXT: CSSProperties = {
  background: "linear-gradient(90deg, #D14B4B 0%, #2F9EBD 100%)",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  WebkitTextFillColor: "transparent",
  color: "transparent",
};

// hex → rgba（給脈動光暈用；避免同色高斯模糊把小圓點中心洗成白色）
function hexToRgba(hex: string, a: number): string {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

// ── 偵測照片中人物的頭頂位置 ──
// 把照片縮小畫到看不見的 canvas 上，由上往下逐列掃描透明度，
// 找到第一列「不透明的寬度 ≥ threshold」的位置，回傳它佔整張高度的比例（0 = 最上面）。
// 沒有透明背景的照片（JPG）會回傳 0，等於維持原本「靠上對齊」。
// 偵測結果會快取，同一張圖只算一次。偵測完成前照片先隱藏，避免跳動。
const subjectTopCache = new Map<string, number>();

function useSubjectTop(src: string): number | null {
  const [top, setTop] = useState<number | null>(() => (src ? subjectTopCache.get(src) ?? null : 0));

  useEffect(() => {
    if (!src) { setTop(0); return; }
    const cached = subjectTopCache.get(src);
    if (cached !== undefined) { setTop(cached); return; }

    let alive = true;
    const finish = (v: number) => {
      subjectTopCache.set(src, v);
      if (alive) setTop(v);
    };
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      let frac = 0;
      try {
        const w = 160;
        const h = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * w));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const px = ctx.getImageData(0, 0, w, h).data;
          const need = w * HEAD_PHOTO.threshold;
          for (let y = 0; y < h; y++) {
            let n = 0;
            for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 128) n++;
            if (n >= need) { frac = y / h; break; }
          }
        }
      } catch {
        frac = 0;
      }
      finish(frac);
    };
    img.onerror = () => finish(0);
    img.src = src;
    return () => { alive = false; };
  }, [src]);

  return top;
}

// ── 服務切換用的「點 → 箭頭」按鈕（與歷任會長頁同一套設計）──
// ● 電腦（有滑鼠）：平常是一顆脈動圓點 ＋ 向外擴散的「聲納圈」，提示可點；滑鼠移上去 → 彈出實心箭頭圓鈕。
// ● 手機／平板（觸控，無 hover）：直接顯示箭頭圓鈕，外圈持續擴散漣漪、箭頭往前輕推，點下會有按壓回饋。
// ● 已到第一項／最後一項：變暗、不再有動畫（電腦＝暗點；手機＝暗色箭頭鈕）。
// 樣式都寫在下方 <style> 的 .dept-nav-* 區塊；想調速度／大小改那裡即可。
function NavArrow({ dir, color, disabled, onClick, label }: { dir: "prev" | "next"; color: string; disabled: boolean; onClick: () => void; label: string }) {
  const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`dept-nav dept-nav--${dir} relative flex items-center justify-center shrink-0 disabled:cursor-default`}
      style={{ width: "44px", height: "44px", ["--nav-c" as string]: color, ["--nav-glow" as string]: hexToRgba(color, 0.6) } as CSSProperties}
    >
      {/* 電腦版平常狀態：脈動圓點 ＋ 聲納圈 */}
      <span className="dept-nav-dot absolute inset-0 flex items-center justify-center">
        <span className="dept-nav-ring absolute rounded-full" />
        <span className="dept-nav-core absolute rounded-full" />
      </span>
      {/* 箭頭圓鈕（電腦 hover 才出現；手機常駐） */}
      <span className="dept-nav-btn absolute inset-0 rounded-full flex items-center justify-center">
        <span className="dept-nav-ripple absolute inset-0 rounded-full" />
        <Icon size={20} strokeWidth={2.6} className="dept-nav-icon relative text-white" />
      </span>
    </button>
  );
}

// ── 背景：超大草寫部門名稱（SVG 由 imports/about-us/members/<slug>-name.svg 提供）──
// 整頁只有一個，固定（fixed）在畫面正中央；從最上捲到最下都停在視窗中間。
// 位置與大小改上面的 NAME_BG。尚未放入該部門 SVG 時自動留空、不影響版面。
export function NameBackdrop({ slug }: { slug: string }) {
  const url = nameSvgFor(slug);
  if (!url) return null;
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden select-none" aria-hidden>
      <img
        src={url}
        alt=""
        className="absolute max-w-none select-none"
        style={{
          left: "50%",
          top: "50%",
          width: `${NAME_BG.width}px`,
          transform: `translate(calc(-50% + ${NAME_BG.x}px), calc(-50% + ${NAME_BG.y}px))`,
          opacity: NAME_BG.opacity,
        }}
      />
    </div>
  );
}

// ── 服務輪播（右側；圖片可點進服務頁；兩旁圓點 hover 變箭頭切換）──
// 服務清單改吃 servicesData.ts：傳入部門 slug，用 servicesByDept 撈該部門所有業務（與 Services 頁同一份資料）。
function ServiceCarousel({ dept }: { dept: string }) {
  const { pick, lang, track } = useI18n();
  const tx = pick(TEXT);
  const services: ServiceCell[] = servicesByDept(dept as Dept);
  const [idx, setIdx] = useState(0);
  // 提示語（深入了解）只有在滑鼠移到「名稱膠囊」上時才顯示。
  const [hintOn, setHintOn] = useState(false);
  const raw = services[idx] ?? services[0];
  const canPrev = idx > 0;
  const canNext = idx < services.length - 1;

  if (!raw) return null;
  const s = localizeService(raw, lang);

  // 服務按鈕一律「連內部服務詳情頁」#/service/<slug>（同分頁），不開外部網址。
  const detailHref = `#/service/${s.slug}`;
  const linkProps = () => ({ href: detailHref });

  // 名稱與圖片：名稱用 zh（英文版已換成 nameEn）；圖片以 slug 命名放 imports/services/（與詳情頁共用同一張）。
  const label = s.zh;
  const img = svcImg(s.slug);

  // 圖片顯示參數：單張有填就用單張，沒填就吃 SERVICE_IMG 全域預設。
  const imgFit = s.fit ?? SERVICE_IMG.fit;
  const imgPos = s.pos ?? SERVICE_IMG.pos;
  const imgScale = s.scale ?? SERVICE_IMG.scale;
  // 漸層：單張有明確指定就聽它的；否則預設「只有 cover 才淡出」。
  const imgFade = s.fade ?? (SERVICE_IMG.fadeOnCover && imgFit === "cover");

  // 圖片外層：一律用 <a> 連到該服務的詳情頁（同分頁）。
  const ImgTag: React.ElementType = "a";
  const imgProps = { href: detailHref, "aria-label": `${label} — ${tx.enterService}` };

  return (
    <div className="flex flex-col items-center">
      {/* 服務圖片（已推出才可點進服務頁） */}
      <ImgTag
        {...imgProps}
        className="block relative w-full max-w-[420px] overflow-hidden transition-transform duration-300 hover:-translate-y-1 cursor-pointer"
        style={{ height: "clamp(240px, 42vh, 420px)" }}
      >
        {img ? (
          <img
            src={img}
            alt={label}
            className="absolute inset-0 w-full h-full select-none"
            style={{
              objectFit: imgFit,
              objectPosition: imgPos,
              transform: imgScale !== 1 ? `scale(${imgScale})` : undefined,
              ...(imgFade ? { WebkitMaskImage: PHOTO_FADE, maskImage: PHOTO_FADE } : {}),
            }}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex flex-col items-center gap-3 text-white/25 rounded-2xl border border-white/10 w-[70%] h-full justify-center" style={{ fontFamily: monoFont, letterSpacing: "0.2em" }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" className="w-14 h-14">
                <rect x="4" y="3" width="16" height="18" rx="2" />
                <path d="M8 8h8M8 12h8M8 16h5" strokeLinecap="round" />
              </svg>
              <span className="text-xs">{tx.imgPlaceholder}</span>
            </div>
          </div>
        )}
      </ImgTag>

      {/* 服務名稱 ＋ 左右切換點。部門頁每項服務都連到自己的詳情頁，一律白色實心可點膠囊。 */}
      <div className="flex items-center gap-4 sm:gap-5 mt-6">
        <NavArrow dir="prev" label={tx.prevService} color="#D14B4B" disabled={!canPrev} onClick={() => canPrev && setIdx((v) => v - 1)} />
        <a
          {...linkProps()}
          onMouseEnter={() => setHintOn(true)}
          onMouseLeave={() => setHintOn(false)}
          className="rounded-full bg-white text-black px-6 py-2.5 whitespace-nowrap hover:bg-white/90 transition-colors"
          style={{ fontFamily: zhFont, fontWeight: 700, fontSize: "clamp(0.95rem,1.3vw,1.2rem)", letterSpacing: track("0.16em") }}
        >
          {label}
        </a>
        <NavArrow dir="next" label={tx.nextService} color="#2F9EBD" disabled={!canNext} onClick={() => canNext && setIdx((v) => v + 1)} />
      </div>

      {/* 提示語：預設隱藏（opacity 0，但保留高度不跳版），滑到名稱膠囊上才淡入 */}
      <p
        className="mt-3 transition-opacity duration-200"
        aria-hidden={!hintOn}
        style={{ fontFamily: zhFont, fontWeight: 500, fontSize: "0.85rem", letterSpacing: track("0.16em"), color: "#FFFFFF", opacity: hintOn ? 1 : 0 }}
      >
        {tx.serviceHint}
      </p>
    </div>
  );
}

// ── 幹部卡（照片 → 姓名＋系級 → 職稱）──
function HeadCard({ head, delay }: { head: Head; delay: number }) {
  const { pick, track, isEn } = useI18n();
  const tx = pick(TEXT);
  // 人物頭頂在原圖中的位置（比例）；null = 還在偵測中
  const subjectTop = useSubjectTop(head.img);
  const offsetY = HEAD_PHOTO.top + (head.photo?.y ?? 0);
  const zoom = head.photo?.zoom ?? 1;

  // ── 姓名太長時自動縮字（見上方 NAME_ROW）──
  const cardRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLParagraphElement>(null);
  const [nameScale, setNameScale] = useState(1);

  useEffect(() => {
    const card = cardRef.current;
    if (!card || typeof window === "undefined") return;
    let frame = 0;
    const fit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const row = rowRef.current;
        const nameEl = nameRef.current;
        if (!row || !nameEl) return;
        // 目前畫面上的寬度 → 換算回「沒縮字」時姓名的原始寬度
        const cur = parseFloat(nameEl.dataset.scale || "1");
        const nameW = nameEl.offsetWidth / cur;
        const others = row.offsetWidth - nameEl.offsetWidth; // 系級膠囊 + 間距（不隨姓名縮放）
        // 可用寬度：照片框 × maxWidth，但不能超出螢幕
        const rect = card.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const toScreenEdge = Math.min(centerX, window.innerWidth - centerX) - NAME_ROW.screenPad;
        const allowed = Math.min(rect.width * NAME_ROW.maxWidth, toScreenEdge * 2);
        const next = Math.max(NAME_ROW.minScale, Math.min(1, (allowed - others) / nameW));
        if (Math.abs(next - cur) > 0.005) {
          nameEl.dataset.scale = String(next);
          setNameScale(next);
        }
      });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(card);
    // 字型載入完成後寬度會變，再量一次
    document.fonts?.ready.then(fit).catch(() => {});
    return () => { ro.disconnect(); cancelAnimationFrame(frame); };
  }, [head.name, head.cls]);

  return (
    <Reveal delay={delay}>
      <div ref={cardRef} className="flex flex-col items-center text-center">
        {/* 照片框：超出框的部分裁掉；下緣淡出的漸層套在框上（不管照片多高，淡出位置都固定） */}
        <div
          className="relative w-full overflow-hidden"
          style={{ height: "clamp(240px, 32vh, 380px)", WebkitMaskImage: PHOTO_FADE, maskImage: PHOTO_FADE }}
        >
          {head.img ? (
            // 照片寬度撐滿框、高度依比例。由右往左讀 transform：
            //   ① 先往上移「頭頂位置」→ 頭頂貼齊照片最上緣
            //   ② 以頭頂為中心縮放（photo.zoom），頭頂高度不變
            //   ③ 再整張往下移 HEAD_PHOTO.top（＋ photo.y）→ 每張卡的頭頂都切齊同一條線
            <img
              src={head.img}
              alt={head.name}
              className="absolute left-0 top-0 w-full h-auto max-w-none select-none pointer-events-none"
              style={{
                transformOrigin: "50% 0",
                transform: `translateY(${offsetY}px) scale(${zoom}) translateY(${-(subjectTop ?? 0) * 100}%)`,
                opacity: subjectTop === null ? 0 : 1,
                transition: "opacity .3s ease",
              }}
            />
          ) : (
            <div className="absolute inset-0 flex items-end justify-center">
              <div className="flex flex-col items-center justify-center gap-2 text-white/20" style={{ fontFamily: monoFont, letterSpacing: "0.2em", height: "88%", width: "72%", background: "rgba(255,255,255,0.03)", borderRadius: "16px" }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" className="w-14 h-14">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" strokeLinecap="round" />
                </svg>
                <span className="text-xs">{tx.photoPending}</span>
              </div>
            </div>
          )}
        </div>

        {/* 姓名＋系級：寬度跟著內容（w-max），不被照片框寬度限制，也不換行；置中後往兩側延伸 */}
        <div ref={rowRef} className="flex items-end justify-center gap-3 mt-4 w-max whitespace-nowrap">
          <p ref={nameRef} className="text-white leading-none" style={{ fontFamily: zhDisplay, fontWeight: 900, fontSize: `calc(clamp(1.8rem,3vw,2.8rem) * ${nameScale})`, letterSpacing: track("0.06em", "0"), transform: `translate(${HEAD_POS.name.x}px, ${HEAD_POS.name.y}px)` }}>
            {head.name}
          </p>
          <span className="shrink-0 mb-1 rounded-[6px] px-2.5 py-1" style={{ background: "linear-gradient(90deg,#FFF 0%,#B3B3B3 100%)", color: "#000", fontFamily: monoFont, fontWeight: 700, fontSize: "clamp(0.8rem,1.1vw,1.05rem)", transform: `translate(${HEAD_POS.cls.x}px, ${HEAD_POS.cls.y}px)` }}>
            {head.cls}
          </span>
        </div>
        <p className="mt-2 text-white/55" style={{ fontFamily: monoFont, fontWeight: 700, fontSize: "clamp(0.72rem,0.95vw,0.95rem)", letterSpacing: "0.18em", color: "#BEBEBE", transform: `translate(${HEAD_POS.title.x}px, ${HEAD_POS.title.y}px)` }}>
          -{isEn ? head.title.toUpperCase() : head.title}{tx.headSuffix}-
        </p>
      </div>
    </Reveal>
  );
}

// ── 部員姓名：手機版英文名一律縮寫姓氏 ──
// 英文名格式為「名, 姓」（例：Wei-Ting, Ou）。
//   手機版（螢幕寬度 < 640px）：一律顯示 Wei-Ting, O.
//   平板／電腦（≥ 640px）：顯示全名 Wei-Ting, Ou
// 想改切換的寬度：把下方 MemberName 裡的 sm:hidden / sm:inline 換成 md:（768px）或 lg:（1024px）。
// 中文名（沒有逗號）不受影響。縮寫後還是太長，才會用「…」截斷。
function shortEnName(n: string): string | null {
  const i = n.lastIndexOf(",");
  if (i < 0) return null;
  const given = n.slice(0, i).trim();
  const surname = n.slice(i + 1).trim();
  if (!given || !surname) return null;
  return `${given}, ${surname[0].toUpperCase()}.`;
}

function MemberName({ name, style }: { name: string; style: CSSProperties }) {
  const short = shortEnName(name);
  return (
    <span className="text-white truncate min-w-0" style={style} title={name}>
      {short ? (
        <>
          <span className="sm:hidden">{short}</span>
          <span className="hidden sm:inline">{name}</span>
        </>
      ) : (
        name
      )}
    </span>
  );
}

// ── 主要頁面 ────────────────────────────────────────────────
// ── 部門切換膠囊（放在「回上頁」右邊）──
//   ★ 用 replace 換頁：切換部門不會堆疊瀏覽紀錄，所以「回上頁」永遠回到進來前的頁面（如現任團隊）。
function DeptSwitcher({ current }: { current: string }) {
  const { pick, lang } = useI18n();
  const tx = pick(TEXT);
  const isDesktop = useIsDesktop();
  const dot = isDesktop ? DEPT_PILL.dot.desktop : DEPT_PILL.dot.mobile;
  const dotGap = isDesktop ? DEPT_PILL.dotGap.desktop : DEPT_PILL.dotGap.mobile;
  // open＝展開。電腦版靠 CSS :hover 展開；這個 state 給手機（點一下展開）與滑鼠點擊用。
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  // 換部門後自動收合
  useEffect(() => { setOpen(false); }, [current]);

  // 展開時點膠囊以外的地方 → 收合（手機用）
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  return (
    <nav
      ref={navRef}
      aria-label={tx.switchDept}
      className={`dept-pill inline-flex items-center self-stretch rounded-full${open ? " is-open" : ""}`}
      style={{ background: DEPT_PILL.bg, paddingInline: isDesktop ? DEPT_PILL.padX.desktop : DEPT_PILL.padX.mobile, ["--pill-dot" as string]: `${dot}px`, ["--pill-gap" as string]: `${dotGap / 2}px` } as CSSProperties}
      onMouseLeave={() => setOpen(false)}
    >
      {Object.values(DEPARTMENTS).map((d) => {
        const active = d.slug === current;
        const name = localizeDept(d, lang).zh;
        return (
          // 外層負責「寬度從 0 展開」的動畫；內層按鈕才是圓點本身
          <span key={d.slug} className={`dept-pill-item${active ? " is-active" : ""}`}>
            <button
              type="button"
              onClick={() => {
                if (active) setOpen((v) => !v);           // 點目前部門 → 展開／收合
                else navigate(`/dept/${d.slug}`, { replace: true });
              }}
              aria-label={name}
              aria-current={active ? "page" : undefined}
              aria-expanded={active ? open : undefined}
              title={name}
              className={`dept-pill-dot block shrink-0 rounded-full${active ? " is-active" : ""}`}
              style={{ width: dot, height: dot, background: d.color }}
            />
          </span>
        );
      })}
    </nav>
  );
}

export default function Department({ slug }: { slug: string }) {
  const { pick, lang, track, isEn } = useI18n();
  const tx = pick(TEXT);
  const raw = DEPARTMENTS[slug];
  const data = raw ? localizeDept(raw, lang) : undefined;
  const hashtags = deptHashtags(slug, lang);

  useEffect(() => {
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
  }, [slug]);

  const goBack = () => {
    if (typeof window === "undefined") return;
    if (window.history.length > 1) window.history.back();
    else window.location.hash = "#team";
  };

  if (!data) {
    return (
      <section className="relative bg-black min-h-screen flex flex-col items-center justify-center gap-6 px-6 text-center">
        <p className="text-white/70" style={{ fontFamily: zhFont, fontSize: "1.1rem" }}>{tx.notFound}</p>
        <button onClick={goBack} className="rounded-full border border-white/30 text-white px-6 py-2.5 hover:bg-white/5" style={{ fontFamily: zhFont, fontWeight: 700, letterSpacing: track("0.16em") }}>
          ← {tx.back}
        </button>
      </section>
    );
  }

  return (
    <section className="relative bg-black">
      <style>{`
        /* ══ 服務切換按鈕（點 → 箭頭）══
           速度：改 1.6s／1.8s；聲納圈大小：deptNavRing 的 scale(3.4)；漣漪大小：deptNavRipple 的 scale(1.75)。 */
        @keyframes deptNavCore {
          0%, 100% { transform: scale(1);    box-shadow: 0 0 0 0 var(--nav-glow); }
          50%      { transform: scale(1.3);  box-shadow: 0 0 14px 4px var(--nav-glow); }
        }
        @keyframes deptNavRing {
          0%   { transform: scale(1);   opacity: 0.9; }
          100% { transform: scale(3.4); opacity: 0; }
        }
        @keyframes deptNavRipple {
          0%   { transform: scale(1);    opacity: 0.75; }
          100% { transform: scale(1.75); opacity: 0; }
        }
        @keyframes deptNavNudge {
          0%, 100% { transform: translateX(0); }
          50%      { transform: translateX(var(--nav-dx)); }
        }
        .dept-nav { -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
        .dept-nav--prev { --nav-dx: -3px; }
        .dept-nav--next { --nav-dx: 3px; }
        .dept-nav-dot  { transition: opacity .25s ease, transform .25s ease; }
        .dept-nav-core { width: 13px; height: 13px; background: var(--nav-c); animation: deptNavCore 1.6s ease-in-out infinite; }
        .dept-nav-ring { width: 13px; height: 13px; border: 2px solid var(--nav-c); animation: deptNavRing 1.6s cubic-bezier(.2,.6,.4,1) infinite; }
        .dept-nav-btn  {
          background: var(--nav-c);
          box-shadow: 0 8px 22px -6px var(--nav-glow);
          opacity: 0; transform: scale(.55);
          transition: opacity .28s ease, transform .35s cubic-bezier(.34,1.56,.64,1);
        }
        .dept-nav-ripple { border: 2px solid var(--nav-c); opacity: 0; pointer-events: none; }
        /* 紅藍兩顆錯開節奏，左右交替跳動，更容易吸引視線 */
        .dept-nav--next .dept-nav-core, .dept-nav--next .dept-nav-ring,
        .dept-nav--next .dept-nav-ripple, .dept-nav--next .dept-nav-icon { animation-delay: -.8s; }
        /* 已到端點：暗點、無動畫 */
        .dept-nav:disabled .dept-nav-core { opacity: .3; animation: none; box-shadow: none; }
        .dept-nav:disabled .dept-nav-ring { display: none; }

        /* 電腦（有滑鼠）：hover 時圓點收起、箭頭圓鈕彈出，箭頭往前輕推 */
        @media (hover: hover) and (pointer: fine) {
          .dept-nav:not(:disabled):hover .dept-nav-dot  { opacity: 0; transform: scale(.4); }
          .dept-nav:not(:disabled):hover .dept-nav-btn  { opacity: 1; transform: scale(1); }
          .dept-nav:not(:disabled):hover .dept-nav-icon { animation: deptNavNudge .9s ease-in-out infinite; }
          .dept-nav:not(:disabled):active .dept-nav-btn { transform: scale(.9); }
        }
        /* 手機／平板（觸控）：直接顯示箭頭圓鈕 ＋ 擴散漣漪 ＋ 箭頭輕推 */
        @media (hover: none), (pointer: coarse) {
          .dept-nav-dot { display: none; }
          .dept-nav-btn { opacity: 1; transform: scale(1); }
          .dept-nav-ripple { animation: deptNavRipple 1.8s ease-out infinite; }
          .dept-nav-icon   { animation: deptNavNudge 1.8s ease-in-out infinite; }
          .dept-nav:not(:disabled):active .dept-nav-btn { transform: scale(.88); transition-duration: .1s; }
          .dept-nav:disabled .dept-nav-btn { opacity: .25; box-shadow: none; }
          .dept-nav:disabled .dept-nav-ripple, .dept-nav:disabled .dept-nav-icon { animation: none; }
        }
        @media (prefers-reduced-motion: reduce) {
          .dept-nav-core, .dept-nav-ring, .dept-nav-ripple, .dept-nav-icon { animation: none !important; }
          .dept-nav-ring { display: none; }
        }

        /* ══ 部門切換膠囊（數值改上面的 DEPT_PILL）══
           平常：其他部門的圓點寬度＝0（藏起來），只露出目前部門那一顆。
           展開（滑鼠移上去／鍵盤 Tab 進來／手機點一下）：其他圓點寬度長回來，膠囊往右捲開。 */
        .dept-pill-item {
          display: block; box-sizing: content-box; overflow: hidden;
          width: 0; padding-inline: 0; padding-block: 6px; opacity: 0; /* padding-block：留空間給 hover 放大與鍵盤外框，不被裁掉 */
          transition: width ${DEPT_PILL.speed}s cubic-bezier(.4,0,.2,1), padding ${DEPT_PILL.speed}s cubic-bezier(.4,0,.2,1), opacity ${DEPT_PILL.speed}s ease;
        }
        .dept-pill-item.is-active,
        .dept-pill.is-open .dept-pill-item,
        .dept-pill:focus-within .dept-pill-item { width: var(--pill-dot); padding-inline: var(--pill-gap); opacity: 1; }
        @media (hover: hover) and (pointer: fine) {
          .dept-pill:hover .dept-pill-item { width: var(--pill-dot); padding-inline: var(--pill-gap); opacity: 1; }
        }
        .dept-pill-dot { opacity: ${DEPT_PILL.dimOpacity}; cursor: pointer; transition: opacity .25s ease, transform .25s ease; -webkit-tap-highlight-color: transparent; }
        .dept-pill-dot.is-active { opacity: 1; }
        .dept-pill-dot:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
        @media (hover: hover) and (pointer: fine) {
          .dept-pill-dot:not(.is-active):hover { opacity: ${DEPT_PILL.hoverOpacity}; transform: scale(1.12); }
        }

        /* 「成為 XX部 的一員」方塊：紅藍漸層外框，沿著框線流動（旋轉 conic 漸層 + 只露出邊框的遮罩）。
           想調流動速度改 8s；想調外框粗細改 padding 的 1.5px。 */
        @property --lissaAngle { syntax: "<angle>"; inherits: false; initial-value: 0deg; }
        @keyframes lissaBorderSpin { to { --lissaAngle: 360deg; } }
        .lissa-flow-border { position: relative; }
        .lissa-flow-border::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1.5px;
          background: conic-gradient(from var(--lissaAngle), #D14B4B, #2F9EBD, #D14B4B, #2F9EBD, #D14B4B);
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
                  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
                  mask-composite: exclude;
          animation: lissaBorderSpin 8s linear infinite;
          pointer-events: none;
        }
        /* 不支援 @property 的舊瀏覽器：仍顯示靜態紅藍漸層外框（只是不流動） */
        @media (prefers-reduced-motion: reduce) { .lissa-flow-border::before { animation: none; } }
      `}</style>

      {/* ══════════ 上半：簡介 + 服務輪播 ══════════ */}
      <div className="relative overflow-hidden">
        <div className="relative max-w-[1400px] mx-auto px-5 sm:px-8 md:px-12 lg:px-16 pt-24 sm:pt-28 lg:pt-[120px] pb-16 lg:pb-24 lg:min-h-screen lg:flex lg:flex-col lg:justify-center">
          {/* 回上頁 ＋ 部門切換膠囊 */}
          <Reveal>
            <div className="flex items-stretch mb-8 lg:mb-10" style={{ gap: DEPT_PILL.gap }}>
              <button
                onClick={goBack}
                className="group inline-flex items-center gap-2 rounded-full bg-white text-black px-5 py-2 hover:bg-white/90 transition-all duration-200 w-fit max-w-full"
                style={{ fontFamily: zhFont, fontWeight: 700, fontSize: "0.9rem", letterSpacing: track("0.06em") }}
              >
                <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform duration-200" /> {tx.back}
              </button>
              <DeptSwitcher current={slug} />
            </div>
          </Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-start">
            <div className="max-w-[600px]">
              <Reveal delay={40}>
                <h1 className="leading-none" style={{ fontFamily: zhDisplay, fontWeight: 900, fontSize: isEn ? "clamp(2.2rem,3.8vw,3.8rem)" : "clamp(2.6rem,4.5vw,4.4rem)", letterSpacing: track("0.1em", "0.01em"), color: data.color }}>
                  {data.zh}
                </h1>
                <p className="mt-2 mb-8" style={{ fontFamily: monoFont, fontWeight: 700, fontSize: "clamp(0.85rem,1.2vw,1.15rem)", letterSpacing: "0.32em", color: data.color, opacity: 0.75 }}>
                  {data.en}
                </p>
              </Reveal>
              <Reveal delay={80}>
                <p style={{ fontFamily: zhFont, fontWeight: 500, fontSize: "clamp(0.85rem,1vw,1rem)", lineHeight: isEn ? 1.8 : 2.1, letterSpacing: track("0.06em", "0.005em"), color: "rgba(255,255,255,0.82)" }}>
                  {data.intro}
                </p>
              </Reveal>

              {/* Hashtag（文字內容在 departments.ts 的 DEPT_HASHTAGS；外觀／位置改上面的 HASHTAG） */}
              {hashtags.length ? (
                <Reveal delay={120}>
                  <div
                    className="flex flex-wrap"
                    style={{ gap: `${HASHTAG.gap}px`, marginTop: "2rem", transform: `translate(${HASHTAG.x}px, ${HASHTAG.y}px)` }}
                  >
                    {hashtags.map((t) => (
                      <span
                        key={t}
                        style={{
                          background: data.color,
                          color: "#fff",
                          fontFamily: zhFont,
                          fontWeight: 700,
                          fontSize: `${HASHTAG.size}px`,
                          letterSpacing: track("0.08em", "0.01em"),
                          padding: `${HASHTAG.padY}px ${HASHTAG.padX}px`,
                          borderRadius: `${HASHTAG.radius}px`,
                          lineHeight: 1,
                        }}
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                </Reveal>
              ) : null}
            </div>

            {/* 右：服務輪播（切換語言時 key 改變 → 重新從第一項開始） */}
            <Reveal delay={100}>
              <ServiceCarousel key={`${slug}-${lang}`} dept={slug} />
            </Reveal>
          </div>
        </div>
      </div>

      {/* ══════════ 下半：團隊成員 ══════════ */}
      <div className="relative max-w-[1400px] mx-auto px-5 sm:px-8 md:px-12 lg:px-16 pb-24 lg:pb-32">
        <Reveal>
          <div className="inline-flex rounded-full mb-10 lg:mb-14" style={{ padding: "1.5px", background: "linear-gradient(90deg, #D14B4B 0%, #2F9EBD 100%)" }}>
            <div className="rounded-full bg-black px-6 py-2">
              <span className="text-white" style={{ fontFamily: zhFont, fontWeight: 700, fontSize: "clamp(0.9rem,1.1vw,1.05rem)", letterSpacing: track("0.24em", "0.06em"), paddingLeft: track("0.24em", "0.06em") }}>
                {tx.teamMembers}
              </span>
            </div>
          </div>
        </Reveal>

        {/* 幹部卡 */}
        {/* 用「置中＋換行」的 flex 取代固定三欄格線：三位部長時排滿一列（與原本相近）， */}
        {/* 一或兩位時自動置中、不再偏左。寬度用行內 flex-basis（不依賴 Tailwind 動態 class，一定生效）： */}
        {/*   基準 400px、可縮不可長；螢幕不夠寬時自動換行並維持置中。要調卡片大小改下面的 400px 即可。 */}
        <div className="flex flex-wrap justify-center gap-8 lg:gap-10 mb-16 lg:mb-20">
          {data.heads.map((h, i) => (
            <div key={`${h.name}-${i}`} style={{ flex: "0 1 400px", maxWidth: "100%" }}>
              <HeadCard head={h} delay={i * 60} />
            </div>
          ))}
        </div>

        {/* 部員名單（左）＋ 加入區塊（右） */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-stretch">
          {/* 部員 MEMBERS */}
          <Reveal>
            <div className="rounded-2xl border p-6 sm:p-8 h-full" style={{ borderColor: `${data.color}66`, background: "rgba(255,255,255,0.02)" }}>
              <p className="mb-6" style={{ fontFamily: monoFont, fontWeight: 700, fontSize: "0.9rem", letterSpacing: "0.12em", color: "rgba(255,255,255,0.55)" }}>
                {tx.membersLabel}
              </p>
              <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                {data.members.map((m, i) => (
                  <div key={`${m.n}-${i}`} className="flex items-center gap-3 min-w-0">
                    <span className="shrink-0 text-white/70 rounded-[4px] px-1.5 py-0.5" style={{ fontFamily: monoFont, fontWeight: 500, fontSize: "0.62rem", background: "rgba(255,255,255,0.12)", letterSpacing: "0.04em" }}>
                      {m.c}
                    </span>
                    <MemberName name={m.n} style={{ fontFamily: zhFont, fontWeight: 700, fontSize: "clamp(0.9rem,1.1vw,1.05rem)", letterSpacing: track("0.1em") }} />
                  </div>
                ))}
              </div>
            </div>
          </Reveal>

          {/* 成為…的一員 */}
          <Reveal delay={80}>
            <div className="lissa-flow-border rounded-2xl p-6 sm:p-8 h-full flex flex-col" style={{ background: "rgba(255,255,255,0.02)" }}>
              <h3 className="mb-4" style={{ fontFamily: zhFont, fontWeight: 900, fontSize: "clamp(1.3rem,2vw,1.8rem)", letterSpacing: track("0.06em", "0.01em"), color: "#fff" }}>
                {tx.becomePre}{" "}
                <span style={GRAD_TEXT}>{data.zh}</span>
                {tx.becomePost && <>{" "}{tx.becomePost}</>}
              </h3>
              <p className="mb-6 flex-1" style={{ fontFamily: zhFont, fontWeight: 500, fontSize: "clamp(0.85rem,1vw,0.98rem)", lineHeight: isEn ? 1.8 : 2, letterSpacing: track("0.04em", "0.005em"), color: "rgba(255,255,255,0.6)" }}>
                {data.joinBlurb}
              </p>
              <a
                href="#/join"
                className="self-start relative inline-flex items-center gap-2 rounded-full px-7 py-2.5 overflow-hidden text-white"
                style={{ fontFamily: zhFont, fontWeight: 900, fontSize: "1rem", letterSpacing: track("0.16em", "0.04em"), background: "#000" }}
              >
                <span className="absolute inset-0 rounded-full" style={{ padding: "1.5px", border: "1.5px solid transparent", background: "linear-gradient(#000,#000) padding-box, linear-gradient(90deg,#D14B4B 0%,#2F9EBD 100%) border-box" }} />
                <span className="relative z-10 inline-flex items-center gap-2">{tx.join} <ArrowRight size={15} /></span>
              </a>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}