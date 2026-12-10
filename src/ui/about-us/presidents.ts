// ══════════════════════════════════════════════════════════════════════════
// 歷任會長「資料」（內容）。要新增／修改某一屆，只要改這支檔案就好，畫面會自動生效。
// 放置位置：src/ui/about-us/presidents.ts
//   （呈現邏輯／版型在同資料夾的 Presidents.tsx，一般不用動。）
//
// 每一屆 = 一個 President 物件，欄位說明：
//   gen       第幾屆（數字，如 52）。
//   name      會長中文姓名（留空字串 "" ＝資料待補，畫面顯示「—」）。
//   roman     英文名，格式「GIVEN-NAME, SURNAME」威妥瑪拼音（如 "PO-HAN, TSENG"）。
//   cls       會長系級（如 "B12"）。
//   img       會長照片「檔名」，如 "52pres.png"；留空字串 "" ＝顯示「照片待補」佔位框（見下方「照片怎麼放」）。
//   photoBy?  照片來源（可省略）："fb"＝轉貼自系學會官方 Facebook（預設）；
//             "ig"＝轉貼自系學會官方 Instagram；"self"＝會長本人提供。
//             畫面會在照片右下角顯示對應的來源宣告（文字在 Presidents.tsx 的 TEXT）。
//   photo?    個別照片微調（可省略）：{ y, zoom, fade }，說明見下方「照片怎麼放」。
//   intro     該屆簡介（留空字串 "" ＝畫面顯示「本屆簡介整理中」）。
//   introEn?  該屆簡介（英文版；可省略，省略＝英文版顯示「整理中」提示）。
//   depts     團隊成員名單（陣列；沒有就給 []）。每個部門：{ en, zh, color, members:[{n,c}] }。
//             部門的英文全名會依 en 縮寫自動帶出（見下方 DEPT_FULL_EN）。
//   election? 該屆選舉結果（可省略；有填才會在「團隊成員」下方顯示選舉結果面板）。
//             ★ 查無票數時：只填 candidates（參選人），不填 agree／disagree／electorate，
//               畫面會自動改顯示「參選人＋查無票數」的簡化面板（範例見第 46 屆 P46）。
//             ★ 多組候選人競選（不是同意／不同意）：改填 groups（各組得票），不填 agree／disagree，
//               長條會改成「一號候選人／二號候選人…」各組票數（範例見第 45 屆 P45）。
//               有填 electorate 才會顯示投票率環；沒填就只顯示有效票／無效票。
//
// ★ 陣列 PRESIDENTS 請由「新 → 舊」排序（畫面預設顯示第一個＝現任）。任期由屆數自動推算。
//
// ── 照片怎麼放 ─────────────────────────────────────────────
//   1. 把照片放到 src/imports/about-us/presidents/，檔名規則：<屆數>pres.png（如 54pres.png）。
//   2. 在該屆寫 img: "54pres.png" 就好，不用另外 import（程式會自動去資料夾找）。
//   ⚠ 檔名打錯／檔案不存在 → 顯示「照片待補」佔位框。新增照片後畫面沒出現 → 重啟一次 dev server。
//   ★ 個別照片想微調（比照幹部頁的 photo）：在該屆加 photo: { y, zoom, fade }，三項都可省略：
//     y     上下位置（px）。正值＝往下移、負值＝往上移。預設 0。
//     zoom  縮放倍率（以人物「頂端中央」為中心）。1＝人物剛好撐滿照片區高度，1.2＝放大、0.8＝縮小。預設 1。
//     fade  底部淡出從人物高度的幾 % 開始（0～100）。數字越小＝淡出範圍越大、越柔。預設 72。
//     ※ 程式會自動找出去背照片中人物的範圍（四周透明空白會自動裁掉），所以大多不用調。
//     例：photo: { y: 20, zoom: 0.9, fade: 60 },
// ══════════════════════════════════════════════════════════════════════════

// ── 資料型別 ────────────────────────────────────────────────
export type Member = { n: string; c: string }; // n=姓名, c=系級（如 B13）
export type Dept = {
  en: string; // 英文縮寫，如 GEN
  zh: string; // 中文部門名，如 行政部
  color: string; // 部門色（卡片外框）
  members: Member[];
};
// 這一屆的正副會長選舉數字。要調整票數，只要改對應屆物件裡的 election 欄位即可。
// 票數三項（agree／disagree／electorate）任一沒填 → 視為「查無票數」，顯示簡化面板。
export type Candidate = { n: string; c: string }; // 參選人：n=姓名, c=系級（如 B12）
// 多組候選人競選時，每一組的得票（長條依陣列順序由上到下排列）
export type VoteGroup = {
  label: string; // 組別名稱，如 "一號候選人"
  labelEn?: string; // 組別名稱（英文版），如 "Candidate 1"
  votes: number; // 得票數
  members?: Candidate[]; // 該組參選人（可省略；有填會把姓名顯示在長條標題旁），如 [{ n: "劉卉馨", c: "B06" }]
};
export type Election = {
  date?: string; // 投票日期，如 "2025.05.12"（不知道可省略，畫面就不顯示日期）
  agree?: number; // 同意票（查無票數可省略）
  disagree?: number; // 不同意票（查無票數可省略）
  invalid?: number; // 廢票（可省略，預設 0）；只在投票率環上以「淺灰色」小段呈現，不另外列成長條或數字
  electorate?: number; // 選舉人數（具投票資格的總人數；查無票數可省略）
  groups?: VoteGroup[]; // 多組候選人競選時的各組得票（填了就不看 agree／disagree）
  candidates: Candidate[]; // 參選人名單（當選的正／副會長）— 一定要填
  source?: string; // 資料來源附註（可省略，預設「臺大圖資系學會選委會」；查無票數時不填就不顯示來源）
  sourceEn?: string; // 資料來源附註（英文版；可省略）
  // 有效票＝同意＋不同意（或各組得票加總，自動計算）；投票率＝(有效票＋廢票)÷選舉人數（自動計算、四捨五入）。
};

// 這一屆的選舉有沒有票數？（有 groups，或同意／不同意／選舉人數三項都有）
export function hasVoteCounts(e: Election): boolean {
  if (e.groups && e.groups.length > 0) return true;
  return e.agree != null && e.disagree != null && e.electorate != null;
}

// 會長照片個別微調（三項都可省略）
export type PhotoTune = {
  y?: number; // 上下位置（px）：正值往下、負值往上
  zoom?: number; // 縮放倍率：1＝原尺寸
  fade?: number; // 底部淡出起點（照片高度的 %）：越小淡出越多
};

// 照片來源："fb"＝系學會官方 Facebook；"ig"＝系學會官方 Instagram；"self"＝會長本人提供
export type PhotoBy = "fb" | "ig" | "self";

export type President = {
  gen: number; // 第幾屆，如 52
  name: string; // 會長中文姓名（留空字串＝資料待補）
  roman: string; // 英文名，如 PO-HAN, TSENG
  cls: string; // 會長系級，如 B12
  img: string; // 會長照片檔名，如 "52pres.png"（見上方「照片怎麼放」；留空字串會顯示佔位框）
  photoBy?: PhotoBy; // 照片來源（可省略，預設 "fb"）
  photo?: PhotoTune; // 個別照片微調（可省略；見上方「照片怎麼放」）
  intro: string; // 該屆簡介（留空字串會顯示「資料整理中」）
  introEn?: string; // 該屆簡介（英文版）
  depts: Dept[]; // 團隊成員（依 [GEN,SP,ACA,EVE,IMA,VP] 順序＝畫面左右兩欄排列）
  election?: Election; // 該屆選舉結果（可省略；有填才會在團隊成員下方顯示選舉結果面板）
};

// ── 部門色（比照 TeamSection，略提高彩度貼近設計稿；可自由調整）──
export const C = {
  GEN: "#B07C43", // 行政部（橘棕）
  SP: "#23658A", // 體育部
  ACA: "#5E8C3C", // 學術部（綠）
  EVE: "#C24A4F", // 活動部（紅）
  IMA: "#9C4A6E", // 形象宣傳部 / 美宣部（洋紅）
  VP: "#C2A23A", // 副會長（金）
  SEC: "#4E6E6B", // 執秘（復古 petrol 綠）
  MKT: "#5B6E8C", // 行宣部（復古 denim 藍）
  PR: "#A9553F", // 公關部（復古磚紅）
  SG: "#6E5E8C", // 學生自治部（復古灰紫；第 45 屆起出現，可自由調整）
};

// ── 部門英文全名（英文版的團隊卡片用；key＝部門的 en 縮寫）──
export const DEPT_FULL_EN: Record<string, string> = {
  GEN: "General Affairs",
  SP: "Sports",
  ACA: "Academic Affairs",
  EVE: "Events",
  IMA: "Image & Publicity",
  VP: "Vice President",
  SEC: "Executive Secretaries",
  ART: "Art & Design",
  MKT: "Marketing & Promotion",
  PR: "Public Relations",
  SG: "Student Self-Governance", // 學生自治部
};

// ── 會長照片：依檔名自動到 imports/about-us/presidents/ 找圖 ──
// 用相對路徑（從 src/ui/about-us/ 往上兩層到 src/），避免 @/ 別名在 import.meta.glob 不生效（比照 deptShared.tsx）。
// ★ 新增照片後若畫面沒更新，請重啟一次 dev server（glob 於啟動時掃描資料夾）。
const PRES_IMGS = import.meta.glob("../../imports/about-us/presidents/*.{png,jpg,jpeg,webp}", {
  eager: true,
  import: "default",
}) as Record<string, string>;

// 檔名 → 打包後的圖片網址；找不到回空字串（會顯示「照片待補」佔位框）
function presImg(file: string): string {
  if (!file) return "";
  const hit = Object.entries(PRES_IMGS).find(([path]) => path.endsWith(`/${file}`));
  return hit ? hit[1] : "";
}

// 建立「僅有會長基本資料」的一屆（簡介 intro、團隊名單 depts 日後可再補）。
// 任期會由屆數自動推算；系級 cls 取自學號前綴（例：B12106050 → B12）。
// 照片自動帶入「<屆數>pres.png」（檔案還沒放進資料夾＝顯示「照片待補」）。
function pres(gen: number, name: string, cls: string, roman: string): President {
  return { gen, name, roman, cls, img: `${gen}pres.png`, intro: "", depts: [] };
}

// ── 第 53 屆（現任）：有會長資料與簡介；團隊名單日後可再補（depts）──
// 副會長洪聆雅（B13, LING-YA, HUNG）已寫入簡介；面板顯示會長黃子芸。
const P53: President = {
  gen: 53,
  name: "黃子芸",
  roman: "TZU-YUN, HUANG",
  cls: "B13",
  img: "53pres.png",
  photoBy: "ig", // 照片由會長本人提供
  photo: { y: 50, zoom: 0.9, fade: 72 }, // ★ 照片微調：y 正值往下／zoom 放大縮小／fade 越小淡出越多
  intro:
    "第 53 屆系學會由會長黃子芸領軍，於 2026 年 7 月 30 日完成交接正式上任。本屆正副會長先前皆曾任第 52 屆系學會幹部，具備實務運作經驗；新團隊期望承接上一屆的基礎，推出讓系上同學更有感的活動與服務，成為圖資系學生大學四年最安心的避風港。本屆除了將持續舉辦各種活動、學術講座外，亦會做各大系隊最堅實的後盾，扮演學生、系辦與教師間的溝通橋樑，為系上帶來「看得見」的改變。",
  introEn:
    "The 53rd association, led by President Tzu-Yun Huang, officially took office after the handover on July 30, 2026. Both the President and Vice President served on the 52nd association and bring hands-on experience. Building on the previous term, the new team aims to offer events and services students can really feel, and to be the safest harbor for LIS students throughout university. Beyond events and academic talks, this term will stand firmly behind our sports teams and act as a bridge between students, the department office and faculty — bringing visible change to the department.",
  depts: [],

  election: {
    date: "2026.06.01", // 投票日期
    agree: 41, // 同意票
    disagree: 6, // 不同意票
    invalid: 1, // 廢票（1 張）；只會在投票率環上以淺灰色小段顯示
    electorate: 245, // 選舉人數（有效票 47 ÷ 245 ≒ 19% 為投票率，會自動算）
    candidates: [
      { n: "黃子芸", c: "B13" }, // 會長參選人
      { n: "洪聆雅", c: "B13" }, // 副會長參選人
    ],
    // source: "臺大圖資系學會選委會", // 不填就用預設值
  },
};

// ── 第 52 屆：完整資料（範例＋前一屆）─────────────────────
const P52: President = {
  gen: 52,
  name: "曾柏翰",
  roman: "PO-HAN, TSENG",
  cls: "B12",
  img: "52pres.png",
  photoBy: "self", // 照片由會長本人提供
  photo: { y: 50, zoom: 0.8, fade: 60 }, // ★ 照片微調：y 正值往下／zoom 放大縮小／fade 越小淡出越多
  intro:
    "第 52 屆系學會由會長曾柏翰領軍，以打造「不一樣的系學會」為核心願景，帶領系學會重新回歸由大三學生擔任會長領導的傳統。任內追求讓同學們更有感於系學會的存在，包含爭取開放學輔室冷氣使用權限、建立學生交流版社群，並為回應系上同學的期望，成功復辦睽違四年的圖資之夜。組織方面，本屆整併公關、行宣、美宣為「形象宣傳部」，並獨立出專責文書財務的「行政部」，同時廣招大一新血使團隊擴充至 40 人規模，期望讓每位圖資人無論能力或天賦，都能在系學會找到屬於自己的一席之地；此外，本屆團隊亦致力於築起學生與教職員之間的橋樑，加強系學會與教授群的緊密連結，爭取更多教授們的參與和指導。",
  introEn:
    "Led by President Po-Han Tseng, the 52nd association set out to build \"a different kind of student association\" and returned to the tradition of a junior-year president. The term focused on making the association's presence felt: opening the lounge air conditioning, creating a student community board, and — answering students' wishes — reviving LIS Night after four years. Organizationally, it merged public relations, promotion and design into Image & Publicity, created a dedicated General Affairs department for paperwork and finances, and recruited many freshmen to grow the team to 40 people, so every LIS student could find a place. The team also worked to strengthen ties with faculty and invite more professors to take part.",
  depts: [
    {
      en: "GEN",
      zh: "行政部",
      color: C.GEN,
      members: [
        { n: "謝君兒", c: "B13" }, { n: "林榮恩", c: "B14" },
        { n: "羅良鎮", c: "B13" }, { n: "劉以寬", c: "B14" },
        { n: "廖誼晴", c: "B13" }, { n: "賴思瑜", c: "B14" },
      ],
    },
    {
      en: "SP",
      zh: "體育部",
      color: C.SP,
      members: [
        { n: "林洋儀", c: "B13" }, { n: "林聿平", c: "B14" },
        { n: "陳品元", c: "B13" }, { n: "張毓琳", c: "B13" },
        { n: "黃宥甯", c: "B13" },
      ],
    },
    {
      en: "ACA",
      zh: "學術部",
      color: C.ACA,
      members: [
        { n: "黃筱彤", c: "B13" }, { n: "周家禾", c: "B14" },
        { n: "王云佳", c: "B13" }, { n: "許瑞米", c: "B14" },
        { n: "陳姲諭", c: "B13" }, { n: "郭庭妤", c: "B14" },
        { n: "王羽昕", c: "B13" }, { n: "黃詩涵", c: "B14" },
        { n: "蔡依玲", c: "B13" },
      ],
    },
    {
      en: "EVE",
      zh: "活動部",
      color: C.EVE,
      members: [
        { n: "黃子芸", c: "B13" }, { n: "莊雅雯", c: "B14" },
        { n: "王海茵", c: "B13" }, { n: "蕭忻緹", c: "B14" },
        { n: "陳亮昕", c: "B13" }, { n: "呂程琳", c: "B14" },
        { n: "林明霖", c: "B13" }, { n: "彭梓欣", c: "B14" },
        { n: "張瑄予", c: "B14" },
      ],
    },
    {
      en: "IMA",
      zh: "形象宣傳部",
      color: C.IMA,
      members: [
        { n: "王意伶", c: "B13" }, { n: "侯欣妍", c: "B14" },
        { n: "洪聆雅", c: "B13" }, { n: "鄭淳語", c: "B14" },
        { n: "許采芝", c: "B13" }, { n: "葉家米", c: "B14" },
        { n: "林庭妤", c: "B13" }, { n: "張文馨", c: "B14" },
        { n: "張瑋庭", c: "B13" },
      ],
    },
    {
      en: "VP",
      zh: "副會長",
      color: C.VP,
      members: [{ n: "詹凱昕", c: "B12" }],
    },
  ],
  // ↓↓↓ 第 52 屆選舉結果：要改票數就改這裡的數字 ↓↓↓
  election: {
    date: "2025.05.12", // 投票日期
    agree: 68, // 同意票
    disagree: 0, // 不同意票
    electorate: 261, // 選舉人數（有效票 68 ÷ 261 ≒ 26% 為投票率，會自動算）
    candidates: [
      { n: "曾柏翰", c: "B12" }, // 會長參選人
      { n: "詹凱昕", c: "B12" }, // 副會長參選人
    ],
    // source: "臺大圖資系學會選委會", // 不填就用預設值
  },
};

// ── 第 51 屆：完整團隊名單（顏色比照第 52 屆；新部門用復古色）──
const P51: President = {
  gen: 51,
  name: "周芳綺",
  roman: "FANG-CHI, CHOU",
  cls: "B12",
  img: "51pres.png",
  intro:
    "第 51 屆系學會於任內積極維穩會務運作，後期由副會長曾柏翰攜手團隊攜手努力完成交棒。本屆最大亮點為成功復辦睽違三年的系上體育盛事「小圖盃」，重新帶動系上的體育風氣與交流向心力；同時持續維持基礎會務服務，為系學會後續的制度重組與發展奠定基礎。",
  introEn:
    "The 51st association worked to keep operations steady, with Vice President Po-Han Tseng and the team completing the handover in the later part of the term. Its highlight was reviving the LIS Cup after three years, rekindling the department's sporting spirit and sense of community, while maintaining core services and laying the groundwork for the association's later restructuring.",
  depts: [
    { en: "VP", zh: "副會長", color: C.VP, members: [{ n: "曾柏翰", c: "B12" }] },
    { en: "SEC", zh: "執秘", color: C.SEC, members: [{ n: "王怡婷", c: "B12" }, { n: "洪思涵", c: "B12" }] },
    {
      en: "EVE", zh: "活動部", color: C.EVE, members: [
        { n: "廖士緯", c: "B12" }, { n: "黃聿瑄", c: "B12" }, { n: "黃聖庭", c: "B12" }, { n: "周芳綺", c: "B12" },
        { n: "陳亮昕", c: "B13" }, { n: "張瑋庭", c: "B13" }, { n: "林明霖", c: "B13" }, { n: "林庭妤", c: "B13" }, { n: "王海茵", c: "B13" },
      ],
    },
    {
      en: "ART", zh: "美宣部", color: C.IMA, members: [
        { n: "紀宇烜", c: "B12" }, { n: "陳歆雅", c: "B12" }, { n: "廖育彣", c: "B12" }, { n: "王意伶", c: "B13" }, { n: "許采芝", c: "B13" },
      ],
    },
    { en: "ACA", zh: "學術部", color: C.ACA, members: [{ n: "詹凱昕", c: "B12" }, { n: "蔡宜軒", c: "B12" }, { n: "洪家棚", c: "B13" }] },
    {
      en: "MKT", zh: "行宣部", color: C.MKT, members: [
        { n: "吳佳紜", c: "B12" }, { n: "洪思涵", c: "B12" }, { n: "簡于秦", c: "B12" }, { n: "林明霖", c: "B13" }, { n: "陳亮昕", c: "B13" },
      ],
    },
    { en: "PR", zh: "公關部", color: C.PR, members: [{ n: "曾柏翰", c: "B12" }] },
    { en: "SP", zh: "體育部", color: C.SP, members: [{ n: "曾語衡", c: "B12" }, { n: "黃聖庭", c: "B12" }, { n: "林聿平", c: "B13" }] },
  ],

  election: {
    date: "2024.05.29", // 投票日期
    agree: 34, // 同意票
    disagree: 0, // 不同意票
    electorate: 208, // 選舉人數（有效票 34 ÷ 208 ≒ 16.3% 為投票率，會自動算）
    candidates: [
      { n: "周芳綺", c: "B12" }, // 會長參選人
      { n: "曾柏翰", c: "B12" }, // 副會長參選人
    ],
    // source: "臺大圖資系學會選委會", // 不填就用預設值
  },
};

// ── 第 50 屆：完整團隊名單（配色比照第 51/52 屆）──
const P50: President = {
  gen: 50,
  name: "黃裕媞",
  roman: "YU-TI, HUANG",
  cls: "B11",
  img: "50pres.png",
  intro:
    "第 50 屆國立臺灣大學圖書資訊學系系學會完整延續並扎根了多項傳統學系活動，包含全校規模的杜鵑花節、傳承職涯經驗的系友講座，以及經典的「圖資週」（該指標性活動於本屆後暫時畫下句點）。本屆由副會長張方瑜協同團隊成員共同推動會務，各部門亦招募多位幹部與大一新血投入協助，確保各項傳統活動與日常服務得以順利完成，為系學會維持了穩定的營運能量。",
  introEn:
    "The 50th association carried on and strengthened many of the department's traditions, including the university-wide Azalea Festival, alumni career talks and the classic LIS Week (which went on hiatus after this term). Vice President Fang-Yu Chang worked with the team to drive the association forward, and every department recruited officers and freshmen to help, ensuring that traditional events and everyday services ran smoothly and keeping the association on a steady footing.",
  depts: [
    { en: "VP", zh: "副會長", color: C.VP, members: [{ n: "張方瑜", c: "B11" }] },
    { en: "SEC", zh: "執秘", color: C.SEC, members: [{ n: "陳佩玲", c: "B11" }, { n: "黃渝婷", c: "B11" }] },
    {
      en: "EVE", zh: "活動部", color: C.EVE, members: [
        { n: "王可蓁", c: "B11" }, { n: "余品萱", c: "B11" }, { n: "李佳純", c: "B11" }, { n: "蔡怡萱", c: "B11" },
      ],
    },
    {
      en: "ART", zh: "美宣部", color: C.IMA, members: [
        { n: "曹祥真", c: "B11" }, { n: "李亮節", c: "B11" }, { n: "胡羽絜", c: "B11" }, { n: "張方瑜", c: "B11" },
      ],
    },
    {
      en: "ACA", zh: "學術部", color: C.ACA, members: [
        { n: "李南澐", c: "B11" }, { n: "黃奕欣", c: "B11" }, { n: "岑佳恩", c: "B11" }, { n: "蘇亭蓁", c: "B11" },
      ],
    },
    {
      en: "MKT", zh: "行宣部", color: C.MKT, members: [
        { n: "陳昊群", c: "B11" }, { n: "李宏佑", c: "B11" }, { n: "吳優", c: "B11" }, { n: "李亮節", c: "B11" },
      ],
    },
    { en: "PR", zh: "公關部", color: C.PR, members: [{ n: "余品萱", c: "B11" }, { n: "王可蓁", c: "B11" }] },
    { en: "SP", zh: "體育部", color: C.SP, members: [{ n: "李宏佑", c: "B11" }, { n: "陳秉逸", c: "B11" }, { n: "歐益劭", c: "B11" }] },
  ],

  election: {
    date: "2023.05.29", // 投票日期
    agree: 40, // 同意票
    disagree: 0, // 不同意票
    electorate: 200, // 選舉人數（有效票 40 ÷ 200 = 20% 為投票率，會自動算）
    candidates: [
      { n: "黃裕媞", c: "B11" }, // 會長參選人
      { n: "張方瑜", c: "B11" }, // 副會長參選人
    ],
    // source: "臺大圖資系學會選委會", // 不填就用預設值
  },
};

// ── 第 49 屆：完整團隊名單（配色比照第 50/51/52 屆）──
const P49: President = {
  gen: 49,
  name: "陳子勻",
  roman: "TZU-YUN, CHEN",
  cls: "B10",
  img: "49pres.png",
  intro:
    "第 49 屆系學會由會長陳子勻領軍，憑藉優秀的領導力與高度凝聚的工作團隊，展現極為高效且和諧的自治能量。本屆極力專注於圖資系本身的定位與推廣，從選課指南到職涯發展皆進行深度的資源整合與輔導，幫助系上同學更清晰地理解學門價值與未來方向，為近年兼具組織執行力與實質服務的團隊之一。",
  introEn:
    "Led by President Tzu-Yun Chen, the 49th association showed remarkably efficient and harmonious self-governance thanks to strong leadership and a close-knit team. It focused on defining and promoting the LIS discipline itself, bringing together resources and guidance from course selection to career development, helping students better understand the value of the field and their future direction — one of the most capable and service-minded teams in recent years.",
  depts: [
    { en: "VP", zh: "副會長", color: C.VP, members: [{ n: "歐禹沛", c: "B10" }] },
    { en: "SEC", zh: "執秘", color: C.SEC, members: [{ n: "李冠毅", c: "B10" }, { n: "李政洋", c: "B10" }] },
    {
      en: "EVE", zh: "活動部", color: C.EVE, members: [
        { n: "李政洋", c: "B10" }, { n: "李佳蓁", c: "B10" }, { n: "徐郁瑩", c: "B10" }, { n: "蔡卉婕", c: "B10" },
      ],
    },
    {
      en: "ART", zh: "美宣部", color: C.IMA, members: [
        { n: "黃于庭", c: "B10" }, { n: "詹宇涵", c: "B10" }, { n: "李珮瑤", c: "B10" },
      ],
    },
    {
      en: "ACA", zh: "學術部", color: C.ACA, members: [
        { n: "李孟庭", c: "B10" }, { n: "蔡昀臻", c: "B10" }, { n: "江秝槿", c: "B10" },
      ],
    },
    {
      en: "MKT", zh: "行宣部", color: C.MKT, members: [
        { n: "林柏鋮", c: "B10" }, { n: "許郁婕", c: "B10" }, { n: "王胤勳", c: "B10" },
      ],
    },
    { en: "PR", zh: "公關部", color: C.PR, members: [{ n: "歐禹沛", c: "B10" }, { n: "張豊婕", c: "B10" }] },
    { en: "SP", zh: "體育部", color: C.SP, members: [{ n: "江秝槿", c: "B10" }, { n: "李昱瑨", c: "B10" }] },
  ],

  election: {
    date: "2022.05.16", // 投票日期
    agree: 44, // 同意票
    disagree: 0, // 不同意票
    electorate: 200, // 選舉人數（有效票 44 ÷ 200 = 22% 為投票率，會自動算）
    candidates: [
      { n: "陳子勻", c: "B10" }, // 會長參選人
      { n: "歐禹沛", c: "B10" }, // 副會長參選人
    ],
    // source: "臺大圖資系學會選委會", // 不填就用預設值
  },
};

// ── 第 48 屆：完整團隊名單＋簡介（配色比照第 49~52 屆）──
const P48: President = {
  gen: 48,
  name: "陳亨柔",
  roman: "HENG-JOU, CHEN",
  cls: "B09",
  img: "48pres.png",
  intro:
    "第 48 屆系學會由會長陳亨柔帶領，正值疫情後百廢待興的關鍵時刻，團隊積極推動系務復甦，首要任務即為重啟並整理學輔室，重新為系上同學打造一處能夠舒適休息、討論與讀書的自治空間。在學術與職涯發展上，本屆同樣專注於圖資系本身的定位推廣，針對選課策略與職涯探索提供系統化的整理與指引，協助同學釐清學習方向；同時，團隊亦舉辦了「2022 圖資之夜」、系烤等多項精彩活動，不僅在學業上給予實質協助，也在後疫情時代為系上重新注入熱絡的活力與向心力。",
  introEn:
    "Led by President Heng-Jou Chen at a critical moment of post-pandemic recovery, the 48th association worked to bring department life back. Its first priority was reopening and refurbishing the student lounge, giving students a comfortable place to rest, meet and study again. On the academic and career side, it also focused on promoting the LIS discipline, offering structured guidance on course strategy and career exploration. The team hosted LIS Night 2022, the department BBQ and more — helping students academically while bringing new energy and togetherness to the department after the pandemic.",
  depts: [
    { en: "VP", zh: "副會長", color: C.VP, members: [{ n: "廖庭儀", c: "B09" }] },
    { en: "SEC", zh: "執秘", color: C.SEC, members: [{ n: "高子涵", c: "B09" }, { n: "李沚庭", c: "B09" }] },
    {
      en: "EVE", zh: "活動部", color: C.EVE, members: [
        { n: "劉蕙聿", c: "B09" }, { n: "溫品淳", c: "B09" }, { n: "何幸佳", c: "B09" },
      ],
    },
    {
      en: "ART", zh: "美宣部", color: C.IMA, members: [
        { n: "陳南心", c: "B09" }, { n: "李佳耘", c: "B09" }, { n: "蔡沐學", c: "B09" },
      ],
    },
    {
      en: "ACA", zh: "學術部", color: C.ACA, members: [
        { n: "邱裕安", c: "B09" }, { n: "賴靖甯", c: "B09" }, { n: "鄭美馨", c: "B09" },
      ],
    },
    { en: "MKT", zh: "行宣部", color: C.MKT, members: [{ n: "張亦涵", c: "B09" }, { n: "陳奕妏", c: "B09" }] },
    {
      en: "PR", zh: "公關部", color: C.PR, members: [
        { n: "何昱穎", c: "B09" }, { n: "史亦君", c: "B09" }, { n: "梁瑀籈", c: "B09" },
      ],
    },
    { en: "SP", zh: "體育部", color: C.SP, members: [{ n: "張瀚元", c: "B09" }, { n: "方乃慎", c: "B09" }] },
  ],

  election: {
    date: "2021.05.17", // 投票日期
    agree: 66, // 同意票
    disagree: 0, // 不同意票
    electorate: 177, // 選舉人數（有效票 66 ÷ 177 = 37.3% 為投票率，會自動算）
    candidates: [
      { n: "陳亨柔", c: "B09" }, // 會長參選人
      { n: "廖庭儀", c: "B09" }, // 副會長參選人
    ],
    // source: "臺大圖資系學會選委會", // 不填就用預設值
  },
};

// ── 第 47 屆：完整團隊名單＋簡介＋選舉結果（取自 2020 年各部門宣傳貼文；配色比照第 48~52 屆）──
// 每個部門第一位＝部長（貼文標示「部長」者）。英文簡介 introEn 日後可再補。
const P47: President = {
  gen: 47,
  name: "方沛樺",
  roman: "PEI-HUA, FANG",
  cls: "B08",
  img: "47pres.png",
  photo: { y: 10, zoom: 0.95, fade: 30 }, // ★ 照片微調：y 正值往下／zoom 放大縮小／fade 越小淡出越多
  intro: "第 47 屆系學會由會長方沛樺帶領，正值疫情全面升溫、校園實體活動幾近停擺的嚴峻考驗。面對實體活動無法如期推展與頻繁的防疫限制，團隊主要致力於維持系務的基本運轉，努力在實體與線上過渡期間扮演系辦與同學間的溝通橋樑，守護系學會日常自治機能，默默陪伴系上度過這段充滿不確定性的非常時期。",
  introEn: "The 47th association, led by President Pei-Hua Fang, faced the severe challenge of a campus where in-person activities were nearly halted due to the pandemic. With events unable to proceed and frequent restrictions, the team focused on keeping basic operations running, acting as a bridge between the department office and students during the transition between in-person and online activities, quietly supporting the department through this uncertain time.",
  depts: [
    { en: "VP", zh: "副會長", color: C.VP, members: [{ n: "張榕恩", c: "B08" }] },
    { en: "SEC", zh: "執秘", color: C.SEC, members: [{ n: "吳怡潔", c: "B08" }, { n: "陳玟寧", c: "B08" }] },
    {
      en: "EVE", zh: "活動部", color: C.EVE, members: [
        { n: "賴椿霖", c: "B08" }, // 部長
        { n: "游稚晴", c: "B08" }, { n: "陳品頤", c: "B08" },
      ],
    },
    {
      en: "ART", zh: "美宣部", color: C.IMA, members: [
        { n: "賴彥伶", c: "B08" }, // 部長
        { n: "杜孟涵", c: "B08" }, { n: "施又瑄", c: "B08" },
      ],
    },
    {
      en: "ACA", zh: "學術部", color: C.ACA, members: [
        { n: "林孟萱", c: "B08" }, // 部長
        { n: "呂翊熏", c: "B08" }, // 書府主編
      ],
    },
    {
      en: "MKT", zh: "行宣部", color: C.MKT, members: [
        { n: "陳柏宏", c: "B08" }, // 部長
        { n: "張亞先", c: "B08" },
      ],
    },
    {
      en: "PR", zh: "公關部", color: C.PR, members: [
        { n: "林倢", c: "B08" }, // 部長
        { n: "陳亭妃", c: "B08" },
      ],
    },
    { en: "SP", zh: "體育部", color: C.SP, members: [{ n: "王科閎", c: "B08" }] }, // 部長
  ],
  election: {
    date: "2020.05.18", // 投票日期
    agree: 73, // 同意票
    disagree: 1, // 不同意票
    electorate: 179, // 選舉人數（有效票 74 ÷ 179 ≒ 41.3% 為投票率，會自動算）
    candidates: [
      { n: "方沛樺", c: "B08" }, // 會長參選人
      { n: "張榕恩", c: "B08" }, // 副會長參選人
    ],
    // source: "臺大圖資系學會選委會", // 不填就用預設值
  },
};

// ── 第 46 屆：完整團隊名單（取自「108年系學會・幹部名單」貼文；配色比照第 47~52 屆）──
// 每個部門第一位＝部長，其後為副部長。簡介 intro 日後可再補。
const P46: President = {
  gen: 46,
  name: "周示嚴",
  roman: "SHIH-YEN, CHOU",
  cls: "B07",
  img: "46pres.png",
  photo: { y: 15, zoom: 0.88, fade: 30 },
  intro: "第 46 屆系學會由會長周示嚴領軍，任內秉持跳脫框架、大膽創新的精神，致力於為系學會注入耳目一新的氣象。在活動規劃上，團隊不侷限於傳統框架，積極策劃許多別具特色的創新項目，不僅開設兼具實用與美學的「攝影課程」豐富同學課餘技能，更跨系合辦充滿話題與活力的「四系啤酒節」，為系上開拓前所未有的社交與娛樂體驗。在活潑多元的活動之外，本屆對於學術推廣亦傾注極大心力，用心策劃杜鵑花節系所介紹與展覽內容，其所留下的豐富展示資源更成為後續多屆傳承沿用的重要基石，展現出動靜皆宜、兼具創意活力與實質傳承的團隊風範。",
  introEn: "The 46th association, led by President Shih-Yen Chou, embraced a spirit of innovation and creativity, bringing a fresh perspective to the department. The team organized unique events such as practical and aesthetic photography courses and a lively inter-departmental beer festival, providing students with new social and recreational experiences. In addition to these dynamic activities, the team also focused on academic promotion, meticulously planning the Azalea Festival's department introduction and exhibition content. The rich resources created during this term have become an important foundation for future generations, showcasing a team that balances creativity, energy, and meaningful legacy.",
  depts: [
    { en: "VP", zh: "副會長", color: C.VP, members: [{ n: "鄭以平", c: "B07" }] },
    { en: "SEC", zh: "執秘", color: C.SEC, members: [{ n: "楊欽淳", c: "B07" }, { n: "楊舒涵", c: "B07" }] },
    {
      en: "EVE", zh: "活動部", color: C.EVE, members: [
        { n: "舒宇祥", c: "B07" }, // 部長
        { n: "黃湘絜", c: "B07" }, { n: "嚴采綸", c: "B07" }, // 副部長
      ],
    },
    {
      en: "ART", zh: "美宣部", color: C.IMA, members: [
        { n: "郭恆全", c: "B07" }, // 部長
        { n: "羅俊欣", c: "B07" }, // 副部長
      ],
    },
    { en: "ACA", zh: "學術部", color: C.ACA, members: [{ n: "楊欽淳", c: "B07" }] }, // 部長（兼執秘）
    {
      en: "MKT", zh: "行宣部", color: C.MKT, members: [
        { n: "王亭文", c: "B07" }, // 部長
        { n: "郭有軒", c: "B07" }, // 副部長
      ],
    },
    {
      en: "PR", zh: "公關部", color: C.PR, members: [
        { n: "曹詠甯", c: "B07" }, // 部長
        { n: "陳昭宇", c: "B07" }, // 副部長
      ],
    },
    { en: "SP", zh: "體育部", color: C.SP, members: [{ n: "凌程媚", c: "B07" }] }, // 部長
  ],
  // ↓↓↓ 查無票數：只填參選人 → 畫面顯示「參選人＋查無票數」簡化面板 ↓↓↓
  //     日後找到數字，直接補上 date / agree / disagree / electorate 就會變回完整面板。
  election: {
    candidates: [
      { n: "周示嚴", c: "B07" }, // 會長參選人
      { n: "鄭以平", c: "B07" }, // 副會長參選人
    ],
  },
};

// ── 第 45 屆：完整團隊名單（取自「107學年度 臺大圖資 系學會x幹部名單」貼文；配色比照第 46 屆）──
// 每個部門第一位＝部長，其後為副部長。「學生自治部」不在貼文上，由使用者另外提供。
// ⚠ TODO: 貼文沒有寫系級，以下系級暫比照會長填 B06（比照 P46 寫法），請再確認。簡介 intro 日後可再補。
const P45: President = {
  gen: 45,
  name: "劉卉馨",
  roman: "HUI-HSIN, LIU",
  cls: "B06",
  img: "45pres.png",
  photo: { y: 30, zoom: 0.8, fade: 20 },
  intro: "第 45 屆系學會由會長劉卉馨帶領，任期內秉持穩健務實的運作方針，致力於延續系學會的優良傳統與日常自治機能。在活動規劃與系所推廣上，團隊循序推進各項歷年經典活動以維繫系胞情誼，並用心籌辦杜鵑花節系所博覽會，向高中學子完整介紹圖資系的專業特色與未來發展；整屆團隊以踏實守成、穩定推進的步調完成各項常態系務，在平穩中持續陪伴系上同學度過充實的一年。",
  introEn: "Led by President Hui-Hsin Liu, the 45th association focused on steady and practical operations, continuing the department's traditions and daily self-governance. The team organized classic events to maintain camaraderie among students and carefully planned the Azalea Festival's department expo, introducing high school students to the LIS discipline's unique features and future prospects. The entire team worked diligently and steadily, supporting students throughout a fulfilling year.",
  depts: [
    { en: "VP", zh: "副會長", color: C.VP, members: [{ n: "李柔", c: "B06" }] },
    { en: "SEC", zh: "執秘", color: C.SEC, members: [{ n: "陳毓介", c: "B06" }, { n: "梁容榕", c: "B06" }] },
    {
      en: "PR", zh: "公關部", color: C.PR, members: [
        { n: "李育錦", c: "B06" }, // 部長
        { n: "陳孟辰", c: "B06" }, // 副部長
      ],
    },
    {
      en: "EVE", zh: "活動部", color: C.EVE, members: [
        { n: "龔俐霏", c: "B06" }, // 部長
        { n: "黃郁雯", c: "B06" }, { n: "劉亦淳", c: "B06" }, // 副部長
      ],
    },
    {
      en: "MKT", zh: "行宣部", color: C.MKT, members: [
        { n: "林宣戎", c: "B06" }, // 部長
        { n: "馬揚異", c: "B06" }, // 副部長
      ],
    },
    {
      en: "ART", zh: "美宣部", color: C.IMA, members: [
        { n: "廖芝儀", c: "B06" }, // 部長
        { n: "洪文軒", c: "B06" }, // 副部長
      ],
    },
    { en: "SP", zh: "體育部", color: C.SP, members: [{ n: "梁容榕", c: "B06" }] }, // 部長（兼執秘）
    { en: "ACA", zh: "學術部", color: C.ACA, members: [{ n: "李柔", c: "B06" }] }, // 部長（兼副會長）
    { en: "SG", zh: "學生自治部", color: C.SG, members: [{ n: "吳奕均", c: "B06" }] }, // 成員
  ],
  // ↓↓↓ 兩組候選人競選：用 groups 填各組得票（不是同意／不同意）↓↓↓
  election: {
    date: "2018.06.27",
    groups: [
      { label: "一號候選人", labelEn: "Candidate 1", votes: 86, members: [{ n: "劉卉馨", c: "B06" }, { n: "李柔", c: "B06" }] }, // 當選
      { label: "二號候選人", labelEn: "Candidate 2", votes: 11, members: [{ n: "邱亞樵", c: "B06" }, { n: "陳毓介", c: "B06" }] },
    ],
    invalid: 2, // 廢票
    // TODO: 選舉人數、投票日期查到再補（electorate: 數字, date: "YYYY.MM.DD"）；補上 electorate 就會出現投票率環
    candidates: [
      // TODO: 一號候選人（當選）名單請確認；目前比照當選的正副會長填寫
      { n: "劉卉馨", c: "B06" }, // 會長參選人
      { n: "李柔", c: "B06" }, // 副會長參選人
    ],
  },
};

// ── 第 44 屆：完整團隊名單（取自「106學年度 台大圖資 系學會 幹部名單」貼文；配色比照第 45、46 屆）──
// 每個部門第一位＝部長，其後為副部長／組長。
// 「攝影組」「社群行銷組」屬於「行銷與宣傳部」（行宣部），組長列在部長之後。
// 「總務長」放在 GEN（英文版顯示 General Affairs）；「自治部」沿用 SG（學生自治部）的代號與配色。
// ⚠ TODO: 貼文沒有寫系級，以下系級暫比照會長填 B05，請再確認。簡介 intro 日後可再補。
const P44: President = {
  gen: 44,
  name: "黃傲天",
  roman: "AO-TIEN, HUANG",
  cls: "B05",
  img: "44pres.png",
  intro: "第 44 屆系學會由會長黃傲天領軍，任期中以極高的執行力與資訊傳遞效率，寫下近屆極具代表性且備受肯定的輝煌一頁。本屆格外重視系上學生與教授、系辦之間的雙向連結，不僅第一時間於粉專同步更新系務會議重點與系辦重要公告，更在選課期間即時整理並推播各類選課動態，成為系上同學最信賴的資訊樞紐。在活動與職涯拓展上，團隊在穩健籌辦歷年傳統活動之餘，更積極推動多元藝文與產業交流，不僅舉辦充滿氛圍的「電影之夜」豐富系上藝文氣息，更打破框架帶領同學走進知名新創社群平台 Dcard 進行企業參訪，讓同學得以一窺網路產業的實務樣貌，展現出兼具資訊透明度、藝文深度與前瞻視野的卓越團隊風範。",
  introEn: "Led by President Ao-Tien Huang, the 44th association demonstrated remarkable execution and information dissemination efficiency, earning widespread recognition. The team prioritized two-way communication between students, professors, and the department office, promptly updating meeting highlights and important announcements on social media, and providing real-time course selection updates during registration periods. In addition to organizing traditional events, the team actively promoted diverse cultural and industry exchanges, hosting a cinematic night to enrich the department's cultural atmosphere and leading students on a company visit to the well-known startup platform Dcard, offering insights into the practical aspects of the online industry. This showcased a team that excelled in transparency, cultural depth, and forward-looking vision.",
  depts: [
    { en: "VP", zh: "副會長", color: C.VP, members: [{ n: "何佩瑜", c: "B05" }] },
    { en: "SEC", zh: "執秘", color: C.SEC, members: [{ n: "陳可耘", c: "B05" }] },
    { en: "PR", zh: "公關部", color: C.PR, members: [{ n: "余采嬙", c: "B05" }] }, // 部長
    { en: "ACA", zh: "學術部", color: C.ACA, members: [{ n: "蘇盈禎", c: "B05" }] }, // 部長
    { en: "SG", zh: "自治部", color: C.SG, members: [{ n: "吳盼惟", c: "B05" }] }, // 部長
    {
      en: "EVE", zh: "活動部", color: C.EVE, members: [
        { n: "田聖瑋", c: "B05" }, // 部長
        { n: "蔡馥亘", c: "B05" }, // 副部長
      ],
    },
    { en: "SP", zh: "體育部", color: C.SP, members: [{ n: "呂沅澤", c: "B05" }] }, // 部長
    {
      en: "MKT", zh: "行宣部", color: C.MKT, members: [
        { n: "蔡宜樺", c: "B05" }, // 部長（行銷與宣傳部長）
        { n: "周芸瑄", c: "B05" }, // 攝影組長
        { n: "吳聲恩", c: "B05" }, // 社群行銷組長
      ],
    },
    {
      en: "ART", zh: "美宣部", color: C.IMA, members: [
        { n: "張育萱", c: "B05" }, // 部長
        { n: "呂文", c: "B05" }, // 副部長
      ],
    },
    { en: "GEN", zh: "總務", color: C.GEN, members: [{ n: "吳家瑜", c: "B05" }] }, // 總務長
  ],
  // ↓↓↓ 查無票數：只填參選人 → 畫面顯示「參選人＋查無票數」簡化面板（比照第 46 屆 P46）↓↓↓
  //     日後找到數字，直接補上 date / agree / disagree / electorate 就會變回完整面板。
  election: {
    candidates: [
      { n: "黃傲天", c: "B05" }, // 會長參選人
      { n: "何佩瑜", c: "B05" }, // 副會長參選人
    ],
  },
};

// ── 第 43 屆：完整團隊名單（取自「105學年度系學會幹部名單」貼文；配色比照第 44～46 屆）──
// 每個部門第一位＝部長，其後為副部長。「總務長」比照第 44 屆放在 GEN（英文版顯示 General Affairs）。
// ⚠ TODO: 貼文沒有寫系級，以下系級暫比照會長填 B02，請再確認。簡介 intro、選舉結果 election 日後可再補。
const P43: President = {
  gen: 43,
  name: "史修竹",
  roman: "HSIU-CHU, SHIH",
  cls: "B02",
  img: "43pres.png",
  photo: { y: 10, zoom: 0.9, fade: 30 },
  intro: "第 43 屆系學會由會長史修竹領軍，以充沛的活動能量與極高的參與熱度，為系上營造出緊密熱絡的大家庭氛圍。在活動規劃上，團隊橫跨多元面向、動靜皆宜，不僅用心籌辦展現系所特色與凝聚力的「圖資週」、推廣運動風氣的「小圖盃」體育賽事，也兼顧學術交流與充滿節慶溫度的聖誕主題活動；憑藉豐富且貼近同學喜好的企劃內容，各項活動均獲得系胞的熱烈響應與高度參與，成功拉近各年級之間的情感距離，為系學會寫下充滿活力與向心力的精彩篇章。",
  introEn: "Led by President Hsiu-Chu Shih, the 43rd association created a close-knit and lively atmosphere within the department through abundant activities and high participation. The team organized diverse events, from the Azalea Festival showcasing the department's unique features and cohesion, to the 'LIS Cup' promoting sportsmanship, as well as academic exchanges and festive Christmas-themed activities. With rich and engaging content tailored to students' interests, these events received enthusiastic responses and high participation, successfully bridging connections across different year levels and leaving a vibrant and cohesive legacy for the association.",
  depts: [
    { en: "VP", zh: "副會長", color: C.VP, members: [{ n: "廖弘州", c: "B02" }] },
    { en: "SEC", zh: "執秘", color: C.SEC, members: [{ n: "胡珈瑛", c: "B02" }] }, // 執行秘書
    { en: "EVE", zh: "活動部", color: C.EVE, members: [{ n: "林俐", c: "B02" }] }, // 部長
    { en: "ACA", zh: "學術部", color: C.ACA, members: [{ n: "王藝翔", c: "B02" }] }, // 部長
    { en: "PR", zh: "公關部", color: C.PR, members: [{ n: "陳家荷", c: "B02" }] }, // 部長
    { en: "ART", zh: "美宣部", color: C.IMA, members: [{ n: "蘇逸涵", c: "B02" }] }, // 部長
    {
      en: "MKT", zh: "行宣部", color: C.MKT, members: [
        { n: "張家瑄", c: "B02" }, // 部長
        { n: "張煜柔", c: "B02" }, // 副部長
      ],
    },
    { en: "SP", zh: "體育部", color: C.SP, members: [{ n: "廖昱甄", c: "B02" }] }, // 部長
    { en: "GEN", zh: "總務", color: C.GEN, members: [{ n: "吳霏", c: "B02" }] }, // 總務長
  ],
  election: {
    date: "2016.06.08",
    groups: [
      { label: "一號候選人", labelEn: "Candidate 1", votes: 44, members: [{ n: "謝亮瑜", c: "B02" }, { n: "林子涵", c: "B04" }] }, // 當選
      { label: "二號候選人", labelEn: "Candidate 2", votes: 67, members: [{ n: "史修竹", c: "B06" }, { n: "廖弘州", c: "B06" }] },
    ],
    invalid: 2, // 廢票
    // TODO: 選舉人數、投票日期查到再補（electorate: 數字, date: "YYYY.MM.DD"）；補上 electorate 就會出現投票率環
    candidates: [
      // TODO: 一號候選人（當選）名單請確認；目前比照當選的正副會長填寫
      { n: "劉卉馨", c: "B06" }, // 會長參選人
      { n: "李柔", c: "B06" }, // 副會長參選人
    ],
  },
};

// ── 第 42 屆：完整團隊名單（使用者提供；配色比照第 43～46 屆）──
// 每個部門第一位＝部長，其後為部員。「行銷宣傳部」＝行宣部（MKT）；「總務部」比照第 43、44 屆放在 GEN（英文版顯示 General Affairs）。
// ⚠ TODO: 名單沒有寫系級，以下系級暫比照會長填 B02，請再確認。簡介 intro 日後可再補。
const P42: President = {
  gen: 42,
  name: "楊宜瑄",
  roman: "YI-HSUAN, YANG",
  cls: "B02",
  img: "42pres.png",
  photo: { y: 70, zoom: 0.75, fade: 30 },
  intro: "第 42 屆系學會由會長楊宜瑄領軍，任期內秉持熱情開放的經營理念，不僅積極拓展線上社群互動，更致力於營造「師生同樂」的溫馨系所氛圍。在社群經營上，團隊善用線上平台與系上師生保持密切交流，即時傳遞系務動態並拉近彼此距離；而在實體活動規劃上，本屆同樣展現豐沛活力，全面涵蓋展現系所特色的「圖資週」、凝聚運動風氣的「小圖盃」體育賽事、學術交流以及聖誕節慶等多元活動，並熱情邀請系上同學與師長共同走進活動現場、齊聚同歡，為圖資系寫下師生情誼濃厚且充滿朝氣的一頁。",
  introEn: "Led by President Yi-Hsuan Yang, the 42nd association embraced a passionate and open management philosophy, actively expanding online community interactions and fostering a warm atmosphere of 'faculty-student camaraderie.' The team effectively utilized online platforms to maintain close communication with faculty and students, promptly sharing department updates and bridging connections. In terms of in-person event planning, the team demonstrated abundant energy, organizing diverse activities that showcased the department's unique features, including the Azalea Festival, the 'LIS Cup' sports event, academic exchanges, and festive Christmas celebrations. They warmly invited students and faculty to participate in these events, creating a vibrant and engaging environment that strengthened bonds within the department.",
  depts: [
    { en: "VP", zh: "副會長", color: C.VP, members: [{ n: "李建欣", c: "B02" }] },
    { en: "SEC", zh: "執秘", color: C.SEC, members: [{ n: "蘇銘棋", c: "B02" }] }, // 執行秘書
    {
      en: "EVE", zh: "活動部", color: C.EVE, members: [
        { n: "趙詮", c: "B02" }, // 部長
        { n: "謝宛樺", c: "B02" }, { n: "楊志群", c: "B02" }, { n: "林俐", c: "B02" }, { n: "傅嬿羽", c: "B02" }, { n: "楊皓丞", c: "B02" }, { n: "林怡岑", c: "B02" }, { n: "王藝翔", c: "B02" }, { n: "吳承彥", c: "B02" }, { n: "林思廷", c: "B02" }, { n: "洪莉婷", c: "B02" }, { n: "高子晴", c: "B02" }, { n: "陳庭姍", c: "B02" }, { n: "楊苑怡", c: "B02" }, // 部員
      ],
    },
    {
      en: "PR", zh: "公關部", color: C.PR, members: [
        { n: "王姿涵", c: "B02" }, // 部長
        { n: "廖弘州", c: "B02" }, { n: "施宜彣", c: "B02" }, { n: "陳家荷", c: "B02" }, { n: "林程緯", c: "B02" }, { n: "高庭萱", c: "B02" }, { n: "楊伊捷", c: "B02" }, { n: "吳霏", c: "B02" }, { n: "韓宗錡", c: "B02" }, // 部員
      ],
    },
    {
      en: "ACA", zh: "學術部", color: C.ACA, members: [
        { n: "胡珈瑛", c: "B02" }, // 部長
        { n: "周昀蒨", c: "B02" }, { n: "王詩嫚", c: "B02" }, { n: "江文", c: "B02" }, { n: "丁昱寧", c: "B02" }, { n: "吳岳修", c: "B02" }, { n: "陳威辰", c: "B02" }, { n: "賴宥任", c: "B02" }, { n: "吳慧明", c: "B02" }, { n: "邢益順", c: "B02" }, { n: "黃翊云", c: "B02" }, // 部員
      ],
    },
    {
      en: "ART", zh: "美宣部", color: C.IMA, members: [
        { n: "林品萱", c: "B02" }, // 部長
        { n: "熊家琪", c: "B02" }, { n: "韓旻純", c: "B02" }, { n: "李喬安", c: "B02" }, { n: "李孟穎", c: "B02" }, { n: "李書文", c: "B02" }, { n: "徐若華", c: "B02" }, { n: "徐維芊", c: "B02" }, { n: "張弘", c: "B02" }, { n: "陳泓均", c: "B02" }, { n: "焦柔心", c: "B02" }, { n: "黃元莉", c: "B02" }, { n: "蘇逸涵", c: "B02" }, { n: "張以諾", c: "B02" }, // 部員
      ],
    },
    {
      en: "MKT", zh: "行宣部", color: C.MKT, members: [
        { n: "潘宣如", c: "B02" }, // 部長 （行銷宣傳部）
        { n: "蔡孟穎", c: "B02" }, { n: "張煜柔", c: "B02" }, { n: "王暉宇", c: "B02" }, { n: "張怡雯", c: "B02" }, { n: "張家瑄", c: "B02" }, { n: "陳瑀婕", c: "B02" }, // 部員
      ],
    },
    {
      en: "SP", zh: "體育部", color: C.SP, members: [
        { n: "謝亮瑜", c: "B02" }, // 部長
        { n: "廖昱甄", c: "B02" }, { n: "巴詠淳", c: "B02" }, // 部員
      ],
    },
    { en: "GEN", zh: "總務部", color: C.GEN, members: [{ n: "黃鈺涵", c: "B02" }] }, // 部長
  ],
  // ↓↓↓ 查無票數：只填參選人 → 畫面顯示「參選人＋查無票數」簡化面板（比照第 44、46 屆）↓↓↓
  //     日後找到數字，直接補上 date / agree / disagree / electorate 就會變回完整面板。
  election: {
    candidates: [
      { n: "楊宜瑄", c: "B02" }, // 會長參選人
      { n: "李建欣", c: "B02" }, // 副會長參選人
    ],
  },
};

// ── 全部屆數（新 → 舊）。學年 115＝第 53 屆（現任），學年 114＝第 52 屆，往前每學年一屆，學年 94＝第 32 屆。──
// 第 53 屆＝民國115~116（2026.07~2027.07）；第 52 屆＝民國114~115（2025.07~2026.07）；第 32 屆＝民國94~95（2005.07~2006.07）。
// 頁面預設顯示陣列第一個（＝現任第 53 屆）。想補簡介/團隊名單：把該屆改成完整物件（可參考 P52 的寫法）。
// （最後的 .map 會把每一屆 img 的「檔名」換成實際圖片網址，畫面那邊不用管）
export const PRESIDENTS: President[] = ([
  P53, //                                        學年115 · 會長 黃子芸（現任）· 副會長 洪聆雅
  P52, //                                        學年114 · 會長 曾柏翰 · B12106050
  P51, //                                        學年113 · 社長 周芳綺 · B12106038（含完整團隊名單）
  P50, //                                        學年112 · 社長 黃裕媞 · B11106020（含完整團隊名單）
  P49, //                                        學年111 · 會長 陳子勻 · B10106046（含完整團隊名單）
  P48, //                                        學年110 · 會長 陳亨柔 · B09106011（含完整團隊名單＋簡介）
  P47, //                                        學年109 · 會長 方沛樺 · B08106010（含完整團隊名單＋簡介）
  P46, //                                        學年108 · 會長 周示嚴 · B07106010（含完整團隊名單；查無票數）
  P45, //                                        學年107 · 會長 劉卉馨 · B06106023（含完整團隊名單）
  P44, //                                        學年106 · 會長 黃傲天 · B05106008（含完整團隊名單）
  P43, //                                        學年105 · 會長 史修竹 · B02106009（含完整團隊名單）
  P42, //                                        學年104 · 會長 楊宜瑄 · B02106004（含完整團隊名單）
  pres(41, "邱祥兒", "B01", "HSIANG-ERH, CHIU"), // 學年103 · 會長 · B01106032
  pres(40, "王泓琦", "B00", "HUNG-CHI, WANG"), // 學年102 · 會長 · B00106003
  pres(39, "王翊宇", "B99", "YI-YU, WANG"), //    學年101 · 會長 · B99106043
  pres(38, "馬中哲", "B98", "CHUNG-CHE, MA"), //  學年100 · 會長 · B98106007
  pres(37, "楊舒涵", "B97", "SHU-HAN, YANG"), //  學年99 · 會長 · B97106038
  pres(36, "張震權", "B96", "CHEN-CHUAN, CHANG"), // 學年98 · 會長 · B96106031
  pres(35, "鄭艾妮", "B95", "AI-NI, CHENG"), //   學年97 · 會長 · B95106002
  pres(34, "毛昱惟", "B94", "YU-WEI, MAO"), //    學年96 · 會長 · B94106009
  pres(33, "蔡宗翰", "B93", "TSUNG-HAN, TSAI"), // 學年95 · 會長 · B93106020
  pres(32, "孫亭芳", "B92", "TING-FANG, SUN"), // 學年94 · 社長 · B92106027
] as President[]).map((p) => ({ ...p, img: presImg(p.img) }));