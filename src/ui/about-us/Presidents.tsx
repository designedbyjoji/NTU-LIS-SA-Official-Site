import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { PageEyebrow, Reveal, useIsDesktop } from "../general/shared";
import ScrollIndicator from "../general/ScrollIndicator";
import { PRESIDENTS, DEPT_FULL_EN, hasVoteCounts, type Dept, type Election, type Candidate, type PhotoTune, type PhotoBy } from "./presidents";
import { defineText, useI18n } from "../i18n";

/**
 * 歷任會長頁（PAST PRESIDENTS）── 版型／呈現邏輯
 * ─────────────────────────────────────────────────────────────
 * ● 版面：左半可捲動（標題 → 第X屆 → 任期 → 簡介 → 團隊成員名單），
 *          右半 sticky 固定（會長照片、姓名、系級、英文名、屆數切換器）。
 * ● 切換器：中間是紅→藍漸層的屆數數字；左邊紅點、右邊藍點。
 *          電腦：滑鼠移到左紅點 → 放大成紅色「<」＝上一屆（較早）；右藍點 → 藍色「>」＝下一屆（較新）。
 *          手機／平板：直接顯示箭頭圓鈕（觸控沒有 hover）。端點自動停用。
 * ● 選舉結果：有票數 → 完整面板（長條＋投票率環＋參選人）；
 *              多組候選人（groups）→ 長條改成各組得票；沒填選舉人數就不顯示投票率環；
 *              只填參選人、沒填票數 → 簡化面板（虛線空環「查無票數」＋說明＋參選人）。
 *
 * ★ 要新增／修改某一屆的「內容」（姓名、簡介、團隊名單、選舉結果…），
 *   請改同資料夾的 presidents.ts，這支檔案（版型）通常不用動。
 */

// ── 畫面文字（中英兩份；英文那份結構要和中文一樣）──────────────────────────
// genTitle：左上大標，{gen} 會換成屆數（英文版會自動加 st/nd/rd/th）
const TEXT = defineText({
  zh: {
    genTitle: "第 {gen} 屆系學會",
    term: "任期：",
    present: "至今",
    introPending: "本屆簡介整理中，敬請期待。",
    currentTeam: "現任團隊",
    teamMembers: "團隊成員",
    photoPending: "照片待補",
    photoByFb: "照片來源：臺大圖資系學會官方 Facebook",
    photoByIg: "照片來源：臺大圖資系學會官方 Instagram",
    photoBySelf: "照片來源：會長本人提供",
    older: "上一屆（較早）",
    newer: "下一屆（較新）",
    election: "選舉結果",
    voteDate: "投票日期：",
    agree: "同意票",
    disagree: "不同意票",
    turnout: "投票率",
    source: "資料來源：",
    defaultSource: "臺大圖資系學會選委會",
    valid: "有效票",
    invalid: "無效票",
    electorate: "選舉人數",
    candidates: "參選人 ①",
    noVotes: "查無票數",
    noVotesNote: "本屆選舉的開票數據目前查無紀錄，僅保留參選人名單；如有相關資料，歡迎與系學會聯繫補齊。",
  },
  en: {
    genTitle: "The {gen} LISSA",
    term: "Term: ",
    present: "present",
    introPending: "We're still writing up this term's story — stay tuned.",
    currentTeam: "Current Team",
    teamMembers: "Our Team",
    photoPending: "Photo coming soon",
    photoByFb: "Photo: NTU LISSA official Facebook",
    photoByIg: "Photo: NTU LISSA official Instagram",
    photoBySelf: "Photo: courtesy of the president",
    older: "Previous term (older)",
    newer: "Next term (newer)",
    election: "Election Results",
    voteDate: "Voting date: ",
    agree: "Yes",
    disagree: "No",
    turnout: "Turnout",
    source: "Source: ",
    defaultSource: "NTU LISSA Election Committee",
    valid: "Valid votes",
    invalid: "Invalid votes",
    electorate: "Eligible voters",
    candidates: "Candidates ①",
    noVotes: "No data",
    noVotesNote: "Vote counts for this election are no longer on record — only the candidate list survives. If you have the results, please get in touch with the association.",
  },
});

// 英文序數：1st、2nd、3rd、4th…、11th、12th、13th、21st…
function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

// 威妥瑪拼音「TZU-YUN, HUANG」→ 英文版顯示用的「Tzu-Yun, Huang」
function romanToDisplay(roman: string): string {
  const [given, surname] = roman.split(",").map((s) => s.trim());
  const cap = (w: string) => w.toLowerCase().replace(/(^|-)([a-z])/g, (_, p, c) => p + c.toUpperCase());
  return surname ? `${cap(given)}, ${cap(surname)}` : cap(given);
}

// ── 字型（與全站一致；Chiron Hei HK 為商用字體，退回 Noto Sans TC）──
const zhDisplay = "'Chiron Hei HK Text', 'Noto Sans TC', sans-serif"; // 姓名（中文）
const zhFont = "'Noto Sans TC', sans-serif"; // 內文
const monoFont = "'Ubuntu Sans Mono', monospace"; // 英文名 / 標籤 / 屆數
const enDisplay = "'Josefin Sans', sans-serif"; // 英文大標

// 現任屆＝陣列第一個（最新）。任期由屆數推算（第52屆＝2025.07~2026.07；每屆一年）；
// 現任這屆結束改顯示「至今」，讓使用者一眼看出是新上任、任期進行中的會長。
const CURRENT_GEN = PRESIDENTS[0]?.gen;
function termOf(gen: number, present: string) {
  const start = gen + 1973; // 52 -> 2025
  if (gen === CURRENT_GEN) return `${start}.07 ～ ${present}`;
  return `${start}.07 ～ ${start + 1}.07`;
}

// ── 「現任團隊」按鈕：只在「現任這屆」且尚未填團隊名單（depts 為空）時，於簡介下方出現。──
// 之後若把現任屆的 depts 補上，按鈕會自動消失、改顯示團隊名單。按鈕文字在上方 TEXT.currentTeam。
const CURRENT_TEAM_HREF = "#/current-team";

// hex → rgba（給按鈕光暈用）
function hexToRgba(hex: string, a: number): string {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

// ── 屆數切換器上的「點 → 箭頭」按鈕（與部門頁同一套設計）─────────
// ● 電腦（有滑鼠）：平常是脈動圓點 ＋ 向外擴散的「聲納圈」；滑鼠移上去 → 彈出實心箭頭圓鈕。
// ● 手機／平板（觸控）：直接顯示箭頭圓鈕，外圈擴散漣漪、箭頭往前輕推，點下有按壓回饋。
// ● 已到最舊／最新一屆：變暗、不再有動畫。
// 樣式寫在下方 <style> 的 .pp-nav-* 區塊。
function NavArrow({
  dir,
  color,
  disabled,
  onClick,
  label,
}: {
  dir: "prev" | "next";
  color: string;
  disabled: boolean;
  onClick: () => void;
  label: string;
}) {
  const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`pp-nav pp-nav--${dir} relative flex items-center justify-center shrink-0 disabled:cursor-default`}
      style={{ width: "46px", height: "46px", ["--nav-c" as string]: color, ["--nav-glow" as string]: hexToRgba(color, 0.6) } as CSSProperties}
    >
      {/* 電腦版平常狀態：脈動圓點 ＋ 聲納圈 */}
      <span className="pp-nav-dot absolute inset-0 flex items-center justify-center">
        <span className="pp-nav-ring absolute rounded-full" />
        <span className="pp-nav-core absolute rounded-full" />
      </span>
      {/* 箭頭圓鈕（電腦 hover 才出現；手機常駐） */}
      <span className="pp-nav-btn absolute inset-0 rounded-full flex items-center justify-center">
        <span className="pp-nav-ripple absolute inset-0 rounded-full" />
        <Icon size={22} strokeWidth={2.6} className="pp-nav-icon relative text-white" />
      </span>
    </button>
  );
}

// ── 單一部門卡片 ───────────────────────────────────────────
function DeptCard({ dept }: { dept: Dept }) {
  const { isEn, track } = useI18n();
  const deptName = isEn ? DEPT_FULL_EN[dept.en] ?? dept.zh : dept.zh;
  return (
    <div
      className="rounded-2xl border p-4 sm:p-5"
      style={{ borderColor: dept.color, background: "rgba(255,255,255,0.02)" }}
    >
      <p className="mb-4 whitespace-nowrap" style={{ fontFamily: monoFont, fontWeight: 700, fontSize: "clamp(0.68rem,0.9vw,0.85rem)", letterSpacing: track("0.12em", "0.04em") }}>
        <span style={{ color: dept.color }}>{dept.en}.</span>{" "}
        <span className="text-white/85">{deptName}</span>
      </p>
      <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
        {dept.members.map((m, i) => (
          <div key={`${m.n}-${i}`} className="flex items-center gap-2 min-w-0">
            <span
              className="shrink-0 text-white/70 rounded-[4px] px-1.5 py-0.5"
              style={{ fontFamily: monoFont, fontWeight: 500, fontSize: "0.6rem", background: "rgba(255,255,255,0.12)", letterSpacing: "0.04em" }}
            >
              {m.c}
            </span>
            <span className="text-white truncate" style={{ fontFamily: zhFont, fontWeight: 700, fontSize: "clamp(0.8rem,1vw,0.95rem)", letterSpacing: "0.08em" }}>
              {m.n}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// 把部門依「估算高度」分成左右兩欄（保留原順序）。左欄先填、且高度 ≥ 右欄，
// 讓兩欄各自向下緊貼堆疊、不會因整列對齊而在中間留空；剩餘空白只落在右下角。
function splitTwoColumns(depts: Dept[]): [Dept[], Dept[]] {
  const weight = (d: Dept) => 1 + Math.ceil(d.members.length / 2); // 標題列 + 名單列數
  const half = depts.reduce((s, d) => s + weight(d), 0) / 2;
  const left: Dept[] = [];
  const right: Dept[] = [];
  let acc = 0;
  for (const d of depts) {
    if (acc < half) {
      left.push(d);
      acc += weight(d);
    } else {
      right.push(d);
    }
  }
  return [left, right];
}

// ── 會長照片：交叉淡入舞台 ─────────────────────────────────
// 切換屆時，新照片淡入、舊照片淡出（cross-dissolve），而非硬切；配合下方預先載入避免卡頓。
const PHOTO_H = "clamp(280px, 50vh, 560px)"; // 照片區高度（與姓名/屆數的固定位置對齊）

// 照片底部漸層遮罩：讓每張會長照片的下緣淡出、像漂浮融進黑背景，而非硬切一條黑邊。
// ★ 全部會長的預設值（指人物高度的 %）：想讓淡出範圍更多→把 72 調小（例如 60，淡出下方 40%）；想更少→調大（例如 82）。
//   只想調「某一屆」：到 presidents.ts 該屆加 photo: { fade: 60 }（y／zoom 也在那裡個別調）。
const PHOTO_FADE_DEFAULT = 72;

// ★ 照片來源宣告（滑鼠移到照片上才出現，位於照片區底部正中央的小字）
const PHOTO_CREDIT = {
  fontSize: "0.68rem", // 字級
  y: 0,                // 上下位置（px）：正值往下、負值往上
};
const photoFade = (start: number) => `linear-gradient(to bottom, #000 ${start}%, transparent 100%)`;

// ── 自動對齊：找出照片裡「人物」實際所在的範圍 ──
// 去背 PNG 四周常留一大片透明空白（例如 52pres.png 有九成是空白），
// 如果照整張圖排版，人物會變很小、底部淡出也會落在空白處 → 照片下緣看起來像被切掉。
// 這裡把照片縮小畫到看不見的 canvas 上，掃描透明度，找出人物的上下左右邊界，
// 之後只顯示這個範圍：人物自動撐滿照片區高度、置中，淡出也剛好落在人物下緣。
// 沒有透明背景的照片（JPG）＝整張都是人物，效果等同原樣。結果會快取，同一張圖只算一次。
type Box = { l: number; t: number; w: number; h: number; ratio: number }; // 比例（0～1）＋人物區寬高比
const subjectBoxCache = new Map<string, Box>();
const FULL_BOX = (ratio: number): Box => ({ l: 0, t: 0, w: 1, h: 1, ratio });

function useSubjectBox(src: string): Box | null {
  const [box, setBox] = useState<Box | null>(() => subjectBoxCache.get(src) ?? null);

  useEffect(() => {
    const cached = subjectBoxCache.get(src);
    if (cached) { setBox(cached); return; }
    setBox(null);
    let alive = true;
    const img = new window.Image();
    img.onload = () => {
      const W = img.naturalWidth || 1;
      const H = img.naturalHeight || 1;
      let result = FULL_BOX(W / H);
      try {
        const w = 200;
        const h = Math.max(1, Math.round((H / W) * w));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const px = ctx.getImageData(0, 0, w, h).data;
          let x0 = w, y0 = h, x1 = -1, y1 = -1;
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              if (px[(y * w + x) * 4 + 3] > PHOTO_ALPHA) {
                if (x < x0) x0 = x;
                if (x > x1) x1 = x;
                if (y < y0) y0 = y;
                if (y > y1) y1 = y;
              }
            }
          }
          if (x1 >= x0 && y1 >= y0) {
            const l = x0 / w, t = y0 / h;
            const bw = (x1 + 1) / w - l, bh = (y1 + 1) / h - t;
            result = { l, t, w: bw, h: bh, ratio: (bw * W) / (bh * H) };
          }
        }
      } catch {
        // 讀不到像素（理論上不會發生）→ 維持整張顯示
      }
      subjectBoxCache.set(src, result);
      if (alive) setBox(result);
    };
    img.onerror = () => { if (alive) setBox(FULL_BOX(1)); };
    img.src = src;
    return () => { alive = false; };
  }, [src]);

  return box;
}

// 掃描時「不透明度 > 這個值」才算人物（0～255）。邊緣有淡淡雜點被算進去時可調高。一般不用改。
const PHOTO_ALPHA = 24;

function SubjectPhoto({ src, name, tune }: { src: string; name: string; tune?: PhotoTune }) {
  const box = useSubjectBox(src);
  const y = tune?.y ?? 0;
  const zoom = tune?.zoom ?? 1;
  const fade = photoFade(tune?.fade ?? PHOTO_FADE_DEFAULT);
  const b = box ?? FULL_BOX(1);
  return (
    <div className="absolute inset-0 flex justify-center items-start select-none pointer-events-none">
      {/* 外框＝人物範圍（寬高比與人物相同，最高＝照片區高度、最寬＝照片區寬度）；
          淡出遮罩、個別微調（y 往下移、zoom 以頂端中央縮放）都套在這個框上 */}
      <div
        className="relative overflow-hidden"
        style={{
          width: `min(100%, calc(${PHOTO_H} * ${b.ratio}))`,
          aspectRatio: String(b.ratio),
          WebkitMaskImage: fade,
          maskImage: fade,
          transformOrigin: "50% 0",
          transform: y || zoom !== 1 ? `translateY(${y}px) scale(${zoom})` : undefined,
          opacity: box ? 1 : 0, // 偵測完成前先隱藏，避免跳動
        }}
      >
        {/* 整張原圖放大、往左上移，讓「人物範圍」剛好對齊外框 */}
        <img
          src={src}
          alt={name}
          className="absolute max-w-none"
          style={{
            width: `${100 / b.w}%`,
            height: `${100 / b.h}%`,
            left: `${(-b.l / b.w) * 100}%`,
            top: `${(-b.t / b.h) * 100}%`,
          }}
        />
      </div>
    </div>
  );
}

function renderPhoto(src: string, name: string, pendingLabel: string, tune?: PhotoTune) {
  if (src) return <SubjectPhoto src={src} name={name} tune={tune} />;
  // 沒有照片：置中「照片待補」佔位框
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div
        className="flex flex-col items-center justify-center gap-3 text-white/25 rounded-2xl border border-white/10"
        style={{ height: "100%", width: "clamp(220px, 26vw, 380px)", fontFamily: monoFont, letterSpacing: "0.2em" }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" className="w-16 h-16">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" strokeLinecap="round" />
        </svg>
        <span className="text-xs">{pendingLabel}</span>
      </div>
    </div>
  );
}

function PhotoStage({ src, name, tune, credit }: { src: string; name: string; tune?: PhotoTune; credit?: string }) {
  const { pick } = useI18n();
  const pendingLabel = pick(TEXT).photoPending;
  const keyRef = useRef(0);
  const [layers, setLayers] = useState<{ k: number; src: string; tune?: PhotoTune }[]>([{ k: 0, src, tune }]);
  const removeTimer = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    // 真正把新照片疊上來、開始交叉溶解（舊層在 650ms 後移除）
    const commit = () => {
      if (cancelled) return;
      setLayers((cur) => {
        const top = cur[cur.length - 1];
        if (top && top.src === src) return cur; // 沒變就不動作
        keyRef.current += 1;
        return [...cur, { k: keyRef.current, src, tune }].slice(-2); // 僅保留「舊 + 新」兩層
      });
      if (removeTimer.current) window.clearTimeout(removeTimer.current);
      removeTimer.current = window.setTimeout(() => setLayers((cur) => cur.slice(-1)), 650);
    };

    // 先「等新照片解碼完成」再開始動畫：舊照片撐著不移除，避免出現全黑空檔，
    // 讓每一屆的切換都跟已快取的近幾屆一樣是平順的交叉溶解（而非黑→淡入）。
    if (!src) {
      commit(); // 佔位框沒有圖片，直接切
    } else if (typeof window !== "undefined") {
      const img = new window.Image();
      img.src = src;
      if (img.decode) {
        img.decode().then(commit).catch(commit); // 解碼好或失敗都照常切
      } else if (img.complete) {
        commit();
      } else {
        img.onload = commit;
        img.onerror = commit;
      }
    } else {
      commit();
    }

    return () => { cancelled = true; };
  }, [src]);

  return (
    <div className="group relative w-full" style={{ height: PHOTO_H }}>
      {layers.map((layer, i) => (
        <div key={layer.k} className={i === layers.length - 1 ? "pp-photo-in" : "pp-photo-out"} style={{ position: "absolute", inset: 0 }}>
          {renderPhoto(layer.src, name, pendingLabel, layer.tune)}
        </div>
      ))}

      {/* 照片來源宣告：滑鼠移到照片上才淡入；位於照片區底部正中央（absolute，不影響姓名／屆數的位置）。
          沒有照片就不顯示。⚠ 手機／平板沒有滑鼠，點一下照片時才會出現。 */}
      {src && credit && (
        <p
          className="absolute left-0 right-0 text-center text-white/45 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            bottom: -PHOTO_CREDIT.y, // 位置用 bottom，不用 transform
            fontFamily: monoFont,
            fontSize: PHOTO_CREDIT.fontSize,
            letterSpacing: "0.04em",
          }}
        >
          {credit}
        </p>
      )}
    </div>
  );
}

// ── 右半：會長個人資訊面板（照片 → 姓名/系級 → 英文名 → 屆數切換器，全部置中）──
// 桌機以 fixed 釘在右半、永遠顯示；手機則靜態顯示於頁面上方。
// 英文版：姓名直接顯示拼音（如 Tzu-Yun Huang），下面那行拼音就不重複顯示。
function ProfilePanel({
  name,
  cls,
  roman,
  gen,
  photo,
  photoTune,
  photoBy,
  canOlder,
  canNewer,
  onOlder,
  onNewer,
}: {
  name: string;
  cls: string;
  roman: string;
  gen: number;
  photo: string;
  photoTune?: PhotoTune;
  photoBy?: PhotoBy;
  canOlder: boolean;
  canNewer: boolean;
  onOlder: () => void;
  onNewer: () => void;
}) {
  const { pick, isEn, track } = useI18n();
  const tx = pick(TEXT);
  const displayName = isEn && roman ? romanToDisplay(roman) : name;
  return (
    // 固定頂端對齊（justify-start + 固定 pt）：照片、姓名、屆數在每一屆都落在同一垂直位置，換屆不位移。
    // 手機版面板在頁面最上方，用 --page-content-top 讓照片避開頁面小標題；桌機（右半 fixed）維持 112px。
    <div className="w-full h-full flex flex-col items-center justify-start text-center px-6 sm:px-10 pt-[var(--page-content-top)] lg:pt-[112px] pb-16">
      {/* 會長照片（交叉淡入；縮小、完整顯示人物；頭頂大致與左側 ABOUT US 齊高）*/}
      <PhotoStage
        src={photo}
        name={displayName}
        tune={photoTune}
        credit={photoBy === "self" ? tx.photoBySelf : photoBy === "ig" ? tx.photoByIg : tx.photoByFb}
      />

      {/* 姓名 + 系級徽章（置中）
          徽章與姓名「垂直置中」對齊（items-center），而不是貼底（舊版 items-end 會讓徽章看起來偏高）。
          英文姓名的大寫字母重心比中文略低，所以英文版徽章再往下微移 0.12em，讓它對準字母的中線。 */}
      <div className="flex items-center justify-center gap-3 mt-7">
        <p className="text-white leading-none" style={{ fontFamily: zhDisplay, fontWeight: 900, fontSize: isEn ? "clamp(1.8rem,3vw,2.8rem)" : "clamp(2.2rem,4vw,3.6rem)", letterSpacing: track("0.08em", "0"), whiteSpace: "nowrap" }}>
          {displayName}
        </p>
        {cls && (
          <span
            className="shrink-0 rounded-[6px] px-3 py-1 leading-tight"
            style={{ background: "linear-gradient(90deg,#FFF 0%,#B3B3B3 100%)", color: "#000", fontFamily: monoFont, fontWeight: 700, fontSize: "clamp(0.85rem,1.2vw,1.15rem)", letterSpacing: "0.06em", transform: isEn ? "translateY(0.12em)" : undefined }}
          >
            {cls}
          </span>
        )}
      </div>

      {/* 英文名（置中，兩側細線）；英文版姓名已是拼音，就改顯示中文姓名 */}
      {(isEn ? name && name !== "—" : roman) && (
        <div className="flex items-center justify-center gap-3 mt-3">
          <span className="h-px w-8 sm:w-12" style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.5))" }} />
          <span style={{ fontFamily: isEn ? zhFont : monoFont, fontWeight: 400, fontSize: "clamp(0.72rem,1vw,0.95rem)", letterSpacing: "0.22em", background: "linear-gradient(90deg,#FFF 0%,#8f8f8f 100%)", WebkitBackgroundClip: "text", backgroundClip: "text", WebkitTextFillColor: "transparent", color: "transparent" }}>
            {isEn ? name : roman}
          </span>
          <span className="h-px w-8 sm:w-12" style={{ background: "linear-gradient(90deg, rgba(255,255,255,0.5), transparent)" }} />
        </div>
      )}

      {/* 屆數切換器：•  52  •（置中） */}
      <div className="flex items-center justify-center gap-5 sm:gap-7 mt-8">
        <NavArrow dir="prev" label={tx.older} color="#D14B4B" disabled={!canOlder} onClick={onOlder} />
        <span
          className="tabular-nums leading-none select-none"
          style={{
            fontFamily: monoFont,
            fontWeight: 700,
            fontSize: "clamp(2.4rem,4.5vw,4rem)",
            letterSpacing: "0.06em",
            background: "linear-gradient(90deg, #D14B4B 0%, #2F9EBD 100%)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            WebkitTextFillColor: "transparent",
            color: "transparent",
          }}
        >
          {gen}
        </span>
        <NavArrow dir="next" label={tx.newer} color="#2F9EBD" disabled={!canNewer} onClick={onNewer} />
      </div>
    </div>
  );
}

// ── 選舉結果面板（左半；接在「團隊成員」下方）─────────────────
// ● 標題徽章：與「團隊成員」完全同款（同字型 zhFont、同尺寸、同內距）。
// ● 長條：滿格基準＝有效票（同意＋不同意）；所以同意 68/68＝填滿，不同意 0＝只剩紅藍漸層外框。
// ● 投票率 Donut：大而細的紅藍漸層整圈；中央百分比＝有效票÷選舉人數（自動計算）。
// ● 查無票數（presidents.ts 只填 candidates）：改顯示 ElectionNoData 簡化面板。
// 數字（票數、屆數、百分比）用 Josefin Sans（enDisplay）；中文標題用 Chiron Hei（zhDisplay/zhFont）。
const ELECTION_GRAD = "linear-gradient(90deg, #D14B4B 0%, #2F9EBD 100%)"; // 全站紅→藍
const DONUT_W = "clamp(180px,15vw,220px)"; // 投票率環（與查無票數的虛線空環）尺寸

// 標題列：選舉結果徽章（＝團隊成員同款）＋ 投票日期（沒填日期就不顯示）
function ElectionHeader({ date }: { date?: string }) {
  const { pick, track } = useI18n();
  const tx = pick(TEXT);
  return (
    <div className="flex items-center gap-4 mb-10 flex-wrap">
      <div className="inline-flex rounded-full" style={{ padding: "1.5px", background: ELECTION_GRAD }}>
        <div className="rounded-full bg-black px-6 py-2">
          <span className="text-white" style={{ fontFamily: zhFont, fontWeight: 700, fontSize: "clamp(0.9rem,1.1vw,1.05rem)", letterSpacing: track("0.24em", "0.06em"), paddingLeft: track("0.24em", "0.06em") }}>
            {tx.election}
          </span>
        </div>
      </div>
      {date && (
        <span className="text-white/40" style={{ fontFamily: monoFont, fontWeight: 500, fontSize: "0.8rem", letterSpacing: "0.12em", color: "#ffffff", opacity: 0.8 }}>
          {tx.voteDate}{date}
        </span>
      )}
    </div>
  );
}

// 參選人方塊（紅藍漸層外框）；ml-auto 把方塊推到最右
// ★ 多組候選人（groups 有填 members）：每一組各自一個方塊，左右並排（窄螢幕放不下時自動換行）；
//   方塊標題換成組別名稱（如「一號候選人」）。沒有分組時就照 candidates 顯示一個方塊。
type CandidateGroup = { label: string; members: Candidate[] };
function CandidatesBox({ candidates, groups }: { candidates: Candidate[]; groups?: CandidateGroup[] }) {
  const { pick } = useI18n();
  const tx = pick(TEXT);
  if (groups && groups.length > 0) {
    return (
      <div className="flex flex-wrap gap-3 self-end ml-auto">
        {groups.map((g, gi) => (
          <CandidateCard key={`grp-${gi}`} title={g.label} members={g.members} />
        ))}
      </div>
    );
  }
  return (
    <div className="self-end ml-auto">
      <CandidateCard title={tx.candidates} members={candidates} />
    </div>
  );
}

// 單一參選人方塊：標題＋（系級標籤＋姓名）列表
function CandidateCard({ title, members }: { title: string; members: Candidate[] }) {
  const { track } = useI18n();
  return (
    <div className="rounded-2xl" style={{ padding: "1.5px", background: ELECTION_GRAD }}>
      <div className="rounded-2xl px-6 py-5 h-full" style={{ background: "#0a0a0a" }}>
        <p className="text-white/60 text-center mb-4" style={{ fontFamily: zhFont, fontWeight: 500, fontSize: "0.85rem", letterSpacing: track("0.24em", "0.06em"), paddingLeft: track("0.24em", "0.06em") }}>
          {title}
        </p>
        <div className="space-y-3">
          {members.map((cd, i) => (
            <div key={`${cd.n}-${i}`} className="flex items-center gap-2.5">
              <span
                className="shrink-0 text-white/70 rounded-[4px] px-1.5 py-0.5"
                style={{ fontFamily: monoFont, fontWeight: 500, fontSize: "0.62rem", background: "rgba(255,255,255,0.12)", letterSpacing: "0.04em" }}
              >
                {cd.c}
              </span>
              <span className="text-white" style={{ fontFamily: zhDisplay, fontWeight: 900, fontSize: "clamp(1rem,1.3vw,1.2rem)", letterSpacing: "0.14em" }}>
                {cd.n}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── 查無票數：簡化面板 ─────────────────────────────────────
// 左：虛線空環（中央「—」＋「查無票數」），表示資料缺漏而非 0%；中：說明文字；右下：參選人。
// 有填 source 才顯示資料來源（沒有票數，就不掛預設的選委會來源）。
function ElectionNoData({ e }: { e: Election }) {
  const { pick, isEn, track } = useI18n();
  const tx = pick(TEXT);
  const source = isEn ? e.sourceEn ?? e.source : e.source;
  return (
    <div className="w-full">
      <ElectionHeader date={e.date} />
      <div className="flex flex-wrap items-start gap-x-10 sm:gap-x-12 gap-y-8">
        {/* 左：虛線空環 */}
        <div className="flex flex-col shrink-0" style={{ width: DONUT_W }}>
          <div className="relative" style={{ width: "100%", aspectRatio: "1" }}>
            <div className="absolute inset-0 rounded-full" style={{ border: "2px dashed rgba(255,255,255,0.22)" }} />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
              <span className="text-white/35 leading-none" style={{ fontFamily: enDisplay, fontWeight: 700, fontSize: "clamp(2.6rem,4vw,3.4rem)" }}>
                —
              </span>
              <span className="text-white/55" style={{ fontFamily: zhFont, fontWeight: 700, fontSize: "0.85rem", letterSpacing: track("0.2em", "0.06em"), paddingLeft: track("0.2em", "0.06em") }}>
                {tx.noVotes}
              </span>
            </div>
          </div>
          {source && (
            <p className="mt-4 text-center" style={{ fontFamily: zhFont, fontWeight: 500, fontSize: "0.72rem", letterSpacing: track("0.08em"), color: "#ffffff", opacity: 0.6 }}>
              {tx.source}{source}
            </p>
          )}
        </div>

        {/* 中：說明文字（垂直置中對齊空環） */}
        <div className="flex items-center self-stretch" style={{ minHeight: DONUT_W, maxWidth: "260px" }}>
          <p className="text-white/50" style={{ fontFamily: zhFont, fontWeight: 500, fontSize: "0.85rem", lineHeight: 1.9, letterSpacing: track("0.06em", "0.01em") }}>
            {tx.noVotesNote}
          </p>
        </div>

        {/* 右下：參選人 */}
        <CandidatesBox candidates={e.candidates} />
      </div>
    </div>
  );
}

function ElectionResult({ e }: { e: Election }) {
  const { pick, isEn, track } = useI18n();
  const tx = pick(TEXT);

  // 沒填票數（沒有 groups，且同意／不同意／選舉人數任一缺）→ 顯示「參選人＋查無票數」簡化面板
  if (!hasVoteCounts(e)) {
    return <ElectionNoData e={e} />;
  }
  // 長條資料：多組候選人 → 各組得票；單一組 → 同意／不同意
  const rows =
    e.groups && e.groups.length > 0
      ? e.groups.map((g) => ({ label: isEn ? g.labelEn ?? g.label : g.label, value: g.votes, names: (g.members ?? []).map((m) => m.n) }))
      : [
          { label: tx.agree, value: e.agree ?? 0, names: [] as string[] },
          { label: tx.disagree, value: e.disagree ?? 0, names: [] as string[] },
        ];
  const electorate = e.electorate ?? 0; // 選舉人數；0＝沒填（多組候選人時可能查無）→ 不顯示投票率環
  const hasTurnout = electorate > 0;

  const valid = rows.reduce((s, r) => s + r.value, 0); // 有效票
  const invalid = e.invalid ?? 0; // 廢票（預設 0）
  const turnout = hasTurnout ? Math.round(((valid + invalid) / electorate) * 100) : 0; // 投票率 %＝(有效票＋無效票)÷選舉人數（四捨五入）
  const base = Math.max(valid, 1); // 長條滿格＝有效票總數
  const bars = rows.map((r) => ({ ...r, pct: Math.min(100, (r.value / base) * 100) }));
  // 參選人方塊的分組資料：多組候選人且有填 members 才分組顯示
  const candGroups = (e.groups ?? [])
    .filter((g) => g.members && g.members.length > 0)
    .map((g) => ({ label: isEn ? g.labelEn ?? g.label : g.label, members: g.members ?? [] }));
  const source = (isEn ? e.sourceEn : e.source) ?? tx.defaultSource;
  const labelTrack = track("0.16em", "0.02em");

  // ── 投票率環的漸層字串 ───────────────────────────────────────
  // 紅＝有效票（＝投票率）、淺灰＝廢票、藍＝其餘（未投票）；三段皆以選舉人數為基準，交界用漸層柔化。
  // 廢票通常極少（如 1 票），為了看得見給一個最小顯示寬度 GREY_MIN%；實際占比仍是 invalid/選舉人數。
  const GREY = "#C9C9C9"; // 廢票的淺灰色（想更淺/更深改這裡）
  const GREY_MIN = 3.5; // 廢票在環上的最小顯示寬度（%）；設 0 則完全照實際比例（1 票會非常細）
  const D = 1.2; // 交界柔化寬度（%）
  const validPct = electorate > 0 ? (valid / electorate) * 100 : 0;
  const invalidPct = electorate > 0 ? (invalid / electorate) * 100 : 0;
  const greyPct = invalid > 0 ? Math.max(invalidPct, GREY_MIN) : 0;
  const ringBg =
    greyPct === 0
      ? // 無廢票：紅（投票率）→ 藍，維持原本柔和漸層
        `conic-gradient(from 0deg, #D14B4B 0%, #D14B4B ${Math.max(0, turnout - 6)}%, #2F9EBD ${Math.min(100, turnout + 6)}%, #2F9EBD 94%, #D14B4B 100%)`
      : // 有廢票：紅（有效票）→ 淺灰（廢票）→ 藍（未投票）
        `conic-gradient(from 0deg, #D14B4B 0%, #D14B4B ${Math.max(0, validPct - D)}%, ${GREY} ${validPct + D}%, ${GREY} ${Math.max(validPct + D, validPct + greyPct - D)}%, #2F9EBD ${validPct + greyPct + D}%, #2F9EBD 94%, #D14B4B 100%)`;

  return (
    <div className="w-full">
      {/* 標題列：選舉結果徽章（＝團隊成員同款）＋ 投票日期 */}
      <ElectionHeader date={e.date} />

      {/* 計票長條（同意／不同意，或各組得票）：外框紅藍漸層（1.5px）；填滿部分為紅藍漸層 */}
      <div className="space-y-7 mb-14">
        {bars.map((row) => (
          <div key={row.label}>
            <p className="text-white mb-3" style={{ fontFamily: zhDisplay, fontWeight: 900, fontSize: "clamp(1.05rem,1.5vw,1.35rem)", letterSpacing: labelTrack }}>
              {row.label}
              {/* 多組候選人：組別旁列出該組參選人（如「劉卉馨／李柔」）；姓名不翻譯，中英文版都顯示中文 */}
              {row.names.length > 0 && (
                <span className="text-white/55 ml-3" style={{ fontFamily: zhFont, fontWeight: 500, fontSize: "0.72em", letterSpacing: "0.12em" }}>
                  {row.names.join("／")}
                </span>
              )}
            </p>
            <div className="flex items-center gap-5">
              {/* 外框（漸層 1.5px）→ 內部黑底 → 漸層填滿（寬度＝該票數佔有效票比例） */}
              <div className="flex-1 rounded-full" style={{ padding: "1.5px", background: ELECTION_GRAD }}>
                <div className="rounded-full overflow-hidden" style={{ background: "#0a0a0a", height: "16px" }}>
                  <div className="h-full rounded-full transition-all duration-700 ease-out" style={{ width: `${row.pct}%`, background: ELECTION_GRAD }} />
                </div>
              </div>
              <span className="text-white shrink-0 text-right tabular-nums" style={{ fontFamily: enDisplay, fontWeight: 600, fontSize: "clamp(1.3rem,1.8vw,1.7rem)", letterSpacing: "0.08em", minWidth: "2.4ch" }}>
                {row.value}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* 沒填選舉人數：不顯示投票率環，只列有效票／無效票＋參選人
          左欄：票數，「資料來源」接在票數正下方；右邊參選人格子的底部對齊「資料來源」那一行（比照有投票率環時的排法） */}
      {!hasTurnout && (
        <div className="flex flex-wrap items-end gap-x-10 sm:gap-x-12 gap-y-8">
          <div className="flex flex-col shrink-0">
          <div className="flex gap-10">
            <div>
              <p style={{ fontFamily: enDisplay, fontWeight: 700, fontSize: "clamp(1.6rem,2.4vw,2.1rem)", color: "#D14B4B", lineHeight: 1, letterSpacing: "0.06em" }}>{valid}</p>
              <p className="text-white/45 mt-1" style={{ fontFamily: zhFont, fontWeight: 500, fontSize: "0.85rem", letterSpacing: track("0.1em") }}>{tx.valid}</p>
            </div>
            {invalid > 0 && (
              <div>
                <p style={{ fontFamily: enDisplay, fontWeight: 700, fontSize: "clamp(1.6rem,2.4vw,2.1rem)", color: GREY, lineHeight: 1, letterSpacing: "0.06em" }}>{invalid}</p>
                <p className="text-white/45 mt-1" style={{ fontFamily: zhFont, fontWeight: 500, fontSize: "0.85rem", letterSpacing: track("0.1em") }}>{tx.invalid}</p>
              </div>
            )}
          </div>
          <p className="mt-6" style={{ fontFamily: zhFont, fontWeight: 500, fontSize: "0.72rem", letterSpacing: track("0.08em"), color: "#ffffff", opacity: 0.6, lineHeight: 1 }}>
            {tx.source}{source}
          </p>
          </div>
          <CandidatesBox candidates={e.candidates} groups={candGroups} />
        </div>
      )}

      {hasTurnout && (<>
      {/* 投票率標題 */}
      <p className="text-white mb-6" style={{ fontFamily: zhDisplay, fontWeight: 900, fontSize: "clamp(1.05rem,1.5vw,1.35rem)", letterSpacing: labelTrack }}>
        {tx.turnout}
      </p>

      {/* Donut（左，資料來源接在其下）＋ 中：有效票／選舉人數 ＋ 右下：參選人 */}
      <div className="flex flex-wrap items-start gap-x-10 sm:gap-x-12 gap-y-8">
        {/* 左：Donut ＋ 資料來源（緊貼 Donut 下方，版面不再拉長）*/}
        <div className="flex flex-col shrink-0" style={{ width: DONUT_W }}>
          <div className="relative" style={{ width: "100%", aspectRatio: "1" }}>
            {/* 投票率環：紅＝有效票（投票率）、淺灰＝廢票、藍＝其餘；比例自動跟著資料走。
                環的漸層字串在上方 ringBg 組好；想調環粗細改兩處的 9px。 */}
            <div
              className="absolute inset-0 rounded-full"
              style={{
                background: ringBg,
                WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 9px), #000 calc(100% - 9px))",
                mask: "radial-gradient(farthest-side, transparent calc(100% - 9px), #000 calc(100% - 9px))",
              }}
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-white leading-none" style={{ fontFamily: enDisplay, fontWeight: 700, fontSize: "clamp(2.6rem,4vw,3.4rem)" }}>
                {turnout}
                <span style={{ fontSize: "0.42em", fontWeight: 500 }}>%</span>
              </span>
            </div>
          </div>
          <p className="text-white/30 mt-4 text-center" style={{ fontFamily: zhFont, fontWeight: 500, fontSize: "0.72rem", letterSpacing: track("0.08em"), color: "#ffffff", opacity: 0.6 }}>
            {tx.source}{source}
          </p>
        </div>

        {/* 中：有效票（紅）／無效票（淺灰，有廢票才顯示）／選舉人數（藍），上下分開貼齊環的上下緣 */}
        <div className="flex flex-col justify-between self-start py-3" style={{ minHeight: DONUT_W }}>
          <div>
            <p style={{ fontFamily: enDisplay, fontWeight: 700, fontSize: "clamp(1.6rem,2.4vw,2.1rem)", color: "#D14B4B", lineHeight: 1, letterSpacing: "0.06em" }}>{valid}</p>
            <p className="text-white/45 mt-1" style={{ fontFamily: zhFont, fontWeight: 500, fontSize: "0.85rem", letterSpacing: track("0.1em") }}>{tx.valid}</p>
          </div>
          {invalid > 0 && (
            <div>
              <p style={{ fontFamily: enDisplay, fontWeight: 700, fontSize: "clamp(1.6rem,2.4vw,2.1rem)", color: GREY, lineHeight: 1, letterSpacing: "0.06em" }}>{invalid}</p>
              <p className="text-white/45 mt-1" style={{ fontFamily: zhFont, fontWeight: 500, fontSize: "0.85rem", letterSpacing: track("0.1em") }}>{tx.invalid}</p>
            </div>
          )}
          <div>
            <p style={{ fontFamily: enDisplay, fontWeight: 700, fontSize: "clamp(1.6rem,2.4vw,2.1rem)", color: "#2F9EBD", lineHeight: 1, letterSpacing: "0.06em" }}>{electorate}</p>
            <p className="text-white/45 mt-1" style={{ fontFamily: zhFont, fontWeight: 500, fontSize: "0.85rem", letterSpacing: track("0.1em") }}>{tx.electorate}</p>
          </div>
        </div>

        {/* 右下：參選人（右緣對齊上方票數的個位數） */}
        <CandidatesBox candidates={e.candidates} groups={candGroups} />
      </div>
      </>)}
    </div>
  );
}

export default function Presidents() {
  const { pick, isEn, track } = useI18n();
  const tx = pick(TEXT);
  const [idx, setIdx] = useState(0); // 0 = 最新一屆（陣列第一個）
  const p = PRESIDENTS[idx] ?? PRESIDENTS[0];
  const hasData = p.name.trim() !== "";
  const photo = p.img;
  // 英文版簡介：有 introEn 用 introEn；沒有的話，有中文簡介就先顯示中文、都沒有就顯示「整理中」
  const intro = (isEn ? p.introEn || p.intro : p.intro) || "";

  // 右半固定面板的「快到頁尾時往上帶」位移：平常 0（照舊釘住）；當本區塊底部升進畫面
  // （＝ Footer 開始探進來）時，用同樣的量把面板往上推，讓它停在頁尾之上、不被 Footer 蓋住。
  const sectionRef = useRef<HTMLElement>(null);
  const [endShift, setEndShift] = useState(0);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const update = () => {
      const el = sectionRef.current;
      if (!el) return;
      setEndShift(Math.min(0, el.getBoundingClientRect().bottom - window.innerHeight));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [idx, isEn]); // 切換屆或語言時內容高度會變，一併重算

  // 陣列是「新→舊」：往前一屆（較早）＝ index+1；往後一屆（較新）＝ index-1。
  const canOlder = idx < PRESIDENTS.length - 1;
  const canNewer = idx > 0;

  // ── 切換屆時「停在同一個資訊區塊」──────────────────────────
  // 例：正在看「選舉結果」→ 切到另一屆，畫面會自動捲到那一屆的「選舉結果」，而且停在畫面上同樣的高度。
  // 做法：切換前記下「目前在看哪一區（簡介／團隊名單／選舉）」以及它在畫面上的位置，
  //       切換後把新一屆的同一區捲回那個位置。
  // ● 新一屆沒有那一區（例如沒有選舉資料）→ 改停在前一區（選舉 → 團隊名單 → 簡介）。
  // ● 只在電腦版作用：手機版的屆數切換鈕在頁面最上方，按的時候本來就在頂端，不需要捲動。
  const isDesktop = useIsDesktop();
  const introRef = useRef<HTMLDivElement>(null);
  const teamRef = useRef<HTMLDivElement>(null);
  const electionRef = useRef<HTMLDivElement>(null);
  type SectionKey = "intro" | "team" | "election";
  const ORDER: SectionKey[] = ["intro", "team", "election"];
  const refOf = (k: SectionKey) => (k === "intro" ? introRef : k === "team" ? teamRef : electionRef).current;
  // ★ 判斷「正在看哪一區」的基準線：畫面高度的幾成（0.4＝畫面上方 40% 處）。區塊頂端越過這條線＝正在看它。
  const SECTION_LINE = 0.4;
  const anchorRef = useRef<{ key: SectionKey; top: number } | null>(null);

  const rememberSection = () => {
    if (!isDesktop || typeof window === "undefined") return;
    const line = window.innerHeight * SECTION_LINE;
    let found: { key: SectionKey; top: number } | null = null;
    for (const k of ORDER) {
      const el = refOf(k);
      if (el && el.getBoundingClientRect().top <= line) found = { key: k, top: el.getBoundingClientRect().top };
    }
    anchorRef.current = found;
  };

  // 新一屆畫面出來後（畫面還沒顯示前），把同一區捲回原本的位置
  useLayoutEffect(() => {
    const a = anchorRef.current;
    anchorRef.current = null;
    if (!a || typeof window === "undefined") return;
    // 新一屆沒有這一區 → 往前找有的那一區
    let k = ORDER.indexOf(a.key);
    while (k > 0 && !refOf(ORDER[k])) k--;
    const key = ORDER[k];
    const el = refOf(key);
    if (!el) return;
    if (key === "intro" && a.key !== "intro") {
      window.scrollTo({ top: 0, behavior: "auto" }); // 退回簡介＝回到頁面頂端
      return;
    }
    const rect = el.getBoundingClientRect();
    // 原本已經往下捲進區塊裡面（top 為負）時，不要捲超過新區塊的範圍
    const minTop = -(rect.height - window.innerHeight * SECTION_LINE);
    const targetTop = key === a.key ? Math.max(a.top, minTop) : 0;
    window.scrollTo({ top: window.scrollY + rect.top - targetTop, behavior: "auto" });
  }, [idx]); // eslint-disable-line react-hooks/exhaustive-deps

  const goOlder = () => { if (canOlder) { rememberSection(); setIdx((v) => v + 1); } };
  const goNewer = () => { if (canNewer) { rememberSection(); setIdx((v) => v - 1); } };

  // 預先載入所有會長照片，切換時就不會有載入卡頓（配合照片的淡入動畫）。
  useEffect(() => {
    if (typeof window === "undefined") return;
    PRESIDENTS.forEach((pp) => {
      const s = pp.img;
      if (s) {
        const im = new window.Image();
        im.src = s;
      }
    });
  }, []);

  const [deptLeft, deptRight] = splitTwoColumns(p.depts); // 團隊名單分成左右兩欄（避免整列對齊留空）

  const panel = (
    <ProfilePanel
      name={hasData ? p.name : "—"}
      cls={hasData ? p.cls : ""}
      roman={hasData ? p.roman : ""}
      gen={p.gen}
      photo={photo}
      photoTune={p.photo}
      photoBy={p.photoBy}
      canOlder={canOlder}
      canNewer={canNewer}
      onOlder={goOlder}
      onNewer={goNewer}
    />
  );

  const pillTrack = track("0.24em", "0.06em");

  return (
    <section ref={sectionRef} id="presidents" className="relative bg-black">
      {/* 屆數切換按鈕的「呼吸式」脈動動畫（提示可點擊）；尊重使用者的「減少動態」設定 */}
      <style>{`
        /* ══ 屆數切換按鈕（點 → 箭頭）══
           速度：改 1.6s／1.8s；聲納圈大小：ppNavRing 的 scale(3.4)；漣漪大小：ppNavRipple 的 scale(1.75)。 */
        @keyframes ppNavCore {
          0%, 100% { transform: scale(1);   box-shadow: 0 0 0 0 var(--nav-glow); }
          50%      { transform: scale(1.3); box-shadow: 0 0 14px 4px var(--nav-glow); }
        }
        @keyframes ppNavRing {
          0%   { transform: scale(1);   opacity: 0.9; }
          100% { transform: scale(3.4); opacity: 0; }
        }
        @keyframes ppNavRipple {
          0%   { transform: scale(1);    opacity: 0.75; }
          100% { transform: scale(1.75); opacity: 0; }
        }
        @keyframes ppNavNudge {
          0%, 100% { transform: translateX(0); }
          50%      { transform: translateX(var(--nav-dx)); }
        }
        .pp-nav { -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
        .pp-nav--prev { --nav-dx: -3px; }
        .pp-nav--next { --nav-dx: 3px; }
        .pp-nav-dot  { transition: opacity .25s ease, transform .25s ease; }
        .pp-nav-core { width: 13px; height: 13px; background: var(--nav-c); animation: ppNavCore 1.6s ease-in-out infinite; }
        .pp-nav-ring { width: 13px; height: 13px; border: 2px solid var(--nav-c); animation: ppNavRing 1.6s cubic-bezier(.2,.6,.4,1) infinite; }
        .pp-nav-btn  {
          background: var(--nav-c);
          box-shadow: 0 8px 22px -6px var(--nav-glow);
          opacity: 0; transform: scale(.55);
          transition: opacity .28s ease, transform .35s cubic-bezier(.34,1.56,.64,1);
        }
        .pp-nav-ripple { border: 2px solid var(--nav-c); opacity: 0; pointer-events: none; }
        /* 紅藍兩顆錯開節奏，左右交替跳動 */
        .pp-nav--next .pp-nav-core, .pp-nav--next .pp-nav-ring,
        .pp-nav--next .pp-nav-ripple, .pp-nav--next .pp-nav-icon { animation-delay: -.8s; }
        /* 已到端點：暗點、無動畫 */
        .pp-nav:disabled .pp-nav-core { opacity: .22; animation: none; box-shadow: none; }
        .pp-nav:disabled .pp-nav-ring { display: none; }

        /* 電腦（有滑鼠）：hover 時圓點收起、箭頭圓鈕彈出，箭頭往前輕推 */
        @media (hover: hover) and (pointer: fine) {
          .pp-nav:not(:disabled):hover .pp-nav-dot  { opacity: 0; transform: scale(.4); }
          .pp-nav:not(:disabled):hover .pp-nav-btn  { opacity: 1; transform: scale(1); }
          .pp-nav:not(:disabled):hover .pp-nav-icon { animation: ppNavNudge .9s ease-in-out infinite; }
          .pp-nav:not(:disabled):active .pp-nav-btn { transform: scale(.9); }
        }
        /* 手機／平板（觸控）：直接顯示箭頭圓鈕 ＋ 擴散漣漪 ＋ 箭頭輕推 */
        @media (hover: none), (pointer: coarse) {
          .pp-nav-dot { display: none; }
          .pp-nav-btn { opacity: 1; transform: scale(1); }
          .pp-nav-ripple { animation: ppNavRipple 1.8s ease-out infinite; }
          .pp-nav-icon   { animation: ppNavNudge 1.8s ease-in-out infinite; }
          .pp-nav:not(:disabled):active .pp-nav-btn { transform: scale(.88); transition-duration: .1s; }
          .pp-nav:disabled .pp-nav-btn { opacity: .22; box-shadow: none; }
          .pp-nav:disabled .pp-nav-ripple, .pp-nav:disabled .pp-nav-icon { animation: none; }
        }

        /* 會長照片切換：新照片淡入（略微上浮），舊照片淡出 */
        @keyframes ppPhotoIn  { from { opacity: 0; transform: translateY(10px) scale(0.985); } to { opacity: 1; transform: none; } }
        @keyframes ppPhotoOut { from { opacity: 1; } to { opacity: 0; } }
        .pp-photo-in  { animation: ppPhotoIn 600ms cubic-bezier(0.22,1,0.36,1) both; }
        .pp-photo-out { animation: ppPhotoOut 600ms ease both; }

        @media (prefers-reduced-motion: reduce) {
          .pp-nav-core, .pp-nav-ring, .pp-nav-ripple, .pp-nav-icon { animation: none !important; }
          .pp-nav-ring { display: none; }
          .pp-photo-in, .pp-photo-out { animation-duration: 1ms; }
        }
      `}</style>
      {/* ══════════ 右半：桌機用 fixed 釘在原地（不受左半捲動影響）══════════
          用 fixed 而非 sticky，是因為 App 根層有 overflow-x-hidden 會讓 sticky 失效。
          z-10：讓固定的 Header(z-50) 疊在照片上方。
          endShift：快到頁尾時把面板往上帶，讓它停在 Footer 之上、不被蓋住（連續位移、不跳）。 */}
      <div
        className="hidden lg:block fixed top-0 right-0 w-1/2 h-screen z-10"
        style={{ transform: `translateY(${endShift}px)` }}
      >
        {panel}
      </div>

      {/* ══════════ 手機：會長資訊顯示在最上方（靜態）══════════ */}
      <div className="lg:hidden min-h-[82vh] border-b border-white/5">{panel}</div>

      {/* ══════════ 左半：可捲動（右半空間由上面的 fixed 面板佔用）══════════ */}
      <div className="w-full lg:w-1/2 px-5 sm:px-8 md:px-12 lg:px-16">
        {/* 第一屏：標題 + 第X屆 + 任期 + 簡介
            用「固定頂端對齊」而非置中：標題/任期永遠釘在同一位置，換屆時不會因簡介長短而位移。
            lg:min-h-screen 仍讓「團隊成員」落到第二屏，需下滑才看到。 */}
        <div ref={introRef} className="lg:min-h-screen pt-[var(--page-content-top)] pb-16 lg:pb-24">
          <div className="max-w-[640px]">
            <PageEyebrow title="aboutPastPresidents" />
            <Reveal delay={80}>
              <h3
                className="leading-tight mb-3"
                style={{
                  fontFamily: zhDisplay,
                  fontWeight: 900,
                  fontSize: "clamp(1.8rem,3.4vw,3rem)",
                  letterSpacing: track("0.06em", "0.01em"),
                  background: "linear-gradient(90deg, #D14B4B 0%, #2F9EBD 100%)",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  color: "transparent",
                }}
              >
                {tx.genTitle.replace("{gen}", isEn ? ordinal(p.gen) : String(p.gen))}
              </h3>
              <p className="text-white/50 mb-8 lg:mb-10" style={{ fontFamily: monoFont, fontWeight: 500, fontSize: "clamp(0.8rem,1vw,1rem)", letterSpacing: "0.14em" }}>
                {tx.term}{termOf(p.gen, tx.present)}
              </p>
            </Reveal>

            <Reveal delay={120}>
              <p
                style={{
                  fontFamily: zhFont,
                  fontWeight: 500,
                  fontSize: "clamp(0.85rem,1vw,1rem)",
                  lineHeight: isEn ? 1.85 : 2.1,
                  letterSpacing: track("0.06em", "0.005em"),
                  color: intro ? "rgba(255,255,255,0.82)" : "rgba(255,255,255,0.4)",
                }}
              >
                {intro ? intro : tx.introPending}
              </p>
            </Reveal>

            {/* 現任這屆、且尚未填團隊名單時：簡介下方放「現任團隊」按鈕，直接連到現任團隊頁。 */}
            {p.gen === CURRENT_GEN && p.depts.length === 0 && (
              <Reveal delay={160}>
                <a
                  href={CURRENT_TEAM_HREF}
                  className="group inline-flex items-center gap-2 rounded-full bg-white text-black px-6 py-2.5 mt-8 lg:mt-10 hover:bg-white/90 transition-colors"
                  style={{ fontFamily: zhFont, fontWeight: 700, fontSize: "clamp(0.9rem,1.1vw,1.05rem)", letterSpacing: track("0.14em", "0.03em") }}
                >
                  {tx.currentTeam}
                  <ArrowRight size={17} strokeWidth={2.4} className="transition-transform duration-300 group-hover:translate-x-1" />
                </a>
              </Reveal>
            )}
          </div>
        </div>

        {/* 第二屏起：團隊成員（lg:min-h-screen 讓成員自成一屏，右側面板在瀏覽名單時保持完整顯示）*/}
        {p.depts.length > 0 && (
          <div ref={teamRef} className="max-w-[720px] pb-20 lg:pb-28 lg:min-h-screen lg:flex lg:flex-col lg:justify-center">
            {/* key 帶上屆數：切屆時整個團隊區重新掛載，讓進場動畫每次都重播（比照第一次看 52 屆） */}
            <Reveal key={`pill-${p.gen}`}>
              <div
                className="inline-flex rounded-full mb-8 lg:mb-10"
                style={{ padding: "1.5px", background: "linear-gradient(90deg, #D14B4B 0%, #2F9EBD 100%)" }}
              >
                <div className="rounded-full bg-black px-6 py-2">
                  <span className="text-white" style={{ fontFamily: zhFont, fontWeight: 700, fontSize: "clamp(0.9rem,1.1vw,1.05rem)", letterSpacing: pillTrack, paddingLeft: pillTrack }}>
                    {tx.teamMembers}
                  </span>
                </div>
              </div>
            </Reveal>

            {/* 兩欄各自向下緊貼堆疊（masonry 式）：卡片不會因整列對齊而在中間留空，
                剩餘空白只會落在較短那欄（右欄）的最底＝右下角。 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 items-start">
              <div className="flex flex-col gap-3 sm:gap-4">
                {deptLeft.map((d, i) => (
                  <Reveal key={`${p.gen}-${d.en}`} delay={i * 50}>
                    <DeptCard dept={d} />
                  </Reveal>
                ))}
              </div>
              <div className="flex flex-col gap-3 sm:gap-4">
                {deptRight.map((d, i) => (
                  <Reveal key={`${p.gen}-${d.en}`} delay={(deptLeft.length + i) * 50}>
                    <DeptCard dept={d} />
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 選舉結果：該屆有填 election 才顯示，接在「團隊成員」下方；右側會長面板維持不變。
            沒有票數的屆數會自動改顯示「參選人＋查無票數」簡化面板，版面較矮，所以不撐滿一屏。 */}
        {p.election && (
          <div
            ref={electionRef}
            className={`max-w-[720px] pb-20 lg:pb-28 ${
              hasVoteCounts(p.election)
                ? "lg:min-h-screen lg:flex lg:flex-col lg:justify-center"
                : ""
            }`}
          >
            {/* key 帶屆數：切屆時重新掛載，讓進場動畫每次重播 */}
            <Reveal key={`election-${p.gen}`}>
              <ElectionResult e={p.election} />
            </Reveal>
          </div>
        )}
      </div>

      {/* 「往下繼續探索」捲動提示（共用元件）；電腦版放在左半中央，避開右半固定的會長面板 */}
      <ScrollIndicator leftHalf />
    </section>
  );
}