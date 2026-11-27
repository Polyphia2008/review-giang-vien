<template>
  <Teleport to="body">
    <div v-if="ui.authModalOpen" class="ws-modal-backdrop" @click.self="ui.closeAuth()">
      <div class="spark-modal ws-login-modal">
        <div class="ws-login-split">
          <div class="ws-login-banner">
            <div class="ws-login-banner-top">
              <div class="ws-login-logo-pill">
                <svg width="26" height="26" viewBox="0 0 36 36" fill="none">
                  <rect width="36" height="36" rx="10" fill="url(#ws_auth_g)" />
                  <path d="M10.5 23.5L14.8 12.5L18 19.5L21.2 12.5L25.5 23.5" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
                  <defs>
                    <linearGradient id="ws_auth_g" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#6262FE" />
                      <stop offset="1" stop-color="#381AC9" />
                    </linearGradient>
                  </defs>
                </svg>
                <span>WusReview</span>
              </div>
              <h3 class="ws-login-banner-title">Cộng đồng Review Học Thuật Minh Bạch</h3>
              <p class="ws-login-banner-desc">
                Chia sẻ trải nghiệm thực tế từng môn học, chọn đúng lớp tín chỉ phù hợp và cùng xây dựng môi trường học tập văn minh.
              </p>
            </div>
            <div class="ws-demo-credentials">
              <div class="ws-demo-head">
                <span class="ws-badge-free">DEMO SẴN</span>
                <span class="ws-demo-sub">Đăng nhập 1 chạm</span>
              </div>
              <button type="button" class="ws-demo-btn" @click="quickLogin('admin', 'admin123')">
                <div>
                  <strong>Admin Quản trị</strong>
                  <div class="ws-demo-meta">admin / admin123</div>
                </div>
                <WsIcon name="arrow-right" :size="15" />
              </button>
              <button type="button" class="ws-demo-btn" @click="quickLogin('minhkhoa.it', 'sv123456')">
                <div>
                  <strong>Sinh viên CNTT</strong>
                  <div class="ws-demo-meta">minhkhoa.it / sv123456</div>
                </div>
                <WsIcon name="arrow-right" :size="15" />
              </button>
            </div>
          </div>

          <div class="ws-login-form-pane">
            <div class="ws-login-head-row">
              <div class="ws-segmented">
                <button
                  type="button"
                  class="ws-segmented-btn"
                  :class="{ 'is-active': ui.authModalTab === 'login' }"
                  @click="ui.authModalTab = 'login'"
                >
                  Đăng nhập
                </button>
                <button
                  type="button"
                  class="ws-segmented-btn"
                  :class="{ 'is-active': ui.authModalTab === 'register' }"
                  @click="ui.authModalTab = 'register'"
                >
                  Đăng ký SV
                </button>
              </div>
              <button type="button" class="ws-icon-btn" @click="ui.closeAuth()" aria-label="Đóng">
                <WsIcon name="x" :size="16" />
              </button>
            </div>

            <div v-if="errorMsg" class="ws-auth-error">
              {{ errorMsg }}
            </div>

            <form v-if="ui.authModalTab === 'login'" class="ws-auth-form" @submit.prevent="submitLogin">
              <label class="ws-field">
                <span>Tên đăng nhập hoặc Email</span>
                <input
                  v-model="loginForm.identifier"
                  type="text"
                  class="ws-pill-input"
                  placeholder="admin hoặc sv@wusreview.edu.vn"
                  required
                />
              </label>
              <label class="ws-field">
                <span>Mật khẩu</span>
                <input
                  v-model="loginForm.password"
                  type="password"
                  class="ws-pill-input"
                  placeholder="Nhập mật khẩu..."
                  required
                />
              </label>
              <button type="submit" class="ws-btn-primary ws-full-btn" :disabled="auth.loading">
                {{ auth.loading ? 'Đang xác thực...' : 'Đăng nhập vào hệ thống' }}
              </button>

              <div class="ws-mobile-demo-row">
                <button type="button" class="ws-btn-secondary" @click="quickLogin('admin', 'admin123')">
                  Dùng tài khoản Admin Demo
                </button>
                <button type="button" class="ws-btn-secondary" @click="quickLogin('minhkhoa.it', 'sv123456')">
                  Dùng SV Demo
                </button>
              </div>
            </form>

            <form v-else class="ws-auth-form" @submit.prevent="submitRegister">
              <div class="ws-grid-2">
                <label class="ws-field">
                  <span>Họ và tên</span>
                  <input v-model="regForm.full_name" type="text" class="ws-input" placeholder="Nguyễn Văn A" required />
                </label>
                <label class="ws-field">
                  <span>Mã số sinh viên</span>
                  <input v-model="regForm.student_code" type="text" class="ws-input" placeholder="SV2024001" />
                </label>
              </div>
              <div class="ws-grid-2">
                <label class="ws-field">
                  <span>Username</span>
                  <input v-model="regForm.username" type="text" class="ws-input" placeholder="nguyenvana" required />
                </label>
                <label class="ws-field">
                  <span>Khoa / Ngành</span>
                  <select v-model="regForm.department_id" class="ws-select">
                    <option v-for="d in catalog.departments" :key="d.id" :value="d.id">{{ d.short_name }}</option>
                  </select>
                </label>
              </div>
              <label class="ws-field">
                <span>Email sinh viên</span>
                <input v-model="regForm.email" type="email" class="ws-input" placeholder="ban@student.edu.vn" required />
              </label>
              <label class="ws-field">
                <span>Mật khẩu (tối thiểu 6 ký tự)</span>
                <input v-model="regForm.password" type="password" class="ws-input" placeholder="••••••••" required />
              </label>
              <button type="submit" class="ws-btn-primary ws-full-btn" :disabled="auth.loading">
                {{ auth.loading ? 'Đang tạo tài khoản...' : 'Tạo tài khoản sinh viên' }}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useUiStore } from '../stores/ui'
import { useAuthStore } from '../stores/auth'
import { useCatalogStore } from '../stores/catalog'
import WsIcon from './WsIcon.vue'

const ui = useUiStore()
const auth = useAuthStore()
const catalog = useCatalogStore()
const router = useRouter()

const errorMsg = ref('')

const loginForm = reactive({
  identifier: '',
  password: ''
})

const regForm = reactive({
  full_name: '',
  username: '',
  email: '',
  password: '',
  student_code: '',
  department_id: 1
})

watch(
  () => ui.authModalOpen,
  (open) => {
    if (open) {
      errorMsg.value = ''
      catalog.ensureCatalog()
    }
  }
)

async function submitLogin() {
  errorMsg.value = ''
  try {
    const u = await auth.login(loginForm.identifier, loginForm.password)
    ui.closeAuth()
    ui.notify(`Xin chào ${u.full_name}!`, 'success')
  } catch (err: any) {
    errorMsg.value = err?.response?.data?.error || 'Đăng nhập thất bại.'
  }
}

async function quickLogin(identifier: string, password: string) {
  loginForm.identifier = identifier
  loginForm.password = password
  errorMsg.value = ''
  try {
    const u = await auth.login(identifier, password)
    ui.closeAuth()
    ui.notify(`Đã đăng nhập nhanh: ${u.full_name}`, 'success')
    if (u.role === 'admin' && router.currentRoute.value.path === '/') {
      router.push('/explore')
    }
  } catch (err: any) {
    errorMsg.value = err?.response?.data?.error || 'Đăng nhập demo thất bại.'
  }
}

async function submitRegister() {
  errorMsg.value = ''
  try {
    const u = await auth.register(regForm)
    ui.closeAuth()
    ui.notify(`Chào mừng thành viên mới ${u.full_name}!`, 'success')
  } catch (err: any) {
    errorMsg.value = err?.response?.data?.error || 'Không thể đăng ký tài khoản.'
  }
}
</script>

<style scoped>
.ws-login-modal {
  max-width: 760px;
  padding: 0;
  overflow: hidden;
}
.ws-login-split {
  display: flex;
  min-height: 440px;
}
.ws-login-banner {
  width: 42%;
  background: var(--ws-bg-muted);
  border-right: 1px solid var(--ws-border-divider);
  padding: 24px 20px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 18px;
}
.ws-login-logo-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  font-size: 16px;
  letter-spacing: -0.03em;
  margin-bottom: 14px;
}
.ws-login-banner-title {
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.03em;
  margin: 0 0 8px;
  line-height: 1.3;
}
.ws-login-banner-desc {
  font-size: 13px;
  color: var(--ws-text-secondary);
  line-height: 1.55;
  margin: 0;
}
.ws-demo-credentials {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ws-demo-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 2px;
}
.ws-demo-sub {
  font-size: 12px;
  color: var(--ws-text-secondary);
  font-weight: 500;
}
.ws-demo-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 13px;
  border-radius: 12px;
  border: 1px solid var(--ws-border);
  background: var(--ws-bg-card);
  color: var(--ws-text-primary);
  cursor: pointer;
  text-align: left;
  font-size: 12.5px;
  transition: all 0.15s cubic-bezier(0.4, 0, 0.2, 1);
}
.ws-demo-btn:hover {
  border-color: var(--ws-focus-border);
  transform: translateY(-1px);
}
.ws-demo-meta {
  font-size: 11.5px;
  color: var(--ws-text-secondary);
  margin-top: 2px;
}
.ws-login-form-pane {
  flex: 1;
  padding: 22px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.ws-login-head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.ws-auth-error {
  background: var(--ws-error-bg);
  border: 1px solid var(--ws-error-border);
  color: var(--ws-error-text);
  border-radius: 10px;
  padding: 9px 12px;
  font-size: 12.5px;
}
.ws-auth-form {
  display: flex;
  flex-direction: column;
  gap: 13px;
}
.ws-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.ws-field span {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ws-text-secondary);
}
.ws-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.ws-full-btn {
  width: 100%;
  height: 40px;
  margin-top: 4px;
}
.ws-mobile-demo-row {
  display: none;
  gap: 8px;
  flex-wrap: wrap;
}
@media (max-width: 768px) {
  .ws-login-banner {
    display: none;
  }
  .ws-mobile-demo-row {
    display: flex;
  }
  .ws-grid-2 {
    grid-template-columns: 1fr;
  }
}
</style>
