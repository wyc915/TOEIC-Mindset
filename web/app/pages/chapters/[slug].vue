<script setup lang="ts">
import { useDisplay } from 'vuetify'
import type { Chapter } from '#shared/types/content'

const route = useRoute()
const slug = computed(() => String(route.params.slug))
const { data: chapter, error } = await useFetch<Chapter>(() => `/api/chapters/${slug.value}`, {
  key: `chapter-${slug.value}`,
})
if (error.value || !chapter.value) {
  throw createError({ statusCode: 404, statusMessage: '找不到章節', fatal: true })
}

const { lgAndUp } = useDisplay()
const { isRead, toggle } = useProgress()
const onContentClick = useInternalLinks()

useHead(() => ({
  title: `${chapter.value?.title}｜TOEIC Mindset`,
  meta: [{ name: 'description', content: chapter.value?.summary ?? '' }],
}))

// 目錄 scrollspy
const active = ref('')
let observer: IntersectionObserver | undefined
function observe() {
  observer?.disconnect()
  observer = new IntersectionObserver(
    (entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
      if (visible[0]) active.value = visible[0].target.id
    },
    { rootMargin: '-72px 0px -70% 0px' },
  )
  document.querySelectorAll('.md-content h2[id], .md-content h3[id]').forEach((el) => observer!.observe(el))
}
onMounted(() => nextTick(observe))
watch(chapter, () => nextTick(observe))
onBeforeUnmount(() => observer?.disconnect())

// 模擬試題解析：全部展開 / 收合
const qaOpen = ref(false)
function toggleAllQa() {
  qaOpen.value = !qaOpen.value
  document.querySelectorAll<HTMLDetailsElement>('.md-content details.qa').forEach((d) => (d.open = qaOpen.value))
}
watch(slug, () => (qaOpen.value = false))

// 選擇題：點選項 → 判斷對錯 → 顯示詳解
const hasDetailsQa = computed(() => chapter.value?.html.includes('<details class="qa"') ?? false)
const quizTotal = computed(() => chapter.value?.html.match(/class="quiz"/g)?.length ?? 0)
const quizAnswered = ref(0)
const quizCorrect = ref(0)
const records = useQuizRecords()

// 依本章題數換算成百分制：每題 100 / 題數 分，未作答以 0 分計
const quizScore = computed(() => (quizTotal.value ? Math.round((quizCorrect.value / quizTotal.value) * 100) : 0))
const quizPerPoint = computed(() => (quizTotal.value ? Math.round((100 / quizTotal.value) * 10) / 10 : 0))
const quizScoreColor = computed(() => (quizScore.value >= 80 ? 'success' : quizScore.value >= 60 ? 'warning' : 'error'))

/** 標示一題的作答結果（點選或從紀錄還原） */
function markQuiz(quiz: HTMLElement, key: string) {
  if (quiz.dataset.done) return
  const answer = quiz.dataset.answer
  const ok = key === answer
  quiz.dataset.done = '1'
  quiz.classList.add('is-done', ok ? 'is-correct' : 'is-wrong')
  quiz.querySelectorAll<HTMLButtonElement>('.quiz-opt').forEach((b) => {
    if (b.dataset.key === answer) b.classList.add('correct')
    else if (b.dataset.key === key) b.classList.add('wrong')
    b.setAttribute('aria-disabled', 'true')
  })
  const fb = quiz.querySelector<HTMLElement>('.quiz-feedback')
  if (fb) {
    fb.innerHTML = ok
      ? '<span class="mdi mdi-check-circle"></span>答對了！'
      : `<span class="mdi mdi-close-circle"></span>答錯了，你選 (${key})，正確答案是 (${answer})`
  }
  const result = quiz.querySelector<HTMLElement>('.quiz-result')
  if (result) result.hidden = false
  quizAnswered.value++
  if (ok) quizCorrect.value++
}

function answerQuiz(btn: HTMLButtonElement) {
  const quiz = btn.closest<HTMLElement>('.quiz')
  const key = btn.dataset.key
  if (!quiz || quiz.dataset.done || !key) return
  markQuiz(quiz, key)
  records.set(slug.value, quiz.id, key)
}

/** 進入章節時還原已作答紀錄 */
function restoreQuiz() {
  const saved = records.get(slug.value)
  document.querySelectorAll<HTMLElement>('.md-content .quiz').forEach((quiz) => {
    const key = saved[quiz.id]
    if (key) markQuiz(quiz, key)
  })
  quizAnswered.value = document.querySelectorAll('.md-content .quiz.is-done').length
  quizCorrect.value = document.querySelectorAll('.md-content .quiz.is-correct').length
}
onMounted(() => nextTick(restoreQuiz))
watch(chapter, () => nextTick(restoreQuiz))

function clearQuiz() {
  if (!confirm('確定要清空本章的作答紀錄嗎？清空後無法復原。')) return
  records.clear(slug.value)
  document.querySelectorAll<HTMLElement>('.md-content .quiz').forEach((quiz) => {
    delete quiz.dataset.done
    quiz.classList.remove('is-done', 'is-correct', 'is-wrong')
    quiz.querySelectorAll('.quiz-opt').forEach((b) => {
      b.classList.remove('correct', 'wrong')
      b.removeAttribute('aria-disabled')
    })
    const result = quiz.querySelector<HTMLElement>('.quiz-result')
    if (result) result.hidden = true
  })
  quizAnswered.value = 0
  quizCorrect.value = 0
  document.querySelector('.md-content .sec-practice')?.scrollIntoView({ behavior: 'smooth' })
}

// 單字章節：單字表加發音按鈕
const SPEAK_CHAPTERS = ['14-vocabulary']
const { speak, decorate } = useSpeakWords()
function decorateSpeak() {
  if (!SPEAK_CHAPTERS.includes(slug.value)) return
  const root = document.querySelector('.md-content')
  if (root) decorate(root)
}
onMounted(() => nextTick(decorateSpeak))
watch(chapter, () => nextTick(decorateSpeak))

function onMdClick(e: MouseEvent) {
  const say = (e.target as HTMLElement).closest<HTMLButtonElement>('.speak-btn')
  if (say) return speak(say.dataset.say ?? '')
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.quiz-opt')
  if (btn) return answerQuiz(btn)
  onContentClick(e)
}

// 只有捲到模擬試題區時才顯示浮動按鈕
const qaInView = ref(false)
let qaObserver: IntersectionObserver | undefined
const qaVisible = new Set<Element>()
function observeQa() {
  qaObserver?.disconnect()
  qaVisible.clear()
  qaInView.value = false
  qaObserver = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? qaVisible.add(e.target) : qaVisible.delete(e.target)))
    qaInView.value = qaVisible.size > 0
  })
  document.querySelectorAll('.md-content details.qa, .md-content .quiz').forEach((el) => qaObserver!.observe(el))
}
onMounted(() => nextTick(observeQa))
watch(chapter, () => nextTick(observeQa))
onBeforeUnmount(() => qaObserver?.disconnect())

// 從搜尋或錨點跳到題目時自動展開
function openHashTarget() {
  const id = decodeURIComponent(location.hash.slice(1))
  const el = id ? document.getElementById(id) : null
  if (el instanceof HTMLDetailsElement) el.open = true
}
onMounted(() => nextTick(openHashTarget))
watch(() => route.hash, () => nextTick(openHashTarget))

// 流程圖
const { render: renderMermaid } = useMermaid()
watch(chapter, () => nextTick(renderMermaid))

const tocH2 = computed(() => chapter.value?.toc.filter((t) => t.level === 2) ?? [])
</script>

<template>
  <v-container v-if="chapter" class="page py-6">
    <div class="chapter-layout">
      <article class="chapter-main">
        <header class="mb-6">
          <v-chip size="small" color="primary" variant="tonal" :prepend-icon="chapterIcon(chapter.slug)" class="mb-3">
            {{ chapter.order == null ? '附錄' : `第 ${chapterLabel(chapter.order)} 章` }}
          </v-chip>
          <h1 class="chapter-title">{{ chapter.title }}</h1>
        </header>

        <v-expansion-panels v-if="!lgAndUp && tocH2.length" class="mb-6" flat>
          <v-expansion-panel bg-color="surface-container" rounded="xl">
            <v-expansion-panel-title>
              <v-icon icon="mdi-format-list-bulleted" class="mr-3" />本頁目錄
            </v-expansion-panel-title>
            <v-expansion-panel-text>
              <v-list density="compact" bg-color="transparent">
                <v-list-item v-for="t in tocH2" :key="t.id" :href="`#${t.id}`" rounded="pill" :title="t.text" />
              </v-list>
            </v-expansion-panel-text>
          </v-expansion-panel>
        </v-expansion-panels>

        <ClientOnly>
          <v-fab-transition>
            <div v-if="(hasDetailsQa || quizTotal) && qaInView" class="qa-fab">
              <v-sheet v-if="quizTotal" class="quiz-score" color="surface-container-high" rounded="lg" elevation="3">
                <span class="quiz-points" :class="`text-${quizScoreColor}`">
                  得分 <b>{{ quizScore }}</b> 分
                  <v-tooltip activator="parent" location="top">
                    滿分 100，共 {{ quizTotal }} 題，每題 {{ quizPerPoint }} 分；未作答以 0 分計
                  </v-tooltip>
                </span>
                <span class="quiz-detail">答對 <b>{{ quizCorrect }}</b> / 已作答 {{ quizAnswered }}（共 {{ quizTotal }} 題）</span>
                <v-btn
                  v-if="quizAnswered"
                  variant="text"
                  size="small"
                  prepend-icon="mdi-delete-outline"
                  @click="clearQuiz"
                >
                  清空紀錄
                </v-btn>
              </v-sheet>
              <v-btn
                v-if="hasDetailsQa"
                color="tertiary-container"
                size="large"
                rounded="lg"
                elevation="3"
                :prepend-icon="qaOpen ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
                @click="toggleAllQa"
              >
                {{ qaOpen ? '收合解析' : '展開解析' }}
              </v-btn>
            </div>
          </v-fab-transition>
        </ClientOnly>

        <!-- eslint-disable-next-line vue/no-v-html -->
        <div class="md-content" @click="onMdClick" v-html="chapter.html" />

        <v-card color="surface-container" rounded="xl" flat class="pa-4 mt-10 d-flex align-center flex-wrap ga-3">
          <div class="flex-grow-1">
            <div class="text-title-medium font-weight-medium">{{ isRead(chapter.slug) ? '已完成本章 🎉' : '讀完了嗎？' }}</div>
            <div class="text-body-medium text-medium-emphasis">進度儲存在此瀏覽器</div>
          </div>
          <ClientOnly>
            <v-btn
              :variant="isRead(chapter.slug) ? 'tonal' : 'flat'"
              :prepend-icon="isRead(chapter.slug) ? 'mdi-check' : 'mdi-check-circle-outline'"
              @click="toggle(chapter.slug)"
            >
              {{ isRead(chapter.slug) ? '已讀' : '標記為已讀' }}
            </v-btn>
          </ClientOnly>
        </v-card>

        <v-row class="mt-4" dense>
          <v-col cols="12" sm="6">
            <v-card v-if="chapter.prev" :to="`/chapters/${chapter.prev.slug}`" variant="outlined" rounded="xl" class="nav-card pa-4">
              <div class="text-caption text-medium-emphasis"><v-icon icon="mdi-arrow-left" size="14" /> 上一章</div>
              <div class="text-title-medium">{{ chapter.prev.title }}</div>
            </v-card>
          </v-col>
          <v-col cols="12" sm="6">
            <v-card v-if="chapter.next" :to="`/chapters/${chapter.next.slug}`" variant="outlined" rounded="xl" class="nav-card pa-4 text-right">
              <div class="text-caption text-medium-emphasis">下一章 <v-icon icon="mdi-arrow-right" size="14" /></div>
              <div class="text-title-medium">{{ chapter.next.title }}</div>
            </v-card>
          </v-col>
        </v-row>
      </article>

      <aside v-if="lgAndUp && tocH2.length" class="chapter-toc">
        <div class="toc-inner">
          <div class="text-label-large text-medium-emphasis px-4 mb-2">本頁目錄</div>
          <v-list density="compact" bg-color="transparent" nav>
            <v-list-item
              v-for="t in tocH2"
              :key="t.id"
              :href="`#${t.id}`"
              :active="active === t.id"
              color="primary"
              rounded="pill"
              :title="t.text"
            />
          </v-list>
        </div>
      </aside>
    </div>
  </v-container>
</template>
