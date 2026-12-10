const KEY = 'toeic-mindset:quiz'

/** 每章練習題的作答紀錄：{ [章節 slug]: { [題目 id]: 選項 } }，存於瀏覽器 localStorage */
type Records = Record<string, Record<string, string>>

/** 作答紀錄（全站共用、可即時反映到左側選單）；儲存位置與格式維持不變 */
export function useQuizRecords() {
  const records = useState<Records>('quiz-records', () => ({}))
  const loaded = useState('quiz-records-loaded', () => false)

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

  const get = (slug: string): Record<string, string> => records.value[slug] ?? {}
  const set = (slug: string, id: string, key: string) => {
    records.value = { ...records.value, [slug]: { ...get(slug), [id]: key } }
    save()
  }
  const clear = (slug: string) => {
    const next = { ...records.value }
    delete next[slug]
    records.value = next
    save()
  }
  /** 本章練習題是否全部作答完畢 */
  const isComplete = (slug: string, quizIds?: string[]) => {
    if (!quizIds?.length) return false
    const r = get(slug)
    return quizIds.every((id) => r[id])
  }

  /** 本章得分（百分制，未作答以 0 分計）；尚未作答任何題目時回傳 null */
  const score = (slug: string, quizIds?: string[], quizAnswers?: string[]): number | null => {
    if (!quizIds?.length || !quizAnswers?.length) return null
    const r = get(slug)
    if (!quizIds.some((id) => r[id])) return null
    const correct = quizIds.filter((id, i) => r[id] && r[id] === quizAnswers[i]).length
    return Math.round((correct / quizIds.length) * 100)
  }

  return { records, get, set, clear, isComplete, score }
}
