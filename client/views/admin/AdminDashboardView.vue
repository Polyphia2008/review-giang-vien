<template>
  <div class="ws-admin-dash">
    <div class="ws-admin-top">
      <div>
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px">
          <span class="ws-badge ws-badge-brand">QUẢN TRỊ HỆ THỐNG</span>
          <span class="ws-badge-free">ADMIN PORTAL</span>
        </div>
        <h1>Bảng điều khiển Tổng quan</h1>
        <p>Giám sát toàn bộ hoạt động đánh giá giảng viên, diễn đàn học thuật, thành viên và thanh thông báo hệ thống</p>
      </div>
      <div class="ws-admin-quick-nav">
        <RouterLink to="/admin/lecturers" class="ws-btn-primary">Quản lý Giảng viên</RouterLink>
        <RouterLink to="/admin/reviews" class="ws-btn-secondary">
          Duyệt Review ({{ dash.metrics?.pending_reviews || 0 }})
        </RouterLink>
      </div>
    </div>

    <div class="ws-kpi-grid">
      <div class="ws-model-item ws-kpi-card">
        <span class="ws-kpi-label">Giảng viên</span>
        <div class="ws-kpi-value">{{ dash.metrics?.total_lecturers || 0 }}</div>
        <span class="ws-badge ws-badge-brand">{{ dash.metrics?.total_departments || 0 }} Khoa / Ngành</span>
      </div>
      <div class="ws-model-item ws-kpi-card">
        <span class="ws-kpi-label">Học phần đào tạo</span>
        <div class="ws-kpi-value">{{ dash.metrics?.total_courses || 0 }}</div>
        <span class="ws-badge ws-badge-neutral">Đang mở review</span>
      </div>
      <div class="ws-model-item ws-kpi-card">
        <span class="ws-kpi-label">Tổng lượt Review</span>
        <div class="ws-kpi-value">{{ dash.metrics?.total_reviews || 0 }}</div>
        <span class="ws-badge" :class="dash.metrics?.pending_reviews ? 'ws-badge-warning' : 'ws-badge-positive'">
          {{ dash.metrics?.pending_reviews || 0 }} chờ duyệt · TB ★ {{ dash.metrics?.avg_platform_rating || 0 }}
        </span>
      </div>
      <div class="ws-model-item ws-kpi-card">
        <span class="ws-kpi-label">Diễn đàn & Thành viên</span>
        <div class="ws-kpi-value">{{ dash.metrics?.total_posts || 0 }} bài</div>
        <span class="ws-badge ws-badge-positive">
          {{ dash.metrics?.total_users || 0 }} tài khoản · {{ dash.metrics?.pending_reports || 0 }} báo cáo
        </span>
      </div>
    </div>

    <div class="ws-admin-two-col">
      <section class="ws-model-item">
        <h3 style="margin: 0 0 14px">Mật độ Đánh giá theo Khoa / Ngành</h3>
        <div class="ws-dept-bars">
          <div v-for="d in dash.deptBreakdown" :key="d.id" class="ws-dept-bar-item">
            <div class="ws-dept-bar-head">
              <span><strong>{{ d.short_name }}</strong> ({{ d.code }})</span>
              <span>{{ d.lecturer_count }} GV · {{ d.course_count }} môn · <strong>{{ d.review_count }} review</strong></span>
            </div>
            <div class="ws-progress-track">
              <div
                class="ws-progress-fill"
                :style="{
                  width: `${Math.min(100, Math.max(12, (d.review_count / Math.max(1, dash.metrics?.total_reviews || 1)) * 180))}%`,
                  backgroundColor: d.accent_color
                }"
              ></div>
            </div>
          </div>
        </div>
      </section>

      <section class="ws-model-item">
        <h3 style="margin: 0 0 12px">Cấu hình Thanh Thông Báo Đầu Trang (Notice Bar)</h3>
        <form class="ws-ann-form" @submit.prevent="saveAnnouncement">
          <div class="ws-ann-row">
            <label class="ws-lbl">
              <span>Nhãn nổi bật</span>
              <input v-model="annForm.badge_text" type="text" class="ws-input" required />
            </label>
            <label class="ws-lbl">
              <span>Đường dẫn điều hướng</span>
              <input v-model="annForm.link_path" type="text" class="ws-input" placeholder="/lecturers" />
            </label>
          </div>
          <label class="ws-lbl">
            <span>Nội dung thông báo toàn hệ thống</span>
            <textarea v-model="annForm.content" class="ws-textarea" style="min-height: 74px" required></textarea>
          </label>
          <div style="display: flex; align-items: center; justify-content: space-between">
            <label style="display: inline-flex; align-items: center; gap: 7px; font-size: 13px; cursor: pointer">
              <input v-model="annForm.is_active" type="checkbox" />
              <span>Hiển thị thanh thông báo trên toàn ứng dụng</span>
            </label>
            <button type="submit" class="ws-btn-primary">Cập nhật thông báo</button>
          </div>
        </form>
      </section>
    </div>

    <section class="ws-model-item">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px">
        <h3 style="margin: 0">Đánh giá gần đây & Hàng đợi kiểm duyệt</h3>
        <RouterLink to="/admin/reviews" class="ws-btn-secondary">Quản lý toàn bộ Review →</RouterLink>
      </div>
      <div class="ws-table-shell">
        <div class="ws-table-inset">
          <table class="ws-table">
            <thead>
              <tr>
                <th>Giảng viên</th>
                <th>Môn</th>
                <th>Tiêu đề đánh giá</th>
                <th>Người gửi</th>
                <th>Điểm</th>
                <th>Trạng thái</th>
                <th>Thao tác nhanh</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in dash.recentReviews" :key="r.id">
                <td><strong>{{ r.lecturer_name }}</strong></td>
                <td><span class="ws-badge ws-badge-neutral">{{ r.course_code }}</span></td>
                <td>{{ r.title }}</td>
                <td>{{ r.author_name }}</td>
                <td>★ {{ r.overall_rating }}.0</td>
                <td>
                  <span
                    class="ws-badge"
                    :class="r.status === 'approved' ? 'ws-badge-positive' : r.status === 'pending' ? 'ws-badge-warning' : 'ws-badge-negative'"
                  >
                    {{ r.status === 'approved' ? 'Đã duyệt' : r.status === 'pending' ? 'Chờ duyệt' : 'Đã ẩn' }}
                  </span>
                </td>
                <td>
                  <button
                    v-if="r.status !== 'approved'"
                    type="button"
                    class="ws-btn-primary"
                    style="padding: 4px 12px; font-size: 12px"
                    @click="quickApprove(r.id)"
                  >
                    Duyệt ngay
                  </button>
                  <span v-else style="font-size: 12px; color: var(--ws-text-muted)">{{ formatDate(r.created_at) }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { reactive, onMounted } from 'vue'
import { api, formatDate } from '../../utils/api'
import { useUiStore } from '../../stores/ui'
import { useCatalogStore } from '../../stores/catalog'

const ui = useUiStore()
const catalog = useCatalogStore()

const dash = reactive<any>({
  metrics: null,
  deptBreakdown: [],
  recentReviews: [],
  recentReports: [],
  recentUsers: []
})

const annForm = reactive({
  badge_text: 'MÙA TÍN CHỈ',
  content: '',
  link_path: '/lecturers',
  is_active: true
})

async function loadDashboard() {
  const { data } = await api.get('/admin/dashboard')
  Object.assign(dash, data)
  if (data.announcement) {
    annForm.badge_text = data.announcement.badge_text
    annForm.content = data.announcement.content
    annForm.link_path = data.announcement.link_path
    annForm.is_active = Boolean(data.announcement.is_active)
  }
}

async function saveAnnouncement() {
  await api.put('/admin/announcement', annForm)
  await catalog.ensureCatalog(true)
  ui.noticeDismissed = false
  ui.notify('Đã cập nhật thanh thông báo hệ thống!', 'success')
}

async function quickApprove(id: number) {
  await api.patch(`/admin/reviews/${id}/status`, { status: 'approved' })
  ui.notify('Đã duyệt hiển thị đánh giá!', 'success')
  await loadDashboard()
}

onMounted(loadDashboard)
</script>

<style scoped>
.ws-admin-dash {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.ws-admin-top {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.ws-admin-top h1 {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.04em;
}
.ws-admin-top p {
  margin: 4px 0 0;
  font-size: 13.5px;
  color: var(--ws-text-secondary);
}
.ws-admin-quick-nav {
  display: flex;
  gap: 8px;
}
.ws-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}
.ws-kpi-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}
.ws-kpi-label {
  font-size: 12.5px;
  color: var(--ws-text-secondary);
  font-weight: 500;
}
.ws-kpi-value {
  font-size: 28px;
  font-weight: 800;
  letter-spacing: -0.04em;
}
.ws-admin-two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
.ws-dept-bars {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ws-dept-bar-head {
  display: flex;
  justify-content: space-between;
  font-size: 12.5px;
  margin-bottom: 5px;
}
.ws-ann-form {
  display: flex;
  flex-direction: column;
  gap: 11px;
}
.ws-ann-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.ws-lbl {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.ws-lbl span {
  font-size: 12px;
  font-weight: 600;
  color: var(--ws-text-secondary);
}
@media (max-width: 960px) {
  .ws-kpi-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .ws-admin-two-col {
    grid-template-columns: 1fr;
  }
}
</style>
