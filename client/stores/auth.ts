import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { api } from '../utils/api'

export interface UserProfile {
  id: number
  username: string
  email: string
  full_name: string
  role: 'admin' | 'student'
  student_code: string | null
  department_id: number | null
  avatar_color: string
  bio: string
  status: string
  reputation: number
  created_at: string
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<UserProfile | null>(null)
  const loading = ref(false)
  const initialized = ref(false)

  const isLoggedIn = computed(() => Boolean(user.value))
  const isAdmin = computed(() => user.value?.role === 'admin')

  async function fetchMe() {
    const token = localStorage.getItem('wusreview:token')
    if (!token) {
      user.value = null
      initialized.value = true
      return
    }
    try {
      const { data } = await api.get('/auth/me')
      user.value = data.user || null
      if (!data.user) {
        localStorage.removeItem('wusreview:token')
      }
    } catch {
      user.value = null
      localStorage.removeItem('wusreview:token')
    } finally {
      initialized.value = true
    }
  }

  async function login(identifier: string, password: string) {
    loading.value = true
    try {
      const { data } = await api.post('/auth/login', { identifier, password })
      localStorage.setItem('wusreview:token', data.token)
      user.value = data.user
      return data.user as UserProfile
    } finally {
      loading.value = false
    }
  }

  async function register(payload: {
    full_name: string
    username: string
    email: string
    password: string
    student_code?: string
    department_id?: number
  }) {
    loading.value = true
    try {
      const { data } = await api.post('/auth/register', payload)
      localStorage.setItem('wusreview:token', data.token)
      user.value = data.user
      return data.user as UserProfile
    } finally {
      loading.value = false
    }
  }

  async function logout() {
    try {
      await api.post('/auth/logout')
    } catch {
      user.value = null
    }
    localStorage.removeItem('wusreview:token')
    user.value = null
  }

  async function updateProfile(payload: Partial<UserProfile>) {
    const { data } = await api.put('/auth/profile', payload)
    user.value = data.user
    return data.user as UserProfile
  }

  return {
    user,
    loading,
    initialized,
    isLoggedIn,
    isAdmin,
    fetchMe,
    login,
    register,
    logout,
    updateProfile
  }
})
