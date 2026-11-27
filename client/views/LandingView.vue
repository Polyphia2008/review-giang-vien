<template>
  <div class="ws-landing-wrap">
    <div class="ws-landing-dot-bg"></div>
    <div class="ws-landing-glow ws-glow-left"></div>
    <div class="ws-landing-glow ws-glow-right"></div>

    <header class="ws-landing-header">
      <RouterLink to="/" class="ws-landing-brand">
        <svg width="32" height="32" viewBox="0 0 36 36" fill="none">
          <rect width="36" height="36" rx="10" fill="url(#ws_land_g)" />
          <path d="M10.5 23.5L14.8 12.5L18 19.5L21.2 12.5L25.5 23.5" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
          <defs>
            <linearGradient id="ws_land_g" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
              <stop stop-color="#6262FE" />
              <stop offset="1" stop-color="#381AC9" />
            </linearGradient>
          </defs>
        </svg>
        <span>WusReview</span>
      </RouterLink>

      <nav class="ws-landing-nav-capsule ws-hide-mobile">
        <RouterLink to="/explore" class="ws-capsule-item is-active">Khám phá</RouterLink>
        <RouterLink to="/lecturers" class="ws-capsule-item">Giảng viên</RouterLink>
        <RouterLink to="/departments" class="ws-capsule-item">Ngành & Môn học</RouterLink>
        <RouterLink to="/forum" class="ws-capsule-item">Diễn đàn Blog</RouterLink>
        <button type="button" class="ws-capsule-item" @click="enterAdminDemo">Quản trị Admin</button>
      </nav>

      <div class="ws-landing-actions">
        <template v-if="auth.isLoggedIn && auth.user">
          <RouterLink :to="auth.isAdmin ? '/admin' : '/explore'" class="ws-btn-primary">
            <span>Vào {{ auth.isAdmin ? 'Admin Portal' : 'Cổng Sinh Viên' }}</span>
            <WsIcon name="arrow-right" :size="15" />
          </RouterLink>
        </template>
        <template v-else>
          <button type="button" class="ws-btn-secondary ws-hide-mobile" @click="enterAdminDemo">
            Admin Demo
          </button>
          <button type="button" class="ws-btn-primary" @click="ui.openAuth('login')">
            <span>Đăng nhập</span>
          </button>
        </template>
      </div>
    </header>

    <section id="hero-section" class="ws-landing-hero">
      <div class="ws-hero-offer-pill">
        <span class="ws-badge-free">HK1 2026–2027</span>
        <span>Cổng review giảng viên & chia sẻ đề cương chính thức của cộng đồng sinh viên</span>
      </div>

      <h1 class="ws-landing-main-title">
        Chọn đúng lớp tín chỉ.<br />
        <span class="ws-gradient-shimmer-text">Học đúng thầy truyền lửa.</span>
      </h1>

      <p class="ws-landing-subtitle">
        Tra cứu hàng trăm đánh giá khách quan theo từng <strong>Khoa, Ngành và Học phần</strong>. Xem chi tiết phong cách giảng dạy, mức độ công tâm khi chấm điểm và kinh nghiệm đạt A+ từ các khóa trước.
      </p>

      <div class="ws-hero-cta-row">
        <RouterLink to="/lecturers" class="ws-framer-btn ws-framer-primary">
          <span class="ws-framer-btn-squish">
            <span class="ws-framer-btn-main">
              <span>Tra cứu Giảng viên ngay</span>
              <WsIcon name="arrow-right" :size="16" class="ws-framer-btn-arrow" />
            </span>
          </span>
        </RouterLink>

        <RouterLink to="/forum" class="ws-framer-btn ws-framer-secondary">
          <span class="ws-framer-btn-squish">
            <span class="ws-framer-btn-main">
              <span>Vào Diễn đàn Blog SV</span>
              <WsIcon name="message" :size="15" class="ws-framer-btn-arrow" />
            </span>
          </span>
        </RouterLink>
      </div>

      <div class="ws-endpoint-ticker" @click="router.push('/explore')">
        <span class="ws-ticker-method">LIVE</span>
        <code>/api/lecturers · {{ overview.stats?.total_lecturers || 8 }} giảng viên · {{ overview.stats?.total_reviews || 12 }} đánh giá thực tế · {{ overview.stats?.total_posts || 5 }} bài thảo luận chuyên sâu</code>
      </div>

      <div class="ws-dept-dock">
        <RouterLink
          v-for="dept in overview.departments"
          :key="dept.id"
          :to="`/lecturers?department_id=${dept.id}`"
          class="ws-dept-pill-dock"
        >
          <span class="ws-dock-icon" :style="{ background: dept.accent_color + '1f', color: dept.accent_color }">
            <WsIcon :name="dept.icon_name || 'cpu'" :size="16" />
          </span>
          <span class="ws-dock-name">{{ dept.short_name }}</span>
          <span class="ws-dock-count">{{ dept.course_count }} môn</span>
        </RouterLink>
      </div>
    </section>

    <section class="ws-landing-showcase">
      <div class="ws-showcase-head">
        <div>
          <span class="ws-badge ws-badge-brand">BẢNG XẾP HẠNG TIÊU BIỂU</span>
          <h2>Giảng viên được sinh viên yêu thích nhất học kỳ</h2>
        </div>
        <RouterLink to="/lecturers" class="ws-btn-secondary">
          <span>Xem tất cả giảng viên</span>
          <WsIcon name="arrow-right" :size="15" />
        </RouterLink>
      </div>

      <div class="ws-showcase-grid">
        <RouterLink
          v-for="lec in overview.topLecturers.slice(0, 3)"
          :key="lec.id"
          :to="`/lecturers/${lec.id}`"
          class="ws-model-item is-interactive ws-landing-card"
        >
          <div class="ws-lec-top">
            <div class="ws-lec-avatar" :style="{ background: lec.avatar_color }">
              {{ initialsOf(lec.full_name) }}
            </div>
            <div style="flex: 1; min-width: 0">
              <div class="ws-lec-title">{{ lec.full_name }}</div>
              <div class="ws-lec-dept">{{ lec.department_short }} · {{ lec.office }}</div>
            </div>
            <div class="ws-rating-chip">
              <WsIcon name="star" :size="13" />
              <span>{{ Number(lec.avg_rating).toFixed(1) }}</span>
            </div>
          </div>

          <p class="ws-lec-bio">{{ lec.bio }}</p>

          <div class="ws-lec-metrics">
            <div>
              <div class="ws-metric-val">{{ Number(lec.avg_teaching).toFixed(1) }}/5</div>
              <div class="ws-metric-lbl">Giảng dạy</div>
            </div>
            <div>
              <div class="ws-metric-val">{{ Number(lec.avg_grading).toFixed(1) }}/5</div>
              <div class="ws-metric-lbl">Công tâm</div>
            </div>
            <div>
              <div class="ws-metric-val">{{ lec.would_take_again_pct }}%</div>
              <div class="ws-metric-lbl">Học lại</div>
            </div>
            <div>
              <div class="ws-metric-val">{{ lec.review_count }}</div>
              <div class="ws-metric-lbl">Đánh giá</div>
            </div>
          </div>
        </RouterLink>
      </div>
    </section>

    <footer class="ws-landing-footer">
      <div class="ws-footer-inner">
        <span>© 2026 WusReview — Cổng Review Giảng Viên & Diễn Đàn Sinh Viên (WusRouter Design System)</span>
        <div class="ws-footer-links">
          <RouterLink to="/explore">Khám phá App</RouterLink>
          <RouterLink to="/lecturers">Giảng viên</RouterLink>
          <RouterLink to="/forum">Diễn đàn</RouterLink>
          <a href="#admin" @click.prevent="enterAdminDemo">Đăng nhập Admin Demo</a>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { api, initialsOf } from '../utils/api'
import { useUiStore } from '../stores/ui'
import { useAuthStore } from '../stores/auth'
import WsIcon from '../components/WsIcon.vue'

const ui = useUiStore()
const auth = useAuthStore()
const router = useRouter()

const overview = reactive<any>({
  stats: null,
  departments: [],
  topLecturers: []
})

async function enterAdminDemo() {
  try {
    await auth.login('admin', 'admin123')
    ui.notify('Đã đăng nhập tài khoản Quản trị viên Demo!', 'success')
    router.push('/admin')
  } catch {
    ui.openAuth('login')
  }
}

onMounted(async () => {
  ui.applyDomTheme(true)
  try {
    const { data } = await api.get('/public/overview')
    overview.stats = data.stats
    overview.departments = data.departments || []
    overview.topLecturers = data.topLecturers || []
  } catch {
    overview.stats = null
  }
})
</script>

<style scoped>
.ws-landing-wrap {
  min-height: 100dvh;
  background: #ffffff;
  color: #212121;
  position: relative;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
}
.ws-landing-dot-bg {
  position: absolute;
  inset: 0;
  height: 760px;
  pointer-events: none;
  background-image: radial-gradient(rgba(15, 23, 42, 0.11) 1.2px, transparent 1.2px);
  background-size: 24px 24px;
  -webkit-mask-image: radial-gradient(ellipse 75% 65% at 50% 38%, #000 35%, transparent 85%);
  mask-image: radial-gradient(ellipse 75% 65% at 50% 38%, #000 35%, transparent 85%);
}
.ws-landing-glow {
  position: absolute;
  width: 440px;
  height: 440px;
  border-radius: 9999px;
  filter: blur(85px);
  pointer-events: none;
  opacity: 0.36;
}
.ws-glow-left {
  top: -120px;
  left: -100px;
  background: radial-gradient(circle, #c4b5fd, transparent 70%);
}
.ws-glow-right {
  top: 40px;
  right: -120px;
  background: radial-gradient(circle, #93c5fd, transparent 70%);
}
.ws-landing-header {
  position: relative;
  z-index: 50;
  max-width: 1240px;
  width: 100%;
  margin: 0 auto;
  padding: 20px 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.ws-landing-brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.04em;
  color: #0f172a;
}
.ws-capsule-item {
  border: none;
  background: transparent;
  padding: 7px 15px;
  border-radius: 9999px;
  font-size: 13px;
  font-weight: 500;
  color: #334155;
  cursor: pointer;
  transition: all 0.18s cubic-bezier(0.16, 1, 0.3, 1);
}
.ws-capsule-item:hover,
.ws-capsule-item.is-active {
  background: #ffffff;
  color: #0f172a;
  font-weight: 600;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
}
.ws-landing-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.ws-landing-hero {
  position: relative;
  z-index: 10;
  max-width: 980px;
  margin: 26px auto 0;
  padding: 0 22px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 22px;
}
.ws-hero-offer-pill {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 6px 14px 6px 8px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.75);
  backdrop-filter: blur(16px) saturate(180%);
  border: 1px solid rgba(99, 102, 241, 0.2);
  box-shadow: 0 8px 24px -6px rgba(99, 102, 241, 0.15);
  font-size: 12.5px;
  font-weight: 500;
  color: #334155;
}
.ws-landing-subtitle {
  max-width: 680px;
  margin: 0;
  font-size: 16px;
  line-height: 1.6;
  color: #3d3d3d;
}
.ws-hero-cta-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
}
.ws-endpoint-ticker {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 7px 16px;
  border-radius: 9999px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  font-size: 12.5px;
  color: #475569;
  cursor: pointer;
  transition: all 0.18s ease;
}
.ws-endpoint-ticker:hover {
  border-color: #9197ff;
  box-shadow: 0 4px 14px rgba(99, 102, 241, 0.12);
}
.ws-ticker-method {
  background: rgba(16, 185, 129, 0.15);
  color: #059669;
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 9999px;
}
.ws-dept-dock {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 4px;
}
.ws-dept-pill-dock {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 13px 6px 7px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.86);
  border: 1px solid #e2e8f0;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);
  transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.2s ease;
}
.ws-dept-pill-dock:hover {
  transform: translateY(-2px) scale(1.04);
  box-shadow: 0 6px 16px -2px rgba(99, 102, 241, 0.22);
}
.ws-dock-icon {
  width: 28px;
  height: 28px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.ws-dock-name {
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
}
.ws-dock-count {
  font-size: 11px;
  color: #64748b;
}
.ws-landing-showcase {
  position: relative;
  z-index: 10;
  max-width: 1200px;
  width: 100%;
  margin: 54px auto 40px;
  padding: 0 24px;
}
.ws-showcase-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}
.ws-showcase-head h2 {
  margin: 8px 0 0;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.04em;
  color: #0f172a;
}
.ws-showcase-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}
.ws-landing-card {
  background: #ffffff;
  border: 1px solid #f1f5f9;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ws-lec-top {
  display: flex;
  align-items: center;
  gap: 11px;
}
.ws-lec-avatar {
  width: 42px;
  height: 42px;
  border-radius: 9999px;
  color: #fff;
  font-weight: 700;
  font-size: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.ws-lec-title {
  font-size: 15.5px;
  font-weight: 600;
  color: #0f172a;
}
.ws-lec-dept {
  font-size: 12px;
  color: #64748b;
}
.ws-rating-chip {
  background: rgba(16, 185, 129, 0.15);
  color: #059669;
  border-radius: 9999px;
  padding: 4px 10px;
  font-size: 12.5px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.ws-lec-bio {
  margin: 0;
  font-size: 13px;
  color: #475569;
  line-height: 1.55;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.ws-lec-metrics {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  background: #f8fafc;
  padding: 10px 12px;
  border-radius: 12px;
  margin-top: auto;
}
.ws-metric-val {
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
}
.ws-metric-lbl {
  font-size: 11px;
  color: #64748b;
}
.ws-landing-footer {
  margin-top: auto;
  border-top: 1px solid #f1f5f9;
  padding: 20px 24px;
  background: #fafafa;
}
.ws-footer-inner {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12.5px;
  color: #64748b;
  flex-wrap: wrap;
  gap: 12px;
}
.ws-footer-links {
  display: flex;
  gap: 18px;
  font-weight: 500;
}
.ws-footer-links a:hover {
  color: #0f172a;
}
@media (max-width: 900px) {
  .ws-showcase-grid {
    grid-template-columns: 1fr;
  }
  .ws-hide-mobile {
    display: none !important;
  }
}
</style>
