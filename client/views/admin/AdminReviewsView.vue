<template>
  <div class="ws-admin-reviews">
    <div class="ws-head">
      <div>
        <h1>Kiểm duyệt & Quản lý Đánh giá Giảng viên</h1>
        <p>Duyệt hiển thị, tạm ẩn hoặc loại bỏ các đánh giá vi phạm quy chuẩn cộng đồng; tự động tính lại điểm trung bình</p>
      </div>
      <div class="ws-segmented">
        <button
          v-for="s in statusTabs"
          :key="s.val"
          type="button"
          class="ws-segmented-btn"
          :class="{ 'is-active': statusFilter === s.val }"
          @click="changeStatus(s.val)"
        >
          {{ s.label }}
        </button>
      </div>
    </div>

    <div class="ws-rev-stack">
      <div v-for="r in reviews" :key="r.id" class="ws-model-item ws-adm-rev-card">
        <div class="ws-adm-rev-top">
          <div>
            <span
              class="ws-badge"
              :class="r.status === 'approved' ? 'ws-badge-positive' : r.status === 'pending' ? 'ws-badge-warning' : 'ws-badge-negative'"
            >
              {{ r.status === 'approved' ? 'Đã duyệt' : r.status === 'pending' ? 'Chờ duyệt' : 'Đã từ chối / ẩn' }}
            </span>
            <strong style="margin-left: 10px">{{ r.lecturer_name }}</strong>
            <span style="color: var(--ws-text-secondary); font-size: 13px"> · {{ r.course_code }} ({{ r.semester }})</span>
          </div>
          <div style="font-size: 12.5px; color: var(--ws-text-secondary)">
            Người gửi: <strong>{{ r.author_name }}</strong> ({{ r.author_email }}) · {{ formatDate(r.created_at) }}
          </div>
        </div>

        <div class="ws-adm-rev-title">
          ★ {{ r.overall_rating }}/5 · Giảng dạy {{ r.teaching_quality }}/5 · Công tâm {{ r.grading_fairness }}/5 — {{ r.title }}
        </div>

        <div class="ws-adm-rev-body">
          <div><strong>Ưu điểm:</strong> {{ r.pros }}</div>
          <div><strong>Lưu ý:</strong> {{ r.cons }}</div>
          <div v-if="r.advice"><strong>Lời khuyên:</strong> {{ r.advice }}</div>
        </div>

        <div class="ws-adm-rev-actions">
          <button
            v-if="r.status !== 'approved'"
            type="button"
            class="ws-btn-primary"
            @click="updateStatus(r.id, 'approved')"
          >
            ✓ Phê duyệt hiển thị
          </button>
          <button
            v-if="r.status !== 'rejected'"
            type="button"
            class="ws-btn-secondary"
            @click="updateStatus(r.id, 'rejected')"
          >
            Ẩn khỏi công khai
          </button>
          <button type="button" class="ws-btn-remove" @click="deleteReview(r.id)">Xóa vĩnh viễn</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { api, formatDate } from '../../utils/api'
import { useUiStore } from '../../stores/ui'

const ui = useUiStore()
const statusFilter = ref('all')
const reviews = ref<any[]>([])

const statusTabs = [
  { val: 'all', label: 'Tất cả' },
  { val: 'pending', label: 'Chờ duyệt' },
  { val: 'approved', label: 'Đã duyệt' },
  { val: 'rejected', label: 'Đã ẩn' }
]

async function fetchReviews() {
  const { data } = await api.get('/admin/reviews', { params: { status: statusFilter.value } })
  reviews.value = data.reviews || []
}

function changeStatus(val: string) {
  statusFilter.value = val
  fetchReviews()
}

async function updateStatus(id: number, status: string) {
  await api.patch(`/admin/reviews/${id}/status`, { status })
  ui.notify('Đã cập nhật trạng thái đánh giá và tính lại điểm giảng viên!', 'success')
  await fetchReviews()
}

async function deleteReview(id: number) {
  if (!confirm('Xóa vĩnh viễn đánh giá này?')) return
  await api.delete(`/admin/reviews/${id}`)
  ui.notify('Đã xóa đánh giá.', 'info')
  await fetchReviews()
}

onMounted(fetchReviews)
</script>

<style scoped>
.ws-admin-reviews {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.ws-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}
.ws-head h1 {
  margin: 0;
  font-size: 23px;
  font-weight: 700;
  letter-spacing: -0.04em;
}
.ws-head p {
  margin: 4px 0 0;
  font-size: 13.5px;
  color: var(--ws-text-secondary);
}
.ws-rev-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ws-adm-rev-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.ws-adm-rev-top {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.ws-adm-rev-title {
  font-size: 15px;
  font-weight: 700;
}
.ws-adm-rev-body {
  background: var(--ws-bg-muted);
  padding: 11px 14px;
  border-radius: 12px;
  font-size: 13px;
  line-height: 1.55;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ws-adm-rev-actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}
</style>
