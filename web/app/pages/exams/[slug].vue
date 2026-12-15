<script setup lang="ts">
import type { Exam, ExamQuestion } from '#shared/types/content'

const route = useRoute()
const slug = computed(() => String(route.params.slug))
const { data: exam, error } = await useFetch<Exam>(() => `/api/exams/${slug.value}`, { key: `exam-${slug.value}` })
if (error.value || !exam.value) {
  throw createError({ statusCode: 404, statusMessage: '找不到模擬考', fatal: true })
}

useHead(() => ({
  title: `${exam.value?.title}｜TOEIC Mindset`,
  meta: [{ name: 'description', content: exam.value?.summary ?? '' }],
}))

const onContentClick = useInternalLinks()
const { records, start, answer, submit } = useExamRecords()
const record = computed(() => records.value[slug.value])
const status = computed(() => (!record.value ? 'new' : record.value.submittedAt ? 'done' : 'doing'))
const questions = computed(() => exam.value?.questions ?? [])
const isReading = computed(() => exam.value?.part === 'Part 7')
const total = computed(() => questions.value.length)
const answered = computed(() => questions.value.filter((q) => record.value?.answers[q.id]).length)
const correctCount = computed(
  () => questions.value.filter((q) => record.value?.answers[q.id] === q.answer).length,
)

// 計時（只顯示，不強制交卷）
const now = ref(Date.now())
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => (timer = setInterval(() => (now.value = Date.now()), 1000)))
onBeforeUnmount(() => clearInterval(timer))
const elapsedMs = computed(() => {
  const r = record.value
  if (!r) return 0
  return Math.max(0, (r.submittedAt ?? now.value) - r.startedAt)
})
function fmt(ms: number) {
  const s = Math.floor(ms / 1000)
  const h = Math.floor(s / 3600)
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}
const overTime = computed(() => elapsedMs.value > (exam.value?.minutes ?? 10) * 60 * 1000)

function choose(q: ExamQuestion, key: string) {
  if (status.value !== 'doing') return
  answer(slug.value, q.id, key)
}

const confirmOpen = ref(false)
function doSubmit() {
  submit(slug.value, correctCount.value, total.value)
  confirmOpen.value = false
  nextTick(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
}

// 交卷後：成績分析
const percent = computed(() => (total.value ? Math.round((correctCount.value / total.value) * 100) : 0))
const comment = computed(() => {
  const p = percent.value
  if (isReading.value) {
    if (p >= 85) return '閱讀理解很穩定，接下來把重點放在速度與長文章。'
    if (p >= 70) return '大部分的線索都抓得到，再針對下方錯較多的題型練習。'
    if (p >= 55) return '基本資訊找得到，建議對照詳解中的「依據」，練習辨認換句話說。'
    return '建議先複習第 13 章的解題流程，再逐題回文章找出答案的依據。'
  }
  if (p >= 90) return '非常穩定，Part 5 已達 650 以上的水準。'
  if (p >= 75) return 'Part 5 已達 550 的穩定水準，再把錯題章節補強就能往 650 衝。'
  if (p >= 60) return '接近 550 的門檻，建議先複習下方錯題較多的章節。'
  return '建議先回到基礎章節（詞性、時態、語態）把核心觀念補齊。'
})
const weakChapters = computed(() => {
  const map = new Map<string, { slug: string; title: string; wrong: number }>()
  for (const q of questions.value) {
    if (!q.chapter || record.value?.answers[q.id] === q.answer) continue
    const c = map.get(q.chapter.slug) ?? { ...q.chapter, wrong: 0 }
    c.wrong++
    map.set(q.chapter.slug, c)
  }
  return [...map.values()].sort((a, b) => b.wrong - a.wrong || a.slug.localeCompare(b.slug))
})
/** Part 7：各題型錯題數 */
const weakTypes = computed(() => {
  const map = new Map<string, { type: string; wrong: number; total: number }>()
  for (const q of questions.value) {
    if (!q.type) continue
    const t = map.get(q.type) ?? { type: q.type, wrong: 0, total: 0 }
    t.total++
    if (record.value?.answers[q.id] !== q.answer) t.wrong++
    map.set(q.type, t)
  }
  return [...map.values()].filter((t) => t.wrong).sort((a, b) => b.wrong - a.wrong)
})
const filter = ref<'all' | 'wrong'>('all')
const shown = computed(() =>
  status.value === 'done' && filter.value === 'wrong'
    ? questions.value.filter((q) => record.value?.answers[q.id] !== q.answer)
    : questions.value,
)

/** 依閱讀題組分組；Part 5 沒有文章，全部放在同一組 */
const groups = computed(() => {
  if (!isReading.value) return [{ key: 'all', passage: null, questions: shown.value }]
  return (exam.value?.passages ?? [])
    .map((passage, i) => ({ key: `p${i}`, passage, questions: shown.value.filter((q) => q.passage === i) }))
    .filter((g) => g.questions.length)
})

function quizClass(q: ExamQuestion) {
  if (status.value !== 'done') return {}
  const ok = record.value?.answers[q.id] === q.answer
  return { 'is-done': true, 'is-correct': ok, 'is-wrong': !ok }
}
function optClass(q: ExamQuestion, key: string) {
  const mine = record.value?.answers[q.id]
  if (status.value !== 'done') return { selected: mine === key }
  return { correct: key === q.answer, wrong: key === mine && key !== q.answer }
}
</script>

<template>
  <v-container v-if="exam" class="page py-6">
    <div class="exam-wrap" :class="{ 'is-reading': isReading }">
      <header class="mb-6">
        <v-chip size="small" color="primary" variant="tonal" prepend-icon="mdi-clipboard-text-clock-outline" class="mb-3">
          模擬考 · {{ exam.part }}
        </v-chip>
        <h1 class="chapter-title">{{ exam.title }}</h1>
        <p class="text-body-large text-medium-emphasis mt-2">{{ exam.summary }}</p>
      </header>

      <ClientOnly>
        <template #fallback>
          <div class="d-flex justify-center py-10"><v-progress-circular indeterminate color="primary" /></div>
        </template>

        <!-- 尚未開始 -->
        <v-card v-if="status === 'new'" color="surface-container" rounded="xl" flat class="pa-6">
          <!-- eslint-disable-next-line vue/no-v-html -->
          <div class="md-content" v-html="exam.introHtml" />
          <v-alert type="info" variant="tonal" density="comfortable" class="my-4" rounded="lg">
            按下開始後會開始計時。交卷前可以修改答案，<b>交卷後就不能再作答</b>。作答紀錄存在這個瀏覽器。
          </v-alert>
          <v-btn color="primary" size="large" rounded="lg" prepend-icon="mdi-play" @click="start(slug)">開始作答</v-btn>
        </v-card>

        <template v-else>
          <!-- 成績 -->
          <v-card v-if="status === 'done'" color="surface-container" rounded="xl" flat class="pa-6 mb-6">
            <div class="d-flex flex-wrap align-center ga-6">
              <div class="score-ring">
                <v-progress-circular
                  :model-value="percent"
                  :color="percent >= 75 ? 'success' : percent >= 60 ? 'warning' : 'error'"
                  size="112"
                  width="10"
                >
                  <div class="text-center">
                    <div class="text-headline-small font-weight-bold">{{ correctCount }}</div>
                    <div class="text-caption text-medium-emphasis">/ {{ total }} 題</div>
                  </div>
                </v-progress-circular>
              </div>
              <div class="flex-grow-1" style="min-width: 220px">
                <div class="text-title-large font-weight-medium mb-1">答對率 {{ percent }}%</div>
                <div class="text-body-medium text-medium-emphasis mb-2">
                  作答時間 {{ fmt(elapsedMs) }}（建議 {{ exam.minutes }}:00 內）· 交卷於
                  {{ new Date(record!.submittedAt!).toLocaleString('zh-TW', { hour12: false }) }}
                </div>
                <div class="text-body-large">{{ comment }}</div>
                <div class="text-caption text-medium-emphasis mt-1">※ 僅就本份 {{ exam.part }} 練習的表現提供參考，非官方分數換算。</div>
              </div>
            </div>
            <div v-if="weakTypes.length" class="mt-5">
              <div class="text-title-small mb-2">各題型錯題數</div>
              <div class="d-flex flex-wrap ga-2">
                <v-chip v-for="t in weakTypes" :key="t.type" color="warning" variant="tonal">
                  {{ t.type }}：錯 {{ t.wrong }} / {{ t.total }} 題
                </v-chip>
              </div>
            </div>
            <div v-if="weakChapters.length" class="mt-5">
              <div class="text-title-small mb-2">錯題對應章節（點擊回去複習）</div>
              <div class="d-flex flex-wrap ga-2">
                <v-chip
                  v-for="c in weakChapters"
                  :key="c.slug"
                  :to="`/chapters/${c.slug}`"
                  :prepend-icon="chapterIcon(c.slug)"
                  color="error"
                  variant="tonal"
                >
                  {{ c.title }}：錯 {{ c.wrong }} 題
                </v-chip>
              </div>
            </div>
            <v-btn-toggle v-model="filter" mandatory color="primary" variant="outlined" density="comfortable" rounded="lg" class="mt-5">
              <v-btn value="all">全部題目</v-btn>
              <v-btn value="wrong" :disabled="correctCount === total">只看錯題（{{ total - correctCount }}）</v-btn>
            </v-btn-toggle>
          </v-card>

          <!-- 作答中狀態列 -->
          <v-sheet v-if="status === 'doing'" class="exam-bar" color="surface-container-high" rounded="lg" elevation="2">
            <span class="d-flex align-center ga-1">
              <v-icon icon="mdi-pencil-outline" size="18" />已作答 <b>{{ answered }}</b> / {{ total }}
            </span>
            <span class="d-flex align-center ga-1" :class="{ 'text-warning': overTime }">
              <v-icon icon="mdi-timer-outline" size="18" />{{ fmt(elapsedMs) }}
            </span>
            <v-spacer />
            <v-btn color="primary" rounded="lg" prepend-icon="mdi-send" @click="confirmOpen = true">交卷</v-btn>
          </v-sheet>

          <div class="md-content exam-questions">
            <div v-for="g in groups" :key="g.key" :class="{ 'reading-group': g.passage }">
              <div v-if="g.passage" class="reading-passage" tabindex="0" :aria-label="g.passage.title">
                <div class="reading-title">{{ g.passage.title }}</div>
                <section v-for="d in g.passage.docs" :key="d.label" class="reading-doc">
                  <div class="reading-label">{{ d.label }}</div>
                  <!-- eslint-disable-next-line vue/no-v-html -->
                  <div v-html="d.html" />
                </section>
                <p v-if="status === 'done'" class="reading-gist"><b>大意：</b>{{ g.passage.gist }}</p>
              </div>
              <div class="reading-questions">
                <div v-for="q in g.questions" :id="q.id" :key="q.id" class="quiz" :class="quizClass(q)">
                  <div class="quiz-q">
                    <span class="quiz-no">Q{{ q.no }}.</span>
                    <!-- eslint-disable-next-line vue/no-v-html -->
                    <span v-html="q.stem" />
                  </div>
                  <div class="quiz-opts">
                    <button
                      v-for="o in q.options"
                      :key="o.key"
                      type="button"
                      class="quiz-opt"
                      :class="optClass(q, o.key)"
                      :aria-pressed="record?.answers[q.id] === o.key"
                      :aria-disabled="status === 'done'"
                      @click="choose(q, o.key)"
                    >
                      <span class="quiz-key">{{ o.key }}</span>
                      <!-- eslint-disable-next-line vue/no-v-html -->
                      <span class="quiz-text" v-html="o.text" />
                    </button>
                  </div>
                  <div v-if="status === 'done'" class="quiz-result">
                    <div class="quiz-feedback">
                      <template v-if="record?.answers[q.id] === q.answer">
                        <span class="mdi mdi-check-circle" />答對了！
                      </template>
                      <template v-else-if="record?.answers[q.id]">
                        <span class="mdi mdi-close-circle" />答錯了，你選 ({{ record.answers[q.id] }})，正確答案是 ({{ q.answer }})
                      </template>
                      <template v-else>
                        <span class="mdi mdi-minus-circle" />未作答，正確答案是 ({{ q.answer }})
                      </template>
                      <v-chip v-if="q.type" size="x-small" variant="tonal" class="ml-2">{{ q.type }}</v-chip>
                    </div>
                    <!-- eslint-disable-next-line vue/no-v-html -->
                    <div class="qa-answer" @click="onContentClick" v-html="q.explanation" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div v-if="status === 'doing'" class="d-flex justify-center mt-6">
            <v-btn color="primary" size="large" rounded="lg" prepend-icon="mdi-send" @click="confirmOpen = true">交卷</v-btn>
          </div>
        </template>

        <v-dialog v-model="confirmOpen" max-width="420">
          <v-card rounded="xl" class="pa-2">
            <v-card-title>確定要交卷嗎？</v-card-title>
            <v-card-text>
              <p v-if="answered < total" class="text-warning mb-2">還有 {{ total - answered }} 題未作答，未作答視為答錯。</p>
              <p>交卷後會顯示分數與詳解，<b>這份考試將無法再作答</b>。</p>
            </v-card-text>
            <v-card-actions>
              <v-spacer />
              <v-btn variant="text" @click="confirmOpen = false">繼續作答</v-btn>
              <v-btn color="primary" variant="flat" @click="doSubmit">確定交卷</v-btn>
            </v-card-actions>
          </v-card>
        </v-dialog>
      </ClientOnly>
    </div>
  </v-container>
</template>
