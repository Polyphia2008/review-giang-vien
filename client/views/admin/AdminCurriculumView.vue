<template>
  <div class="ws-admin-curriculum">
    <div class="ws-head">
      <div>
        <h1>Quản lý Ngành Đào Tạo & Học Phần</h1>
        <p>Thiết lập danh mục Khoa/Ngành và các môn học tín chỉ trong toàn trường</p>
      </div>
      <div class="ws-segmented">
        <button type="button" class="ws-segmented-btn" :class="{ 'is-active': tab === 'courses' }" @click="tab = 'courses'">
          Môn học ({{ catalog.courses.length }})
        </button>
        <button type="button" class="ws-segmented-btn" :class="{ 'is-active': tab === 'departments' }" @click="tab = 'departments'">
          Khoa / Ngành ({{ catalog.departments.length }})
        </button>
      </div>
    </div>

    <template v-if="tab === 'courses'">
      <form class="ws-model-item ws-inline-card" @submit.prevent="saveCourse">
        <h3 style="margin: 0 0 10px">{{ editingCourseId ? 'Cập nhật Học phần' : 'Thêm Học phần mới' }}</h3>
        <div class="ws-row-4">
          <input v-model="courseForm.code" type="text" class="ws-input" placeholder="Mã môn (VD: IT4099)" required />
          <input v-model="courseForm.name" type="text" class="ws-input" placeholder="Tên môn học" required />
          <select v-model="courseForm.department_id" class="ws-select">
            <option v-for="d in catalog.departments" :key="d.id" :value="d.id">{{ d.short_name }}</option>
          </select>
          <input v-model.number="courseForm.credits" type="number" min="1" max="10" class="ws-input" placeholder="Số TC" />
        </div>
        <div class="ws-row-3" style="margin-top: 10px">
          <input v-model="courseForm.semester_hint" type="text" class="ws-input" placeholder="Gợi ý học kỳ (HK1 - Năm 3)" />
          <input v-model="courseForm.description" type="text" class="ws-input" placeholder="Mô tả tóm tắt nội dung học phần..." />
          <div style="display: flex; gap: 8px">
            <button type="submit" class="ws-btn-primary" style="flex: 1">
              {{ editingCourseId ? 'Lưu môn học' : '+ Thêm môn học' }}
            </button>
            <button v-if="editingCourseId" type="button" class="ws-btn-secondary" @click="resetCourseForm">Hủy</button>
          </div>
        </div>
      </form>

      <div class="ws-table-shell">
        <div class="ws-table-inset">
          <table class="ws-table">
            <thead>
              <tr>
                <th>Mã môn</th>
                <th>Tên học phần</th>
                <th>Khoa quản lý</th>
                <th>Tín chỉ</th>
                <th>Gợi ý kỳ</th>
                <th>GV dạy</th>
                <th>Review</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="co in catalog.courses" :key="co.id">
                <td><span class="ws-badge ws-badge-brand">{{ co.code }}</span></td>
                <td>
                  <strong>{{ co.name }}</strong>
                  <div style="font-size: 12px; color: var(--ws-text-secondary)">{{ co.description }}</div>
                </td>
                <td>{{ co.department_short }}</td>
                <td>{{ co.credits }} TC</td>
                <td>{{ co.semester_hint }}</td>
                <td>{{ co.lecturer_count }}</td>
                <td>{{ co.review_count }}</td>
                <td>
                  <div style="display: flex; gap: 6px">
                    <button type="button" class="ws-btn-secondary" style="padding: 4px 10px" @click="editCourse(co)">Sửa</button>
                    <button type="button" class="ws-btn-remove" @click="deleteCourse(co)">Xóa</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <template v-else>
      <form class="ws-model-item ws-inline-card" @submit.prevent="saveDept">
        <h3 style="margin: 0 0 10px">{{ editingDeptId ? 'Cập nhật Khoa / Ngành' : 'Thêm Khoa / Ngành mới' }}</h3>
        <div class="ws-row-4">
          <input v-model="deptForm.code" type="text" class="ws-input" placeholder="Mã Khoa (VD: KHMT)" required />
          <input v-model="deptForm.short_name" type="text" class="ws-input" placeholder="Tên ngắn (KH Máy tính)" required />
          <input v-model="deptForm.name" type="text" class="ws-input" placeholder="Tên đầy đủ của Khoa" required />
          <input v-model="deptForm.accent_color" type="color" class="ws-input" style="padding: 4px" />
        </div>
        <div class="ws-row-2" style="margin-top: 10px">
          <input v-model="deptForm.description" type="text" class="ws-input" placeholder="Mô tả các chuyên ngành đào tạo..." />
          <div style="display: flex; gap: 8px">
            <button type="submit" class="ws-btn-primary">
              {{ editingDeptId ? 'Cập nhật Khoa' : '+ Tạo Khoa mới' }}
            </button>
            <button v-if="editingDeptId" type="button" class="ws-btn-secondary" @click="resetDeptForm">Hủy</button>
          </div>
        </div>
      </form>

      <div class="ws-table-shell">
        <div class="ws-table-inset">
          <table class="ws-table">
            <thead>
              <tr>
                <th>Mã</th>
                <th>Tên Khoa / Ngành</th>
                <th>Mô tả</th>
                <th>Số GV</th>
                <th>Số Môn</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="d in catalog.departments" :key="d.id">
                <td><span class="ws-badge ws-badge-brand">{{ d.code }}</span></td>
                <td><strong>{{ d.name }}</strong></td>
                <td style="font-size: 12.5px; color: var(--ws-text-secondary)">{{ d.description }}</td>
                <td>{{ d.lecturer_count }}</td>
                <td>{{ d.course_count }}</td>
                <td>
                  <div style="display: flex; gap: 6px">
                    <button type="button" class="ws-btn-secondary" style="padding: 4px 10px" @click="editDept(d)">Sửa</button>
                    <button type="button" class="ws-btn-remove" @click="deleteDept(d)">Xóa</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { api } from '../../utils/api'
import { useCatalogStore } from '../../stores/catalog'
import { useUiStore } from '../../stores/ui'

const catalog = useCatalogStore()
const ui = useUiStore()
const tab = ref<'courses' | 'departments'>('courses')

const editingCourseId = ref<number | null>(null)
const courseForm = reactive({
  code: '',
  name: '',
  credits: 3,
  department_id: 1,
  semester_hint: 'HK1 - Năm 3',
  description: '',
  difficulty_avg: 3.2
})

const editingDeptId = ref<number | null>(null)
const deptForm = reactive({
  code: '',
  name: '',
  short_name: '',
  description: '',
  icon_name: 'cpu',
  accent_color: '#6366f1'
})

function resetCourseForm() {
  editingCourseId.value = null
  Object.assign(courseForm, {
    code: '',
    name: '',
    credits: 3,
    department_id: catalog.departments[0]?.id || 1,
    semester_hint: 'HK1 - Năm 3',
    description: '',
    difficulty_avg: 3.2
  })
}

function editCourse(co: any) {
  editingCourseId.value = co.id
  Object.assign(courseForm, {
    code: co.code,
    name: co.name,
    credits: co.credits,
    department_id: co.department_id,
    semester_hint: co.semester_hint,
    description: co.description,
    difficulty_avg: co.difficulty_avg
  })
}

async function saveCourse() {
  try {
    if (editingCourseId.value) {
      await api.put(`/admin/courses/${editingCourseId.value}`, courseForm)
      ui.notify('Đã cập nhật học phần!', 'success')
    } else {
      await api.post('/admin/courses', courseForm)
      ui.notify('Đã thêm học phần mới!', 'success')
    }
    resetCourseForm()
    await catalog.ensureCatalog(true)
  } catch (err: any) {
    ui.notify(err?.response?.data?.error || 'Không thể lưu môn học.', 'error')
  }
}

async function deleteCourse(co: any) {
  if (!confirm(`Xóa học phần ${co.code} - ${co.name}?`)) return
  await api.delete(`/admin/courses/${co.id}`)
  ui.notify('Đã xóa học phần.', 'info')
  await catalog.ensureCatalog(true)
}

function resetDeptForm() {
  editingDeptId.value = null
  Object.assign(deptForm, {
    code: '',
    name: '',
    short_name: '',
    description: '',
    icon_name: 'cpu',
    accent_color: '#6366f1'
  })
}

function editDept(d: any) {
  editingDeptId.value = d.id
  Object.assign(deptForm, {
    code: d.code,
    name: d.name,
    short_name: d.short_name,
    description: d.description,
    icon_name: d.icon_name || 'cpu',
    accent_color: d.accent_color || '#6366f1'
  })
}

async function saveDept() {
  try {
    if (editingDeptId.value) {
      await api.put(`/admin/departments/${editingDeptId.value}`, deptForm)
      ui.notify('Đã cập nhật Khoa / Ngành!', 'success')
    } else {
      await api.post('/admin/departments', deptForm)
      ui.notify('Đã tạo Khoa / Ngành mới!', 'success')
    }
    resetDeptForm()
    await catalog.ensureCatalog(true)
  } catch (err: any) {
    ui.notify(err?.response?.data?.error || 'Không thể lưu Khoa.', 'error')
  }
}

async function deleteDept(d: any) {
  if (!confirm(`Xóa Khoa ${d.name}?`)) return
  try {
    await api.delete(`/admin/departments/${d.id}`)
    ui.notify('Đã xóa Khoa.', 'info')
    await catalog.ensureCatalog(true)
  } catch (err: any) {
    ui.notify(err?.response?.data?.error || 'Không thể xóa Khoa.', 'error')
  }
}

onMounted(() => {
  catalog.ensureCatalog(true)
})
</script>

<style scoped>
.ws-admin-curriculum {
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
.ws-row-4 {
  display: grid;
  grid-template-columns: 1fr 2fr 1.2fr 0.7fr;
  gap: 10px;
}
.ws-row-3 {
  display: grid;
  grid-template-columns: 1fr 2fr 1.1fr;
  gap: 10px;
}
.ws-row-2 {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 10px;
}
@media (max-width: 860px) {
  .ws-row-4,
  .ws-row-3,
  .ws-row-2 {
    grid-template-columns: 1fr;
  }
}
</style>
