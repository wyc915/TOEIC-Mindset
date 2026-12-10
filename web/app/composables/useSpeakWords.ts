/** 單字表發音：用瀏覽器內建語音（Web Speech API）唸英文，不需音檔 */
const SPEAK_HEADERS = ['單字', '搭配', '字組']

/** 從表格儲存格取出要唸的英文：去掉中文與符號，斜線分隔的字改成逗號停頓 */
export function speakText(raw: string): string {
  return raw
    .replace(/[　-〿㐀-鿿＀-￯]+/g, ' ')
    .replace(/[+()（）]/g, ' ')
    .replace(/\s*\/\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .replace(/(,\s*)+/g, ', ')
    .replace(/^[\s,]+|[\s,]+$/g, '')
}

export function useSpeakWords() {
  const supported = () => import.meta.client && 'speechSynthesis' in window

  function pickVoice(): SpeechSynthesisVoice | undefined {
    const voices = window.speechSynthesis.getVoices()
    return voices.find((v) => v.lang === 'en-US' && /natural|online/i.test(v.name))
      ?? voices.find((v) => v.lang === 'en-US')
      ?? voices.find((v) => v.lang.startsWith('en'))
  }

  function speak(text: string) {
    if (!supported() || !text) return
    const synth = window.speechSynthesis
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'en-US'
    u.rate = 0.9
    const voice = pickVoice()
    if (voice) u.voice = voice
    synth.speak(u)
  }

  /** 在表頭為「單字 / 搭配 / 字組」的欄位，每格加上發音按鈕 */
  function decorate(root: ParentNode) {
    if (!supported()) return
    window.speechSynthesis.getVoices() // 觸發部分瀏覽器預先載入語音清單
    root.querySelectorAll('table').forEach((table) => {
      const heads = [...table.querySelectorAll('thead th')].map((th) => th.textContent?.trim() ?? '')
      const cols = heads.map((h, i) => (SPEAK_HEADERS.includes(h) ? i : -1)).filter((i) => i >= 0)
      if (!cols.length) return
      table.querySelectorAll('tbody tr').forEach((tr) => {
        cols.forEach((i) => {
          const td = tr.children[i] as HTMLElement | undefined
          if (!td || td.querySelector('.speak-btn')) return
          const text = speakText(td.textContent ?? '')
          if (!/[a-z]/i.test(text)) return
          const btn = document.createElement('button')
          btn.type = 'button'
          btn.className = 'speak-btn'
          btn.dataset.say = text
          btn.title = `唸出：${text}`
          btn.setAttribute('aria-label', `唸出 ${text}`)
          btn.innerHTML = '<span class="mdi mdi-volume-high"></span>'
          td.appendChild(btn)
        })
      })
    })
  }

  return { speak, decorate }
}
