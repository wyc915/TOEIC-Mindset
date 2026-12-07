import { useContentRepository } from '../../content'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug') ?? ''
  const exam = await useContentRepository().getExam(slug)
  if (!exam) throw createError({ statusCode: 404, statusMessage: '找不到模擬考' })
  return exam
})
