<template>
  <div class="ws-departments-page">
    <div class="ws-page-top">
      <div>
        <h1>Ngành Đào Tạo & Danh Mục Môn Học</h1>
        <p>Chọn Khoa/Ngành để tra cứu mã học phần, số tín chỉ, độ khó trung bình và giảng viên phụ trách</p>
      </div>
    </div>

    <div class="ws-dept-pills-bar">
      <button
        type="button"
        class="ws-dept-pill-btn"
        :class="{ 'is-active': selectedDept === 0 }"
        @click="selectedDept = 0"
      >
        Tất cả các Khoa ({{ catalog.courses.length }})
      </button>
      <button
        v-for="d in catalog.departments"
        :key="d.id"
        type="button"
        class="ws-dept-pill-btn"
        :class="{ 'is-active': selectedDept === d.id }"
        @click="selectedDept = d.id"
      >
        <span class="ws-dot" :style="{ background: d.accent_color }"></span>
        <span>{{ d.short_name }} ({{ d.course_count }})</span>
      </button>
    </div>

    <div class="ws-model-item ws-course-search-row">
      <WsIcon name="search" :size="15" />
      <input
        v-model="keyword"
        type="text"
        class="ws-pill-input"
        placeholder="Tìm nhanh theo mã môn (VD: IT3011, EC2010, DE2090) hoặc tên học phần..."
      />
    </div>

    <div class="ws-courses-grid">
      <div v-for="co in displayedCourses" :key="co.id" class="ws-model-item is-interactive ws-course-card">
        <div class="ws-course-top">
          <span class="ws-badge ws-badge-brand">{{ co.code }}</span>
          <span class="ws-badge ws-badge-neutral">{{ co.credits }} tín chỉ · {{ co.semester_hint }}</span>
        </div>

        <h3 class="ws-course-name">{{ co.name }}</h3>
        <p class="ws-course-desc">{{ co.description }}</p>

        <div class="ws-course-stats">
          <div>
            <span class="ws-cs-lbl">Khoa quản lý</span>
            <strong>{{ co.department_short }}</strong>
          </div>
          <div>
            <span class="ws-cs-lbl">Độ khó TB</span>
            <strong>{{ Number(co.difficulty_avg).toFixed(1) }} / 5</strong>
          </div>
          <div>
            <span class="ws-cs-lbl">Điểm review</span>
            <strong>{{ co.avg_rating ? `★ ${co.avg_rating}` : 'Mới' }}</strong>
          </div>
        </div>

        <div class="ws-course-actions">
          <RouterLink :to="`/lecturers?course_id=${co.id}`" class="ws-btn-primary" style="flex: 1">
            <span>Xem {{ co.lecturer_count }} GV dạy môn này</span>
          </RouterLink>
          <RouterLink :to="`/forum?course_id=${co.id}`" class="ws-btn-secondary">
            <span>Thảo luận</span>
          </RouterLink>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useCatalogStore } from '../stores/catalog'
import WsIcon from '../components/WsIcon.vue'

const catalog = useCatalogStore()
const selectedDept = ref<number>(0)
const keyword = ref('')

const displayedCourses = computed(() => {
  return catalog.courses.filter((c) => {
    if (selectedDept.value && c.department_id !== selectedDept.value) return false
    if (keyword.value.trim()) {
      const q = keyword.value.trim().toLowerCase()
      return c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)
    }
    return true
  })
})

onMounted(() => {
  catalog.ensureCatalog(true)
})
</script>

<style scoped>
.ws-departments-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.ws-page-top h1 {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.04em;
}
.ws-page-top p {
  margin: 4px 0 0;
  font-size: 13.5px;
  color: var(--ws-text-secondary);
}
.ws-dept-pills-bar {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.ws-dept-pill-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 14px;
  border-radius: 9999px;
  border: 1px solid var(--ws-border);
  background: var(--ws-bg-card);
  color: var(--ws-text-secondary);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
}
.ws-dept-pill-btn.is-active {
  background: var(--ws-primary);
  color: var(--ws-primary-text);
  border-color: var(--ws-primary);
}
.ws-dot {
  width: 8px;
  height: 8px;
  border-radius: 9999px;
}
.ws-course-search-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
}
.ws-courses-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 15px;
}
.ws-course-card {
  display: flex;
  flex-direction: column;
  gap: 11px;
}
.ws-course-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.ws-course-name {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.02em;
}
.ws-course-desc {
  margin: 0;
  font-size: 13px;
  color: var(--ws-text-secondary);
  line-height: 1.5;
  flex: 1;
}
.ws-course-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  background: var(--ws-bg-muted);
  padding: 10px 12px;
  border-radius: 12px;
  font-size: 12.5px;
}
.ws-cs-lbl {
  display: block;
  font-size: 11px;
  color: var(--ws-text-secondary);
  margin-bottom: 2px;
}
.ws-course-actions {
  display: flex;
  gap: 8px;
}
@media (max-width: 1024px) {
  .ws-courses-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 640px) {
  .ws-courses-grid {
    grid-template-columns: 1fr;
  }
}
</style>
