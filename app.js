/* ============================================================
 * IELTS Writing Review — 增强复刻版
 * 相比原版新增：
 *   1. JSON 文件同步（File System Access API，可搭配坚果云跨设备共用）
 *   2. 四维评分（TR / CC / LR / GRA）
 *   3. 主题色选择（含深色模式）
 *   4. 错误标注文本框随内容自动增高
 *   5. 错误标注按类型筛选显示
 *   6. 自定义下拉框 UI
 * ============================================================ */

"use strict";

/* ---------------- 常量 ---------------- */

const TASK_TYPES = {
  task2: ["双边讨论", "单边讨论", "问题措施", "复合问题"],
  task1: ["折线", "饼图", "柱状", "表格", "流程图", "地图", "混合图"],
};

const TASK2_TOPICS = ["教育", "科技", "社会", "政府", "媒体", "国际", "犯罪", "文化", "旅游", "环境", "健康", "工作"];
const SCORE_OPTIONS = ["", "4", "4.5", "5", "5.5", "6", "6.5", "7", "7.5", "8", "8.5", "9"];

const SCORE_DIMENSIONS = [
  { key: "tr", label: "TR", name: "任务完成度", tip: "Task Response" },
  { key: "cc", label: "CC", name: "连贯与衔接", tip: "Coherence & Cohesion" },
  { key: "lr", label: "LR", name: "词汇资源", tip: "Lexical Resource" },
  { key: "gra", label: "GRA", name: "语法广度与准确性", tip: "Grammatical Range & Accuracy" },
];

// 各维度 5-8 分的档位关键特征（用于评分下拉的提示）
const BAND_DESCRIPTORS = {
  tr: {
    "5": "回应部分任务，中心论点不够清晰，支持不足",
    "6": "回应任务所有部分，但部分观点展开不充分",
    "7": "回应任务全部要点，立场清晰，观点展开充分",
    "8": "充分回应，论点紧扣题目，展开与例证完整",
  },
  cc: {
    "5": "衔接不充分，段落划分不清晰，指代易混",
    "6": "衔接整体有效，偶尔重复或用词不够自然",
    "7": "逻辑清晰，段落组织合理，衔接自然",
    "8": "段落组织灵活，衔接流畅，信息布局巧妙",
  },
  lr: {
    "5": "词汇量有限，搭配与拼写错误较多",
    "6": "词汇量足够，部分用词不够精确地道",
    "7": "词汇丰富，能使用较不常见词，搭配自然",
    "8": "词汇运用广泛灵活，选词精准，风格自然",
  },
  gra: {
    "5": "句式较单调，语法错误影响理解",
    "6": "简单句与复杂句混合，错误偶发但不影响理解",
    "7": "句式多样，多数句子语法准确",
    "8": "语法结构多样且准确，仅个别口误级瑕疵",
  },
};
// 每个评分下拉对应的维度 key（总分下拉不显示描述）
const SCORE_SELECT_DIMENSION = {
  draftScoreTR: "tr", draftScoreCC: "cc", draftScoreLR: "lr", draftScoreGRA: "gra",
  modelScoreTR: "tr", modelScoreCC: "cc", modelScoreLR: "lr", modelScoreGRA: "gra",
};

const CORRECTION_KINDS = [
  { kind: "语法", color: "#f28d78" },
  { kind: "词汇", color: "#e8a62e" },
  { kind: "搭配", color: "#3fbf85" },
  { kind: "逻辑", color: "#5a9ff0" },
  { kind: "衔接", color: "#9b7be8" },
  { kind: "任务回应", color: "#ec7fb2" },
  { kind: "其他", color: "#9aa5b1" },
];

const BANK_SCHEMAS = {
  task2: {
    collocations: "固定搭配",
    synonyms: "同义替换",
    sentences: "句型",
    vocabulary: "陌生词",
    ideas: "主题论据",
    keyNotes: "重点摘记",
  },
  task1: {
    vocabulary: "陌生词",
    chartWords: "题型词汇",
    trendPhrases: "趋势表达",
    sentences: "句式",
    collocations: "固定搭配",
    keyNotes: "重点摘记",
  },
};

const HIGHLIGHTS = [
  ["#ffe998", "好表达 / 可复用"],
  ["#ffc9c1", "错误 / 待修改"],
  ["#b9dcff", "逻辑 / 结构"],
  ["#c7efd5", "搭配 / 句型"],
];
const HIGHLIGHT_COLOR_MIGRATIONS = {
  "#fff0a6": "#ffe998",
  "#ffd8d2": "#ffc9c1",
  "#d9ecff": "#b9dcff",
  "#dff5e8": "#c7efd5",
};

const THEMES = {
  ocean: { name: "海蓝", accent: "#2f6fa7", ink: "#1c2836", muted: "#5d6b7b", line: "#d5dde5", panel: "#ffffff", soft: "#eef3f7", bg: "#e9eef2", surface: "#fbfcfd", green: "#2e7a62", red: "#ad5149", amber: "#c18625" },
  forest: { name: "森林", accent: "#2f7a5f", ink: "#1d2b24", muted: "#5c6d63", line: "#d3e0da", panel: "#ffffff", soft: "#ecf4ef", bg: "#e7efe9", surface: "#fbfdfb", green: "#2e7a62", red: "#b05a50", amber: "#bd851f" },
  rose: { name: "蔷薇", accent: "#b45c4e", ink: "#33201d", muted: "#7a605c", line: "#e4d5d1", panel: "#ffffff", soft: "#f7efec", bg: "#f3e9e5", surface: "#fdfbfa", green: "#2f7a62", red: "#b44a3f", amber: "#c18625" },
  violet: { name: "紫罗兰", accent: "#6b4fa0", ink: "#241d33", muted: "#6b6079", line: "#ddd6e8", panel: "#ffffff", soft: "#f2eef8", bg: "#ede8f3", surface: "#fcfbfe", green: "#2f7a62", red: "#ad5149", amber: "#c18625" },
  amber: { name: "琥珀", accent: "#c07a1e", ink: "#2f2517", muted: "#776754", line: "#e5dcc9", panel: "#fffdf7", soft: "#f7f1e4", bg: "#f2ebdd", surface: "#fdfbf5", green: "#2f7a62", red: "#ad5149", amber: "#b96d16" },
  slate: { name: "石墨", accent: "#40546a", ink: "#202932", muted: "#5f6c78", line: "#d3dae1", panel: "#ffffff", soft: "#eef1f4", bg: "#e8ecef", surface: "#fafbfc", green: "#2f7a62", red: "#ad5149", amber: "#c18625" },
  midnight: { name: "深夜", dark: true, accent: "#7aa7d9", ink: "#e7ebf1", muted: "#94a0b0", line: "#2b3440", panel: "#1b212b", soft: "#242d39", bg: "#12161d", surface: "#181e27", green: "#6cc39f", red: "#e08d83", amber: "#e0b25c" },
};

const STORAGE_KEY = "ielts-writing-review-data-v4";
const LEGACY_KEYS = ["ielts-writing-review-v4", "ielts-writing-review-v3", "ielts-writing-review-v2", "ielts-writing-review-v1"];
const PREF_KEY = "ielts-writing-review-preferences-v2";
const DATA_VERSION = 4;
const SUMMARY_DEFAULT =
  "大作文：先判断题型，再决定段落任务。单边讨论要立场清晰，双边讨论要两边都回应，问题措施要原因和措施对应，复合问题要逐问回答。\n\n小作文：先写总览，再分组写细节。不要一上来堆数字，先看最高、最低、变化最大、趋势相反。\n\n考前提醒：少写空泛词，多写具体动作；注意 government / environment / convenient / comparison 这些易错拼写。";

const _isLocalSecure =
  typeof window !== "undefined" &&
  ["https:", "http:"].includes(window.location?.protocol) &&
  (window.location?.hostname === "localhost" || window.location?.hostname === "127.0.0.1" || window.location?.hostname === "::1" || window.location?.protocol === "https:");
const hasFSA =
  typeof window !== "undefined" &&
  _isLocalSecure &&
  "showOpenFilePicker" in window &&
  "showSaveFilePicker" in window &&
  "showDirectoryPicker" in window;

/* ---------------- 示例数据 ---------------- */

const demoEntries = [
  {
    id: "demo-task2",
    mode: "task2",
    title: "城市居民运动减少：原因与措施",
    essayType: "问题措施",
    topic: "健康",
    practiceDate: "2026-04-25",
    taskImage: "",
    prompt:
      "People are walking less than before. Why is this the case, and what measures can be taken to solve this problem?",
    draftHtml:
      "Nowadays, people walk less than before because they rely on cars and public transport too much.<br>Another reason is that many people have sedentary jobs and spend long hours in offices.<br><br>To solve this problem, governments should build safer walking paths and encourage people to walk one stop earlier. Companies can also remind employees to take active breaks during the working day.",
    modelHtml:
      "In many cities, walking has become a less common part of daily life, largely because modern transport has made short journeys effortless and office work has encouraged a sedentary routine.<br><br>A multi-pronged approach is therefore needed. Urban planners can create pedestrian-only zones and aesthetically pleasing walking paths, while employers can incentivize active breaks so that walking becomes a convenient habit again.",
    draftScore: "5.5",
    modelScore: "7",
    draftScores: { tr: "5", cc: "5.5", lr: "5.5", gra: "5" },
    modelScores: { tr: "7", cc: "7", lr: "7.5", gra: "7" },
    evaluation: [
      { title: "亮点", body: "用到了 sedentary jobs / long hours / one stop earlier 等具体表达，没有再像以前一样堆 there be 句型。段落意识比上次好，每个 point 后有一点展开。" },
      { title: "短板", body: "第二段 To solve this problem 后面的列举没有过渡，读起来像购物清单。rely on … too much 这种搭配可以更书面。没有总结句收尾。" },
      { title: "提升路径", body: "下一篇文章刻意练习：① 每个措施段用一句话总结；② 至少用 2 个非谓语做状语（而不是全用简单句开头）；③ 查一下 too much 在学术写作里的替换。" },
    ],
    bank: {
      collocations:
        "sedentary lifestyle 久坐的生活方式\ncity zoning 城市分区\nunderlying drivers 根本原因\na multi-pronged approach 多管齐下的方法\npedestrian-only zones 步行专区\nprioritise A over B\ndrive sb toward A rather than B\nincorporate ... into ...",
      synonyms:
        "health experts = health professionals\na discernible decline in = a noticeable decrease in\nmunicipal governments = public authorities",
      sentences:
        "This can be achieved by investing in + 名词\nA multi-pronged approach is needed to address this trend.",
      vocabulary: "incentivize 激励\ninfrastructural 基础设施的\naccessibility 可达性",
      ideas: "原因：久坐工作、汽车依赖、城市分区导致步行成本变高。\n解决：步行专区、安全道路、提前一站下车、公司健康激励。",
      keyNotes: "a multi-pronged approach：特别适合问题措施类作文，用在解决方案段开头。",
    },
    corrections: [
      {
        source: "rely on cars and public transport too much",
        fix: "modern transport has made short journeys effortless",
        reason: "too much 比较口语，范文表达更具体，也解释了为什么人们不走路。",
        comment: "可以记住 effortless 这个角度。",
        kind: "词汇",
      },
    ],
    stance: "核心观点：走路减少主要来自交通便利和久坐工作；解决方案要让步行重新变得安全、方便、有激励。",
    arguments:
      "原因：\n1. 个人：工作久坐，通勤依赖汽车或公共交通。\n2. 城市：城市分区让居住、工作、消费地点相隔较远，步行成本变高。\n\n解决：\n1. 政府/urban planners：建安全步道、步行专区、改善空气与交通安全。\n2. 公司/学校：鼓励走路休息、健康打卡。\n3. 个人：提前一站下车，把步行融入日常。",
  },
  {
    id: "demo-task1",
    mode: "task1",
    title: "能源使用变化折线图",
    essayType: "折线",
    topic: "",
    practiceDate: "2026-04-22",
    taskImage: "",
    prompt:
      "The graph below shows changes in the consumption of three energy sources in a country from 1990 to 2020.",
    draftHtml:
      "The line graph shows the changes of three energy sources from 1990 to 2020. Overall, coal decreased while renewable energy increased.",
    modelHtml:
      "The line graph compares the consumption of three energy sources in a country between 1990 and 2020. Overall, coal use declined steadily, whereas renewable energy experienced a marked rise.",
    draftScore: "5",
    modelScore: "7",
    draftScores: { tr: "5", cc: "5", lr: "5", gra: "5" },
    modelScores: { tr: "7", cc: "7", lr: "7", gra: "7" },
    evaluation: [
      { title: "亮点", body: "Overall 句给出了主要趋势，没有堆数字，符合 Task 1 的概述要求。基本结构清楚。" },
      { title: "短板", body: "expression 重复（two shows / two changes），没有具体数据支撑。线条名称和趋势表达不够多样化。" },
      { title: "提升路径", body: "下一次练同一类型图时，要求在细节段写出至少 3 个具体数据点，同时练习 while/whereas/in contrast 三种对比句式。" },
    ],
    bank: {
      collocations: "a marked rise 明显上升\na steady decline 稳定下降\nenergy consumption 能源消耗\nreach a peak 达到峰值",
      chartWords: "show = compare / illustrate / present\nincrease = rise / grow / climb\ndecrease = decline / fall / drop",
      trendPhrases: "experience a rise\nwitness a decline\nreach a peak\nremain stable",
      sentences: "Overall, X declined steadily, whereas Y experienced a marked rise.\nThe figure for X stood at ... before falling to ...",
      vocabulary: "whereas 然而\nmarked 明显的",
      ideas: "Task 1 总览：coal 下降，renewables 上升，gas 相对稳定。",
      keyNotes: "Overall 句要优先写主趋势，不要堆具体数字。",
    },
    corrections: [
      {
        source: "shows the changes of three energy sources",
        fix: "compares the consumption of three energy sources",
        reason: "Task 1 常用 compare / illustrate；consumption 比 changes 更准确。",
        comment: "",
        kind: "词汇",
      },
    ],
    stance: "Task 1 不写观点，重点是总览趋势：谁上升、谁下降、谁最稳定。",
    arguments: "总览：coal 下降，renewables 上升，gas 相对稳定。\n细节段 1：描述 coal 和 gas。\n细节段 2：描述 renewables 的增长与最终位置。",
  },
];

/* ---------------- 状态 ---------------- */

const CORRECTION_FILTER_DEFAULT = Object.fromEntries(CORRECTION_KINDS.map((c) => [c.kind, true]));

const state = {
  entries: [],
  materials: [],
  migrationReport: null,
  preferenceExtras: {},
  legacyFileName: "",
  currentId: "",
  mode: "task2",
  libraryBankTab: "expression",
  libraryPage: 1,
  bankTab: "expression",
  selectedEditor: null,
  selectedText: "",
  highlightTarget: null,
  highlightLabels: Object.fromEntries(HIGHLIGHTS),
  bankLabels: clone(BANK_SCHEMAS),
  examSummary: SUMMARY_DEFAULT,
  editingSummary: false,
  theme: "ocean",
  fontScale: 1,
  correctionFilter: { ...CORRECTION_FILTER_DEFAULT },
  // —— 文件同步 ——
  fileHandle: null,
  fileName: "",
  pendingFileName: "",
  autoSave: false,
  fileLastSaved: "",
  // 绑定文件时记录的磁盘文件最后修改时间，用于写入前冲突检测
  fileLastModified: null,
};

/* ---------------- DOM 引用 ---------------- */

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const els = {
  appShell: $("#appShell"),
  welcomeView: $("#welcomeView"),
  libraryView: $("#libraryView"),
  detailView: $("#detailView"),
  metricGrid: $("#metricGrid"),
  entryList: $("#entryList"),
  entrySearch: $("#entrySearch"),
  typeFilter: $("#typeFilter"),
  topicFilter: $("#topicFilter"),
  topicFilterField: $("#topicFilterField"),
  promptCard: $("#promptCard"),
  essayType: $("#essayType"),
  topicSelect: $("#topicSelect"),
  topicField: $("#topicField"),
  entryModeLabel: $("#entryModeLabel"),
  entryTitle: $("#entryTitle"),
  promptText: $("#promptText"),
  practiceDate: $("#practiceDate"),
  entrySource: $("#entrySource"),
  taskImageField: $("#taskImageField"),
  taskImageInput: $("#taskImageInput"),
  taskImagePreview: $("#taskImagePreview"),
  removeTaskImageBtn: $("#removeTaskImageBtn"),
  imageModal: $("#imageModal"),
  imageModalImg: $("#imageModalImg"),
  imageModalClose: $("#imageModalClose"),
  draftEditor: $("#draftEditor"),
  modelEditor: $("#modelEditor"),
  draftScore: $("#draftScore"),
  modelScore: $("#modelScore"),
  draftScoreTR: $("#draftScoreTR"),
  draftScoreCC: $("#draftScoreCC"),
  draftScoreLR: $("#draftScoreLR"),
  draftScoreGRA: $("#draftScoreGRA"),
  draftReasonTR: $("#draftReasonTR"),
  draftReasonCC: $("#draftReasonCC"),
  draftReasonLR: $("#draftReasonLR"),
  draftReasonGRA: $("#draftReasonGRA"),
  modelScoreTR: $("#modelScoreTR"),
  modelScoreCC: $("#modelScoreCC"),
  modelScoreLR: $("#modelScoreLR"),
  modelScoreGRA: $("#modelScoreGRA"),
  draftScoreAvg: $("#draftScoreAvg"),
  modelScoreAvg: $("#modelScoreAvg"),
  draftStats: $("#draftStats"),
  modelStats: $("#modelStats"),
  thinkingText: $("#thinkingText"),
  correctionList: $("#correctionList"),
  correctionFilterBar: $("#correctionFilterBar"),
  correctionTemplate: $("#correctionTemplate"),
  evaluationList: $("#evaluationList"),
  addEvalSectionBtn: $("#addEvalSectionBtn"),
  evalSectionTemplate: $("#evalSectionTemplate"),
  selectionToolbar: $("#selectionToolbar"),
  toolbarCorrectionGroup: $("#toolbarCorrectionGroup"),
  toolbarBankGroup: $("#toolbarBankGroup"),
  highlightToolbar: $("#highlightToolbar"),
  clearHighlightBtn: $("#clearHighlightBtn"),
  highlightLegend: $("#highlightLegend"),
  bankSubmenu: $("#bankSubmenu"),
  detailBankTabs: $("#detailBankTabs"),
  summaryDisplay: $("#summaryDisplay"),
  summaryEditor: $("#summaryEditor"),
  editSummaryBtn: $("#editSummaryBtn"),
  saveSummaryBtn: $("#saveSummaryBtn"),
  openLibraryBtn: $("#openLibraryBtn"),
  libraryHomeBtn: $("#libraryHomeBtn"),
  libraryBankTabs: $("#libraryBankTabs"),
  libraryContent: $("#libraryContent"),
  libraryPagination: $("#libraryPagination"),
  exportEntryBtn: $("#exportEntryBtn"),
  importEntryBtn: $("#importEntryBtn"),
  clearReviewBtn: $("#clearReviewBtn"),
  importModal: $("#importModal"),
  importText: $("#importText"),
  importModalClose: $("#importModalClose"),
  importCancelBtn: $("#importCancelBtn"),
  importConfirmBtn: $("#importConfirmBtn"),
  typingBtn: $("#typingBtn"),
  typingModal: $("#typingModal"),
  typingModalClose: $("#typingModalClose"),
  typingEntrySelect: $("#typingEntrySelect"),
  typingTarget: $("#typingTarget"),
  typingInput: $("#typingInput"),
  typingRestartBtn: $("#typingRestartBtn"),
  typingProgress: $("#typingProgress"),
  typingAccuracy: $("#typingAccuracy"),
  typingTime: $("#typingTime"),
  typingSpeed: $("#typingSpeed"),
  syncStatus: $("#syncStatus"),
  syncBadge: $("#syncBadge"),
  openFileBtn: $("#openFileBtn"),
  createFileBtn: $("#createFileBtn"),
  saveFileBtn: $("#saveFileBtn"),
  autoSaveToggle: $("#autoSaveToggle"),
  themeSwatches: $("#themeSwatches"),
  themeToggleBtn: $("#themeToggleBtn"),
  themePopover: $("#themePopover"),
  fontSizeBtn: $("#fontSizeBtn"),
  fontPopover: $("#fontPopover"),
  fontSizeOptions: $("#fontSizeOptions"),
  fileOpenInput: $("#fileOpenInput"),
};

/* ---------------- 基础工具 ---------------- */

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function wordCount(text) {
  const words = text.trim().match(/[A-Za-z]+(?:[-'][A-Za-z]+)?|\d+(?:\.\d+)?/g);
  return words ? words.length : 0;
}

function textToHtml(text) {
  return escapeHtml(text).replace(/\n/g, "<br>");
}

/* 普通文本 → 富文本 HTML；已是 HTML 的内容原样使用（兼容旧纯文本数据） */
function toRichHtml(value) {
  const text = String(value || "");
  return /<[a-zA-Z]/.test(text) ? text : textToHtml(text);
}

function getDateTime(date) {
  const time = new Date(date).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function blend(hex, towardHex, ratio) {
  const a = hexToRgb(hex);
  const b = hexToRgb(towardHex);
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * ratio));
  return `rgb(${c.join(", ")})`;
}

function hexToRgba(hex, alpha) {
  return `rgba(${hexToRgb(hex).join(", ")}, ${alpha})`;
}

/* ---------------- Toast 提示 ---------------- */

function showToast(message, type = "ok") {
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  toast.setAttribute("role", type === "error" ? "alert" : "status");
  (document.querySelector("dialog[open]") || document.body).appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("show"));
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 260);
  }, 2600);
}

/* ---------------- 字号调整 ---------------- */

const FONT_SCALES = [
  { label: "小", value: 0.9 },
  { label: "标准", value: 1 },
  { label: "大", value: 1.1 },
  { label: "特大", value: 1.25 },
];

function applyFontScale(scale) {
  document.documentElement.style.fontSize = `${100 * scale}%`;
}

function renderFontSizeOptions() {
  els.fontSizeOptions.innerHTML = FONT_SCALES.map(
    (opt) =>
      `<button type="button" class="font-size-option ${state.fontScale === opt.value ? "active" : ""}" data-font-scale="${opt.value}">${opt.label}</button>`,
  ).join("");
}

function openFontPopover() {
  const btn = els.fontSizeBtn.getBoundingClientRect();
  const pop = els.fontPopover;
  pop.classList.remove("hidden");
  requestAnimationFrame(() => {
    const left = Math.max(8, Math.min(btn.left, window.innerWidth - pop.offsetWidth - 8));
    const top = btn.bottom + 6;
    pop.style.left = `${left}px`;
    if (top + pop.offsetHeight > window.innerHeight - 8) {
      pop.style.top = `${Math.max(8, btn.top - pop.offsetHeight - 6)}px`;
      pop.classList.add("flip");
    } else {
      pop.style.top = `${top}px`;
      pop.classList.remove("flip");
    }
  });
}

function closeFontPopover() {
  els.fontPopover.classList.add("hidden");
}

/* ---------------- 主题 ---------------- */

function applyTheme(name) {
  const theme = THEMES[name] || THEMES.ocean;
  const root = document.documentElement;
  root.dataset.theme = name;
  root.classList.toggle("dark", Boolean(theme.dark));
  const set = (key, value) => root.style.setProperty(`--${key}`, value);
  set("accent", theme.accent);
  set("green", theme.green);
  set("red", theme.red);
  set("amber", theme.amber);
  set("ink", theme.ink);
  set("muted", theme.muted);
  set("line", theme.line);
  set("panel", theme.panel);
  set("soft", theme.soft);
  set("bg", theme.bg);
  set("surface", theme.surface);
  set("accent-hover", blend(theme.accent, theme.dark ? "#ffffff" : "#000000", 0.12));
  state.theme = name;
  renderThemeSwatches();
}

function renderThemeSwatches() {
  els.themeSwatches.innerHTML = Object.entries(THEMES)
    .map(
      ([key, theme]) => `
      <button
        class="theme-swatch ${key === state.theme ? "active" : ""}"
        data-theme-key="${key}"
        type="button"
        title="${theme.name}${theme.dark ? "（深色）" : ""}"
        style="--swatch:${theme.accent}"
      >
        <span class="theme-swatch-dot"></span>
        <span class="theme-swatch-name">${theme.name}</span>
      </button>`,
    )
    .join("");
  els.themeToggleBtn.style.color = THEMES[state.theme]?.accent || "";
}

/* ============================================================
 * 自定义下拉框（替代原生 select，优化 UI）
 * 保留原生 select 作为值容器，外部代码读/写 .value 仍有效。
 * ============================================================ */

const activeSelects = new Set();

class CustomSelect {
  constructor(select) {
    this.select = select;
    this.panel = null;
    this.activeIndex = -1;

    const wrapper = document.createElement("div");
    wrapper.className = "dd";
    wrapper.innerHTML = `
      <button type="button" class="dd-trigger" aria-haspopup="listbox" aria-expanded="false">
        <span class="dd-label"></span>
        <span class="dd-arrow" aria-hidden="true"></span>
      </button>`;
    this.wrapper = wrapper;
    this.trigger = wrapper.querySelector(".dd-trigger");
    this.label = wrapper.querySelector(".dd-label");

    select.classList.add("native-select");
    select.setAttribute("tabindex", "-1");
    select.parentNode.insertBefore(wrapper, select);
    wrapper.appendChild(select);

    select.__dd = this;
    activeSelects.add(this);
    select.addEventListener("change", () => this.sync());
    this.bindTrigger();
    this.sync();
  }

  optionList() {
    return [...this.select.options];
  }

  sync() {
    const index = this.select.selectedIndex;
    const option = this.select.options[index];
    const text = option ? option.textContent.trim() : "";
    this.label.textContent = text;
    this.label.title = text;
    this.trigger.disabled = this.select.disabled;
    const name = this.select.getAttribute("aria-label") ||
      this.select.closest("label")?.querySelector(":scope > span")?.textContent.trim() || this.select.title || "";
    this.trigger.setAttribute("aria-label", name ? `${name}：${text}` : text);
    if (this.panel && this.panel.isConnected) this.close();
  }

  buildPanel() {
    const panel = document.createElement("div");
    panel.className = "dd-panel";
    panel.setAttribute("role", "listbox");
    panel.setAttribute("aria-label", this.trigger.getAttribute("aria-label") || "选项");
    panel.tabIndex = -1;

    [...this.select.options].forEach((option, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `dd-option${i === this.select.selectedIndex ? " active" : ""}`;
      button.dataset.index = String(i);
      button.setAttribute("role", "option");
      button.setAttribute("aria-selected", String(i === this.select.selectedIndex));
      button.tabIndex = -1;
      button.disabled = option.disabled;
      button.id = `dd-option-${this.select.id || "dynamic"}-${i}`;
      const text = option.textContent.trim();
      const desc = option.dataset?.desc || "";
      button.innerHTML = `<span class="dd-option-copy"><span class="dd-option-text"></span>${desc ? `<em class="dd-option-desc"></em>` : ""}</span><span class="dd-check" aria-hidden="true">✓</span>`;
      button.querySelector(".dd-option-text").textContent = text;
      if (desc) button.querySelector(".dd-option-desc").textContent = desc;
      button.addEventListener("click", () => this.choose(i));
      button.addEventListener("mouseenter", () => {
        this.activeIndex = i;
        this.highlight();
      });
      panel.appendChild(button);
    });

    panel.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        this.close();
        this.trigger.focus();
      } else if (event.key === "Tab") {
        this.close();
        this.trigger.focus();
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        this.activeIndex = event.key === "Home" ? 0 : this.select.options.length - 1;
        this.highlight();
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        this.move(1);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        this.move(-1);
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (this.activeIndex >= 0) this.choose(this.activeIndex);
      }
    });

    this.panel = panel;
  }

  open() {
    if (this.select.disabled || (this.panel && this.panel.isConnected)) return;
    activeSelects.forEach((select) => {
      if (select !== this) select.close();
    });
    this.buildPanel();
    (this.wrapper.closest("dialog[open]") || document.body).appendChild(this.panel);
    this.wrapper.classList.add("open");
    this.trigger.setAttribute("aria-expanded", "true");
    this.positionPanel();
    this.activeIndex = this.select.selectedIndex >= 0 ? this.select.selectedIndex : 0;
    this.highlight();
    this.panel.focus({ preventScroll: true });
  }

  positionPanel() {
    const rect = this.trigger.getBoundingClientRect();
    const panel = this.panel;
    panel.style.minWidth = `${Math.min(rect.width, window.innerWidth - 16)}px`;
    panel.style.width = "max-content";
    panel.style.maxWidth = `${Math.min(360, window.innerWidth - 16)}px`;
    const maxLeft = Math.max(8, Math.min(rect.left, window.innerWidth - panel.offsetWidth - 8));
    panel.style.left = `${maxLeft}px`;
    const below = window.innerHeight - rect.bottom - 12;
    const above = rect.top - 12;
    const flip = below < Math.min(280, panel.scrollHeight) && above > below;
    panel.style.maxHeight = `${Math.max(40, Math.min(320, flip ? above : below))}px`;
    const height = panel.offsetHeight;
    const top = rect.bottom + 4;
    if (flip) {
      panel.style.top = `${Math.max(8, rect.top - height - 4)}px`;
      panel.classList.add("flip");
    } else {
      panel.style.top = `${top}px`;
      panel.classList.remove("flip");
    }
  }

  highlight() {
    if (!this.panel) return;
    const options = this.panel.querySelectorAll(".dd-option");
    options.forEach((button, i) => button.classList.toggle("hover", i === this.activeIndex));
    if (options[this.activeIndex]) this.panel.setAttribute("aria-activedescendant", options[this.activeIndex].id);
    options[this.activeIndex]?.scrollIntoView({ block: "nearest" });
  }

  move(delta) {
    const count = this.select.options.length;
    if (!count) return;
    if (this.activeIndex < 0) this.activeIndex = this.select.selectedIndex >= 0 ? this.select.selectedIndex : 0;
    this.activeIndex = (this.activeIndex + delta + count) % count;
    this.highlight();
  }

  choose(index) {
    const option = this.select.options[index];
    if (!option || option.disabled) return;
    this.close();
    if (this.select.value !== option.value) {
      this.select.value = option.value;
      this.select.dispatchEvent(new Event("change", { bubbles: true }));
    }
    this.sync();
    if (this.trigger.isConnected) this.trigger.focus({ preventScroll: true });
  }

  close() {
    if (this.panel) {
      this.panel.remove();
      this.panel = null;
    }
    this.wrapper.classList.remove("open");
    this.trigger.setAttribute("aria-expanded", "false");
  }

  bindTrigger() {
    this.trigger.addEventListener("click", () => {
      if (this.panel && this.panel.isConnected) this.close();
      else this.open();
    });
    this.trigger.addEventListener("keydown", (event) => {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        this.open();
        if (event.key === "ArrowDown") this.move(1);
        if (event.key === "ArrowUp") this.move(-1);
      }
    });
  }
}

function enhanceSelect(select) {
  if (!select || select.__dd) return;
  // eslint-disable-next-line no-new
  new CustomSelect(select);
}

function pruneInactiveSelects() {
  for (const widget of [...activeSelects]) {
    if (!widget.select.isConnected) {
      widget.close();
      activeSelects.delete(widget);
    }
  }
}

function closeAllSelects() {
  pruneInactiveSelects();
  activeSelects.forEach((widget) => widget.close());
}

function syncAllSelects() {
  pruneInactiveSelects();
  activeSelects.forEach((widget) => widget.sync());
}

/* ============================================================
 * 数据加载 / 规范化 / 持久化
 * ============================================================ */

function normalizeScore(score) {
  const value = String(score ?? "").trim();
  if (SCORE_OPTIONS.includes(value)) return value;
  // 兼容 "6.0" "6.00" 等写法：转成最接近的 0.5 分档
  const num = Number(value);
  if (!Number.isNaN(num) && num >= 4 && num <= 9) {
    const rounded = Math.round(num * 2) / 2;
    if (SCORE_OPTIONS.includes(rounded.toFixed(1))) return rounded.toFixed(1);
    if (SCORE_OPTIONS.includes(String(rounded))) return String(rounded);
  }
  return "";
}

function normalizeDimScores(scores = {}) {
  return {
    tr: normalizeScore(scores.tr),
    cc: normalizeScore(scores.cc),
    lr: normalizeScore(scores.lr),
    gra: normalizeScore(scores.gra),
  };
}

function normalizeDimReasons(reasons = {}) {
  return {
    tr: String(reasons.tr || ""),
    cc: String(reasons.cc || ""),
    lr: String(reasons.lr || ""),
    gra: String(reasons.gra || ""),
  };
}

function normalizeEvaluation(entry) {
  if (Array.isArray(entry.evaluation) && entry.evaluation.length > 0) {
    return entry.evaluation.filter((s) => s.title || s.body);
  }
  // 旧文章没有 evaluation → 自动给默认三段
  return [
    { title: "亮点", body: "" },
    { title: "短板", body: "" },
    { title: "提升路径", body: "" },
  ];
}

function normalizeEssayType(mode, type) {
  const options = TASK_TYPES[mode] || TASK_TYPES.task2;
  if (options.includes(type)) return type;
  if (["问题解决", "报告类"].includes(type)) return "问题措施";
  if (["观点类", "是否同意", "优缺点"].includes(type)) return "单边讨论";
  if (type === "折线图") return "折线";
  if (type === "柱状图") return "柱状";
  return options[0];
}

function inferTopic(tags = "") {
  return TASK2_TOPICS.find((topic) => tags.includes(topic)) || "";
}

function normalizeCorrection(correction) {
  const reason = correction.reason || "";
  const comment = correction.comment || "";
  // 原因与提升说明合并进"批注"一个字段
  const mergedComment = [reason, comment].filter(Boolean).join(comment && reason ? "\n" : "");
  const kind = CORRECTION_KINDS.some((c) => c.kind === correction.kind) ? correction.kind : "语法";
  return {
    source: correction.source || "",
    fix: correction.fix || "",
    comment: mergedComment,
    kind,
  };
}

function normalizeEntry(entry) {
  const inferredTopic = entry.topic || inferTopic(entry.tags);
  const entryWithoutMeaning = { ...entry };
  delete entryWithoutMeaning.meaning;
  return {
    ...entryWithoutMeaning,
    essayType: normalizeEssayType(entry.mode, entry.essayType),
    topic: entry.mode === "task2" ? inferredTopic || TASK2_TOPICS[0] : "",
    practiceDate: entry.practiceDate || "",
    source: entry.source || "",
    taskImage: entry.taskImage || "",
    prompt: entry.prompt || "",
    draftHtml: cleanEditorHtml(entry.draftHtml || textToHtml(entry.draft || "")),
    modelHtml: cleanEditorHtml(entry.modelHtml || textToHtml(entry.model || "")),
    draftScore: normalizeScore(entry.draftScore),
    modelScore: normalizeScore(entry.modelScore),
    draftScores: normalizeDimScores(entry.draftScores),
    modelScores: normalizeDimScores(entry.modelScores),
    draftReasons: normalizeDimReasons(entry.draftReasons),
    bank: {
      collocations: "",
      synonyms: "",
      sentences: "",
      vocabulary: "",
      ideas: "",
      keyNotes: "",
      chartWords: "",
      trendPhrases: "",
      ...(entry.bank || {}),
    },
    corrections: (entry.corrections || []).map(normalizeCorrection),
    evaluation: normalizeEvaluation(entry),
    // 思路单字段：优先保留已有内容；仅旧数据（无 thinking）时合并整体思路/论点与论据
    thinking: entry.thinking || [entry.stance, entry.arguments].filter(Boolean).join("\n\n"),
  };
}

function mergeHighlightLabels(labels = {}) {
  const merged = { ...Object.fromEntries(HIGHLIGHTS) };
  Object.entries(labels || {}).forEach(([color, label]) => {
    merged[HIGHLIGHT_COLOR_MIGRATIONS[color] || color] = label;
  });
  return merged;
}

function mergeBankLabels(labels = {}) {
  return {
    task2: { ...BANK_SCHEMAS.task2, ...(labels.task2 || {}) },
    task1: { ...BANK_SCHEMAS.task1, ...(labels.task1 || {}) },
  };
}

function buildPreferences() {
  return {
    ...state.preferenceExtras,
    highlightLabels: { ...state.highlightLabels },
    bankLabels: clone(state.bankLabels),
    examSummary: state.examSummary,
    theme: state.theme,
    fontScale: state.fontScale,
    correctionFilter: { ...state.correctionFilter },
    file: { ...state.preferenceExtras.file, name: state.fileName, autoSave: state.autoSave },
  };
}

function buildDataFile() {
  return {
    app: "ielts-writing-review",
    version: DATA_VERSION,
    kind: "data",
    exportedAt: new Date().toISOString(),
    entries: state.entries,
    materials: state.materials,
    preferences: buildPreferences(),
    ...(state.migrationReport && { migrationReport: state.migrationReport }),
  };
}

function migrateData(data) {
  const version = Number(data?.version ?? 0);
  if (data?.app && data.app !== "ielts-writing-review") throw new Error("不是 IELTS Writing Review 数据");
  if (!Number.isInteger(version) || version < 0 || version > DATA_VERSION) throw new Error("不支持的 JSON 版本");
  if (version === DATA_VERSION) return readV4Data(data);
  if (version === 3) return migrateV3ToV4(data);
  const entries = Array.isArray(data) ? data : data?.entries;
  if (!Array.isArray(entries)) throw new Error("缺少作文记录");
  return migrateV3ToV4({
    entries: entries.map((entry, index) => normalizeEntry({ ...entry, id: entry.id || `legacy-entry-${index + 1}` })),
    preferences: data?.preferences,
  });
}

function setLoadedData(data) {
  state.entries = data.entries;
  state.materials = data.materials;
  state.migrationReport = data.migrationReport || null;
  mergePreferences(data.preferences);
  state.currentId = "";
  state.mode = data.entries.length && data.entries.every(({ mode }) => mode === "task1") ? "task1" : "task2";
  state.bankTab = "expression";
  state.libraryBankTab = "expression";
  state.libraryPage = 1;
  clearEntryFilters();
  for (const id of libraryFilterIds) {
    const field = document.getElementById(id);
    if (field.type === "checkbox") field.checked = false;
    else field.value = "";
  }
}

function migrationSummary(data) {
  const report = data.migrationReport;
  if (!report) return "";
  const warnings = report.issues?.length || 0;
  const detail = warnings ? ` · ${warnings} 个迁移提示，详见导出 JSON 的 migrationReport` : "";
  return ` · v4 迁移 ${report.migratedBlocks} 个素材块 / ${report.materialsCreated} 条${detail}`;
}

function loadPreferences() {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (!raw) return;
    const prefs = JSON.parse(raw);
    mergePreferences(prefs);
    state.fileName = prefs.file?.name || "";
    state.autoSave = prefs.file?.autoSave ?? false;
  } catch {
    /* 偏好损坏时忽略，使用默认值 */
  }
}

function loadLocalEntries() {
  for (const key of [STORAGE_KEY, ...LEGACY_KEYS]) {
    const stored = localStorage.getItem(key);
    if (!stored) continue;
    try {
      setLoadedData(parseDataText(stored));
      persist({ skipFile: true });
      return;
    } catch (error) {
      console.warn("无法读取本地记录", error);
    }
  }
  setLoadedData(migrateData(clone(demoEntries)));
  persist({ skipFile: true });
}

let persistTimer = null;
function flushPersist() {
  persistTimer = null;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(buildDataFile()));
    localStorage.setItem(PREF_KEY, JSON.stringify(buildPreferences()));
  } catch (error) {
    console.warn("localStorage 写入失败", error);
  }
}

function persist({ skipFile = false } = {}) {
  if (!skipFile && state.fileHandle && state.autoSave) scheduleFileSave();
  // localStorage 写入防抖：连续输入只写一次，页面关闭前强制落盘
  clearTimeout(persistTimer);
  persistTimer = setTimeout(flushPersist, 400);
}

function makeEmptyEntry(mode = state.mode) {
  return {
    id: `entry-${crypto.randomUUID?.() || Date.now()}`,
    mode,
    title: mode === "task2" ? "新的大作文复盘" : "新的小作文复盘",
    essayType: TASK_TYPES[mode][0],
    topic: mode === "task2" ? TASK2_TOPICS[0] : "",
    practiceDate: new Date().toISOString().slice(0, 10),
    source: "",
    taskImage: "",
    prompt: "",
    draftHtml: "",
    modelHtml: "",
    draftScore: "",
    modelScore: "",
    draftScores: {},
    modelScores: {},
    draftReasons: {},
    legacyBank: {},
    materialIds: [],
    corrections: [],
    evaluation: [
      { title: "亮点", body: "" },
      { title: "短板", body: "" },
      { title: "提升路径", body: "" },
    ],
    thinking: "",
  };
}

function currentEntry() {
  return state.entries.find((entry) => entry.id === state.currentId);
}

/* ============================================================
 * JSON 文件同步（坚果云跨设备）
 * ============================================================ */

function openHandleDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("iwr-file-handles", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("handles");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function requestToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transactionDone(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = resolve;
    transaction.onerror = reject;
    transaction.onabort = reject;
  });
}

async function storeFileHandle(handle) {
  try {
    const db = await openHandleDB();
    const transaction = db.transaction("handles", "readwrite");
    const store = transaction.objectStore("handles");
    if (handle) store.put(handle, "main");
    else store.delete("main");
    await transactionDone(transaction);
  } catch (error) {
    console.warn("无法保存文件句柄", error);
  }
}

async function getStoredFileHandle() {
  try {
    const db = await openHandleDB();
    const transaction = db.transaction("handles", "readonly");
    return await requestToPromise(transaction.objectStore("handles").get("main"));
  } catch {
    return null;
  }
}

function mergePreferences(prefs = {}) {
  state.preferenceExtras = { ...state.preferenceExtras, ...prefs };
  if (prefs.highlightLabels) state.highlightLabels = mergeHighlightLabels(prefs.highlightLabels);
  if (prefs.bankLabels) state.bankLabels = mergeBankLabels(prefs.bankLabels);
  if (typeof prefs.examSummary === "string") state.examSummary = prefs.examSummary;
  if (THEMES[prefs.theme]) state.theme = prefs.theme;
  if (prefs.correctionFilter) state.correctionFilter = { ...CORRECTION_FILTER_DEFAULT, ...prefs.correctionFilter };
}

function parseDataText(text) {
  return migrateData(JSON.parse(text));
}

async function adoptFile(handle, text, autoSave = false, nameOverride = "", lastModified = null, restoring = false) {
  try {
    const raw = JSON.parse(text);
    const data = migrateData(raw);
    const legacy = Number(raw.version) !== DATA_VERSION;
    const sourceName = nameOverride || handle?.name || "已选择的文件";
    if (legacy) handle = null;
    setLoadedData(data);
    state.fileHandle = handle || null;
    state.fileLastModified = handle ? lastModified : null;
    state.fileName = handle?.name || "";
    state.legacyFileName = legacy ? sourceName : "";
    state.fileLastSaved = "";
    state.autoSave = Boolean(handle && autoSave);
    state.pendingFileName = "";
    clearTimeout(saveTimer);
    flushPersist();
    await storeFileHandle(handle);
    applyTheme(state.theme);
    applyFontScale(state.fontScale);
    renderAll();
    renderSyncStatus();
    if (!restoring) {
      showToast(`已加载「${sourceName}」· ${$("#dataRecordCount").textContent}${legacy ? migrationSummary(data) : ""}`);
    }
    return true;
  } catch (error) {
    showToast(`读取文件失败：${error.message}`, "error");
    return false;
  }
}

async function bindDataFile() {
  if (state.entries.length) {
    const proceed = window.confirm(
      `当前浏览器里已有 ${state.entries.length} 篇记录。\n\n打开文件后，数据会切换到所选文件中的内容（本地现有记录会被覆盖，可先点「导出备份」留存）。\n\n确定继续吗？`,
    );
    if (!proceed) return;
  }
  if (hasFSA) {
    let handle;
    try {
      const picks = await window.showOpenFilePicker({
        types: [{ description: "JSON 数据文件", accept: { "application/json": [".json"] } }],
        multiple: false,
      });
      handle = picks[0];
    } catch (error) {
      if (error?.name !== "AbortError") showToast(`打开失败：${error.message}`, "error");
      return;
    }
    const file = await handle.getFile();
    const text = await file.text();
    await adoptFile(handle, text, false, "", file.lastModified);
    return;
  }
  // 回退：文件选择器（无法自动写回，只能手动保存）
  els.fileOpenInput.value = "";
  els.fileOpenInput.click();
}

// 坚果云目录里没有现成文件时：让用户选定文件夹，应用自动在里面创建并绑定
async function createDataFile() {
  if (hasFSA) {
    let dirHandle;
    try {
      dirHandle = await window.showDirectoryPicker({ mode: "readwrite" });
    } catch (error) {
      if (error?.name !== "AbortError") showToast(`选择目录失败：${error.message}`, "error");
      return;
    }
    const permission = await dirHandle.queryPermission({ mode: "readwrite" });
    if (permission !== "granted") {
      const granted = await dirHandle.requestPermission({ mode: "readwrite" });
      if (granted !== "granted") {
        showToast("没有写入权限，无法在该目录创建文件", "error");
        return;
      }
    }
    const fileName = "ielts-writing-review-data.v4.json";
    // 新建使用独立文件名，已有文件可通过「打开/绑定文件」选择。
    let exists = true;
    try {
      await dirHandle.getFileHandle(fileName, { create: false });
    } catch {
      exists = false;
    }
    if (exists) {
      showToast(`该目录已有「${fileName}」，请选择其他目录或打开现有文件`, "error");
      return;
    }
    let fileHandle;
    let createdFile;
    try {
      fileHandle = await dirHandle.getFileHandle(fileName, { create: true });
      createdFile = await fileHandle.getFile();
      if (createdFile.size) {
        showToast(`该目录已有「${fileName}」，请直接打开现有文件`, "error");
        return;
      }
    } catch (error) {
      showToast(`创建文件失败：${error.message}`, "error");
      return;
    }
    // 用当前数据初始化新文件，之后自动保存
    state.fileHandle = fileHandle;
    state.fileLastModified = createdFile.lastModified;
    state.fileName = fileName;
    state.legacyFileName = "";
    state.autoSave = false;
    state.pendingFileName = "";
    clearTimeout(saveTimer);
    await storeFileHandle(fileHandle);
    const ok = await writeToFile();
    if (ok) {
      renderSyncStatus();
      showToast(`已在所选目录创建并绑定「${fileName}」，点「保存到文件」手动同步`);
    }
    return;
  }
  // 无 FSA：无法直接写入指定目录，导出数据文件后手动放入坚果云目录
  downloadDataFile();
  showToast(`已导出数据文件。${fsaReason()} 请把它放到坚果云目录，再点「打开/绑定文件」选择它。`, "error");
}

let fileWriteChain = Promise.resolve();

function writeToFile() {
  // 串行化写入，避免连续自动保存时并发写同一文件
  fileWriteChain = fileWriteChain.then(performWriteToFile).catch(() => {});
  return fileWriteChain;
}

async function performWriteToFile() {
  if (!state.fileHandle) return false;
  const handle = state.fileHandle;
  try {
    const permission = await handle.queryPermission({ mode: "readwrite" });
    if (permission !== "granted") {
      const requested = await handle.requestPermission({ mode: "readwrite" });
      if (requested !== "granted") {
        showToast("没有写入权限，请重新绑定文件", "error");
        return false;
      }
    }
    // 冲突检测：文件自绑定以来被其他设备/程序改过 → 提示是否覆盖
    if (handle !== state.fileHandle) return false;
    const diskFile = await handle.getFile();
    if (diskFile.size && Number(JSON.parse(await diskFile.text()).version) !== DATA_VERSION) {
      showToast("旧版本文件仅供读取，请另存 v4 文件", "error");
      return false;
    }
    if (state.fileLastModified != null) {
      if (diskFile.lastModified !== state.fileLastModified) {
        const overwrite = window.confirm(
          `文件「${state.fileName}」自加载后已被其他设备或程序修改过。\n继续保存会覆盖这些外部修改。\n\n确定覆盖吗？`,
        );
        if (!overwrite) {
          showToast("已取消保存，避免覆盖外部修改", "error");
          return false;
        }
      }
    }
    if (handle !== state.fileHandle) return false;
    const contents = JSON.stringify(buildDataFile(), null, 2);
    const writable = await handle.createWritable();
    await writable.write(contents);
    await writable.close();
    const savedFile = await handle.getFile();
    if (handle !== state.fileHandle) return true;
    state.fileLastModified = savedFile.lastModified;
    state.fileLastSaved = new Date().toLocaleTimeString("zh-CN", { hour12: false });
    renderSyncStatus();
    return true;
  } catch (error) {
    console.error(error);
    showToast(`保存失败：${error.message}`, "error");
    return false;
  }
}

let saveTimer = null;
function scheduleFileSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (state.fileHandle && state.autoSave) writeToFile();
  }, 800);
}

function downloadDataFile() {
  const blob = new Blob([JSON.stringify(buildDataFile(), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "ielts-writing-review-data.v4.json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast("已生成 v4 数据文件");
}

async function restoreFileBinding() {
  const handle = await getStoredFileHandle();
  if (!handle) return false;
  try {
    const permission = await handle.queryPermission({ mode: "readwrite" });
    if (permission !== "granted") {
      state.pendingFileName = handle.name || state.pendingFileName;
      renderSyncStatus();
      return false;
    }
    const file = await handle.getFile();
    const text = await file.text();
    const raw = JSON.parse(text);
    if (Number(raw.version) !== DATA_VERSION && localStorage.getItem(STORAGE_KEY)) {
      state.legacyFileName = handle.name;
      state.autoSave = false;
      await storeFileHandle(null);
      return false;
    }
    return adoptFile(handle, text, state.autoSave, "", file.lastModified, true);
  } catch (error) {
    console.warn("恢复文件绑定失败", error);
    renderSyncStatus();
    return false;
  }
}

function fsaReason() {
  if (hasFSA) return "";
  const protocol = window.location?.protocol || "";
  const host = window.location?.hostname || "";
  if (protocol === "file:") {
    return "当前是以本地文件方式打开的（file://），浏览器不允许网页写回本地文件。请改从 http://localhost:8123 打开（在该目录运行 python -m http.server 8123），或部署到 HTTPS 后使用。";
  }
  if (protocol === "http:" && !["localhost", "127.0.0.1", "::1"].includes(host)) {
    return "当前是 http 访问且不是 localhost。浏览器只允许 HTTPS 或 localhost 环境直接写回文件，请改用 HTTPS 或在本地 localhost 打开。";
  }
  if (!("showOpenFilePicker" in window) || !("showDirectoryPicker" in window)) {
    return "当前浏览器不支持文件系统访问（文件自动写回需要 Chrome 或 Edge）。";
  }
  return "当前环境暂不支持直接写回文件，只能用「保存到文件」手动导出 JSON。";
}

function renderSyncStatus() {
  const reason = fsaReason();
  if (!state.fileHandle) {
    if (state.pendingFileName) {
      els.syncStatus.textContent = `上次绑定「${state.pendingFileName}」待授权，重新打开文件即可继续同步`;
      els.syncBadge.textContent = "待授权";
      els.syncBadge.className = "sync-badge local";
    } else if (state.legacyFileName) {
      els.syncStatus.textContent = `「${state.legacyFileName}」已只读导入 · 点「保存到文件」另存 v4`;
      els.syncBadge.textContent = "已迁移";
      els.syncBadge.className = "sync-badge local";
    } else {
      els.syncStatus.textContent = "未绑定文件 · 数据保存在浏览器本地";
      els.syncBadge.textContent = "本地";
      els.syncBadge.className = "sync-badge local";
      if (reason) {
        const short = reason.includes("file://")
          ? " · 以文件方式打开，无法写回，请用 localhost 访问"
          : reason.includes("localhost")
            ? " · 需 HTTPS 或 localhost 才能写回"
            : " · 需 Chrome/Edge 才能写回";
        els.syncStatus.textContent += short;
        els.syncStatus.title = reason;
      }
    }
  } else {
    els.syncStatus.textContent = state.fileLastSaved
      ? `已绑定 ${state.fileName} · 上次同步 ${state.fileLastSaved}`
      : `已绑定 ${state.fileName} · 点「保存到文件」手动同步`;
    els.syncBadge.textContent = state.autoSave ? "自动同步" : "手动同步";
    els.syncBadge.className = "sync-badge synced";
  }
  els.autoSaveToggle.checked = Boolean(state.fileHandle && state.autoSave);
  els.autoSaveToggle.disabled = !state.fileHandle;
}

/* ---------------- 备份导入 / 导出 ---------------- */

function downloadBackup() {
  const backup = buildDataFile();
  const date = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `ielts-writing-review-backup-${date}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast("已生成 v4 JSON 备份");
}

/* ---------------- 导出单篇复盘（Markdown） ---------------- */

function htmlToText(html) {
  const div = document.createElement("div");
  div.innerHTML = html || "";
  const blockTags = new Set([
    "ADDRESS",
    "ARTICLE",
    "ASIDE",
    "BLOCKQUOTE",
    "DIV",
    "FIGCAPTION",
    "FIGURE",
    "FOOTER",
    "H1",
    "H2",
    "H3",
    "H4",
    "H5",
    "H6",
    "HEADER",
    "LI",
    "MAIN",
    "NAV",
    "P",
    "SECTION",
    "TR",
  ]);

  let text = "";

  function readNode(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      text += node.nodeValue || "";
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    if (node.tagName === "BR") {
      text += "\n";
      return;
    }

    const isBlock = blockTags.has(node.tagName);
    if (isBlock && text && !text.endsWith("\n")) text += "\n";
    node.childNodes.forEach(readNode);
    if (isBlock && !text.endsWith("\n")) text += "\n";
  }

  div.childNodes.forEach(readNode);
  return text.replace(/\n{3,}/g, "\n\n").trim();
}

/* 去掉音调符号（é→e），用于打字练习的宽容比对 */
function accentFree(ch) {
  return ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function exportEntryMarkdown() {
  const entry = currentEntry();
  if (!entry) return;
  const lines = [];
  lines.push(`# ${entry.title || "未命名复盘"}`);
  lines.push("");
  const sourcePart = entry.source ? ` · 来源：${entry.source}` : "";
  lines.push(`- 类型：${entry.mode === "task2" ? "大作文" : "小作文"} · ${entry.essayType}${entry.topic ? ` · ${entry.topic}` : ""} · ${entry.practiceDate || "未记录日期"}${sourcePart}`);
  if (entry.prompt) {
    lines.push("", "## 题目");
    lines.push(htmlToText(entry.prompt));
  }
  const draft = htmlToText(entry.draftHtml);
  const model = htmlToText(entry.modelHtml);
  if (draft) {
    lines.push("", "## 我的版本");
    lines.push(draft);
  }
  if (model) {
    lines.push("", "## 范文版本");
    lines.push(model);
  }
  const scoreLine = (label, score, dims) => {
    const parts = [];
    if (score) parts.push(`总分 ${score}`);
    if (dims) {
      ["tr", "cc", "lr", "gra"].forEach((key) => {
        if (dims[key]) parts.push(`${key.toUpperCase()} ${dims[key]}`);
      });
    }
    return parts.length ? `${label}：${parts.join(" · ")}` : "";
  };
  const draftScoreLine = scoreLine("我的版本", entry.draftScore, entry.draftScores);
  const modelScoreLine = scoreLine("范文版本", entry.modelScore, entry.modelScores);
  if (draftScoreLine || modelScoreLine) {
    lines.push("", "## 得分");
    if (draftScoreLine) lines.push(draftScoreLine);
    if (modelScoreLine) lines.push(modelScoreLine);
  }
  const reasonLines = ["tr", "cc", "lr", "gra"]
    .map((key) => (entry.draftReasons?.[key] ? `- ${key.toUpperCase()} 依据：${htmlToText(entry.draftReasons[key])}` : ""))
    .filter(Boolean);
  if (reasonLines.length) {
    lines.push("", "### 打分依据");
    lines.push(...reasonLines);
  }
  if (entry.evaluation?.length) {
    lines.push("", "## 评语");
    entry.evaluation.forEach((section) => {
      lines.push(`### ${section.title || "段落"}`);
      lines.push(htmlToText(section.body) || "");
      lines.push("");
    });
  }
  if (entry.corrections?.length) {
    lines.push("", "## 错误标注");
    entry.corrections.forEach((correction, index) => {
      lines.push(`**${index + 1}. [${correction.kind}] ${htmlToText(correction.source)}**`);
      if (correction.fix) lines.push(`- 修改：${htmlToText(correction.fix)}`);
      if (correction.comment) lines.push(`- 批注：${htmlToText(correction.comment)}`);
    });
  }
  const materials = state.materials.filter((material) => material.sourceEntryId === entry.id);
  if (materials.length) {
    lines.push("", "## 素材沉淀");
    for (const material of materials) {
      const type = MATERIAL_TYPES[material.category].types[material.subtype];
      lines.push("", `### ${type}`, materialPlainText(materialBodyHtml(material, entry)));
      if (material.translation) lines.push(material.translation);
      if (material.context) lines.push(`使用场景：${material.context}`);
      if (material.note) lines.push(`备注：${material.note}`);
      if (material.tags?.length) lines.push(`标签：${material.tags.join("、")}`);
    }
  }
  if (entry.thinking) {
    lines.push("", "## 思路与结构");
    lines.push(htmlToText(entry.thinking));
  }
  const markdown = `${lines.join("\n").replace(/\n{3,}/g, "\n\n").trim()}\n`;
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${(entry.title || "复盘").replace(/[\\/:*?"<>|]/g, "_")}.md`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast("已导出复盘 Markdown");
}

/* ---------------- 批改结果一键导入 ---------------- */

const IMPORT_SECTIONS = ["【分数】", "【评语】", "【错误】", "【表达】", "【范文】", "【思路】"];

/* 取某个标记段落的正文（到下一个标记为止） */
function importSection(text, marker) {
  const start = text.indexOf(marker);
  if (start < 0) return "";
  const from = start + marker.length;
  let end = text.length;
  for (const other of IMPORT_SECTIONS) {
    if (other === marker) continue;
    const idx = text.indexOf(other, from);
    if (idx > 0 && idx < end) end = idx;
  }
  return text.slice(from, end).trim();
}

function parseImportScores(text, mode = "task2") {
  const scores = {};
  const source = String(text || "").replace(/\r\n?/g, "\n").replace(/\*\*/g, "");

  // Task 1 在界面上显示 TA，但历史数据仍统一存储在 tr 字段；
  // 同时兼容 Task 2 的 TR，避免导入时出现维度名称不匹配。
  const preferredFirstDimension = mode === "task1" ? "TA" : "TR";
  const dimensionKey = (label) => {
    const value = String(label || "").toUpperCase();
    if (value === "TA" || value === "TR") return "tr";
    if (value === "CC" || value === "LR" || value === "GRA") return value.toLowerCase();
    return "";
  };

  // 「评分依据」和旧版「打分依据」都可能出现；分数只在该标题之前解析，
  // 防止评分理由正文中的数字被误识别为分数。
  const reasonHeading = /^\s*(?:评分依据|打分依据)\s*[：:]/im.exec(source);
  const scoreText = reasonHeading ? source.slice(0, reasonHeading.index) : source;

  const totalMatch = scoreText.match(/^\s*(?:总分|最终写作分)\s*[：:（(]?\s*(?:Band\s*)?(\d+(?:\.\d+)?)/im);
  if (totalMatch) scores.total = normalizeScore(totalMatch[1]);

  // 支持四项分数同一行用「｜」分隔，也支持每项单独占一行。
  const scorePattern = /(?:^|[|｜\n])\s*(?:[-•*]\s*)?(TA|TR|CC|LR|GRA)\s*(?:\([^)]*\)|（[^）]*）)?\s*(?:[：:]\s*|\s+)(?:Band\s*)?(\d+(?:\.\d+)?)/gim;
  const scoreMatches = [...scoreText.matchAll(scorePattern)];
  const seenScores = new Set();
  for (const match of scoreMatches) {
    const label = match[1].toUpperCase();
    const key = dimensionKey(label);
    if (!key) continue;
    const preferred = key === "tr" ? preferredFirstDimension : key.toUpperCase();
    // 若文本同时出现 TA 和 TR，优先采用与当前作文类型对应的标签。
    if (!seenScores.has(key) || label === preferred) {
      scores[key] = normalizeScore(match[2]);
      seenScores.add(key);
    }
  }

  // 评分依据提取：接受「评分依据：」或「打分依据：」，
  // 接受 TA/TR 两种首维度名称，并将其统一映射到内部 tr 字段。
  const reasons = {};
  if (reasonHeading) {
    const reasonBody = source.slice(reasonHeading.index).replace(/^\s*(?:评分依据|打分依据)\s*[：:]\s*/, "");
    const reasonPattern = /(?:^|\n|[|｜])\s*(?:[-•*]\s*)?(TA|TR|CC|LR|GRA)\s*[：:]\s*/gim;
    const reasonMatches = [...reasonBody.matchAll(reasonPattern)];
    const preferred = preferredFirstDimension;
    const reasonCandidates = {};
    for (let i = 0; i < reasonMatches.length; i++) {
      const match = reasonMatches[i];
      const label = match[1].toUpperCase();
      const key = dimensionKey(label);
      if (!key) continue;
      const contentStart = match.index + match[0].length;
      const contentEnd = i + 1 < reasonMatches.length ? reasonMatches[i + 1].index : reasonBody.length;
      const value = reasonBody.slice(contentStart, contentEnd).trim().replace(/^[|｜]\s*/, "").trim();
      if (!value) continue;
      if (!reasonCandidates[key] || (key === "tr" && label === preferred)) {
        reasonCandidates[key] = value;
      }
    }
    Object.assign(reasons, reasonCandidates);
  }

  scores.reasons = reasons;
  return scores;
}

function parseImportEvaluation(text) {
  const result = [];
  text.split(/\r?\n/).forEach((line) => {
    const match = line.match(/^(亮点|短板|提升路径)[：:]\s*(.*)$/);
    if (match) result.push({ title: match[1], body: match[2].trim() });
  });
  return result.length ? result : null;
}

/* 兼容两种错误行格式：
 * 新版：[类型] 原句：… ｜ 修改：… ｜ 批注：…
 * 旧版：[类型] 原句：… ｜ 原因：… ｜ 修改：… ｜ 提升：…
 * 原因/提升统一合并进"批注"字段 */
function parseImportCorrections(text) {
  const result = [];
  text.split(/\r?\n/).forEach((line) => {
    const typeMatch = line.match(/^\[([^\]]+)\]\s*(.*)$/);
    if (!typeMatch) return;
    const kind = CORRECTION_KINDS.some((item) => item.kind === typeMatch[1].trim()) ? typeMatch[1].trim() : "其他";
    const fields = {};
    typeMatch[2].split("｜").forEach((segment) => {
      const match = segment.trim().match(/^(原句|原因|修改|提升|批注)[：:]\s*([\s\S]*)$/);
      if (match) fields[match[1]] = match[2].trim();
    });
    if (!fields["原句"]) return;
    const reason = fields["原因"] || "";
    const improvement = fields["提升"] || fields["批注"] || "";
    const comment = [reason, improvement].filter(Boolean).join(reason && improvement ? "\n" : "");
    result.push({ source: fields["原句"], fix: fields["修改"] || "", comment, kind });
  });
  return result;
}

function parseImportBank(text, mode) {
  const schema = getBankSchema(mode);
  const labelToKey = Object.create(null);
  for (const [field, [category, subtype]] of LEGACY_MATERIAL_FIELDS) {
    labelToKey[MATERIAL_TYPES[category].types[subtype]] = field;
  }
  Object.entries(schema).forEach(([key, label]) => {
    labelToKey[label] = key;
    labelToKey[key] = key;
  });
  const bank = {};
  let current = null;
  text.split(/\r?\n/).forEach((raw) => {
    let line = raw.trim();
    if (!line) return;
    // 先去掉 markdown 加粗符号，再剥常见前缀（- • 数字序号、① 等）
    line = line.replace(/\*\*/g, "").replace(/^[-•*]\s*/, "").replace(/^\d+[.、)]\s*/, "").replace(/^[①-⑩]\s*/, "").trim();
    // 分类标题：支持 "固定搭配：" "固定搭配" "【固定搭配】" 以及 "固定搭配：- 条目" 同行形式
    const colonMatch = line.match(/^(.+?)[：:]\s*(.*)$/);
    if (colonMatch) {
      const header = colonMatch[1].replace(/^【/, "").replace(/】$/, "").trim();
      const key = labelToKey[header];
      if (key) {
        current = key;
        bank[current] ||= [];
        const rest = colonMatch[2].replace(/^[-•*]\s*/, "").trim();
        if (rest) bank[current].push(rest);
        return;
      }
    }
    const bareHeader = line.replace(/^【/, "").replace(/】$/, "").trim();
    if (labelToKey[bareHeader]) {
      current = labelToKey[bareHeader];
      bank[current] ||= [];
      return;
    }
    if (!current) return;
    const item = line.trim();
    if (item) bank[current].push(item);
  });
  // 兜底：完全没识别到分类标题时，整段放进"重点摘记"，避免素材丢失
  if (!Object.keys(bank).length && text.trim()) {
    return { keyNotes: text.trim() };
  }
  return Object.fromEntries(Object.entries(bank).filter(([, items]) => items.length).map(([key, items]) => [key, items.join("\n")]));
}

/* 思路合并为单字段；兼容旧格式（整体思路/论点与论据 两小节自动合并） */
function parseImportThinking(text) {
  if (!text) return { thinking: "" };
  const stanceMatch = text.match(/整体思路[：:]\s*([\s\S]*?)(?=\n*\s*论点与论据[：:]|$)/);
  const argsMatch = text.match(/论点与论据[：:]\s*([\s\S]*)$/);
  if (stanceMatch || argsMatch) {
    return { thinking: [stanceMatch?.[1].trim(), argsMatch?.[1].trim()].filter(Boolean).join("\n\n") };
  }
  return { thinking: text };
}

function openImportModal() {
  els.importText.value = "";
  $("#importError").hidden = true;
  els.importModal.showModal();
  els.importText.focus();
}

function closeImportModal() {
  if (els.importModal.open) els.importModal.close();
}

function showImportError(message) {
  const error = $("#importError");
  error.textContent = message;
  error.hidden = false;
}

function clearReviewContent(entry) {
  if (correctionDraft?.entry === entry) correctionDraft = null;
  entry.draftScore = "";
  entry.draftScores = {};
  entry.draftReasons = {};
  entry.modelScore = "";
  entry.modelScores = {};
  entry.modelHtml = "";
  entry.evaluation = [
    { title: "亮点", body: "" },
    { title: "短板", body: "" },
    { title: "提升路径", body: "" },
  ];
  entry.corrections = [];
  entry.thinking = "";
}

/* ---------------- 打字练习 ---------------- */

const typing = { target: "", startTime: 0, timer: null, finished: false };

function openTypingModal() {
  const entries = state.entries.filter((entry) => (entry.modelHtml || "").trim());
  if (!entries.length) {
    showToast("还没有范文可供练习，先导入或填写范文", "error");
    return;
  }
  els.typingEntrySelect.innerHTML = entries
    .map(
      (entry) =>
        `<option value="${escapeHtml(entry.id)}">${escapeHtml(entry.title || "未命名复盘")}（${entry.mode === "task2" ? "大作文" : "小作文"}）</option>`,
    )
    .join("");
  const current = currentEntry();
  els.typingEntrySelect.value = current && entries.some((entry) => entry.id === current.id) ? current.id : entries[0].id;
  els.typingEntrySelect.__dd?.sync();
  loadTypingEssay();
  els.typingModal.showModal();
  els.typingInput.focus();
}

function closeTypingModal() {
  if (els.typingModal.open) els.typingModal.close();
  stopTypingTimer();
}

function loadTypingEssay() {
  const entry = state.entries.find((item) => item.id === els.typingEntrySelect.value);
  if (!entry) return;
  typing.target = htmlToText(entry.modelHtml).replace(/\r/g, "").trim();
  typing.finished = false;
  typing.startTime = 0;
  stopTypingTimer();
  els.typingInput.value = "";
  els.typingInput.disabled = false;
  els.typingTime.textContent = "用时 0s";
  els.typingSpeed.textContent = "速度 –";
  renderTyping();
}

function renderTyping() {
  const target = typing.target;
  const typed = els.typingInput.value;
  const total = target.length;
  const typedLen = typed.length;
  let correct = 0;
  let html = "";
  for (let i = 0; i < total; i++) {
    let cls = "";
    if (i < typedLen) {
      // 音调符号宽容：café 的 é 用 e 打出也算对
      if (accentFree(typed[i]) === accentFree(target[i])) {
        cls = "ch-done";
        correct++;
      } else {
        cls = "ch-wrong";
      }
    } else if (i === typedLen && !typing.finished) {
      cls = "ch-current";
    }
    html += `<span class="${cls}">${target[i] === "\n" ? "⏎" : escapeHtml(target[i])}</span>`;
  }
  // 多打的内容全部记为错误
  for (let i = total; i < typedLen; i++) html += `<span class="ch-wrong">${escapeHtml(typed[i])}</span>`;

  els.typingTarget.innerHTML = html;
  els.typingProgress.textContent = `${Math.min(typedLen, total)} / ${total}`;
  const accuracy = typedLen ? Math.round((correct / Math.max(typedLen, 1)) * 100) : 100;
  els.typingAccuracy.textContent = `准确率 ${accuracy}%`;
  if (typing.startTime) {
    const elapsed = (Date.now() - typing.startTime) / 1000;
    els.typingTime.textContent = `用时 ${Math.round(elapsed)}s`;
    els.typingSpeed.textContent = `速度 ${elapsed > 0 ? Math.round((typedLen / elapsed) * 60) : 0} 字符/分`;
  }
  if (typedLen >= total && !typing.finished) {
    typing.finished = true;
    stopTypingTimer();
    els.typingInput.disabled = true;
    const elapsed = typing.startTime ? Math.round((Date.now() - typing.startTime) / 1000) : 0;
    showToast(`练习完成！准确率 ${accuracy}% · 用时 ${elapsed}s`);
  }
}

function handleTypingInput() {
  if (!typing.startTime && els.typingInput.value.length) {
    typing.startTime = Date.now();
    typing.timer = setInterval(renderTyping, 1000);
  }
  renderTyping();
}

function stopTypingTimer() {
  if (typing.timer) {
    clearInterval(typing.timer);
    typing.timer = null;
  }
}

function applyParsedImport() {
  const entry = currentEntry();
  if (!entry) return;
  const raw = els.importText.value.trim();
  if (!raw) {
    showImportError("请先粘贴批改结果");
    return;
  }

  const scores = parseImportScores(importSection(raw, "【分数】"), entry.mode);
  const evalSections = parseImportEvaluation(importSection(raw, "【评语】"));
  const corrections = parseImportCorrections(importSection(raw, "【错误】"));
  const bank = parseImportBank(importSection(raw, "【表达】"), entry.mode);
  const model = importSection(raw, "【范文】");
  const thinking = parseImportThinking(importSection(raw, "【思路】"));
  const hasScores = Boolean(
    scores.total || SCORE_DIMENSIONS.some((dim) => scores[dim.key]) || Object.values(scores.reasons || {}).some(Boolean),
  );
  const hasImportContent = Boolean(
    hasScores || evalSections?.length || corrections.length || Object.keys(bank).length || model || thinking.thinking,
  );
  if (!hasImportContent) {
    showImportError("未识别到可导入的内容，请确认格式");
    return;
  }

  // 每次导入都是本篇批改结果的完整替换，避免新旧批改内容混在一起。
  clearReviewContent(entry);
  removeEntryMaterials(entry, (item) => item.sourceField === "review-import" || LEGACY_MATERIAL_FIELDS.has(item.sourceField));

  if (scores.total) entry.draftScore = scores.total;
  SCORE_DIMENSIONS.forEach((dim) => {
    if (scores[dim.key]) entry.draftScores[dim.key] = scores[dim.key];
  });
  if (scores.reasons) {
    SCORE_DIMENSIONS.forEach((dim) => {
      if (scores.reasons[dim.key]) entry.draftReasons[dim.key] = scores.reasons[dim.key];
    });
  }
  if (evalSections && evalSections.length) entry.evaluation = evalSections;
  if (corrections.length) entry.corrections = corrections;
  const imported = migrateBank(entry.id, bank).materials.map((material) => ({
    ...material, id: material.id.replace("material-v3:", "material-import:"), sourceField: "review-import",
  }));
  addMaterials(entry, imported);
  if (imported.length) state.bankTab = imported[0].category;
  if (model) entry.modelHtml = textToHtml(model);
  if (thinking.thinking) entry.thinking = thinking.thinking;

  persist();
  renderAll();
  closeImportModal();

  const parts = [];
  if (scores.total) parts.push(`分数 ${scores.total}`);
  else if (hasScores) parts.push("评分");
  const reasonCount = Object.values(scores.reasons || {}).filter(Boolean).length;
  if (reasonCount) parts.push(`依据 ${reasonCount} 条`);
  if (evalSections && evalSections.length) parts.push(`评语 ${evalSections.length} 段`);
  if (corrections.length) parts.push(`错误 ${corrections.length} 条`);
  if (imported.length) parts.push(`素材 ${imported.length} 条`);
  if (model) parts.push("范文");
  if (thinking.thinking) parts.push("思路");
  showToast(`已替换批改：${parts.join(" · ")}`);
}

/* ---------------- 渲染：选项与评分 ---------------- */

function bandDescFor(select, score) {
  const dim = SCORE_SELECT_DIMENSION[select.id];
  if (!dim || !score || (dim === "tr" && currentEntry()?.mode === "task1")) return "";
  return BAND_DESCRIPTORS[dim]?.[score] || "";
}

function fillScoreSelect(select) {
  select.innerHTML = SCORE_OPTIONS.map((score) => {
    const desc = bandDescFor(select, score);
    const attr = desc ? ` title="${escapeHtml(desc)}" data-desc="${escapeHtml(desc)}"` : "";
    return `<option value="${score}"${attr}>${score || "未记录"}</option>`;
  }).join("");
}

function renderTypeOptions() {
  const selectedTypeFilter = els.typeFilter.value || "all";
  const selectedEssayType = currentEntry()?.essayType || TASK_TYPES[state.mode][0];
  const options = TASK_TYPES[state.mode];
  els.typeFilter.innerHTML = `<option value="all">全部题型</option>${options
    .map((type) => `<option value="${type}">${type}</option>`)
    .join("")}`;
  els.typeFilter.value = options.includes(selectedTypeFilter) ? selectedTypeFilter : "all";
  els.essayType.innerHTML = options.map((type) => `<option value="${type}">${type}</option>`).join("");
  els.essayType.value = options.includes(selectedEssayType) ? selectedEssayType : options[0];
}

function renderScoreOptions() {
  [els.draftScore, els.modelScore, els.draftScoreTR, els.draftScoreCC, els.draftScoreLR, els.draftScoreGRA, els.modelScoreTR, els.modelScoreCC, els.modelScoreLR, els.modelScoreGRA].forEach(fillScoreSelect);
}

function renderTopicOptions() {
  const selectedTopicFilter = els.topicFilter.value || "all";
  const selectedTopic = currentEntry()?.topic || TASK2_TOPICS[0];
  const optionsHtml = TASK2_TOPICS.map((topic) => `<option value="${topic}">${topic}</option>`).join("");
  els.topicFilter.innerHTML = `<option value="all">全部话题</option>${optionsHtml}`;
  els.topicFilter.value = TASK2_TOPICS.includes(selectedTopicFilter) ? selectedTopicFilter : "all";
  els.topicSelect.innerHTML = optionsHtml;
  els.topicSelect.value = TASK2_TOPICS.includes(selectedTopic) ? selectedTopic : TASK2_TOPICS[0];

  const isTask2 = state.mode === "task2";
  els.topicFilterField.classList.toggle("hidden", !isTask2);
  els.topicField.classList.toggle("hidden", currentEntry()?.mode !== "task2");
}

function formatAvg(scores) {
  const values = Object.values(scores || {}).filter(Boolean).map(Number);
  if (!values.length) return "四维均分 –";
  const average = values.reduce((a, b) => a + b, 0) / values.length;
  const rounded = Math.round(average * 2) / 2;
  return `四维均分 ${rounded.toFixed(1)}`;
}

function scoreAvgValue(scores) {
  const values = Object.values(scores || {}).filter(Boolean).map(Number);
  if (!values.length) return "";
  return (Math.round(((values.reduce((a, b) => a + b, 0) / values.length) * 2)) / 2).toFixed(1);
}

function updateScoreAvgs(entry) {
  els.draftScoreAvg.textContent = formatAvg(entry?.draftScores);
  els.modelScoreAvg.textContent = formatAvg(entry?.modelScores);
}

function renderScoreStrip(entry) {
  if (els.detailView.dataset.scoreEntry !== entry.id) {
    els.detailView.dataset.scoreEntry = entry.id;
    els.detailView.classList.remove("model-score-editing");
    $("#draftReasonsPanel").open = false;
  }
  const task1 = entry.mode === "task1";
  $$("[data-task-score]").forEach((label) => {
    label.textContent = task1 ? "TA" : "TR";
    if (label.closest(".dim-field")) {
      label.closest(".dim-field").title = task1 ? "Task Achievement · 任务完成度" : "Task Response · 任务回应";
    }
  });
  els.draftReasonTR.setAttribute("aria-label", task1 ? "TA 评分依据" : "TR 评分依据");
  els.draftScore.value = entry.draftScore || "";
  els.modelScore.value = entry.modelScore || "";
  SCORE_DIMENSIONS.forEach((dim) => {
    const key = dim.key.toUpperCase();
    els[`draftScore${key}`].value = entry.draftScores?.[dim.key] || "";
    els[`modelScore${key}`].value = entry.modelScores?.[dim.key] || "";
    els[`draftReason${key}`].value = entry.draftReasons?.[dim.key] || "";
  });
  updateScoreAvgs(entry);
  updateModelScoreControls(entry);
}

function updateModelScoreControls(entry) {
  const shown = Boolean(entry?.modelScore || Object.values(entry?.modelScores || {}).some(Boolean) ||
    els.detailView.classList.contains("model-score-editing"));
  $("#modelScoreEmpty").hidden = shown;
  $$("[data-model-score-control]").forEach((element) => { element.hidden = !shown; });
}

function fitScoreReasons() {
  if (!$("#draftReasonsPanel").open || CSS.supports("field-sizing", "content")) return;
  $$("#draftReasonsPanel textarea").forEach((field) => autoGrowTextarea(field, 42));
}

function renderMetrics() {
  const total = state.entries.length;
  const task2 = state.entries.filter((entry) => entry.mode === "task2").length;
  const task1 = state.entries.filter((entry) => entry.mode === "task1").length;
  const lastDate = getLastPracticeDate();
  const lastAvg = getLastAverageScore();
  const errCounts = correctionCounts();
  const errTotal = Object.values(errCounts).reduce((a, b) => a + b, 0);
  const weighted = weightedOverallScore();

  els.metricGrid.innerHTML = `
    <div class="metric-card overview-card">
      <strong>${total}</strong>
      <span>总复盘 · 大作文 ${task2} / 小作文 ${task1}</span>
    </div>
    <div class="metric-card streak-card">
      <strong>${escapeHtml(lastDate || "—")}</strong>
      <span>${lastDate ? "最近练习" : "还没有练习记录"}</span>
    </div>
    <div class="metric-card weighted-card">
      <strong>${weighted ?? "-"}</strong>
      <span>加权写作分</span>
      <small class="metric-formula">Task 1 × ⅓ + Task 2 × ⅔</small>
    </div>
    <div class="metric-card average-card">
      <strong>${lastAvg ?? "-"}</strong>
      <span>${lastAvg ? "最近一次总分" : "还没有分数记录"}</span>
    </div>
    ${renderCoverageCard(task2, "大作文话题", topicCounts(), TASK2_TOPICS)}
    ${renderCoverageCard(task1, "小作文题型", typeCounts(), TASK_TYPES.task1)}
    <div class="metric-card distribution-card error-distribution">
      <div class="metric-card-head"><strong>${errTotal}</strong><span>错误标注 · 按类型（常见错误追踪）</span></div>
      <div class="distribution-rows">${renderDistribution(errCounts, CORRECTION_KINDS.map((c) => c.kind))}</div>
    </div>
  `;
  renderSummary();
}

function renderCoverageCard(total, label, counts, order) {
  const used = order.filter((key) => counts[key] > 0);
  const unused = order.filter((key) => !counts[key]);
  return `<div class="metric-card distribution-card">
    <div class="metric-card-head"><strong>${total}</strong><span>${label}</span></div>
    <div class="distribution-rows">${used.length ? renderDistribution(counts, used) : '<p class="empty-hint">暂无练习记录</p>'}</div>
    ${unused.length ? `<details class="distribution-more">
      <summary><span class="distribution-expand">显示全部</span><span class="distribution-collapse">收起</span></summary>
      <div class="distribution-rows">${renderDistribution(counts, unused)}</div>
    </details>` : ""}
  </div>`;
}

/* 所有条目按七类错误标签聚合统计（对应提示词长期跟踪的"重复犯的错误"） */
function correctionCounts() {
  return state.entries.reduce((acc, entry) => {
    (entry.corrections || []).forEach((correction) => {
      acc[correction.kind] = (acc[correction.kind] || 0) + 1;
    });
    return acc;
  }, {});
}

/* 加权写作分 = 最近一篇 Task 1 × 1/3 + 最近一篇 Task 2 × 2/3 */
function weightedOverallScore() {
  const latestScore = (mode) => {
    const entry = state.entries
      .filter((item) => item.mode === mode)
      .sort((a, b) => getDateTime(b.practiceDate) - getDateTime(a.practiceDate))[0];
    if (!entry) return null;
    return entry.modelScore || entry.draftScore || null;
  };
  const t1 = latestScore("task1");
  const t2 = latestScore("task2");
  if (t1 == null || t2 == null) return null;
  return (Math.round((Number(t1) / 3 + (Number(t2) * 2) / 3) * 2) / 2).toFixed(1);
}

function getLastAverageScore() {
  const entries = state.entries.filter((entry) => entry.draftScore || entry.modelScore).sort((a, b) => getDateTime(b.practiceDate) - getDateTime(a.practiceDate));
  const latest = entries[0];
  if (!latest) return null;
  const pick = latest.modelScore || latest.draftScore || "";
  return pick || null;
}

function topicCounts() {
  return state.entries
    .filter((entry) => entry.mode === "task2")
    .reduce((acc, entry) => ({ ...acc, [entry.topic]: (acc[entry.topic] || 0) + 1 }), {});
}

function typeCounts() {
  return state.entries
    .filter((entry) => entry.mode === "task1")
    .reduce((acc, entry) => ({ ...acc, [entry.essayType]: (acc[entry.essayType] || 0) + 1 }), {});
}

function renderDistribution(counts, order) {
  const max = Math.max(1, ...Object.values(counts));
  return order
    .map((key) => {
      const count = counts[key] || 0;
      return `
      <div class="dist-row">
        <span>${key}</span>
        <div class="dist-bar"><i style="width:${(count / max) * 100}%"></i></div>
        <b>${count}</b>
      </div>
    `;
    })
    .join("");
}

function getLastPracticeDate() {
  const dates = state.entries.map((entry) => entry.practiceDate).filter(Boolean).sort();
  return dates.at(-1) || "";
}

function daysSince(dateString) {
  const start = new Date(`${dateString}T00:00:00`);
  const now = new Date();
  return Math.max(0, Math.floor((now - start) / 86400000));
}

function renderSummary() {
  els.summaryDisplay.innerHTML = safeMaterialHtml(toRichHtml(state.examSummary || "还没有写总结。"));
  els.summaryEditor.innerHTML = safeMaterialHtml(toRichHtml(state.examSummary));
  els.summaryDisplay.classList.toggle("hidden", state.editingSummary);
  els.summaryEditor.classList.toggle("hidden", !state.editingSummary);
  els.editSummaryBtn.classList.toggle("hidden", state.editingSummary);
  els.saveSummaryBtn.classList.toggle("hidden", !state.editingSummary);
}

function clearEntryFilters() {
  els.typeFilter.value = "all";
  els.topicFilter.value = "all";
  els.entrySearch.value = "";
}

function resetEntryFilters() {
  clearEntryFilters();
  syncAllSelects();
  renderEntryList();
  els.entrySearch.focus();
}

function renderEntryList() {
  const typeFilter = els.typeFilter.value || "all";
  const topicFilter = els.topicFilter.value || "all";
  const query = (els.entrySearch.value || "").trim().toLowerCase();
  const taskEntries = state.entries.filter(({ mode }) => mode === state.mode);
  const filteredTopic = state.mode === "task2" && topicFilter !== "all";
  const filtered = Boolean(query || typeFilter !== "all" || filteredTopic);
  const entries = taskEntries.filter((entry) => {
    const typeMatch = typeFilter === "all" || entry.essayType === typeFilter;
    const topicMatch = !filteredTopic || entry.topic === topicFilter;
    if (!typeMatch || !topicMatch) return false;
    if (!query) return true;
    const haystack = [entry.title, entry.topic, entry.essayType, htmlToText(entry.prompt)].join(" ").toLowerCase();
    return haystack.includes(query);
  });
  const total = state.entries.length;
  const task1 = state.mode === "task1" ? taskEntries.length : total - taskEntries.length;
  $("#entryListStatus").textContent = `显示 ${entries.length} / ${taskEntries.length} 篇 · 全部 ${total} 篇`;
  $("#clearEntryFilters").hidden = !filtered;
  $("#dataRecordCount").textContent = `共 ${total} 篇作文 · Task 1：${task1} · Task 2：${total - task1}`;

  els.entryList.innerHTML = entries
    .map((entry) => {
      const tagLabel = entry.mode === "task2" ? entry.topic : entry.essayType;
      const typeText = entry.mode === "task2" ? entry.essayType : "";
      const score = entry.draftScore || entry.modelScore;
      return `
        <button class="entry-card ${entry.id === state.currentId ? "active" : ""}" data-entry-id="${escapeHtml(entry.id)}" aria-current="${entry.id === state.currentId}">
          <span class="entry-card-top">
            <strong>${escapeHtml(entry.title || "未命名复盘")}</strong>
            ${score ? `<b class="card-score">${escapeHtml(score)}</b>` : ""}
          </span>
          <span class="entry-meta">
            ${typeText ? `<em>${escapeHtml(typeText)}</em>` : ""}
            <b class="mini-tag">${escapeHtml(tagLabel || "未分类")}</b>
            <em>${escapeHtml(entry.practiceDate || "未记录日期")}</em>
          </span>
        </button>
      `;
    })
    .join("") || (filtered
      ? '<div class="entry-empty"><p>没有符合条件的作文。</p><button class="text-button" data-reset-entry-filters type="button">重置搜索和筛选</button></div>'
      : '<div class="entry-empty"><p>这个 Task 还没有练习记录。</p><button class="text-button" data-start-entry type="button">新建第一篇</button></div>');
}

/* ---------------- 渲染：详情页 ---------------- */

function renderEditor() {
  const entry = currentEntry();
  const hasEntry = Boolean(entry);
  els.welcomeView.classList.toggle("hidden", hasEntry);
  els.libraryView.classList.add("hidden");
  els.detailView.classList.toggle("hidden", !hasEntry);
  renderMetrics();

  if (!entry) return;

  els.entryModeLabel.textContent = entry.mode === "task2" ? "大作文复盘" : "小作文复盘";
  els.promptCard.classList.toggle("task1-layout", entry.mode === "task1");
  els.promptCard.classList.toggle("task2-layout", entry.mode === "task2");
  els.entryTitle.value = entry.title;
  els.promptText.innerHTML = safeMaterialHtml(toRichHtml(entry.prompt));
  els.essayType.value = entry.essayType;
  els.practiceDate.value = entry.practiceDate;
  els.entrySource.value = entry.source || "";
  els.topicSelect.value = entry.topic || TASK2_TOPICS[0];
  els.topicField.classList.toggle("hidden", entry.mode !== "task2");
  els.taskImageField.classList.toggle("hidden", entry.mode !== "task1");
  renderTaskImage(entry);
  els.draftEditor.innerHTML = safeMaterialHtml(entry.draftHtml || "");
  els.modelEditor.innerHTML = safeMaterialHtml(entry.modelHtml || "");
  els.thinkingText.innerHTML = safeMaterialHtml(toRichHtml(entry.thinking ?? [entry.stance, entry.arguments].filter(Boolean).join("\n\n")));

  renderScoreStrip(entry);
  updateStats();
  renderEvaluation(entry);
  renderCorrections();
  renderDetailMaterials();
  renderHighlightLegend();
  renderBankSubmenu();
  fitScoreReasons();
}

function showHome() {
  state.currentId = "";
  els.welcomeView.classList.remove("hidden");
  els.detailView.classList.add("hidden");
  els.libraryView.classList.add("hidden");
  renderAll();
  finishNavigation();
}

function showLibrary() {
  state.currentId = "";
  els.welcomeView.classList.add("hidden");
  els.detailView.classList.add("hidden");
  els.libraryView.classList.remove("hidden");
  renderLibrary();
  renderEntryList();
  finishNavigation();
  rememberWorkspace();
}

function renderTaskImage(entry) {
  els.taskImagePreview.classList.toggle("empty", !entry.taskImage);
  els.taskImagePreview.disabled = !entry.taskImage;
  els.removeTaskImageBtn.classList.toggle("hidden", !entry.taskImage);
  if (entry.taskImage) {
    const image = document.createElement("img");
    image.src = entry.taskImage;
    image.alt = "题目图片预览";
    els.taskImagePreview.replaceChildren(image);
  } else {
    els.taskImagePreview.textContent = "暂无图片";
  }
}

function getBankSchema(mode) {
  return { ...BANK_SCHEMAS.task1, ...BANK_SCHEMAS.task2, ...state.bankLabels[mode] };
}

function renderEvaluation(entry) {
  els.evaluationList.innerHTML = "";
  const sections = entry.evaluation || [];
  sections.forEach((section, index) => {
    const node = els.evalSectionTemplate.content.firstElementChild.cloneNode(true);
    node.dataset.index = index;
    node.querySelector(".eval-section-title").value = section.title || "";
    node.querySelector(".eval-section-body").innerHTML = safeMaterialHtml(toRichHtml(section.body || ""));
    els.evaluationList.appendChild(node);
  });
}

function addEvaluationSection(title = "") {
  const entry = currentEntry();
  if (!entry) return;
  if (!entry.evaluation) entry.evaluation = [];
  entry.evaluation.push({ title, body: "" });
  persist();
  renderEvaluation(entry);
}

/* ---------------- 渲染：错误标注（筛选 + 自适应高度） ---------------- */

function autoGrowTextarea(textarea, minHeight = 46) {
  textarea.style.height = "auto";
  // box-sizing 为 border-box，height 含边框，需补回边框高度才能完整显示内容
  const style = getComputedStyle(textarea);
  const border = (parseFloat(style.borderTopWidth) || 0) + (parseFloat(style.borderBottomWidth) || 0);
  textarea.style.height = `${Math.max(textarea.scrollHeight + border, minHeight)}px`;
}

function kindColor(kind) {
  return CORRECTION_KINDS.find((item) => item.kind === kind)?.color || "#9aa5b1";
}

function renderCorrectionFilterBar() {
  const entry = currentEntry();
  const counts = {};
  (entry?.corrections || []).forEach((correction) => {
    counts[correction.kind] = (counts[correction.kind] || 0) + 1;
  });
  const allOn = CORRECTION_KINDS.every((item) => state.correctionFilter[item.kind] !== false);
  els.correctionFilterBar.innerHTML = `
    <button type="button" class="cf-chip ${allOn ? "active" : ""}" data-kind-all title="全部显示">
      <span class="cf-name">全部</span><b>${entry?.corrections?.length || 0}</b>
    </button>
    ${CORRECTION_KINDS.map((item) => {
      const on = state.correctionFilter[item.kind] !== false;
      return `
        <button type="button" class="cf-chip ${on ? "active" : ""}" data-kind="${item.kind}" title="显示/隐藏「${item.kind}」">
          <i style="background:color-mix(in srgb, ${item.color} 65%, var(--muted))"></i>
          <span class="cf-name">${item.kind}</span><b>${counts[item.kind] || 0}</b>
        </button>`;
    }).join("")}
  `;
}

let correctionDraft = null;
const correctionNotes = new ResizeObserver((entries) => {
  for (const { target } of entries) {
    const note = target.closest(".correction-note");
    if (!note || note.classList.contains("expanded")) continue;
    note.querySelector("[data-toggle-correction-note]").hidden = target.scrollHeight <= target.clientHeight + 1;
  }
});

function currentCorrectionDraft() {
  return correctionDraft?.entry === currentEntry() ? correctionDraft : null;
}

function openCorrectionEditor(original, seed = { source: "", fix: "", comment: "", kind: "语法" }) {
  const entry = currentEntry();
  if (!entry) return;
  if (correctionDraft && state.entries.includes(correctionDraft.entry) &&
      (!correctionDraft.original || Object.keys(correctionDraft.edits).length) &&
      !window.confirm("放弃尚未保存的错误标注修改吗？")) return;
  correctionDraft = { entry, original, initial: original || seed, edits: {} };
  renderCorrections();
  els.correctionList.querySelector(".correction-editor [data-correction=source]")?.focus();
}

function renderCorrectionEditor(draft, index) {
  const correction = { ...draft.initial, ...draft.edits };
  const node = els.correctionTemplate.content.firstElementChild.cloneNode(true);
  node.dataset.index = index;
  node.style.setProperty("--kind-color", kindColor(correction.kind));
  for (const field of node.querySelectorAll(".rich-field[data-correction]")) {
    field.innerHTML = safeMaterialHtml(toRichHtml(correction[field.dataset.correction] || ""));
  }
  const kindSelect = node.querySelector('[data-correction="kind"]');
  const kinds = [...new Set([...CORRECTION_KINDS.map(({ kind }) => kind), correction.kind])];
  for (const kind of kinds) kindSelect.add(new Option(kind, kind));
  kindSelect.value = correction.kind;
  els.correctionList.appendChild(node);
  enhanceSelect(kindSelect);
}

function renderCorrectionRead(correction, index) {
  const node = $("#correctionReadTemplate").content.firstElementChild.cloneNode(true);
  node.dataset.index = index;
  node.dataset.kind = correction.kind;
  node.style.setProperty("--kind-color", kindColor(correction.kind));
  node.querySelector(".correction-badge").textContent = correction.kind || "其他";
  for (const field of node.querySelectorAll("[data-correction-read]")) {
    const key = field.dataset.correctionRead;
    const html = safeMaterialHtml(toRichHtml(correction[key] || ""));
    const hasText = Boolean(materialPlainText(html));
    field.innerHTML = hasText ? html : key === "comment" ? "" : "—";
    if (key === "comment") field.closest(".correction-note").hidden = !hasText;
  }
  els.correctionList.appendChild(node);
  if (!node.querySelector(".correction-note").hidden) {
    const comment = node.querySelector(".correction-note-text");
    comment.id = `correction-note-${index}`;
    node.querySelector("[data-toggle-correction-note]").setAttribute("aria-controls", comment.id);
    correctionNotes.observe(comment);
  }
}

function renderCorrections() {
  const entry = currentEntry();
  renderCorrectionFilterBar();
  correctionNotes.disconnect();
  els.correctionList.innerHTML = "";
  pruneInactiveSelects();
  if (!entry) return;

  if (correctionDraft?.entry === entry && correctionDraft.original && !entry.corrections?.includes(correctionDraft.original)) {
    correctionDraft = null;
  }
  const draft = currentCorrectionDraft();
  const visible = [];
  (entry?.corrections || []).forEach((correction, index) => {
    if (state.correctionFilter[correction.kind] !== false || correction === draft?.original) visible.push({ correction, index });
  });

  if (!entry.corrections?.length && !draft) {
    els.correctionList.innerHTML = `<div class="empty-corrections">还没有错误标注。点击「添加」，或用鼠标选中作文里的文字快速加入。</div>`;
    return;
  }

  if (!visible.length && !draft) {
    els.correctionList.innerHTML = `<div class="empty-corrections">当前筛选已隐藏全部标注，点上方「全部」恢复显示。</div>`;
    return;
  }

  visible.forEach(({ correction, index }) => {
    if (correction === draft?.original) renderCorrectionEditor(draft, index);
    else renderCorrectionRead(correction, index);
  });
  if (draft && !draft.original) renderCorrectionEditor(draft, -1);
}

function renderHighlightLegend() {
  els.highlightLegend.innerHTML = HIGHLIGHTS.map(
    ([color, label]) => `
      <label class="legend-item">
        <span class="legend-dot" style="background:${color}"></span>
        <input data-highlight-label="${color}" value="${escapeHtml(state.highlightLabels[color] || label)}" />
      </label>
    `,
  ).join("");
}

function renderBankSubmenu() {
  els.bankSubmenu.innerHTML = Object.entries(MATERIAL_TYPES)
    .map(([key, { label }]) => `<button type="button" data-add-bank="${key}">${label}</button>`)
    .join("");
}

function renderAll() {
  renderScoreOptions();
  renderTypeOptions();
  renderTopicOptions();
  renderEntryList();
  renderEditor();
  $$("[data-mode]").forEach((button) => {
    const active = button.dataset.mode === state.mode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });
  $("#entryMoreMenu").open = false;
  rememberWorkspace();
  syncAllSelects();
}

/* ---------------- 表单读取 ---------------- */

function saveEntryField(field) {
  const entry = currentEntry();
  if (!entry || !field) return;
  const richFields = {
    promptText: "prompt", draftEditor: "draftHtml", modelEditor: "modelHtml", thinkingText: "thinking",
  };
  const inputFields = {
    entryTitle: "title", essayType: "essayType", practiceDate: "practiceDate", entrySource: "source",
    topicSelect: "topic", draftScore: "draftScore", modelScore: "modelScore",
  };
  if (Object.hasOwn(richFields, field.id)) {
    entry[richFields[field.id]] = safeMaterialHtml(field.innerHTML);
  } else if (Object.hasOwn(inputFields, field.id)) {
    entry[inputFields[field.id]] = field.id === "entrySource" ? field.value.trim() : field.value;
  } else {
    const score = field.id.match(/^(draftScore|modelScore|draftReason)(TR|CC|LR|GRA)$/);
    if (score) {
      const values = entry[`${score[1]}s`] ||= {};
      values[score[2].toLowerCase()] = field.value.trim();
    }
    const section = field.closest(".eval-section");
    if (section) {
      const item = entry.evaluation[Number(section.dataset.index)];
      if (field.matches(".eval-section-title")) item.title = field.value.trim();
      if (field.matches(".eval-section-body")) item.body = safeMaterialHtml(field.innerHTML);
    }
    const draft = currentCorrectionDraft();
    if (draft && field.closest(".correction-editor") && field.matches(".rich-field[data-correction]")) {
      const key = field.dataset.correction;
      const html = safeMaterialHtml(field.innerHTML);
      if (html === safeMaterialHtml(toRichHtml(draft.initial[key] || ""))) delete draft.edits[key];
      else draft.edits[key] = html;
    }
  }
}

function updateStats() {
  els.draftStats.textContent = `${wordCount(els.draftEditor.textContent)} words`;
  els.modelStats.textContent = `${wordCount(els.modelEditor.textContent)} words`;
}

/* ---------------- 事件绑定 ---------------- */

const compactNavigation = matchMedia("(max-width: 900px)");
const WORKSPACE_KEY = "ielts-writing-review-workspace";
const SIDEBAR_WIDTH_KEY = "ielts-writing-review-sidebar-width";
const SIDEBAR_WIDTH = { min: 220, default: 290, max: 500, workspace: 620 };

function bindSidebarResize() {
  const handle = $("#sidebarResize");
  let preferredWidth = SIDEBAR_WIDTH.default;
  let drag = null;
  try {
    const saved = Number(localStorage.getItem(SIDEBAR_WIDTH_KEY));
    if (saved >= SIDEBAR_WIDTH.min && saved <= SIDEBAR_WIDTH.max) preferredWidth = saved;
  } catch { /* Use the default when storage is unavailable. */ }

  function applyWidth(width = preferredWidth) {
    const max = Math.max(SIDEBAR_WIDTH.min, Math.min(SIDEBAR_WIDTH.max,
      document.documentElement.clientWidth - SIDEBAR_WIDTH.workspace));
    const value = Math.round(Math.min(max, Math.max(SIDEBAR_WIDTH.min, width)));
    els.appShell.style.setProperty("--sidebar-width", `${value}px`);
    handle.setAttribute("aria-valuemax", String(max));
    handle.setAttribute("aria-valuenow", String(value));
    return value;
  }

  function saveWidth(width) {
    preferredWidth = width;
    try { localStorage.setItem(SIDEBAR_WIDTH_KEY, String(width)); } catch { /* Keep the in-memory width. */ }
  }

  function finishDrag(event, commit) {
    if (event.pointerId !== drag?.id) return;
    const { id, width } = drag;
    drag = null;
    if (commit) saveWidth(width);
    if (handle.hasPointerCapture(id)) handle.releasePointerCapture(id);
    els.appShell.classList.remove("sidebar-resizing");
    applyWidth();
  }

  handle.addEventListener("pointerdown", (event) => {
    if (drag || !event.isPrimary || event.button !== 0 || compactNavigation.matches) return;
    const width = Number(handle.getAttribute("aria-valuenow"));
    drag = { id: event.pointerId, startX: event.clientX, startWidth: width, width };
    handle.setPointerCapture(event.pointerId);
    els.appShell.classList.add("sidebar-resizing");
    handle.focus({ preventScroll: true });
    closeAllSelects();
    event.preventDefault();
  });
  handle.addEventListener("pointermove", (event) => {
    if (event.pointerId === drag?.id) drag.width = applyWidth(drag.startWidth + event.clientX - drag.startX);
  });
  handle.addEventListener("pointerup", (event) => finishDrag(event, true));
  handle.addEventListener("pointercancel", (event) => finishDrag(event, false));
  handle.addEventListener("lostpointercapture", (event) => finishDrag(event, false));
  handle.addEventListener("dblclick", () => {
    saveWidth(SIDEBAR_WIDTH.default);
    applyWidth();
  });
  handle.addEventListener("keydown", (event) => {
    const width = Number(handle.getAttribute("aria-valuenow"));
    const step = event.shiftKey ? 32 : 8;
    const widths = { ArrowLeft: width - step, ArrowRight: width + step, Home: SIDEBAR_WIDTH.min, End: SIDEBAR_WIDTH.max };
    if (!Object.hasOwn(widths, event.key)) return;
    event.preventDefault();
    saveWidth(applyWidth(widths[event.key]));
  });
  window.addEventListener("resize", () => {
    if (drag) finishDrag({ pointerId: drag.id }, false);
    else applyWidth();
  });
  applyWidth();
}

function setDrawer(open, returnFocus = true) {
  const expanded = open && compactNavigation.matches;
  els.appShell.classList.toggle("drawer-open", expanded);
  $("#drawerScrim").hidden = !expanded;
  $("#mobileMenuBtn").setAttribute("aria-expanded", String(expanded));
  $("#workspace").inert = expanded;
  $(".mobile-toolbar").inert = expanded;
  if (expanded) $("#drawerClose").focus();
  if (!expanded && returnFocus && compactNavigation.matches) $("#mobileMenuBtn").focus({ preventScroll: true });
}

function closeThemePopover() {
  els.themePopover.classList.add("hidden");
}

function finishNavigation() {
  const wasOpen = els.appShell.classList.contains("drawer-open");
  setDrawer(false, false);
  closeAllSelects();
  closeThemePopover();
  closeFontPopover();
  window.scrollTo({ top: 0, behavior: "instant" });
  if (wasOpen) {
    const target = $("#workspace > section:not(.hidden) .page-title") || els.entryTitle;
    target.setAttribute("tabindex", target === els.entryTitle ? "0" : "-1");
    target.focus({ preventScroll: true });
  }
}

function rememberWorkspace() {
  try {
    const view = !els.libraryView.classList.contains("hidden") ? "library" : state.currentId ? "entry" : "home";
    sessionStorage.setItem(WORKSPACE_KEY, JSON.stringify({
      view, id: state.currentId, mode: state.mode, bankTab: state.bankTab,
      library: getLibraryViewState(), collapsed: els.appShell.classList.contains("sidebar-collapsed") && !compactNavigation.matches,
    }));
  } catch { /* The workspace can still be used without session storage. */ }
}

function readWorkspace() {
  try { return JSON.parse(sessionStorage.getItem(WORKSPACE_KEY)); } catch { return null; }
}

function restoreWorkspace(saved) {
  if (!saved) return;
  if (saved.mode === "task1" || saved.mode === "task2") state.mode = saved.mode;
  if (Object.hasOwn(MATERIAL_TYPES, saved.bankTab)) state.bankTab = saved.bankTab;
  if (saved.collapsed && !compactNavigation.matches) {
    els.appShell.classList.add("sidebar-collapsed");
    updateCollapseButton();
  }
  const entry = saved.view === "entry" && state.entries.find(({ id }) => id === saved.id);
  if (entry) {
    state.mode = entry.mode;
    state.currentId = entry.id;
  }
  restoreLibraryViewState(saved.library);
  renderAll();
  if (saved.view === "library") showLibrary();
}

function updateCollapseButton() {
  const collapsed = els.appShell.classList.contains("sidebar-collapsed");
  const button = $("#collapseBtn");
  const label = collapsed ? "展开目录" : "收起目录";
  button.textContent = collapsed ? "›" : "‹";
  button.title = label;
  button.setAttribute("aria-label", label);
  button.setAttribute("aria-expanded", String(!collapsed));
}

function bindWorkspaceEvents() {
  bindSidebarResize();
  $("#mobileMenuBtn").addEventListener("click", () => setDrawer(true));
  $("#drawerClose").addEventListener("click", () => setDrawer(false));
  $("#drawerScrim").addEventListener("click", () => setDrawer(false));
  $("#mobileLibraryBtn").addEventListener("click", showLibrary);
  compactNavigation.addEventListener("change", () => {
    setDrawer(false, false);
    if (compactNavigation.matches) els.appShell.classList.remove("sidebar-collapsed");
    updateCollapseButton();
  });
  document.addEventListener("keydown", (event) => {
    if (!els.appShell.classList.contains("drawer-open") || document.querySelector("dialog[open]")) return;
    if (event.key === "Escape") setDrawer(false);
  });
  const dataDialog = $("#dataToolsDialog");
  for (const id of ["dataToolsBtn", "homeDataToolsBtn"]) {
    document.getElementById(id).addEventListener("click", () => dataDialog.showModal());
  }
  $("#dataToolsClose").addEventListener("click", () => dataDialog.close());
  $("#libraryFilterDisclosure").open = !compactNavigation.matches;
  $("#homeNewEntryBtn").addEventListener("click", () => $("#newEntryBtn").click());
  $(".detail-nav").addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const section = $(link.hash);
    if (!section) return;
    event.preventDefault();
    const details = section.querySelector(":scope > details");
    if (details) details.open = true;
    closeAllSelects();
    section.focus({ preventScroll: true });
    section.scrollIntoView({ block: "start" });
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest("#entryMoreMenu")) $("#entryMoreMenu").open = false;
    for (const menu of $$(".detail-item-menu[open]")) {
      if (!menu.contains(event.target)) menu.open = false;
    }
  });
}

function bindEvents() {
  $("#collapseBtn").addEventListener("click", () => {
    els.appShell.classList.toggle("sidebar-collapsed");
    updateCollapseButton();
    rememberWorkspace();
  });

  // —— 文件同步 ——
  bindWorkspaceEvents();
  els.openFileBtn.addEventListener("click", async () => {
    els.openFileBtn.disabled = true;
    try {
      await bindDataFile();
    } catch (error) {
      showToast(`读取文件失败：${error.message}`, "error");
    } finally {
      els.openFileBtn.disabled = false;
    }
  });
  els.createFileBtn.addEventListener("click", createDataFile);
  $("#downloadBackupBtn").addEventListener("click", downloadBackup);
  els.fileOpenInput.addEventListener("change", async () => {
    const file = els.fileOpenInput.files[0];
    els.fileOpenInput.value = "";
    if (!file) return;
    els.openFileBtn.disabled = true;
    try {
      await adoptFile(null, await file.text(), false, file.name);
    } catch (error) {
      showToast(`读取文件失败：${error.message}`, "error");
    } finally {
      els.openFileBtn.disabled = false;
    }
  });

  els.saveFileBtn.addEventListener("click", async () => {
    if (!state.fileHandle) {
      downloadDataFile();
      return;
    }
    els.saveFileBtn.disabled = true;
    try {
      const ok = await writeToFile();
      if (ok) showToast(`已手动同步到「${state.fileName}」`);
    } finally {
      els.saveFileBtn.disabled = false;
    }
  });

  els.autoSaveToggle.addEventListener("change", () => {
    state.autoSave = els.autoSaveToggle.checked;
    persist();
    renderSyncStatus();
  });

  // —— 主题弹窗 ——
  els.themeToggleBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    if (els.themePopover.classList.contains("hidden")) {
      openThemePopover();
    } else {
      closeThemePopover();
    }
  });

  els.themeSwatches.addEventListener("click", (event) => {
    const button = event.target.closest("[data-theme-key]");
    if (!button) return;
    applyTheme(button.dataset.themeKey);
    persist();
    closeThemePopover();
  });

  // —— 字号调整 ——
  els.fontSizeBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    if (els.fontPopover.classList.contains("hidden")) {
      closeThemePopover();
      openFontPopover();
    } else {
      closeFontPopover();
    }
  });

  els.fontSizeOptions.addEventListener("click", (event) => {
    const button = event.target.closest("[data-font-scale]");
    if (!button) return;
    state.fontScale = Number(button.dataset.fontScale);
    applyFontScale(state.fontScale);
    renderFontSizeOptions();
    persist();
    closeFontPopover();
  });

  function openThemePopover() {
    const btn = els.themeToggleBtn.getBoundingClientRect();
    const pop = els.themePopover;
    pop.classList.remove("hidden");
    // 先显示才能读取尺寸
    requestAnimationFrame(() => {
      const left = Math.max(8, Math.min(btn.left, window.innerWidth - pop.offsetWidth - 8));
      const top = btn.bottom + 6;
      pop.style.left = `${left}px`;
      if (top + pop.offsetHeight > window.innerHeight - 8) {
        pop.style.top = `${Math.max(8, btn.top - pop.offsetHeight - 6)}px`;
        pop.classList.add("flip");
      } else {
        pop.style.top = `${top}px`;
        pop.classList.remove("flip");
      }
    });
  }

  $("#newEntryBtn").addEventListener("click", () => {
    const entry = makeEmptyEntry();
    state.entries.unshift(entry);
    state.currentId = entry.id;
    persist();
    renderAll();
    finishNavigation();
    els.entryTitle.focus();
  });

  $("#backHomeBtn").addEventListener("click", showHome);
  els.exportEntryBtn.addEventListener("click", exportEntryMarkdown);
  els.importEntryBtn.addEventListener("click", openImportModal);
  els.importModalClose.addEventListener("click", closeImportModal);
  els.importCancelBtn.addEventListener("click", closeImportModal);
  els.importConfirmBtn.addEventListener("click", applyParsedImport);
  els.importText.addEventListener("input", () => { $("#importError").hidden = true; });

  // —— 清除批改（保留题目与我的版本原文） ——
  els.clearReviewBtn.addEventListener("click", () => {
    const entry = currentEntry();
    if (!entry) return;
    const ok = window.confirm(
      "将清除本篇文章的批改内容：\n\n· 我的版本评分（总分/四维/打分依据）\n· 范文版本及其评分\n· 评语\n· 错误标注\n· 素材沉淀\n· 思路与结构\n\n题目（原题/意思/题型/日期/来源/图片）、标题和「我的版本」原文会保留。\n\n确定清除吗？",
    );
    $("#entryMoreMenu").open = false;
    if (!ok) return;
    clearReviewContent(entry);
    removeEntryMaterials(entry);
    persist();
    renderAll();
    showToast("已清除批改内容（题目与我的版本保留）");
  });
  els.openLibraryBtn.addEventListener("click", showLibrary);
  els.libraryHomeBtn.addEventListener("click", showHome);

  els.editSummaryBtn.addEventListener("click", () => {
    state.editingSummary = true;
    renderSummary();
    els.summaryEditor.focus();
  });

  els.saveSummaryBtn.addEventListener("click", () => {
    state.examSummary = cleanEditorHtml(els.summaryEditor.innerHTML);
    state.editingSummary = false;
    persist();
    renderSummary();
  });

  $("#deleteEntryBtn").addEventListener("click", () => {
    const entry = currentEntry();
    if (!entry) return;
    $("#entryMoreMenu").open = false;
    if (!window.confirm(`确定删除「${entry.title || "未命名复盘"}」及其关联素材吗？`)) return;
    removeEntryMaterials(entry);
    state.entries = state.entries.filter((item) => item.id !== entry.id);
    state.currentId = "";
    persist();
    renderAll();
  });

  $$(".mode-tab").forEach((button) => {
    button.addEventListener("click", () => {
      state.mode = button.dataset.mode;
      state.currentId = "";
      persist();
      renderAll();
    });
  });

  els.typeFilter.addEventListener("change", renderEntryList);
  els.topicFilter.addEventListener("change", renderEntryList);
  let entrySearchTimer;
  els.entrySearch.addEventListener("input", () => {
    clearTimeout(entrySearchTimer);
    entrySearchTimer = setTimeout(renderEntryList, 150);
  });
  $("#clearEntryFilters").addEventListener("click", resetEntryFilters);

  els.entryList.addEventListener("click", (event) => {
    if (event.target.closest("[data-reset-entry-filters]")) {
      resetEntryFilters();
      return;
    }
    if (event.target.closest("[data-start-entry]")) {
      $("#newEntryBtn").click();
      return;
    }
    const card = event.target.closest("[data-entry-id]");
    if (!card) return;
    state.currentId = card.dataset.entryId;
    const entry = currentEntry();
    if (entry) state.mode = entry.mode;
    renderAll();
    finishNavigation();
  });

  // Custom selects commit via `change`, not `input`.
  [els.essayType, els.topicSelect].forEach((select) => {
    select.addEventListener("change", () => {
      saveEntryField(select);
      persist();
      renderEntryList();
    });
  });

  [els.entryTitle, els.promptText, els.practiceDate, els.entrySource, els.thinkingText, els.draftReasonTR, els.draftReasonCC, els.draftReasonLR, els.draftReasonGRA].forEach((input) => {
    input.addEventListener("input", () => {
      saveEntryField(input);
      persist();
      renderEntryList();
      if (input.classList.contains("dim-reason")) fitScoreReasons();
    });
  });

  els.entryTitle.addEventListener("mouseenter", () => {
    els.entryTitle.title = els.entryTitle.value;
  });

  // —— 四维评分 ——
  $("#addModelScore").addEventListener("click", () => {
    els.detailView.classList.add("model-score-editing");
    updateModelScoreControls(currentEntry());
    els.modelScore.__dd?.trigger.focus();
  });
  $("#draftReasonsPanel").addEventListener("toggle", fitScoreReasons);
  [els.draftScore, els.modelScore, els.draftScoreTR, els.draftScoreCC, els.draftScoreLR, els.draftScoreGRA, els.modelScoreTR, els.modelScoreCC, els.modelScoreLR, els.modelScoreGRA].forEach((select) => {
    select.addEventListener("change", () => {
      saveEntryField(select);
      updateScoreAvgs(currentEntry());
      updateModelScoreControls(currentEntry());
      renderEntryList();
      persist();
    });
  });

  els.draftScoreAvg.addEventListener("click", () => fillAvgInto(els.draftScore, currentEntry()?.draftScores));
  els.modelScoreAvg.addEventListener("click", () => fillAvgInto(els.modelScore, currentEntry()?.modelScores));

  function fillAvgInto(scoreSelect, scores) {
    const value = scoreAvgValue(scores);
    if (!value) {
      showToast("先填写四个维度的小分", "error");
      return;
    }
    scoreSelect.value = value;
    saveEntryField(scoreSelect);
    persist();
    renderAll();
    showToast(`已把四维均分 ${value} 填入总分`);
  }

  // —— 题目图片 ——
  els.taskImageInput.addEventListener("change", () => {
    const file = els.taskImageInput.files?.[0];
    const entry = currentEntry();
    if (!file || !entry) return;
    compressImage(file)
      .then((dataUrl) => {
        entry.taskImage = dataUrl;
        persist();
        renderTaskImage(entry);
        showToast("图片已压缩（≤1600px · JPEG）后保存");
      })
      .catch((error) => {
        showToast(`图片处理失败：${error.message}`, "error");
      });
  });

  els.removeTaskImageBtn.addEventListener("click", () => {
    const entry = currentEntry();
    if (!entry) return;
    if (!window.confirm("确定移除这张题目图片吗？")) return;
    entry.taskImage = "";
    els.taskImageInput.value = "";
    persist();
    renderTaskImage(entry);
  });

  els.taskImagePreview.addEventListener("click", () => {
    const entry = currentEntry();
    if (!entry?.taskImage) return;
    els.imageModalImg.src = entry.taskImage;
    els.imageModal.classList.remove("hidden");
  });

  els.imageModalClose.addEventListener("click", closeImageModal);
  els.imageModal.addEventListener("click", (event) => {
    if (event.target === els.imageModal) closeImageModal();
  });

  // —— 富文本编辑器 ——
  [els.draftEditor, els.modelEditor].forEach((editor) => {
    editor.addEventListener("input", () => {
      saveEntryField(editor);
      updateStats();
      persist();
    });
    editor.addEventListener("mouseup", () => showToolbarForSelection(editor));
    editor.addEventListener("keyup", () => showToolbarForSelection(editor));
  });

  // 所有富文本框统一处理：粘贴纯文本、点击高亮弹出清除浮层
  document.addEventListener("paste", (event) => {
    const field = event.target.closest?.(".rich-field, .rich-editor");
    if (!field || event.defaultPrevented) return;
    event.preventDefault();
    const text = event.clipboardData?.getData("text/plain") || "";
    if (!text) return;
    insertPlainText(field, text);
    if (field.classList.contains("rich-editor")) updateStats();
    saveEntryField(field);
    persist();
  });

  document.addEventListener("click", (event) => {
    if (event.target.closest("#highlightToolbar")) return;
    const span = event.target.closest?.("[data-highlight]");
    if (span && span.closest(".rich-field, .rich-editor") && !span.closest("#materialDialog")) {
      showHighlightToolbar(span);
    } else {
      hideHighlightToolbar();
    }
  });

  document.addEventListener("selectionchange", () => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;
    const editor = selection.anchorNode?.parentElement?.closest?.(".rich-field, .rich-editor");
    if (editor && !editor.closest("#materialDialog")) showToolbarForSelection(editor);
  });

  document.addEventListener("pointerdown", (event) => {
    if (event.target.closest(".selection-toolbar")) return;
    if (event.target.closest(".highlight-toolbar")) return;
    if (event.target.closest(".dd, .dd-panel")) return;
    if (!event.target.closest(".theme-popover, #themeToggleBtn, #fontPopover, #fontSizeBtn")) {
      closeThemePopover();
      closeFontPopover();
    }
    if (event.target.closest(".rich-field, .rich-editor")) {
      window.setTimeout(() => {
        const selection = window.getSelection();
        if (!selection || selection.isCollapsed) hideToolbar();
      }, 60);
      return;
    }
    hideToolbar();
    hideHighlightToolbar();
    closeAllSelects();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      const menu = event.target.closest?.(".detail-item-menu[open]");
      if (menu) {
        menu.open = false;
        menu.querySelector("summary").focus({ preventScroll: true });
      }
      hideToolbar();
      hideHighlightToolbar();
      closeImageModal();
      $("#entryMoreMenu").open = false;
      closeAllSelects();
      closeThemePopover();
      closeFontPopover();
    }
  });

  window.addEventListener("scroll", (event) => {
    if (event.target === document) closeAllSelects();
  }, true);
  window.addEventListener("resize", () => {
    closeAllSelects();
    fitScoreReasons();
  });

  els.selectionToolbar.addEventListener("pointerdown", (event) => event.preventDefault());
  els.highlightToolbar.addEventListener("pointerdown", (event) => event.preventDefault());

  els.selectionToolbar.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.highlight) applyHighlight(button.dataset.highlight);
    if (button.dataset.bold !== undefined) applyInlineFormat("bold");
    if (button.dataset.italic !== undefined) applyInlineFormat("italic");
    if (button.dataset.addCorrection) addSelectionToCorrection(button.dataset.addCorrection);
    if (button.dataset.addBank) addSelectionToBank(button.dataset.addBank);
  });

  els.clearHighlightBtn.addEventListener("click", clearHighlightAt);

  // —— 打字练习 ——
  els.typingBtn.addEventListener("click", openTypingModal);
  els.typingModalClose.addEventListener("click", closeTypingModal);
  els.typingRestartBtn.addEventListener("click", loadTypingEssay);
  els.typingEntrySelect.addEventListener("change", loadTypingEssay);
  els.typingInput.addEventListener("input", handleTypingInput);
  els.typingModal.addEventListener("close", stopTypingTimer);

  // —— 评语模块 ——
  els.addEvalSectionBtn.addEventListener("click", (event) => {
    event.preventDefault();
    addEvaluationSection("");
  });

  els.evaluationList.addEventListener("input", (event) => {
    const target = event.target.closest(".eval-section-title, .eval-section-body");
    if (!target) return;
    saveEntryField(target);
    persist();
  });

  els.evaluationList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-eval]");
    if (!button) return;
    const section = button.closest(".eval-section");
    if (!section) return;
    const index = Number(section.dataset.index);
    const entry = currentEntry();
    if (!entry || !entry.evaluation || !window.confirm("确定删除这段评语吗？")) return;
    entry.evaluation.splice(index, 1);
    persist();
    renderEvaluation(entry);
  });

  $("#addCorrectionBtn").addEventListener("click", (event) => {
    event.preventDefault();
    openCorrectionEditor(null);
  });

  // —— 错误标注筛选 ——
  els.correctionFilterBar.addEventListener("click", (event) => {
    const button = event.target.closest("[data-kind], [data-kind-all]");
    if (!button) return;
    if (button.dataset.kindAll !== undefined) {
      CORRECTION_KINDS.forEach((item) => (state.correctionFilter[item.kind] = true));
    } else {
      const kind = button.dataset.kind;
      state.correctionFilter[kind] = state.correctionFilter[kind] === false;
    }
    persist();
    renderCorrections();
  });

  els.correctionList.addEventListener("input", (event) => {
    saveEntryField(event.target);
  });

  els.correctionList.addEventListener("change", (event) => {
    const draft = currentCorrectionDraft();
    if (!draft || !event.target.matches('.correction-editor [data-correction="kind"]')) return;
    const kind = event.target.value;
    if (kind === draft.initial.kind) delete draft.edits.kind;
    else draft.edits.kind = kind;
    event.target.closest(".correction-editor").style.setProperty("--kind-color", kindColor(kind));
  });

  els.correctionList.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    const entry = currentEntry();
    const item = button?.closest(".correction-item");
    if (!item || !entry) return;
    const index = Number(item.dataset.index);
    const correction = entry.corrections?.[index];
    if (button.hasAttribute("data-toggle-correction-note")) {
      const expanded = button.closest(".correction-note").classList.toggle("expanded");
      button.textContent = expanded ? "收起全文" : "展开全文";
      button.setAttribute("aria-expanded", String(expanded));
      return;
    }
    if (button.hasAttribute("data-cancel-correction") || button.hasAttribute("data-commit-correction")) {
      const draft = currentCorrectionDraft();
      if (!draft) return;
      let focusIndex = index;
      closeToolbarFully();
      hideHighlightToolbar();
      correctionDraft = null;
      if (button.hasAttribute("data-commit-correction")) {
        if (draft.original) Object.assign(draft.original, draft.edits);
        else {
          const saved = { ...draft.initial, ...draft.edits };
          focusIndex = (entry.corrections ||= []).push(saved) - 1;
          state.correctionFilter[saved.kind] = true;
        }
        persist();
        renderMetrics();
        showToast("错误标注已保存");
      }
      renderCorrections();
      (els.correctionList.querySelector(`.correction-item[data-index="${focusIndex}"] [data-edit-correction]`) ||
        $("#addCorrectionBtn")).focus({ preventScroll: true });
      return;
    }
    if (!correction) return;
    if (button.hasAttribute("data-edit-correction")) {
      openCorrectionEditor(correction);
      return;
    }
    if (button.hasAttribute("data-save-correction-material")) {
      button.closest("details").open = false;
      openMaterialFromCorrection(correction, entry);
      return;
    }
    if (!button.hasAttribute("data-remove-correction") || !window.confirm("确定删除这条错误标注吗？")) return;
    entry.corrections.splice(index, 1);
    persist();
    renderCorrections();
    renderMetrics();
  });

  els.highlightLegend.addEventListener("input", (event) => {
    const color = event.target.dataset.highlightLabel;
    if (!color) return;
    state.highlightLabels[color] = event.target.value;
    persist();
  });
}

/* ---------------- 工具函数：图片弹窗 / 富文本 / 高亮 ---------------- */

function closeImageModal() {
  els.imageModal.classList.add("hidden");
  els.imageModalImg.removeAttribute("src");
}

/* 题目图片压缩：等比缩放到 maxWidth 以内，转 JPEG 输出。
 * 原图（尤其手机截图）base64 后可到 3-5MB，会把 localStorage 配额撑爆；
 * 压缩后通常 <300KB。 */
function compressImage(file, maxWidth = 1600, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("图片读取失败"));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        // JPEG 不支持透明通道，先铺白底再绘制
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function insertPlainText(editor, text) {
  const selection = window.getSelection();
  if (!selection || !selection.rangeCount) {
    editor.appendChild(document.createTextNode(text));
    return;
  }
  const range = selection.getRangeAt(0);
  if (!editor.contains(range.commonAncestorContainer)) {
    editor.appendChild(document.createTextNode(text));
    return;
  }
  // execCommand("insertText") 可被原生 Ctrl+Z 撤销
  const ok = document.execCommand("insertText", false, text);
  if (!ok) {
    range.deleteContents();
    const node = document.createTextNode(text);
    range.insertNode(node);
    range.setStartAfter(node);
    range.setEndAfter(node);
    selection.removeAllRanges();
    selection.addRange(range);
  }
}

function showToolbarForSelection(editor) {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !editor.contains(selection.anchorNode)) return;
  const text = selection.toString().trim();
  if (!text) return;

  state.selectedEditor = editor;
  state.selectedText = text;
  hideHighlightToolbar();
  // 仅作文编辑器显示"加入错误标注/素材沉淀"，其他输入框只保留高亮与加粗斜体
  const isEssay = editor.classList.contains("rich-editor");
  els.toolbarCorrectionGroup.classList.toggle("hidden", !isEssay);
  els.toolbarBankGroup.classList.toggle("hidden", !isEssay);
  els.selectionToolbar.classList.remove("hidden");
  const rect = selection.getRangeAt(0).getBoundingClientRect();
  const toolbarWidth = els.selectionToolbar.offsetWidth || 180;
  const left = Math.min(window.innerWidth - toolbarWidth - 10, rect.right + 12);
  const top = Math.min(window.innerHeight - 240, Math.max(10, rect.bottom + 8));
  els.selectionToolbar.style.left = `${Math.max(8, left)}px`;
  els.selectionToolbar.style.top = `${Math.max(8, top)}px`;
}

function hideToolbar() {
  els.selectionToolbar.classList.add("hidden");
  state.selectedText = "";
}

/* 加粗/斜体：execCommand 走原生撤销栈，作用于当前选区 */
function applyInlineFormat(command) {
  if (!state.selectedEditor) return;
  const ok = document.execCommand(command, false, null);
  if (ok) {
    saveEntryField(state.selectedEditor);
    persist();
  }
  hideToolbar();
}

function applyHighlight(color) {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !state.selectedEditor) return;
  const range = selection.getRangeAt(0);
  const editor = state.selectedEditor;
  if (!editor.contains(range.commonAncestorContainer)) return;

  // 取选区内容并去掉内部已有高亮，包上新 span。
  // 用 execCommand("insertHTML") 插入，使该操作进入浏览器原生撤销栈（Ctrl+Z 可撤销）。
  const container = document.createElement("div");
  container.appendChild(stripHighlights(range.cloneContents()));
  const span = document.createElement("span");
  span.style.backgroundColor = color;
  span.dataset.highlight = color;
  span.innerHTML = container.innerHTML;
  const ok = document.execCommand("insertHTML", false, span.outerHTML);
  if (!ok) {
    // 兜底：手动替换选区
    const fragment = stripHighlights(range.extractContents());
    span.innerHTML = "";
    span.appendChild(fragment);
    range.insertNode(span);
  }
  editor.normalize();
  selection.removeAllRanges();
  saveEntryField(editor);
  persist();
  hideToolbar();
}

/* 点击已高亮文字：弹出"清除高亮"浮层 */
function showHighlightToolbar(span) {
  if (!span || !span.isConnected) return;
  state.highlightTarget = span;
  hideToolbar();
  const rect = span.getBoundingClientRect();
  const toolbarWidth = 100;
  const left = Math.max(8, Math.min(rect.left + rect.width / 2 - toolbarWidth / 2, window.innerWidth - toolbarWidth - 8));
  const top = rect.bottom + 6;
  els.highlightToolbar.style.left = `${left}px`;
  els.highlightToolbar.style.top = `${top + 44 > window.innerHeight ? Math.max(8, rect.top - 44) : top}px`;
  els.highlightToolbar.classList.remove("hidden");
}

function hideHighlightToolbar() {
  els.highlightToolbar.classList.add("hidden");
  state.highlightTarget = null;
}

/* 清除点击的那一段高亮（unwrap span，保留文字） */
function clearHighlightAt() {
  const span = state.highlightTarget;
  if (!span || !span.isConnected) return;
  const editor = span.closest(".rich-editor, .rich-field");
  const parent = span.parentNode;
  while (span.firstChild) parent.insertBefore(span.firstChild, span);
  parent.removeChild(span);
  if (editor) editor.normalize();
  saveEntryField(editor);
  persist();
  hideHighlightToolbar();
}

function stripHighlights(fragment) {
  fragment.querySelectorAll?.("[data-highlight]").forEach((node) => {
    node.replaceWith(...Array.from(node.childNodes));
  });
  return fragment;
}

function addSelectionToCorrection(field) {
  if (!state.selectedText) return;
  const correction = { source: "", fix: "", comment: "", kind: "词汇" };
  correction[field] = state.selectedText;
  addCorrection(correction);
  closeToolbarFully();
}

function addSelectionToBank(category) {
  const entry = currentEntry();
  if (!entry || !state.selectedText) return;
  const contentHtml = textToHtml(state.selectedText);
  closeToolbarFully();
  openMaterialEditor({ category, sourceEntryId: entry.id, sourceField: "selection", contentHtml });
}

function closeToolbarFully() {
  hideToolbar();
  window.getSelection()?.removeAllRanges();
  document.activeElement?.blur?.();
}

function addCorrection(correction) {
  const entry = currentEntry();
  if (!entry) return;
  entry.corrections.push(correction);
  // 确保刚添加的类型一定可见
  state.correctionFilter[correction.kind] = true;
  persist();
  renderCorrections();
  renderMetrics();
}

/* ---------------- 富文本清洗 ---------------- */

function cleanEditorHtml(html) {
  const div = document.createElement("div");
  div.innerHTML = html || "";
  div.querySelectorAll("script, style").forEach((node) => node.remove());
  div.querySelectorAll("*").forEach((node) => {
    const highlight = HIGHLIGHT_COLOR_MIGRATIONS[node.dataset?.highlight] || node.dataset?.highlight || "";
    const highlightColor = highlight || node.style?.backgroundColor || "";
    [...node.attributes].forEach((attr) => node.removeAttribute(attr.name));
    if (highlight) {
      node.dataset.highlight = highlight;
      node.style.backgroundColor = highlightColor;
    }
  });
  return div.innerHTML;
}

/* ---------------- 自适应高度（提示区等） ---------------- */

/* ---------------- 启动 ---------------- */

function init() {
  const savedWorkspace = readWorkspace();
  const startup = $("#startupStatus");
  loadPreferences();
  applyTheme(state.theme);
  applyFontScale(state.fontScale);
  bindEvents();
  bindMaterialEvents();
  renderThemeSwatches();
  renderFontSizeOptions();
  // 加粗/斜体用 <b>/<i> 标签而非内联样式，便于清洗与存储
  document.execCommand("styleWithCSS", false, false);

  // 页面关闭/隐藏前把防抖中的写入立即落盘，避免丢最后几秒的输入
  window.addEventListener("beforeunload", () => {
    if ($("#workspace").hasAttribute("aria-busy")) return;
    clearTimeout(persistTimer);
    flushPersist();
  });
  window.addEventListener("pagehide", () => {
    if ($("#workspace").hasAttribute("aria-busy")) return;
    clearTimeout(persistTimer);
    flushPersist();
  });

  // 增强静态下拉框
  [
    els.typeFilter,
    els.topicFilter,
    els.essayType,
    els.topicSelect,
    els.draftScore,
    els.modelScore,
    els.draftScoreTR,
    els.draftScoreCC,
    els.draftScoreLR,
    els.draftScoreGRA,
    els.modelScoreTR,
    els.modelScoreCC,
    els.modelScoreLR,
    els.modelScoreGRA,
  ].forEach(enhanceSelect);

  renderSyncStatus();

  if (!CSS.supports("field-sizing", "content")) {
    let width;
    const observer = new ResizeObserver(([item]) => {
      if (item.contentRect.width === width) return;
      width = item.contentRect.width;
      fitScoreReasons();
    });
    observer.observe(els.draftEditor);
  }

  restoreFileBinding().then((restored) => {
    if (!restored) {
      loadLocalEntries();
      applyTheme(state.theme);
      applyFontScale(state.fontScale);
      renderAll();
      renderSyncStatus();
    }
    restoreWorkspace(savedWorkspace);
    fitScoreReasons();
  }).catch((error) => {
    showToast(`数据加载失败：${error.message}`, "error");
    renderAll();
  }).finally(() => {
    startup.hidden = true;
    $("#workspace").removeAttribute("aria-busy");
    $("#workspace").inert = false;
    $("#dataToolsBtn").disabled = false;
    $("#homeDataToolsBtn").disabled = false;
  });
}

init();
