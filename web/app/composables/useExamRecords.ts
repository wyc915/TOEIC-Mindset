const KEY = 'toeic-mindset:exams'

/** 一份模擬考的作答紀錄 */
export interface ExamRecord {
  /** 題目 id → 選項 */
  answers: Record<string, string>
  startedAt: number
  /** 交卷時間；有值代表已交卷，之後不能再作答 */
  submittedAt?: number
  /** 交卷時的分數 */
  score?: number
  total?: number
}

/** 模擬考紀錄存於瀏覽器 localStorage，每份只能作答一次（沒有清除功能） */
export function useExamRecords() {
  const records = useState<Record<string, ExamRecord>>('exam-records', () => ({}))
  const loaded = useState('exam-records-loaded', () => false)

  if (import.meta.client && !loaded.value) {
    loaded.value = true
    try {
      records.value = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}
    } catch {
      records.value = {}
    }
  }

  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(records.value))
    } catch {
      /* 無痕模式等情況忽略 */
    }
  }

  const start = (slug: string) => {
    if (records.value[slug]) return
    records.value = { ...records.value, [slug]: { answers: {}, startedAt: Date.now() } }
    save()
  }

  const answer = (slug: string, id: string, key: string) => {
    const r = records.value[slug]
    if (!r || r.submittedAt) return
    records.value = { ...records.value, [slug]: { ...r, answers: { ...r.answers, [id]: key } } }
    save()
  }

  const submit = (slug: string, score: number, total: number) => {
    const r = records.value[slug]
    if (!r || r.submittedAt) return
    records.value = { ...records.value, [slug]: { ...r, submittedAt: Date.now(), score, total } }
    save()
  }

  return { records, start, answer, submit }
}
