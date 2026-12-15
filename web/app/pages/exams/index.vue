<script setup lang="ts">
import type { ExamMeta } from '#shared/types/content'

const { data: exams } = await useFetch<ExamMeta[]>('/api/exams', { key: 'exams' })
const { records } = useExamRecords()

useHead({ title: '模擬考｜TOEIC Mindset' })

function statusOf(slug: string) {
  const r = records.value[slug]
  if (!r) return { text: '未作答', color: 'default', icon: 'mdi-circle-outline' }
  if (!r.submittedAt) return { text: '作答中', color: 'warning', icon: 'mdi-progress-pencil' }
  return { text: `${r.score} / ${r.total}`, color: 'success', icon: 'mdi-check-circle' }
}
</script>

<template>
  <v-container class="page py-6">
    <div class="exam-wrap">
      <header class="mb-6">
        <h1 class="chapter-title">模擬考</h1>
        <p class="text-body-large text-medium-emphasis mt-2">
          模擬考 1–5 依文法軌（第 2–10 章）出題，6–7 為單字題（第 14 章），各 30 題、仿實際 Part 5；8–10 為 Part 7 閱讀題組，各 18 題。每份只能作答一次，成績存在這個瀏覽器。
        </p>
      </header>
      <v-row dense>
        <v-col v-for="e in exams" :key="e.slug" cols="12" sm="6">
          <v-card :to="`/exams/${e.slug}`" color="surface-container" rounded="xl" flat class="pa-5 h-100">
            <div class="d-flex align-center ga-2 mb-2">
              <v-avatar color="primary-container" size="36" rounded="lg">
                <span class="text-title-medium font-weight-bold text-on-primary-container">{{ e.no }}</span>
              </v-avatar>
              <v-spacer />
              <ClientOnly>
                <v-chip size="small" :color="statusOf(e.slug).color" variant="tonal" :prepend-icon="statusOf(e.slug).icon">
                  {{ statusOf(e.slug).text }}
                </v-chip>
              </ClientOnly>
            </div>
            <div class="text-title-medium font-weight-medium">{{ e.title }}</div>
            <div class="text-body-medium text-medium-emphasis mt-1">{{ e.summary }}</div>
            <div class="text-caption text-medium-emphasis mt-2">{{ e.part }} · {{ e.total }} 題 · 建議 {{ e.minutes }} 分鐘</div>
          </v-card>
        </v-col>
      </v-row>
    </div>
  </v-container>
</template>
