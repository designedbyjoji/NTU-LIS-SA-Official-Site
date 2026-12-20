// ══════════════════════════════════════════════════════════════════════════
// 系學會行事曆「資料」（內容）。上方「下一場活動」五張卡片與下方月曆共用這一份，
// 你只要維護這支檔案，畫面會自動更新（上方自動抓最近五場即將到來的系學會活動）。
// 放置位置：src/ui/latest/events.ts
//   （呈現邏輯／版型在同資料夾的 Calendar.tsx，一般不用動。）
//
// 每一筆活動 = 一個 CalEvent 物件，欄位說明：
//   title   活動名稱。
//   date    （開始）日期，格式 "YYYY-MM-DD"（如 "2026-09-07"）。
//   end?    結束日期（含當天），格式同 date。★ 只有「跨多天」的活動要填；單日活動省略即可。
//           例：圖資週 09/22～09/24 → date:"2026-09-22", end:"2026-09-24"。
//           月曆會自動把這幾天連成一條色條（頭尾實心圓、中間坐在色條上）。
//   moreDates? ★ 「不相連」的多天活動用這個：除了 date 那天之外，還有哪幾天（陣列）。
//           例：11/10 和 11/17 → date:"2026-11-10", moreDates:["2026-11-17"]。
//           ▸ 月曆上每一天各自一顆實心圓（不會連成色條）。
//           ▸ 上方卡片會顯示「2026.11.10、11.17」，倒數自動算「下一場」：
//             第一場當天顯示「進行中」，隔天起改倒數到下一場，最後一場結束後才消失。
//           ▸ 每一天都用同一個 time。和 end 不要同時用（有 moreDates 時會忽略 end）。
//   time?   時間，24 小時制 "HH:mm"（如 "14:00"）。可省略；省略＝當天整天、倒數以 00:00 計。
//   depts   這個活動屬於哪些部門（陣列，至少一個）。用下方 DeptKey 的「key」。
//           ▸ 跨多個部門（像「系學會發表會」全部門都參與）就把它們全列進去，
//             卡片外框與月曆圓點會自動變成「正副會長」的黃色。
//           ▸ 學校日程（考試週、放假等）用 "school"，只會出現在月曆、不會進上方卡片。
//   service? ★ 這場活動對應 servicesData.ts 裡的哪一項服務（填該服務的 slug）。
//           首頁「近期活動」卡片會用它決定：卡片底色、預設圖片（services/<slug>.png）、標語。
//           （點卡片一律連到行事曆頁、直接打開這場活動。）
//           每年活動名稱可以隨便改，只要 service 填對，圖片就一定抓得到。
//           省略 → 程式改用標題關鍵字自動猜；猜不到就不放圖。
//           可用的 slug（活動相關）：
//             orientation 新生迎新   camp 迎新宿營    bbq 系烤活動     xmas 聖誕活動
//             lis-night 圖資之夜    lis-week 圖資週   alumni 系友講座  corp 企業參訪
//             azalea 杜鵑花節       lis-cup 小圖盃    ooty 系服訂購    textbook 教科書代訂
//   image?  ★ 這場活動「專屬」的首頁卡片圖片（可省略）。
//           ▸ 沒填 → 用 service 對應的服務圖（跟以前一樣）。
//           ▸ 有填 → 以這張為主。把圖檔放到 src/imports/home-page/events/，這裡只要寫檔名：
//               image: "lis-cup-badminton.png"   （副檔名可省略："lis-cup-badminton"）
//             也可以直接貼完整網址：image: "https://...."
//           ▸ 支援 png / jpg / jpeg / webp / svg。檔名打錯找不到時，會自動退回服務圖。
//
// ── 展開版活動資訊（點開卡片後的 Modal 才會用到；以下欄位都可省略）─────────────
//   location?  地點文字（如 "臺大二活 205 教室"）。有填才會顯示「地點」那一行。
//   mapUrl?    Google Map 連結。★ 留空也沒關係（先佔位）；有填時，地點文字會變成可點連結。
//   desc?      活動介紹文案。要斷行就用 \n（例："第一行\n第二行"），畫面會照著換行。
//   signup?    是否顯示「報名參加」按鈕。沒有報名表單就設 false 或整個省略（＝不顯示按鈕）。
//   signupUrl? 報名表單連結。signup 為 true 且有填時，按下按鈕會另開這個連結。
//
// ── 英文版（切換到 EN 時顯示；都可省略，省略＝英文版先顯示中文）──────────────
//   titleEn?     活動名稱（英文）
//   locationEn?  地點（英文）
//   descEn?      活動介紹（英文，一樣可用 \n 斷行）
//
// ── 部門與顏色（key ↔ 中文 ↔ 色碼；與全站部門色一致，可自由調整）──────────
//   pres   正副會長   #A27F00        gen    行政      #915E3E
//   eve    活動       #9F353A        aca    學術      #42602D
//   ima    形象宣傳   #572A3F        sp     體育      #23658A
//   school 學校日程   #FFFFFF（白）
// ══════════════════════════════════════════════════════════════════════════

import type { Lang } from "../i18n";

// ── 部門型別與色盤 ──────────────────────────────────────────────
export type DeptKey = "pres" | "gen" | "eve" | "aca" | "ima" | "sp" | "school";

export type Dept = {
  key: DeptKey;
  zh: string;   // 中文名（Toggle 標籤用）
  en: string;   // 英文名（英文版 Toggle 標籤用）
  color: string; // 代表色
};

// 順序＝月曆上方 Toggle 由左到右的排列順序。
export const DEPTS: Dept[] = [
  { key: "pres",   zh: "正副會長", en: "Presidents",   color: "#A27F00" },
  { key: "gen",    zh: "行政",     en: "General Affairs", color: "#915E3E" },
  { key: "eve",    zh: "活動",     en: "Events",       color: "#9F353A" },
  { key: "aca",    zh: "學術",     en: "Academic",     color: "#42602D" },
  { key: "ima",    zh: "形象宣傳", en: "Image & Publicity", color: "#572A3F" },
  { key: "sp",     zh: "體育",     en: "Sports",       color: "#23658A" },
  { key: "school", zh: "學校日程", en: "School Calendar",   color: "#FFFFFF" },
];

export const DEPT_MAP: Record<DeptKey, Dept> = DEPTS.reduce(
  (m, d) => { m[d.key] = d; return m; },
  {} as Record<DeptKey, Dept>
);

// 依目前語言取部門名稱
export function deptName(d: Dept, lang: Lang): string {
  return lang === "en" ? d.en : d.zh;
}

// 「跨多部門」時要用的顏色＝正副會長黃（上方卡片外框、月曆圓點都吃這個）。
export const LEAD_COLOR = DEPT_MAP.pres.color;

// 真正的系學會部門數（不含學校日程）；用來判斷「是否涵蓋全部門」。
export const REAL_DEPT_COUNT = DEPTS.filter((d) => d.key !== "school").length; // 6

// ── 活動型別 ────────────────────────────────────────────────
export type CalEvent = {
  title: string;
  date: string;   // 開始日期 "YYYY-MM-DD"
  end?: string;   // 結束日期（含當天）"YYYY-MM-DD"；只有「連續」跨多天活動要填，單日省略
  moreDates?: string[]; // 「不相連」的其他日期（如 ["2026-11-17"]）；和 date 合起來就是全部場次
  time?: string;  // "HH:mm"（可省略）
  depts: DeptKey[]; // 一或多個部門；跨多部門會自動用正副會長黃
  service?: string; // 對應 servicesData.ts 的服務 slug（決定首頁卡片的顏色／預設圖片／標語）
  image?: string;   // 專屬圖片檔名（放 src/imports/home-page/events/）或完整網址；有填就優先用這張

  // ── 展開版活動資訊（點開卡片後顯示；皆可省略）──
  location?: string;  // 地點文字
  mapUrl?: string;    // Google Map 連結（可留空佔位）
  desc?: string;      // 活動介紹文案（\n 可斷行）
  signup?: boolean;   // 是否顯示「報名參加」按鈕
  signupUrl?: string; // 報名表單連結

  // ── 英文版（皆可省略）──
  titleEn?: string;
  locationEn?: string;
  descEn?: string;
};

// ── 活動清單（可自由增減、順序不拘，畫面會自動依時間排序）───────────────
// ★ 要新增活動：複製一筆，改 title / date / time / depts / service 即可（英文欄位記得一起改）。
//   ▸ 全部門活動 → depts 填多個（如發表會）；月曆該日與卡片外框會變黃。
//   ▸ 學校日程   → depts: ["school"]，只在月曆顯示、不進上方卡片（不用填 service）。
//   ▸ 不相連的多天 → date 填第一天、moreDates 填其他天（例：moreDates: ["2026-12-07"]）。
//   ▸ 想換首頁卡片的圖 → 圖檔放 src/imports/home-page/events/，加 image: "檔名.png"。
//   ▸ 想讓卡片「點得開」有完整資訊 → 補上 location / desc / signup 等欄位。
export const EVENTS: CalEvent[] = [
  {
    title: "新生迎新活動",
    titleEn: "Orientation 2026",
    date: "2026-09-20",
    time: "12:30",
    depts: ["eve"],
    service: "orientation",
    location: "臺大二活 205 教室",
    locationEn: "Room 205, Student Activity Center II, NTU",
    mapUrl: "https://maps.app.goo.gl/Urh4E8u217TbJXLH9",
    desc:
      "想跟圖資系的大家變得更熟、認識漂亮學姐跟帥學長，\n" +
      "或是單純想來吃點心、喝飲料、玩好玩的小組遊戲！\n" +
      "那這場迎新活動就是為你準備的！",
    descEn:
      "Want to get to know your LIS classmates and seniors better,\n" +
      "or just come for snacks, drinks and fun group games?\n" +
      "This welcome party is made for you!",
    signup: true,
    signupUrl: "https://forms.gle/nBQ2AgeNh6chaeQ8A",
  },
  {
    title: "LIS Talks: 系友講座",
    titleEn: "LIS Talks: 2026 Fall",
    date: "2026-11-17",
    time: "18:30",
    depts: ["aca"],
    service: "alumni",
    location: "系館視聽室",
    locationEn: "Lecture Room, LIS Dept. Building",
    mapUrl: "https://maps.app.goo.gl/EQhTGVqFgv9bMv2z9",
    desc:
      "邀請畢業系友回來分享職涯與求學經驗，\n" +
      "從資訊產業、圖書館到研究所，帶你看看未來的各種可能。",
    descEn:
      "Alumni come back to share their career and study experiences —\n" +
      "from the tech industry and libraries to graduate school, explore what your future could look like.",
    signup: true,
    signupUrl: "https://reurl.cc/MWKeKX",
  },
  {
    title: "LIS Cup 小圖盃：羽球",
    titleEn: "LIS Cup: Badminton",
    date: "2026-11-17",
    moreDates: ["2026-12-01"], // 混雙補賽（原 11/24，延到 12/1）
    time: "16:00",
    depts: ["sp"],
    service: "lis-cup",
    image: "lis-cup-badminton.svg",
    location: "臺大新體 1F 多功能球場",
    locationEn: "1F, NTU Sports Center",
    mapUrl: "https://maps.app.goo.gl/sH2Lm1gbASiihfeg6",
    desc:
      "一年一度的系內運動賽事，\n" +
      "籃球、排球、羽球等你來組隊，一起為榮譽而戰！",
    descEn:
      "Our annual department sports tournament.\n" +
      "Form a team for basketball, volleyball or badminton and compete for glory!",
    signup: false,
  },
  {
    title: "三系聯合系烤 2026",
    titleEn: "BBQ Sub Luna 2026",
    date: "2026-11-13",
    time: "18:00",
    depts: ["eve"],
    service: "bbq",
    location: "華中露營場",
    locationEn: "Huazhong Campground",
    mapUrl: "https://maps.app.goo.gl/UxDwD8V1Mre3qghcA",
    desc:
      "秋夜微風吹拂，三系夥伴一起走出校園、齊聚華中露營場！\n" +
      "這不只是一場熱鬧的烤肉聚會，更是結交跨系新朋友的最佳契機；\n" +
      "放下忙碌與疲憊，圍繞著溫暖的營火，和身邊的夥伴一起度過美好夜晚！",
    descEn:
      "On a breezy autumn night, students from three departments gather at Huazhong Campground!\n" +
      "It's more than a lively barbecue — it's the best chance to make new friends across departments.\n" +
      "Leave the stress behind and enjoy a warm evening around the fire together.",
    signup: true,
    signupUrl: "https://docs.google.com/forms/d/e/1FAIpQLSf4UH065UIlHl3LfcSW9w5KeGxFnmln6pClduJtDN5esNOa2A/viewform",
  },
  {
    title: "期中讀書會",
    titleEn: "Mid-Term Book Club",
    date: "2026-11-24",
    time: "19:00",
    depts: ["aca"], // TODO: 確認主辦部門（目前先放學術部）
    // service: 省略也沒關係：標題含「讀書會」，首頁卡片會自動對應到 servicesData.ts 的 book-club
    // image: "midterm-reading-2026.png", // 想要卡片圖：把圖放到 src/imports/home-page/events/ 再打開這行
    location: "圖資系館學輔室",
    locationEn: "Student Lounge, LIS Dept. Building",
    mapUrl: "https://maps.app.goo.gl/EQhTGVqFgv9bMv2z9", // 沿用系館的地圖連結
    desc:
      "帶一本自己喜歡的書，在學輔室度過一段安靜、無壓力的閱讀夜晚。\n" +
      "沒有指定書目、不用寫報告，和大家隨性聊聊書裡打動你的片段，還有免費小點心！\n" +
      "限額 20 人，額滿截止，請盡量在 19:00 前抵達系館。",
    descEn:
      "Bring a book you love and spend a quiet, pressure-free evening of reading in the Student Lounge.\n" +
      "No assigned reading, no reports. Just chat about the passages that moved you, with free snacks!\n" +
      "Limited to 20 people. Please arrive at the department building by 7:00 p.m.",
    signup: true,
    signupUrl: "https://forms.gle/Ry3AzP66D1XLTBWC9",
  },
  {
    title: "十三系聯合耶誕舞會 2026",
    titleEn: "Joint Christmas Ball 2026",
    date: "2026-11-28",
    time: "16:30",
    depts: ["eve"],
    service: "xmas-ball",
    location: "WAVE CLUB Taipei",
    mapUrl: "https://maps.app.goo.gl/zmSXQzcGxFMYc7cZA",
    desc:
      "十三系攜手包下信義區夜店，打造專屬臺大人的聲光派對。\n" +
      "在重低音與微醺節奏中卸下壓力，\n" +
      "與跨系夥伴一起沸騰整個冬夜。\n",
    descEn:
      "Thirteen departments book out a Xinyi nightclub for an NTU-only party of light and sound.\n" +
      "Let go of the stress to the heavy bass,\n" +
      "and light up the winter night with friends from across campus.\n",

    signup: true,
    signupUrl: "https://forms.gle/mhrFCUDVgn72L4za8",
  },
  {
    title: "LIS Cup 小圖盃：排球",
    titleEn: "LIS Cup: Volleyball",
    date: "2026-11-29",
    time: "8:30",
    depts: ["sp"],
    service: "lis-cup",
    image: "lis-cup-volleyball.svg",
    location: "臺大排球場",
    locationEn: "NTU Volleyball Court",
    mapUrl: "https://maps.app.goo.gl/ueY87TnPjX3oGgt38",
    desc:
      "一年一度的系內運動賽事，\n" +
      "籃球、排球、羽球等你來組隊，一起為榮譽而戰！",
    descEn:
      "Our annual department sports tournament.\n" +
      "Form a team for basketball, volleyball or badminton and compete for glory!",
    signup: true,
    signupUrl: "https://forms.gle/3PZHTAE8fRHx4vgg6",
  },
  {
    title: "聖誕小聚 2026",
    titleEn: "Christmas Special 2026",
    date: "2026-12-24",
    time: "18:00",
    depts: ["eve"],
    service: "xmas",
    location: "系館學輔室",
    locationEn: "Lounge, LIS Dept. Building",
    mapUrl: "https://maps.app.goo.gl/EQhTGVqFgv9bMv2z9",
    desc:
      "聖誕節前夕，系學會邀請大家一起來系館小聚，\n" +
      "享受溫暖的聖誕氛圍、交換禮物、玩遊戲、吃點心！\n" +
      "歡迎大家帶著朋友一起來參加！",
    descEn:
      "On the eve of Christmas, the LIS Student Association invites everyone to a small gathering in the department building.\n" +
      "Enjoy the warm Christmas atmosphere, exchange gifts, play games and have snacks!\n" +
      "Everyone is welcome to bring friends along!",
    signup: true,
    signupUrl: "https://docs.google.com/forms/d/1qRojp7kt6c-aB3WjZq9fYuPQX0Z089TJ_Wrny0BXeNs/viewform",
  },
  {
    title: "杜鵑花節 2027",
    titleEn: "Azalea Festival 2027",
    date: "2027-03-13",
    end: "2027-03-14",
    depts: ["pres", "gen", "eve", "aca", "ima", "sp"],
    service: "azalea",
    location: "臺大綜合體育館",
    locationEn: "NTU Sports Center",
    mapUrl: "https://maps.app.goo.gl/AUNEkXhgnx4LV3zp6",
    desc:
      "穿梭於人文與科技之間，圖資系跟你想的完全不一樣！\n" +
      "現場提供系所課程解析、備審面試經驗分享，還有專屬互動體驗與系學會紀念品。\n" +
      "杜鵑花開的季節，我們在臺大體育館等你來相見！",
    descEn:
      "Bridging the humanities and technology, LIS is nothing like you imagine!\n" +
      "Get a walkthrough of our curriculum, tips on applications and interviews, interactive activities and souvenirs.\n" +
      "When the azaleas bloom, come meet us at the NTU Sports Center!",
    signup: false,
  },

  // ── 學校日程範例（只在月曆顯示，不進上方卡片）──
  //   期中考週也是跨多天，一樣用 end 表示（純學校日程 → 色條為白色）。
  { title: "中秋節連假", titleEn: "Mid-Autumn Festival Holiday", date: "2026-09-25", end: "2026-09-28", depts: ["school"] },
  { title: "國慶連假", titleEn: "National Day Holiday", date: "2026-10-09", end: "2026-10-11", depts: ["school"] },
  { title: "光復節連假", titleEn: "Retrocession Day Holiday", date: "2026-10-24", end: "2026-10-26", depts: ["school"] },
  { title: "期中考週", titleEn: "Midterm Exam Week", date: "2026-10-26", end: "2026-10-30", depts: ["school"] },
  { title: "校慶放假", titleEn: "NTU Anniversary Holiday", date: "2026-11-14", depts: ["school"] },
  { title: "115-1 學期課程停修截止日", titleEn: "Course Withdrawal Deadline", date: "2026-12-11", depts: ["school"] },
  { title: "期末考週", titleEn: "Final Exam Week", date: "2026-12-21", end: "2026-12-23", depts: ["school"] },
  { title: "115-2 開學日", titleEn: "Spring 2027 Semester Begins", date: "2027-02-22", depts: ["school"] },


];

// ── 共用小工具（上方卡片與月曆都會用到）──────────────────────────────
// 本地日期字串 "YYYY-MM-DD"（用來比對某活動是否落在某一天）。
export function ymd(d: Date): string {
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// ── 不相連多天（moreDates）相關 ─────────────────────────────────────
// 是否為「不相連多天」活動（有填 moreDates）。
export function hasMoreDates(e: CalEvent): boolean {
  return !!e.moreDates && e.moreDates.length > 0;
}

// 這個活動的所有「場次日期」（由早到晚、去掉重複）。
//   ▸ 不相連多天：date ＋ moreDates
//   ▸ 其他活動：只有 date 一天（連續跨天的請用 eventDayKeys 取每一天）
export function sessionDates(e: CalEvent): string[] {
  if (!hasMoreDates(e)) return [e.date];
  return Array.from(new Set([e.date, ...(e.moreDates ?? [])])).sort();
}

// 倒數／排序用的「開始時間」。台灣時區 +08:00；省略 time 視為當天 00:00。
//   ▸ 一般活動、連續跨天活動：＝第一天（跟以前一樣）。
//   ▸ 不相連多天：＝「今天或之後最近的那一場」；全部都過了就回最後一場。
export function eventStart(e: CalEvent, now: Date = new Date()): Date {
  const at = (d: string) => new Date(`${d}T${e.time ?? "00:00"}:00+08:00`);
  if (!hasMoreDates(e)) return at(e.date);
  const today = ymd(now);
  const all = sessionDates(e);
  return at(all.find((d) => d >= today) ?? all[all.length - 1]);
}

// 把 depts 的 key 轉成完整部門物件（過濾掉打錯的 key）。
export function deptsOf(e: CalEvent): Dept[] {
  return e.depts.map((k) => DEPT_MAP[k]).filter(Boolean);
}

// 展開卡「主責部門」膠囊右側的敘述文字：
//   ▸ 涵蓋全部六個系學會部門 → "全部門"（英文版 "All departments"）
//   ▸ 否則列出部門名稱（中文用「、」串起，如 "活動、學術"；英文用逗號）
//   ▸ 純學校日程 → "學校日程"（英文版 "University calendar"）
export function deptDescOf(e: CalEvent, lang: Lang = "zh-TW"): string {
  const en = lang === "en";
  const real = Array.from(new Set(e.depts.filter((k) => k !== "school")));
  if (real.length === 0) return en ? "University calendar" : "學校日程";
  if (real.length >= REAL_DEPT_COUNT) return en ? "All departments" : "全部門";
  return real
    .map((k) => DEPT_MAP[k])
    .filter(Boolean)
    .map((d) => deptName(d, lang))
    .join(en ? ", " : "、");
}

// 是否為「純學校日程」（只有 school）→ 這種不放上方「下一場活動」。
export function isSchoolOnly(e: CalEvent): boolean {
  return e.depts.length > 0 && e.depts.every((k) => k === "school");
}

// 上方卡片的外框色／月曆單一活動的圓色：跨多部門＝黃；單一部門＝該部門色。
export function accentColorOf(e: CalEvent): string {
  const uniq = new Set(e.depts);
  if (uniq.size > 1) return LEAD_COLOR;
  return DEPT_MAP[e.depts[0]]?.color ?? LEAD_COLOR;
}

// ── 跨多天活動相關 ──────────────────────────────────────────────
// 結束日：連續跨天＝end；不相連多天＝最後一場；單日＝當天。
// （「還沒結束」的判斷都看這個，所以不相連多天要等最後一場過完才會從卡片消失。）
export function eventEnd(e: CalEvent): string {
  if (hasMoreDates(e)) {
    const all = sessionDates(e);
    return all[all.length - 1];
  }
  return e.end ?? e.date;
}

// 是否「連續」跨多天（有 end 且和開始日不同）→ 月曆畫成連續色條。
// 不相連多天（moreDates）不算，月曆上每天各自一顆圓。
export function spansMultipleDays(e: CalEvent): boolean {
  return !hasMoreDates(e) && !!e.end && e.end !== e.date;
}

// 是否「進行中」：
//   ▸ 連續跨天／單日：今天（含頭尾）落在 date ~ end 之間。
//   ▸ 不相連多天：今天剛好是其中一場。
// 用 "YYYY-MM-DD" 字串比大小（字典序＝時間序），避開時區換算。
export function isOngoing(e: CalEvent, now: Date = new Date()): boolean {
  const t = ymd(now);
  if (hasMoreDates(e)) return sessionDates(e).includes(t);
  return t >= e.date && t <= eventEnd(e);
}

// 這個活動涵蓋的每一天的日期字串陣列，用來標記月曆上每一格。
//   ▸ 不相連多天：就是每一場的日期。
//   ▸ 連續跨天：頭到尾每一天（用 UTC 逐日推進，避開時區造成的日期誤差）。
export function eventDayKeys(e: CalEvent): string[] {
  if (hasMoreDates(e)) return sessionDates(e);
  const keys: string[] = [];
  const cur = new Date(`${e.date}T00:00:00Z`);
  const end = new Date(`${eventEnd(e)}T00:00:00Z`);
  // 防呆：end 早於 date 時，至少回開始日一天。
  if (end < cur) return [e.date];
  while (cur <= end) {
    keys.push(cur.toISOString().slice(0, 10));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return keys;
}