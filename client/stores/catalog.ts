import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '../utils/api'

export const useCatalogStore = defineStore('catalog', () => {
  const departments = ref<any[]>([])
  const courses = ref<any[]>([])
  const announcement = ref<any | null>(null)
  const loaded = ref(false)

  async function ensureCatalog(force = false) {
    if (loaded.value && !force) return
    const [deptRes, courseRes, overviewRes] = await Promise.all([
      api.get('/departments'),
      api.get('/courses'),
      api.get('/public/overview')
    ])
    departments.value = deptRes.data.departments || []
    courses.value = courseRes.data.courses || []
    announcement.value = overviewRes.data.announcement || null
    loaded.value = true
  }

  return {
    departments,
    courses,
    announcement,
    loaded,
    ensureCatalog
  }
})
