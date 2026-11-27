<template>
  <div class="ws-forum-page">
    <div class="ws-forum-hero ws-model-item">
      <div>
        <div style="display: flex; gap: 8px; align-items: center; margin-bottom: 8px">
          <span class="ws-badge ws-badge-brand">BLOG & DIỄN ĐÀN HỌC THUẬT</span>
          <span class="ws-badge-free">SINH VIÊN CHIA SẺ</span>
        </div>
        <h1>Diễn đàn Kinh nghiệm Học tập & Chọn lớp Tín chỉ</h1>
        <p>
          Nơi sinh viên đăng bài chia sẻ lộ trình đạt A+, review đồ án thực tế, tổng hợp đề cương và giải đáp thắc mắc theo từng ngành học.
        </p>
      </div>
      <button type="button" class="ws-btn-primary" @click="openComposer">
        <WsIcon name="plus" :size="16" />
        <span>Viết bài chia sẻ mới</span>
      </button>
    </div>

    <div class="ws-forum-toolbar">
      <div class="ws-cat-pills">
        <button
          type="button"
          class="ws-cat-btn"
          :class="{ 'is-active': filters.category === 'all' }"
          @click="setCategory('all')"
        >
          Tất cả chuyên mục
        </button>
        <button
          v-for="(meta, slug) in FORUM_CATEGORIES"
          :key="slug"
          type="button"
          class="ws-cat-btn"
          :class="{ 'is-active': filters.category === slug }"
          @click="setCategory(slug)"
        >
          {{ meta.label }}
        </button>
      </div>

      <div class="ws-forum-filters">
        <input
          v-model="filters.q"
          type="text"
          class="ws-pill-input"
          style="max-width: 260px"
          placeholder="Tìm tiêu đề, nhãn bài viết..."
          @input="fetchPosts"
        />
        <select v-model="filters.department_id" class="ws-select" style="width: auto" @change="fetchPosts">
          <option value="">Mọi Khoa / Ngành</option>
          <option v-for="d in catalog.departments" :key="d.id" :value="String(d.id)">{{ d.short_name }}</option>
        </select>
        <select v-model="filters.sort" class="ws-select" style="width: auto" @change="fetchPosts">
          <option value="latest">Mới nhất</option>
          <option value="popular">Được yêu thích nhất</option>
          <option value="discussed">Sôi nổi bình luận</option>
        </select>
      </div>
    </div>

    <div v-if="loading" class="ws-post-list">
      <div v-for="i in 4" :key="i" class="ws-model-item">
        <div class="ws-skeleton-title" style="width: 55%; height: 18px; margin-bottom: 10px"></div>
        <div class="ws-skeleton-desc" style="width: 90%; height: 14px; margin-bottom: 6px"></div>
        <div class="ws-skeleton-desc" style="width: 40%; height: 13px"></div>
      </div>
    </div>

    <div v-else-if="posts.length === 0" class="ws-model-item" style="text-align: center; padding: 38px">
      <h3>Chưa có bài thảo luận nào trong mục này</h3>
      <p style="color: var(--ws-text-secondary); margin: 6px 0 16px">Hãy mở đầu chủ đề mới để kết nối các bạn cùng ngành!</p>
      <button type="button" class="ws-btn-primary" @click="openComposer">Đăng bài viết đầu tiên</button>
    </div>

    <div v-else class="ws-post-list">
      <RouterLink
        v-for="p in posts"
        :key="p.id"
        :to="`/forum/${p.id}`"
        class="ws-model-item is-interactive ws-forum-row"
      >
        <div class="ws-forum-row-main">
          <div class="ws-forum-badges">
            <span v-if="p.is_pinned" class="ws-badge-free">📌 ĐÃ GHIM</span>
            <span class="ws-badge" :class="FORUM_CATEGORIES[p.category]?.badge || 'ws-badge-brand'">
              {{ FORUM_CATEGORIES[p.category]?.label || p.category }}
            </span>
            <span v-if="p.department_short" class="ws-badge ws-badge-neutral">{{ p.department_short }}</span>
            <span v-if="p.course_code" class="ws-badge ws-badge-neutral">Môn {{ p.course_code }}</span>
            <span v-if="p.lecturer_name" class="ws-badge ws-badge-positive">{{ p.lecturer_name }}</span>
          </div>

          <h2 class="ws-forum-title">{{ p.title }}</h2>
          <p class="ws-forum-summary">{{ p.summary }}</p>

          <div class="ws-forum-meta-row">
            <div class="ws-forum-author">
              <span class="ws-author-dot" :style="{ background: p.author_color }">{{ initialsOf(p.author_name) }}</span>
              <span>{{ p.author_name }}</span>
              <span>· {{ formatDate(p.created_at) }}</span>
            </div>
            <div class="ws-forum-tags">
              <span v-for="t in p.tags" :key="t" class="ws-tag-chip">#{{ t }}</span>
            </div>
          </div>
        </div>

        <div class="ws-forum-metrics">
          <div class="ws-f-stat">
            <strong>{{ p.likes_count }}</strong>
            <span>Yêu thích</span>
          </div>
          <div class="ws-f-stat">
            <strong>{{ p.comments_count }}</strong>
            <span>Bình luận</span>
          </div>
          <div class="ws-f-stat">
            <strong>{{ p.views }}</strong>
            <span>Lượt đọc</span>
          </div>
        </div>
      </RouterLink>
    </div>

    <Teleport to="body">
      <div v-if="composerOpen" class="ws-modal-backdrop" @click.self="composerOpen = false">
        <div class="spark-modal" style="max-width: 680px">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px">
            <h3 style="margin: 0; font-size: 18px">Đăng bài viết mới lên Diễn đàn Sinh viên</h3>
            <button type="button" class="ws-icon-btn" @click="composerOpen = false">
              <WsIcon name="x" :size="16" />
            </button>
          </div>

          <form class="ws-composer-form" @submit.prevent="submitPost">
            <div class="ws-comp-grid-2">
              <label class="ws-lbl">
                <span>Chuyên mục *</span>
                <select v-model="postForm.category" class="ws-select">
                  <option v-for="(meta, slug) in FORUM_CATEGORIES" :key="slug" :value="slug">
                    {{ meta.label }}
                  </option>
                </select>
              </label>
              <label class="ws-lbl">
                <span>Khoa / Ngành liên quan</span>
                <select v-model="postForm.department_id" class="ws-select">
                  <option value="">-- Không giới hạn --</option>
                  <option v-for="d in catalog.departments" :key="d.id" :value="d.id">{{ d.short_name }}</option>
                </select>
              </label>
            </div>

            <div class="ws-comp-grid-2">
              <label class="ws-lbl">
                <span>Môn học liên quan (tùy chọn)</span>
                <select v-model="postForm.course_id" class="ws-select">
                  <option value="">-- Chọn học phần --</option>
                  <option v-for="co in catalog.courses" :key="co.id" :value="co.id">
                    {{ co.code }} — {{ co.name }}
                  </option>
                </select>
              </label>
              <label class="ws-lbl">
                <span>Nhãn từ khóa (cách nhau dấu phẩy)</span>
                <input v-model="postForm.tagsText" type="text" class="ws-input" placeholder="Bí kíp A+, Đề cương, IT3011" />
              </label>
            </div>

            <label class="ws-lbl">
              <span>Tiêu đề bài viết *</span>
              <input
                v-model="postForm.title"
                type="text"
                class="ws-input"
                placeholder="Nhập tiêu đề rõ ràng, thu hút sinh viên cùng ngành..."
                required
              />
            </label>

            <label class="ws-lbl">
              <span>Tóm tắt ngắn (hiển thị ngoài danh sách)</span>
              <input
                v-model="postForm.summary"
                type="text"
                class="ws-input"
                placeholder="1–2 câu giới thiệu nội dung chính của bài viết..."
              />
            </label>

            <label class="ws-lbl">
              <span>Nội dung chi tiết *</span>
              <textarea
                v-model="postForm.content"
                class="ws-textarea"
                style="min-height: 170px"
                placeholder="Chia sẻ chi tiết lộ trình học, lưu ý làm đồ án, cách ôn tập..."
                required
              ></textarea>
            </label>

            <div style="display: flex; justify-content: flex-end; gap: 10px">
              <button type="button" class="ws-btn-secondary" @click="composerOpen = false">Hủy</button>
              <button type="submit" class="ws-btn-primary" :disabled="submitting">
                {{ submitting ? 'Đang đăng bài...' : 'Xuất bản bài viết' }}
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
import { useRoute, useRouter } from 'vue-router'
import { api, formatDate, initialsOf, FORUM_CATEGORIES } from '../utils/api'
import { useAuthStore } from '../stores/auth'
import { useUiStore } from '../stores/ui'
import { useCatalogStore } from '../stores/catalog'
import WsIcon from '../components/WsIcon.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const ui = useUiStore()
const catalog = useCatalogStore()

const loading = ref(true)
const submitting = ref(false)
const composerOpen = ref(false)
const posts = ref<any[]>([])

const filters = reactive({
  category: 'all',
  department_id: String(route.query.department_id || ''),
  course_id: String(route.query.course_id || ''),
  q: '',
  sort: 'latest'
})

const postForm = reactive({
  category: 'kinh-nghiem-hoc',
  department_id: '' as string | number,
  course_id: '' as string | number,
  title: '',
  summary: '',
  content: '',
  tagsText: 'Kinh nghiệm học, Đạt A+'
})

function setCategory(cat: string) {
  filters.category = cat
  fetchPosts()
}

function openComposer() {
  if (!auth.isLoggedIn) {
    ui.notify('Vui lòng đăng nhập để đăng bài thảo luận.', 'info')
    ui.openAuth('login')
    return
  }
  composerOpen.value = true
}

async function fetchPosts() {
  loading.value = true
  try {
    const params: any = { sort: filters.sort }
    if (filters.category !== 'all') params.category = filters.category
    if (filters.department_id) params.department_id = filters.department_id
    if (filters.course_id) params.course_id = filters.course_id
    if (filters.q.trim()) params.q = filters.q.trim()
    const { data } = await api.get('/forum/posts', { params })
    posts.value = data.posts || []
  } finally {
    loading.value = false
  }
}

async function submitPost() {
  submitting.value = true
  try {
    const tags = postForm.tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const { data } = await api.post('/forum/posts', {
      category: postForm.category,
      department_id: postForm.department_id || null,
      course_id: postForm.course_id || null,
      title: postForm.title,
      summary: postForm.summary,
      content: postForm.content,
      tags
    })
    composerOpen.value = false
    ui.notify('Đã xuất bản bài viết thành công!', 'success')
    router.push(`/forum/${data.id}`)
  } catch (err: any) {
    ui.notify(err?.response?.data?.error || 'Không thể đăng bài viết.', 'error')
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  await catalog.ensureCatalog()
  await fetchPosts()
})
</script>

<style scoped>
.ws-forum-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.ws-forum-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 22px 24px;
  flex-wrap: wrap;
}
.ws-forum-hero h1 {
  margin: 0 0 6px;
  font-size: 23px;
  font-weight: 700;
  letter-spacing: -0.04em;
}
.ws-forum-hero p {
  margin: 0;
  font-size: 13.5px;
  color: var(--ws-text-secondary);
  max-width: 680px;
}
.ws-forum-toolbar {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ws-cat-pills {
  display: flex;
  gap: 7px;
  flex-wrap: wrap;
}
.ws-cat-btn {
  padding: 6px 14px;
  border-radius: 9999px;
  border: 1px solid var(--ws-border);
  background: var(--ws-bg-card);
  color: var(--ws-text-secondary);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
}
.ws-cat-btn.is-active {
  background: var(--ws-primary);
  color: var(--ws-primary-text);
  border-color: var(--ws-primary);
}
.ws-forum-filters {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.ws-post-list {
  display: flex;
  flex-direction: column;
  gap: 13px;
}
.ws-forum-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 18px 20px;
}
.ws-forum-row-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ws-forum-badges {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  align-items: center;
}
.ws-forum-title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.35;
}
.ws-forum-summary {
  margin: 0;
  font-size: 13.5px;
  color: var(--ws-text-secondary);
  line-height: 1.5;
}
.ws-forum-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 2px;
}
.ws-forum-author {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12.5px;
  color: var(--ws-text-secondary);
}
.ws-author-dot {
  width: 24px;
  height: 24px;
  border-radius: 9999px;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.ws-forum-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.ws-tag-chip {
  font-size: 11.5px;
  color: var(--ws-text-muted);
}
.ws-forum-metrics {
  display: flex;
  gap: 14px;
  flex-shrink: 0;
}
.ws-f-stat {
  background: var(--ws-bg-muted);
  border-radius: 12px;
  padding: 9px 13px;
  min-width: 72px;
  text-align: center;
}
.ws-f-stat strong {
  display: block;
  font-size: 15px;
}
.ws-f-stat span {
  font-size: 11px;
  color: var(--ws-text-secondary);
}
.ws-composer-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ws-comp-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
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
@media (max-width: 800px) {
  .ws-forum-row {
    flex-direction: column;
    align-items: stretch;
  }
  .ws-comp-grid-2 {
    grid-template-columns: 1fr;
  }
}
</style>
