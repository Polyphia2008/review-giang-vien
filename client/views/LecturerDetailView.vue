<template>
  <div class="ws-lecturer-detail-page">
    <div v-if="loading" class="ws-model-item">
      <div class="ws-skeleton-title" style="width: 45%; height: 24px; margin-bottom: 12px"></div>
      <div class="ws-skeleton-desc" style="width: 80%; height: 15px; margin-bottom: 8px"></div>
      <div class="ws-skeleton-desc" style="width: 65%; height: 15px"></div>
    </div>

    <template v-else-if="lecturer">
      <section class="ws-model-item ws-profile-hero">
        <div class="ws-profile-main">
          <div class="ws-profile-avatar" :style="{ background: lecturer.avatar_color }">
            {{ initialsOf(lecturer.full_name) }}
          </div>
          <div class="ws-profile-info">
            <div class="ws-profile-badges">
              <span class="ws-badge ws-badge-brand">{{ lecturer.department_name }}</span>
              <span class="ws-badge ws-badge-neutral">{{ lecturer.code }}</span>
              <span v-if="lecturer.office" class="ws-badge ws-badge-neutral">📍 {{ lecturer.office }}</span>
            </div>
            <h1>{{ lecturer.full_name }}</h1>
            <p class="ws-profile-bio">{{ lecturer.bio }}</p>
            <div class="ws-research-row">
              <span v-for="tag in lecturer.research_tags" :key="tag" class="ws-badge ws-badge-neutral">
                # {{ tag }}
              </span>
            </div>
          </div>
        </div>

        <div class="ws-profile-score-box">
          <div class="ws-big-score">{{ Number(lecturer.avg_rating).toFixed(1) }}<span>/5.0</span></div>
          <div class="ws-score-caption">Dựa trên {{ lecturer.review_count }} đánh giá đã duyệt</div>
          <button type="button" class="ws-btn-primary ws-write-btn" @click="openReviewModal">
            <WsIcon name="plus" :size="15" />
            <span>Viết đánh giá học phần</span>
          </button>
        </div>
      </section>

      <div class="ws-detail-grid">
        <aside class="ws-detail-side">
          <div class="ws-model-item ws-side-card">
            <h3>Chỉ số đánh giá chi tiết</h3>
            <div class="ws-bar-metric">
              <div class="ws-bar-label">
                <span>Chất lượng giảng dạy</span>
                <strong>{{ Number(lecturer.avg_teaching).toFixed(1) }} / 5</strong>
              </div>
              <div class="ws-progress-track">
                <div class="ws-progress-fill" :style="{ width: `${(lecturer.avg_teaching / 5) * 100}%` }"></div>
              </div>
            </div>

            <div class="ws-bar-metric">
              <div class="ws-bar-label">
                <span>Chấm điểm công tâm</span>
                <strong>{{ Number(lecturer.avg_grading).toFixed(1) }} / 5</strong>
              </div>
              <div class="ws-progress-track">
                <div
                  class="ws-progress-fill"
                  style="background-color: var(--ws-progress-positive)"
                  :style="{ width: `${(lecturer.avg_grading / 5) * 100}%` }"
                ></div>
              </div>
            </div>

            <div class="ws-bar-metric">
              <div class="ws-bar-label">
                <span>Độ thử thách học phần</span>
                <strong>{{ Number(lecturer.avg_difficulty).toFixed(1) }} / 5</strong>
              </div>
              <div class="ws-progress-track">
                <div
                  class="ws-progress-fill"
                  style="background-color: var(--ws-progress-warning)"
                  :style="{ width: `${(lecturer.avg_difficulty / 5) * 100}%` }"
                ></div>
              </div>
            </div>

            <div class="ws-bar-metric">
              <div class="ws-bar-label">
                <span>Sẵn sàng đăng ký học lại</span>
                <strong>{{ lecturer.would_take_again_pct }}%</strong>
              </div>
              <div class="ws-progress-track">
                <div class="ws-progress-fill" :style="{ width: `${lecturer.would_take_again_pct}%` }"></div>
              </div>
            </div>

            <div class="ws-star-dist">
              <div v-for="star in [5, 4, 3, 2, 1]" :key="star" class="ws-star-row">
                <span class="ws-star-lbl">{{ star }} sao</span>
                <div class="ws-progress-track" style="flex: 1">
                  <div
                    class="ws-progress-fill"
                    :style="{
                      width: lecturer.review_count ? `${((distribution[star] || 0) / lecturer.review_count) * 100}%` : '0%'
                    }"
                  ></div>
                </div>
                <span class="ws-star-cnt">{{ distribution[star] || 0 }}</span>
              </div>
            </div>
          </div>

          <div class="ws-model-item ws-side-card">
            <h3>Học phần giảng dạy</h3>
            <div class="ws-side-courses">
              <button
                v-for="co in lecturer.courses"
                :key="co.id"
                type="button"
                class="ws-course-filter-pill"
                :class="{ 'is-active': courseFilter === co.id }"
                @click="courseFilter = courseFilter === co.id ? null : co.id"
              >
                <div>
                  <strong>{{ co.code }}</strong> — {{ co.name }}
                </div>
                <span>{{ co.credits }} TC</span>
              </button>
            </div>
          </div>

          <div v-if="relatedPosts.length" class="ws-model-item ws-side-card">
            <h3>Thảo luận liên quan trên Blog</h3>
            <div class="ws-related-list">
              <RouterLink v-for="p in relatedPosts" :key="p.id" :to="`/forum/${p.id}`" class="ws-related-link">
                <div class="ws-related-title">{{ p.title }}</div>
                <div class="ws-related-meta">♥ {{ p.likes_count }} · 💬 {{ p.comments_count }} · 👁 {{ p.views }}</div>
              </RouterLink>
            </div>
          </div>
        </aside>

        <section class="ws-reviews-stream">
          <div class="ws-stream-head">
            <div>
              <h2>Đánh giá từ sinh viên ({{ displayedReviews.length }})</h2>
              <p v-if="courseFilter">Đang lọc theo học phần đã chọn</p>
            </div>
            <button v-if="courseFilter" type="button" class="ws-btn-secondary" @click="courseFilter = null">
              Xem tất cả môn
            </button>
          </div>

          <div v-if="displayedReviews.length === 0" class="ws-model-item" style="text-align: center; padding: 34px">
            <p style="color: var(--ws-text-secondary); margin: 0 0 14px">
              Chưa có đánh giá nào cho bộ lọc này. Hãy là sinh viên đầu tiên chia sẻ trải nghiệm!
            </p>
            <button type="button" class="ws-btn-primary" @click="openReviewModal">Viết đánh giá đầu tiên</button>
          </div>

          <article v-for="rev in displayedReviews" :key="rev.id" class="ws-model-item ws-review-card">
            <div class="ws-review-card-top">
              <div class="ws-rev-author">
                <span class="ws-rev-avatar" :style="{ background: rev.is_anonymous ? '#64748b' : rev.author_color }">
                  {{ rev.is_anonymous ? 'SV' : initialsOf(rev.author_name) }}
                </span>
                <div>
                  <div class="ws-rev-author-name">{{ rev.author_name }}</div>
                  <div class="ws-rev-meta">
                    {{ rev.semester }} · Môn <strong>{{ rev.course_code }}</strong> ({{ rev.course_name }}) · Điểm đạt: <strong>{{ rev.grade_received }}</strong>
                  </div>
                </div>
              </div>

              <div class="ws-rev-score-group">
                <span
                  class="ws-badge"
                  :class="rev.overall_rating >= 4 ? 'ws-badge-positive' : rev.overall_rating === 3 ? 'ws-badge-warning' : 'ws-badge-negative'"
                >
                  ★ {{ rev.overall_rating }}.0 / 5
                </span>
                <span class="ws-badge ws-badge-neutral">Độ khó {{ rev.difficulty_level }}/5</span>
              </div>
            </div>

            <h3 class="ws-review-title">{{ rev.title }}</h3>

            <div class="ws-pros-cons-grid">
              <div class="ws-pc-box ws-pros-box">
                <div class="ws-pc-label">Điểm cộng & Phong cách giảng</div>
                <p>{{ rev.pros }}</p>
              </div>
              <div class="ws-pc-box ws-cons-box">
                <div class="ws-pc-label">Lưu ý & Thử thách cần chuẩn bị</div>
                <p>{{ rev.cons }}</p>
              </div>
            </div>

            <div v-if="rev.advice" class="ws-advice-box">
              <strong>💡 Lời khuyên cho khóa sau:</strong> {{ rev.advice }}
            </div>

            <div class="ws-review-footer">
              <div class="ws-tag-list">
                <span v-if="rev.would_take_again" class="ws-badge ws-badge-positive">✓ Sẵn sàng học lại</span>
                <span v-for="t in rev.tags" :key="t" class="ws-badge ws-badge-neutral">{{ t }}</span>
              </div>

              <div class="ws-rev-actions">
                <span class="ws-rev-date">{{ formatDate(rev.created_at) }}</span>
                <button
                  type="button"
                  class="ws-btn-secondary"
                  :class="{ 'is-voted': rev.voted }"
                  @click="toggleHelpful(rev)"
                >
                  <WsIcon name="thumbs-up" :size="14" />
                  <span>Hữu ích ({{ rev.helpful_count }})</span>
                </button>
                <button type="button" class="ws-icon-btn" title="Báo cáo đánh giá" @click="reportReview(rev.id)">
                  <WsIcon name="flag" :size="14" />
                </button>
              </div>
            </div>
          </article>
        </section>
      </div>
    </template>

    <Teleport to="body">
      <div v-if="reviewModalOpen" class="ws-modal-backdrop" @click.self="reviewModalOpen = false">
        <div class="spark-modal" style="max-width: 680px">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px">
            <div>
              <h3 style="margin: 0; font-size: 18px">Gửi đánh giá — {{ lecturer?.full_name }}</h3>
              <p style="margin: 3px 0 0; font-size: 12.5px; color: var(--ws-text-secondary)">
                Hãy chia sẻ trung thực, văn minh và hữu ích cho các bạn khóa sau
              </p>
            </div>
            <button type="button" class="ws-icon-btn" @click="reviewModalOpen = false">
              <WsIcon name="x" :size="16" />
            </button>
          </div>

          <form class="ws-review-form" @submit.prevent="submitReview">
            <div class="ws-form-grid-3">
              <label class="ws-lbl">
                <span>Học phần đã học *</span>
                <select v-model="form.course_id" class="ws-select" required>
                  <option v-for="co in availableCourses" :key="co.id" :value="co.id">
                    {{ co.code }} — {{ co.name }}
                  </option>
                </select>
              </label>
              <label class="ws-lbl">
                <span>Học kỳ *</span>
                <select v-model="form.semester" class="ws-select">
                  <option value="HK1 2026-2027">HK1 2026-2027</option>
                  <option value="HK2 2025-2026">HK2 2025-2026</option>
                  <option value="HK1 2025-2026">HK1 2025-2026</option>
                </select>
              </label>
              <label class="ws-lbl">
                <span>Điểm chữ đạt được</span>
                <select v-model="form.grade_received" class="ws-select">
                  <option value="A+">A+</option>
                  <option value="A">A</option>
                  <option value="B+">B+</option>
                  <option value="B">B</option>
                  <option value="C+">C+</option>
                  <option value="Đang học">Đang học</option>
                </select>
              </label>
            </div>

            <div class="ws-form-grid-4">
              <label class="ws-lbl">
                <span>Tổng thể (1–5)</span>
                <select v-model.number="form.overall_rating" class="ws-select">
                  <option v-for="n in [5, 4, 3, 2, 1]" :key="n" :value="n">{{ n }} sao</option>
                </select>
              </label>
              <label class="ws-lbl">
                <span>Giảng dạy (1–5)</span>
                <select v-model.number="form.teaching_quality" class="ws-select">
                  <option v-for="n in [5, 4, 3, 2, 1]" :key="n" :value="n">{{ n }} / 5</option>
                </select>
              </label>
              <label class="ws-lbl">
                <span>Công tâm (1–5)</span>
                <select v-model.number="form.grading_fairness" class="ws-select">
                  <option v-for="n in [5, 4, 3, 2, 1]" :key="n" :value="n">{{ n }} / 5</option>
                </select>
              </label>
              <label class="ws-lbl">
                <span>Độ khó (1–5)</span>
                <select v-model.number="form.difficulty_level" class="ws-select">
                  <option v-for="n in [1, 2, 3, 4, 5]" :key="n" :value="n">{{ n }} / 5</option>
                </select>
              </label>
            </div>

            <label class="ws-lbl">
              <span>Tiêu đề tóm tắt đánh giá *</span>
              <input
                v-model="form.title"
                type="text"
                class="ws-input"
                placeholder="VD: Giảng cực cuốn, bài tập thực tế và chấm rất công tâm"
                required
              />
            </label>

            <div class="ws-form-grid-2">
              <label class="ws-lbl">
                <span>Ưu điểm nổi bật *</span>
                <textarea
                  v-model="form.pros"
                  class="ws-textarea"
                  placeholder="Phong cách truyền đạt, tài liệu, hỗ trợ sinh viên..."
                  required
                ></textarea>
              </label>
              <label class="ws-lbl">
                <span>Lưu ý / Khó khăn cần chuẩn bị *</span>
                <textarea
                  v-model="form.cons"
                  class="ws-textarea"
                  placeholder="Khối lượng bài tập tuần, quy định điểm danh, đề thi..."
                  required
                ></textarea>
              </label>
            </div>

            <label class="ws-lbl">
              <span>Lời khuyên đạt điểm cao cho khóa sau</span>
              <input
                v-model="form.advice"
                type="text"
                class="ws-input"
                placeholder="VD: Làm kỹ bài tập lớn từ tuần 3 và tích cực phát biểu..."
              />
            </label>

            <div class="ws-preset-tags">
              <span class="ws-lbl-inline">Nhãn nhanh:</span>
              <button
                v-for="tg in presetTags"
                :key="tg"
                type="button"
                class="ws-tag-toggle"
                :class="{ 'is-selected': form.tags.includes(tg) }"
                @click="toggleTag(tg)"
              >
                {{ tg }}
              </button>
            </div>

            <div class="ws-check-row">
              <label class="ws-chk">
                <input v-model="form.would_take_again" type="checkbox" />
                <span>Sẵn sàng đăng ký học lại giảng viên này</span>
              </label>
              <label class="ws-chk">
                <input v-model="form.is_anonymous" type="checkbox" />
                <span>Đăng đánh giá ở chế độ Ẩn danh</span>
              </label>
            </div>

            <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 6px">
              <button type="button" class="ws-btn-secondary" @click="reviewModalOpen = false">Hủy</button>
              <button type="submit" class="ws-btn-primary" :disabled="submitting">
                {{ submitting ? 'Đang gửi...' : 'Đăng đánh giá ngay' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api, formatDate, initialsOf } from '../utils/api'
import { useAuthStore } from '../stores/auth'
import { useUiStore } from '../stores/ui'
import { useCatalogStore } from '../stores/catalog'
import WsIcon from '../components/WsIcon.vue'

const route = useRoute()
const auth = useAuthStore()
const ui = useUiStore()
const catalog = useCatalogStore()

const loading = ref(true)
const submitting = ref(false)
const reviewModalOpen = ref(false)
const lecturer = ref<any | null>(null)
const distribution = ref<Record<number, number>>({ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 })
const reviews = ref<any[]>([])
const relatedPosts = ref<any[]>([])
const courseFilter = ref<number | null>(null)

const presetTags = [
  'Giảng cực dễ hiểu',
  'Chấm điểm công tâm',
  'Nhiều điểm cộng',
  'Đề sát thực tế',
  'Hỗ trợ nhiệt tình',
  'Đồ án thực chiến'
]

const form = reactive({
  course_id: 0,
  semester: 'HK1 2026-2027',
  grade_received: 'A',
  overall_rating: 5,
  teaching_quality: 5,
  grading_fairness: 5,
  difficulty_level: 3,
  title: '',
  pros: '',
  cons: '',
  advice: '',
  tags: ['Giảng cực dễ hiểu', 'Chấm điểm công tâm'] as string[],
  would_take_again: true,
  is_anonymous: false
})

const availableCourses = computed(() => {
  if (lecturer.value?.courses?.length) return lecturer.value.courses
  return catalog.courses
})

const displayedReviews = computed(() => {
  if (!courseFilter.value) return reviews.value
  return reviews.value.filter((r) => r.course_id === courseFilter.value)
})

function toggleTag(tg: string) {
  const idx = form.tags.indexOf(tg)
  if (idx >= 0) form.tags.splice(idx, 1)
  else if (form.tags.length < 4) form.tags.push(tg)
}

function openReviewModal() {
  if (!auth.isLoggedIn) {
    ui.notify('Vui lòng đăng nhập tài khoản sinh viên hoặc demo để gửi đánh giá.', 'info')
    ui.openAuth('login')
    return
  }
  if (availableCourses.value.length && !form.course_id) {
    form.course_id = availableCourses.value[0].id
  }
  reviewModalOpen.value = true
}

async function loadDetail() {
  loading.value = true
  try {
    const id = route.params.id
    const { data } = await api.get(`/lecturers/${id}`)
    lecturer.value = data.lecturer
    distribution.value = data.distribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
    reviews.value = data.reviews || []
    relatedPosts.value = data.relatedPosts || []
    if (data.lecturer?.courses?.length) {
      form.course_id = data.lecturer.courses[0].id
    }
  } finally {
    loading.value = false
  }
}

async function submitReview() {
  if (!lecturer.value) return
  submitting.value = true
  try {
    await api.post('/reviews', {
      lecturer_id: lecturer.value.id,
      ...form
    })
    reviewModalOpen.value = false
    form.title = ''
    form.pros = ''
    form.cons = ''
    form.advice = ''
    ui.notify('Cảm ơn bạn! Đánh giá đã được cập nhật lên trang giảng viên.', 'success')
    await loadDetail()
  } catch (err: any) {
    ui.notify(err?.response?.data?.error || 'Không thể gửi đánh giá.', 'error')
  } finally {
    submitting.value = false
  }
}

async function toggleHelpful(rev: any) {
  if (!auth.isLoggedIn) {
    ui.openAuth('login')
    return
  }
  try {
    const { data } = await api.post(`/reviews/${rev.id}/helpful`)
    rev.voted = data.voted
    rev.helpful_count = data.helpful_count
  } catch (err: any) {
    ui.notify(err?.response?.data?.error || 'Không thể bình chọn.', 'error')
  }
}

async function reportReview(reviewId: number) {
  if (!auth.isLoggedIn) {
    ui.openAuth('login')
    return
  }
  try {
    await api.post('/reports', {
      target_type: 'review',
      target_id: reviewId,
      reason: 'Đề nghị Ban quản trị kiểm tra lại thông tin đánh giá',
      detail: 'Báo cáo gửi từ trang chi tiết giảng viên.'
    })
    ui.notify('Đã gửi báo cáo tới Quản trị viên để rà soát.', 'info')
  } catch {
    ui.notify('Không thể gửi báo cáo lúc này.', 'error')
  }
}

watch(() => route.params.id, loadDetail)

onMounted(async () => {
  await catalog.ensureCatalog()
  await loadDetail()
})
</script>

<style scoped>
.ws-lecturer-detail-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.ws-profile-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 24px;
  flex-wrap: wrap;
}
.ws-profile-main {
  display: flex;
  align-items: flex-start;
  gap: 18px;
  flex: 1;
  min-width: 280px;
}
.ws-profile-avatar {
  width: 68px;
  height: 68px;
  border-radius: 9999px;
  color: #fff;
  font-size: 22px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.ws-profile-badges {
  display: flex;
  gap: 7px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}
.ws-profile-info h1 {
  margin: 0 0 8px;
  font-size: 25px;
  font-weight: 700;
  letter-spacing: -0.04em;
}
.ws-profile-bio {
  margin: 0 0 12px;
  font-size: 14px;
  color: var(--ws-text-secondary);
  line-height: 1.55;
  max-width: 680px;
}
.ws-research-row {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.ws-profile-score-box {
  background: var(--ws-bg-muted);
  padding: 18px 22px;
  border-radius: 16px;
  min-width: 240px;
  text-align: center;
}
.ws-big-score {
  font-size: 36px;
  font-weight: 800;
  letter-spacing: -0.04em;
}
.ws-big-score span {
  font-size: 15px;
  font-weight: 500;
  color: var(--ws-text-secondary);
  margin-left: 3px;
}
.ws-score-caption {
  font-size: 12px;
  color: var(--ws-text-secondary);
  margin: 4px 0 14px;
}
.ws-write-btn {
  width: 100%;
}
.ws-detail-grid {
  display: grid;
  grid-template-columns: 330px minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}
.ws-detail-side {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.ws-side-card h3 {
  margin: 0 0 14px;
  font-size: 15px;
  font-weight: 700;
}
.ws-bar-metric {
  margin-bottom: 12px;
}
.ws-bar-label {
  display: flex;
  justify-content: space-between;
  font-size: 12.5px;
  margin-bottom: 5px;
}
.ws-star-dist {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--ws-border-subtle);
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.ws-star-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}
.ws-star-lbl {
  width: 42px;
  color: var(--ws-text-secondary);
}
.ws-star-cnt {
  width: 22px;
  text-align: right;
  color: var(--ws-text-secondary);
}
.ws-side-courses {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ws-course-filter-pill {
  border: 1px solid var(--ws-border);
  background: var(--ws-bg-muted);
  color: var(--ws-text-primary);
  border-radius: 12px;
  padding: 9px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12.5px;
  cursor: pointer;
  text-align: left;
  transition: all 0.15s ease;
}
.ws-course-filter-pill.is-active,
.ws-course-filter-pill:hover {
  border-color: var(--ws-focus-border);
  background: var(--accent-secondary-muted);
}
.ws-related-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.ws-related-link {
  padding: 9px 11px;
  border-radius: 10px;
  background: var(--ws-bg-muted);
  display: block;
}
.ws-related-title {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
}
.ws-related-meta {
  font-size: 11.5px;
  color: var(--ws-text-secondary);
  margin-top: 4px;
}
.ws-reviews-stream {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.ws-stream-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.ws-stream-head h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
}
.ws-stream-head p {
  margin: 2px 0 0;
  font-size: 12.5px;
  color: var(--ws-text-secondary);
}
.ws-review-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px 20px;
}
.ws-review-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.ws-rev-author {
  display: flex;
  align-items: center;
  gap: 10px;
}
.ws-rev-avatar {
  width: 38px;
  height: 38px;
  border-radius: 9999px;
  color: #fff;
  font-weight: 700;
  font-size: 12.5px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.ws-rev-author-name {
  font-size: 14px;
  font-weight: 600;
}
.ws-rev-meta {
  font-size: 12px;
  color: var(--ws-text-secondary);
}
.ws-rev-score-group {
  display: flex;
  gap: 6px;
}
.ws-review-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.02em;
}
.ws-pros-cons-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.ws-pc-box {
  padding: 12px 14px;
  border-radius: 12px;
  font-size: 13.5px;
  line-height: 1.55;
}
.ws-pc-box p {
  margin: 4px 0 0;
}
.ws-pros-box {
  background: rgba(16, 185, 129, 0.08);
}
.ws-cons-box {
  background: rgba(245, 158, 11, 0.09);
}
.ws-pc-label {
  font-size: 11.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: var(--ws-text-secondary);
}
.ws-advice-box {
  background: var(--ws-bg-muted);
  padding: 10px 14px;
  border-radius: 10px;
  font-size: 13px;
  line-height: 1.5;
}
.ws-review-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding-top: 8px;
  border-top: 1px solid var(--ws-border-subtle);
}
.ws-tag-list,
.ws-rev-actions {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}
.ws-rev-date {
  font-size: 12px;
  color: var(--ws-text-muted);
}
.is-voted {
  background: var(--ws-badge-brand-bg) !important;
  color: var(--ws-badge-brand-text) !important;
}
.ws-review-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ws-lbl {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.ws-lbl span,
.ws-lbl-inline {
  font-size: 12px;
  font-weight: 600;
  color: var(--ws-text-secondary);
}
.ws-form-grid-3 {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr;
  gap: 10px;
}
.ws-form-grid-4 {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}
.ws-form-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}
.ws-preset-tags {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.ws-tag-toggle {
  border: 1px solid var(--ws-border);
  background: transparent;
  color: var(--ws-text-secondary);
  border-radius: 9999px;
  padding: 4px 11px;
  font-size: 12px;
  cursor: pointer;
}
.ws-tag-toggle.is-selected {
  background: var(--ws-badge-brand-bg);
  color: var(--ws-badge-brand-text);
  border-color: transparent;
  font-weight: 600;
}
.ws-check-row {
  display: flex;
  gap: 18px;
  flex-wrap: wrap;
  font-size: 13px;
}
.ws-chk {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  cursor: pointer;
}
@media (max-width: 960px) {
  .ws-detail-grid {
    grid-template-columns: 1fr;
  }
  .ws-pros-cons-grid,
  .ws-form-grid-3,
  .ws-form-grid-4,
  .ws-form-grid-2 {
    grid-template-columns: 1fr;
  }
}
</style>
