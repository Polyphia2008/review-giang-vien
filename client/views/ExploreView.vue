<template>
  <div class="ws-explore-page">
    <section class="ws-explore-banner ws-model-item">
      <div class="ws-banner-left">
        <div class="ws-banner-badges">
          <span class="ws-badge ws-badge-brand">CỔNG HỌC THUẬT SINH VIÊN</span>
          <span class="ws-badge-free">WUSREVIEW HUB</span>
        </div>
        <h1>Khám phá đánh giá giảng viên & kinh nghiệm học phần</h1>
        <p>
          Dữ liệu minh bạch từ cộng đồng sinh viên các khóa: điểm giảng dạy, mức độ công tâm, tỷ lệ đăng ký học lại và kho bài viết hướng dẫn ôn tập đạt A+.
        </p>
        <div class="ws-banner-actions">
          <RouterLink to="/lecturers" class="ws-btn-primary">
            <WsIcon name="users" :size="15" />
            <span>Tra cứu Giảng viên</span>
          </RouterLink>
          <RouterLink to="/forum" class="ws-btn-secondary">
            <WsIcon name="message" :size="15" />
            <span>Diễn đàn Thảo luận</span>
          </RouterLink>
          <RouterLink v-if="auth.isAdmin" to="/admin" class="ws-btn-brand">
            <WsIcon name="shield" :size="15" />
            <span>Quản trị Hệ thống</span>
          </RouterLink>
        </div>
      </div>

      <div class="ws-stats-grid">
        <div class="ws-stat-box">
          <div class="ws-stat-num">{{ data.stats?.total_lecturers || 0 }}</div>
          <div class="ws-stat-lbl">Giảng viên</div>
        </div>
        <div class="ws-stat-box">
          <div class="ws-stat-num">{{ data.stats?.total_courses || 0 }}</div>
          <div class="ws-stat-lbl">Học phần</div>
        </div>
        <div class="ws-stat-box">
          <div class="ws-stat-num">{{ data.stats?.total_reviews || 0 }}</div>
          <div class="ws-stat-lbl">Đánh giá duyệt</div>
        </div>
        <div class="ws-stat-box">
          <div class="ws-stat-num">{{ data.stats?.total_posts || 0 }}</div>
          <div class="ws-stat-lbl">Bài viết Blog</div>
        </div>
      </div>
    </section>

    <section class="ws-section">
      <div class="ws-section-head">
        <div>
          <h2>Khoa & Ngành đào tạo</h2>
          <p>Lọc nhanh giảng viên và học phần theo từng chuyên ngành</p>
        </div>
        <RouterLink to="/departments" class="ws-btn-secondary">
          <span>Tất cả môn học</span>
          <WsIcon name="arrow-right" :size="14" />
        </RouterLink>
      </div>

      <div v-if="loading" class="ws-dept-cards">
        <div v-for="i in 6" :key="i" class="ws-model-item">
          <div class="ws-skeleton-title" style="width: 60%; height: 18px; margin-bottom: 10px"></div>
          <div class="ws-skeleton-desc" style="width: 90%; height: 13px; margin-bottom: 6px"></div>
          <div class="ws-skeleton-desc" style="width: 45%; height: 13px"></div>
        </div>
      </div>

      <div v-else class="ws-dept-cards">
        <RouterLink
          v-for="dept in data.departments"
          :key="dept.id"
          :to="`/lecturers?department_id=${dept.id}`"
          class="ws-model-item is-interactive ws-dept-card"
        >
          <div class="ws-dept-card-top">
            <span class="ws-dept-icon" :style="{ background: dept.accent_color + '20', color: dept.accent_color }">
              <WsIcon :name="dept.icon_name || 'cpu'" :size="18" />
            </span>
            <span class="ws-badge ws-badge-neutral">{{ dept.code }}</span>
          </div>
          <div class="ws-dept-card-name">{{ dept.name }}</div>
          <p class="ws-dept-card-desc">{{ dept.description }}</p>
          <div class="ws-dept-card-foot">
            <span><strong>{{ dept.lecturer_count }}</strong> giảng viên</span>
            <span>·</span>
            <span><strong>{{ dept.course_count }}</strong> học phần</span>
          </div>
        </RouterLink>
      </div>
    </section>

    <div class="ws-two-col">
      <section class="ws-section">
        <div class="ws-section-head">
          <div>
            <h2>Đánh giá mới nhất từ sinh viên</h2>
            <p>Cập nhật trực tiếp theo học kỳ</p>
          </div>
          <RouterLink to="/lecturers" class="ws-btn-secondary">Xem thêm</RouterLink>
        </div>

        <div class="ws-stack">
          <RouterLink
            v-for="rev in data.latestReviews"
            :key="rev.id"
            :to="`/lecturers/${rev.lecturer_id}`"
            class="ws-model-item is-interactive ws-review-mini"
          >
            <div class="ws-rev-mini-head">
              <div class="ws-rev-lec-wrap">
                <span class="ws-mini-avatar" :style="{ background: rev.lecturer_color || '#615ced' }">
                  {{ initialsOf(rev.lecturer_name) }}
                </span>
                <div>
                  <div class="ws-rev-lec-name">{{ rev.lecturer_name }}</div>
                  <div class="ws-rev-course-sub">{{ rev.course_code }} — {{ rev.course_name }}</div>
                </div>
              </div>
              <span
                class="ws-badge"
                :class="rev.overall_rating >= 4 ? 'ws-badge-positive' : rev.overall_rating === 3 ? 'ws-badge-warning' : 'ws-badge-negative'"
              >
                ★ {{ rev.overall_rating }}.0
              </span>
            </div>

            <div class="ws-rev-mini-title">{{ rev.title }}</div>
            <p class="ws-rev-mini-pros">{{ rev.pros }}</p>

            <div class="ws-rev-mini-foot">
              <div class="ws-tag-row">
                <span v-for="tg in rev.tags.slice(0, 2)" :key="tg" class="ws-badge ws-badge-neutral">{{ tg }}</span>
              </div>
              <span class="ws-meta-date">{{ rev.author_name }} · {{ formatDate(rev.created_at) }}</span>
            </div>
          </RouterLink>
        </div>
      </section>

      <section class="ws-section">
        <div class="ws-section-head">
          <div>
            <h2>Bài viết tiêu biểu trên Diễn đàn</h2>
            <p>Kinh nghiệm học tập, đề cương & chọn lớp</p>
          </div>
          <RouterLink to="/forum" class="ws-btn-secondary">Vào Blog</RouterLink>
        </div>

        <div class="ws-stack">
          <RouterLink
            v-for="post in data.featuredPosts"
            :key="post.id"
            :to="`/forum/${post.id}`"
            class="ws-model-item is-interactive ws-post-mini"
          >
            <div class="ws-post-mini-badges">
              <span v-if="post.is_pinned" class="ws-badge-free">GHIM</span>
              <span class="ws-badge" :class="FORUM_CATEGORIES[post.category]?.badge || 'ws-badge-brand'">
                {{ FORUM_CATEGORIES[post.category]?.label || post.category }}
              </span>
              <span v-if="post.course_code" class="ws-badge ws-badge-neutral">{{ post.course_code }}</span>
            </div>
            <div class="ws-post-mini-title">{{ post.title }}</div>
            <p class="ws-post-mini-sum">{{ post.summary }}</p>
            <div class="ws-post-mini-foot">
              <span>{{ post.author_name }}</span>
              <div class="ws-post-stats">
                <span>♥ {{ post.likes_count }}</span>
                <span>💬 {{ post.comments_count }}</span>
                <span>👁 {{ post.views }}</span>
              </div>
            </div>
          </RouterLink>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted } from 'vue'
import { api, formatDate, initialsOf, FORUM_CATEGORIES } from '../utils/api'
import { useAuthStore } from '../stores/auth'
import WsIcon from '../components/WsIcon.vue'

const auth = useAuthStore()
const loading = ref(true)
const data = reactive<any>({
  stats: null,
  departments: [],
  topLecturers: [],
  latestReviews: [],
  featuredPosts: []
})

onMounted(async () => {
  loading.value = true
  try {
    const res = await api.get('/public/overview')
    Object.assign(data, res.data)
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.ws-explore-page {
  display: flex;
  flex-direction: column;
  gap: 28px;
}
.ws-explore-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 24px 26px;
  flex-wrap: wrap;
}
.ws-banner-left {
  flex: 1;
  min-width: 280px;
}
.ws-banner-badges {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}
.ws-banner-left h1 {
  margin: 0 0 8px;
  font-size: 26px;
  font-weight: 700;
  letter-spacing: -0.04em;
}
.ws-banner-left p {
  margin: 0 0 16px;
  font-size: 14px;
  color: var(--ws-text-secondary);
  line-height: 1.55;
  max-width: 620px;
}
.ws-banner-actions {
  display: flex;
  align-items: center;
  gap: 9px;
  flex-wrap: wrap;
}
.ws-stats-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(120px, 1fr));
  gap: 10px;
}
.ws-stat-box {
  background: var(--ws-bg-muted);
  padding: 13px 16px;
  border-radius: 14px;
  min-width: 125px;
}
.ws-stat-num {
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.03em;
}
.ws-stat-lbl {
  font-size: 12px;
  color: var(--ws-text-secondary);
  margin-top: 2px;
}
.ws-section-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.ws-section-head h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.03em;
}
.ws-section-head p {
  margin: 3px 0 0;
  font-size: 13px;
  color: var(--ws-text-secondary);
}
.ws-dept-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
.ws-dept-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ws-dept-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.ws-dept-icon {
  width: 36px;
  height: 36px;
  border-radius: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.ws-dept-card-name {
  font-size: 15px;
  font-weight: 600;
  margin-top: 4px;
}
.ws-dept-card-desc {
  margin: 0;
  font-size: 12.5px;
  color: var(--ws-text-secondary);
  line-height: 1.5;
  flex: 1;
}
.ws-dept-card-foot {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--ws-text-secondary);
  padding-top: 8px;
  border-top: 1px solid var(--ws-border-subtle);
}
.ws-two-col {
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  gap: 20px;
}
.ws-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ws-review-mini,
.ws-post-mini {
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.ws-rev-mini-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.ws-rev-lec-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
}
.ws-mini-avatar {
  width: 34px;
  height: 34px;
  border-radius: 9999px;
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.ws-rev-lec-name {
  font-size: 14px;
  font-weight: 600;
}
.ws-rev-course-sub {
  font-size: 12px;
  color: var(--ws-text-secondary);
}
.ws-rev-mini-title,
.ws-post-mini-title {
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.4;
}
.ws-rev-mini-pros,
.ws-post-mini-sum {
  margin: 0;
  font-size: 13px;
  color: var(--ws-text-secondary);
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.ws-rev-mini-foot,
.ws-post-mini-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: var(--ws-text-muted);
  flex-wrap: wrap;
}
.ws-tag-row,
.ws-post-mini-badges {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.ws-post-stats {
  display: flex;
  gap: 10px;
}
@media (max-width: 1024px) {
  .ws-dept-cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .ws-two-col {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 640px) {
  .ws-dept-cards {
    grid-template-columns: 1fr;
  }
}
</style>
