<script setup lang="ts">
import { useDisplay } from 'vuetify'
import type { ChapterMeta, ExamMeta } from '#shared/types/content'

const { data: chapters } = await useFetch<ChapterMeta[]>('/api/chapters', { key: 'chapters' })
const { data: exams } = await useFetch<ExamMeta[]>('/api/exams', { key: 'exams' })
const { records: examRecords } = useExamRecords()
const { mdAndUp, md } = useDisplay()
const route = useRoute()
const { isRead, read } = useProgress()
const { isComplete, score } = useQuizRecords()
const scoreColor = (s: number) => (s >= 80 ? 'success' : s >= 60 ? 'warning' : 'error')
const themeMode = useThemeMode()

const drawer = ref(false)
const searchOpen = ref(false)

// 平板（md）使用 Navigation Rail，桌機常駐抽屜，手機為暫時抽屜
const rail = computed(() => md.value)
watch(() => route.fullPath, () => {
  if (!mdAndUp.value) drawer.value = false
})

const title = computed(() => {
  // GitHub Pages 會導向帶結尾斜線的網址，比對前先去除
  const path = route.path.replace(/\/$/, "")
  const c = chapters.value?.find((x) => path === `/chapters/${x.slug}`)
  if (c) return c.title
  const e = exams.value?.find((x) => path === `/exams/${x.slug}`)
  if (e) return e.title
  return path === '/exams' ? '模擬考' : 'TOEIC Mindset'
})

const readCount = computed(() => chapters.value?.filter((c) => read.value.includes(c.slug)).length ?? 0)

onMounted(() => {
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      searchOpen.value = true
    }
  })
})
</script>

<template>
  <v-app>
    <v-navigation-drawer
      v-model="drawer"
      :permanent="mdAndUp"
      :rail="rail"
      :expand-on-hover="rail"
      color="surface-container-low"
      border="0"
      width="300"
    >
      <div class="drawer-header px-4 pt-4 pb-2 d-flex align-center ga-3">
        <v-avatar color="primary-container" size="40" rounded="lg">
          <v-icon icon="mdi-book-open-page-variant" color="on-primary-container" />
        </v-avatar>
        <div class="drawer-brand">
          <div class="text-title-medium font-weight-bold">TOEIC Mindset</div>
          <div class="text-caption text-medium-emphasis">已讀 {{ readCount }} / {{ chapters?.length ?? 0 }}</div>
        </div>
      </div>

      <v-list nav density="comfortable" class="nav-list px-2">
        <v-list-item to="/" exact prepend-icon="mdi-home-variant" title="首頁" rounded="pill" />
        <v-divider class="my-2" />
        <template v-for="(c, i) in chapters" :key="c.slug">
          <v-list-subheader
            v-if="i === 0 || chapterTrack(chapters![i - 1].order) !== chapterTrack(c.order)"
            class="track-subheader"
          >
            {{ TRACK_LABEL[chapterTrack(c.order)] }}
          </v-list-subheader>
          <v-list-item
            :to="`/chapters/${c.slug}`"
            :prepend-icon="chapterIcon(c.slug)"
            rounded="pill"
            :title="c.title"
          >
            <template #append>
              <span class="d-flex align-center ga-1">
                <ClientOnly>
                  <span
                    v-if="score(c.slug, c.quizIds, c.quizAnswers) !== null"
                    class="text-caption font-weight-bold"
                    :class="`text-${scoreColor(score(c.slug, c.quizIds, c.quizAnswers)!)}`"
                  >
                    {{ score(c.slug, c.quizIds, c.quizAnswers) }}分
                    <v-tooltip activator="parent" location="end">練習題得分（滿分 100）</v-tooltip>
                  </span>
                  <v-icon v-if="isComplete(c.slug, c.quizIds)" icon="mdi-pencil-circle" size="16" color="tertiary">
                    <v-tooltip activator="parent" location="end">練習題已全部作答</v-tooltip>
                  </v-icon>
                </ClientOnly>
                <v-icon v-if="isRead(c.slug)" icon="mdi-check-circle" size="16" color="success" />
                <span class="text-caption text-medium-emphasis">{{ chapterLabel(c.order) }}</span>
              </span>
            </template>
          </v-list-item>
        </template>
        <template v-if="exams?.length">
          <v-list-subheader class="track-subheader">模擬考</v-list-subheader>
          <v-list-item to="/exams" exact prepend-icon="mdi-clipboard-list-outline" rounded="pill" title="模擬考總覽" />
          <v-list-item
            v-for="e in exams"
            :key="e.slug"
            :to="`/exams/${e.slug}`"
            prepend-icon="mdi-clipboard-text-clock-outline"
            rounded="pill"
            :title="e.title"
          >
            <template #append>
              <ClientOnly>
                <span v-if="examRecords[e.slug]?.submittedAt" class="d-flex align-center ga-1 text-caption text-success">
                  {{ examRecords[e.slug].score }}/{{ examRecords[e.slug].total }}
                  <v-icon icon="mdi-check-circle" size="16" color="success">
                    <v-tooltip activator="parent" location="end">已交卷</v-tooltip>
                  </v-icon>
                </span>
                <v-icon v-else-if="examRecords[e.slug]" icon="mdi-progress-pencil" size="16" color="warning">
                  <v-tooltip activator="parent" location="end">作答中</v-tooltip>
                </v-icon>
              </ClientOnly>
            </template>
          </v-list-item>
        </template>
      </v-list>
    </v-navigation-drawer>

    <v-app-bar color="surface" flat scroll-behavior="elevate" scroll-threshold="8">
      <template #prepend>
        <v-app-bar-nav-icon v-if="!mdAndUp" @click="drawer = !drawer" />
      </template>
      <v-app-bar-title class="text-truncate">{{ title }}</v-app-bar-title>
      <template #append>
        <v-btn icon="mdi-magnify" aria-label="搜尋" @click="searchOpen = true" />
        <v-btn :icon="themeMode.icon.value" :aria-label="`主題：${themeMode.label.value}`" @click="themeMode.cycle">
          <v-icon :icon="themeMode.icon.value" />
          <v-tooltip activator="parent" location="bottom">主題：{{ themeMode.label.value }}</v-tooltip>
        </v-btn>
      </template>
    </v-app-bar>

    <v-main>
      <slot />
    </v-main>

    <SearchDialog v-model="searchOpen" />
  </v-app>
</template>
