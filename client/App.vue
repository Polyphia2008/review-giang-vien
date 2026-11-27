<template>
  <a-config-provider
    prefix-cls="efm_ant"
    :theme="{
      algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
      token: {
        colorPrimary: '#615ced',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif',
        borderRadius: 10
      }
    }"
  >
    <RouterView v-if="route.meta.landing" />
    <AppShell v-else>
      <RouterView />
    </AppShell>

    <AuthModal />

    <div class="ws-toast-stack">
      <div v-for="t in ui.toasts" :key="t.id" class="ws-toast-pill">
        <span
          class="ws-toast-dot"
          :style="{
            background: t.type === 'error' ? '#ef4444' : t.type === 'info' ? '#6366f1' : '#10b981'
          }"
        ></span>
        <span>{{ t.text }}</span>
      </div>
    </div>
  </a-config-provider>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { theme } from 'ant-design-vue'
import AppShell from './components/AppShell.vue'
import AuthModal from './components/AuthModal.vue'
import { useUiStore } from './stores/ui'

const route = useRoute()
const ui = useUiStore()

const isDark = computed(() => !route.meta.landing && ui.resolvedTheme === 'dark')

onMounted(() => {
  const splash = document.getElementById('wusrouter-splash')
  if (splash) {
    splash.style.opacity = '0'
    setTimeout(() => splash.remove(), 380)
  }
})
</script>

<style scoped>
.ws-toast-dot {
  width: 8px;
  height: 8px;
  border-radius: 9999px;
  flex-shrink: 0;
}
</style>
