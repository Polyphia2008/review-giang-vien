<template>
  <div class="ws-lecturers-page">
    <div class="ws-page-head">
      <div>
        <h1>Danh mục Giảng viên</h1>
        <p>Tra cứu điểm đánh giá thực tế, độ khó học phần và lời khuyên học tập từ sinh viên các khóa</p>
      </div>
      <div class="ws-segmented">
        <button
          type="button"
          class="ws-segmented-btn"
          :class="{ 'is-active': viewMode === 'grid' }"
          @click="viewMode = 'grid'"
        >
          Dạng Thẻ
        </button>
        <button
          type="button"
          class="ws-segmented-btn"
          :class="{ 'is-active': viewMode === 'list' }"
          @click="viewMode = 'list'"
        >
          Dạng Bảng
        </button>
      </div>
    </div>

    <div class="ws-model-item ws-filter-bar">
      <div class="ws-filter-search">
        <WsIcon name="search" :size="15" class="ws-filter-ic" />
        <input
          v-model="filters.q"
          type="text"
          class="ws-pill-input"
          style="padding-left: 36px"
          placeholder="Tìm theo tên giảng viên, mã GV hoặc hướng nghiên cứu..."
          @input="debouncedFetch"
        />
      </div>

      <select v-model="filters.department_id" class="ws-select ws-filter-select" @change="onDeptChange">
        <option value="">Tất cả Khoa / Ngành</option>
        <option v-for="d in catalog.departments" :key="d.id" :value="String(d.id)">
          {{ d.short_name }}
        </option>
      </select>

      <select v-model="filters.course_id" class="ws-select ws-filter-select" @change="fetchLecturers">
        <option value="">Tất cả Môn học</option>
        <option v-for="co in filteredCourses" :key="co.id" :value="String(co.id)">
          {{ co.code }} — {{ co.name }}
        </option>
      </select>

      <select v-model="filters.sort" class="ws-select ws-filter-select" @change="fetchLecturers">
        <option value="rating">Điểm đánh giá cao nhất</option>
        <option value="reviews">Nhiều lượt review nhất</option>
        <option value="easy">Độ khó dễ thở nhất</option>
        <option value="name">Tên A → Z</option>
      </select>

      <button v-if="hasActiveFilter" type="button" class="ws-btn-secondary" @click="resetFilters">
        Xóa lọc
      </button>
    </div>

    <div v-if="loading" class="ws-lec-grid">
      <div v-for="n in 6" :key="n" class="ws-model-item">
        <div style="display: flex; gap: 12px; align-items: center; margin-bottom: 14px">
          <div class="ws-skeleton-avatar" style="width: 44px; height: 44px; border-radius: 9999px"></div>
          <div style="flex: 1">
            <div class="ws-skeleton-title" style="width: 65%; height: 16px; margin-bottom: 6px"></div>
            <div class="ws-skeleton-desc" style="width: 45%; height: 12px"></div>
          </div>
        </div>
        <div class="ws-skeleton-desc" style="width: 100%; height: 44px; margin-bottom: 10px"></div>
        <div class="ws-skeleton-desc" style="width: 75%; height: 14px"></div>
      </div>
    </div>

    <div v-else-if="lecturers.length === 0" class="ws-model-item ws-empty-state">
      <h3>Chưa tìm thấy giảng viên phù hợp bộ lọc</h3>
      <p>Hãy thử đổi từ khóa tìm kiếm hoặc chọn Tất cả Khoa / Ngành.</p>
      <button type="button" class="ws-btn-primary" @click="resetFilters">Hiển thị toàn bộ giảng viên</button>
    </div>

    <div v-else-if="viewMode === 'grid'" class="ws-lec-grid">
      <RouterLink
        v-for="lec in lecturers"
        :key="lec.id"
        :to="`/lecturers/${lec.id}`"
        class="ws-model-item is-interactive ws-lec-card"
      >
        <div class="ws-lec-card-header">
          <div class="ws-lec-avatar" :style="{ background: lec.avatar_color }">
            {{ initialsOf(lec.full_name) }}
          </div>
          <div style="flex: 1; min-width: 0">
            <div class="ws-lec-name">{{ lec.full_name }}</div>
            <div class="ws-lec-sub">{{ lec.code }} · {{ lec.department_short }} · {{ lec.office }}</div>
          </div>
          <span
            class="ws-badge"
            :class="lec.avg_rating >= 4.5 ? 'ws-badge-positive' : lec.avg_rating >= 3.8 ? 'ws-badge-brand' : 'ws-badge-warning'"
          >
            ★ {{ Number(lec.avg_rating).toFixed(1) }}
          </span>
        </div>

        <p class="ws-lec-desc">{{ lec.bio }}</p>

        <div class="ws-course-pills">
          <span v-for="c in lec.courses.slice(0, 3)" :key="c.id" class="ws-badge ws-badge-neutral">
            {{ c.code }} · {{ c.name }}
          </span>
        </div>

        <div class="ws-data-grid">
          <div>
            <div class="ws-data-val">{{ Number(lec.avg_teaching).toFixed(1) }}</div>
            <div class="ws-data-lbl">Giảng dạy</div>
          </div>
          <div>
            <div class="ws-data-val">{{ Number(lec.avg_grading).toFixed(1) }}</div>
            <div class="ws-data-lbl">Chấm điểm</div>
          </div>
          <div>
            <div class="ws-data-val">{{ Number(lec.avg_difficulty).toFixed(1) }}/5</div>
            <div class="ws-data-lbl">Độ khó</div>
          </div>
          <div>
            <div class="ws-data-val">{{ lec.would_take_again_pct }}%</div>
            <div class="ws-data-lbl">Học lại</div>
          </div>
        </div>

        <div class="ws-lec-card-footer">
          <span class="ws-review-cnt">{{ lec.review_count }} đánh giá từ sinh viên</span>
          <div class="ws-uptime-bars" title="Chỉ số hài lòng qua các kỳ">
            <span
              v-for="idx in 8"
              :key="idx"
              class="ws-uptime-bar"
              :class="{
                'is-warn': lec.avg_rating < 4.4 && idx === 6,
                'is-empty': lec.review_count === 0
              }"
            ></span>
          </div>
        </div>
      </RouterLink>
    </div>

    <div v-else class="ws-table-shell">
      <div class="ws-table-inset">
        <table class="ws-table">
          <thead>
            <tr>
              <th>Giảng viên</th>
              <th>Khoa / Ngành</th>
              <th>Môn phụ trách</th>
              <th>Điểm TB</th>
              <th>Giảng dạy</th>
              <th>Độ khó</th>
              <th>Học lại</th>
              <th>Lượt review</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="lec in lecturers" :key="lec.id">
              <td>
                <div style="display: flex; align-items: center; gap: 10px">
                  <span class="ws-lec-avatar-sm" :style="{ background: lec.avatar_color }">
                    {{ initialsOf(lec.full_name) }}
                  </span>
                  <div>
                    <div style="font-weight: 600">{{ lec.full_name }}</div>
                    <div style="font-size: 12px; color: var(--ws-text-secondary)">{{ lec.code }} · {{ lec.office }}</div>
                  </div>
                </div>
              </td>
              <td><span class="ws-badge ws-badge-brand">{{ lec.department_short }}</span></td>
              <td>
                <div style="display: flex; gap: 4px; flex-wrap: wrap">
                  <span v-for="c in lec.courses" :key="c.id" class="ws-badge ws-badge-neutral">{{ c.code }}</span>
                </div>
              </td>
              <td><span class="ws-badge ws-badge-positive">★ {{ Number(lec.avg_rating).toFixed(1) }}</span></td>
              <td>{{ Number(lec.avg_teaching).toFixed(1) }}/5</td>
              <td>{{ Number(lec.avg_difficulty).toFixed(1) }}/5</td>
              <td>{{ lec.would_take_again_pct }}%</td>
              <td>{{ lec.review_count }}</td>
              <td>
                <RouterLink :to="`/lecturers/${lec.id}`" class="ws-btn-secondary">Chi tiết</RouterLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, initialsOf } from '../utils/api'
import { useCatalogStore } from '../stores/catalog'
import WsIcon from '../components/WsIcon.vue'

const catalog = useCatalogStore()
const route = useRoute()
const router = useRouter()

const loading = ref(true)
const viewMode = ref<'grid' | 'list'>('grid')
const lecturers = ref<any[]>([])

const filters = reactive({
  q: String(route.query.q || ''),
  department_id: String(route.query.department_id || ''),
  course_id: String(route.query.course_id || ''),
  sort: 'rating'
})

const filteredCourses = computed(() => {
  if (!filters.department_id) return catalog.courses
  return catalog.courses.filter((c) => String(c.department_id) === filters.department_id)
})

const hasActiveFilter = computed(() => Boolean(filters.q || filters.department_id || filters.course_id))

let timer: any = null
function debouncedFetch() {
  clearTimeout(timer)
  timer = setTimeout(() => {
    fetchLecturers()
  }, 240)
}

function onDeptChange() {
  filters.course_id = ''
  fetchLecturers()
}

function resetFilters() {
  filters.q = ''
  filters.department_id = ''
  filters.course_id = ''
  filters.sort = 'rating'
  router.replace({ path: '/lecturers', query: {} })
  fetchLecturers()
}

async function fetchLecturers() {
  loading.value = true
  try {
    const params: any = { sort: filters.sort }
    if (filters.q) params.q = filters.q
    if (filters.department_id) params.department_id = filters.department_id
    if (filters.course_id) params.course_id = filters.course_id
    const { data } = await api.get('/lecturers', { params })
    lecturers.value = data.lecturers || []
  } finally {
    loading.value = false
  }
}

watch(
  () => route.query,
  (q) => {
    filters.q = String(q.q || '')
    filters.department_id = String(q.department_id || '')
    filters.course_id = String(q.course_id || '')
    fetchLecturers()
  }
)

onMounted(async () => {
  await catalog.ensureCatalog()
  await fetchLecturers()
})
</script>

<style scoped>
.ws-lecturers-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.ws-page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}
.ws-page-head h1 {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.04em;
}
.ws-page-head p {
  margin: 4px 0 0;
  font-size: 13.5px;
  color: var(--ws-text-secondary);
}
.ws-filter-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 13px 15px;
}
.ws-filter-search {
  position: relative;
  flex: 1;
  min-width: 240px;
  display: flex;
  align-items: center;
}
.ws-filter-ic {
  position: absolute;
  left: 13px;
  color: var(--ws-control-placeholder);
  pointer-events: none;
}
.ws-filter-select {
  width: auto;
  min-width: 175px;
}
.ws-lec-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 15px;
}
.ws-lec-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ws-lec-card-header {
  display: flex;
  align-items: center;
  gap: 11px;
}
.ws-lec-avatar {
  width: 44px;
  height: 44px;
  border-radius: 9999px;
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.ws-lec-avatar-sm {
  width: 32px;
  height: 32px;
  border-radius: 9999px;
  color: #fff;
  font-size: 11.5px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.ws-lec-name {
  font-size: 15.5px;
  font-weight: 600;
  line-height: 1.3;
}
.ws-lec-sub {
  font-size: 12px;
  color: var(--ws-text-secondary);
  margin-top: 2px;
}
.ws-lec-desc {
  margin: 0;
  font-size: 13px;
  color: var(--ws-text-secondary);
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.ws-course-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ws-data-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  background: var(--ws-bg-muted);
  padding: 10px 12px;
  border-radius: 12px;
  margin-top: auto;
}
.ws-data-val {
  font-size: 14px;
  font-weight: 700;
}
.ws-data-lbl {
  font-size: 11px;
  color: var(--ws-text-secondary);
}
.ws-lec-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 6px;
  border-top: 1px solid var(--ws-border-subtle);
}
.ws-review-cnt {
  font-size: 12px;
  color: var(--ws-text-secondary);
}
.ws-empty-state {
  text-align: center;
  padding: 40px 20px;
}
.ws-empty-state h3 {
  margin: 0 0 6px;
}
.ws-empty-state p {
  margin: 0 0 16px;
  color: var(--ws-text-secondary);
  font-size: 13.5px;
}
@media (max-width: 1100px) {
  .ws-lec-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 680px) {
  .ws-lec-grid {
    grid-template-columns: 1fr;
  }
  .ws-filter-select {
    width: 100%;
  }
}
</style>
