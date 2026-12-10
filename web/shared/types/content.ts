/** 章節基本資訊（列表、導覽用） */
export interface ChapterMeta {
  slug: string
  /** 章節序號；名詞速查等附錄為 null */
  order: number | null
  title: string
  summary: string
  /** 本章可點選作答的練習題 id（用來判斷是否全部作答完畢） */
  quizIds?: string[]
  /** 與 quizIds 對應的正確答案 */
  quizAnswers?: string[]
}

export interface TocItem {
  id: string
  text: string
  level: 2 | 3
}

/** 單一章節完整內容 */
export interface Chapter extends ChapterMeta {
  html: string
  toc: TocItem[]
  prev: ChapterMeta | null
  next: ChapterMeta | null
}

/** 全站搜尋索引：以 h2 段落為單位 */
export interface SearchEntry {
  slug: string
  chapterTitle: string
  heading: string
  anchor: string
  text: string
}

export interface HomeContent {
  learningPathHtml: string
}

/** 模擬考基本資訊 */
export interface ExamMeta {
  slug: string
  no: number
  title: string
  summary: string
  total: number
}

export interface ExamQuestion {
  id: string
  no: number
  /** 題幹（HTML） */
  stem: string
  options: { key: string; text: string }[]
  answer: string
  /** 詳解（HTML） */
  explanation: string
  /** 對應複習章節 */
  chapter: { slug: string; title: string } | null
}

export interface Exam extends ExamMeta {
  introHtml: string
  questions: ExamQuestion[]
}

/**
 * 內容來源介面。
 * 畫面只依賴這個介面，目前由 Markdown 實作；
 * 之後改接 PostgreSQL 時新增另一個實作即可，前端不需修改。
 */
export interface ContentRepository {
  listChapters(): Promise<ChapterMeta[]>
  getChapter(slug: string): Promise<Chapter | null>
  getSearchIndex(): Promise<SearchEntry[]>
  getHome(): Promise<HomeContent>
  listExams(): Promise<ExamMeta[]>
  getExam(slug: string): Promise<Exam | null>
}
