<template>
  <div class="ws-admin-users">
    <div class="ws-head">
      <div>
        <h1>Quản lý Thành viên & Báo cáo Cộng đồng</h1>
        <p>Phân quyền Quản trị viên, khóa tài khoản vi phạm và xử lý các phản ánh từ sinh viên</p>
      </div>
      <div class="ws-segmented">
        <button type="button" class="ws-segmented-btn" :class="{ 'is-active': tab === 'users' }" @click="tab = 'users'">
          Tài khoản ({{ users.length }})
        </button>
        <button type="button" class="ws-segmented-btn" :class="{ 'is-active': tab === 'reports' }" @click="tab = 'reports'">
          Báo cáo ({{ reports.length }})
        </button>
      </div>
    </div>

    <div v-if="tab === 'users'" class="ws-table-shell">
      <div class="ws-table-inset">
        <table class="ws-table">
          <thead>
            <tr>
              <th>Thành viên</th>
              <th>Mã số / Khoa</th>
              <th>Vai trò</th>
              <th>Đóng góp</th>
              <th>Uy tín</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in users" :key="u.id">
              <td>
                <strong>{{ u.full_name }}</strong>
                <div style="font-size: 12px; color: var(--ws-text-secondary)">@{{ u.username }} · {{ u.email }}</div>
              </td>
              <td>{{ u.student_code || '—' }} · {{ u.department_short || 'Chung' }}</td>
              <td>
                <span class="ws-badge" :class="u.role === 'admin' ? 'ws-badge-brand' : 'ws-badge-neutral'">
                  {{ u.role === 'admin' ? 'Admin' : 'Sinh viên' }}
                </span>
              </td>
              <td>{{ u.review_count }} review · {{ u.post_count }} bài</td>
              <td><strong>{{ u.reputation }}</strong></td>
              <td>
                <span class="ws-badge" :class="u.status === 'active' ? 'ws-badge-positive' : 'ws-badge-negative'">
                  {{ u.status === 'active' ? 'Hoạt động' : 'Đã khóa' }}
                </span>
              </td>
              <td>
                <div v-if="u.username !== 'admin'" style="display: flex; gap: 6px">
                  <button type="button" class="ws-btn-secondary" style="padding: 4px 10px" @click="toggleRole(u)">
                    {{ u.role === 'admin' ? 'Hạ xuống SV' : 'Cấp Admin' }}
                  </button>
                  <button type="button" class="ws-btn-remove" @click="toggleBan(u)">
                    {{ u.status === 'active' ? 'Khóa TK' : 'Mở khóa' }}
                  </button>
                </div>
                <span v-else class="ws-badge-free">ROOT ADMIN</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-else class="ws-table-shell">
      <div class="ws-table-inset">
        <table class="ws-table">
          <thead>
            <tr>
              <th>Loại đối tượng</th>
              <th>Lý do báo cáo</th>
              <th>Người gửi</th>
              <th>Ngày gửi</th>
              <th>Trạng thái</th>
              <th>Xử lý</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="rp in reports" :key="rp.id">
              <td>
                <span class="ws-badge ws-badge-neutral">{{ rp.target_type.toUpperCase() }} #{{ rp.target_id }}</span>
              </td>
              <td>
                <strong>{{ rp.reason }}</strong>
                <div style="font-size: 12px; color: var(--ws-text-secondary)">{{ rp.detail }}</div>
              </td>
              <td>{{ rp.reporter_name }} (@{{ rp.reporter_username }})</td>
              <td>{{ formatDate(rp.created_at) }}</td>
              <td>
                <span class="ws-badge" :class="rp.status === 'pending' ? 'ws-badge-warning' : 'ws-badge-positive'">
                  {{ rp.status === 'pending' ? 'Đang chờ' : 'Đã xử lý' }}
                </span>
              </td>
              <td>
                <button
                  v-if="rp.status === 'pending'"
                  type="button"
                  class="ws-btn-primary"
                  style="padding: 4px 12px; font-size: 12px"
                  @click="resolveReport(rp)"
                >
                  Đánh dấu đã xử lý
                </button>
                <span v-else style="font-size: 12px; color: var(--ws-text-muted)">Hoàn tất</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { api, formatDate } from '../../utils/api'
import { useUiStore } from '../../stores/ui'

const ui = useUiStore()
const tab = ref<'users' | 'reports'>('users')
const users = ref<any[]>([])
const reports = ref<any[]>([])

async function fetchAll() {
  const [uRes, rRes] = await Promise.all([api.get('/admin/users'), api.get('/admin/reports')])
  users.value = uRes.data.users || []
  reports.value = rRes.data.reports || []
}

async function toggleRole(u: any) {
  const nextRole = u.role === 'admin' ? 'student' : 'admin'
  await api.patch(`/admin/users/${u.id}`, { role: nextRole })
  ui.notify(`Đã cập nhật quyền cho ${u.full_name}`, 'success')
  await fetchAll()
}

async function toggleBan(u: any) {
  const nextStatus = u.status === 'active' ? 'banned' : 'active'
  await api.patch(`/admin/users/${u.id}`, { status: nextStatus })
  ui.notify(`Đã cập nhật trạng thái tài khoản ${u.username}`, 'info')
  await fetchAll()
}

async function resolveReport(rp: any) {
  await api.patch(`/admin/reports/${rp.id}`, {
    status: 'resolved',
    resolved_note: 'Ban quản trị đã kiểm tra và xử lý.'
  })
  ui.notify('Đã đánh dấu hoàn tất báo cáo!', 'success')
  await fetchAll()
}

onMounted(fetchAll)
</script>

<style scoped>
.ws-admin-users {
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
</style>
