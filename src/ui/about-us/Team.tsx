import { useState } from "react";
import imgBuildingHistory from "@/imports/about-us/de7749452570d864c1f5c584765f093ab16a6d89.png";
import imgMeiji from "@/imports/about-us/presidents/53pres.png";
import imgHongLingYa from "@/imports/about-us/current-team/53vp.png";
import { PageEyebrow, Reveal, useIsDesktop } from "../general/shared";
import { defineText, useI18n } from "../i18n";

// ── 畫面文字（中英兩份；英文那份結構要和中文一樣）──────────────────────────
// depts：五個部門格子下方的名稱（順序要和下面 DEPTS 一樣）
// leaders：正副會長的頭銜／姓名／系級（順序要和下面 LEADERS 一樣）
// termLabel：人像上方膠囊，{title} 會換成頭銜
// ※ 中文那份獨立成 TEXT_ZH，因為右側姓名資訊區塊「不論中英文」都要用中文版的寬度來定位。
const TEXT_ZH = {
  intro: "臺大圖資系學會目前由正副會長統領，下轄行政、活動、學術、形象宣傳、體育等五個常設部門（第 52 屆始）：",
  depts: ["行政部", "活動部", "學術部", "形象宣傳部", "體育部"],
  termLabel: "第 53 屆{title}",
  leaders: [
    { title: "會長", name: "黃子芸", year: "B13" },
    { title: "副會長", name: "洪聆雅", year: "B13" },
  ],
};

const TEXT = defineText({
  zh: TEXT_ZH,
  en: {
    intro: "NTU LISSA is led by a President and Vice President, with five standing departments (since the 52nd term): General Affairs, Events, Academic Affairs, Image & Publicity, and Sports.",
    depts: ["General Affairs", "Events", "Academic", "Image & Publicity", "Sports"],
    termLabel: "53rd {title}",
    leaders: [
      { title: "President", name: "Tzu-Yun Huang", year: "B13" },
      { title: "Vice President", name: "Ling-Ya Hung", year: "B13" },
    ],
  },
});

type DeptDef = {
  color: string; // 部門色（hover 時套用到外框）
  renderIcon: (playing: boolean) => React.ReactNode; // playing=true 時播放動畫
  href?: string; // 點擊進入的部門獨立頁（有填才可點）
};

const ICON_SIZE: React.CSSProperties = { width: "clamp(64px,6.6vw,104px)", height: "auto" }; // icon 尺寸（再放大）

// ══ 人像位置調整區（正副會長各自獨立，只要改這裡）═══════════════════════════
// 每個人三個值：size＝大小、x＝左右、y＝上下。單位可用 px / vh / vw / clamp。
//   size：人像高度，數字越大人越大（例如 "560px" 或 "72vh"）。
//   x   ：左右位移，正值往右、負值往左（例如 "-3vw" 往左）。
//   y   ：上下位移，正值往下、負值往上（例如 "-12vh" 往上）。
// 兩塊互不影響，可各自調成不同大小／位置。
const FIGURE_ADJUST = {
  會長: {
    size: "clamp(280px, 70vh, 620px)",
    x: "45px",
    y: "-8vh",
  },
  副會長: {
    size: "clamp(200px, 70vh, 520px)",
    x: "-70px",
    y: "-10vh",
  },
};
// 手機／平板（< 1024px）的人像大小與位置（電腦版仍用上面的 FIGURE_ADJUST，不受影響）
//   size 用百分比＝佔人像區塊高度的比例；人像靠右，左上角留給姓名資訊。
const FIGURE_ADJUST_MOBILE = { size: "94%", x: "0px", y: "0px" };

// ── 人像底部黑色漸層遮罩 ★可手動調 ★──────────────────────────────────────
// 讓人形立牌的底部慢慢淡出、融進背景，不會有一條生硬的切邊。
//   FIGURE_FADE_START：從人像「頂端」往下算，到哪裡開始變淡（百分比）。
//     ▸ 數字越小 → 淡出的範圍越長、越早開始變淡（例如 "60%"）。
//     ▸ 數字越大 → 只有最底部一小段淡出（例如 "85%"）。
//   FIGURE_FADE_END：到哪裡完全消失（通常維持 "100%"＝圖片最底）。
const FIGURE_FADE_START = "72%";
const FIGURE_FADE_END = "100%";
const FIGURE_FADE_MASK = `linear-gradient(to bottom, #000 0%, #000 ${FIGURE_FADE_START}, transparent ${FIGURE_FADE_END})`;
const ROLE_FONT_SIZE = "clamp(0.72rem, 2.4vw, 1.3vw)";
const NAME_FONT_SIZE = "clamp(2rem, 8vw, 5vw)";
const NAME_FONT_SIZE_EN = "clamp(1.6rem, 6vw, 3.4vw)"; // 英文姓名比較長，字級縮小一點
const ROMAN_FONT_SIZE = "clamp(0.8rem, 2.8vw, 1.3vw)";
const YEAR_FONT_SIZE = "clamp(0.72rem, 2.4vw, 0.95vw)";
const ROLE_MARGIN_BOTTOM = "5vh";
const NAME_MARGIN_BOTTOM = "3vh";
const ROMAN_MARGIN_BOTTOM = "3vh";
// ── 正副會長切換鈕（Switch Toggle）位置 ★可手動調 ★──────────────────────────
// 桌機版（lg 以上）固定在右半區的「右下角」，離上方系級格子（圖資三）拉開距離。
//   TOGGLE_BOTTOM_OFFSET：距離畫面底部，數字越小越貼底（原本 20vh 太靠近資訊）。
//   TOGGLE_RIGHT_OFFSET ：距離畫面右緣。
const TOGGLE_BOTTOM_OFFSET = "clamp(24px, 5vh, 64px)";
const TOGGLE_RIGHT_OFFSET = "clamp(20px, 3vw, 56px)";

// ── 左欄（關於我們／CURRENT TEAM 那一整塊）上下留白 ★可手動調 ★────────────────
// 這個值＝整塊內容距離「下方」的內距。
// （上內距已改用全站統一的 --page-content-top，在 globals.css；這樣內容不會壓到頁面小標題。）
//   ▸ 太大 → 上面一片空白、內容被往下推，底部部門卡容易被切。
//   ▸ 太小 → 會顯得擠。
// 可填純 px（如 "90px"）或 clamp(最小, 隨螢幕縮放, 最大)（會隨視窗大小縮放）。手機也吃這個值。
const CONTENT_PADDING_Y = "clamp(105px, 6vw, 160px)";

/* ── 行政部：橫向滾珠算盤（可動）──────────────────────────────────
   珠子平常靜止；playing=true（滑鼠 hover）時才撥動，移開會平順滑回。
   想調速度：改 animation 的 3.2s；想調撥動幅度：改各珠的 d 值。 */
function AbacusIcon({ playing }: { playing: boolean }) {
  const rows = [
    { y: 30, beads: [{ x: 30, d: 13 }, { x: 40, d: 13 }, { x: 50, d: 13 }, { x: 60, d: 13 }], row: 0.0 },
    { y: 50, beads: [{ x: 30, d: 9 }, { x: 40, d: 9 }, { x: 62, d: -9 }, { x: 72, d: -9 }], row: 0.5 },
    { y: 70, beads: [{ x: 34, d: 17 }, { x: 46, d: 17 }], row: 1.0 },
  ];
  return (
    <svg viewBox="0 0 100 100" style={ICON_SIZE} className={playing ? "abx abx-play" : "abx"}>
      <style>{`
        .abx .abx-bead { transform-box: fill-box; transform-origin: center; transition: transform .35s ease; }
        @keyframes abxFlick {
          0%, 12%  { transform: translateX(0); }
          24%      { transform: translateX(calc(var(--d) * 1.09)); }
          31%      { transform: translateX(var(--d)); }
          63%      { transform: translateX(var(--d)); }
          77%      { transform: translateX(0); }
          100%     { transform: translateX(0); }
        }
        .abx-play .abx-bead { animation: abxFlick 3.2s cubic-bezier(0.22,1,0.36,1) infinite; }
      `}</style>
      {/* 左右框柱 */}
      <rect x={14} y={13} width={7} height={74} rx={3.5} fill="#fff" />
      <rect x={79} y={13} width={7} height={74} rx={3.5} fill="#fff" />
      {/* 三條橫桿 */}
      {rows.map((r) => (
        <rect key={`rail-${r.y}`} x={21} y={r.y - 2} width={58} height={4} rx={2} fill="#fff" fillOpacity={0.85} />
      ))}
      {/* 珠子（直立膠囊） */}
      {rows.map((r) =>
        r.beads.map((b, i) => (
          <rect
            key={`b-${r.y}-${i}`}
            className="abx-bead"
            x={b.x - 3.5}
            y={r.y - 8.5}
            width={7}
            height={17}
            rx={3.5}
            fill="#fff"
            style={{ "--d": `${b.d}px`, animationDelay: `${r.row + i * 0.05}s` } as React.CSSProperties}
          />
        ))
      )}
    </svg>
  );
}

/* ── 活動部：吉他撥弦 + 音符（可動）──────────────────────────────
   弦平常靜止；playing=true（hover）時撥弦震動、音符往右上飄出淡入淡出。
   想調速度：改兩組 animation 的 2.4s。 */
function GuitarIcon({ playing }: { playing: boolean }) {
  const strings = [41.5, 44, 46.5];
  const notes = [
    { cx: 64, cy: 54, delay: 0.1 },
    { cx: 70, cy: 48, delay: 0.85 },
    { cx: 60, cy: 50, delay: 1.6 },
  ];
  return (
    <svg viewBox="0 0 100 100" style={ICON_SIZE} className={playing ? "gtr gtr-play" : "gtr"}>
      <style>{`
        .gtr .gtr-string { transform-box: fill-box; transform-origin: center; }
        @keyframes gtrStrum {
          0%{transform:translateX(0)} 5%{transform:translateX(1.7px)} 10%{transform:translateX(-1.5px)}
          15%{transform:translateX(1px)} 20%{transform:translateX(-.6px)} 27%,100%{transform:translateX(0)}
        }
        .gtr-play .gtr-string { animation: gtrStrum 2.4s ease-out infinite; }
        .gtr .gtr-note { transform-box: fill-box; transform-origin: center; opacity: 0; }
        @keyframes gtrNote {
          0%{opacity:0;transform:translate(0,0) scale(.6)}
          16%{opacity:1;transform:translate(2px,-5px) scale(1)}
          72%,100%{opacity:0;transform:translate(13px,-26px) scale(1)}
        }
        .gtr-play .gtr-note { animation: gtrNote 2.4s ease-out infinite; }
      `}</style>
      {/* 琴身（白色實心：上下兩橢圓疊出葫蘆形） */}
      <ellipse cx={44} cy={72} rx={20} ry={17} fill="#fff" />
      <ellipse cx={44} cy={55} rx={15} ry={13} fill="#fff" />
      {/* 琴頸 + 琴頭 */}
      <rect x={41} y={18} width={6} height={40} rx={3} fill="#fff" />
      <rect x={38.5} y={12} width={11} height={9} rx={2} fill="#fff" />
      {/* 音孔 + 琴橋（深色） */}
      <circle cx={44} cy={70} r={6} fill="#0b0b0b" />
      <rect x={39} y={80} width={10} height={2.4} rx={1} fill="#0b0b0b" />
      {/* 三條弦（會震動） */}
      {strings.map((x, i) => (
        <rect key={`s${i}`} className="gtr-string" x={x - 0.5} y={15} width={1} height={66} rx={0.5} fill="#0b0b0b" style={{ animationDelay: `${i * 0.05}s` }} />
      ))}
      {/* 音符（右上飄出） */}
      {notes.map((n, i) => (
        <g key={`n${i}`} className="gtr-note" style={{ animationDelay: `${n.delay}s` }}>
          <ellipse cx={n.cx} cy={n.cy} rx={3.1} ry={2.4} fill="#fff" transform={`rotate(-20 ${n.cx} ${n.cy})`} />
          <rect x={n.cx + 2.2} y={n.cy - 9} width={1.5} height={9} fill="#fff" />
          <path d={`M ${n.cx + 3.7} ${n.cy - 9} q 4 1.5 2 6`} stroke="#fff" strokeWidth={1.4} fill="none" />
        </g>
      ))}
    </svg>
  );
}

/* ── 學術部：羽毛筆寫字 + 墨水線（可動）──────────────────────────
   平常靜止（墨水線隱藏）；playing=true（hover）時羽毛筆輕移、墨水線被一筆筆寫出來。
   想調速度：改兩組 animation 的 2.6s。 */
function QuillIcon({ playing }: { playing: boolean }) {
  return (
    <svg viewBox="0 0 100 100" style={ICON_SIZE} className={playing ? "qui qui-play" : "qui"}>
      <style>{`
        .qui .qui-ink { stroke-dasharray: 100; stroke-dashoffset: 100; opacity: 0; }
        @keyframes quiInk {
          0%{stroke-dashoffset:100;opacity:0} 6%{opacity:1}
          52%{stroke-dashoffset:0;opacity:1} 80%{stroke-dashoffset:0;opacity:1}
          92%,100%{stroke-dashoffset:0;opacity:0}
        }
        .qui-play .qui-ink { animation: quiInk 2.6s ease-in-out infinite; }
        .qui .qui-feather { transform-box: view-box; transform-origin: 27px 78px; }
        @keyframes quiWrite {
          0%{transform:rotate(0) translate(0,0)} 10%{transform:rotate(2deg) translate(-1px,0)}
          52%{transform:rotate(-3deg) translate(6px,1px)} 80%{transform:rotate(-3deg) translate(6px,1px)}
          100%{transform:rotate(0) translate(0,0)}
        }
        .qui-play .qui-feather { animation: quiWrite 2.6s ease-in-out infinite; }
      `}</style>
      <g className="qui-feather">
        {/* 羽毛葉片 */}
        <path d="M30 74 C 44 82, 76 56, 76 24 C 60 40, 34 56, 30 74 Z" fill="#fff" />
        {/* 中央羽軸 */}
        <path d="M22 84 L 74 26" stroke="#0b0b0b" strokeWidth={2.4} strokeLinecap="round" fill="none" />
        {/* 羽枝紋理 */}
        <path d="M48 45 l 12 -6 M42 54 l 12 -6 M55 39 l 11 -5 M38 62 l 10 -5" stroke="#0b0b0b" strokeWidth={1.6} strokeLinecap="round" fill="none" />
        {/* 筆尖 */}
        <path d="M22 84 L 26 76 L 30 82 Z" fill="#fff" stroke="#0b0b0b" strokeWidth={1.4} strokeLinejoin="round" />
        <circle cx={26.5} cy={80} r={1.1} fill="#0b0b0b" />
      </g>
      {/* 墨水線（會被寫出來） */}
      <path className="qui-ink" d="M26 86 q 12 -7 24 -2 q 12 5 22 -3 q 7 -5 14 -2" pathLength={100} stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

/* ── 形象宣傳部：復古拍立得，快門閃光 + 底片洗出（可動）────────────
   平常靜止（底片藏在機身後）；playing=true（hover）時閃光一下、底片從槽口滑出、停留後淡出重來。
   想調速度：改兩組 animation 的 3s。 */
function CameraIcon({ playing }: { playing: boolean }) {
  return (
    <svg viewBox="0 0 100 100" style={ICON_SIZE} className={playing ? "cam cam-play" : "cam"}>
      <style>{`
        .cam .cam-photo { transform-box: fill-box; transform-origin: center; opacity: 0; }
        @keyframes camPrint {
          0%,10%{transform:translateY(0);opacity:1}
          44%{transform:translateY(26px);opacity:1}
          82%{transform:translateY(26px);opacity:1}
          93%,100%{transform:translateY(26px);opacity:0}
        }
        .cam-play .cam-photo { animation: camPrint 3s cubic-bezier(0.22,1,0.36,1) infinite; }
        .cam .cam-flash { opacity: 0; }
        @keyframes camFlash { 0%,6%{opacity:0} 9%{opacity:.9} 17%{opacity:0} 100%{opacity:0} }
        .cam-play .cam-flash { animation: camFlash 3s ease-out infinite; }
      `}</style>
      {/* 底片照片（在機身後面，會往下滑出） */}
      <g className="cam-photo">
        <rect x={37} y={50} width={26} height={22} rx={2} fill="#fff" />
        <rect x={39.5} y={52.5} width={21} height={12.5} rx={1} fill="#7a7a7a" />
      </g>
      {/* 頂部條 */}
      <rect x={21} y={13} width={58} height={15} rx={4} fill="#fff" />
      <rect x={55} y={16.5} width={20} height={8} rx={2} fill="#0b0b0b" />
      {/* 主機身 */}
      <rect x={18} y={29} width={64} height={46} rx={5} fill="#fff" />
      {/* 鏡頭 */}
      <circle cx={50} cy={49} r={12} fill="#0b0b0b" />
      <circle cx={50} cy={49} r={8.5} fill="#fff" />
      <circle cx={50} cy={49} r={5.5} fill="#0b0b0b" />
      {/* 閃光燈方塊 */}
      <rect x={64} y={34} width={10} height={9} rx={1.5} fill="#0b0b0b" />
      {/* 三個小點 */}
      <circle cx={27} cy={41} r={1.7} fill="#0b0b0b" />
      <circle cx={32.5} cy={41} r={1.7} fill="#0b0b0b" />
      <circle cx={38} cy={41} r={1.7} fill="#0b0b0b" />
      {/* 出片槽 */}
      <rect x={26} y={70.5} width={48} height={2.6} rx={1.3} fill="#0b0b0b" />
      {/* 快門閃光 */}
      <circle className="cam-flash" cx={50} cy={49} r={15} fill="#fff" />
    </svg>
  );
}

/* ── 體育部：側面籃框 + 籃球投進（可動）─────────────────────────
   側面視角：籃板右側直立、籃框一條水平線、側面網子。靜止時球在左下；
   playing=true（hover）時籃球以自然拋物線飛入（上升減速、下墜加速）、落進框、穿過網。
   想調速度：改兩組 animation 的 2.4s。 */
function BasketballIcon({ playing }: { playing: boolean }) {
  return (
    <svg viewBox="0 0 100 100" style={ICON_SIZE} className={playing ? "bkt bkt-play" : "bkt"}>
      <style>{`
        .bkt .bkt-ball { transform-box: fill-box; transform-origin: center; }
        /* 水平等速前進；上升減速、下墜加速。起點/終點都在畫面外→重置看不到，全程不透明、不閃 */
        @keyframes bktShoot {
          0%  { transform: translate(0,0); }
          10% { transform: translate(7.6px,-31.6px); }
          20% { transform: translate(15.2px,-55.3px); }
          30% { transform: translate(22.8px,-71.1px); }
          40% { transform: translate(30.4px,-79px); }
          50% { transform: translate(38px,-79px); }
          60% { transform: translate(45.6px,-71.1px); }
          70% { transform: translate(53.2px,-55.3px); }
          80% { transform: translate(60.8px,-31.6px); }
          90% { transform: translate(68.4px,0); }
          100%{ transform: translate(76px,39.5px); }
        }
        .bkt-play .bkt-ball { animation: bktShoot 2.4s linear infinite; }
        .bkt .bkt-net { transform-box: fill-box; transform-origin: 58px 44px; }
        @keyframes bktSwish { 0%,72%{transform:scaleY(1)} 80%{transform:scaleY(1.26)} 92%{transform:scaleY(1)} 100%{transform:scaleY(1)} }
        .bkt-play .bkt-net { animation: bktSwish 2.4s linear infinite; }
      `}</style>
      {/* 籃板（右側直立） */}
      <rect x={76} y={16} width={7} height={42} rx={2} fill="#fff" />
      {/* 網子（側面） */}
      <g className="bkt-net" stroke="#fff" strokeWidth={1.3} fill="none" strokeLinecap="round">
        <path d="M45 45 L55 60 M52 45 L57 60 M60 45 L60 60 M68 45 L63 60 M74 45 L65 60" />
        <path d="M50 51 L69 51 M54 56 L64 56" />
      </g>
      {/* 籃框（側面：一條水平直線） */}
      <path d="M43 44 L76 44" stroke="#fff" strokeWidth={3.4} strokeLinecap="round" fill="none" />
      {/* 籃球（從畫面外左下拋入；全程不透明，加淡色邊避免糊在白網上） */}
      <g className="bkt-ball">
        <circle cx={-10} cy={88} r={7.5} fill="#fff" stroke="#0b0b0b" strokeWidth={1} />
        <path d="M-10 80.5 L-10 95.5 M-17.5 88 L-2.5 88" stroke="#0b0b0b" strokeWidth={1.2} fill="none" />
        <path d="M-15 82 Q -11.5 88 -15 94 M-5 82 Q -8.5 88 -5 94" stroke="#0b0b0b" strokeWidth={1.2} fill="none" />
      </g>
    </svg>
  );
}

// 部門格子：名稱在上方 TEXT.depts（順序要一樣）
const DEPTS: DeptDef[] = [
  // 點格子 → 對應部門獨立頁（#/dept/<slug>）。slug 與 department-pages/ 的檔名一致。
  { color: "#915E3E", renderIcon: (playing) => <AbacusIcon playing={playing} />, href: "#/dept/gen" },
  { color: "#9F353A", renderIcon: (playing) => <GuitarIcon playing={playing} />, href: "#/dept/eve" },
  { color: "#42602D", renderIcon: (playing) => <QuillIcon playing={playing} />, href: "#/dept/aca" },
  { color: "#572A3F", renderIcon: (playing) => <CameraIcon playing={playing} />, href: "#/dept/ima" },
  { color: "#23658A", renderIcon: (playing) => <BasketballIcon playing={playing} />, href: "#/dept/sp" },
];

// 純資料：羅馬拼音、照片、對應的人像位置（key 要和上方 FIGURE_ADJUST 的名稱一樣）。
// 頭銜／姓名／系級在上方 TEXT.leaders（順序要一樣）。大小／位置改上方 FIGURE_ADJUST。
const LEADERS = [
  { key: "會長" as const, roman: "TZU-YUN, HUANG", img: imgMeiji as string },
  { key: "副會長" as const, roman: "LING-YA, HUNG", img: imgHongLingYa as string },
];

function DeptCard({ dept, name }: { dept: DeptDef; name: string }) {
  const [hovered, setHovered] = useState(false);
  // 有 href 就用 <a> 讓格子可點進部門頁；沒有就維持 <div>（不可點）。
  const Box: React.ElementType = dept.href ? "a" : "div";

  return (
    <div className="flex flex-col items-center gap-[clamp(5px,0.6vw,9px)]">
      <Box
        href={dept.href}
        aria-label={name}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="relative rounded-[14px] aspect-square w-full overflow-hidden cursor-pointer border transition-all duration-300 block"
        style={{
          // 內部維持黑（深色），不再整片變色
          background: "rgba(255,255,255,0.03)",
          // 外框：hover 時變成部門色
          borderColor: hovered ? dept.color : "rgba(255,255,255,0.2)",
          // 加一圈同色細描邊 + 柔和外光，讓「外框變色」更明顯（想更低調可移除這行）
          boxShadow: hovered ? `0 0 0 1px ${dept.color}, 0 8px 24px -10px ${dept.color}` : "none",
        }}
      >
        {/* icon 一直顯示；hover 時 playing=true 才播放動畫 */}
        <div className="absolute inset-0 flex items-center justify-center">
          {dept.renderIcon(hovered)}
        </div>
      </Box>
      <span className="text-white text-center leading-tight" style={{ fontFamily: "'Noto Sans TC', sans-serif", fontWeight: 700, fontSize: "clamp(0.65rem,0.82vw,13px)" }}>
        {name}
      </span>
    </div>
  );
}

// ── 正副會長資訊（膠囊頭銜／姓名／羅馬拼音／系級）────────────────────────────
// 抽成元件，因為要畫兩次：
//   1) 一份「隱形的中文版」只用來撐出區塊寬度（看不到、點不到、螢幕閱讀器也略過）
//   2) 一份真正顯示的（目前語言）疊在上面
// 這樣不管切成中文或英文，區塊的左邊位置都和中文版一模一樣，不會再跑掉。
type LeaderText = { title: string; name: string; year: string };
function LeaderInfo({
  text,
  termLabel,
  roman,
  en,
  ls,
}: {
  text: LeaderText;
  termLabel: string;
  roman: string;
  en: boolean;
  ls: (zh: string, en?: string) => string; // 字距：中文版直接用第一個值
}) {
  return (
    <>
      <div style={{ padding: "1.5px", background: "linear-gradient(90deg, #D14B4B 0%, #2F9EBD 100%)", borderRadius: "999px", marginBottom: ROLE_MARGIN_BOTTOM }}>
        <div style={{ background: "#000", borderRadius: "999px", padding: "4px 14px", color: "white", fontFamily: "'Noto Sans TC', sans-serif", fontWeight: 650, fontSize: ROLE_FONT_SIZE, letterSpacing: ls("0.16em", "0.04em"), whiteSpace: "nowrap" }}>
          {termLabel.replace("{title}", text.title)}
        </div>
      </div>
      <p className="text-white leading-none" style={{ fontFamily: "'Chiron Hei HK Text', 'Noto Sans TC', sans-serif", fontWeight: 900, fontSize: en ? NAME_FONT_SIZE_EN : NAME_FONT_SIZE, letterSpacing: ls("0.04em", "0"), marginBottom: NAME_MARGIN_BOTTOM }}>
        {text.name}
      </p>
      {/* 羅馬拼音：英文版的姓名已經是英文，就不重複顯示拼音 */}
      {!en && (
        <p style={{ fontFamily: "'Ubuntu Sans Mono', monospace", fontWeight: 400, fontSize: ROMAN_FONT_SIZE, letterSpacing: "0.2em", background: "linear-gradient(90deg, #FFF 0%, #999 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text", marginBottom: ROMAN_MARGIN_BOTTOM }}>
          {roman}
        </p>
      )}
      <div style={{ background: "linear-gradient(90deg, #FFF 0%, #999 100%)", borderRadius: "5px", padding: "4px 14px" }}>
        <span style={{ fontFamily: "'Noto Sans TC', sans-serif", fontWeight: 900, fontSize: YEAR_FONT_SIZE, color: "#000", letterSpacing: ls("0.12em", "0.04em") }}>
          {text.year}
        </span>
      </div>
    </>
  );
}

// standalone=true：當「現任團隊」獨立頁使用（#/current-team）。此時允許內容長高、往下捲，
// 不再用 overflow-hidden 把超出一屏的部分裁掉；預設 false 時＝主頁捲動版，呈現完全不變。
export default function Team({ standalone = false }: { standalone?: boolean } = {}) {
  const { pick, track, isEn } = useI18n();
  const tx = pick(TEXT);
  const [leaderIdx, setLeaderIdx] = useState(0);
  const activeLeader = LEADERS[leaderIdx] ?? LEADERS[0];
  const activeText = tx.leaders[leaderIdx] ?? tx.leaders[0];
  const activeTextZh = TEXT_ZH.leaders[leaderIdx] ?? TEXT_ZH.leaders[0];
  const isDesktop = useIsDesktop();

  return (
    <section id="team" className={`relative bg-black min-h-screen ${standalone ? "overflow-x-clip" : "overflow-hidden"}`}>
      <div className="relative w-full min-h-screen flex flex-col lg:flex-row">
        {/* 左欄排版：捲動版與獨立頁（#/current-team）共用同一套 → 兩邊完全一致（垂直置中＋同樣留白）。 */}
        {/* 左欄上下內距改用常數 CONTENT_PADDING_Y（在上方調整區），想調上下留白改那裡即可。 */}
        <div
          className="flex flex-col px-5 sm:px-8 md:px-[clamp(24px,4.3vw,74px)] w-full lg:w-[clamp(300px,54vw,920px)] lg:flex-shrink-0 justify-center"
          style={{ paddingTop: "var(--page-content-top)", paddingBottom: isDesktop ? CONTENT_PADDING_Y : "40px" }}
        >
          <div>
            <PageEyebrow title="aboutTeam" />
            <Reveal delay={90}>
              <p className="text-white mb-10" style={{ fontFamily: "'Noto Sans TC', sans-serif", fontWeight: 500, fontSize: "clamp(1.0rem,0.95vw,24px)", lineHeight: isEn ? 1.8 : 2, letterSpacing: track("0.1em"), maxWidth: "520px" }}>
                {tx.intro}
              </p>
            </Reveal>

            <div className="flex flex-col gap-[clamp(8px,1vw,14px)] max-w-full sm:max-w-[520px] lg:max-w-[clamp(280px,42vw,700px)]">
              <div className="grid grid-cols-3 gap-[clamp(8px,1vw,14px)]">
                {DEPTS.slice(0, 3).map((dept, i) => (
                  <Reveal key={dept.href} delay={100 + i * 40}>
                    <DeptCard dept={dept} name={tx.depts[i]} />
                  </Reveal>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-[clamp(8px,1vw,14px)]">
                {DEPTS.slice(3).map((dept, i) => (
                  <Reveal key={dept.href} delay={220 + i * 40}>
                    <DeptCard dept={dept} name={tx.depts[i + 3]} />
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 右半：人像區。z-10 讓溢出的人像蓋在左半黑底之上；這裡不再用 overflow-hidden，
            人像往左移才不會被「裁切」。背景建築線條改由內層自己包 overflow-hidden 以保留圓角。 */}
        <div className="relative min-h-[440px] sm:min-h-[560px] lg:flex-1 lg:min-h-[600px] mt-4 lg:mt-0 z-10">
          <div className="absolute inset-0 overflow-hidden rounded-[24px] lg:rounded-none">
            <img src={imgBuildingHistory} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none" style={{ opacity: 0.06 }} />
          </div>
          <div className="absolute left-0 right-0" style={{ top: "clamp(20px,3.5vw,74px)", bottom: "clamp(20px,3.5vw,74px)" }}>
            <div className="absolute inset-0 flex items-end">
              <div className="absolute inset-0 flex items-end pointer-events-none select-none">
                {LEADERS.map((leader, i) => {
                  const isActive = i === leaderIdx;
                  // 這個人的大小／位置：去上方 FIGURE_ADJUST 找同名（會長／副會長）的那塊。
                  const adj = isDesktop
                    ? FIGURE_ADJUST[leader.key] ?? Object.values(FIGURE_ADJUST)[0]
                    : FIGURE_ADJUST_MOBILE;
                  return (
                    <div
                      key={leader.key}
                      className="absolute inset-0 flex items-end transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{
                        opacity: isActive ? 1 : 0,
                        // 位置：這個人的 x / y（未選中時額外 +18px 做橫向滑入效果）。
                        transform: isActive
                          ? `translate(${adj.x}, ${adj.y})`
                          : `translate(calc(${adj.x} + 18px), ${adj.y})`,
                        pointerEvents: "none",
                      }}
                    >
                      <div className="h-full flex-shrink-0 flex items-end justify-end pr-2 sm:pr-10 lg:pr-0 lg:justify-start w-full">
                        <img
                          src={leader.img}
                          alt={tx.leaders[i]?.name ?? ""}
                          className="w-auto max-w-[70%] lg:max-w-full object-contain object-bottom"
                          style={{
                            height: adj.size,
                            opacity: isActive ? 1 : 0,
                            // 底部漸層遮罩（調整區在檔案上方 FIGURE_FADE_START / FIGURE_FADE_END）
                            WebkitMaskImage: FIGURE_FADE_MASK,
                            maskImage: FIGURE_FADE_MASK,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              {/* 姓名資訊區塊：寬度永遠由「隱形中文版」決定 → 中英切換時位置固定在中文版的位置 */}
              <div className="absolute left-4 right-4 top-4 sm:left-6 sm:right-6 lg:left-auto lg:right-[4vw] lg:top-[40vh] lg:bottom-auto max-w-[min(55%,320px)] lg:max-w-[22vw] z-10 lg:z-auto">
                {/* 1) 隱形中文版：只負責撐寬度與高度 */}
                <div aria-hidden className="invisible flex flex-col items-start pointer-events-none select-none">
                  <LeaderInfo text={activeTextZh} termLabel={TEXT_ZH.termLabel} roman={activeLeader.roman} en={false} ls={(zh) => zh} />
                </div>
                {/* 2) 真正顯示的內容（目前語言），從同一個左上角開始排 */}
                <div className="absolute left-0 top-0 w-full flex flex-col items-start">
                  <LeaderInfo text={activeText} termLabel={tx.termLabel} roman={activeLeader.roman} en={isEn} ls={track} />
                </div>
              </div>
            </div>
          </div>

          {/* 切換鈕：桌機版位置吃上方 TOGGLE_BOTTOM_OFFSET / TOGGLE_RIGHT_OFFSET（透過 CSS 變數帶入） */}
          <div
            className="absolute left-4 right-4 bottom-4 sm:left-auto sm:right-6 lg:left-auto lg:right-[var(--toggle-right)] lg:bottom-[var(--toggle-bottom)] rounded-full border border-white/20 p-[3px] max-w-fit z-20"
            style={{ "--toggle-bottom": TOGGLE_BOTTOM_OFFSET, "--toggle-right": TOGGLE_RIGHT_OFFSET } as React.CSSProperties}
          >
            <div className="absolute top-[3px] bottom-[3px] rounded-full bg-white" style={{ width: "calc(50% - 3px)", left: leaderIdx === 0 ? "3px" : "calc(50%)", transition: "left 300ms cubic-bezier(0.4,0,0.2,1)" }} />
            {/* grid 兩欄等寬：英文「Vice President」比較長，兩個按鈕仍一樣寬，白色滑塊才會剛好蓋住 */}
            <div className="relative grid grid-cols-2">
              {LEADERS.map((l, i) => (
                <button key={l.key} onClick={() => setLeaderIdx(i)} className="relative z-10 px-5 py-2 rounded-full text-center whitespace-nowrap" style={{ fontFamily: "'Noto Sans TC', sans-serif", fontWeight: leaderIdx === i ? 700 : 400, fontSize: "clamp(0.7rem,0.85vw,14px)", color: leaderIdx === i ? "black" : "rgba(255,255,255,0.35)", transition: "color 300ms ease" }}>
                  {tx.leaders[i]?.title}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}