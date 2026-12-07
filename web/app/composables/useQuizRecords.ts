const KEY = 'toeic-mindset:quiz'

/** 每章練習題的作答紀錄：{ [章節 slug]: { [題目 id]: 選項 } }，存於瀏覽器 localStorage */
type Records = Record<string, Record<string, string>>

function load(): Records {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}
  } catch {
    return {}
  }
}

function save(r: Records) {
  try {
    localStorage.setItem(KEY, JSON.stringify(r))
  } catch {
    /* 無痕模式等情況忽略 */
  }
}

export function useQuizRecords() {
  const get = (slug: string): Record<string, string> => (import.meta.client ? (load()[slug] ?? {}) : {})
  const set = (slug: string, id: string, key: string) => {
    const r = load()
    r[slug] = { ...(r[slug] ?? {}), [id]: key }
    save(r)
  }
  const clear = (slug: string) => {
    const r = load()
    delete r[slug]
    save(r)
  }
  return { get, set, clear }
}
