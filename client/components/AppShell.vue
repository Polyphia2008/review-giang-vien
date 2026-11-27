<template>
  <div class="ws-app-shell">
    <aside
      class="ws-sidebar ws-desktop-sidebar"
      :class="{ 'is-collapsed': ui.sidebarCollapsed }"
    >
      <div class="ws-sidebar-brand">
        <RouterLink to="/" class="ws-brand-link">
          <svg width="28" height="28" viewBox="0 0 36 36" fill="none" style="flex-shrink: 0">
            <rect width="36" height="36" rx="10" fill="url(#ws_sb_g)" />
            <path d="M10.5 23.5L14.8 12.5L18 19.5L21.2 12.5L25.5 23.5" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
            <defs>
              <linearGradient id="ws_sb_g" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
                <stop stop-color="#6262FE" />
                <stop offset="1" stop-color="#381AC9" />
              </linearGradient>
            </defs>
          </svg>
          <span v-if="!ui.sidebarCollapsed">WusReview</span>
        </RouterLink>
        <button
          type="button"
          class="ws-icon-btn"
          style="width: 28px; height: 28px"
          @click="ui.sidebarCollapsed = !ui.sidebarCollapsed"
          :title="ui.sidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'"
        >
          <WsIcon name="menu" :size="15" />
        </button>
      </div>

      <div class="ws-sidebar-scroll">
        <div v-if="!ui.sidebarCollapsed" class="ws-sidebar-group-label">Cổng Sinh Viên</div>
        <RouterLink
          v-for="item in studentNav"
          :key="item.to"
          :to="item.to"
          class="ws-sidebar-menu-item"
          :class="{ 'is-selected': isRouteActive(item.to) }"
        >
          <WsIcon :name="item.icon" :size="17" />
          <span v-if="!ui.sidebarCollapsed" style="flex: 1">{{ item.label }}</span>
          <span v-if="!ui.sidebarCollapsed && item.badge" class="ws-badge-free">{{ item.badge }}</span>
        </RouterLink>

        <template v-if="!ui.sidebarCollapsed && catalog.departments.length">
          <div class="ws-sidebar-group-label">Theo Ngành Đào Tạo</div>
          <RouterLink
            v-for="dept in catalog.departments"
            :key="dept.id"
            :to="`/lecturers?department_id=${dept.id}`"
            class="ws-sidebar-menu-item ws-dept-link"
          >
            <span class="ws-dept-dot" :style="{ background: dept.accent_color }"></span>
            <span style="flex: 1; overflow: hidden; text-overflow: ellipsis">{{ dept.short_name }}</span>
            <span class="ws-dept-cnt">{{ dept.lecturer_count }}</span>
          </RouterLink>
        </template>

        <template v-if="auth.isAdmin">
          <div v-if="!ui.sidebarCollapsed" class="ws-sidebar-group-label">Quản Trị Hệ Thống</div>
          <RouterLink
            v-for="adm in adminNav"
            :key="adm.to"
            :to="adm.to"
            class="ws-sidebar-menu-item"
            :class="{ 'is-selected': route.path === adm.to }"
          >
            <WsIcon :name="adm.icon" :size="17" />
            <span v-if="!ui.sidebarCollapsed">{{ adm.label }}</span>
          </RouterLink>
        </template>
      </div>

      <div class="ws-sidebar-footer">
        <RouterLink
          v-if="!auth.isAdmin"
          to="/explore"
          class="ws-sidebar-menu-item"
          @click.prevent="quickSwitchAdminDemo"
        >
          <WsIcon name="shield" :size="16" />
          <span v-if="!ui.sidebarCollapsed">Trải nghiệm Admin Demo</span>
        </RouterLink>
        <div v-if="!ui.sidebarCollapsed" class="ws-sidebar-meta">
          <span>WusRouter UI v1.0</span>
          <span>Vue 3.5.42</span>
        </div>
      </div>
    </aside>

    <div v-if="ui.mobileDrawerOpen" class="ws-drawer-backdrop" @click="ui.mobileDrawerOpen = false">
      <aside class="ws-sidebar ws-mobile-drawer" @click.stop>
        <div class="ws-sidebar-brand">
          <RouterLink to="/" class="ws-brand-link" @click="ui.mobileDrawerOpen = false">
            <span>WusReview</span>
          </RouterLink>
          <button type="button" class="ws-icon-btn" @click="ui.mobileDrawerOpen = false">
            <WsIcon name="x" :size="16" />
          </button>
        </div>
        <div class="ws-sidebar-scroll">
          <div class="ws-sidebar-group-label">Điều Hướng Chính</div>
          <RouterLink
            v-for="item in studentNav"
            :key="item.to"
            :to="item.to"
            class="ws-sidebar-menu-item"
            :class="{ 'is-selected': isRouteActive(item.to) }"
            @click="ui.mobileDrawerOpen = false"
          >
            <WsIcon :name="item.icon" :size="17" />
            <span>{{ item.label }}</span>
          </RouterLink>
          <template v-if="auth.isAdmin">
            <div class="ws-sidebar-group-label">Quản Trị Admin</div>
            <RouterLink
              v-for="adm in adminNav"
              :key="adm.to"
              :to="adm.to"
              class="ws-sidebar-menu-item"
              :class="{ 'is-selected': route.path === adm.to }"
              @click="ui.mobileDrawerOpen = false"
            >
              <WsIcon :name="adm.icon" :size="17" />
              <span>{{ adm.label }}</span>
            </RouterLink>
          </template>
        </div>
      </aside>
    </div>

    <div class="ws-main-area">
      <header class="ws-app-header">
        <div class="ws-header-left">
          <button
            type="button"
            class="ws-icon-btn ws-mobile-only"
            @click="ui.mobileDrawerOpen = true"
            aria-label="Mở menu"
          >
            <WsIcon name="menu" :size="17" />
          </button>
          <form class="ws-header-search" @submit.prevent="onQuickSearch">
            <WsIcon name="search" :size="15" class="ws-search-ic" />
            <input
              v-model="searchKeyword"
              type="text"
              class="ws-pill-input ws-header-search-input"
              placeholder="Tìm giảng viên, mã môn học (IT3011, AI4015) hoặc chủ đề blog..."
            />
          </form>
        </div>

        <div class="ws-header-right">
          <RouterLink to="/forum" class="ws-btn-secondary ws-hide-sm">
            <WsIcon name="plus" :size="15" />
            <span>Viết bài Blog</span>
          </RouterLink>

          <button
            type="button"
            class="ws-icon-btn"
            @click="ui.toggleTheme(false)"
            :title="ui.resolvedTheme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'"
          >
            <WsIcon :name="ui.resolvedTheme === 'dark' ? 'sun' : 'moon'" :size="16" />
          </button>

          <template v-if="auth.isLoggedIn && auth.user">
            <RouterLink v-if="auth.isAdmin" to="/admin" class="ws-badge ws-badge-brand">
              <WsIcon name="shield" :size="13" />
              <span>Admin</span>
            </RouterLink>
            <RouterLink to="/profile" class="ws-user-pill">
              <span class="ws-user-avatar" :style="{ background: auth.user.avatar_color }">
                {{ initialsOf(auth.user.full_name) }}
              </span>
              <span class="ws-user-name ws-hide-sm">{{ auth.user.full_name }}</span>
            </RouterLink>
            <button type="button" class="ws-icon-btn" title="Đăng xuất" @click="handleLogout">
              <WsIcon name="logout" :size="15" />
            </button>
          </template>
          <template v-else>
            <button type="button" class="ws-btn-secondary ws-hide-sm" @click="quickSwitchAdminDemo">
              Admin Demo
            </button>
            <button type="button" class="ws-btn-primary" @click="ui.openAuth('login')">
              <span>Đăng nhập</span>
            </button>
          </template>
        </div>
      </header>

      <div
        v-if="catalog.announcement && catalog.announcement.is_active && !ui.noticeDismissed"
        class="ws-notice-bar"
      >
        <div class="ws-notice-left">
          <span class="ws-badge-free">{{ catalog.announcement.badge_text || 'THÔNG BÁO' }}</span>
          <span>{{ catalog.announcement.content }}</span>
          <RouterLink
            v-if="catalog.announcement.link_path"
            :to="catalog.announcement.link_path"
            class="ws-notice-link"
          >
            Khám phá ngay →
          </RouterLink>
        </div>
        <button type="button" class="ws-notice-close" @click="ui.noticeDismissed = true" aria-label="Đóng thông báo">
          ×
        </button>
      </div>

      <main class="ws-page-container">
        <slot />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUiStore } from '../stores/ui'
import { useAuthStore } from '../stores/auth'
import { useCatalogStore } from '../stores/catalog'
import { initialsOf } from '../utils/api'
import WsIcon from './WsIcon.vue'

const ui = useUiStore()
const auth = useAuthStore()
const catalog = useCatalogStore()
const route = useRoute()
const router = useRouter()

const searchKeyword = ref('')

const studentNav = [
  { to: '/explore', label: 'Tổng quan Khám phá', icon: 'compass' },
  { to: '/lecturers', label: 'Đánh giá Giảng viên', icon: 'users', badge: 'HOT' },
  { to: '/departments', label: 'Ngành & Môn học', icon: 'book' },
  { to: '/forum', label: 'Diễn đàn Blog SV', icon: 'message' }
]

const adminNav = [
  { to: '/admin', label: 'Bảng điều khiển', icon: 'chart' },
  { to: '/admin/lecturers', label: 'Quản lý Giảng viên', icon: 'users' },
  { to: '/admin/curriculum', label: 'Ngành & Môn học', icon: 'layers' },
  { to: '/admin/reviews', label: 'Kiểm duyệt Review', icon: 'star' },
  { to: '/admin/posts', label: 'Quản lý Blog & Ghim', icon: 'message' },
  { to: '/admin/users', label: 'Thành viên & Báo cáo', icon: 'shield' }
]

function isRouteActive(target: string) {
  if (target === '/explore') return route.path === '/explore'
  return route.path.startsWith(target)
}

function onQuickSearch() {
  const q = searchKeyword.value.trim()
  if (!q) {
    router.push('/lecturers')
    return
  }
  router.push({ path: '/lecturers', query: { q } })
}

async function quickSwitchAdminDemo() {
  try {
    await auth.login('admin', 'admin123')
    ui.notify('Đã đăng nhập tài khoản Quản trị viên Demo (admin / admin123)', 'success')
    router.push('/admin')
  } catch {
    ui.openAuth('login')
  }
}

async function handleLogout() {
  await auth.logout()
  ui.notify('Đã đăng xuất khỏi tài khoản.', 'info')
  if (route.path.startsWith('/admin')) {
    router.push('/explore')
  }
}

onMounted(() => {
  catalog.ensureCatalog()
})
</script>

<style scoped>
.ws-header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  max-width: 560px;
}
.ws-header-search {
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
}
.ws-search-ic {
  position: absolute;
  left: 13px;
  color: var(--ws-control-placeholder);
  pointer-events: none;
}
.ws-header-search-input {
  padding-left: 36px;
  height: 36px;
  font-size: 13px;
}
.ws-header-right {
  display: flex;
  align-items: center;
  gap: 8px;
}
.ws-user-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 3px 11px 3px 4px;
  border-radius: 9999px;
  background: var(--ws-control-bg);
  font-size: 13px;
  font-weight: 500;
  transition: background 0.15s ease;
}
.ws-user-pill:hover {
  background: var(--ws-control-bg-hover);
}
.ws-user-avatar {
  width: 26px;
  height: 26px;
  border-radius: 9999px;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.ws-dept-dot {
  width: 8px;
  height: 8px;
  border-radius: 9999px;
  flex-shrink: 0;
}
.ws-dept-cnt {
  font-size: 11px;
  color: var(--ws-text-muted);
  background: var(--ws-badge-neutral-bg);
  padding: 1px 7px;
  border-radius: 9999px;
}
.ws-sidebar-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: var(--ws-text-muted);
  padding: 2px 10px;
}
.ws-notice-left {
  display: flex;
  align-items: center;
  gap: 9px;
  flex-wrap: wrap;
}
.ws-notice-link {
  font-weight: 600;
  color: var(--efm_ant-color-primary);
}
.ws-notice-close {
  border: none;
  background: transparent;
  color: var(--ws-text-secondary);
  font-size: 18px;
  cursor: pointer;
  line-height: 1;
}
.ws-mobile-drawer {
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  width: 260px;
}
@media (max-width: 640px) {
  .ws-hide-sm {
    display: none !important;
  }
}
</style>
