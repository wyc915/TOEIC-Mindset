/** 章節對應的 Material Design Icons */
const ICONS: Record<string, string> = {
  '01': 'mdi-calendar-check',
  '02': 'mdi-format-letter-case',
  '03': 'mdi-clock-outline',
  '04': 'mdi-swap-horizontal',
  '05': 'mdi-scale-balance',
  '06': 'mdi-account-multiple',
  '07': 'mdi-link-variant',
  '08': 'mdi-family-tree',
  '09': 'mdi-shape-outline',
  '10': 'mdi-chart-bar',
  '11': 'mdi-image-outline',
  '12': 'mdi-headphones',
  '13': 'mdi-file-document-outline',
  '14': 'mdi-cards-outline',
  '15': 'mdi-flag-checkered',
}

export function chapterIcon(slug: string): string {
  return ICONS[slug.slice(0, 2)] ?? 'mdi-book-alphabet'
}

export function chapterLabel(order: number | null): string {
  return order == null ? '附錄' : String(order).padStart(2, '0')
}

export type Track = 'grammar' | 'strategy' | 'appendix'

/** 章節所屬學習軌：01–10 文法、11 起題型策略、無序號為附錄 */
export function chapterTrack(order: number | null): Track {
  if (order == null) return 'appendix'
  return order >= 11 ? 'strategy' : 'grammar'
}

export const TRACK_LABEL: Record<Track, string> = {
  grammar: '文法軌',
  strategy: '題型策略軌',
  appendix: '附錄',
}
