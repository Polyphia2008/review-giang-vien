import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export type ThemeMode = 'light' | 'dark' | 'system'

export interface ToastItem {
  id: number
  text: string
  type: 'success' | 'error' | 'info'
}

export const useUiStore = defineStore('ui', () => {
  const themeMode = ref<ThemeMode>((localStorage.getItem('wusrouter:theme') as ThemeMode) || 'light')
  const sidebarCollapsed = ref(false)
  const mobileDrawerOpen = ref(false)
  const authModalOpen = ref(false)
  const authModalTab = ref<'login' | 'register'>('login')
  const noticeDismissed = ref(false)
  const toasts = ref<ToastItem[]>([])
  let toastSeq = 1

  const resolvedTheme = computed<'light' | 'dark'>(() => {
    if (themeMode.value === 'system') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    }
    return themeMode.value
  })

  function applyDomTheme(isLanding = false) {
    const html = document.documentElement
    if (isLanding) {
      html.classList.remove('dark')
      html.classList.add('light', 'is-landing-route')
      html.setAttribute('data-theme', 'light')
      return
    }
    const target = resolvedTheme.value
    html.classList.remove('light', 'dark', 'is-landing-route')
    html.classList.add(target)
    html.setAttribute('data-theme', target)
  }

  function setTheme(mode: ThemeMode, isLanding = false) {
    themeMode.value = mode
    localStorage.setItem('wusrouter:theme', mode)
    applyDomTheme(isLanding)
  }

  function toggleTheme(isLanding = false) {
    const next = resolvedTheme.value === 'dark' ? 'light' : 'dark'
    setTheme(next, isLanding)
  }

  function openAuth(tab: 'login' | 'register' = 'login') {
    authModalTab.value = tab
    authModalOpen.value = true
  }

  function closeAuth() {
    authModalOpen.value = false
  }

  function notify(text: string, type: 'success' | 'error' | 'info' = 'success') {
    const id = toastSeq++
    toasts.value.push({ id, text, type })
    setTimeout(() => {
      toasts.value = toasts.value.filter((t) => t.id !== id)
    }, 3400)
  }

  return {
    themeMode,
    resolvedTheme,
    sidebarCollapsed,
    mobileDrawerOpen,
    authModalOpen,
    authModalTab,
    noticeDismissed,
    toasts,
    applyDomTheme,
    setTheme,
    toggleTheme,
    openAuth,
    closeAuth,
    notify
  }
})
