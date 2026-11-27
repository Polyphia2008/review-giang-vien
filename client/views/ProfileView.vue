<template>
  <div class="ws-profile-page">
    <div v-if="!auth.user" class="ws-model-item" style="text-align: center; padding: 40px">
      <h3>Bạn chưa đăng nhập</h3>
      <p style="color: var(--ws-text-secondary); margin: 8px 0 16px">Đăng nhập để quản lý hồ sơ sinh viên, lịch sử review và bài viết diễn đàn.</p>
      <button type="button" class="ws-btn-primary" @click="ui.openAuth('login')">Mở cửa sổ Đăng nhập</button>
    </div>

    <template v-else>
      <section class="ws-model-item ws-user-hero">
        <div class="ws-u-left">
          <span class="ws-u-avatar" :style="{ background: form.avatar_color }">
            {{ initialsOf(auth.user.full_name) }}
          </span>
          <div>
            <div style="display: flex; gap: 8px; align-items: center; margin-bottom: 4px">
              <h1 style="margin: 0; font-size: 22px">{{ auth.user.full_name }}</h1>
              <span class="ws-badge" :class="auth.isAdmin ? 'ws-badge-brand' : 'ws-badge-positive'">
                {{ auth.isAdmin ? 'Quản trị viên' : 'Sinh viên' }}
              </span>
            </div>
            <div style="font-size: 13px; color: var(--ws-text-secondary)">
              @{{ auth.user.username }} · {{ auth.user.email }} · Mã số: <strong>{{ auth.user.student_code || 'N/A' }}</strong>
            </div>
          </div>
        </div>
        <div class="ws-rep-box">
          <div class="ws-rep-val">{{ auth.user.reputation }}</div>
          <div class="ws-rep-lbl">Điểm uy tín học thuật</div>
        </div>
      </section>

      <div class="ws-profile-cols">
        <form class="ws-model-item ws-profile-form" @submit.prevent="saveProfile">
          <h3>Cập nhật Hồ sơ Cá nhân</h3>
          <label class="ws-lbl">
            <span>Họ và tên hiển thị</span>
            <input v-model="form.full_name" type="text" class="ws-input" required />
          </label>
          <label class="ws-lbl">
            <span>Mã sinh viên / Định danh</span>
            <input v-model="form.student_code" type="text" class="ws-input" />
          </label>
          <label class="ws-lbl">
            <span>Khoa / Ngành theo học</span>
            <select v-model="form.department_id" class="ws-select">
              <option v-for="d in catalog.departments" :key="d.id" :value="d.id">{{ d.name }}</option>
            </select>
          </label>
          <label class="ws-lbl">
            <span>Màu đại diện</span>
            <div class="ws-color-swatches">
              <button
                v-for="c in palette"
                :key="c"
                type="button"
                class="ws-swatch"
                :class="{ 'is-picked': form.avatar_color === c }"
                :style="{ background: c }"
                @click="form.avatar_color = c"
              ></button>
            </div>
          </label>
          <label class="ws-lbl">
            <span>Giới thiệu ngắn</span>
            <textarea v-model="form.bio" class="ws-textarea"></textarea>
          </label>
          <button type="submit" class="ws-btn-primary">Lưu thay đổi</button>
        </form>

        <div class="ws-activity-col">
          <div class="ws-model-item">
            <h3 style="margin: 0 0 12px">Đánh giá giảng viên đã gửi ({{ activity.reviews.length }})</h3>
            <div v-if="activity.reviews.length === 0" style="font-size: 13px; color: var(--ws-text-secondary)">
              Bạn chưa gửi đánh giá giảng viên nào.
            </div>
            <div v-else class="ws-act-list">
              <RouterLink
                v-for="r in activity.reviews"
                :key="r.id"
                :to="`/lecturers/${r.lecturer_id}`"
                class="ws-act-item"
              >
                <div>
                  <strong>{{ r.lecturer_name }}</strong> · {{ r.course_code }}
                  <div class="ws-act-sub">{{ r.title }}</div>
                </div>
                <span class="ws-badge ws-badge-positive">★ {{ r.overall_rating }}.0</span>
              </RouterLink>
            </div>
          </div>

          <div class="ws-model-item">
            <h3 style="margin: 0 0 12px">Bài viết diễn đàn của bạn ({{ activity.posts.length }})</h3>
            <div v-if="activity.posts.length === 0" style="font-size: 13px; color: var(--ws-text-secondary)">
              Bạn chưa đăng bài viết nào trên diễn đàn.
            </div>
            <div v-else class="ws-act-list">
              <RouterLink
                v-for="p in activity.posts"
                :key="p.id"
                :to="`/forum/${p.id}`"
                class="ws-act-item"
              >
                <div>
                  <strong>{{ p.title }}</strong>
                  <div class="ws-act-sub">♥ {{ p.likes_count }} · 💬 {{ p.comments_count }} · 👁 {{ p.views }}</div>
                </div>
                <span class="ws-badge ws-badge-neutral">{{ formatDate(p.created_at) }}</span>
              </RouterLink>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { reactive, onMounted, watch } from 'vue'
import { api, formatDate, initialsOf } from '../utils/api'
import { useAuthStore } from '../stores/auth'
import { useUiStore } from '../stores/ui'
import { useCatalogStore } from '../stores/catalog'

const auth = useAuthStore()
const ui = useUiStore()
const catalog = useCatalogStore()

const palette = ['#0f172a', '#615ced', '#10b981', '#0ea5e9', '#8b5cf6', '#f59e0b', '#ec4899']

const form = reactive({
  full_name: '',
  student_code: '',
  department_id: 1,
  avatar_color: '#615ced',
  bio: ''
})

const activity = reactive<{ reviews: any[]; posts: any[] }>({
  reviews: [],
  posts: []
})

function syncFromUser() {
  if (!auth.user) return
  form.full_name = auth.user.full_name
  form.student_code = auth.user.student_code || ''
  form.department_id = auth.user.department_id || 1
  form.avatar_color = auth.user.avatar_color || '#615ced'
  form.bio = auth.user.bio || ''
}

async function loadActivity() {
  if (!auth.isLoggedIn) return
  const { data } = await api.get('/my/activity')
  activity.reviews = data.reviews || []
  activity.posts = data.posts || []
}

async function saveProfile() {
  await auth.updateProfile(form)
  ui.notify('Đã lưu thông tin hồ sơ cá nhân!', 'success')
}

watch(() => auth.user, syncFromUser, { immediate: true })

onMounted(async () => {
  await catalog.ensureCatalog()
  syncFromUser()
  await loadActivity()
})
</script>

<style scoped>
.ws-profile-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.ws-user-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 22px 24px;
  flex-wrap: wrap;
}
.ws-u-left {
  display: flex;
  align-items: center;
  gap: 15px;
}
.ws-u-avatar {
  width: 60px;
  height: 60px;
  border-radius: 9999px;
  color: #fff;
  font-size: 20px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.ws-rep-box {
  background: var(--ws-bg-muted);
  padding: 12px 18px;
  border-radius: 14px;
  text-align: center;
}
.ws-rep-val {
  font-size: 24px;
  font-weight: 800;
}
.ws-rep-lbl {
  font-size: 11.5px;
  color: var(--ws-text-secondary);
}
.ws-profile-cols {
  display: grid;
  grid-template-columns: 380px minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}
.ws-profile-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ws-profile-form h3 {
  margin: 0 0 4px;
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
.ws-color-swatches {
  display: flex;
  gap: 8px;
}
.ws-swatch {
  width: 26px;
  height: 26px;
  border-radius: 9999px;
  border: 2px solid transparent;
  cursor: pointer;
}
.ws-swatch.is-picked {
  outline: 2px solid var(--ws-focus-border);
  outline-offset: 2px;
}
.ws-activity-col {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.ws-act-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.ws-act-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--ws-bg-muted);
  font-size: 13.5px;
}
.ws-act-sub {
  font-size: 12px;
  color: var(--ws-text-secondary);
  margin-top: 2px;
}
@media (max-width: 900px) {
  .ws-profile-cols {
    grid-template-columns: 1fr;
  }
}
</style>
