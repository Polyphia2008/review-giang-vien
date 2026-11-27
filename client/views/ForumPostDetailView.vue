<template>
  <div class="ws-post-detail-page">
    <RouterLink to="/forum" class="ws-back-link">← Quay lại Diễn đàn Blog Sinh viên</RouterLink>

    <div v-if="loading" class="ws-model-item">
      <div class="ws-skeleton-title" style="width: 70%; height: 24px; margin-bottom: 12px"></div>
      <div class="ws-skeleton-desc" style="width: 100%; height: 80px"></div>
    </div>

    <template v-else-if="post">
      <article class="ws-model-item ws-article-card">
        <div class="ws-article-badges">
          <span v-if="post.is_pinned" class="ws-badge-free">📌 BÀI VIẾT GHIM</span>
          <span class="ws-badge" :class="FORUM_CATEGORIES[post.category]?.badge || 'ws-badge-brand'">
            {{ FORUM_CATEGORIES[post.category]?.label || post.category }}
          </span>
          <span v-if="post.department_short" class="ws-badge ws-badge-neutral">{{ post.department_short }}</span>
          <RouterLink v-if="post.course_id" :to="`/lecturers?course_id=${post.course_id}`" class="ws-badge ws-badge-neutral">
            Môn {{ post.course_code }} — {{ post.course_name }}
          </RouterLink>
          <RouterLink v-if="post.lecturer_id" :to="`/lecturers/${post.lecturer_id}`" class="ws-badge ws-badge-positive">
            {{ post.lecturer_name }}
          </RouterLink>
        </div>

        <h1 class="ws-article-title">{{ post.title }}</h1>

        <div class="ws-article-author-bar">
          <div class="ws-author-left">
            <span class="ws-author-av" :style="{ background: post.author_color }">{{ initialsOf(post.author_name) }}</span>
            <div>
              <div class="ws-author-nm">
                {{ post.author_name }}
                <span v-if="post.author_role === 'admin'" class="ws-badge ws-badge-brand" style="margin-left: 6px">Admin</span>
              </div>
              <div class="ws-author-sub">
                Đăng ngày {{ formatDate(post.created_at) }} · {{ post.views }} lượt xem · Uy tín {{ post.author_reputation }}
              </div>
            </div>
          </div>

          <div class="ws-article-actions">
            <button
              type="button"
              class="ws-btn-secondary"
              :class="{ 'is-liked': post.liked }"
              @click="toggleLike"
            >
              <span>♥ Yêu thích ({{ post.likes_count }})</span>
            </button>
            <button type="button" class="ws-icon-btn" title="Báo cáo bài viết" @click="reportPost">
              <WsIcon name="flag" :size="14" />
            </button>
          </div>
        </div>

        <div class="ws-article-body">
          <p v-for="(para, idx) in paragraphs" :key="idx">{{ para }}</p>
        </div>

        <div v-if="post.tags?.length" class="ws-article-tags">
          <span v-for="t in post.tags" :key="t" class="ws-badge ws-badge-neutral"># {{ t }}</span>
        </div>
      </article>

      <section class="ws-model-item ws-comments-section">
        <h3>Thảo luận cộng đồng ({{ comments.length }})</h3>

        <form class="ws-comment-form" @submit.prevent="submitComment">
          <textarea
            v-model="commentText"
            class="ws-textarea"
            style="min-height: 76px"
            placeholder="Chia sẻ thêm góc nhìn, kinh nghiệm học hoặc câu hỏi của bạn..."
            required
          ></textarea>
          <div class="ws-comment-form-foot">
            <label class="ws-anon-chk">
              <input v-model="commentAnon" type="checkbox" />
              <span>Bình luận ẩn danh</span>
            </label>
            <button type="submit" class="ws-btn-primary" :disabled="sending">
              {{ sending ? 'Đang gửi...' : 'Gửi bình luận' }}
            </button>
          </div>
        </form>

        <div class="ws-comment-list">
          <div v-for="cm in comments" :key="cm.id" class="ws-comment-item">
            <span class="ws-cm-avatar" :style="{ background: cm.is_anonymous ? '#64748b' : cm.author_color }">
              {{ cm.is_anonymous ? 'SV' : initialsOf(cm.author_name) }}
            </span>
            <div class="ws-cm-body">
              <div class="ws-cm-head">
                <strong>{{ cm.author_name }}</strong>
                <span v-if="cm.author_role === 'admin' && !cm.is_anonymous" class="ws-badge ws-badge-brand">Admin</span>
                <span class="ws-cm-date">{{ formatDate(cm.created_at) }}</span>
              </div>
              <p>{{ cm.content }}</p>
            </div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { api, formatDate, initialsOf, FORUM_CATEGORIES } from '../utils/api'
import { useAuthStore } from '../stores/auth'
import { useUiStore } from '../stores/ui'
import WsIcon from '../components/WsIcon.vue'

const route = useRoute()
const auth = useAuthStore()
const ui = useUiStore()

const loading = ref(true)
const sending = ref(false)
const post = ref<any | null>(null)
const comments = ref<any[]>([])
const commentText = ref('')
const commentAnon = ref(false)

const paragraphs = computed(() => {
  if (!post.value?.content) return []
  return String(post.value.content)
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean)
})

async function loadPost() {
  loading.value = true
  try {
    const { data } = await api.get(`/forum/posts/${route.params.id}`)
    post.value = data.post
    comments.value = data.comments || []
  } finally {
    loading.value = false
  }
}

async function toggleLike() {
  if (!auth.isLoggedIn) {
    ui.openAuth('login')
    return
  }
  const { data } = await api.post(`/forum/posts/${post.value.id}/like`)
  post.value.liked = data.liked
  post.value.likes_count = data.likes_count
}

async function submitComment() {
  if (!auth.isLoggedIn) {
    ui.openAuth('login')
    return
  }
  sending.value = true
  try {
    await api.post(`/forum/posts/${post.value.id}/comments`, {
      content: commentText.value,
      is_anonymous: commentAnon.value
    })
    commentText.value = ''
    commentAnon.value = false
    ui.notify('Đã đăng bình luận!', 'success')
    await loadPost()
  } catch (err: any) {
    ui.notify(err?.response?.data?.error || 'Không thể gửi bình luận.', 'error')
  } finally {
    sending.value = false
  }
}

async function reportPost() {
  if (!auth.isLoggedIn) {
    ui.openAuth('login')
    return
  }
  await api.post('/reports', {
    target_type: 'post',
    target_id: post.value.id,
    reason: 'Yêu cầu kiểm duyệt nội dung bài viết diễn đàn',
    detail: 'Gửi từ trang chi tiết bài viết.'
  })
  ui.notify('Đã gửi báo cáo tới Ban quản trị.', 'info')
}

onMounted(loadPost)
</script>

<style scoped>
.ws-post-detail-page {
  max-width: 920px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.ws-back-link {
  font-size: 13px;
  font-weight: 500;
  color: var(--ws-text-secondary);
}
.ws-back-link:hover {
  color: var(--ws-text-primary);
}
.ws-article-card {
  padding: 26px 28px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.ws-article-badges {
  display: flex;
  gap: 7px;
  flex-wrap: wrap;
  align-items: center;
}
.ws-article-title {
  margin: 0;
  font-size: 26px;
  font-weight: 700;
  letter-spacing: -0.04em;
  line-height: 1.28;
}
.ws-article-author-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px 0;
  border-top: 1px solid var(--ws-border-subtle);
  border-bottom: 1px solid var(--ws-border-subtle);
  flex-wrap: wrap;
}
.ws-author-left {
  display: flex;
  align-items: center;
  gap: 11px;
}
.ws-author-av {
  width: 40px;
  height: 40px;
  border-radius: 9999px;
  color: #fff;
  font-weight: 700;
  font-size: 13px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.ws-author-nm {
  font-size: 14px;
  font-weight: 600;
}
.ws-author-sub {
  font-size: 12px;
  color: var(--ws-text-secondary);
}
.ws-article-actions {
  display: flex;
  gap: 8px;
}
.is-liked {
  background: var(--ws-badge-negative-bg) !important;
  color: var(--ws-badge-negative-text) !important;
}
.ws-article-body {
  font-size: 15px;
  line-height: 1.72;
  color: var(--ws-text-primary);
}
.ws-article-body p {
  margin: 0 0 14px;
}
.ws-article-tags {
  display: flex;
  gap: 7px;
  flex-wrap: wrap;
}
.ws-comments-section {
  padding: 22px 26px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.ws-comments-section h3 {
  margin: 0;
  font-size: 17px;
}
.ws-comment-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.ws-comment-form-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.ws-anon-chk {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  color: var(--ws-text-secondary);
  cursor: pointer;
}
.ws-comment-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ws-comment-item {
  display: flex;
  gap: 11px;
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--ws-bg-muted);
}
.ws-cm-avatar {
  width: 32px;
  height: 32px;
  border-radius: 9999px;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.ws-cm-body {
  flex: 1;
}
.ws-cm-head {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  margin-bottom: 4px;
}
.ws-cm-date {
  font-size: 11.5px;
  color: var(--ws-text-muted);
}
.ws-cm-body p {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.55;
}
</style>
