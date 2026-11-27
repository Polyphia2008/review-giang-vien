import { createRouter, createWebHistory } from 'vue-router'
import LandingView from '../views/LandingView.vue'
import ExploreView from '../views/ExploreView.vue'
import LecturersView from '../views/LecturersView.vue'
import LecturerDetailView from '../views/LecturerDetailView.vue'
import DepartmentsView from '../views/DepartmentsView.vue'
import ForumView from '../views/ForumView.vue'
import ForumPostDetailView from '../views/ForumPostDetailView.vue'
import ProfileView from '../views/ProfileView.vue'
import AdminDashboardView from '../views/admin/AdminDashboardView.vue'
import AdminLecturersView from '../views/admin/AdminLecturersView.vue'
import AdminCurriculumView from '../views/admin/AdminCurriculumView.vue'
import AdminReviewsView from '../views/admin/AdminReviewsView.vue'
import AdminPostsView from '../views/admin/AdminPostsView.vue'
import AdminUsersView from '../views/admin/AdminUsersView.vue'
import { useAuthStore } from '../stores/auth'
import { useUiStore } from '../stores/ui'

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior() {
    return { top: 0 }
  },
  routes: [
    { path: '/', name: 'landing', component: LandingView, meta: { landing: true } },
    { path: '/explore', name: 'explore', component: ExploreView },
    { path: '/lecturers', name: 'lecturers', component: LecturersView },
    { path: '/lecturers/:id', name: 'lecturer-detail', component: LecturerDetailView },
    { path: '/departments', name: 'departments', component: DepartmentsView },
    { path: '/forum', name: 'forum', component: ForumView },
    { path: '/forum/:id', name: 'forum-detail', component: ForumPostDetailView },
    { path: '/profile', name: 'profile', component: ProfileView },
    { path: '/admin', name: 'admin-dashboard', component: AdminDashboardView, meta: { requiresAdmin: true } },
    { path: '/admin/lecturers', name: 'admin-lecturers', component: AdminLecturersView, meta: { requiresAdmin: true } },
    { path: '/admin/curriculum', name: 'admin-curriculum', component: AdminCurriculumView, meta: { requiresAdmin: true } },
    { path: '/admin/reviews', name: 'admin-reviews', component: AdminReviewsView, meta: { requiresAdmin: true } },
    { path: '/admin/posts', name: 'admin-posts', component: AdminPostsView, meta: { requiresAdmin: true } },
    { path: '/admin/users', name: 'admin-users', component: AdminUsersView, meta: { requiresAdmin: true } },
    { path: '/:pathMatch(.*)*', redirect: '/explore' }
  ]
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  const ui = useUiStore()

  if (!auth.initialized) {
    await auth.fetchMe()
  }

  ui.applyDomTheme(Boolean(to.meta.landing))

  if (to.meta.requiresAdmin && !auth.isAdmin) {
    ui.notify('Khu vực Quản trị yêu cầu tài khoản Admin (admin / admin123).', 'info')
    ui.openAuth('login')
    return '/explore'
  }
  return true
})
