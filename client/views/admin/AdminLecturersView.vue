<template>
  <div class="ws-admin-page">
    <div class="ws-admin-head">
      <div>
        <h1>Quản lý Hồ sơ Giảng viên</h1>
        <p>Thêm mới, phân công học phần giảng dạy, cập nhật học hàm học vị và trạng thái hoạt động</p>
      </div>
      <button type="button" class="ws-btn-primary" @click="openCreate">
        <WsIcon name="plus" :size="15" />
        <span>Thêm Giảng viên mới</span>
      </button>
    </div>

    <div class="ws-table-shell">
      <div class="ws-table-inset">
        <table class="ws-table">
          <thead>
            <tr>
              <th>Mã GV</th>
              <th>Họ tên & Học vị</th>
              <th>Khoa</th>
              <th>Phòng / Email</th>
              <th>Số môn dạy</th>
              <th>Điểm TB</th>
              <th>Review</th>
              <th>Trạng thái</th>
              <th>Hành động</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="l in lecturers" :key="l.id">
              <td><code>{{ l.code }}</code></td>
              <td>
                <div style="display: flex; align-items: center; gap: 9px">
                  <span class="ws-av" :style="{ background: l.avatar_color }">{{ initialsOf(l.full_name) }}</span>
                  <strong>{{ l.full_name }}</strong>
                </div>
              </td>
              <td><span class="ws-badge ws-badge-brand">{{ l.department_short }}</span></td>
              <td style="font-size: 12.5px; color: var(--ws-text-secondary)">
                {{ l.office }}<br />{{ l.email }}
              </td>
              <td>{{ l.course_ids.length }} môn</td>
              <td><span class="ws-badge ws-badge-positive">★ {{ Number(l.avg_rating).toFixed(1) }}</span></td>
              <td>{{ l.review_count }}</td>
              <td>
                <span class="ws-badge" :class="l.status === 'active' ? 'ws-badge-positive' : 'ws-badge-neutral'">
                  {{ l.status === 'active' ? 'Đang dạy' : 'Tạm ẩn' }}
                </span>
              </td>
              <td>
                <div style="display: flex; gap: 6px">
                  <button type="button" class="ws-btn-secondary" style="padding: 5px 11px" @click="openEdit(l)">
                    Sửa
                  </button>
                  <button type="button" class="ws-btn-remove" @click="removeLecturer(l)">Xóa</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="modalOpen" class="ws-modal-backdrop" @click.self="modalOpen = false">
        <div class="spark-modal" style="max-width: 660px">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px">
            <h3 style="margin: 0">{{ editingId ? 'Chỉnh sửa Giảng viên' : 'Thêm Giảng viên mới' }}</h3>
            <button type="button" class="ws-icon-btn" @click="modalOpen = false">
              <WsIcon name="x" :size="16" />
            </button>
          </div>

          <form class="ws-form" @submit.prevent="saveLecturer">
            <div class="ws-g3">
              <label class="ws-lbl">
                <span>Mã giảng viên *</span>
                <input v-model="form.code" type="text" class="ws-input" placeholder="GV-CNTT-09" required />
              </label>
              <label class="ws-lbl">
                <span>Học hàm / Học vị</span>
                <select v-model="form.academic_title" class="ws-select">
                  <option value="GS.TS.">GS.TS.</option>
                  <option value="PGS.TS.">PGS.TS.</option>
                  <option value="TS.">TS.</option>
                  <option value="ThS.">ThS.</option>
                </select>
              </label>
              <label class="ws-lbl">
                <span>Khoa / Ngành *</span>
                <select v-model="form.department_id" class="ws-select">
                  <option v-for="d in catalog.departments" :key="d.id" :value="d.id">{{ d.short_name }}</option>
                </select>
              </label>
            </div>

            <div class="ws-g2">
              <label class="ws-lbl">
                <span>Họ tên hiển thị đầy đủ *</span>
                <input v-model="form.full_name" type="text" class="ws-input" placeholder="TS. Nguyễn Văn B" required />
              </label>
              <label class="ws-lbl">
                <span>Trạng thái</span>
                <select v-model="form.status" class="ws-select">
                  <option value="active">Đang giảng dạy (Hiển thị)</option>
                  <option value="inactive">Tạm ẩn</option>
                </select>
              </label>
            </div>

            <div class="ws-g3">
              <label class="ws-lbl">
                <span>Email công vụ</span>
                <input v-model="form.email" type="email" class="ws-input" placeholder="gv@wusreview.edu.vn" />
              </label>
              <label class="ws-lbl">
                <span>Phòng làm việc</span>
                <input v-model="form.office" type="text" class="ws-input" placeholder="P.405 Tòa B1" />
              </label>
              <label class="ws-lbl">
                <span>Màu Avatar</span>
                <input v-model="form.avatar_color" type="color" class="ws-input" style="padding: 4px" />
              </label>
            </div>

            <label class="ws-lbl">
              <span>Hướng nghiên cứu (cách nhau dấu phẩy)</span>
              <input v-model="form.tagsText" type="text" class="ws-input" placeholder="AI, Hệ phân tán, Bảo mật" />
            </label>

            <label class="ws-lbl">
              <span>Tiểu sử & Phong cách giảng dạy</span>
              <textarea v-model="form.bio" class="ws-textarea" style="min-height: 76px"></textarea>
            </label>

            <div class="ws-lbl">
              <span>Phân công các Môn học phụ trách</span>
              <div class="ws-course-check-grid">
                <label v-for="co in catalog.courses" :key="co.id" class="ws-course-chk">
                  <input v-model="form.course_ids" type="checkbox" :value="co.id" />
                  <span>{{ co.code }} — {{ co.name }}</span>
                </label>
              </div>
            </div>

            <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 6px">
              <button type="button" class="ws-btn-secondary" @click="modalOpen = false">Hủy</button>
              <button type="submit" class="ws-btn-primary">
                {{ editingId ? 'Lưu cập nhật' : 'Tạo hồ sơ Giảng viên' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { api, initialsOf } from '../../utils/api'
import { useCatalogStore } from '../../stores/catalog'
import { useUiStore } from '../../stores/ui'
import WsIcon from '../../components/WsIcon.vue'

const catalog = useCatalogStore()
const ui = useUiStore()

const lecturers = ref<any[]>([])
const modalOpen = ref(false)
const editingId = ref<number | null>(null)

const form = reactive({
  code: '',
  full_name: '',
  academic_title: 'TS.',
  department_id: 1,
  email: '',
  office: '',
  avatar_color: '#615ced',
  bio: '',
  status: 'active',
  tagsText: '',
  course_ids: [] as number[]
})

async function fetchList() {
  const { data } = await api.get('/admin/lecturers')
  lecturers.value = data.lecturers || []
}

function openCreate() {
  editingId.value = null
  Object.assign(form, {
    code: `GV-NEW-${Math.floor(10 + Math.random() * 89)}`,
    full_name: '',
    academic_title: 'TS.',
    department_id: catalog.departments[0]?.id || 1,
    email: '',
    office: 'P.301 Tòa B1',
    avatar_color: '#615ced',
    bio: '',
    status: 'active',
    tagsText: 'Khoa học máy tính, Thực hành',
    course_ids: []
  })
  modalOpen.value = true
}

function openEdit(l: any) {
  editingId.value = l.id
  Object.assign(form, {
    code: l.code,
    full_name: l.full_name,
    academic_title: l.academic_title,
    department_id: l.department_id,
    email: l.email,
    office: l.office,
    avatar_color: l.avatar_color || '#615ced',
    bio: l.bio,
    status: l.status,
    tagsText: (l.research_tags || []).join(', '),
    course_ids: [...(l.course_ids || [])]
  })
  modalOpen.value = true
}

async function saveLecturer() {
  const payload = {
    ...form,
    research_tags: form.tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  }
  try {
    if (editingId.value) {
      await api.put(`/admin/lecturers/${editingId.value}`, payload)
      ui.notify('Đã cập nhật hồ sơ giảng viên!', 'success')
    } else {
      await api.post('/admin/lecturers', payload)
      ui.notify('Đã thêm giảng viên mới!', 'success')
    }
    modalOpen.value = false
    await fetchList()
    await catalog.ensureCatalog(true)
  } catch (err: any) {
    ui.notify(err?.response?.data?.error || 'Lỗi lưu giảng viên.', 'error')
  }
}

async function removeLecturer(l: any) {
  if (!confirm(`Xác nhận xóa hồ sơ giảng viên "${l.full_name}"?`)) return
  await api.delete(`/admin/lecturers/${l.id}`)
  ui.notify('Đã xóa hồ sơ giảng viên.', 'info')
  await fetchList()
}

onMounted(async () => {
  await catalog.ensureCatalog(true)
  await fetchList()
})
</script>

<style scoped>
.ws-admin-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.ws-admin-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}
.ws-admin-head h1 {
  margin: 0;
  font-size: 23px;
  font-weight: 700;
  letter-spacing: -0.04em;
}
.ws-admin-head p {
  margin: 4px 0 0;
  font-size: 13.5px;
  color: var(--ws-text-secondary);
}
.ws-av {
  width: 30px;
  height: 30px;
  border-radius: 9999px;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.ws-form {
  display: flex;
  flex-direction: column;
  gap: 11px;
}
.ws-g3 {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}
.ws-g2 {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 10px;
}
.ws-lbl {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.ws-lbl > span {
  font-size: 12px;
  font-weight: 600;
  color: var(--ws-text-secondary);
}
.ws-course-check-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
  max-height: 150px;
  overflow-y: auto;
  padding: 10px;
  border-radius: 10px;
  background: var(--ws-bg-muted);
}
.ws-course-chk {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12.5px;
  cursor: pointer;
}
@media (max-width: 768px) {
  .ws-g3,
  .ws-g2,
  .ws-course-check-grid {
    grid-template-columns: 1fr;
  }
}
</style>
