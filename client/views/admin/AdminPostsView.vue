<template>
  <div class="ws-admin-posts">
    <div class="ws-head">
      <div>
        <h1>Quản lý Bài viết Blog & Ghim Tiêu Biểu</h1>
        <p>Ghim bài chia sẻ chất lượng lên đầu diễn đàn, ẩn bài vi phạm hoặc kiểm soát luồng thảo luận</p>
      </div>
    </div>

    <div class="ws-table-shell">
      <div class="ws-table-inset">
        <table class="ws-table">
          <thead>
            <tr>
              <th>Tiêu đề bài viết</th>
              <th>Chuyên mục</th>
              <th>Tác giả</th>
              <th>Tương tác</th>
              <th>Ghim</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in posts" :key="p.id">
              <td>
                <RouterLink :to="`/forum/${p.id}`" style="font-weight: 600">{{ p.title }}</RouterLink>
                <div style="font-size: 12px; color: var(--ws-text-secondary)">
                  {{ p.department_short || 'Toàn trường' }} {{ p.course_code ? `· ${p.course_code}` : '' }} · {{ formatDate(p.created_at) }}
                </div>
              </td>
              <td>
                <span class="ws-badge ws-badge-brand">{{ FORUM_CATEGORIES[p.category]?.label || p.category }}</span>
              </td>
              <td>{{ p.author_name }}</td>
              <td style="font-size: 12.5px">♥ {{ p.likes_count }} · 💬 {{ p.comments_count }} · 👁 {{ p.views }}</td>
              <td>
                <span v-if="p.is_pinned" class="ws-badge-free">ĐANG GHIM</span>
                <span v-else style="font-size: 12px; color: var(--ws-text-muted)">Thường</span>
              </td>
              <td>
                <span class="ws-badge" :class="p.status === 'published' ? 'ws-badge-positive' : 'ws-badge-warning'">
                  {{ p.status === 'published' ? 'Hiển thị' : 'Đang ẩn' }}
                </span>
              </td>
              <td>
                <div style="display: flex; gap: 6px; flex-wrap: wrap">
                  <button type="button" class="ws-btn-secondary" style="padding: 4px 10px" @click="togglePin(p)">
                    {{ p.is_pinned ? 'Bỏ ghim' : '📌 Ghim đầu' }}
                  </button>
                  <button type="button" class="ws-btn-secondary" style="padding: 4px 10px" @click="togglePublish(p)">
                    {{ p.status === 'published' ? 'Tạm ẩn' : 'Mở lại' }}
                  </button>
                  <button type="button" class="ws-btn-remove" @click="removePost(p)">Xóa</button>
                </div>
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
import { api, formatDate, FORUM_CATEGORIES } from '../../utils/api'
import { useUiStore } from '../../stores/ui'

const ui = useUiStore()
const posts = ref<any[]>([])

async function fetchPosts() {
  const { data } = await api.get('/admin/posts')
  posts.value = data.posts || []
}

async function togglePin(p: any) {
  await api.patch(`/admin/posts/${p.id}`, { is_pinned: !p.is_pinned })
  ui.notify(p.is_pinned ? 'Đã bỏ ghim bài viết.' : 'Đã ghim bài viết lên đầu diễn đàn!', 'success')
  await fetchPosts()
}

async function togglePublish(p: any) {
  const next = p.status === 'published' ? 'hidden' : 'published'
  await api.patch(`/admin/posts/${p.id}`, { status: next })
  ui.notify('Đã cập nhật trạng thái bài viết.', 'success')
  await fetchPosts()
}

async function removePost(p: any) {
  if (!confirm(`Xóa bài viết "${p.title}"?`)) return
  await api.delete(`/admin/posts/${p.id}`)
  ui.notify('Đã xóa bài viết.', 'info')
  await fetchPosts()
}

onMounted(fetchPosts)
</script>

<style scoped>
.ws-admin-posts {
  display: flex;
  flex-direction: column;
  gap: 18px;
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
